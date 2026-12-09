"""Module 2/20 API tests using PostgreSQL and rollback-only transactions."""

import unittest
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import sessionmaker

from backend.api.dependencies import get_db
from backend.database import engine
from backend.main import app


class APIBehaviorTests(unittest.TestCase):
    def setUp(self) -> None:
        if engine.dialect.name != "postgresql":
            self.fail("Backend integration tests require the configured PostgreSQL DB.")

        self.connection = engine.connect()
        self.transaction = self.connection.begin()
        self.session_factory = sessionmaker(
            bind=self.connection,
            autoflush=False,
            join_transaction_mode="create_savepoint",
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

    def tearDown(self) -> None:
        self.client.close()
        app.dependency_overrides.clear()
        if not self.transaction.is_active:
            self.connection.close()
            engine.dispose()
            self.fail("A test request committed outside its rollback-only transaction.")
        self.transaction.rollback()
        self.connection.close()
        with engine.connect() as verification_connection:
            college_count = verification_connection.execute(
                text("SELECT count(*) FROM colleges WHERE college_name LIKE :pattern"),
                {"pattern": f"%{self.test_key}%"},
            ).scalar_one()
            job_count = verification_connection.execute(
                text("SELECT count(*) FROM jobs WHERE title LIKE :pattern"),
                {"pattern": f"%{self.test_key}%"},
            ).scalar_one()
        self.assertEqual(college_count, 0, "Test college row was not rolled back.")
        self.assertEqual(job_count, 0, "Test job rows were not rolled back.")
        engine.dispose()

    def test_college_registration_search_contact_update_and_delete(self) -> None:
        college_data = {
            "collegeName": f"TPP Integration {self.test_key}",
            "website": "https://example.edu",
            "collegeType": "Engineering",
            "university": "Example University",
            "address": "1 College Road",
            "city": "Example City",
            "state": "Example State",
            "departments": "CSE, ECE",
            "graduationYears": "2027, 2028",
            "placementContact": "Placement Officer",
            "placementEmail": f"tpo-{self.test_key}@example.edu",
            "placementPhone": "+1 (415) 555-0132",
        }
        created = self.client.post("/api/colleges", json=college_data)
        self.assertEqual(created.status_code, 201, created.text)
        college_id = created.json()["id"]
        self.assertEqual(created.json()["collegeName"], college_data["collegeName"])

        filtered = self.client.get(
            "/api/colleges",
            params={
                "search": self.test_key,
                "city": "example city",
                "state": "EXAMPLE STATE",
                "collegeType": "engineering",
            },
        )
        self.assertEqual(filtered.status_code, 200)
        self.assertEqual([item["id"] for item in filtered.json()], [college_id])
        self.assertEqual(
            self.client.get("/api/colleges").status_code,
            200,
        )
        self.assertEqual(
            self.client.get(f"/api/colleges/{college_id}").status_code, 200
        )

        contact = self.client.get(
            f"/api/colleges/{college_id}/placement-contact"
        )
        self.assertEqual(contact.status_code, 200)
        self.assertEqual(contact.json()["placementContact"], "Placement Officer")
        updated_contact = self.client.patch(
            f"/api/colleges/{college_id}/placement-contact",
            json={"placementEmail": f"new-{self.test_key}@example.edu"},
        )
        self.assertEqual(updated_contact.status_code, 200)
        self.assertEqual(
            updated_contact.json()["placementEmail"],
            f"new-{self.test_key}@example.edu",
        )
        self.assertEqual(
            updated_contact.json()["placementPhone"],
            college_data["placementPhone"],
        )

        college_data["collegeName"] += " Updated"
        updated = self.client.put(
            f"/api/colleges/{college_id}", json=college_data
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.json()["collegeName"], college_data["collegeName"])
        self.assertEqual(
            self.client.delete(f"/api/colleges/{college_id}").status_code, 204
        )
        self.assertEqual(
            self.client.get(f"/api/colleges/{college_id}").status_code, 404
        )

    def test_college_validation_and_missing_id_errors(self) -> None:
        valid_college = {
            "collegeName": f"Valid College {self.test_key}",
            "collegeType": "Engineering",
            "address": "Address",
            "city": "City",
            "state": "State",
        }
        for invalid_fields in (
            {"collegeName": "   "},
            {"placementEmail": "not-an-email"},
            {"placementPhone": "555"},
        ):
            payload = {**valid_college, **invalid_fields}
            response = self.client.post("/api/colleges", json=payload)
            self.assertEqual(response.status_code, 422, response.text)
        self.assertEqual(self.client.get("/api/colleges/2147483647").status_code, 404)

    def test_job_crud_search_filters_and_active_opportunities(self) -> None:
        prefix = f"TPP-{self.test_key}"

        def create_job(title: str, deadline: str, status: str = "Active") -> dict:
            response = self.client.post(
                "/api/jobs",
                json={
                    "title": f"{prefix} {title}",
                    "company": f"Company {self.test_key}",
                    "location": "Remote",
                    "jobType": "Internship",
                    "salary": "15,000/month",
                    "eligibility": "Computer Science",
                    "description": "Integration test position",
                    "deadline": deadline,
                    "status": status,
                },
            )
            self.assertEqual(response.status_code, 201, response.text)
            return response.json()

        active = create_job("Active", "2099-12-31")
        expired = create_job("Expired", "2000-01-01")
        closed = create_job("Closed", "2099-12-31", "Closed")

        self.assertEqual(active["status"], "Active")
        self.assertEqual(expired["status"], "Expired")
        self.assertEqual(closed["status"], "Closed")

        opportunities = self.client.get(
            "/api/jobs/active",
            params={
                "title": "Active",
                "company": f"Company {self.test_key}",
                "location": "Remote",
                "jobType": "Internship",
                "eligibility": "Computer Science",
            },
        )
        self.assertEqual(opportunities.status_code, 200)
        self.assertEqual([item["id"] for item in opportunities.json()], [active["id"]])

        expired_filter = self.client.get(
            "/api/jobs",
            params={"search": prefix, "status": "Expired"},
        )
        self.assertEqual([item["id"] for item in expired_filter.json()], [expired["id"]])
        closed_filter = self.client.get(
            "/api/jobs",
            params={"search": prefix, "status": "Closed"},
        )
        self.assertEqual([item["id"] for item in closed_filter.json()], [closed["id"]])
        self.assertEqual(
            self.client.get("/api/jobs", params={"search": prefix}).status_code,
            200,
        )
        self.assertEqual(
            self.client.get(f"/api/jobs/{active['id']}").status_code, 200
        )

        replacement = {
            "title": f"{prefix} Revised",
            "company": f"Company {self.test_key}",
            "location": "Hybrid",
            "jobType": "Full-time",
            "salary": "6 LPA",
            "eligibility": "CSE",
            "description": "Updated position description",
            "deadline": "2099-12-31",
            "status": "Active",
        }
        updated = self.client.put(
            f"/api/jobs/{active['id']}", json=replacement
        )
        self.assertEqual(updated.status_code, 200, updated.text)
        self.assertEqual(updated.json()["location"], "Hybrid")
        self.assertEqual(
            self.client.delete(f"/api/jobs/{active['id']}").status_code, 204
        )
        self.assertEqual(
            self.client.get(f"/api/jobs/{active['id']}").status_code, 404
        )

    def test_job_validation_and_invalid_ids(self) -> None:
        invalid_job = {
            "title": f"Valid job {self.test_key}",
            "company": "Company",
            "location": "Remote",
            "jobType": "Internship",
            "salary": "6 LPA",
            "eligibility": "CSE",
            "description": "Description",
            "deadline": "2099-12-31",
        }
        for invalid_fields in (
            {"title": "   "},
            {"jobType": "Invalid Type"},
            {"salary": ""},
            {"deadline": "not-a-date"},
        ):
            payload = {**invalid_job, **invalid_fields}
            response = self.client.post("/api/jobs", json=payload)
            self.assertEqual(response.status_code, 422, response.text)
        self.assertEqual(self.client.get("/api/jobs/2147483647").status_code, 404)
        self.assertEqual(
            self.client.get("/api/jobs", params={"status": "Unknown"}).status_code,
            422,
        )


if __name__ == "__main__":
    unittest.main()
