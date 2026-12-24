"""Makes the Tonneau dial artwork at real size (millimeters). Needs only Python.

    python make_dial.py

Same layout as dial.js, but with flat colors and every line at least 0.25 mm wide,
the thinnest LCSC prints on the back of a clear sheet.
"""
import math
from pathlib import Path

CUT_R, HOLE_R, BLEED_R = 15.8, 0.85, 16.8
BAND_TOP = 6.1
WINDOW = (-4.9, 9.4, 9.8, 4.9)     # x, y, width, height: where the screen may shine through
FACE, PLATE, SHADOW, BAND = '#232528', '#54575b', '#0b0c0d', '#08090a'
STEEL, IVORY, PRINT, RED = '#a9adb2', '#eef0e2', '#e6e6e2', '#d8342c'
HERE = Path(__file__).parent


def polar(deg, r):
    a = math.radians(deg)
    return r * math.sin(a), -r * math.cos(a)


def line(x1, y1, x2, y2, color, width, cap='round'):
    return (f'<path d="M{x1:.3f} {y1:.3f}L{x2:.3f} {y2:.3f}" fill="none" stroke="{color}" '
            f'stroke-width="{width}" stroke-linecap="{cap}"/>')


def circle(x, y, r, fill='none', extra=''):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" {extra}/>'


def face():
    out = circle(0, 0, BLEED_R, FACE)
    for x, y, r in ((-7.2, -1.2, 3.4), (7.8, -7.4, 2.4), (6.4, 2.6, 1.8)):      # wheels
        out += circle(x, y, r, extra=f'stroke="{SHADOW}" stroke-width="1"')
        out += circle(x, y, r, extra=f'stroke="{PLATE}" stroke-width=".45" stroke-dasharray=".35 .35"')
        out += circle(x, y, round(r * 0.55, 3), extra=f'stroke="{PLATE}" stroke-width=".25"')
    for x1, y1, x2, y2, w in ((-14.2, -3.2, -5.6, -10.6, 2.4), (-12.5, 4, 12.8, -2.2, 2.9), (6, -10.4, 11.2, 2.6, 1.8)):
        out += line(x1, y1, x2, y2, SHADOW, w + 0.5) + line(x1, y1, x2, y2, PLATE, w)
    for x, y in ((-7.2, -1.2), (7.8, -7.4), (6.4, 2.6), (-11.6, 3.4)):          # jewels
        out += circle(x, y, 0.65, STEEL) + circle(x, y, 0.4, RED)
    return out


def band(color=BAND, opacity=1):
    half = math.sqrt(BLEED_R ** 2 - BAND_TOP ** 2)
    return (f'<path d="M{-half:.3f} {BAND_TOP}H{half:.3f}A{BLEED_R} {BLEED_R} 0 0 1 {-half:.3f} {BAND_TOP}Z" '
            f'fill="{color}" fill-opacity="{opacity}"/>')


def arc(cx, cy, rx, ry, a0, a1):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / 24)),
             cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / 24))) for i in range(25)]


LETTERS = {    # width, strokes: from LETTERS in dial.js
    'C': (0.9, [arc(0.5, 0.5, 0.5, 0.5, -45, -315)]),
    'O': (1, [arc(0.5, 0.5, 0.5, 0.5, 0, 360)]),
    'N': (0.82, [[(0, 1), (0, 0), (1, 1), (1, 0)]]),
    'D': (0.85, [[(0.4, 1), (0, 1), (0, 0), (0.4, 0)] + arc(0.4, 0.5, 0.6, 0.5, -90, 90)]),
    'R': (0.72, [[(0, 1), (0, 0), (0.5, 0)] + arc(0.5, 0.27, 0.45, 0.27, -90, 90) + [(0, 0.54)], [(0.5, 0.54), (1, 1)]]),
}


def name(word='CONDOR', base=-7.1, height=1.25, gap=0.5):
    x = -(sum(LETTERS[c][0] * height + gap for c in word) - gap) / 2
    d = ''
    for c in word:
        w, strokes = LETTERS[c]
        for s in strokes:
            d += 'M' + 'L'.join(f'{x + u * w * height:.3f} {base - (1 - v) * height:.3f}' for u, v in s)
        x += w * height + gap
    return f'<path d="{d}" fill="none" stroke="{PRINT}" stroke-width=".25" stroke-linecap="round" stroke-linejoin="round"/>'


def markers():
    out = line(-17, BAND_TOP, 17, BAND_TOP, RED, 0.3, 'butt')
    for m in range(60):
        a, b = polar(m * 6, 15.2), polar(m * 6, 14.45 if m % 5 == 0 else 14.75)
        out += line(*a, *b, PRINT, 0.4 if m % 5 == 0 else 0.25, 'butt')
    for hour in range(1, 12):
        if hour == 6:
            continue
        inner, outer = (12.3 if hour in (5, 7) else 10.9), 14.1
        out += (f'<g transform="rotate({hour * 30})"><rect x="-.46" y="{-outer}" width=".92" height="{outer - inner:.2f}" fill="{STEEL}"/>'
                f'<rect x="-.17" y="{-outer + 0.35:.2f}" width=".34" height="{outer - inner - 0.7:.2f}" fill="{IVORY}"/></g>')
    top, bottom = -14, -9.4
    d = (f'M-1.55 {top + 0.8}L-1.05 {top}V{bottom}M-.1 {top + 1.1}Q-.1 {top} .7 {top}'
         f'Q1.5 {top} 1.5 {top + 1.2}Q1.5 {top + 2.1} -.1 {bottom}H1.55')
    for color, w in ((STEEL, 0.95), (IVORY, 0.45)):
        out += f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
    return out + name()


def cut_lines():
    style = 'stroke="#ff00ff" stroke-width=".1"'
    return f'<g id="CUT-magenta-do-not-print">{circle(0, 0, CUT_R, extra=style)}{circle(0, 0, HOLE_R, extra=style)}</g>'


def backing():
    x, y, w, h = WINDOW
    r = BLEED_R
    return (f'<g id="BACKING-solid-black"><path fill-rule="evenodd" fill="#000" d="M{-r} 0a{r} {r} 0 1 0 {2 * r} 0a{r} {r} 0 1 0 {-2 * r} 0Z'
            f'M{x} {y}h{w}v{h}h{-w}Z"/></g>')


def art(opacity=1):
    return (f'<g id="FACE-opaque">{face()}</g><g id="BAND-see-through-black">{band("#fff") if opacity < 1 else ""}{band(opacity=opacity)}</g>'
            f'<g id="MARKERS-opaque-over-white">{markers()}</g>')


def svg(body, size=36):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}mm" height="{size}mm" '
            f'viewBox="{-size / 2} {-size / 2} {size} {size}">{body}</svg>')


def film_page():
    """One Letter page at real size, for printing on transparency film."""
    cells = ''
    for i, pct in enumerate((60, 70, 80, 90, 100)):
        # On film, white paper is clear: the band alone decides how much light gets through.
        clip = f'<clipPath id="c{i}"><path d="M-17 -17H17V{BAND_TOP}H-17Z"/></clipPath>'
        body = (f'{clip}<g clip-path="url(#c{i})">{face()}</g>{band("#000", pct / 100)}{markers()}'
                f'{circle(0, 0, CUT_R, extra="stroke=" + chr(34) + "#999" + chr(34) + " stroke-width=" + chr(34) + ".1" + chr(34))}'
                f'{circle(0, 0, HOLE_R, "#fff")}')
        cells += f'<figure>{svg(body)}<figcaption>Band {pct}% black</figcaption></figure>'
    ruler = ''.join(f'<path d="M{i} 0v{4 if i % 10 == 0 else 2}" stroke="#000" stroke-width=".2"/>' for i in range(51))
    return f"""<!DOCTYPE html><meta charset="utf-8"><title>Tonneau dial film test</title>
<style>@page{{size:letter;margin:12mm}}body{{font:11pt system-ui,sans-serif;margin:0}}figure{{display:inline-block;margin:3mm 5mm;text-align:center}}
svg{{display:block}}*{{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style>
<h2>Tonneau dial: film test</h2><p>Print at 100% ("Actual size"), not "Fit to page". This line must measure 50 mm:</p>
<svg width="52mm" height="6mm" viewBox="-1 0 52 6">{ruler}</svg>
<p>Lay each dial over the lit screen, indoors and in full sun. Write down the darkest band you can still read,
and whether the screen disappears when it is off. White parts print clear on film; the real dial uses white ink.</p>{cells}"""


def order_page():
    return ('<!DOCTYPE html><meta charset="utf-8"><title>Tonneau dial</title><style>@page{size:36mm 36mm;margin:0}body{margin:0}'
            'svg{display:block;break-after:page}svg:last-child{break-after:auto}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style>'
            + svg(art() + cut_lines()) + svg(backing() + cut_lines()))


if __name__ == '__main__':
    import sys
    pages = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE   # where the pages that become PDFs go
    (HERE / 'tonneau-dial-1-artwork.svg').write_text(svg(art() + cut_lines()), encoding='utf-8')
    (HERE / 'tonneau-dial-2-backing.svg').write_text(svg(backing() + cut_lines()), encoding='utf-8')
    (pages / 'order.html').write_text(order_page(), encoding='utf-8')
    (pages / 'film.html').write_text(film_page(), encoding='utf-8')