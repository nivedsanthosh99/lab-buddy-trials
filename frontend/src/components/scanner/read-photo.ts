/** Reads a code from a photo taken with the phone's own camera app. */
import { createCodeReader } from "./code-reader";

// Phone photos are 12+ megapixels; this is plenty for a code and far faster.
const LARGEST_PHOTO_SIDE = 1600;

export async function readCodeFromPhoto(photo: Blob): Promise<string | null> {
  const image = await loadImage(photo);
  if (!image) return null;
  const reader = await createCodeReader();
  const canvas = document.createElement("canvas");

  // The whole photo first, then its middle half enlarged, for a small code.
  for (const share of [1, 0.5]) {
    drawPart(image, canvas, share);
    const found = await reader.read(canvas);
    if (found) return found.text;
  }
  return null;
}

async function loadImage(photo: Blob): Promise<ImageBitmap | null> {
  try {
    return await createImageBitmap(photo);
  } catch {
    return null;
  }
}

function drawPart(image: ImageBitmap, canvas: HTMLCanvasElement, share: number) {
  const sourceWidth = image.width * share;
  const sourceHeight = image.height * share;
  const scale = Math.min(1, LARGEST_PHOTO_SIDE / Math.max(sourceWidth, sourceHeight));
  canvas.width = Math.round(sourceWidth * scale);
  canvas.height = Math.round(sourceHeight * scale);
  canvas
    .getContext("2d", { willReadFrequently: true })
    ?.drawImage(image, (image.width - sourceWidth) / 2, (image.height - sourceHeight) / 2, sourceWidth, sourceHeight, 0, 0, canvas.width, canvas.height);
}
