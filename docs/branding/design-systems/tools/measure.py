import json, numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
idx = json.load(open("/tmp/fonts/index.json"))
PAIRS = [("0","O"),("1","l"),("l","I"),("1","I"),("8","B"),("5","S"),("2","Z"),("rn","m")]
def bitmap(font, s, W, H):
    im = Image.new("L", (W, H), 0); d = ImageDraw.Draw(im)
    bbox = d.textbbox((0, 0), s, font=font, anchor="ls")
    w = bbox[2]-bbox[0]
    d.text(((W-w)/2 - bbox[0], H*0.78), s, font=font, fill=255, anchor="ls")
    return np.asarray(im, dtype=float)/255
def dist(path, size):
    f = ImageFont.truetype(path, size); W, H = size*3, int(size*1.6)
    res = {}
    for a, b in PAIRS:
        A, B = bitmap(f, a, W, H), bitmap(f, b, W, H)
        res[a+"/"+b] = float(np.abs(A-B).sum() / max(1e-6, np.maximum(A, B).sum()))
    return res
R = {}
for kind in ("sans", "mono"):
    for fam in idx[kind]:
        p = idx["paths"][fam]; t = TTFont(p); upm = t["head"].unitsPerEm; os2 = t["OS/2"]
        xh = getattr(os2, "sxHeight", 0) or 0; cap = getattr(os2, "sCapHeight", 0) or 0
        small = dist(p, 14); big = dist(p, 64)
        pairs = [k for k in small if not (kind == "mono" and k == "rn/m")]
        worst = min(pairs, key=lambda k: small[k])
        R[fam] = dict(kind=kind, xh=round(xh/upm, 3), xcap=round(xh/cap, 3) if cap else None,
                      worst=worst, worst_small=round(small[worst], 3),
                      mean_small=round(sum(small[k] for k in pairs)/len(pairs), 3),
                      big={k: round(v, 3) for k, v in big.items()}, small={k: round(v, 3) for k, v in small.items()})
json.dump(R, open("/tmp/fonts/metrics.json", "w"), indent=1)
for kind in ("sans", "mono"):
    print("\n", kind.upper(), "font  xh/em  x/cap  worst-pair  worst@14px  mean@14px  0/O@14 1/l 1/I l/I")
    for fam, r in sorted(R.items(), key=lambda kv: -kv[1]["worst_small"]):
        if r["kind"] != kind: continue
        s = r["small"]
        print(f"{fam:28s} {r['xh']:.3f} {r['xcap'] or 0:.3f} {r['worst']:6s} {r['worst_small']:.3f} {r['mean_small']:.3f}  {s['0/O']:.2f} {s['1/l']:.2f} {s['1/I']:.2f} {s['l/I']:.2f}")
