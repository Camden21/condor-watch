// app.js - simulator only: state, the two pushers, fake GPS, and the page.

const $ = (id) => document.getElementById(id);

// How long the screen stays on after the last press. Every press starts it again.
const SHOW_GOLF_MS = 8000;
const SHOW_EVERYDAY_MS = 15000;
const SHOW_CAR_MS = 30000;     // while GPS is finding or saving your car
const REMEMBER_MS = 120000;    // everyday mode reopens the same page within this
const GPS_START_MS = 3000;     // pretend time to a first fix; about 30 seconds on a real watch
const CAR_PAUSE_MS = 2000;     // stay on the car page this long to start GPS, so passing by doesn't
const CAR_GPS_REST_MS = 120000; // GPS stops this long after you last looked
const AT_CAR_YARDS = 10;
const NOTICE_MS = 1500;        // "MARKED" and new hole messages
const HOLD_MS = 1000;          // hold a button this long for its second job
const TRIPLE_MS = 1500;        // three presses of the top pusher within this change the mode
const WALKING_MS = 10000;      // the car arrow shows this long after you last moved
const STEPS_PER_YARD = 1.2;
const TIMER_START = 300;       // seconds, until you set your own
const FAST_MS = 100;           // holding the top pusher while setting counts this fast
const BLINK_MS = 400;
const FOUND_MS = 6000;         // how long the course it found stays up
const LOOK_AGAIN_MS = 5000;    // between looks for a tee, once you are at a course
const WALK_YARDS = 20;         // per press, along the hole line
const NEXT_TEE_YARDS = 30;     // auto-advance this close to the next tee...
const AT_GREEN_YARDS = 40;     // ...but only after being this close to the green
const HAND_SPEED = 150;        // degrees per second
const MM_PER_INCH = 25.4;

const display = new GFX(LCD_WIDTH, LCD_HEIGHT);

const state = {
  lat: 34.05, lon: -118.25,
  mode: 'golf',          // or 'everyday'
  marks: [],             // this round's shots: [{ hole, lat, lon, at }], newest last
  round: null,           // { id, name, startedAt, holes }: holes finished, for the pace
  lastRound: null,       // the summary of the round you just finished
  finding: null,         // { readyAt, quiet, busy } while it looks for the course you are at
  found: null,           // { list, i }: the courses it found, and the one in use
  battery: 80, onUsb: false, warnedAt: 100, // percent, and the lowest warning given since it was charged
  steps: 0, stepsDay: null,
  // total: what it is set to. left: seconds left while paused. setting: 'min', 'sec' or null
  timer: { total: TIMER_START, left: null, endsAt: null, setting: null },
  car: null,             // { lat, lon } once saved
  carGps: null,          // { job: 'save' or 'find', readyAt, seenAt } while everyday mode uses GPS
  atCar: false,          // found it, so GPS is off again
  pageSince: 0,          // when this page came up
  heading: null,         // { degrees, at }: which way you last moved, and when
  page: 0,
  shownUntil: 0,         // the window shows yards until then, otherwise the date
  notice: null,          // { draw, until }: a short message before the page
  clock: null,           // { utcMs, startedAt } while the time is overridden
  course: null,          // course data from get_course.py
  holeNumber: 1,
  reachedGreen: false,   // been to the current green, so the next tee counts
  hands: null,           // current { hour, minute } angles
};

// ------------------------------------------------------------------- time

function nowUtc() {
  if (!state.clock) return Date.now();
  return state.clock.utcMs + (Date.now() - state.clock.startedAt);
}

function offsetMinutes(utcMs) {
  if ($('tzAuto').checked) return -new Date(utcMs).getTimezoneOffset();
  return ($('tzOffset').valueAsNumber || 0) * 60;
}

// A Date whose getUTC...() methods return local watch time.
function localDate(utcMs) {
  return new Date(utcMs + offsetMinutes(utcMs) * 60000);
}

function hourMinute(utcMs) {
  if (utcMs === null) return null;
  const local = localDate(utcMs);
  return { hour: local.getUTCHours(), minute: local.getUTCMinutes() };
}

function applyTimeOverride() {
  const m = /^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec($('timeInput').value);
  if (!m) return;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const utcMs = $('tzAuto').checked
    ? new Date(y, mo - 1, d, h, mi).getTime()
    : Date.UTC(y, mo - 1, d, h, mi) - offsetMinutes(0) * 60000;
  state.clock = { utcMs, startedAt: Date.now() };
  update();
}

function fillTimeInput() {
  $('timeInput').value = localDate(nowUtc()).toISOString().slice(0, 16);
}

// ------------------------------------------------------------------ course

function findHole(number) {
  return state.course ? state.course.holes.find((h) => h.n === number) : null;
}

function yardsTo(point) {
  return haversineYards(state.lat, state.lon, point[0], point[1]);
}

// How far the green is above you, in feet. Below you is negative. Null if not known.
function greenFeetUp(hole) {
  const ground = state.course && state.course.ground;
  const green = ground && hole && ground.greens[hole.n];
  const here = green === undefined || !ground ? null : standingFeet(state.course, state.lat, state.lon);
  return here === null ? null : green - here;
}

function setHole(number) {
  state.holeNumber = number;
  state.reachedGreen = false;
  $('hole').value = number;
}

function nextHoleNumber() {
  if (!state.course) return state.holeNumber;
  const numbers = state.course.holes.map((h) => h.n);
  return numbers[(numbers.indexOf(state.holeNumber) + 1) % numbers.length];
}

function holeEnd(hole) {
  return hole.green ? hole.green.c : hole.line[hole.line.length - 1];
}

// Silent: the window stays on the date.
function checkAutoAdvance() {
  const hole = findHole(state.holeNumber);
  if (!hole || state.mode !== 'golf' || $('fix').value !== 'fix') return;
  if (yardsTo(holeEnd(hole)) <= AT_GREEN_YARDS) state.reachedGreen = true;
  const next = findHole(nextHoleNumber());
  if (state.reachedGreen && next.n > hole.n && next.tee && yardsTo(next.tee) <= NEXT_TEE_YARDS) {
    finishHole();
    setHole(next.n);
  }
}

function finishHole() {
  if (state.round) state.round.holes++;
}

// Moving also sets which way you are heading, and counts steps.
function walkTo(lat, lon) {
  const from = [state.lat, state.lon];
  const yards = haversineYards(...from, lat, lon);
  if (yards < 0.5) return;
  state.heading = { degrees: bearing(from, [lat, lon]), at: Date.now() };
  countSteps(Math.round(yards * STEPS_PER_YARD));
  moveTo(lat, lon);
}

// Steps start again at midnight.
function countSteps(steps) {
  const day = localDate(nowUtc()).getUTCDate();
  if (day !== state.stepsDay) state.steps = 0;
  state.stepsDay = day;
  state.steps += steps;
}

function moveTo(lat, lon) {
  state.lat = lat;
  state.lon = lon;
  $('lat').value = lat.toFixed(6);
  $('lon').value = lon.toFixed(6);
}

function goToTee(number) {
  const hole = findHole(number);
  if (hole && hole.tee) moveTo(hole.tee[0], hole.tee[1]);
  update();
}

function fillCourseList() {
  $('course').replaceChildren(new Option('None (trail mode)', ''), ...courseOptions());
}

// Starts a round where you stand. Shots from an unfinished one are saved first.
function startCourse(course, id, holeNumber) {
  finishRound();
  state.course = course;
  state.page = 0;
  state.finding = state.found = state.lastRound = null;
  state.round = course && newRound(id);
  const numbers = course ? course.holes.map((h) => h.n) : [];
  $('hole').replaceChildren(...numbers.map((n) => new Option(n, n)));
  setHole(course ? holeNumber || numbers[0] : 1);
}

// Choosing a course from the menu also moves you to its first tee.
function selectCourse(course, id = $('course').value) {
  startCourse(course, id);
  goToTee(state.holeNumber);
}

// ----------------------------------------------------------- course finder

const here = () => [state.lat, state.lon];
const atCourse = () => state.course && yardsOutside(here(), boxOf(state.course)) <= NEAR_COURSE_YARDS;

function lookForCourse() {
  startCourse(null);
  $('course').value = '';
  state.finding = { readyAt: Date.now() + GPS_START_MS, quiet: false, busy: false };
}

function runCourseFinder() {
  const job = state.finding;
  if (!job || job.busy || state.mode !== 'golf' || $('fix').value !== 'fix' || Date.now() < job.readyAt) return;
  job.busy = true;
  findCourse(here(), courseList, loadCourse).then(({ near, found }) => {
    if (state.finding !== job) return; // a course was chosen meanwhile
    job.busy = false;
    if (found.length) { useFound(found, 0); return; }
    if (!near) state.finding = null;
    else job.readyAt = Date.now() + LOOK_AGAIN_MS; // in the car park, say: keep looking
    if (!job.quiet) show(0, near ? drawGoToTee : drawNoCourse);
    job.quiet = true;
  });
}

function useFound(list, i) {
  const { id, course, hole } = list[i];
  startCourse(course, id, hole);
  state.found = { list, i };
  $('course').value = id;
  show(0, drawFound(shortName(course.name), hole, list.length > 1));
  state.notice.until = Date.now() + FOUND_MS;
  state.shownUntil = state.notice.until + SHOW_GOLF_MS;
}

const showingFound = () => state.found && isShowing() && state.notice && Date.now() < state.notice.until;

// ------------------------------------------------------------ round replay

const newRound = (id) => ({ id, name: state.course.name, startedAt: nowUtc(), holes: 0 });

// Saves the round if it has any shots. True if it did.
function finishRound() {
  const { round, marks } = state;
  state.marks = [];
  state.round = null;
  if (!round || !marks.length) return false;
  saveRound({ id: round.id, name: round.name, startedAt: round.startedAt, endedAt: nowUtc(), shots: marks });
  state.lastRound = roundSummary(marks);
  return true;
}

// Leaving the course ends the round, in case you forget to.
function checkLeftCourse() {
  if (state.mode !== 'golf' || $('fix').value !== 'fix' || !state.round || !state.marks.length || atCourse()) return;
  if (finishRound()) show(state.page, drawRoundSaved);
}

async function loadCourseFile(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!data.name || !Array.isArray(data.holes) || !data.holes.length) throw new Error();
    const id = 'file ' + file.name;
    gotCourse(id, data);
    $('course').append(new Option(data.name, id));
    $('course').value = id;
    selectCourse(data, id);
  } catch (e) {
    alert(file.name + ' is not a course file made by get_course.py.');
  }
}

// ------------------------------------------------------ data for screens.js

function buildData() {
  const now = nowUtc();
  const local = localDate(now);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  const sun = nextSunset(now, midnight, state.lat, state.lon);
  const fix = $('fix').value;
  const hole = findHole(state.holeNumber);
  const green = (hole && hole.green) || {};
  const feetUp = greenFeetUp(hole);
  const yards = (point) => (fix === 'fix' && point ? Math.round(yardsTo(point)) : -1);
  return {
    day: local.getUTCDate(),
    fix,
    sats: $('sats').valueAsNumber || 0,
    lat: state.lat,
    lon: state.lon,
    minutesToSunset: sun ? Math.floor((sun.sunset - now) / 60000) : -1,
    sunset: sun ? hourMinute(sun.sunset) : null,
    sunrise: sun ? hourMinute(sun.sunrise) : null,
    hole: state.holeNumber,
    par: (hole && hole.par) || -1,
    frontYards: yards(green.f),
    centerYards: yards(green.c),
    backYards: yards(green.b),
    playsLikeYards: fix === 'fix' && green.c && feetUp !== null ? playsLike(yardsTo(green.c), feetUp) : -1,
    lastShotYards: yards(state.marks.length && [state.marks.at(-1).lat, state.marks.at(-1).lon]),
    bend: hole && hole.line.length > 2 ? nextBend([state.lat, state.lon], [...hole.line.slice(0, -1), holeEnd(hole)]) : null,
    pace: paceSoFar(now),
    round: state.marks.length ? roundSummary(state.marks) : state.lastRound,
    steps: state.steps,
    battery: state.battery,
    onUsb: state.onUsb,
    timer: { seconds: timerSeconds(), setting: state.timer.setting, paused: state.timer.left !== null,
      blink: Date.now() - state.timer.changedAt > BLINK_MS && Math.floor(Date.now() / BLINK_MS) % 2 === 1 },
    moon: moonPhase(now),
    car: carFrom(yards),
  };
}

function paceSoFar(now) {
  if (!state.course || !state.round || !state.round.holes) return null;
  const minutes = (now - state.round.startedAt) / 60000 / state.round.holes;
  return { minutes, finish: hourMinute(state.round.startedAt + minutes * state.course.holes.length * 60000) };
}

function timerSeconds() {
  const { total, left, endsAt } = state.timer;
  return endsAt ? Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)) : left ?? total;
}

// The arrow is where the car is compared with the way you are walking.
function carFrom(yards) {
  if (!state.car) return null;
  const { lat, lon } = state.car;
  const walking = state.heading && Date.now() - state.heading.at < WALKING_MS;
  const status = state.atCar ? 'here' : state.carGps && Date.now() >= state.carGps.readyAt ? 'found' : 'finding';
  return { status, yards: yards([lat, lon]),
    arrow: walking && yards([lat, lon]) > AT_CAR_YARDS ? bearing([state.lat, state.lon], [lat, lon]) - state.heading.degrees : null };
}

// ----------------------------------------------------------- the pushers

const slopeOn = () => Boolean($('slope').checked && state.course && state.course.ground);
const pages = () => (state.mode === 'everyday' ? EVERYDAY_PAGES : !state.course ? TRAIL_PAGES : slopeOn() ? SLOPE_PAGES : GOLF_PAGES);
const pageIs = (name) => isShowing() && pages()[state.page].name === name;
const isShowing = () => Date.now() < state.shownUntil;

const showTime = () => (state.mode === 'golf' ? SHOW_GOLF_MS
  : pages()[state.page].name === 'MY CAR' && state.car ? SHOW_CAR_MS : SHOW_EVERYDAY_MS);

function show(page, notice = null) {
  if (page !== state.page || !isShowing()) {
    state.pageSince = Date.now();
    state.atCar = false;
  }
  state.page = page;
  state.notice = notice && { draw: notice, until: Date.now() + NOTICE_MS };
  state.shownUntil = Date.now() + showTime() + (notice ? NOTICE_MS : 0);
  update();
}

// The page a press brings up when the screen is off. Golf always opens on the
// yards. Everyday mode goes back to where you were, for a couple of minutes.
const wakePage = () => (state.mode === 'everyday' && Date.now() - state.shownUntil < REMEMBER_MS ? state.page : 0);

// The first press wakes the screen. More presses step through the pages.
function pressBottom() {
  if (settingTimer()) { // minutes, then seconds, then done
    state.timer.setting = state.timer.setting === 'min' ? 'sec' : null;
    show(state.page);
    return;
  }
  if (showingFound()) { // the other course here, or on to the yards
    const { list, i } = state.found;
    if (list.length > 1) useFound(list, (i + 1) % list.length);
    else show(0);
    return;
  }
  show(isShowing() ? (state.page + 1) % pages().length : wakePage());
}

// Everyday mode keeps GPS off, apart from two short jobs: saving where the car
// is, and leading you back while you are using the car page.
function runCarGps() {
  const now = Date.now();
  const onCarPage = state.mode === 'everyday' && pageIs('MY CAR');
  if (state.mode === 'golf' && state.carGps && state.carGps.job === 'find') state.carGps = null;
  const gps = state.carGps;
  if (!gps) {
    if (onCarPage && state.car && !state.atCar && now - state.pageSince >= CAR_PAUSE_MS) {
      state.carGps = { job: 'find', readyAt: now + GPS_START_MS, seenAt: now };
    }
    return;
  }
  if (gps.job === 'save') {
    if (now < gps.readyAt) return;
    const fixed = $('fix').value === 'fix';
    if (fixed) state.car = { lat: state.lat, lon: state.lon };
    state.carGps = null;
    // The real watch buzzes too. Don't take over the screen if you have moved on.
    state.atCar = fixed; // first, or the page would start GPS again
    if (onCarPage) show(state.page, fixed ? drawCarSaved : drawNoFix);
    return;
  }
  if (onCarPage) gps.seenAt = now;
  if ((isShowing() && !onCarPage) || now - gps.seenAt > CAR_GPS_REST_MS) {
    state.carGps = null;
  } else if (now >= gps.readyAt && $('fix').value === 'fix' && yardsTo([state.car.lat, state.car.lon]) <= AT_CAR_YARDS) {
    state.carGps = null;
    state.atCar = true;
  }
}

function gpsUse() {
  if (state.mode === 'golf') return 'on, for yards and shots';
  if (!state.carGps) return 'off';
  return state.carGps.job === 'save' ? 'on, saving your spot' : 'on, finding your car';
}

function holdBottom() {
  if (settingTimer()) { // back to zero
    state.timer.total = state.timer.setting === 'min' ? state.timer.total % 60 : state.timer.total - state.timer.total % 60;
    show(state.page);
    return;
  }
  if (!state.course || state.mode !== 'golf') { pressBottom(); return; }
  finishHole();
  setHole(nextHoleNumber());
  show(0, drawHole);
}

// The top pusher acts at once. If two more presses follow quickly, it takes that
// back and changes the mode instead, so changing mode never leaves a false shot.
let presses = [];
let beforePresses = null;
function pressTop() {
  if (settingTimer()) { countUp(); return; } // so quick presses here never change the mode
  const now = Date.now();
  presses = presses.filter((t) => now - t < TRIPLE_MS);
  if (!presses.length) beforePresses = { marks: [...state.marks], timer: { ...state.timer } };
  presses.push(now);
  if (presses.length === 3) {
    presses = [];
    state.marks = beforePresses.marks;
    state.timer = beforePresses.timer;
    changeMode();
  } else if (state.mode === 'golf') {
    markShot();
  } else if (pageIs('TIMER')) {
    startOrPause();
  } else {
    show(isShowing() ? state.page : wakePage());
  }
}

function changeMode() {
  state.mode = state.mode === 'golf' ? 'everyday' : 'golf';
  if (state.mode === 'golf' && !state.finding && !atCourse()) lookForCourse();
  show(0, state.mode === 'golf' ? drawGolfMode : drawEverydayMode);
}

const shotPage = () => pages().findIndex((p) => p.name === 'LAST SHOT');

function markShot() {
  if ($('fix').value !== 'fix') { show(shotPage(), drawNoFix); return; }
  if (state.course && !state.round) state.round = newRound($('course').value); // the first shot after finishing one
  state.marks.push({ hole: state.holeNumber, lat: state.lat, lon: state.lon, at: nowUtc() });
  show(shotPage(), drawMarked);
}

function holdTop() {
  if (settingTimer()) return countUp; // again and again until you let go
  presses = [];
  if (state.mode === 'golf' && pageIs('ROUND')) {
    show(state.page, finishRound() ? drawRoundSaved : drawNothingToDelete);
  } else if (state.mode === 'golf') {
    show(shotPage(), state.marks.pop() ? drawMarkDeleted : drawNothingToDelete);
  } else if (pageIs('MY CAR')) {
    state.carGps = { job: 'save', readyAt: Date.now() + GPS_START_MS, seenAt: Date.now() };
    show(state.page);
  } else if (pageIs('TIMER')) {
    const { total, left, endsAt } = state.timer;
    const used = endsAt || left !== null; // then holding puts it back to the start; otherwise it sets the time
    state.timer = { total, left: null, endsAt: null, setting: used ? null : 'min' };
    show(state.page);
  }
}

// ----------------------------------------------------------------- battery

// Warns once at 20% and once at 10%, until it is charged again. Plugging it in shows the battery page.
function setBattery(percent, onUsb) {
  const pluggedIn = onUsb && !state.onUsb;
  Object.assign(state, { battery: percent, onUsb });
  if (onUsb) state.warnedAt = 100;
  const level = percent <= 10 ? 10 : percent <= 20 ? 20 : 100;
  if (pluggedIn && !settingTimer()) show(pages().findIndex((p) => p.name === 'BATTERY'));
  else if (!onUsb && level < state.warnedAt) {
    state.warnedAt = level; // the watch buzzes too
    show(isShowing() ? state.page : wakePage(), drawLowBattery);
  } else update();
}
for (const id of ['battery', 'onUsb']) {
  $(id).addEventListener('input', () => setBattery($('battery').valueAsNumber, $('onUsb').checked));
}

// ------------------------------------------------------------------- timer
// Works like a Casio: set minutes, then seconds, and hold to count fast.

// Leaving the page, or the screen going off, keeps the time you set.
function settingTimer() {
  if (state.timer.setting && !(state.mode === 'everyday' && pageIs('TIMER'))) state.timer.setting = null;
  return Boolean(state.timer.setting);
}

function countUp() {
  const minutes = Math.floor(state.timer.total / 60), seconds = state.timer.total % 60;
  state.timer.total = state.timer.setting === 'min' ? (minutes + 1) % 100 * 60 + seconds : minutes * 60 + (seconds + 1) % 60;
  state.timer.changedAt = Date.now(); // don't blink while it is changing
  show(state.page);
}

function startOrPause() {
  const seconds = timerSeconds();
  if (state.timer.endsAt) Object.assign(state.timer, { left: seconds, endsAt: null });
  else if (seconds) Object.assign(state.timer, { left: null, endsAt: Date.now() + seconds * 1000 });
  else state.timer.setting = 'min'; // set to zero, so there is nothing to count
  show(state.page);
}

function checkTimer() {
  if (!state.timer.endsAt || Date.now() < state.timer.endsAt) return;
  state.timer.endsAt = null; // ready to run again from the time you set
  show(isShowing() ? state.page : wakePage(), drawTimeUp); // and the watch buzzes. The mode stays as it is
}

// A button with two jobs: a short press, and holding it for a second. If hold()
// returns a function, that repeats until the button is let go.
function twoJobs(press, hold) {
  let isDown = false;
  let holdTimer = 0;
  let repeat = 0;
  const cancel = () => { clearTimeout(holdTimer); clearInterval(repeat); isDown = false; };
  const down = () => {
    if (isDown) return;
    isDown = true;
    clearInterval(repeat);
    holdTimer = setTimeout(() => {
      isDown = false; // so the release does nothing
      const again = hold();
      if (again) repeat = setInterval(again, FAST_MS);
    }, HOLD_MS);
  };
  const up = () => {
    const short = isDown;
    cancel();
    if (short) press();
  };
  const bind = (el) => {
    el.addEventListener('pointerdown', (e) => { if (e.button === 0) down(); });
    el.addEventListener('pointerup', up);
    el.addEventListener('pointerleave', cancel);
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('click', (e) => { if (e.detail === 0) press(); }); // pressed with Enter or Space
  };
  window.addEventListener('blur', cancel);
  return { down, up, bind };
}
const bottomPusher = twoJobs(pressBottom, holdBottom);
const topPusher = twoJobs(pressTop, holdTop);
bottomPusher.bind($('btnBottom'));
topPusher.bind($('btnTop'));
$('btnMode').addEventListener('click', changeMode);

document.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  // Leave keys alone while typing in a field.
  if (e.target.matches('select, input[type=number], input[type=datetime-local]')) return;
  const key = e.key.toLowerCase();
  if (key === 'm') bottomPusher.down();
  if (key === 'k') topPusher.down();
});
document.addEventListener('keyup', (e) => {
  if (e.key.toLowerCase() === 'm') bottomPusher.up();
  if (e.key.toLowerCase() === 'k') topPusher.up();
});

// -------------------------------------------------------------- showing it

const svg = $('watch');
const native = document.createElement('canvas'); // one canvas pixel per window pixel
native.width = LCD_WIDTH;
native.height = LCD_HEIGHT;
const closeup = $('closeup');
let lastImage = '';

// The design menus: the part of the look each one controls, and its choices.
const LOOK_MENUS = {
  caseShape: ['shape', SHAPES],
  caseMaterial: ['case', CASES],
  bezelType: ['bezel', BEZELS],
  dialStyle: ['style', DIAL_STYLES],
  dialColor: ['dial', DIALS],
  handType: ['hands', HANDS],
  strapType: ['strap', STRAPS],
  subDial: ['subdial', SUBDIALS],
  pusherTip: ['pusher', PUSHERS],
};
const fullLook = (look) => ({ subdial: 'none', bezel: 'match', pusher: 'auto', ...look }); // older designs don't name these
const sameLook = (a, b) => Object.values(LOOK_MENUS).every(([part]) => fullLook(a)[part] === fullLook(b)[part]);

function currentLook() {
  return Object.fromEntries(Object.entries(LOOK_MENUS).map(([id, [part]]) => [part, $(id).value]));
}

function applyLook(look) {
  for (const [id, [part]] of Object.entries(LOOK_MENUS)) $(id).value = fullLook(look)[part];
  lookChanged();
}

// Shows another look on the watch without choosing it, or null to go back. For pointing at an option.
let trying = null;
function tryLook(look) {
  trying = look;
  makeWatch();
  showCostNumbers(look || currentLook());
  update();
}

function lookChanged() {
  trying = null;
  makeWatch();
  const look = currentLook();
  DESIGNS.forEach((design, i) =>
    $('gallery').children[i].setAttribute('aria-pressed', sameLook(design, look)));
  showParts(look);
  showBeforeAfter(look);
  document.dispatchEvent(new Event('lookchanged')); // for builds.js
  try { localStorage.setItem('watchLook', JSON.stringify(look)); } catch (e) { /* not available */ }
  update();
}

function fillMenu(id, table) {
  $(id).replaceChildren(...Object.entries(table).map(([key, t]) => new Option(t.label, key)));
  $(id).addEventListener('input', lookChanged);
}

// A still picture of a watch at 10:09, as an image address. lit: what the
// screen shows, or nothing for the screen off. viewBox: the part to show.
function watchPicture(look, lit, viewBox, width, height) {
  useSerifNumerals(look.style === 'roman');
  display.clearDisplay();
  if (lit) lit(display);
  const small = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  buildWatch(small, look);
  turnHand(small, 'hourHand', 304.5);
  turnHand(small, 'minuteHand', 54);
  small.querySelector('#night').remove();
  lightWindow(small, look);
  small.setAttribute('viewBox', viewBox);
  small.setAttribute('width', width);
  small.setAttribute('height', height);
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(small));
}

// Draws a still picture onto a canvas, one at a time. Kept as live drawings, all
// the small watches together use so much memory that an iPhone closes the page.
let stills = Promise.resolve();
function drawStill(canvas, address) {
  const turn = canvas.turn = (canvas.turn || 0) + 1;
  stills = stills.then(() => new Promise((next) => setTimeout(next))).then(async () => {
    if (canvas.turn !== turn) return; // a newer picture is waiting
    const picture = new Image();
    picture.src = address(canvas.width, canvas.height);
    await picture.decode();
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.src = ''; // let its memory go
  }).catch(() => {});
}
function smallWatch(look) {
  const canvas = document.createElement('canvas');
  canvas.width = 180;
  canvas.height = 231;
  canvas.setAttribute('aria-hidden', 'true');
  drawStill(canvas, (w, h) => watchPicture(look, null, '-25 -32 50 64', w, h));
  return canvas;
}

// The window close up, with the screen off and then lit.
function showBeforeAfter(look) {
  const crop = '-9 1.5 18 13';
  drawStill($('windowOff'), (w, h) => watchPicture(look, null, crop, w, h));
  drawStill($('windowOn'), (w, h) => watchPicture(look, (d) => drawCenter(d, { fix: 'fix', centerYards: 152 }), crop, w, h));
}

// Small pictures of each design, showing 10:09 with the screen off.
function makeGallery() {
  for (const design of DESIGNS) {
    const button = document.createElement('button');
    button.append(smallWatch(design), design.name);
    button.look = fullLook(design); // for previews, in sidebar.js
    button.addEventListener('click', () => applyLook(design));
    $('gallery').append(button);
  }
}

function savedLook() {
  try {
    const look = fullLook(JSON.parse(localStorage.getItem('watchLook')));
    if (Object.values(LOOK_MENUS).every(([part, table]) => table[look[part]])) return look;
  } catch (e) { /* nothing saved yet */ }
  return DESIGNS[0];
}

function makeWatch() {
  buildWatch(svg, trying || currentLook());
  bottomPusher.bind($('bottomPusher'));
  topPusher.bind($('topPusher'));
  lastImage = '';
  if (state.hands) applyHands();
}

// Framebuffer -> the native-size canvas: the text, clear everywhere else, so the
// dial shows through. Light text on dark dials (an OLED), black on light dials
// (a reflective screen).
const OLED_LIT = '#f7fafc';
const REFLECTIVE_TEXT = '#0e1012';
const textColor = (look) => (darkBehindScreen(look) ? OLED_LIT : REFLECTIVE_TEXT);

// The same text on a drawn watch, as one shape: a strip for each run of lit pixels.
function lightWindow(watch, look) {
  let strips = '';
  for (let y = 0; y < LCD_HEIGHT; y++) {
    for (let x = 0; x < LCD_WIDTH; x++) {
      const start = x;
      while (x < LCD_WIDTH && display.buffer[y * LCD_WIDTH + x] === BLACK) x++;
      if (x > start) strips += `M${start} ${y}h${x - start}v1h${start - x}z`;
    }
  }
  for (const part of watch.querySelectorAll('#windowDay, #windowNight')) {
    part.setAttribute('d', strips);
    part.setAttribute('fill', textColor(look));
  }
}

function paintWindow(look) {
  const ctx = native.getContext('2d');
  ctx.clearRect(0, 0, LCD_WIDTH, LCD_HEIGHT);
  ctx.fillStyle = textColor(look);
  display.buffer.forEach((v, i) => {
    if (v === BLACK) ctx.fillRect(i % LCD_WIDTH, Math.floor(i / LCD_WIDTH), 1, 1);
  });
}

function drawWindow() {
  useSerifNumerals($('dialStyle').value === 'roman');
  display.clearDisplay();
  const data = buildData();
  const notice = state.notice && Date.now() < state.notice.until;
  // At rest the screen is off, so that spot looks like the rest of the dial.
  if (isShowing()) (notice ? state.notice.draw : state.finding && !state.finding.quiet && state.mode === 'golf' ? drawFinding : state.carGps?.job === 'save' && pageIs('MY CAR') ? drawSavingCar : pages()[state.page].draw)(display, data);

  const look = trying || currentLook();
  const dark = darkBehindScreen(look);
  const key = dark + display.buffer.join('');
  if (key === lastImage) return;
  lastImage = key;
  paintWindow(look);
  const big = closeup.getContext('2d');
  big.imageSmoothingEnabled = false;
  big.clearRect(0, 0, closeup.width, closeup.height);
  big.drawImage(native, 0, 0, closeup.width, closeup.height);
  lightWindow(svg, look);
  big.globalCompositeOperation = 'destination-over'; // the close-up shows the bare screen
  big.fillStyle = dark ? '#000' : '#c9cdc4'; // a reflective screen is grey, an OLED black
  big.fillRect(0, 0, closeup.width, closeup.height);
  big.globalCompositeOperation = 'source-over';
}

function showSlopeNote(feetUp) {
  const known = Boolean(state.course && state.course.ground);
  $('slope').disabled = !known;
  const feet = Math.round(Math.abs(feetUp));
  setText('slopeNote', !state.course ? '' : !known ? 'There is no good ground survey of this course yet, so slope is off.'
    : (feetUp === null ? 'You are too far from the holes to know the slope.'
      : feet ? `The green is ${feet} ${feet === 1 ? 'foot' : 'feet'} ${feetUp > 0 ? 'above' : 'below'} you.` : 'The green is level with you.') +
      ` Ground surveyed in ${state.course.ground.year}.` +
      ' Golf\'s rules don\'t allow slope in a round unless a local rule does.');
}

// Slope adds or removes a page, so golf mode goes back to the plain yards.
$('slope').addEventListener('input', () => {
  if (state.mode !== 'golf') return;
  state.page = 0;
  if (isShowing()) show(0);
});

// Runs 10 times a second, so it only touches what changed: an iPhone redraws
// the page for every touch, even with the same words.
let mapHole, mapShown;
const setText = (id, words) => { if ($(id).textContent !== words) $(id).textContent = words; };
const setSize = (el, width, height) => {
  const size = `${width} ${height}`;
  if (el.sizeNow === size) return;
  el.sizeNow = size;
  el.style.width = width + 'px';
  el.style.height = height + 'px';
};
let zoomed = false;
function update() {
  checkTimer();
  runCarGps();
  runCourseFinder();
  checkLeftCourse();
  checkAutoAdvance();
  drawWindow();

  const real = $('realSize').checked;
  const ppi = Number($('ppi').value);
  const fits = (document.querySelector('main').clientWidth - 24) / WATCH.viewWidth; // so it never runs off a phone's screen
  if (!zoomed && window.innerWidth > 760) { // until someone moves the zoom, the whole watch fits above the bottom of the window
    $('zoom').value = Math.max(6, Math.min(12, (window.innerHeight - 180) / WATCH.viewHeight));
  }
  const pxPerMm = real ? ppi / MM_PER_INCH : Math.min(Number($('zoom').value), fits);
  if (pxPerMm > 0) setSize(svg, WATCH.viewWidth * pxPerMm, WATCH.viewHeight * pxPerMm);
  const night = $('nightMode').checked;
  document.body.classList.toggle('night', night);
  $('night').style.display = night ? '' : 'none';
  $('windowNight').style.display = isShowing() ? '' : 'none'; // lit only when in use

  $('zoom').disabled = real;
  $('calibration').hidden = !real;
  setSize($('card'), 3.370 * ppi, 2.125 * ppi);
  $('tzOffset').disabled = $('tzAuto').checked;
  setText('clockStatus', state.clock ? 'Using the override time' : 'Using computer time');
  setText('pageName', isShowing() ? pages()[state.page].name : 'Screen off, hidden in the dial');

  const hole = findHole(state.holeNumber);
  const next = findHole(nextHoleNumber());
  $('hole').disabled = $('walk').disabled = !hole;
  $('goTee').disabled = $('arrive').disabled = !hole || !hole.tee;
  $('goNextTee').disabled = !next || !next.tee;
  setText('greenDistance', hole
    ? Math.round(yardsTo(holeEnd(hole))).toLocaleString() + ' yards to the green center' : '');
  showSlopeNote(greenFeetUp(hole));
  setText('modeName', state.mode === 'golf' ? 'Golf' : 'Everyday');
  setText('gpsUse', gpsUse());
  $('walkCar').disabled = !state.car;
  setText('hazards', !hole ? '' : hole.haz.length
    ? 'From the tee, front to carry: ' + hole.haz.map((h) =>
      `${h.t === 'w' ? 'water' : 'bunker'} ${h.f}-${h.c}`).join(', ')
    : 'No hazards mapped on this hole.');
  const shots = withLengths(state.marks).filter((s) => s.hole === state.holeNumber);
  const mapNow = JSON.stringify([here(), shots]);
  if (hole !== mapHole || mapNow !== mapShown) drawHoleMap($('map'), hole, here(), shots);
  mapHole = hole;
  mapShown = mapNow;
}

// ------------------------------------------------------------------- hands

// The hands show the time. The quartz movement turns them by itself, so they
// can't move out of the window's way.
function handTargets() {
  const local = localDate(nowUtc());
  const minutes = local.getUTCMinutes() + Math.floor(local.getUTCSeconds() / 5) / 12; // every 5 seconds: each move redraws the watch
  return { hour: (local.getUTCHours() % 12) * 30 + minutes / 2, minute: minutes * 6 };
}

function applyHands() {
  turnHand(svg, 'hourHand', state.hands.hour);
  turnHand(svg, 'minuteHand', state.hands.minute);
}

let lastFrame = 0;
function moveHands() {
  const now = performance.now();
  const target = handTargets();
  const step = HAND_SPEED * (now - lastFrame) / 1000;
  lastFrame = now;
  if (!state.hands) {
    state.hands = target;
    applyHands();
  } else {
    let moved = false;
    for (const hand of ['hour', 'minute']) {
      const left = ((target[hand] - state.hands[hand]) % 360 + 540) % 360 - 180;
      if (Math.abs(left) < 0.01) continue;
      state.hands[hand] += Math.max(-step, Math.min(step, left));
      moved = true;
    }
    if (moved) applyHands();
    return moved;
  }
}

// Smooth while the hands are moving, then it rests.
let animating = false;
function animate() {
  animating = Boolean(moveHands());
  if (animating) requestAnimationFrame(animate);
}

// -------------------------------------------------------------- side panel

for (const key of ['lat', 'lon']) {
  $(key).addEventListener('input', () => {
    if (!$(key).validity.valid) return;
    state[key] = $(key).valueAsNumber;
    update();
  });
}

$('walk').addEventListener('click', () => {
  const hole = findHole(state.holeNumber);
  // The hole line, ending at the green center when there is one.
  const path = hole.green ? [...hole.line.slice(0, -1), hole.green.c] : hole.line;
  const next = walkPath([state.lat, state.lon],
    path.length > 1 ? path : [path[0], path[0]], WALK_YARDS);
  walkTo(next.lat, next.lon);
  update();
});
$('walkAway').addEventListener('click', () => {
  walkTo(state.lat + 0.0006, state.lon + 0.0006);
  update();
});
$('walkCar').addEventListener('click', () => {
  const next = stepToward(state.lat, state.lon, state.car.lat, state.car.lon, WALK_YARDS);
  walkTo(next.lat, next.lon);
  update();
});

// Pretend you just got there: at the tee of the hole in the menu, with nothing chosen.
$('arrive').addEventListener('click', () => {
  const hole = findHole(state.holeNumber);
  if (!hole || !hole.tee) return;
  if (state.mode !== 'golf') state.mode = 'golf';
  moveTo(hole.tee[0] + 0.00005, hole.tee[1] + 0.00005); // a few yards off, like real GPS
  lookForCourse();
  show(0);
});
$('goTee').addEventListener('click', () => goToTee(state.holeNumber));
$('goNextTee').addEventListener('click', () => goToTee(nextHoleNumber()));
// Choosing a hole here also moves you to its tee. Holding the bottom pusher does not.
$('hole').addEventListener('input', () => {
  setHole(Number($('hole').value));
  goToTee(state.holeNumber);
});
$('course').addEventListener('input', () => {
  const id = $('course').value;
  if (!id) { selectCourse(null); return; }
  loadCourse(id).then((course) => { if ($('course').value === id) selectCourse(course, id); })
    .catch(() => alert('That course file could not be opened.'));
});
$('courseFile').addEventListener('change', () => {
  const file = $('courseFile').files[0];
  if (file) loadCourseFile(file);
  $('courseFile').value = ''; // so the same file can be loaded again
});

$('setTime').addEventListener('click', applyTimeOverride);
$('clearTime').addEventListener('click', () => {
  state.clock = null;
  fillTimeInput();
  update();
});
// Keep the override at the same wall-clock time when the time zone changes.
for (const id of ['tzAuto', 'tzOffset']) {
  $(id).addEventListener('input', () => {
    if (state.clock) applyTimeOverride();
    else { fillTimeInput(); update(); }
  });
}

// How see-through the dial print is over the screen.
$('coverLight').addEventListener('input', () => {
  setCoverLight(Number($('coverLight').value));
  $('coverLightValue').textContent = Math.round(coverLight * 100) + '%';
  lookChanged();
});
$('coverLightValue').textContent = Math.round(coverLight * 100) + '%';

$('zoom').addEventListener('input', () => { zoomed = true; });
window.addEventListener('resize', update);
for (const id of ['fix', 'sats', 'zoom', 'realSize', 'nightMode']) {
  $(id).addEventListener('input', update);
}

// Remember the real-size calibration if the browser allows it.
try { $('ppi').value = localStorage.getItem('watchPpi') || 96; } catch (e) { /* not available */ }
$('ppi').addEventListener('input', () => {
  try { localStorage.setItem('watchPpi', $('ppi').value); } catch (e) { /* not available */ }
  update();
});

$('export').addEventListener('click', () => {
  update();
  const link = document.createElement('a');
  link.download = 'watch-window.png';
  link.href = native.toDataURL('image/png');
  link.click();
});

$('tzOffset').value = -new Date().getTimezoneOffset() / 60;
fillTimeInput();
for (const [id, [, table]] of Object.entries(LOOK_MENUS)) fillMenu(id, table);
makeGallery();
// index.html?design=Bunker opens on that design from the gallery.
const linked = DESIGNS.find((d) => d.name === new URLSearchParams(location.search).get('design'));
applyLook(linked || savedLook());
fillCourseList();
moveTo(state.lat, state.lon);
selectCourse(null);
const firstCourse = courseList.find((c) => c.id === FIRST_COURSE) || courseList[0];
if (firstCourse) {
  loadCourse(firstCourse.id).then((course) => {
    if ($('course').value) return; // someone was quicker
    $('course').value = firstCourse.id;
    selectCourse(course, firstCourse.id);
  }).catch(() => {});
}
animate();
setInterval(() => {
  if (document.hidden) return;
  update();
  if (!animating) animate();
}, 100);
