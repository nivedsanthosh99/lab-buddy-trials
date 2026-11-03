/** Opens a file the API returned (a PDF in a new tab, or a CSV download). */
export function saveBlob(blob: Blob, fileName: string) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
}

export function openPdf(blob: Blob) {
  const objectUrl = URL.createObjectURL(blob);
  const newTab = window.open(objectUrl, "_blank", "noopener");
  if (!newTab) saveBlob(blob, "labels.pdf");
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}
