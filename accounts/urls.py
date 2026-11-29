from django.urls import path

from . import admin_views, views

urlpatterns = [
    path("auth/me/", views.me),
    path("auth/signup/", views.signup),
    path("auth/login/", views.login_view),
    path("auth/logout/", views.logout_view),
    path("admin/users/", admin_views.users_list),
    path("admin/users/<int:user_id>/suspend/", admin_views.suspend_user),
    path("admin/users/<int:user_id>/activate/", admin_views.activate_user),
]
