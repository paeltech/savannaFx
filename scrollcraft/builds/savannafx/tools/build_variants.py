#!/usr/bin/env python3
"""Derive lighter delivery variants from the files in public/scenes/.

Run after build_assets.py, build_product_screens.py or `preview.mjs posters`.

    pip install pillow
    python3 scrollcraft/builds/savannafx/tools/build_variants.py
"""
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parents[4] / "public" / "scenes"


def report(path, img):
    print(f"{path.name:32} {img.width}x{img.height}  {path.stat().st_size // 1024} KB")


def main():
    # The haze is one flat colour with a soft alpha band, so half size is enough.
    alpha = Image.open(OUT / "hero-mist.webp").getchannel("A").resize((800, 180), Image.LANCZOS)
    mist = Image.new("RGBA", alpha.size, (176, 142, 126, 0))
    mist.putalpha(alpha)
    path = OUT / "hero-mist-800.webp"
    mist.save(path, "WEBP", quality=80, alpha_quality=100, method=6)
    report(path, mist)

    # Tiles and hover previews show product screens at about 250 px wide.
    for src in sorted((OUT / "product").glob("*-wide*.webp")):
        if src.stem.endswith("-thumb"):
            continue
        img = Image.open(src).convert("RGB").resize((560, 350), Image.LANCZOS)
        path = src.with_name(f"{src.stem}-thumb.webp")
        img.save(path, "WEBP", quality=80, method=6)
        report(path, img)


if __name__ == "__main__":
    main()
