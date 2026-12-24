// app.js - simulator only: state, buttons, fake GPS, and showing the LCD.

const $ = (id) => document.getElementById(id);

const INK = [43, 48, 43];      // pixel on
const PAPER = [185, 196, 165]; // pixel off
const LIGHT_MS = 3000;
const MESSAGE_MS = 1500;
const HOLD_MS = 1000;          // hold MODE this long for the next hole
const WALK_HOLE_YARDS = 20;    // per press, along the hole line
const WALK_PIN_YARDS = 10;     // per press, when no course is loaded
const NEXT_TEE_YARDS = 30;     // auto-advance this close to the next tee...
const AT_GREEN_YARDS = 40;     // ...but only after being this close to the green
const SCREEN_DIAGONAL_IN = 1.3;

const display = new GFX(LCD_WIDTH, LCD_HEIGHT);

const state = {
  screenIndex: 0,
  lat: 34.05, lon: -118.25,
  pinLat: 34.051, pinLon: -118.2491,
  mark: null,            // { lat, lon } once MARK is pressed
  message: '', messageUntil: 0,
  lightUntil: 0,
  clock: null,           // { utcMs, startedAt } while the time is overridden
  course: null,          // course data from get_course.py
  holeNumber: 1,
  reachedGreen: false,   // been to the current green, so the next tee counts
};

// ------------------------------------------------------------------ course

const courses = (window.COURSES || []).map((c) => c.data); // from courses/courses.js

function holeNumbers() {
  if (state.course) return state.course.holes.map((h) => h.n);
  return Array.from({ length: 18 }, (_, i) => i + 1);
}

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
  const numbers = holeNumbers();
  return numbers[(numbers.indexOf(state.holeNumber) + 1) % numbers.length];
}

function holeEnd(hole) {
  return hole.green ? hole.green.c : hole.line[hole.line.length - 1];
}

function checkAutoAdvance() {
  const hole = findHole(state.holeNumber);
  if (!hole || $('fix').value !== 'fix') return;
  if (yardsTo(holeEnd(hole)) <= AT_GREEN_YARDS) state.reachedGreen = true;
  const next = findHole(nextHoleNumber());
  const isLast = next.n <= hole.n;
  if (state.reachedGreen && !isLast && next.tee && yardsTo(next.tee) <= NEXT_TEE_YARDS) {
    setHole(next.n);
  }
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

function fillHoleList() {
  $('hole').replaceChildren(...holeNumbers().map((n) => new Option(n, n)));
}

function fillCourseList() {
  const options = courses.map((c, i) => new Option(c.name, i));
  $('course').replaceChildren(new Option('None (use manual pin)', ''), ...options);
}

// Choosing a course also moves the fake GPS to its first tee.
function selectCourse(course) {
  state.course = course;
  $('course').value = course ? courses.indexOf(course) : '';
  fillHoleList();
  setHole(holeNumbers()[0]);
  goToTee(state.holeNumber);
}

async function loadCourseFile(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!data.name || !Array.isArray(data.holes) || !data.holes.length) throw new Error();
    courses.push(data);
    fillCourseList();
    selectCourse(data);
  } catch (e) {
    alert(file.name + ' is not a course file made by get_course.py.');
  }
}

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

// ------------------------------------------------------ data for screens.js

function buildData() {
  const now = nowUtc();
  const local = localDate(now);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  const sun = nextSunset(now, midnight, state.lat, state.lon);
  const fix = $('fix').value;
  const hasFix = fix === 'fix';
  const hole = findHole(state.holeNumber);
  const green = (hole && hole.green) || {};
  const center = state.course ? green.c : [state.pinLat, state.pinLon];
  const yards = (point) => (hasFix && point ? Math.round(yardsTo(point)) : -1);
  return {
    time: { hour: local.getUTCHours(), minute: local.getUTCMinutes() },
    second: local.getUTCSeconds(),
    weekday: local.getUTCDay(),
    month: local.getUTCMonth() + 1,
    day: local.getUTCDate(),
    use24h: $('use24h').checked,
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
    centerYards: yards(center),
    backYards: yards(green.b),
    lastShotYards: yards(state.mark && [state.mark.lat, state.mark.lon]),
    message: Date.now() < state.messageUntil ? state.message : '',
  };
}

// -------------------------------------------------------------- showing it

const lcd = $('lcd');
const lcdCtx = lcd.getContext('2d');
const native = document.createElement('canvas'); // exactly one canvas pixel per LCD pixel
native.width = LCD_WIDTH;
native.height = LCD_HEIGHT;
const nativeCtx = native.getContext('2d');

function update() {
  checkAutoAdvance();
  display.clearDisplay();
  SCREENS[state.screenIndex].draw(display, buildData());

  // Framebuffer -> native-size canvas. LIGHT swaps the two colors.
  const inverted = Date.now() < state.lightUntil;
  const image = nativeCtx.createImageData(LCD_WIDTH, LCD_HEIGHT);
  for (let i = 0; i < display.buffer.length; i++) {
    const isInk = (display.buffer[i] === BLACK) !== inverted;
    const [r, g, b] = isInk ? INK : PAPER;
    image.data.set([r, g, b, 255], i * 4);
  }
  nativeCtx.putImageData(image, 0, 0);

  // Native-size canvas -> the scaled canvas on the page
  const real = $('realSize').checked;
  const ppi = Number($('ppi').value);
  const diagonalPx = Math.hypot(LCD_WIDTH, LCD_HEIGHT);
  const scale = real ? SCREEN_DIAGONAL_IN * ppi / diagonalPx : Number($('zoom').value);
  const cssWidth = LCD_WIDTH * scale;
  const cssHeight = LCD_HEIGHT * scale;
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(cssWidth * dpr);
  const h = Math.round(cssHeight * dpr);
  if (lcd.width !== w || lcd.height !== h) { lcd.width = w; lcd.height = h; }
  lcd.style.width = cssWidth + 'px';
  lcd.style.height = cssHeight + 'px';
  $('watch').style.setProperty('--u', cssWidth / 100 + 'px'); // the case scales along

  // Smooth only when tiny, where skipping pixels would drop whole lines.
  lcdCtx.imageSmoothingEnabled = real;
  lcdCtx.drawImage(native, 0, 0, w, h);
  if ($('grid').checked && !real) drawGrid(w, h);

  // Side panel text
  $('zoomValue').textContent = $('zoom').value + 'x';
  $('zoom').disabled = real;
  $('grid').disabled = real;
  $('calibration').hidden = !real;
  $('card').style.width = 3.370 * ppi + 'px';
  $('card').style.height = 2.125 * ppi + 'px';
  $('tzOffset').disabled = $('tzAuto').checked;
  $('clockStatus').textContent = state.clock ? 'Using the override time' : 'Using computer time';
  $('screenName').textContent = SCREENS[state.screenIndex].name;
  updateCoursePanel();
}

function updateCoursePanel() {
  const hole = findHole(state.holeNumber);
  const next = findHole(nextHoleNumber());
  $('goTee').disabled = !hole || !hole.tee;
  $('goNextTee').disabled = !next || !next.tee;
  $('pinLat').disabled = $('pinLon').disabled = !!state.course;
  $('walk').textContent = state.course
    ? `Walk ${WALK_HOLE_YARDS} yards to green` : `Walk ${WALK_PIN_YARDS} yards to pin`;
  const target = hole ? holeEnd(hole) : [state.pinLat, state.pinLon];
  $('pinDistance').textContent = Math.round(yardsTo(target)).toLocaleString() +
    (hole ? ' yards to the green center' : ' yards to the pin');
  $('hazards').textContent = !hole ? '' : hole.haz.length
    ? 'From the tee, front to carry: ' + hole.haz.map((h) =>
      `${h.t === 'w' ? 'water' : 'bunker'} ${h.f}-${h.c}`).join(', ')
    : 'No hazards mapped on this hole.';
  drawHoleMap($('map'), hole, [state.lat, state.lon]);
}

function drawGrid(w, h) {
  lcdCtx.fillStyle = 'rgba(110, 122, 95, 0.45)';
  for (let x = 1; x < LCD_WIDTH; x++) lcdCtx.fillRect(Math.round(x * w / LCD_WIDTH), 0, 1, h);
  for (let y = 1; y < LCD_HEIGHT; y++) lcdCtx.fillRect(0, Math.round(y * h / LCD_HEIGHT), w, 1);
}

// ----------------------------------------------------------- watch buttons

function pressMode() {
  state.screenIndex = (state.screenIndex + 1) % SCREENS.length;
  update();
}

// A tap changes the screen on release. Holding for 1 second on the GOLF screen
// goes to the next hole instead.
let modeIsDown = false;
let holdTimer = 0;

function modeDown() {
  if (modeIsDown) return;
  modeIsDown = true;
  if (SCREENS[state.screenIndex].name !== 'GOLF') return;
  holdTimer = setTimeout(() => {
    modeIsDown = false; // so the release does nothing
    setHole(nextHoleNumber());
    update();
  }, HOLD_MS);
}

function modeCancel() {
  clearTimeout(holdTimer);
  modeIsDown = false;
}

function modeUp() {
  if (!modeIsDown) return;
  modeCancel();
  pressMode();
}

// MARK only does something on the GOLF screen.
function pressMark() {
  if (SCREENS[state.screenIndex].name !== 'GOLF') return;
  if ($('fix').value === 'fix') {
    state.mark = { lat: state.lat, lon: state.lon };
    state.message = 'MARKED';
  } else {
    state.message = 'NO FIX';
  }
  state.messageUntil = Date.now() + MESSAGE_MS;
  update();
}

function pressLight() {
  state.lightUntil = Date.now() + LIGHT_MS;
  update();
}

$('btnMode').addEventListener('pointerdown', (e) => { if (e.button === 0) modeDown(); });
$('btnMode').addEventListener('pointerup', modeUp);
$('btnMode').addEventListener('pointerleave', modeCancel);
$('btnMode').addEventListener('pointercancel', modeCancel);
$('btnMode').addEventListener('click', (e) => {
  if (e.detail === 0) pressMode(); // pressed with Enter or Space
});
window.addEventListener('blur', modeCancel);
$('btnMark').addEventListener('click', pressMark);
$('btnLight').addEventListener('click', pressLight);

document.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  // Leave keys alone while typing in a field.
  if (e.target.matches('select, input[type=number], input[type=datetime-local]')) return;
  const action = { m: modeDown, k: pressMark, l: pressLight }[e.key.toLowerCase()];
  if (action) action();
});
document.addEventListener('keyup', (e) => {
  if (e.key.toLowerCase() === 'm') modeUp();
});

// -------------------------------------------------------------- side panel

// Number inputs tied to a value in state. Invalid entries are ignored.
for (const key of ['lat', 'lon', 'pinLat', 'pinLon']) {
  $(key).value = state[key].toFixed(6);
  $(key).addEventListener('input', () => {
    if (!$(key).validity.valid) return;
    state[key] = $(key).valueAsNumber;
    update();
  });
}

$('walk').addEventListener('click', () => {
  const hole = findHole(state.holeNumber);
  let next;
  if (hole) {
    // The hole line, ending at the green center when there is one.
    const path = hole.green ? [...hole.line.slice(0, -1), hole.green.c] : hole.line;
    next = walkPath([state.lat, state.lon], path.length > 1 ? path : [path[0], path[0]],
      WALK_HOLE_YARDS);
  } else {
    next = stepToward(state.lat, state.lon, state.pinLat, state.pinLon, WALK_PIN_YARDS);
  }
  moveTo(next.lat, next.lon);
  update();
});

$('goTee').addEventListener('click', () => goToTee(state.holeNumber));
$('goNextTee').addEventListener('click', () => goToTee(nextHoleNumber()));
$('hole').addEventListener('input', () => {
  setHole(Number($('hole').value));
  update();
});
$('course').addEventListener('input', () => {
  selectCourse($('course').value === '' ? null : courses[Number($('course').value)]);
});
$('courseFile').addEventListener('change', () => {
  const file = $('courseFile').files[0];
  if (file) loadCourseFile(file);
  $('courseFile').value = ''; // so the same file can be loaded again
});
fillCourseList();
fillHoleList();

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

for (const id of ['use24h', 'fix', 'sats', 'zoom', 'grid', 'realSize']) {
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
  link.download = 'watch-' + SCREENS[state.screenIndex].name.toLowerCase() + '.png';
  link.href = native.toDataURL('image/png');
  link.click();
});

$('tzOffset').value = -new Date().getTimezoneOffset() / 60;
fillTimeInput();
update();
setInterval(update, 100);
