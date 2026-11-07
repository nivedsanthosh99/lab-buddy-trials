/**
 * Copies part of the live camera picture into a small canvas for decoding.
 *
 * Decoding a full 1920×1080 frame takes long; the centre box (where the guide
 * on screen is) holds the code anyway, and at most ~720 px across is plenty.
 * Every few frames the whole picture is tried too, for a code held off-centre.
 */

// The guide box: this share of the picture's shorter side, centred.
export const GUIDE_BOX_SHARE = 0.6;
const LARGEST_DECODE_SIDE = 720;

export function grabFrame(video: HTMLVideoElement, canvas: HTMLCanvasElement, wholePicture: boolean): boolean {
  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) return false;

  const cropSide = Math.min(width, height) * GUIDE_BOX_SHARE;
  const source = wholePicture
    ? { x: 0, y: 0, width, height }
    : { x: (width - cropSide) / 2, y: (height - cropSide) / 2, width: cropSide, height: cropSide };
  const scale = Math.min(1, LARGEST_DECODE_SIDE / Math.max(source.width, source.height));
  canvas.width = Math.round(source.width * scale);
  canvas.height = Math.round(source.height * scale);

  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return false;
  context.drawImage(video, source.x, source.y, source.width, source.height, 0, 0, canvas.width, canvas.height);
  return true;
}
