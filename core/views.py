from django.conf import settings
from django.http import FileResponse, JsonResponse


def index(request):
    """Serve the React single page app."""
    path = settings.BASE_DIR / "frontend" / "index.html"
    return FileResponse(open(path, "rb"), content_type="text/html; charset=utf-8")


def csrf_failure(request, reason=""):
    return JsonResponse(
        {"error": "Security check failed. Refresh the page and try again."},
        status=403,
    )
