// pocket.js - the "Pocket version" part of the Build lesson: the desk parts in a small printed case, without the
// breadboard. The case comes from 3d-models/make_pocket.py. Every wire below is also in POCKET_WIRES, once.

const POCKET_FILES = '3d-models/pocket/';
// The little solder board, seen from the side with the parts. Rows A to F go down, holes 1 to 6 go across.
const POCKET_WIRES = [ // [number, from, to on the solder board or a part, color, centimetres, what it does]
  [1, 'XIAO 3V3', 'A1', 'red', 7, 'Power'],
  [2, 'XIAO GND', 'F1', 'black', 7, 'Ground'],
  [3, 'XIAO D3', 'C5', 'green', 7, 'Buzzer signal'],
  [4, 'XIAO D1', 'Top button', 'orange', 8, 'Top pusher'],
  [5, 'XIAO D8', 'Bottom button', 'purple', 8, 'Bottom pusher. <b>Not D2, as on the breadboard</b>'],
  [6, 'F3', 'Both buttons', 'black', 9, 'Ground for the buttons'],
  [7, 'XIAO D4', 'Screen SDA', 'white', 0, 'Screen data'],
  [8, 'XIAO D5', 'Screen SCL', 'yellow', 0, 'Screen clock'],
  [9, 'A2', 'Screen VCC', 'red', 0, 'Screen power'],
  [10, 'F2', 'Screen GND', 'black', 0, 'Screen ground'],
  [11, 'A4', 'Buzzer, red', 'red', 0, 'Buzzer power'],
  [12, 'D4', 'Buzzer, blue', 'blue', 0, 'Buzzer, other side'],
];

const pocketArt = () => {
  const { pic, box, say, wirePath, xiaoTop, xiaoBack, gpsLabels, gpsChips, button, buzzer, antenna, INK, GOLD, METAL, RED, GREEN, BLUE } = SKETCH;
  const C = WIRE_COLORS;
  const tag = (x, y, n, color) => `<circle cx="${x}" cy="${y}" r="8" fill="${color}" stroke="#fff" stroke-width="1.5"/>${say(x, y + 3.5, n, 10, color === C.white || color === C.yellow ? INK : '#fff', 'middle', 'font-weight="700"')}`;
  const shot = (name, title, words) => `<figure><img src="photos/pocket/${name}.jpg" width="480" height="680" loading="lazy" alt="${title}"><figcaption><b>${title}</b> ${words}</figcaption></figure>`;

  // The XIAO from above, drawn 1.7 times bigger. Its pins are at x 7 and 83, y 16 + 13 for each row.
  const k = 1.7, X = 84, Y = 26, left = (row) => [X + 7 * k, Y + (16 + row * 13) * k], right = (row) => [X + 83 * k, Y + (16 + row * 13) * k];
  const offLeft = (row, n, color, words) => { const [x, y] = left(row); return `${wirePath(`M${x} ${y}H62`, color, 4)}<circle cx="${x}" cy="${y}" r="6" fill="#dfe4e7" stroke="#8c9196"/>${tag(54, y, n, color)}${say(42, y + 4, words, 11, INK, 'end')}`; };
  const offRight = (row, n, color, words) => { const [x, y] = right(row); return `${wirePath(`M${x} ${y}H258`, color, 4)}<circle cx="${x}" cy="${y}" r="6" fill="#dfe4e7" stroke="#8c9196"/>${tag(266, y, n, color)}${say(278, y + 4, words, 11, INK, 'start')}`; };
  const xiaoWires = pic(320, 226, xiaoTop(X, Y, k) + offLeft(1, 4, C.orange, 'D1') + offLeft(3, 3, C.green, 'D3') + offLeft(4, 7, C.white, 'D4') + offLeft(5, 8, C.yellow, 'D5')
    + offRight(1, 2, C.black, 'GND') + offRight(2, 1, C.red, '3V3') + offRight(5, 5, C.purple, 'D8'),
  'Seven wires on top of the XIAO.', 'USB socket at the top. Leave D0, D2, D6, D7, D9, D10 and 5V alone.');

  // One joint: a wire laid against a pin that is already soldered
  const addWire = pic(220, 130, `${box(0, 84, 220, 14, '#3b4b55')}${box(84, 80, 52, 5, GOLD)}<path d="M86 80Q102 74 104 50H116Q118 74 134 80Z" fill="#dfe4e7" stroke="#8c9196"/>${wirePath('M8 56H70', C.orange, 9)}${wirePath('M70 56Q92 56 100 66', '#c98a4a', 4)}<g transform="translate(118 62) rotate(-38)"><path d="M0 0L14-6H34V6H14Z" fill="#c08a4a"/>${box(34, -10, 70, 20, '#2f7d5a', 'rx="6"')}</g>${say(40, 42, 'Wire', 11)}${say(110, 118, 'The pin\'s own solder holds it', 12)}`,
    'How each joint works.', 'The pin already has solder on it. Hold the tinned wire against it, touch the iron for 2 seconds so both melt, lift the iron, and hold still for 5.');

  // Battery: red wire goes through the switch
  const slide = (x, y) => `${[-11, 0, 11].map((d) => box(x + d - 1.5, y + 9, 3, 16, METAL)).join('')}${box(x - 20, y - 9, 40, 18, '#4a5157', 'rx="2"')}${box(x - 14, y - 17, 10, 9, '#d9dee1', 'rx="1.5"')}`;
  const powerWires = pic(340, 220, `${xiaoBack(20, 30, 1.5)}${wirePath('M122 113H172V126Q172 150 208 150V99', C.red, 4)}${slide(219, 72)}${wirePath('M219 97V126H292', C.red, 4)}${wirePath('M122 94H150V186H292', INK, 4)}${box(292, 112, 32, 88, '#f4f2ec', 'rx="4" stroke="#b9b4a6"')}${say(308, 160, 'Plug', 11)}${say(219, 46, 'Switch', 12)}${say(160, 208, 'Black goes straight to BAT\u2212', 11)}${say(262, 120, 'Red', 11, RED)}`,
    'The back of the XIAO.', 'Red: plug cable, to the switch\'s <b>middle</b> leg, then from <b>one end</b> leg to <b>BAT+</b>. The other end leg stays empty. Black: straight to <b>BAT&#8722;</b>.');

  // The solder board. Parts side, then the back, which is the mirror image
  const G = 34, at = (hole, flip) => { const col = Number(hole[1]) - 1, row = hole.charCodeAt(0) - 65; return [44 + (flip ? 5 - col : col) * G, 40 + row * G]; };
  const grid = (flip) => `${box(22, 18, 5 * G + 44, 5 * G + 44, '#2f7d4f', 'rx="5"')}${[1, 2, 3, 4, 5, 6].map((n) => say(at(`A${n}`, flip)[0], 12, n, 11)).join('')}${[...'ABCDEF'].map((r) => say(11, at(`${r}1`)[1] + 4, r, 11)).join('')}${[...'ABCDEF'].flatMap((r) => [1, 2, 3, 4, 5, 6].map((n) => { const [x, y] = at(r + n, flip); return `<circle cx="${x}" cy="${y}" r="5.5" fill="${GOLD}"/><circle cx="${x}" cy="${y}" r="2.4" fill="#1d3a29"/>`; })).join('')}`;
  const flat = (from, to, color, stripe) => { const [x1, y1] = at(from), [x2, y2] = at(to), x = (x1 + x2) / 2, y = (y1 + y2) / 2, up = x1 === x2; return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#cfd4d8" stroke-width="3"/>${up ? box(x - 7, y - 24, 14, 48, color, 'rx="5"') : box(x - 30, y - 8, 60, 16, color, 'rx="7"')}${stripe ? box(x - 7, y - 18, 14, 6, '#111') : ''}`; };
  const tr = (() => { const [x, y] = at('E5'); return `<path d="M${x + 11} ${y - 42}V${y + 42}H${x - 2}Q${x - 24} ${y + 34} ${x - 24} ${y}Q${x - 24} ${y - 34} ${x - 2} ${y - 42}Z" fill="${INK}"/>${say(x - 5, y + 4, '2222', 10, '#fff', 'middle', `transform="rotate(90 ${x - 5} ${y})"`)}`; })();
  const end = (hole, n, color) => tag(...at(hole), n, color);
  const hubFront = pic(240, 232, `${grid(false)}${flat('C1', 'C4', '#d9bd8b')}${flat('E1', 'E4', '#d9bd8b')}${flat('A6', 'D6', '#d98b5a', true)}${tr}${end('A1', 1, C.red)}${end('A2', 9, C.red)}${end('A4', 11, C.red)}${end('C5', 3, C.green)}${end('D4', 12, C.blue)}${end('F1', 2, INK)}${end('F2', 10, INK)}${end('F3', 6, INK)}`,
    'Front: the side with the parts.', 'Numbers are the wires in the table. <b>The diode\'s stripe is at A6.</b> The transistor\'s <b>flat side faces hole 6</b>, its legs in D5, E5 and F5.');
  const bridge = (...holes) => `<path d="M${holes.map((h) => at(h, true).join(' ')).join('L')}" fill="none" stroke="#e8ecee" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M${holes.map((h) => at(h, true).join(' ')).join('L')}" fill="none" stroke="#9aa3a9" stroke-width="2"/>`;
  const hubBack = pic(240, 232, `${grid(true)}${bridge('A1', 'A6')}${bridge('F1', 'F5')}${bridge('C1', 'E1')}${bridge('C4', 'C5')}${bridge('E4', 'E5')}${bridge('D4', 'D6')}`,
    'Back: the side you solder.', 'It\'s the front turned over like a page, so <b>1 is now on the right</b>. The silver lines show which holes to join. Nothing else may touch.');

  const buttons = pic(330, 196, `<g transform="translate(150 22)">${button(0, 0)}</g><g transform="translate(150 112)">${button(0, 0)}</g>${wirePath('M148 30H70', C.orange, 4)}${wirePath('M148 120H70', C.purple, 4)}${tag(62, 30, 4, C.orange)}${tag(62, 120, 5, C.purple)}${say(48, 34, 'D1', 11, INK, 'end')}${say(48, 124, 'D8', 11, INK, 'end')}${wirePath('M202 56H226V146H202', INK, 4)}${wirePath('M226 100H258', INK, 4)}${tag(266, 100, 6, INK)}${say(278, 104, 'F3', 11, INK, 'start')}${say(174, 16, 'Top', 11)}${say(174, 180, 'Bottom', 11)}`,
    'Both buttons, seen from the front.', 'Use two legs at <b>opposite corners</b> of each button. One black wire joins both buttons to ground.');
  const cable = pic(260, 130, `${box(8, 36, 40, 52, '#f4f2ec', 'rx="4" stroke="#b9b4a6"')}${[[C.yellow, 'SCL', 8], [C.white, 'SDA', 7], [C.red, 'VCC', 9], ['#33373a', 'GND', 10]].map(([c, name, n], i) => `${wirePath(`M48 ${44 + i * 12}H170`, c, 5)}${wirePath(`M170 ${44 + i * 12}H184`, '#c98a4a', 2.5)}${say(192, 48 + i * 12, `${name} (${n})`, 11, INK, 'start')}`).join('')}<path d="M178 26V104" stroke="${RED}" stroke-width="2" stroke-dasharray="4 3"/>${say(112, 120, 'Keep 8 cm from the white plug', 12)}`,
    'The screen cable.', 'Cut off the four pin ends. <b>Trust the letters beside the screen\'s socket</b>, not the colors, if they differ.');

  const stackSide = pic(300, 176, `${box(84, 16, 130, 12, '#26343d')}${box(200, 4, 30, 14, METAL, 'rx="4"')}${box(104, 6, 54, 10, '#d9dee1')}${box(92, 28, 112, 10, INK)}${[0, 1, 2, 3, 4, 5, 6].map((i) => box(96 + i * 16, 38, 4, 24, GOLD)).join('')}${box(92, 84, 112, 34, INK)}${box(84, 118, 130, 10, '#26343d')}${box(112, 128, 60, 12, METAL)}<path d="M148 66v10m-5-5l5 5 5-5" fill="none" stroke="${RED}" stroke-width="3"/>${say(74, 26, 'XIAO', 11, INK, 'end')}${say(240, 16, 'USB', 11, INK, 'start')}${say(74, 104, 'GPS sockets', 11, INK, 'end')}${say(74, 138, 'Metal chip', 11, INK, 'end')}${say(150, 166, 'Metal chip faces away from the XIAO', 12)}`,
    'How they stack.', 'The XIAO\'s pins go down into the GPS\'s black sockets.');
  const stackWay = pic(300, 200, `${xiaoTop(16, 40, 1.15)}${gpsLabels(178, 40, 1.15)}<circle cx="111" cy="58" r="11" fill="none" stroke="${RED}" stroke-width="3"/><circle cx="273" cy="58" r="11" fill="none" stroke="${RED}" stroke-width="3"/>${say(150, 20, '5V goes onto 5V', 13, RED, 'middle', 'font-weight="700"')}${say(68, 186, 'XIAO, from above', 11)}${say(230, 186, 'GPS, sockets side', 11)}`,
    'Which way around.', 'Put the GPS down with its <b>sockets up</b>. Its small white triangle and <b>5V</b> go under the XIAO\'s <b>USB end</b>, 5V under 5V.');
  const beepGnd = pic(300, 176, `${gpsChips(40, 22, 1.25)}<circle cx="143.800" cy="123" r="10" fill="none" stroke="${GREEN}" stroke-width="3"/>${say(170, 110, 'GPS GND: right side,', 11, INK, 'start')}${say(170, 124, '2nd from the bottom', 11, INK, 'start')}${say(170, 60, 'Other probe on the', 11, INK, 'start')}${say(170, 74, 'USB socket\'s metal', 11, INK, 'start')}`,
    'The check that saves both boards.', 'Turn the stack over, antenna socket at the top. Meter on <b>&#8226;)))</b>. <b>It must beep.</b> No beep means it\'s the wrong way around or one pin over: pull them apart and look again.');
  return { shot, xiaoWires, addWire, powerWires, hubFront, hubBack, buttons, cable, stackSide, stackWay, beepGnd };
};

function pocketLesson() {
  const a = pocketArt();
  const pics = (...list) => `<div class="pics">${list.join('')}</div>`;
  const file = (name) => `<a href="${POCKET_FILES}${name}.stl" download>${name}.stl</a>`;
  const rows = (head, list) => `<div class="tableWrap"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${list.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return `<h2 id="pocket">The pocket version: your desk build in a small case</h2>
    <p>This takes the parts off the breadboard and puts them in a printed case, <b>44 x 80 x 25 mm</b>. That's about as tall and wide as a slim iPod nano, but much thicker. The screen is on the front, and the two buttons are on the right, like the watch.</p>
    ${pics(a.shot('front', 'Front.', 'Our design drawing. The GPS antenna is under the blank part at the top.'), a.shot('rear', 'Back.', 'Four screws, the charging socket, the on/off switch, and a pinhole for the reset button.'))}
    <p class="warning"><b>Nobody has built this one yet.</b> The fit and wiring were checked on a computer only. Do it <b>after</b> the steel test and the GPS antenna test, because those need the breadboard.</p>

    <h3 id="pocket-measure">Step 1. Measure five things before you order the case</h3>
    <p>The XIAO, GPS board, screen and battery sizes come from their makers. I couldn't find these, so measure them with a ruler, or calipers if you have them:</p>
    ${rows(['Measure', 'I planned for', 'Tell me if it is'], [
    ['The GPS plugged onto the XIAO, <b>nothing powered</b>: from the metal chip\'s side to the top of the USB socket. Step 7 shows which way around', 'about 19 mm', 'over 20 mm'],
    ['The GPS antenna, without its wire', '25 x 25 x 8.5 mm', 'over 27 mm wide or 11 mm thick'],
    ['One button: the square part, and the round top', '12 mm, and 6.8 mm', 'over 12.4 mm, or a top over 7.5 mm'],
    ['The screen with its cable plugged in: glass to the back of the plug', 'about 14 mm', 'over 19 mm'],
    ['The on/off switch, once you have it: its body', '11.6 x 4 mm', 'over 12.3 x 4.5 mm'],
  ])}

    <h3 id="pocket-buy">Step 2. What to get</h3>
    ${rows(['Part', 'Why', 'About'], [
    ['<a href="https://www.adafruit.com/product/805" target="_blank" rel="noopener">Small slide switch, 3 legs</a> (Adafruit 805)', 'Turns it off. Without one, the battery runs down', '$1'],
    ['Perfboard, 2 x 8 cm, with a separate metal ring around every hole', 'Holds the buzzer\'s small parts. You cut off one end', '$6 a pack'],
    ['Four M2 x 8 mm pan-head screws <b>for plastic</b> (self-tapping)', 'Hold the back on. Heads no wider than 4.4 mm', '$7 a pack'],
    ['Foam tape, double-sided, 1 mm thick', 'Holds the battery, antenna, buzzer and solder board', '$5'],
    ['Clear 5-minute epoxy', 'Holds the buttons, switch and screen', '$6'],
    ['Heat-shrink tube, 2 to 3 mm', 'Covers bare joints', '$6'],
    ['Small side cutters', 'Cuts legs and wires', '$7'],
  ])}
    <p>Prices are my estimates. Everything else comes from the desk build: your thin silicone wire, the screen cable, buttons, buzzer, transistor, diode, resistors, battery and its plug cable.</p>

    <h3 id="pocket-print">Step 3. Order the case</h3>
    ${rows(['File', 'How many', 'Size it should show'], [[file('body'), '1', '44.0 x 80.0 x 23.0 mm'], [file('back'), '1', '44.0 x 80.0 x 3.6 mm']])}
    <p>At JLC3DP, choose <b>MJF (Nylon)</b>, <b>PA12</b>, in <b>black</b>. Nylon is tougher than resin, holds the screws better, and can take a warm golf cart. GPS passes through it.</p>

    <h3 id="pocket-software">Step 4. Load golf software version 6</h3>
    <p><a class="download" href="watch-code/downloads/xiao-condor-golf-6.uf2" download>Download version 6</a></p>
    <p>Press Reset twice, then drag it onto the XIAO-SENSE drive, as before. Do this while everything is still on the breadboard, and check that the screen, both buttons and GPS still work.</p>
    <p><b>Why a new version?</b> Once the GPS plugs onto the XIAO, its reset pin lands on D2, where your bottom button is now. Every press would restart the GPS. So version 6 also listens on D8. It can also put the GPS to sleep when it isn't needed, to save battery. It also has the slope page. It is made to work on the breadboard too, but it hasn't run on a real board yet. If something stops working, load version 4 again and tell me.</p>

    <h3 id="pocket-apart">Step 5. Take the breadboard apart</h3>
    <ol>
      <li><b>Unplug the USB cable and the battery.</b> Keep the battery away from the table until step 8.</li>
      <li>Take a photo of the breadboard first, so you can put it back if you need to.</li>
      <li>Pull out every wire, then lift the XIAO straight up, a little on each side at a time, so its pins don't bend.</li>
      <li>Unplug the antenna from the GPS: lift its tiny round plug straight up with a fingernail.</li>
    </ol>

    <h3 id="pocket-solder">Step 6. Solder the wires</h3>
    <p>Same rules as before: metal stand, glasses, open window, iron near 400&deg;C. <b>Tin every wire first:</b> strip 3 mm, twist the strands, touch the iron under them and melt a little solder on. Stick a numbered piece of tape on each wire as you go.</p>
    ${rows(['Wire', 'From', 'To', 'Cut it', 'What it does'], POCKET_WIRES.map(([n, from, to, color, cm, what]) => [`<i class="wire" style="background:${WIRE_COLORS[color]}"></i><b>${n}</b>`, from, to, cm ? `${cm} cm` : 'Already attached', what]))}
    <p>The colors are only for the drawings. If your wire is all one color, the numbers on the tape do the same job.</p>

    <h3>6a. Battery wires, on the back of the XIAO</h3>
    <p class="warning"><b>The battery stays unplugged.</b> If you already soldered the plug cable on, just cut its red wire in the middle and put the switch there.</p>
    ${pics(a.powerWires)}
    <ol>
      <li>Shorten both wires of the plug cable to 8 cm. Cut a 6 cm piece of thin wire for the short red one.</li>
      <li>Slide a piece of heat-shrink onto each red wire <b>first</b>. Then solder the plug cable's red wire to the switch's middle leg, and the short wire to one end leg. Push the heat-shrink over the joints and warm it with the side of the iron, without touching it.</li>
      <li>Melt a small bump of solder on <b>BAT+</b> and on <b>BAT&#8722;</b>. Lay the short red wire on the BAT+ bump and touch it with the iron for 1 second. Do the same with black on BAT&#8722;.</li>
      <li><b>Check:</b> meter on <b>&#8226;)))</b>. Touch BAT+ and BAT&#8722;. It must <b>not</b> keep beeping.</li>
      <li>Lead both wires out flat past the side of the board, between the two rows of pins and away from the USB end, so the GPS can still plug on.</li>
    </ol>

    <h3>6b. Seven wires on top of the XIAO</h3>
    ${pics(a.addWire, a.xiaoWires)}
    <ol>
      <li>Hold the XIAO still: push its pins into the breadboard at the far end, with <b>nothing else on the breadboard</b>.</li>
      <li>Solder wires <b>1, 2 and 5</b> on the right side: 3V3, GND and D8.</li>
      <li>Solder wires <b>4 and 3</b> on the left side: D1 and D3.</li>
      <li>Cut the four pin ends off a screen cable, leaving 8 cm from the white plug. Solder its <b>SDA</b> wire to D4 and <b>SCL</b> to D5. The red and black ones wait for 6c.</li>
      <li><b>Check:</b> touch each joint and the one beside it. Nothing should beep. Then 3V3 and GND: a short chirp is fine, a steady beep is not.</li>
    </ol>
    ${pics(a.cable)}

    <h3>6c. The little solder board</h3>
    <ol>
      <li>Cut the perfboard so it has <b>6 rows by 6 holes</b>, no bigger than <b>17.5 x 20 mm</b>. Score both sides along a row of holes with a knife and a ruler, then snap it over a table edge. Wear your glasses.</li>
      <li>Write <b>A</b> beside one corner hole, so you don't lose track when you turn it over.</li>
      <li>Push the parts in from the front, as drawn: two resistors, the diode, then the transistor. Leave the transistor about 4 mm above the board. Bend the legs out a little on the back, so nothing falls out.</li>
    </ol>
    ${pics(a.hubFront, a.hubBack)}
    <ol start="4">
      <li>Turn it over and solder each leg to its ring: 2 seconds of heat, a little solder.</li>
      <li>Make the silver lines. Lay a cut-off leg along the holes and solder it at each one:
        <b>A1 to A6</b>, <b>F1 to F5</b>, <b>C1 to E1</b>, <b>C4 to C5</b>, <b>E4 to E5</b>, and <b>D4 to D6</b>.</li>
      <li>Snip off all the long legs.</li>
      <li>Add the wires from the table: 1, 9 and 11 in row A. 2, 10 and 6 in row F. 3 in C5. 12 in D4.</li>
      <li><b>Check, meter on &#8226;))):</b> A1 and A6 beep. F1 and F5 beep. <b>A1 and F1 must not keep beeping.</b> C5 and D5 must not beep.</li>
    </ol>

    <h3>6d. The two buttons</h3>
    ${pics(a.buttons)}
    <ol>
      <li>Snip the two legs you don't use off each button. Bend the two you keep straight back.</li>
      <li>Solder wire <b>4</b> to the top button and wire <b>5</b> to the bottom one.</li>
      <li>Solder wire <b>6</b> to the other leg of the top button, then a 3 cm piece from there to the other leg of the bottom button. Cover the joints with heat-shrink.</li>
      <li><b>Check:</b> probes on D1 and GND. It beeps only while you hold the top button. Do the same with D8 and the bottom button.</li>
    </ol>

    <h3 id="pocket-stack">Step 7. Put it together loose and test it</h3>
    <p>Don't glue anything yet. <b>No battery, no USB.</b></p>
    ${pics(a.stackWay, a.stackSide, a.beepGnd)}
    <ol>
      <li>Press the antenna's tiny plug onto the GPS until it clicks.</li>
      <li>Plug the XIAO onto the GPS, 5V over 5V. Make sure no pin hangs outside a socket.</li>
      <li><b>Do the beep check in the picture.</b> Seeed warns that plugging it on the wrong way can burn out both boards.</li>
      <li>Click the cable into the screen. Lay everything on wood or cardboard with no bare joints touching.</li>
      <li>Plug in the USB cable. The screen should light up. <b>Smell, heat or a dark screen? Unplug it at once</b> and send me a photo.</li>
      <li>Press the top button and the bottom button. Mark a shot: it should buzz.</li>
      <li>Take it outside with the antenna facing up, and wait for a position.</li>
    </ol>

    <h3 id="pocket-battery">Step 8. Test the battery</h3>
    <ol>
      <li>Unplug USB. Slide the switch to either side. Plug the battery in.</li>
      <li>If the screen stays dark, slide the switch the other way and press a button. Mark that side <b>ON</b>.</li>
      <li><b>You must already have checked + and &#8722;</b> with the meter, as in <a href="#l-battery">step 12 of the lesson</a>. If you haven't, do that first.</li>
      <li>Switch it off and <b>unplug the battery</b> again.</li>
    </ol>

    <h3 id="pocket-case">Step 9. Put it in the case</h3>
    <p>In these pictures you look into the case from behind, so left and right are swapped. The USB opening is at the bottom.</p>
    <div class="pics">
      ${a.shot('case', '1. The empty case.', 'Try every part in its place <b>before</b> any glue. If one is tight, sand the case, not the part.')}
      ${a.shot('buttons', '2. Buttons and switch.', 'Push each round top through its hole. The <b>D1 button goes at the top</b>. Press the switch into its slot. Run epoxy around the edges only. Keep it off the round tops and the moving lever. Wait an hour.')}
      ${a.shot('screen', '3. Screen.', 'Peel off its film. Glass against the window, <b>white socket toward the USB end</b>. Turn it on with USB to check that the picture is centered and upright, then put a small dot of epoxy at two corners of the board.')}
      ${a.shot('antenna', '4. Antenna and buzzer.', 'Antenna at the top, <b>flat light face against the front</b>, on foam tape. Buzzer on the wall beside the USB end, on foam tape.')}
      ${a.shot('boards', '5. The two boards.', 'Put 3 mm of foam on the case floor. Lower the stack in, with the <b>GPS chip toward the screen side</b> and the USB socket in its slot. Stand the solder board against the other wall, on foam tape.')}
      ${a.shot('battery', '6. Battery on the back cover.', 'Foam tape between the two low fences. Keep the wires and every sharp solder point away from it. Nothing may press into it.')}
    </div>
    <ol>
      <li>Loop the antenna wire loosely in the space under the antenna. Don't fold it sharply.</li>
      <li>Plug in the battery and tuck the plug beside the antenna.</li>
      <li>Close the back. <b>It should close with no force.</b> If it doesn't, open it and move the wires. Never squeeze the battery.</li>
      <li>Put in the four screws by hand until they just stop. Too tight strips the plastic.</li>
    </ol>

    <h3 id="pocket-use">Using it</h3>
    <ul>
      <li><b>To charge,</b> plug in USB with the switch <b>ON</b>. With it off, the battery doesn't charge. Stay nearby while it charges.</li>
      <li><b>To load new software,</b> push a straightened paper clip through the pinhole on the back, twice, gently.</li>
      <li><b>Hold it with the front facing up</b> when it looks for a position, because the antenna is behind the front.</li>
      <li>It isn't waterproof. Don't leave it in a hot car, and stop using it if the case bulges.</li>
    </ul>`;
}
