// screen.cpp - the pages, moved over from screens.js in the simulator.
#include "screen.h"
#include "font_data.h"
#include <math.h>
#include <stdio.h>
#include <string.h>

const Screen::Style Screen::BIG = {15, 23, 3.2f, 3}, Screen::BIG_4 = {12, 23, 2.8f, 2},
  Screen::BIG_5 = {10, 23, 2.4f, 2}, Screen::MEDIUM = {11, 22, 2.6f, 2},
  Screen::ROW = {8, 14, 2.1f, 2}, Screen::ROW_4 = {7, 14, 2, 1};

const float PI_F = 3.14159265f;

static int nearest(float v) { return int(floorf(v + 0.5f)); }

static const Numeral &numeral(char ch) {
  for (const Numeral &n : NUMERALS) if (n.ch == ch) return n;
  return NUMERALS[10];  // a dash
}

static float distance2(float px, float py, float ax, float ay, float bx, float by) {
  float ex = bx - ax, ey = by - ay, length2 = ex * ex + ey * ey;
  float t = length2 > 0 ? fmaxf(0, fminf(1, ((px - ax) * ex + (py - ay) * ey) / length2)) : 0;
  float dx = px - ax - t * ex, dy = py - ay - t * ey;
  return dx * dx + dy * dy;
}

void Screen::dot(int x, int y) {
  if (x >= 0 && y >= 0 && x < SCREEN_W && y < SCREEN_H) pixels[y][x] = true;
}

void Screen::text(const char *s, int x, int y) {
  for (; *s; s++, x += 6) {
    if (*s < 32 || *s > 126) continue;
    for (int col = 0; col < 5; col++) {
      uint8_t bits = FONT_5X7[(*s - 32) * 5 + col];
      for (int r = 0; r < 8; r++) if (bits >> r & 1) dot(x + col, y + r);
    }
  }
}

void Screen::label(const char *s, float cx, int y) { text(s, nearest(cx - (strlen(s) * 6 - 1) / 2.0f), y); }

float Screen::width(const char *s, const Style &st) {
  float sum = -st.gap;
  for (; *s; s++) sum += (st.w - st.t) * numeral(*s).w + st.t + st.gap;
  return sum;
}

void Screen::number(const char *s, float x, int y, const Style &st) {
  for (; *s; s++) {
    const Numeral &n = numeral(*s);
    float sx = (st.w - st.t) * n.w, sy = st.h - st.t, wide = sx + st.t;
    for (int k = n.first; k < n.first + n.count; k++) {
      // Each line, or a lone dot for the colon, which joins to itself.
      const NumeralPoint &a = NUMERAL_POINTS[k];
      if (!a.joins) continue;
      const NumeralPoint &b = NUMERAL_POINTS[k + 1];
      float ax = x + st.t / 2 + a.x * sx, ay = y + st.t / 2 + a.y * sy;
      float bx = x + st.t / 2 + b.x * sx, by = y + st.t / 2 + b.y * sy;
      for (int py = int(floorf(fminf(ay, by) - st.t)); py <= fmaxf(ay, by) + st.t; py++) {
        for (int px = int(floorf(fminf(ax, bx) - st.t)); px <= fmaxf(ax, bx) + st.t; px++) {
          if (px < floorf(x) || px >= x + wide || py < y || py >= y + st.h) continue;
          if (distance2(px + 0.5f, py + 0.5f, ax, ay, bx, by) <= st.t * st.t / 4) dot(px, py);
        }
      }
    }
    x += wide + st.gap;
  }
}

void Screen::numberCenter(const char *s, float cx, int y, const Style &st) { number(s, nearest(cx - width(s, st) / 2), y, st); }

static void yardText(int yards, char *out) {
  if (yards < 0) strcpy(out, "---");
  else if (yards > 9999) strcpy(out, "----");
  else sprintf(out, "%d", yards);
}

static void clockText(uint32_t utc, int32_t zone, char *out) {
  uint32_t minutes = (utc + zone) / 60 % 1440;
  int hour = minutes / 60 % 12;
  sprintf(out, "%d:%02d", hour ? hour : 12, int(minutes % 60));
}

void Screen::bigYards(const char *title, int yards) {
  char s[8];
  yardText(yards, s);
  label(title, 32, 1);
  numberCenter(s, 32, 12, strlen(s) > 3 ? BIG_4 : BIG);
}

void Screen::row(const char *title, const char *value, int y) {
  text(title, 2, y + 4);
  const Style &st = strlen(value) > 3 && !strchr(value, ':') ? ROW_4 : ROW;
  number(value, nearest(62 - width(value, st)), y, st);
}

void Screen::arrow(float cx, float cy, float size, float angle) {
  float c = cosf(angle * PI_F / 180), s = sinf(angle * PI_F / 180);
  const float ends[3][4] = {{0, 1, 0, -1}, {0, -1, -0.65f, -0.3f}, {0, -1, 0.65f, -0.3f}};
  for (auto &e : ends) {
    float ax = cx + (e[0] * c - e[1] * s) * size, ay = cy + (e[0] * s + e[1] * c) * size;
    float bx = cx + (e[2] * c - e[3] * s) * size, by = cy + (e[2] * s + e[3] * c) * size;
    for (int y = 0; y < SCREEN_H; y++)
      for (int x = 0; x < SCREEN_W; x++)
        if (distance2(x + 0.5f, y + 0.5f, ax, ay, bx, by) <= 1.69f) dot(x, y);
  }
}

void Screen::message(const char *a, const char *b) {
  label(a, 32, b ? 9 : 14);
  if (b) label(b, 32, 20);
}

void Screen::draw(const Watch &watch, const CourseInfo *courses, uint32_t now) {
  memset(pixels, 0, sizeof pixels);
  switch (watch.showing(now)) {
    case NONE: page(watch, now); break;
    case MARKED: message("MARKED"); break;
    case DELETED: message("DELETED"); break;
    case NO_SHOTS: message("NO SHOTS"); break;
    case NO_FIX: message("NO GPS"); break;
    case FULL: message("ROUND", "IS FULL"); break;
    case FINDING: message("FINDING", "COURSE"); break;
    case NO_COURSE: message("NO COURSE", "NEARBY"); break;
    case GO_TO_TEE: message("WALK TO", "A TEE"); break;
    case GOLF_MODE: message("GOLF", "MODE"); break;
    case EVERYDAY_MODE: message("EVERYDAY", "MODE"); break;
    case CAR_SAVED: message("CAR SAVED"); break;
    case TIME_UP: message("TIME IS UP"); break;
    case SLOPE_ON: message("SLOPE ON"); break;
    case SLOPE_OFF: message("SLOPE OFF"); break;
    case ROUND_SAVED: message("ROUND", "SAVED"); break;
    case LOW_BATTERY: {
      char s[12];
      sprintf(s, "LOW %d%%", watch.battery);
      message("BATTERY", s);
      break;
    }
    case NEW_HOLE: {
      char s[8];
      label("HOLE", 17, 1);
      sprintf(s, "%d", watch.hole.n);
      numberCenter(s, 17, 12, MEDIUM);
      label("PAR", 48, 1);
      sprintf(s, "%d", watch.hole.par);
      numberCenter(watch.hole.par ? s : "-", 48, 12, MEDIUM);
      break;
    }
    case FOUND: {
      char all[80];
      sprintf(all, "%.40s\nHOLE %d%s", courses[watch.course].shortName, watch.hole.n, watch.moreCourses() ? "\nLOWER=NEXT" : "");
      int lines = 1;
      for (char *p = all; *p; p++) lines += *p == '\n';
      int step = lines > 3 ? 9 : 11, y = nearest(18 - lines * step / 2.0f) + 1;
      for (char *line = strtok(all, "\n"); line; line = strtok(nullptr, "\n"), y += step) label(line, 32, y);
      break;
    }
  }
}

void Screen::timer(const Watch &watch, uint32_t now) {
  int seconds = watch.timerSeconds(now);
  label(watch.setting == MINUTES ? "SET MIN" : watch.setting == SECONDS ? "SET SEC" : watch.timerPaused() ? "PAUSED" : "TIMER", 32, 1);
  char part[3][8], all[24];
  sprintf(part[0], "%d", seconds / 60);
  strcpy(part[1], ":");
  sprintf(part[2], "%02d", seconds % 60);
  sprintf(all, "%s%s%s", part[0], part[1], part[2]);
  float x = nearest(32 - width(all, MEDIUM) / 2);
  bool blink = watch.timerBlink(now);
  for (int i = 0; i < 3; i++) {
    bool hidden = blink && ((i == 0 && watch.setting == MINUTES) || (i == 2 && watch.setting == SECONDS));
    if (!hidden) number(part[i], x, 12, MEDIUM);  // the part you are setting flashes
    x += width(part[i], MEDIUM) + MEDIUM.gap;
  }
}

// A classic moon phase: the moon rises from behind the left hump, stands clear
// when full, and sinks behind the right one.
struct Spot { float x, y; };
const float MOON_R = 8;
static bool inCircle(float x, float y, float cx, float cy, float r) { return (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r; }
static bool inSky(int x, int y) {
  float a = (x - 32) / 31.0f, b = (y - 34) / 33.0f;
  return y < 34 && a * a + b * b <= 1;
}
static bool behindHump(int x, int y) { return inCircle(x, y, 11, 37, 15) || inCircle(x, y, 53, 37, 15); }
static Spot moonAt(float t) { return {32 - 21 * cosf(PI_F * t), 37 - 23 * sinf(PI_F * t)}; }

static float moonShowing(float t) {  // the share of it that is not behind a hump
  Spot c = moonAt(t);
  int all = 0, seen = 0;
  for (int y = int(floorf(c.y - MOON_R)); y <= c.y + MOON_R; y++)
    for (int x = int(floorf(c.x - MOON_R)); x <= c.x + MOON_R; x++) {
      if (!inCircle(x, y, c.x, c.y, MOON_R)) continue;
      all++;
      seen += !behindHump(x, y) && inSky(x, y);
    }
  return float(seen) / all;
}

void Screen::moon(float phase) {
  float lit = (1 - cosf(2 * PI_F * phase)) / 2;
  int step = 0;  // hundredths: place it so that what you see matches how much of the real moon is lit
  if (lit > 0.98f) step = 50;
  else while (step < 50 && moonShowing(step / 100.0f) < lit) step++;
  Spot c = moonAt((phase < 0.5f ? step : 100 - step) / 100.0f);
  for (int y = 0; y < SCREEN_H; y++)
    for (int x = 0; x < SCREEN_W; x++) {
      if (!inSky(x, y)) continue;
      bool hump = behindHump(x, y), edge = false;
      const int sides[4][2] = {{1, 0}, {-1, 0}, {0, -1}, {0, 1}};
      for (auto &s : sides) edge |= hump ? !behindHump(x + s[0], y + s[1]) : !inSky(x + s[0], y + s[1]);
      bool crater = inCircle(x, y, c.x - 3, c.y - 2, 1.5f) || inCircle(x, y, c.x + 3, c.y + 1, 1.1f) || inCircle(x, y, c.x - 1, c.y + 4, 0.8f);
      if (edge || (!hump && inCircle(x, y, c.x, c.y, MOON_R) && !crater)) dot(x, y);
    }
  const int stars[][2] = {{20, 10}, {14, 17}, {26, 17}, {32, 27}, {27, 6}, {37, 6}, {44, 10}, {50, 17}, {38, 18}};
  for (int i = 0; i < 9; i++) {
    int x = stars[i][0], y = stars[i][1];
    if (behindHump(x, y) || inCircle(x, y, c.x, c.y, MOON_R + 2.5f)) continue;
    dot(x, y);
    if (i % 3 == 0) { dot(x + 1, y); dot(x - 1, y); dot(x, y + 1); dot(x, y - 1); }
  }
}

void Screen::battery(const Watch &watch) {
  label(!watch.onUsb ? "BATTERY" : watch.charging ? "CHARGING" : "CHARGED", 32, 1);
  if (watch.battery < 0) { numberCenter("---", 32, 12, BIG); return; }
  char s[8];
  sprintf(s, "%d", watch.battery);
  float wide = width(s, BIG);
  int x = nearest((64 - wide - 7) / 2);
  number(s, x, 12, BIG);
  label("%", nearest(x + wide + 4.5f), 28);
}

void Screen::page(const Watch &watch, uint32_t now) {
  uint32_t time = watch.utc(now);
  const Hole &hole = watch.hole;
  char a[32], b[32];
  bool fix = watch.gps.valid;
  switch (watch.page) {
    case CENTER:
      bigYards(fix ? "CENTER" : "NO GPS", watch.yardsTo(hole.hasGreen, hole.center));
      break;
    case PLAYS_LIKE:  // never shown as the plain yards
      bigYards(fix ? "PLAYS LIKE" : "NO GPS", watch.playsLikeYards());
      break;
    case SLOPE:
      if (watch.course >= 0 && !watch.slopeKnown()) { message("NO SLOPE", "DATA HERE"); break; }
      label(watch.slope ? "SLOPE ON" : "SLOPE OFF", 32, 3);
      if (watch.course < 0) break;
      label("HOLD TO", 32, 15);
      label(watch.slope ? "TURN OFF" : "TURN ON", 32, 25);
      break;
    case FRONT_BACK:
      yardText(watch.yardsTo(hole.hasEdges, hole.back), a);
      yardText(watch.yardsTo(hole.hasEdges, hole.front), b);
      row("BACK", a, 2);
      row("FRNT", b, 20);
      break;
    case BEND: {
      if (!fix) { message("NO GPS"); break; }
      Bend bend = watch.bend();
      if (!bend.ahead) { message("STRAIGHT", "TO GREEN"); break; }
      yardText(nearest(bend.yards), a);
      label("BEND", 22, 1);
      numberCenter(a, 22, 12, strlen(a) > 3 ? ROW_4 : MEDIUM);
      arrow(53, 20, 9, fmaxf(-120, fminf(120, bend.turn)));
      break;
    }
    case LAST_SHOT:
      bigYards(fix ? "LAST SHOT" : "NO GPS", watch.lastShotYards());
      break;
    case HOLE:
      label("HOLE", 17, 1);
      sprintf(a, "%d", hole.n);
      numberCenter(watch.course < 0 ? "-" : a, 17, 12, MEDIUM);
      label("PAR", 48, 1);
      sprintf(b, "%d", hole.par);
      numberCenter(watch.course >= 0 && hole.par ? b : "-", 48, 12, MEDIUM);
      break;
    case PACE: {
      float minutes;
      uint32_t finish;
      strcpy(a, "--");
      strcpy(b, "--");
      if (watch.pace(now, &minutes, &finish)) {
        sprintf(a, "%d", int(fminf(99, nearest(minutes))));
        clockText(finish, zoneSeconds(finish, watch.gps.pos), b);
      }
      row("PACE", a, 2);
      row("DONE", b, 20);
      break;
    }
    case ROUND: {
      int shots, longest;
      bool any = watch.roundTotals(&shots, &longest);
      sprintf(a, "%d", shots);
      yardText(longest, b);
      row("SHOT", any ? a : "--", 2);
      row("LONG", any ? b : "--", 20);
      break;
    }
    case SUNSET:
    case SUN_TIMES: {
      uint32_t set, rise;
      int32_t zone = zoneSeconds(time, watch.gps.pos);
      if (!time || !watch.gps.pos.lat) { message("NO GPS"); break; }
      if (!nextSunset(time, zone, watch.gps.pos, &set, &rise)) { message("NO SUNSET"); break; }
      if (watch.page == SUN_TIMES) {
        clockText(set, zone, a);
        clockText(rise, zone, b);
        row("SET", a, 2);
        row("RISE", b, 20);
        break;
      }
      int minutes = (set - time) / 60;
      sprintf(a, "%d", minutes / 60);
      sprintf(b, "%02d", minutes % 60);
      label("SUNSET IN", 32, 1);
      float wide = width(a, MEDIUM);
      int x = nearest((64 - wide - 10 - width(b, MEDIUM)) / 2);
      number(a, x, 12, MEDIUM);
      label("h", nearest(x + wide + 4.5f), 27);
      number(b, nearest(x + wide + 10), 12, MEDIUM);
      break;
    }
    case GPS:
      if (!fix) { message("SEARCHING"); break; }
      sprintf(a, "%d SATS", watch.gps.sats);
      label(a, 32, 2);
      for (int i = 0; i < 2; i++) {
        double v = i ? watch.gps.pos.lon : watch.gps.pos.lat;
        long tenths = lround(fabs(v) * 10000);  // no %f: it is off by default on this board
        sprintf(a, "%ld.%04ld %c", tenths / 10000, tenths % 10000, i ? (v < 0 ? 'W' : 'E') : (v < 0 ? 'S' : 'N'));
        label(a, 32, i ? 25 : 14);
      }
      break;
    case STEPS:
      sprintf(a, "%d", watch.stepsToday < 99999 ? watch.stepsToday : 99999);
      label("STEPS", 32, 1);
      numberCenter(a, 32, 12, strlen(a) > 4 ? BIG_5 : strlen(a) > 3 ? BIG_4 : BIG);
      break;
    case MY_CAR:
      switch (watch.carStatus(now)) {
        case NO_CAR: label("MY CAR", 32, 3); label("HOLD TO", 32, 15); label("SAVE", 32, 25); break;
        case SAVING: message("SAVING", "YOUR SPOT"); break;
        case AT_CAR: message("YOUR CAR", "IS HERE"); break;
        case CAR_FINDING: label("MY CAR", 32, 3); label("FINDING", 32, 15); label("GPS...", 32, 25); break;
        case CAR_FOUND: {
          float angle;
          if (!fix) { message("NO GPS"); break; }
          if (!watch.carArrow(now, &angle)) { bigYards("MY CAR", watch.carYards()); break; }
          yardText(watch.carYards(), a);
          label("MY CAR", 22, 1);
          numberCenter(a, 21, 12, strlen(a) > 3 ? ROW_4 : MEDIUM);
          arrow(53, 20, 9, angle);
          break;
        }
      }
      break;
    case TIMER: timer(watch, now); break;
    case BATTERY: battery(watch); break;
    case MOON:
      if (time) moon(moonPhase(time)); else message("NO GPS");
      break;
  }
}
