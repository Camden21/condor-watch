"""Download every well-mapped golf course in an area for the watch.

    python get_area.py                      (all the areas listed below)
    python get_area.py Austin "Los Angeles" (only these)
    python get_area.py --saved FOLDER       (reuse maps already downloaded there)

A course is kept when at least MIN_HOLES of its holes have a mapped line of play.
Standard library only. Map data: (c) OpenStreetMap contributors.
"""

import json
import re
import sys
import time
import urllib.request
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import get_course as gc

MIN_HOLES = 8
# south, west, north, east. A course in two boxes goes to the first.
AREAS = {
    "Ventura County": [("ventura", (34.05, -119.48, 34.60, -118.62))],
    "Los Angeles": [("la", (33.70, -118.95, 34.45, -117.65)), ("av", (34.45, -118.70, 34.85, -117.75))],
    "Orange County and Corona": [("oc", (33.40, -118.10, 33.95, -117.50))],
    "Santa Barbara": [("sb", (34.36, -120.25, 34.70, -119.48))],
    "Austin": [("austin", (30.05, -98.15, 30.75, -97.45))],
    "Dallas": [("dallas", (32.50, -97.15, 33.30, -96.45))],
}
COUNTY_AREA = {"Ventura County": "Ventura County", "Los Angeles County": "Los Angeles", "Orange County": "Orange County and Corona",
               "Riverside County": "Orange County and Corona", "San Bernardino County": "Los Angeles",
               "Santa Barbara County": "Santa Barbara"}

# Courses with no name on the map, recognised by where they are.
NAMES = {"way/1265806389": "Austin Country Club"}
CITIES = {"Irma": "Santa Barbara", "Downtown Brea": "Brea", "Veterans Administration": "Los Angeles",
          "Santa Ana Country Club": "Santa Ana", "Coto De Caza": "Coto de Caza", "Steiner Ranch": "Austin"}
# Which course is which, where the map only says "course 1". Told apart by their lengths.
RENAME = {
    "Los Angeles Country Club (course 1)": "Los Angeles Country Club (North)",
    "Los Angeles Country Club (course 2)": "Los Angeles Country Club (South)",
    "Alondra Park Golf Course (course 2)": "Alondra Park Golf Course (Par 3)",
    "Alondra Park Golf Course (course 1)": "Alondra Park Golf Course",
}
# Pars read from scorecards, for holes the map has no par for.
PARS = {
    "Ojai Valley Inn Golf Course": [4, 4, 3, 4, 4, 4, 4, 3, 5, 4, 3, 5, 4, 3, 5, 3, 4, 4],
    "Las Colinas Country Club": [4, 4, 5, 3, 4, 3, 5, 4, 4, 5, 3, 4, 3, 4, 4, 4, 3, 5],
    "TPC Four Seasons Las Colinas": [4, 3, 4, 4, 3, 4, 5, 4, 4, 4, 4, 4, 3, 4, 4, 5, 3, 4],
    "Brook Hollow Golf Club": [4, 4, 4, 3, 5, 4, 4, 3, 4, 3, 4, 4, 4, 4, 5, 3, 4, 4],
    "Santa Ana Country Club": [4, 4, 4, 3, 5, 4, 4, 5, 3, 4, 5, 3, 4, 3, 5, 4, 3, 5],
    "Mansfield National Golf Club": [4, 4, 5, 4, 3, 5, 4, 3, 4, 3, 4, 4, 5, 3, 4, 5, 4, 4],
    "Thorntree Golf Club": [4, 3, 4, 5, 4, 4, 3, 4, 5, 5, 4, 4, 4, 3, 5, 3, 4, 4],
    "Pecan Course": [5, 4, 4, 3, 4, 4, 4, 3, 4, 4, 4, 4, 3, 4, 4, 3, 4, 5],
    "Montecito Country Club": [4, 4, 3, 5, 4, 3, 4, 5, 3, 4, 5, 4, 4, 3, 4, 4, 3, 5],
    "Aliso Viejo Resort and Golf Course": [4, 4, 4, 4, 3, 4, 3, 4, 5, 4, 4, 3, 4, 5, 5, 3, 4, 5],
    "Diamond Bar Golf Course": [4, 4, 3, 5, 4, 5, 4, 4, 3, 4, 4, 5, 3, 4, 5, 4, 3, 4],
}
PAR_YARDS = {3: (40, 275), 4: (210, 540), 5: (390, 680)}


def download(box):
    b = ",".join(map(str, box))
    head = f"[out:json][timeout:170][bbox:{b}];"
    found = gc.overpass(head + '(nwr["leisure"="golf_course"];nwr["golf"~"^(hole|green|pin|bunker|'
                               'water_hazard|lateral_water_hazard|tee)$"];);out geom;')
    return found + gc.overpass(head + 'nwr["leisure"="golf_course"]->.g;nwr["natural"="water"](around.g:30);out geom;')


def load(key, box, saved):
    if not saved:
        return download(box)
    return [el for name in (f"{key}.json", f"{key}_water.json")
            for el in json.loads((saved / name).read_text(encoding="utf-8"))["elements"]]


def place_of(course, cache):
    """City and county, from OpenStreetMap's own lookup (at most one call a second)."""
    key = f"{course['type']}/{course['id']}"
    if key not in cache:
        lat, lon = gc.center_of(course)
        url = f"https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&lat={lat:.5f}&lon={lon:.5f}"
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": gc.USER_AGENT}), timeout=30) as r:
            a = json.load(r).get("address", {})
        cache[key] = {"city": next((a[k] for k in ("city", "town", "village", "hamlet", "suburb") if a.get(k)), ""),
                      "county": a.get("county", "")}
        time.sleep(1.1)
    return cache[key]


def with_line(data):
    return [h for h in data["holes"] if h["line"]]


def odd_holes(data):
    """Holes whose length makes no sense for their par: the numbers are probably mixed up."""
    return [h["n"] for h in with_line(data) if h["par"] in PAR_YARDS
            and not PAR_YARDS[h["par"]][0] <= gc.hole_yards(h) <= PAR_YARDS[h["par"]][1]]


def merge_parts(found):
    """A course mapped in pieces shows up more than once, with different holes in each."""
    result = []
    for data in found:
        for other in result:
            mine, theirs = ({h["n"] for h in d["holes"]} for d in (data, other))
            near = gc.haversine(data["at"], other["at"]) < 2600
            if near and data["base"] == other["base"] and mine and theirs and not mine & theirs:
                other["holes"] = sorted(other["holes"] + data["holes"], key=lambda h: h["n"])
                break
        else:
            result.append(data)
    return result


def join_nines(found):
    """The front and back nine are sometimes read as two courses. Put them together."""
    for back in list(found):
        late = [h for h in back["holes"] if h["line"] and h["n"] > 9]
        if len(late) < 7 or len(with_line(back)) - len(late) > 1:
            continue
        for front in found:
            early = [h for h in front["holes"] if h["line"] and h["n"] < 10]
            if front is not back and front["osm"] == back["osm"] and len(early) == 9 and len(with_line(front)) - 9 <= 1:
                front["holes"] = early + late
                front["name"] = front["base"]
                found.remove(back)
                break
    return found


def drop_copies(found):
    """A club and its courses are sometimes both on the map. Keep the more exact one."""
    def tees(d):
        return {tuple(h["tee"]) for h in with_line(d)}
    kept = []
    for data in sorted(found, key=lambda d: (d["split"], len(d["name"]))):
        if not any(len(tees(data) & tees(k)) * 2 > len(tees(data)) for k in kept):
            kept.append(data)
    return kept


def build(course, inside):
    return gc.build_courses(course, inside)[0]


def courses_in(elements, area, cache):
    unique = {(e["type"], e["id"]): e for e in elements}.values()
    outlines = [e for e in unique if e.get("tags", {}).get("leisure") == "golf_course" and "bounds" in e]
    features = [(gc.center_of(e), e) for e in unique
                if (e.get("tags", {}).get("golf") or e.get("tags", {}).get("natural") == "water") and ("bounds" in e or "lat" in e)]
    found, jobs = [], []
    for course in outlines:
        b, pad = course["bounds"], 0.004
        inside = [e for (lat, lon), e in features if b["minlat"] - pad <= lat <= b["maxlat"] + pad
                  and b["minlon"] - pad <= lon <= b["maxlon"] + pad]
        if any(e["tags"].get("golf") for e in inside if "tags" in e):
            jobs.append((course, inside))
    with ProcessPoolExecutor(3) as pool:
        results = list(pool.map(build, *zip(*jobs)))
    for (course, _), built in zip(jobs, results):
        for data in built:
            if with_line(data):
                name = " ".join(data["name"].replace("\u200e", "").split())
                found.append({**data, "name": name, "split": len(built) > 1, "at": gc.center_of(course), "outline": course,
                              "base": course.get("tags", {}).get("name", f"unnamed {course['id']}")})
    result = []
    kept = [d for d in join_nines(drop_copies(merge_parts(found))) if len(with_line(d)) >= MIN_HOLES]
    for data in kept:
        outline = data["outline"]
        if data["osm"] in NAMES:
            data["name"] = NAMES[data["osm"]]
        elif "name" not in outline.get("tags", {}):
            print(f"  Skipped a course with no name: {data['osm']} at {data['at']}")
            continue
        elif sum(d["base"] == data["base"] for d in kept) == 1:
            data["name"] = re.sub(r" \(course \d\)$", "", data["name"])
        odd = odd_holes(data)
        if len(odd) >= 5:
            print(f"  Skipped {data['name']}: lengths and pars disagree on holes {odd}")
            continue
        place = place_of(outline, cache)
        pars = PARS.get(data["name"])
        for hole in data["holes"]:
            if pars and not hole["par"]:
                hole["par"] = pars[hole["n"] - 1]
        data["area"] = COUNTY_AREA.get(place["county"], area)
        data["city"] = CITIES.get(place["city"], place["city"])
        data["name"] = RENAME.get(data["name"], data["name"])
        result.append({k: data[k] for k in ("v", "name", "city", "area", "attribution", "osm", "holes")})
    return result


def main():
    sys.stdout.reconfigure(errors="replace")
    words = sys.argv[1:]
    saved = None
    if "--saved" in words:
        at = words.index("--saved")
        saved = Path(words[at + 1])
        del words[at:at + 2]
    cache_file = saved / "places.json" if saved else None
    cache = json.loads(cache_file.read_text(encoding="utf-8")) if cache_file and cache_file.exists() else {}
    seen = {}
    for area in words or AREAS:
        for key, box in AREAS[area]:
            print(f"{area}...", flush=True)
            for data in courses_in(load(key, box, saved), area, cache):
                spot = (data["osm"], data["name"])
                twin = (gc.slug_of(data["name"]), data["city"])
                # The same course from a neighbouring box can be cut off: keep the fuller one.
                if spot not in seen or len(with_line(data)) > len(with_line(seen[spot][0])):
                    seen[spot] = (data, twin)
    slugs = {}
    for data, _ in seen.values():
        slug = gc.slug_of(data["name"])
        if slug in slugs:  # two clubs share a name
            data["name"] += f" ({data['city']})"
        slugs[gc.slug_of(data["name"])] = data
        gc.save(data)
    gc.rebuild_bundle()
    if cache_file:
        cache_file.write_text(json.dumps(cache), encoding="utf-8")
    print(f"Saved {len(seen)} courses. Map data {gc.ATTRIBUTION}")


if __name__ == "__main__":
    try:
        main()
    except (gc.CourseError, KeyError) as error:
        sys.exit(f"\n{error}")
