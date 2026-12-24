// steps.js - the "Build steps" tab. Edit the text here. Each step is
// [id, title, what to do, what has to be finished first]. The browser remembers
// ticked boxes by id, so keep an id when you reword its step.

const DIAL = 'dial-artwork/';
const PHASES = [
  ['order1', '1. Order the desk parts', 'All of this is safe to buy today. Nothing here depends on the screen or the case.', [
    ['o-boards', 'Seeed: XIAO nRF52840 Sense x 2', 'It must say Sense. The plain one has no motion sensor.'],
    ['o-gps', 'DigiKey: MIA-M10Q Click board', 'Check on its page whether it needs a separate antenna, and add one if so.'],
    ['o-screen', 'BuyDisplay: 0.42 inch I2C screen x 3', 'For writing the code and testing the hidden window.'],
    ['o-amazon', 'Amazon: one cart', 'Breadboard and wires, buttons, transistor kit, vibration motor, transparency film, thin wire, Kapton tape, solder, multimeter, USB-C charger. Skip what you own.'],
    ['o-miyota', 'eBay: Miyota 2035 x 2, and practice hands', 'Hands must say Miyota 2035, or list 1.20, 0.70 and 0.17 mm holes.'],
    ['o-iron', 'PINE64: Pinecil soldering iron', 'Skip it if you own a temperature-controlled one.'],
    ['o-battery', 'PowerStream or DNK: thin battery x 2', 'No bigger than 2 x 18 x 24 mm, with a protection circuit built in. Often made to order, so ask now.'],
  ]],
  ['desk', '2. Build it on the desk', 'I write the software during this step. There is none yet: the simulator only shows how it should behave.', [
    ['d-blink', 'Plug in the XIAO by USB and load a test program', 'Uses the free Arduino app. This proves the board and cable work.', 'XIAO'],
    ['d-screen', 'Wire up the screen, then the GPS', 'One at a time, testing after each. Get a GPS fix outdoors.', 'XIAO, screen, GPS board'],
    ['d-golf', 'Load the golf software and a course', 'Walk a hole and compare the yards with a range finder.', 'Screen and GPS working'],
    ['d-buttons', 'Add the buttons, buzzer and motion sensor', 'Tune how hard a swing must be to count as a shot.', 'Golf software'],
    ['d-battery', 'Run on the battery and time it', 'It has to last a full round. Check + and - with the meter before connecting it.', 'Battery, multimeter'],
    ['d-film', `Print the <a href="${DIAL}film-test.pdf" target="_blank">film test page</a> and lay it over the lit screen`, 'Print at 100%. Try it indoors and in full sun. Write down the darkest band you can still read.', 'Screen, film'],
    ['d-hands', 'Practice fitting hands on the spare Miyota', '', 'Miyota, practice hands'],
  ]],
  ['decide', '3. Choose the watch\'s screen', 'Almost everything after this waits on it. The desk screen can\'t go in the watch as planned: see "Sizing problems" below.', [
    ['c-screen', 'Pick one: LED digits on the board, or a smaller screen', 'My pick is a row of tiny LEDs on the ring board, forming three digits. They are thin, fit the space and can be much brighter in sun. The catch: numbers only, no words. Decide after the film test.', 'Film test in full sun'],
    ['c-update', 'Have me update the board, dial window and 3D files to match', '', 'Screen chosen'],
  ]],
  ['fit', '4. Print a cheap test case', 'Resin, not steel. This checks the size on your wrist and how the parts go together.', [
    ['f-order', 'JLC3DP: upload the 3D files', 'See "What to upload" below. You can do this earlier if you only want to see the size and shape.', 'Screen chosen, 3D files updated'],
    ['f-small', 'Order the crystal, ready-made crown, M1.6 screws and tap, E-clips and o-ring', 'Crystal: 32.0 x 1.0 mm, flat. Crown: 0.9 mm thread (tap 10).'],
    ['f-fit', 'Put the movement, battery, crown and crystal in the test case', 'Measure anything that rubs and tell me. I correct the files, and you print again.', 'Test case, Miyota, battery'],
  ]],
  ['custom', '5. Order the custom parts', '', [
    ['b-kicad', 'Finish the ring board design', 'What exists is a layout sketch, not a circuit. It needs a full KiCad design, checked by someone experienced before you pay for it.', 'Desk build works, screen chosen, test case fits'],
    ['b-order', 'JLCPCB: order 5 ring boards with the chips placed', 'Upload the Gerber, parts list and position files that KiCad makes.', 'Finished design'],
    ['b-probe', 'Order the programmer', 'A Raspberry Pi Debug Probe, or a J-Link EDU Mini.'],
    ['b-dial', 'LCSC: send the dial files and ask the questions in the notes', 'Order a proof before the final one.', 'Film test, screen chosen, test case fits'],
    ['b-hands', 'Buy the final hands and strap', 'Light aluminum hands, up to 13.6 mm long. The Tonneau and round cases take a 20 mm strap; the cushion and square take 22 mm.', 'Test case fits'],
  ]],
  ['load', '6. Load the software onto the ring board', 'See "Getting the software onto the board" below.', [
    ['l-test', 'Test a bare board on the desk first', 'Check for shorts, then power it at 3.3 V.', 'Ring boards'],
    ['l-first', 'Load the starter program (bootloader) with the programmer', 'Only once per board.', 'Programmer, ring board'],
    ['l-app', 'Load the golf software and your courses', '', 'Bootloader loaded'],
    ['l-gps', 'Get a GPS fix with the board inside the test case', 'The antenna is tiny. If this fails, it is the time to change it.', 'Software loaded, test case'],
  ]],
  ['final', '7. Final case and assembly', '', [
    ['z-case', 'Order the final case', 'Resin or nylon is the safe choice for GPS. Pay for steel only after GPS works inside a metal test case.', 'GPS works in the test case'],
    ['z-build', 'Assemble it', 'Glue in the crystal. Fix the dial to the movement with thin dial dots and fit the hands. Lower the ring board around the movement, connect the screen and battery, then close the back.', 'Everything above'],
    ['z-seal', 'Watchmaker: charging holes and pressure test', 'Until it passes a pressure test, treat it as not waterproof.', 'Assembled watch'],
  ]],
];

const table = (head, rows) => `<div class="tableWrap"><table><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
  <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

const STEP_NOTES = `
  <h2 id="s-reuse">What carries over from the desk to the watch</h2>
  ${table(['Part', 'Goes in the watch?'], [
    ['Miyota 2035', '<b>Yes.</b> The good one. Keep the other for practice.'],
    ['Thin battery', '<b>Yes</b>, if it is 2 x 18 x 24 mm or smaller.'],
    ['Vibration motor', '<b>Yes</b>, if it is 5 mm across and 2 mm thick or less.'],
    ['Software and golf courses', '<b>Mostly.</b> Same main chip, GPS and motion sensor. The pin numbers change, and so does the screen code if the screen does.'],
    ['Tools, film, tape, wire', 'Used again for the watch.'],
    ['0.42 inch screen', '<b>No.</b> Too tall for the space.'],
    ['XIAO, GPS board, breadboard, buttons', '<b>No.</b> The ring board replaces them. Keep them for testing new software.'],
  ])}

  <h2 id="s-depends">What waits on what</h2>
  ${table(['Don\'t order this', 'Until you have'], [
    ['Watch screen', 'The film test result in full sun'],
    ['Ring board', 'The screen choice, a working desk build and measured battery life'],
    ['Dial', 'The film test (how dark), the screen choice (where the window goes) and a test case that fits'],
    ['Final case', 'The real board, battery and movement fitted in a resin case, and GPS working inside it'],
    ['Hands', 'The Miyota. Buy them by its hole sizes'],
    ['Crystal, crown, screws, strap', 'Nothing. These sizes are set'],
  ])}

  <h2 id="s-upload">What to upload for 3D printing</h2>
  <p>The sizes are inside the files. An STL holds the numbers but not the unit, so if the site asks, choose <b>millimeters</b>.
    A STEP file holds the unit too. After uploading, check the size the site shows against this table. If it is 25 times off, the unit is wrong.</p>
  ${table(['Tonneau file', 'How many', 'Size it should show'], [
    ['<a href="3d-models/tonneau/case-body.stl" download>case-body.stl</a>', '1', '39.8 x 49.1 x 8.9 mm'],
    ['<a href="3d-models/tonneau/case-back.stl" download>case-back.stl</a>', '1', '39.8 x 48.4 x 1.0 mm'],
    ['<a href="3d-models/tonneau/pusher.stl" download>pusher.stl</a>', '2', '9.5 x 7.2 x 3.2 mm'],
    ['<a href="3d-models/tonneau/movement-holder.stl" download>movement-holder.stl</a>', '1', '32.6 x 31.8 x 2.6 mm'],
    ['<a href="3d-models/tonneau/battery-spacer.stl" download>battery-spacer.stl</a>', '1', '32.6 x 32.6 x 2.3 mm'],
  ])}
  <p><b>Settings:</b> SLA resin (black), no threads. You cut the four M1.6 screw threads yourself with the tap.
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

  <h2 id="s-software">Getting the software onto the board</h2>
  <p>The main chip comes from the factory blank. It has no USB starter program yet, so the first load needs a small programmer.</p>
  <ol>
    <li><b>In the design:</b> the ring board needs four bare pads called SWDIO, SWCLK, 3.3 V and GND. They are not in the sketch yet, and they must be there before you order.</li>
    <li><b>First time:</b> hold or solder four thin wires from the programmer to those pads, plug it into your computer and load the starter program. The free
      <a href="https://github.com/adafruit/Adafruit_nRF52_Bootloader" target="_blank" rel="noopener">Adafruit nRF52 bootloader</a> suits this chip. Its instructions are written for a J-Link, the safest choice.</li>
    <li><b>After that:</b> load new software over USB, like the XIAO. That needs a charging connector with <b>four</b> pins (power, ground and two for data). With only two pins it can charge but not talk.</li>
    <li><b>Courses:</b> the course files are 10 to 30 KB each, so many fit in the chip's 1 MB. They can be built into the software, or copied over the same cable.</li>
  </ol>
  <p>Bluetooth updates are possible too, but they need a second antenna on an already crowded board. I would start with the four pins.</p>

  <h2 id="s-sizes">Sizing problems I found</h2>
  <p>I checked the layout against the makers' drawings. Some of my earlier numbers were wrong.</p>
  ${table(['Problem', 'Status'], [
    ['<b>The 0.42 inch screen does not fit.</b> Its glass is 12 x 11 mm. At 6 there is only about 9.6 x 4.9 mm between the movement and the dial\'s edge. Its maker also lists it as not readable in sunlight.', '<b>Open.</b> Choose a different screen in phase 3. The simulator still shows the old position and size.'],
    ['The movement was drawn turned 90 degrees. It is 18.2 mm from 12 to 6, not 15.3.', 'Fixed. The board sketch, movement holder and drawings are redone.'],
    ['The crown hole was 0.5 mm too low.', 'Fixed, from Miyota\'s drawing.'],
    ['The dial\'s center hole was 2.0 mm. Miyota asks for 1.70 mm.', 'Fixed.'],
    ['The hands in the parts list are for a bigger movement, and may be too heavy for this one.', 'Buy light 2035 hands instead. The list now has the hole sizes.'],
    ['The ring board sketch is missing a power regulator, the chip\'s crystal and the programming pads.', '<b>Open.</b> Part of the KiCad design.'],
  ])}`;

(function setUpSteps() {
  const box = document.getElementById('steps');
  let done = {};
  try { done = JSON.parse(localStorage.getItem('watchSteps')) || {}; } catch (e) { /* nothing saved yet */ }
  const step = ([id, title, text, needs]) => `<label class="step${done[id] ? ' done' : ''}">
    <input type="checkbox" data-step="${id}" ${done[id] ? 'checked' : ''}>
    <span><b>${title}</b>${text ? `<p>${text}</p>` : ''}${needs ? `<span class="needs">Needs first: ${needs}</span>` : ''}</span></label>`;
  const jumps = [['s-reuse', 'What carries over'], ['s-depends', 'What waits on what'], ['s-upload', '3D print uploads'],
    ['s-dial', 'Dial files'], ['s-software', 'Loading the software'], ['s-sizes', 'Sizing problems']];
  box.innerHTML = `<h2>Build steps</h2>
    <p>From the first order to a finished Tonneau. Your ticks are saved in this browser only.</p>
    <p class="warning"><b>Order the desk parts now. Hold off on the dial, ring board and final case:</b> the watch's screen has to be chosen first.</p>
    <div class="jump">${jumps.map(([id, name]) => `<a href="#${id}">${name}</a>`).join('')}</div>
    ${PHASES.map(([id, title, intro, steps]) => `<h2 id="p-${id}">${title}</h2>${intro ? `<p>${intro}</p>` : ''}${steps.map(step).join('')}`).join('')}
    ${STEP_NOTES}`;
  box.addEventListener('change', (e) => {
    const id = e.target.dataset.step;
    if (!id) return;
    done[id] = e.target.checked;
    e.target.closest('.step').classList.toggle('done', e.target.checked);
    try { localStorage.setItem('watchSteps', JSON.stringify(done)); } catch (err) { /* not available */ }
  });

  // The address remembers the tab: index.html#steps opens this one.
  const show = (steps) => {
    document.body.classList.toggle('showSteps', steps);
    for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', (b.dataset.tab === 'steps') === steps);
  };
  const follow = () => {
    const id = location.hash.slice(1), target = id && document.getElementById(id);
    const steps = !!target && box.contains(target);
    show(steps);
    if (target) (steps && target !== box ? target : document.body).scrollIntoView();
    if (target && !steps) target.scrollIntoView();
  };
  for (const b of document.querySelectorAll('[data-tab]')) {
    b.addEventListener('click', () => {
      history.replaceState(null, '', b.dataset.tab === 'steps' ? '#steps' : location.pathname + location.search);
      show(b.dataset.tab === 'steps');
      window.scrollTo(0, 0);
    });
  }
  window.addEventListener('hashchange', follow);
  follow();
})();