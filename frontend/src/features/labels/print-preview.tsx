import { useQuery } from "@tanstack/react-query";

import { labelsApi } from "@/api/labels";
import type { LabelTemplate } from "@/api/types";
import { Loading } from "@/components/ui/page";

import { labelSizeOf, tidyMm } from "./designer/geometry";
import { LabelFace } from "./designer/label-face";

const THUMBNAIL_WIDTH = 150;
const THUMBNAILS_SHOWN = 24;

/** One thumbnail per label, drawn from the same layout the PDF uses: what you see is what prints. */
export function PrintPreview({ template, itemIds, boxId, copies }: { template: LabelTemplate; itemIds: number[]; boxId: number | null; copies: number }) {
  // Only the labels shown are fetched; the count below is for all of them.
  const shownItemIds = itemIds.slice(0, THUMBNAILS_SHOWN);
  const rows = useQuery({
    queryKey: ["label-sample-rows", shownItemIds.join(","), boxId],
    queryFn: () => labelsApi.sampleRows(boxId ? { box: boxId } : { item_ids: shownItemIds.join(",") }),
    enabled: itemIds.length > 0 || boxId !== null,
  });
  if (rows.isPending) return <Loading what="Preparing preview" />;
  const size = labelSizeOf(template);
  const scale = Math.min(THUMBNAIL_WIDTH / size.widthPx, 2.4);
  const labels = (rows.data ?? []).flatMap((row) => Array.from({ length: copies }, () => row));
  const fieldsUsed = template.elements.filter((element) => element.kind === "field").map((element) => element.field!);

  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-wrap gap-3">
        {labels.slice(0, THUMBNAILS_SHOWN).map((row, index) => {
          const missing = fieldsUsed.filter((fieldKey) => !row.values[fieldKey]);
          return (
            <li key={`${row.item_id}-${index}`} className="relative" title={missing.length ? `No ${missing.join(", ")} for this item: that part of the label prints blank.` : undefined}>
              <LabelFace size={size} elements={template.elements} row={row} scale={scale} />
              {missing.length > 0 && <span aria-label="Some fields are empty" className="absolute -right-1 -top-1 h-3 w-3 rounded-full" style={{ background: "var(--lf-warning)" }} />}
            </li>
          );
        })}
      </ul>
      <p className="lf-mono text-caption text-muted-foreground">
        {boxId ? labels.length : itemIds.length * copies} item labels{labels.length > THUMBNAILS_SHOWN || itemIds.length > THUMBNAILS_SHOWN ? ` · first ${THUMBNAILS_SHOWN} shown` : ""} · {template.name} · {tidyMm(template.label_width_mm)} × {tidyMm(template.label_height_mm)} mm · v{template.version}
      </p>
    </div>
  );
}
