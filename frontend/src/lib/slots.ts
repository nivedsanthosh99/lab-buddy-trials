/** Slot names like "A1", matching the server's apps/storage/slots.py. */

export function rowLetters(row: number): string {
  let letters = "";
  let remaining = row;
  while (remaining > 0) {
    const remainder = (remaining - 1) % 26;
    letters = String.fromCharCode(65 + remainder) + letters;
    remaining = Math.floor((remaining - 1) / 26);
  }
  return letters;
}

export function slotName(row: number, column: number, columns: number, naming: "letter_number" | "numbers" = "letter_number"): string {
  if (naming === "numbers") return String((row - 1) * columns + column);
  return `${rowLetters(row)}${column}`;
}

export function slotKey(row: number, column: number): string {
  return `${row}:${column}`;
}

/** "B3" → { slot_row: 2, slot_column: 3 }, or null if it isn't a slot in this box. */
export function parseSlotName(text: string, rows: number, columns: number): { slot_row: number; slot_column: number } | null {
  const cleaned = text.trim().toUpperCase();
  if (/^\d+$/.test(cleaned)) {
    const position = Number(cleaned);
    if (position < 1 || position > rows * columns) return null;
    return { slot_row: Math.floor((position - 1) / columns) + 1, slot_column: ((position - 1) % columns) + 1 };
  }
  const match = /^([A-Z]{1,2})\s*-?\s*(\d{1,3})$/.exec(cleaned);
  if (!match) return null;
  const [, letters = "", columnText = ""] = match;
  const row = [...letters].reduce((total, letter) => total * 26 + (letter.charCodeAt(0) - 64), 0);
  const column = Number(columnText);
  return row >= 1 && row <= rows && column >= 1 && column <= columns ? { slot_row: row, slot_column: column } : null;
}
