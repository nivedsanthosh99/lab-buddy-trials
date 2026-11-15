import { useState } from "react";

import { Button } from "@/components/ui/button";

export type StorageView = "layout" | "list" | "tree";

const VIEW_KEY = "labfetch.storage-view";
const VIEWS: { value: StorageView; label: string }[] = [
  { value: "layout", label: "Layout" },
  { value: "list", label: "List" },
  { value: "tree", label: "Tree" },
];

function readSavedView(): StorageView {
  try {
    const saved = window.localStorage.getItem(VIEW_KEY);
    return saved === "list" || saved === "tree" ? saved : "layout";
  } catch {
    return "layout"; // Storage can be blocked in private windows.
  }
}

/** How storage is shown: as it sits (layout), as a table, or as a tree. Remembered on this device. */
export function useStorageView() {
  const [view, setViewState] = useState<StorageView>(readSavedView);
  const setView = (next: StorageView) => {
    setViewState(next);
    try {
      window.localStorage.setItem(VIEW_KEY, next);
    } catch {
      // Not remembered; the choice lasts until reload.
    }
  };
  return [view, setView] as const;
}

export function StorageViewSwitch({ view, onChange }: { view: StorageView; onChange: (view: StorageView) => void }) {
  return (
    <div role="group" aria-label="Show as" data-tour="storage-views" className="flex">
      {VIEWS.map((option) => (
        <Button key={option.value} size="small" variant={view === option.value ? "secondary" : "ghost"} aria-pressed={view === option.value} onClick={() => onChange(option.value)}>
          {option.label}
        </Button>
      ))}
    </div>
  );
}
