import { Navigate, Outlet, useLocation } from "react-router";

import { Loading } from "@/components/ui/page";
import { useSession } from "@/features/auth/session";

/** Pages inside this need a signed-in person; others are sent to sign in first. */
export function RequireSignIn() {
  const { data: session, isPending, isError } = useSession();
  const location = useLocation();

  if (isPending) return <Loading />;
  if (isError) return <p className="p-6">Lab Buddy can't reach its server. Check your connection and reload.</p>;
  if (!session.is_set_up) return <Navigate to="/setup" replace />;
  if (!session.signed_in || session.needs_two_factor_enrollment) {
    return <Navigate to="/sign-in" replace state={{ returnTo: location.pathname + location.search }} />;
  }
  return <Outlet />;
}
