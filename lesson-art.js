// lesson-art.js - the small drawings in the Build lesson and the Do now tab. Our own drawings, made
// to match the makers' photos: where the pins, labels, reset button and pads are.
// Wrapped in a function, so its short names can't clash with the other files.

const { ART, art, drawGolfScreens, SKETCH } = (() => {
const INK = '#24282b', BOARD = '#26343d', GOLD = '#e3c565', METAL = '#b7bfc4', RED = '#d03a2f', GREEN = '#2e8b4f', BLUE = '#2f6fc0';
const pic = (w, h, body, title, words = '') => `<figure><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${title.replace(/<[^>]*>/g, '')}">${body}</svg><figcaption><b>${title}</b> ${words}</figcaption></figure>`;
const box = (x, y, w, h, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${more}/>`;
const say = (x, y, text, size = 10, color = INK, anchor = 'middle', more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}" ${more}>${text}</text>`;
const wirePath = (d, color, width = 3) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
// Numbered circles over a photo. With no radius there is a line to the spot instead of a circle.
const marks = (list) => list.map(([n, x, y, r, color, bx, by, k = 1]) => `${r ? `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-width="${16 * k}"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${color}" stroke-width="${9 * k}"/>` : ''}${
  r && Math.hypot(bx - x, by - y) < r ? '' : (() => { const d = Math.hypot(bx - x, by - y) || 1; return `<path d="M${bx} ${by}L${(x + (bx - x) * r / d).toFixed(1)} ${(y + (by - y) * r / d).toFixed(1)}" stroke="${color}" stroke-width="${8 * k}"/>`; })()
}<circle cx="${bx}" cy="${by}" r="${38 * k}" fill="${color}" stroke="#fff" stroke-width="${6 * k}"/>${say(bx, by + 17 * k, n, 48 * k, '#fff', 'middle', 'font-weight="700"')}`).join('');
const PHOTO_SIZE = { back: [1000, 803], front: [800, 800] };
const photo = (side, view, list, title, words) => `<figure><svg viewBox="${view}" role="img" aria-label="${title}"><image href="photos/parts/miyota-${side}.jpg" width="${PHOTO_SIZE[side][0]}" height="${PHOTO_SIZE[side][1]}"/>${marks(list)}</svg><figcaption><b>${title}</b> ${words}</figcaption></figure>`;
const pointer = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${RED}" stroke-width="1.6"/><circle cx="${x2}" cy="${y2}" r="2.6" fill="${RED}"/>`;

// A small board with seven pins down each side, seen from above.
function pinBoard(x, y, left, right, middle, k = 1) {
  const pins = (names, px, tx, anchor) => names.map((n, i) => `<circle cx="${px}" cy="${16 + i * 13}" r="3" fill="${GOLD}"/>${n ? say(tx, 19 + i * 13, n, 7.5, '#fff', anchor) : ''}`).join('');
  return `<g transform="translate(${x} ${y}) scale(${k})">${box(0, 0, 90, 110, BOARD, 'rx="7"')}${pins(left, 7, 13, 'start')}${pins(right, 83, 77, 'end')}${middle}</g>`;
}
const none = Array(7).fill('');
const usbSocket = box(29, -12, 32, 27, METAL, 'rx="4" stroke="#8c9196"');
const xiaoTop = (x, y, k) => pinBoard(x, y, ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6'], ['5V', 'GND', '3V3', 'D10', 'D9', 'D8', 'D7'],
  `${usbSocket}${box(30, 28, 30, 52, '#d9dee1', 'rx="3"')}${say(45, 57, 'XIAO', 8)}${box(14, 2, 10, 8, '#fff', 'rx="1.5"')}<circle cx="19" cy="6" r="2.5" fill="#777"/><circle cx="68" cy="6" r="2.5" fill="#7bd88f"/>`, k);
const xiaoBack = (x, y, k, wires = '') => pinBoard(x, y, none, none,
  `${usbSocket}${box(62, 38, 12, 9, GOLD)}${box(62, 51, 12, 9, GOLD)}${say(59, 46, '&#8722;', 11, '#fff', 'end')}${say(59, 60, '+', 11, '#fff', 'end')}${say(60, 73, 'BAT', 8, '#fff')}${wires}`, k);
const GPS_LEFT = ['WUP', 'D1', 'RST', 'D3', 'D4', 'D5', 'RX'], GPS_RIGHT = ['5V', 'GND', '3V3', 'D10', 'D9', 'D8', 'TX'];
const gpsLabels = (x, y, k) => pinBoard(x, y, GPS_LEFT, GPS_RIGHT, `${box(33, 30, 24, 24, '#eee', 'rx="3"')}<path d="M80 3l5 7h-10z" fill="#fff"/>`, k);
const gpsChips = (x, y, k) => pinBoard(x, y, none, none, `${box(22, 34, 46, 46, METAL, 'rx="2"')}${say(45, 60, 'L76K', 9)}<circle cx="34" cy="12" r="6" fill="${GOLD}"/><circle cx="34" cy="12" r="2" fill="#8a6d1e"/>${say(62, 15, 'ANT', 7, '#fff')}`, k);

// Step 4 pieces. In this code, legs are numbered from the chip side with ANT at the top: 1 to 7 down the left, 8 to 14 down the right.
const sevens = [0, 1, 2, 3, 4, 5, 6];
const ALL_LEGS = Array.from({ length: 14 }, (_, i) => i + 1);
const GPS_ORDER = [1, 14, 7, 8, 4, 11, 2, 13, 6, 9, 3, 12, 5, 10];
const legAt = (leg) => [leg < 8 ? 7 : 83, 16 + ((leg - 1) % 7) * 13];
const gpsFront = (x, y, k = 1, { legs = false, done = [], circle = [] } = {}) => `<g transform="translate(${x} ${y}) scale(${k})">${box(0, 0, 90, 110, INK, 'rx="6"')}${box(22, 38, 46, 48, '#c9b588', 'rx="2" stroke="#8c7a4c"')}${say(45, 65, 'metal chip', 7.5)}${sevens.map((i) => box(24 + i * 6, 34, 3.5, 5, '#e8ebed') + box(24 + i * 6, 85, 3.5, 5, '#e8ebed')).join('')}${box(25, 6, 17, 15, '#d8d2bd', 'rx="2"')}<circle cx="33.5" cy="13.500" r="5" fill="${GOLD}" stroke="#8a6d1e"/><circle cx="33.500" cy="13.500" r="1.500" fill="#8a6d1e"/>${say(53, 16, 'ANT', 7.5, '#fff')}${ALL_LEGS.map((leg) => {
  const [a, b] = legAt(leg);
  return done.includes(leg) ? `<circle cx="${a}" cy="${b}" r="5" fill="#dfe4e7" stroke="#8c9196"/>${box(a - 1.5, b - 1.5, 3, 3, GOLD)}` : `<circle cx="${a}" cy="${b}" r="5" fill="${GOLD}"/>${legs ? box(a - 2, b - 2, 4, 4, '#fff6cf', 'stroke="#8a6d1e" stroke-width=".8"') : `<circle cx="${a}" cy="${b}" r="2.2" fill="#222"/>`}`;
}).join('')}${circle.map((leg) => { const [a, b] = legAt(leg); return `<circle cx="${a}" cy="${b}" r="9" fill="none" stroke="${RED}" stroke-width="2.500"/>`; }).join('')}</g>`;
const stripSide = (x, y) => `${sevens.map((i) => box(x + 8 + i * 17, y, 4, 26, GOLD)).join('')}${box(x, y + 24, 124, 32, INK, 'rx="2"')}`;
const antenna = (x, y) => `${box(x, y, 62, 62, '#e6e08f', 'rx="7" stroke="#b9b35f"')}${box(x + 9, y + 9, 44, 44, '#f1f2ef', 'rx="3" stroke="#c9ced1"')}<circle cx="${x + 31}" cy="${y + 31}" r="5" fill="#b7bfc4"/>`;
const tape = (x, y, w, h) => box(x, y, w, h, '#7db4dc', 'opacity=".9" stroke="#4f8ab5"');
const arrow = (x1, y1, x2, y2) => { const t = Math.atan2(y2 - y1, x2 - x1), p = (d) => `${(x2 - 8 * Math.cos(t + d)).toFixed(1)} ${(y2 - 8 * Math.sin(t + d)).toFixed(1)}`; return `<path d="M${x1} ${y1}L${x2} ${y2}M${p(0.6)}L${x2} ${y2}L${p(-0.6)}" fill="none" stroke="${RED}" stroke-width="2.500"/>`; };
// The board seen from its short end, chip on top. wrong: strips pushed in from the chip side. lean: degrees for the right strip.
const endView = (dy, strips, wrong = false, lean = 0) => `<g transform="translate(0 ${dy})">${[80, 160].slice(0, strips).map((x, i) => `<g transform="rotate(${i ? lean : 0} ${x} 71)${wrong ? ` translate(0 142) scale(1 -1)` : ''}">${box(x - 2, 44, 4, 40, GOLD)}${box(x - 8, 76, 16, 34, INK, 'rx="1"')}</g>`).join('')}${box(66, 66, 108, 10, '#3b4b55')}${box(98, 55, 44, 11, '#c9b588', 'stroke="#8c7a4c"')}${strips < 2 ? box(156, 65, 8, 12, '#fff', `stroke="${GOLD}" stroke-width="2"`) : ''}</g>`;
const ironTip = (x, y, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M0 0L14-6H34V6H14Z" fill="#c08a4a"/>${box(34, -10, 70, 20, '#2f7d5a', 'rx="6"')}</g>`;
// One leg, big: the ring, the leg, and where the iron and solder go.
const closeUp = (stage) => `${box(10, 104, 220, 18, '#3b4b55')}${box(94, 99, 52, 6, GOLD)}${stage === 'heat' ? '' : `<path d="M${stage === 'feed' ? '100 100Q110 92 113 70' : '94 100Q110 92 113 52'}H127Q${stage === 'feed' ? '130 92 140 100' : '130 92 146 100'}Z" fill="#cfd4d8" stroke="#8c9196"/>`}${box(115, 36, 10, 88, GOLD, 'stroke="#8a6d1e"')}${box(98, 122, 44, 30, INK)}${stage === 'lift' ? `${ironTip(152, 58, -40)}${say(52, 30, '1. Solder', 12)}${say(52, 45, 'away', 12)}${say(52, 72, '2. Iron', 12)}${say(52, 87, 'up', 12)}` : ironTip(127, 97, -40)}${stage === 'feed' ? `${wirePath('M108 90Q70 74 30 70', '#9aa3a9', 5)}${say(44, 58, 'Solder', 12)}` : ''}${stage === 'heat' ? `${say(50, 30, 'Leg', 12, RED)}${pointer(64, 28, 114, 46)}${say(44, 78, 'Gold ring', 12, RED)}${pointer(58, 84, 98, 101)}` : ''}`;
const longSide = (joints, words, color) => `${box(20, 92, 200, 14, '#3b4b55')}${sevens.map((i) => { const x = 36 + i * 28; return `${box(x - 9, 89, 18, 4, GOLD)}${box(x - 2.5, 56, 5, 40, GOLD, 'stroke="#8a6d1e" stroke-width=".6"')}${joints[i] === 'ok' ? `<path d="M${x - 9} 90Q${x - 3} 84 ${x - 2.5} 68H${x + 2.5}Q${x + 3} 84 ${x + 9} 90Z" fill="#dfe4e7" stroke="#8c9196"/>` : joints[i] === 'little' ? `<ellipse cx="${x + 4}" cy="87" rx="4" ry="3" fill="#dfe4e7" stroke="#8c9196"/>` : joints[i] === 'join' ? `<path d="M${x - 9} 90Q${x - 7} 66 ${x + 4} 68Q${x + 14} 76 ${x + 24} 68Q${x + 35} 66 ${x + 37} 90Z" fill="#dfe4e7" stroke="${RED}" stroke-width="2"/>` : ''}`; }).join('')}${box(24, 106, 192, 30, INK, 'rx="2"')}${say(120, 156, words, 12.500, color)}`;

const button = (x, y) => `${[[0, 8], [0, 34], [48, 8], [48, 34]].map(([a, b]) => box(x + a - 6, y + b - 2, 12, 4, METAL)).join('')}${box(x, y, 48, 42, '#4a5157', 'rx="4"')}<circle cx="${x + 24}" cy="${y + 21}" r="12" fill="#8b9399"/>`;
const buzzer = (x, y) => `${wirePath(`M${x} ${y}q30 14 26 44`, BLUE, 2)}${wirePath(`M${x + 4} ${y}q38 10 38 44`, RED, 2)}<circle cx="${x}" cy="${y}" r="17" fill="#cfd4d7" stroke="#8c9196"/>`;
// Slim with a bump at each end, like the real ones. half: how far the legs reach.
const resistorBody = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${box(-9, -3.5, 18, 7, '#d9bd8b')}<ellipse cx="-10" rx="4.500" ry="5" fill="#e3c800"/><ellipse cx="10" rx="4.500" ry="5" fill="#d9bd8b"/>${box(-4.5, -3.5, 2.6, 7, '#6a3fa0')}${box(1, -3.5, 2.6, 7, '#7a4a21')}${box(9, -4.7, 2.4, 9.4, '#b8922c')}</g>`;
const resistor = (x, y, half = 34) => `${box(x - half, y - 0.8, half * 2, 1.6, '#a9b0b4')}${resistorBody(x, y)}`;
// As they come: a row held by a paper strip at each end.
const resistorRow = (x, y, count, gap, half) => `${Array.from({ length: count }, (_, n) => `<g transform="rotate(90 ${x + n * gap} ${y})">${resistor(x + n * gap, y, half)}</g>`).join('')}${[-1, 1].map((d) => box(x - 8, y + d * half - 5, (count - 1) * gap + 16, 10, '#ead9a8', 'stroke="#cdb97f"')).join('')}`;
const diode = (x, y) => `${box(x - 34, y - 1, 68, 2, '#8c9196')}${box(x - 14, y - 5, 28, 10, '#d98b5a', 'rx="3"')}${box(x + 7, y - 5, 4, 10, '#111')}`;
const transistor = (x, y) => `${[-9, 0, 9].map((d) => box(x + d - 1, y + 14, 2, 30, '#8c9196')).join('')}<path d="M${x - 15} ${y + 15}V${y - 8}Q${x} ${y - 24} ${x + 15} ${y - 8}V${y + 15}Z" fill="${INK}"/>${box(x - 12, y - 6, 24, 18, '#3b4247')}${say(x, y + 6, '2222', 8, '#fff')}`;

// The meter this project uses, an AstroAI AM33B. Its dial has 20 settings, 18 degrees apart,
// clockwise from OFF. VOLTS and BEEP are the two we use.
const VOLTS = 17, BEEP = 9;
const YELLOW = '#f2c230', SHELL = '#d8382c', FACE = '#2b2f33';
const DIAL = ['OFF', '200', '600', '2000&#181;', '200m', '10', '1.5V', '9V', '12V', '&#8226;)))', '200', '2k', '20k', '200k', '20M', '200m', '2', '20', '200', '600'];
const around = (n, r) => [Math.sin(n * Math.PI / 10) * r, -Math.cos(n * Math.PI / 10) * r];
const dialYellow = (n) => n === 0 || (n > 2 && n < 6) || (n > 8 && n < 15);
const knob = (setting, r) => `<circle r="${r}" fill="#0f1113"/><g transform="rotate(${setting * 18})">${box(-r * 0.24, -r, r * 0.48, r * 2, '#33383c', `rx="${r * 0.12}"`)}<path d="M0 ${-r * 0.92}l${r * 0.17} ${r * 0.34}h${-r * 0.34}z" fill="#fff"/></g>`;
const ticks = (r1, r2, w) => DIAL.map((_, n) => { const [a, b] = around(n, r1), [c, d] = around(n, r2); return `<path d="M${a.toFixed(1)} ${b.toFixed(1)}L${c.toFixed(1)} ${d.toFixed(1)}" stroke="${dialYellow(n) ? YELLOW : '#e8ebed'}" stroke-width="${w}"/>`; }).join('');
const dcSign = (x, y, color) => `${say(x, y, 'V', 11, color)}${box(x + 5, y - 7, 10, 1.4, color)}${[0, 4, 8].map((d) => box(x + 5 + d, y - 4, 2.4, 1.4, color)).join('')}`;

// The whole meter, small. Its holes are at x 15, 39 and 63, y 112.
const meter = (x, y, reading, setting, tips = '') => `<g transform="translate(${x} ${y})">${box(0, 0, 78, 122, SHELL, 'rx="11"')}${box(5, 5, 68, 112, FACE, 'rx="8"')}${box(10, 9, 58, 23, '#a9b8a5', 'rx="2"')}${say(39, 27, reading, 16, INK, 'middle', 'font-family="monospace" font-weight="700"')}
  ${box(9, 35, 12, 7, YELLOW, 'rx="2.5"')}${box(57, 35, 12, 7, YELLOW, 'rx="2.5"')}<g transform="translate(39 65)">${ticks(20, 23, 1.6)}${knob(setting, 18)}</g>${setting === VOLTS ? say(13, 53, '20', 9, '#fff', 'middle', 'font-weight="700"') : say(59, 93, '&#8226;)))', 9, YELLOW, 'middle', 'font-weight="700"')}
  ${say(15, 104, '10A', 6, '#fff')}${say(39, 104, 'COM', 6, '#fff')}${say(63, 104, 'V&#937;', 6, '#fff')}<circle cx="15" cy="112" r="4" fill="#0b0c0d" stroke="#6c7176"/><circle cx="39" cy="112" r="4" fill="#0b0c0d" stroke="#6c7176"/><circle cx="63" cy="112" r="4" fill="#0b0c0d" stroke="#6c7176"/></g>${tips}`;

// The dial close up, with every setting named and the one to choose circled.
const bigDial = (setting) => {
  const [cx, cy] = around(setting, 88);
  return `${box(4, 4, 252, 222, FACE, 'rx="12"')}<g transform="translate(130 114)">${ticks(56, 64, 5)}${knob(setting, 51)}${DIAL.map((name, n) => {
    const [x, y] = around(n, n % 10 ? 88 : 80);
    return say(x.toFixed(1), (y + 4).toFixed(1), name, 11, n === setting ? '#fff' : dialYellow(n) ? YELLOW : '#e8ebed', 'middle', 'font-weight="700"');
  }).join('')}<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="14" fill="none" stroke="#3ddc84" stroke-width="3"/>${dcSign(-114, -40, '#e8ebed')}${say(72, -92, 'V~', 11, '#e8ebed')}${say(-90, 88, '&#937;', 13, YELLOW)}${say(112, -46, 'A', 11, YELLOW)}${say(92, 88, 'BATT', 10, '#e8ebed')}</g>`;
};

// The two leads, from the holes of a meter drawn at mx, my to the probes on its right.
const leads = (mx, my, blackX, redX, y) => {
  const [b, r, h] = [mx + 39, mx + 63, my + 112], side = mx + 84;
  const lead = (from, low, edge, high, x, color) => `${wirePath(`M${from} ${h}V${low - 4}Q${from} ${low} ${from + 4} ${low}H${edge - 4}Q${edge} ${low} ${edge} ${low - 4}V${high + 4}Q${edge} ${high} ${edge + 4} ${high}H${x - 4}Q${x} ${high} ${x} ${high + 4}V${y}`, color, 2.5)}<circle cx="${from}" cy="${h}" r="3.5" fill="${color}" stroke="#fff" stroke-width=".8"/>`;
  return lead(b, h + 24, side + 6, 24, blackX, INK) + lead(r, h + 18, side, 12, redX, RED);
};
const probe = (x, y, color) => `<path d="M${x} ${y}l4-10h-8z" fill="#8c9196"/>${box(x - 5, y - 42, 10, 32, color, 'rx="3"')}`;

const boardSide = box(0, 62, 170, 12, '#2f7d4f') + box(65, 59, 40, 4, '#d9a441') + box(81, 24, 8, 62, METAL);
const iron = (x, y) => `<g transform="translate(${x} ${y}) rotate(-42)">${box(0, -3, 26, 6, '#c9a46a')}${box(26, -8, 60, 16, BLUE, 'rx="5"')}</g>`;
const solderWire = (x, y) => wirePath(`M${x} ${y}q-22-22-50-24`, '#9aa3a9', 3);
const cone = '<path d="M67 59Q79 54 80 34H90Q91 54 103 59Z" fill="#cfd4d8" stroke="#8c9196"/>';

const terminal = (lines) => `<pre class="terminal">${lines.join('\n')}</pre>`;

// The drawings for the soldering practice in the Do now tab.
const solderArt = () => {
    const twist = `${wirePath('M54 46H66Q78 46 84 54T100 60T116 54T132 60T150 56', '#8c9196', 2.5)}${wirePath('M54 80H66Q78 78 84 64T100 54T116 62T132 54T150 62', '#a7adb1', 2.5)}`;
    const bodies = [46, 80].map((y) => `${wirePath(`M10 ${y}H54`, '#a7adb1', 2.5)}${resistorBody(35, y, 1.25)}`).join('');
    const shiny = `<path d="M99 58Q102 49 110 50T122 50Q130 50 133 58Q130 66 122 66T110 66Q102 67 99 58Z" fill="#dfe4e7" stroke="#8c9196"/>`;
    const lens = (x) => box(x, 48, 58, 38, '#d5e6f0', 'rx="14" stroke="#33506b" stroke-width="4"');
    const tape = box(26, 22, 18, 82, '#7db4dc', 'opacity=".88" stroke="#4f8ab5"');
    const pair = `${bodies}${twist}${tape}`;
    const ironAt = (x, y, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M0 0L12-4V4Z" fill="#c9a46a"/>${box(11, -4, 24, 8, '#c9a46a')}${box(35, -9, 66, 18, '#2f7d5a', 'rx="6"')}</g>`;
    const coil = (x, y) => Array.from({ length: 6 }, (_, n) => `<ellipse cx="${x + n * 9}" cy="${y - n * 5}" rx="5" ry="13" fill="none" stroke="#7d868c" stroke-width="2.5"/>`).join('');
    const stand = `${box(28, 112, 120, 9, '#5b646b', 'rx="3"')}${box(84, 90, 6, 24, '#5b646b')}`;
    const inStand = `${stand}${ironAt(54, 100, -29)}${coil(62, 95)}`;
    const kit = [
      pic(150, 100, ironAt(24, 48, 0), 'Soldering iron:', 'A hot metal tip on a handle. It heats the wires until solder melts on them.'),
      pic(150, 100, `<g transform="translate(-14 -28)">${stand}${coil(62, 95)}</g>`, 'Metal stand:', 'Holds the hot iron whenever it isn\'t in your hand. <b>Don\'t start without one.</b> The iron seems to be sold without it.'),
      pic(150, 100, `<circle cx="75" cy="48" r="32" fill="#b9c0c4"/><circle cx="75" cy="48" r="11" fill="#fff"/>${wirePath('M107 48q14 10 22 32', '#9aa3a9', 3)}`, 'Solder:', 'Soft metal wire. It melts, flows around the wires, then hardens and holds them together.'),
      pic(150, 100, `${resistor(75, 34, 58)}${resistor(75, 64, 58)}`, 'Two spare resistors:', 'Only something to practice on. Their bare metal legs are what you join.'),
      pic(150, 100, `${box(14, 34, 122, 34, '#c9a983', 'rx="3"')}${wirePath('M22 46h100M22 56h84', '#b8946a', 1.5)}`, 'Dry wood board or tile:', '<b>This is what you work on.</b> It protects the table from the heat.'),
      pic(150, 100, `<circle cx="75" cy="48" r="28" fill="#7db4dc" stroke="#4f8ab5"/><circle cx="75" cy="48" r="16" fill="#fff" stroke="#4f8ab5"/>`, 'Masking or painter\'s tape:', 'Holds the resistors still while your hands are busy. <b>Not</b> clear or electrical tape: those melt.'),
      pic(150, 100, `<ellipse cx="75" cy="66" rx="58" ry="12" fill="#fff" stroke="#aaa"/>${box(40, 38, 70, 26, '#dce9f2', 'rx="3" stroke="#a9bfce"')}${wirePath('M40 51H110', '#a9bfce', 1)}`, 'Damp paper towel, on a plate:', 'Only for wiping the iron\'s tip clean. <b>Never solder on it.</b> Fold it thick.'),
      pic(150, 100, `<g transform="translate(-35 -19)">${lens(46)}${lens(116)}${wirePath('M104 62H116', '#33506b', 4)}</g>`, 'Safety glasses:', 'Hot solder can spit.'),
    ];
    const steps = [
      pic(220, 150, `${resistorRow(34, 68, 8, 15, 44)}<g transform="rotate(90 186 68)">${resistor(186, 68, 38)}</g>${wirePath('M150 68h16m-6-5l6 5-6 5', RED, 2.5)}${say(110, 138, 'Take two out of the strips', 12)}`, 'Take out two resistors.', 'They come in a row, with a paper strip holding each end. Snip both legs right beside the paper. That only frees them: the paper is packaging, and nothing else was attached. Keep the legs long.'),
      pic(220, 150, `${bodies}${twist}${say(110, 116, 'Twist one leg from each', 12)}`, 'Twist two legs together.', 'Do this in your hands, with the iron unplugged. Hold the resistors side by side, cross one leg from each, and twist the <b>ends</b> together 3 times. The other two legs stay loose. This is practice, so they connect to nothing.'),
      pic(220, 150, `${box(6, 6, 208, 112, '#e4cfae', 'rx="4"')}${bodies}${twist}${box(26, 22, 18, 82, '#7db4dc', 'opacity=".88" stroke="#4f8ab5"')}${say(52, 20, 'Tape goes here,', 10.5, INK, 'start')}${say(52, 32, 'over both resistors', 10.5, INK, 'start')}${say(114, 86, 'No tape here', 11, RED)}<path d="M114 76V67" stroke="${RED}" stroke-width="1.6"/>${say(110, 136, 'The board, seen from above', 12)}`, 'Tape them to the board.', 'Lay them on the board. Put <b>one strip of masking or painter\'s tape</b> straight across the two colored bodies, and press both ends onto the wood. Keep the tape off the twisted wires, as far away as you can. Bend them up a little so they don\'t touch the board.'),
      pic(220, 150, `${lens(46)}${lens(116)}${wirePath('M104 62H116', '#33506b', 4)}${wirePath('M46 60L22 52M174 60L198 52', '#33506b', 4)}${say(110, 122, 'Window open', 14)}`, 'Glasses on.', 'Open a window. Tie back long hair, and keep paper, kids and pets away.'),
      pic(220, 150, `<path d="M4 72H36M184 72H216" stroke="${INK}" stroke-width="6"/><path d="M34 62L52 44H168L186 62V82L168 100H52L34 82Z" fill="#2f7d5a"/>${box(56, 54, 66, 36, '#f1f2ef', 'rx="3"')}${box(122, 54, 42, 36, INK, 'rx="3"')}${[0, 1, 2].map((n) => `<circle cx="${84 + n * 14}" cy="72" r="5" fill="#2f7d5a"/>`).join('')}${[0, 1, 2, 3, 4].map((n) => box(127 + n * 7.5, 62, 3, 9, '#cfd4d8')).join('')}${pointer(143, 26, 143, 60)}${say(143, 20, '5 heat settings', 12, RED)}${say(110, 128, 'Green box on the cord', 13)}`, 'Set the heat on the green box.', 'Yours has 5 settings. Choose the one closest to <b>400&deg;C</b> (750&deg;F). It may let you choose only after it is plugged in.'),
      pic(220, 150, `${inStand}`, 'Iron in the stand, then plug in.', 'Never plug it in while it lies on the table. Give it about 5 minutes to heat up.'),
      pic(220, 150, `${ironAt(20, 74, 0).replace('rotate(0)', 'scale(1.7)')}${say(48, 48, 'HOT', 15, RED, 'middle', 'font-weight="700"')}${say(136, 48, 'Hold here', 15, GREEN, 'middle', 'font-weight="700"')}${say(110, 122, 'All the metal burns, not just the tip', 12)}`, 'Hold it like a pencil.', 'Fingers only on the grip. The iron goes in one hand and the solder in the other.'),
      pic(220, 150, `${ironAt(84, 74, 20)}${wirePath('M20 40L84 73', '#9aa3a9', 4)}<circle cx="87" cy="75" r="6" fill="#eef2f4" stroke="#8c9196"/>${say(24, 30, 'Solder', 11, INK, 'start')}${say(66, 104, 'Shiny', 13, GREEN)}`, 'Is it hot? Touch solder to the tip.', 'It should melt right away and turn the tip shiny. If not, wait another minute. Then wipe the tip once on the damp towel. A hiss is normal.'),
      pic(220, 150, `${pair}${ironAt(112, 62, 60)}`, 'Heat the twist.', 'Lay the side of the tip against the twisted part, touching <b>both</b> wires. Count to three. Don\'t press hard.'),
      pic(220, 150, `${pair}${shiny}${ironAt(112, 66, 60)}${wirePath('M116 50Q130 20 176 16', '#9aa3a9', 4)}${say(196, 20, 'Solder', 11)}`, 'Add solder to the wires.', 'Keep the iron there. Touch the solder to the <b>wires</b>, on the other side from the iron. Push in only about <b>1/4 inch</b> as it melts. If the wires aren\'t joined, add a bit more.'),
      pic(220, 150, `${pair}${shiny}${say(168, 18, '1. Solder away', 11, INK)}${say(168, 36, '2. Iron away', 11, INK)}${say(110, 122, 'Then hands off for 10 seconds', 13)}`, 'Lift off in this order.', 'Solder first, then the iron. Put the iron straight back in its stand. Moving the wires now makes a weak joint.'),
      pic(220, 150, `${pair}${shiny}${say(180, 68, '&#10003;', 30, GREEN)}${say(110, 122, 'About 1/4 inch, in the middle', 12, GREEN)}`, 'Good joint.', 'Smooth and soaked in. You don\'t need to cover the whole twist. You can still see the shape of the wires. Lead-free solder can look a bit dull, and that is fine.'),
      pic(220, 150, `${pair}<circle cx="114" cy="44" r="15" fill="#aeb4b8" stroke="#8c9196"/>${say(180, 68, '&#10007;', 30, RED)}${say(110, 122, 'A ball sitting on top', 13, RED)}`, 'Bad joint.', 'The wires weren\'t hot enough. Heat the twist again until the ball melts and spreads.'),
      pic(220, 150, `${box(30, 36, 50, 66, '#fff', 'rx="6" stroke="#8c9196"')}${box(44, 54, 5, 15, INK)}${box(61, 54, 5, 15, INK)}<circle cx="55" cy="83" r="4.5" fill="${INK}"/>${box(118, 60, 34, 24, INK, 'rx="5"')}${box(106, 63, 12, 4, METAL)}${box(106, 77, 12, 4, METAL)}${wirePath('M152 72Q190 72 192 118', INK, 4)}${say(110, 134, 'Unplugged', 14, GREEN)}`, 'Finished? Unplug it.', 'Melt a little solder on the tip first, to protect it. Leave the iron in its stand for 30 minutes to cool. Wash your hands.'),
    ];
    return { kit, steps };
  };

const ART = {
  parts: () => [
    pic(130, 130, xiaoTop(30, 18, 0.85), 'XIAO', 'The brain. Smaller than a stamp.'),
    pic(130, 130, `${gpsChips(8, 40, 0.62)}${wirePath('M29 47Q40 10 78 28', INK, 2.5)}${box(70, 18, 52, 52, '#efe2a8', 'rx="6" stroke="#cbb96a"')}${box(78, 26, 36, 36, '#e9ebec', 'rx="3"')}`, 'GPS and antenna', 'The square block is the antenna.'),
    pic(130, 130, `${box(25, 25, 80, 78, '#1f7fb5', 'rx="5"')}<circle cx="21" cy="64" r="8" fill="#1f7fb5"/><circle cx="109" cy="64" r="8" fill="#1f7fb5"/>${box(33, 30, 64, 52, '#14191d', 'rx="2"')}${say(65, 62, '152', 22, '#fff')}`, 'Screen', 'A blue board. Its white socket is on the back.'),
    pic(130, 130, `${box(10, 50, 22, 30, '#f4f4f0', 'rx="2" stroke="#aaa"')}${[['#d9a400', 55], ['#c9ced1', 62], [RED, 69], [INK, 76]].map(([c, y], i) => `${wirePath(`M32 ${y}Q70 ${y} 88 ${32 + i * 20}`, c)}${box(88, 28 + i * 20, 18, 8, INK)}${box(106, 31 + i * 20, 12, 2, METAL)}`).join('')}`, 'Grove cable', 'Joins the screen to the breadboard.'),
    pic(130, 130, button(41, 42), 'Button', 'You use two: crown and pusher.'),
    pic(130, 130, buzzer(48, 45), 'Buzzer', 'A coin that shakes. Its wires are thin.'),
    pic(130, 130, transistor(65, 50), 'Transistor', 'One flat side, one round side, three legs.'),
    pic(130, 130, resistor(65, 62), 'Resistor', 'Yellow, purple, brown. Either way around.'),
    pic(130, 130, diode(65, 62), 'Diode', '<b>Has a black stripe</b> at one end.'),
    pic(130, 130, [[RED, 40], [GREEN, 62], ['#e07b1f', 84]].map(([c, y]) => `${wirePath(`M22 ${y}Q65 ${y - 22} 108 ${y}`, c)}${box(14, y - 3, 12, 6, INK)}${box(104, y - 3, 12, 6, INK)}`).join(''), 'Jumper wires', 'They push into the holes.'),
    pic(130, 130, `${box(8, 62, 26, 7, '#c9a46a')}${box(32, 55, 66, 20, BLUE, 'rx="6"')}${wirePath('M98 65Q122 66 118 104', INK)}`, 'Soldering iron', 'Hold it only by the grip.'),
    pic(130, 130, meter(26, 4, '0.00', VOLTS), 'Multimeter', 'Your AstroAI AM33B.'),
  ].join(''),

  alone: () => pic(220, 170, `${xiaoTop(66, 44, 1.05)}${box(94, 2, 38, 28, '#4a5157', 'rx="5"')}${pointer(40, 34, 84, 50)}${say(36, 31, 'Reset', 11, RED)}${pointer(184, 34, 138, 50)}${say(188, 31, 'Lights', 11, RED)}`,
    'The XIAO from above.', 'The USB socket is at the top. The reset button is the tiny one to its left.'),
  testAlone: () => terminal([' The board by itself:', '  USB            <b>OK</b>', '  3.3V power     <b>OK</b>       3.29 volts', '  Heat           <b>OK</b>       31 C (87 F)', '  Motion sensor  <b>OK</b>       feels 0.99 g', '  Microphone     <b>OK</b>       loudest 412']),

  solder: () => [
    pic(170, 100, boardSide + iron(91, 56), '1. Heat', 'Touch the pin and the gold ring together. Count to two.'),
    pic(170, 100, `${boardSide}${solderWire(78, 57)}${iron(91, 56)}`, '2. Feed', 'Push the solder into the joint from the other side.'),
    pic(170, 100, `${boardSide}${cone}${box(81, 24, 8, 62, METAL)}${iron(108, 44)}`, '3. Lift', 'Take the solder away first, then the iron.'),
    pic(170, 100, `${boardSide}${cone}${box(81, 24, 8, 62, METAL)}${say(130, 40, '&#10003;', 30, GREEN)}`, '4. Done', 'Hold still until it sets. It should look like a small cone.'),
  ].join(''),

  // Step 4. The GPS board from the chip side, with the ANT socket at the top, as in a photo of the real one.
  gpsKit: () => [
    pic(240, 170, `${gpsFront(75, 28)}${pointer(52, 34, 100, 38)}${say(48, 37, 'ANT', 12, RED, 'end')}${pointer(190, 92, 158, 83)}${say(194, 96, 'Gold', 12, RED, 'start')}${say(194, 109, 'rings', 12, RED, 'start')}${pointer(52, 96, 98, 100)}${say(48, 94, 'Metal', 12, RED, 'end')}${say(48, 107, 'chip', 12, RED, 'end')}`, 'GPS board, chip side.', 'Black, a little bigger than a stamp. It has a shiny metal square, a tiny round socket marked <b>ANT</b>, and 7 gold rings down each side.'),
    pic(240, 170, gpsLabels(75, 28, 1), 'The same board, label side.', 'The other face. It has tiny white words by the rings, like <b>TX</b>, <b>RX</b>, <b>3V3</b> and <b>GND</b>.'),
    pic(240, 170, `${stripSide(58, 34)}${say(120, 22, '7 gold legs', 12)}${box(58, 116, 124, 20, INK, 'rx="2"')}${sevens.map((i) => box(63 + i * 17, 121, 10, 10, '#0b0c0d', 'stroke="#7b858c"')).join('')}${say(120, 156, 'Turned over: 7 square holes', 12)}`, 'Two black socket strips.', 'They are in the small clear bag. Each has legs on one side and holes on the other. The two are the same.'),
    pic(240, 170, `${antenna(130, 48)}${wirePath('M130 76Q60 20 52 120', INK, 3)}<circle cx="52" cy="124" r="6" fill="${GOLD}" stroke="#8a6d1e"/>${say(120, 156, 'Leave this off for now', 13, RED)}`, 'The antenna.', 'A square on a black wire. <b>Set it aside.</b> It goes on at the very end.'),
  ].join(''),

  gpsFit: () => [
    pic(240, 170, `${gpsLabels(75, 32, 1)}<g opacity=".95">${box(16, 38, 13, 96, INK, 'rx="2"')}${sevens.map((i) => box(29, 46.500 + i * 13, 14, 3, GOLD)).join('')}</g>${arrow(46, 88, 72, 88)}${say(120, 18, 'You can read the words', 12, GREEN)}`, 'A. Labels facing you.', 'Hold the board so you can read the white words. Pick up one black strip. Its <b>legs</b> go toward the board.'),
    pic(240, 170, `${endView(0, 1)}${arrow(80, 142, 80, 116)}${say(120, 26, 'Chip side', 11)}${say(168, 104, 'Label side', 11)}`, 'B. Push in the first strip.', 'The 7 legs go through the 7 gold rings on one long side, <b>from the label side</b>. Push until the black plastic sits flat on the board.'),
    pic(240, 170, `${endView(0, 2)}${say(120, 22, 'Chip and legs on the same side', 11.5, GREEN)}${say(120, 150, 'Black plastic on the label side', 11.500, GREEN)}`, 'C. Push in the second strip.', 'Same thing on the other long side. This is the board seen from its short end.'),
    pic(240, 170, `${endView(0, 2, true)}${say(120, 150, '&#10007;', 30, RED)}${say(120, 22, 'Plastic beside the chip', 12, RED)}`, 'Wrong way.', 'If the black plastic is on the same side as the metal chip, pull both strips out and start again at A. Nothing is soldered yet, so it is easy to fix.'),
    pic(240, 170, `${box(20, 118, 200, 12, '#c4c8ca')}${endView(8, 2)}${say(120, 150, 'Your metal base', 12)}${say(120, 22, 'Legs point up', 12, GREEN)}`, 'D. Stand it on the base.', 'The black plastic is the feet. The metal chip and all 14 legs point <b>up at you</b>.'),
    pic(240, 170, `${box(20, 10, 200, 150, '#c4c8ca', 'rx="3"')}${gpsFront(75, 28, 1, { legs: true })}${tape(40, 128, 160, 18)}${tape(136, 20, 54, 20)}${say(120, 141, 'tape', 11)}${say(170, 34, 'tape', 11)}`, 'E. Tape the two short ends.', 'Use <b>masking or painter\'s tape</b>. One piece goes over the bottom edge and onto the base. A small piece goes over the top right corner. Keep tape off the legs and off the ANT socket.'),
  ].join(''),

  gpsFirst: () => [
    pic(240, 170, `${gpsFront(75, 28, 1, { legs: true, circle: [1] })}${say(56, 48, '1', 20, RED, 'middle', 'font-weight="700"')}`, 'F. Find leg 1.', 'Turn the base so the <b>ANT</b> socket is at the top. Leg 1 is the <b>top left</b> one. The ANT socket is right beside it, so keep the iron on the outside edge.'),
    pic(240, 170, closeUp('heat'), 'G. Heat for 2 seconds.', 'Lay the tip so it touches the <b>leg and the gold ring at the same time</b>. Count "one thousand one, one thousand two".'),
    pic(240, 170, closeUp('feed'), 'H. Add a tiny bit of solder.', 'Keep the iron there. Touch the solder to the <b>other side of the leg</b>. Feed in about 1/8 inch, the thickness of two quarters.'),
    pic(240, 170, closeUp('lift'), 'I. Solder away, then iron away.', 'Lift the iron straight up along the leg. The whole joint takes 3 to 4 seconds. Wait 5 seconds before you touch anything.'),
    pic(240, 170, `${gpsFront(75, 28, 1, { legs: true, done: [1], circle: [14] })}${say(56, 48, '1', 16, GREEN, 'middle', 'font-weight="700"')}${say(184, 128, '2', 20, RED, 'middle', 'font-weight="700"')}`, 'J. Do leg 2 the same way.', 'It is the <b>bottom right</b> one, on the other strip. Now each strip is held by one joint. <b>Stop here.</b>'),
    pic(240, 170, `<g transform="translate(-52 18) scale(.92)">${endView(0, 2)}</g><g transform="translate(66 18) scale(.92)">${endView(0, 2, false, 12)}</g>${say(58, 148, '&#10003; Straight', 13, GREEN)}${say(178, 148, '&#10007; Leaning', 13, RED)}`, 'K. Look from the short end.', 'Both strips should stand straight and touch the board. Leaning? Press the board down gently with the end of a pencil, melt that <b>one</b> joint again for 2 seconds, let it settle, then lift the iron.'),
  ].join(''),

  gpsRest: () => [
    pic(240, 170, `${gpsFront(75, 28, 1, { legs: true, done: [1, 14] })}${GPS_ORDER.map((leg, i) => { const [x, y] = legAt(leg); return say(75 + x + (leg < 8 ? -20 : 20), 28 + y + 4, i + 1, 12, i < 2 ? GREEN : RED, 'middle', 'font-weight="700"'); }).join('')}`, 'L. Solder the other 12 in this order.', 'Follow the numbers. They jump around on purpose, so no spot gets too hot. Legs 1 and 2, in green, are already done.'),
    pic(240, 170, longSide(['no', 'little', 'little', 'no', 'no', 'no', 'no'], 'Gold ring still showing', '#b06a00'), 'Too little.', 'You can see a gap or a bare ring. Heat it for 2 seconds and add a touch more.'),
    pic(240, 170, longSide(['ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok'], '&#10003; 7 small cones, all apart', GREEN), 'Just right.', 'Each leg has its own smooth little cone. You can see clean board between them.'),
    pic(240, 170, longSide(['ok', 'ok', 'join', 'no', 'ok', 'ok', 'ok'], '&#10007; Two legs joined', RED), 'Too much.', 'Solder reaches from one leg to the next. This has to be fixed, or the GPS can be damaged when it gets power.'),
    pic(240, 170, `${longSide(['ok', 'ok', 'join', 'no', 'ok', 'ok', 'ok'], 'Wipe, touch, pull toward you', INK)}${ironTip(111, 74, -55)}`, 'How to split two joined legs.', 'Wipe the tip clean on the damp towel. Touch it to the solder <b>between</b> the two legs for 2 seconds, then draw it toward you. The extra comes off on the tip. Wipe, and repeat if needed.'),
  ].join(''),

  gpsCheck: () => [
    pic(250, 170, `${meter(8, 14, '1', BEEP)}${gpsFront(142, 30, 1, { legs: true, done: ALL_LEGS })}${wirePath('M47 126V148Q47 154 53 154H116Q122 154 122 148V60Q122 46 134 46H146', INK, 2.5)}${wirePath('M71 126V136Q71 142 77 142H106Q112 142 112 136V72Q112 59 126 59H146', RED, 2.5)}${say(196, 158, 'Silent = good', 12, GREEN)}`, 'M. Touch two neighboring legs.', 'USB and everything else stays unplugged. Turn the dial to the yellow <b>&#8226;)))</b>. Black probe on the top left leg, red on the leg right below it. <b>It should stay silent.</b> Move both down one leg and test again, to the bottom. Then do the other side.'),
    pic(240, 170, `${gpsFront(26, 28, 1, { legs: true, done: ALL_LEGS })}${wirePath('M64 38Q100-14 150 60', INK, 3)}<circle cx="60" cy="42" r="8" fill="${GOLD}" stroke="#8a6d1e"/>${antenna(150, 52)}<path d="M60 8V27m-6-7l6 7 6-7" fill="none" stroke="${RED}" stroke-width="2.500"/>`, 'N. Clip on the antenna.', 'Set the antenna\'s round gold plug exactly over the ANT socket. Press <b>straight down</b> with a fingertip until it clicks. Don\'t slide or twist it, and don\'t take it off again.'),
    pic(240, 170, `${gpsLabels(75, 28, 1)}${box(75, 36, 13, 94, INK, 'rx="2"')}${box(152, 36, 13, 94, INK, 'rx="2"')}${sevens.map((i) => box(78, 40.500 + i * 13, 7, 7, '#000', 'stroke="#7b858c"') + box(155, 40.500 + i * 13, 7, 7, '#000', 'stroke="#7b858c"')).join('')}${say(120, 158, 'Holes up, ready for wires', 12, GREEN)}`, 'O. Turn it over.', 'The square holes face up now, with the white words next to them. The 4 jumper wires push into these holes in step 8. <b>No more soldering for the GPS.</b>'),
  ].join(''),

  breadboard: () => {
    const cols = [...'abcde'].map((c, i) => [c, 24 + i * 14]).concat([...'fghij'].map((c, i) => [c, 116 + i * 14]), [['+', 200], ['&#8722;', 216]]);
    let s = box(8, 4, 224, 122, '#fbfaf6', 'rx="5" stroke="#c9c4b8"') + box(88, 6, 20, 118, '#ece8dd');
    s += box(17, 50, 70, 12, '#f2b84b', 'rx="6"') + box(109, 50, 70, 12, '#8ec5ea', 'rx="6"') + box(194, 48, 12, 76, '#f3b3ad', 'rx="6"') + box(210, 48, 12, 76, '#c3c8cc', 'rx="6"');
    for (const [c, x] of cols) { s += say(x, 16, c, 9, '#7c7a72'); for (let r = x > 190 ? 2 : 0; r < 7; r++) s += `<circle cx="${x}" cy="${28 + r * 14}" r="2.3" fill="#8d897c"/>`; }
    return pic(240, 130, s + say(98, 60, '3', 9), 'Holes on the same color are joined.', 'Orange and blue are not joined to each other, because the gap splits them.');
  },

  beep: () => pic(230, 150, `${meter(6, 4, 'OL', BEEP)}${box(104, 104, 120, 14, '#fbfaf6', 'stroke="#c9c4b8"')}${leads(6, 4, 126, 190, 66)}${probe(126, 108, INK)}${probe(190, 108, RED)}${say(164, 138, 'No steady beep', 12, GREEN)}`, 'Beep test, USB unplugged.', 'Dial on <b>&#8226;)))</b>. Black lead in COM, red in the right-hand hole. Touch the two lines: it should stay quiet.'),
  volts: () => pic(230, 150, `${meter(6, 4, '3.30', VOLTS)}${box(104, 104, 120, 14, '#fbfaf6', 'stroke="#c9c4b8"')}${leads(6, 4, 126, 190, 66)}${probe(126, 108, INK)}${probe(190, 108, RED)}${say(126, 134, '&#8722; line', 11)}${say(190, 134, '+ line', 11, RED)}`, 'Volts test, USB plugged in.', 'Dial on the white <b>20</b>, on the left side. It should read about 3.3.'),

  screenPlug: () => pic(200, 120, `${box(108, 20, 78, 78, '#1f7fb5', 'rx="5"')}${box(112, 44, 26, 32, '#f4f4f0', 'rx="2" stroke="#999"')}${say(162, 63, 'back', 10, '#fff')}${box(66, 47, 26, 26, '#f4f4f0', 'rx="2" stroke="#999"')}${['#d9a400', '#c9ced1', RED, INK].map((c, i) => wirePath(`M66 ${51 + i * 6}H14`, c)).join('')}<path d="M94 60h12m-5-5l5 5-5 5" stroke="${RED}" stroke-width="2" fill="none"/>`, 'The plug fits one way.', 'Push until it clicks. Don\'t force it.'),
  screenLit: () => pic(130, 120, `${box(20, 14, 90, 88, '#1f7fb5', 'rx="5"')}${box(29, 20, 72, 58, '#14191d', 'rx="2"')}${box(33, 24, 64, 48, '#eef6ff')}`, 'Test passed:', 'every dot is lit.'),
  sky: () => pic(200, 120, `${box(0, 0, 200, 86, '#dbeaf5')}${box(0, 86, 200, 34, '#a9cc93')}${[[30, 18], [96, 10], [164, 22]].map(([x, y]) => `${box(x - 5, y - 4, 10, 8, '#5b646b')}${box(x - 18, y - 2, 11, 4, BLUE)}${box(x + 7, y - 2, 11, 4, BLUE)}<path d="M${x} ${y + 8}L100 74" stroke="#7a8d9b" stroke-dasharray="3 4"/>`).join('')}${box(78, 74, 44, 10, '#efe2a8', 'rx="3" stroke="#cbb96a"')}`, 'Open sky, flat face up.', 'Buildings, roofs and trees block the signal.'),
  transistorClose: () => pic(190, 130, `${transistor(95, 42)}${say(70, 104, '45', 11)}${say(95, 104, '46', 11)}${say(120, 104, '47', 11)}<path d="M86 88L72 94M95 88V94M104 88L118 94" stroke="#8c9196"/>${say(95, 124, 'e45, e46, e47', 10, '#6c7176')}`, 'You see the flat side', 'when you look from column a. Row 45 is then on your left.'),
  diodeClose: () => pic(190, 130, `${diode(95, 56)}${say(50, 82, 'd47', 11)}${say(140, 82, 'd52', 11, RED)}${pointer(128, 24, 105, 48)}${say(132, 20, 'stripe', 11, RED)}`, 'The stripe goes at d52.', 'Backwards makes a short circuit.'),
  buzzerWires: () => pic(190, 130, `${buzzer(36, 34)}${[[BLUE, 62], [RED, 78]].map(([c, x], i) => `<circle cx="${x}" cy="80" r="4" fill="#cfd4d8" stroke="#8c9196"/>${wirePath(`M${x} 84Q${x + 20} ${104 + i * 8} ${150} ${96 + i * 16}`, c, 4)}${box(150, 92 + i * 16, 16, 8, INK)}${box(166, 95 + i * 16, 14, 2, METAL)}`).join('')}${pointer(130, 48, 84, 78)}${say(134, 44, 'solder here', 11, RED)}`, 'Solder half a jumper to each thin wire.', 'Now it can push into the breadboard.'),

  golf: () => ['FINDING', 'FOUND', 'YARDS'].map((n, i) => `<figure><canvas data-golf="${n}" width="64" height="36" role="img" aria-label="Watch screen ${i + 1}"></canvas><figcaption>${['Looking for the course you are at.', 'It found the course and the hole.', 'Yards to the middle of the green.'][i]}</figcaption></figure>`).join(''),

  battery: () => {
    const cell = (tilt) => `${box(8, 14, 52, 38, '#cfd6da', 'rx="4" stroke="#8c9196"')}${say(34, 38, '3.7V', 11)}${wirePath(`M60 26Q90 24 ${tilt ? '118 84' : '118 84'}`, RED, 2.5)}${wirePath('M60 38Q80 44 86 84', INK, 2.5)}`;
    const test = (reading, color) => `${cell()}${meter(140, 4, reading, VOLTS)}${wirePath('M203 116V134Q203 138 199 138H122Q118 138 118 134V90', RED, 2.5)}${wirePath('M179 116V126Q179 130 175 130H90Q86 130 86 126V90', INK, 2.5)}<circle cx="179" cy="116" r="3.5" fill="${INK}" stroke="#fff" stroke-width=".8"/><circle cx="203" cy="116" r="3.5" fill="${RED}" stroke="#fff" stroke-width=".8"/><circle cx="86" cy="88" r="4" fill="${INK}"/><circle cx="118" cy="88" r="4" fill="${RED}"/>${say(50, 122, color === GREEN ? 'Good' : 'STOP', 18, color, 'middle', 'font-weight="700"')}`;
    return pic(226, 146, test('3.78', GREEN), 'No minus sign: good.', 'Dial on the white 20. Red probe on the red wire, black on the black.')
      + pic(226, 146, test('-3.78', RED), 'A minus sign: stop.', 'The battery is wired the other way around. Don\'t solder it.')
      + pic(226, 146, `${xiaoBack(50, 22, 1.05, `${wirePath('M68 42Q100 40 130 24', INK, 3)}${wirePath('M68 56Q104 58 130 50', RED, 3)}<circle cx="68" cy="42.500" r="3.500" fill="#cfd4d8"/><circle cx="68" cy="55.500" r="3.500" fill="#cfd4d8"/>`)}${say(200, 16, 'black, &#8722;', 11)}${say(200, 88, 'red, +', 11, RED)}`, 'The back of the XIAO.', 'Two small gold pads. The <b>+</b> is printed next to the lower one. Trust the print on your board.');
  },

  // ------------------------------------------------ the "Do now" tab (now.js)

  nowBag: () => [
    pic(130, 110, button(41, 32), '10 buttons'),
    pic(130, 110, buzzer(36, 32) + buzzer(84, 32), '2 vibration motors', 'Thin wires: be gentle.'),
    pic(130, 110, transistor(65, 42), '10 transistors', 'Black, with three legs.'),
    pic(130, 110, diode(65, 55), '10 diodes', 'Orange, with a black stripe.'),
    pic(130, 110, resistorRow(25, 55, 6, 16, 40), '25 resistors', 'Tiny, in a row between two paper strips. Bands: yellow, purple, brown, gold.'),
    pic(130, 110, [[RED, 35], [GREEN, 57], ['#e07b1f', 79]].map(([c, y]) => `${wirePath(`M22 ${y}Q65 ${y - 22} 108 ${y}`, c)}${box(14, y - 3, 12, 6, INK)}${box(104, y - 3, 12, 6, INK)}`).join(''), 'Jumper wires', '2 packs of 20.'),
    pic(130, 110, [30, 25, 20].map((r) => `<circle cx="65" cy="55" r="${r}" fill="none" stroke="${INK}" stroke-width="3"/>`).join('') + wirePath('M95 55q10 20 22 24', INK), 'Thin black wire', '2 meters.'),
    pic(130, 110, `${box(12, 30, 106, 50, '#fbfaf6', 'rx="4" stroke="#aaa"')}${box(12, 53, 106, 4, '#dcd8cc')}${Array.from({ length: 16 }, (_, i) => [37, 44, 63, 70].map((y) => box(18 + i * 6, y, 2.4, 2.4, '#777')).join('')).join('')}`, 'Breadboard', 'White, full of holes.'),
    pic(130, 110, `${box(8, 52, 26, 7, '#c9a46a')}${box(32, 45, 66, 20, '#2f7d5a', 'rx="6"')}${wirePath('M98 55Q122 56 118 94', INK)}`, 'Soldering iron'),
    pic(130, 110, `<circle cx="65" cy="55" r="34" fill="#f4f4f0" stroke="#aaa"/><circle cx="65" cy="55" r="25" fill="#b9c0c4"/><circle cx="65" cy="55" r="18" fill="none" stroke="#98a0a5"/><circle cx="65" cy="55" r="10" fill="#fbfaf8" stroke="#aaa"/>${wirePath('M88 65q20 10 26 28', '#9aa3a9', 2)}`, 'Solder', 'A roll of thin metal wire.'),
    pic(130, 110, `${wirePath('M34 40C70 10 100 50 66 66S60 96 92 82', INK, 4)}${box(10, 30, 26, 20, METAL, 'rx="2" stroke="#8c9196"')}${box(90, 74, 20, 14, METAL, 'rx="6" stroke="#8c9196"')}`, 'USB cable', 'One wide end, one small end.'),
    pic(130, 110, `${box(14, 44, 22, 22, '#f4f4f0', 'rx="2" stroke="#aaa"')}${wirePath('M36 51Q80 26 114 44', RED)}${wirePath('M36 59Q80 84 114 66', INK)}`, 'Battery plug cable', 'Red and black. Used last.'),
  ].join(''),

  nowXiao: () => [
    pic(220, 150, `${box(35, 30, 150, 88, '#fff', 'rx="6" stroke="#8c9196"')}${say(110, 62, 'XIAO nRF52840', 14)}${box(74, 74, 72, 26, '#fdf0d2', `rx="13" stroke="${RED}" stroke-width="2"`)}${say(110, 93, 'Sense', 17, RED, 'middle', 'font-weight="700"')}`,
      'A. Find the word Sense.', 'Look on the packaging or the Amazon listing. The plain one has no motion sensor.'),
    pic(220, 150, `${box(50, 58, 120, 10, BOARD, 'rx="2"')}${box(94, 46, 32, 12, METAL, 'rx="3"')}${Array.from({ length: 7 }, (_, i) => box(58 + i * 17, 68, 4, 34, GOLD)).join('')}${box(54, 68, 114, 8, INK)}${say(110, 130, '&#10003; Pins attached', 14, GREEN)}`,
      'B. From the side: pins on?', 'Great. It can go in the breadboard later.'),
    pic(220, 150, `${box(50, 32, 120, 10, BOARD, 'rx="2"')}${box(94, 20, 32, 12, METAL, 'rx="3"')}${[66, 92].map((y) => Array.from({ length: 7 }, (_, i) => box(58 + i * 17, y - 9, 4, 24, GOLD)).join('') + box(54, y, 114, 7, INK)).join('')}${say(110, 132, 'Pins loose in the bag', 14, '#8a4b00')}`,
      'Or loose?', 'Also fine. Leave them in the bag and tell me.'),
  ].join(''),

  nowLight: () => {
    const wood = `${box(0, 118, 220, 32, '#c89f6b')}${wirePath('M10 128H90M60 140H190M130 126H210', '#b08855', 1.5)}`;
    const board = (light) => `${box(118, 100, 70, 9, BOARD, 'rx="2"')}${box(106, 96, 22, 11, METAL, 'rx="3"')}${box(140, 90, 26, 10, '#d9dee1', 'rx="2"')}${light ? `<circle cx="178" cy="97" r="11" fill="#7bd88f" opacity=".35"/>` : ''}<circle cx="178" cy="97" r="4" fill="${light ? '#2fbf5b' : '#8c9196'}"/>`;
    return [
      pic(220, 150, `${wood}${box(118, 109, 70, 9, BOARD, 'rx="2"')}${box(106, 105, 22, 11, METAL, 'rx="3"')}${box(140, 99, 26, 10, '#d9dee1', 'rx="2"')}${say(110, 50, '&#10003; Wood or cardboard', 14, GREEN)}${say(110, 72, '&#10007; Metal or foil', 14, RED)}`,
        'A. Put it on wood.', 'Nothing else connected to it.'),
      pic(220, 150, `${wood}<g transform="translate(0 9)">${board(true)}</g>${box(16, 14, 44, 52, '#fff', 'rx="7" stroke="#8c9196"')}${box(28, 60, 20, 12, METAL)}${wirePath('M38 72C38 116 70 108 104 111', INK, 4)}${say(38, 42, 'USB', 11)}${pointer(182, 62, 179, 92)}${say(176, 55, 'Light', 13, RED)}`,
        'B. Plug it in.', 'Wide end in the charger, small end in the XIAO. A small light should come on.'),
      pic(220, 150, `${wood}<g transform="translate(-40 9)">${box(118, 100, 70, 9, BOARD, 'rx="2"')}${box(140, 90, 26, 10, '#d9dee1', 'rx="2"')}</g>${[92, 113, 134].map((x) => wirePath(`M${x} 88q-7-9 0-18t0-18`, RED, 3)).join('')}${say(110, 32, 'Too hot to touch? Unplug!', 14, RED)}`,
        'C. Wait 10 minutes.', 'Stay with it. A little warm is fine.'),
    ].join('');
  },

  nowMeter: () => {
    const cell = (flip) => `<g transform="translate(116 104)${flip ? ' translate(92 0) scale(-1 1)' : ''}">${box(0, 0, 84, 28, INK, 'rx="4"')}${box(58, 0, 26, 28, '#c98a3c', 'rx="4"')}${box(84, 9, 6, 10, METAL)}</g>${say(flip ? 130 : 194, 123, '+', 17, '#fff')}${say(flip ? 194 : 130, 123, '&#8722;', 17, '#fff')}`;
    const probes = (blackX, redX, y) => `${probe(blackX, y, INK)}${probe(redX, y, RED)}`;
    const hole = (x) => `<circle cx="${x}" cy="62" r="14" fill="#0b0c0d" stroke="#6c7176" stroke-width="3"/>`;
    const plug = (x, color) => `${box(x - 9, 54, 18, 52, color, 'rx="5"')}${wirePath(`M${x} 104V146`, color, 5)}`;
    return [
      pic(220, 150, `${box(4, 4, 212, 88, FACE, 'rx="10"')}${say(42, 34, '10A', 13, '#fff')}${say(110, 34, 'COM', 13, '#fff')}${say(178, 24, 'BATT', 10, '#fff')}${say(178, 38, 'V&#937;mA', 12, '#fff')}${hole(42)}${hole(110)}${hole(178)}${plug(110, INK)}${plug(178, RED)}<path d="M28 48l28 28m0-28l-28 28" stroke="#ff5a4a" stroke-width="5" stroke-linecap="round"/>${say(42, 112, 'Not this', 11, RED)}${say(42, 126, 'one', 11, RED)}`,
        'A. Plug in the leads.', 'Black goes in the <b>middle</b> hole, COM. Red goes in the <b>right</b> hole. Leave the left one, 10A, empty.'),
      pic(260, 230, bigDial(VOLTS),
        'B. Turn the dial to the white 20.', 'It is on the left, beside the V with a line and dashes. The screen shows <b>DC</b> and <b>0.00</b>.'),
      pic(220, 150, `${cell(false)}${meter(10, 4, '1.58', VOLTS)}${leads(10, 4, 122, 206, 72)}${probes(122, 206, 114)}`,
        'C. Touch the battery ends.', 'Red on +, black on &#8722;. A fresh one reads about 1.50 to 1.65.'),
      pic(220, 150, `${cell(true)}${meter(10, 4, '-1.58', VOLTS)}${leads(10, 4, 122, 206, 72)}${probes(122, 206, 114)}`,
        'D. Now swap them.', '<b>A minus sign means backwards.</b> We\'ll use this to check the watch battery later.'),
      pic(260, 230, bigDial(BEEP),
        'E. Turn the dial to the beep setting.', 'It is the yellow <b>&#8226;)))</b> near the bottom, with a small arrow under it. The screen should show <b>OL</b> or <b>1</b>: the tips aren\'t touching.'),
      pic(220, 150, `${meter(10, 4, '0', BEEP)}${leads(10, 4, 142, 176, 76)}<g transform="translate(159 122) rotate(-18)">${probe(0, 0, INK)}</g><g transform="translate(159 122) rotate(18)">${probe(0, 0, RED)}</g>${say(159, 144, 'Beep!', 17, GREEN, 'middle', 'font-weight="700"')}`,
        'F. Touch the tips together.', 'It beeps, and the number drops close to 0.'),
    ].join('');
  },

  nowButton: () => {
    // From the side: the button upside down on the table, its cap underneath.
    const side = (down) => {
      const y = 88 + down;
      const leg = (x) => box(x - 2.5, y - 16, 5, 18, METAL);
      return `${box(20, 124, 180, 8, '#c9a983')}${box(92, y + 26, 36, 124 - y - 26, '#8b9399')}${box(70, y, 80, 27, '#4a5157', 'rx="3"')}${leg(80)}${leg(140)}${probe(80, y - 14, INK)}${probe(140, y - 14, RED)}`;
    };
    const legs = [[78, 42], [142, 42], [78, 106], [142, 106]];
    return [
      pic(260, 230, bigDial(BEEP),
        'A. Set the meter.', 'Turn the dial to the yellow <b>&#8226;)))</b>. Now the meter beeps when electricity can get from one tip to the other. Touch the tips together to check: it should beep.'),
      pic(220, 150, `<g transform="translate(24 40) scale(1.5)">${button(0, 0)}</g>${say(60, 126, 'Top: round cap', 11)}${box(140, 40, 60, 60, '#4a5157', 'rx="4"')}${[[148, 48], [192, 48], [148, 92], [192, 92]].map(([x, y]) => box(x - 4, y - 4, 8, 8, METAL)).join('')}${say(170, 126, 'Under: 4 metal legs', 11)}`,
        'B. Find a button.', 'It is in the Adafruit bag of 10: a small black square, about as wide as a fingertip. Take out one.'),
      pic(220, 150, `${box(66, 30, 88, 88, '#4a5157', 'rx="6"')}${legs.map(([x, y]) => box(x - 6, y - 6, 12, 12, METAL)).join('')}<circle cx="78" cy="42" r="11" fill="none" stroke="#3ddc84" stroke-width="3"/><circle cx="142" cy="106" r="11" fill="none" stroke="#3ddc84" stroke-width="3"/><path d="M88 52L132 96" stroke="#3ddc84" stroke-width="2" stroke-dasharray="4 4"/>${say(58, 46, 'Black', 12, INK, 'end')}${say(162, 110, 'Red', 12, RED, 'start')}`,
        'C. Lay it upside down.', 'Cap on the table, legs pointing up. Pick two legs in <b>opposite corners</b>, like the green circles.'),
      pic(220, 150, `${side(0)}${say(110, 28, 'Quiet', 17)}`,
        'D. Touch the two legs lightly.', 'One tip on each leg. It should stay <b>quiet</b>, because the button isn\'t pressed.'),
      pic(220, 150, `${side(6)}${say(110, 28, 'Beep!', 17, GREEN, 'middle', 'font-weight="700"')}<path d="M110 44v26m-8-9l8 9 8-9" fill="none" stroke="${GREEN}" stroke-width="4" stroke-linecap="round"/>`,
        'E. Now push down.', 'Pushing the button into the table presses its cap. You feel a click and hear a <b>beep</b>. Let up, and it goes quiet.'),
    ].join('');
  },

  nowSolderKit: () => solderArt().kit.join(''),
  nowSolderReady: () => solderArt().steps.slice(0, 4).join(''),
  nowSolderHeat: () => solderArt().steps.slice(4, 8).join(''),
  nowSolderJoin: () => solderArt().steps.slice(8, 13).join(''),
  nowSolderNext: () => [
    (() => {
      const X = (row) => 40 + (row - 36) * 18, Y = (letter) => 52 + 'abcde'.indexOf(letter) * 22;
      const rows = Array.from({ length: 12 }, (_, n) => 37 + n);
      const wires = `<path d="M${X(38)} ${Y('a')}V14" stroke="${GREEN}" stroke-width="4" fill="none"/>`;
      return pic(280, 200, `${box(44, 36, 226, 120, '#fbfaf6', 'rx="4" stroke="#c9c4b8"')}${[38, 42, 46].map((r) => box(X(r) - 8, Y('a') - 9, 16, 106, '#bfe6cd', 'rx="8"')).join('')}${rows.map((r) => [...'abcde'].map((l) => `<circle cx="${X(r)}" cy="${Y(l)}" r="2" fill="#8c9196"/>`).join('')).join('')}${[...'abcde'].map((l) => say(34, Y(l) + 4, l, 10)).join('')}${[38, 42, 46].map((r) => say(X(r), 170, r, 11, INK, 'middle', 'font-weight="700"')).join('')}
        ${resistor((X(38) + X(42)) / 2, Y('c'), 36)}${resistor((X(42) + X(46)) / 2, Y('b'), 36)}${[[38, 'c'], [42, 'c'], [42, 'b'], [46, 'b'], [38, 'a']].map(([r, l]) => `<circle cx="${X(r)}" cy="${Y(l)}" r="3.500" fill="${INK}"/>`).join('')}${wires}${say(X(38) + 8, 16, 'to D3 on the XIAO', 11, GREEN, 'start')}<path d="M${X(45) - 8} ${Y('e') + 8}V${Y('e') - 2}Q${X(46)} ${Y('e') - 22} ${X(47) + 8} ${Y('e') - 2}V${Y('e') + 8}Z" fill="${INK}"/>${say(X(46), Y('e') + 5, '2222', 8, '#fff')}${say(140, 190, 'Green rows are joined inside the breadboard', 11, GREEN)}`,
        'Resistors: push in, no solder.', 'Row 42 joins the two resistors, so <b>you don\'t solder them together</b>. The first goes in holes c38 and c42, the second in b42 and b46. The transistor, the black part, sits in e45, e46 and e47.');
    })(),
    pic(220, 150, `${box(20, 100, 180, 36, '#fbfaf6', 'stroke="#c9c4b8"')}${wirePath('M66 124V58Q66 50 74 50H146Q154 50 154 58V124', '#a9b0b4', 3)}${resistorBody(110, 50, 1.5)}${wirePath('M66 26H154M66 21V31M154 21V31', RED, 1.5)}${say(110, 18, '0.4 inch', 12, RED)}${wirePath('M178 58V124M173 58H183M173 124H183', RED, 1.5)}${say(202, 74, '3/8', 12, RED)}${say(202, 88, 'inch', 11, RED)}${say(42, 118, 'board', 10)}`,
      'How long are the resistor legs?', 'Bend both legs down, 4 holes apart. Then snip them to about 3/8 inch (10 mm), so the resistor sits low.'),
    ART.buzzerWires().replaceAll('Solder half a jumper to each thin wire.', 'Motor wires: solder.').replace('Now it can push into the breadboard.', 'This is the joint you just practiced. Cut one jumper wire in half, so you have two pieces about 3 inches long, each with a pin on one end. Strip 1/4 inch of plastic off each cut end and join one to each motor wire. <b>Don\'t shorten the motor\'s own wires.</b> Tape over each joint so they can\'t touch.'),
    pic(220, 150, `${gpsChips(62, 18, 1.05)}${[0, 1, 2, 3, 4, 5, 6].map((n) => [69.3, 149.2].map((x) => `<circle cx="${x}" cy="${34.8 + n * 13.65}" r="4.500" fill="#dfe4e7" stroke="#8c9196"/>`).join('')).join('')}${pointer(186, 30, 154, 35)}${say(188, 26, 'solder', 11, RED)}`,
      'GPS sockets: solder.', '14 small joints, each holding a metal leg to a gold ring. There is no wire to cut. Afterward, whole jumper wires plug in.'),
    pic(220, 150, `${xiaoBack(28, 24, 1.05, `${wirePath('M68 42Q100 40 150 24', INK, 3)}${wirePath('M68 56Q104 58 150 44', RED, 3)}<circle cx="68" cy="42.500" r="3.500" fill="#cfd4d8"/><circle cx="68" cy="55.500" r="3.500" fill="#cfd4d8"/>`)}${box(180, 42, 24, 34, '#f4f4f0', 'rx="2" stroke="#aaa"')}${say(188, 94, 'Plug', 11)}`,
      'Battery cable: solder, last of all.', 'Red goes to +, black to &#8722;, on the back of the XIAO. Leave the cable its full length. You need only 1/8 inch of bare wire at each end.'),
  ].join(''),
  nowSolderEnd: () => solderArt().steps.slice(13).join(''),

  // Photos of the real Miyota, with numbered circles. Marks: [number, x, y, circle radius, color, badge x, badge y].
  miyotaSides: () => [
    photo('back', '0 0 1000 803', [[1, 203, 364, 172, GREEN, 60, 170], [2, 530, 136, 0, RED, 760, 60], [3, 428, 371, 58, BLUE, 560, 480], [4, 425, 722, 52, GREEN, 560, 770], [5, 810, 390, 105, INK, 950, 260]],
      'Back: the battery side.', '<b>1</b> Coin cell, an SR626SW (also sold as 377). <b>2</b> Copper coil: never touch it. <b>3</b> Gold wheel, part of the gears. <b>4</b> The stem should go in here, through the thin edge. <b>5</b> The Miyota name.'),
    photo('front', '0 0 800 800', [[1, 406, 375, 88, GREEN, 520, 470], [2, 245, 285, 0, RED, 130, 170], [3, 668, 575, 50, GREEN, 750, 690]],
      'Front: the dial side.', '<b>1</b> Center posts, where the three hands go. <b>2</b> The same copper coil: never touch it. <b>3</b> The stem should go in on this edge, opposite the coil.'),
  ].join(''),
  miyotaCheck: () => [
    photo('back', '0 0 1000 803', [[1, 203, 364, 172, GREEN, 60, 170], [2, 530, 136, 0, RED, 760, 60]],
      'Ask a watch repair shop to test it.', 'They can check the coin cell <b>(1)</b> and feel for the motor\'s pulse without touching the coil <b>(2)</b>. Bring the stem too.'),
    photo('front', '216 185 380 380', [[1, 406, 375, 84, GREEN, 520, 470, 0.5]],
      'Why you can\'t see it move.', 'The post in the middle is smooth and round. Even when it turns, it looks still until a hand is on it.'),
  ].join(''),
  miyotaFit: () => [
    photo('back', '0 0 1000 803', [[1, 965, 420, 0, GREEN, 965, 420], [2, 203, 364, 172, GREEN, 60, 170], [3, 530, 136, 0, RED, 760, 60]],
      'Set it in the printed holder.', 'Hold it by the edges <b>(1)</b>. The battery side <b>(2)</b> faces the back of the watch, and the hands side faces the crystal. Nothing may press on the coil <b>(3)</b>.'),
    photo('back', '170 480 520 323', [[1, 425, 722, 50, GREEN, 540, 765, 0.6]],
      'Slide in the stem.', 'It goes in flat, through the thin edge <b>(1)</b>. The notched end goes in first. <b>Send me a photo of that edge before you push anything in.</b> The hole isn\'t clear in this photo.'),
    pic(220, 150, `${box(18, 40, 60, 70, '#cfd4d7', 'rx="6" stroke="#8c9196"')}${say(48, 80, 'Miyota', 11)}${box(88, 28, 12, 94, '#3d4348')}${say(94, 20, 'case wall', 10)}<path d="M78 75H176" stroke="#8c9196" stroke-width="3"/>${box(176, 60, 16, 30, '#b7bfc4', 'rx="2" stroke="#8c9196"')}${say(184, 106, 'crown', 10)}${wirePath('M146 62V88', RED, 2)}${say(146, 54, 'trim here', 10, RED)}`,
      'Trim it, then add the crown.', 'Mark how much sticks out, take the stem out, and cut off <b>a little at a time</b>. The crown screws onto the cut end. You can\'t make a stem longer again.'),
  ].join(''),
  miyotaDial: () => [
    photo('front', '0 0 800 800', [[1, 290, 600, 46, GREEN, 190, 690], [2, 620, 215, 46, GREEN, 740, 200], [3, 406, 375, 88, RED, 520, 480]],
      'Stick the dial on.', 'Put dial dots on flat metal, such as <b>1</b> and <b>2</b>. Keep them off the center <b>(3)</b> and the coil. The posts come up through the dial\'s hole.'),
    photo('front', '296 265 220 220', [[1, 406, 372, 32, GREEN, 470, 450, 0.3]],
      'Find the posts.', 'All three hands go on the dark tube in the middle <b>(1)</b>, not on the gold ring around it.'),
    pic(220, 150, `${box(20, 122, 180, 14, '#cfd4d7')}${say(48, 133, 'Miyota', 9)}${box(86, 88, 48, 34, '#8f979b')}${box(96, 58, 28, 30, '#aab1b5')}${box(106.500, 28, 7, 30, '#6c757a')}${box(40, 96, 140, 6, GREEN)}${box(30, 66, 160, 5, BLUE)}${box(30, 36, 160, 3, RED)}${say(18, 103, '1', 14, GREEN, 'middle', 'font-weight="700"')}${say(18, 73, '2', 14, BLUE, 'middle', 'font-weight="700"')}${say(18, 42, '3', 14, RED, 'middle', 'font-weight="700"')}`,
      'Press on the hands, in this order.', 'Seen from the side. <b>1</b> Hour hand, on the wide post (1.20 mm). <b>2</b> Minute hand, on the next one (0.70 mm). <b>3</b> Second hand, on the thin tip (0.17 mm). Point all three at 12 and press straight down, gently.'),
    pic(220, 150, `<circle cx="110" cy="75" r="62" fill="#26343d"/>${say(110, 28, '12', 12, '#fff')}${wirePath('M106 78V52', '#fff', 5)}${wirePath('M111 78V38', '#cfd4d7', 3)}${wirePath('M115 86V36', RED, 1.5)}<circle cx="110" cy="78" r="5" fill="#fff"/><path d="M150 40A52 52 0 0 1 150 110m-8-4l8 5 3-9" fill="none" stroke="${GOLD}" stroke-width="3"/>`,
      'Turn the crown through 12 hours.', 'The hands must pass each other without touching. If two rub, stop and send me a photo from the side.'),
  ].join(''),
  miyotaBoard: () => [
    `<figure><svg viewBox="0 0 872 872" role="img" aria-label="Ring board with the Miyota's place circled"><image href="ring-board/condor-ring-board.png" width="872" height="872"/>${marks([[1, 436, 436, 205, GREEN, 436, 436], [2, 436, 66, 72, RED, 560, 40], [3, 436, 735, 0, BLUE, 250, 735], [4, 755, 436, 60, GREEN, 755, 436]])}</svg><figcaption><b>Lower the ring board around it.</b> The Miyota sits in the hole <b>(1)</b>. No wires join them. Don't cover the GPS antenna's place at 12 <b>(2)</b>. The OLED screen's ribbon would go to the gold strips at 6 <b>(3)</b>. The stem passes on the 3 o'clock side <b>(4)</b>. This is a computer picture of the draft.</figcaption></figure>`,
    photo('back', '0 0 1000 803', [[1, 203, 364, 172, GREEN, 60, 170], [2, 393, 468, 0, RED, 520, 640]],
      'Later: change the coin cell.', 'Every few years. Lift out the thin watch battery first, because it sits on top. Then take out the cell <b>(1)</b>. Don\'t bend the metal arm beside it <b>(2)</b>. A watch shop can do this for you.'),
  ].join(''),
  // The top ten rows of the breadboard, close up. One new wire in each picture; the rest are faded.
  nowScreen: () => {
    const step = 76 / 6, X = (c) => 60 + ('abcdefghij'.indexOf(c) + (c > 'e' ? 2 : 0)) * step, Y = (r) => 32 + r * 13, PLUS = 228, MINUS = 241;
    const dot = (x, y) => box(x - 2, y - 2, 4, 4, '#8d8778');
    const rows = Array.from({ length: 10 }, (_, n) => n + 1);
    // Like the real board: a + and - pair on each side, with no holes beside rows 1, 2 and 8.
    const pair = (x) => box(x - 7, 26, 1.6, 146, RED) + box(x + 19, 26, 1.6, 146, '#4a4f54') + say(x, 18, '+', 13, RED, 'middle', 'font-weight="700"') + say(x + 13, 18, '&#8722;', 13, INK, 'middle', 'font-weight="700"')
      + rows.filter((r) => r > 2 && r !== 8).map((r) => dot(x, Y(r)) + dot(x + 13, Y(r))).join('');
    const holes = box(4, 1, 262, 172, '#fcfaf5', 'rx="4" stroke="#cfc8b8"') + box(X('e') + 10, 2, X('f') - X('e') - 20, 170, '#ece7da') + box(41, 2, 1, 170, '#ddd6c6') + box(216, 2, 1, 170, '#ddd6c6')
      + [...'abcdefghij'].map((c) => say(X(c), 11, c, 9, '#555') + rows.map((r) => dot(X(c), Y(r))).join('')).join('')
      + [1, 5, 10].map((r) => say(49, Y(r) + 3, r, 8, '#555') + say(210, Y(r) + 3, r, 8, '#555')).join('') + pair(20) + pair(PLUS);
    const xiao = xiaoTop(X('d') - 7, Y(1) - 16, 1);
    const end = (x, y, color) => `<circle cx="${x}" cy="${y}" r="3.500" fill="${color}"/>`;
    const ring = (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="none" stroke="${RED}" stroke-width="2.200"/>`;
    const join = (x1, y1, x2, y2, color) => wirePath(`M${x1} ${y1}Q${(x1 + x2) / 2} ${y1 - 9} ${x2} ${y2}`, color, 3) + end(x1, y1, color) + end(x2, y2, color);
    const ground = join(X('j'), Y(2), MINUS, Y(3), INK), power = join(X('j'), Y(3), PLUS, Y(3), RED);
    const plug = box(111, 204, 48, 14, '#f4f4f0', 'rx="2" stroke="#999"') + say(135, 230, 'cable from the screen', 9);
    const cable = {
      black: wirePath(`M118 204C118 178 ${MINUS + 8} 190 ${MINUS} ${Y(6)}`, INK) + end(MINUS, Y(6), INK),
      red: wirePath(`M129 204C129 184 ${PLUS - 6} 184 ${PLUS} ${Y(5)}`, RED) + end(PLUS, Y(5), RED),
      white: wirePath(`M140 204C140 176 50 190 ${X('a')} ${Y(5)}`, '#8c9196', 4.5) + wirePath(`M140 204C140 176 50 190 ${X('a')} ${Y(5)}`, '#fff', 2.5) + end(X('a'), Y(5), '#8c9196'),
      yellow: wirePath(`M151 204C151 180 72 190 ${X('a')} ${Y(6)}`, '#d9a400') + end(X('a'), Y(6), '#d9a400'),
    };
    const board = (old, now, title, words, tall) => pic(270, tall ? 236 : 176, `${holes}${xiao}<g opacity=".3">${old}</g>${tall ? plug : ''}${now}`, title, words);
    const base = ground + power;
    return [
      pic(270, 176, holes + box(PLUS - 10, 5, 34, 166, 'none', `rx="6" stroke="${RED}" stroke-width="2"`) + ring(X('a'), Y(1)) + box(X('a') + 8, Y(1) - 6, 66, 13, '#fcfaf5') + say(X('a') + 10, Y(1) + 4, 'a1: top left', 10, RED, 'start', 'font-weight="700"'), 'A. Turn the breadboard like this.', 'Row <b>1</b> at the top, column <b>a</b> on the left. The letters and numbers are printed on the board. You only use the + and &#8722; lines on the <b>right side</b>.'),
      board('', [1, 7].map((r) => ring(X('d'), Y(r)) + ring(X('h'), Y(r))).join(''), 'B. Push in the XIAO.', 'USB socket at the top. The left pins go in <b>d1 to d7</b>, the right pins in <b>h1 to h7</b>. Line up every pin first, then press both sides evenly until it sits flat.'),
      board('', ground + ring(X('j'), Y(2)) + ring(MINUS, Y(3)), 'C. Black jumper wire: j2 to the &#8722; line.', 'Use the &#8722; line on the <b>right side</b>. Its first hole sits beside row 3, so the wire slants down a little. This is ground.'),
      board(ground, power + ring(X('j'), Y(3)) + ring(PLUS, Y(3)), 'D. Red jumper wire: j3 to the + line.', 'Use the + line on the <b>right side</b>, first hole. This brings 3.3V power from the XIAO. <b>Check it\'s row 3, not row 1.</b> Row 1 is 5V.'),
      ART.beep().replace(/<b>Beep test[^<]*<\/b>/, '<b>E. Beep test, USB still unplugged.</b>'),
      ART.volts().replace(/<b>Volts test[^<]*<\/b>/, '<b>F. Now plug in USB: volts test.</b>').replace('</figcaption>', ' <b>Then unplug USB again.</b></figcaption>'),
      ART.screenPlug().replace(/<b>The plug fits one way\.<\/b>/, '<b>G. Plug the cable into the screen.</b> The white plug fits one way.'),
      board(base, cable.black + ring(MINUS, Y(6)), 'H. Black cable wire: the &#8722; line.', 'Push the metal pin all the way in.', true),
      board(base + cable.black, cable.red + ring(PLUS, Y(5)), 'I. Red cable wire: the + line.', 'Same line as your red jumper.', true),
      board(base + cable.black + cable.red, cable.white + ring(X('a'), Y(5)), 'J. White cable wire: a5.', 'Column a, row 5. It carries the picture to the screen.', true),
      board(base + cable.black + cable.red + cable.white, cable.yellow + ring(X('a'), Y(6)), 'K. Yellow cable wire: a6.', 'Just below the white one. It keeps the screen and XIAO in step.', true),
      pic(270, 236, holes + xiao + plug + base + Object.values(cable).join(''), 'L. Stop and compare.', 'It should look just like this. <b>Send me a photo before you plug in</b> if you\'re not sure.'),
      ART.screenLit().replace(/<b>Test passed:<\/b>/, '<b>M. Plug in USB and wait 10 seconds.</b> The screen should light up:'),
    ].join('');
  },
  // The breadboard down to row 32, with the two buttons and their wires, one at a time.
  nowButtons: () => {
    const step = 76 / 6, X = (c) => 60 + ('abcdefghij'.indexOf(c) + (c > 'e' ? 2 : 0)) * step, Y = (r) => 26 + r * 13, MINUS = 241;
    const rows = Array.from({ length: 32 }, (_, n) => n + 1);
    const dot = (x, r) => box(x - 2, Y(r) - 2, 4, 4, '#8d8778');
    const pair = (x) => box(x - 7, 26, 1.6, 420, RED) + box(x + 19, 26, 1.6, 420, '#4a4f54') + say(x, 18, '+', 13, RED, 'middle', 'font-weight="700"') + say(x + 13, 18, '&#8722;', 13, INK, 'middle', 'font-weight="700"')
      + rows.filter((r) => r > 2 && r % 6 !== 2).map((r) => dot(x, r) + dot(x + 13, r)).join('');
    const board = box(4, 1, 262, 448, '#fcfaf5', 'rx="4" stroke="#cfc8b8"') + box(X('e') + 10, 2, X('f') - X('e') - 20, 446, '#ece7da')
      + [...'abcdefghij'].map((c) => say(X(c), 11, c, 9, '#555') + rows.map((r) => dot(X(c), r)).join('')).join('')
      + [1, 5, 10, 15, 20, 25, 30].map((r) => say(49, Y(r) + 3, r, 8, '#555') + say(210, Y(r) + 3, r, 8, '#555')).join('') + pair(20) + pair(228) + xiaoTop(X('d') - 7, Y(1) - 16, 1);
    const ring = (x, r) => `<circle cx="${x}" cy="${Y(r)}" r="8" fill="none" stroke="${RED}" stroke-width="2.4"/>`;
    const push = (top, name) => box(X('d') - 3, Y(top) - 11, X('g') - X('d') + 6, 48, '#4a5157', 'rx="4"') + `<circle cx="${(X('d') + X('g')) / 2}" cy="${Y(top + 1)}" r="15" fill="#8b9399"/>` + say((X('d') + X('g')) / 2, Y(top + 1) + 3, name, 9, '#fff');
    const wire = (d, color, ends) => wirePath(d, '#fff', 6) + wirePath(d, color, 3) + ends.map(([x, r]) => `<circle cx="${x}" cy="${Y(r)}" r="4" fill="${color}"/>`).join('');
    const side = (from, to, color, out) => wire(`M${X('a')} ${Y(from)}C${out} ${Y(from) - 40} ${out} ${Y(to) + 40} ${X('a')} ${Y(to)}`, color, [[X('a'), from], [X('a'), to]]);
    const ground = (r) => wire(`M${X('j')} ${Y(r)}Q${(X('j') + MINUS) / 2} ${Y(r) - 14} ${MINUS} ${Y(r)}`, INK, [[X('j'), r], [MINUS, r]]);
    const crown = push(20, 'Top'), pusher = push(28, 'Bottom'), w1 = side(20, 2, '#e07b1f', 32), w3 = side(28, 3, '#8250b4', 14);
    const legs = (top) => ['d', 'g'].map((c) => ring(X(c), top) + ring(X(c), top + 2)).join('');
    const fig = (old, now, title, words) => pic(270, 452, `${board}<g opacity=".35">${old}</g>${now}`, title, words);
    return [
      fig('', crown + legs(20), 'A. Top pusher button.', 'Its four legs go in <b>d20, g20, d22 and g22</b>, across the middle gap. Line them up, then press firmly until it sits flat.'),
      fig(crown, w1 + ring(X('a'), 20) + ring(X('a'), 2), 'B. Jumper wire: a20 to a2.', 'It tells the XIAO when you press the top pusher. Row 2 is <b>D1</b> on the XIAO.'),
      fig(crown + w1, ground(22) + ring(X('j'), 22) + ring(MINUS, 22), 'C. Jumper wire: j22 to the &#8722; line.', 'Use the right-hand &#8722; line, straight across.'),
      fig(crown + w1 + ground(22), pusher + legs(28), 'D. Bottom pusher button.', 'Its legs go in <b>d28, g28, d30 and g30</b>.'),
      fig(crown + w1 + ground(22) + pusher, w3 + ring(X('a'), 28) + ring(X('a'), 3), 'E. Jumper wire: a28 to a3.', 'Row 3 is <b>D2</b> on the XIAO.'),
      fig(crown + w1 + ground(22) + pusher + w3, ground(30) + ring(X('j'), 30) + ring(MINUS, 30), 'F. Jumper wire: j30 to the &#8722; line.', 'Right-hand &#8722; line again.'),
      pic(270, 452, board + crown + pusher + w1 + w3 + ground(22) + ground(30), 'G. Stop and compare.', 'Your screen and power wires stay in too. They are left out here so you can see the new ones.'),
    ].join('');
  },
  // ---- the buzzer, in now.js. First the pieces and their labels, then the motor's wires, then one part or wire in each board picture.
  ...(() => {
    const TAG = '#fff3b0';
    const tag = (x, y, words, w = words.length * 7 + 10) => box(x - w / 2, y - 9, w, 17, TAG, 'rx="2" stroke="#b99a2c"') + say(x, y + 4, words, 11, INK, 'middle', 'font-weight="700"');
    const BARE = '#c98a3c', SOLDER = '#dfe4e7';
    const pin = (x, y) => box(x, y - 5, 20, 10, INK, 'rx="2"') + box(x + 20, y - 1.5, 16, 3, GOLD);           // the plug end of a jumper wire
    const half = (y, color, bare = true) => wirePath(`M92 ${y}H170`, color, 7) + (bare ? wirePath(`M72 ${y}H92`, BARE, 4) : '') + pin(170, y);
    const motor = (x, y) => `<circle cx="${x}" cy="${y}" r="20" fill="#cfd4d7" stroke="#8c9196" stroke-width="2"/>`;
    const hot = (x, y, turn) => ironTip(x, y, turn);
    const step = (body, title, words) => pic(220, 150, body, title, words);

    // The board from row 36 down. Columns a to e are drawn wide, and f to j narrow, because nothing goes in them here.
    const X = (c) => ({ a: 62, b: 86, c: 110, d: 134, e: 158, f: 190, g: 199, h: 208, i: 217, j: 226, '+': 254, '-': 276 })[c], Y = (r) => 32 + (r - 36) * 15;
    const USED = [38, 42, 45, 46, 47, 52];
    const board = (last) => {
      const rows = Array.from({ length: last - 35 }, (_, n) => 36 + n), low = Y(last) + 10;
      const dot = (x, y, s = 5) => box(x - s / 2, y - s / 2, s, s, '#a39d8e');
      return box(2, 1, 296, low, '#fcfaf5', 'rx="4" stroke="#cfc8b8"') + box(172, 2, 11, low - 2, '#ece7da')
        + [...'abcde'].map((c) => say(X(c), 17, c, 14, INK, 'middle', 'font-weight="700"')).join('') + say(208, 17, 'f to j', 10, '#777') + say(254, 18, '+', 16, RED, 'middle', 'font-weight="700"') + say(276, 18, '&#8722;', 16, INK, 'middle', 'font-weight="700"')
        + box(243, 24, 2, low - 26, RED) + box(286, 24, 2, low - 26, '#4a4f54')
        + rows.map((r) => [...'abcde'].map((c) => dot(X(c), Y(r))).join('') + [...'fghij'].map((c) => dot(X(c), Y(r), 3)).join('')
          + (r % 6 !== 2 ? dot(X('+'), Y(r)) + dot(X('-'), Y(r)) : '')
          + say(36, Y(r) + 4, r, USED.includes(r) ? 13 : 9, USED.includes(r) ? INK : '#8b867a', 'middle', USED.includes(r) ? 'font-weight="700"' : '')).join('');
    };
    const at = (hole) => [X(hole[0]), Y(Number(hole.slice(1)))];
    const end = (hole, color) => `<circle cx="${at(hole)[0]}" cy="${at(hole)[1]}" r="4" fill="${color}" stroke="#fff"/>`;
    const ring = (...holes) => holes.map((h) => `<circle cx="${at(h)[0]}" cy="${at(h)[1]}" r="9" fill="none" stroke="${RED}" stroke-width="2.4"/>`).join('');
    // The name of each hole, just above it, or below or beside it where a wire is in the way.
    const SPOT = { a38: [0, 14], a45: [0, 14], b46: [0, 14], c42: [0, 14], d52: [0, 14], '-45': [-3, 14], e45: [40, -2], e46: [40, 0], e47: [40, 2] };
    const holeTag = (...holes) => holes.map((h) => { const [x, y] = at(h), [dx, dy] = SPOT[h] || [0, -14], words = h === '-45' ? '&#8722; line' : h === '+52' ? '+ line' : h, w = h.length > 3 || !/[a-j]/.test(h[0]) ? 34 : 25; return box(x + dx - w / 2, y + dy - 6.5, w, 13, TAG, 'rx="2" stroke="#b99a2c" stroke-width=".8"') + say(x + dx, y + dy + 4, words, 11, INK, 'middle', 'font-weight="700"'); }).join('');
    const mark = (...holes) => ring(...holes) + holeTag(...holes);
    const leg = (from, to, middle) => { const [x, y1] = at(from), y2 = at(to)[1]; return wirePath(`M${x} ${y1}V${y2}`, '#8c9196', 2.5) + `<g transform="translate(${x} ${(y1 + y2) / 2}) rotate(90)">${middle}</g>` + end(from, '#6c7176') + end(to, '#6c7176'); };
    const wire = (d, color) => wirePath(d, '#fff', 7) + wirePath(d, color, 4);
    const name = (x, y, words, color = INK) => box(x - words.length * 3.3 - 4, y - 10, words.length * 6.6 + 8, 14, '#fff', `rx="3" stroke="${color}" stroke-width=".8"`) + say(x, y + 1, words, 11, color);
    const tr = `<path d="M${X('e') - 3} ${Y(45) - 9}V${Y(47) + 9}A24 24 0 0 0 ${X('e') - 3} ${Y(45) - 9}" fill="${INK}"/>` + ['e45', 'e46', 'e47'].map((h) => end(h, '#aab1b5')).join('');
    const r1 = leg('b42', 'b46', resistorBody(0, 0, 1)), r2 = leg('c38', 'c42', resistorBody(0, 0, 1));
    const di = leg('d47', 'd52', box(-15, -5.5, 30, 11, '#d98b5a', 'rx="3"') + box(8, -5.5, 5, 11, '#111'));
    const black = wire(`M${at('a45').join(' ')}C110 ${Y(45) - 22} 220 ${Y(45) - 16} ${at('-45').join(' ')}`, INK) + end('a45', INK) + end('-45', INK);
    const red = wire(`M${at('a52').join(' ')}C110 ${Y(52) + 20} 210 ${Y(52) + 18} ${at('+52').join(' ')}`, RED) + end('a52', RED) + end('+52', RED);
    const green = wire(`M${at('a38').join(' ')}Q48 ${Y(36)} 50 22`, GREEN) + end('a38', GREEN);
    const mx = 134, my = Y(57.5);
    const buzz = wire(`M${mx - 16} ${my - 8}C92 ${Y(54)} 92 ${Y(50)} ${at('c47').join(' ')}`, BLUE) + wire(`M${mx - 8} ${my - 16}Q114 ${Y(55)} ${at('c52').join(' ')}`, RED) + motor(mx, my) + say(mx, my + 4, 'motor', 10) + end('c47', BLUE) + end('c52', RED);
    const fig = (old, now, title, words, last = 54) => pic(300, Y(last) + 13, `${board(last)}<g opacity=".4">${old}</g>${now}`, title, words);
    const all = tr + r1 + r2 + di;

    // The top of the board, around a4, with the wires that are already there.
    const top = (() => {
      const rowY = (r) => 36 + (r - 1) * 20, have = { 2: ['#e07b1f', 'top button'], 3: ['#8250b4', 'bottom button'], 5: ['#9aa3a9', 'screen'], 6: ['#d9a400', 'screen'], 7: [BLUE, 'GPS'] };
      const rows = [1, 2, 3, 4, 5, 6, 7];
      const cols = { a: 112, b: 136, c: 160, d: 184 };
      return pic(300, 192, `${box(84, 1, 214, 186, '#fcfaf5', 'rx="4" stroke="#cfc8b8"')}${Object.entries(cols).map(([c, x]) => say(x, 17, c, 14, INK, 'middle', 'font-weight="700"')).join('')}${box(174, 24, 120, 146, BOARD, 'rx="6"')}${say(252, 100, 'XIAO', 16, '#fff')}${box(222, 2, 50, 30, METAL, 'rx="4"')}${say(247, 21, 'USB', 11)}
        ${rows.map((r) => ['a', 'b', 'c'].map((c) => box(cols[c] - 2.5, rowY(r) - 2.5, 5, 5, '#a39d8e')).join('') + `<circle cx="184" cy="${rowY(r)}" r="4" fill="${GOLD}"/>` + say(193, rowY(r) + 4, `D${r - 1}`, 11, r === 4 ? GOLD : '#fff', 'start', r === 4 ? 'font-weight="700"' : '')).join('')}
        ${Object.entries(have).map(([r, [color, what]]) => `<g opacity=".45">${wirePath(`M78 ${rowY(r)}H112`, color, 4)}<circle cx="112" cy="${rowY(r)}" r="4" fill="${color}"/></g>${say(74, rowY(r) + 4, what, 10, '#6c7176', 'end')}`).join('')}
        ${wire(`M20 ${rowY(4)}H112`, GREEN)}<circle cx="112" cy="${rowY(4)}" r="4" fill="${GREEN}" stroke="#fff"/><circle cx="112" cy="${rowY(4)}" r="9" fill="none" stroke="${RED}" stroke-width="2.4"/>${rows.map((r) => box(88, rowY(r) - 7, 12, 14, '#fcfaf5') + say(94, rowY(r) + 4, r, r === 4 ? 14 : 11, INK, 'middle', 'font-weight="700"')).join('')}${tag(142, rowY(4), 'a4', 26)}`,
        'E. Same wire, top end: a4.', 'Row 4 is <b>D3</b> on the XIAO. a4 is the <b>one empty hole</b> between the bottom button\'s wire (a3) and the screen\'s (a5). The colors of your own wires may differ.');
    })();

    return {
      buzzParts: () => [
        step(buzzer(84, 50) + say(110, 138, 'Motor', 13), '1 motor.', 'The small round metal disc with a thin <b>blue</b> and a thin <b>red</b> wire. It\'s the buzzer: it shakes instead of making a sound.'),
        step(`<g transform="translate(-32 -18) scale(1.5)">${transistor(95, 42)}</g>` + say(110, 142, 'Transistor', 13), '1 transistor.', 'Black, with three legs, one flat side and one round side. Read the tiny print on the flat side: it should say <b>PN2222</b>. If it says <b>P2N2222</b>, stop and tell me. Those legs are in the opposite order.'),
        step(`<g transform="translate(-42 -40) scale(1.6)">${diode(95, 62)}</g>` + pointer(150, 26, 127, 50) + say(154, 22, 'black stripe', 12, RED) + say(110, 138, 'Diode', 13), '1 diode.', 'Small orange glass with a <b>black stripe near one end</b>. The stripe decides which way it goes in.'),
        step(resistor(110, 42, 62) + resistor(110, 78, 62) + say(110, 138, '2 resistors', 13), '2 resistors.', 'Yellow, purple, brown, gold. Use <b>new</b> ones, not the ones you practiced on. They work either way around.'),
        step([[INK, 30, '1'], [RED, 58, '2'], [GREEN, 86, '3'], ['#e07b1f', 114, '4']].map(([c, y, n]) => say(16, y + 5, n, 13, INK, 'middle', 'font-weight="700"') + wirePath(`M64 ${y}H156`, c, 6) + pin(156, y) + `<g transform="translate(220 0) scale(-1 1)">${pin(156, y)}</g>`).join('') + wirePath('M110 102V126', RED, 2) + say(110, 140, 'cut this one', 12, RED), '4 jumper wires.', 'With a pin on both ends. <b>Number 3 must be at least 5 inches long.</b> Number 4 gets cut in half. Any color works, because you\'ll label them.'),
        step([[INK, 30, ['a45', '&#8722; line']], [RED, 72, ['a52', '+ line']], [GREEN, 114, ['a38', 'a4']]].map(([c, y, [l, r]]) => wirePath(`M30 ${y}H190`, c, 6) + tag(56, y, l, 40) + tag(160, y, r, 52)).join(''), 'Label both ends.', 'Fold a bit of tape around each end and write its hole on it. <b>Black: a45 and &#8722;. Red: a52 and +. Green: a38 and a4.</b> If your colors are different, go by the labels.'),
      ].join(''),

      buzzSolder: () => [
        step(wirePath('M50 60H106M114 60H170', '#e07b1f', 7) + pin(170, 60) + `<g transform="translate(220 0) scale(-1 1)">${pin(170, 60)}</g>` + wirePath('M110 30V90', RED, 2.5) + say(110, 22, 'cut in the middle', 12, RED) + say(110, 122, 'Each half keeps one pin', 13), '1. Cut wire number 4 in half.', 'Use scissors or cutters. You now have two short wires, each with a pin on one end.'),
        step(half(50, '#e07b1f') + half(96, '#e07b1f') + wirePath('M72 30H92M72 26V34M92 26V34', RED, 1.6) + say(82, 20, '1/4 inch', 12, RED) + say(110, 130, 'Bare metal at the cut ends', 13), '2. Strip the cut ends.', 'Take off 1/4 inch of plastic (6 mm). Roll the wire gently under the blade so you nick only the plastic. Then twist the loose metal hairs together.'),
        step(half(50, '#e07b1f') + half(96, '#e07b1f') + tag(128, 50, 'BLUE c47') + tag(128, 96, 'RED c52'), '3. Label the two halves now.', 'One says <b>BLUE c47</b>, the other says <b>RED c52</b>. Once they\'re taped they look the same, so this matters.'),
        step(half(70, '#e07b1f') + box(72, 66, 20, 8, SOLDER, 'rx="4" stroke="#8c9196"') + tag(128, 70, 'BLUE c47') + hot(80, 76, 125) + wirePath('M78 64Q66 40 30 34', '#9aa3a9', 4) + say(34, 24, 'Solder', 12), '4. Coat each bare end with solder.', 'Tape the wire to your wood board first. Iron <b>under</b> the bare metal, count to two, then touch a little solder to the <b>top</b>. It should soak in and turn silver. Do both halves.'),
        step(motor(26, 42) + wirePath('M44 48Q58 66 90 66', BLUE, 2.5) + wirePath('M76 66H92', '#8c9196', 2.5) + half(72, '#e07b1f') + box(72, 69, 20, 7, SOLDER, 'rx="3" stroke="#8c9196"') + tag(128, 72, 'BLUE c47') + pointer(112, 34, 84, 62) + say(116, 30, 'side by side, touching', 11, RED, 'start').replace('x="116"', 'x="96"') + say(110, 126, 'Tape both wires down', 13), '5. Lay the thin blue wire on top.', 'The motor\'s wire should have a little bare metal at its tip. Lay that tip along the silver end labelled <b>BLUE c47</b>, and tape both down so nothing moves. <b>No bare metal?</b> Stop and send me a photo. Don\'t pull on it.'),
        step(motor(26, 42) + wirePath('M44 48Q58 66 90 66', BLUE, 2.5) + half(72, '#e07b1f') + `<ellipse cx="82" cy="69" rx="13" ry="7" fill="${SOLDER}" stroke="#8c9196"/>` + tag(128, 72, 'BLUE c47') + hot(84, 78, 110) + say(160, 120, '1 to 2 seconds', 13, RED), '6. Touch them with the iron.', 'The solder already on the wire melts and grabs the thin one. <b>Lift the iron right away</b> and keep still for 5 seconds. The thin wire breaks if it gets too hot.'),
        step(motor(26, 72) + wirePath('M44 66Q56 44 82 44', BLUE, 2.5) + wirePath('M44 78Q56 104 82 104', RED, 2.5) + half(44, '#e07b1f') + half(104, '#e07b1f') + [44, 104].map((y) => `<ellipse cx="82" cy="${y}" rx="12" ry="6" fill="${SOLDER}" stroke="#8c9196"/>`).join('') + tag(128, 44, 'BLUE c47') + tag(128, 104, 'RED c52') + say(140, 78, 'these must never touch', 11, RED), '7. Do the same with red.', 'The thin <b>red</b> wire goes to the half labelled <b>RED c52</b>. Then unplug the iron and let everything cool for 5 minutes.'),
        pic(260, 230, bigDial(10), '8. Set the meter to the yellow 200.', 'It\'s in the &#937; part of the dial, right beside the beep setting. Red lead in the <b>right</b> hole, black in the middle.'),
        step(meter(6, 6, '31.0', -1).replace(say(59, 93, '&#8226;)))', 9, YELLOW, 'middle', 'font-weight="700"'), '').replace('rotate(-18)', 'rotate(180)') + motor(112, 72) + wirePath('M130 64Q140 42 150 42H180M130 80Q140 104 150 104H180', '#e07b1f', 5) + box(180, 40, 16, 4, GOLD) + box(180, 102, 16, 4, GOLD) + `<g transform="translate(192 40) rotate(20)">${probe(0, 0, INK)}</g><g transform="translate(192 106) rotate(160)">${probe(0, 0, RED)}</g>`, '9. Test both joints at once.', 'Touch one probe to each <b>pin</b>, either way around. <b>A number, about 10 to 100, means both joints are good.</b> Yours won\'t be exactly this one. OL or a lone 1 means a joint is loose. Close to 0 means the two joints touch.'),
        step(motor(26, 72) + wirePath('M44 66Q56 44 82 44', BLUE, 2.5) + wirePath('M44 78Q56 104 82 104', RED, 2.5) + half(44, '#e07b1f') + half(104, '#e07b1f') + tape(62, 34, 42, 20) + tape(62, 94, 42, 20) + tag(138, 44, 'BLUE c47', 60) + tag(138, 104, 'RED c52', 60), '10. Tape each joint by itself.', 'Wrap one piece of tape around each joint, so no bare metal shows. <b>Two joints, two pieces of tape.</b> Set the motor aside. It goes in last.'),
      ].join(''),

      buzzBoard: () => [
        fig('', mark('a38', 'a45', 'a52') + name(118, Y(49) + 3, 'all empty now'), 'A. Find this part of the board.', 'It\'s the empty half <b>below your buttons</b>. The board prints only every fifth number, so find <b>45</b> and count from there: 46 and 47 are the next two down. The buttons, screen and GPS stay where they are.'),
        fig('', black + mark('a45', '-45'), 'B. Black wire: a45 to the &#8722; line.', 'Label a45 goes in column <b>a</b>, row 45. The other end goes straight across to the &#8722; line on the <b>right</b>.'),
        fig(black, red + mark('a52', '+52'), 'C. Red wire: a52 to the + line.', 'Label a52 goes in column <b>a</b>, row 52. The other end goes across to the + line on the <b>right</b>.'),
        fig(black + red, green + mark('a38') + name(92, Y(36) + 3, 'up to a4', GREEN), 'D. Green wire, bottom end: a38.', 'Column <b>a</b>, row 38. Lead the rest of the wire up the left side, past the buttons.'),
        top,
        fig(black + red + green, tr + `<rect x="${X('e') - 9}" y="${Y(45) - 10}" width="18" height="${Y(47) - Y(45) + 20}" rx="9" fill="none" stroke="${RED}" stroke-width="2.4"/>` + holeTag('e45', 'e46', 'e47') + pointer(112, Y(49), X('e') - 4, Y(46)) + name(96, Y(49) + 3, 'flat side'), 'F. Transistor: e45, e46, e47.', 'One leg in each hole. Spread the legs a little first. <b>The flat side with the print faces column a</b>, and the round side faces the middle gap. Push it in until about half the legs are hidden.'),
        pic(300, 190, `<g transform="translate(-20 -28) scale(1.8)">${transistor(95, 42)}</g>${say(128, 152, 'e45', 13, INK, 'end')}${say(151, 166, 'e46', 13)}${say(176, 152, 'e47', 13, INK, 'start')}${say(40, 60, 'row 45', 13, '#6c7176')}${say(40, 76, 'is on this side', 10, '#6c7176')}${say(258, 60, 'row 47', 13, '#6c7176')}${say(258, 76, 'is on this side', 10, '#6c7176')}`, 'F, checked from the left.', 'Look at it from the board\'s left edge. You should see the <b>flat side and its print</b>, with row 45 on your left and row 47 on your right. If you see the round side, pull it out and turn it around.'),
        fig(black + red + green + tr, r1 + mark('b42', 'b46'), 'G. First resistor: b42 and b46.', 'Bend both legs down, 4 holes apart, and trim them to about 3/8 inch. Column <b>b</b>. Either way around is fine.'),
        fig(black + red + green + tr + r1, r2 + mark('c38', 'c42'), 'H. Second resistor: c38 and c42.', 'Column <b>c</b>, a bit higher up. Row 42 now holds one leg of each resistor. That\'s how they join, with no solder.'),
        fig(black + red + green + tr + r1 + r2, di + mark('d47', 'd52') + pointer(82, Y(51) + 7, X('d') - 6, Y(50.3)) + name(76, Y(52) - 1, 'stripe', RED), 'I. Diode: d47 and d52.', '<b>The black stripe is at the bottom, toward row 52.</b> Column <b>d</b>. Check it twice: backwards, it makes a short circuit.'),
        fig(black + red + green + all, buzz + mark('c47', 'c52'), 'J. Motor wires, last: c47 and c52.', 'The one labelled <b>BLUE goes in c47</b>, and the one labelled <b>RED goes in c52</b>. Tape the motor onto the empty rows at the bottom, so nothing pulls on its thin wires.', 60),
        fig('', black + red + green + all + buzz + name(80, Y(36) + 3, 'to a4', GREEN) + holeTag('a38', 'c38', 'b42', 'c42', 'a45', '-45', 'b46', 'e45', 'e46', 'e47', 'c47', 'd47', 'a52', 'c52', 'd52', '+52'), 'K. Stop and compare.', 'It should look just like this. Now go through the list below.', 60),
      ].join(''),
    };
  })(),
  // What the watch software draws with no GPS, copied from the software itself: 36 rows of 64 dots.
  nowCondor: () => {
    const SHOTS = {
    start: '0000000000000000000113803de38000000114404514400000019440411400000001544041e38000000134404d0040000001144045044000000113803d038000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000007fe1ff83ff000000ffe1ffc7ff000000ffe1ffc7ff00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
    hole: '0000000000000000022720f800f08f000228a080008948800228a080008a288003e8a0f000f22f000228a0800083ea000228a0800082290002273ef800822880000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000007f800000ff0000007f800000ff0000003f8000007f00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
    everyday: '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000007d17de45e1110000411411451291000041141129144a000079179e11144400004114141117c4000040a41211144400007c47d111e4440000000000000000000000000000000000000000000000000000000000000000000000044e79f00000000006d14500000000000551450000000000055145e00000000005514500000000000451450000000000044e79f00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
    timer: '000000000000000000003e722fbc000000002a236822000000000822a822000000000822af3c000000000822a82800000000082228240000000008722fa2000000000000000000000000000000000000000000000000000000000000000000000007f80070038000000ff801f80fc000000ff001fc0fe000000e00039c1ce000000e00030e187000000e00070e387000000e00c70e387000000fe0e706383000000ff00606303000000e780607303800000c38060730380000001c060730380000001c060730380000001c060630300000001c070638300000001cc70e38700000081ce70e387000001c18430e187000001e38039c1ce000000ff001fc0fe0000007f001f80fc0000003c0007003800000000000000000000000000000000000',
    steps: '000000000000000000001cfbef1c0000000022aa08a200000000202208a0000000001c23cf1c00000000022208020000000022220822000000001c23e81c0000000000000000000000000000000000000000000000000000000000000000000000000003e000000000000007f00000000000000ff80000000000001f7c0000000000001c1c0000000000003c1e000000000000380e000000000000380e000000000000780f00000000000070070000000000007007000000000000700700000000000070070000000000007007000000000000780f000000000000380e000000000000380e0000000000003c1e0000000000001c1c0000000000001f7c0000000000000ff800000000000007f000000000000003e00000000000000000000000',
    };
    const glass = (name, title, words) => {
      let d = '';
      for (let y = 0; y < 36; y++) for (let x = 0; x < 64; x++) if (parseInt(SHOTS[name][y * 16 + (x >> 2)], 16) >> (3 - x % 4) & 1) d += `M${x} ${y + 6}h1v1h-1z`;
      return pic(80, 60, `${box(0, 0, 80, 60, '#1f7fb5', 'rx="3"')}${box(5, 4, 70, 52, '#0d1013', 'rx="1"')}<g transform="translate(8 6)"><path d="${d}" fill="#eef6ff"/></g>`, title, words);
    };
    return [
      glass('start', 'A. It starts like this.', 'NO GPS is right for now, because the GPS isn\'t connected. <b>The screen turns off after 7 seconds.</b> Press the <b>bottom pusher</b>, the lower button, to wake it.'),
      glass('hole', 'B. Press the bottom pusher a few times.', 'Each press shows the next golf page. They are empty until the GPS finds a course.'),
      glass('everyday', 'C. Press the top pusher 3 times quickly.', 'That\'s the upper button. All three within a second and a half. It changes to everyday mode.'),
      glass('timer', 'D. Bottom pusher to the timer.', 'Press the top pusher to start it, and again to pause. <b>Watch your watch count down!</b>'),
      glass('steps', 'E. Bottom pusher to steps.', 'It counts real steps. The USB cable makes that hard to try now, so 0 is fine.'),
    ].join('');
  },
  nowLaptop: () => {
    const laptop = (inside) => `${box(20, 16, 180, 104, '#3a4046', 'rx="6"')}${box(28, 24, 164, 88, '#fff')}${inside}${box(6, 122, 208, 10, '#8c9196', 'rx="4"')}`;
    const file = (x, y) => `${box(x, y, 26, 32, '#eef4fb', 'rx="2" stroke="#2f6fc0"')}${say(x + 13, y + 20, 'UF2', 9, BLUE)}`;
    const drive = (x, y) => `${box(x, y, 46, 26, '#dfe3e6', 'rx="4" stroke="#8c9196"')}<circle cx="${x + 38}" cy="${y + 19}" r="3" fill="${GREEN}"/>`;
    return [
      pic(220, 150, laptop(`${file(97, 40)}${say(110, 92, 'xiao-board-test-2.uf2', 10)}`), 'A. Download the file', 'on the laptop, with the blue button below. Don\'t open it.'),
      pic(220, 150, `${xiaoTop(66, 34, 1)}${box(92, 0, 38, 22, '#4a5157', 'rx="5"')}${pointer(36, 30, 83, 40)}${say(30, 24, 'Reset', 12, RED)}${say(30, 52, 'x 2', 14, RED)}`, 'B. Plug in, then press Reset twice.', 'Two quick presses, like a double-click, on the tiny button left of the USB socket. Use a toothpick, not metal.'),
      pic(220, 150, laptop(`${drive(87, 42)}${say(110, 90, 'XIAO-SENSE', 13, INK, 'middle', 'font-weight="700"')}`), 'C. A new drive appears.', 'It shows up like a USB stick, named <b>XIAO-SENSE</b>. If it says XIAO-BOOT, stop and tell me: that\'s the kind without the motion sensor.'),
      pic(220, 150, laptop(`${file(44, 50)}${wirePath('M78 66H122m-8-6l8 6-8 6', RED, 3)}${drive(130, 52)}${say(110, 104, 'drag it on', 11, RED)}`), 'D. Drag the file onto the drive.', 'The drive then disappears by itself. <b>That\'s normal</b>, even if Windows shows an error. Press Cancel.'),
      pic(220, 150, `${xiaoTop(66, 20, 1)}${[[RED, 60], [GREEN, 110], [BLUE, 160]].map(([c, x]) => `<circle cx="${x}" cy="138" r="8" fill="${c}"/>`).join('')}`, 'E. Watch the light.', 'Red, green, blue, over and over: <b>the XIAO runs the test.</b>'),
    ].join('');
  },
  nowOnline: () => [
    pic(220, 150, `${box(60, 26, 100, 96, '#fff', 'rx="6" stroke="#8c9196"')}${box(60, 26, 100, 24, RED, 'rx="6"')}${say(110, 43, 'Return by', 13, '#fff')}${say(110, 98, '?', 46)}`, 'Amazon:', 'open your XIAO order and write down the last day you can return it. Tell me the date.'),
  ].join(''),

  // The steel test. Views A to C and F are from above, D and E from the side.
  nowSteel: () => {
    const nickel = (x, y) => box(x, y, 6, 34, '#cfd4d7', 'stroke="#7f868b" stroke-width=".8"');
    const ruler = (x, y, h = 104) => `${box(x, y, 9, h, '#9aa1a8', 'stroke="#5f666c"')}`;
    const above = (gap, coins) => `${box(0, 0, 240, 170, '#e9dcc3')}${tape(8, 34, 24, 16)}${tape(8, 118, 24, 16)}${box(18, 30, 84, 108, '#d9bd8b')}${antenna(38, 52)}${wirePath('M56 114Q52 150 4 156', INK, 2.5)}${coins}${ruler(100 + gap, 30)}${say(100 + gap + 5, 24, 'steel', 11)}`;
    const side = (coins, gap) => `${box(0, 134, 240, 36, '#e9dcc3')}${box(20, 122, 74, 12, '#d9bd8b')}${box(30, 104, 62, 18, '#e6e08f', 'stroke="#b9b35f"')}${say(61, 117, 'antenna', 10)}${ruler(92 + gap, 50, 84)}${box(106 + gap, 84, 50, 50, '#c49a6c', 'stroke="#8d6b43"')}${say(131 + gap, 112, 'box', 11)}${coins}`;
    return [
      pic(240, 170, `${box(0, 0, 240, 170, '#e9dcc3')}${tape(12, 30, 22, 14)}${tape(82, 30, 22, 14)}${box(20, 38, 78, 78, '#d9bd8b')}${antenna(28, 46)}${wirePath('M60 108Q70 150 130 128', INK, 2.5)}${box(128, 92, 44, 58, '#fbfaf6', 'stroke="#b9b5aa"')}${box(136, 98, 28, 34, BOARD, 'rx="3"')}${wirePath('M172 120H190', INK, 4)}${box(188, 60, 48, 84, '#59636b', 'rx="4"')}${box(193, 66, 38, 40, '#dfe8ee')}${say(59, 24, 'antenna', 11)}${say(150, 86, 'breadboard', 10)}${say(212, 54, 'laptop', 11)}`, 'A. Tape the antenna down.', 'Outside, on a wood or plastic table, with open sky. Put it on cardboard, <b>flat face up</b>. Move the breadboard and laptop as far away as the wires let you. <b>Don\'t move the antenna again.</b>'),
      pic(240, 170, above(110, '') + arrow(114, 84, 196, 84) + say(155, 74, '2 m away', 11, RED), 'B. Record with no metal.', 'Keep the steel, your phone and your keys 2 meters (6 feet) away. Press <b>Record: No metal</b> below, and step back for 5 minutes.'),
      pic(240, 170, `${above(32, [0, 1, 2, 3, 4].map((i) => nickel(100 + i * 6.2, 66)).join(''))}${say(170, 90, '5 nickels', 11, RED, 'start')}${pointer(168, 86, 126, 82)}`, 'C. Measure 10 mm with nickels.', 'One US nickel is about <b>2 mm</b> thick, so 5 stacked are about 10 mm. Stand them on edge against the antenna, then slide the steel up to them.'),
      pic(240, 170, side('', 32) + arrow(108, 40, 108, 14) + say(100, 30, 'nickels out', 11, RED, 'end'), 'D. Take the nickels out.', 'From the side: the steel stands up on its long edge, taped to a cardboard box. <b>Take the nickels away before you record</b>, because they are metal too.'),
      pic(240, 170, side('', 7) + `<path d="M92 94V80M99 94V80" stroke="${RED}" stroke-width="1.5"/>` + pointer(66, 50, 95.5, 82) + say(60, 44, '2 mm gap', 11, RED), 'E. Do it again, closer.', 'Use <b>2 nickels for 4 mm</b>, then <b>1 nickel for 2 mm</b>. Move only the steel. Take the nickels out and record 5 minutes each time.'),
      pic(240, 170, above(110, '') + arrow(114, 84, 196, 84) + say(155, 74, 'steel away', 11, RED), 'F. Take the steel away and record again.', 'This last one shows if the sky changed by itself. <b>Don\'t skip it.</b>'),
    ].join('');
  },
  // The GPS antenna test. From above unless it says from the side. About 2.5 dots to the millimeter, with 12 o'clock on the Miyota facing the antenna.
  nowMetal: () => {
    const nickel = (x, y) => box(x, y, 5, 34, '#cfd4d7', 'stroke="#7f868b" stroke-width=".8"');
    const miyota = (x, y) => `${box(x + 20, y - 26, 4, 30, METAL, 'stroke="#7f868b" stroke-width=".8"')}${box(x, y, 46, 38, '#8f979d', 'rx="9" stroke="#5f666c" stroke-width="1.5"')}<circle cx="${x + 23}" cy="${y + 19}" r="6" fill="${GOLD}" stroke="#8a6d1e"/>${say(x + 9, y + 23, '12', 9, '#fff')}`;
    const table = `${box(0, 0, 240, 170, '#e9dcc3')}${tape(4, 40, 20, 14)}${tape(4, 112, 20, 14)}${box(14, 34, 78, 96, '#d9bd8b')}${antenna(28, 52)}${wirePath('M46 114Q42 150 4 156', INK, 2.5)}`;
    const beside = (gap, more = '') => `${table}${box(92 + gap, 56, 62, 56, '#d9bd8b', 'stroke="#b99a63"')}${miyota(90 + gap, 65)}${more}`;
    const side = (under, label) => `${box(0, 134, 240, 36, '#e9dcc3')}${box(18, 120, 74, 14, '#d9bd8b')}${box(28, 100, 62, 20, '#e6e08f', 'stroke="#b9b35f"')}${say(59, 114, 'antenna', 10)}${under}${box(104, 104, 46, 20, '#8f979d', 'rx="3" stroke="#5f666c"')}${box(125, 96, 4, 8, GOLD)}${say(127, 118, 'Miyota', 10, '#fff')}<path d="M90 88V74M103 88V74M90 81H103" stroke="${RED}" stroke-width="1.5"/>${say(97, 66, '4 mm gap', 11, RED)}${label}`;
    const foil = `<path d="M102 124H152V134H102Z" fill="#dfe4e7" stroke="#8c9196"/><path d="M108 124l5 10m6-10l5 10m6-10l5 10m6-10l4 10" stroke="#a9b0b5"/>`;
    const laptop = (x, y) => `${box(x, y, 48, 66, '#59636b', 'rx="4"')}${box(x + 5, y + 6, 38, 32, '#dfe8ee')}`;
    return [
      pic(240, 170, `${box(0, 0, 240, 170, '#e9dcc3')}${tape(8, 46, 20, 14)}${tape(86, 46, 20, 14)}${box(18, 38, 78, 82, '#d9bd8b')}${antenna(26, 48)}${wirePath('M58 110Q70 152 130 128', INK, 2.5)}${box(128, 92, 44, 58, '#fbfaf6', 'stroke="#b9b5aa"')}${box(136, 98, 28, 34, BOARD, 'rx="3"')}${wirePath('M172 120H190', INK, 4)}${laptop(188, 76)}${say(57, 26, 'antenna', 11)}${say(150, 86, 'breadboard', 10)}${say(212, 68, 'laptop', 11)}`, '1. Tape the antenna down.', 'Outside, on a wood or plastic table, with open sky. Put it on cardboard about 3 mm thick, <b>flat face up</b>. <b>Don\'t move it again until the end.</b>'),
      pic(240, 170, `${table}${arrow(112, 84, 172, 84)}${miyota(184, 65)}${say(206, 128, 'Miyota', 11)}${say(142, 74, '2 m away', 11, RED)}`, '2. Record: GPS alone.', 'Put the Miyota, foil, phone and keys 2 meters (6 feet) away. Press <b>Record</b> below, and step back for 5 minutes.'),
      pic(240, 170, `${beside(0)}${say(176, 88, 'touching', 11, RED, 'start')}${pointer(174, 84, 93, 92)}${say(118, 32, 'stem', 11, INK, 'start')}`, '3. Record: Miyota touching.', 'Set the Miyota on cardboard 2 mm thick, gold center up. With the antenna on your left, the <b>stem\'s side points away from you</b>. Slide it against the antenna. This one is meant to look bad.'),
      pic(240, 170, `${beside(13, nickel(91, 67) + nickel(97, 67))}${say(178, 128, '2 nickels', 11, RED, 'start')}${pointer(176, 124, 99, 96)}`, '4. Measure a 4 mm gap.', 'Two US nickels together are about 4 mm. Stand them between the antenna and the Miyota, and slide the Miyota up to them.'),
      pic(240, 170, side(box(102, 124, 50, 10, '#d9bd8b', 'stroke="#b99a63"'), `${arrow(97, 52, 97, 18)}${say(108, 30, 'nickels out', 11, RED, 'start')}${pointer(176, 146, 148, 130)}${say(178, 150, 'cardboard', 10, INK, 'start')}`), '5. Record: Miyota 4 mm away.', 'From the side. <b>Take the nickels out first</b>, because they are metal too. Then record.'),
      pic(240, 170, `${box(20, 46, 60, 46, '#d9bd8b', 'stroke="#b99a63"')}${say(50, 38, '24 mm', 11)}${say(50, 73, 'cardboard', 10)}${say(50, 108, '18 mm tall,', 11)}${say(50, 122, '2 mm thick', 11)}${arrow(92, 69, 134, 69)}<path d="M146 46H206V92H146Z" fill="#dfe4e7" stroke="#8c9196"/><path d="M146 58l20-12m-20 30l46-30m-46 46l60-42m-40 42l40-28" stroke="#b4bbc0"/>${say(176, 38, 'kitchen foil', 11)}${say(176, 108, 'a pretend', 11)}${say(176, 122, 'battery', 11)}`, '6. Make a pretend battery.', 'The watch\'s thin battery isn\'t here yet. Wrap the cardboard in kitchen foil. <b>Keep the foil away from your real battery and the boards.</b>'),
      pic(240, 170, side(foil, `${pointer(176, 146, 148, 130)}${say(178, 150, 'foil piece', 10, INK, 'start')}`), '7. Record: With battery.', 'From the side. Swap the cardboard under the Miyota for the foil piece. Keep the <b>same 4 mm gap</b>: check it with the nickels, then take them out.'),
      pic(240, 170, `${table}${arrow(112, 84, 172, 84)}${say(206, 80, 'all metal', 11)}${say(206, 94, 'away', 11)}`, '8. Record: GPS alone again.', 'Move everything 2 meters away. This shows if the sky changed by itself. <b>Don\'t skip it.</b>'),
    ].join('');
  },
  nowWait: () => {
    const cross = wirePath('M172 18L204 50M204 18L172 50', RED, 6);
    return [
      pic(220, 150, `${box(40, 54, 90, 56, '#cfd4d7', 'rx="5" stroke="#8c9196"')}${say(85, 80, '500 mAh', 15)}${say(85, 98, '3.7 V', 12)}${wirePath('M130 74H158', RED)}${wirePath('M130 88H158', INK)}${box(158, 68, 18, 26, '#f4f4f0', 'rx="2" stroke="#aaa"')}${cross}`, 'Don\'t use the 500 mAh battery.', 'Don\'t plug it in, cut it or bend it. Keep it somewhere cool and dry.'),
      pic(220, 150, `${xiaoTop(66, 30, 0.95)}${iron(150, 96)}${cross}`, 'Don\'t solder the XIAO.', 'You might not be able to return it.'),
      pic(220, 150, `${box(24, 40, 130, 74, '#fbfaf6', 'rx="4" stroke="#aaa"')}${Array.from({ length: 14 }, (_, i) => [50, 60, 70, 86, 96, 104].map((y) => box(32 + i * 8.5, y, 3, 3, '#999')).join('')).join('')}${wirePath('M42 61Q70 22 100 61', RED)}${wirePath('M60 97Q96 58 134 87', GREEN)}${cross}`, 'Don\'t start the wiring.', 'First the XIAO has to pass its test on a computer.'),
    ].join('');
  },
};
const art = (name) => `<div class="pics ${name}">${ART[name]()}</div>`;

// The watch screens in step 11, drawn by the simulator's own code.
function drawGolfScreens() {
  const screens = { FINDING: drawFinding, FOUND: drawFound(['RANCHO', 'PARK'], 1, false), YARDS: (d) => drawCenter(d, { fix: 'fix', centerYards: 383 }) };
  const d = new GFX(LCD_WIDTH, LCD_HEIGHT);
  useSerifNumerals(false);
  for (const canvas of document.querySelectorAll('[data-golf]')) {
    d.clearDisplay();
    screens[canvas.dataset.golf](d);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0b0c0d';
    ctx.fillRect(0, 0, LCD_WIDTH, LCD_HEIGHT);
    ctx.fillStyle = '#f7fafc';
    d.buffer.forEach((v, i) => { if (v === BLACK) ctx.fillRect(i % LCD_WIDTH, Math.floor(i / LCD_WIDTH), 1, 1); });
  }
}

// pocket.js draws with these too
const SKETCH = { pic, box, say, wirePath, xiaoTop, xiaoBack, gpsLabels, gpsChips, button, buzzer, antenna, INK, GOLD, METAL, RED, GREEN, BLUE };
return { ART, art, drawGolfScreens, SKETCH };
})();
