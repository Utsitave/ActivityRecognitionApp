from conftest import PASSWORD, auth_headers


def test_register_returns_201_and_tokens(client):
    resp = client.post(
        "/register",
        json={"username": "alice", "email": "alice@example.com", "password": PASSWORD},
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["access_token"]
    assert body["refresh_token"]
    assert body["token_type"] == "bearer"
    assert body["user"]["username"] == "alice"
    assert body["user"]["email"] == "alice@example.com"


def test_register_duplicate_returns_400(client, register_user):
    register_user("alice")
    resp = client.post(
        "/register",
        json={"username": "alice", "email": "other@example.com", "password": PASSWORD},
    )
    assert resp.status_code == 400


def test_login_ok(client, register_user):
    register_user("alice")
    resp = client.post("/login", json={"username": "alice", "password": PASSWORD})
    assert resp.status_code == 200
    body = resp.json()
    assert body["access_token"]
    assert body["refresh_token"]


def test_login_wrong_password_returns_401(client, register_user):
    register_user("alice")
    resp = client.post("/login", json={"username": "alice", "password": "wrong"})
    assert resp.status_code == 401


def test_login_unknown_user_returns_401(client):
    resp = client.post("/login", json={"username": "nobody", "password": PASSWORD})
    assert resp.status_code == 401


def test_me_with_token(client, register_user):
    _, body = register_user("alice")
    resp = client.get("/me", headers=auth_headers(body["access_token"]))
    assert resp.status_code == 200
    assert resp.json()["username"] == "alice"


def test_me_without_token_is_rejected(client):
    resp = client.get("/me")
    assert resp.status_code in (401, 403)


def test_me_with_invalid_token_returns_401(client):
    resp = client.get("/me", headers=auth_headers("not-a-jwt"))
    assert resp.status_code == 401


def test_refresh_rotates_token(client, register_user):
    _, body = register_user()
    old_refresh = body["refresh_token"]

    resp = client.post("/token/refresh", json={"refresh_token": old_refresh})
    assert resp.status_code == 200
    new_tokens = resp.json()
    assert new_tokens["refresh_token"] != old_refresh
    assert client.get("/me", headers=auth_headers(new_tokens["access_token"])).status_code == 200

    # the old refresh token is single-use
    resp = client.post("/token/refresh", json={"refresh_token": old_refresh})
    assert resp.status_code == 401

    # the new one still works
    resp = client.post("/token/refresh", json={"refresh_token": new_tokens["refresh_token"]})
    assert resp.status_code == 200


def test_password_change_invalidates_refresh_tokens(client, register_user):
    username, body = register_user()
    headers = auth_headers(body["access_token"])

    resp = client.put(
        "/me/password",
        json={"current_password": PASSWORD, "new_password": "N3w-pass!"},
        headers=headers,
    )
    assert resp.status_code == 204

    resp = client.post("/token/refresh", json={"refresh_token": body["refresh_token"]})
    assert resp.status_code == 401

    assert client.post("/login", json={"username": username, "password": PASSWORD}).status_code == 401
    assert client.post("/login", json={"username": username, "password": "N3w-pass!"}).status_code == 200


def test_password_change_wrong_current_password_returns_400(client, register_user):
    _, body = register_user()
    resp = client.put(
        "/me/password",
        json={"current_password": "wrong", "new_password": "N3w-pass!"},
        headers=auth_headers(body["access_token"]),
    )
    assert resp.status_code == 400


def test_delete_account(client, register_user):
    _, body = register_user()
    headers = auth_headers(body["access_token"])

    assert client.delete("/me", headers=headers).status_code == 204
    assert client.get("/me", headers=headers).status_code == 401
    resp = client.post("/token/refresh", json={"refresh_token": body["refresh_token"]})
    assert resp.status_code == 401
