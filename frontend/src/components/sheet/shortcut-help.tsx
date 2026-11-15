import * as Popover from "@radix-ui/react-popover";
import { Keyboard } from "lucide-react";

import { FUNCTION_NAMES } from "./formulas/functions";

const SHORTCUTS: [string, string][] = [
  ["Type", "Replace the cell"],
  ["F2 · double-click", "Edit the cell"],
  ["Enter · Tab", "Save and move down · right"],
  ["Ctrl+Enter", "Put what you typed in every selected cell"],
  ["Esc", "Cancel the edit"],
  ["Shift+arrows", "Select more cells"],
  ["Ctrl+arrows", "Jump to the end of the filled cells"],
  ["Ctrl+C · X · V", "Copy, cut, paste (works with Excel and Google Sheets)"],
  ["Ctrl+D", "Fill down from the top cell"],
  ["Ctrl+R", "Fill right from the left cell"],
  ["Drag the ■ corner", "Continue a series: 1, 2 → 3, 4 · Tube 01 → Tube 02"],
  ["Ctrl+;", "Today's date"],
  ["Delete", "Clear the selected cells"],
  ["Ctrl+Z · Ctrl+Y", "Undo · redo"],
  ["Ctrl+A", "Select everything"],
  ["Shift+Space · Ctrl+Space", "Select the row · the column"],
];

const ROW_SHORTCUTS: [string, string][] = [
  ["Ctrl++", "Insert rows above"],
  ["Ctrl+-", "Delete the selected rows"],
];

/** The list of keyboard shortcuts and formulas, behind a small button. */
export function ShortcutHelp({ canChangeRows }: { canChangeRows: boolean }) {
  const shortcuts = canChangeRows ? [...SHORTCUTS, ...ROW_SHORTCUTS] : SHORTCUTS;
  return (
    <Popover.Root>
      <Popover.Trigger data-tour="sheet-shortcuts" className="lf-button lf-button--secondary !min-h-8 !px-2 text-small" aria-label="Keyboard shortcuts and formulas">
        <Keyboard aria-hidden className="h-4 w-4 shrink-0" /> Shortcuts
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={6} className="z-50 max-h-[70vh] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-lg border border-border bg-popover p-4 text-small shadow-[var(--lf-shadow-lg)]">
          <p className="mb-2 font-bold">Keyboard</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            {shortcuts.map(([keys, meaning]) => (
              <div key={keys} className="contents">
                <dt className="lf-mono whitespace-nowrap text-caption">{keys}</dt>
                <dd className="text-muted-foreground">{meaning}</dd>
              </div>
            ))}
          </dl>
          <p className="mb-1 mt-4 font-bold">Formulas</p>
          <p className="text-muted-foreground">
            Start with <code className="lf-mono">=</code>. Columns are lettered A, B, C… and rows numbered, as in Excel:{" "}
            <code className="lf-mono">=A2&amp;"-"&amp;C2</code>, <code className="lf-mono">=C2*2</code>, <code className="lf-mono">=EDATE(TODAY(),12)</code>. The saved value is the result.
          </p>
          <p className="lf-mono mt-2 text-caption text-muted-foreground">{FUNCTION_NAMES.join(" · ")}</p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
