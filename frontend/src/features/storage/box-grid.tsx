import { DndContext, useDraggable, useDroppable, type DragEndEvent } from "@dnd-kit/core";
import { EyeOff, Plus } from "lucide-react";
import { Link } from "react-router";

import type { ItemSummary, SlotPosition, StorageNode } from "@/api/types";
import { cn } from "@/lib/cn";
import { rowLetters, slotKey, slotName } from "@/lib/slots";

type BoxGridProps = {
  box: StorageNode;
  items: ItemSummary[];
  hiddenSlots: SlotPosition[];
  selectedSlot: SlotPosition | null;
  colourBy: "none" | "type" | "owner";
  onSelectEmptySlot: (slot: SlotPosition) => void;
  onMoveItem: (itemId: number, slot: SlotPosition) => void;
};

// Eight distinct, colour-blind-safe tints. The legend always shows the text too.
const TINTS = ["#dbeafe", "#fde68a", "#bbf7d0", "#fbcfe8", "#ddd6fe", "#fed7aa", "#a5f3fc", "#e5e7eb"];

/**
 * The box as a grid of slots. Click an empty slot to add, click a tube to
 * open it, or drag a tube to another empty slot to move it.
 * Empty slots have a dashed border; filled slots a solid one.
 */
export function BoxGrid({ box, items, hiddenSlots, selectedSlot, colourBy, onSelectEmptySlot, onMoveItem }: BoxGridProps) {
  const rows = box.rows ?? 0;
  const columns = box.columns ?? 0;
  const itemsBySlot = new Map(items.filter((item) => item.location?.slot_row).map((item) => [slotKey(item.location!.slot_row!, item.location!.slot_column!), item]));
  const hiddenSlotKeys = new Set(hiddenSlots.map((slot) => slotKey(slot.slot_row, slot.slot_column)));
  const tintFor = colourTinter(items, colourBy);

  const handleDragEnd = (event: DragEndEvent) => {
    const targetSlot = event.over?.data.current as SlotPosition | undefined;
    const itemId = event.active.data.current?.itemId as number | undefined;
    if (targetSlot && itemId) onMoveItem(itemId, targetSlot);
  };

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-1" aria-label={`Slots in ${box.name}`}>
          <thead>
            <tr>
              <th aria-hidden />
              {Array.from({ length: columns }, (_, columnIndex) => (
                <th key={columnIndex} scope="col" className="text-xs font-semibold text-ink-muted">{columnIndex + 1}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }, (_, rowIndex) => {
              const row = rowIndex + 1;
              return (
                <tr key={row}>
                  <th scope="row" className="pr-1 text-xs font-semibold text-ink-muted">{rowLetters(row)}</th>
                  {Array.from({ length: columns }, (_, columnIndex) => {
                    const column = columnIndex + 1;
                    const key = slotKey(row, column);
                    const item = itemsBySlot.get(key);
                    const name = slotName(row, column, columns, box.slot_naming);
                    const isSelected = selectedSlot?.slot_row === row && selectedSlot?.slot_column === column;
                    return (
                      <td key={key} className="p-0">
                        {item ? (
                          <FilledSlot item={item} slotLabel={name} tint={tintFor(item)} />
                        ) : hiddenSlotKeys.has(key) ? (
                          <HiddenSlot slotLabel={name} />
                        ) : (
                          <EmptySlot slot={{ slot_row: row, slot_column: column }} slotLabel={name} isSelected={isSelected} onSelect={onSelectEmptySlot} />
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </DndContext>
  );
}

const SLOT_SIZE = "h-14 w-14 sm:h-16 sm:w-16";

function FilledSlot({ item, slotLabel, tint }: { item: ItemSummary; slotLabel: string; tint?: string }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: `item-${item.id}`, data: { itemId: item.id } });
  // Keep it announced as a link (it opens the item); dragging is an extra.
  const { role: draggableRole, ...dragAttributes } = attributes;
  void draggableRole;
  const style = { ...(tint ? { backgroundColor: tint, color: "#17201e" } : {}), ...(transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : {}) };
  return (
    <Link
      ref={setNodeRef}
      to={`/items/${item.id}`}
      {...listeners}
      {...dragAttributes}
      aria-label={`${slotLabel}: ${item.name}${item.status === "taken_out" ? " (taken out)" : ""}`}
      style={style}
      className={cn(
        SLOT_SIZE,
        "flex flex-col justify-between overflow-hidden rounded-control border border-line-strong bg-brand-soft p-1 text-left text-[11px] leading-tight",
        item.status === "taken_out" && "opacity-60",
        isDragging && "z-10 shadow-lg",
      )}
    >
      <span className="line-clamp-3 break-words font-semibold">{item.name}</span>
      <span className="text-[10px] text-ink-muted">{slotLabel}{item.status === "taken_out" ? " · out" : ""}</span>
    </Link>
  );
}

function EmptySlot({ slot, slotLabel, isSelected, onSelect }: { slot: SlotPosition; slotLabel: string; isSelected: boolean; onSelect: (slot: SlotPosition) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: `slot-${slot.slot_row}-${slot.slot_column}`, data: slot });
  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={() => onSelect(slot)}
      aria-label={`Empty slot ${slotLabel}. Add an item here.`}
      aria-pressed={isSelected}
      className={cn(
        SLOT_SIZE,
        "flex items-center justify-center rounded-control border border-dashed border-line-strong text-[10px] text-ink-muted hover:border-brand hover:text-brand",
        (isOver || isSelected) && "border-2 border-brand bg-brand-soft text-brand",
      )}
    >
      {isSelected ? <Plus aria-hidden className="h-5 w-5" /> : slotLabel}
    </button>
  );
}

function HiddenSlot({ slotLabel }: { slotLabel: string }) {
  return (
    <div title="In use by an item you can't see" aria-label={`${slotLabel}: in use (private)`} className={cn(SLOT_SIZE, "flex flex-col items-center justify-center rounded-control border border-line bg-canvas text-[10px] text-ink-muted")}>
      <EyeOff aria-hidden className="h-4 w-4" /> {slotLabel}
    </div>
  );
}

function colourTinter(items: ItemSummary[], colourBy: BoxGridProps["colourBy"]) {
  if (colourBy === "none") return () => undefined;
  const groupNameOf = (item: ItemSummary) => (colourBy === "type" ? item.item_type_name ?? "No type" : item.owner_name);
  const groupNames = [...new Set(items.map(groupNameOf))];
  return (item: ItemSummary) => TINTS[groupNames.indexOf(groupNameOf(item)) % TINTS.length];
}

export function ColourLegend({ items, colourBy }: { items: ItemSummary[]; colourBy: BoxGridProps["colourBy"] }) {
  if (colourBy === "none") return null;
  const groupNameOf = (item: ItemSummary) => (colourBy === "type" ? item.item_type_name ?? "No type" : item.owner_name);
  const groupNames = [...new Set(items.map(groupNameOf))];
  return (
    <ul className="flex flex-wrap gap-3 text-sm" aria-label="Colour key">
      {groupNames.map((groupName, index) => (
        <li key={groupName} className="flex items-center gap-1">
          <span aria-hidden className="h-3 w-3 rounded-sm border border-line-strong" style={{ backgroundColor: TINTS[index % TINTS.length] }} />
          {groupName}
        </li>
      ))}
    </ul>
  );
}
