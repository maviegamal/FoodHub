from django.test import Client

from core.testing import PASSWORD, ApiTestCase, User


class SignupTests(ApiTestCase):
    def signup(self, **over):
        data = {"username": "newbie", "email": "new@example.com", "password": PASSWORD, "confirm": PASSWORD}
        data.update(over)
        return self.post_json("/api/auth/signup/", data)

    def test_signup_creates_normal_user_and_logs_in(self):
        res = self.signup()
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.json()["user"]["role"], "user")
        user = User.objects.get(username="newbie")
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)
        self.assertNotEqual(user.password, PASSWORD)  # hashed
        self.assertEqual(self.client.get("/api/auth/me/").json()["user"]["username"], "newbie")

    def test_cannot_sign_up_as_admin_via_extra_fields(self):
        self.signup(is_superuser=True, is_staff=True, role="admin")
        user = User.objects.get(username="newbie")
        self.assertFalse(user.is_superuser or user.is_staff)

    def test_duplicate_username_case_insensitive(self):
        res = self.signup(username="ALICE")
        self.assertEqual(res.status_code, 422)
        self.assertIn("username", res.json()["fields"])

    def test_duplicate_email_case_insensitive(self):
        res = self.signup(email="ALICE@example.com")
        self.assertIn("email", res.json()["fields"])

    def test_reserved_username(self):
        self.assertIn("username", self.signup(username="Admin").json()["fields"])

    def test_bad_username_and_email(self):
        res = self.signup(username="a b", email="nope")
        fields = res.json()["fields"]
        self.assertIn("username", fields)
        self.assertIn("email", fields)

    def test_weak_passwords_rejected(self):
        for pw in ["short1!", "password123", "12345678901"]:
            res = self.signup(password=pw, confirm=pw)
            self.assertEqual(res.status_code, 422, pw)
            self.assertIn("password", res.json()["fields"])

    def test_password_mismatch(self):
        self.assertIn("confirm", self.signup(confirm="Different-Pass!1").json()["fields"])

    def test_invalid_json(self):
        res = self.client.post("/api/auth/signup/", data="not json", content_type="application/json")
        self.assertEqual(res.status_code, 400)

    def test_signup_rate_limit(self):
        for i in range(10):
            self.signup(username=f"user{i}", email=f"u{i}@example.com")
        self.assertEqual(self.signup(username="extra", email="x@example.com").status_code, 429)


class LoginTests(ApiTestCase):
    def test_user_login_with_username_and_email(self):
        res = self.login("alice")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["user"]["role"], "user")
        self.client.post("/api/auth/logout/")
        self.assertEqual(self.login("ALICE@example.com").status_code, 200)

    def test_admin_logs_in_through_same_endpoint(self):
        res = self.login("boss")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["user"]["role"], "admin")

    def test_wrong_password_and_unknown_user_same_message(self):
        a = self.login("alice", "wrong-password")
        b = self.login("ghost", "wrong-password")
        self.assertEqual(a.status_code, 401)
        self.assertEqual(b.status_code, 401)
        self.assertEqual(a.json()["error"], b.json()["error"])

    def test_empty_fields(self):
        self.assertEqual(self.post_json("/api/auth/login/", {}).status_code, 422)
        self.assertEqual(self.post_json("/api/auth/login/", {"identifier": "alice", "password": 5}).status_code, 422)

    def test_lockout_after_five_failures_even_with_right_password(self):
        for _ in range(5):
            self.assertEqual(self.login("alice", "bad-password").status_code, 401)
        res = self.login("alice", PASSWORD)
        self.assertEqual(res.status_code, 429)
        self.assertEqual(self.client.get("/api/auth/me/").json()["user"], None)

    def test_success_resets_failure_counter(self):
        for _ in range(4):
            self.login("alice", "bad-password")
        self.assertEqual(self.login("alice", PASSWORD).status_code, 200)
        self.client.post("/api/auth/logout/")
        for _ in range(4):
            self.login("alice", "bad-password")
        self.assertEqual(self.login("alice", PASSWORD).status_code, 200)

    def test_suspended_user_cannot_login(self):
        self.user.is_active = False
        self.user.save()
        res = self.login("alice")
        self.assertEqual(res.status_code, 403)
        self.assertIn("suspended", res.json()["error"])
        # wrong password must not reveal that the account is suspended
        self.assertEqual(self.login("alice", "wrong-password").status_code, 401)

    def test_logout(self):
        self.login("alice")
        self.client.post("/api/auth/logout/")
        self.assertIsNone(self.client.get("/api/auth/me/").json()["user"])

    def test_login_requires_post(self):
        self.assertEqual(self.client.get("/api/auth/login/").status_code, 405)

    def test_csrf_enforced_on_login(self):
        strict = Client(enforce_csrf_checks=True)
        res = self.post_json("/api/auth/login/", {"identifier": "alice", "password": PASSWORD}, client=strict)
        self.assertEqual(res.status_code, 403)
        # With the token from /me/ it works.
        token = strict.get("/api/auth/me/").json()["csrfToken"]
        res = strict.post(
            "/api/auth/login/",
            data='{"identifier": "alice", "password": "%s"}' % PASSWORD,
            content_type="application/json",
            HTTP_X_CSRFTOKEN=token,
        )
        self.assertEqual(res.status_code, 200)


class AdminUserManagementTests(ApiTestCase):
    def test_anonymous_and_normal_user_blocked(self):
        self.assertEqual(self.client.get("/api/admin/users/").status_code, 401)
        self.login("alice")
        self.assertEqual(self.client.get("/api/admin/users/").status_code, 403)
        self.assertEqual(self.post_json(f"/api/admin/users/{self.admin.id}/suspend/").status_code, 403)

    def test_admin_lists_users(self):
        self.login("boss")
        res = self.client.get("/api/admin/users/")
        self.assertEqual(res.status_code, 200)
        names = {u["username"] for u in res.json()["users"]}
        self.assertEqual(names, {"boss", "alice"})

    def test_suspend_kicks_out_active_session_then_activate(self):
        user_client = Client()
        user_client.post("/api/auth/login/", data='{"identifier":"alice","password":"%s"}' % PASSWORD, content_type="application/json")
        self.assertEqual(user_client.get("/api/auth/me/").json()["user"]["username"], "alice")

        self.login("boss")
        self.assertEqual(self.post_json(f"/api/admin/users/{self.user.id}/suspend/").status_code, 200)
        self.assertIsNone(user_client.get("/api/auth/me/").json()["user"])
        self.assertEqual(self.login("alice").status_code, 403)

        self.login("boss")
        self.assertEqual(self.post_json(f"/api/admin/users/{self.user.id}/activate/").status_code, 200)
        self.client.post("/api/auth/logout/")
        self.assertEqual(self.login("alice").status_code, 200)

    def test_admin_cannot_be_suspended(self):
        self.login("boss")
        res = self.post_json(f"/api/admin/users/{self.admin.id}/suspend/")
        self.assertEqual(res.status_code, 403)
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.is_active)

    def test_unknown_user_404(self):
        self.login("boss")
        self.assertEqual(self.post_json("/api/admin/users/9999/suspend/").status_code, 404)
