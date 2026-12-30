#!/usr/bin/env python3
"""Cut, grade and export the SavannaFX landing assets.

Reads the generated plates in ../source and the brand masters in shared/brand,
and writes delivery files to public/scenes/. Placement lives in src/components/landing/hero-scene.json.

    pip install pillow numpy scipy
    python3 scrollcraft/builds/savannafx/tools/build_assets.py
"""
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

BUILD = Path(__file__).resolve().parent.parent
ROOT = BUILD.parents[2]
SRC = BUILD / "source"
OUT = ROOT / "public" / "scenes"
BRAND = ROOT / "shared" / "brand"

OBSIDIAN = np.array([22, 22, 22], np.float32)
COPPER = np.array([196, 159, 140], np.float32)


def load(name):
    return np.asarray(Image.open(SRC / f"{name}.jpg").convert("RGB"), np.float32)


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def lum(rgb):
    return rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)


def grade(rgb, gain=1.0, sat=0.85, floor=14.0, knee=None):
    """Shared grade: pull saturation toward the brand palette and lift crushed blacks."""
    y = lum(rgb)[..., None]
    out = (y + (rgb - y) * sat) * gain
    if knee:
        # Soft highlight roll-off so copper linework stays legible over the sky.
        start, ceil = knee
        over = np.maximum(out - start, 0)
        out = np.minimum(out, start) + (ceil - start) * (1 - np.exp(-over / (ceil - start)))
    return floor + out * (255 - floor) / 255


def key(rgb):
    """Chroma-key a green-screen plate. Returns (rgb, alpha) with spill removed."""
    rgb = rgb[:-6, 3:-3].copy()  # drop the generator's border fringe
    g = rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2])
    bg = np.median(g[:60])
    alpha = 1 - smooth((g - 0.12 * bg) / (0.6 * bg))

    # Keep only the main landmass and make every column solid below its crest.
    solid = ndimage.binary_opening(alpha > 0.5, iterations=1)
    labels, n = ndimage.label(solid)
    sizes = ndimage.sum(solid, labels, range(1, n + 1))
    solid = labels == (1 + int(np.argmax(sizes)))
    solid = ndimage.binary_fill_holes(solid)
    crest = solid.argmax(0)
    rows = np.arange(rgb.shape[0])[:, None]
    depth = rows - crest[None, :]
    alpha = np.where(depth > 6, 1.0, alpha)
    alpha = np.where(ndimage.binary_dilation(solid, iterations=3), alpha, 0.0)
    alpha = ndimage.gaussian_filter(alpha, 0.6)
    alpha = np.where(depth > 8, 1.0, smooth((alpha - 0.25) / 0.7))

    # Despill, then rebuild edge colour from clean interior pixels.
    rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]))
    core = ndimage.binary_erosion(solid, iterations=4, border_value=1).astype(np.float32)
    w = ndimage.gaussian_filter(core, 5)
    fill = np.stack([ndimage.gaussian_filter(rgb[..., c] * core, 5) for c in range(3)], -1)
    fill /= np.maximum(w, 1e-4)[..., None]
    idx = ndimage.distance_transform_edt(core < 0.5, return_distances=False, return_indices=True)
    nearest = rgb[idx[0], idx[1]]
    fill = np.where(w[..., None] > 0.02, fill, nearest)
    mix = ndimage.gaussian_filter(core, 1.2)[..., None]
    return rgb * mix + fill * (1 - mix), alpha


def haze_down(rgb, alpha, color, amount, falloff):
    """Blend toward a haze colour, strongest `falloff` px below the crest."""
    crest = ndimage.gaussian_filter1d((alpha > 0.5).argmax(0).astype(np.float32), 20)
    depth = np.arange(rgb.shape[0])[:, None] - crest[None, :]
    t = (amount * smooth(depth / falloff))[..., None]
    return rgb * (1 - t) + np.array(color, np.float32) * t


def side_shade(rgb, x0, x1, strength):
    """Darken the left side, where desktop copy sits."""
    x = np.linspace(0, 1, rgb.shape[1])
    t = 1 - strength * (1 - smooth((x - x0) / (x1 - x0)))
    return rgb * t[None, :, None]


def floor_fade(rgb, start):
    y = np.linspace(0, 1, rgb.shape[0])
    t = smooth((y - start) / (1 - start))[:, None, None]
    return rgb * (1 - t) + OBSIDIAN * t


def extend(rgb, alpha, extra):
    """Add solid rows under a plate so it never exposes a gap while moving."""
    tail = np.repeat(ndimage.gaussian_filter(rgb[-8:].mean(0, keepdims=True), (0, 12, 0)), extra, 0)
    return np.concatenate([rgb, tail]), np.concatenate([alpha, np.ones((extra, alpha.shape[1]), np.float32)])


def to_img(rgb, alpha=None):
    arr = np.clip(rgb + 0.5, 0, 255).astype(np.uint8)
    if alpha is None:
        return Image.fromarray(arr, "RGB")
    a = np.clip(alpha * 255 + 0.5, 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([arr, a]), "RGBA")


def save(img, name, width, quality=82, sharpen=True):
    if img.width != width:
        img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
        if sharpen:
            r, g, b, *a = img.split()
            sharp = Image.merge("RGB", (r, g, b)).filter(ImageFilter.UnsharpMask(1.6, 45, 2))
            img = Image.merge("RGBA", (*sharp.split(), *a)) if a else sharp
    path = OUT / f"{name}.webp"
    img.save(path, "WEBP", quality=quality, alpha_quality=90, method=6)
    print(f"{path.name:28} {img.width}x{img.height}  {path.stat().st_size // 1024} KB")


def trim(rgb, alpha, pad=12):
    top = max(int((alpha > 0.02).any(1).argmax()) - pad, 0)
    return rgb[top:], alpha[top:]


def sky(name, out, width, shift=0.0):
    rgb = load(name)
    if shift:
        # Move the glow up so it sits behind the contour field.
        h = rgb.shape[0]
        k = int(h * shift)
        rgb = np.concatenate([rgb[k:], np.repeat(rgb[-1:], k, 0)])
    rgb = grade(rgb, gain=1.0, sat=1.0, floor=15, knee=(90, 175))
    # Nudge the hue toward Warm Copper.
    y = lum(rgb)[..., None]
    rgb = rgb * 0.7 + (y * COPPER / lum(COPPER)) * 0.3
    rng = np.random.default_rng(7)
    rgb = rgb + rng.normal(0, 0.8, rgb.shape[:2])[..., None]
    save(to_img(rgb), out, width, 84, sharpen=False)


def far_ridge():
    rgb, a = key(load("far-ridge"))
    rgb, a = trim(rgb, a)
    rgb, a = rgb[:260], a[:260]
    rgb = grade(rgb, gain=0.78, sat=0.85, floor=16)
    # Atmospheric perspective: flatten contrast and dissolve the dark lower hills.
    rgb = rgb * 0.85 + np.array([96, 78, 72], np.float32) * 0.15
    rgb = haze_down(rgb, a, (84, 69, 64), 0.9, 120)
    rgb = ndimage.gaussian_filter(rgb, (0.5, 0.5, 0))
    a = ndimage.gaussian_filter(a, 0.6)
    rgb, a = extend(rgb, a, 160)
    rgb = floor_fade(rgb, 0.6)
    return rgb, a


def mid_ridge(name):
    rgb, a = key(load(name))
    rgb, a = trim(rgb, a)
    rgb = grade(rgb, gain=1.0, sat=0.88, floor=12)
    return rgb, a


def foreground():
    rgb, a = key(load("foreground"))
    rgb, a = trim(rgb, a)
    rgb = grade(rgb, gain=0.72, sat=0.75, floor=12)
    rgb = ndimage.gaussian_filter(rgb, (1.6, 1.6, 0))
    a = ndimage.gaussian_filter(a, 1.4)
    return rgb, a


def mist(w, h, seed, peak=0.5):
    """Procedural low haze band: stretched fractal noise inside a soft vertical envelope."""
    rng = np.random.default_rng(seed)
    acc = np.zeros((h, w), np.float32)
    for s, amp in ((90, 1.0), (40, 0.55), (16, 0.25)):
        n = ndimage.gaussian_filter(rng.normal(size=(h, w)).astype(np.float32), (s * 0.22, s * 1.4), mode="wrap")
        acc += amp * n / n.std()
    y = np.linspace(-1, 1, h)[:, None]
    env = np.exp(-(y * 2.1) ** 2) * smooth((1 - np.abs(y)) / 0.3)
    x = np.linspace(0, 1, w)[None, :]
    edge = smooth(np.minimum(x, 1 - x) / 0.12)
    alpha = np.clip(0.55 + 0.28 * acc, 0, 1.2) * env * edge * peak
    rgb = np.broadcast_to(np.array([176, 142, 126], np.float32), (h, w, 3))
    return to_img(rgb, np.clip(alpha, 0, 1))


def contours(name, rings=13, size=1600, stroke=2.6, lo=0.3, hi=1.0):
    """Nested rings from the master shield outline, in the master's own proportions."""
    master = (BRAND / "svg" / "SavannaFX-Standalone-Symbol.svg").read_text()
    d = re.search(r'd="([^"]+?Z)', master).group(1)
    c = size / 2
    k = (size * 0.98) / (303 * (0.8 + 0.3 * (rings - 1)))
    paths = []
    for i in range(rings):
        s = (0.8 + 0.3 * i) * k
        op = lo + (hi - lo) * (1 - i / (rings - 1))
        paths.append(
            f'<path transform="translate({c - 140 * s:.2f} {c - 151 * s:.2f}) scale({s:.4f})" '
            f'stroke-width="{stroke / s:.3f}" opacity="{op:.3f}" d="{d}"/>'
        )
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}">'
           f'<g fill="none" stroke="#C49F8C">{"".join(paths)}</g></svg>\n')
    # Reference only: the page draws these rings with the shared ShieldContour.
    (SRC / f"{name}.svg").write_text(svg)
    print(f"{name}.svg  {len(svg) // 1024} KB")


def main():
    OUT.mkdir(parents=True, exist_ok=True)

    sky("sky", "hero-sky", 1920, shift=0.12)
    sky("sky-portrait", "hero-sky-portrait", 900, shift=0.1)

    rgb, a = far_ridge()
    save(to_img(side_shade(rgb, 0.05, 0.6, 0.55), a), "hero-far", 1920, sharpen=False)
    save(to_img(rgb[:, 560:1274], a[:, 560:1274]), "hero-far-portrait", 1000, sharpen=False)

    contours("hero-contours")
    contours("hero-contours-portrait", rings=9, size=1000, stroke=2.6, lo=0.35)
    save(mist(1600, 360, 3), "hero-mist", 1600, 80, sharpen=False)

    rgb, a = mid_ridge("mid-ridge")
    rgb = floor_fade(side_shade(rgb, 0.1, 0.55, 0.4), 0.8)
    save(to_img(rgb, a), "hero-mid", 1920)
    rgb, a = mid_ridge("mid-ridge-portrait")
    save(to_img(floor_fade(rgb, 0.85), a), "hero-mid-portrait", 1000)

    rgb, a = foreground()
    rgb, a = extend(rgb, a, 120)
    rgb = floor_fade(rgb, 0.6)
    save(to_img(rgb, a), "hero-fore", 1920, sharpen=False)
    save(to_img(rgb[:, 560:1274], a[:, 560:1274]), "hero-fore-portrait", 1000, sharpen=False)

    # Act 3 backdrop and act 4 portrait.
    save(to_img(grade(load("terrain"), gain=0.9, sat=0.8, floor=16)), "terrain", 1920, 78)
    k = grade(load("kudu"), gain=1.0, sat=0.85, floor=20)
    save(to_img(k), "kudu", 864, 84)

    # Act 7: the supplied mockup, re-encoded only.
    m = Image.open(BRAND / "images" / "mobile-entry-mockup.jpg").convert("RGB")
    save(m, "app-mockup", 1536, 82)
    save(m, "app-mockup-800", 800, 80, sharpen=False)


if __name__ == "__main__":
    main()
