def test_create_connection_success(test_client):
    payload = {
        "company_id": 101,
        "college_id": 201,
        "initiated_by_user_id": 301,
        "message": "We would like to connect with your college.",
    }

    response = test_client.post("/api/connections", json=payload)

    assert response.status_code == 201

    data = response.json()

    assert data["company_id"] == 101
    assert data["college_id"] == 201
    assert data["initiated_by_user_id"] == 301
    assert data["message"] == payload["message"]
    assert data["status"] == "PENDING"
    assert data["decision_by_user_id"] is None
    assert data["decided_at"] is None
    assert data["cancelled_at"] is None


def test_duplicate_pending_connection(test_client):
    payload = {
        "company_id": 102,
        "college_id": 202,
        "initiated_by_user_id": 302,
        "message": "Connection request",
    }

    first_response = test_client.post("/api/connections", json=payload)
    second_response = test_client.post("/api/connections", json=payload)

    assert first_response.status_code == 201
    assert second_response.status_code == 409
    assert second_response.json()["detail"] == (
        "A pending connection request already exists."
    )

def test_get_sent_connections(test_client):
    payload = {
        "company_id": 103,
        "college_id": 203,
        "initiated_by_user_id": 303,
    }

    test_client.post("/api/connections", json=payload)

    response = test_client.get(
        "/api/connections/sent",
        params={"company_id": 103},
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["college_id"] == 203


def test_get_received_connections(test_client):
    payload = {
        "company_id": 104,
        "college_id": 204,
        "initiated_by_user_id": 304,
    }

    test_client.post("/api/connections", json=payload)

    response = test_client.get(
        "/api/connections/received",
        params={"college_id": 204},
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["company_id"] == 104


def test_accept_connection(test_client):
    payload = {
        "company_id": 105,
        "college_id": 205,
        "initiated_by_user_id": 305,
    }

    create_response = test_client.post(
        "/api/connections",
        json=payload,
    )

    connection_id = create_response.json()["id"]

    response = test_client.post(
        f"/api/connections/{connection_id}/accept",
        params={
            "college_id": 205,
            "decision_by_user_id": 405,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "ACCEPTED"
    assert data["decision_by_user_id"] == 405
    assert data["decided_at"] is not None


def test_accept_connection_wrong_college(test_client):
    payload = {
        "company_id": 106,
        "college_id": 206,
        "initiated_by_user_id": 306,
    }

    create_response = test_client.post(
        "/api/connections",
        json=payload,
    )

    connection_id = create_response.json()["id"]

    response = test_client.post(
        f"/api/connections/{connection_id}/accept",
        params={
            "college_id": 999,
            "decision_by_user_id": 406,
        },
    )

    assert response.status_code == 403


def test_reject_connection(test_client):
    payload = {
        "company_id": 107,
        "college_id": 207,
        "initiated_by_user_id": 307,
    }

    create_response = test_client.post(
        "/api/connections",
        json=payload,
    )

    connection_id = create_response.json()["id"]

    response = test_client.post(
        f"/api/connections/{connection_id}/reject",
        params={
            "college_id": 207,
            "decision_by_user_id": 407,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "REJECTED"
    assert data["decision_by_user_id"] == 407
    assert data["decided_at"] is not None


def test_reject_connection_wrong_college(test_client):
    payload = {
        "company_id": 108,
        "college_id": 208,
        "initiated_by_user_id": 308,
    }

    create_response = test_client.post(
        "/api/connections",
        json=payload,
    )

    connection_id = create_response.json()["id"]

    response = test_client.post(
        f"/api/connections/{connection_id}/reject",
        params={
            "college_id": 999,
            "decision_by_user_id": 408,
        },
    )

    assert response.status_code == 403


def test_cancel_connection(test_client):
    payload = {
        "company_id": 109,
        "college_id": 209,
        "initiated_by_user_id": 309,
    }

    create_response = test_client.post(
        "/api/connections",
        json=payload,
    )

    connection_id = create_response.json()["id"]

    response = test_client.post(
        f"/api/connections/{connection_id}/cancel",
        params={
            "company_id": 109,
            "initiated_by_user_id": 309,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "CANCELLED"
    assert data["cancelled_at"] is not None


def test_cancel_connection_wrong_company(test_client):
    payload = {
        "company_id": 110,
        "college_id": 210,
        "initiated_by_user_id": 310,
    }

    create_response = test_client.post(
        "/api/connections",
        json=payload,
    )

    connection_id = create_response.json()["id"]

    response = test_client.post(
        f"/api/connections/{connection_id}/cancel",
        params={
            "company_id": 999,
            "initiated_by_user_id": 310,
        },
    )

    assert response.status_code == 403


def test_cancel_connection_wrong_user(test_client):
    payload = {
        "company_id": 111,
        "college_id": 211,
        "initiated_by_user_id": 311,
    }

    create_response = test_client.post(
        "/api/connections",
        json=payload,
    )

    connection_id = create_response.json()["id"]

    response = test_client.post(
        f"/api/connections/{connection_id}/cancel",
        params={
            "company_id": 111,
            "initiated_by_user_id": 999,
        },
    )

    assert response.status_code == 403


def test_accept_nonexistent_connection(test_client):
    response = test_client.post(
        "/api/connections/9999/accept",
        params={
            "college_id": 205,
            "decision_by_user_id": 405,
        },
    )

    assert response.status_code == 404


def test_accept_already_accepted_connection(test_client):
    payload = {
        "company_id": 112,
        "college_id": 212,
        "initiated_by_user_id": 312,
    }

    create_response = test_client.post(
        "/api/connections",
        json=payload,
    )

    connection_id = create_response.json()["id"]

    params = {
        "college_id": 212,
        "decision_by_user_id": 412,
    }

    first_response = test_client.post(
        f"/api/connections/{connection_id}/accept",
        params=params,
    )

    second_response = test_client.post(
        f"/api/connections/{connection_id}/accept",
        params=params,
    )

    assert first_response.status_code == 200
    assert second_response.status_code == 409


def test_reject_already_rejected_connection(test_client):
    payload = {
        "company_id": 113,
        "college_id": 213,
        "initiated_by_user_id": 313,
    }

    create_response = test_client.post(
        "/api/connections",
        json=payload,
    )

    connection_id = create_response.json()["id"]

    params = {
        "college_id": 213,
        "decision_by_user_id": 413,
    }

    first_response = test_client.post(
        f"/api/connections/{connection_id}/reject",
        params=params,
    )

    second_response = test_client.post(
        f"/api/connections/{connection_id}/reject",
        params=params,
    )

    assert first_response.status_code == 200
    assert second_response.status_code == 409


def test_cancel_already_cancelled_connection(test_client):
    payload = {
        "company_id": 114,
        "college_id": 214,
        "initiated_by_user_id": 314,
    }

    create_response = test_client.post(
        "/api/connections",
        json=payload,
    )

    connection_id = create_response.json()["id"]

    params = {
        "company_id": 114,
        "initiated_by_user_id": 314,
    }

    first_response = test_client.post(
        f"/api/connections/{connection_id}/cancel",
        params=params,
    )

    second_response = test_client.post(
        f"/api/connections/{connection_id}/cancel",
        params=params,
    )

    assert first_response.status_code == 200
    assert second_response.status_code == 409


def test_create_connection_invalid_company_id(test_client):
    payload = {
        "company_id": 0,
        "college_id": 215,
        "initiated_by_user_id": 315,
    }

    response = test_client.post(
        "/api/connections",
        json=payload,
    )

    assert response.status_code == 422

def test_reject_nonexistent_connection(test_client):
    response = test_client.post(
        "/api/connections/9999/reject",
        params={
            "college_id": 205,
            "decision_by_user_id": 405,
        },
    )

    assert response.status_code == 404

def test_accept_connection_missing_parameters(test_client):
    response = test_client.post(
        "/api/connections/1/accept",
    )

    assert response.status_code == 422

def test_get_sent_connections_empty(test_client):
    response = test_client.get(
        "/api/connections/sent",
        params={"company_id": 999},
    )

    assert response.status_code == 200
    assert response.json() == []

def test_get_received_connections_empty(test_client):
    response = test_client.get(
        "/api/connections/received",
        params={"college_id": 999},
    )

    assert response.status_code == 200
    assert response.json() == []

def test_create_connection_without_message(test_client):
    payload = {
        "company_id": 120,
        "college_id": 220,
        "initiated_by_user_id": 320,
    }

    response = test_client.post(
        "/api/connections",
        json=payload,
    )

    assert response.status_code == 201

    data = response.json()

    assert data["status"] == "PENDING"
    assert data["message"] is None

def test_create_connection_message_too_long(test_client):
    payload = {
        "company_id": 121,
        "college_id": 221,
        "initiated_by_user_id": 321,
        "message": "A" * 2001,
    }

    response = test_client.post(
        "/api/connections",
        json=payload,
    )

    assert response.status_code == 422

def test_create_connection_message_at_max_length(test_client):
    payload = {
        "company_id": 122,
        "college_id": 222,
        "initiated_by_user_id": 322,
        "message": "A" * 2000,
    }

    response = test_client.post(
        "/api/connections",
        json=payload,
    )

    assert response.status_code == 201
    assert len(response.json()["message"]) == 2000

def test_create_connection_invalid_college_id(test_client):
    payload = {
        "company_id": 123,
        "college_id": 0,
        "initiated_by_user_id": 323,
    }

    response = test_client.post(
        "/api/connections",
        json=payload,
    )

    assert response.status_code == 422

def test_create_connection_invalid_initiated_by_user_id(test_client):
    payload = {
        "company_id": 124,
        "college_id": 224,
        "initiated_by_user_id": 0,
    }

    response = test_client.post(
        "/api/connections",
        json=payload,
    )

    assert response.status_code == 422

def test_create_connection_missing_company_id(test_client):
    payload = {
        "college_id": 225,
        "initiated_by_user_id": 325,
    }

    response = test_client.post(
        "/api/connections",
        json=payload,
    )

    assert response.status_code == 422

def test_create_connection_missing_college_id(test_client):
    payload = {
        "company_id": 126,
        "initiated_by_user_id": 326,
    }

    response = test_client.post(
        "/api/connections",
        json=payload,
    )

    assert response.status_code == 422

def test_create_connection_missing_initiated_by_user_id(test_client):
    payload = {
        "company_id": 127,
        "college_id": 227,
    }

    response = test_client.post(
        "/api/connections",
        json=payload,
    )

    assert response.status_code == 422

def test_get_sent_connections_missing_company_id(test_client):
    response = test_client.get("/api/connections/sent")

    assert response.status_code == 422

def test_get_received_connections_missing_college_id(test_client):
    response = test_client.get("/api/connections/received")

    assert response.status_code == 422


