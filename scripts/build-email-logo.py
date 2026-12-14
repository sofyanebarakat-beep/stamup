#!/usr/bin/env python3
"""Build the Stamup e-mail logo images (docs/images/stamup-brand/email/).

E-mail apps don't run JavaScript or CSS animations, so the "Butterfly Bloom"
animation from the brand guidelines (dot -> four petals unfold -> butterfly
flutters -> wordmark appears) is rendered here as an animated GIF. Outlook for
Windows only shows a GIF's first frame, so a static PNG is made for it too.

Usage:  python3 scripts/build-email-logo.py --font PlusJakartaSans[wght].ttf
The font is Plus Jakarta Sans (Google Fonts, OFL), the brand's heading font.
"""
import argparse
import math
import os

from PIL import Image, ImageDraw, ImageFont

YELLOW = (241, 202, 75)
BLACK = (23, 23, 23)
WHITE = (255, 255, 255)
WARM = (248, 247, 242)

# Official butterfly geometry (viewBox 160x120), one cubic path per petal.
PETALS = [
    [(76, 57), (25, 57, 8, 25, 25, 10), (46, -8, 76, 20, 76, 57)],
    [(84, 57), (135, 57, 152, 25, 135, 10), (114, -8, 84, 20, 84, 57)],
    [(76, 64), (25, 58, 16, 92, 37, 105), (59, 118, 76, 86, 76, 64)],
    [(84, 64), (135, 58, 144, 92, 123, 105), (101, 118, 84, 86, 84, 64)],
]
ORIGINS = [(76, 57), (84, 57), (76, 64), (84, 64)]  # inner corner of each petal
START_ROT = [-16, 16, 14, -14]

OUT = os.path.join(os.path.dirname(__file__), "..", "docs", "images", "stamup-brand", "email")
SS = 4  # supersampling


def petal_points(i, steps=40):
    start, *curves = PETALS[i]
    pts = [start]
    x0, y0 = start
    for (x1, y1, x2, y2, x3, y3) in curves:
        for s in range(1, steps + 1):
            t = s / steps
            a, b, c, d = (1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t ** 2, t ** 3
            pts.append((a * x0 + b * x1 + c * x2 + d * x3, a * y0 + b * y1 + c * y2 + d * y3))
        x0, y0 = x3, y3
    return pts


POINTS = [petal_points(i) for i in range(4)]


def ease_out_back(t, s=1.9):
    t = max(0.0, min(1.0, t)) - 1
    return t * t * ((s + 1) * t + s) + 1


def ease_out(t):
    t = max(0.0, min(1.0, t))
    return 1 - (1 - t) ** 3


def mix(c1, c2, a):
    return tuple(round(c1[k] + (c2[k] - c1[k]) * a) for k in range(3))


def draw_butterfly(draw, ox, oy, scale, bg, color, petal_state, flap=1.0):
    """petal_state: list of (progress 0..1) per petal."""
    for i, p in enumerate(petal_state):
        if p <= 0:
            continue
        sc = 0.12 + 0.88 * ease_out_back(p)
        rot = math.radians(START_ROT[i] * (1 - ease_out(p)))
        alpha = min(1.0, p * 2.2)
        cx, cy = ORIGINS[i]
        pts = []
        for (x, y) in POINTS[i]:
            dx, dy = (x - cx) * sc, (y - cy) * sc
            rx = dx * math.cos(rot) - dy * math.sin(rot) + cx
            ry = dx * math.sin(rot) + dy * math.cos(rot) + cy
            rx = 80 + (rx - 80) * flap  # wing flap around the body
            pts.append((ox + rx * scale, oy + ry * scale))
        draw.polygon(pts, fill=mix(bg, color, alpha))


def text_width(font, text, track):
    return font.getlength(text) - track * (len(text) - 1)


def draw_word(draw, x, baseline, font, track, parts, alpha, bg):
    """parts: list of (text, color). Tracking applied manually (letter-spacing)."""
    cursor = x
    for text, color in parts:
        for ch in text:
            draw.text((cursor, baseline), ch, font=font, fill=mix(bg, color, alpha), anchor="ls")
            cursor += font.getlength(ch) - track


def lockup_frame(t, font, bg, word_color, w, h, total_static=False):
    """One frame of the header lockup at time t (seconds)."""
    W, H = w * SS, h * SS
    img = Image.new("RGB", (W, H), bg)
    d = ImageDraw.Draw(img)
    bscale = (h * 0.74 * SS) / 120  # butterfly 74% of the height
    bx, by = h * 0.1 * SS, (H - 120 * bscale) / 2
    fsize = h * 0.56 * SS
    track = fsize * 0.035
    word_x = bx + 160 * bscale + h * 0.16 * SS
    baseline = H / 2 + fsize * 0.34

    if total_static:
        t = 99  # the finished logo

    # 0.00-0.35 s: a yellow dot appears in the centre (the "stamp")
    dot = ease_out_back(t / 0.35) if t < 0.75 else max(0.0, 1 - (t - 0.75) / 0.25)
    # NFC-style ripple from the dot
    if 0.2 < t < 1.4:
        k = (t - 0.2) / 1.2
        r = (8 + 58 * ease_out(k)) * bscale
        a = 0.55 * (1 - k)
        cx, cy = bx + 80 * bscale, by + 60 * bscale
        d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=mix(bg, YELLOW, a), width=max(1, round(2.2 * bscale)))
    # 0.35-1.55 s: four petals unfold one after the other
    petals = [max(0.0, min(1.0, (t - 0.35 - i * 0.22) / 0.55)) for i in range(4)]
    # 1.55-2.35 s: the butterfly flutters twice
    flap = 1.0
    if 1.55 < t < 2.35:
        k = (t - 1.55) / 0.8
        flap = 1 - 0.34 * abs(math.sin(k * 2 * math.pi)) * (1 - 0.35 * k)
    draw_butterfly(d, bx, by, bscale, bg, YELLOW, petals, flap)
    if dot > 0:
        cx, cy = bx + 80 * bscale, by + 60 * bscale
        r = 9 * bscale * dot
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=YELLOW)
    # 1.75-2.55 s: the wordmark slides in, then the yellow full stop pops
    wk = ease_out((t - 1.75) / 0.8)
    if wk > 0:
        shift = (1 - wk) * -14 * SS
        draw_word(d, word_x + shift, baseline, font, track, [("stamup", word_color)], wk, bg)
        dk = ease_out_back((t - 2.35) / 0.35, 2.6)
        if dk > 0:
            sx = word_x + shift + text_width(font, "stamup", track) - track
            r = fsize * 0.075 * max(0.0, dk)
            cy = baseline - fsize * 0.075
            d.ellipse((sx + fsize * 0.09 - r, cy - r, sx + fsize * 0.09 + r, cy + r), fill=YELLOW)
    return img.resize((w, h), Image.LANCZOS)


def butterfly_icon(size, color, bg=None):
    W = size * SS
    img = Image.new("RGBA", (W, W), (0, 0, 0, 0) if bg is None else bg + (255,))
    d = ImageDraw.Draw(img)
    scale = W / 160
    oy = (W - 120 * scale) / 2
    for pts in POINTS:
        d.polygon([(x * scale, oy + y * scale) for (x, y) in pts], fill=color + (255,))
    return img.resize((size, size), Image.LANCZOS)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--font", required=True, help="Plus Jakarta Sans variable TTF")
    args = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)

    w, h = 376, 88  # 2x of the 188x44 size shown in the e-mail header
    for name, bg, word in (("dark", BLACK, WHITE), ("light", WARM, BLACK)):
        font = ImageFont.truetype(args.font, round(h * 0.56 * SS))
        font.set_variation_by_axes([800])
        fps = 25
        frames, durations = [], []
        for f in range(int(2.9 * fps)):
            frames.append(lockup_frame(f / fps, font, bg, word, w, h))
            durations.append(1000 // fps)
        durations[-1] = 4500  # hold the finished logo, then replay
        pal = [frm.convert("P", palette=Image.ADAPTIVE, colors=64) for frm in frames]
        pal[0].save(os.path.join(OUT, f"stamup-logo-animated-{name}.gif"), save_all=True,
                    append_images=pal[1:], duration=durations, loop=0, optimize=True, disposal=1)
        lockup_frame(0, font, bg, word, w, h, total_static=True).save(
            os.path.join(OUT, f"stamup-logo-{name}.png"), optimize=True)

    butterfly_icon(96, YELLOW).save(os.path.join(OUT, "stamup-butterfly-yellow.png"), optimize=True)
    butterfly_icon(96, BLACK).save(os.path.join(OUT, "stamup-butterfly-black.png"), optimize=True)
    for f in sorted(os.listdir(OUT)):
        print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, "KB")


if __name__ == "__main__":
    main()
