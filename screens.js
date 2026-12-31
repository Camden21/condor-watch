// screens.js - everything shown in the small window at 6 o'clock.
//
// The window is 64 wide x 36 tall. (0,0) is the top-left pixel.
// d is the display (Adafruit GFX style calls), data comes from buildData() in
// app.js. A yardage of -1 means "not available".

// --------------------------------------------------------------- numerals
// Drawn as strokes with round ends, like the printing on a date disc, rather
// than as 7-segment digits. Points run from 0,0 (top left) to 1,1.

function arc(cx, cy, rx, ry, from, to) { // degrees, clockwise, 0 = right
  const points = [];
  for (let i = 0; i <= 20; i++) {
    const a = (from + (to - from) * i / 20) * Math.PI / 180;
    points.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return points;
}

const SIX = [
  arc(0.5, 0.68, 0.5, 0.32, 0, 360),
  [[0, 0.68], [0.04, 0.5], [0.14, 0.34], [0.32, 0.17], [0.6, 0]],
];

// w is the width compared with a normal digit.
const NUMERALS = {
  '0': { w: 1, strokes: [arc(0.5, 0.5, 0.5, 0.5, 0, 360)] },
  '1': { w: 0.45, strokes: [[[0, 0.2], [1, 0], [1, 1]]] },
  '2': { w: 1, strokes: [[...arc(0.5, 0.28, 0.48, 0.28, 190, 395), [0, 1], [1, 1]]] },
  '3': { w: 1, strokes: [[...arc(0.48, 0.245, 0.44, 0.245, 205, 450),
    ...arc(0.48, 0.745, 0.52, 0.255, 270, 515)]] },
  '4': { w: 1.05, strokes: [[[0.74, 1], [0.74, 0], [0, 0.7], [1, 0.7]]] },
  '5': { w: 1, strokes: [[[0.9, 0], [0.18, 0], [0.09, 0.45],
    ...arc(0.47, 0.67, 0.53, 0.33, 222, 508)]] },
  '6': { w: 1, strokes: SIX },
  '7': { w: 0.95, strokes: [[[0, 0], [1, 0], [0.35, 1]]] },
  '8': { w: 1, strokes: [arc(0.5, 0.245, 0.43, 0.245, 0, 360), arc(0.5, 0.745, 0.5, 0.255, 0, 360)] },
  '9': { w: 1, strokes: SIX.map((s) => s.map(([x, y]) => [1 - x, 1 - y])) },
  '-': { w: 0.7, strokes: [[[0, 0.52], [1, 0.52]]] },
  ':': { w: 0, strokes: [[[0, 0.3], [0, 0.3]], [[0, 0.78], [0, 0.78]]] },
};

// Serif numerals for the Roman dials. Drawn with a flat pen, so upright strokes
// are thick and level ones thin. Anything not listed here uses the shape above.
const SERIF_NUMERALS = {
  ...NUMERALS,
  '1': { w: 0.6, strokes: [[[0, 0.16], [0.5, 0], [0.5, 1]], [[0, 1], [1, 1]]] },
  '2': { w: 1, strokes: [[...arc(0.5, 0.28, 0.48, 0.28, 190, 395), [0, 1], [1, 1], [1, 0.86]]] },
  '4': { w: 1.05, strokes: [[[0.7, 1], [0.7, 0], [0, 0.7], [1, 0.7]], [[0.42, 1], [0.98, 1]]] },
  '7': { w: 0.95, strokes: [[[0, 0.14], [0, 0], [1, 0], [0.35, 1]]] },
};

// Which numerals to use. The simulator sets this to suit the dial.
let serifNumerals = false;
function useSerifNumerals(on) { serifNumerals = on; }
const numeralShape = (ch) => (serifNumerals ? SERIF_NUMERALS : NUMERALS)[ch];

// Styles: w/h = digit size in pixels, t = stroke thickness, gap = spacing.
const NUM_DATE     = { w: 13, h: 22, t: 2.6, gap: 3 };
const NUM_BIG      = { w: 15, h: 23, t: 3.2, gap: 3 };
const NUM_BIG_4    = { w: 12, h: 23, t: 2.8, gap: 2 }; // 1000 and up
const NUM_MEDIUM   = { w: 11, h: 22, t: 2.6, gap: 2 };
const NUM_ROW      = { w: 8, h: 14, t: 2.1, gap: 2 };
const NUM_ROW_4    = { w: 7, h: 14, t: 2, gap: 1 };

function numeralWidth(ch, s) { return (s.w - s.t) * numeralShape(ch).w + s.t; }

function numberWidth(str, s) {
  return [...str].reduce((sum, ch) => sum + numeralWidth(ch, s) + s.gap, -s.gap);
}

function distanceToSegment(px, py, ax, ay, bx, by) {
  const ex = bx - ax, ey = by - ay;
  const length2 = ex * ex + ey * ey;
  const t = length2 ? Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey) / length2)) : 0;
  return Math.hypot(px - ax - t * ex, py - ay - t * ey);
}

function drawNumber(d, str, x, y, s) {
  for (const ch of str) {
    const width = numeralWidth(ch, s);
    // Pen height: the same as its width, or thin for serifs (but not their colon).
    const pen = serifNumerals && ch !== ':' ? Math.max(1.15, s.t * 0.45) : s.t;
    const flat = s.t / pen; // stretching y by this makes the pen round again
    const sx = width - s.t, sy = s.h - pen;
    const strokes = numeralShape(ch).strokes.map((stroke) =>
      stroke.map(([u, v]) => [x + s.t / 2 + u * sx, (y + pen / 2 + v * sy) * flat]));
    for (let py = Math.floor(y); py < y + s.h; py++) {
      for (let px = Math.floor(x); px < x + width; px++) {
        const on = strokes.some((p) => p.slice(1).some((b, i) =>
          distanceToSegment(px + 0.5, (py + 0.5) * flat, p[i][0], p[i][1], b[0], b[1]) <= s.t / 2));
        if (on) d.drawPixel(px, py, BLACK);
      }
    }
    x += width + s.gap;
  }
}

function numberCenter(d, str, cx, y, s) {
  drawNumber(d, str, Math.round(cx - numberWidth(str, s) / 2), y, s);
}

// ---------------------------------------------------------------- helpers

function label(d, str, cx, y) {
  d.setTextColor(BLACK);
  d.setTextSize(1);
  d.setCursor(Math.round(cx - (str.length * 6 - 1) / 2), y);
  d.print(str);
}

function pad2(n) { return (n < 10 ? '0' : '') + n; }

function formatYards(yards) {
  if (yards < 0) return '---';
  return yards > 9999 ? '----' : String(yards);
}

// A small label on top and one large yardage.
function bigYards(d, title, yards) {
  const str = formatYards(yards);
  label(d, title, 32, 1);
  numberCenter(d, str, 32, 12, str.length > 3 ? NUM_BIG_4 : NUM_BIG);
}

// A label on the left and a number on the right. Two of these fit.
function row(d, title, str, y) {
  d.setTextColor(BLACK);
  d.setTextSize(1);
  d.setCursor(2, y + 4);
  d.print(title);
  const style = str.length > 3 && !str.includes(':') ? NUM_ROW_4 : NUM_ROW;
  drawNumber(d, str, Math.round(62 - numberWidth(str, style)), y, style);
}

function clockTime(t) {
  return t === null ? '--' : (t.hour % 12 || 12) + ':' + pad2(t.minute);
}

// ------------------------------------------------------------------ pages

// At rest the window is simply the date.
function drawDate(d, data) {
  numberCenter(d, String(data.day), 32, 7, NUM_DATE);
}

function drawCenter(d, data) {
  bigYards(d, data.fix === 'fix' ? 'CENTER' : 'NO GPS', data.centerYards);
}

// Yards to the center with the slope counted in. Never shown as the plain yards.
function drawPlaysLike(d, data) {
  bigYards(d, data.fix === 'fix' ? 'PLAYS LIKE' : 'NO GPS', data.playsLikeYards);
}

function drawFrontBack(d, data) {
  row(d, 'BACK', formatYards(data.backYards), 2);
  row(d, 'FRNT', formatYards(data.frontYards), 20);
}

function drawShot(d, data) {
  bigYards(d, data.fix === 'fix' ? 'LAST SHOT' : 'NO GPS', data.lastShotYards);
}

function drawHole(d, data) {
  label(d, 'HOLE', 17, 1);
  numberCenter(d, String(data.hole), 17, 12, NUM_MEDIUM);
  label(d, 'PAR', 48, 1);
  numberCenter(d, data.par > 0 ? String(data.par) : '-', 48, 12, NUM_MEDIUM);
}

function drawSunset(d, data) {
  if (data.minutesToSunset < 0) {
    label(d, 'NO SUNSET', 32, 14);
    return;
  }
  label(d, 'SUNSET IN', 32, 1);
  const s = NUM_MEDIUM;
  const hours = String(Math.floor(data.minutesToSunset / 60));
  const minutes = pad2(data.minutesToSunset % 60);
  const hoursW = numberWidth(hours, s);
  const x = Math.round((64 - hoursW - 10 - numberWidth(minutes, s)) / 2);
  drawNumber(d, hours, x, 12, s);
  label(d, 'h', Math.round(x + hoursW + 4.5), 27);
  drawNumber(d, minutes, Math.round(x + hoursW + 10), 12, s);
}

function drawSunTimes(d, data) {
  row(d, 'SET', clockTime(data.sunset), 2);
  row(d, 'RISE', clockTime(data.sunrise), 20);
}

function drawPosition(d, data) {
  if (data.fix !== 'fix') {
    label(d, data.fix === 'search' ? 'SEARCHING' : 'NO GPS', 32, 14);
    return;
  }
  label(d, data.sats + ' SATS', 32, 2);
  label(d, Math.abs(data.lat).toFixed(4) + (data.lat < 0 ? ' S' : ' N'), 32, 14);
  label(d, Math.abs(data.lon).toFixed(4) + (data.lon < 0 ? ' W' : ' E'), 32, 25);
}

// An arrow with its middle at cx, cy. angle: 0 points up, 90 right.
function drawArrow(d, cx, cy, size, angle) {
  const a = toRad(angle);
  const line = (x0, y0, x1, y1) => {
    for (let y = 0; y < LCD_HEIGHT; y++) {
      for (let x = 0; x < LCD_WIDTH; x++) {
        if (distanceToSegment(x + 0.5, y + 0.5, x0, y0, x1, y1) <= 1.3) d.drawPixel(x, y, BLACK);
      }
    }
  };
  const at = (x, y) => [cx + (x * Math.cos(a) - y * Math.sin(a)) * size, cy + (x * Math.sin(a) + y * Math.cos(a)) * size];
  line(...at(0, 1), ...at(0, -1));
  line(...at(0, -1), ...at(-0.65, -0.3));
  line(...at(0, -1), ...at(0.65, -0.3));
}

// The next bend in the hole: how far, and which way it turns.
function drawBend(d, data) {
  if (data.fix !== 'fix') { label(d, 'NO GPS', 32, 14); return; }
  if (!data.bend) { label(d, 'STRAIGHT', 32, 9); label(d, 'TO GREEN', 32, 20); return; }
  const str = formatYards(Math.round(data.bend.yards));
  label(d, 'BEND', 22, 1);
  numberCenter(d, str, 22, 12, str.length > 3 ? NUM_ROW_4 : NUM_MEDIUM);
  drawArrow(d, 53, 20, 9, Math.max(-120, Math.min(120, data.bend.turn)));
}

// Minutes per hole so far, and when you would finish at that pace.
function drawPace(d, data) {
  row(d, 'PACE', data.pace ? String(Math.min(99, Math.round(data.pace.minutes))) : '--', 2);
  row(d, 'DONE', data.pace ? clockTime(data.pace.finish) : '--', 20);
}

// This round, or the last one you finished.
function drawRound(d, data) {
  row(d, 'SHOT', data.round ? String(data.round.shots) : '--', 2);
  row(d, 'LONG', data.round ? formatYards(data.round.longest) : '--', 20);
}

function drawSteps(d, data) {
  const str = String(Math.min(99999, data.steps));
  label(d, 'STEPS', 32, 1);
  numberCenter(d, str, 32, 12, str.length > 4 ? { ...NUM_BIG_4, w: 10, t: 2.4 } : str.length > 3 ? NUM_BIG_4 : NUM_BIG);
}

function drawBattery(d, data) {
  const str = String(data.battery);
  label(d, !data.onUsb ? 'BATTERY' : data.battery < 100 ? 'CHARGING' : 'CHARGED', 32, 1);
  const wide = numberWidth(str, NUM_BIG), x = Math.round((64 - wide - 7) / 2);
  drawNumber(d, str, x, 12, NUM_BIG);
  label(d, '%', Math.round(x + wide + 4.5), 28);
}

function drawTimer(d, data) {
  const { seconds, setting, paused, blink } = data.timer; // setting: 'min', 'sec' or null
  label(d, setting ? 'SET ' + setting.toUpperCase() : paused ? 'PAUSED' : 'TIMER', 32, 1);
  const s = NUM_MEDIUM;
  const parts = [['min', String(Math.floor(seconds / 60))], ['', ':'], ['sec', pad2(seconds % 60)]];
  let x = Math.round(32 - numberWidth(parts.map((p) => p[1]).join(''), s) / 2);
  for (const [name, str] of parts) {
    if (!(blink && name === setting)) drawNumber(d, str, x, 12, s); // the part you are setting flashes
    x += numberWidth(str, s) + s.gap;
  }
}

// A classic moon phase: the moon rises from behind the left hump, stands clear
// when full, and sinks behind the right one. Our own drawing, one color only.
const MOON_R = 8;
const HUMPS = [{ x: 11, y: 37, r: 15 }, { x: 53, y: 37, r: 15 }];
const STARS = [[20, 10], [14, 17], [26, 17], [32, 27], [27, 6], [37, 6], [44, 10], [50, 17], [38, 18]];
const inCircle = (x, y, c, r) => (x - c.x) ** 2 + (y - c.y) ** 2 <= r * r;
const inSky = (x, y) => y < 34 && ((x - 32) / 31) ** 2 + ((y - 34) / 33) ** 2 <= 1;
const behindHump = (x, y) => HUMPS.some((h) => inCircle(x, y, h, h.r));

// Where the moon sits, from t = 0 (hidden on the left) to 1 (hidden on the right).
const moonAt = (t) => ({ x: 32 - 21 * Math.cos(Math.PI * t), y: 37 - 23 * Math.sin(Math.PI * t) });

function moonShowing(t) { // the share of it that is not behind a hump
  const c = moonAt(t);
  let all = 0, seen = 0;
  for (let y = Math.floor(c.y - MOON_R); y <= c.y + MOON_R; y++) {
    for (let x = Math.floor(c.x - MOON_R); x <= c.x + MOON_R; x++) {
      if (!inCircle(x, y, c, MOON_R)) continue;
      all++;
      if (!behindHump(x, y) && inSky(x, y)) seen++;
    }
  }
  return seen / all;
}

// Place it so that the part you see matches the part of the real moon that is lit.
function moonSpot(phase) {
  const lit = (1 - Math.cos(2 * Math.PI * phase)) / 2;
  if (lit > 0.98) return moonAt(0.5);
  let t = 0;
  while (t < 0.5 && moonShowing(t) < lit) t += 0.01;
  return moonAt(phase < 0.5 ? t : 1 - t);
}

function drawMoon(d, data) {
  const c = moonSpot(data.moon);
  const craters = [{ x: c.x - 3, y: c.y - 2, r: 1.5 }, { x: c.x + 3, y: c.y + 1, r: 1.1 }, { x: c.x - 1, y: c.y + 4, r: 0.8 }];
  for (let y = 0; y < LCD_HEIGHT; y++) {
    for (let x = 0; x < LCD_WIDTH; x++) {
      if (!inSky(x, y)) continue;
      const hump = behindHump(x, y);
      // the edges of the sky and of the humps
      const edge = [[1, 0], [-1, 0], [0, -1], [0, 1]].some(([dx, dy]) => (hump
        ? !behindHump(x + dx, y + dy) : !inSky(x + dx, y + dy)));
      const moon = !hump && inCircle(x, y, c, MOON_R) && !craters.some((k) => inCircle(x, y, k, k.r));
      if (edge || moon) d.drawPixel(x, y, BLACK);
    }
  }
  STARS.forEach(([x, y], i) => {
    if (behindHump(x, y) || inCircle(x, y, c, MOON_R + 2.5)) return;
    d.drawPixel(x, y, BLACK);
    if (i % 3 === 0) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) d.drawPixel(x + dx, y + dy, BLACK);
  });
}

// Yards back to the saved spot. The arrow needs you to be walking, because the
// watch has no compass: GPS only knows which way you are moving.
function drawCar(d, data) {
  if (!data.car) { label(d, 'MY CAR', 32, 3); label(d, 'HOLD TO', 32, 15); label(d, 'SAVE', 32, 25); return; }
  if (data.car.status === 'here') { label(d, 'YOUR CAR', 32, 9); label(d, 'IS HERE', 32, 20); return; }
  if (data.car.status === 'finding') { label(d, 'MY CAR', 32, 3); label(d, 'FINDING', 32, 15); label(d, 'GPS...', 32, 25); return; }
  if (data.fix !== 'fix') { label(d, 'NO GPS', 32, 14); return; }
  const str = formatYards(data.car.yards);
  if (data.car.arrow === null) { bigYards(d, 'MY CAR', data.car.yards); return; }
  label(d, 'MY CAR', 22, 1);
  numberCenter(d, str, 21, 12, str.length > 3 ? NUM_ROW_4 : NUM_MEDIUM);
  drawArrow(d, 53, 20, 9, data.car.arrow);
}

const message = (...lines) => (d) => lines.forEach((text, i) => label(d, text, 32, 19 - lines.length * 5 + i * 11));
const drawMarked = message('MARKED');
const drawMarkDeleted = message('DELETED');
const drawNothingToDelete = message('NO SHOTS');
const drawNoFix = message('NO GPS');
const drawGolfMode = message('GOLF', 'MODE');
const drawEverydayMode = message('EVERYDAY', 'MODE');
const drawCarSaved = message('CAR SAVED');
const drawSavingCar = message('SAVING', 'YOUR SPOT');
const drawTimeUp = message('TIME IS UP');
const drawLowBattery = (d, data) => message('BATTERY', `LOW ${data.battery}%`)(d);
const drawRoundSaved = message('ROUND', 'SAVED');
const drawFinding = message('FINDING', 'COURSE');
const drawNoCourse = message('NO COURSE', 'NEARBY');
const drawGoToTee = message('WALK TO', 'A TEE');
// The course it found. more: there is another one here, so the bottom pusher can switch.
const drawFound = (lines, hole, more) => (d) => {
  const all = [...lines, 'HOLE ' + hole, ...(more ? ['LOWER=NEXT'] : [])];
  const step = all.length > 3 ? 9 : 11;
  all.forEach((text, i) => label(d, text, 32, Math.round(18 - all.length * step / 2) + 1 + i * step));
};

// Each press of the bottom pusher shows the next page. The first one comes up first.
const GOLF_PAGES = [
  { name: 'CENTER', draw: drawCenter },
  { name: 'FRONT/BACK', draw: drawFrontBack },
  { name: 'BEND', draw: drawBend },
  { name: 'LAST SHOT', draw: drawShot },
  { name: 'HOLE', draw: drawHole },
  { name: 'PACE', draw: drawPace },
  { name: 'ROUND', draw: drawRound },
  { name: 'SUNSET', draw: drawSunset },
  { name: 'SUN TIMES', draw: drawSunTimes },
  { name: 'GPS', draw: drawPosition },
  { name: 'BATTERY', draw: drawBattery },
];
// With slope switched on. Golf's rules don't allow that in a round unless a local rule does, so it starts off.
const SLOPE_PAGES = [GOLF_PAGES[0], { name: 'PLAYS LIKE', draw: drawPlaysLike }, ...GOLF_PAGES.slice(1)];
// Golf mode with no course loaded, for hiking.
const TRAIL_PAGES = ['SUNSET', 'SUN TIMES', 'LAST SHOT', 'GPS', 'BATTERY'].map((name) => GOLF_PAGES.find((p) => p.name === name));
const EVERYDAY_PAGES = [
  { name: 'STEPS', draw: drawSteps },
  { name: 'MY CAR', draw: drawCar },
  { name: 'TIMER', draw: drawTimer },
  { name: 'MOON', draw: drawMoon },
  { name: 'SUNSET', draw: drawSunset },
  { name: 'BATTERY', draw: drawBattery },
];
