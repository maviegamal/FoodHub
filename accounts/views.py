import math
import re

from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError
from django.http import JsonResponse
from django.middleware.csrf import get_token

from core.api import ApiError, api, json_body

from . import security

User = get_user_model()

USERNAME_RE = re.compile(r"^[A-Za-z0-9_.]{3,30}$")
RESERVED_USERNAMES = {"admin", "administrator", "root", "owner", "staff", "support", "system"}
MAX_PASSWORD_LENGTH = 128


def user_dict(user):
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": "admin" if user.is_superuser else "user",
    }


@api(["GET"])
def me(request):
    """Current user (or null) plus a fresh CSRF token for the front end."""
    user = request.user if request.user.is_authenticated else None
    return _json({"user": user_dict(user) if user else None, "csrfToken": get_token(request)})


@api(["POST"])
def signup(request):
    wait = security.seconds_blocked(security.signup_key(request), security.MAX_SIGNUPS_PER_IP)
    if wait:
        raise ApiError("Too many sign-ups from this device. Try again later.", 429)
    security.register_hit(security.signup_key(request), security.SIGNUP_WINDOW)

    data = json_body(request)
    username = str(data.get("username", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = data.get("password", "")
    confirm = data.get("confirm", "")
    errors = {}

    if not USERNAME_RE.match(username):
        errors["username"] = "Use 3-30 letters, numbers, dots or underscores."
    elif username.lower() in RESERVED_USERNAMES:
        errors["username"] = "This username is not available."
    elif User.objects.filter(username__iexact=username).exists():
        errors["username"] = "This username is already taken."

    try:
        if len(email) > 254:
            raise ValidationError("too long")
        validate_email(email)
    except ValidationError:
        errors["email"] = "Enter a valid email address."
    else:
        if User.objects.filter(email__iexact=email).exists():
            errors["email"] = "An account with this email already exists."

    if not isinstance(password, str) or not password:
        errors["password"] = "Enter a password."
    elif len(password) > MAX_PASSWORD_LENGTH:
        errors["password"] = f"Password must be at most {MAX_PASSWORD_LENGTH} characters."
    else:
        try:
            validate_password(password, user=User(username=username, email=email))
        except ValidationError as exc:
            errors["password"] = " ".join(exc.messages)
        if password != confirm and "password" not in errors:
            errors["confirm"] = "Passwords do not match."

    if errors:
        raise ApiError("Please fix the highlighted fields.", 422, errors)

    try:
        user = User.objects.create_user(username=username, email=email, password=password)
    except IntegrityError:
        raise ApiError("Please fix the highlighted fields.", 422, {"username": "This username is already taken."})

    login(request, user)
    return _json({"user": user_dict(user), "csrfToken": get_token(request)}, status=201)


@api(["POST"])
def login_view(request):
    data = json_body(request)
    identifier = str(data.get("identifier", "")).strip()
    password = data.get("password", "")

    if not identifier or not isinstance(password, str) or not password:
        raise ApiError("Enter your username or email and your password.", 422)
    if len(identifier) > 254 or len(password) > MAX_PASSWORD_LENGTH:
        raise ApiError("Invalid username or password.", 401)

    acct_key = security.account_key(request, identifier)
    ip_key = security.ip_key(request)
    wait = max(
        security.seconds_blocked(acct_key, security.MAX_ACCOUNT_FAILURES),
        security.seconds_blocked(ip_key, security.MAX_IP_FAILURES),
    )
    if wait:
        minutes = math.ceil(wait / 60)
        raise ApiError(f"Too many failed attempts. Try again in {minutes} minute(s).", 429)

    lookup = User.objects.filter(email__iexact=identifier) if "@" in identifier else User.objects.filter(username__iexact=identifier)
    account = lookup.first()
    username = account.username if account else identifier

    user = authenticate(request, username=username, password=password)
    if user is None:
        if account and not account.is_active and account.check_password(password):
            raise ApiError("This account has been suspended. Please contact the administrator.", 403)
        security.register_hit(acct_key, security.LOGIN_WINDOW)
        security.register_hit(ip_key, security.LOGIN_WINDOW)
        raise ApiError("Invalid username or password.", 401)

    security.clear(acct_key)
    login(request, user)  #
    return _json({"user": user_dict(user), "csrfToken": get_token(request)})


@api(["POST"])
def logout_view(request):
    logout(request)
    return _json({"ok": True, "csrfToken": get_token(request)})


def _json(payload, status=200):
    return JsonResponse(payload, status=status)
