"""Add ground heights to courses, for the PLAYS LIKE page. Run it after get_course.py or get_area.py.

    pip install rasterio
    python get_heights.py                          every course that has none yet
    python get_heights.py sandpiper-golf-course    just these, again

Heights: U.S. Geological Survey, 3D Elevation Program (public domain). It reads their national map, which has
a height about every 10 meters, over the internet. Only the parts needed are downloaded.
"""
import base64
import json
import math
import sys
from concurrent.futures import ProcessPoolExecutor, as_completed

import numpy as np
import rasterio
from rasterio.windows import Window

from get_course import COURSES_DIR, EARTH_RADIUS_YD, rebuild_bundle

TILE = "https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/{0}/USGS_13_{0}.tif"
STEP_YD = 25     # between stored heights
MARGIN_YD = 60   # around the holes
FEET = 1 / 0.3048


def feet_at(lats, lons):
    """Heights at many spots, blended between the four nearest on the map. Not a number where the map has none."""
    lats, lons = np.array(lats), np.array(lons)
    result = np.full(len(lats), np.nan)
    tiles = np.ceil(lats).astype(int) * 1000 + np.floor(lons).astype(int)   # each covers one degree
    for tile in set(tiles):
        here = tiles == tile
        north, west = math.ceil(lats[here][0]), math.floor(lons[here][0])
        name = f"n{north:02d}{'w' if west < 0 else 'e'}{abs(west):03d}"
        with rasterio.open("/vsicurl/" + TILE.format(name)) as source:
            col, row = ~source.transform * (lons[here], lats[here])
            col, row = col - 0.5, row - 0.5
            left, top = math.floor(col.min()), math.floor(row.min())
            size = math.floor(col.max()) - left + 2, math.floor(row.max()) - top + 2
            m = source.read(1, window=Window(left, top, *size), masked=True).astype(float).filled(np.nan)
        i, j = np.floor(row).astype(int) - top, np.floor(col).astype(int) - left
        u, v = row - top - i, col - left - j
        result[here] = (m[i, j] * (1 - u) * (1 - v) + m[i + 1, j] * u * (1 - v)
                        + m[i, j + 1] * (1 - u) * v + m[i + 1, j + 1] * u * v) * FEET
    return result


def ground_of(data):
    spots = [p for h in data["holes"] for p in h["line"] + ([h["tee"]] if h["tee"] else []) + (h["green"]["p"] if h["green"] else [])]
    lats, lons = zip(*spots)
    north_step = math.degrees(STEP_YD / EARTH_RADIUS_YD)
    east_step = north_step / math.cos(math.radians(sum(lats) / len(lats)))
    margin = MARGIN_YD / STEP_YD
    south, west = min(lats) - margin * north_step, min(lons) - margin * east_step
    rows = math.ceil((max(lats) - south) / north_step + margin) + 1
    cols = math.ceil((max(lons) - west) / east_step + margin) + 1
    # Where a hole has no green on the map, the watch measures to the end of its line.
    ends = {str(h["n"]): h["green"]["c"] if h["green"] else h["line"][-1] for h in data["holes"] if h["green"] or h["line"]}

    r, c = np.divmod(np.arange(rows * cols), cols)
    feet = feet_at(np.r_[south + r * north_step, [p[0] for p in ends.values()]],
                   np.r_[west + c * east_step, [p[1] for p in ends.values()]])
    grid, greens = feet[:rows * cols], feet[rows * cols:]
    if np.isnan(greens).any() or np.isnan(grid).mean() > 0.5:
        raise ValueError("the height map has a gap here")
    grid = np.where(np.isnan(grid), np.nanmin(grid), grid)   # open sea
    low = math.floor(grid.min())
    unit = max(1, math.ceil((grid.max() - low) / 255))       # feet per step, so each height fits in one byte
    return {
        "source": "USGS 3DEP", "south": round(south, 7), "west": round(west, 7),
        "north_step": round(north_step, 9), "east_step": round(east_step, 9), "cols": cols, "low": low, "unit": unit,
        "greens": {n: round(f) for n, f in zip(ends, greens)},
        # from the south-west corner, west to east, then the next row north
        "feet": base64.b64encode(np.round((grid - low) / unit).astype(np.uint8).tobytes()).decode(),
    }


def add_heights(path):
    data = json.loads(path.read_text(encoding="utf-8"))
    data["ground"] = ground_of(data)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def main():
    names = sys.argv[1:]
    paths = [COURSES_DIR / f"{n}.json" for n in names] or [
        p for p in sorted(COURSES_DIR.glob("*.json")) if '"ground":' not in p.read_text(encoding="utf-8")]
    failed = 0
    with ProcessPoolExecutor(12) as pool:
        jobs = {pool.submit(add_heights, p): p for p in paths}
        for done, job in enumerate(as_completed(jobs), 1):
            if job.exception():
                failed += 1
                print(f"{jobs[job].stem}: {job.exception()}")
            elif done % 100 == 0:
                print(f"{done} of {len(paths)}", flush=True)
    rebuild_bundle()
    print(f"Added heights to {len(paths) - failed} courses. {failed} failed: run it again to retry them.")


if __name__ == "__main__":
    main()
