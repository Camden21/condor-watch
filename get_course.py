"""Download a golf course from OpenStreetMap into a small JSON file for the watch.
get_area.py does the same for every course in a whole area.

    python get_course.py "Rancho Park Golf Course"
    python get_course.py 34.0447,-118.4130        (a point on or near the course)
    python get_course.py --id way/123456          (an exact OpenStreetMap object)

Writes courses/<name>.json, rebuilds courses/courses.js for the simulator, and
prints a coverage report. Standard library only.
Map data: (c) OpenStreetMap contributors, https://www.openstreetmap.org/copyright
"""

import argparse
import json
import math
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from pathlib import Path

OVERPASS_URL = "https://overpass-api.de/api/interpreter"
USER_AGENT = "golf-course-downloader/1.0"
ATTRIBUTION = "© OpenStreetMap contributors"
COURSES_DIR = Path(__file__).resolve().parent / "courses"

EARTH_RADIUS_YD = 6371008.8 / 0.9144
NEAR_POINT_M = 2000        # search radius when given a lat,long
GREEN_MATCH_YD = 40        # a hole line must end this close to its green
HAZARD_CORRIDOR_YD = 40    # keep hazards this close to the line of play
PAST_GREEN_YD = 50         # look this far beyond the end of the hole line
MAX_SHAPE_POINTS = 8
MAX_LINE_POINTS = 12
POORLY_MAPPED_BELOW = 0.8


class CourseError(Exception):
    """A problem to show the user without a traceback."""


# ---------------------------------------------------------------- Overpass

def overpass(query):
    body = urllib.parse.urlencode({"data": query}).encode()
    request = urllib.request.Request(
        OVERPASS_URL, data=body, headers={"User-Agent": USER_AGENT})
    problem = ""
    for wait in (0, 10, 30):
        if wait:
            print(f"  {problem}. Trying again in {wait} seconds...")
            time.sleep(wait)
        try:
            with urllib.request.urlopen(request, timeout=150) as response:
                result = json.load(response)
        except urllib.error.HTTPError as error:
            if error.code not in (429, 500, 502, 503, 504):
                raise CourseError(f"Overpass refused the request: HTTP {error.code}")
            problem = f"Overpass is busy (HTTP {error.code})"
        except (urllib.error.URLError, TimeoutError, ConnectionError) as error:
            problem = f"Could not reach Overpass ({getattr(error, 'reason', error)})"
        except json.JSONDecodeError:
            problem = "Overpass sent an unreadable answer"
        else:
            # Overpass reports its own timeouts as a "remark" in a normal reply.
            if "error" not in result.get("remark", "").lower():
                return result["elements"]
            problem = "Overpass could not finish the query"
    raise CourseError(problem + ". Please try again later.")


def search_name(text):
    pattern = re.sub(r"([.^$*+?()\[\]{}|\\])", r"\\\1", text)
    quoted = pattern.replace("\\", "\\\\").replace('"', '\\"')
    return overpass(
        f'[out:json][timeout:120];nwr["leisure"="golf_course"]["name"~"{quoted}",i];'
        "out geom 30;")


def describe(course):
    lat, lon = center_of(course)
    name = course.get("tags", {}).get("name", "(no name)")
    return f"{name}  --id {course['type']}/{course['id']}  at {lat:.4f},{lon:.4f}"


def choose(matches, what):
    """Return the only match. Never guess between several."""
    if len(matches) == 1:
        return matches[0]
    listing = "\n".join("  " + describe(m) for m in matches)
    raise CourseError(f"{what} Run again with one of these --id values:\n{listing}")


def find_by_name(name):
    matches = search_name(name)
    if matches:
        exact = [m for m in matches
                 if m["tags"]["name"].casefold() == name.strip().casefold()]
        return choose(exact or matches, f'Several courses match "{name}".')
    filler = {"golf", "course", "club", "country", "the", "gc", "cc"}
    short = " ".join(w for w in name.split() if w.lower() not in filler)
    similar = search_name(short) if len(short) >= 4 and short != name else []
    if similar:
        listing = "\n".join("  " + describe(m) for m in similar)
        raise CourseError(f'No course is named "{name}". Similar names:\n{listing}')
    raise CourseError(
        f'No course is named "{name}". Try a lat,long on the course instead, such as:\n'
        "  python get_course.py 34.0447,-118.4130")


def find_by_point(lat, lon):
    matches = overpass(
        f'[out:json][timeout:120];nwr["leisure"="golf_course"]'
        f"(around:{NEAR_POINT_M},{lat},{lon});out geom;")
    if not matches:
        raise CourseError(f"No golf course within {NEAR_POINT_M} m of {lat},{lon}.")
    containing = [m for m in matches if inside((lat, lon), boundary_edges(m))]
    return choose(containing or matches, "Several courses are near that point.")


def find_by_id(text):
    match = re.fullmatch(r"(node|way|relation)/(\d+)", text)
    if not match:
        raise CourseError("--id must look like way/123456 or relation/123456.")
    found = overpass(f"[out:json][timeout:60];{match[1]}({match[2]});out geom;")
    if not found:
        raise CourseError(f"OpenStreetMap has no {text}.")
    return found[0]


def download_features(course):
    if "bounds" in course:
        b = course["bounds"]
        south, west, north, east = b["minlat"], b["minlon"], b["maxlat"], b["maxlon"]
        pad = 0.001
    else:  # the course is mapped as a single point
        south = north = course["lat"]
        west = east = course["lon"]
        pad = 0.01
    box = f"{south - pad},{west - pad},{north + pad},{east + pad}"
    # Ponds are often tagged only natural=water, so ask for those as well.
    return overpass(
        f'[out:json][timeout:120][bbox:{box}];(nwr["golf"];nwr["natural"="water"];);out geom;')


# ---------------------------------------------------------------- geometry
# Points are (lat, lon). Shapes are worked out on a flat local grid in yards
# ("xy"), which is accurate at this size. Reported distances use haversine.

def haversine(a, b):
    lat1, lat2 = math.radians(a[0]), math.radians(b[0])
    dlat, dlon = lat2 - lat1, math.radians(b[1] - a[1])
    h = (math.sin(dlat / 2) ** 2
         + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2)
    return 2 * EARTH_RADIUS_YD * math.asin(min(1, math.sqrt(h)))


class Grid:
    def __init__(self, origin):
        self.lat0, self.lon0 = origin
        self.per_lat = math.radians(1) * EARTH_RADIUS_YD
        self.per_lon = self.per_lat * math.cos(math.radians(self.lat0))

    def xy(self, p):
        return ((p[1] - self.lon0) * self.per_lon, (p[0] - self.lat0) * self.per_lat)

    def latlon(self, q):
        return (self.lat0 + q[1] / self.per_lat, self.lon0 + q[0] / self.per_lon)


def points_of(geometry):
    return [(g["lat"], g["lon"]) for g in geometry if g]


def rings(el):
    """Outlines of an element. Split multipolygon outlines are joined up."""
    if el["type"] == "node":
        return [[(el["lat"], el["lon"])]]
    if el["type"] == "way":
        return [points_of(el.get("geometry", []))]
    parts = [points_of(m.get("geometry", [])) for m in el.get("members", [])
             if m["type"] == "way" and m.get("role", "") in ("outer", "")]
    parts = [p for p in parts if p]
    result = []
    while parts:
        ring = parts.pop(0)
        while ring[0] != ring[-1]:
            for i, part in enumerate(parts):
                if part[0] == ring[-1]:
                    ring += part[1:]
                    break
                if part[-1] == ring[-1]:
                    ring += part[::-1][1:]
                    break
            else:
                break
            parts.pop(i)
        result.append(ring)
    return result


def boundary_edges(el):
    if el["type"] == "way":
        lines = [points_of(el.get("geometry", []))]
    else:
        lines = [points_of(m.get("geometry", [])) for m in el.get("members", [])
                 if m["type"] == "way" and m.get("role", "") in ("outer", "inner", "")]
    return [edge for line in lines for edge in zip(line, line[1:])]


def center_of(el):
    if "bounds" in el:
        b = el["bounds"]
        return (b["minlat"] + b["maxlat"]) / 2, (b["minlon"] + b["maxlon"]) / 2
    return el["lat"], el["lon"]


def inside(p, edges):
    """Even-odd test. Works in lat/lon or xy, and with holes in the shape."""
    result = False
    for a, b in edges:
        if (a[1] > p[1]) != (b[1] > p[1]):
            if p[0] < a[0] + (p[1] - a[1]) * (b[0] - a[0]) / (b[1] - a[1]):
                result = not result
    return result


def nearest_on_segment(p, a, b):
    """Fraction along a-b of the point nearest p, and the distance to it."""
    ex, ey = b[0] - a[0], b[1] - a[1]
    length2 = ex * ex + ey * ey
    t = ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / length2 if length2 else 0
    t = max(0, min(1, t))
    return t, math.dist(p, (a[0] + t * ex, a[1] + t * ey))


def distance_to_shape(p, ring):
    """Distance from p to a closed outline in xy; 0 when inside it."""
    if len(ring) == 1:
        return math.dist(p, ring[0])
    edges = list(zip(ring, ring[1:]))
    if inside(p, edges):
        return 0
    return min(nearest_on_segment(p, a, b)[1] for a, b in edges)


def centroid(ring):
    area = cx = cy = 0
    x0, y0 = ring[0]
    for (ax, ay), (bx, by) in zip(ring, ring[1:]):
        ax, ay, bx, by = ax - x0, ay - y0, bx - x0, by - y0
        cross = ax * by - bx * ay
        area += cross
        cx += (ax + bx) * cross
        cy += (ay + by) * cross
    if abs(area) < 1e-6:
        return (sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring))
    return x0 + cx / (3 * area), y0 + cy / (3 * area)


def simplify(points, max_points):
    """Douglas-Peucker, loosening the tolerance until few enough points remain."""
    def reduce(pts, tolerance):
        if len(pts) < 3:
            return pts
        distances = [nearest_on_segment(p, pts[0], pts[-1])[1] for p in pts[1:-1]]
        worst = max(distances)
        if worst <= tolerance:
            return [pts[0], pts[-1]]
        split = distances.index(worst) + 1
        return reduce(pts[:split + 1], tolerance)[:-1] + reduce(pts[split:], tolerance)

    closed = len(points) > 3 and points[0] == points[-1]
    tolerance = 1.0
    while True:
        result = reduce(points, tolerance)
        if closed:
            result = result[:-1]
        if len(result) <= max_points:
            return result
        tolerance *= 1.4


def densify(points, step=5):
    """Add points along the edges, so long edges crossing a hole are not missed."""
    result = list(points[:1])
    for a, b in zip(points, points[1:]):
        count = max(1, math.ceil(math.dist(a, b) / step))
        result += [(a[0] + (b[0] - a[0]) * i / count, a[1] + (b[1] - a[1]) * i / count)
                   for i in range(1, count + 1)]
    return result


class PlayLine:
    """The line of play from the tee, extended a little past its end."""

    def __init__(self, xy_points, grid):
        a, b = xy_points[-2], xy_points[-1]
        scale = PAST_GREEN_YD / math.dist(a, b)
        beyond = (b[0] + (b[0] - a[0]) * scale, b[1] + (b[1] - a[1]) * scale)
        self.points = [*xy_points, beyond]
        latlon = [grid.latlon(p) for p in self.points]
        self.lengths = [haversine(p, q) for p, q in zip(latlon, latlon[1:])]

    def locate(self, p):
        """(yards from the tee along the line, yards away from the line)"""
        best = (0, math.inf)
        start = 0
        for a, b, length in zip(self.points, self.points[1:], self.lengths):
            t, offset = nearest_on_segment(p, a, b)
            if offset < best[1]:
                best = (start + t * length, offset)
            start += length
        return best


def green_front_back(ring, approach, center):
    """Where the line from `approach` through the center enters and leaves."""
    length = math.dist(approach, center)
    if length == 0 or len(ring) < 4:
        return None, None
    dx, dy = (center[0] - approach[0]) / length, (center[1] - approach[1]) / length
    crossings = []
    for a, b in zip(ring, ring[1:]):
        ex, ey = b[0] - a[0], b[1] - a[1]
        wx, wy = a[0] - approach[0], a[1] - approach[1]
        denominator = dx * ey - dy * ex
        if abs(denominator) < 1e-9:
            continue
        along = (wx * ey - wy * ex) / denominator
        across = (wx * dy - wy * dx) / denominator
        if 0 <= across <= 1 and along > 0:
            crossings.append(along)
    if len(crossings) < 2:
        return None, None
    near, far = min(crossings), max(crossings)
    return ((approach[0] + dx * near, approach[1] + dy * near),
            (approach[0] + dx * far, approach[1] + dy * far))


# ----------------------------------------------------------- building holes

def whole_number(text):
    match = re.fullmatch(r"\D*(\d{1,2})\D*", text or "")
    return int(match[1]) if match else None


def hole_number(tags):
    return whole_number(tags.get("ref")) or whole_number(tags.get("name"))


def course_label(tags):
    """Which course a hole belongs to, when its tags say so."""
    for key in ("golf:course:name", "golf:course", "course"):
        if tags.get(key):
            return tags[key].strip()
    label = re.sub(r"\d+|\bhole\b|#", " ", tags.get("name", ""), flags=re.I)
    return " ".join(label.split()).strip(" -,:")


def rounded(grid, p):
    lat, lon = grid.latlon(p)
    return [round(lat, 6), round(lon, 6)]


def read_hole(el, grid, greens, notes):
    """Match one golf=hole line to its green and point it from tee to green."""
    tags = el["tags"]
    line = []
    for p in points_of(el.get("geometry", [])):
        q = grid.xy(p)
        if not line or math.dist(q, line[-1]) > 0.1:
            line.append(q)
    number = hole_number(tags)
    if len(line) < 2 or not number:
        notes.append(f"Skipped hole line way/{el['id']}: "
                     + ("too short." if number else "it has no hole number."))
        return None

    def nearest_green(p):
        return min(((distance_to_shape(p, g["ring"]), i) for i, g in enumerate(greens)),
                   default=(math.inf, None))

    at_end, at_start = nearest_green(line[-1]), nearest_green(line[0])
    if at_start[0] <= 5 < at_end[0]:
        line.reverse()
        at_end = at_start
        notes.append(f"Hole {number} was drawn from green to tee, so it was flipped.")
    return {
        "n": number,
        "par": whole_number(tags.get("par")),
        "label": course_label(tags),
        "line": line,
        "green": at_end[1] if at_end[0] <= GREEN_MATCH_YD else None,
        "length": sum(math.dist(a, b) for a, b in zip(line, line[1:])),
    }


def drop_duplicates(holes, notes):
    """The same hole drawn twice (often once per tee): keep the longest line."""
    kept = {}
    for index, hole in enumerate(sorted(holes, key=lambda h: -h["length"])):
        key = (hole["n"], hole["green"] if hole["green"] is not None else f"none{index}")
        if key in kept:
            notes.append(f"Hole {hole['n']} has more than one line to the same green. "
                         "Kept the longest.")
        else:
            kept[key] = hole
    return sorted(kept.values(), key=lambda h: h["n"])


def has_repeats(holes):
    return len({h["n"] for h in holes}) < len(holes)


def split_courses(holes, notes):
    """Separate courses sharing one property. Returns [(label, holes), ...]."""
    if not has_repeats(holes):
        return [("", holes)]
    counts = Counter(h["label"] for h in holes)
    groups = {}
    for hole in holes:
        # A label on only a few holes is a nickname, not a course name.
        label = hole["label"] if counts[hole["label"]] >= 5 else ""
        groups.setdefault(label, []).append(hole)
    result = []
    for label, group in groups.items():
        if has_repeats(group):
            notes.append("Hole numbers repeat, so the holes were split into courses by "
                         "location. Check the yardages against a scorecard.")
            result += [(label, chain) for chain in chain_by_location(group, notes)]
        else:
            result.append((label, group))
    return sorted(result, key=lambda item: -len(item[1]))


def chain_by_location(holes, notes):
    """Build courses by following each green to the nearest next tee."""
    chains = []

    def cost(chain, hole):
        walk = math.dist(chain[-1]["line"][-1], hole["line"][0])
        # A par-3 course is unlikely to continue with a par 4 or 5.
        if (len(chain) >= 3 and all(h["par"] == 3 for h in chain)
                and hole["par"] not in (3, None)):
            walk += 300
        return walk

    for number in sorted({h["n"] for h in holes}):
        waiting = [h for h in holes if h["n"] == number]
        open_chains = list(chains)
        options = sorted(((cost(c, h), i, j) for i, c in enumerate(open_chains)
                          for j, h in enumerate(waiting)), key=lambda option: option[0])
        if len(waiting) == 1 and len(options) > 1 and options[1][0] - options[0][0] < 100:
            notes.append(f"Unsure which course hole {number} belongs to.")
        used_chains, used_holes = set(), set()
        for _, i, j in options:
            if i not in used_chains and j not in used_holes:
                open_chains[i].append(waiting[j])
                used_chains.add(i)
                used_holes.add(j)
        chains += [[h] for j, h in enumerate(waiting) if j not in used_holes]
    return chains


def finish_hole(hole, grid, greens, pins, hazards):
    """Turn a matched hole into the compact form that gets saved."""
    line = hole["line"]
    play = PlayLine(line, grid)
    result = {
        "n": hole["n"],
        "par": hole["par"],
        "tee": rounded(grid, line[0]),
        "line": [rounded(grid, p) for p in simplify(line, MAX_LINE_POINTS)],
        "green": None,
        "pin": None,
        "haz": [],
    }
    if hole["green"] is not None:
        green = greens[hole["green"]]
        ring, center = green["ring"], green["center"]
        # Approach from the last bend that is clearly short of the green.
        approach = next((p for p in reversed(line) if math.dist(p, center) >= 20
                         and distance_to_shape(p, ring) > 0), line[0])
        front, back = green_front_back(ring, approach, center)
        result["green"] = {
            "c": rounded(grid, center),
            "f": rounded(grid, front) if front else None,
            "b": rounded(grid, back) if back else None,
            "p": [rounded(grid, p) for p in simplify(ring, MAX_SHAPE_POINTS)],
        }
        on_green = [p for p in pins if distance_to_shape(p, ring) <= 5]
        if on_green:
            result["pin"] = rounded(
                grid, min(on_green, key=lambda p: math.dist(p, center)))

    for kind, ring in hazards:
        near = [along for along, offset in map(play.locate, densify(ring))
                if offset <= HAZARD_CORRIDOR_YD]
        if near and max(near) > 5:  # otherwise it is behind the tee
            result["haz"].append({
                "t": kind,
                "f": round(min(near)),
                "c": round(max(near)),
                "p": [rounded(grid, p) for p in simplify(ring, MAX_SHAPE_POINTS)],
            })
    result["haz"].sort(key=lambda h: h["f"])
    return result


def green_only_hole(number, green, grid):
    """A numbered green without a hole line: no line of play, so center only."""
    return {
        "n": number, "par": None, "tee": None, "line": [],
        "green": {"c": rounded(grid, green["center"]), "f": None, "b": None,
                  "p": [rounded(grid, p) for p in simplify(green["ring"], MAX_SHAPE_POINTS)]},
        "pin": None, "haz": [],
    }


def joined_hole(number, tees, green):
    """A hole with no line, but whose tee and green carry its number: join them.
    The line is straight, so a hole that bends comes out a little short."""
    start = max(tees, key=lambda p: math.dist(p, green["center"]))  # the back tee
    length = math.dist(start, green["center"])
    if not 50 <= length <= 650:
        return None
    return {"n": number, "par": green["par"], "label": "", "green": green["index"],
            "line": [start, green["center"]], "length": length}


def build_courses(course, elements):
    """Returns ([course data, ...], [notes for the report])."""
    notes = []
    grid = Grid(center_of(course))
    edges = boundary_edges(course)
    if not edges:
        notes.append("The course has no mapped boundary. Nearby holes were used.")

    def on_course(points):
        if not edges:
            return True
        return sum(inside(p, edges) for p in points) * 2 >= len(points) > 0

    greens, pins, hazards, hole_elements = [], [], [], []
    tees = {}  # hole number: the middle of each tee box that says which hole it is for
    for el in elements:
        tags = el.get("tags", {})
        kind = tags.get("golf")
        shapes = [[grid.xy(p) for p in ring] for ring in rings(el) if ring]
        if not shapes:
            continue
        if kind == "hole" and el["type"] == "way":
            if on_course(rings(el)[0]):
                hole_elements.append(el)
        elif kind == "green":
            ring = max(shapes, key=len)
            greens.append({"ring": ring, "center": centroid(ring), "n": hole_number(tags),
                           "index": len(greens), "par": whole_number(tags.get("par")),
                           "on_course": on_course([grid.latlon(p) for p in ring])})
        elif kind == "tee" and hole_number(tags) and on_course(rings(el)[0]):
            tees.setdefault(hole_number(tags), []).append(centroid(max(shapes, key=len)))
        elif kind == "pin" and el["type"] == "node":
            pins.append(shapes[0][0])
        elif kind == "bunker":
            hazards += [("b", shape) for shape in shapes]
        elif (kind in ("water_hazard", "lateral_water_hazard")
              or (tags.get("natural") == "water" and tags.get("water") != "swimming_pool")):
            hazards += [("w", shape) for shape in shapes]

    holes = [h for el in hole_elements if (h := read_hole(el, grid, greens, notes))]
    lined = {h["n"] for h in holes}
    for number in sorted(set(tees) - lined):
        numbered = [gr for gr in greens if gr["n"] == number and gr["on_course"]]
        hole = joined_hole(number, tees[number], numbered[0]) if len(numbered) == 1 else None
        if hole:
            holes.append(hole)
            notes.append(f"Hole {number} has no line, so its tee was joined straight to its green.")
    groups = split_courses(drop_duplicates(holes, notes), notes) if holes else [("", [])]

    base_name = course.get("tags", {}).get("name", "Golf course")
    courses = []
    for index, (label, group) in enumerate(groups):
        name = base_name
        if len(groups) > 1:
            name += f" ({label})" if label else f" (course {index + 1})"
        finished = [finish_hole(h, grid, greens, pins, hazards) for h in group]
        if len(groups) == 1:
            known = {h["n"] for h in finished}
            for green in greens:
                if green["n"] and green["on_course"] and green["n"] not in known:
                    known.add(green["n"])
                    finished.append(green_only_hole(green["n"], green, grid))
        finished.sort(key=lambda h: h["n"])
        courses.append({
            "v": 1,
            "name": name,
            "attribution": ATTRIBUTION,
            "osm": f"{course['type']}/{course['id']}",
            "holes": finished,
        })

    # Numbered greens without a line are already listed as "Missing hole line".
    used = [h["green"] for h in holes if h["green"] is not None]
    spare = sum(g["on_course"] and i not in used and not g["n"]
                for i, g in enumerate(greens))
    if spare:
        notes.append(f"{spare} mapped greens are not at the end of any hole line "
                     "(often practice greens).")
    return courses, notes


# ------------------------------------------------------------------ output

def slug_of(name):
    plain = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", plain.lower()).strip("-") or "course"


def save(data):
    COURSES_DIR.mkdir(exist_ok=True)
    for hole in data["holes"]:
        if hole["par"] and not 3 <= hole["par"] <= 6:   # a typo on the map, like par 44
            hole["par"] = None
    path = COURSES_DIR / f"{slug_of(data['name'])}.json"
    if path.exists():  # keep the city and area from get_area.py, and the heights from get_heights.py
        old = json.loads(path.read_text(encoding="utf-8"))
        data = {**{k: old[k] for k in ("city", "area", "ground") if k in old}, **data}
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")),
                    encoding="utf-8")
    return path


def summary(slug, data):
    """What the course picker needs to know without opening the course."""
    mapped = [h for h in data["holes"] if h["line"]]
    numbers = {h["n"] for h in mapped}
    last = max(numbers, default=0)
    pars = [h["par"] for h in mapped]
    spots = [p for h in data["holes"] for p in h["line"] + ([h["tee"]] if h["tee"] else []) + ([h["green"]["c"]] if h["green"] else [])]
    lats, lons = zip(*spots)
    return {"id": slug, "name": data["name"], "city": data.get("city", ""), "area": data.get("area", "Other"),
            "holes": len(mapped), "par": sum(pars) if all(pars) else 0, "yards": round(sum(map(hole_yards, mapped))),
            "missing": [n for n in range(1, (last if last > 18 else 18 if last > 9 else 9) + 1) if n not in numbers],
            "noGreen": [h["n"] for h in mapped if not h["green"]],
            # south, west, north, east: how the watch finds the course you are at
            "box": [round(v, 4) for v in (min(lats), min(lons), max(lats), max(lons))]}


def rebuild_bundle():
    """A page opened by double-click cannot read .json files, only scripts. So each
    course also gets a small .js file, and courses.js lists them all."""
    listing = []
    today = time.strftime("%Y%m%d%H%M")
    for path in sorted(COURSES_DIR.glob("*.json")):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except ValueError:
            print(f"Left {path.name} out: it is not valid JSON.")
            continue
        text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
        path.with_suffix(".js").write_text(
            f"// Made by get_course.py. {ATTRIBUTION}\ngotCourse({json.dumps(path.stem)}, {text});\n",
            encoding="utf-8")
        listing.append(summary(path.stem, data))
    text = ",\n".join(json.dumps(c, ensure_ascii=False, separators=(",", ":")) for c in listing)
    (COURSES_DIR / "courses.js").write_text(
        f"// Made by get_course.py. {ATTRIBUTION}\nwindow.COURSE_VERSION = '{today}';\nwindow.COURSE_LIST = [\n{text}\n];\n",
        encoding="utf-8")


def hole_yards(hole):
    """Tee to green center along the hole line."""
    path = [tuple(p) for p in hole["line"]]
    if not path:
        return None
    if hole["green"]:
        path[-1] = tuple(hole["green"]["c"])
    return round(sum(haversine(a, b) for a, b in zip(path, path[1:])))


def print_report(data, path):
    holes = data["holes"]
    print(f"\n=== {data['name']} ({data['osm']}) ===")
    print("Hole  Par  Yards  Line  Green  Front/back  Pin  Bunkers  Water")
    for h in holes:
        green = h["green"]
        kinds = Counter(z["t"] for z in h["haz"])
        print(f"{h['n']:>4}  {h['par'] or '-':>3}  {hole_yards(h) or '-':>5}  "
              f"{'yes' if h['line'] else 'NO':<4}  {'yes' if green else 'NO':<5}  "
              f"{'yes' if green and green['f'] else 'NO':<10}  "
              f"{'yes' if h['pin'] else '-':<3}  {kinds['b']:>7}  {kinds['w']:>5}")

    highest = max((h["n"] for h in holes), default=18)
    expected = max(9, math.ceil(highest / 9) * 9)
    found = {h["n"] for h in holes}

    def numbers(values):
        return ", ".join(map(str, values)) or "none"

    complete = sum(bool(h["line"] and h["green"]) for h in holes)
    print(f"\nHoles found:        {len(holes)} of {expected}")
    print(f"Not found at all:   {numbers(n for n in range(1, expected + 1) if n not in found)}")
    print(f"Missing hole line:  {numbers(h['n'] for h in holes if not h['line'])}")
    print(f"Missing green:      {numbers(h['n'] for h in holes if not h['green'])}")
    print(f"Missing par:        {numbers(h['n'] for h in holes if not h['par'])}")
    print(f"Line and green:     {complete} of {expected} ({complete / expected:.0%})")
    if complete / expected < POORLY_MAPPED_BELOW:
        print("WARNING: this course is poorly mapped in OpenStreetMap.")
    print(f"Saved {path} ({path.stat().st_size:,} bytes)")


def main():
    sys.stdout.reconfigure(errors="replace")
    parser = argparse.ArgumentParser(
        description="Download a golf course from OpenStreetMap for the watch.")
    parser.add_argument("course", nargs="?", help='course name, or "lat,long"')
    parser.add_argument("--at", metavar="LAT,LONG",
                        help="a point on the course (write --at=-33.9,151.2 if negative)")
    parser.add_argument("--id", metavar="TYPE/ID", help="OpenStreetMap id, like way/123456")
    args = parser.parse_args()
    if sum(bool(v) for v in (args.course, args.at, args.id)) != 1:
        parser.error('give one of: a course name, a "lat,long" point, or --id')

    number = r"\s*(-?\d+(?:\.\d+)?)\s*"
    point = re.fullmatch(f"{number},{number}", args.at or args.course or "")
    if args.at and not point:
        parser.error("--at must look like 34.0447,-118.4130")

    print("Looking for the course...")
    if args.id:
        course = find_by_id(args.id)
    elif point:
        course = find_by_point(float(point[1]), float(point[2]))
    else:
        course = find_by_name(args.course)
    print(f"Found {describe(course)}")
    print("Downloading golf features...")
    courses, notes = build_courses(course, download_features(course))

    for data in courses:
        if data["holes"]:
            print_report(data, save(data))
        else:
            print(f"\nWARNING: {data['name']} has no usable holes mapped. Nothing was saved.")
    if notes:
        print("\nNotes:")
        for note in dict.fromkeys(notes):
            print(f"  - {note}")
    if COURSES_DIR.exists():
        rebuild_bundle()
    print(f"\nMap data {ATTRIBUTION}")


if __name__ == "__main__":
    try:
        main()
    except CourseError as error:
        sys.exit(f"\n{error}")
