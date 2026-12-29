import json
import re
import sys
from pathlib import Path

from shapely.affinity import scale, translate
from shapely.geometry import MultiPolygon, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
SVG = HERE.parent / "svg"
BRAND_PATHS = ("apps/web/src/components/brand-paths.ts", "apps/mobile/components/brand-paths.ts")
sys.path.insert(0, str(ROOT / "design/brand"))

from ink import ell, shape
from lettering import stroke, write

INK, WHITE, MAGENTA, YELLOW, CONCRETE = "#141414", "#ffffff", "#ff2e88", "#ffe100", "#c9ccca"


def polygon(markup):
    body = re.search(r'd="M([^"]+)Z"', markup).group(1) if "<" in markup else markup[1:-1]
    return Polygon([tuple(map(float, pair.split())) for pair in body.split("L")]).buffer(0)


def mark(bowl=48, eye=30, lid=45, pupil=12.5, stem=25, look=5, rough=1.2, smooth=0.0):
    ring = polygon(shape(ell(46, 56, bowl, bowl, 12), wob=rough, seed=3))
    leg = polygon(
        stroke([(94, 4), (92, 54), (99, 106)], stem, 7, rough=0.05 * rough, taper=(1, 0.92), capk=0.14)
    )
    white = polygon(shape(ell(45, 58, eye, eye, 12), wob=rough * 0.7, seed=5))
    lashes = polygon(
        shape([(6, 0), (86, 0), (86, lid + 1), (45, lid - 3), (6, lid + 3)], wob=rough * 0.7, seed=6)
    )
    iris = polygon(shape(ell(45 + look, 63, pupil, pupil, 12), wob=0, seed=8))
    body = unary_union([ring, leg]).difference(white.difference(lashes)).union(iris)
    return body.simplify(0.25 + smooth)


def path(geometry, digits=2):
    parts = geometry.geoms if isinstance(geometry, MultiPolygon) else [geometry]
    data = ""
    for part in map(orient, parts):
        for ring in [part.exterior, *part.interiors]:
            data += (
                "M"
                + "L".join(f"{round(x, digits):g} {round(y, digits):g}" for x, y in list(ring.coords)[:-1])
                + "Z"
            )
    return data


def fit(geometry, size, center=(50, 50)):
    x0, y0, x1, y1 = geometry.bounds
    factor = size / max(x1 - x0, y1 - y0)
    scaled = scale(geometry, factor, factor, origin=(0, 0))
    x0, y0, x1, y1 = scaled.bounds
    return translate(scaled, center[0] - (x0 + x1) / 2, center[1] - (y0 + y1) / 2)


def white_eye(drawing):
    holes = [Polygon(ring) for part in getattr(drawing, "geoms", [drawing]) for ring in part.interiors]
    return max(holes, key=lambda hole: hole.area).buffer(0.8)


def document(viewbox, content):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{viewbox}">{content}</svg>\n'


def icon(drawing, size, background, ink, eye):
    placed = fit(drawing, size)
    return document(
        "0 0 100 100",
        f'<rect width="100" height="100" fill="{background}"/>'
        f'<path fill="{eye}" d="{path(white_eye(placed))}"/>'
        f'<path fill="{ink}" fill-rule="evenodd" d="{path(placed)}"/>',
    )


def main():
    full = mark()
    medium = mark(eye=32, pupil=14.5, lid=46, stem=27, rough=0.5)
    small = mark(bowl=50, eye=35, pupil=18, lid=43, stem=30, look=4, rough=0, smooth=0.3)

    letters, _ = write("armin", 29, 4, step=0.11)
    word = unary_union([polygon(letter) for letter in letters]).simplify(0.22)
    x0, y0, x1, y1 = word.bounds
    word = translate(word, -x0, -y0)
    width, height = x1 - x0, y1 - y0
    word_path = path(word, 1)
    baseline = height - 2

    files = {
        "armin-icon": icon(full, 66, MAGENTA, INK, WHITE),
        "armin-icon-ink": icon(full, 66, INK, WHITE, INK),
        "armin-icon-yellow": icon(full, 66, YELLOW, INK, WHITE),
        "armin-icon-64": icon(full, 74, MAGENTA, INK, WHITE),
        "armin-icon-32": icon(medium, 82, MAGENTA, INK, WHITE),
        "armin-icon-16": icon(small, 94, MAGENTA, INK, WHITE),
    }
    foreground = fit(full, 46)
    files["armin-adaptive-foreground"] = document(
        "0 0 100 100",
        f'<path fill="{WHITE}" d="{path(white_eye(foreground))}"/>'
        f'<path fill="{INK}" fill-rule="evenodd" d="{path(foreground)}"/>',
    )
    bare = fit(full, 96)
    ui = fit(medium, 98)
    for name, drawing in (("armin-mark", bare), ("armin-mark-small", ui)):
        files[name] = document(
            "0 0 100 100", f'<path fill="currentColor" fill-rule="evenodd" d="{path(drawing)}"/>'
        )
    viewbox = f"0 0 {width:.1f} {height:.1f}"
    files["armin-wordmark"] = document(viewbox, f'<path fill="currentColor" d="{word_path}"/>')
    for name, panel, text in (("light", CONCRETE, INK), ("dark", INK, WHITE)):
        tile = fit(full, 56, (60, 60))
        factor = 0.55
        files[f"armin-lockup-{name}"] = document(
            f"0 0 {120 + width * factor + 24:.1f} 120",
            f'<path fill="{panel}" d="M0 0H{120 + width * factor + 24:.1f}V120H0Z"/>'
            f'<path fill="{MAGENTA}" d="M20 20H100V100H20Z"/>'
            f'<path fill="{WHITE}" d="{path(white_eye(tile))}"/>'
            f'<path fill="{INK}" fill-rule="evenodd" d="{path(tile)}"/>'
            f'<path fill="{text}" transform="translate(120 {88 - baseline * factor:.1f}) scale({factor})" d="{word_path}"/>',
        )

    for name, content in files.items():
        (SVG / f"{name}.svg").write_text(content)

    exports = {
        "markPath": path(ui, 1),
        "wordmarkViewBox": viewbox,
        "wordmarkPath": word_path,
    }
    lines = ["// Generated by design/logo/scripts/generate.py. Do not edit by hand."]
    lines += [f"export const {name} = {json.dumps(value)};" for name, value in exports.items()]
    for target in BRAND_PATHS:
        (ROOT / target).write_text("\n".join(lines) + "\n")
    print("\n".join(files))


if __name__ == "__main__":
    main()
