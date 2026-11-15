import type { LabelShape, LabelStock, LabelTemplate } from "@/api/types";

export type StockFields = Pick<
  LabelTemplate,
  | "stock_key" | "shape" | "label_width_mm" | "label_height_mm" | "printable_width_mm" | "layout"
  | "page_width_mm" | "page_height_mm" | "columns" | "rows" | "margin_top_mm" | "margin_left_mm" | "gap_horizontal_mm" | "gap_vertical_mm"
>;

/** A stock's size, shape and page layout (a sheet of labels, or one label per page). Mirrors the server. */
export function stockSettings(stock: LabelStock): StockFields {
  const base = {
    stock_key: stock.key,
    shape: stock.shape,
    label_width_mm: String(stock.width_mm),
    label_height_mm: String(stock.height_mm),
    printable_width_mm: stock.printable_width_mm ? String(stock.printable_width_mm) : null,
  };
  if (stock.sheet) {
    const sheet = stock.sheet;
    return {
      ...base, layout: "sheet",
      page_width_mm: String(sheet.page_width_mm), page_height_mm: String(sheet.page_height_mm), columns: sheet.columns, rows: sheet.rows,
      margin_top_mm: String(sheet.margin_top_mm), margin_left_mm: String(sheet.margin_left_mm),
      gap_horizontal_mm: String(sheet.gap_horizontal_mm), gap_vertical_mm: String(sheet.gap_vertical_mm),
    };
  }
  return { ...base, ...singleLabelPages(stock.width_mm, stock.height_mm) };
}

/** A custom size, printed one label per page (for label printers). */
export function customStockSettings(widthMm: number, heightMm: number, shape: LabelShape, printableWidthMm: number | null): StockFields {
  return {
    stock_key: "", shape,
    label_width_mm: String(widthMm), label_height_mm: String(heightMm),
    printable_width_mm: shape === "wrap" && printableWidthMm ? String(printableWidthMm) : null,
    ...singleLabelPages(widthMm, heightMm),
  };
}

function singleLabelPages(widthMm: number, heightMm: number) {
  return {
    layout: "roll" as const, page_width_mm: String(widthMm), page_height_mm: String(heightMm), columns: 1, rows: 1,
    margin_top_mm: "0", margin_left_mm: "0", gap_horizontal_mm: "0", gap_vertical_mm: "0",
  };
}
