"""Module 4 College-HR Connection Management integration tests (rollback-only)."""

import os
import unittest
from types import SimpleNamespace
from uuid import uuid4

import pytest
from fastapi import HTTPException, Response
from sqlalchemy.orm import sessionmaker

os.environ.setdefault("JWT_SECRET_KEY", "test-only-signing-key-not-for-production-123456")
os.environ.setdefault("TPO_REGISTRATION_KEY", "test-only-registration-key-not-for-production-123456")

from backend.api.routes.connections import (
    accept_connection,
    cancel_connection,
    create_connection,
    deactivate_connection,
    get_connection_detail,
    get_verified_college,
    get_verified_company,
    list_received_connections,
    list_sent_connections,
    list_verified_colleges,
    list_verified_companies,
    reject_connection,
)
from backend.database import engine
from backend.models import College, Company, User
from backend.schemas import ConnectionCreate, ConnectionDecision
from backend.security import hash_password


pytestmark = pytest.mark.usefixtures("postgres_schema")


class ConnectionModuleTests(unittest.TestCase):
    def setUp(self) -> None:
        self.connection = engine.connect()
        self.transaction = self.connection.begin()
        self.session_factory = sessionmaker(
            bind=self.connection,
            autoflush=False,
            join_transaction_mode="create_savepoint",
            expire_on_commit=False,
        )
        self.db = self.session_factory()
        key = uuid4().hex[:8]

        self.verified_college = College(
            college_name=f"Verified Tech {key}",
            city="Hyderabad",
            state="Telangana",
            college_type="Engineering",
            departments="CSE, ECE",
            graduation_years="2026, 2027",
            organization_verification_status="Verified",
        )
        self.pending_college = College(
            college_name=f"Pending Tech {key}",
            city="Pune",
            state="Maharashtra",
            organization_verification_status="Pending",
        )
        self.other_college = College(
            college_name=f"Other Verified {key}",
            city="Chennai",
            state="Tamil Nadu",
            organization_verification_status="Verified",
        )
        self.verified_company = Company(
            company_name=f"Acme Corp {key}",
            website="https://acme.example.com",
            industry="Software",
            recruitment_email=f"hr-{key}@acme.example.com",
            headquarters="Bengaluru",
            country="India",
            status="Verified",
        )
        self.other_company = Company(
            company_name=f"Beta Corp {key}",
            website="https://beta.example.com",
            industry="FinTech",
            recruitment_email=f"hr-{key}@beta.example.com",
            headquarters="Mumbai",
            country="India",
            status="Verified",
        )
        self.db.add_all(
            [
                self.verified_college,
                self.pending_college,
                self.other_college,
                self.verified_company,
                self.other_company,
            ]
        )
        self.db.flush()

        self.tpo_user = User(
            full_name="TPO Verified",
            email=f"tpo-{key}@example.edu",
            phone="9000000001",
            password_hash=hash_password("strong-password-123"),
            role="TPO",
            college_id=self.verified_college.id,
            account_status="Active",
            is_active=True,
            email_verification_status="Verified",
        )
        self.other_tpo_user = User(
            full_name="TPO Other",
            email=f"tpo-other-{key}@example.edu",
            phone="9000000002",
            password_hash=hash_password("strong-password-123"),
            role="TPO",
            college_id=self.other_college.id,
            account_status="Active",
            is_active=True,
            email_verification_status="Verified",
        )
        self.hr_user = User(
            full_name="HR Acme",
            email=f"hr-{key}@acme.example.com",
            phone="9000000003",
            password_hash=hash_password("strong-password-123"),
            role="HR",
            company_id=self.verified_company.id,
            account_status="Active",
            is_active=True,
            email_verification_status="Verified",
        )
        self.other_hr_user = User(
            full_name="HR Beta",
            email=f"hr-{key}@beta.example.com",
            phone="9000000004",
            password_hash=hash_password("strong-password-123"),
            role="HR",
            company_id=self.other_company.id,
            account_status="Active",
            is_active=True,
            email_verification_status="Verified",
        )
        self.db.add_all([self.tpo_user, self.other_tpo_user, self.hr_user, self.other_hr_user])
        self.db.commit()

    def tearDown(self) -> None:
        self.db.close()
        self.transaction.rollback()
        self.connection.close()

    def test_directories_and_connection_lifecycle(self) -> None:
        # 1. HR lists verified colleges only
        colleges = list_verified_colleges(
            response=Response(),
            search=None,
            city=None,
            state=None,
            college_type=None,
            department=None,
            graduation_year=None,
            page=1,
            page_size=50,
            db=self.db,
            user=self.hr_user,
        )
        college_ids = {item.id for item in colleges}
        self.assertIn(self.verified_college.id, college_ids)
        self.assertNotIn(self.pending_college.id, college_ids)
        self.assertEqual(
            get_verified_college(self.verified_college.id, db=self.db, user=self.hr_user).id,
            self.verified_college.id,
        )

        # Unverified college cannot be requested
        with self.assertRaises(HTTPException) as ctx:
            create_connection(
                ConnectionCreate(college_id=self.pending_college.id, message="Hello"),
                db=self.db,
                user=self.hr_user,
            )
        self.assertEqual(ctx.exception.status_code, 409)

        # 2. HR sends connection request
        conn = create_connection(
            ConnectionCreate(
                college_id=self.verified_college.id,
                message="Interested in 2026 campus hiring.",
            ),
            db=self.db,
            user=self.hr_user,
        )
        self.assertEqual(conn.status, "PENDING")
        self.assertEqual(conn.initiated_by_user_id, self.hr_user.id)

        # Duplicate pending request is blocked
        with self.assertRaises(HTTPException) as dup_ctx:
            create_connection(
                ConnectionCreate(college_id=self.verified_college.id),
                db=self.db,
                user=self.hr_user,
            )
        self.assertEqual(dup_ctx.exception.status_code, 409)

        # 3. Cross-organization access is forbidden
        with self.assertRaises(HTTPException) as other_hr_ctx:
            get_connection_detail(conn.id, db=self.db, user=self.other_hr_user)
        self.assertEqual(other_hr_ctx.exception.status_code, 403)

        with self.assertRaises(HTTPException) as other_tpo_ctx:
            accept_connection(conn.id, payload=None, db=self.db, user=self.other_tpo_user)
        self.assertEqual(other_tpo_ctx.exception.status_code, 403)

        with self.assertRaises(HTTPException) as cancel_forbidden_ctx:
            cancel_connection(conn.id, db=self.db, user=self.other_hr_user)
        self.assertEqual(cancel_forbidden_ctx.exception.status_code, 403)

        # 4. Target TPO sees received request and accepts it
        received = list_received_connections(
            status_filter=None, search=None, db=self.db, user=self.tpo_user
        )
        self.assertEqual(received[0].id, conn.id)

        accepted = accept_connection(
            conn.id,
            payload=ConnectionDecision(message="Welcome to our campus placement drive."),
            db=self.db,
            user=self.tpo_user,
        )
        self.assertEqual(accepted.status, "ACCEPTED")
        self.assertEqual(accepted.decision_by_user_id, self.tpo_user.id)
        self.assertIsNotNone(accepted.decided_at)

        # Cannot cancel an already accepted connection
        with self.assertRaises(HTTPException) as cancel_accepted_ctx:
            cancel_connection(conn.id, db=self.db, user=self.hr_user)
        self.assertEqual(cancel_accepted_ctx.exception.status_code, 409)

        # 5. Mark accepted connection inactive
        inactive = deactivate_connection(
            conn.id,
            payload=ConnectionDecision(message="Season completed"),
            db=self.db,
            user=self.tpo_user,
        )
        self.assertEqual(inactive.status, "INACTIVE")

    def test_cancel_reject_and_company_directory(self) -> None:
        r1 = create_connection(
            ConnectionCreate(college_id=self.verified_college.id, message="First try"),
            db=self.db,
            user=self.hr_user,
        )
        cancelled = cancel_connection(r1.id, db=self.db, user=self.hr_user)
        self.assertEqual(cancelled.status, "CANCELLED")
        self.assertIsNotNone(cancelled.cancelled_at)

        sent = list_sent_connections(
            status_filter="CANCELLED", search=None, db=self.db, user=self.hr_user
        )
        self.assertEqual([item.id for item in sent], [r1.id])

        # HR can re-request after cancellation, and TPO rejects it
        r2 = create_connection(
            ConnectionCreate(college_id=self.verified_college.id, message="Second try"),
            db=self.db,
            user=self.hr_user,
        )
        rejected = reject_connection(
            r2.id,
            payload=ConnectionDecision(message="Slots full for this cycle"),
            db=self.db,
            user=self.tpo_user,
        )
        self.assertEqual(rejected.status, "REJECTED")

        # TPO lists verified companies and views details
        companies = list_verified_companies(
            response=Response(),
            search=None,
            industry=None,
            country=None,
            page=1,
            page_size=50,
            db=self.db,
            user=self.tpo_user,
        )
        self.assertTrue(any(item.id == self.verified_company.id for item in companies))
        self.assertEqual(
            get_verified_company(self.verified_company.id, db=self.db, user=self.tpo_user).id,
            self.verified_company.id,
        )


if __name__ == "__main__":
    unittest.main()
