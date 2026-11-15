/**
 * Cells on the clipboard are tab-separated text, the format Excel and Google
 * Sheets use. Cells with tabs, line breaks or quotes are wrapped in quotes.
 */

export function cellsToClipboardText(rows: string[][]): string {
  return rows.map((row) => row.map(quoteIfNeeded).join("\t")).join("\r\n");
}

function quoteIfNeeded(value: string): string {
  return /[\t\r\n"]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function clipboardTextToCells(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let isInQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (isInQuotes) {
      if (character === '"' && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (character === '"') {
        isInQuotes = false;
      } else {
        cell += character;
      }
    } else if (character === '"' && cell === "") {
      isInQuotes = true;
    } else if (character === "\t") {
      row.push(cell);
      cell = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}
