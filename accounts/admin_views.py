from django.contrib.auth import get_user_model
from django.db.models import Count
from django.http import JsonResponse

from core.api import ApiError, api, get_or_404

from .views import user_dict

User = get_user_model()


@api(["GET"], auth="admin")
def users_list(request):
    users = User.objects.annotate(order_count=Count("orders")).order_by("-date_joined")
    payload = [
        {
            **user_dict(u),
            "is_active": u.is_active,
            "date_joined": u.date_joined.isoformat(),
            "orders": u.order_count,
        }
        for u in users
    ]
    return JsonResponse({"users": payload})


def _set_active(request, user_id, active):
    target = get_or_404(User.objects.all(), pk=user_id)
    if target.is_superuser or target.pk == request.user.pk:
        raise ApiError("The admin account cannot be suspended.", 403)
    target.is_active = active
    target.save(update_fields=["is_active"])
    return JsonResponse({"user": {**user_dict(target), "is_active": target.is_active}})


@api(["POST"], auth="admin")
def suspend_user(request, user_id):
    return _set_active(request, user_id, False)


@api(["POST"], auth="admin")
def activate_user(request, user_id):
    return _set_active(request, user_id, True)
