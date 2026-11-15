import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Printer } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { labelsApi } from "@/api/labels";
import type { LabelTemplate } from "@/api/types";
import { useToast } from "@/components/feedback/toasts";
import { Alert, ErrorMessage } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loading, PageHeader } from "@/components/ui/page";
import { usePermissions } from "@/features/auth/session";

import { DesignerWorkspace } from "./designer-workspace";
import { countOf, tidyMm } from "./geometry";
import { PLACEHOLDER_ROW } from "./element-visual";
import { overlappingPairs } from "./overlap";
import { TemplateList } from "./template-list";
import { useDesignHistory } from "./use-design-history";

const TEMPLATES_KEY = ["label-templates"];

/** The visual label maker: templates on the left, the label at true scale in the middle, settings on the right. */
export function LabelDesignerPage() {
  const routeTemplateId = Number(useParams().templateId) || null;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const showToast = useToast();
  const permissions = usePermissions();
  const canEdit = permissions.hasLabWide("labels.edit_templates");

  const templates = useQuery({ queryKey: TEMPLATES_KEY, queryFn: labelsApi.templates });
  const stockLibrary = useQuery({ queryKey: ["label-stocks"], queryFn: labelsApi.stocks, staleTime: Infinity });
  const sampleRows = useQuery({ queryKey: ["label-sample-rows"], queryFn: () => labelsApi.sampleRows() });

  const saved = templates.data?.find((template) => template.id === routeTemplateId) ?? templates.data?.[0];
  const [draft, setDraft] = useState<LabelTemplate | null>(null);
  const history = useDesignHistory([]);
  const isWide = useIsWideScreen();
  const hasOverlaps = overlappingPairs(history.elements).length > 0;

  // Open a template: start a fresh draft and a fresh undo history.
  useEffect(() => {
    if (saved && saved.id !== draft?.id) {
      setDraft(saved);
      history.reset(saved.elements);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved?.id, saved?.version]);

  const hasUnsavedChanges = !!draft && !!saved && (JSON.stringify(history.elements) !== JSON.stringify(saved.elements) || draft.name !== saved.name || draft.stock_key !== saved.stock_key || draft.label_width_mm !== saved.label_width_mm || draft.label_height_mm !== saved.label_height_mm || draft.shape !== saved.shape || draft.printer_dpi !== saved.printer_dpi);

  const refresh = () => queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY });
  const save = useMutation({
    mutationFn: () => {
      const { id, built_in_key, version, labels_per_page, ...settings } = draft!;
      void built_in_key; void version; void labels_per_page;
      return labelsApi.updateTemplate(id, { ...settings, elements: history.elements });
    },
    onSuccess: async (updated) => {
      queryClient.setQueryData<LabelTemplate[]>(TEMPLATES_KEY, (current) => current?.map((template) => (template.id === updated.id ? updated : template)));
      setDraft(updated);
      // The server fills in defaults on each element; start again from exactly what it saved.
      history.reset(updated.elements);
      showToast({ title: `Saved “${updated.name}”`, message: `version ${updated.version} · ${updated.elements.length} elements` });
    },
  });
  const createBlank = useMutation({
    mutationFn: () => {
      const { id, built_in_key, version, labels_per_page, ...settings } = draft!;
      void id; void built_in_key; void version; void labels_per_page;
      return labelsApi.createTemplate({ ...settings, name: "New label", elements: [] });
    },
    onSuccess: async (created) => { await refresh(); navigate(`/labels/designer/${created.id}`); },
  });
  const duplicate = useMutation({
    mutationFn: labelsApi.duplicateTemplate,
    onSuccess: async (copy) => { await refresh(); navigate(`/labels/designer/${copy.id}`); showToast({ title: `Duplicated as “${copy.name}”` }); },
  });
  const remove = useMutation({
    mutationFn: labelsApi.deleteTemplate,
    onSuccess: async () => { await refresh(); navigate("/labels/designer"); },
  });

  const open = (templateId: number) => {
    if (hasUnsavedChanges && !window.confirm("You have unsaved changes to this label. Leave without saving?")) return;
    navigate(`/labels/designer/${templateId}`);
  };

  if (templates.isPending || stockLibrary.isPending) return <Loading />;
  if (templates.isError || stockLibrary.isError) return <ErrorMessage error={templates.error ?? stockLibrary.error} />;
  const library = stockLibrary.data;
  const rows = sampleRows.data?.length ? sampleRows.data : [PLACEHOLDER_ROW];

  return (
    <>
      <PageHeader
        title="Label maker"
        meta={draft ? `${draft.name} · ${tidyMm(draft.label_width_mm)} × ${tidyMm(draft.label_height_mm)} mm · ${countOf(history.elements.length, "element")} · v${draft.version}` : undefined}
        actions={
          <>
            <Link to={draft ? `/labels?template=${draft.id}` : "/labels"}><Button><Printer aria-hidden className="h-4 w-4" /> Print with this</Button></Link>
          </>
        }
      />
      {!canEdit && <div className="mb-4"><Alert tone="info">You can look at label designs, but changing them needs the “Create and edit label templates” permission.</Alert></div>}
      <ErrorMessage error={save.error ?? remove.error ?? duplicate.error ?? createBlank.error} />

      <div className="grid gap-5 xl:grid-cols-[200px_minmax(0,1fr)]">
        {/* Beside the editor on wide screens; folded away above it on smaller ones, so editing comes first. */}
        <details open={isWide || undefined} className="group xl:contents">
          <summary className="mb-2 cursor-pointer rounded-md border border-border bg-card px-3 py-2 text-small font-bold xl:hidden">
            Templates ({templates.data.length}) · New, duplicate, delete
          </summary>
        <Card className="!gap-3 !p-3 xl:sticky xl:top-[calc(var(--header-height,4rem)+1rem)] xl:max-h-[calc(100vh-9rem)] xl:self-start xl:overflow-y-auto">
          <TemplateList
            templates={templates.data}
            openId={draft?.id ?? null}
            hasUnsavedChanges={hasUnsavedChanges}
            canEdit={canEdit}
            onOpen={open}
            onNew={() => createBlank.mutate()}
            onDuplicate={(templateId) => duplicate.mutate(templateId)}
            onDelete={(templateId) => window.confirm("Delete this template? Labels already printed are not affected.") && remove.mutate(templateId)}
          />
        </Card>
        </details>
        {draft && (
          <div className="flex min-w-0 flex-col gap-3">
            <label className="flex max-w-md items-center gap-2 text-small">
              <span className="font-bold">Name</span>
              <Input value={draft.name} disabled={!canEdit} maxLength={100} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            </label>
            <DesignerWorkspace
              key={draft.id}
              template={draft}
              history={history}
              stocks={library.stocks}
              fields={library.fields}
              codeValues={library.code_values}
              sampleRows={rows}
              readOnly={!canEdit}
              onChangeSettings={(changes) => setDraft({ ...draft, ...changes })}
              saveButton={
                canEdit && (
                  <Button
                    size="small"
                    data-tour="designer-save"
                    variant={hasUnsavedChanges ? "primary" : "secondary"}
                    disabled={!hasUnsavedChanges || save.isPending || hasOverlaps}
                    title={hasOverlaps ? "Some elements overlap: move them apart first." : hasUnsavedChanges ? undefined : "Nothing has changed since the last save."}
                    onClick={() => save.mutate()}
                  >
                    {hasUnsavedChanges ? "Save changes" : <><Check aria-hidden className="h-3.5 w-3.5" /> Saved</>}
                  </Button>
                )
              }
            />
          </div>
        )}
      </div>
    </>
  );
}

/** True at Tailwind's xl width (1280 px) and up, where the template list sits beside the editor. */
function useIsWideScreen() {
  const query = "(min-width: 1280px)";
  const [isWide, setIsWide] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setIsWide(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return isWide;
}
