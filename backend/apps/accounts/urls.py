from django.urls import path

from apps.accounts import views

urlpatterns = [
    path("session/", views.SessionView.as_view(), name="session"),
    path("sign-in/", views.SignInView.as_view(), name="sign-in"),
    path("sign-in/two-factor/", views.VerifyTwoFactorView.as_view(), name="sign-in-two-factor"),
    path("sign-in/recovery-code/", views.SignInWithRecoveryCodeView.as_view(), name="sign-in-recovery-code"),
    path("sign-out/", views.SignOutView.as_view(), name="sign-out"),
    path("two-factor/enrollment/", views.TwoFactorEnrollmentView.as_view(), name="two-factor-enrollment"),
    path("two-factor/remove/", views.RemoveOwnTwoFactorView.as_view(), name="two-factor-remove"),
    path("two-factor/recovery-codes/", views.NewRecoveryCodesView.as_view(), name="recovery-codes"),
    path("password/", views.ChangePasswordView.as_view(), name="change-password"),
    path("profile/", views.ProfileView.as_view(), name="profile"),
    path("invitations/<str:token>/", views.InvitationView.as_view(), name="invitation"),
]
