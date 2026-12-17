#!/usr/bin/env python3
"""0.15.1: cisteni obrazku polozek assets/pol-*.webp.
- odstrani kremove pozadi napojene na okraje (flood fill)
- odstrani male slivery z cizich dlazdic u okraju
- motiv normalizuje do 320x320 s okrajem (nic se nedotyka hrany)
- siluety pol-stin-* pregeneruje z vycisteneho zdroje
"""
import os, sys
from collections import deque
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), "..")
ASSETS = os.path.join(ROOT, "assets")
SIZE, FIT = 320, 288

SHEETS = [
    ("nahledy-0.15.1/media-generation-children-s-picture-book-waterc-0-47efa53c-730e-42c4-94c3-3bc90e4cdcbb.webp",
     3, 3, ["1f430", "1f431", "1f436", "1f437", "1f438", "1f439",
            "1f435", "1f42d", "1f42e"]),
    ("nahledy-0.15.1/media-generation-children-s-picture-book-waterc-0-535fca18-f4f1-4e95-97c8-164f91df87db.webp",
     3, 2, ["1f434", "1f43c", "1f43b", "1f43a", "1f98b", "2600"]),
]


def replace_from_sheets():
    n = 0
    for rel, cols, rows, codes in SHEETS:
        im = Image.open(os.path.join(ROOT, rel)).convert("RGB")
        w, h = im.size
        for i, code in enumerate(codes):
            x0, y0 = w * (i % cols) // cols, h * (i // cols) // rows
            x1, y1 = w * (i % cols + 1) // cols, h * (i // cols + 1) // rows
            mx, my = (x1 - x0) // 25, (y1 - y0) // 25
            cell = im.crop((x0 + mx, y0 + my, x1 - mx, y1 - my))
            cell = cell.resize((SIZE, SIZE), Image.LANCZOS)
            cell.convert("RGBA").save(
                os.path.join(ASSETS, f"pol-{code}.webp"), quality=90)
            n += 1
    return n


def remove_cream_bg(im):
    """Flood fill from borders through light cream pixels."""
    w, h = im.size
    px = im.load()
    corners = [px[2, 2][:3], px[w - 3, 2][:3], px[2, h - 3][:3],
               px[w - 3, h - 3][:3]]
    light = [c for c in corners if sum(c) > 600]
    if len(light) < 3:
        return im, 0
    bg = tuple(sorted(c[i] for c in light)[len(light) // 2]
               for i in range(3))

    def is_bg(x, y):
        r, g, b, a = px[x, y]
        if a < 200:
            return True
        d = abs(r - bg[0]) + abs(g - bg[1]) + abs(b - bg[2])
        return d < 45 and r > 215 and g > 195 and b > 165 and r - b > 12

    seen = bytearray(w * h)
    q = deque()
    for x in range(w):
        q += [(x, 0), (x, h - 1)]
    for y in range(h):
        q += [(0, y), (w - 1, y)]
    removed = 0
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[y * w + x]:
            continue
        seen[y * w + x] = 1
        if not is_bg(x, y):
            continue
        r, g, b, a = px[x, y]
        if a:
            px[x, y] = (r, g, b, 0)
            removed += 1
        q += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    return im, removed


def remove_slivers(im):
    """Drop small alpha components touching an edge (neighbour tiles)."""
    w, h = im.size
    a = im.getchannel("A")
    px = a.load()
    seen = bytearray(w * h)
    comps = []
    for sy in range(h):
        for sx in range(w):
            if seen[sy * w + sx] or px[sx, sy] <= 16:
                continue
            q = deque([(sx, sy)])
            seen[sy * w + sx] = 1
            pts, edge = [], False
            while q:
                x, y = q.popleft()
                pts.append((x, y))
                if x in (0, w - 1) or y in (0, h - 1):
                    edge = True
                for nx, ny in ((x+1, y), (x-1, y), (x, y+1), (x, y-1)):
                    if 0 <= nx < w and 0 <= ny < h and \
                            not seen[ny * w + nx] and px[nx, ny] > 16:
                        seen[ny * w + nx] = 1
                        q.append((nx, ny))
            comps.append((pts, edge))
    if not comps:
        return im, 0
    biggest = max(len(p) for p, _ in comps)
    ipx = im.load()
    removed = 0
    for pts, edge in comps:
        if edge and len(pts) < max(600, biggest * 0.04) and \
                len(pts) < biggest:
            for x, y in pts:
                r, g, b, _ = ipx[x, y]
                ipx[x, y] = (r, g, b, 0)
            removed += 1
    return im, removed


def normalize(im):
    bbox = im.getchannel("A").point(lambda v: 255 if v > 16 else 0) \
        .getbbox()
    if not bbox:
        return im
    subject = im.crop(bbox)
    scale = min(FIT / subject.width, FIT / subject.height)
    nw = max(1, round(subject.width * scale))
    nh = max(1, round(subject.height * scale))
    subject = subject.resize((nw, nh), Image.LANCZOS)
    out = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    out.alpha_composite(subject, ((SIZE - nw) // 2, (SIZE - nh) // 2))
    return out


def clean(path):
    im = Image.open(path).convert("RGBA")
    im, bg = remove_cream_bg(im)
    im, slivers = remove_slivers(im)
    # soften 1px halo left by bg removal
    alpha = im.getchannel("A").filter(ImageFilter.MinFilter(3))
    im.putalpha(alpha)
    im = normalize(im)
    im.save(path, quality=90, method=6)
    return bg, slivers


def main():
    replaced = replace_from_sheets()
    files = sorted(f for f in os.listdir(ASSETS)
                   if f.startswith("pol-") and "stin" not in f)
    bg_n = sliver_n = 0
    for f in files:
        bg, slivers = clean(os.path.join(ASSETS, f))
        bg_n += bg > 500
        sliver_n += slivers
    # regenerate silhouettes from cleaned sources
    stin = sorted(f for f in os.listdir(ASSETS) if "stin" in f)
    made = 0
    for f in stin:
        src = os.path.join(ASSETS, f.replace("pol-stin-", "pol-"))
        if not os.path.exists(src):
            continue
        im = Image.open(src).convert("RGBA")
        alpha = im.getchannel("A")
        out = Image.new("RGBA", im.size, (58, 74, 84, 0))
        out.putalpha(alpha)
        out.save(os.path.join(ASSETS, f), quality=90, method=6)
        made += 1
    print(f"replaced={replaced} cleaned={len(files)} "
          f"bg_removed={bg_n} slivers_removed={sliver_n} "
          f"silhouettes={made}")


if __name__ == "__main__":
    sys.exit(main())
