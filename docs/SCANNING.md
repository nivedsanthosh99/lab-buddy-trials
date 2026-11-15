# Scanning & Codes

How Lab Buddy prints and reads codes on tubes, boxes, racks and freezers.

**Core rule: codes are always read by the Lab Buddy scanner** (the in-app
camera scanner, or a USB/Bluetooth scanner typing into the app). Never by a
phone's own camera app. This means:

- A code holds **only a short ID**, not a URL. The ID can be tiny, so it fits
  on a vial.
- One code format everywhere: **Data Matrix (ECC 200)**.
- Permissions are checked every time, inside the app, by the person signed in.
- Scanning a label with a phone's own camera app just shows a meaningless
  string such as `7KX9M2QH`. That is intended: nothing about the item leaks.

---

## 1. What we print

### Code format: Data Matrix (ECC 200)
- **Smallest reliable 2D code.** A short ID fits in a 14×14 grid. At 0.25 mm
  per square that's 3.5 mm, or **about 4 mm with the blank border**. It fits
  on a cap-top label (about 9.5 mm) or the side of a 0.5–2 ml tube.
- **Industry standard for tubes.** Pre-barcoded tubes (FluidX, Thermo Matrix,
  Micronic) and rack scanners use it, so our labels and theirs work the same way.
- **Robust:** built-in Reed–Solomon error correction (frost, smudges,
  scratches), and it needs only a 1-square blank border. QR needs 4.
- Read by every 2D USB scanner and by our in-app scanner.

QR is not printed (bigger for the same data, and we don't need phone-camera
links). We still **read** QR and 1D barcodes for vendor labels (see §3).

### Short ID
- **8 characters**, digits + uppercase letters, using **Crockford Base32**
  (`0-9 A-Z` without `I L O U`). Example: `7KX9M2QH`.
- About 1 trillion IDs per lab, random (not sequential), so IDs can't be guessed or enumerated.
- **Optional 9th check character** (Crockford check symbol, on by default) so
  that a typed-in ID with one wrong character is caught. 9 characters still fit
  in 14×14.
- Only uppercase letters and digits, because USB scanners type like a keyboard
  and non-US keyboard layouts can change symbols (`/`, `:`, `-`) and swap
  letters (Y/Z on German keyboards).
- When typed by hand, input is forgiving: lowercase is accepted, `O`→`0`,
  `I`/`L`→`1`, spaces and hyphens are ignored. Labels print the ID in groups,
  `7KX9-M2QH`, for easier reading. The hyphen is never encoded in the code.

Capacity check (C40 / ASCII encoding): 8–9 characters need 7–8 data
codewords, which is the 14×14 symbol. 10–15 characters would need 16×16, so
we stay at 9 or fewer.

### Sizes per label type

| Label | Module (square) size | Symbol incl. border | Notes |
| --- | --- | --- | --- |
| Cap-top (≈9.5 mm round) | 0.25 mm | ≈4 mm | Flat surface, best for tiny tubes |
| Tube side (0.5–2 ml) | 0.25 mm | ≈4 mm | Keep the code under ⅓ of the tube's circumference so the curve doesn't distort it |
| Cryovial side (2–5 ml) | 0.33 mm | ≈5.3 mm | |
| Box / rack / shelf | 0.5–0.75 mm | ≈8–12 mm | Bigger so it scans from arm's length and through frost |

The **short ID is always printed as text** next to the code, so a damaged code
can still be typed in.

### Print rules
- **Line the squares up with the printer's dots.** Each square must be a whole
  number of printer dots (e.g. 3 dots at 300 dpi = 0.254 mm). The PDF
  generator takes the printer's dpi from the label template and rounds the
  module size to it. Otherwise squares print at uneven sizes and scans fail.
- **At least 300 dpi** for codes under about 6 mm. 203 dpi printers are only
  allowed for box/rack labels (the app warns if a template is too small for
  the printer). 600 dpi is better for cap-tops; 600 dpi laser printing on
  label sheets also works.
- Vector output in the PDF (no image scaling), black on white, no colour inversion.
- Recommended labels: polyester with a resin thermal-transfer ribbon,
  rated for liquid nitrogen and −80 °C, matte finish (less glare).
- **Test print:** each template has a "print test sheet" button with codes at
  every size, to check a printer before printing a whole box.

### Library
ReportLab's built-in Data Matrix generator **can't be used**: it only makes the
fixed 44×44 size (meant for Royal Mail). Options, to be confirmed in a short spike:
- **`ppf-datamatrix`**: pure Python, picks the smallest size automatically. We
  draw its square grid into the ReportLab PDF ourselves (also how we snap to the dot grid).
- **`pylibdmtx`**: wraps libdmtx; adds a system library to the container.

Preference: pure Python, to keep the single container simple.

---

## 2. How we read: the Lab Buddy scanner

### In-app camera scanner
- A **Scan** button on every screen (bottom bar on phones) opens the
  `/scan` page: a live camera view that keeps scanning, no shutter button.
- Decoder: **zxing-cpp compiled to WebAssembly** (`zxing-wasm`). It reads
  small and curved Data Matrix codes better than the older JavaScript ZXing port.
- Built for tiny codes: rear camera, highest resolution, scans only a box in the
  middle of the view (faster and fewer wrong reads), torch toggle, zoom slider,
  tap to focus, a hint to "move back a little" when the camera can't focus up close.
- Success = short vibration + beep + the item opens. **Continuous mode** for
  scanning a whole box in a row (each scan is added to a list, no page change).
- **Install as an app (PWA):** "Add to home screen" puts the scanner one tap
  away, so a scan stays within the 3-taps-at-the-freezer rule.
- **Camera needs HTTPS** (browsers only allow the camera on HTTPS or
  `localhost`). Cloud deploys already have HTTPS. For a lab PC on the local
  network, the install guide sets up HTTPS (Caddy). The app shows a clear
  message on plain HTTP instead of a broken camera.

### USB / Bluetooth scanners
- Any **2D imager** scanner in keyboard mode (USB HID), e.g. Zebra DS2208,
  Honeywell Voyager 1470g / Xenon 1950g, Datalogic QuickScan. **1D laser
  scanners can't read Data Matrix**, so the docs list only 2D models.
- Set the scanner to send **Enter** after each scan (most do by default).
- **Global scanner capture:** anywhere in the app, characters typed very fast
  (under ~30 ms apart) and ending in Enter are treated as a scan, not typing.
  If the cursor is in a text field that accepts a code (e.g. search), the scan
  goes there instead.
- Same lookup and same result screens as the camera scanner.
- **Kiosk mode** (Scanner / kiosk role, see [PERMISSIONS.md](PERMISSIONS.md)):
  a tablet by the freezer with a USB scanner, always on the scan screen.

### Not supported
- Phone camera apps, Google Lens, etc. Codes contain no URL, so they open nothing.
- Deep links from a printed code.

---

## 3. What happens after a scan

1. **Clean up** the value: trim, drop scanner prefixes/suffixes, uppercase,
   apply the forgiving rules from §1 for our own IDs.
2. **Look it up** in one `Code` table per lab. It holds both our short IDs and
   external barcodes (vendor and pre-barcoded tubes), each pointing to an item,
   box or storage node. Our IDs and tube barcodes are **unique per lab**, so
   a scan never matches two things. The one exception is a product barcode
   (EAN/UPC on a reagent bottle), which is the same on every bottle of that
   product: it shows the list of matching items. Barcode is an attribute, not
   the identity: an item can have its own ID and an external barcode.
3. **Check access** for the signed-in user:
   - Has access → open the item / box / location (or, in continuous mode, add it to the list).
   - No access → "You don't have access to this box. Ask *Organoid team* for
     access." No contents are shown.
   - Not signed in → if the item has a public link, show only the fields it
     allows (§4); otherwise login, then continue with the scan.
4. **Unknown code** → "Not in Lab Buddy yet": **add to the pending queue**
   (scan now, fill in later), **link to an existing item** (e.g. a pre-barcoded
   tube), or create a new item with this barcode.

Formats **read**: Data Matrix, QR, Code 128, and EAN/UPC (vendor reagent
labels). Format **printed**: Data Matrix only.

### Bench actions after a scan
Scan → **Take**, **Put back**, **Used up**, **Move** (scan the box, then
tap the slot), all from the result screen. Scanning a box opens its grid.
Scanning a box and then a tube puts the tube in that box.

---

## 4. Privacy & public links

- A code holds only a random ID: no name, owner or data. Losing a tube shows nothing.
- Revoking access is done on the server. Labels never need reprinting.
- **Public links** (off by default, see [PERMISSIONS.md](PERMISSIONS.md))
  are separate URLs that the owner copies and shares. They are never printed in
  a code. A signed-out person using the Lab Buddy scanner on an item with a
  public link sees only the fields that link allows.

---

## 5. v1 vs. later

- **v1:** Data Matrix labels (PDF), short IDs, in-app camera scanner (PWA),
  global USB scanner capture, kiosk mode, external barcodes, pending queue,
  continuous scanning, test sheet.
- **v1.1:** rack-scanner CSV import (Ziath/FluidX), optional Code 128 side
  label for labs stuck with 1D-only scanners.
- **v2:** direct ZPL / Brother / DYMO printing with the same dot-grid snapping;
  offline scan queue.
