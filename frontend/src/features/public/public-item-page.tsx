import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router";

import { scanningApi } from "@/api/scanning";
import { ErrorMessage } from "@/components/ui/alert";
import { Loading } from "@/components/ui/page";
import { AuthLayout } from "@/features/auth/auth-layout";

const FIELD_LABELS: Record<string, string> = { name: "Name", item_type: "Type", concentration: "Concentration", expiry_date: "Expires", lot: "Lot", notes: "Notes" };

/** What someone without an account sees through a public link: only the chosen fields. */
export function PublicItemPage() {
  const { token = "" } = useParams();
  const shared = useQuery({ queryKey: ["public", token], queryFn: () => scanningApi.publicItem(token), retry: false });
  if (shared.isPending) return <Loading />;
  if (shared.isError) return <AuthLayout title="Link not available"><ErrorMessage error={shared.error} /></AuthLayout>;
  return (
    <AuthLayout title={shared.data.name ?? "Shared item"} subtitle="Shared from LabFetch">
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-small">
        {Object.entries(shared.data).filter(([key, value]) => key !== "name" && value).map(([key, value]) => (
          <div key={key} className="contents"><dt className="text-muted-foreground">{FIELD_LABELS[key] ?? key}</dt><dd className="whitespace-pre-wrap">{value}</dd></div>
        ))}
      </dl>
    </AuthLayout>
  );
}
