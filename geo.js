// geo.js - distance, walking, and NOAA sunrise/sunset math.
// Longitude is positive east, negative west. Times are UTC milliseconds.

const EARTH_RADIUS_M = 6371008.8;
const METERS_PER_YARD = 0.9144;
const DAY_MS = 86400000;

const toRad = (deg) => deg * Math.PI / 180;
const toDeg = (rad) => rad * 180 / Math.PI;

function haversineYards(lat1, lon1, lat2, lon2) {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const meters = 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
  return meters / METERS_PER_YARD;
}

// Move `yards` from one point toward another, stopping at the target.
function stepToward(lat, lon, targetLat, targetLon, yards) {
  if (haversineYards(lat, lon, targetLat, targetLon) <= yards) {
    return { lat: targetLat, lon: targetLon };
  }
  const p1 = toRad(lat), p2 = toRad(targetLat), dLon = toRad(targetLon - lon);
  const bearing = Math.atan2(
    Math.sin(dLon) * Math.cos(p2),
    Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dLon)
  );
  const angle = yards * METERS_PER_YARD / EARTH_RADIUS_M;
  const newLat = Math.asin(
    Math.sin(p1) * Math.cos(angle) + Math.cos(p1) * Math.sin(angle) * Math.cos(bearing)
  );
  const newLon = toRad(lon) + Math.atan2(
    Math.sin(bearing) * Math.sin(angle) * Math.cos(p1),
    Math.cos(angle) - Math.sin(p1) * Math.sin(newLat)
  );
  return { lat: toDeg(newLat), lon: ((toDeg(newLon) + 540) % 360) - 180 };
}

// Course points are [lat, lon]. Flat x (east) and y (north) in yards from
// `origin`: used for shapes and the map. Distances shown use haversineYards.
function toLocalYards(origin, p) {
  const perDegree = toRad(1) * EARTH_RADIUS_M / METERS_PER_YARD;
  return {
    x: (p[1] - origin[1]) * perDegree * Math.cos(toRad(origin[0])),
    y: (p[0] - origin[0]) * perDegree,
  };
}

// Move up to `yards` along a path, following its bends. If `pos` is off the
// path, this heads for the spot that is `yards` further along it.
function walkPath(pos, path, yards) {
  const points = path.map((p) => toLocalYards(pos, p)); // pos is at 0,0
  let nearest = { offset: Infinity };
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1];
    const ex = b.x - a.x, ey = b.y - a.y;
    const length2 = ex * ex + ey * ey;
    const t = length2 ? Math.max(0, Math.min(1, -(a.x * ex + a.y * ey) / length2)) : 0;
    const offset = Math.hypot(a.x + t * ex, a.y + t * ey);
    if (offset < nearest.offset) nearest = { offset, i, t };
  }
  let target = path[path.length - 1];
  let left = yards;
  let t = nearest.t;
  for (let i = nearest.i; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1];
    const length = haversineYards(a[0], a[1], b[0], b[1]);
    if (length * (1 - t) >= left) {
      const f = length ? t + left / length : 1;
      target = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      break;
    }
    left -= length * (1 - t);
    t = 0;
  }
  return stepToward(pos[0], pos[1], target[0], target[1], yards);
}

// The ground's height in feet, from the grid that get_heights.py stores with a
// course. Blends the four nearest. Null off the grid.
function groundFeet(ground, lat, lon) {
  if (!ground.heights) ground.heights = Uint8Array.from(atob(ground.feet), (c) => c.charCodeAt(0));
  const { heights, cols } = ground;
  const y = (lat - ground.south) / ground.north_step, x = (lon - ground.west) / ground.east_step;
  const row = Math.floor(y), col = Math.floor(x), u = y - row, v = x - col;
  if (row < 0 || col < 0 || col + 1 >= cols || (row + 2) * cols > heights.length) return null;
  const at = (r, c) => heights[r * cols + c];
  return ground.low + ground.unit * ((at(row, col) * (1 - v) + at(row, col + 1) * v) * (1 - u) +
    (at(row + 1, col) * (1 - v) + at(row + 1, col + 1) * v) * u);
}

// Height in feet where the golfer stands. Tee boxes are often small raised platforms that the grid smooths out,
// so within 10 yards of a tee this is the tee's own height, fading to the grid by 20 yards.
function standingFeet(course, lat, lon) {
  const ground = course.ground;
  const here = groundFeet(ground, lat, lon);
  if (here === null || !ground.tees) return here;
  let nearest = 20, tee = null;
  for (const hole of course.holes) {
    const away = hole.tee && ground.tees[hole.n] !== undefined ? haversineYards(lat, lon, ...hole.tee) : 20;
    if (away < nearest) [nearest, tee] = [away, hole];
  }
  if (!tee) return here;
  const share = Math.min(1, (20 - nearest) / 10);
  return here + share * (ground.tees[tee.n] - groundFeet(ground, ...tee.tee));
}

// The golfer's rule: a yard longer for every 3 feet up, a yard shorter for every 3 feet down.
const playsLike = (yards, feetUp) => Math.max(0, Math.round(yards + feetUp / 3));

// Compass direction from one point to another: 0 is north, 90 is east.
function bearing(from, to) {
  const { x, y } = toLocalYards(from, to);
  return (toDeg(Math.atan2(x, y)) + 360) % 360;
}

// The next bend in a hole that is still ahead: yards to it, and how many
// degrees it turns (right is positive). Null when the rest is straight.
const BEND_DEGREES = 15;
function nextBend(pos, path) {
  const points = path.map((p) => toLocalYards(pos, p)); // pos is at 0,0
  let nearest = { offset: Infinity, i: 0 };
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1];
    const ex = b.x - a.x, ey = b.y - a.y;
    const length2 = ex * ex + ey * ey;
    const t = length2 ? Math.max(0, Math.min(1, -(a.x * ex + a.y * ey) / length2)) : 0;
    const offset = Math.hypot(a.x + t * ex, a.y + t * ey);
    if (offset < nearest.offset) nearest = { offset, i };
  }
  for (let i = nearest.i + 1; i + 1 < path.length; i++) {
    const turn = (bearing(path[i], path[i + 1]) - bearing(path[i - 1], path[i]) + 540) % 360 - 180;
    if (Math.abs(turn) >= BEND_DEGREES) return { yards: haversineYards(...pos, ...path[i]), turn };
  }
  return null;
}

// How far through its cycle the moon is: 0 new, 0.5 full, 1 new again.
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const LUNAR_MONTH_DAYS = 29.530588853;
function moonPhase(utcMs) {
  const age = (utcMs - NEW_MOON) / DAY_MS / LUNAR_MONTH_DAYS;
  return age - Math.floor(age);
}

// NOAA solar calculator: declination (degrees) and equation of time (minutes).
function solarPosition(utcMs) {
  const julianDay = utcMs / DAY_MS + 2440587.5;
  const t = (julianDay - 2451545) / 36525;
  const meanLong = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
  const meanAnom = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const ecc = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const m = toRad(meanAnom);
  const center = Math.sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(2 * m) * (0.019993 - 0.000101 * t) +
    Math.sin(3 * m) * 0.000289;
  const omega = toRad(125.04 - 1934.136 * t);
  const apparentLong = meanLong + center - 0.00569 - 0.00478 * Math.sin(omega);
  const meanObliq = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
  const obliq = toRad(meanObliq + 0.00256 * Math.cos(omega));
  const declination = toDeg(Math.asin(Math.sin(obliq) * Math.sin(toRad(apparentLong))));
  const y = Math.tan(obliq / 2) ** 2;
  const l = toRad(meanLong);
  const eqTime = 4 * toDeg(
    y * Math.sin(2 * l) -
    2 * ecc * Math.sin(m) +
    4 * ecc * y * Math.sin(m) * Math.cos(2 * l) -
    0.5 * y * y * Math.sin(4 * l) -
    1.25 * ecc * ecc * Math.sin(2 * m)
  );
  return { declination, eqTime };
}

// Sunrise or sunset for one calendar date. `midnightUtc` is Date.UTC(y, m, d).
// Returns null when the sun does not rise or set that day (polar regions).
function solarEvent(midnightUtc, lat, lon, isSunrise) {
  const ZENITH = 90.833; // includes refraction and the sun's radius
  let minutes = 720 - 4 * lon;
  for (let i = 0; i < 3; i++) {
    const { declination, eqTime } = solarPosition(midnightUtc + minutes * 60000);
    const cosHour = Math.cos(toRad(ZENITH)) /
      (Math.cos(toRad(lat)) * Math.cos(toRad(declination))) -
      Math.tan(toRad(lat)) * Math.tan(toRad(declination));
    if (!(Math.abs(cosHour) <= 1)) return null;
    const hourAngle = toDeg(Math.acos(cosHour));
    minutes = 720 - 4 * (lon + (isSunrise ? hourAngle : -hourAngle)) - eqTime;
  }
  return midnightUtc + minutes * 60000;
}

// The next sunset after `nowUtc`, and the sunrise belonging to that same day.
// `todayMidnightUtc` is Date.UTC() of the local calendar date. Neighboring days
// are checked too, in case the time zone does not match the longitude.
function nextSunset(nowUtc, todayMidnightUtc, lat, lon) {
  for (let day = -1; day <= 2; day++) {
    const midnight = todayMidnightUtc + day * DAY_MS;
    const sunset = solarEvent(midnight, lat, lon, false);
    if (sunset !== null && sunset > nowUtc) {
      return { sunset, sunrise: solarEvent(midnight, lat, lon, true) };
    }
  }
  return null;
}
