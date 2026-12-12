"""College–HR connection API integration tests."""

import os
import unittest
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import sessionmaker

TEST_DATABASE_URL = os.getenv("TPP_TEST_DATABASE_URL")
if not TEST_DATABASE_URL:
    raise RuntimeError(
        "Set TPP_TEST_DATABASE_URL to a dedicated PostgreSQL test database; "
        "refusing to run connection tests against the configured application database."
    )
os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ.setdefault(
    "JWT_SECRET_KEY", "test-only-signing-key-not-for-production-123456"
)

from backend.api.dependencies import get_db
from backend.database import engine
from backend.main import app
from backend.models import College, Company, User
from backend.security import create_access_token, hash_password


class ConnectionAPIBehaviorTests(unittest.TestCase):
    def setUp(self) -> None:
        if engine.dialect.name != "postgresql":
            self.fail("Connection integration tests require PostgreSQL.")

        self.connection = engine.connect()
        self.transaction = self.connection.begin()
        self.session_factory = sessionmaker(
            bind=self.connection,
            autoflush=False,
            join_transaction_mode="create_savepoint",
            expire_on_commit=False,
        )

        def override_get_db():
            db = self.session_factory()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        self.client = TestClient(app)
        self.test_key = uuid4().hex

        db = self.session_factory()
        self.college = College(
            college_name=f"Verified College {self.test_key}",
            organization_verification_status="Verified",
        )
        self.pending_college = College(
            college_name=f"Pending College {self.test_key}",
            organization_verification_status="Pending",
        )
        self.other_college = College(
            college_name=f"Other Verified College {self.test_key}",
            organization_verification_status="Verified",
        )
        db.add_all([self.college, self.pending_college, self.other_college])
        db.flush()

        self.company = Company(
            company_name=f"Verified Company {self.test_key}",
            website="https://verified.example",
            industry="Technology",
            recruitment_email=f"jobs-{self.test_key}@verified.example",
            headquarters="Example City",
            country="Example Country",
            status="Verified",
        )
        self.other_company = Company(
            company_name=f"Other Verified Company {self.test_key}",
            website="https://other.example",
            industry="Technology",
            recruitment_email=f"jobs-{self.test_key}@other.example",
            headquarters="Other City",
            country="Example Country",
            status="Verified",
        )
        self.pending_company = Company(
            company_name=f"Pending Company {self.test_key}",
            website="https://pending.example",
            industry="Technology",
            recruitment_email=f"jobs-{self.test_key}@pending.example",
            headquarters="Example City",
            country="Example Country",
            status="Pending",
        )
        db.add_all([self.company, self.other_company, self.pending_company])
        db.flush()

        self.tpo = self._new_user(
            db, "TPO", f"tpo-{self.test_key}@example.edu", self.college.id
        )
        self.other_tpo = self._new_user(
            db, "TPO", f"other-tpo-{self.test_key}@example.edu", self.college.id
        )
        self.other_college_tpo = self._new_user(
            db,
            "TPO",
            f"other-college-tpo-{self.test_key}@example.edu",
            self.other_college.id,
        )
        self.hr = self._new_user(
            db, "HR", f"hr-{self.test_key}@example.com", company_id=self.company.id
        )
        self.other_hr = self._new_user(
            db,
            "HR",
            f"other-hr-{self.test_key}@example.com",
            company_id=self.other_company.id,
        )
        db.commit()
        db.close()
        self.authenticate(self.tpo)

    def tearDown(self) -> None:
        self.client.close()
        app.dependency_overrides.clear()
        if not self.transaction.is_active:
            self.connection.close()
            engine.dispose()
            self.fail("A connection test committed outside its rollback-only transaction.")
        self.transaction.rollback()
        self.connection.close()
        with engine.connect() as verification_connection:
            remaining = verification_connection.execute(
                text("SELECT count(*) FROM connections WHERE message LIKE :pattern"),
                {"pattern": f"%{self.test_key}%"},
            ).scalar_one()
        self.assertEqual(remaining, 0, "Connection test data was not rolled back.")
        engine.dispose()

    def _new_user(
        self,
        db,
        role: str,
        email: str,
        college_id: int | None = None,
        company_id: int | None = None,
    ) -> User:
        user = User(
            full_name=f"Test {role}",
            email=email,
            phone="+1 415 555 0100",
            password_hash=hash_password("test-password"),
            role=role,
            college_id=college_id,
            company_id=company_id,
        )
        db.add(user)
        return user

    def authenticate(self, user: User) -> None:
        self.client.headers["Authorization"] = (
            f"Bearer {create_access_token(user.id)}"
        )

    def test_verified_directories_and_role_protection(self) -> None:
        with TestClient(app) as unauthenticated:
            self.assertEqual(
                unauthenticated.get("/api/connections/companies").status_code,
                401,
            )

        companies = self.client.get("/api/connections/companies")
        self.assertEqual(companies.status_code, 200, companies.text)
        self.assertEqual(
            [company["id"] for company in companies.json()],
            [self.other_company.id, self.company.id],
        )
        self.assertNotIn(
            "verificationDocumentStorageKey", companies.json()[0]
        )
        self.assertEqual(
            self.client.get(
                f"/api/connections/companies/{self.pending_company.id}"
            ).status_code,
            404,
        )
        self.assertEqual(
            self.client.get("/api/connections/colleges").status_code,
            403,
        )

        self.authenticate(self.hr)
        colleges = self.client.get("/api/connections/colleges")
        self.assertEqual(colleges.status_code, 200, colleges.text)
        self.assertEqual(
            [college["id"] for college in colleges.json()],
            [self.other_college.id, self.college.id],
        )
        self.assertEqual(
            self.client.get(
                f"/api/connections/colleges/{self.pending_college.id}"
            ).status_code,
            404,
        )
        self.assertEqual(
            self.client.get("/api/connections/companies").status_code,
            403,
        )

    def test_request_lifecycle_and_organization_scoping(self) -> None:
        invalid_payload = self.client.post(
            "/api/connections",
            json={
                "companyId": self.company.id,
                "collegeId": self.other_college.id,
                "initiatedByUserId": self.other_college_tpo.id,
            },
        )
        self.assertEqual(invalid_payload.status_code, 422)

        self.assertEqual(
            self.client.post(
                "/api/connections",
                json={"companyId": self.pending_company.id},
            ).status_code,
            404,
        )

        payload = {
            "companyId": self.company.id,
            "message": f"Connect {self.test_key}",
        }
        created = self.client.post("/api/connections", json=payload)
        self.assertEqual(created.status_code, 201, created.text)
        created_data = created.json()
        self.assertEqual(created_data["companyId"], self.company.id)
        self.assertEqual(created_data["collegeId"], self.college.id)
        self.assertEqual(created_data["initiatedByUserId"], self.tpo.id)
        self.assertEqual(created_data["status"], "PENDING")
        self.assertEqual(created_data["company"]["companyName"], self.company.company_name)
        self.assertEqual(created_data["college"]["collegeName"], self.college.college_name)

        duplicate = self.client.post("/api/connections", json=payload)
        self.assertEqual(duplicate.status_code, 409)

        sent = self.client.get(
            "/api/connections/sent",
            params={"college_id": self.other_college.id},
        )
        self.assertEqual(sent.status_code, 200, sent.text)
        self.assertEqual(len(sent.json()), 1)

        self.authenticate(self.other_college_tpo)
        self.assertEqual(
            self.client.get("/api/connections/sent").json(),
            [],
        )
        self.assertEqual(
            self.client.post(
                f"/api/connections/{created_data['id']}/cancel"
            ).status_code,
            403,
        )

        self.authenticate(self.other_hr)
        self.assertEqual(
            self.client.get("/api/connections/received").json(),
            [],
        )
        self.assertEqual(
            self.client.post(
                f"/api/connections/{created_data['id']}/accept"
            ).status_code,
            403,
        )

        self.authenticate(self.hr)
        received = self.client.get("/api/connections/received")
        self.assertEqual(received.status_code, 200, received.text)
        self.assertEqual([item["id"] for item in received.json()], [created_data["id"]])
        accepted = self.client.post(
            f"/api/connections/{created_data['id']}/accept",
            params={"decision_by_user_id": self.other_hr.id},
        )
        self.assertEqual(accepted.status_code, 200, accepted.text)
        self.assertEqual(accepted.json()["status"], "ACCEPTED")
        self.assertEqual(accepted.json()["decisionByUserId"], self.hr.id)
        self.assertEqual(
            self.client.post(
                f"/api/connections/{created_data['id']}/accept"
            ).status_code,
            409,
        )
        self.assertEqual(
            self.client.post(
                f"/api/connections/{created_data['id']}/reject"
            ).status_code,
            409,
        )
        self.assertEqual(
            self.client.get("/api/connections/sent").status_code,
            403,
        )

        self.authenticate(self.tpo)
        second = self.client.post("/api/connections", json=payload)
        self.assertEqual(second.status_code, 201, second.text)
        self.authenticate(self.hr)
        rejected = self.client.post(
            f"/api/connections/{second.json()['id']}/reject"
        )
        self.assertEqual(rejected.status_code, 200, rejected.text)
        self.assertEqual(rejected.json()["status"], "REJECTED")
        self.assertEqual(rejected.json()["decisionByUserId"], self.hr.id)

        self.authenticate(self.tpo)
        third = self.client.post("/api/connections", json=payload)
        self.assertEqual(third.status_code, 201, third.text)
        cancelled = self.client.post(
            f"/api/connections/{third.json()['id']}/cancel",
            params={"initiated_by_user_id": self.other_tpo.id},
        )
        self.assertEqual(cancelled.status_code, 200, cancelled.text)
        self.assertEqual(cancelled.json()["status"], "CANCELLED")
        self.assertIsNotNone(cancelled.json()["cancelledAt"])
        self.assertEqual(
            self.client.post(
                f"/api/connections/{third.json()['id']}/cancel"
            ).status_code,
            409,
        )
