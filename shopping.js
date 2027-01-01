// shopping.js - the "Shopping" tab: what has been bought so far and what is left, for each part of the project.
// The desk and watch parts come from parts.js. To update this page:
//   a desk part arrived:            add it to RECEIVED in parts.js
//   anything else arrived or paid:  change its state in TEST_PARTS below
//   a watch part was bought:        add its id to WATCH_BOUGHT, and the real thing to TEST_PARTS or WATCH_DONE

const SHOP_UPDATED = 'January 1, 2027';

// state: 'here' (arrived), 'coming' (ordered), 'sent' (asked for, not paid yet), or 'left'.
const AMAZON_DAY = 'Ordered January 1, 2027. ';
const TEST_PARTS = [
  { name: 'Resin test prints for Green Finder and SB Special, 10 parts', shop: 'JLC3DP', url: 'https://jlc3dp.com/', price: 10.59, state: 'coming',
    note: 'Approved and paid January 1, 2027. $10.59 is the total, shipping included. Listed build time 144 hours (6 days), then shipping. White resin, one of each. <b>Green Finder:</b> case body, test bezel ring, test case back. <b>SB Special:</b> case body, test bezel ring, test case back. <b>Used in both:</b> pusher pair, movement holder, battery spacer, stand-in ring board.' },
  { name: 'Black rubber strap, 18 mm', shop: 'Amazon', url: 'https://www.amazon.com/dp/B085SXXW45', price: 25.99, state: 'coming', note: AMAZON_DAY + 'Due about January 12. It can go on the finished watch too.' },
  { name: 'Small screw kit, M1 to M2', shop: 'Amazon', url: 'https://www.amazon.com/dp/B0B34Q5VQB', price: 13.99, state: 'coming', note: AMAZON_DAY + 'Due about January 14 to 21. Has enough for the finished watch.' },
  { name: 'Clip kit, 1.2 to 10 mm', shop: 'Amazon', url: 'https://www.amazon.com/dp/B0C2HP1YS7', price: 9.99, state: 'coming', note: AMAZON_DAY + 'Due about January 5. Two 1.2 mm clips hold the pushers in.' },
  { name: 'Tap set with handle', shop: 'Amazon', url: 'https://www.amazon.com/dp/B09YLFP27R', price: 15.99, state: 'coming', note: AMAZON_DAY + 'Due about January 7. The M1.6 one cuts the threads for the back screws.' },
  { name: 'Hand drill set, 0.5 to 2.5 mm', shop: 'Amazon', url: AMAZON + 'pin+vise+hand+drill+26+pcs+0.5mm-2.5mm', price: 6.59, state: 'coming', note: AMAZON_DAY + 'Due about January 5. Cleans up the printed holes.' },
  { name: 'Small flush cutters', shop: 'Amazon', url: AMAZON + 'small+flush+cutters+electronics', price: 7, est: true, state: 'left', optional: true, note: 'Only if you don\'t own a pair. Used for the pocket version too.' },
  { name: 'Digital calipers', shop: 'Amazon', url: AMAZON + 'digital+calipers+6+inch+mm', price: 15, est: true, state: 'left', optional: true, note: 'Only if you don\'t own a pair. They measure the pocket parts, and how well the test case fits.' },
];

const POCKET_PARTS = [
  { name: 'Printed case, black nylon, 2 parts', shop: 'JLC3DP', url: '#pocket', price: 10, est: true, wait: 'The five measurements in the pocket lesson' },
  { name: 'Small slide switch', shop: 'Adafruit', url: 'https://www.adafruit.com/product/805', price: 1, est: true },
  { name: 'Perfboard, 2 x 8 cm', shop: 'Amazon', url: AMAZON + 'perfboard+2x8cm', price: 6, est: true },
  { name: 'M2 x 8 mm screws for plastic', shop: 'Amazon', url: AMAZON + 'm2x8+self+tapping+pan+head+screws', price: 7, est: true },
  { name: 'Double-sided foam tape, 1 mm', shop: 'Amazon', url: AMAZON + 'double+sided+foam+tape+1mm', price: 5, est: true },
  { name: 'Heat-shrink tube, 2 to 3 mm', shop: 'Amazon', url: AMAZON + 'heat+shrink+tube+2mm+3mm', price: 6, est: true },
].map((p) => ({ state: 'left', ...p }));

// Watch parts that are already bought, by id. The real ones are in TEST_PARTS, or the desk list.
const WATCH_BOUGHT = ['movement', 'strap', 'hardware', 'tap', 'testCase'];
// What each watch part waits for. Every part that costs something needs a line, so a new one can't be missed.
const WATCH_WAITS = [
  ['You can buy these any time', '', ['crown', 'seals', 'gasket', 'charging', 'drills', 'grease', 'toolkit']],
  ['After you choose which watch to build', 'These change with the design.', ['crystal', 'hands', 'lume', 'dots', 'tip']],
  ['After the film test in full sun', 'It chooses the screen, and the dial and circuit board follow from that.', ['display', 'dial']],
  ['After the GPS antenna test, with the screen chosen', 'The circuit board and everything that connects to it.', ['ring', 'mcu', 'memory', 'regulator', 'gnss', 'antenna', 'imu', 'chargerChip', 'switches', 'probe', 'buzz', 'battery']],
  ['After everything fits in the test case', '', ['case', 'bezel', 'holder', 'contacts']],
  ['At the very end', '', ['watchmaker']],
];

function watchLeft(look) {
  const parts = watchParts(look).filter((p) => p.price && !p.optional && !WATCH_BOUGHT.includes(p.id))
    .map((p) => (p.id === 'drills' ? { ...p, name: 'Clear epoxy', price: 7, url: AMAZON + 'clear+5+minute+epoxy+syringe', note: 'Glues in the crown\'s tube and seals the charging contacts. Used for the pocket version too.' } : p));
  const groups = WATCH_WAITS.map(([title, why, ids]) => [title, why, parts.filter((p) => ids.includes(p.id))]).filter((g) => g[2].length);
  const missed = parts.filter((p) => !WATCH_WAITS.some((g) => g[2].includes(p.id)));
  if (missed.length) throw new Error(`shopping.js doesn't say what these wait for: ${missed.map((p) => p.id).join(', ')}`);
  return groups;
}

const SHOP_STATES = { here: 'Have it', coming: 'On the way', sent: 'Not paid yet', left: 'To buy' };

function shoppingPage(look, which, names) {
  const desk = deskParts().map((p) => ({ ...p, state: RECEIVED[p.id] ? 'here' : EXPECTED[p.id] ? 'coming' : 'left',
    note: RECEIVED[p.id] ? `Arrived ${RECEIVED[p.id]}.${p.id === 'movement' ? ' <b>It goes in the finished watch.</b>' : ''}` : p.note }));
  const groups = watchLeft(look), watch = groups.flatMap((g) => g[2]);
  const counted = (list) => list.filter((p) => !p.optional);
  const bought = (list) => list.filter((p) => p.state === 'here' || p.state === 'coming');
  const left = (list) => counted(list).filter((p) => p.state === 'left' || p.state === 'sent');
  const about = (list) => `${list.some((p) => p.est) ? 'about ' : ''}${dollars(sumCost(list))}`;
  const segments = [['shop-desk', 'Desk build', bought(desk), left(desk)], ['shop-test', 'Test cases', bought(TEST_PARTS), left(TEST_PARTS)],
    ['shop-pocket', 'Pocket version', bought(POCKET_PARTS), left(POCKET_PARTS)], ['shop-watch', 'Finished watch', [], watch]];
  const allBought = segments.flatMap((s) => s[2]), allLeft = segments.flatMap((s) => s[3]);

  const row = (p) => { const state = p.state || 'left'; return `<li class="${state}"><span class="state">${SHOP_STATES[state]}</span>
    <span><a href="${p.url}"${p.url.startsWith('#') ? '' : ' target="_blank" rel="noopener"'}>${p.name}</a>${p.qty ? ` x ${p.qty}` : ''}${p.optional ? ' <i>(optional)</i>' : ''}
      <small>${p.shop}${p.wait ? `. <b>Wait for:</b> ${p.wait}` : ''}${p.note ? `. ${p.note}` : ''}</small></span>
    <b class="price">${p.est ? 'about ' : ''}${dollars(partCost(p))}</b></li>`; };
  const list = (parts) => `<ul class="shopList">${parts.map(row).join('')}</ul>`;
  const fold = (title, parts) => (parts.length ? `<details><summary>${title}: ${parts.length} items, ${about(parts)}</summary>${list(parts)}</details>` : '');
  const head = ([id, title, got, todo]) => `<h2 id="${id}">${title}</h2><p class="sums"><b>Bought:</b> ${got.length ? about(got) : 'nothing yet'} &nbsp; <b>Left:</b> ${todo.length ? about(todo) : 'nothing'}</p>`;
  const notHere = (parts) => parts.filter((p) => p.state !== 'here');

  return `<h2>Shopping: what you've bought, and what's left</h2>
    <p>Updated ${SHOP_UPDATED}. Tell Claude when something arrives or you buy something, and it changes here on every device.</p>
    <label class="which">Finished watch: <select id="shopWatch">${names.map((n) => `<option${n === which ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
    <div class="shopTotals"><p>Bought so far<b>${dollars(sumCost(allBought))}</b></p><p>Left to buy<b>about ${wholeDollars(sumCost(allLeft))}</b></p><p>Everything<b>about ${wholeDollars(sumCost(allBought) + sumCost(allLeft))}</b></p></div>
    <div class="tableWrap"><table><thead><tr><th>Part of the project</th><th class="price">Bought</th><th class="price">Left</th></tr></thead>
      <tbody>${segments.map(([id, title, got, todo]) => `<tr><td><a href="#${id}">${title}</a></td><td class="price">${dollars(sumCost(got))}</td><td class="price">${dollars(sumCost(todo))}</td></tr>`).join('')}</tbody></table></div>
    <p class="note">Before shipping and tax, except the JLC3DP prints. Each thing is counted once, where it is used first. "About" marks my estimates, and most of what is left is one. Optional items aren't in the totals, and neither is about $22 to $48 for chips on a second ring board.</p>

    ${head(segments[0])}${list(notHere(desk))}${fold('Have it', desk.filter((p) => p.state === 'here'))}
    ${head(segments[1])}${list(TEST_PARTS)}
    ${head(segments[2])}<p>A small printed case for the desk build. <b>Wait to buy these</b> until the steel and GPS antenna tests are done. See the <a href="#pocket">pocket lesson</a>. The epoxy is listed under the finished watch, and the cutters under test cases.</p>${list(POCKET_PARTS)}
    ${head(segments[3])}<p><b>Already bought, listed above:</b> the Miyota 2035, strap, screws, clips and tap.</p>
    ${groups.map(([title, why, parts]) => `<h3>${title}: ${about(parts)}</h3>${why ? `<p>${why}</p>` : ''}${list(parts)}`).join('')}`;
}

function setUpShopping() {
  const box = document.getElementById('shopping'), names = ['Green Finder', 'SB Special'];
  const show = (which) => { box.innerHTML = shoppingPage(drawable(rowsToBuilds(SITE_BUILDS).find((b) => b.name === which).look).look, which, names); };
  box.addEventListener('change', (e) => {
    if (e.target.id !== 'shopWatch') return;
    show(e.target.value);
    document.getElementById('shopWatch').focus();
  });
  show(names[0]);
}
