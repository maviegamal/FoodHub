"""Shared helpers for the test suites."""
import json
from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from PIL import Image

User = get_user_model()
PASSWORD = "Str0ng-Pass!word"


def image_file(name="pic.png", fmt="PNG", size=(40, 40)):
    buf = BytesIO()
    Image.new("RGB", size, (200, 30, 30)).save(buf, fmt)
    mime = "image/png" if fmt == "PNG" else "image/jpeg"
    return SimpleUploadedFile(name, buf.getvalue(), content_type=mime)


class ApiTestCase(TestCase):
    def setUp(self):
        cache.clear()  # reset login throttling between tests
        self.admin = User.objects.create_superuser("boss", "boss@example.com", PASSWORD)
        self.user = User.objects.create_user("alice", "alice@example.com", PASSWORD)

    def post_json(self, url, data=None, client=None):
        return (client or self.client).post(url, data=json.dumps(data or {}), content_type="application/json")

    def put_json(self, url, data=None):
        return self.client.put(url, data=json.dumps(data or {}), content_type="application/json")

    def login(self, username="alice", password=PASSWORD):
        return self.post_json("/api/auth/login/", {"identifier": username, "password": password})
