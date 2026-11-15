/**
 * The walkthrough for each page. Steps whose part isn't on screen (a phone
 * without the sidebar, a box page without "Inside") are skipped.
 */
import type { Tour, TourStep } from "./tour-types";

const findYourWay: TourStep[] = [
  { target: ["nav", "nav-menu"], title: "Getting around", text: "Everything is in this menu: Work (search, storage, scanning), Make (labels), Flow (pending scans, imports) and Oversight (people and access).", gesture: "tap" },
  { target: "search", title: "Search anything", text: "Type a name, an ID, a lot number or another name. Press / on the keyboard to jump here from any page.", gesture: "type" },
  { target: "add", title: "Add things", text: "+ adds an item. The arrow beside it has more: many items at once as a sheet, scanning in, importing a spreadsheet.", gesture: "tap" },
  { target: "scan-button", title: "Scan", text: "On a phone, this scans a label with the camera from any page.", gesture: "tap" },
  { target: "tour", title: "Help on every page", text: "Press “Show me how” on any page for a walkthrough of that page." },
];

const TOURS: { matches: (path: string) => boolean; tour: Tour }[] = [
  {
    matches: (path) => path === "/",
    tour: {
      name: "the dashboard",
      steps: [
        { target: "dashboard-stats", title: "Your lab at a glance", text: "How many items there are, what's taken out, what's low or expiring." },
        { target: "dashboard-storage", title: "Storage", text: "Each freezer or fridge, and how full its boxes are. Click one to open it.", gesture: "tap" },
        { target: "dashboard-attention", title: "Needs attention", text: "Things to act on: expiring items, low stock, tubes scanned but not yet named. Every row opens what it's about.", gesture: "tap" },
        { target: "dashboard-activity", title: "Recent activity", text: "What happened lately: items added, moved, taken out or used up." },
        ...findYourWay,
      ],
    },
  },
  {
    matches: (path) => path === "/search",
    tour: {
      name: "search",
      steps: [
        { target: "search-input", title: "Search", text: "Results update as you type. Capitals, spaces and hyphens don't matter, and other names count too.", gesture: "type" },
        { target: "search-facets", title: "Narrow it down", text: "Tick a type, a status or a place to filter. The numbers show how many match.", gesture: "tap" },
        { target: "search-results", title: "Results", text: "Click a name to open it; click the place to open its box with the tube highlighted. Column headers sort.", gesture: "tap" },
        { target: "search-results", title: "Labels for many at once", text: "Tick items on the left, then “Add to label queue” prints all their labels together." },
      ],
    },
  },
  {
    matches: (path) => path === "/storage",
    tour: {
      name: "storage",
      steps: [
        { target: "storage-views", title: "Three ways to look", text: "Layout shows things as they sit, List as a table, Tree as a list you open in place, down to the tubes.", gesture: "tap" },
        { target: "storage-units", title: "Your freezers and fridges", text: "Click one to go inside: shelves, racks, boxes, then the tubes in each box.", gesture: "tap" },
        { target: "storage-add", title: "Add storage", text: "Add a freezer, fridge or cabinet. Ready-made layouts set up shelves and racks in under a minute.", gesture: "tap" },
      ],
    },
  },
  {
    matches: (path) => /^\/storage\/\d+$/.test(path),
    tour: {
      name: "this location",
      steps: [
        { target: "storage-back", title: "Going back", text: "One step up, to the place this one is in. The path beside it jumps further up.", gesture: "tap" },
        { target: "box-grid", title: "The box from above", text: "Each square is a slot. Click an empty one to add a tube there; drag a tube to move it; click a tube to see it.", gesture: "drag" },
        { target: "quick-add", title: "Add tubes quickly", text: "Type a name and press Enter: it saves and moves to the next free slot, ready for the next tube.", gesture: "type" },
        { target: "storage-views", title: "Three ways to look", text: "Layout shows what's inside as it sits; List as a table; Tree opens in place.", gesture: "tap" },
        { target: "layout-edit", title: "Arrange it", text: "Edit layout to drag shelves or racks into place, line them up, or press + on any side to add an identical empty copy.", gesture: "tap" },
        { target: "labels-menu", title: "Labels", text: "Put labels for every tube here, or for this box itself, into the label queue.", gesture: "tap" },
      ],
    },
  },
  {
    matches: (path) => /^\/items\/\d+$/.test(path),
    tour: {
      name: "this item",
      steps: [
        { target: "item-header", title: "The item", text: "Its type, name, status and ID. The QR code opens this page from a phone." },
        { target: "item-actions", title: "Do something with it", text: "Take it out, put it back, use some, move it, or add its label to the queue.", gesture: "tap" },
        { target: "item-location", title: "Where it is", text: "Each step of the way to it. Click the box to open it with this tube highlighted.", gesture: "tap" },
      ],
    },
  },
  {
    matches: (path) => path === "/scan",
    tour: {
      name: "scanning",
      steps: [
        { target: "scan-camera", title: "Scan with the camera", text: "Point at a label and hold it in the box. A green outline shows the code was read; the item then opens.", gesture: "tap" },
        { target: "scan-type", title: "Or type a code", text: "Type or paste an ID or barcode. USB barcode scanners work on every page without this.", gesture: "type" },
        { target: "scan-live-link", title: "Scan into a list on your computer", text: "Start a live list on your computer, then scan with your phone: each code appears there as you go.", gesture: "tap" },
      ],
    },
  },
  {
    matches: (path) => path === "/scan/live",
    tour: {
      name: "live scan lists",
      steps: [
        { target: "live-start", title: "Start a list", text: "Then open Scan on your phone, signed in as you. Every code it reads appears here.", gesture: "tap" },
        { target: "live-table", title: "The list", text: "Newest at the top, with where each item is. Add them all to the label queue, or copy the list into Excel." },
        { target: "live-save", title: "Save it", text: "Give it a name to keep it. Unsaved lists are cleared when you start a new one.", gesture: "type" },
        { target: "live-saved", title: "Saved lists", text: "Open a saved list to look at it again, copy it or print its labels.", gesture: "tap" },
      ],
    },
  },
  {
    matches: (path) => path === "/labels",
    tour: {
      name: "the label queue",
      steps: [
        { target: "label-templates", title: "Choose a template", text: "Each picture is your own label on that template. Click one to use it.", gesture: "tap" },
        { target: "label-preview", title: "Check every label", text: "Each label as it will print. A dot means a field is empty for that item." },
        { target: "label-print", title: "Print them all", text: "One PDF for the whole queue. Afterwards you say whether they printed, and only then do they leave the queue.", gesture: "tap" },
        { target: "label-queue-list", title: "What's waiting", text: "Take things off with ×. Add more from any item, a search or a box." },
      ],
    },
  },
  {
    matches: (path) => path.startsWith("/labels/designer"),
    tour: {
      name: "the label maker",
      steps: [
        { target: "designer-size", title: "Label size and printer", text: "Pick the label you bought and your printer's resolution: codes are fitted to the printer's dots.", gesture: "tap" },
        { target: "designer-palette", title: "Put things on the label", text: "Click a field, a QR code or text to add it. It goes into free space.", gesture: "tap" },
        { target: "designer-canvas", title: "Arrange", text: "Drag to move, pull the corner to resize. Things never overlap: they slide along whatever is in the way.", gesture: "drag" },
        { target: "designer-inspector", title: "Fine-tune", text: "Text size and style, what a code holds, exact positions, and how sharp a code will print." },
        { target: "designer-save", title: "Save", text: "Each save is a new version; every print remembers which version it used.", gesture: "tap" },
      ],
    },
  },
  {
    matches: (path) => path === "/items/sheet",
    tour: {
      name: "the sheet",
      steps: [
        { target: "sheet-grid", title: "Type like in Excel", text: "Arrow keys, Tab and Enter move; paste from Excel; Ctrl+D fills down; drag the corner to count on (Tube 01, Tube 02…).", gesture: "type" },
        { target: "sheet-shortcuts", title: "All the shortcuts", text: "Keyboard shortcuts and the formulas you can use, like =A2&\"-\"&B2.", gesture: "tap" },
        { target: "sheet-save", title: "Save", text: "Nothing is saved until every row is fine; rows with a problem get a ⚠ and the reason.", gesture: "tap" },
      ],
    },
  },
];

/** The walkthrough for the page at `path`, or the general one. */
export function tourFor(path: string): Tour {
  return TOURS.find((entry) => entry.matches(path))?.tour ?? { name: "LabFetch", steps: findYourWay };
}
