import hashlib
import time

from django.conf import settings
from django.core.cache import cache

LOGIN_WINDOW = 15 * 60          # lockout window (seconds)
MAX_ACCOUNT_FAILURES = 5        # failures per (IP + account) before lockout
MAX_IP_FAILURES = 20            # failures per IP across all accounts
SIGNUP_WINDOW = 60 * 60
MAX_SIGNUPS_PER_IP = 10


def client_ip(request):

    hops = getattr(settings, "TRUSTED_PROXY_COUNT", 0)
    if hops > 0:
        parts = [p.strip() for p in request.META.get("HTTP_X_FORWARDED_FOR", "").split(",") if p.strip()]
        if len(parts) >= hops:
            return parts[-hops][:45]
    return request.META.get("REMOTE_ADDR", "unknown")


def _digest(value):
    return hashlib.sha256(value.encode("utf-8")).hexdigest()[:32]


def account_key(request, identifier):
    return f"login-acct:{client_ip(request)}:{_digest(identifier.lower())}"


def ip_key(request):
    return f"login-ip:{client_ip(request)}"


def signup_key(request):
    return f"signup-ip:{client_ip(request)}"


def _state(key):
    count, expires = cache.get(key, (0, 0.0))
    if expires <= time.time():
        return 0, 0.0
    return count, expires


def register_hit(key, window):
    """Count one event inside a fixed window starting at the first event."""
    count, expires = _state(key)
    now = time.time()
    if not count:
        expires = now + window
    count += 1
    cache.set(key, (count, expires), timeout=max(1, int(expires - now) + 1))
    return count


def seconds_blocked(key, limit):
    """Seconds left on the block, or 0 if the key is under its limit."""
    count, expires = _state(key)
    if count >= limit:
        return max(1, int(expires - time.time()) + 1)
    return 0


def clear(key):
    cache.delete(key)
