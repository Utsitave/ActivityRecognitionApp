from conftest import auth_headers


def _activity(start=1_700_000_000, stop=1_700_000_600, kind="walking"):
    return {"activity_type": kind, "start_time": start, "stop_time": stop}


def test_create_and_list_activities(client, user_headers):
    resp = client.post("/data", json=_activity(), headers=user_headers)
    assert resp.status_code == 201
    created = resp.json()
    assert created["activity_type"] == "walking"
    assert created["id"]

    client.post("/data", json=_activity(1_700_001_000, 1_700_001_500, "running"), headers=user_headers)

    resp = client.get("/data", headers=user_headers)
    assert resp.status_code == 200
    items = resp.json()
    assert [a["activity_type"] for a in items] == ["running", "walking"]  # newest first


def test_stop_before_start_returns_422(client, user_headers):
    resp = client.post("/data", json=_activity(1_700_000_600, 1_700_000_000), headers=user_headers)
    assert resp.status_code == 422


def test_stop_equal_start_returns_422(client, user_headers):
    resp = client.post("/data", json=_activity(1_700_000_000, 1_700_000_000), headers=user_headers)
    assert resp.status_code == 422


def test_data_requires_auth(client):
    assert client.get("/data").status_code in (401, 403)
    assert client.post("/data", json=_activity()).status_code in (401, 403)


def test_user_isolation(client, register_user):
    _, a = register_user("alice")
    _, b = register_user("bob")
    headers_a = auth_headers(a["access_token"])
    headers_b = auth_headers(b["access_token"])

    assert client.post("/data", json=_activity(), headers=headers_a).status_code == 201

    assert client.get("/data", headers=headers_b).json() == []
    assert len(client.get("/data", headers=headers_a).json()) == 1
