"""Turns the simulator's courses, font and numerals into tables the watch can read.

    python watch-code/make_data.py                    the areas in HOME below
    python watch-code/make_data.py Hawaii Dallas      only these areas
    python watch-code/make_data.py all                everything: too big for the desk board

Writes condor/courses_data.h and condor/font_data.h. Run it after the courses change.
"""
import json
import math
import re
import struct
import sys
import unicodedata
from pathlib import Path

HERE = Path(__file__).parent
SITE = HERE.parent
OUT = HERE / "condor"
# What the desk board carries. It has room for roughly 600 KB of courses.
HOME = ["Ventura County", "Los Angeles", "Orange County and Corona", "Santa Barbara", "Austin", "Dallas"]
CREDIT = "// Made by make_data.py. Do not edit."


def short_name(name):
    """The same rule as shortName() in round.js."""
    text = re.sub("[\u0300-\u036f']", "", unicodedata.normalize("NFKD", name)).upper()
    text = re.sub(r"\b(GOLF|COUNTRY) (&|AND) (GOLF|COUNTRY) CLUB\b|\b(GOLF|COUNTRY) (COURSE|CLUB|LINKS)\b", " ", text, flags=re.A)
    text = re.sub(r"^THE ", "", re.sub(r"[^A-Z0-9-]+", " ", text).replace(" - ", " ").strip())
    words = re.sub(r"^((CLUB|COURSE|LINKS) )?AT (THE )?", "", text).split()
    while len(words) > 1 and words[-1] in ("COURSE", "CLUB", "GOLF"):
        words.pop()
    lines = [""]
    for word in words or ["COURSE"]:
        joined = f"{lines[-1]} {word}".strip()
        if len(joined) <= 10:
            lines[-1] = joined
        elif not lines[0]:
            lines[0] = word[:10]
        elif len(lines) < 2:
            lines.append(word[:10])
        else:
            lines[1] = words[-1][:10]
            if len(lines[0]) <= 4:   # LOS says too little
                lines[0] = f"{words[0]} {words[1]}"[:10].strip()
            break
    return "\n".join(lines)


def pack_hole(hole):
    """n, par, flags, points, then the first point in millionths of a degree, then
    every other point as its distance from the first one."""
    micro = lambda p: [round(p[0] * 1e6), round(p[1] * 1e6)]
    green = hole["green"]
    points = []
    flags = 0
    if hole["tee"]:
        flags |= 1
        points.append(hole["tee"])
    if green:
        flags |= 2
        points.append(green["c"])
        if green["f"] and green["b"]:
            flags |= 4
            points += [green["f"], green["b"]]
    points = [micro(p) for p in points + hole["line"]]
    base = points[0]
    out = struct.pack("<BBBB2i", hole["n"], hole["par"] or 0, flags, len(hole["line"]), *base)
    for p in points:
        out += struct.pack("<2h", p[0] - base[0], p[1] - base[1])
    return out


def c_bytes(data):
    return "\n".join("  " + ",".join(map(str, data[i:i + 32])) + "," for i in range(0, len(data), 32))


def write_courses(areas):
    listing = json.loads(re.search(r"COURSE_LIST = (\[.*\]);", (SITE / "courses/courses.js").read_text(encoding="utf-8"), re.S)[1])
    data = bytearray()
    rows = []
    for c in listing:
        if areas and c["area"] not in areas:
            continue
        holes = json.loads((SITE / f"courses/{c['id']}.json").read_text(encoding="utf-8"))["holes"]
        south, west, north, east = (round(v * 1e6) for v in c["box"])
        rows.append(f'  {{{json.dumps(c["id"])}, {json.dumps(short_name(c["name"]))}, {south}, {west}, {north}, {east}, {len(data)}, {len(holes)}}},')
        for hole in holes:
            data += pack_hole(hole)
    (OUT / "courses_data.h").write_text(
        f"{CREDIT}\n// Course data (c) OpenStreetMap contributors, Open Database License.\n#pragma once\n#include \"core.h\"\n\n"
        f"const CourseInfo COURSES[] = {{\n" + "\n".join(rows) + f"\n}};\nconst int COURSE_COUNT = {len(rows)};\n\n"
        f"const uint8_t COURSE_DATA[] = {{\n{c_bytes(data)}\n}};\n", encoding="utf-8")
    print(f"{len(rows)} courses, {len(data) / 1000:.0f} KB")


def arc(cx, cy, rx, ry, start, end):
    return [(cx + rx * math.cos(math.radians(start + (end - start) * i / 20)),
             cy + ry * math.sin(math.radians(start + (end - start) * i / 20))) for i in range(21)]


SIX = [arc(.5, .68, .5, .32, 0, 360), [(0, .68), (.04, .5), (.14, .34), (.32, .17), (.6, 0)]]
NUMERALS = {  # the same shapes as NUMERALS in screens.js
    "0": (1, [arc(.5, .5, .5, .5, 0, 360)]),
    "1": (.45, [[(0, .2), (1, 0), (1, 1)]]),
    "2": (1, [arc(.5, .28, .48, .28, 190, 395) + [(0, 1), (1, 1)]]),
    "3": (1, [arc(.48, .245, .44, .245, 205, 450) + arc(.48, .745, .52, .255, 270, 515)]),
    "4": (1.05, [[(.74, 1), (.74, 0), (0, .7), (1, .7)]]),
    "5": (1, [[(.9, 0), (.18, 0), (.09, .45)] + arc(.47, .67, .53, .33, 222, 508)]),
    "6": (1, SIX),
    "7": (.95, [[(0, 0), (1, 0), (.35, 1)]]),
    "8": (1, [arc(.5, .245, .43, .245, 0, 360), arc(.5, .745, .5, .255, 0, 360)]),
    "9": (1, [[(1 - x, 1 - y) for x, y in s] for s in SIX]),
    "-": (.7, [[(0, .52), (1, .52)]]),
    ":": (0, [[(0, .3), (0, .3)], [(0, .78), (0, .78)]]),
}


def write_font():
    font = re.search(r"FONT_5X7 = \[(.*?)\n\];", (SITE / "gfx.js").read_text(encoding="utf-8"), re.S)[1]
    values = [int(v, 16) for v in re.findall(r"0x[0-9A-Fa-f]{2}", re.sub(r"//.*", "", font))]
    points, rows = [], []
    for ch, (width, strokes) in NUMERALS.items():
        rows.append(f"  {{'{ch}', {width:.2f}f, {len(points)}, {sum(map(len, strokes))}}},")
        for stroke in strokes:  # the last number says: a line runs from here to the next point
            points += [f"{{{x:.5f}f,{y:.5f}f,{int(i + 1 < len(stroke))}}}" for i, (x, y) in enumerate(stroke)]
    lines = "\n".join("  " + ",".join(points[i:i + 5]) + "," for i in range(0, len(points), 5))
    (OUT / "font_data.h").write_text(
        f"{CREDIT}\n#pragma once\n#include <stdint.h>\n\nconst uint8_t FONT_5X7[] = {{ // ASCII 32 to 126\n{c_bytes(bytes(values))}\n}};\n\n"
        f"struct NumeralPoint {{ float x, y; uint8_t joins; }};\nconst NumeralPoint NUMERAL_POINTS[] = {{\n{lines}\n}};\n\n"
        f"struct Numeral {{ char ch; float w; uint16_t first, count; }};\nconst Numeral NUMERALS[] = {{\n" + "\n".join(rows) + "\n};\n", encoding="utf-8")
    print(f"font: {len(values) // 5} characters")


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    areas = sys.argv[1:] or HOME
    write_courses([] if areas == ["all"] else areas)
    write_font()
