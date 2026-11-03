export const STORAGE_KINDS: { value: string; label: string; holdsItemsInSlots?: boolean }[] = [
  { value: "freezer", label: "Freezer" },
  { value: "fridge", label: "Fridge" },
  { value: "dewar", label: "Liquid nitrogen dewar" },
  { value: "cabinet", label: "Cabinet" },
  { value: "room", label: "Room" },
  { value: "rack", label: "Rack" },
  { value: "shelf", label: "Shelf" },
  { value: "drawer", label: "Drawer" },
  { value: "box", label: "Box (with slots)", holdsItemsInSlots: true },
  { value: "pouch", label: "Pouch or bag (no slots)" },
  { value: "other", label: "Other" },
];

export const CONTAINER_KINDS = new Set(["box", "pouch"]);

export function kindLabel(kind: string): string {
  return STORAGE_KINDS.find((storageKind) => storageKind.value === kind)?.label ?? kind;
}
