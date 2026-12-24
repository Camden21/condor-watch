// app.js - simulator only: state, crown and pusher, fake GPS, and the page.

const $ = (id) => document.getElementById(id);

const SHOW_MS = 8000;          // the window returns to the date after this
const NOTICE_MS = 1500;        // "MARKED" and new hole messages
const HOLD_MS = 1000;          // hold the crown this long for the next hole
const WALK_YARDS = 20;         // per press, along the hole line
const NEXT_TEE_YARDS = 30;     // auto-advance this close to the next tee...
const AT_GREEN_YARDS = 40;     // ...but only after being this close to the green
const HAND_SPEED = 150;        // degrees per second
const MM_PER_INCH = 25.4;

const display = new GFX(LCD_WIDTH, LCD_HEIGHT);

const state = {
  lat: 34.05, lon: -118.25,
  mark: null,            // { lat, lon } once the pusher is pressed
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

const courses = (window.COURSES || []).map((c) => c.data); // from courses/courses.js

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

function fillCourseList() {
  const options = courses.map((c, i) => new Option(c.name, i));
  $('course').replaceChildren(new Option('None (trail mode)', ''), ...options);
}

// Choosing a course also moves the fake GPS to its first tee.
function selectCourse(course) {
  state.course = course;
  state.page = 0;
  $('course').value = course ? courses.indexOf(course) : '';
  const numbers = course ? course.holes.map((h) => h.n) : [];
  $('hole').replaceChildren(...numbers.map((n) => new Option(n, n)));
  setHole(course ? numbers[0] : 1);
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
    lastShotYards: yards(state.mark && [state.mark.lat, state.mark.lon]),
  };
}

// --------------------------------------------------------- crown and pusher

const pages = () => (state.course ? GOLF_PAGES : TRAIL_PAGES);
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
  if (!state.course) { pressCrown(); return; }
  setHole(nextHoleNumber());
  show(0, drawHole);
}

function pressPusher() {
  const shotPage = pages().findIndex((p) => p.name === 'LAST SHOT');
  if ($('fix').value !== 'fix') { show(shotPage, drawNoFix); return; }
  state.mark = { lat: state.lat, lon: state.lon };
  show(shotPage, drawMarked);
}

let crownIsDown = false;
let holdTimer = 0;

function crownDown() {
  if (crownIsDown) return;
  crownIsDown = true;
  holdTimer = setTimeout(() => {
    crownIsDown = false; // so the release does nothing
    holdCrown();
  }, HOLD_MS);
}

function crownCancel() {
  clearTimeout(holdTimer);
  crownIsDown = false;
}

function crownUp() {
  if (!crownIsDown) return;
  crownCancel();
  pressCrown();
}

function bindCrown(el) {
  el.addEventListener('pointerdown', (e) => { if (e.button === 0) crownDown(); });
  el.addEventListener('pointerup', crownUp);
  el.addEventListener('pointerleave', crownCancel);
  el.addEventListener('pointercancel', crownCancel);
}

bindCrown($('btnCrown'));
$('btnCrown').addEventListener('click', (e) => {
  if (e.detail === 0) pressCrown(); // pressed with Enter or Space
});
$('btnMark').addEventListener('click', pressPusher);
window.addEventListener('blur', crownCancel);

document.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  // Leave keys alone while typing in a field.
  if (e.target.matches('select, input[type=number], input[type=datetime-local]')) return;
  const key = e.key.toLowerCase();
  if (key === 'm') crownDown();
  if (key === 'k') pressPusher();
});
document.addEventListener('keyup', (e) => {
  if (e.key.toLowerCase() === 'm') crownUp();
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
  bindCrown($('crown'));
  $('pusher').addEventListener('click', pressPusher);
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
  moveTo(next.lat, next.lon);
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
  selectCourse($('course').value === '' ? null : courses[Number($('course').value)]);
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
selectCourse(courses.find((c) => c.name.startsWith('Rancho')) || courses[0] || null);
animate();
setInterval(() => { update(); moveHands(); }, 100); // also moves when frames are scarce
