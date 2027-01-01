// test.cpp - checks the watch code on a computer, without a watch. See README.md.
#include "../condor/courses_data.h"
#include "../condor/heights_data.h"
#include "../condor/screen.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int passed = 0, failed = 0;
void ok(bool good, const char *what, double got = 0) {
  good ? passed++ : failed++;
  if (!good) printf("FAIL %s (%g)\n", what, got);
}

struct FakeBoard : Board {
  int buzzes = 0, kept = 0, finished = 0, cars = 0;
  Round last = {};
  void buzz(int) override { buzzes++; }
  void keepRound(const Round &) override { kept++; }
  void finishRound(const Round &r) override { finished++; last = r; }
  void keepCar(Point) override { cars++; }
};

// A watch, a clock and a pretend GPS that sends the same text as the real one.
struct Player {
  FakeBoard board;
  Watch watch{board, COURSES, COURSE_COUNT, COURSE_DATA, GROUND_AT, GROUND_DATA};
  GpsReader reader;
  uint32_t now = 1000, startUtc = 1798300800;  // December 27, 2026, 16:00 UTC
  Point pos = {0, 0};
  double heading = 0;
  bool signal = true;

  void send(const char *body) {
    uint8_t sum = 0;
    for (const char *p = body; *p; p++) sum ^= uint8_t(*p);
    char line[120];
    sprintf(line, "$%s*%02X\r\n", body, sum);
    for (char *p = line; *p; p++) if (reader.feed(*p)) watch.setFix(reader.fix, now);
  }
  void second(double knots = 0) {
    now += 1000;
    uint32_t t = startUtc + now / 1000;
    double lat = fabs(pos.lat), lon = fabs(pos.lon);
    char body[110];
    sprintf(body, "GNGGA,%02u%02u%02u.000,,,,,1,09,,,,,,,", unsigned(t / 3600 % 24), unsigned(t / 60 % 60), unsigned(t % 60));
    send(body);
    sprintf(body, "GNRMC,%02u%02u%02u.000,%c,%02d%09.6f,%c,%03d%09.6f,%c,%.2f,%.1f,271226,,,A", unsigned(t / 3600 % 24), unsigned(t / 60 % 60),
      unsigned(t % 60), signal ? 'A' : 'V', int(lat), (lat - int(lat)) * 60, pos.lat < 0 ? 'S' : 'N', int(lon), (lon - int(lon)) * 60,
      pos.lon < 0 ? 'W' : 'E', knots, heading);
    send(body);
    watch.tick(now);
  }
  void wait(int seconds) { while (seconds--) second(); }
  void quiet(int ms) { now += ms; watch.tick(now); }  // time passes without GPS
  void walk(Point to, double yardsPerSecond = 5) {
    heading = atan2((to.lon - pos.lon) * cos(pos.lat * M_PI / 180), to.lat - pos.lat) * 180 / M_PI;
    if (heading < 0) heading += 360;
    for (;;) {
      double left = yardsBetween(pos, to);
      if (left <= yardsPerSecond) { pos = to; second(3); return; }
      double f = yardsPerSecond / left;
      pos = {pos.lat + (to.lat - pos.lat) * f, pos.lon + (to.lon - pos.lon) * f};
      second(3);
    }
  }
  void bottom() { watch.pressBottom(now); }
  void top() { watch.pressTop(now); }
  void triple() { quiet(2000); top(); quiet(200); top(); quiet(200); top(); }
};

int readCourse(int i, Hole *holes) {
  const uint8_t *d = COURSE_DATA + COURSES[i].offset;
  for (int k = 0; k < COURSES[i].holes; k++) d = readHole(d, &holes[k]);
  return COURSES[i].holes;
}
int findCourse(const char *id) {
  for (int i = 0; i < COURSE_COUNT; i++) if (!strcmp(COURSES[i].id, id)) return i;
  return -1;
}

// The same moment must light the same dots as the simulator.
void screens(const char *file) {
  FILE *f = fopen(file, "r");
  if (!f) { ok(false, "reference file opens"); return; }
  int course, hole, count = 0, same = 0, close = 0;
  double lat, lon;
  long long time;
  char page[24], dots[600];
  while (fscanf(f, "%d %d %lf %lf %lld %23s %599s", &course, &hole, &lat, &lon, &time, page, dots) == 7) {
    FakeBoard board;
    Watch w(board, COURSES, COURSE_COUNT, COURSE_DATA, GROUND_AT, GROUND_DATA);
    GpsFix fix = {};
    fix.valid = true; fix.sats = 9; fix.pos = {lat, lon}; fix.utc = uint32_t(time);
    w.chooseCourse(course, hole, 0);
    w.setFix(fix, 0);
    w.page = Page(atoi(page));
    w.golf = w.page < STEPS || w.page == PLAYS_LIKE;
    int number = strchr(page, ':') ? atoi(strchr(page, ':') + 1) : 0;
    if (w.page == STEPS) w.stepsToday = number;
    if (w.page == BATTERY) w.setPower(number, true, number < 100, 0);
    Screen s;
    s.draw(w, COURSES, 0);
    int different = 0;
    for (int i = 0; i < SCREEN_W * SCREEN_H; i++) {
      char c = dots[i / 4];
      int v = c <= '9' ? c - '0' : c - 'a' + 10;
      different += s.pixels[i / SCREEN_W][i % SCREEN_W] != bool(v >> (3 - i % 4) & 1);
    }
    count++;
    same += !different;
    close += different > 0 && different <= 4;
    if (different > 4) {
      ok(false, "screen matches the simulator", different);
      if (failed < 6) printf("  %s hole %d page %s\n", COURSES[course].id, hole, page);
    } else ok(true, "");
  }
  fclose(f);
  ok(count == 960, "all reference screens read", count);
  printf("screens: %d of %d exactly the same, %d within 4 dots\n", same, count, close);
}

// Stand near every tee of every course: the right course must come up.
void finder() {
  int tees = 0, right = 0, rightHole = 0;
  Hole holes[40];
  for (int i = 0; i < COURSE_COUNT; i++) {
    int n = readCourse(i, holes);
    for (int k = 0; k < n; k++) {
      if (!holes[k].hasTee) continue;
      tees++;
      double angle = tees * 2.4, off = tees % 13 / 121000.0;  // up to 12 yards of GPS error
      Player p;
      p.pos = {holes[k].tee.lat + cos(angle) * off, holes[k].tee.lon + sin(angle) * off / cos(holes[k].tee.lat * M_PI / 180)};
      p.second();
      right += p.watch.course == i;
      if (p.watch.course != i) printf("  %s hole %d gave %s\n", COURSES[i].id, holes[k].n, p.watch.course < 0 ? "nothing" : COURSES[p.watch.course].id);
      rightHole += p.watch.course == i && p.watch.hole.n == holes[k].n;
    }
  }
  printf("finder: %d tees, right course %d, right hole %d\n", tees, right, rightHole);
  ok(tees > 0, "tees tried", tees);
  // A club's own courses can have tees closer together than GPS can tell apart.
  ok(right > tees * 0.999, "right course at nearly every tee", right);
  ok(rightHole > tees * 0.995, "right hole at nearly every tee", rightHole);
}

// Plays two rounds and prints them the way the watch does, to try in the website's Round Replay.
void exportRounds() {
  Hole h[40];
  int sent = 0;
  for (int i = 0; i < COURSE_COUNT && sent < 2; i += 7) {
    int n = readCourse(i, h);
    if (n != 18 || !h[0].hasTee || !h[0].hasGreen) continue;
    Player p;
    p.startUtc += sent * 7200;
    p.pos = h[0].tee;
    p.second();
    for (int k = 0; k < 3 && h[k].hasTee && h[k].hasGreen; k++) {
      if (k) p.walk(h[k].tee, 12);
      p.top();
      p.quiet(1500);
      p.walk({(h[k].tee.lat + h[k].center.lat) / 2, (h[k].tee.lon + h[k].center.lon) / 2}, 12);
      p.top();
      p.quiet(1500);
      p.walk(h[k].center, 12);
    }
    p.walk({COURSES[i].north / 1e6 + 0.02, p.pos.lon}, 60);
    if (!p.board.finished) continue;
    writeOut(p.board.last, [](const char *text) { printf("%s\r\n", text); });
    sent++;
  }
  printf("END %d\r\n", sent);
}

// Hours from UTC in January and July
void zones() {
  struct { const char *name; Point pos; int winter, summer; } places[] = {
    {"Honolulu", {21.31, -157.86}, -10, -10}, {"Anchorage", {61.22, -149.9}, -9, -8}, {"Juneau", {58.3, -134.42}, -9, -8},
    {"Los Angeles", {34.05, -118.24}, -8, -7}, {"Las Vegas", {36.17, -115.14}, -8, -7}, {"Spokane", {47.66, -117.43}, -8, -7},
    {"Phoenix", {33.45, -112.07}, -7, -7}, {"Boise", {43.62, -116.2}, -7, -6}, {"El Paso", {31.76, -106.49}, -7, -6},
    {"Denver", {39.74, -104.99}, -7, -6}, {"Rapid City", {44.08, -103.23}, -7, -6}, {"Dallas", {32.78, -96.8}, -6, -5},
    {"Midland", {32, -102.08}, -6, -5}, {"Watford City", {47.8, -103.28}, -6, -5}, {"Medora", {46.91, -103.52}, -7, -6}, {"Fargo", {46.88, -96.79}, -6, -5}, {"Chicago", {41.88, -87.63}, -6, -5},
    {"Birmingham", {33.52, -86.8}, -6, -5}, {"Nashville", {36.16, -86.78}, -6, -5}, {"Pensacola", {30.42, -87.22}, -6, -5},
    {"Atlanta", {33.75, -84.39}, -5, -4}, {"Knoxville", {35.96, -83.92}, -5, -4}, {"Louisville", {38.25, -85.76}, -5, -4},
    {"Indianapolis", {39.77, -86.16}, -5, -4}, {"Detroit", {42.33, -83.05}, -5, -4}, {"Miami", {25.76, -80.19}, -5, -4}, {"Bangor", {44.8, -68.77}, -5, -4},
  };
  for (auto &p : places) {
    ok(zoneSeconds(1799500000, p.pos) == p.winter * 3600, p.name, zoneSeconds(1799500000, p.pos) / 3600);
    ok(zoneSeconds(1783000000, p.pos) == p.summer * 3600, p.name, zoneSeconds(1783000000, p.pos) / 3600);
  }
}

// Walk whole rounds, two shots a hole, and let the watch follow along.
void rounds() {
  int walked = 0, followed = 0;
  Hole h[40];
  for (int i = 0; i < COURSE_COUNT && walked < 60; i += 4) {
    int n = readCourse(i, h);
    bool complete = n == 18;
    for (int k = 0; k < n; k++) complete &= h[k].hasTee && h[k].hasGreen && h[k].n == k + 1;
    if (!complete) continue;
    walked++;
    Player p;
    p.pos = h[0].tee;
    p.second();
    if (p.watch.course != i) continue;
    int right = 0;
    for (int k = 0; k < n; k++) {
      if (k) p.walk(h[k].tee, 12);
      right += p.watch.hole.n == k + 1;
      p.top();
      p.quiet(1500);
      Point middle = h[k].lineCount > 2 ? h[k].line[1] : Point{(h[k].tee.lat + h[k].center.lat) / 2, (h[k].tee.lon + h[k].center.lon) / 2};
      p.walk(middle, 12);
      p.top();
      p.quiet(1500);
      p.walk(h[k].center, 12);
    }
    followed += right == n;
    if (right != n) printf("  %s: %d of %d holes followed\n", COURSES[i].id, right, n);
    Point away = {COURSES[i].north / 1e6 + 0.02, p.pos.lon};
    p.walk(away, 60);
    ok(p.board.finished == 1 && p.board.last.count == 36, "leaving saves the round", p.board.last.count);
  }
  printf("rounds: %d walked, %d followed on every hole\n", walked, followed);
  ok(walked > 30, "enough rounds walked", walked);
  ok(followed == walked, "every hole followed on every round", followed);
}

// Turning slope on and off, and what it says on a course we know well.
void slopePage() {
  Player p;
  Hole h[40];
  int rancho = findCourse("rancho-park-golf-course");
  readCourse(rancho, h);
  p.pos = h[0].tee;
  p.bottom();
  p.wait(5);
  p.quiet(9000);
  Watch &w = p.watch;
  auto turnTo = [&](Page page) {
    bool seen = false;
    for (int i = 0; i < 20 && w.page != page; i++) { p.bottom(); seen |= w.page == PLAYS_LIKE; p.quiet(100); }
    return seen;
  };
  ok(w.course == rancho && w.slopeKnown() && !w.slope, "slope starts off");
  ok(!turnTo(SLOPE) && w.page == SLOPE, "no PLAYS LIKE page until it is turned on");
  w.holdTop(p.now);
  ok(w.slope && w.page == PLAYS_LIKE && w.showing(p.now) == SLOPE_ON, "a hold turns slope on");
  ok(!p.board.kept, "and that hold marks or deletes nothing");
  p.quiet(2000);
  int real = w.yardsTo(true, w.hole.center), like = w.playsLikeYards();
  ok(like > 0 && abs(like - real) < 40, "plays-like yards are close to the real ones", like);
  p.quiet(20000);
  p.bottom();
  ok(w.page == CENTER, "the watch still opens on the real yards", w.page);
  p.quiet(100);
  p.bottom();
  ok(w.page == PLAYS_LIKE, "PLAYS LIKE is the next page", w.page);
  turnTo(SLOPE);
  w.holdTop(p.now);
  ok(!w.slope && w.showing(p.now) == SLOPE_OFF, "a hold turns it off again");
  p.quiet(2000);
  p.bottom();
  ok(!turnTo(SLOPE), "and the page is gone");
  int none = findCourse("san-clemente-municipal-golf-course");
  w.slope = true;
  w.chooseCourse(none, 1, p.now);
  ok(!w.slopeKnown() && w.playsLikeYards() == -1, "no slope without a good survey");
  w.page = SLOPE;
  w.slope = false;
  w.holdTop(p.now);
  ok(!w.slope, "and it can't be turned on there");
  Screen s;  // the words must fit on every slope screen
  s.draw(w, COURSES, p.now + 3000);
}

void golfButtons() {
  Player p;
  Hole h[40];
  int rancho = findCourse("rancho-park-golf-course");
  readCourse(rancho, h);
  p.signal = false;
  p.bottom();
  p.wait(3);
  p.top();
  ok(p.watch.showing(p.now) == NO_FIX && !p.board.kept, "no mark without GPS");
  p.signal = true;
  p.pos = {h[0].tee.lat, h[0].tee.lon - 0.0045};  // near the course, but at no tee
  p.wait(2);
  p.wait(8);
  p.pos = h[0].tee;
  p.wait(6);
  ok(p.watch.course == rancho && p.watch.hole.n == 1, "found after walking to the tee", p.watch.course);
  ok(p.watch.showing(p.now) == FOUND, "says which course");
  p.quiet(9000);
  ok(p.watch.yardsTo(true, p.watch.hole.center) == 383, "383 yards on the first tee", p.watch.yardsTo(true, p.watch.hole.center));
  p.top();
  p.quiet(2000);
  p.walk(h[0].line[1]);
  int drive = p.watch.lastShotYards();
  p.top();
  int shots, longest;
  p.watch.roundTotals(&shots, &longest);
  ok(shots == 2 && longest == drive && drive > 200, "longest shot", longest);
  p.quiet(2000);
  p.watch.holdTop(p.now);
  p.watch.roundTotals(&shots, &longest);
  ok(shots == 1 && longest == -1, "hold deletes the last one", shots);
  p.quiet(2000);
  p.triple();
  ok(!p.watch.golf && p.watch.showing(p.now) == EVERYDAY_MODE, "three presses: everyday mode");
  p.triple();
  p.watch.roundTotals(&shots, &longest);
  ok(p.watch.golf && shots == 1, "no false shots from three presses", shots);
  p.second();
  p.quiet(20000);
  p.watch.holdBottom(p.now);
  ok(p.watch.hole.n == 2 && p.watch.showing(p.now) == NEW_HOLE, "hold the bottom pusher: next hole", p.watch.hole.n);
  p.quiet(2000);
  for (int i = 0; i < 12; i++) p.bottom();
  ok(p.watch.page == CENTER, "twelve golf pages, then around again", p.watch.page);
  while (p.watch.page != ROUND) p.bottom();
  p.watch.holdTop(p.now);
  ok(p.board.finished == 1 && p.watch.showing(p.now) == ROUND_SAVED && !strcmp(p.board.last.course, "rancho-park-golf-course"), "round saved");
  p.quiet(2000);
  p.watch.holdTop(p.now);
  ok(p.board.finished == 1, "not saved twice");
  p.quiet(30000);
  ok(!p.watch.screenOn(p.now), "screen goes off");
}

void everyday() {
  Player p;
  Watch &w = p.watch;
  p.pos = {34.2, -119.0};  // no course here
  p.bottom();
  p.wait(3);
  ok(w.course < 0, "no course nearby");
  p.quiet(20000);
  p.bottom();
  p.wait(3);
  p.quiet(20000);
  p.triple();
  ok(!w.golf && !w.wantsGps(), "everyday mode, GPS off");
  w.setSteps(65530, p.now);
  w.setSteps(20, p.now);
  ok(w.stepsToday == 26, "steps, even when the sensor's count starts over", w.stepsToday);
  p.quiet(2000);
  p.bottom();
  ok(w.page == MY_CAR && w.carStatus(p.now) == NO_CAR, "car page");
  p.quiet(5000);
  ok(!w.wantsGps(), "no car: GPS stays off");
  w.holdTop(p.now);
  ok(w.wantsGps() && w.carStatus(p.now) == SAVING, "saving the car");
  p.second();
  ok(p.board.cars == 1 && w.showing(p.now) == CAR_SAVED && !w.wantsGps(), "car saved, GPS off again");
  p.quiet(60000);
  Point car = p.pos;
  p.pos = {car.lat + 0.002, car.lon};
  p.bottom();
  p.quiet(1000);
  ok(w.page == MY_CAR && !w.wantsGps(), "reopens the same page, GPS not yet on");
  p.quiet(1100);
  ok(w.wantsGps() && w.carStatus(p.now) == CAR_FINDING, "then looks for the car");
  p.second();
  ok(w.carStatus(p.now) == CAR_FOUND && abs(w.carYards() - 243) <= 1, "yards to the car", w.carYards());
  float angle = 999;
  ok(!w.carArrow(p.now, &angle), "no arrow standing still");
  p.walk({car.lat + 0.0015, car.lon});
  ok(w.carArrow(p.now, &angle) && fabs(fmod(angle + 540, 360) - 180) < 3, "arrow points ahead", angle);
  p.walk(car);
  ok(w.carStatus(p.now) == AT_CAR && !w.wantsGps(), "at the car, GPS off");
  p.quiet(125000 + 40000);
  p.bottom();
  ok(w.page == STEPS, "opens on steps after two minutes", w.page);
  p.bottom();
  p.bottom();
  ok(w.page == TIMER, "timer page", w.page);
  ok(!w.holdTop(p.now) && w.setting == MINUTES, "hold: set the timer");
  ok(w.holdTop(p.now), "hold again: counts fast");
  w.holdBottom(p.now);
  ok(w.timerSeconds(p.now) == 0, "hold the bottom pusher: zero", w.timerSeconds(p.now));
  for (int i = 0; i < 2; i++) p.top();
  p.bottom();
  for (int i = 0; i < 5; i++) p.top();
  ok(w.timerSeconds(p.now) == 125 && !w.golf, "2:05 set with quick presses, mode unchanged", w.timerSeconds(p.now));
  p.bottom();
  ok(w.setting == NOT_SETTING, "done setting");
  p.top();
  p.quiet(60000);
  ok(w.timerSeconds(p.now) == 65, "counts down", w.timerSeconds(p.now));
  p.top();
  ok(w.timerSeconds(p.now) == 65 && !w.timerPaused(), "screen off: the first press only wakes it");
  p.quiet(2000);
  p.top();
  ok(w.timerPaused() && w.timerSeconds(p.now) == 63, "paused", w.timerSeconds(p.now));
  p.quiet(10000);
  p.top();
  int before = p.board.buzzes;
  p.quiet(63000);
  ok(p.board.buzzes == before + 1 && w.showing(p.now) == TIME_UP, "buzzes when time is up");
  uint32_t set, rise;
  ok(nextSunset(1798300800, -28800, {34.05, -118.25}, &set, &rise) && set > rise, "sunset");
  w.setSteps(120, p.now);
  int today = w.stepsToday;
  p.quiet(24 * 3600 * 1000);
  w.setSteps(120, p.now);
  ok(today == 126 && w.stepsToday == 0, "steps start over at midnight", w.stepsToday);
}

// Bad text from the GPS must never be believed.
void badGps() {
  GpsReader r;
  auto feed = [&](const char *s) { bool any = false; for (; *s; s++) any |= r.feed(*s); return any; };
  ok(feed("$GPRMC,123519,A,4807.038,N,01131.000,E,022.4,084.4,230394,003.1,W*6A\r\n") && r.fix.valid, "a known good line");
  ok(fabs(r.fix.pos.lat - 48.1173) < 1e-5 && fabs(r.fix.pos.lon - 11.516667) < 1e-5, "its position", r.fix.pos.lat);
  ok(!feed("$GPRMC,123519,A,4907.038,N,01131.000,E,022.4,084.4,230394,003.1,W*6A\r\n"), "one wrong digit is refused");
  ok(!feed("$GPRMC,1235\r\n\r\n$*00\r\n$GP*17\r\n"), "cut-off lines are refused");
  srand(5);
  for (int i = 0; i < 300000; i++) r.feed(char(rand() % 128));
  ok(true, "");
}

// The antenna test reads these lines, so their layout must not change by accident.
char signalText[2000];
void signalStrength() {
  GpsReader r;
  auto feed = [&](const char *body) {
    uint8_t sum = 0;
    for (const char *p = body; *p; p++) sum ^= uint8_t(*p);
    char line[200];
    sprintf(line, "$%s*%02X\r\n", body, sum);
    for (char *p = line; *p; p++) r.feed(*p);
  };
  auto written = [&]() {
    signalText[0] = 0;
    r.writeSignal([](const char *text) { strcat(signalText, text); });
    return signalText;
  };
  feed("GPGSV,2,1,05,05,67,120,41,12,30,045,28,17,08,200,,24,55,310,39");
  feed("GPGSV,2,2,05,30,12,090,19");
  feed("BDGSV,1,1,01,05,44,100,33,1");  // newer chips add one number at the end
  feed("GNGGA,235947.000,,,,,1,07,,,,,,,");
  feed("GNRMC,160000.000,A,3402.0000,N,11825.0000,W,0.0,,271226,,,A");
  ok(!strcmp(written(), "SIGNAL,1798387200,1,7,GP05:67:41,GP12:30:28,GP17:8:0,GP24:55:39,GP30:12:19,BD05:44:33\r\n"), "signal line");
  ok(!strcmp(written(), "SIGNAL,1798387200,1,7\r\n"), "old readings are not sent twice");
  feed("GPGSV,1,1,01,05,67,120,41");
  feed("GPGSV,1,1,01,05,67,120,44");
  ok(strstr(written(), "GP05:67:44") && !strstr(signalText, ":41"), "the newest reading wins");
  feed("GPGSV,1,1,01,999,200,120,41,-4,1,1,500");
  ok(!strstr(written(), "GP"), "impossible numbers are left out");
  srand(6);
  for (int i = 0; i < 20000; i++) {  // far more satellites than there is room for, and odd lengths
    char body[90];
    int length = sprintf(body, "GPGSV,9,9,99");
    for (int k = rand() % 20; k > 0; k--) length += sprintf(body + length, ",%d", rand() % 256);
    feed(body);
  }
  int found = 0;
  for (char *p = written(); (p = strstr(p, ",GP")); p++) found++;
  ok(found > 0 && found <= MAX_SATELLITES, "never more than there is room for", found);
}

void power() {
  ok(batteryPercent(3000) == 0 && batteryPercent(3400) == 0 && batteryPercent(4200) == 100, "empty and full");
  bool up = true;
  for (int mv = 3300; mv < 4300; mv++) up &= batteryPercent(mv) <= batteryPercent(mv + 1);
  ok(up, "more volts never means less battery");

  Player p;
  Watch &w = p.watch;
  p.triple();
  p.quiet(20000);
  w.setPower(55, false, false, p.now);
  ok(w.battery == 55 && !w.screenOn(p.now) && !p.board.buzzes, "first reading, no warning");
  w.setPower(57, false, false, p.now);
  ok(w.battery == 55, "never goes up on the battery", w.battery);
  w.setPower(20, false, false, p.now);
  ok(w.showing(p.now) == LOW_BATTERY && p.board.buzzes == 1, "warns at 20%");
  p.quiet(20000);
  w.setPower(15, false, false, p.now);
  ok(!w.screenOn(p.now) && p.board.buzzes == 1, "only once");
  w.setPower(9, false, false, p.now);
  ok(w.showing(p.now) == LOW_BATTERY && p.board.buzzes == 2, "and again at 10%");
  p.quiet(20000);
  w.setPower(12, true, true, p.now);
  ok(w.page == BATTERY && w.screenOn(p.now) && w.charging && p.board.buzzes == 2, "plugged in: shows the battery");
  w.setPower(100, true, true, p.now);
  ok(w.battery == 99, "not full until the charger says so", w.battery);
  w.setPower(100, true, false, p.now);
  ok(w.battery == 100, "full", w.battery);
  w.setPower(19, false, false, p.now);
  ok(p.board.buzzes == 3, "warns again after a charge");

  Player g;  // golf mode at home: the GPS rests after 15 minutes, and any press wakes it
  g.pos = {34.2, -119.0};
  g.bottom();
  g.wait(14 * 60);
  ok(g.watch.wantsGps(), "GPS on for 14 minutes");
  g.wait(120);
  ok(!g.watch.wantsGps() && !g.watch.gps.valid && g.watch.utc(g.now), "then it rests, and keeps the time");
  Hole h[40];
  int rancho = findCourse("rancho-park-golf-course");
  readCourse(rancho, h);
  g.pos = h[0].tee;
  g.wait(30);
  ok(g.watch.course < 0, "resting: does not look for a course");
  g.bottom();
  g.wait(5);
  ok(g.watch.wantsGps() && g.watch.course == rancho, "a press wakes it and finds the course", g.watch.course);
  g.wait(3600);
  ok(g.watch.wantsGps(), "never rests on a course");

  Player s;  // marking shots away from a course
  s.pos = {34.2, -119.0};
  s.bottom();
  s.wait(3);
  s.top();
  s.wait(3600);
  ok(s.watch.wantsGps() && s.watch.lastShotYards() == 0, "never rests during a round");
}

int main(int count, char **args) {
  const char *only = count > 2 ? args[2] : "all";
  auto run = [&](const char *name) { return !strcmp(only, "all") || !strcmp(only, name); };
  if (run("screens") && count > 1) screens(args[1]);
  if (run("finder")) finder();
  if (run("rounds")) rounds();
  if (run("zones")) zones();
  if (!strcmp(only, "export")) { exportRounds(); return 0; }
  if (run("buttons")) { golfButtons(); slopePage(); everyday(); badGps(); signalStrength(); power(); }
  printf("%d passed, %d failed\n", passed, failed);
  return failed > 0;
}
