import { MonitorSmartphone } from "lucide-react";
import { Link, useSearchParams } from "react-router";

import { liveScansApi } from "@/api/scanning";
import { ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Loading, PageHeader } from "@/components/ui/page";

import { ListControls } from "./list-controls";
import { SavedLists } from "./saved-lists";
import { ScanListActions, ScanTable } from "./scan-table";
import { useCurrentLiveList, useLiveScans, useStartLiveList } from "./use-live-scan-list";

/**
 * On the computer: a list that fills up live as you scan with your phone.
 * The phone, signed in to the same account, sends everything it scans here
 * while the list is open. ?list=<id> shows a saved list instead.
 */
export function LiveScanPage() {
  const current = useCurrentLiveList();
  const start = useStartLiveList();
  const [searchParams] = useSearchParams();
  const openListId = current.data?.list?.id ?? null;
  const chosenListId = searchParams.get("list") ? Number(searchParams.get("list")) : null;
  const shownListId = chosenListId ?? openListId;

  if (current.isPending) return <Loading />;
  return (
    <>
      <PageHeader
        title="Live scan list"
        subtitle="Scan with your phone; each code appears here within a second or two."
        above={chosenListId && chosenListId !== openListId ? <Link to="/scan/live" className="hover:underline">‹ Back to the live list</Link> : undefined}
        actions={!openListId && <Button variant="primary" data-tour="live-start" disabled={start.isPending} onClick={() => start.mutate()}><MonitorSmartphone aria-hidden className="h-4 w-4" /> Start a live list</Button>}
      />
      <ErrorMessage error={current.error ?? start.error} />
      {shownListId ? <ListView key={shownListId} listId={shownListId} onStartNew={() => start.mutate()} /> : <HowItWorks />}
      <SavedLists openListId={openListId} />
    </>
  );
}

function HowItWorks() {
  return (
    <Card className="max-w-2xl">
      <ol className="flex list-decimal flex-col gap-2 pl-5">
        <li>Press <strong>Start a live list</strong> here.</li>
        <li>On your phone, open LabFetch's <strong>Scan</strong> page, signed in as you. It sends scans to this list automatically.</li>
        <li>Scan tubes, boxes or anything else. They appear here, newest at the top.</li>
        <li>Give the list a name to save it; saved lists stay below for later.</li>
      </ol>
      <p className="text-small text-muted-foreground">Only you can see your lists. A list ends by itself after 12 hours.</p>
    </Card>
  );
}

/** One list: live while it's open, read-only once it has ended. */
function ListView({ listId, onStartNew }: { listId: number; onStartNew: () => void }) {
  const { scans, list, error, forget } = useLiveScans(listId);
  const isOpen = list?.is_open ?? true;
  const removeScan = (scanId: number) => void liveScansApi.remove(listId, scanId).then(() => forget(scanId));

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_18rem]">
      <Card className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>{list?.name ? `${list.name} · ` : ""}{scans.length} scanned{isOpen ? "" : " · ended"}</CardTitle>
          <ScanListActions scans={scans} />
        </div>
        <ErrorMessage error={error} />
        <div data-tour="live-table"><ScanTable scans={scans} onRemove={isOpen ? removeScan : undefined} emptyText={isOpen ? "Waiting for your phone… Scan something and it appears here." : "This list has no scans."} /></div>
      </Card>

      {isOpen && list && (
        <div className="flex flex-col gap-5">
          <Card className="flex flex-col items-center gap-2 text-center">
            <CardTitle>On your phone</CardTitle>
            <img src={liveScansApi.phoneLinkQrUrl} alt="QR code that opens LabFetch's scan page" className="h-36 w-36" />
            <p className="text-small text-muted-foreground">Open LabFetch's <strong>Scan</strong> page (or scan this). While this list is open, the phone sends every code here.</p>
          </Card>
          <Card>
            <ListControls key={list.id} list={list} onStartNew={onStartNew} />
          </Card>
        </div>
      )}
    </div>
  );
}
