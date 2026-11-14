"""The demo owner's sign-in. Only accepted while LABFETCH_DEMO_MODE is on."""

DEMO_LOGIN = "admin"
DEMO_PASSWORD = "admin"  # noqa: S105  Deliberately simple: demo mode only, and the app warns on every page.


def is_demo_login(login, password):
    return login.strip().lower() == DEMO_LOGIN and password == DEMO_PASSWORD
