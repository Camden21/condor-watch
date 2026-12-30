// lesson-art.js - the small drawings in the Build lesson and the Do now tab. Our own drawings, made
// to match the makers' photos: where the pins, labels, reset button and pads are.
// Wrapped in a function, so its short names can't clash with the other files.

const { ART, art, drawGolfScreens } = (() => {
const INK = '#24282b', BOARD = '#26343d', GOLD = '#e3c565', METAL = '#b7bfc4', RED = '#d03a2f', GREEN = '#2e8b4f', BLUE = '#2f6fc0';
const pic = (w, h, body, title, words = '') => `<figure><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${title.replace(/<[^>]*>/g, '')}">${body}</svg><figcaption><b>${title}</b> ${words}</figcaption></figure>`;
const box = (x, y, w, h, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${more}/>`;
const say = (x, y, text, size = 10, color = INK, anchor = 'middle', more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}" ${more}>${text}</text>`;
const wirePath = (d, color, width = 3) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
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

const button = (x, y) => `${[[0, 8], [0, 34], [48, 8], [48, 34]].map(([a, b]) => box(x + a - 6, y + b - 2, 12, 4, METAL)).join('')}${box(x, y, 48, 42, '#4a5157', 'rx="4"')}<circle cx="${x + 24}" cy="${y + 21}" r="12" fill="#8b9399"/>`;
const buzzer = (x, y) => `${wirePath(`M${x} ${y}q30 14 26 44`, BLUE, 2)}${wirePath(`M${x + 4} ${y}q38 10 38 44`, RED, 2)}<circle cx="${x}" cy="${y}" r="17" fill="#cfd4d7" stroke="#8c9196"/>`;
const resistor = (x, y) => `${box(x - 34, y - 1, 68, 2, '#8c9196')}${box(x - 15, y - 6, 30, 12, '#d9bd8b', 'rx="5"')}${[['#e3c800', -9], ['#8250b4', -3], ['#7a4a21', 3], ['#c9a43a', 9]].map(([c, d]) => box(x + d - 1.2, y - 6, 2.6, 12, c)).join('')}`;
const diode = (x, y) => `${box(x - 34, y - 1, 68, 2, '#8c9196')}${box(x - 14, y - 5, 28, 10, '#d98b5a', 'rx="3"')}${box(x + 7, y - 5, 4, 10, '#111')}`;
const transistor = (x, y) => `${[-9, 0, 9].map((d) => box(x + d - 1, y + 14, 2, 30, '#8c9196')).join('')}<path d="M${x - 15} ${y + 15}V${y - 8}Q${x} ${y - 24} ${x + 15} ${y - 8}V${y + 15}Z" fill="${INK}"/>${box(x - 12, y - 6, 24, 18, '#3b4247')}${say(x, y + 6, '2222', 8, '#fff')}`;

const meter = (x, y, reading, setting, tips = '') => `<g transform="translate(${x} ${y})">${box(0, 0, 78, 122, '#e0a51b', 'rx="9"')}${box(8, 8, 62, 28, '#cfdccb', 'rx="3"')}${say(39, 28, reading, 16, INK, 'middle', 'font-family="monospace"')}
  <circle cx="39" cy="66" r="19" fill="${INK}"/><path d="M39 66V50" stroke="#fff" stroke-width="3"/>${say(39, 45, setting, 9.5, INK, 'middle', 'font-weight="700"')}
  <circle cx="24" cy="104" r="6" fill="${INK}"/><circle cx="54" cy="104" r="6" fill="${RED}"/>${say(24, 95, 'COM', 7)}${say(54, 95, 'V', 7)}</g>${tips}`;
const probe = (x, y, color) => `<path d="M${x} ${y}l4-10h-8z" fill="#8c9196"/>${box(x - 5, y - 42, 10, 32, color, 'rx="3"')}`;
const VOLTS = 'V &#8943;', BEEP = '&#8226;)))';

const boardSide = box(0, 62, 170, 12, '#2f7d4f') + box(65, 59, 40, 4, '#d9a441') + box(81, 24, 8, 62, METAL);
const iron = (x, y) => `<g transform="translate(${x} ${y}) rotate(-42)">${box(0, -3, 26, 6, '#c9a46a')}${box(26, -8, 60, 16, BLUE, 'rx="5"')}</g>`;
const solderWire = (x, y) => wirePath(`M${x} ${y}q-22-22-50-24`, '#9aa3a9', 3);
const cone = '<path d="M67 59Q79 54 80 34H90Q91 54 103 59Z" fill="#cfd4d8" stroke="#8c9196"/>';

const terminal = (lines) => `<pre class="terminal">${lines.join('\n')}</pre>`;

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
    pic(130, 130, meter(26, 4, '3.30', VOLTS), 'Multimeter', 'Yours may look different.'),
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

  sockets: () => {
    const strip = (x) => box(x, 62, 16, 34, INK, 'rx="1"') + box(x + 6, 22, 4, 40, METAL);
    return [
      pic(170, 130, `${box(10, 50, 150, 11, BOARD)}${box(60, 40, 50, 10, METAL)}${strip(18)}${strip(136)}${say(85, 34, 'metal chip on top', 9)}${say(85, 88, 'black sockets below', 9)}`, '1. Sockets go under.', 'Black strips on the side with the printed labels. The legs poke out on the side with the metal chip.'),
      pic(170, 130, `${gpsChips(48, 10, 0.95)}${[[54.6, 25], [54.6, 99], [127, 25], [127, 99]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="6" fill="none" stroke="${RED}" stroke-width="2"/>${say(x + (i < 2 ? -16 : 17), y + 4, i % 2 ? '2' : '1', 11, RED)}`).join('')}`, '2. Solder one leg on each strip', 'first (1). If both strips stand straight, do the far ends (2), then the rest.'),
      pic(170, 130, `${gpsChips(20, 20, 0.9)}${wirePath('M51 31Q70-6 104 32', INK)}<circle cx="51" cy="31" r="7" fill="${GOLD}" stroke="#8a6d1e"/>${box(104, 30, 58, 58, '#efe2a8', 'rx="6" stroke="#cbb96a"')}${box(113, 39, 40, 40, '#e9ebec', 'rx="3"')}`, '3. Clip on the antenna.', 'Press the round gold plug straight down on the gold ring marked ANT.'),
      pic(170, 130, `${gpsLabels(40, 10, 1)}`, '4. Turn it over to use it.', 'Now the sockets face up, and you can read the labels: TX, RX, 3V3 and GND.'),
    ].join('');
  },

  breadboard: () => {
    const cols = [...'abcde'].map((c, i) => [c, 24 + i * 14]).concat([...'fghij'].map((c, i) => [c, 116 + i * 14]), [['+', 200], ['&#8722;', 216]]);
    let s = box(8, 4, 224, 122, '#fbfaf6', 'rx="5" stroke="#c9c4b8"') + box(88, 6, 20, 118, '#ece8dd');
    s += box(17, 50, 70, 12, '#f2b84b', 'rx="6"') + box(109, 50, 70, 12, '#8ec5ea', 'rx="6"') + box(194, 20, 12, 104, '#f3b3ad', 'rx="6"') + box(210, 20, 12, 104, '#b9c9e6', 'rx="6"');
    for (const [c, x] of cols) { s += say(x, 16, c, 9, '#7c7a72'); for (let r = 0; r < 7; r++) s += `<circle cx="${x}" cy="${28 + r * 14}" r="2.3" fill="#8d897c"/>`; }
    return pic(240, 130, s + say(98, 60, '3', 9), 'Holes on the same color are joined.', 'Orange and blue are not joined to each other, because the gap splits them.');
  },

  beep: () => pic(230, 140, meter(6, 8, '1', BEEP, `${wirePath('M30 112Q40 146 120 100', INK, 2)}${wirePath('M60 112Q100 150 180 100', RED, 2)}${box(100, 100, 120, 14, '#fbfaf6', 'stroke="#c9c4b8"')}<g transform="translate(0 0)">${probe(120, 104, INK)}${probe(180, 104, RED)}</g>${say(160, 40, 'No steady beep', 12, GREEN)}`), 'Beep test, USB unplugged.', 'Dial on the sound-wave symbol. Black lead in COM, red in V. Touch the two lines: it should stay quiet.'),
  volts: () => pic(230, 140, meter(6, 8, '3.30', VOLTS, `${wirePath('M30 112Q40 146 120 100', INK, 2)}${wirePath('M60 112Q100 150 180 100', RED, 2)}${box(100, 100, 120, 14, '#fbfaf6', 'stroke="#c9c4b8"')}${probe(120, 104, INK)}${probe(180, 104, RED)}${say(120, 128, '&#8722; line', 10)}${say(180, 128, '+ line', 10, RED)}`), 'Volts test, USB plugged in.', 'Dial on V with a straight line and dashes (DC). It should read about 3.3.'),

  screenPlug: () => pic(200, 120, `${box(108, 20, 78, 78, '#1f7fb5', 'rx="5"')}${box(112, 44, 26, 32, '#f4f4f0', 'rx="2" stroke="#999"')}${say(162, 63, 'back', 10, '#fff')}${box(66, 47, 26, 26, '#f4f4f0', 'rx="2" stroke="#999"')}${['#d9a400', '#c9ced1', RED, INK].map((c, i) => wirePath(`M66 ${51 + i * 6}H14`, c)).join('')}<path d="M94 60h12m-5-5l5 5-5 5" stroke="${RED}" stroke-width="2" fill="none"/>`, 'The plug fits one way.', 'Push until it clicks. Don\'t force it.'),
  screenLit: () => pic(130, 120, `${box(20, 14, 90, 88, '#1f7fb5', 'rx="5"')}${box(29, 20, 72, 58, '#14191d', 'rx="2"')}${box(33, 24, 64, 48, '#eef6ff')}`, 'Test passed:', 'every dot is lit.'),
  sky: () => pic(200, 120, `${box(0, 0, 200, 86, '#dbeaf5')}${box(0, 86, 200, 34, '#a9cc93')}${[[30, 18], [96, 10], [164, 22]].map(([x, y]) => `${box(x - 5, y - 4, 10, 8, '#5b646b')}${box(x - 18, y - 2, 11, 4, BLUE)}${box(x + 7, y - 2, 11, 4, BLUE)}<path d="M${x} ${y + 8}L100 74" stroke="#7a8d9b" stroke-dasharray="3 4"/>`).join('')}${box(78, 74, 44, 10, '#efe2a8', 'rx="3" stroke="#cbb96a"')}`, 'Open sky, flat face up.', 'Buildings, roofs and trees block the signal.'),
  transistorClose: () => pic(190, 130, `${transistor(95, 42)}${say(70, 104, '45', 11)}${say(95, 104, '46', 11)}${say(120, 104, '47', 11)}<path d="M86 88L72 94M95 88V94M104 88L118 94" stroke="#8c9196"/>${say(95, 124, 'e45, e46, e47', 10, '#6c7176')}`, 'You see the flat side', 'when you look from column a. Row 45 is then on your left.'),
  diodeClose: () => pic(190, 130, `${diode(95, 56)}${say(50, 82, 'd47', 11)}${say(140, 82, 'd52', 11, RED)}${pointer(128, 24, 105, 48)}${say(132, 20, 'stripe', 11, RED)}`, 'The stripe goes at d52.', 'Backwards makes a short circuit.'),
  buzzerWires: () => pic(190, 130, `${buzzer(36, 34)}${[[BLUE, 62], [RED, 78]].map(([c, x], i) => `<circle cx="${x}" cy="80" r="4" fill="#cfd4d8" stroke="#8c9196"/>${wirePath(`M${x} 84Q${x + 20} ${104 + i * 8} ${150} ${96 + i * 16}`, c, 4)}${box(150, 92 + i * 16, 16, 8, INK)}${box(166, 95 + i * 16, 14, 2, METAL)}`).join('')}${pointer(130, 48, 84, 78)}${say(134, 44, 'solder here', 11, RED)}`, 'Solder half a jumper to each thin wire.', 'Now it can push into the breadboard.'),

  golf: () => ['FINDING', 'FOUND', 'YARDS'].map((n, i) => `<figure><canvas data-golf="${n}" width="64" height="36" role="img" aria-label="Watch screen ${i + 1}"></canvas><figcaption>${['Looking for the course you are at.', 'It found the course and the hole.', 'Yards to the middle of the green.'][i]}</figcaption></figure>`).join(''),

  battery: () => {
    const cell = (tilt) => `${box(8, 14, 52, 38, '#cfd6da', 'rx="4" stroke="#8c9196"')}${say(34, 38, '3.7V', 11)}${wirePath(`M60 26Q90 24 ${tilt ? '118 84' : '118 84'}`, RED, 2.5)}${wirePath('M60 38Q80 44 86 84', INK, 2.5)}`;
    const test = (reading, color) => `${cell()}${meter(140, 6, reading, VOLTS)}${wirePath('M164 116Q120 140 86 90', INK, 2)}${wirePath('M194 116Q160 146 118 90', RED, 2)}<circle cx="86" cy="88" r="4" fill="${INK}"/><circle cx="118" cy="88" r="4" fill="${RED}"/>${say(60, 122, color === GREEN ? 'Good' : 'STOP', 18, color, 'middle', 'font-weight="700"')}`;
    return pic(226, 146, test('3.78', GREEN), 'No minus sign: good.', 'Red probe on the red wire, black on the black.')
      + pic(226, 146, test('-3.78', RED), 'A minus sign: stop.', 'The battery is wired the other way around. Don\'t solder it.')
      + pic(226, 146, `${xiaoBack(50, 22, 1.05, `${wirePath('M68 42Q100 40 130 24', INK, 3)}${wirePath('M68 56Q104 58 130 50', RED, 3)}<circle cx="68" cy="42.500" r="3.500" fill="#cfd4d8"/><circle cx="68" cy="55.500" r="3.500" fill="#cfd4d8"/>`)}${say(200, 16, 'black, &#8722;', 11)}${say(200, 88, 'red, +', 11, RED)}`, 'The back of the XIAO.', 'Two small gold pads. The <b>+</b> is printed next to the lower one. Trust the print on your board.');
  },

  // ------------------------------------------------ the "Do now" tab (now.js)

  nowBag: () => [
    pic(130, 110, button(41, 32), '10 buttons'),
    pic(130, 110, buzzer(36, 32) + buzzer(84, 32), '2 vibration motors', 'Thin wires: be gentle.'),
    pic(130, 110, transistor(65, 42), '10 transistors', 'Black, with three legs.'),
    pic(130, 110, diode(65, 55), '10 diodes', 'Orange, with a black stripe.'),
    pic(130, 110, resistor(65, 55), '25 resistors', 'Yellow, purple, brown, gold.'),
    pic(130, 110, [[RED, 35], [GREEN, 57], ['#e07b1f', 79]].map(([c, y]) => `${wirePath(`M22 ${y}Q65 ${y - 22} 108 ${y}`, c)}${box(14, y - 3, 12, 6, INK)}${box(104, y - 3, 12, 6, INK)}`).join(''), 'Jumper wires', '2 packs of 20.'),
    pic(130, 110, [30, 25, 20].map((r) => `<circle cx="65" cy="55" r="${r}" fill="none" stroke="${INK}" stroke-width="3"/>`).join('') + wirePath('M95 55q10 20 22 24', INK), 'Thin black wire', '2 meters.'),
    pic(130, 110, `${box(12, 30, 106, 50, '#fbfaf6', 'rx="4" stroke="#aaa"')}${box(12, 53, 106, 4, '#dcd8cc')}${Array.from({ length: 16 }, (_, i) => [37, 44, 63, 70].map((y) => box(18 + i * 6, y, 2.4, 2.4, '#777')).join('')).join('')}`, 'Breadboard', 'White, full of holes.'),
    pic(130, 110, `${box(8, 52, 26, 7, '#c9a46a')}${box(32, 45, 66, 20, BLUE, 'rx="6"')}${wirePath('M98 55Q122 56 118 94', INK)}`, 'Soldering iron'),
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
    const lead = (from, x, y, color) => wirePath(`M${from} 108C${from + 50} ${y - 60} ${x} ${y - 70} ${x} ${y}`, color, 2.5);
    const probes = (blackX, redX, y) => `<g transform="translate(0 ${y})">${probe(blackX, 0, INK)}${probe(redX, 0, RED)}</g>`;
    const leads = (blackX, redX, y = 74) => lead(64, blackX, y, INK) + lead(64, redX, y, RED);
    return [
      pic(220, 150, `<g transform="translate(66 6)">${meter(0, 0, '0.00', VOLTS)}</g>${wirePath('M90 110V146', INK, 4)}${wirePath('M120 110V146', RED, 4)}${say(60, 118, 'Black: COM', 10, INK, 'end')}${say(152, 118, 'Red: V', 10, RED, 'start')}`,
        'A. Plug in the leads.', 'Black goes in COM. Red goes in the hole marked V. <b>Not the one marked 10A.</b>'),
      pic(220, 150, `${say(110, 72, 'V', 64, INK, 'middle', 'font-weight="700"')}${box(80, 92, 60, 5, INK)}${[80, 104, 128].map((x) => box(x, 104, 12, 5, INK)).join('')}`,
        'B. Turn the dial to DC volts.', 'Look for a V with a straight line and dashes. If there are numbers, choose 20.'),
      pic(220, 150, `${leads(114, 208)}${meter(10, 4, '1.5', VOLTS)}${cell(false)}${probes(114, 208, 114)}`,
        'C. Touch the battery ends.', 'Red on +, black on &#8722;. A fresh one reads about 1.5.'),
      pic(220, 150, `${leads(114, 208)}${meter(10, 4, '-1.5', VOLTS)}${cell(true)}${probes(114, 208, 114)}`,
        'D. Now swap them.', '<b>A minus sign means backwards.</b> We\'ll use this to check the watch battery later.'),
      pic(220, 150, `${leads(136, 164, 80)}${meter(10, 4, '0.00', BEEP)}<g transform="translate(148 118) rotate(-18)">${probe(0, 0, INK)}</g><g transform="translate(152 118) rotate(18)">${probe(0, 0, RED)}</g>${say(150, 142, 'Beep!', 17, GREEN, 'middle', 'font-weight="700"')}`,
        'E. Try the beep setting.', 'Turn the dial to the sound wave symbol and touch the tips together.'),
    ].join('');
  },

  nowButton: () => {
    const big = (pressed) => `<g transform="translate(62 44) scale(2)">${button(0, 0)}${pressed ? `<circle cx="24" cy="21" r="12" fill="${GREEN}"/>` : ''}</g>`;
    const tips = `<circle cx="54" cy="60" r="7" fill="${INK}" stroke="#fff" stroke-width="2"/><circle cx="166" cy="112" r="7" fill="${RED}" stroke="#fff" stroke-width="2"/>${wirePath('M54 60L22 22', INK, 5)}${wirePath('M166 112L200 142', RED, 5)}`;
    return [
      pic(220, 150, `${big(false)}${tips}${say(110, 28, 'Quiet', 17)}`, 'A. Touch opposite corners.', 'One tip on each of the two marked legs. It should stay quiet.'),
      pic(220, 150, `${big(true)}${tips}${say(110, 28, 'Beep!', 17, GREEN, 'middle', 'font-weight="700"')}${say(110, 90, 'Press', 12, '#fff')}`, 'B. Press the button.', 'It should beep only while you hold it down.'),
    ].join('');
  },

  nowSolder: () => {
    const twist = `${wirePath('M20 46H66Q78 46 84 54T100 60T116 54T132 60T150 56', '#8c9196', 3)}${wirePath('M20 80H66Q78 78 84 64T100 54T116 62T132 54T150 62', '#a7adb1', 3)}`;
    const bodies = [46, 80].map((y) => `${box(18, y - 8, 36, 16, '#d9bd8b', 'rx="7"')}${[['#e3c800', 25], ['#8250b4', 32], ['#7a4a21', 39], ['#c9a43a', 47]].map(([c, x]) => box(x, y - 8, 3, 16, c)).join('')}`).join('');
    const hot = `<g transform="translate(112 66) rotate(60)">${box(0, -4, 30, 8, '#c9a46a')}${box(30, -9, 70, 18, BLUE, 'rx="6"')}</g>`;
    const shiny = `<path d="M80 58Q86 46 100 51T126 50Q142 48 148 59Q140 70 124 66T98 67Q84 70 80 58Z" fill="#dfe4e7" stroke="#8c9196"/>`;
    const lens = (x) => box(x, 48, 58, 38, '#d5e6f0', 'rx="14" stroke="#33506b" stroke-width="4"');
    return [
      pic(220, 150, `${lens(46)}${lens(116)}${wirePath('M104 62H116', '#33506b', 4)}${wirePath('M46 60L22 52M174 60L198 52', '#33506b', 4)}${say(110, 122, 'Open a window too', 14)}`, 'A. Glasses on.', 'Work on wood or a tile, not on paper or cloth.'),
      pic(220, 150, `${box(60, 26, 100, 54, INK, 'rx="8"')}${say(110, 63, '400&deg;C', 25, '#ffb35c', 'middle', 'font-weight="700"')}${say(110, 112, 'About 5 minutes to heat', 13)}`, 'B. Set the iron to 400&deg;C.', 'That is 750&deg;F. Rest it in its stand whenever you aren\'t using it.'),
      pic(220, 150, `${bodies}${twist}${say(110, 122, 'Two spare resistors', 13)}`, 'C. Twist two legs together.', 'Tape the resistors down so they can\'t move.'),
      pic(220, 150, `${bodies}${twist}${hot}`, 'D. Heat the twist.', 'Hold the iron on the wires. Count to two.'),
      pic(220, 150, `${bodies}${twist}${shiny}${hot}${wirePath('M116 50Q130 20 176 16', '#9aa3a9', 4)}${say(196, 20, 'Solder', 11)}`, 'E. Touch solder to the wires.', '<b>Not to the iron.</b> It melts and flows into the twist.'),
      pic(220, 150, `${bodies}${twist}${shiny}${say(176, 68, '&#10003;', 30, GREEN)}${say(110, 122, 'Smooth, wraps both wires', 13, GREEN)}`, 'F. Good joint.', 'Take away the solder, then the iron. Don\'t move it for 5 seconds.'),
      pic(220, 150, `${bodies}${twist}<circle cx="114" cy="44" r="15" fill="#aeb4b8" stroke="#8c9196"/>${say(176, 68, '&#10007;', 30, RED)}${say(110, 122, 'A ball sitting on top', 13, RED)}`, 'Bad joint.', 'The wires weren\'t hot enough. Heat them and try again.'),
      pic(220, 150, `${box(30, 36, 50, 66, '#fff', 'rx="6" stroke="#8c9196"')}${box(44, 54, 5, 15, INK)}${box(61, 54, 5, 15, INK)}<circle cx="55" cy="83" r="4.5" fill="${INK}"/>${box(118, 60, 34, 24, INK, 'rx="5"')}${box(106, 63, 12, 4, METAL)}${box(106, 77, 12, 4, METAL)}${wirePath('M152 72Q190 72 192 118', INK, 4)}${say(110, 134, 'Unplugged', 14, GREEN)}`, 'G. Unplug the iron.', 'Let it cool before you put it away. Then wash your hands.'),
    ].join('');
  },

  nowOnline: () => [
    pic(220, 150, `${box(60, 26, 100, 96, '#fff', 'rx="6" stroke="#8c9196"')}${box(60, 26, 100, 24, RED, 'rx="6"')}${say(110, 43, 'Return by', 13, '#fff')}${say(110, 98, '?', 46)}`, 'A. Amazon:', 'open your XIAO order and write down the last day you can return it. Tell me the date.'),
    pic(220, 150, `${box(30, 56, 26, 36, '#f4f4f0', 'rx="2" stroke="#aaa"')}${[['#d9a400', 61], ['#c9ced1', 69], [RED, 77], [INK, 85]].map(([c, y], i) => `${wirePath(`M56 ${y}Q110 ${y} 140 ${36 + i * 25}`, c)}${box(140, 32 + i * 25, 24, 9, INK)}${box(164, 35 + i * 25, 18, 3, METAL)}`).join('')}`, 'B. Seeed:', 'look for "Grove 4 pin male jumper to Grove 4 pin". The screen needs this cable, and your list didn\'t show it.'),
  ].join(''),

  nowWait: () => {
    const cross = wirePath('M172 18L204 50M204 18L172 50', RED, 6);
    return [
      pic(220, 150, `${box(40, 54, 90, 56, '#cfd4d7', 'rx="5" stroke="#8c9196"')}${say(85, 80, '500 mAh', 15)}${say(85, 98, '3.7 V', 12)}${wirePath('M130 74H158', RED)}${wirePath('M130 88H158', INK)}${box(158, 68, 18, 26, '#f4f4f0', 'rx="2" stroke="#aaa"')}${cross}`, 'Don\'t use the 500 mAh battery.', 'Don\'t plug it in, cut it or bend it. Keep it somewhere cool and dry.'),
      pic(220, 150, `${xiaoTop(66, 30, 0.95)}${iron(150, 96)}${cross}`, 'Don\'t solder the XIAO.', 'You might not be able to return it.'),
      pic(220, 150, `${box(24, 40, 130, 74, '#fbfaf6', 'rx="4" stroke="#aaa"')}${Array.from({ length: 14 }, (_, i) => [50, 60, 70, 86, 96, 104].map((y) => box(32 + i * 8.5, y, 3, 3, '#999')).join('')).join('')}${wirePath('M42 61Q70 22 100 61', RED)}${wirePath('M60 97Q96 58 134 87', GREEN)}${cross}`, 'Don\'t start the wiring.', 'The GPS and screen aren\'t here yet.'),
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

return { ART, art, drawGolfScreens };
})();
