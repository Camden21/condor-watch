"""Add well-known golf courses, state by state, from the names in top_courses.txt.

    python get_top.py --saved FOLDER            (every state in top_courses.txt)
    python get_top.py --saved FOLDER AZ HI      (only these)
    python get_top.py --saved FOLDER --pick     (only show which courses would be used)
    python get_top.py --saved FOLDER --download (only fetch the maps, two requests at a time)

FOLDER keeps the downloaded maps, so running it again carries on where it stopped.
Takes the first WANTED names in each state whose holes are well mapped.
Standard library only. Map data: (c) OpenStreetMap contributors.
"""

import json
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import get_area as ga
import get_course as gc

WANTED = 20
MIN_HOLES = 15       # of 18, or 8 of 9
CHUNK = 12           # courses asked for in one request
STATES = dict(p.split(":") for p in (
    "AL:Alabama AK:Alaska AZ:Arizona AR:Arkansas CO:Colorado CT:Connecticut DE:Delaware FL:Florida GA:Georgia HI:Hawaii ID:Idaho "
    "IL:Illinois IN:Indiana IA:Iowa KS:Kansas KY:Kentucky LA:Louisiana ME:Maine MD:Maryland MA:Massachusetts MI:Michigan MN:Minnesota "
    "MS:Mississippi MO:Missouri MT:Montana NE:Nebraska NV:Nevada NH:New_Hampshire NJ:New_Jersey NM:New_Mexico NY:New_York "
    "NC:North_Carolina ND:North_Dakota OH:Ohio OK:Oklahoma OR:Oregon PA:Pennsylvania RI:Rhode_Island SC:South_Carolina SD:South_Dakota "
    "TN:Tennessee UT:Utah VT:Vermont VA:Virginia WA:Washington WV:West_Virginia WI:Wisconsin WY:Wyoming").split())
FILLER = {"golf", "course", "courses", "club", "country", "the", "at", "of", "and", "gc", "cc", "g", "c", "links", "resort", "a", "s", "&", "in"}
SMALL = re.compile(r"par[- ]?3|short course|executive|putting|practice|pitch|mini|disc|driving range|footgolf|academy", re.I)


def words(name):
    plain = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower().replace("'", "").replace("saint ", "st ").replace("mt.", "mount")
    return [w for w in re.split(r"[^a-z0-9]+", plain) if w]


def key(name):
    found = [w for w in words(name) if w not in FILLER]
    return found or words(name)


def fits(wanted, name):
    """0 = no match, bigger = closer. The wanted words must all be there, side by side."""
    want, have = key(wanted), key(name)
    n = len(want)
    if not any(have[i:i + n] == want for i in range(len(have) - n + 1)):
        return 0
    extra = len(have) - n
    if n == 1 and extra > 1:   # one common word is not enough to tell two clubs apart
        return 0
    if n == 1 and have[0] != want[0]:
        return 0
    return 10 - extra


def ask(query, tries=9):
    """Like gc.overpass, but patient: the public map server is often busy."""
    body = urllib.parse.urlencode({"data": query}).encode()
    for n in range(tries):
        try:
            request = urllib.request.Request(gc.OVERPASS_URL, data=body, headers={"User-Agent": gc.USER_AGENT})
            with urllib.request.urlopen(request, timeout=240) as response:
                reply = json.load(response)
            if "remark" not in reply:
                return reply["elements"]
            problem = reply["remark"]
        except (OSError, ValueError) as error:
            problem = str(error)
        print(f"    map server busy ({problem[:50]}), waiting", flush=True)
        time.sleep(min(15 * (n + 1), 60))
    raise gc.CourseError("The map server did not answer.")


def state_index(st, folder):
    """Every course in the state, with how many holes are mapped inside its box."""
    file = folder / "states" / f"{st}.json"
    if file.exists():
        elements = json.loads(file.read_text(encoding="utf-8"))["elements"]
    else:
        elements = ask(f'[out:json][timeout:170];area["ISO3166-2"="US-{st}"]["admin_level"="4"]->.s;'
                       'nwr["leisure"="golf_course"](area.s);out tags bb;way["golf"="hole"](area.s);out tags center;')
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(json.dumps({"elements": elements}), encoding="utf-8")
    holes = [(e["center"]["lat"], e["center"]["lon"], e["tags"].get("ref", "")) for e in elements if e["tags"].get("golf") == "hole" and "center" in e]
    courses = []
    for e in elements:
        b = e.get("bounds")
        if e["tags"].get("leisure") != "golf_course" or not b or "name" not in e["tags"]:
            continue
        inside = [r for lat, lon, r in holes if b["minlat"] <= lat <= b["maxlat"] and b["minlon"] <= lon <= b["maxlon"]]
        numbers = {int(r) for r in inside if r.isdigit() and 0 < int(r) < 19}
        courses.append({"name": e["tags"]["name"], "id": (e["type"], e["id"]), "box": b, "holes": len(inside), "numbers": len(numbers)})
    return courses


def choose(st, names, folder):
    index = [c for c in state_index(st, folder) if not SMALL.search(c["name"])]
    picked, poor, absent = [], [], []
    taken = set()
    for name in names:
        found = sorted(((fits(name, c["name"]), c["numbers"], c) for c in index if fits(name, c["name"])), key=lambda x: (-x[0], -x[1]))
        if not found:
            absent.append(name)
            continue
        best = max(f[1] for f in found)
        good = [f for f in found if f[1] >= MIN_HOLES or (f[1] == 9 and best == 9)]
        if not good:
            poor.append(found[0][2]["name"])
            continue
        c = good[0][2]
        if c["id"] not in taken:
            taken.add(c["id"])
            picked.append(c)
    # full courses first, then others that are fully mapped to fill a short list, then nines
    full = [c for c in picked if c["numbers"] >= MIN_HOLES]
    spare = sorted((c for c in index if c["numbers"] >= 18 and c["id"] not in taken), key=lambda c: c["name"])
    more = spare if len(full) < WANTED + 6 else []
    return full + more + [c for c in picked if c["numbers"] < MIN_HOLES], poor, absent


def fetch(st, group, folder):
    """The full map of a group of courses, in one request."""
    file = folder / "top" / f"{st}_{hash_of('_'.join(str(c['id'][1]) for c in group))}.json"
    if not file.exists():
        parts = "".join(f"{t}({i});" for t, i in (c["id"] for c in group))
        for c in group:
            b, p = c["box"], .003
            box = f"({b['minlat'] - p:.5f},{b['minlon'] - p:.5f},{b['maxlat'] + p:.5f},{b['maxlon'] + p:.5f})"
            parts += f'nwr["golf"~"^(hole|green|pin|bunker|water_hazard|lateral_water_hazard|tee)$"]{box};nwr["natural"="water"]{box};'
        got = ask(f"[out:json][timeout:170];({parts});out geom;")
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(json.dumps(got), encoding="utf-8")
    elements = json.loads(file.read_text(encoding="utf-8"))
    ids = {c["id"] for c in group}
    return [e for e in elements if e.get("tags", {}).get("leisure") != "golf_course" or (e["type"], e["id"]) in ids]


def groups_of(picked):
    return [picked[i:i + CHUNK] for i in range(0, len(picked), CHUNK)]


def download_all(lists, folder):
    """Fetch everything the states need. City names come from another server, one a second."""
    cache_file = folder / "places.json"
    cache = json.loads(cache_file.read_text(encoding="utf-8")) if cache_file.exists() else {}
    failed = []

    def places(courses):
        for c in courses:
            b = c["box"]
            try:
                ga.place_of({"type": c["id"][0], "id": c["id"][1], "bounds": b}, cache)
            except (OSError, ValueError):
                time.sleep(5)
        cache_file.write_text(json.dumps(cache), encoding="utf-8")

    def one(st):
        try:
            picked = choose(st, lists[st], folder)[0]
            looking.submit(places, picked[:CHUNK * 2])
            for group in groups_of(picked[:CHUNK * 2]):
                fetch(st, group, folder)
            print(f"{st} downloaded, {len(picked)} to choose from", flush=True)
        except gc.CourseError as error:
            failed.append(st)
            print(f"{st} FAILED: {error}", flush=True)

    with ThreadPoolExecutor(1) as looking, ThreadPoolExecutor(2) as pool:
        list(pool.map(one, lists))
        pool.shutdown()
    print("Downloads finished. Failed: " + (", ".join(failed) or "none"), flush=True)


def hash_of(text):
    value = 7
    for ch in text:
        value = (value * 131 + ord(ch)) % 1_000_000_007
    return value


def add_state(st, names, folder, cache, slugs):
    area = STATES[st].replace("_", " ")
    picked, poor, absent = choose(st, names, folder)
    built = []
    for group in groups_of(picked):   # some fail the closer check, so go on down the list
        if len(built) >= WANTED:
            break
        order = {f"{c['id'][0]}/{c['id'][1]}": n for n, c in enumerate(group)}
        found = [d for d in ga.courses_in(fetch(st, group, folder), area, cache) if len(ga.with_line(d)) >= 9]
        for data in sorted(found, key=lambda d: order.get(d["osm"], 99)):
            data["area"] = area
            built.append(data)
    built = built[:WANTED]
    for data in built:
        if slugs.get(gc.slug_of(data["name"]), data["osm"]) != data["osm"]:
            data["name"] += f" ({data['city'] or area})"
        if slugs.get(gc.slug_of(data["name"]), data["osm"]) != data["osm"]:
            data["name"] += f" ({st})"
        slugs[gc.slug_of(data["name"])] = data["osm"]
        gc.save(data)
    full = sum(len(ga.with_line(d)) >= 18 for d in built)
    print(f"{area}: {len(built)} courses, {full} with 18 holes. Too few holes on the map: {', '.join(poor[:8]) or 'none'}", flush=True)
    return len(built), poor


def main():
    sys.stdout.reconfigure(errors="replace")
    args = sys.argv[1:]
    folder = Path(args[args.index("--saved") + 1])
    only = [a for a in args if a in STATES]
    lists = {}
    for line in (Path(__file__).parent / "top_courses.txt").read_text(encoding="utf-8").splitlines():
        if re.match(r"[A-Z]{2}: ", line):
            lists[line[:2]] = [n.strip() for n in line[4:].split("|")]
    if "--pick" in args:
        for st in only or lists:
            picked, poor, absent = choose(st, lists[st], folder)
            print(f"{st} {len(picked)}: " + "; ".join(f"{c['name']} {c['numbers']}" for c in picked[:26]))
            print(f"   poor: {', '.join(poor[:14])}\n   absent: {', '.join(absent[:14])}")
        return
    if "--download" in args:
        download_all({st: lists[st] for st in only or lists}, folder)
        return
    cache_file = folder / "places.json"
    cache = json.loads(cache_file.read_text(encoding="utf-8")) if cache_file.exists() else {}
    slugs = {p.stem: json.loads(p.read_text(encoding="utf-8")).get("osm") for p in gc.COURSES_DIR.glob("*.json")}
    done = folder / "top_done.json"
    record = json.loads(done.read_text(encoding="utf-8")) if done.exists() else {}
    for st in only or lists:
        if st in record and not only:
            continue
        count, poor = add_state(st, lists[st], folder, cache, slugs)
        record[st] = {"count": count, "poor": poor[:8]}
        done.write_text(json.dumps(record), encoding="utf-8")
        cache_file.write_text(json.dumps(cache), encoding="utf-8")
    gc.rebuild_bundle()
    print(f"Added {sum(r['count'] for r in record.values())} courses in {len(record)} states.")


if __name__ == "__main__":
    main()
