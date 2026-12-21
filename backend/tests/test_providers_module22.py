from datetime import date
import io
import os
import tempfile
import unittest
from uuid import uuid4

import pytest
from fastapi import HTTPException, Response, UploadFile
from sqlalchemy import event
from sqlalchemy.orm import sessionmaker

from backend.api.routes.auth import _account_access_error
from backend.api.routes.providers import (
    admin_approve_provider,
    admin_get_provider,
    admin_get_provider_verification_document,
    admin_list_providers,
    admin_reject_provider,
    admin_request_provider_corrections,
    admin_update_provider_status,
    create_provider_opportunity,
    delete_provider_opportunity,
    download_my_verification_document,
    get_my_provider,
    list_my_opportunities,
    list_provider_participants,
    list_published_provider_opportunities,
    register_provider,
    update_my_provider,
    update_provider_opportunity,
    update_provider_participant,
    upload_verification_document,
)
from backend.auth_services import get_platform_settings
from backend.database import SessionLocal, engine
from backend.models import College, Notification, Participation, Student, User
from backend.schemas import (
    AdminProviderDecision,
    AdminProviderStatusUpdate,
    ProviderOpportunityCreate,
    ProviderOpportunityUpdate,
    ProviderParticipantUpdate,
    ProviderRegistrationCreate,
    ProviderUpdate,
)


pytestmark = pytest.mark.usefixtures("postgres_schema")


class Module22ProviderIntegrationTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self._orig_storage = os.environ.get("TPP_PRIVATE_STORAGE_DIR")
        self._temp_dir = tempfile.TemporaryDirectory()
        os.environ["TPP_PRIVATE_STORAGE_DIR"] = self._temp_dir.name

        self.connection = engine.connect()
        self.outer_tx = self.connection.begin()
        TestingSession = sessionmaker(
            autocommit=False, autoflush=False, bind=self.connection
        )
        self.db = TestingSession()
        self.db.begin_nested()

        @event.listens_for(self.db, "after_transaction_end")
        def _restart_savepoint(session, transaction) -> None:
            if transaction.nested and not transaction._parent.nested:
                session.begin_nested()

    def tearDown(self) -> None:
        self.db.close()
        if self.outer_tx.is_active:
            self.outer_tx.rollback()
        self.connection.close()
        self._temp_dir.cleanup()
        if self._orig_storage is None:
            os.environ.pop("TPP_PRIVATE_STORAGE_DIR", None)
        else:
            os.environ["TPP_PRIVATE_STORAGE_DIR"] = self._orig_storage

    def _uid(self) -> str:
        return uuid4().hex[:8]

    def _create_admin(self) -> User:
        suffix = self._uid()
        admin = User(
            full_name=f"Platform Admin {suffix}",
            email=f"admin_{suffix}@example.com",
            phone="+919900112233",
            role="PlatformAdmin",
            account_status="Active",
            is_active=True,
            email_verification_status="Verified",
            password_hash="hashed",
        )
        self.db.add(admin)
        self.db.flush()
        return admin

    def _create_student(self) -> tuple[User, Student]:
        suffix = self._uid()
        college = College(
            college_name=f"State Tech {suffix}",
            college_code=f"ST{suffix[:4]}".upper(),
            institution_email=f"tpo_{suffix}@college.edu",
            placement_phone="+919900112200",
            city="Hyderabad",
            state="Telangana",
            organization_verification_status="Verified",
        )
        self.db.add(college)
        self.db.flush()

        student_email = f"student_{suffix}@college.edu"
        user = User(
            full_name=f"Student {suffix}",
            email=student_email,
            phone="+919876543211",
            role="Student",
            college_id=college.id,
            account_status="Active",
            is_active=True,
            email_verification_status="Verified",
            password_hash="hashed",
        )
        student = Student(
            college_id=college.id,
            full_name=user.full_name,
            email=student_email,
            phone="+919876543211",
            department="CSE",
            graduation_year="2027",
            status="Active",
        )
        self.db.add_all([user, student])
        self.db.flush()
        return user, student

    def _register_sample_provider(
        self,
        *,
        org_name: str = "SkillBridge Academy",
        categories: list[str] | None = None,
    ) -> tuple[int, User]:
        suffix = self._uid()
        email = f"provider_{suffix}@skills.org"
        payload = ProviderRegistrationCreate(
            full_name=f"Coordinator {suffix}",
            organization_name=f"{org_name} {suffix}",
            email=email,
            phone="+919811223344",
            password="Password@123",
            website="https://skills.org",
            provider_type="Training Partner",
            categories=categories or ["Workshop", "Certification"],
            address="42 Innovation Boulevard",
            city="Hyderabad",
            state="Telangana",
            country="India",
            description="Hands-on engineering workshops.",
        )
        created = register_provider(payload, db=self.db)
        user = (
            self.db.query(User)
            .filter(User.provider_id == created.id, User.role == "Provider")
            .one()
        )
        return created.id, user

    async def test_registration_verification_history_and_status_controls(self) -> None:
        admin = self._create_admin()
        settings = get_platform_settings(self.db)
        provider_id, provider_user = self._register_sample_provider()

        # Verify initial PENDING state and admin list filter
        me = get_my_provider(db=self.db, user=provider_user)
        self.assertEqual(me.status, "PENDING")
        self.assertEqual(me.categories, ["Workshop", "Certification"])
        self.assertIsNone(_account_access_error(provider_user, settings))

        # Pending providers cannot publish opportunities
        with self.assertRaises(HTTPException) as ctx:
            create_provider_opportunity(
                ProviderOpportunityCreate(
                    title="Cloud Bootcamp",
                    category="Workshop",
                    mode="Online",
                    description="Cloud fundamentals training",
                    status="Published",
                ),
                db=self.db,
                user=provider_user,
            )
        self.assertEqual(ctx.exception.status_code, 403)

        # Upload and download verification PDF
        pdf_bytes = b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF"
        upload = UploadFile(
            file=io.BytesIO(pdf_bytes),
            filename="registration_cert.pdf",
            headers={"content-type": "application/pdf"},
        )
        uploaded = await upload_verification_document(
            file=upload, db=self.db, user=provider_user
        )
        self.assertEqual(uploaded.verification_document_file_name, "registration_cert.pdf")

        my_doc = download_my_verification_document(db=self.db, user=provider_user)
        self.assertEqual(my_doc.media_type, "application/pdf")
        admin_doc = admin_get_provider_verification_document(
            provider_id=provider_id, db=self.db, admin=admin
        )
        self.assertEqual(admin_doc.filename, "registration_cert.pdf")

        # Admin lists and filters
        queue = admin_list_providers(
            response=Response(),
            search=me.organization_name,
            status_filter="PENDING",
            provider_type=None,
            page=1,
            page_size=25,
            db=self.db,
            admin=admin,
        )
        self.assertEqual([item.id for item in queue], [provider_id])

        # Request corrections -> Provider updates & resubmits -> PENDING
        requested = admin_request_provider_corrections(
            provider_id=provider_id,
            payload=AdminProviderDecision(notes="Please clarify your city & add Bootcamp."),
            db=self.db,
            admin=admin,
        )
        self.assertEqual(requested.status, "NEEDS_CORRECTION")
        self.assertEqual(len(requested.verification_history), 1)
        self.assertEqual(requested.verification_history[0].action, "Request Corrections")

        resubmitted = update_my_provider(
            payload=ProviderUpdate(
                categories=["Workshop", "Bootcamp"],
                city="Bengaluru",
                resubmit=True,
            ),
            db=self.db,
            user=provider_user,
        )
        self.assertEqual(resubmitted.status, "PENDING")
        self.assertEqual(resubmitted.categories, ["Workshop", "Bootcamp"])
        self.assertEqual(resubmitted.city, "Bengaluru")

        # Admin approves provider -> APPROVED
        approved = admin_approve_provider(
            provider_id=provider_id,
            payload=AdminProviderDecision(notes="Documents verified."),
            db=self.db,
            admin=admin,
        )
        self.assertEqual(approved.status, "APPROVED")
        self.assertEqual(len(approved.verification_history), 2)

        # Approved provider cannot change permitted categories or organization name directly
        with self.assertRaises(HTTPException) as cat_err:
            update_my_provider(
                payload=ProviderUpdate(categories=["Hackathon"]),
                db=self.db,
                user=provider_user,
            )
        self.assertEqual(cat_err.exception.status_code, 403)

        # Approved provider can update permitted contact info
        updated_contact = update_my_provider(
            payload=ProviderUpdate(phone="+919988776655", description="Updated overview"),
            db=self.db,
            user=provider_user,
        )
        self.assertEqual(updated_contact.phone, "+919988776655")

        # Suspend & Disable transitions + auth blocking on DISABLED
        suspended = admin_update_provider_status(
            provider_id=provider_id,
            payload=AdminProviderStatusUpdate(
                status="SUSPENDED", notes="Temporary compliance review"
            ),
            db=self.db,
            admin=admin,
        )
        self.assertEqual(suspended.status, "SUSPENDED")

        with self.assertRaises(HTTPException) as susp_err:
            create_provider_opportunity(
                ProviderOpportunityCreate(
                    title="Suspended Attempt",
                    category="Workshop",
                    mode="Online",
                    description="Should fail",
                    status="Draft",
                ),
                db=self.db,
                user=provider_user,
            )
        self.assertEqual(susp_err.exception.status_code, 403)

        disabled = admin_update_provider_status(
            provider_id=provider_id,
            payload=AdminProviderStatusUpdate(status="DISABLED", notes="Account deactivated"),
            db=self.db,
            admin=admin,
        )
        self.assertEqual(disabled.status, "DISABLED")
        self.db.refresh(provider_user)
        self.assertIsNotNone(_account_access_error(provider_user, settings))

        # Check notifications created for provider user
        notif_count = (
            self.db.query(Notification)
            .filter(Notification.recipient_user_id == provider_user.id)
            .count()
        )
        self.assertGreaterEqual(notif_count, 4)

        # Reject path from a fresh provider
        provider2_id, _ = self._register_sample_provider(org_name="Rejected Org")
        rejected = admin_reject_provider(
            provider_id=provider2_id,
            payload=AdminProviderDecision(notes="Incomplete authorization letter"),
            db=self.db,
            admin=admin,
        )
        self.assertEqual(rejected.status, "REJECTED")
        detail = admin_get_provider(provider_id=provider2_id, db=self.db, admin=admin)
        self.assertEqual(detail.latest_review_notes, "Incomplete authorization letter")

    def test_opportunity_category_and_ownership_scoping(self) -> None:
        admin = self._create_admin()
        student_user, student = self._create_student()

        p1_id, p1_user = self._register_sample_provider(
            org_name="Provider One", categories=["Workshop", "Certification"]
        )
        p2_id, p2_user = self._register_sample_provider(
            org_name="Provider Two", categories=["Hackathon"]
        )

        admin_approve_provider(
            provider_id=p1_id,
            payload=AdminProviderDecision(notes="Approved P1"),
            db=self.db,
            admin=admin,
        )
        admin_approve_provider(
            provider_id=p2_id,
            payload=AdminProviderDecision(notes="Approved P2"),
            db=self.db,
            admin=admin,
        )

        # Unpermitted category fails
        with self.assertRaises(HTTPException) as bad_cat:
            create_provider_opportunity(
                ProviderOpportunityCreate(
                    title="Hackathon Event",
                    category="Hackathon",
                    mode="Online",
                    description="Not permitted for P1",
                    status="Published",
                ),
                db=self.db,
                user=p1_user,
            )
        self.assertEqual(bad_cat.exception.status_code, 403)

        # Permitted category works (case-insensitive normalized to provider casing)
        opp1 = create_provider_opportunity(
            ProviderOpportunityCreate(
                title="AI Systems Workshop",
                category="workshop",
                location="Online",
                mode="Online",
                description="Deep dive into applied ML.",
                eligibility="CSE / ECE",
                deadline=date(2027, 5, 1),
                status="Published",
            ),
            db=self.db,
            user=p1_user,
        )
        self.assertEqual(opp1.category, "Workshop")

        # Provider 2 cannot edit or delete Provider 1's opportunity
        with self.assertRaises(HTTPException) as cross_edit:
            update_provider_opportunity(
                opportunity_id=opp1.id,
                payload=ProviderOpportunityUpdate(title="Hijacked"),
                db=self.db,
                user=p2_user,
            )
        self.assertEqual(cross_edit.exception.status_code, 404)

        with self.assertRaises(HTTPException) as cross_del:
            delete_provider_opportunity(
                opportunity_id=opp1.id, db=self.db, user=p2_user
            )
        self.assertEqual(cross_del.exception.status_code, 404)

        # List own opportunities strictly scoped
        p2_list = list_my_opportunities(
            response=Response(),
            search=None,
            status_filter=None,
            category=None,
            page=1,
            page_size=25,
            db=self.db,
            user=p2_user,
        )
        self.assertEqual(p2_list, [])

        # Student participation record scoped strictly to owning provider
        participation = Participation(
            student_id=student.id,
            opportunity_type="provider_opportunity",
            opportunity_id=opp1.id,
            status="Registered",
            attended=False,
        )
        self.db.add(participation)
        self.db.flush()

        p1_parts = list_provider_participants(
            opportunity_id=opp1.id, db=self.db, user=p1_user
        )
        self.assertEqual(len(p1_parts), 1)
        self.assertEqual(p1_parts[0].student_id, student.id)

        p2_parts = list_provider_participants(
            opportunity_id=None, db=self.db, user=p2_user
        )
        self.assertEqual(p2_parts, [])

        with self.assertRaises(HTTPException) as cross_part:
            update_provider_participant(
                participation_id=participation.id,
                payload=ProviderParticipantUpdate(status="Completed"),
                db=self.db,
                user=p2_user,
            )
        self.assertEqual(cross_part.exception.status_code, 404)

        completed = update_provider_participant(
            participation_id=participation.id,
            payload=ProviderParticipantUpdate(
                status="Completed", certificate_reference="CERT-M22-001"
            ),
            db=self.db,
            user=p1_user,
        )
        self.assertEqual(completed.status, "Completed")
        self.assertTrue(completed.attended)
        self.assertEqual(completed.certificate_reference, "CERT-M22-001")

        # Published opportunities visible to student
        public_list = list_published_provider_opportunities(
            response=Response(),
            search="AI Systems",
            category=None,
            page=1,
            page_size=25,
            db=self.db,
            _=student_user,
        )
        self.assertTrue(any(item.id == opp1.id for item in public_list))


if __name__ == "__main__":
    unittest.main()
