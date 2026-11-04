import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { EyeOff, Plus } from "lucide-react";
import { useState, type CSSProperties } from "react";

import type { ItemSummary, SlotPosition, StorageNode } from "@/api/types";
import { cn } from "@/lib/cn";
import { formatDate, formatQuantity } from "@/lib/format";
import { rowLetters, slotKey, slotName } from "@/lib/slots";

type BoxGridProps = {
  box: StorageNode;
  items: ItemSummary[];
  hiddenSlots: SlotPosition[];
  /** The one highlighted slot: the tube someone looked up, or the empty slot being filled. */
  foundSlot: SlotPosition | null;
  colourBy: "none" | "type" | "owner";
  onSelectEmptySlot: (slot: SlotPosition) => void;
  onMoveItem: (itemId: number, slot: SlotPosition) => void;
  onOpenItem: (item: ItemSummary) => void;
};

// Colour-by tints are shown as a stripe on the slot, so the box keeps the logo's colours.
// The legend always names each colour, so colour is never the only signal.
const TINTS = ["#8FB8F0", "#F2C46B", "#7FD1B0", "#F09CC4", "#B9A8F5", "#F4A877", "#7FD3E0", "#D4D0C8"];

// Light text on the dark box, as in the design system's BoxGrid.
const ON_BOX_TEXT = "#EEE9F7";
const ON_BOX_MUTED = "#CFC8E3";

/**
 * A freezer box seen from above (LabFetch BoxGrid look). Click an empty
 * slot to add, click a tube to open it, or drag a tube to an empty slot to
 * move it. Empty slots are dashed; filled slots are solid.
 */
export function BoxGrid({ box, items, hiddenSlots, foundSlot, colourBy, onSelectEmptySlot, onMoveItem, onOpenItem }: BoxGridProps) {
  // A small movement threshold, so a plain click opens the tube instead of starting a drag.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));
  const [hoveredLine, setHoveredLine] = useState<string | null>(null);
  const rows = box.rows ?? 0;
  const columns = box.columns ?? 0;
  const itemsBySlot = new Map(
    items.filter((item) => item.location?.slot_row).map((item) => [slotKey(item.location!.slot_row!, item.location!.slot_column!), item]),
  );
  const hiddenSlotKeys = new Set(hiddenSlots.map((slot) => slotKey(slot.slot_row, slot.slot_column)));
  const tintFor = colourTinter(items, colourBy);
  const foundKey = foundSlot ? slotKey(foundSlot.slot_row, foundSlot.slot_column) : null;

  const handleDragEnd = (event: DragEndEvent) => {
    const targetSlot = event.over?.data.current as SlotPosition | undefined;
    const itemId = event.active.data.current?.itemId as number | undefined;
    if (targetSlot && itemId) onMoveItem(itemId, targetSlot);
  };

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="max-w-full overflow-x-auto">
        <div className="lf-box" style={{ "--slot-size": slotSizeFor(columns) } as CSSProperties}>
          <table className="border-separate border-spacing-1.5" aria-label={`Slots in ${box.name}`}>
            <thead>
              <tr>
                <th aria-hidden />
                {Array.from({ length: columns }, (_, columnIndex) => (
                  <th key={columnIndex} scope="col" className="lf-box__head">{columnIndex + 1}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: rows }, (_, rowIndex) => {
                const row = rowIndex + 1;
                return (
                  <tr key={row}>
                    <th scope="row" className="lf-box__head pr-1">{rowLetters(row)}</th>
                    {Array.from({ length: columns }, (_, columnIndex) => {
                      const column = columnIndex + 1;
                      const key = slotKey(row, column);
                      const item = itemsBySlot.get(key);
                      const label = slotName(row, column, columns, box.slot_naming);
                      const isFound = key === foundKey;
                      return (
                        <td key={key} className="p-0">
                          <div
                            onMouseEnter={() => setHoveredLine(describeSlot(label, item, hiddenSlotKeys.has(key)))}
                            onFocus={() => setHoveredLine(describeSlot(label, item, hiddenSlotKeys.has(key)))}
                          >
                            {item ? (
                              <FilledSlot item={item} slotLabel={label} tint={tintFor(item)} isFound={isFound} onOpen={() => onOpenItem(item)} />
                            ) : hiddenSlotKeys.has(key) ? (
                              <HiddenSlot slotLabel={label} />
                            ) : (
                              <EmptySlot slot={{ slot_row: row, slot_column: column }} slotLabel={label} isFound={isFound} onSelect={onSelectEmptySlot} />
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {/* A fixed-height line instead of tooltips, so nothing flickers or jumps (Stagewise). */}
      <p className="lf-mono mt-2 h-5 truncate text-small text-muted-foreground" aria-live="polite" onMouseLeave={() => setHoveredLine(null)}>
        {hoveredLine ?? `${items.length + hiddenSlots.length} / ${rows * columns} filled · hover a slot to see what's in it`}
      </p>
    </DndContext>
  );
}

const SLOT_CLASSES = "flex h-[var(--slot-size)] w-[var(--slot-size)] flex-col overflow-hidden rounded-sm p-1 text-left text-[11px] leading-tight";

/** Bigger boxes get slightly smaller slots, so a whole box fits beside the add panel. */
function slotSizeFor(columns: number) {
  if (columns >= 12) return "44px";
  if (columns >= 10) return "50px";
  return "56px";
}

// The design system's "found" look: lilac slot with a ring, the only highlight on screen.
const FOUND_STYLE: CSSProperties = {
  background: "var(--lf-found)",
  color: "var(--lf-box)",
  boxShadow: "0 0 0 2px var(--lf-box), 0 0 0 4px var(--lf-found)",
};

// Status is a ring, never a fill, so the box colours and the status read at once.
const EXPIRY_RINGS = { expiring: "var(--lf-warning)", expired: "var(--lf-danger)" };

function describeSlot(slotLabel: string, item: ItemSummary | undefined, isHidden: boolean) {
  if (isHidden) return `${slotLabel} · in use by an item you can't see`;
  if (!item) return `${slotLabel} · empty · click to add`;
  return [
    slotLabel,
    item.name,
    item.owner_name,
    item.expiry_date && `exp ${formatDate(item.expiry_date)}`,
    formatQuantity(item.quantity, item.quantity_unit),
    item.status === "taken_out" && "taken out",
  ].filter(Boolean).join(" · ");
}

function FilledSlot({ item, slotLabel, tint, isFound, onOpen }: { item: ItemSummary; slotLabel: string; tint?: string; isFound: boolean; onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: `item-${item.id}`, data: { itemId: item.id } });
  const { role: draggableRole, ...dragAttributes } = attributes;
  void draggableRole; // It stays a normal button; dragging is an extra.
  const ring = item.expiry_state ? EXPIRY_RINGS[item.expiry_state] : null;
  const isTakenOut = item.status === "taken_out";
  const style: CSSProperties = {
    background: "var(--lf-box-slot)",
    color: ON_BOX_TEXT,
    ...(tint ? { borderTop: `4px solid ${tint}` } : {}),
    ...(isTakenOut ? { outline: `1.5px dashed ${ON_BOX_MUTED}`, outlineOffset: "-3px", opacity: 0.75 } : {}),
    ...(ring ? { boxShadow: `inset 0 0 0 2px ${ring}` } : {}),
    ...(isFound ? FOUND_STYLE : {}),
    ...(transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : {}),
  };
  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={onOpen}
      {...listeners}
      {...dragAttributes}
      aria-label={`${slotLabel}: ${item.name}${isTakenOut ? " (taken out)" : ""}${item.expiry_state ? ` (${item.expiry_state})` : ""}${isFound ? " (found)" : ""}`}
      style={style}
      className={cn(SLOT_CLASSES, "justify-between", isDragging && "z-10 shadow-lg")}
    >
      <span className="line-clamp-3 break-words font-bold">{item.name}</span>
      <span className="lf-mono text-[10px] opacity-80">{slotLabel}{isTakenOut ? " · out" : ""}{item.expiry_state === "expired" ? " · ✕" : item.expiry_state === "expiring" ? " · ◷" : ""}</span>
    </button>
  );
}

function EmptySlot({ slot, slotLabel, isFound, onSelect }: { slot: SlotPosition; slotLabel: string; isFound: boolean; onSelect: (slot: SlotPosition) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: `slot-${slot.slot_row}-${slot.slot_column}`, data: slot });
  const style: CSSProperties = isFound || isOver
    ? FOUND_STYLE
    : { background: "var(--lf-box-empty)", color: ON_BOX_MUTED, outline: `1px dashed ${ON_BOX_MUTED}55`, outlineOffset: "-1px" };
  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={() => onSelect(slot)}
      aria-label={`Empty slot ${slotLabel}. Add an item here.`}
      aria-pressed={isFound}
      style={style}
      className={cn(SLOT_CLASSES, "items-center justify-center lf-mono text-[10px] hover:outline-2 hover:outline-solid")}
    >
      {isFound ? <Plus aria-hidden className="h-5 w-5" /> : slotLabel}
    </button>
  );
}

function HiddenSlot({ slotLabel }: { slotLabel: string }) {
  return (
    <div
      title="In use by an item you can't see"
      aria-label={`${slotLabel}: in use (private)`}
      style={{ background: "var(--lf-box-slot)", color: ON_BOX_MUTED, opacity: 0.7 }}
      className={cn(SLOT_CLASSES, "items-center justify-center text-[10px]")}
    >
      <EyeOff aria-hidden className="h-4 w-4" /> <span className="lf-mono">{slotLabel}</span>
    </div>
  );
}

function groupNameFor(item: ItemSummary, colourBy: BoxGridProps["colourBy"]) {
  return colourBy === "type" ? item.item_type_name ?? "No type" : item.owner_name;
}

function colourTinter(items: ItemSummary[], colourBy: BoxGridProps["colourBy"]) {
  if (colourBy === "none") return () => undefined;
  const groupNames = [...new Set(items.map((item) => groupNameFor(item, colourBy)))];
  return (item: ItemSummary) => TINTS[groupNames.indexOf(groupNameFor(item, colourBy)) % TINTS.length];
}

/** What each colour means, plus the filled / empty / found key. */
export function BoxLegend({ items, colourBy }: { items: ItemSummary[]; colourBy: BoxGridProps["colourBy"] }) {
  const groupNames = colourBy === "none" ? [] : [...new Set(items.map((item) => groupNameFor(item, colourBy)))];
  const swatch = (colour: string, dashed = false) => (
    <span aria-hidden className="inline-block h-3 w-3 rounded-[3px]" style={{ background: colour, outline: dashed ? "1px dashed var(--lf-outline)" : undefined }} />
  );
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-small text-muted-foreground" aria-label="Key">
      <li className="flex items-center gap-1.5">{swatch("var(--lf-box-slot)")} Filled</li>
      <li className="flex items-center gap-1.5">{swatch("var(--lf-box-empty)", true)} Empty</li>
      <li className="flex items-center gap-1.5">{swatch("var(--lf-found)")} Found / chosen</li>
      {groupNames.map((groupName, index) => (
        <li key={groupName} className="flex items-center gap-1.5">{swatch(TINTS[index % TINTS.length]!)} {groupName}</li>
      ))}
    </ul>
  );
}
