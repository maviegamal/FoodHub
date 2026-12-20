import tempfile
from pathlib import Path

from django.test import RequestFactory, SimpleTestCase, override_settings

from accounts.security import client_ip


class ClientIpTests(SimpleTestCase):
    def request(self, forwarded=None):
        extra = {"REMOTE_ADDR": "10.0.0.1"}
        if forwarded is not None:
            extra["HTTP_X_FORWARDED_FOR"] = forwarded
        return RequestFactory().get("/", **extra)

    @override_settings(TRUSTED_PROXY_COUNT=0)
    def test_no_proxy_ignores_forwarded_header(self):
        self.assertEqual(client_ip(self.request("1.2.3.4")), "10.0.0.1")

    @override_settings(TRUSTED_PROXY_COUNT=1)
    def test_one_proxy_uses_last_entry(self):
        self.assertEqual(client_ip(self.request("6.6.6.6, 203.0.113.9")), "203.0.113.9")

    @override_settings(TRUSTED_PROXY_COUNT=1)
    def test_missing_header_falls_back_to_remote_addr(self):
        self.assertEqual(client_ip(self.request()), "10.0.0.1")


class MediaServingTests(SimpleTestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        Path(self.dir.name, "foods").mkdir()
        Path(self.dir.name, "foods", "a.png").write_bytes(b"png-bytes")
        self.addCleanup(self.dir.cleanup)

    def test_served_when_enabled(self):
        with override_settings(SERVE_MEDIA=True, MEDIA_ROOT=self.dir.name):
            res = self.client.get("/media/foods/a.png")
            self.assertEqual(res.status_code, 200)
            self.assertEqual(b"".join(res.streaming_content), b"png-bytes")

    def test_404_when_disabled(self):
        with override_settings(SERVE_MEDIA=False, MEDIA_ROOT=self.dir.name):
            self.assertEqual(self.client.get("/media/foods/a.png").status_code, 404)

    def test_path_traversal_blocked(self):
        with override_settings(SERVE_MEDIA=True, MEDIA_ROOT=self.dir.name):
            self.assertIn(self.client.get("/media/../../etc/passwd").status_code, (400, 404))
            self.assertIn(self.client.get("/media/foods/../../x").status_code, (400, 404))

    def test_post_not_allowed(self):
        with override_settings(SERVE_MEDIA=True, MEDIA_ROOT=self.dir.name):
            self.assertEqual(self.client.post("/media/foods/a.png").status_code, 404)
