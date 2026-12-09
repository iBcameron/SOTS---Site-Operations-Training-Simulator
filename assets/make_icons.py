"""Draws the HATS app icons into assets/icons/. Run: python assets/make_icons.py

An H monogram in warm white on deep teal, with a short yellow bar beneath it. The filenames are the ones
the manifest and service worker already use, so an installed copy picks the new icons up in place.
Needs Pillow (pip install pillow). build.py only copies the PNG files; it does not need Pillow.
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent / 'icons'
TEAL, CREAM, SUN = (0, 80, 107, 255), (248, 244, 233, 255), (255, 196, 0, 255)

def icon(size, rounded, scale):
    """scale: how much of the square the mark fills. Maskable icons keep it inside the central safe area."""
    s = 4                                  # draw large, then shrink, for smooth edges
    n = size * s
    im = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if rounded:
        d.rounded_rectangle([0, 0, n - 1, n - 1], radius=int(n * 0.2), fill=TEAL)
    else:
        d.rectangle([0, 0, n, n], fill=TEAL)
    u = n * scale / 100.0                  # the mark is laid out on a 100-unit square, centred
    ox = oy = (n - 100 * u) / 2
    def box(x0, y0, x1, y1, fill, r):
        d.rounded_rectangle([ox + x0 * u, oy + y0 * u, ox + x1 * u, oy + y1 * u], radius=r * u, fill=fill)
    box(22, 14, 39, 74, CREAM, 3)          # left stem
    box(61, 14, 78, 74, CREAM, 3)          # right stem
    box(30, 36, 70, 52, CREAM, 2)          # crossbar
    box(22, 81, 78, 88, SUN, 3.5)          # yellow bar
    return im.resize((size, size), Image.LANCZOS)

icon(192, True, 0.80).save(OUT / 'icon-192.png', optimize=True)
icon(512, True, 0.80).save(OUT / 'icon-512.png', optimize=True)
icon(512, False, 0.60).save(OUT / 'icon-maskable-512.png', optimize=True)
icon(180, False, 0.74).convert('RGB').save(OUT / 'apple-touch-icon.png', optimize=True)
print('Wrote', ', '.join(sorted(p.name for p in OUT.glob('*.png'))))
