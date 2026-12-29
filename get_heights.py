"""Add ground heights to courses, for the PLAYS LIKE page. Run it after get_course.py or get_area.py.

    pip install rasterio shapely
    python get_heights.py                          every course, from the newest survey there is
    python get_heights.py sandpiper-golf-course    just these

Heights: U.S. Geological Survey, 3D Elevation Program (public domain), read over the internet. Most come from
their national map, with a height about every 10 meters. Where a detailed local survey is newer, from USGS or
the state of Texas, it uses that.
Some of the national map still comes from old paper maps, drawn before the course was built. If there is
nothing better, or the course is newer than the survey, it gets no heights.
"""
import base64
import csv
import io
import json
import math
import re
import sqlite3
import struct
import sys
import tempfile
import urllib.parse
import urllib.request
import zipfile
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path

import numpy as np
import rasterio
import shapely
from rasterio.warp import transform
from rasterio.windows import Window

from get_course import COURSES_DIR, EARTH_RADIUS_YD, rebuild_bundle

USGS = "https://prd-tnm.s3.amazonaws.com/"
ELEVATION = "StagedProducts/Elevation/"
NATIONAL = USGS + ELEVATION + "13/TIFF/current/{0}/USGS_13_{0}"
SURVEYS = ELEVATION + "1m/Projects/"
PAPER_MAPS = ("LT4X", "Complex Polynomial Interpolation")   # how USGS records heights traced from paper maps
# Surveys so new that they are only published as original files: (states, year, file). Tried only where the
# national map is a paper map. Look for more at https://prd-tnm.s3.amazonaws.com/index.html?prefix=StagedProducts/Elevation/OPR/
ORIGINALS = [(state, year, f"{ELEVATION}OPR/Projects/{project}/{part}/{part}.vrt") for state, year, project, part in (
    ("Montana", 2025, "MT_Statewide_Phase6_D24", "MT_StatewideP6_3_D24"),
    ("Montana", 2025, "MT_Statewide_Phase6_D24", "MT_StatewideP6_4_D24"),
    ("Oregon", 2024, "OR_Western_D23", "OR_Western_1_D23"),
)]
# The state of Texas publishes its own surveys, which are newer than USGS's in places. No restrictions on use.
TEXAS = "https://tnris-data-warehouse.s3.amazonaws.com/LCD/collection/"
TEXAS_SURVEYS = ((2020, "stratmap-2020-50cm-north-central-texas"), (2024, "stratmap-2024-50cm-hays-williamson-counties"))
# Courses that opened after the ground was last surveyed, so every survey so far shows the land before the course.
# If you add a survey made since, take its courses out of this list.
TOO_NEW = {"dormie-club", "fields-ranch-east-course", "fields-ranch-west-course", "forest-creek-golf-club-north-course",
           "landmand-golf-club"}
STEP_YD = 25     # between stored heights
MARGIN_YD = 60   # around the holes
FEET = 1 / 0.3048


def download(address):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(address, timeout=60) as response:
                return response.read()
        except OSError:
            if attempt == 3:
                raise


def files_under(folder, what="Key"):
    """The names of the files, or of the folders (what="Prefix"), in one USGS folder."""
    names, token = [], ""
    while True:
        text = download(f"{USGS}?list-type=2&prefix={urllib.parse.quote(folder)}" + ("&delimiter=/" if what == "Prefix" else "")
                        + (f"&continuation-token={urllib.parse.quote(token)}" if token else "")).decode()
        names += re.findall(f"<{what}>([^<]+)</{what}>", text)
        more = re.search("<NextContinuationToken>([^<]+)", text)
        if not more:
            return names
        token = more[1]


# ------------------------------------------------- which surveys cover a course

def national_tile(lat, lon):
    north, west = math.ceil(lat), math.floor(lon)
    return f"n{north:02d}{'w' if west < 0 else 'e'}{abs(west):03d}"


def national_record(tile):
    """What each part of a national map tile was made from: [(shape, year, method)]."""
    parts = []
    with tempfile.TemporaryDirectory() as folder:
        file = Path(folder) / "record.gpkg"
        file.write_bytes(download(NATIONAL.format(tile) + ".gpkg"))
        db = sqlite3.connect(file)
        table = db.execute("select table_name from gpkg_contents").fetchone()[0]
        for shape, end, method in db.execute(f'select geom, collect_end, p_method from "{table}"'):
            header = 8 + (0, 32, 48, 48, 64)[shape[3] >> 1 & 7]   # what a GeoPackage puts in front of the shape
            parts.append((shapely.from_wkb(shape[header:]), int((end or "0")[:4]), method))
        db.close()
    return parts


def national_year(records, spots):
    """The year of the oldest survey under these spots. 0 if any of them came from a paper map."""
    years = []
    for lat, lon in spots:
        found = [(year, method) for shape, year, method in records[national_tile(lat, lon)] if shape.covers(shapely.Point(lon, lat))]
        year, method = max(found, default=(0, None))
        years.append(0 if method in PAPER_MAPS else year)
    return min(years)


def detailed_surveys():
    """{(zone or None, x, y): {survey: file}} for the 10 km squares of every detailed survey, and {survey: year}."""
    listed = csv.DictReader(io.StringIO(download(USGS + ELEVATION + "metadata/WESM.csv").decode()))
    years = defaultdict(lambda: 9999)
    for row in listed:
        for name in {row["workunit"], row["project"]}:
            if row["collect_end"]:
                years[name] = min(years[name], int(row["collect_end"][:4]))
    folders = [f for f in files_under(SURVEYS, "Prefix") if f != SURVEYS]
    squares, dates = defaultdict(dict), {}
    with ThreadPoolExecutor(20) as pool:
        for folder, files in zip(folders, pool.map(lambda f: files_under(f + "TIFF/"), folders)):
            survey = folder[len(SURVEYS):-1]
            in_name = re.findall("20[0-3][0-9]", survey)
            dates[survey] = years[survey] if survey in years else int(in_name[-1]) if in_name else 0
            for file in files:
                m = re.search(r"USGS_(?:1M_(\d+)|1m|one_meter)_x(\d+)y(\d+)\S*\.tif$", file)
                if m:
                    squares[int(m[2]), int(m[3])][survey] = (m[1], file)
    return squares, dates


def texas_survey(name):
    """[(file, its west, south, east and north edges)], from the shapefile that comes with a Texas survey."""
    index = zipfile.ZipFile(io.BytesIO(download(f"{TEXAS}{name}/assets/index/{name}_index.zip")))
    shapes, table = index.read(f"{name}_index.shp"), index.read(f"{name}_index.dbf")
    crs = rasterio.crs.CRS.from_wkt(index.read(f"{name}_index.prj").decode())
    count, header, width = struct.unpack("<IHH", table[4:12])
    before = 1   # where the TileID column starts in a row
    for column in range(32, header - 1, 32):
        if table[column:column + 11].rstrip(b"\0") == b"TileID":
            size = table[column + 16]
            break
        before += table[column + 16]
    tiles, boxes, at = [], [], 100
    for n in range(count):
        tiles.append(table[header + n * width + before:][:size].decode().strip())
        boxes.append(struct.unpack("<4d", shapes[at + 12:at + 44]))
        at += 8 + 2 * struct.unpack(">i", shapes[at + 4:at + 8])[0]
    west, south, east, north = zip(*boxes)
    west, south = transform(crs, "EPSG:4326", west, south)
    east, north = transform(crs, "EPSG:4326", east, north)
    return [(f"{TEXAS}{name}/items/dem/{name.replace('50cm', '1m')}_{tile}.tif", box)
            for tile, *box in zip(tiles, west, south, east, north)]


def join(lats, lons, surveys):
    """Heights at many spots from several surveys. Each one only fills what the newer ones before it left out."""
    feet, year = np.full(len(lats), np.nan), 9999
    for when, survey in surveys:
        gap = np.isnan(feet)
        if not gap.any():
            break
        try:
            more = feet_at(np.array(lats)[gap], np.array(lons)[gap], survey)
        except (ValueError, rasterio.errors.RasterioIOError):   # the wrong zone, or an unreadable file
            continue
        if not np.isnan(more).all():
            feet[gap], year = more, min(year, when)
    return feet, year


def spots_of(data):
    return [p for h in data["holes"] for p in h["line"] + ([h["tee"]] if h["tee"] else []) + (h["green"]["p"] if h["green"] else [])]


def zone_of(lons):
    return int((sum(lons) / len(lons) + 180) // 6) + 1


def newer_surveys(data, squares, dates, than):
    """Detailed surveys of the whole course that are newer than the national map, newest first."""
    lats, lons = zip(*spots_of(data))
    zone = zone_of(lons)
    x, y = transform("EPSG:4326", f"EPSG:{26900 + zone}", lons, lats)
    needed = {(math.floor(a / 1e4), math.ceil(b / 1e4)) for a, b in zip(x, y)}
    names = set.intersection(*(set(squares.get(square, ())) for square in needed))
    # The square numbers repeat in every zone, so older files without a zone are checked when they are opened.
    names = [n for n in names if dates[n] > than and all(squares[q][n][0] in (None, str(zone)) for q in needed)]
    return [(dates[n], {q: squares[q][n][1] for q in squares if n in squares[q]}) for n in sorted(names, key=dates.get, reverse=True)]


# ------------------------------------------------------------------- heights

def blend(address, x, y):
    """Heights in feet at many spots, blended between the four nearest on one map. Not a number where it has none."""
    with rasterio.open("/vsicurl/" + address) as source:
        col, row = ~source.transform * (x, y)
        col, row = col - 0.5, row - 0.5
        result = np.full(len(x), np.nan)
        ok = (col >= 0) & (row >= 0) & (col < source.width - 1) & (row < source.height - 1)
        if not ok.any():
            return result
        col, row = col[ok], row[ok]
        left, top = math.floor(col.min()), math.floor(row.min())
        size = math.floor(col.max()) - left + 2, math.floor(row.max()) - top + 2
        m = source.read(1, window=Window(left, top, *size), masked=True).astype(float).filled(np.nan)
    i, j = np.floor(row).astype(int) - top, np.floor(col).astype(int) - left
    u, v = row - top - i, col - left - j
    result[ok] = (m[i, j] * (1 - u) * (1 - v) + m[i + 1, j] * u * (1 - v)
                  + m[i, j + 1] * (1 - u) * v + m[i + 1, j + 1] * u * v) * FEET
    return result


def feet_at(lats, lons, survey=None):
    """Heights at many spots, from a detailed survey (its file, or a dictionary of them) or the national map."""
    lats, lons = np.array(lats), np.array(lons)
    result = np.full(len(lats), np.nan)
    if isinstance(survey, list):   # a Texas survey
        for file, (west, south, east, north) in survey:
            here = np.isnan(result) & (lons >= west) & (lons <= east) & (lats >= south) & (lats <= north)
            if here.any():
                with rasterio.open("/vsicurl/" + file) as source:
                    x, y = map(np.array, transform("EPSG:4326", source.crs, lons[here].tolist(), lats[here].tolist()))
                result[here] = blend(file, x, y)
        return result
    if isinstance(survey, str):
        with rasterio.open("/vsicurl/" + USGS + survey) as source:
            x, y = map(np.array, transform("EPSG:4326", source.crs, lons.tolist(), lats.tolist()))
        return blend(USGS + survey, x, y)
    if survey is None:
        tiles = np.array([national_tile(a, b) for a, b in zip(lats, lons)])
        for tile in set(tiles):
            result[tiles == tile] = blend(NATIONAL.format(tile) + ".tif", lons[tiles == tile], lats[tiles == tile])
        return result
    zone = zone_of(lons)
    x, y = map(np.array, transform("EPSG:4326", f"EPSG:{26900 + zone}", lons.tolist(), lats.tolist()))
    for square in set(zip((x // 1e4).astype(int).tolist(), np.ceil(y / 1e4).astype(int).tolist())):
        here = (x // 1e4 == square[0]) & (np.ceil(y / 1e4) == square[1])
        if square in survey:
            with rasterio.open("/vsicurl/" + USGS + survey[square]) as source:
                if (source.crs.to_epsg() or 0) % 100 != zone:
                    raise ValueError("a survey from another zone")
            result[here] = blend(USGS + survey[square], x[here], y[here])
    return result


def ground_of(data, year, surveys=None):
    lats, lons = zip(*spots_of(data))
    north_step = math.degrees(STEP_YD / EARTH_RADIUS_YD)
    east_step = north_step / math.cos(math.radians(sum(lats) / len(lats)))
    margin = MARGIN_YD / STEP_YD
    south, west = min(lats) - margin * north_step, min(lons) - margin * east_step
    rows = math.ceil((max(lats) - south) / north_step + margin) + 1
    cols = math.ceil((max(lons) - west) / east_step + margin) + 1
    # Where a hole has no green on the map, the watch measures to the end of its line.
    ends = {str(h["n"]): h["green"]["c"] if h["green"] else h["line"][-1] for h in data["holes"] if h["green"] or h["line"]}
    tees = {str(h["n"]): h["tee"] for h in data["holes"] if h["tee"] and str(h["n"]) in ends}
    exact = [*ends.values(), *tees.values()]

    r, c = np.divmod(np.arange(rows * cols), cols)
    spots = (np.r_[south + r * north_step, [p[0] for p in exact]],
             np.r_[west + c * east_step, [p[1] for p in exact]])
    if surveys:
        feet, year = join(*spots, surveys)
    else:
        feet = feet_at(*spots)
    grid, exact = feet[:rows * cols], feet[rows * cols:]
    if np.isnan(exact).any() or np.isnan(grid).mean() > (0 if surveys else 0.5):
        raise ValueError("the height map has a gap here")
    grid = np.where(np.isnan(grid), np.nanmin(grid), grid)   # open sea
    low = math.floor(grid.min())
    unit = max(1, math.ceil((grid.max() - low) / 255))       # feet per step, so each height fits in one byte
    return {
        "year": year, "south": round(south, 7), "west": round(west, 7),
        "north_step": round(north_step, 9), "east_step": round(east_step, 9), "cols": cols, "low": low, "unit": unit,
        "greens": {n: round(f) for n, f in zip(ends, exact)},
        "tees": {n: round(f) for n, f in zip(tees, exact[len(ends):])},
        # from the south-west corner, west to east, then the next row north
        "feet": base64.b64encode(np.round((grid - low) / unit).astype(np.uint8).tobytes()).decode(),
    }


def add_heights(path, year, surveys):
    """Returns the year of the heights, or 0 if there are none good enough."""
    data = json.loads(path.read_text(encoding="utf-8"))
    data.pop("ground", None)
    try:
        if surveys:
            data["ground"] = ground_of(data, year, surveys)
    except ValueError:   # even together, they leave gaps
        pass
    if "ground" not in data and year:
        data["ground"] = ground_of(data, year)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return data["ground"]["year"] if "ground" in data else 0


def main():
    paths = [COURSES_DIR / f"{n}.json" for n in sys.argv[1:]] or sorted(p for p in COURSES_DIR.glob("*.json"))
    courses = {p: json.loads(p.read_text(encoding="utf-8")) for p in paths}
    ends = {p: [h["green"]["c"] if h["green"] else h["line"][-1] for h in d["holes"] if h["green"] or h["line"]] for p, d in courses.items()}
    tiles = sorted({national_tile(*spot) for spots in ends.values() for spot in spots})
    print("Looking up the surveys...", flush=True)
    with ThreadPoolExecutor(16) as pool:
        records = dict(zip(tiles, pool.map(national_record, tiles)))
    squares, dates = detailed_surveys()
    texas = [(year, texas_survey(name)) for year, name in TEXAS_SURVEYS]

    done, jobs = {}, {}
    with ProcessPoolExecutor(12) as pool:
        for p, data in courses.items():
            year = national_year(records, ends[p])
            newer = newer_surveys(data, squares, dates, year)
            if not year:
                extra = texas if data.get("area") in ("Dallas", "Austin") else [
                    (when, file) for state, when, file in ORIGINALS if state == data.get("area")]
                newer = sorted(extra + newer, key=lambda survey: survey[0], reverse=True)
            if p.stem in TOO_NEW:
                year, newer = 0, []
            jobs[p] = pool.submit(add_heights, p, year, newer)
        for n, (p, job) in enumerate(jobs.items(), 1):
            try:
                done[p] = job.result()
            except Exception as problem:   # leave this course as it was, and carry on
                print(f"{p.stem}: {problem}")
            if n % 200 == 0:
                print(f"{n} of {len(jobs)}", flush=True)
    rebuild_bundle()
    none = [p.stem for p, year in done.items() if not year]
    print(f"Heights for {len(done) - len(none)} courses. {len(jobs) - len(done)} failed: run it again to retry them.")
    print(f"No heights, because every survey is older than the course or from a paper map: {', '.join(none) or 'none'}")


if __name__ == "__main__":
    main()
