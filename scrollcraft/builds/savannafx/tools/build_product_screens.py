#!/usr/bin/env python3
"""Crops the product captures into the product rail images.

    python3 scrollcraft/builds/savannafx/tools/build_product_screens.py <capture-dir>

web-<id>.png (16:10 dashboard capture) gives the wide desktop image.
mobile-<id>.png (390 x 844 app capture at any scale) gives the square phone
image. Without a mobile capture the phone image is cut from the web one.

Boxes are (left, top, right, bottom) in each source's reference frame. A box
that does not match the target ratio is centred on a fill taken from its
top-left pixel, so keep its edges on plain ground. Update the boxes if the
captures change.
"""
import sys
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[4] / "public" / "scenes" / "product"
WIDE, TIGHT = (1200, 750), (780, 780)
WEB_FRAME, MOBILE_FRAME = (1024, 640), (390, 844)

CROPS = {
    # id: (web wide box, mobile box, web fallback box for phones)
    "courses": ((214, 210, 902, 640), (0, 230, 390, 582), (222, 262, 614, 640)),
    "analysis": ((218, 152, 1010, 622), (0, 180, 390, 516), (494, 228, 990, 588)),
    "signals": ((214, 182, 922, 624), (0, 160, 390, 550), (222, 186, 616, 580)),
    "mentorship": ((214, 66, 1004, 560), (0, 74, 390, 372), (246, 100, 634, 344)),
    "events": ((220, 252, 748, 582), (0, 240, 390, 592), (222, 316, 484, 578)),
}

# The service worker caches images by URL, so a replaced capture gets a new name.
RENAMED = {"mentorship-wide": "mentorship-wide-v2"}


def save(img, frame, box, size, name):
    k = img.width / frame[0]
    x0, y0, x1, y1 = box
    assert 0 <= x0 < x1 <= frame[0] and 0 <= y0 < y1 <= frame[1], name
    region = img.crop(tuple(round(v * k) for v in box))
    scale = min(size[0] / region.width, size[1] / region.height)
    w, h = round(region.width * scale), round(region.height * scale)
    # Snap near-exact fits so no hairline border appears.
    if size[0] - w <= 6 and size[1] - h <= 6:
        w, h = size
    region = region.resize((w, h), Image.LANCZOS)
    canvas = Image.new("RGB", size, region.getpixel((2, 2)))
    canvas.paste(region, ((size[0] - w) // 2, (size[1] - h) // 2))
    path = OUT / f"{RENAMED.get(name, name)}.webp"
    canvas.save(path, "WEBP", quality=84, method=6)
    print(f"{path.name} {canvas.width}x{canvas.height} {path.stat().st_size // 1024} KB")


def load(path):
    return Image.open(path).convert("RGB")


def main(src):
    src = Path(src)
    OUT.mkdir(parents=True, exist_ok=True)
    for key, (wide, mobile, fallback) in CROPS.items():
        web = load(src / f"web-{key}.png")
        save(web, WEB_FRAME, wide, WIDE, f"{key}-wide")
        phone = src / f"mobile-{key}.png"
        if phone.exists():
            save(load(phone), MOBILE_FRAME, mobile, TIGHT, f"{key}-tight")
        else:
            save(web, WEB_FRAME, fallback, TIGHT, f"{key}-tight")


if __name__ == "__main__":
    main(sys.argv[1])
