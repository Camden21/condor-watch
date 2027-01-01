// core.cpp - see core.h. No Arduino code in here.
#include "core.h"
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <stdio.h>

const double PI_ = 3.14159265358979323846;
const double YARDS_PER_RADIAN = 6371008.8 / 0.9144;
const double YARDS_PER_DEGREE = YARDS_PER_RADIAN * PI_ / 180;
const uint32_t DAY = 86400;

// The same numbers as the simulator.
const uint32_t SHOW_MS = 8000, NOTICE_MS = 1500, FOUND_MS = 6000, LOOK_AGAIN_MS = 5000;
const double NEAR_COURSE_YARDS = 500, AT_TEE_YARDS = 60, NEXT_TEE_YARDS = 30, AT_GREEN_YARDS = 40;
const float BEND_DEGREES = 15;
const uint32_t SHOW_EVERYDAY_MS = 15000, SHOW_CAR_MS = 30000, REMEMBER_MS = 120000, CAR_PAUSE_MS = 2000,
  CAR_GPS_REST_MS = 120000, GPS_REST_MS = 900000, TRIPLE_MS = 1500, WALKING_MS = 10000;
const double AT_CAR_YARDS = 10;
const float MOVING_KNOTS = 1;  // slower than this, GPS can't tell which way you face

static double rad(double degrees) { return degrees * PI_ / 180; }
static double deg(double radians) { return radians * 180 / PI_; }

// -------------------------------------------------------------- distances

double yardsBetween(Point a, Point b) {
  double s1 = sin(rad(b.lat - a.lat) / 2), s2 = sin(rad(b.lon - a.lon) / 2);
  double h = s1 * s1 + cos(rad(a.lat)) * cos(rad(b.lat)) * s2 * s2;
  return 2 * YARDS_PER_RADIAN * asin(fmin(1, sqrt(h)));
}

static void flat(Point from, Point p, double *x, double *y) {  // yards east and north
  *x = (p.lon - from.lon) * YARDS_PER_DEGREE * cos(rad(from.lat));
  *y = (p.lat - from.lat) * YARDS_PER_DEGREE;
}

static double bearing(Point from, Point to) {
  double x, y;
  flat(from, to, &x, &y);
  return deg(atan2(x, y));
}

Bend nextBend(Point pos, const Point *path, int count) {
  int nearest = 0;
  double best = 1e12;
  for (int i = 0; i + 1 < count; i++) {
    double ax, ay, bx, by;
    flat(pos, path[i], &ax, &ay);
    flat(pos, path[i + 1], &bx, &by);
    double ex = bx - ax, ey = by - ay, length2 = ex * ex + ey * ey;
    double t = length2 > 0 ? fmax(0, fmin(1, -(ax * ex + ay * ey) / length2)) : 0;
    double offset = hypot(ax + t * ex, ay + t * ey);
    if (offset < best) { best = offset; nearest = i; }
  }
  for (int i = nearest + 1; i + 1 < count; i++) {
    double turn = fmod(bearing(path[i], path[i + 1]) - bearing(path[i - 1], path[i]) + 900, 360) - 180;
    if (fabs(turn) >= BEND_DEGREES) return {true, float(yardsBetween(pos, path[i])), float(turn)};
  }
  return {false, 0, 0};
}

// -------------------------------------------------------- sun (NOAA method)

static void solarPosition(double utc, double *declination, double *eqTime) {
  double t = (utc / DAY + 2440587.5 - 2451545) / 36525;
  double meanLong = fmod(280.46646 + t * (36000.76983 + t * 0.0003032), 360);
  double m = rad(357.52911 + t * (35999.05029 - 0.0001537 * t));
  double ecc = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  double center = sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t))
    + sin(2 * m) * (0.019993 - 0.000101 * t) + sin(3 * m) * 0.000289;
  double omega = rad(125.04 - 1934.136 * t);
  double apparent = meanLong + center - 0.00569 - 0.00478 * sin(omega);
  double obliq = rad(23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * cos(omega));
  *declination = deg(asin(sin(obliq) * sin(rad(apparent))));
  double y = tan(obliq / 2) * tan(obliq / 2), l = rad(meanLong);
  *eqTime = 4 * deg(y * sin(2 * l) - 2 * ecc * sin(m) + 4 * ecc * y * sin(m) * cos(2 * l)
    - 0.5 * y * y * sin(4 * l) - 1.25 * ecc * ecc * sin(2 * m));
}

static bool solarEvent(double midnight, Point pos, bool isSunrise, double *utc) {
  double minutes = 720 - 4 * pos.lon;
  for (int i = 0; i < 3; i++) {
    double declination, eqTime;
    solarPosition(midnight + minutes * 60, &declination, &eqTime);
    double c = cos(rad(90.833)) / (cos(rad(pos.lat)) * cos(rad(declination))) - tan(rad(pos.lat)) * tan(rad(declination));
    if (!(fabs(c) <= 1)) return false;
    double hourAngle = deg(acos(c));
    minutes = 720 - 4 * (pos.lon + (isSunrise ? hourAngle : -hourAngle)) - eqTime;
  }
  *utc = midnight + minutes * 60;
  return true;
}

bool nextSunset(uint32_t now, int32_t zone, Point pos, uint32_t *sunset, uint32_t *sunrise) {
  double today = double((now + zone) / DAY) * DAY;
  for (int day = -1; day <= 2; day++) {
    double set, rise;
    if (!solarEvent(today + day * double(DAY), pos, false, &set) || set <= now) continue;
    if (!solarEvent(today + day * double(DAY), pos, true, &rise)) continue;
    *sunset = uint32_t(set);
    *sunrise = uint32_t(rise);
    return true;
  }
  return false;
}

float moonPhase(uint32_t utc) {
  double age = (double(utc) - 947182440.0) / DAY / 29.530588853;  // since the new moon of January 6, 2000
  return float(age - floor(age));
}

static int32_t daysFrom1970(int y, int m, int d) {
  y -= m <= 2;
  int era = y / 400, yoe = y - era * 400;
  int doy = (153 * (m + (m > 2 ? -3 : 9)) + 2) / 5 + d - 1;
  return era * 146097 + yoe * 365 + yoe / 4 - yoe / 100 + doy - 719468;
}

// Hours from UTC in winter. The borders are straight lines, so within a few dozen
// miles of a real one it can be an hour off.
static int winterHours(Point p) {
  double lat = p.lat, lon = p.lon;
  if (lon < -154 && lat < 30) return -10;  // Hawaii
  if (lon < -129) return -9;               // Alaska
  double pacific = lat < 35 ? -114.6 : lat < 42 ? -114.04 : lat < 45.5 ? -117.03 : -115.7;
  double mountain = lat < 32 ? -104.9 : lat < 37 ? -103.04 : lat < 41 ? -102.04 : lat < 43 ? -101 : lat < 46 ? -100.5 : lat < 47.5 ? -102 : -104.05;
  double central = lat < 31 ? -85 : lat < 35 ? -85.4 : lat < 36.6 ? -85.1 : lat < 38 ? -86 : lat < 41.8 ? -87.53 : lat < 46 ? -87 : -90;
  return lon < pacific ? -8 : lon < mountain ? -7 : lon < central ? -6 : -5;
}

int32_t zoneSeconds(uint32_t utc, Point p) {
  int32_t standard = winterHours(p) * 3600;
  bool arizona = p.lat > 31.3 && p.lat < 37 && p.lon > -114.6 && p.lon < -109.05;
  if (standard == -36000 || arizona) return standard;  // no daylight time there
  int year = 1970 + int(utc / 31556952);
  // Daylight time: second Sunday in March to first Sunday in November, at 2 am.
  auto sunday = [&](int month, int nth) {
    int32_t first = daysFrom1970(year, month, 1);
    return first + (10 - first % 7) % 7 + 7 * (nth - 1);  // day 3 of 1970 was a Sunday
  };
  int64_t start = int64_t(sunday(3, 2)) * DAY + 7200 - standard;
  int64_t end = int64_t(sunday(11, 1)) * DAY + 3600 - standard;
  return standard + (utc >= start && utc < end ? 3600 : 0);
}

// ---------------------------------------------------------------- courses

const uint8_t *readHole(const uint8_t *d, Hole *hole) {
  int32_t base[2];
  hole->n = d[0];
  hole->par = d[1];
  uint8_t flags = d[2], points = d[3];
  memcpy(base, d + 4, 8);
  d += 12;
  auto next = [&]() {
    int16_t step[2];
    memcpy(step, d, 4);
    d += 4;
    return Point{(base[0] + step[0]) / 1e6, (base[1] + step[1]) / 1e6};
  };
  hole->hasTee = flags & 1;
  hole->hasGreen = flags & 2;
  hole->hasEdges = flags & 4;
  if (hole->hasTee) hole->tee = next();
  if (hole->hasGreen) hole->center = next();
  if (hole->hasEdges) { hole->front = next(); hole->back = next(); }
  hole->lineCount = 0;
  for (int i = 0; i < points; i++) {
    Point p = next();
    if (hole->lineCount < MAX_LINE) hole->line[hole->lineCount++] = p;
    else hole->line[MAX_LINE - 1] = p;  // always keep the end
  }
  return d;
}

// ----------------------------------------------------------- ground heights

void Ground::open(const uint8_t *d, int count) {
  int32_t place[4];
  int16_t base;
  uint16_t size[3];
  memcpy(place, d, 16);
  memcpy(&base, d + 16, 2);
  memcpy(size, d + 18, 6);
  d += 24;
  south = place[0] / 1e7;
  west = place[1] / 1e7;
  northStep = place[2] / 1e9;
  eastStep = place[3] / 1e9;
  low = base;
  unit = size[0];
  cols = size[1];
  rows = size[2];
  holes = count;
  known = cols > 1 && rows > 1 && cols * rows <= MAX_GROUND && holes <= MAX_HOLES;
  if (!known) return;
  for (int k = 0; k < holes; k++, d += 4) {
    memcpy(&greens[k], d, 2);
    memcpy(&tees[k], d + 2, 2);
  }
  // Undoes squeeze() in make_data.py: a guess from the heights before it, plus the miss that was stored.
  uint32_t place8 = 0;
  auto bit = [&]() { int b = d[place8 >> 3] >> (7 - (place8 & 7)) & 1; place8++; return b; };
  auto bits = [&](int n) { int v = 0; while (n--) v = v << 1 | bit(); return v; };
  int total[3] = {4, 4, 4}, seen[3] = {1, 1, 1};
  for (int i = 0; i < cols * rows; i++) {
    bool row = i >= cols, col = i % cols;
    int left = col ? heights[i - 1] : row ? heights[i - cols] : 0, below = row ? heights[i - cols] : left;
    int corner = row && col ? heights[i - cols - 1] : below;
    int least = left < below ? left : below, most = left < below ? below : left;
    int guess = corner >= most ? least : corner <= least ? most : left + below - corner;
    int rough = abs(left - corner) + abs(below - corner), kind = rough < 2 ? 0 : rough < 6 ? 1 : 2, sizeBits = 0;
    while (seen[kind] << sizeBits < total[kind]) sizeBits++;
    int ones = 0;
    while (ones < 20 && bit()) ones++;
    int code = ones == 20 ? bits(9) : ones << sizeBits | bits(sizeBits);
    int miss = code & 1 ? -((code + 1) >> 1) : code >> 1;
    heights[i] = uint8_t(guess + miss);
    total[kind] += abs(miss);
    if (++seen[kind] == 64) { total[kind] >>= 1; seen[kind] >>= 1; }
  }
}

bool Ground::at(Point p, double *feet) const {
  double y = (p.lat - south) / northStep, x = (p.lon - west) / eastStep;
  if (!known || !(y >= 0 && x >= 0 && y < rows - 1 && x < cols - 1)) return false;
  int row = int(y), col = int(x);
  double u = y - row, v = x - col;
  const uint8_t *h = heights + row * cols + col;
  *feet = low + unit * ((h[0] * (1 - v) + h[1] * v) * (1 - u) + (h[cols] * (1 - v) + h[cols + 1] * v) * u);
  return true;
}

// Tee boxes are often small raised platforms that the grid smooths out. So within 10 yards of a tee you stand at
// the tee's own height, fading to the grid by 20 yards.
bool Ground::feetUp(Point p, int k, const uint8_t *course, double *feet) const {
  const int16_t NONE_KNOWN = -32768;
  double here, teeGround, nearest = 20;
  if (k < 0 || k >= holes || greens[k] == NONE_KNOWN || !at(p, &here)) return false;
  int tee = -1;
  Point teeAt = {};
  Hole h;
  for (int i = 0; i < holes; i++) {
    course = readHole(course, &h);
    if (!h.hasTee || tees[i] == NONE_KNOWN) continue;
    double away = yardsBetween(p, h.tee);
    if (away < nearest) { nearest = away; tee = i; teeAt = h.tee; }
  }
  if (tee >= 0 && at(teeAt, &teeGround)) here += fmin(1, (20 - nearest) / 10) * (tees[tee] - teeGround);
  *feet = greens[k] - here;
  return true;
}

void writeOut(const Round &round, void (*line)(const char *text)) {
  char text[120];
  snprintf(text, sizeof text, "ROUND %s %lu %lu %d", round.course[0] ? round.course : "-",
    (unsigned long)round.startedAt, (unsigned long)round.endedAt, int(round.count));
  line(text);
  for (int i = 0; i < round.count; i++) {
    const Shot &s = round.shots[i];
    snprintf(text, sizeof text, "SHOT %d %ld %ld %lu", s.hole, long(s.lat), long(s.lon), (unsigned long)s.at);
    line(text);
  }
}

void addUp(const Round &round, int *shots, int *longest) {
  *shots = round.count;
  *longest = -1;
  for (int i = 0; i + 1 < round.count; i++) {
    const Shot &a = round.shots[i], &b = round.shots[i + 1];
    if (a.hole != b.hole) continue;
    int yards = int(lround(yardsBetween({a.lat / 1e6, a.lon / 1e6}, {b.lat / 1e6, b.lon / 1e6})));
    if (yards > *longest) *longest = yards;
  }
}

// -------------------------------------------------------------------- GPS

bool GpsReader::feed(char c) {
  if (c == '$') length = 0;
  if (c == '\r' || c == '\n') {
    line[length] = 0;
    bool changed = length > 0 && readLine();
    length = 0;
    return changed;
  }
  if (length < int(sizeof line) - 1) line[length++] = c;
  return false;
}

static double degrees(const char *text, const char *side) {  // 3402.7223 means 34 degrees, 02.7223 minutes
  double v = atof(text);
  int whole = int(v / 100);
  double value = whole + (v - whole * 100) / 60;
  return *side == 'S' || *side == 'W' ? -value : value;
}

bool GpsReader::readLine() {
  char *star = strchr(line, '*');
  if (line[0] != '$' || !star) return false;
  uint8_t sum = 0;
  for (char *p = line + 1; p < star; p++) sum ^= uint8_t(*p);
  if (strtol(star + 1, nullptr, 16) != sum) return false;  // garbled on the way
  *star = 0;

  const char *f[24];
  int n = 0;
  for (char *p = line; p && n < 24;) {
    f[n++] = p;
    p = strchr(p, ',');
    if (p) *p++ = 0;
  }
  const char *kind = f[0] + 3;  // the two letters before it say which satellites were used
  if (strlen(f[0]) < 6) return false;
  if (!strcmp(kind, "GGA") && n > 7) { fix.sats = atoi(f[7]); return false; }
  if (!strcmp(kind, "GSV")) {  // up to 4 satellites: number, height in the sky, direction, strength
    for (int i = 4; i + 3 < n; i += 4) keepSatellite(f[0] + 1, f[i], f[i + 1], f[i + 3]);
    return false;
  }
  if (strcmp(kind, "RMC") || n < 10) return false;

  fix.valid = *f[2] == 'A' && *f[3] && *f[5];
  if (fix.valid) fix.pos = {degrees(f[3], f[4]), degrees(f[5], f[6])};
  fix.moving = fix.valid && *f[8] && atof(f[7]) >= MOVING_KNOTS;
  fix.course = float(atof(f[8]));
  if (strlen(f[1]) >= 6 && strlen(f[9]) == 6) {
    long time = atol(f[1]), date = atol(f[9]);  // hhmmss and ddmmyy
    fix.utc = uint32_t(daysFrom1970(2000 + date % 100, date / 100 % 100, date / 10000)) * DAY
      + time / 10000 * 3600 + time / 100 % 100 * 60 + time % 100;
  }
  return true;
}

// A resting lithium battery's usual curve. 0% is 3.4 V, because the finished watch's screen fades below 3.5 V.
int batteryPercent(int mv) {
  static const int CURVE[][2] = {{3400, 0}, {3600, 8}, {3680, 20}, {3740, 35}, {3780, 48}, {3830, 58}, {3920, 72}, {4030, 86}, {4180, 100}};
  if (mv <= CURVE[0][0]) return 0;
  for (int i = 1; i < 9; i++) {
    const int *a = CURVE[i - 1], *b = CURVE[i];
    if (mv < b[0]) return a[1] + (mv - a[0]) * (b[1] - a[1]) / (b[0] - a[0]);
  }
  return 100;
}

void GpsReader::keepSatellite(const char *system, const char *id, const char *elevation, const char *strength) {
  int number = atoi(id), up = atoi(elevation), heard = atoi(strength);
  if (number < 1 || number > 255 || up < 0 || up > 90 || heard < 0 || heard > 99) return;
  int i = 0;  // the same one again replaces the old reading
  while (i < satelliteCount && (satellites[i].id != number || strncmp(satellites[i].system, system, 2))) i++;
  if (i == MAX_SATELLITES) return;
  if (i == satelliteCount) satelliteCount++;
  satellites[i] = {{system[0], system[1], 0}, uint8_t(number), uint8_t(up), uint8_t(heard)};
}

// SIGNAL,seconds since 1970,1 with a position or 0,satellites used,GP05:67:41,...
// Each satellite is its number, height in the sky in degrees, and strength in dB-Hz.
void GpsReader::writeSignal(void (*write)(const char *text)) {
  char text[48];
  sprintf(text, "SIGNAL,%lu,%d,%d", (unsigned long)fix.utc, fix.valid, fix.sats);
  write(text);
  for (int i = 0; i < satelliteCount; i++) {
    const Satellite &s = satellites[i];
    sprintf(text, ",%s%02d:%d:%d", s.system, s.id, s.elevation, s.strength);
    write(text);
  }
  write("\r\n");
  satelliteCount = 0;
}

// -------------------------------------------------------------- the rules

// Which pages the bottom pusher goes through.
static const Page GOLF_PAGES[] = {CENTER, FRONT_BACK, BEND, LAST_SHOT, HOLE, PACE, ROUND, SUNSET, SUN_TIMES, GPS, BATTERY, SLOPE};
static const Page SLOPE_PAGES[] = {CENTER, PLAYS_LIKE, FRONT_BACK, BEND, LAST_SHOT, HOLE, PACE, ROUND, SUNSET, SUN_TIMES, GPS, BATTERY, SLOPE};
static const Page TRAIL_PAGES[] = {SUNSET, SUN_TIMES, LAST_SHOT, GPS, BATTERY};  // golf mode, away from a course
static const Page EVERYDAY_PAGES[] = {STEPS, MY_CAR, TIMER, MOON, SUNSET, BATTERY};

template <int N> static Page after(const Page (&pages)[N], Page page) {
  for (int i = 0; i < N; i++) if (pages[i] == page) return pages[(i + 1) % N];
  return pages[0];
}

Page Watch::nextPage() const {
  return !golf ? after(EVERYDAY_PAGES, page) : slope && slopeKnown() ? after(SLOPE_PAGES, page) : course >= 0 || looking ? after(GOLF_PAGES, page) : after(TRAIL_PAGES, page);
}

// Watch always opens on the yards. Everyday mode goes back to where you were,
// for a couple of minutes.
Page Watch::wakePage(uint32_t now) const {
  if (golf) return course >= 0 || looking ? CENTER : SUNSET;
  return screenOn(now) || now - shownUntil < REMEMBER_MS ? page : STEPS;
}

void Watch::show(Page p, uint32_t now, Notice n) {
  if (p != page || !screenOn(now)) { pageSince = now; atCar = false; }
  page = p;
  notice = n;
  uint32_t extra = n == NONE ? 0 : n == FOUND ? FOUND_MS : NOTICE_MS;
  noticeUntil = now + extra;
  shownUntil = now + extra + (golf ? SHOW_MS : p == MY_CAR && hasCar ? SHOW_CAR_MS : SHOW_EVERYDAY_MS);
}

Notice Watch::showing(uint32_t now) const {
  if (notice != NONE && int32_t(noticeUntil - now) > 0) return notice;
  return golf && looking && !quiet && gps.valid ? FINDING : NONE;
}

bool Watch::nearCourse(int i, double yards) const {
  const CourseInfo &c = courses[i];
  Point p = {fmax(c.south / 1e6, fmin(c.north / 1e6, gps.pos.lat)), fmax(c.west / 1e6, fmin(c.east / 1e6, gps.pos.lon))};
  if (fabs(p.lat - gps.pos.lat) > 0.1) return false;  // quick no for almost all of them
  return yardsBetween(gps.pos, p) <= yards;
}

// Finds every course with a tee where you stand, closest first.
void Watch::look(uint32_t now) {
  bool near = false;
  foundCount = 0;
  for (int i = 0; i < courseCount; i++) {
    if (!nearCourse(i, NEAR_COURSE_YARDS)) continue;
    near = true;
    Found best = {i, 0, 1e9};
    Hole h;
    const uint8_t *d = courseData + courses[i].offset;
    for (int k = 0; k < courses[i].holes; k++) {
      d = readHole(d, &h);
      if (!h.hasTee) continue;
      double yards = yardsBetween(gps.pos, h.tee);
      if (yards < best.yards) { best.hole = h.n; best.yards = yards; }
    }
    if (best.yards > AT_TEE_YARDS) continue;
    if (foundCount == MAX_FOUND) {  // full: only a closer one gets in, in place of the farthest
      if (found[MAX_FOUND - 1].yards <= best.yards) continue;
      foundCount--;
    }
    int at = foundCount++;
    while (at > 0 && found[at - 1].yards > best.yards) { found[at] = found[at - 1]; at--; }
    found[at] = best;
  }
  if (foundCount) { useFound(0, now); return; }
  if (!near) looking = false;  // looks again after the next press
  lookAt = now + LOOK_AGAIN_MS;
  if (!quiet) show(CENTER, now, near ? GO_TO_TEE : NO_COURSE);
  quiet = true;
}

void Watch::chooseCourse(int i, int holeNumber, uint32_t now) {
  endRound();
  course = i;
  looking = false;
  holesDone = 0;
  startedAt = utc(now);
  lastShots = -1;
  ground.close();
  if (groundAt && groundAt[i] != NO_GROUND) ground.open(groundData + groundAt[i], courses[i].holes);
  loadHole(holeNumber);
}

void Watch::useFound(int i, uint32_t now) {
  foundNow = i;
  chooseCourse(found[i].course, found[i].hole, now);
  show(CENTER, now, FOUND);
  board.buzz(150);
}

bool Watch::loadHole(int number) {
  const uint8_t *d = courseData + courses[course].offset;
  Hole h;
  for (int k = 0; k < courses[course].holes; k++) {
    d = readHole(d, &h);
    if (h.n != number) continue;
    hole = h;
    reachedGreen = false;
    return true;
  }
  return false;
}

int Watch::nextHole() const {  // holes are stored in order, and the last leads to the first
  const uint8_t *d = courseData + courses[course].offset;
  Hole h;
  int first = 0;
  bool take = false;
  for (int k = 0; k < courses[course].holes; k++) {
    d = readHole(d, &h);
    if (!k) first = h.n;
    if (take) return h.n;
    take = h.n == hole.n;
  }
  return first;
}

Point Watch::holeEnd() const {
  return hole.hasGreen ? hole.center : hole.line[hole.lineCount - 1];
}

bool Watch::endRound() {
  if (!inRound || !round.count) { inRound = false; return false; }
  round.endedAt = gps.utc;
  board.finishRound(round);
  addUp(round, &lastShots, &lastLongest);
  inRound = false;
  round.count = 0;
  return true;
}

void Watch::setFix(const GpsFix &fix, uint32_t now) {
  if (!wantsGps()) return;  // the GPS is off now
  uint32_t time = utc(now);
  bool newTime = fix.utc != sentUtc;  // with no signal the GPS can keep sending an old time
  sentUtc = fix.utc;
  gps = fix;
  if (!newTime) gps.utc = time;
  fixAt = now;
  if (fix.valid) freshFix = true;
  if (fix.moving) { heading = fix.course; movedAt = now; hasMoved = true; }
  if (!golf || !fix.valid || course < 0) return;
  if (!nearCourse(course, NEAR_COURSE_YARDS)) {  // you went home
    if (endRound()) show(page, now, ROUND_SAVED);
    course = -1;
    foundCount = 0;
    looking = quiet = true;
    lookAt = now + LOOK_AGAIN_MS;
    return;
  }
  if (!hole.hasGreen && !hole.lineCount) return;
  if (yardsBetween(gps.pos, holeEnd()) <= AT_GREEN_YARDS) reachedGreen = true;
  if (!reachedGreen) return;
  Hole old = hole;
  int next = nextHole();
  if (next <= old.n || !loadHole(next)) return;
  if (hole.hasTee && yardsBetween(gps.pos, hole.tee) <= NEXT_TEE_YARDS) holesDone++;
  else { hole = old; reachedGreen = true; }
}

void Watch::tick(uint32_t now) {
  runTimer(now);
  runCar(now);
  if (golf && !resting && course < 0 && !inRound && now - pressedAt >= GPS_REST_MS) {
    resting = true;
    gps.valid = freshFix = false;
  }
  if (golf && looking && gps.valid && int32_t(now - lookAt) >= 0) look(now);
}

// Every press. It wakes a resting GPS, which then looks for your course again.
void Watch::woken(uint32_t now) {
  pressedAt = now;
  if (!resting) return;
  resting = false;
  looking = true;
  quiet = false;
  lookAt = now;
}

// Warns once at 20% and once at 10%, until it is charged again.
void Watch::setPower(int percent, bool usb, bool isCharging, uint32_t now) {
  bool pluggedIn = usb && !onUsb && battery >= 0;
  // On the battery it only goes down. A small rise is the voltage recovering, not more charge.
  if (battery < 0 || usb || percent < battery) battery = percent;
  if (usb && isCharging && battery > 99) battery = 99;  // 100 is for when the charger has finished
  onUsb = usb;
  charging = isCharging;
  if (usb) warnedAt = 100;
  if (pluggedIn && setting == NOT_SETTING) { show(BATTERY, now); return; }
  int level = battery <= 10 ? 10 : battery <= 20 ? 20 : 100;
  if (usb || level >= warnedAt || (notice == FOUND && int32_t(noticeUntil - now) > 0)) return;
  warnedAt = level;
  board.buzz(300);
  show(screenOn(now) ? page : wakePage(now), now, LOW_BATTERY);
}

void Watch::pressBottom(uint32_t now) {
  woken(now);
  if (settingTimer(now)) {  // minutes, then seconds, then done
    setting = setting == MINUTES ? SECONDS : NOT_SETTING;
    show(TIMER, now);
    return;
  }
  if (screenOn(now) && notice == FOUND && int32_t(noticeUntil - now) > 0) {
    if (foundCount > 1) useFound((foundNow + 1) % foundCount, now);
    else show(CENTER, now);
    return;
  }
  if (golf && course < 0 && !looking && !screenOn(now)) { looking = true; quiet = false; lookAt = now; }
  show(screenOn(now) ? nextPage() : wakePage(now), now);
}

void Watch::holdBottom(uint32_t now) {
  woken(now);
  if (settingTimer(now)) {  // back to zero
    timer.total = setting == MINUTES ? timer.total % 60 : timer.total - timer.total % 60;
    show(TIMER, now);
    return;
  }
  if (!golf || course < 0) { pressBottom(now); return; }
  holesDone++;
  loadHole(nextHole());
  show(CENTER, now, NEW_HOLE);
}

void Watch::pressTop(uint32_t now) {
  woken(now);
  if (settingTimer(now)) { countUp(now); return; }  // so quick presses here never change the mode
  if (pressCount && now - presses[0] >= TRIPLE_MS) {
    pressCount--;
    presses[0] = presses[1];
    if (pressCount && now - presses[0] >= TRIPLE_MS) pressCount = 0;
  }
  if (!pressCount) { countBefore = round.count; roundBefore = inRound; timerBefore = timer; }
  if (pressCount == 2) {  // the third one: undo what the first two did, and change the mode
    pressCount = 0;
    if (inRound && round.count != countBefore) {
      round.count = countBefore;
      board.keepRound(round);
    }
    inRound = roundBefore;
    timer = timerBefore;
    changeMode(now);
    return;
  }
  presses[pressCount++] = now;
  if (golf) { markShot(now); return; }
  if (!pageIs(TIMER, now)) { show(wakePage(now), now); return; }
  int seconds = timerSeconds(now);
  if (timer.running) { timer.left = seconds; timer.running = false; }
  else if (seconds) { timer.left = -1; timer.running = true; timer.endsAt = now + seconds * 1000; }
  else setting = MINUTES;  // set to zero, so there is nothing to count
  show(TIMER, now);
}

void Watch::changeMode(uint32_t now) {
  golf = !golf;
  carJob = IDLE;
  gps.valid = freshFix = false;  // wait for a new position
  if (golf && course < 0) { looking = true; quiet = false; lookAt = now; }
  show(golf ? CENTER : STEPS, now, golf ? GOLF_MODE : EVERYDAY_MODE);
}

void Watch::markShot(uint32_t now) {
  if (!gps.valid) { show(LAST_SHOT, now, NO_FIX); return; }
  if (!inRound) {
    round = {};
    if (course >= 0) strncpy(round.course, courses[course].id, sizeof round.course - 1);
    round.startedAt = gps.utc;
    inRound = true;
  }
  if (round.count == MAX_SHOTS) { show(LAST_SHOT, now, FULL); return; }
  round.shots[round.count++] = {int32_t(lround(gps.pos.lat * 1e6)), int32_t(lround(gps.pos.lon * 1e6)), gps.utc,
    uint8_t(course < 0 ? 0 : hole.n)};
  board.keepRound(round);
  board.buzz(80);
  show(LAST_SHOT, now, MARKED);
}

bool Watch::holdTop(uint32_t now) {
  woken(now);
  if (settingTimer(now)) return true;
  pressCount = 0;
  if (!golf) {
    if (pageIs(MY_CAR, now)) {
      carJob = SAVE;
      freshFix = false;
      show(MY_CAR, now);
    } else if (pageIs(TIMER, now)) {  // a used timer goes back to the start; otherwise set the time
      bool used = timer.running || timer.left >= 0;
      timer.running = false;
      timer.left = -1;
      setting = used ? NOT_SETTING : MINUTES;
      show(TIMER, now);
    }
    return false;
  }
  if (page == ROUND && screenOn(now)) {
    bool saved = endRound();
    if (saved) board.buzz(300);
    show(ROUND, now, saved ? ROUND_SAVED : NO_SHOTS);
    return false;
  }
  if (pageIs(SLOPE, now)) {
    if (!slopeKnown()) { show(SLOPE, now); return false; }
    slope = !slope;
    board.buzz(150);
    show(slope ? PLAYS_LIKE : SLOPE, now, slope ? SLOPE_ON : SLOPE_OFF);
    return false;
  }
  bool any = inRound && round.count;
  if (any) { round.count--; board.keepRound(round); board.buzz(80); }
  show(LAST_SHOT, now, any ? DELETED : NO_SHOTS);
  return false;
}

int Watch::yardsTo(bool known, Point p) const {
  return known && gps.valid && course >= 0 ? int(lround(yardsBetween(gps.pos, p))) : -1;
}

int Watch::holePlace() const {
  const uint8_t *d = courseData + courses[course].offset;
  Hole h;
  for (int k = 0; k < courses[course].holes; k++) {
    d = readHole(d, &h);
    if (h.n == hole.n) return k;
  }
  return -1;
}

int Watch::playsLikeYards() const {
  if (!gps.valid || !slopeKnown() || !hole.hasGreen) return -1;
  double up;
  if (!ground.feetUp(gps.pos, holePlace(), courseData + courses[course].offset, &up)) return -1;
  return int(fmax(0, floor(yardsBetween(gps.pos, hole.center) + up / 3 + 0.5)));
}

int Watch::lastShotYards() const {
  if (!gps.valid || !inRound || !round.count) return -1;
  const Shot &s = round.shots[round.count - 1];
  return int(lround(yardsBetween(gps.pos, {s.lat / 1e6, s.lon / 1e6})));
}

Bend Watch::bend() const {
  if (course < 0 || hole.lineCount < 3) return {false, 0, 0};
  Point path[MAX_LINE];
  memcpy(path, hole.line, sizeof path);
  path[hole.lineCount - 1] = holeEnd();
  return nextBend(gps.pos, path, hole.lineCount);
}

bool Watch::pace(uint32_t now, float *minutes, uint32_t *finish) const {
  if (course < 0 || !holesDone || utc(now) <= startedAt) return false;
  *minutes = (utc(now) - startedAt) / 60.0f / holesDone;
  *finish = startedAt + uint32_t(*minutes * 60 * courses[course].holes);
  return true;
}

bool Watch::roundTotals(int *shots, int *longest) const {
  if (inRound && round.count) { addUp(round, shots, longest); return true; }
  *shots = lastShots;
  *longest = lastLongest;
  return lastShots >= 0;
}

// ---------------------------------------------------------- everyday mode

bool Watch::settingTimer(uint32_t now) {
  if (golf || !pageIs(TIMER, now)) setting = NOT_SETTING;
  return setting != NOT_SETTING;
}

void Watch::countUp(uint32_t now) {
  if (!settingTimer(now)) return;
  int minutes = timer.total / 60, seconds = timer.total % 60;
  timer.total = setting == MINUTES ? (minutes + 1) % 100 * 60 + seconds : minutes * 60 + (seconds + 1) % 60;
  changedAt = now;  // don't blink while it is changing
  show(TIMER, now);
}

int Watch::timerSeconds(uint32_t now) const {
  if (!timer.running) return timer.left >= 0 ? timer.left : timer.total;
  int32_t ms = int32_t(timer.endsAt - now);
  return ms > 0 ? (ms + 999) / 1000 : 0;
}

void Watch::runTimer(uint32_t now) {
  if (!timer.running || int32_t(timer.endsAt - now) > 0) return;
  timer.running = false;  // ready to run again from the time you set
  board.buzz(1000);
  show(screenOn(now) ? page : wakePage(now), now, TIME_UP);
}

// GPS is on only while it saves or finds the car.
void Watch::runCar(uint32_t now) {
  if (golf) return;
  bool onPage = pageIs(MY_CAR, now);
  if (carJob == IDLE) {
    if (onPage && hasCar && !atCar && now - pageSince >= CAR_PAUSE_MS) {
      carJob = FIND;
      carSeenAt = now;
      freshFix = gps.valid = false;
    }
  } else if (carJob == SAVE) {
    if (!freshFix || !gps.valid) return;
    setCar(gps.pos);
    board.keepCar(car);
    board.buzz(150);
    carJob = IDLE;
    if (onPage) show(MY_CAR, now, CAR_SAVED);
    atCar = true;
  } else {
    if (onPage) carSeenAt = now;
    if ((screenOn(now) && !onPage) || now - carSeenAt > CAR_GPS_REST_MS) carJob = IDLE;
    else if (freshFix && gps.valid && yardsBetween(gps.pos, car) <= AT_CAR_YARDS) { carJob = IDLE; atCar = true; }
  }
}

CarStatus Watch::carStatus(uint32_t) const {
  if (carJob == SAVE) return SAVING;
  if (!hasCar) return NO_CAR;
  return atCar ? AT_CAR : carJob == FIND && freshFix ? CAR_FOUND : CAR_FINDING;
}

int Watch::carYards() const { return gps.valid ? int(lround(yardsBetween(gps.pos, car))) : -1; }

bool Watch::carArrow(uint32_t now, float *angle) const {
  if (!hasMoved || now - movedAt >= WALKING_MS || !gps.valid || carYards() <= AT_CAR_YARDS) return false;
  *angle = float(bearing(gps.pos, car)) - heading;
  return true;
}

void Watch::setSteps(uint16_t counter, uint32_t now) {
  if (stepsStarted) stepsToday += uint16_t(counter - lastCounter);  // right even when it goes past 65535
  stepsStarted = true;
  lastCounter = counter;
  uint32_t time = utc(now);
  if (!time) return;
  uint32_t day = (time + zoneSeconds(time, gps.pos)) / DAY;
  if (stepDay && day != stepDay) stepsToday = 0;  // midnight
  stepDay = day;
}
