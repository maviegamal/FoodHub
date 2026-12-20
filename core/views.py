from django.conf import settings
from django.http import FileResponse, Http404, JsonResponse
from django.views.static import serve


def index(request):
    path = settings.BASE_DIR / "frontend" / "index.html"
    return FileResponse(open(path, "rb"), content_type="text/html; charset=utf-8")


def csrf_failure(request, reason=""):
    return JsonResponse(
        {"error": "Security check failed. Refresh the page and try again."},
        status=403,
    )


def media(request, path):
    if not settings.SERVE_MEDIA or request.method not in ("GET", "HEAD"):
        raise Http404()
    return serve(request, path, document_root=settings.MEDIA_ROOT)
