"""Exercise the real login endpoint with isolated, synthetic accounts."""
from contextlib import closing
from secrets import token_urlsafe

from app.core.security import hash_password
from app.database import get_db
from app.main import app
from app.models import (
    College, Company, HRProfile, Student, StudentProfile, TPOProfile, User,
)


def test_signed_in_workspaces(test_client, tmp_path, monkeypatch):
    client = test_client
    monkeypatch.setenv("TPP_PRIVATE_STORAGE_DIR", str(tmp_path))
    password = token_urlsafe(24)
    with closing(app.dependency_overrides[get_db]()) as sessions:
        db = next(sessions)
        college = College(college_name="Hub Institute", status="APPROVED")
        company = Company(company_name="Hub Labs", website="https://example.com", industry="Software",
                          headquarters="Hyderabad", country="India", status="APPROVED")
        db.add_all([college, company])
        db.flush()
        for role in ("STUDENT", "HR", "TPO", "PLATFORM_ADMIN"):
            user = User(full_name="Hub " + role, role=role, email=role.lower() + "@example.com",
                        password_hash=hash_password(password), account_status="ACTIVE",
                        is_active=True, email_verified=True)
            db.add(user)
            db.flush()
            if role == "STUDENT":
                db.add(StudentProfile(user_id=user.id, college_id=college.id, branch="CSE", graduation_year=2027))
                db.add(Student(college_id=college.id, full_name=user.full_name, email=user.email, roll_number="CS101"))
            if role == "TPO":
                db.add(TPOProfile(user_id=user.id, college_id=college.id))
            if role == "HR":
                db.add(HRProfile(user_id=user.id, company_id=company.id))
        db.commit()

    def login(name):
        response = client.post("/api/auth/login", json={"email": name + "@example.com", "password": password})
        assert response.status_code == 200
        return {"Authorization": "Bearer " + response.json()["accessToken"]}

    register = dict(fullName="Hub Partner", organizationName="Hub Training", email="partner@example.com",
                    phone="9123456789", password=password, providerType="Training",
                    categories=["Technology"], address="Hub campus")
    result = client.post("/api/providers/register", json=register)
    assert result.status_code == 201
    provider = login("partner")
    student = login("student")
    admin = login("platform_admin")
    tpo = login("tpo")
    hr = login("hr")
    review = "/api/admin/providers/" + str(result.json()["id"])
    me = "/api/providers/me"
    offers = me + "/opportunities"
    offer = dict(title="Data workshop", description="Learn SQL", category="Technology")
    assert client.get(me).status_code == 401
    assert client.get(me, headers=hr).status_code == 403
    assert client.post(offers, headers=provider, json=offer).status_code == 403
    assert client.post(review + "/approve", headers=provider, json={}).status_code == 403
    doc = b"%PDF-1.7\n%%EOF"
    uploaded = client.put(me + "/verification-document", headers=provider,
                          files={"file": ("check.pdf", doc, "application/pdf")})
    assert uploaded.status_code == 200
    assert client.get(review + "/verification-document", headers=admin).content == doc
    assert client.get(review + "/verification-document", headers=student).status_code == 403
    correction = client.post(review + "/request-corrections", headers=admin, json={"notes": "Add city"})
    assert correction.json()["status"] == "NEEDS_CORRECTION"
    edited = client.patch(me, headers=provider, json={"city": "Hyderabad", "resubmit": True})
    assert edited.json()["status"] == "PENDING"
    assert client.post(review + "/approve", headers=admin, json={}).json()["status"] == "APPROVED"
    draft = client.post(offers, json=offer, headers=provider).json()
    listing = offers + "/" + str(draft["id"])
    discover = "/api/providers/opportunities"
    assert not client.get(discover, headers=student).json()
    assert client.patch(listing, json={"status": "Published"}, headers=provider).status_code == 200
    join = "/api/opportunities/" + str(draft["id"]) + "/register"
    assert client.post(join, headers=student).status_code == 201
    assert client.post(join, headers=student).status_code == 409
    participant = client.get(me + "/participants", headers=provider).json()[0]
    assert participant["collegeName"] == "Hub Institute"
    record = me + "/participations/" + str(participant["id"])
    assert client.patch(record, json={"status": "Completed"}, headers=provider).status_code == 200
    assert client.get(discover, headers=student).json()[0]["participationStatus"] == "Completed"
    assert client.delete(listing, headers=provider).status_code == 409

    pages = [
        (provider, "providers/me providers/me/participants providers/me/opportunities providers/opportunities"),
        (admin, "admin/users admin/dashboard/stats admin/companies admin/colleges admin/providers admin/settings admin/profile live-projects"),
        (student, "dashboard/stats jobs/active applications/me events interviews students/me/profile internships internships/applications/me opportunities opportunities/saved students/me/participations live-projects"),
        (hr, "hr/dashboard/ hr/company/ hr/recruiters/ hr/applications/ jobs organizations/colleges connections/sent internships/manage interviews live-projects"),
        (tpo, "dashboard/stats tpo/dashboard/ tpo/interviews/ students jobs tpo/placements events colleges/me connections/received organizations/companies placement-team live-projects"),
    ]
    for headers, paths in pages:
        if headers in (student, tpo):
            paths += " academic-projects/ training-programs/ mentors overseas-education/opportunities overseas-education/counselling-requests"
        paths += " notifications notifications/unread-count notifications/preferences navigation"
        for path in paths.split():
            res = client.get("/api/" + path, headers=headers)
            assert res.status_code == 200, (path, res.status_code, res.text[:200])

    project = client.post("/api/live-projects", headers=hr, json={
        "title": "Campus analytics", "clientName": "Hub Labs", "domain": "Analytics",
        "businessDescription": "Analyse data", "scope": "Pipeline",
        "deliverablesSummary": "Dashboard", "duration": "6 weeks", "status": "Published",
    })
    assert project.status_code == 201
    path = "/api/live-projects/" + str(project.json()["id"])
    assert client.get(path + "/workspace", headers=admin).status_code == 200
    assert client.get(path + "/workspace", headers=tpo).status_code == 403
    application = client.post(path + "/applications", json={"preferredRole": "Analyst"}, headers=student)
    assert application.status_code == 201
    member = {"studentId": application.json()["studentId"], "roleTitle": "Analyst"}
    assert client.post(path + "/teams", json={"members": [member]}, headers=hr).status_code == 200
    assert client.get(path + "/workspace", headers=student).status_code == 200

    inbox = "/api/notifications"
    count = client.post(inbox + "/sync", headers=student).json()["count"]
    assert count >= 2
    assert client.post(inbox + "/sync", headers=student).json()["count"] == count
    records = client.get(inbox, headers=student).json()["items"]
    selected = next(item for item in records if item["notification_type"] == "PROJECT_APPLICATION")
    assert "Selected" in selected["message"]
    mark = f"{inbox}/{selected['id']}/read"
    assert client.patch(mark, headers=hr).status_code == 404
    assert client.patch(mark, headers=student).status_code == 200
    assert client.get(inbox + "/unread-count", headers=student).json()["count"] == count - 1
    assert client.patch(inbox + "/read-all", headers=student).status_code == 200
    assert client.post(inbox + "/sync", headers=student).json()["count"] == 0

    for headers, expected in (
        (hr, {"ORGANIZATION_STATUS", "live_project"}),
        (tpo, {"COLLEGE_STUDENT", "ORGANIZATION_STATUS"}),
        (provider, {"PROVIDER_VERIFICATION", "PARTICIPATION_CREATED", "PROVIDER_LISTING"}),
        (admin, {"USER_ACCOUNT", "PROVIDER_REVIEW", "COMPANY_REVIEW", "COLLEGE_REVIEW"}),
    ):
        first_count = client.post(inbox + "/sync", headers=headers).json()["count"]
        assert client.post(inbox + "/sync", headers=headers).json()["count"] == first_count
        items = client.get(inbox, headers=headers).json()["items"]
        assert expected <= {item["notification_type"] for item in items}
        assert client.patch(f"{inbox}/{items[0]['id']}/read", headers=student).status_code == 404

    suspended = client.patch(review + "/status", headers=admin, json={"status": "SUSPENDED", "notes": "Review"})
    assert suspended.status_code == 200
    assert not client.get(discover, headers=student).json()
    assert client.post(offers, headers=provider, json=offer).status_code == 403
