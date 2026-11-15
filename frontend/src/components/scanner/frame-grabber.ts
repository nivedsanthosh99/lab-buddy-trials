/**
 * Copies part of the live camera picture into a small canvas for decoding.
 *
 * Decoding a full 4K frame takes long; the centre box (where the guide on
 * screen is) holds the code anyway, at up to `largestSide` px across.
 * Every few frames the whole picture is tried too, for a code held off-centre.
 */

// The guide box: this share of the picture's shorter side, centred.
export const GUIDE_BOX_SHARE = 0.6;
/** Where the decoded picture came from in the video: its top-left corner and how much it was shrunk. */
export type FrameSource = { x: number; y: number; scale: number };

export function grabFrame(video: HTMLVideoElement, canvas: HTMLCanvasElement, wholePicture: boolean, largestSide: number): FrameSource | null {
  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) return null;

  const cropSide = Math.min(width, height) * GUIDE_BOX_SHARE;
  const source = wholePicture
    ? { x: 0, y: 0, width, height }
    : { x: (width - cropSide) / 2, y: (height - cropSide) / 2, width: cropSide, height: cropSide };
  const scale = Math.min(1, largestSide / Math.max(source.width, source.height));
  canvas.width = Math.round(source.width * scale);
  canvas.height = Math.round(source.height * scale);

  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(video, source.x, source.y, source.width, source.height, 0, 0, canvas.width, canvas.height);
  return { x: source.x, y: source.y, scale };
}

/**
 * Turns corners in the decoded picture into positions on the video as shown
 * on screen (a square that crops the video's sides, like CSS object-fit: cover).
 */
export function cornersOnScreen(corners: { x: number; y: number }[], source: FrameSource, video: HTMLVideoElement) {
  const shownSize = video.clientWidth;
  const coverScale = Math.max(shownSize / video.videoWidth, shownSize / video.videoHeight);
  const offsetX = (shownSize - video.videoWidth * coverScale) / 2;
  const offsetY = (shownSize - video.videoHeight * coverScale) / 2;
  return corners.map((corner) => ({
    x: offsetX + (source.x + corner.x / source.scale) * coverScale,
    y: offsetY + (source.y + corner.y / source.scale) * coverScale,
  }));
}
