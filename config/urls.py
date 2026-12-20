from django.urls import include, path, re_path

from core.views import index, media

urlpatterns = [
    path("", index, name="index"),
    path("api/", include("accounts.urls")),
    path("api/", include("menu.urls")),
    path("api/", include("orders.urls")),
    # Uploaded food images (the view returns 404 unless settings.SERVE_MEDIA is on).
    re_path(r"^media/(?P<path>.+)$", media, name="media"),
]