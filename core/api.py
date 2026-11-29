"""Small helpers shared by all JSON API views."""
import json
from functools import wraps

from django.http import JsonResponse

MAX_JSON_BYTES = 64 * 1024


class ApiError(Exception):
    def __init__(self, message, status=400, fields=None):
        super().__init__(message)
        self.message = message
        self.status = status
        self.fields = fields or {}


def error_response(err):
    body = {"error": err.message}
    if err.fields:
        body["fields"] = err.fields
    return JsonResponse(body, status=err.status)


def json_body(request):
    """Parse a small JSON object body or raise ApiError."""
    if len(request.body) > MAX_JSON_BYTES:
        raise ApiError("Request is too large.", 413)
    try:
        data = json.loads(request.body or b"{}")
    except (ValueError, UnicodeDecodeError):
        raise ApiError("Request body must be valid JSON.", 400)
    if not isinstance(data, dict):
        raise ApiError("Request body must be a JSON object.", 400)
    return data


def to_int(value, field, minimum=None, maximum=None):
    if isinstance(value, bool) or not isinstance(value, (int, str)):
        raise ApiError(f"Invalid {field}.", 422)
    try:
        number = int(value)
    except ValueError:
        raise ApiError(f"Invalid {field}.", 422)
    if minimum is not None and number < minimum:
        raise ApiError(f"{field.capitalize()} must be at least {minimum}.", 422)
    if maximum is not None and number > maximum:
        raise ApiError(f"{field.capitalize()} must be at most {maximum}.", 422)
    return number


def get_or_404(queryset, **kwargs):
    try:
        return queryset.get(**kwargs)
    except queryset.model.DoesNotExist:
        raise ApiError("Not found.", 404)


def api(methods, auth="public"):
    """
    Wrap a view with method checks, role checks and JSON error handling.

    auth: "public" (anyone), "login" (any signed-in user),
          "user" (signed-in, non-admin), "admin" (the admin account).
    CSRF is still enforced by Django's middleware for unsafe methods.
    """
    allowed = [m.upper() for m in methods]

    def decorator(view):
        @wraps(view)
        def wrapper(request, *args, **kwargs):
            if request.method not in allowed:
                response = JsonResponse({"error": "Method not allowed."}, status=405)
                response["Allow"] = ", ".join(allowed)
                return response
            try:
                user = request.user
                if auth != "public":
                    if not user.is_authenticated:
                        raise ApiError("Please log in to continue.", 401)
                    if auth == "admin" and not user.is_superuser:
                        raise ApiError("Admin access required.", 403)
                    if auth == "user" and user.is_superuser:
                        raise ApiError("Admin accounts cannot use the cart or place orders.", 403)
                response = view(request, *args, **kwargs)
            except ApiError as err:
                response = error_response(err)
            response["Cache-Control"] = "no-store"
            return response

        return wrapper

    return decorator
