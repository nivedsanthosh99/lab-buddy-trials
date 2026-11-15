import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { liveScansApi, type LiveScan } from "@/api/scanning";

export const CURRENT_LIVE_LIST_KEY = ["live-scan-list"];
export const SAVED_LISTS_KEY = ["live-scan-lists-saved"];
// How often the computer asks for new scans. Short enough to feel live.
const COMPUTER_REFRESH_MS = 1500;

/** The person's open live list (or null). The phone checks it now and then. */
export function useCurrentLiveList(refreshMs: number | false = false) {
  return useQuery({ queryKey: CURRENT_LIVE_LIST_KEY, queryFn: liveScansApi.current, refetchInterval: refreshMs });
}

/**
 * On the computer: every scan in the list, newest first, kept up to date by
 * asking only for scans newer than the last one seen.
 */
export function useLiveScans(listId: number | null) {
  const [scans, setScans] = useState<LiveScan[]>([]);
  const newestId = useRef(0);

  useEffect(() => {
    setScans([]);
    newestId.current = 0;
  }, [listId]);

  const updates = useQuery({
    queryKey: ["live-scans", listId],
    queryFn: () => liveScansApi.read(listId!, newestId.current),
    enabled: listId !== null,
    // Only an open list can still change; a saved one that has ended is read once.
    refetchInterval: (query) => (query.state.data?.list.is_open === false ? false : COMPUTER_REFRESH_MS),
    refetchIntervalInBackground: true,
  });

  useEffect(() => {
    const fresh = updates.data?.scans ?? [];
    if (fresh.length === 0) return;
    newestId.current = Math.max(newestId.current, ...fresh.map((scan) => scan.id));
    setScans((current) => {
      const known = new Set(current.map((scan) => scan.id));
      return [...fresh.filter((scan) => !known.has(scan.id)).reverse(), ...current];
    });
  }, [updates.data]);

  const forget = (scanId: number) => setScans((current) => current.filter((scan) => scan.id !== scanId));
  return { scans, list: updates.data?.list ?? null, error: updates.error, forget };
}

export function useStartLiveList() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: liveScansApi.start,
    onSuccess: (started) => queryClient.setQueryData(CURRENT_LIVE_LIST_KEY, started),
  });
}
