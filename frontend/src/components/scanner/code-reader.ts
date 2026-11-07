/**
 * Reads QR codes, Data Matrix and Code 128 from a picture, with the best
 * reader the device has:
 *
 * 1. The browser's own detector (Chrome on Android, Chromebooks, Macs): it
 *    runs in the phone's native code and is fastest.
 * 2. zxing-wasm: the C++ ZXing library compiled to WebAssembly. Fast, and
 *    it finds a Data Matrix anywhere in the picture, even with text beside it.
 * 3. The JavaScript ZXing port, if WebAssembly can't run. Slower, and it only
 *    finds a Data Matrix in the middle of the picture with space around it.
 */
import { BrowserMultiFormatReader } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";
import { prepareZXingModule, readBarcodes, type ReaderOptions } from "zxing-wasm/reader";
import readerWasmUrl from "zxing-wasm/reader/zxing_reader.wasm?url";

// Only the codes LabFetch labels and tube makers use. Fewer formats = faster.
const NATIVE_FORMATS = ["qr_code", "data_matrix", "code_128"];
const WASM_OPTIONS: ReaderOptions = { formats: ["QRCode", "DataMatrix", "Code128"], maxNumberOfSymbols: 1, tryInvert: false };
const ZXING_JS_FORMATS = [BarcodeFormat.QR_CODE, BarcodeFormat.DATA_MATRIX, BarcodeFormat.CODE_128];

export type CodeReader = {
  /** The text of a code in the picture, or null when there's none. */
  read: (picture: HTMLCanvasElement) => Promise<string | null>;
  name: string;
};

let cachedReader: Promise<CodeReader> | null = null;

/** The best reader this device has. Worked out once, then reused. */
export function createCodeReader(): Promise<CodeReader> {
  cachedReader ??= chooseReader();
  return cachedReader;
}

async function chooseReader(): Promise<CodeReader> {
  return (await nativeReader()) ?? (await wasmReader()) ?? javascriptReader();
}

/** The browser's own detector. Not yet in TypeScript's types. */
type NativeDetector = { detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]> };
type NativeDetectorClass = { new (options: { formats: string[] }): NativeDetector; getSupportedFormats: () => Promise<string[]> };

async function nativeReader(): Promise<CodeReader | null> {
  const Detector = (window as unknown as { BarcodeDetector?: NativeDetectorClass }).BarcodeDetector;
  if (!Detector) return null;
  try {
    const supported = await Detector.getSupportedFormats();
    // Data Matrix matters most (small vials and caps); without it, use ZXing.
    if (!supported.includes("qr_code") || !supported.includes("data_matrix")) return null;
    const detector = new Detector({ formats: NATIVE_FORMATS.filter((format) => supported.includes(format)) });
    return {
      name: "the phone's built-in code reader",
      read: async (picture) => (await detector.detect(picture).catch(() => []))[0]?.rawValue ?? null,
    };
  } catch {
    return null;
  }
}

async function wasmReader(): Promise<CodeReader | null> {
  try {
    // Served by LabFetch itself (not a CDN), and only downloaded when the camera opens.
    await prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith(".wasm") ? readerWasmUrl : prefix + path) }, fireImmediately: true });
    return {
      name: "ZXing (WebAssembly)",
      read: async (picture) => {
        const pixels = picture.getContext("2d", { willReadFrequently: true })?.getImageData(0, 0, picture.width, picture.height);
        if (!pixels) return null;
        const results = await readBarcodes(pixels, WASM_OPTIONS);
        return results.find((result) => result.isValid)?.text ?? null;
      },
    };
  } catch {
    return null; // WebAssembly blocked or unsupported: use the JavaScript reader.
  }
}

function javascriptReader(): CodeReader {
  const hints = new Map<DecodeHintType, unknown>([[DecodeHintType.POSSIBLE_FORMATS, ZXING_JS_FORMATS]]);
  const reader = new BrowserMultiFormatReader(hints);
  return {
    name: "ZXing (JavaScript)",
    read: async (picture) => {
      try {
        return reader.decodeFromCanvas(picture).getText();
      } catch {
        return null; // No code in this picture.
      }
    },
  };
}
