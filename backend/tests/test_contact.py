import unittest

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.database import get_db
from app.routers.contact import router
from app.models.contact import ContactSubmission


class PublicContactTest(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False}
        )
        self.addCleanup(self.engine.dispose)
        ContactSubmission.__table__.create(self.engine)

        def isolated_db():
            with Session(self.engine) as session:
                yield session

        app = FastAPI()
        app.include_router(router)
        app.dependency_overrides[get_db] = isolated_db
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self.fields = {"fname": "Test", "lname": "User", "email": "user@example.com"}

    def test_roles(self):
        cases = [
            ("employer", {"company": "Example", "industry": "IT"}),
            ("college", {"college": "Example College", "tpoRole": "TPO"}),
            ("other", {"prefContact": "Email reply"}),
        ]
        for role, details in cases:
            data = {**self.fields, "role": role, **details}
            result = self.client.post("/api/contact", json=data)
            self.assertEqual(result.status_code, 201, result.text)
            with Session(self.engine) as session:
                record = session.scalar(select(ContactSubmission).filter_by(role=role))
                self.assertEqual(record.name, "Test User")
                self.assertEqual(record.details, details)

    def test_invalid_submission(self):
        for fields in [
            {"role": "employer", "company": " "},
            {"role": "college"},
            {"role": "other", "email": "invalid"},
            {"role": "other", "message": "x" * 4001},
        ]:
            result = self.client.post("/api/contact", json={**self.fields, **fields})
            self.assertEqual(result.status_code, 422)
        with Session(self.engine) as session:
            self.assertIsNone(session.scalar(select(ContactSubmission)))

