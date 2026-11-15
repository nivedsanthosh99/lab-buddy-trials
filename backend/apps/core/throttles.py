from rest_framework.throttling import SimpleRateThrottle


class SignedInUserThrottle(SimpleRateThrottle):
    """A generous ceiling per signed-in user, to stop runaway scripts."""

    scope = "signed_in_user"

    def get_cache_key(self, request, view):
        if not request.user.is_authenticated:
            return None
        return self.cache_format % {"scope": self.scope, "ident": request.user.pk}


class LoginAttemptsPerIpThrottle(SimpleRateThrottle):
    scope = "login_attempts_per_ip"

    def get_cache_key(self, request, view):
        if request.method != "POST":
            return None
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


class TwoFactorAttemptsThrottle(SimpleRateThrottle):
    scope = "two_factor_attempts"

    def get_cache_key(self, request, view):
        if request.method != "POST":
            return None
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


class PublicLinkThrottle(SimpleRateThrottle):
    scope = "public_link_views"

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}
