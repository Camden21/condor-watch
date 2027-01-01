// core.h - the watch's rules: course finder, yards, shots, rounds and everyday mode.
// Nothing here touches the board, so it can also run in a test on a computer.
// The rules match round.js and app.js in the simulator.
#pragma once
#include <stdint.h>

struct Point { double lat, lon; };

struct CourseInfo {
  const char *id;
  const char *shortName;             // one or two lines, split by \n
  int32_t south, west, north, east;  // millionths of a degree
  uint32_t offset;                   // where its holes start in COURSE_DATA
  uint8_t holes;
};

// The ground's height around one course, for the slope. The same rules as groundFeet and standingFeet in geo.js.
const uint32_t NO_GROUND = 0xFFFFFFFF;  // no good survey of this course
const int MAX_GROUND = 15360, MAX_HOLES = 40;
class Ground {
 public:
  void open(const uint8_t *data, int holes);  // unpacks one course's heights, made by make_data.py
  void close() { known = false; }
  bool known = false;
  bool at(Point p, double *feet) const;       // false off the edge of the map
  // How far the green of hole number k is above you, in feet. False when it isn't known. course: where its holes start.
  bool feetUp(Point p, int k, const uint8_t *course, double *feet) const;
 private:
  double south, west, northStep, eastStep;
  int low, unit, cols, rows, holes;
  int16_t greens[MAX_HOLES], tees[MAX_HOLES];
  uint8_t heights[MAX_GROUND];
};

const int MAX_LINE = 24;
struct Hole {
  uint8_t n, par;
  bool hasTee, hasGreen, hasEdges;
  Point tee, center, front, back;
  Point line[MAX_LINE];
  int lineCount;
};

struct Shot { int32_t lat, lon; uint32_t at; uint8_t hole; };
const int MAX_SHOTS = 200;
struct Round {
  char course[64];
  uint32_t startedAt, endedAt;  // seconds since 1970, UTC
  uint16_t count;
  Shot shots[MAX_SHOTS];
};

struct Bend { bool ahead; float yards, turn; };

double yardsBetween(Point a, Point b);
Bend nextBend(Point pos, const Point *path, int count);
// Seconds since 1970, UTC. False when there is no sunset (far north or south).
bool nextSunset(uint32_t now, int32_t zoneSeconds, Point pos, uint32_t *sunset, uint32_t *sunrise);
int32_t zoneSeconds(uint32_t utc, Point pos);  // US time zones

// Reads one hole and returns where the next one starts.
const uint8_t *readHole(const uint8_t *data, Hole *hole);

// What a round adds up to. longest is -1 until two shots are on the same hole.
void addUp(const Round &round, int *shots, int *longest);
// The round as text, a line at a time, for the website's Round Replay (roundsFromWatch in round.js).
void writeOut(const Round &round, void (*line)(const char *text));

// course: the way you are moving, 0 is north. Only true while moving is true.
struct GpsFix { bool valid; int sats; Point pos; uint32_t utc; bool moving; float course; };

int batteryPercent(int millivolts);  // an estimate, from the battery's voltage
float moonPhase(uint32_t utc);  // 0 new, 0.5 full, 1 new again

// How strongly one satellite is heard. system is the two letters the GPS chip uses: GP is GPS,
// GL is GLONASS, BD or GB is BeiDou. strength is C/N0 in dB-Hz, and 0 means not heard.
struct Satellite { char system[3]; uint8_t id, elevation, strength; };
const int MAX_SATELLITES = 40;

// Reads the text a GPS chip sends, one character at a time.
class GpsReader {
 public:
  bool feed(char c);  // true when a new position, or the loss of one, has arrived
  GpsFix fix = {};
  // One line of signal strengths, about once a second, for antenna-test/gps_log.py. Call it when feed is true.
  void writeSignal(void (*write)(const char *text));
 private:
  Satellite satellites[MAX_SATELLITES];  // heard since the last writeSignal
  int satelliteCount = 0;
  void keepSatellite(const char *system, const char *id, const char *elevation, const char *strength);
  char line[100];
  int length = 0;
  bool readLine();
};

enum Page { CENTER, FRONT_BACK, BEND, LAST_SHOT, HOLE, PACE, ROUND, SUNSET, SUN_TIMES, GPS, STEPS, MY_CAR, TIMER, MOON, BATTERY, PLAYS_LIKE, SLOPE };
enum Notice { NONE, MARKED, DELETED, NO_SHOTS, NO_FIX, NEW_HOLE, FOUND, FINDING, NO_COURSE, GO_TO_TEE, ROUND_SAVED, FULL,
  GOLF_MODE, EVERYDAY_MODE, CAR_SAVED, TIME_UP, LOW_BATTERY, SLOPE_ON, SLOPE_OFF };
enum Setting { NOT_SETTING, MINUTES, SECONDS };
enum CarStatus { NO_CAR, SAVING, CAR_FINDING, CAR_FOUND, AT_CAR };

// What the board does for the rules.
class Board {
 public:
  virtual void buzz(int ms) = 0;
  virtual void keepRound(const Round &round) = 0;    // after every shot, in case the battery dies
  virtual void finishRound(const Round &round) = 0;  // moves it to the saved rounds
  virtual void keepCar(Point car) = 0;
};

class Watch {
 public:
  // groundAt and groundData are the ground heights, if the board carries any.
  Watch(Board &board, const CourseInfo *courses, int count, const uint8_t *data, const uint32_t *groundAt = nullptr, const uint8_t *groundData = nullptr)
    : board(board), courses(courses), courseCount(count), courseData(data), groundAt(groundAt), groundData(groundData) {}

  // Call these. now is milliseconds since the watch started.
  void setFix(const GpsFix &fix, uint32_t now);
  void tick(uint32_t now);
  // The two pushers. The crown only sets the hands: nothing on the board can feel it.
  void pressBottom(uint32_t now);  // next page
  void holdBottom(uint32_t now);   // next hole
  void pressTop(uint32_t now);     // mark a shot
  // Deletes the last shot, finishes the round, or turns slope on and off. True while setting the timer:
  // then call countUp every tenth of a second until it is let go.
  bool holdTop(uint32_t now);
  void countUp(uint32_t now);
  void setSteps(uint16_t counter, uint32_t now);  // the sensor's own count, which never resets
  void setCar(Point p) { car = p; hasCar = true; }  // the one saved before the power went off
  void setPower(int percent, bool usb, bool charging, uint32_t now);
  void chooseCourse(int i, int holeNumber, uint32_t now);

  bool screenOn(uint32_t now) const { return int32_t(shownUntil - now) > 0; }
  Notice showing(uint32_t now) const;

  // What the screen reads.
  bool golf = true;                // or everyday mode
  bool wantsGps() const { return (golf && !resting) || carJob != IDLE; }
  int battery = -1;                // percent, or -1 before the first reading
  bool onUsb = false, charging = false;
  uint32_t utc(uint32_t now) const { return gps.utc ? gps.utc + (now - fixAt) / 1000 : 0; }
  GpsFix gps = {};
  Page page = CENTER;
  int course = -1;                 // -1: none
  Hole hole = {};
  bool moreCourses() const { return foundCount > 1; }
  int yardsTo(bool known, Point p) const;  // -1 when it can't tell
  int lastShotYards() const;
  // Slope starts off every time, because golf's rules don't allow it in a round unless a local rule does.
  bool slope = false;
  bool slopeKnown() const { return course >= 0 && ground.known; }
  int playsLikeYards() const;      // a yard more for every 3 feet up, a yard less for every 3 feet down
  Bend bend() const;
  bool pace(uint32_t now, float *minutes, uint32_t *finish) const;
  bool roundTotals(int *shots, int *longest) const;
  int stepsToday = 0;
  Setting setting = NOT_SETTING;
  int timerSeconds(uint32_t now) const;
  bool timerPaused() const { return timer.left >= 0; }
  bool timerBlink(uint32_t now) const { return now - changedAt > 400 && now / 400 % 2; }
  CarStatus carStatus(uint32_t now) const;
  int carYards() const;
  bool carArrow(uint32_t now, float *angle) const;  // only while you walk: there is no compass

 private:
  struct Found { int course; uint8_t hole; double yards; };
  Board &board;
  const CourseInfo *courses;
  int courseCount;
  const uint8_t *courseData;
  const uint32_t *groundAt;
  const uint8_t *groundData;
  Ground ground;

  uint32_t shownUntil = 0, noticeUntil = 0, lookAt = 0;
  Notice notice = NONE;
  bool looking = true, quiet = false, reachedGreen = false, inRound = false;
  static const int MAX_FOUND = 4;
  Found found[MAX_FOUND];
  int foundCount = 0, foundNow = 0;
  Round round = {};
  enum CarJob { IDLE, SAVE, FIND } carJob = IDLE;
  struct Timer { int total = 300, left = -1; bool running = false; uint32_t endsAt = 0; } timer;
  uint32_t sentUtc = 0, fixAt = 0, pageSince = 0, changedAt = 0, carSeenAt = 0, movedAt = 0;
  bool hasCar = false, atCar = false, hasMoved = false, freshFix = false;
  Point car = {0, 0};
  float heading = 0;
  uint32_t presses[2] = {0, 0};    // the last two presses of the top pusher, for the triple press
  int pressCount = 0, countBefore = 0;
  bool roundBefore = false;
  Timer timerBefore;
  bool stepsStarted = false;
  uint16_t lastCounter = 0;
  uint32_t stepDay = 0;

  bool pageIs(Page p, uint32_t now) const { return page == p && screenOn(now); }
  bool settingTimer(uint32_t now);
  Page wakePage(uint32_t now) const;
  Page nextPage() const;
  void changeMode(uint32_t now);
  void markShot(uint32_t now);
  void runTimer(uint32_t now);
  void runCar(uint32_t now);
  void woken(uint32_t now);
  bool resting = false;            // golf mode with nothing to do, so the GPS is off
  uint32_t pressedAt = 0;
  int warnedAt = 100;              // the lowest battery warning given since it was charged
  int holesDone = 0;
  uint32_t startedAt = 0;          // of the course, for the pace
  int lastShots = -1, lastLongest = -1;

  void show(Page page, uint32_t now, Notice notice = NONE);
  void look(uint32_t now);
  void useFound(int i, uint32_t now);
  bool loadHole(int number);       // false when the course has no such hole
  int nextHole() const;
  int holePlace() const;           // where this hole is in the course's list, from 0
  bool nearCourse(int i, double yards) const;
  Point holeEnd() const;
  bool endRound();
};
