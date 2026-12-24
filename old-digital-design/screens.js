// screens.js - every screen layout lives here.
//
// The LCD is 168 wide x 144 tall. (0,0) is the top-left pixel.
// Each screen function gets:
//   d    - the display (Adafruit GFX style calls, see gfx.js)
//   data - plain values to show (built by buildData() in app.js)
// A value of -1 means "not available".

const MARGIN = 6;
const RIGHT = LCD_WIDTH - MARGIN;

// ---------------------------------------------------------------- helpers

function pad2(n) { return (n < 10 ? '0' : '') + n; }

// Pixel width of text, without the blank column after the last character.
function textWidth(str, size) { return str.length * 6 * size - size; }

function printAt(d, str, x, y, size) {
  d.setTextColor(BLACK);
  d.setTextSize(size);
  d.setCursor(x, y);
  d.print(str);
}

function printRight(d, str, rightX, y, size) {
  printAt(d, str, rightX - textWidth(str, size), y, size);
}

function printCenter(d, str, y, size) {
  printAt(d, str, Math.floor((LCD_WIDTH - textWidth(str, size)) / 2), y, size);
}

// ------------------------------------------------------- 7-segment digits
//
//    aaa       One bit per segment: a=1 b=2 c=4 d=8 e=16 f=32 g=64
//   f   b
//    ggg
//   e   c
//    ddd

const SEGMENTS = {
  '0': 0x3F, '1': 0x06, '2': 0x5B, '3': 0x4F, '4': 0x66,
  '5': 0x6D, '6': 0x7D, '7': 0x07, '8': 0x7F, '9': 0x6F,
  '-': 0x40, ' ': 0x00,
};

// Segments are stacks of 1-pixel rectangles with pointed ends.
function segmentH(d, x0, x1, cy, t) {
  const half = (t - 1) / 2;
  for (let k = -half; k <= half; k++) {
    const inset = 1 + Math.abs(k);
    d.fillRect(x0 + inset, cy + k, x1 - x0 + 1 - 2 * inset, 1, BLACK);
  }
}

function segmentV(d, cx, y0, y1, t) {
  const half = (t - 1) / 2;
  for (let k = -half; k <= half; k++) {
    const inset = 1 + Math.abs(k);
    d.fillRect(cx + k, y0 + inset, 1, y1 - y0 + 1 - 2 * inset, BLACK);
  }
}

// One digit in a w x h box. t is the segment thickness and must be odd.
function drawDigit(d, ch, x, y, w, h, t) {
  const bits = SEGMENTS[ch] || 0;
  const half = (t - 1) / 2;
  const left = x + half, right = x + w - 1 - half;
  const top = y + half, bottom = y + h - 1 - half;
  const middle = Math.floor((top + bottom) / 2);
  if (bits & 1) segmentH(d, left, right, top, t);
  if (bits & 2) segmentV(d, right, top, middle, t);
  if (bits & 4) segmentV(d, right, middle, bottom, t);
  if (bits & 8) segmentH(d, left, right, bottom, t);
  if (bits & 16) segmentV(d, left, middle, bottom, t);
  if (bits & 32) segmentV(d, left, top, middle, t);
  if (bits & 64) segmentH(d, left, right, middle, t);
}

// Digit styles: w/h = digit size, t = thickness (odd), gap = space between.
const DIGITS_TIME   = { w: 32, h: 60, t: 7, gap: 4 };
const DIGITS_SUNSET = { w: 26, h: 48, t: 5, gap: 4 };
const DIGITS_CENTER = { w: 30, h: 60, t: 7, gap: 4 };
const DIGITS_SMALL  = { w: 14, h: 24, t: 3, gap: 3 };
// Narrower versions for 4 digits (1000 yards and up)
const DIGITS_CENTER_4 = { w: 22, h: 60, t: 7, gap: 4 };
const DIGITS_SMALL_4  = { w: 10, h: 24, t: 3, gap: 3 };

// Width of a string of digits. A ':' is only as wide as the thickness.
function digitsWidth(str, s) {
  let width = 0;
  for (const ch of str) width += (ch === ':' ? s.t : s.w) + s.gap;
  return width - s.gap;
}

function drawDigits(d, str, x, y, s) {
  for (const ch of str) {
    if (ch === ':') {
      d.fillRect(x, y + Math.floor(s.h * 0.3), s.t, s.t, BLACK);
      d.fillRect(x, y + Math.floor(s.h * 0.62), s.t, s.t, BLACK);
      x += s.t + s.gap;
    } else {
      drawDigit(d, ch, x, y, s.w, s.h, s.t);
      x += s.w + s.gap;
    }
  }
}

function drawDigitsRight(d, str, rightX, y, s) {
  drawDigits(d, str, rightX - digitsWidth(str, s), y, s);
}

// ------------------------------------------------------------ shared parts

// GPS icon, centered on cx,cy: solid dot = fix, empty ring = searching,
// ring with a slash = GPS off / no fix.
function drawGpsIcon(d, cx, cy, fix) {
  d.drawCircle(cx, cy, 5, BLACK);
  d.drawFastVLine(cx, cy - 8, 3, BLACK);
  d.drawFastVLine(cx, cy + 6, 3, BLACK);
  d.drawFastHLine(cx - 8, cy, 3, BLACK);
  d.drawFastHLine(cx + 6, cy, 3, BLACK);
  if (fix === 'fix') d.fillCircle(cx, cy, 2, BLACK);
  if (fix === 'none') d.drawLine(cx - 6, cy + 6, cx + 6, cy - 6, BLACK);
}

function drawHeader(d, title, data) {
  printAt(d, title, MARGIN, 5, 2);
  drawGpsIcon(d, 153, 11, data.fix);
  d.drawFastHLine(0, 24, LCD_WIDTH, BLACK);
}

function formatTime(t, use24h) {
  if (t === null) return '--:--';
  if (use24h) return pad2(t.hour) + ':' + pad2(t.minute);
  return (t.hour % 12 || 12) + ':' + pad2(t.minute) + (t.hour < 12 ? ' AM' : ' PM');
}

// Yards as digits, or dashes when missing or too large for the screen.
function formatYards(yards) {
  if (yards < 0) return '---';
  if (yards > 9999) return '----';
  return String(yards);
}

// Right-aligned yards, switching to the narrow digits when there are four.
function drawYards(d, yards, rightX, y, style, narrowStyle) {
  const str = formatYards(yards);
  drawDigitsRight(d, str, rightX, y, str.length > 3 ? narrowStyle : style);
}

// ---------------------------------------------------------------- screens

const DAY_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

function drawTimeScreen(d, data) {
  // Top row: day, month-day, GPS icon
  drawHeader(d, DAY_NAMES[data.weekday], data);
  printAt(d, pad2(data.month) + '-' + pad2(data.day), 66, 5, 2);

  // Big HH:MM
  let hour = pad2(data.time.hour);
  if (!data.use24h) {
    const h12 = data.time.hour % 12 || 12;
    hour = (h12 < 10 ? ' ' : '') + h12;
  }
  drawDigits(d, hour + ':' + pad2(data.time.minute), 8, 36, DIGITS_TIME);

  // Bottom row: AM/PM and seconds
  if (!data.use24h) printAt(d, data.time.hour < 12 ? 'AM' : 'PM', 8, 118, 2);
  drawDigitsRight(d, pad2(data.second), 160, 109, DIGITS_SMALL);
}

function drawSunsetScreen(d, data) {
  drawHeader(d, 'SUNSET IN', data);

  if (data.minutesToSunset < 0) {
    printCenter(d, 'NO SUNSET', 50, 2);
  } else {
    // "1h 42m", centered as one group
    const s = DIGITS_SUNSET;
    const y = 34;
    const unitY = y + s.h - 14; // bottoms of the letters line up with the digits
    const hours = String(Math.floor(data.minutesToSunset / 60));
    const minutes = pad2(data.minutesToSunset % 60);
    const hoursW = digitsWidth(hours, s);
    const minutesW = digitsWidth(minutes, s);
    const total = hoursW + 4 + 10 + 8 + minutesW + 4 + 10;
    let x = Math.floor((LCD_WIDTH - total) / 2);
    drawDigits(d, hours, x, y, s);
    x += hoursW + 4;
    printAt(d, 'h', x, unitY, 2);
    x += 10 + 8;
    drawDigits(d, minutes, x, y, s);
    x += minutesW + 4;
    printAt(d, 'm', x, unitY, 2);
  }

  d.drawFastHLine(0, 92, LCD_WIDTH, BLACK);
  printAt(d, 'SET', MARGIN, 100, 2);
  printRight(d, formatTime(data.sunset, data.use24h), RIGHT, 100, 2);
  printAt(d, 'RISE', MARGIN, 122, 2);
  printRight(d, formatTime(data.sunrise, data.use24h), RIGHT, 122, 2);
}

function drawGolfScreen(d, data) {
  drawHeader(d, 'HOLE ' + data.hole, data);
  if (data.par > 0) printAt(d, 'PAR ' + data.par, 98, 9, 1);

  // Yards to the green: center on the left, back over front on the right
  printAt(d, 'CENTER YD', MARGIN, 29, 1);
  drawYards(d, data.centerYards, 104, 40, DIGITS_CENTER, DIGITS_CENTER_4);
  printAt(d, 'BACK', 114, 29, 1);
  drawYards(d, data.backYards, RIGHT, 39, DIGITS_SMALL, DIGITS_SMALL_4);
  printAt(d, 'FRONT', 114, 67, 1);
  drawYards(d, data.frontYards, RIGHT, 77, DIGITS_SMALL, DIGITS_SMALL_4);

  // Distance from the last MARK
  d.drawFastHLine(0, 106, LCD_WIDTH, BLACK);
  printAt(d, data.message || 'LAST SHOT', MARGIN, 122, 1);
  drawYards(d, data.lastShotYards, 143, 114, DIGITS_SMALL, DIGITS_SMALL_4);
  printAt(d, 'YD', 149, 131, 1);
}

function drawGpsScreen(d, data) {
  drawHeader(d, 'GPS', data);

  const hasFix = data.fix === 'fix';
  const lat = Math.abs(data.lat).toFixed(5) + (data.lat < 0 ? ' S' : ' N');
  const lon = Math.abs(data.lon).toFixed(5) + (data.lon < 0 ? ' W' : ' E');

  printAt(d, 'LAT', MARGIN, 30, 1);
  printAt(d, hasFix ? lat : '--.-----', MARGIN, 40, 2);
  printAt(d, 'LONG', MARGIN, 62, 1);
  printAt(d, hasFix ? lon : '---.-----', MARGIN, 72, 2);

  d.drawFastHLine(0, 94, LCD_WIDTH, BLACK);
  printAt(d, 'SATS', MARGIN, 102, 1);
  printAt(d, String(data.sats), MARGIN, 114, 2);
  printAt(d, 'STATUS', 66, 102, 1);
  const label = { fix: '3D FIX', search: 'SEARCH', none: 'NO FIX' }[data.fix];
  printAt(d, label, 66, 114, 2);
}

// MODE cycles through this list in order.
const SCREENS = [
  { name: 'TIME', draw: drawTimeScreen },
  { name: 'SUNSET', draw: drawSunsetScreen },
  { name: 'GOLF', draw: drawGolfScreen },
  { name: 'GPS', draw: drawGpsScreen },
];
