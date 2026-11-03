import { useQuery, useQueryClient } from "@tanstack/react-query";

import { authApi } from "@/api/auth";

export const SESSION_QUERY_KEY = ["session"];

export function useSession() {
  return useQuery({ queryKey: SESSION_QUERY_KEY, queryFn: authApi.session, staleTime: 60_000 });
}

/** Call after signing in or out, so every page sees the new state. */
export function useRefreshSession() {
  const queryClient = useQueryClient();
  return async () => {
    queryClient.clear();
    await queryClient.fetchQuery({ queryKey: SESSION_QUERY_KEY, queryFn: authApi.session });
  };
}

/**
 * Whether the signed-in person has a permission somewhere (used to show or
 * hide buttons). The server still checks every action; this is only for display.
 */
export function usePermissions() {
  const { data: session } = useSession();
  const anywhere = new Set(session?.any_scope_permissions ?? []);
  const labWide = new Set(session?.lab_permissions ?? []);
  return {
    hasAnywhere: (code: string) => anywhere.has(code),
    hasLabWide: (code: string) => labWide.has(code),
  };
}
