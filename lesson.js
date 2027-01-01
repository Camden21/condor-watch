// lesson.js - the "Build lesson" tab: how to put the desk version together.
// The drawing and the wire table are both made from PARTS_ON_BOARD and WIRES, so
// they can't disagree. A hole is a column and a row, like a5. Rails are + and -.

const XIAO_PINS = { // which hole each pin sits in, with the USB socket at the top
  D0: 'd1', D1: 'd2', D2: 'd3', D3: 'd4', D4: 'd5', D5: 'd6', D6: 'd7',
  '5V': 'h1', GND: 'h2', '3V3': 'h3', D10: 'h4', D9: 'h5', D8: 'h6', D7: 'h7',
};
const WIRE_COLORS = { red: '#d03a2f', black: '#33373a', white: '#9aa3a9', yellow: '#d9a400', green: '#2e8b4f', blue: '#2f6fc0', orange: '#e07b1f', purple: '#8250b4' };

// [group, from, to, color, what it does]. Names with a dot are pins on a part beside the breadboard.
const WIRES = [
  ['power', 'j3', '+', 'red', '3.3V power from the XIAO to the + line'],
  ['power', 'j2', '-', 'black', 'Ground from the XIAO to the - line'],
  ['screen', 'screen.VCC', '+', 'red', 'Screen power (red Grove wire)'],
  ['screen', 'screen.GND', '-', 'black', 'Screen ground (black Grove wire)'],
  ['screen', 'screen.SDA', 'a5', 'white', 'Screen data to D4 (white Grove wire)'],
  ['screen', 'screen.SCL', 'a6', 'yellow', 'Screen clock to D5 (yellow Grove wire)'],
  ['gps', 'gps.3V3', '+', 'red', 'GPS power'],
  ['gps', 'gps.GND', '-', 'black', 'GPS ground'],
  ['gps', 'gps.TX', 'j7', 'green', 'What the GPS says, to D7'],
  ['gps', 'gps.RX', 'a7', 'blue', 'What the XIAO says to the GPS, from D6'],
  ['buttons', 'a20', 'a2', 'orange', 'Top pusher to D1'],
  ['buttons', 'j22', '-', 'black', 'Top pusher to ground'],
  ['buttons', 'a28', 'a3', 'purple', 'Bottom pusher to D2'],
  ['buttons', 'j30', '-', 'black', 'Bottom pusher to ground'],
  ['buzzer', 'a38', 'a4', 'green', 'Buzzer signal from D3'],
  ['buzzer', 'a45', '-', 'black', 'Transistor to ground'],
  ['buzzer', 'a52', '+', 'red', 'Buzzer power'],
];
// Parts pushed into the breadboard: [group, name, holes in order, how to place it].
const PARTS_ON_BOARD = [
  ['power', 'XIAO', Object.values(XIAO_PINS), 'USB socket at the top, over the edge. Pins in columns d and h, rows 1 to 7.'],
  ['buttons', 'Top pusher button', ['d20', 'g20', 'd22', 'g22'], 'Across the middle gap, rows 20 and 22.'],
  ['buttons', 'Bottom pusher button', ['d28', 'g28', 'd30', 'g30'], 'Across the middle gap, rows 28 and 30.'],
  ['buzzer', 'Transistor', ['e45', 'e46', 'e47'], 'One leg each in e45, e46 and e47. The flat side faces column a.'],
  ['buzzer', 'Resistor 1', ['b46', 'b42'], 'From b46 to b42. Either way around.'],
  ['buzzer', 'Resistor 2', ['c42', 'c38'], 'From c42 to c38. Either way around.'],
  ['buzzer', 'Diode', ['d47', 'd52'], '<b>The black stripe goes at d52.</b> The other end goes in d47.'],
  ['buzzer', 'Buzzer', ['c47', 'c52'], 'Blue wire in c47, red wire in c52.'],
];

// With no group: everything. With one: that step in full color, earlier ones faded, later ones left out.
const STEP_ORDER = ['power', 'screen', 'gps', 'buttons', 'buzzer'];
const STEP_ROWS = { power: [1, 19], screen: [1, 19], gps: [1, 23], buttons: [1, 33], buzzer: [1, 55] };
function wiringDrawing(group) {
  const layers = { base: '', ...Object.fromEntries(STEP_ORDER.map((g) => [g, ''])) };
  let layer = 'base';
  const G = 13, X0 = 72, Y0 = 34, ROWS = 63;
  const columns = { a: 0, b: 1, c: 2, d: 3, e: 4, f: 7, g: 8, h: 9, i: 10, j: 11, '+': 14, '-': 15 };
  const railHole = (r) => r > 2 && r < 62 && r % 6 !== 2; // the + and - holes come in fives, starting beside row 3
  const at = (hole) => [X0 + columns[hole[0]] * G, Y0 + (Number(hole.slice(1)) - 1) * G];
  const beside = { // parts that lie next to the board
    gps: { x: 362, y: 215, w: 112, h: 118, title: 'GPS board', pins: { '3V3': [362, 243], GND: [362, 262], TX: [362, 281], RX: [362, 300] } },
    screen: { x: 362, y: 60, w: 112, h: 100, title: 'Screen', pins: { VCC: [362, 82], GND: [362, 101], SDA: [362, 120], SCL: [362, 139] } },
  };
  const add = (s) => { layers[layer] += s; };
  add(`<rect x="6" y="12" width="${X0 + 15 * G + 8}" height="${Y0 + ROWS * G - 12}" rx="6" fill="#fbfaf6" stroke="#c9c4b8"/>`);
  add(`<rect x="${X0 + 5 * G}" y="14" width="${G}" height="${Y0 + ROWS * G - 18}" fill="#ece8dd"/>`);
  for (const [c, x] of Object.entries(columns)) {
    add(`<text x="${X0 + x * G}" y="26" text-anchor="middle" font-size="10" fill="${c === '+' ? '#c0392b' : c === '-' ? '#33373a' : '#7c7a72'}">${c === '-' ? '&#8722;' : c}</text>`);
    for (let r = 1; r <= ROWS; r++) if (x < 12 || railHole(r)) add(`<circle cx="${X0 + x * G}" cy="${Y0 + (r - 1) * G}" r="2" fill="#b9b4a6"/>`);
  }
  for (const x of [-4, 14]) { // the + and - pair on each side. Only the right one is used
    const left = X0 + x * G;
    add(`<path d="M${left - 7} 34V${Y0 + 62 * G}" stroke="#d03a2f" stroke-width="1.4"/><path d="M${left + G + 7} 34V${Y0 + 62 * G}" stroke="#4a4f54" stroke-width="1.4"/>`);
    if (x < 0) {
      add(`<text x="${left}" y="26" text-anchor="middle" font-size="10" fill="#c0392b">+</text><text x="${left + G}" y="26" text-anchor="middle" font-size="10" fill="#33373a">&#8722;</text>`);
      for (let r = 1; r <= ROWS; r++) if (railHole(r)) add(`<circle cx="${left}" cy="${Y0 + (r - 1) * G}" r="2" fill="#b9b4a6"/><circle cx="${left + G}" cy="${Y0 + (r - 1) * G}" r="2" fill="#b9b4a6"/>`);
    }
  }
  for (let r = 1; r <= ROWS; r++) if (r === 1 || r % 5 === 0) for (const x of [-1, 12]) add(`<text x="${X0 + x * G}" y="${Y0 + (r - 1) * G + 3}" text-anchor="middle" font-size="8.5" fill="#7c7a72">${r}</text>`);

  layer = 'power';
  const [xl, yt] = at('d1'), [xr, yb] = at('h7');
  add(`<rect x="${xl - 8}" y="${yt - 10}" width="${xr - xl + 16}" height="${yb - yt + 20}" rx="4" fill="#26343d"/><rect x="${(xl + xr) / 2 - 14}" y="${yt - 20}" width="28" height="16" rx="3" fill="#b7bfc4"/>
    <text x="${(xl + xr) / 2}" y="${(yt + yb) / 2}" text-anchor="middle" font-size="9" fill="#fff">XIAO</text>`);
  layer = 'buttons';
  for (const [name, top] of [['Top', 'd20'], ['Bottom', 'd28']]) {
    const [x, y] = at(top);
    add(`<rect x="${x - 4}" y="${y - 12}" width="${5 * G + 8}" height="${2 * G + 24}" rx="4" fill="#4a5157"/><circle cx="${x + 2.5 * G}" cy="${y + G}" r="13" fill="#7f878d"/>
      <text x="${x + 2.5 * G}" y="${y + G + 3}" text-anchor="middle" font-size="8.5" fill="#fff">${name}</text>`);
  }
  layer = 'buzzer';
  const stick = (from, to, color, stripe) => {
    const [x1, y1] = at(from), [x2, y2] = at(to), m = (y1 + y2) / 2;
    add(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#8c9196" stroke-width="2"/><rect x="${x1 - 4}" y="${m - 13}" width="8" height="26" rx="3" fill="${color}" stroke="#6b6253" stroke-width=".7"/>`);
    if (stripe) add(`<rect x="${x1 - 4}" y="${m + 5}" width="8" height="4" fill="#111"/>`);
  };
  stick('b42', 'b46', '#d9bd8b');
  stick('c38', 'c42', '#d9bd8b');
  stick('d47', 'd52', '#d98b5a', true); // the stripe is at the bottom, at d52
  const [tx, ty] = at('e46');
  add(`<path d="M${tx - 3} ${ty - 17}V${ty + 17}A17 17 0 0 0 ${tx - 3} ${ty - 17}" fill="#24282b"/><text x="${tx + 18}" y="${ty + 3}" font-size="9" fill="#24282b">Transistor</text>`);
  const [bx, by] = at('g50');
  add(`<circle cx="${bx + 10}" cy="${by}" r="14" fill="#cfd4d7" stroke="#8c9196"/><text x="${bx + 10}" y="${by + 3}" text-anchor="middle" font-size="8">Buzzer</text>
    <path d="M${bx - 3} ${by - 4}Q${bx - 40} ${by - 25} ${at('c47').join(' ')}" fill="none" stroke="${WIRE_COLORS.blue}" stroke-width="2"/>
    <path d="M${bx - 3} ${by + 4}Q${bx - 40} ${by + 30} ${at('c52').join(' ')}" fill="none" stroke="${WIRE_COLORS.red}" stroke-width="2"/>`);
  for (const [id, p] of Object.entries(beside)) {
    layer = id;
    add(`<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="5" fill="#26343d"/><text x="${p.x + p.w / 2 + 14}" y="${p.y + p.h / 2 + 3}" text-anchor="middle" font-size="11" fill="#fff">${p.title}</text>`);
    for (const [name, [x, y]] of Object.entries(p.pins)) add(`<circle cx="${x + 6}" cy="${y}" r="3" fill="#e3c565"/><text x="${x + 13}" y="${y + 3}" font-size="8.5" fill="#fff">${name}</text>`);
  }
  // Wires last. Rail wires go across to the next rail hole.
  WIRES.forEach(([wireGroup, from, to, color], i) => {
    layer = wireGroup;
    const part = from.includes('.') && from.split('.');
    const [x1, y1] = part ? beside[part[0]].pins[part[1]] : at(from);
    const rail = to === '+' || to === '-';
    let railRow = Math.round((y1 - Y0) / G + 1);
    while (rail && !railHole(railRow)) railRow++;
    const [x2, y2] = rail ? at(to + railRow) : at(to);
    const bow = rail || part ? 0 : 12 + i % 4 * 6; // between two holes in column a: swing out to the left
    // A wire that has to drop to the next rail hole drops at the very end, so it stays clear of the wire below.
    const d = rail && !part && y1 !== y2 ? `M${x1} ${y1}H${x2 - 8}Q${x2} ${y1} ${x2} ${y2}` : bow ? `M${x1} ${y1}C${x1 - bow} ${y1 - 20} ${x2 - bow} ${y2 + 20} ${x2} ${y2}` : `M${x1 + (part ? 6 : 0)} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`;
    add(`<path d="${d}" fill="none" stroke="#fff" stroke-width="4.5" opacity=".7"/><path d="${d}" fill="none" stroke="${WIRE_COLORS[color]}" stroke-width="2.4"/><circle cx="${x2}" cy="${y2}" r="3" fill="${WIRE_COLORS[color]}"/>${part ? '' : `<circle cx="${x1}" cy="${y1}" r="3" fill="${WIRE_COLORS[color]}"/>`}`);
  });
  // Pin names go on top of the wires, so they can always be read.
  const pinNames = Object.entries(XIAO_PINS).map(([name, hole]) => {
    const [x, y] = at(hole), left = hole[0] === 'd';
    return `<rect x="${left ? x + 4 : x - 22}" y="${y - 4.5}" width="18" height="9" rx="2" fill="#26343d"/><circle cx="${x}" cy="${y}" r="2.6" fill="#e3c565"/><text x="${x + (left ? 5 : -5)}" y="${y + 2.8}" text-anchor="${left ? 'start' : 'end'}" font-size="7.5" fill="#fff">${name}</text>`;
  }).join('');
  const now = STEP_ORDER.indexOf(group);
  const shown = STEP_ORDER.map((g, i) => (!group || i <= now ? `<g${group && i < now && g !== 'power' ? ' opacity=".22"' : ''}>${layers[g]}</g>` : '')).join('');
  const last = group ? STEP_ROWS[group][1] : ROWS;
  return `<svg viewBox="0 0 485 ${Y0 + last * G + 8}" role="img" aria-label="Wiring drawing. The table beside it lists every wire.">${layers.base}${shown}${pinNames}</svg>`;
}

const jointDrawing = (title, blob, words) => `<figure><svg viewBox="0 0 120 80" aria-hidden="true"><rect y="50" width="120" height="14" fill="#2f7d4f"/><rect x="36" y="47" width="48" height="4" fill="#d9a441"/>
  ${blob}<rect x="56" y="10" width="8" height="66" fill="#a9b0b5"/></svg><figcaption><b>${title}</b> ${words}</figcaption></figure>`;

// Lesson steps that are finished, ticked for everyone.
const LESSON_DONE = ['l-rules', 'l-alone', 'l-solder', 'l-gps', 'l-bread', 'l-power', 'l-screen', 'l-gpswire', 'l-buttons', 'l-buzzer', 'l-golf'];

// Folds each heading and what is under it into one step. The numbered ones get a box to tick.
function foldLesson() {
  const box = document.getElementById('lesson'), done = savedTicks('watchLesson', LESSON_DONE);
  const steps = [...box.querySelectorAll(':scope > h2[id]')].map((h) => {
    const [, number, title] = h.textContent.match(/^(?:(\d+)\. )?(.*)$/);
    return { id: h.id, number, title, h };
  });
  const numbered = steps.filter((s) => s.number), next = numbered.find((s) => !done[s.id]);
  for (const { id, number, title, h } of steps) {
    const inside = [];
    for (let n = h.nextSibling; n && n.nodeName !== 'H2'; n = n.nextSibling) inside.push(n);
    const holder = document.createElement('div');
    holder.innerHTML = foldStep({ id, mark: number || (id === 'pocket' ? '&#10074;&#10074;' : '?'), title, side: id === 'pocket' ? 'Side project, on hold' : '', body: '', done: number && done[id], open: next && next.id === id });
    const fold = holder.firstElementChild, body = fold.querySelector('.foldBody');
    h.replaceWith(fold);
    body.append(...inside);
    if (number) body.insertAdjacentHTML('beforeend', `<label class="tick"><input type="checkbox" data-lesson="${id}" ${done[id] ? 'checked' : ''}> Step ${number} is done</label>`);
  }
  const redraw = setUpStepMenu(document.getElementById('lessonMenu'), () => numbered.map((s) => ({ id: s.id, title: `${s.number}. ${s.title}`, done: done[s.id] })));
  box.addEventListener('change', (e) => {
    const id = e.target.dataset.lesson;
    if (!id) return;
    done[id] = e.target.checked;
    markFold(e.target.closest('.fold'), e.target.checked);
    saveTicks('watchLesson', done);
    redraw();
  });
}

function setUpLesson() {
  const spot = (name) => (name === '+' ? '<b>+</b> line' : name === '-' ? '<b>&#8722;</b> line' : name.includes('.') ? `${name.split('.')[1]} on the ${name.startsWith('gps') ? 'GPS board' : 'screen'}` : `<b>${name}</b>`);
  const partsOf = (group) => `<ul>${PARTS_ON_BOARD.filter((p) => p[0] === group).map(([, name, , how]) => `<li><b>${name}:</b> ${how}</li>`).join('')}</ul>`;
  const wiresOf = (group) => `<div class="tableWrap"><table><thead><tr><th>Wire from</th><th>To</th><th>What it does</th></tr></thead><tbody>${
    WIRES.filter((w) => w[0] === group).map(([, from, to, color, what]) => `<tr><td><i class="wire" style="background:${WIRE_COLORS[color]}"></i>${spot(from)}</td><td>${spot(to)}</td><td>${what}</td></tr>`).join('')}</tbody></table></div>
    <div class="wiring">${wiringDrawing(group)}</div>`;
  document.getElementById('lesson').innerHTML = `<h2>Build lesson: the desk version</h2>
    <p>Work from top to bottom. You add one part at a time and test it before the next, so if something stops working, you know what caused it.</p>
    <div class="stepMenu" id="lessonMenu"></div>
    <p class="warning"><b>The screen, GPS, buttons and buzzer have all worked with this wiring (January 1, 2027). The battery hasn't been tried yet.</b> If something doesn't match what you see, stop and ask first.</p>

    <h2 id="l-parts">What everything looks like</h2>
    ${art('parts')}

    <h2 id="l-rules">1. Five rules that save your parts</h2>
    <ol class="steps">
      <li><b>Unplug the USB cable before you move any wire.</b> Every time.</li>
      <li><b>Leave the battery out until the last step.</b> A backwards battery can kill the board in a second.</li>
      <li><b>Never use the pin marked 5V.</b> All our parts run from 3V3.</li>
      <li><b>If anything gets hot or smells, unplug it</b> and look for wires touching.</li>
      <li><b>Test after every part.</b> Don't wire it all up at once.</li>
    </ol>

    <h2 id="l-alone">2. The day it arrives: test the XIAO by itself</h2>
    <p>Do this before soldering or wiring, so you can still return it.</p>
    ${art('alone')}
    <ol>
      <li>Put it on something that doesn't conduct, like wood or cardboard. Not foil or metal.</li>
      <li>Plug it into your computer with the USB-C <b>data</b> cable. A small light should come on.</li>
      <li>Load the board test program (<a href="https://github.com/Camden21/condor-watch/tree/main/watch-code/board-test" target="_blank" rel="noopener">watch-code/board-test</a>). Ask me and I'll load it for you. The light turns red, green, blue.</li>
      <li>The test should say <b>OK</b> for USB, 3.3V power, heat, motion sensor and microphone.</li>
      <li>Leave it on for 10 minutes. Slightly warm is fine. <b>Too hot to keep a finger on is not:</b> unplug it and return it.</li>
    </ol>
    <p><b>A good result looks something like this:</b></p>
    ${ART.testAlone()}
    <p><b>If the computer doesn't see it:</b> press its tiny reset button twice, quickly. A drive should appear, like a USB stick. If not, try another cable, because some only charge.</p>

    <h2 id="l-solder">3. Learn to solder</h2>
    <p>Soldering melts a little metal around two parts to join them. Practice on two cut-off resistor legs before you touch the GPS board: you have 23 spare resistors.</p>
    <ol>
      <li>Wear safety glasses, open a window, and put the iron in its metal stand, which you may need to buy separately. Hold it only by the grip.</li>
      <li>On the green box in its cord, choose the setting closest to <b>400&deg;C</b>. That is Adafruit's advice for this iron with lead-free solder.</li>
      <li>Wipe the tip, then melt a little solder on it until it shines.</li>
      <li>Touch the tip to <b>both</b> the pin and the metal ring around it. Count to two.</li>
      <li>Feed solder into the <b>joint</b>, not onto the iron. Stop when it makes a small cone.</li>
      <li>Take the solder away, then the iron. Hold still until it sets.</li>
      <li>Wash your hands afterwards, and switch the iron off.</li>
    </ol>
    ${art('solder')}
    <p><b>Then compare it with these:</b></p>
    <div class="joints">
      ${jointDrawing('Good.', '<path d="M38 47Q54 42 55 20H65Q66 42 82 47Z" fill="#cfd4d8" stroke="#8c9196"/>', 'A smooth cone that touches the ring and the pin.')}
      ${jointDrawing('Too cold.', '<circle cx="60" cy="30" r="15" fill="#aeb4b8" stroke="#8c9196"/>', 'A ball on the pin that doesn\'t touch the ring. Heat it again.')}
      ${jointDrawing('Too little.', '<path d="M50 47Q55 45 56 40H64Q65 45 70 47Z" fill="#cfd4d8" stroke="#8c9196"/>', 'Part of the ring is bare. Add a touch more.')}
    </div>
    <p><b>If solder joins two pins:</b> drag the clean, hot tip between them, or soak it up with solder wick.</p>

    <h2 id="l-gps">4. Solder the GPS sockets</h2>
    <p><b>What you're doing:</b> joining two black socket strips to the GPS board, so wires can plug into it later. There are 14 tiny joints. There is <b>no wire to twist</b> in this step. Allow about 45 minutes.</p>
    <p class="warning"><b>Work indoors, with the hot iron in a metal stand.</b> Open a window, wear your safety glasses, and keep the breadboard and XIAO in another spot.</p>
    <h3>The parts</h3>
    ${art('gpsKit')}
    <p><b>Also have ready:</b> iron and metal stand, solder, masking or painter's tape, a damp paper towel, your metal base with something under it to protect the table, safety glasses, a bright light and your meter.</p>
    <h3>1. Put it together, with the iron unplugged</h3>
    ${art('gpsFit')}
    <p class="warning"><b>Stop and check.</b> Can you see the metal chip and 14 legs, with all the black plastic hidden underneath? If you aren't sure, send me a photo before you heat the iron. Once it is soldered, this is very hard to undo.</p>
    <h3>2. Solder the first two legs</h3>
    <p>Put the iron in its stand, plug it in and wait about 5 minutes. Wipe the tip on the damp towel, then melt a little solder on it so it shines.</p>
    ${art('gpsFirst')}
    <h3>3. Solder the other 12</h3>
    <p>For each leg: 2 seconds of heat, 1/8 inch of solder, solder away, iron away. Wipe the tip after every 2 or 3 legs. Not melting after 4 seconds? Lift off, let it cool, wipe the tip and try again.</p>
    ${art('gpsRest')}
    <p><b>Unplug the iron</b> and leave it in its stand. Let the board cool for 5 minutes, then send me a close photo of all 14 joints.</p>
    <h3>4. Check it, then add the antenna</h3>
    ${art('gpsCheck')}
    <p><b>Did the meter beep?</b> Two legs are joined there. Look for the solder between them, split it, and test that pair again. If it still beeps, send me a photo and tell me which two.</p>
    <p class="warning"><b>Don't plug the GPS board straight onto the XIAO.</b> Seeed warns that the wrong way around can burn out both. We use four wires instead. The <a href="#pocket">pocket version</a> does plug them together, with a check first.</p>

    <h2 id="l-bread">5. How the breadboard works</h2>
    <p>Push a wire into a hole and it connects to its neighbours, with no soldering:</p>
    <ul>
      <li><b>Each short row of five is joined.</b> Holes a5, b5, c5, d5 and e5 are one connection. So are f5 to j5.</li>
      <li><b>The gap down the middle splits them.</b> e5 and f5 are <b>not</b> joined.</li>
      <li><b>The long lines at the side are joined all the way down.</b> We use + for 3.3V and &#8722; for ground. They have no holes beside rows 1 and 2, or every sixth row after that: use the nearest hole. The printed lines on this board run its whole length. Check with the meter's beep, top hole to bottom hole.</li>
    </ul>
    <p>Turn the board so row 1 is at the top and column a is on the left. Use the + and &#8722; lines on the <b>right</b>.</p>
    ${art('breadboard')}
    <p>This is the finished board. <b>Don't build it all now:</b> each step below has its own picture, with the new wires in full color.</p>
    <div class="wiring">${wiringDrawing()}</div>
    <p class="note">The colors only help you follow the drawing. Any jumper wire works, except the Grove cable, where the color matters. The GPS and screen lie beside the breadboard, not in it.</p>

    <h2 id="l-power">6. Put in the XIAO</h2>
    <p><b>Want one wire at a time?</b> <a href="#n-screen">Connect the screen</a> has a picture for every wire in steps 6 and 7.</p>
    ${partsOf('power')}
    <p>Press evenly on both sides until it sits flat. Then add two wires:</p>
    ${wiresOf('power')}
    <p><b>Before you plug in,</b> turn the meter's dial to the yellow <b>&#8226;)))</b> and touch the + and &#8722; lines. <b>It should not keep beeping.</b> Then plug in and turn the dial to the white <b>20</b> on the left (DC volts): it should read about <b>3.3</b>.</p>
    <div class="pics">${ART.beep()}${ART.volts()}</div>

    <h2 id="l-screen">7. Add the screen</h2>
    <p>Click the Grove cable into the socket on the back of the screen.</p>
    <div class="pics">${ART.screenPlug()}${ART.screenLit()}</div>
    ${wiresOf('screen')}
    <p><b>Check the letters beside the screen's socket.</b> If they don't match these colors, trust the letters.</p>
    <p><b>Test:</b> the board test says <b>Screen OK</b> and the whole screen lights up.</p>

    <h2 id="l-gpswire">8. Add the GPS</h2>
    <p>Lay the GPS board with its sockets facing up, so you can read the labels. <b>TX means it talks, RX means it listens.</b> TX goes to D7 and RX goes to D6. Leave its other holes empty.</p>
    ${wiresOf('gps')}
    <p><b>Test:</b> the board test says <b>GPS OK</b>. Then take it outside with a laptop, with the antenna's flat face up. The first position can take a few minutes. Its small green light blinks once it knows where it is.</p>
    ${art('sky')}

    <h2 id="l-buttons">9. Add the two buttons</h2>
    <p><b>Want one wire at a time?</b> <a href="#n-twobuttons">Connect the two pushers</a> has a picture for every wire. It needs no soldering, so you can do it before the GPS.</p>
    ${partsOf('buttons')}
    ${wiresOf('buttons')}
    <p>Each button uses two legs at <b>opposite corners</b>, so it doesn't matter which way around you put it.</p>
    <p><b>Test:</b> press each one. The board test calls the top one Crown and the bottom one Pusher, their old names.</p>

    <h2 id="l-buzzer">10. Add the buzzer</h2>
    <p><a class="download" href="#n-buzzer">Open the picture for every step</a></p>
    <p>That page goes one part and one wire at a time, with labels for both ends, and ends with a 5 second test. What's below is the short version.</p>
    <p>The XIAO can't power the buzzer by itself, so the transistor works as a switch: a small signal from D3 turns on the bigger current.</p>
    <p><b>First,</b> cut one jumper wire in half, strip a little off each cut end, and solder the halves to the buzzer's two thin wires. They break easily, so tape the joints. You have a spare buzzer.</p>
    <div class="pics">${ART.buzzerWires()}${ART.transistorClose()}${ART.diodeClose()}</div>
    ${partsOf('buzzer')}
    ${wiresOf('buzzer')}
    <p><b>Check two things before you plug in:</b> the transistor's flat side faces column a, and the diode's stripe is at d52. A backwards diode makes a short circuit when the buzzer runs.</p>
    <p><b>Test:</b> set a 5 second timer on the watch, as the <a href="#n-buzzer">step by step page</a> shows. It should buzz when the time is up.</p>

    <h2 id="l-golf">11. Load the golf software</h2>
    <ol>
      <li>Load <a href="https://github.com/Camden21/condor-watch/tree/main/watch-code" target="_blank" rel="noopener">watch-code/condor</a>. <a href="#n-condor">Load the golf software</a> has the file and pictures. It says NO GPS until the GPS finds you.</li>
      <li>Press the bottom pusher to go through the pages, and the top pusher to mark a shot.</li>
      <li>Then <a href="#n-yards">check the yards at a golf course</a>.</li>
    </ol>
    ${art('golf')}

    <h2 id="l-battery">12. The battery, last of all</h2>
    <p class="warning"><b>Never cut, bend, squash or puncture this battery, or let its two wires touch.</b> It can catch fire. Don't use one that is puffy, and stay nearby while it charges.</p>
    ${art('battery')}
    <ol>
      <li><b>Check the wires before soldering.</b> Tape over one bare end of the plug cable so the ends can't touch. Plug in the battery and measure the two ends with the dial on the white <b>20</b>, uncovering one at a time.</li>
      <li>Red probe on the red wire, black on the black. <b>About +3.7 is right.</b> A <b>minus sign</b> means the battery is wired the other way: stop, and we'll fix it.</li>
      <li><b>Unplug the battery</b> and the USB cable.</li>
      <li>Take the XIAO out of the breadboard. Solder red to the pad marked <b>BAT+</b> on its back, and black to <b>BAT&#8722;</b>.</li>
      <li>Use the meter's beep to check that the two pads are not joined.</li>
      <li>Put the XIAO back, then plug in the battery. The USB cable charges it.</li>
    </ol>

    <h2 id="l-help">If something doesn't work</h2>
    <div class="tableWrap"><table><thead><tr><th>What you see</th><th>Try this, in order</th></tr></thead><tbody>
      <tr><td>The computer doesn't see the board</td><td>Another USB cable. Another USB socket. Press reset twice, quickly</td></tr>
      <tr><td>It gets hot</td><td>Unplug it. Take out every wire. If it still gets hot alone, return it</td></tr>
      <tr><td>The screen stays dark</td><td>Check the red and black wires. Check that SDA goes to a5 and SCL to a6. Push the plug in fully</td></tr>
      <tr><td>GPS: nothing heard</td><td>Check its 3V3 and GND wires, then the TX wire. Look at the solder joints</td></tr>
      <tr><td>GPS: no position</td><td>Go outside, away from buildings, antenna up. Give it a few minutes. Check that the antenna plug clicked in</td></tr>
      <tr><td>The GPS light stays on without blinking</td><td>Its WUP and RST pins may need power: ask me first</td></tr>
      <tr><td>A button does nothing</td><td>Press it firmly into the board. Check its ground wire</td></tr>
      <tr><td>No buzz</td><td>Transistor the right way around? Then check the solder on the buzzer's thin wires</td></tr>
    </tbody></table></div>
    <p>Still stuck? Send me a clear photo from straight above, and what the board test says.</p>
    ${pocketLesson()}`;
  foldLesson();
  drawGolfScreens();
}
