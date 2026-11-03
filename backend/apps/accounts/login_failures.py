"""Locks an account for a while after too many wrong passwords or codes.

This is on top of the per-IP rate limit, so an attacker who spreads
guesses over many addresses still can't keep trying one account.
"""

import hashlib

from django.core.cache import cache

MAXIMUM_FAILURES = 10
LOCKOUT_SECONDS = 15 * 60


def _cache_key(email):
    email_digest = hashlib.sha256(email.strip().lower().encode()).hexdigest()
    return f"login-failures:{email_digest}"


def is_locked_out(email):
    return cache.get(_cache_key(email), 0) >= MAXIMUM_FAILURES


def record_failure(email):
    key = _cache_key(email)
    cache.add(key, 0, timeout=LOCKOUT_SECONDS)
    try:
        cache.incr(key)
    except ValueError:
        cache.set(key, 1, timeout=LOCKOUT_SECONDS)


def clear_failures(email):
    cache.delete(_cache_key(email))
