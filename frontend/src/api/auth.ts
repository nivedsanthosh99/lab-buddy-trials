import { api } from "./http";
import type { NextLoginStep, Session } from "./types";

export type EnrollmentDetails = { secret: string; setup_link: string; qr_code_svg: string };

export const authApi = {
  session: () => api.get<Session>("auth/session/"),
  signIn: (email: string, password: string) => api.post<NextLoginStep>("auth/sign-in/", { email, password }),
  verifyCode: (code: string) => api.post<NextLoginStep>("auth/sign-in/two-factor/", { code }),
  useRecoveryCode: (code: string) => api.post<NextLoginStep & { recovery_codes_left: number }>("auth/sign-in/recovery-code/", { code }),
  startEnrollment: (startOver = false) => api.get<EnrollmentDetails>("auth/two-factor/enrollment/", { start_over: startOver ? "true" : undefined }),
  confirmEnrollment: (code: string) => api.post<NextLoginStep>("auth/two-factor/enrollment/", { code }),
  newRecoveryCodes: (password: string) => api.post<{ recovery_codes: string[] }>("auth/two-factor/recovery-codes/", { password }),
  signOut: () => api.post<void>("auth/sign-out/"),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post<void>("auth/password/", { current_password: currentPassword, new_password: newPassword }),
  updateProfile: (displayName: string) => api.patch("auth/profile/", { display_name: displayName }),
  readInvitation: (token: string) => api.get<{ email: string; display_name: string; lab_name: string }>(`auth/invitations/${encodeURIComponent(token)}/`),
  acceptInvitation: (token: string, password: string) => api.post<NextLoginStep>(`auth/invitations/${encodeURIComponent(token)}/`, { password }),
  setupStatus: () => api.get<{ is_set_up: boolean; needs_setup_token: boolean }>("setup/"),
  setUp: (form: { setup_token: string; lab_name: string; display_name: string; email: string; password: string }) =>
    api.post<NextLoginStep>("setup/", form),
};
