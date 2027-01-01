// steps.js - the "Build steps" tab. Edit the text here. Each step is
// [id, title, what to do, what has to be finished first], or just a string for a
// small heading. The browser remembers
// ticked boxes by id, so keep an id when you reword its step.

const DIAL = 'dial-artwork/';
const SPEC = 'https://github.com/Camden21/condor-watch/blob/main/ring-board/SPEC.md';
const OLED32 = 'https://www.buydisplay.com/i2c-white-0-32-inch-oled-display-panel-60x32-pixels';

// Links to what each step buys. The addresses come from the parts list, so
// changing one in parts.js changes it here too.
const link = (url, words) => `<a href="${url}" target="_blank" rel="noopener">${words}</a>`;
const shopLinks = (parts) => {
  const urls = Object.fromEntries(parts.map((p) => [p.id, p.url]));
  return (id, words) => {
    if (!urls[id]) throw new Error(`steps.js links to a part that isn't in parts.js: ${id}`);
    return link(urls[id], words);
  };
};
const watch = shopLinks(watchParts(DESIGNS.find((d) => d.name === 'Tonneau')));
const amazon = (search, words) => link(AMAZON + search, words);

// One box to tick for each desk part, under its shop: what it costs and what it is for.
function deskOrder() {
  const parts = deskParts();
  return [...new Set(parts.map((p) => p.shop))].flatMap((shop) => {
    const list = parts.filter((p) => p.shop === shop);
    return [`${shop}: ${list.some((p) => p.est) ? 'about ' : ''}${dollars(sumCost(list))}`, ...list.map((p) => [`o-part-${p.id}`,
      `${link(p.url, p.name)}${p.qty ? ` x ${p.qty}` : ''} <span class="cost">${p.est ? 'about ' : ''}${dollars(partCost(p))}</span>`,
      `${RECEIVED[p.id] ? `<b>Received ${RECEIVED[p.id]}.</b> ` : EXPECTED[p.id] ? `<b>Expected ${EXPECTED[p.id]}.</b> ` : ''}<b class="for">For:</b> ${p.does}${p.note ? ` <span class="extra">${p.note}</span>` : ''}`])];
  });
}
const PHASES = [
  ['order1', '1. Order the desk parts', `<b>Ordered, except the clear film for the screen test.</b>
    About ${dollars(sumCost(deskParts()))} in all, before shipping and tax. "About" marks my estimate. Parts that have arrived are already ticked: ${Object.keys(RECEIVED).length} of ${deskParts().length} so far.
    It comes from as few shops as possible. Seeed may add import duty at checkout.`, deskOrder()],
  ['desk', '2. Build it on the desk', 'The <a href="https://github.com/Camden21/condor-watch/tree/main/watch-code" target="_blank">watch software</a> runs on the desk board: the screen, GPS, both buttons and the buzzer all work. The <a href="#now">Do now</a> tab has the pictures for each step.', [
    ['d-blink', 'Test the XIAO by itself, as soon as it arrives', 'Plug it in with a USB-C data cable before soldering anything, while you can still return it. I load the board test for you: the loading tool is already on your PC. See the <a href="#lesson">Build lesson</a>.', 'XIAO'],
    ['d-screen', 'Wire up the screen, then the GPS', 'One at a time, testing after each. Get a GPS fix outdoors.', 'XIAO, screen, GPS board'],
    ['d-golf', 'Load the golf software and a course', 'Walk a hole and compare the yards with a range finder.', 'Screen and GPS working'],
    ['d-buttons', 'Add the buttons and buzzer', 'Both buttons work, and the buzzer passed its 5 second test on January 1, 2027.', 'Golf software'],
    ['d-swing', 'Tune the motion sensor', 'Find how hard a swing must be to count as a shot. It needs a real wrist.', 'Golf software'],
    ['d-battery', 'Run it on the battery', 'Wait until everything runs by USB. Check + and - with the meter before connecting the battery: some plugs are wired backwards. Battery life here won\'t match the watch: this GPS uses about 4 times the power.', 'Battery, multimeter'],
    ['d-film', `Print the <a href="${DIAL}film-test.pdf" target="_blank">film test page</a> and lay it over the lit screen`, 'Print at 100%. Try it indoors and in full sun. Write down the darkest band you can still read.', 'Screen, film'],
  ]],
  ['decide', '3. Choose the watch\'s screen', 'The film test in phase 2 decides this. See <a href="#s-screens">Screen choices</a> below.', [
    ['c-screen', 'Pick one: the 0.32 inch screen, or LED digits with lit words', 'If you can read the desk screen through the film in full sun, use the 0.32 inch one. If not, use the LEDs. Both show which number is yards to the hole and which is your last shot.', 'Film test in full sun'],
    ['c-panel', `If it's the screen: order the ${link(OLED32, '0.32 inch OLED')} x 3`, 'About $1 each. The test case has a pocket for it.', 'Screen chosen'],
    ['c-update', 'Have me update the software, ring board request and dial window to match', '', 'Screen chosen'],
  ]],
  ['fit', '4. Print a cheap test case', 'Resin. This checks the size on your wrist and how the parts go together.', [
    ['f-order', `${watch('case', 'JLC3DP')}: upload the 3D files`, '<b>10 parts for Green Finder and SB Special, paid January 1, 2027: $10.59 with shipping.</b> The <a href="#shopping">Shopping tab</a> lists each one. See <a href="#s-upload">What to upload</a> below.'],
    ['f-tools', 'Order the strap, screws, clips, tap and drill bits', '<b>Ordered from Amazon January 1, 2027.</b> The <a href="#shopping">Shopping tab</a> shows when each is due.'],
    ['f-small', 'Order the crown, seals and crystal', `${watch('crystal', 'Crystal')}, 32.0 x 1.0 mm, flat (choose your watch first, because Green Finder\'s is a custom shape). ${watch('crown', 'Waterproof crown and tube')}, 0.9 mm thread (tap 10). ${watch('seals', 'Pusher o-rings')} x 2. ${amazon('clear+5+minute+epoxy+syringe', 'Clear epoxy')}. ${watch('gasket', 'O-ring')}, 0.7 mm thick, about 33.7 mm inside.`],
    ['f-fit', 'Put the movement, battery, crown and crystal in the test case', 'See <a href="#s-miyota">the Miyota, step by step</a>. Measure anything that rubs and tell me. I correct the files, and you print again.', 'Test case, Miyota, thin battery'],
  ]],
  ['custom', '5. Order the custom parts', '', [
    ['b-cable', `Order the ${watch('charging', '4-pin magnetic USB cable')}`, 'Buy it first. The four contacts on the case back are placed to match its pins. The desk build does not need one.'],
    ['b-circuit', 'Get the ring board checked', `I have drawn the circuit and the layout. A free PCBSignoff review was submitted on December 23: share the report with me when it arrives. The $249 engineer's check is optional. An engineer would need the ${link('https://github.com/Camden21/condor-watch/tree/main/ring-board', 'ring board folder')} and its list of things to review. See <a href="#s-board">Ordering the ring board</a>.`, 'Desk build works, screen chosen, test case fits'],
    ['b-kicad', 'Have me fix what the check finds', `If the layout needs a professional redo, ${link('https://design.jlcpcb.com/', 'JLCPCB\'s layout service')} quoted $170.`, 'Review report'],
    ['b-order', `${watch('ring', 'JLCPCB')}: order 5 ring boards, 2 with the chips placed`, 'Upload the Gerber, parts list and position files. Settings are in <a href="#s-board">Ordering the ring board</a>.', 'Checked and corrected design'],
    ['b-battery', `PowerStream: ask for a ${watch('battery', 'thin battery')}`, 'No bigger than 1.8 x 18 x 24 mm, with a protection circuit built in. That exact size is not in stock, so ask what is closest. The case may need a small change to fit it.'],
    ['b-probe', `Order the programmer: ${watch('probe', 'Raspberry Pi Debug Probe')}`, `Or a ${link('https://www.segger.com/products/debug-probes/j-link/models/j-link-edu-mini/', 'J-Link EDU Mini')}.`],
    ['b-dial', `LCSC: send the dial files for a ${watch('dial', 'front panel quote')}`, `Ask the questions in the <a href="${DIAL}ORDER-NOTES.txt" target="_blank">notes</a>. Order a proof before the final one.`, 'Film test, screen chosen, test case fits'],
    ['b-hands', `Buy the ${watch('hands', 'final hands')} and a ${amazon('20mm+red+rubber+watch+strap', '20 mm strap')}`, `Hour 9 mm, minute and second 13 mm. Ask the seller about the finish and weight. If they run out, Esslinger's ${
      link('https://www.esslinger.com/silver-luminous-style-watch-hands-to-fit-hand-sizes-minute-70-hour-1-20-and-sweep-second-20mm-set-of-3-pieces/', 'set 86.632.4S')} is 9 and 12 mm, but its second hand's hole is 0.20 mm: use only the hour and minute hands. To practice first, get a ${link('https://www.ebay.com/sch/i.html?_nkw=miyota+2035+hands', 'cheap Miyota 2035 set')}.`, 'Test case fits'],
  ]],
  ['load', '6. Load the software onto the ring board', 'See <a href="#s-software">Getting the software onto the board</a> below.', [
    ['l-test', 'Test a bare board on the desk first', 'Check for shorts, then power it at 3.0 V.', 'Ring boards'],
    ['l-first', 'Load the starter program (bootloader) with the programmer', 'Only once per board.', 'Programmer, ring board'],
    ['l-app', 'Load the golf software and your courses', '', 'Bootloader loaded'],
    ['l-battery', 'Time how long the thin battery lasts', 'It has to last a full round.', 'Software loaded, thin battery'],
    ['l-gps', 'Get a GPS fix with the board inside the test case', 'The antenna is tiny. If this fails, it is the time to change it.', 'Software loaded, test case'],
  ]],
  ['final', '7. Final case and assembly', '', [
    ['z-case', `Order the final case from ${watch('case', 'JLC3DP')} in black nylon (MJF)`, 'Tougher than resin for daily wear. See <a href="#s-material">Resin or nylon</a>. Pay for a steel ring only after the resin one fits and GPS passes with steel near it.', 'GPS works in the test case'],
    ['z-build', 'Assemble it', `Tools: ${watch('toolkit', 'watch tool kit')}, ${watch('grease', 'gasket grease')} and ${amazon('watch+dial+dots', 'dial dots')}. Glue in the crystal. Fix the dial to the movement with the dots and fit the hands. Lower the ring board around the movement, connect the screen and battery, then close the back.`, 'Everything above'],
    ['z-seal', `${watch('watchmaker', 'Watchmaker')}: charging holes and pressure test`, 'Until it passes a pressure test, treat it as not waterproof.', 'Assembled watch'],
  ]],
];

const table = (head, rows) => `<div class="tableWrap"><table><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
  <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

// The back of the watch, and a slice through it, to explain the charging contacts. Sizes wait for the real cable.
const chargingPictures = () => {
  const text = (x, y, words, more = '') => `<text x="${x}" y="${y}" font-size="13" fill="#23292e" ${more}>${words}</text>`;
  const lead = (d) => `<path d="${d}" fill="none" stroke="#8d959c" stroke-width="1.6"/>`;
  const frame = (label, body, caption) => `<figure style="flex:1 1 300px;max-width:430px;margin:0"><svg viewBox="0 0 360 290" role="img" aria-label="${label}" style="width:100%;background:#f6f5f1;border-radius:6px">${body}</svg><figcaption>${caption}</figcaption></figure>`;
  const dots = CONTACTS.map((x) => `<circle cx="${x}" cy="12.5" r=".75" fill="#e0b04a"/>`).join('');
  const plates = [-7.3, 7.3].map((x) => `<rect x="${x - 1.3}" y="11.3" width="2.6" height="2.4" rx=".4" fill="#9aa1a8"/>`).join('');
  const outside = `<g transform="translate(125 145) scale(5.4)"><path d="${SHAPES.cushion.path}" fill="#2a2d30"/><circle r="16.6" fill="none" stroke="#4a4f54" stroke-width=".3"/>
    ${[[-13.5, -14.8], [13.5, -14.8], [-13.5, 14.8], [13.5, 14.8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" fill="#9aa1a8"/>`).join('')}${plates}${dots}</g>` +
    text(245, 95, 'Plastic back') + lead('M241 91L200 100') + text(245, 175, '4 gold contacts') + lead('M241 171L149 210') + text(245, 222, '2 steel pieces') + lead('M241 218L172 213') + text(245, 238, 'for the magnets');
  const pins = [0, 1, 2, 3].map((i) => { const x = 126 + i * 28; return `<rect x="${x - 6}" y="118" width="12" height="38" rx="2" fill="#e0b04a"/><path d="M${x} 118V72" stroke="#b5803a" stroke-width="3"/><rect x="${x - 3}" y="172" width="6" height="22" rx="2" fill="#e0b04a"/>`; }).join('');
  const slice = `<rect x="40" y="48" width="256" height="24" fill="#2f6b4a"/>${text(168, 65, 'Ring board', 'text-anchor="middle" style="fill:#fff"')}
    <rect x="20" y="120" width="296" height="34" fill="#2a2d30"/>${pins}
    <rect x="70" y="122" width="26" height="22" fill="#9aa1a8"/><rect x="240" y="122" width="26" height="22" fill="#9aa1a8"/>
    <rect x="58" y="190" width="220" height="46" rx="8" fill="#5b6167"/><rect x="70" y="194" width="26" height="22" fill="#c0392b"/><rect x="240" y="194" width="26" height="22" fill="#c0392b"/>` +
    text(168, 230, 'Cable end', 'text-anchor="middle" style="fill:#fff"') + text(20, 30, 'Inside the watch') + text(20, 112, 'Case back') + text(238, 95, 'Wires') + lead('M234 91L212 95') +
    text(20, 262, 'Red: magnets, only in the cable.') + text(20, 280, 'Gray: plain steel, which they grab.');
  return `<div style="display:flex;flex-wrap:wrap;gap:16px">${frame('The back of the watch with four gold contacts and two steel pieces at 6 o\'clock', outside, '<b>The back of the watch.</b> The contacts sit flat, at 6 o\'clock. The GPS antenna is at 12, on the other end.')}
    ${frame('A slice through the case back, with the cable below it', slice, '<b>A slice through it, not to scale.</b> Each contact goes right through the plastic, and epoxy seals around it.')}</div>`;
};

const STEP_NOTES = `
  <h2 id="s-reuse">What carries over from the desk to the watch</h2>
  ${table(['Part', 'Goes in the watch?'], [
    ['Miyota 2035', '<b>Yes.</b>'],
    ['Battery and vibration motor', '<b>No.</b> The desk ones are too thick. The watch needs a 1.8 mm battery and a 5 mm motor.'],
    ['Software and golf courses', '<b>Mostly.</b> Same motion sensor, and a smaller version of the same main chip. The pin numbers, GPS set-up and some screen code change.'],
    ['Tools, film, wire', 'Used again for the watch.'],
    ['0.66 inch screen', '<b>No.</b> Too tall for the space. The 0.32 inch one is the same kind, so the code is close.'],
    ['XIAO, GPS board, breadboard, buttons', '<b>No.</b> The ring board replaces them. Keep them for testing new software.'],
  ])}

  <h2 id="s-miyota">The Miyota, step by step</h2>
  <p>Every part of the build that uses the Miyota, in order. The photos are of the real one. <b>Only A and B can be done now.</b></p>
  <h3>A. Know both sides</h3>
  ${art('miyotaSides')}
  <h3>B. Check that it runs</h3>
  ${art('miyotaCheck')}
  <h3>C. Test it beside the GPS</h3>
  <p><b>Wait for:</b> a working GPS on the breadboard, and a Miyota that runs. Metal close to the antenna can weaken GPS, so you compare the signal with and without the Miyota beside it.
    Follow the <a href="#n-metal">antenna test</a> on the Do now tab. Nothing gets glued or soldered to the Miyota.</p>
  <h3>D. Fit it in the test case</h3>
  <p><b>Wait for:</b> the resin case, printed holder and crown.</p>
  ${art('miyotaFit')}
  <h3>E. Add the dial and hands</h3>
  <p><b>Wait for:</b> the dial, the hands, dial dots and a watch tool kit. Leave the stem in for this, so you can turn the hands.</p>
  ${art('miyotaDial')}
  <p>To put it in the case, take the stem out, lower the Miyota in, then slide the stem back in from the side.</p>
  <h3>F. Put the ring board around it</h3>
  <p><b>Wait for:</b> a checked, finished ring board. Solder the battery, motor and charging wires to the board <b>away from the Miyota</b>, because heat can ruin it.</p>
  ${art('miyotaBoard')}

  <h2 id="s-screens">Screen choices</h2>
  <p>The free spot at 6 is only 9.6 x 4.9 mm, between the movement and the dial's edge. I found no ready-made LCD that small.</p>
  ${table(['Option', 'Fits?', 'Tells shot from hole?', 'In sun', 'Cost'], [
    [`<b>A. ${link(OLED32, '0.32 inch OLED')}</b><br>60 x 32 dots. Same kind of screen as the desk one`, '<b>Yes, with a pocket</b> now cut in the case at 6. The glass is 9.96 x 8.85 x 1.2 mm, and its lit part (7.1 x 3.8 mm) lands in the window. Not in the round case.', '<b>Yes.</b> Any words, as in the simulator', 'Weak. The maker says not sunlight readable', '$0.91 each'],
    ['<b>B. LED digits with lit words</b><br>Three digits, with HOLE and SHOT hidden in the dial. Only one word lights at a time', '<b>Yes.</b> Built on the ring board', '<b>Yes</b>, by the lit word. Only the words we print', 'Best of the hidden ones', 'About $5 in parts, plus design'],
    [`<b>C. ${link('https://focuslcds.com/journals/what-is-the-tooling-cost-for-a-custom-segment-lcd/', 'Custom-made LCD')}</b><br>Digits with HOLE and SHOT, like a Casio`, '<b>Maybe.</b> Made to size, but I have not found a maker who confirms one this small', '<b>Yes</b>, by fixed words', 'Excellent, and uses the least power', '$600 to $4,500 set-up'],
    ['0.42 inch OLED', '<b>No.</b> Glass is 12 x 11 mm', 'Yes', 'Weak', '$2.95'],
    [`${link('https://sharpsecd.com/memory-in-pixel-lcds-product', 'Sharp 1.08 inch LCD')}, the smallest they list`, '<b>No.</b> 32 x 14 mm', 'Yes', 'Excellent', 'About $7'],
  ])}
  <p><b>What a lit word is:</b> the words are printed in the dial and stay invisible until a tiny light behind one turns on, like the symbols on a car dashboard.
    The word that is lit tells you what the number means.</p>
  <div class="lit">${[['HOLE', '152', '152 yards to the green'], ['SHOT', '231', 'Your last shot went 231 yards'], ['', '', 'At rest: nothing shows']].map(([word, digits, says]) =>
    `<figure><svg viewBox="0 0 96 49" role="img" aria-label="${says}"><rect width="96" height="49" fill="#101214"/>
      <text x="48" y="34" text-anchor="middle" font-family="Consolas, monospace" font-size="34" font-weight="700" letter-spacing="4" fill="#f4f8ff">${digits}</text>
      <text x="${word === 'HOLE' ? 25 : 71}" y="45" text-anchor="middle" font-family="system-ui, sans-serif" font-size="9" font-weight="700" fill="#ffd97a">${word}</text></svg>${says}</figure>`).join('')}</div>
  <p><b>My pick:</b> A if the desk screen passes the film test in full sun, otherwise B. Skip C for now. Besides the set-up cost, an LCD needs outside light,
    so it can't hide behind the dark dial: you would always see a clear window.</p>
  <p>The drafted ring board is for A. Still to prove for A: that its ribbon can fold back and reach the board's pads. For B: that light doesn't leak from one part of a digit to the next.</p>

  <h2 id="s-material">Resin or nylon</h2>
  <p><b>Resin for the test case, black MJF nylon for the one you wear.</b></p>
  ${table(['', 'Resin (SLA)', 'Nylon (MJF)'], [
    ['Good for', 'Checking the fit: smooth, with fine detail', 'Daily wear: it bends a little instead of cracking'],
    ['Weak spot', 'Can crack at the thin back, screw holes and strap bars if dropped', 'Slightly grainy, and can soak up sweat unless sealed'],
    ['GPS', 'Passes through', 'Passes through'],
    [`Price at ${link('https://jlc3dp.com/', 'JLC3DP')}`, 'From $0.30 a part', `From $1.00 a part. ${link('https://jlc3dp.com/blog/drastic-material-price-cuts-and-adjusted-post-processing-service-fees', '$0.275 a gram')} for MJF`],
    ['Whole Tonneau set (6 pieces, about 9 g)', 'About $2 to $10, my estimate', 'About $6 to $15, my estimate'],
  ])}
  <p>Shipping, tax, dyeing and sanding are extra, and shipping may cost more than the parts. Upload the files to see the real price.</p>
  <p><b>What G-Shock uses:</b> mostly molded plastic. Casio calls it resin, and some models add carbon fiber. The outer bumper is often soft urethane.
    It is not the brittle resin used in 3D printing: nylon is the closer match. A G-Shock is also tough because its insides are cushioned, which a 10 mm watch has little room for.</p>
  <p>Neither is waterproof as printed. The o-ring needs a smooth surface, so sand and seal the nylon groove with clear coat. The case back is only 1.0 mm
    thick, so check that the shop accepts it in nylon.</p>

  <h2 id="s-steel">Steel or plastic</h2>
  <p><b>No steel version of the Condor has been tested.</b> The steel in the drawings and photos is only the look so far.</p>
  ${table(['', 'All plastic', 'Plastic with a steel bezel ring', 'All steel'], [
    ['GPS', 'Safest. Signals pass through', 'Probably fine, but must be tested: the ring is 3.8 to 3.9 mm from the antenna', '<b>Biggest risk.</b> Signals could only come in through the crystal'],
    ['Strength', 'Fine for golf, but the thin back bends', 'Same, with a tougher front edge', 'Strongest'],
    ['Weight of the case', 'About 7 g', 'About 10 g', 'About 55 g'],
    ['Charging contacts', 'Easy: plastic doesn\'t carry electricity', 'Easy', 'Each one needs a plastic sleeve, or it shorts out'],
  ])}
  <p><b>My pick:</b> plastic with a steel bezel ring. It's one ring, glued into a groove in the case. Print it in resin first.</p>
  <figure style="max-width:340px;margin:0 0 16px"><img src="3d-models/cushion/ring-fit.svg?v=2" alt="The Clubhouse's 12-sided ring floating above the case, with the groove it drops into" style="width:100%;background:#fff;border-radius:6px"><figcaption><b>The Clubhouse ring, lifted off its case.</b> A notch at 6 o'clock lets it fit only one way, so its corners line up.</figcaption></figure>
  ${table(['Ring', 'Size', 'In steel', 'Used by'], [
    ['12-sided: <a href="3d-models/cushion/bezel-ring.stl" download>STL to print</a>, <a href="3d-models/cushion/bezel-ring.step" download>STEP for the machine shop</a>', '37.8 x 37.8 x 1.6 mm', 'about 2 g', 'Clubhouse'],
    ['Round: <a href="3d-models/cushion-round/bezel-ring.stl" download>STL to print</a>, <a href="3d-models/cushion-round/bezel-ring.step" download>STEP for the machine shop</a>', '37.8 x 37.8 x 1.6 mm', 'about 3 g', 'Clubhouse Sport, Ridgeline'],
  ])}
  <p>A plastic body won't look like brushed steel. Avoid paint with metal in it, because it could weaken GPS.</p>

  <h3>What about ceramic?</h3>
  <p><b>For GPS, a ceramic ring is safer than a steel one</b>, because ceramic doesn't carry electricity. Seiko Epson has a ${link('https://patents.google.com/patent/US10209679B2/en', 'patent')} for a GPS watch with a metal case and a ceramic bezel above the antenna.
    It is also very hard to scratch.</p>
  <ul>
    <li><b>It can crack</b> if you drop it or hit it. Steel only dents.</li>
    <li><b>It costs more to make.</b> It is baked, shrinks, and then needs diamond tools. I found no shop price for one ring. The Watch tab uses $200, which is my guess.</li>
    <li><b>It won't look like steel.</b> It is usually black, white or gray.</li>
    <li><b>It still needs the GPS test.</b> Ceramic can shift the antenna's tuning a little, even though signals pass through.</li>
    <li><b>The ring file is drawn for steel.</b> The thin ridge underneath may be too thin for ceramic, so ask the maker first.</li>
  </ul>
  <p><b>Steel for the Clubhouse look, ceramic if steel fails the GPS test.</b> An all-ceramic case would let GPS through too, but it costs the most and can break.</p>

  <p><b>See it:</b> the Bezel menu beside the watch has several ceramic colors. The two matte ones have raised, polished marks for the 18 holes. Those marks and the grip around the edge aren't in the 3D files yet, and they cost more to make than a plain ring. These are drawings, not quotes.</p>

  <h3>A bezel that turns</h3>
  <p>If it turned, you could put the hole you're playing at the top. That's only an idea so far: the ring in the 3D files is glued on.</p>
  ${table(['How it could work', 'Good', 'Hard part'], [
    ['<b>1. It only turns.</b> You track the hole by hand', 'No electronics, so it can\'t drain the battery or let water into the case', 'Needs a click spring and a way to stay on. That takes height, and the watch is 9.85 mm of its 10 mm limit'],
    ['<b>2. Bumps under it press a switch</b>, like a pusher', 'Each click could change the page or hole', 'Needs another hole in the case, another seal, and a change to the ring board'],
    ['<b>3. Tiny magnets in it, and a sensor inside</b>', 'No extra hole, so it stays sealed', 'Magnets can stop the Miyota. They would have to be very weak and tested. It also needs a new sensor on the ring board'],
  ])}
  <p><b>My pick:</b> finish the first watch with a fixed bezel. Then try way 1, and way 3 after that.</p>

  <h3>The data: steel and GPS</h3>
  <p><b>A dB says how much signal is lost.</b> 3 dB is half, 6 dB is three quarters. For this watch, a total loss of 3 dB or less is good, 3 to 6 is borderline, and over 6 fails.</p>
  ${table(['What was looked at', 'Result', 'How sure'], [
    [`${link('https://patents.google.com/patent/EP2410391B1/en', 'Seiko Epson patent, Figure 4')}: antenna inside a stainless steel case`, 'Lost about 1 to 3.5 dB. Their limit was 3 dB', 'I read the chart. It doesn\'t say if the points were measured or simulated'],
    [`${link('https://www.researchgate.net/publication/369341768_Design_of_Dual-Band_Antenna_for_Metal-Bezel_Smartwatches_with_Circular-Polarization_in_GPS_Band_and_Low_Wrist_Effect', 'Study')}: stainless steel watch case, on a fake hand`, '57 to 66% efficient', 'From a search summary, not checked'],
    [`${link('https://www.researchgate.net/publication/309073844_Metal-frame_GPS_antenna_for_smartwatch_applications', 'Study')}: the metal frame is the GPS antenna`, '41 to 47% efficient', 'From a search summary, not checked'],
  ])}
  <p><b>Epson's rule:</b> the steel wall should be at least as far from the antenna as the antenna is deep below the top of the case.</p>
  ${table(['', 'Distance to the wall', 'Depth', 'Distance ÷ depth'], [
    ['Epson\'s own design', '5 mm', '2.5 mm', '2.0'],
    ['Epson\'s minimum, which loses 3 dB', '', '', '1.0'],
    ['<b>Condor, if the whole case were steel</b>', 'about 1.7 mm', 'about 4.8 mm', '<b>about 0.35</b>'],
  ])}
  <p>That is below the bottom of Epson's chart, so an all-steel Condor would probably lose <b>more than 3.5 dB</b>, before counting the Miyota and battery. It is a warning, not a measurement: Epson used a bigger, different kind of antenna.
    <b>So all steel is ruled out for the first watch.</b> With plastic walls this problem mostly goes away, but the ring still needs its own test: test E in the <a href="https://github.com/Camden21/condor-watch/tree/main/watch-code/antenna-test" target="_blank" rel="noopener">antenna test</a>.</p>
  <p><b>The back is a weak spot.</b> By a simple calculation, water pressure 1 m deep would push a 1 mm nylon back in by about 0.1 mm, and 10 m deep by about 0.8 mm, onto the battery.
    Steel would hardly move, but a steel back sits right under the GPS antenna. So plan for rain and sweat, <b>not swimming</b>, and tell the watchmaker the back is plastic before a pressure test.</p>

  <h2 id="s-depends">What waits on what</h2>
  ${table(['Don\'t order this', 'Until you have'], [
    ['Watch screen', 'The film test result in full sun'],
    ['Ring board', 'The screen choice, a working desk build and a design check'],
    ['Dial', 'The film test (how dark), the screen choice (where the window goes) and a test case that fits'],
    ['Charging holes in the case back', 'The magnetic cable, to measure its pins'],
    ['Final case', 'The real board, battery and movement fitted in a resin case, and GPS working inside it'],
    ['Hands', 'The Miyota. Buy them by its hole sizes'],
    ['Crystal, crown, screws, strap', 'Nothing. These sizes are set. The same goes for a resin test case'],
  ])}

  <h2 id="s-upload">What to upload for 3D printing</h2>
  <p>The sizes are inside the files. An STL holds the numbers but not the unit, so if the site asks, choose <b>millimeters</b>.
    A STEP file holds the unit too. After uploading, check the size the site shows against this table. It should match to about 0.1 mm. If it is 25 times off, the unit is wrong.</p>
  ${table(['Barrel Green file', 'How many', 'Size it should show'], [
    ['case-body', '37.5 x 46.0 x 8.3 mm'], ['test-case-back', '37.5 x 37.8 x 2.8 mm'], ['test-bezel-ring', '37.4 x 37.7 x 2.4 mm'],
    ['pusher-pair', '8.6 x 11.8 x 3.2 mm'], ['movement-holder', '32.6 x 31.8 x 2.6 mm'], ['battery-spacer', '32.6 x 32.6 x 2.1 mm'], ['board-dummy', '30.8 x 30.8 x 2.8 mm'],
  ].map(([name, size]) => [`<a href="3d-models/barrel/${name}.stl" download>${name}.stl</a>`, '1', size]))}
  ${table(['Breakwater file (SB Special and the other round ones)', 'How many', 'Size it should show'], [
    ['case-body', '39.0 x 46.8 x 8.3 mm'], ['test-case-back', '39.0 x 46.4 x 2.8 mm'], ['test-bezel-ring', '38.2 x 38.2 x 2.4 mm'], ['pusher-pair', '8.0 x 11.8 x 3.2 mm'],
  ].map(([name, size]) => [`<a href="3d-models/breakwater/${name}.stl" download>${name}.stl</a>`, '1', size]))}
  <p>The movement holder, battery spacer and board dummy are the same for every case, so you only need one set.</p>
  <p>JLC3DP refuses resin parts under 2 mm thick. So the test back has a block the size of the battery on it, and the test bezel has a bar across the middle. Snip the bar off at both ends. Neither is for the final watch.</p>
  <p>The pusher pair is both pushers on a thin bar, because the shop's smallest part is 10 mm long. Snip the bar off and sand the ends.
    The board dummy stands in for the ring board, with blocks where its bigger parts go, so you can test the fit before paying for the real one.</p>
  ${table(['Tonneau file', 'How many', 'Size it should show'], [
    ['<a href="3d-models/tonneau/case-body.stl" download>case-body.stl</a>', '1', '39.0 x 46.0 x 8.9 mm'],
    ['<a href="3d-models/tonneau/case-back.stl" download>case-back.stl</a>', '1', '39.0 x 45.5 x 1.0 mm'],
    ['<a href="3d-models/tonneau/pusher.stl" download>pusher.stl</a>', '2', '9.1 x 7.1 x 3.2 mm'],
    ['<a href="3d-models/tonneau/movement-holder.stl" download>movement-holder.stl</a>', '1', '32.6 x 31.7 x 2.5 mm'],
    ['<a href="3d-models/tonneau/battery-spacer.stl" download>battery-spacer.stl</a>', '1', '32.6 x 32.6 x 2.1 mm'],
  ])}
  <p><b>Settings at JLC3DP:</b> SLA, 9600 resin (white, the cheapest), general sanding or none, no threads, no inserts. You cut the four M1.6 screw threads yourself with the tap.
    The shop may warn about thin walls: the case back is 1.0 mm, thinner still in the o-ring groove. That is fine for a test print.
    Don't print <code>dial.stl</code> (cut one from film) or <code>crown.stl</code> (buy one; its thread is too fine to print).</p>
  <p><b>Do you need to measure the Miyota first?</b> No. Miyota publishes a drawing, and the files now use it: the stem sits 1.1 mm
    below the dial and the dial's hole is 1.70 mm. Still, fit the real one in the resin case before paying for a final case.</p>

  <h2 id="s-dial">The Tonneau dial files</h2>
  <p><a href="${DIAL}tonneau-dial-1-artwork.svg" download>Artwork</a> · <a href="${DIAL}tonneau-dial-2-backing.svg" download>Black backing</a> ·
    <a href="${DIAL}tonneau-dial.pdf" target="_blank">Both as a PDF</a> · <a href="${DIAL}ORDER-NOTES.txt" target="_blank">Notes for the printer</a> ·
    <a href="${DIAL}film-test.pdf" target="_blank">Film test page</a></p>
  <p>They are at real size. The lines are a little thicker than in the simulator, because the printer can't go below 0.25 mm. The faint
    golf-ball dimples and soft shading are left out for the same reason. You can send them for a quote now, but wait to order.</p>

  <h2 id="s-board">Ordering the ring board</h2>
  <p><b>Yes, you order one custom board with everything built in.</b> The main module, GPS, motion sensor, charger, memory, power regulator, clock crystal, antenna and
    pusher switches arrive already soldered on. You solder on the battery, vibration motor and charging wires, and connect the screen.</p>
  <p><b>Where it stands:</b> I have drawn the circuit and laid out the whole board. Every wire is connected, and it passes the design program's checks.
    It has not been built, and no engineer has looked at it yet. <b>Have it checked before you pay for boards.</b>
    A free PCBSignoff review was submitted on December 23, and its report hasn't come back yet.</p>
  <p><img src="ring-board/condor-ring-board.png" alt="The drafted ring board seen from the dial side, with its chips around the hole for the movement" style="max-width:min(100%,420px);height:auto"></p>
  <p><a href="ring-board/condor-ring-circuit.pdf" target="_blank">Circuit diagram</a> · <a href="ring-board/factory/condor-ring-gerbers-DRAFT.zip" download>Gerber file</a> ·
    <a href="ring-board/factory/condor-ring-parts-DRAFT.csv" download>Parts list (BOM)</a> · <a href="ring-board/factory/condor-ring-positions-DRAFT.csv" download>Part positions (CPL)</a> ·
    ${link(SPEC, 'What was checked, and what to review')}</p>
  ${table(['What is left', 'Who', 'Cost'], [
    ['<b>1. Check the design</b>, above all the two antennas and charging', `${link('https://pcbsignoff.com/', 'PCBSignoff')}, or ${link('https://salitronic.com/services/design-review.html', 'Salitronic')} for a deeper look. Ask first if they check antennas`,
      'Free review submitted. Paid checks are optional: $249 for the full board ($99 for the circuit only), or $800 to $1,500'],
    ['<b>2. Make 5 boards</b>, 2 of them with the chips on', `${link('https://jlcpcb.com', 'JLCPCB')}`, 'About $172 to $224 with shipping, my estimate. See below'],
    [`<b>Only if the check finds big layout problems:</b> pay for a new layout`, `${link('https://design.jlcpcb.com/', 'JLCPCB\'s layout service')}`, 'Quoted at $170'],
  ])}
  <p><b>What 2 finished boards cost: about $172 to $224</b>, my estimate, made of:</p>
  ${table(['Item', 'Cost', 'Pay again for more watches?'], [
    ['5 bare boards', '$25.20, from JLCPCB\'s quote page', 'Every order'],
    [`Putting the chips on 2 of them (${link('https://jlcpcb.com/help/article/pcb-assembly-price', 'JLCPCB\'s fees')})`, 'About $77. Nearly all of it is set-up, so 5 boards cost about the same', 'Every order'],
    ['Shipping', 'About $26', 'Every order'],
    ['Chips', '$22 to $48 for each watch', 'Every watch'],
  ])}
  <p>Budget for a second round of boards too: a first try often has a mistake. Without a check, each failed try costs about this much again.</p>  <h3>What to choose on JLCPCB's quote page</h3>
  ${table(['Option', 'Choose'], [
    ['Gerber file', 'Upload the zip above'], ['Layers', '4'], ['Size', '30.8 x 30.8 mm'], ['Quantity', '5'], ['Surface finish', 'ENIG (gold)'], ['Thickness', '<b>0.8 mm</b>. Thinner adds a $25 fee'],
    ['Min via hole size', '0.3mm/(0.4/0.45mm). The board\'s holes are 0.2 mm in 0.45 mm rings, which JLCPCB lists as free'], ['4-Wire Kelvin Test', 'No'],
    ['PCB Assembly', 'On. Standard, top side, 2 boards. Then upload the parts list and positions'], ['Everything else', 'Leave as it is'],
  ])}
  <p>A price of a few dollars is for bare boards with no chips. <b>Two chips are the hold-up:</b> the GPS module was sold out at JLCPCB's parts shop on December 23, and the main module is not listed.
    ${watch('gnss', 'DigiKey')} sells both, so ask JLCPCB to order them in.</p>
  <h3>Other companies</h3>
  ${table(['Company', 'Smallest order', 'Price I found'], [
    [`${link('https://www.pcbway.com/pcb-assembly.html', 'PCBWay')}`, '1 to 20 boards', '$88 to put the chips on 2, with boards and parts extra'],
    [`${link('https://www.nextpcb.com/offers', 'NextPCB')}`, '1 to 10 boards', 'Up to $200 off assembly, but their bare boards cost more: $113 to $140 at 0.6 mm'],
    [`${link('https://www.seeedstudio.com/pcb-assembly.html', 'Seeed Fusion')}`, '1 board', 'No current price found. Older articles say $25 set-up'],
    [`${link('https://www.pcbpower.us/pcb-assembly', 'PCB Power')} (US)`, '1 board', 'By quote only'],
    [`${link('https://www.pcbmay.com/low-volume-pcb-assembly', 'PCBMay')}`, '1 board', 'By quote only'],
  ])}
  <h2 id="s-software">Getting the software onto the board</h2>
  <p>The main module comes blank, so the first load needs a small programmer.</p>
  <ol>
    <li><b>The pads are not something you buy.</b> They are bare gold spots on the ring board, used only for this first load. They have nothing to do with the GPS or motion sensor, which are already wired up on the board.</li>
    <li><b>First time:</b> hold or solder thin wires from the programmer to the pads, plug it into your computer and load the starter program. The free
      ${link('https://github.com/adafruit/Adafruit_nRF52_Bootloader', 'Adafruit nRF52 bootloader')} supports this chip.</li>
    <li><b>After that:</b> load new software and courses through the charging cable, or without a cable over Bluetooth. That is the main job of Bluetooth here: courses, updates, settings and saved rounds. Nothing you use while playing needs a phone.</li>
  </ol>

  <h2 id="s-charging">Charging</h2>
  <p>There is no USB port in the watch. A port is too tall, and it lets water in. Instead, a magnetic cable snaps onto <b>four contacts</b> on the case back and
    plugs into any USB charger or computer. Two contacts carry power and two carry data. The charger chip is on the ring board.</p>
  ${chargingPictures()}
  <p><b>Does the back have to be metal?</b> No, and plastic is better. The contacts must not touch each other through the back. Only the contacts are gold plated metal.</p>
  <p><b>It is not wireless.</b> It snaps on like MagSafe, but metal has to touch metal. An iPhone MagSafe charger won't charge it. Wireless charging needs a coil and a shield under the battery, which adds thickness this watch doesn't have.</p>
  <p><b>What isn't done:</b> the case files have no holes for the contacts yet. There is room for them, but the holes must match the real cable, so buy and measure it first. The steel pieces must also fit without weakening the back or bothering the Miyota.</p>
  <p><b>The cable:</b> ${watch('charging', 'Adafruit 5412')}, $4.95, sold out when I checked. ${link('https://www.digikey.com/en/products/detail/adafruit-industries-llc/5412/24639132', 'DigiKey')} lists it too.
    The watch side needs two small pieces of steel for its magnets to grab. Keep strong magnets out of the watch itself, because they can stop a quartz movement.</p>
  <p><b>The desk version does not use it.</b> The XIAO has its own USB-C port, and its built-in charger charges the battery. Any normal USB-C data cable works.</p>

  <h2 id="s-courses">How many golf courses fit</h2>
  <p>There are ${courseList.length.toLocaleString()} courses to choose from. The board has an 8 MB memory chip, which holds <b>several thousand courses</b> once they are packed small, with room
    left for your rounds and settings. The watch software packs each course from about 18 KB to under 1 KB. It keeps the tees, greens, pars and the line of each hole, and leaves out
    bunkers, water and green outlines. The desk board has no such chip in use, so it carries about 300 courses for now. See the courses on the
    <a href="#courses">Courses tab</a>.</p>

  <h2 id="s-sizes">Sizing problems I found</h2>
  <p>I checked the layout against the makers' drawings. Some of my earlier numbers were wrong.</p>
  ${table(['Problem', 'Status'], [
    ['<b>The 0.42 inch screen does not fit.</b> Its glass is 12 x 11 mm, and there is only about 9.6 x 4.9 mm at 6.', 'Solved for the case: it now fits a 0.32 inch screen or LED digits. <b>You still choose which.</b> The simulator shows the old position and size.'],
    ['The movement was drawn turned 90 degrees. It is 18.2 mm from 12 to 6, not 15.3.', 'Fixed. The board sketch, movement holder and drawings are redone.'],
    ['<b>Nothing could feel a press of the crown.</b> It is joined only to the Miyota.', 'Fixed. The bottom pusher changes the pages, and the crown only sets the time.'],
    ['<b>Water could get in</b> around the crown and both pushers.', 'Redesigned with a sealed crown and tube, and a rubber ring on each pusher. Untested: it still needs a pressure test.'],
    ['<b>The battery had no room to swell.</b>', 'The space now takes a 1.8 mm battery with 0.5 mm of soft foam above it.'],
    ['The crown hole was 0.5 mm too low.', 'Fixed, from Miyota\'s drawing.'],
    ['The dial\'s center hole was 2.0 mm. Miyota asks for 1.70 mm.', 'Fixed.'],
    ['The hands in the parts list were for a bigger movement.', 'Fixed. The new set has the right holes and lengths. Its weight is not listed, so ask.'],
    ['The ring board sketch was missing a power regulator, a crystal and the programming pads.', 'Fixed. All three are on the drafted board.'],
  ])}`;

// Steps that are finished, ticked for everyone. Desk parts are ticked by RECEIVED in parts.js.
const FINISHED = ['d-blink', 'd-screen', 'd-buttons', 'f-order', 'f-tools'];

function setUpSteps() {
  const box = document.getElementById('steps');
  const done = savedTicks('watchSteps', [...Object.keys(RECEIVED).map((id) => `o-part-${id}`), ...FINISHED]);
  const boxes = (steps) => steps.filter((s) => typeof s !== 'string');
  const sums = (steps) => `${boxes(steps).filter(([id]) => done[id]).length} of ${boxes(steps).length}`;
  const allDone = (steps) => boxes(steps).every(([id]) => done[id]);
  const next = PHASES.find((p) => !allDone(p[3]));
  const step = (item) => (typeof item === 'string' ? `<h3 class="shop">${item}</h3>` : stepBox(item));
  const stepBox = ([id, title, text, needs]) => `<label class="step${done[id] ? ' done' : ''}" id="k-${id}">
    <input type="checkbox" data-step="${id}" ${done[id] ? 'checked' : ''}>
    <span><b>${title}</b>${text ? `<p>${text}</p>` : ''}${needs ? `<span class="needs">Needs first: ${needs}</span>` : ''}</span></label>`;
  const jumps = [['s-reuse', 'What carries over'], ['s-screens', 'Screen choices'], ['s-material', 'Resin or nylon'], ['s-steel', 'Steel or plastic'], ['s-depends', 'What waits on what'], ['s-upload', '3D print uploads'],
    ['s-dial', 'Dial files'], ['s-board', 'Ordering the ring board'], ['s-software', 'Loading the software'], ['s-charging', 'Charging'], ['s-courses', 'Golf courses'], ['s-sizes', 'Sizing problems']];
  box.innerHTML = `<h2>Build steps</h2>
    <p>From the first order to a finished watch. Press a part to open or close it.</p>
    <div class="stepMenu" id="stepsMenu"></div>
    <p><b>Putting the desk version together?</b> The <a href="#lesson">Build lesson</a> shows every wire.</p>
    <p class="warning"><b>Hold off on the watch screen, dial, ring board and final case:</b> the film test in full sun has to choose the screen first.</p>
    <div class="jump">${jumps.map(([id, name]) => `<a href="#${id}">${name}</a>`).join('')}</div>
    ${PHASES.map((p) => { const [id, title, intro, steps] = p; return foldStep({ id: `p-${id}`, mark: parseInt(title, 10), title: title.replace(/^\d+\. /, ''), side: sums(steps),
      done: allDone(steps), open: p === next, body: (intro ? `<p>${intro}</p>` : '') + steps.map(step).join('') }); }).join('')}
    ${STEP_NOTES}`;
  // Parts that are already here would fill the menu, so it lists only the ones still to buy.
  const redraw = setUpStepMenu(document.getElementById('stepsMenu'), () => PHASES.flatMap(([, group, , steps]) => boxes(steps)
    .filter(([id]) => !RECEIVED[id.replace('o-part-', '')]).map(([id, title]) => ({ id: `k-${id}`, title: title.replace(/ <span class="cost">.*/, ''), done: done[id], group }))));
  box.addEventListener('change', (e) => {
    const id = e.target.dataset.step;
    if (!id) return;
    done[id] = e.target.checked;
    e.target.closest('.step').classList.toggle('done', e.target.checked);
    saveTicks('watchSteps', done);
    const fold = e.target.closest('.fold'), steps = PHASES.find(([p]) => fold.querySelector(`#p-${p}`))[3];
    markFold(fold, allDone(steps));
    fold.querySelector('small').textContent = sums(steps);
    redraw();
  });
}
