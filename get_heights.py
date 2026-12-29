"""Add ground heights to a course, for the PLAYS LIKE page. Run it after get_course.py.

    pip install rasterio
    python get_heights.py sandpiper-golf-course TILE

TILE is the address (or file) of the USGS 1 meter height map that covers the course. They are listed at
https://apps.nationalmap.gov/downloader/ under Elevation Products (3DEP). Only the part needed is downloaded.
Heights: U.S. Geological Survey, 3D Elevation Program (public domain).
"""
import argparse
import base64
import json
import math

import numpy as np
import rasterio
from rasterio.warp import transform
from rasterio.windows import from_bounds

from get_course import COURSES_DIR, EARTH_RADIUS_YD, rebuild_bundle

STEP_YD = 25     # between heights. On Sandpiper, 9 spots in 10 come out within 1 yard
MARGIN_YD = 60   # around the holes
FEET = 1 / 0.3048


class Heights:
    def __init__(self, tile, south, west, north, east):
        with rasterio.open("/vsicurl/" + tile if tile.startswith("http") else tile) as source:
            self.crs = source.crs
            x, y = transform("EPSG:4326", self.crs, [west, west, east, east], [south, north, south, north])
            window = from_bounds(min(x) - 5, min(y) - 5, max(x) + 5, max(y) + 5, source.transform)
            self.map = source.read(1, window=window.round_offsets().round_lengths(), masked=True, boundless=True)
            self.place = ~source.window_transform(window.round_offsets())
        if self.map.mask.any():
            raise SystemExit("That tile doesn't cover the whole course.")

    def feet(self, points):
        """Heights at a list of (lat, lon), blended between the four nearest."""
        x, y = transform("EPSG:4326", self.crs, [p[1] for p in points], [p[0] for p in points])
        col, row = self.place * (np.array(x), np.array(y))
        col, row = col - 0.5, row - 0.5
        i, j = np.floor(row).astype(int), np.floor(col).astype(int)
        u, v = row - i, col - j
        m = self.map.data.astype(float)
        return (m[i, j] * (1 - u) * (1 - v) + m[i + 1, j] * u * (1 - v)
                + m[i, j + 1] * (1 - u) * v + m[i + 1, j + 1] * u * v) * FEET


def main():
    ask = argparse.ArgumentParser(description="Adds ground heights to a course.")
    ask.add_argument("course", help="its file name in courses/, without .json")
    ask.add_argument("tile")
    args = ask.parse_args()
    path = COURSES_DIR / f"{args.course}.json"
    data = json.loads(path.read_text(encoding="utf-8"))

    spots = [p for h in data["holes"] for p in h["line"] + ([h["tee"]] if h["tee"] else []) + (h["green"]["p"] if h["green"] else [])]
    lats, lons = zip(*spots)
    north_step = math.degrees(STEP_YD / EARTH_RADIUS_YD)
    east_step = north_step / math.cos(math.radians(sum(lats) / len(lats)))
    margin = MARGIN_YD / STEP_YD
    south, west = min(lats) - margin * north_step, min(lons) - margin * east_step
    rows = math.ceil((max(lats) - south) / north_step + margin) + 1
    cols = math.ceil((max(lons) - west) / east_step + margin) + 1
    heights = Heights(args.tile, south, west, south + rows * north_step, west + cols * east_step)

    grid = heights.feet([(south + r * north_step, west + c * east_step) for r in range(rows) for c in range(cols)])
    low = math.floor(grid.min())
    unit = max(1, math.ceil((grid.max() - low) / 255))   # feet per step, so each height fits in one byte
    greens = [h for h in data["holes"] if h["green"]]
    data["ground"] = {
        "source": "USGS 3DEP", "south": round(south, 7), "west": round(west, 7),
        "north_step": round(north_step, 9), "east_step": round(east_step, 9), "cols": cols, "low": low, "unit": unit,
        "greens": {str(h["n"]): round(f) for h, f in zip(greens, heights.feet([h["green"]["c"] for h in greens]))},
        # from the south-west corner, west to east, then the next row north
        "feet": base64.b64encode(np.round((grid - low) / unit).astype(np.uint8).tobytes()).decode(),
    }
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    rebuild_bundle()
    print(f"{data['name']}: {rows} x {cols} heights, {grid.min():.0f} to {grid.max():.0f} feet")


if __name__ == "__main__":
    main()
