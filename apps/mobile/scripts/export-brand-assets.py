"""Cut the CalNet logo out of its white background and export light/dark variants.

Solid logo pixels stay fully opaque. Only anti-aliased edge pixels get partial
alpha, estimated against the nearest solid colour (standard matting), so light
colours like the lime ring are not turned translucent.
"""
import sys
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
BG_TOL = 6          # background noise measured up to 5 levels off white
SOLID_MIN = 40      # a pixel this far from white counts as solid colour
PAD = 24
INK_DARK = (214, 236, 226)   # shadow end of the on-dark recolour (mint)
INK_LIGHT = (242, 245, 239)  # highlight end (matches brandColors.ink)

im = Image.open(SRC).convert("RGB")
W, H = im.size
px = im.load()


def dist(c):
    return max(255 - c[0], 255 - c[1], 255 - c[2])


bg = [[dist(px[x, y]) <= BG_TOL for x in range(W)] for y in range(H)]


def is_solid(x, y):
    if dist(px[x, y]) < SOLID_MIN:
        return False
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            nx, ny = x + dx, y + dy
            if 0 <= nx < W and 0 <= ny < H and bg[ny][nx]:
                return False
    return True


solid = [[(not bg[y][x]) and is_solid(x, y) for x in range(W)] for y in range(H)]


def nearest_solid(x, y, radius=4):
    best, bd = None, 1e9
    for dy in range(-radius, radius + 1):
        for dx in range(-radius, radius + 1):
            nx, ny = x + dx, y + dy
            if 0 <= nx < W and 0 <= ny < H and solid[ny][nx]:
                d = dx * dx + dy * dy
                if d < bd:
                    bd, best = d, px[nx, ny]
    return best


# fg colour + alpha per pixel
fg = {}
for y in range(H):
    for x in range(W):
        if bg[y][x]:
            continue
        c = px[x, y]
        if solid[y][x]:
            fg[(x, y)] = (c, 1.0)
            continue
        f = nearest_solid(x, y) or c
        wf = [255 - f[i] for i in range(3)]
        wc = [255 - c[i] for i in range(3)]
        denom = sum(v * v for v in wf) or 1
        a = max(0.0, min(1.0, sum(wf[i] * wc[i] for i in range(3)) / denom))
        if a > 0.02:
            fg[(x, y)] = (f, a)


def lum(c):
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def tealness(c):
    """1 for the dark teal family, 0 for the greens. Soft so gradients don't seam."""
    r, g, b = c
    green_lead = g - max(r, b)            # greens lead by 40+; teal ~0-16
    dark = lum(c)
    t_hue = max(0.0, min(1.0, (44 - green_lead) / 28))
    t_dark = max(0.0, min(1.0, (175 - dark) / 40))
    return t_hue * t_dark


raw_w = {p: tealness(c) for p, (c, _) in fg.items()}
raw_l = {p: lum(c) for p, (c, _) in fg.items()}


def smooth(field, r=3):
    """Box-average a per-pixel field over the logo's own pixels (source has compression noise)."""
    out = {}
    for (x, y) in field:
        tot = n = 0
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                v = field.get((x + dx, y + dy))
                if v is not None:
                    tot += v
                    n += 1
        out[(x, y)] = tot / n
    return out


w_map, l_map = smooth(raw_w), smooth(raw_l)


def on_dark(c, p):
    w = w_map[p]
    if w < 0.02:
        return c
    s = max(0.0, min(1.0, (l_map[p] - 30) / 90))   # keep the original shading direction
    ink = tuple(INK_DARK[i] + (INK_LIGHT[i] - INK_DARK[i]) * s for i in range(3))
    return tuple(round(c[i] * (1 - w) + ink[i] * w) for i in range(3))


BG_LIGHT = (247, 247, 240)   # lightColors.background
# Lime highlights start at 1.56:1 on cream. 2.2:1 keeps them clearly visible while
# staying lime; the full 3:1 turned the ring olive. Ring's shaded half already exceeds 3:1.
MIN_CONTRAST = 2.2


def rel_lum(c):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    return 0.2126 * ch(c[0]) + 0.7152 * ch(c[1]) + 0.0722 * ch(c[2])


L_BG = rel_lum(BG_LIGHT)
L_MAX = (L_BG + 0.05) / MIN_CONTRAST - 0.05   # brightest luminance that still passes


def deepen(c, k):
    # Red drops faster than green so lime deepens toward fresh green, not olive.
    return (c[0] * k ** 1.8, c[1] * k, c[2] * k)


def needed_k(c):
    """Factor that brings a lime colour down to MIN_CONTRAST; 1 for anything else."""
    r, g, b = c
    if not (r > 90 and g > r and g - b > 90):   # lime family only; the leaf/"Net" greens have r < 60
        return 1.0
    if rel_lum(c) <= L_MAX:
        return 1.0
    lo, hi = 0.0, 1.0
    for _ in range(20):
        k = (lo + hi) / 2
        if rel_lum(deepen(c, k)) > L_MAX:
            hi = k
        else:
            lo = k
    return lo


# Smooth the factor so edge pixels (partly blended with white) follow their interior.
k_map = smooth({p: needed_k(c) for p, (c, _) in fg.items()}, r=2)


def on_light(c, p):
    k = k_map[p]
    return c if k >= 0.999 else tuple(round(v) for v in deepen(c, k))


def render(recolor):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    o = img.load()
    for (x, y), (c, a) in fg.items():
        cc = recolor(c, (x, y)) if recolor else c
        o[x, y] = (cc[0], cc[1], cc[2], round(a * 255))
    return img


light, dark = render(on_light), render(on_dark)
bbox = light.split()[3].point(lambda v: 255 if v > 12 else 0).getbbox()
box = (bbox[0] - PAD, bbox[1] - PAD, bbox[2] + PAD, bbox[3] + PAD)

# mark = everything left of the widest empty column run
mask = light.split()[3].point(lambda v: 255 if v > 12 else 0)
cols = [mask.crop((x, bbox[1], x + 1, bbox[3])).getbbox() is not None for x in range(bbox[0], bbox[2])]
runs, start = [], None
for i, filled in enumerate(cols):
    if not filled and start is None:
        start = i
    if filled and start is not None:
        runs.append((bbox[0] + start, bbox[0] + i))
        start = None
gap = max(runs, key=lambda r: r[1] - r[0])
split = (gap[0] + gap[1]) // 2
mb = mask.crop((bbox[0], bbox[1], split, bbox[3])).getbbox()
mb = (mb[0] + bbox[0], mb[1] + bbox[1], mb[2] + bbox[0], mb[3] + bbox[1])


def square(img):
    m = img.crop(mb)
    s = max(m.size) + 2 * PAD
    sq = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    sq.paste(m, ((s - m.size[0]) // 2, (s - m.size[1]) // 2))
    return sq


for name, img in (("calnet-logo", light), ("calnet-logo-on-dark", dark)):
    img.crop(box).save(f"{OUT}/{name}.png", optimize=True)
for name, img in (("calnet-mark", light), ("calnet-mark-on-dark", dark)):
    square(img).save(f"{OUT}/{name}.png", optimize=True)
print("done", box, mb)

# wordmark = everything right of the split
wb = mask.crop((split, bbox[1], bbox[2], bbox[3])).getbbox()
wb = (wb[0] + split - PAD // 2, wb[1] + bbox[1] - PAD // 2, wb[2] + split + PAD // 2, wb[3] + bbox[1] + PAD // 2)
light.crop(wb).save(f"{OUT}/calnet-wordmark.png", optimize=True)
dark.crop(wb).save(f"{OUT}/calnet-wordmark-on-dark.png", optimize=True)
for n in ("calnet-logo", "calnet-mark", "calnet-wordmark"):
    print(n, Image.open(f"{OUT}/{n}.png").size)
