// app.js - simulator only: state, crown and pusher, fake GPS, and the page.

const $ = (id) => document.getElementById(id);

const SHOW_MS = 8000;          // the window returns to the date after this
const NOTICE_MS = 1500;        // "MARKED" and new hole messages
const HOLD_MS = 1000;          // hold a button this long for its second job
const TRIPLE_MS = 1000;        // three pusher presses within this change the mode
const WALKING_MS = 10000;      // the car arrow shows this long after you last moved
const STEPS_PER_YARD = 1.2;
const TIMER_MINUTES = [5, 10, 30];
const WALK_YARDS = 20;         // per press, along the hole line
const NEXT_TEE_YARDS = 30;     // auto-advance this close to the next tee...
const AT_GREEN_YARDS = 40;     // ...but only after being this close to the green
const HAND_SPEED = 150;        // degrees per second
const MM_PER_INCH = 25.4;

const display = new GFX(LCD_WIDTH, LCD_HEIGHT);

const state = {
  lat: 34.05, lon: -118.25,
  mode: 'golf',          // or 'everyday'
  marks: [],             // where you hit from: [{ lat, lon }], newest last
  round: null,           // { startedAt, holes }: for the pace
  steps: 0, stepsDay: null,
  timer: { minutes: TIMER_MINUTES[0], endsAt: null },
  car: null,             // { lat, lon } once saved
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
  if (!hole || $('fix').value !== 'fix') return;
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

// Choosing a course starts a round: golf mode, at the first tee.
function selectCourse(course) {
  state.course = course;
  state.page = 0;
  state.marks = [];
  if (course) state.mode = 'golf';
  state.round = course && { startedAt: nowUtc(), holes: 0 };
  const numbers = course ? course.holes.map((h) => h.n) : [];
  $('hole').replaceChildren(...numbers.map((n) => new Option(n, n)));
  setHole(course ? numbers[0] : 1);
  goToTee(state.holeNumber);
}

async function loadCourseFile(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!data.name || !Array.isArray(data.holes) || !data.holes.length) throw new Error();
    const id = 'file ' + file.name;
    gotCourse(id, data);
    $('course').append(new Option(data.name, id));
    $('course').value = id;
    selectCourse(data);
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
    lastShotYards: yards(state.marks.length && [state.marks.at(-1).lat, state.marks.at(-1).lon]),
    bend: hole && hole.line.length > 2 ? nextBend([state.lat, state.lon], [...hole.line.slice(0, -1), holeEnd(hole)]) : null,
    pace: paceSoFar(now),
    steps: state.steps,
    timer: { seconds: timerSeconds(now), running: Boolean(state.timer.endsAt) },
    moon: moonPhase(now),
    car: carFrom(yards),
  };
}

function paceSoFar(now) {
  if (!state.course || !state.round || !state.round.holes) return null;
  const minutes = (now - state.round.startedAt) / 60000 / state.round.holes;
  return { minutes, finish: hourMinute(state.round.startedAt + minutes * state.course.holes.length * 60000) };
}

function timerSeconds(now) {
  const { minutes, endsAt } = state.timer;
  return endsAt ? Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)) : minutes * 60;
}

// The arrow is where the car is compared with the way you are walking.
function carFrom(yards) {
  if (!state.car) return null;
  const { lat, lon } = state.car;
  const walking = state.heading && Date.now() - state.heading.at < WALKING_MS;
  return { yards: yards([lat, lon]),
    arrow: walking && yards([lat, lon]) > 10 ? bearing([state.lat, state.lon], [lat, lon]) - state.heading.degrees : null };
}

// --------------------------------------------------------- crown and pusher

const pages = () => (state.mode === 'everyday' ? EVERYDAY_PAGES : state.course ? GOLF_PAGES : TRAIL_PAGES);
const pageIs = (name) => isShowing() && pages()[state.page].name === name;
const isShowing = () => Date.now() < state.shownUntil;

function show(page, notice = null) {
  state.page = page;
  state.notice = notice && { draw: notice, until: Date.now() + NOTICE_MS };
  state.shownUntil = Date.now() + SHOW_MS + (notice ? NOTICE_MS : 0);
  update();
}

// First press shows the first page. More presses step through the rest.
function pressCrown() {
  show(isShowing() ? (state.page + 1) % pages().length : 0);
}

function holdCrown() {
  if (!state.course || state.mode !== 'golf') { pressCrown(); return; }
  finishHole();
  setHole(nextHoleNumber());
  show(0, drawHole);
}

// The pusher acts at once. If two more presses follow quickly, it takes that
// back and changes the mode instead, so changing mode never leaves a false shot.
let presses = [];
let beforePresses = null;
function pressPusher() {
  const now = Date.now();
  presses = presses.filter((t) => now - t < TRIPLE_MS);
  if (!presses.length) beforePresses = { marks: [...state.marks], minutes: state.timer.minutes };
  presses.push(now);
  if (presses.length === 3) {
    presses = [];
    state.marks = beforePresses.marks;
    state.timer.minutes = beforePresses.minutes;
    changeMode();
  } else if (state.mode === 'golf') {
    markShot();
  } else if (pageIs('TIMER') && !state.timer.endsAt) {
    state.timer.minutes = TIMER_MINUTES[(TIMER_MINUTES.indexOf(state.timer.minutes) + 1) % TIMER_MINUTES.length];
    show(state.page);
  } else {
    show(isShowing() ? state.page : 0);
  }
}

function changeMode() {
  state.mode = state.mode === 'golf' ? 'everyday' : 'golf';
  show(0, state.mode === 'golf' ? drawGolfMode : drawEverydayMode);
}

const shotPage = () => pages().findIndex((p) => p.name === 'LAST SHOT');

function markShot() {
  if ($('fix').value !== 'fix') { show(shotPage(), drawNoFix); return; }
  state.marks.push({ lat: state.lat, lon: state.lon });
  show(shotPage(), drawMarked);
}

function holdPusher() {
  presses = [];
  if (state.mode === 'golf') {
    show(shotPage(), state.marks.pop() ? drawMarkDeleted : drawNothingToDelete);
  } else if (pageIs('MY CAR')) {
    if ($('fix').value !== 'fix') { show(state.page, drawNoFix); return; }
    state.car = { lat: state.lat, lon: state.lon };
    show(state.page, drawCarSaved);
  } else if (pageIs('TIMER')) {
    state.timer.endsAt = state.timer.endsAt ? null : Date.now() + state.timer.minutes * 60000;
    show(state.page);
  }
}

function checkTimer() {
  if (!state.timer.endsAt || Date.now() < state.timer.endsAt) return;
  state.timer.endsAt = null;
  state.mode = 'everyday';
  show(EVERYDAY_PAGES.findIndex((p) => p.name === 'TIMER'), drawTimeUp); // and the watch buzzes
}

// A button with two jobs: a short press, and holding it for a second.
function twoJobs(press, hold) {
  let isDown = false;
  let holdTimer = 0;
  const cancel = () => { clearTimeout(holdTimer); isDown = false; };
  const down = () => {
    if (isDown) return;
    isDown = true;
    holdTimer = setTimeout(() => { isDown = false; hold(); }, HOLD_MS); // so the release does nothing
  };
  const up = () => { if (isDown) { cancel(); press(); } };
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
const crown = twoJobs(pressCrown, holdCrown);
const pusher = twoJobs(pressPusher, holdPusher);
crown.bind($('btnCrown'));
pusher.bind($('btnMark'));
$('btnMode').addEventListener('click', changeMode);

document.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  // Leave keys alone while typing in a field.
  if (e.target.matches('select, input[type=number], input[type=datetime-local]')) return;
  const key = e.key.toLowerCase();
  if (key === 'm') crown.down();
  if (key === 'k') pusher.down();
});
document.addEventListener('keyup', (e) => {
  if (e.key.toLowerCase() === 'm') crown.up();
  if (e.key.toLowerCase() === 'k') pusher.up();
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
  dialStyle: ['style', DIAL_STYLES],
  dialColor: ['dial', DIALS],
  handType: ['hands', HANDS],
  strapType: ['strap', STRAPS],
  subDial: ['subdial', SUBDIALS],
};
const fullLook = (look) => ({ subdial: 'none', ...look }); // older designs have no sub-dial
const sameLook = (a, b) => Object.values(LOOK_MENUS).every(([part]) => fullLook(a)[part] === fullLook(b)[part]);

function currentLook() {
  return Object.fromEntries(Object.entries(LOOK_MENUS).map(([id, [part]]) => [part, $(id).value]));
}

function applyLook(look) {
  for (const [id, [part]] of Object.entries(LOOK_MENUS)) $(id).value = fullLook(look)[part];
  lookChanged();
}

function lookChanged() {
  makeWatch();
  const look = currentLook();
  DESIGNS.forEach((design, i) =>
    $('gallery').children[i].setAttribute('aria-pressed', sameLook(design, look)));
  showParts(look);
  showBeforeAfter(look);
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
  paintWindow(look);
  small.querySelector('#windowDay').setAttribute('href', native.toDataURL());
  small.setAttribute('viewBox', viewBox);
  small.setAttribute('width', width);
  small.setAttribute('height', height);
  lastImage = ''; // the shared canvas now holds this picture
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(small));
}

// The window close up, with the screen off and then lit.
function showBeforeAfter(look) {
  const crop = '-9 1.5 18 13';
  $('windowOff').src = watchPicture(look, null, crop, 360, 260);
  $('windowOn').src = watchPicture(look, (d) => drawCenter(d, { fix: 'fix', centerYards: 152 }), crop, 360, 260);
}

// Small pictures of each design, showing 10:09 with the screen off.
function makeGallery() {
  for (const design of DESIGNS) {
    const picture = new Image();
    picture.alt = '';
    picture.src = watchPicture(design, null, '-25 -32 50 64', 300, 384);
    const button = document.createElement('button');
    button.append(picture, design.name);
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
  buildWatch(svg, currentLook());
  crown.bind($('crown'));
  pusher.bind($('pusher'));
  lastImage = '';
  if (state.hands) applyHands();
}

// Framebuffer -> the native-size canvas: the text, clear everywhere else, so the
// dial shows through. Light text on dark dials (an OLED), black on light dials
// (a reflective screen).
const OLED_LIT = '#f7fafc';
const REFLECTIVE_TEXT = '#0e1012';
function paintWindow(look) {
  const ctx = native.getContext('2d');
  ctx.clearRect(0, 0, LCD_WIDTH, LCD_HEIGHT);
  ctx.fillStyle = darkBehindScreen(look) ? OLED_LIT : REFLECTIVE_TEXT;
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
  if (isShowing()) (notice ? state.notice.draw : pages()[state.page].draw)(display, data);

  const look = currentLook();
  const dark = darkBehindScreen(look);
  const key = dark + display.buffer.join('');
  if (key === lastImage) return;
  lastImage = key;
  paintWindow(look);
  const big = closeup.getContext('2d');
  big.imageSmoothingEnabled = false;
  big.clearRect(0, 0, closeup.width, closeup.height);
  big.drawImage(native, 0, 0, closeup.width, closeup.height);
  const url = closeup.toDataURL(); // clear where off, so the dial shows on the watch
  $('windowDay').setAttribute('href', url);
  $('windowNight').setAttribute('href', url);
  big.globalCompositeOperation = 'destination-over'; // the close-up shows the bare screen
  big.fillStyle = dark ? '#000' : '#c9cdc4'; // a reflective screen is grey, an OLED black
  big.fillRect(0, 0, closeup.width, closeup.height);
  big.globalCompositeOperation = 'source-over';
}

function update() {
  checkTimer();
  checkAutoAdvance();
  drawWindow();

  const real = $('realSize').checked;
  const ppi = Number($('ppi').value);
  const pxPerMm = real ? ppi / MM_PER_INCH : Number($('zoom').value);
  svg.style.width = WATCH.viewWidth * pxPerMm + 'px';
  svg.style.height = WATCH.viewHeight * pxPerMm + 'px';
  const night = $('nightMode').checked;
  document.body.classList.toggle('night', night);
  $('night').style.display = night ? '' : 'none';
  $('windowNight').style.display = isShowing() ? '' : 'none'; // lit only when in use

  $('zoom').disabled = real;
  $('calibration').hidden = !real;
  $('card').style.width = 3.370 * ppi + 'px';
  $('card').style.height = 2.125 * ppi + 'px';
  $('tzOffset').disabled = $('tzAuto').checked;
  $('clockStatus').textContent = state.clock ? 'Using the override time' : 'Using computer time';
  $('pageName').textContent = isShowing() ? pages()[state.page].name : 'Screen off, hidden in the dial';

  const hole = findHole(state.holeNumber);
  const next = findHole(nextHoleNumber());
  $('hole').disabled = $('walk').disabled = !hole;
  $('goTee').disabled = !hole || !hole.tee;
  $('goNextTee').disabled = !next || !next.tee;
  $('greenDistance').textContent = hole
    ? Math.round(yardsTo(holeEnd(hole))).toLocaleString() + ' yards to the green center' : '';
  $('modeName').textContent = state.mode === 'golf' ? 'Golf' : 'Everyday';
  $('walkCar').disabled = !state.car;
  $('hazards').textContent = !hole ? '' : hole.haz.length
    ? 'From the tee, front to carry: ' + hole.haz.map((h) =>
      `${h.t === 'w' ? 'water' : 'bunker'} ${h.f}-${h.c}`).join(', ')
    : 'No hazards mapped on this hole.';
  drawHoleMap($('map'), hole, [state.lat, state.lon]);
}

// ------------------------------------------------------------------- hands

// The hands show the time. The quartz movement turns them by itself, so they
// can't move out of the window's way.
function handTargets() {
  const local = localDate(nowUtc());
  const minutes = local.getUTCMinutes() + local.getUTCSeconds() / 60;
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
  }
}

function animate() {
  moveHands();
  requestAnimationFrame(animate);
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

$('goTee').addEventListener('click', () => goToTee(state.holeNumber));
$('goNextTee').addEventListener('click', () => goToTee(nextHoleNumber()));
// Choosing a hole here also moves you to its tee. Holding the crown does not.
$('hole').addEventListener('input', () => {
  setHole(Number($('hole').value));
  goToTee(state.holeNumber);
});
$('course').addEventListener('input', () => {
  const id = $('course').value;
  if (!id) { selectCourse(null); return; }
  loadCourse(id).then((course) => { if ($('course').value === id) selectCourse(course); })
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
// index.html?design=Panda opens on that design from the gallery.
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
    selectCourse(course);
  }).catch(() => {});
}
animate();
setInterval(() => { update(); moveHands(); }, 100); // also moves when frames are scarce
