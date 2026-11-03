from rest_framework.authentication import SessionAuthentication


class CsrfCheckedSessionAuthentication(SessionAuthentication):
    """Session sign-in that checks the CSRF token on every unsafe request.

    DRF normally skips the CSRF check for visitors who aren't signed in.
    That would leave the sign-in and setup forms open to login CSRF, so the
    check runs for everyone.
    """

    def authenticate(self, request):
        self.enforce_csrf(request)
        return super().authenticate(request)
