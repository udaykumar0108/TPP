import pytest


@pytest.mark.parametrize(
    ("method", "path", "payload"),
    [
        ("get", "/api/connections/sent", None),
        ("get", "/api/connections/received", None),
        ("get", "/api/connections/1", None),
        ("post", "/api/connections", {"collegeId": 1}),
        ("post", "/api/connections/1/accept", None),
        ("post", "/api/connections/1/reject", None),
        ("post", "/api/connections/1/cancel", None),
        ("post", "/api/connections/1/deactivate", None),
        ("get", "/api/organizations/companies", None),
        ("get", "/api/organizations/colleges", None),
    ],
)
def test_connection_and_directory_routes_require_authentication(
    test_client, method, path, payload
):
    response = test_client.request(method, path, json=payload)

    assert response.status_code == 401
