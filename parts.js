// parts.js - the two builds: the desk build you make first, and the finished
// watch. What each needs, what it costs, and drawings of how it goes together.
// Prices are US dollars without shipping or tax.
//
// est: true marks my own estimate. Every other price was read from the shop's
// page, or from the parts Sheet, on PRICES_CHECKED. To update one, change it here.

const PRICES_CHECKED = 'December 21 to 31, 2026';

const BARTON = 'https://www.bartonwatchbands.com/products/';
const NAMOKI = 'https://www.namokimods.com/products/';
const AMAZON = 'https://www.amazon.com/s?k=';
const SEARCH = 'https://www.google.com/search?q=';
const MIYOTA_URL = 'https://www.ebay.com/p/628822780';

// The one set found with the Miyota 2035's hole sizes and lengths that suit this dial.
function handsPart(look) {
  return {
    name: 'Silver hands for Miyota 2035: 9 / 13 / 13 mm', price: look.hands === 'baton' ? 10 : 13, est: true, shop: 'eBay (UK seller)',
    url: 'https://www.ebay.co.uk/itm/275069960854',
    note: 'Holes 1.20, 0.70 and 0.17 mm, which is what the 2035 needs. Listed at 7.50 pounds. Ask the seller about the finish (the listing says ' +
      'both silver and black) and the weight: this small movement needs light hands.' +
      (look.hands === 'baton' ? '' : ` I found no ${HANDS[look.hands].label.toLowerCase()} hands in this size, so $13 is the price of a black or blue baton set that does fit.`),
  };
}

function strapPart(look) {
  const mm = SHAPES[look.shape].barrel ? 18 : look.shape.startsWith('round') || look.shape === 'tonneau' ? 20 : 22;
  const small = mm <= 20;
  const barton = (name, price, page, soldOut) => ({
    name: `${name}, ${mm} mm`, price, shop: 'Barton', url: BARTON + page,
    note: soldOut ? '20 mm was sold out when checked.' : '',
  });
  const namoki = (name, price, page, note = '') =>
    ({ name: `${name}, ${mm} mm`, price, shop: 'namokiMODS', url: NAMOKI + page, note });
  const black = () => (small && mm !== 18   // namokiMODS only makes it in 20 and 22 mm
    ? namoki('Black rubber strap', 23, 'rubber-strap-waffle-black')
    : barton('Black silicone strap', 20.99, 'black-quick-release-silicone-rubber-watch-band-strap'));

  if (look.shape === 'roundSport' && look.strap !== 'bracelet') {
    const { leather, label, smooth } = STRAPS[look.strap];
    const color = leather ? label.replace(',', '') + '-pattern' : smooth ? `Smooth ${smooth} rubber` : 'Rubber';
    return { name: `${color} strap with ends shaped to meet the case`, price: leather ? 45 : 40, est: true, shop: 'Custom (or trim a 22 mm strap to fit)', url: SEARCH + 'custom+fitted+end+watch+strap+22mm',
      note: 'The strap is as wide as the end of the case, so they meet in one thin seam. That needs a 22 mm strap with its ends cut to 18 mm. A plain 18 mm strap fits too, but is narrower than the case\'s end. My estimate.' };
  }
  if (look.strap === 'bracelet') {
    const mm = SHAPES[look.shape].barrel ? 24 : look.shape === 'roundSport' ? 22 : small ? 20 : 22; // on the barrel it's as wide as the case's end
    return { name: `Stainless steel bracelet, H-shaped links with polished centers, ${mm} mm`, price: 60, est: true, shop: 'Any watch strap shop',
      url: SEARCH + `stainless+steel+h+link+integrated+watch+bracelet+${mm}mm`,
      note: 'A ready-made one in this style. The ends would need shaping to meet the case, and a custom one costs far more. The GPS test should be done with it on.' };
  }
  if (STRAPS[look.strap].leather) {
    const color = STRAPS[look.strap].label.replace('Alligator, ', '');
    return { name: `Flat ${color} alligator-pattern leather strap, ${mm} mm`, price: 30, est: true, shop: 'Any watch strap shop',
      url: SEARCH + `${color}+flat+alligator+embossed+leather+watch+strap+${mm}mm`,
      note: 'Cowhide pressed with an alligator pattern. Real alligator costs far more.' };
  }
  const { smooth } = STRAPS[look.strap];
  if (smooth && look.shape !== 'tonneau') {
    return { name: `Smooth ${smooth} rubber strap, straight ends, ${mm} mm`, price: 35, est: true, shop: 'Any watch strap shop', url: SEARCH + `${smooth.replace(' ', '+')}+smooth+fkm+rubber+watch+strap+${mm}mm`,
      note: 'Priced as FKM rubber, which feels nicer and lasts longer. Plain silicone is about $21. Check that they sell this color.' };
  }
  if (look.strap === 'rubber') return black();
  if (look.strap === 'rubberSand' && look.shape !== 'tonneau') {
    return { name: `Sand rubber strap, ${mm} mm`, price: 21, est: true, shop: 'Any watch strap shop', url: SEARCH + 'sand+rubber+watch+strap+' + mm + 'mm' };
  }
  if (look.shape === 'tonneau') {
    return { name: `Molded ${{ rubberRed: 'red', rubberSand: 'sand' }[look.strap] || (smooth ? 'smooth ' + smooth : '')} rubber strap that meets the barrel case`, price: 40, est: true,
      shop: 'Custom (or cut a 24 mm strap to fit)', url: SEARCH + 'custom+molded+rubber+watch+strap',
      note: 'A strap with no gap at the case has to be shaped to the case. For now the 3D case takes any 20 mm strap, or a 24 mm one notched to 20 mm at the ends.' };
  }
  if (look.strap === 'rubberRed') return barton('Red silicone strap', 20.99, 'red-silicone-rubber-quick-release-watch-band-strap');
  return { // rubber in the dial color
    blue: () => barton('Navy silicone strap', 20.99, 'navy-blue-quick-release-watch-band'),
    green: () => barton('Army green silicone strap', 20.99, 'army-green-silicone-rubber-quick-release-watch-band'),
    black,
    graphite: black,
    slate: black,
    charcoal: black,
    matteBlack: black,
    racing: black,
    turquoise: () => ({ name: `Dark teal rubber strap, ${mm} mm`, price: 21, est: true, shop: 'Any watch strap shop', url: SEARCH + 'dark+teal+rubber+watch+strap+' + mm + 'mm' }),
    creamGold: () => ({ name: `Brown rubber strap, ${mm} mm`, price: 21, est: true, shop: 'Any watch strap shop', url: SEARCH + 'brown+rubber+watch+strap+' + mm + 'mm' }),
    softSilver: () => barton('Grey silicone strap', 20.99, 'smokey-grey-silicone-rubber-quick-release-watch-band-strap'),
    warmWhite: () => barton('Khaki silicone strap', 28.99, 'khaki-tan-top-black-bottom-elite-silicone', small),
    silver: () => barton('Grey silicone strap', 20.99, 'smokey-grey-silicone-rubber-quick-release-watch-band-strap'),
    cream: () => barton('Khaki silicone strap', 28.99, 'khaki-tan-top-black-bottom-elite-silicone', small),
  }[look.dial]();
}

// ------------------------------------------------------------- the two builds

const BUILDS = {
  desk: {
    intro: 'Step 1. Everything wired up on a breadboard, to get the code, GPS, screen, buzzer and battery working ' +
      'together. It uses cheap ready-made boards that ' +
      'work like the watch\'s own chips.',
    groups: [['electronics', 'Electronics'], ['bench', 'Wiring and testing'], ['tools', 'Tools (skip any you own)']],
  },
  watch: {
    intro: 'Step 2. The finished watch, just under 10 mm thick. The desk build\'s boards become one thin custom board ' +
      'shaped like a ring, with the movement dropped into its hole.',
    groups: [['look', 'Case and looks (changes with your design)'], ['electronics', 'Electronics: one custom board'],
      ['service', 'Finishing'], ['upfront', 'One-time costs and tools']],
  },
};

// does: what the part is for. The Build steps checklist shows it, so every desk part needs one.
// Kept to as few shops as possible, to save on shipping.
const ADAFRUIT = 'https://www.adafruit.com/product/';
// Desk parts that have arrived, by id: the day they came. The Build steps checklist ticks these for everyone.
const receivedOn = (day, ids) => Object.fromEntries(ids.map((id) => [id, day]));
const RECEIVED = {
  ...receivedOn('December 27, 2026', ['board', 'meter', 'battery']),
  ...receivedOn('December 29, 2026', ['buttons', 'buzz', 'switch', 'diode', 'resistor', 'batteryCable', 'breadboard',
    'jumpers', 'wire', 'usb', 'iron', 'solder']),
  ...receivedOn('December 30, 2026', ['movement', 'gps', 'display', 'displayCable']),
};
// Desk parts on their way, by id: when they should come.
const EXPECTED = {};
function deskParts() {
  return [
    { id: 'board', group: 'electronics', title: 'Main board', does: 'The brain. Runs the golf software and feels each swing with its built-in motion sensor.',
      name: 'Seeed XIAO nRF52840 Sense, pre-soldered', price: 16.90, shop: 'Seeed Studio', url: 'https://www.seeedstudio.com/Seeed-Studio-XIAO-nRF52840-Sense-Pre-Soldered-p-6330.html',
      note: 'It must say Sense: the plain one has no motion sensor. Pre-soldered means its pins are already on. Ships from China only.' },
    { id: 'gps', group: 'electronics', title: 'GPS board', does: 'Finds where you are, to work out the yards to the hole.',
      name: 'L76K GPS module for XIAO, with antenna', price: 10.90, shop: 'Seeed Studio', url: 'https://www.seeedstudio.com/L76K-GNSS-Module-for-Seeed-Studio-XIAO-p-5864.html',
      note: 'Choose the China warehouse, so everything from Seeed comes in one box. Not the watch\'s own GPS chip, but it reports position in the same standard format. Solder on the sockets it comes with, then plug jumper wires into them.' },
    { id: 'display', group: 'electronics', title: 'Screen', does: 'Shows the yards. Stands in for the watch\'s smaller screen, which is the same kind.',
      name: 'Grove OLED screen, 0.66", 64x48', price: 5.50, shop: 'Seeed Studio', url: 'https://www.seeedstudio.com/Grove-OLED-Display-0-66-SSD1306-v1-0-p-5096.html',
      note: 'A little bigger than the watch\'s, with slightly fewer dots across. Needs the plug wires below.' },
    { id: 'displayCable', group: 'electronics', does: 'Connects the screen\'s small white plug to the breadboard.',
      name: 'Grove plug to 4 pins, pack of 5', price: 2.00, shop: 'Seeed Studio', url: 'https://www.seeedstudio.com/Grove-4-pin-Male-Jumper-to-Grove-4-pin-Conversion-Cable-5-PCs-per-Pack.html',
      note: 'Choose the China warehouse. You use one.' },
    { id: 'buttons', group: 'electronics', title: 'Buttons', does: 'Stand in for the watch\'s two pushers.',
      name: 'Tactile buttons, 12 mm, pack of 10', price: 2.50, shop: 'Adafruit', url: ADAFRUIT + '1119',
      note: 'You use two.' },
    { id: 'buzz', group: 'electronics', title: 'Buzzer', does: 'Buzzes when a shot is saved.',
      name: 'Mini vibration motor', qty: 2, price: 1.95, shop: 'Adafruit', url: ADAFRUIT + '1201',
      note: 'For the desk only. The watch needs a smaller one, about 5 mm. Its wires break easily, so one is a spare.' },
    { id: 'switch', group: 'electronics', title: 'Buzzer switch', does: 'The main board can\'t power the buzzer by itself, so this turns it on and off.',
      name: 'PN2222 transistors, pack of 10', price: 1.95, shop: 'Adafruit', url: ADAFRUIT + '756',
      note: 'You use one.' },
    { id: 'diode', group: 'electronics', does: 'Protects the board from the small voltage kick when the buzzer stops.',
      name: '1N4148 diodes, pack of 10', price: 1.50, shop: 'Adafruit', url: ADAFRUIT + '1641',
      note: 'You use one.' },
    { id: 'resistor', group: 'electronics', does: 'Limits the current from the board to the transistor.',
      name: '470 ohm resistors, pack of 25', price: 0.75, shop: 'Adafruit', url: ADAFRUIT + '2781',
      note: 'Use two in a row, end to end. That makes 940 ohm, close enough to the 1,000 it needs. The 1,000 ohm pack was out of stock.' },
    { id: 'battery', group: 'electronics', title: 'Battery', does: 'Runs it without a USB cable, so you can walk a hole with it.',
      name: '3.7 V LiPo battery, 500 mAh', price: 7.95, shop: 'Adafruit', url: ADAFRUIT + '1578',
      note: 'Keep it unplugged until the desk build runs by USB. For the desk only: its GPS uses more power than the watch\'s. The thin watch battery comes later. Check + and - with the meter before connecting: plugs from different makers can be wired backwards.' },
    { id: 'batteryCable', group: 'electronics', does: 'Lets the battery plug in and unplug. Solder it to the main board.',
      name: 'Battery plug cable (JST PH)', price: 0.75, shop: 'Adafruit', url: ADAFRUIT + '3814' },
    { id: 'breadboard', group: 'bench', does: 'Holds the parts and connects them without soldering.',
      name: 'Breadboard', price: 5.95, shop: 'Adafruit', url: ADAFRUIT + '239' },
    { id: 'jumpers', group: 'bench', does: 'Connect the parts on the breadboard.',
      name: 'Jumper wires, pack of 20', qty: 2, price: 1.95, shop: 'Adafruit', url: ADAFRUIT + '1957' },
    { id: 'wire', group: 'bench', does: 'Lengthens the buzzer\'s hair-thin leads. Used again in the watch.',
      name: 'Thin wire (30 AWG), 2 m', price: 0.75, shop: 'Adafruit', url: ADAFRUIT + '2003' },
    { id: 'usb', group: 'bench', does: 'Loads the software onto the main board, and charges the battery.',
      name: 'USB-C data cable, 3 ft', price: 4.95, shop: 'Adafruit', url: ADAFRUIT + '4474', note: 'The other end is the older, wide USB plug. Skip it if you own one that carries data: some only charge.' },
    { id: 'iron', group: 'tools', does: 'Joins the GPS sockets, battery cable and buzzer. Used again for the watch.',
      name: 'Adjustable 60 W soldering iron', price: 19.95, shop: 'Adafruit', url: ADAFRUIT + '3685',
      note: 'Plugs into the wall. It seems to come without a stand, so get a metal one too. Skip it if you own one with adjustable heat.' },
    { id: 'solder', group: 'tools', does: 'The metal that melts to make each joint.',
      name: 'Lead-free solder, 0.5 mm, 50 g', price: 12.50, shop: 'Adafruit', url: ADAFRUIT + '2473',
      note: 'Skip it if you own thin solder made for electronics.' },
    { id: 'meter', group: 'tools', does: 'Checks + and - before you connect a battery, and finds bad joints.',
      name: 'Digital multimeter', price: 20, est: true, shop: 'Local hardware store', url: SEARCH + 'digital+multimeter+near+me',
      note: 'You have the AstroAI AM33B. The lesson\'s drawings match it.' },
    { id: 'movement', group: 'electronics', title: 'Quartz movement', does: 'Turns the watch\'s hands. This one goes in the finished watch.',
      name: 'Miyota 2035', price: 9.29, shop: 'eBay', url: 'https://www.ebay.com/itm/297232789351', note: 'Free US shipping. It can wait until you print the test case.' },
    { id: 'cover', group: 'electronics', title: 'Hidden window test', does: 'Print the dial on this and lay it over the screen, to see if you can read through it in full sun.',
      name: 'One sheet printed on clear transparency film', price: 3, est: true, shop: 'Local print shop', url: SEARCH + 'transparency+film+printing+near+me',
      note: 'Call first: not every shop does it. Nothing to ship. Bring the <a href="dial-artwork/film-test.pdf" target="_blank">film test page</a> and print it at 100%.' },
  ];
}

// Links to the files to upload to a 3D-printing shop.
const modelFolder = (shape) => '3d-models/' + ({ cushionRound: 'cushion-round', barrelWindow: 'barrel', roundSport: 'breakwater' }[shape] || shape);
const hasRing = (shape) => ['cushionRound', 'cushion', 'barrelWindow', 'roundSport'].includes(shape); // the bezel is a separate file
const noFiles = (shape) => shape === 'barrelBezel';
const modelLinks = (shape) => (noFiles(shape) ? '<b>This case has no files to print yet.</b>' : 'Files: ' + ['case-body', 'case-back', ['barrelWindow', 'roundSport'].includes(shape) ? 'pusher-pair' : 'pusher', ...(hasRing(shape) ? ['bezel-ring'] : [])]
  .map((name) => `<a href="${modelFolder(shape)}/${name}.stl" download>${name}</a>`).join(', ') + (['barrelWindow', 'roundSport'].includes(shape) ? ' (one pusher-pair makes both pushers).' : ' (print two pushers).') +
  (shape === 'barrelWindow' ? ` The bezel is a separate part: print it in resin to check the fit. Four M1 screws hold it on. <b>The <a href="${modelFolder(shape)}/dial.stl" download>dial</a> goes in from the front</b>, then the hands, the crystal and the bezel. Print these in resin first.` : '') +
  (shape === 'roundSport' ? ' The bezel is a separate part, glued on. An 18 mm strap tucks in under each end. Print these in resin first.' : '') +
  (hasRing(shape) && !['barrelWindow', 'roundSport'].includes(shape) ? ` The bezel is a separate ring, so it can be steel on a plastic case. Print it in resin first. Its <a href="${modelFolder(shape)}/bezel-ring.step" download>STEP file</a> is for the machine shop.` : ''));

function watchParts(look) {
  const steel = look.case === 'steel', resin = look.case.endsWith('Resin');
  const raisedMarkers = !['roman', 'bridges', 'field', 'sandpiper', 'track', 'slimNumbers', 'slimRoman', 'racing', 'chrono', 'signal'].includes(look.style);
  const ring = BEZELS[look.bezel || 'match'];
  return [
    { id: 'crystal', group: 'look', title: 'Crystal', does: 'Clear sapphire cover. GPS signals pass through it.',
      name: SHAPES[look.shape].barrel ? `Flat sapphire crystal, cut to the barrel shape, about ${look.shape === 'barrelWindow' ? '31.8 x 31.7' : '32 x 32'} x 1.0 mm` : 'Flat sapphire crystal, about 32 x 1.0 mm', price: SHAPES[look.shape].barrel ? 60 : 17, est: true, shop: SHAPES[look.shape].barrel ? 'Custom crystal maker' : 'Jewelers Supplies',
      url: SHAPES[look.shape].barrel ? SEARCH + 'custom+shaped+sapphire+watch+crystal' : 'https://www.jewelerssupplies.com/product10760.html',
      note: (SHAPES[look.shape].barrel ? '<b>My guess: I found no price for this shape.</b> It has to be custom cut. A round one is about $17. ' : '') + '1.0 mm thick instead of the usual 1.5, to save half a millimeter. Size it to the case.' },
    { id: 'case', group: 'look', title: 'Slim case', does: 'Holds everything, 10 mm or less. Includes two pushers.',
      name: `${SHAPES[look.shape].label} case, ${steel ? '316L steel' : resin ? 'resin' : 'nylon'}, 10 mm`, price: steel ? 60 : resin ? 5 : 8, est: true,
      shop: 'JLC3DP', url: 'https://jlc3dp.com/',
      note: (steel ? '<b>Steel may block GPS, so it is ruled out for the first watch.</b> See <a href="#s-steel">Steel or plastic</a>. Printing about 54 g is roughly $12 to $25, and the rest is my guess for smoothing and brushing. '
        : resin ? 'Resin is the cheapest, but it can crack. Choose nylon to wear. ' : '') +
        (look.shape === 'tonneau' ? 'It takes a 20 mm strap, which tucks in under each end. ' : '') + modelLinks(look.shape) +
        (['barrelWindow', 'roundSport'].includes(look.shape) && look.strap === 'bracelet' ? ' <b>These files are for a strap.</b> The bracelet needs different ends, which aren\'t made yet.' : '') },
    ...(ring.tone ? [{ id: 'bezel', group: 'look', name: ring.rubber ? `Matte rubber (TPU) bezel ring, ${ring.rubber}` : ring.ceramic ? `${ring.label} bezel` : 'Separate 316L steel bezel', price: ring.rubber ? (ring.rubber === 'black' ? 10 : 15) : ring.ceramic ? 200 : 30, est: true,
      shop: ring.ceramic ? 'Ceramic machine shop' : ring.rubber && ['barrelWindow', 'roundSport'].includes(look.shape) ? 'Sculpteo (ask first)' : 'JLC3DP',
      url: ring.ceramic ? SEARCH + 'custom+zirconia+ceramic+machining+quote' : ring.rubber && ['barrelWindow', 'roundSport'].includes(look.shape) ? 'https://pro.sculpteo.com/en/materials/jet-fusion-material/tpu01/' : 'https://jlc3dp.com/',
      note: ring.rubber ? (['barrelWindow', 'roundSport'].includes(look.shape) ? '<b>JLC3DP can\'t print this one in rubber:</b> its smallest TPU part is 15 mm tall, and the bezel is under 2 mm. Another shop has to, such as Sculpteo, and the color isn\'t confirmed. For the test, paint the resin one. ' : '') + 'Printed in flexible TPU and ' + (look.shape === 'barrelWindow' ? 'held on by four small screws' : 'glued on') + '. It lets GPS through and shrugs off knocks. My estimate.' + (ring.rubber === 'black' ? '' : ' Black is the easy color to get. Others need a shop that stocks colored TPU, and the shade may not match exactly.') : ring.ceramic
        ? '<b>The least certain price here.</b> No shop lists one for a single ring. Similar one-off ceramic parts run from about $100 to $500, so get a quote. ' + (ring.raised ? 'Raised hole marks will add to it, and aren\'t in the 3D files yet.' : '')
        : 'Metal printing starts at $8. The rest is my guess for smoothing and brushing. <b>It must pass the GPS test first.</b>' }] : []),
    ...(look.shape === 'tonneau' ? [{ id: 'dots', group: 'look', title: DIALS[look.dial].accent ? 'Two red dots' : 'Two pale dots', does: 'Decoration at 12 and 6. They don\'t light up.',
      name: `${DIALS[look.dial].accent ? 'Red' : 'Pearl white'} flat-back crystals, size SS5 (about 1.8 mm)`, price: 6, est: true, shop: 'Amazon', url: AMAZON + (DIALS[look.dial].accent ? 'ss5+flatback+crystals+red+siam' : 'ss5+flatback+pearl+white'),
      note: 'The 3D case file already has two round seats for them, 1.9 mm wide and 0.6 mm deep. Glue them in with a tiny drop of clear epoxy. For the first test case, a drop of nail polish in each seat is enough. The silver ring is not in the case file: paint it on, or leave it off.' }] : []),
    ...(tipColor(look) ? [{ id: 'tip', group: 'look', title: 'Top pusher tip', does: 'A dab of color on the pusher that marks a shot.',
      name: 'Small bottle of enamel paint', price: 5, est: true, shop: 'Any hobby shop', url: SEARCH + 'enamel+model+paint+small+bottle',
      note: 'Two thin coats on the end face only, so the sides still slide. My estimate.' }] : []),
    { id: 'crown', group: 'look', name: 'Waterproof crown for a 2.0 mm case tube, 0.9 mm thread (tap 10), with its steel tube', price: 12, est: true, shop: 'Esslinger',
      url: 'https://esslinger.com/waterproof-watch-crowns', note: 'It only sets the time. The tube is glued into the case, and a rubber gasket inside the crown seals against it. Check that the tube is included. If not, order a 2.0 mm one too.' },
    { id: 'seals', group: 'look', title: 'Pusher seals', does: 'A tiny rubber ring on each pusher keeps water out.',
      name: 'O-rings, 1.6 mm inside x 0.5 mm thick, pack', price: 8, est: true, shop: 'Cousins UK', url: 'https://www.cousinsuk.com/category/micro-ring-rubber-gaskets',
      note: 'You need two, plus spares. I have not confirmed that this shop has this exact size, so check before paying. Add a little silicone grease.' },
    { id: 'drills', group: 'upfront', name: 'Drill bits, 2.0 and 2.5 mm, and clear epoxy', price: 12, est: true, shop: 'Amazon', url: AMAZON + 'hss+drill+bit+2.0mm+2.5mm',
      note: 'Printed holes come out rough and a little small. Turn the bits by hand: 2.0 for the crown\'s tube, 2.5 for the pushers. The epoxy holds the tube and seals the charging contacts.' },
    { id: 'hardware', group: 'look', name: 'Four M1.6 x 5 mm countersunk screws and two 1.2 mm E-clips' + (look.shape === 'barrelWindow' ? ', and four M1 x 3 mm screws for the bezel' : ''), price: look.shape === 'barrelWindow' ? 17 : 12, est: true, shop: 'Amazon',
      url: AMAZON + 'm1.6+x+5mm+countersunk+screws+stainless', note: `The screws hold the back on, and the <a href="${AMAZON}1.2mm+e-clip+assortment" target="_blank" rel="noopener">E-clips</a> keep the pushers in.` },
    { id: 'hands', group: 'look', title: 'Hands', does: 'Show the time. The movement turns them, so now and then they pass over the window.', ...handsPart(look) },
    { id: 'dial', group: 'look', title: 'Dial', does: 'The face, 0.4 mm thick, printed on see-through plastic. No cut-out, and not metal, so GPS gets through.',
      name: `${DIALS[look.dial].label} dial on clear plastic (PET), ${{
        roman: 'printed numerals',
        bridges: 'printed bridges and big 12',
        field: 'printed 12, 3 and 9',
        sandpiper: 'printed golf hole and big 12',
        track: 'printed numbers',
        slimNumbers: 'printed numbers',
        slimMarkers: 'thin raised markers',
        slimRoman: 'printed Roman numerals',
        signal: 'big printed glowing markers',
        racing: 'printed numbers',
        chrono: 'printed sub-dials at 3 and 9',
      }[look.style] || 'with applied markers'}`,
      price: raisedMarkers ? 75 : 60, est: true, shop: 'LCSC front panels', url: 'https://www.lcsc.com/front-panel/custom-quote',
      note: (raisedMarkers ? '$15 of this is my guess for the thin metal markers, which are glued on. ' : '') + (look.style === 'sandpiper' || look.style === 'track' || look.style === 'signal' || SLIM[look.style] ? '<b>This dial is an idea:</b> it has no print files yet. ' : '') + (look.style === 'bridges' ? 'Files: <a href="dial-artwork/tonneau-dial-1-artwork.svg" download>artwork</a>, <a href="dial-artwork/tonneau-dial-2-backing.svg" download>backing</a>, <a href="dial-artwork/ORDER-NOTES.txt" download>notes for the printer</a>. Wait for the film test before ordering. ' : '') +
        'Choose "Graphic Overlay": 0.4 mm clear glossy PET, printed on the back, no adhesive, cut to the dial\'s outline. ' +
        'Ask frontpanel@lcsc.com first about the minimum order, the tiny center hole, and a "dead front" (black you can\'t see ' +
        'through until the screen lights up). They cut to about 0.3 mm, and lines must be thicker than 0.25 mm. ' +
        'Make a cheap one on transparency film first (the desk build\'s test).' },
    { id: 'cover', group: 'look', title: 'Hidden window', does: 'Black printed behind the whole dial, so the screen\'s spot looks like the rest until it lights up.',
      name: 'Black backing layer', price: 0, shop: 'Part of the dial print', url: SEARCH + 'dead+front+printing',
      note: 'The screen glows through the dial\'s color, so lighter dials need a thinner print there.' },
    { id: 'lume', group: 'look', name: 'Green glow paint kit', price: 17.99, shop: 'Esslinger',
      url: 'https://www.esslinger.com/luminous-paint-compund-kit-green-glow-in-the-dark-watch-hand-dial-2-part-glowing-paint/',
      note: look.style === 'roman' ? 'For the dots around the dial.' : 'For the hour markers.' },
    { id: 'gasket', group: 'look', title: 'Gasket', does: 'Rubber ring that keeps out sweat and rain.',
      name: 'O-ring gaskets, set of 3', price: 3.99, shop: 'Esslinger', url: 'https://www.esslinger.com/watch-gaskets/',
      note: 'Choose the size once the case is designed.' },
    { id: 'strap', group: 'look', ...strapPart(look) },

    { id: 'ring', group: 'electronics', title: 'Ring board', does: 'One thin custom board. The movement drops into its hole, and every chip sits beside it.',
      name: 'Custom ring board, made and assembled', price: 100, est: true, shop: 'JLCPCB', url: 'https://jlcpcb.com',
      note: 'For 5 boards, with the chips placed on 2. The chips below are priced for one board, so allow $22 to $48 more for the second. The design is drafted but not yet checked. ' +
        '<a href="https://github.com/Camden21/condor-watch/blob/main/ring-board/SPEC.md" target="_blank" rel="noopener">The design, and what to check</a>.' },
    { id: 'design', group: 'upfront', optional: true, name: 'Engineer\'s check of the ring board', price: 249, shop: 'PCBSignoff', url: 'https://pcbsignoff.com/',
      note: 'I drafted the circuit and layout. This checks both before you pay for boards. Optional: a free review was submitted on December 23, so read that report first. Ask first whether they check antennas.' },
    { id: 'mcu', group: 'electronics', title: 'Main module', does: 'The brain, with its crystal and Bluetooth antenna already inside. Bluetooth is for loading courses and updates without a cable.',
      name: 'u-blox ANNA-B402 module', price: 12, est: true, shop: 'DigiKey', url: 'https://www.digikey.ca/en/products/detail/u-blox/ANNA-B402-00B/15929819',
      note: '6.5 x 6.5 x 1.2 mm. Its nRF52833 is the smaller sister of the XIAO\'s chip, so the desk code carries over with small changes. ' +
        'Replaces the bare chip, which needed a crystal and antenna added around it.' },
    { id: 'memory', group: 'electronics', title: 'Memory chip, 8 MB', does: 'Extra storage that holds all the golf courses.',
      name: '8 MB flash memory chip (Puya PY25Q64HA-UXH-IR)', price: 1.5, est: true, shop: 'Ask for a quote', url: 'https://www.puyasemi.com/en/h_series153/3099.html',
      note: 'I found no shop price for it in this 3 x 2 mm size, so get a quote before ordering boards. If nobody has it, the <a href="https://www.lcsc.com/product-detail/C2843335.html" target="_blank" rel="noopener">2 MB W25Q16</a> fits the same spot, but holds fewer courses. It sits under the screen.' },
    { id: 'regulator', group: 'electronics', name: '3.0 V regulator (MCP1700)', price: 0.5, est: true, shop: 'JLCPCB parts', url: 'https://www.lcsc.com/product-detail/C62244.html',
      note: 'Keeps the power at a steady 3 V. It sits at 1 o\'clock on the ring board.' },
    { id: 'gnss', group: 'electronics', title: 'GPS chip', does: 'Your position. Tiny and low-power, so a small battery lasts a round.',
      name: 'u-blox MIA-M10Q GPS module', price: 10.31, est: true, shop: 'DigiKey',
      url: 'https://www.digikey.com/en/products/detail/u-blox/MIA-M10Q-00B/16034297',
      note: 'A smaller, lower-power chip than the desk build\'s. 4.5 x 4.5 mm, about 10 mA while tracking.' },
    { id: 'antenna', group: 'electronics', title: 'GPS antenna', does: 'Sits at 12 under the logo, with only the dial and crystal above it.',
      name: 'Pulse W3011 GPS chip antenna, 3.2 x 1.6 mm', price: 0.54, shop: 'JLCPCB parts', url: 'https://www.lcsc.com/product-detail/C6604735.html',
      note: 'Hears less than the desk antenna. Test a fix with it inside the case before ordering many boards.' },
    { id: 'imu', group: 'electronics', title: 'Motion sensor', does: 'Feels each swing, to mark shots by itself.',
      name: 'LSM6DS3TR-C motion sensor', price: 0.79, shop: 'JLCPCB parts', url: 'https://www.lcsc.com/product-detail/C967633.html',
      note: 'The same sensor as the XIAO Sense, so the desk code carries over.' },
    { id: 'probe', group: 'upfront', name: 'Programmer: Raspberry Pi Debug Probe', price: 12, est: true, shop: 'DigiKey',
      url: 'https://www.raspberrypi.com/products/debug-probe/', note: 'Puts the first software on the finished board, whose main chip arrives blank.' },
    { id: 'chargerChip', group: 'electronics', title: 'Charger chip', does: 'Charges the battery from the contacts on the back.',
      name: 'MCP73832 charger chip', price: 0.4, shop: 'JLCPCB parts', url: 'https://www.lcsc.com/product-detail/C38066.html',
      note: 'The 73832, not the 73831: its status pin is safe for the 3 V main module.' },
    { id: 'display', group: 'electronics', title: 'Screen', does: 'Shows yards through the dial at 6. Not chosen yet.',
      name: 'Screen for the watch: LED digits with lit words, or a 0.32" OLED', price: 5, est: true, shop: 'Not chosen yet', url: '#s-screens',
      note: 'The desk\'s 0.66" screen is too tall. The Build steps tab compares the choices.' },
    { id: 'movement', group: 'electronics', title: 'Quartz movement', does: 'Runs the hands by itself on its own coin cell. The crown sets the time.',
      name: 'Miyota 2035', price: 0, shop: 'From the desk build', url: MIYOTA_URL, note: '18.2 mm from 12 to 6, 15.3 mm from 3 to 9, 3.15 mm thick (Miyota\'s drawing).' },
    { id: 'buzz', group: 'electronics', title: 'Buzzer', does: 'A buzz on your wrist when a shot is saved.',
      name: 'Tiny vibration motor, about 5 mm', price: 3, est: true, shop: 'Amazon', url: AMAZON + 'micro+vibration+motor+smallest',
      note: 'Must be 5 mm across and 2 mm thick or less. If it won\'t fit beside the screen, flash the screen instead.' },
    { id: 'switches', group: 'electronics', title: 'Pusher switches', does: 'On the board\'s edge, right behind the two pushers.',
      name: 'Panasonic EVQP7C side-push switches, pair', price: 0.18, shop: 'JLCPCB parts', url: 'https://www.lcsc.com/product-detail/C388883.html' },
    { id: 'battery', group: 'electronics', title: 'Thin battery', does: 'Sits under the movement. About 70 mAh: roughly 5 to 6 hours of GPS, an estimate.',
      name: 'Ultra-thin LiPo, 1.8 x 18 x 24 mm at most', price: 12, est: true, shop: 'PowerStream', url: 'https://www.powerstream.com/thin-lithium-ion.htm',
      note: 'PowerStream does not stock this exact size: its small ones are $7.50 to $15 each. Ask them for the closest, with a protection circuit, before the final case. It is thinner than the 2.0 mm I first planned, because these batteries can swell with age and there was no room for that.' },
    { id: 'holder', group: 'electronics', name: 'Movement holder and battery spacer, 3D-printed', price: 10, est: true, shop: 'JLC3DP', url: 'https://jlc3dp.com/',
      note: 'Hold the movement, board and battery in place, and the dial at the right height. ' + (noFiles(look.shape) ? 'No files for this case yet.' : 'Files: ' +
        ['movement-holder', 'battery-spacer'].map((name) => `<a href="${modelFolder(look.shape)}/${name}.stl" download>${name}</a>`).join(', ') + '.') },
    { id: 'charging', group: 'electronics', title: 'Charging contacts', does: 'Four small metal dots on the back of the watch. A magnetic USB cable snaps onto them.',
      name: 'Magnetic USB cable, 4 pins', price: 4.95, shop: 'Adafruit', url: 'https://www.adafruit.com/product/5412',
      note: 'Carries power and data. Sold out when checked, so sign up for the alert or try ' +
        '<a href="https://www.digikey.com/en/products/detail/adafruit-industries-llc/5412/24639132" target="_blank" rel="noopener">DigiKey</a>. ' +
        'Its matching socket is too thick for the watch, so the case back gets four flat contacts instead.' },
    { id: 'contacts', group: 'electronics', title: 'Contacts in the case back', does: 'The cable touches the four gold pins. Its magnets grab the two steel pieces.',
      name: 'Four gold-plated pins and two small steel pieces', price: 8, est: true, shop: 'Any electronics shop', url: SEARCH + 'gold+plated+flat+head+contact+pins+small',
      note: 'My estimate, and usually sold in small packs. Buy the cable first and measure it, because the pins have to line up with it.' },

    { id: 'watchmaker', group: 'service', name: 'Watchmaker: drill case back + pressure test', price: 60, est: true,
      shop: 'Local watch repair shop', url: 'https://www.google.com/maps/search/watch+repair',
      note: 'Holes for the charging pins, then a check that it seals.' },
    { id: 'toolkit', group: 'upfront', name: 'Watch repair tool kit', price: 30, est: true, shop: 'Amazon',
      url: AMAZON + 'watch+repair+tool+kit+hand+presser', note: 'Case back opener, hand presser and lifter, movement holder.' },
    { id: 'grease', group: 'upfront', name: 'Silicone gasket grease', price: 8, est: true, shop: 'Amazon', url: AMAZON + 'watch+gasket+silicone+grease' },
    { id: 'tap', group: 'upfront', name: 'M1.6 hand tap', price: 8, est: true, shop: 'Amazon', url: AMAZON + 'm1.6+hand+tap', note: 'Cuts the threads for the four back screws.' },
    { id: 'testCase', group: 'upfront', name: 'Resin test case', price: 5, est: true, shop: 'JLC3DP', url: 'https://jlc3dp.com/', note: 'Printed first, to check that everything fits before you pay for the final case.' },
  ];
}

function partsFor(look, build) {
  const parts = build === 'desk' ? deskParts() : watchParts(look);
  let number = 0;
  for (const part of parts) if (part.title) part.number = ++number; // numbered in the drawings
  return parts;
}

// What one watch costs, without tools and one-time costs. The panel at the top of the page shows it.
// choices: the parts that follow the design menus. rest: everything else in the watch, in groups.
const CHOICE_PARTS = { case: 'Case', bezel: 'Bezel', crystal: 'Crystal', dial: 'Dial', hands: 'Hands', strap: 'Strap', dots: 'Two dots', tip: 'Top pusher tip' };
const RING_PARTS = ['ring', 'mcu', 'memory', 'regulator', 'gnss', 'antenna', 'imu', 'chargerChip', 'switches'];
function watchCost(look) {
  const movement = deskParts().find((p) => p.id === 'movement').price; // bought for the desk build, but it goes in the watch
  const parts = watchParts(look).map((p) => (p.id === 'movement' ? { ...p, price: movement } : p));
  const choices = parts.filter((p) => CHOICE_PARTS[p.id]), upfront = parts.filter((p) => p.group === 'upfront');
  const left = parts.filter((p) => !choices.includes(p) && !upfront.includes(p));
  const board = left.filter((p) => RING_PARTS.includes(p.id)), service = left.filter((p) => p.group === 'service');
  const electric = left.filter((p) => p.group === 'electronics' && !board.includes(p));
  const rest = [['Ring board and its chips', board], ['Movement, screen, battery, buzzer, holder, and charging cable and contacts', electric],
    ['Crown, seals, screws and glow paint', left.filter((p) => p.group === 'look')], ['Watchmaker: drilling and pressure test', service]];
  return { choices, rest, upfront, movement, total: sumCost(choices) + sumCost(left) };
}

const partCost = (part) => part.price * (part.qty || 1);
const sumCost = (parts) => parts.reduce((sum, p) => sum + partCost(p), 0);
const dollars = (n) => '$' + n.toFixed(2);

// -------------------------------------------------------------- price list

// How you get each part. Anything not listed in HOW_BY_ID is bought ready-made.
const HOW = {
  print: '3D-printed from a file',
  custom: 'Custom-made for you',
  chips: 'Chips placed on the ring board (order with the board)',
  buy: 'Buy ready-made',
  service: 'Done by a watchmaker',
  have: 'No extra cost (from the desk build or included)',
};
const HOW_BY_ID = {
  case: 'print', testCase: 'print', bezel: 'custom', holder: 'print', dial: 'custom', ring: 'custom', design: 'custom', watchmaker: 'service',
  mcu: 'chips', memory: 'chips', regulator: 'chips', gnss: 'chips', antenna: 'chips', imu: 'chips', chargerChip: 'chips', switches: 'chips',
};
function howToGet(part) {
  if (part.price === 0) return 'have';
  if (part.id === 'strap' && part.shop === 'JLC3DP') return 'print';
  if (part.id === 'strap' && part.shop.startsWith('Custom')) return 'custom';
  return HOW_BY_ID[part.id] || 'buy';
}

// One name per website, so everything in one cart lands in one group.
const shopName = (part) => (part.price === 0 ? HOW.have : part.shop.replace(/ parts$/, ''));

// Splits the list the way the menu above it asks: [title, parts] for each group.
function groupParts(parts, by, sections) {
  if (by === 'none') return [['All parts', parts]];
  if (by === 'section') return sections.map(([key, title]) => [title, parts.filter((p) => p.section === key)]);
  if (by === 'how') {
    return Object.entries(HOW).map(([key, title]) => [title, parts.filter((p) => howToGet(p) === key)])
      .filter(([, list]) => list.length);
  }
  const shops = [...new Set(parts.map(shopName))].map((shop) => [shop, parts.filter((p) => shopName(p) === shop)]);
  // Most parts first, so the biggest carts are at the top. Free ones go last.
  return shops.sort((a, b) => (a[0] === HOW.have) - (b[0] === HOW.have) || b[1].length - a[1].length || sumCost(b[1]) - sumCost(a[1]));
}

const SORTS = {
  listed: null,
  high: (a, b) => partCost(b) - partCost(a),
  low: (a, b) => partCost(a) - partCost(b),
  name: (a, b) => a.name.localeCompare(b.name),
};

// The parts to list, with the group each belongs to. Listing both builds leaves
// out the watch parts already bought for the desk build, so nothing shows twice.
function listedParts(look, which) {
  const from = (build) => partsFor(look, build).map((p) => ({ ...p, build, section: `${build}-${p.group}` }));
  if (which !== 'both') return from(which);
  return [...from('desk'), ...from('watch').filter((p) => p.shop !== 'From the desk build')]
    .map((p) => ({ ...p, number: 0 })); // the two builds' drawing numbers would clash
}

function listedSections(which) {
  const builds = which === 'both' ? ['desk', 'watch'] : [which];
  return builds.flatMap((build) => BUILDS[build].groups.map(([key, title]) =>
    [`${build}-${key}`, which === 'both' ? `${build === 'desk' ? 'Desk' : 'Watch'}: ${title}` : title]));
}

function priceListHtml(parts, sections, by = 'section', sort = 'listed') {
  const both = new Set(parts.map((p) => p.build)).size > 1;
  const row = (p) => `<tr data-part="${p.id}">
    <td class="num">${p.number ? `<span class="badge">${p.number}</span>` : ''}</td>
    <td><a href="${p.url}" target="_blank" rel="noopener">${p.name}</a>${p.qty ? ` x ${p.qty}` : ''}${
  both ? `<span class="tag">${p.build === 'desk' ? 'Desk' : 'Watch'}</span>` : ''}
      <small>${p.shop}${p.note ? '. ' + p.note : ''}</small></td>
    <td class="price">${p.price === 0 ? 'have it' : `${p.est ? '<span title="My estimate">about</span> ' : ''}${dollars(partCost(p))}`}</td></tr>`;
  const group = ([title, unsorted]) => {
    const list = SORTS[sort] ? [...unsorted].sort(SORTS[sort]) : unsorted;
    const count = `${list.length} ${list.length === 1 ? 'item' : 'items'}`;
    return `<tbody><tr class="group"><th colspan="2" scope="rowgroup">${title} <small class="count">${count}</small></th><td class="price">${dollars(sumCost(list))}</td></tr>
      ${list.map(row).join('')}</tbody>`;
  };
  const estimated = sumCost(parts.filter((p) => p.est));
  return `<table>${groupParts(parts, by, sections).map(group).join('')}
    <tfoot><tr><th colspan="2" scope="row">Total</th><td class="price">${dollars(sumCost(parts))}</td></tr></tfoot></table>
    <p class="note">${dollars(estimated)} of this is my estimate, marked "about": get a quote for those. The other prices were
    read from the shops or your Sheet on ${PRICES_CHECKED}. Shipping and tax are extra.</p>`;
}

// ------------------------------------------------------------- shared shapes

// Layers are drawn at real size (mm) and tilted back by squashing them.
const PX = 6, TILT = 0.34;
const flat = (shape, dy = 0) => `<g transform="translate(0 ${dy}) scale(${PX} ${PX * TILT})">${shape}</g>`;

// A solid: the shape stacked up `mm` high in its side color, then its top.
function solid(shape, mm, side, top, detail = '') {
  const height = Math.max(2, mm * PX * 0.9);
  let out = '';
  for (let y = height; y > 0; y -= 1) out += flat(shape(side), y);
  return out + flat(shape(top) + detail);
}
const box = (x, y, w, h, r = 0.4) => (fill) =>
  `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const disc = (x, y, r) => (fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const mmText = (x, y, size, fill, words, extra = '') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-family="system-ui, sans-serif" fill="${fill}" ${extra}>${words}</text>`;

function roundRectPath(w, h, r) {
  const x = w / 2, y = h / 2;
  return `M${-x + r} ${-y}H${x - r}A${r} ${r} 0 0 1 ${x} ${-y + r}V${y - r}A${r} ${r} 0 0 1 ${x - r} ${y}` +
    `H${-x + r}A${r} ${r} 0 0 1 ${-x} ${y - r}V${-y + r}A${r} ${r} 0 0 1 ${-x + r} ${-y}Z`;
}

// The ring board, in mm from the center with 12 o'clock up. The movement sits
// in the hole, so nothing on the board stacks on top of it.
const BOARD = {
  radius: 15.4,
  hole: { w: 15.5, h: 18.4, r: 4 },
  // side: which side of the drawing its label goes on.
  chips: [
    { id: 'antenna', x: 0, y: -14, w: 3.2, h: 1.6, fill: '#e9e9e6', side: 'left' },
    { id: 'gnss', x: -8.5, y: -8.62, w: 4.5, h: 4.5, turn: -44.6, fill: '#c9ced2', side: 'left' },
    { id: 'mcu', x: -11.05, y: 0, w: 6.5, h: 6.5, fill: '#aeb4b9', side: 'left' },
    { id: 'memory', x: 4.2, y: -11.72, w: 2.9, h: 2.4, turn: 19.7, fill: '#1b1d1f', side: 'right' },
    { id: 'switches', x: 11.6, y: -6.97, w: 3.5, h: 3.5, turn: -31, fill: '#d7dade' },
    { id: 'switches', x: 11.6, y: 6.97, w: 3.5, h: 3.5, turn: 31, fill: '#d7dade', side: 'right' },
    { id: 'imu', x: -3.77, y: -10.31, w: 3, h: 2.5, turn: -20, fill: '#1b1d1f', side: 'left' },
    { id: 'chargerChip', x: 7.35, y: 10.11, w: 2.9, h: 2.8, turn: 54, fill: '#1b1d1f', side: 'right' },
    { id: 'buzz', x: -9, y: 8.39, r: 2.5, fill: '#b9bec3', side: 'left' },
    { id: 'display', x: 0, y: 11.95, w: 9.6, h: 4.9, fill: '#0b0c0d', side: 'right' },
  ],
};

// The four USB contacts in the case back: 5 V, two for data, and ground.
const CONTACTS = [-3.81, -1.27, 1.27, 3.81];

const boardShape = (fill) => `<path fill-rule="evenodd" fill="${fill}"
  d="M${-BOARD.radius} 0a${BOARD.radius} ${BOARD.radius} 0 1 0 ${2 * BOARD.radius} 0a${BOARD.radius} ${BOARD.radius} 0 1 0 ${-2 * BOARD.radius} 0Z
  ${roundRectPath(BOARD.hole.w, BOARD.hole.h, BOARD.hole.r)}"/>`;

function chipSvg(c, fill = c.fill) {
  if (c.r) return disc(c.x, c.y, c.r)(fill) + disc(c.x, c.y, c.r * 0.4)('#8d9298');
  const shape = `<rect x="${-c.w / 2}" y="${-c.h / 2}" width="${c.w}" height="${c.h}" rx=".2" fill="${fill}"/>`;
  return `<g transform="translate(${c.x} ${c.y}) rotate(${c.turn || 0})">${shape}</g>`;
}

// ------------------------------------------------- the watch, opened up

// From the top down. left/right: the part labeled on that side, and the point on
// it (in mm) that its line goes to.
function watchLayers(look) {
  const { tone } = CASES[look.case];
  const shape = SHAPES[look.shape];
  const light = DIALS[look.dial].light;
  const handColor = light && (look.style === 'roman' || look.hands === 'leaf' || look.hands === 'breguet') ? BLUED(95) : STEEL(88);
  const hand = (length, width, angle) => `<g transform="rotate(${angle})">` +
    [-1, 1].map((s) => polygon(HANDS[look.hands].half(s, length, width / 2), handColor, 'stroke="#222" stroke-width=".12"')).join('') + '</g>';
  const opening = shape.barrel && allSides(shape.barrel.opening);
  const hollow = (fill) => `<path fill-rule="evenodd" d="${shape.path}${opening || 'M-16.2 0a16.2 16.2 0 1 0 32.4 0a16.2 16.2 0 1 0-32.4 0Z'}" fill="${fill}"/>`;
  const ringShape = (fill) => `<circle r="16.6" fill="none" stroke="${fill}" stroke-width=".9"/>`;
  const back = (fill) => `<path d="${shape.path}" fill="${fill}"/>`;
  const dial = DIALS[look.dial];
  const win = { x: -WATCH.windowWidth / 2, y: WATCH.windowTop, w: WATCH.windowWidth, h: WATCH.windowHeight };
  const winMid = win.y + win.h / 2;
  const oled = BOARD.chips.find((c) => c.id === 'display');
  const onBoard = BOARD.chips.filter((c) => c.id !== 'display');

  return [
    { right: ['crystal', 14, 0],
      art: solid(opening ? (f) => `<path d="${opening}" fill="${f}"/>` : disc(0, 0, 16.2), 1.0, '#9fc0d0', '#d8ebf3', '<path d="M-12-6L2-15M-13 0L9-13" stroke="#fff" stroke-width="1.2" opacity=".8"/>') },
    { left: ['case', -18.5, 0],
      art: solid((f) => box(21.5 + (shape.crownOut || 0), 0, 3.4, 4)(f) +
        [-31, 31].map((a) => `<g transform="rotate(${a})">${box(shape.pusher + 1, 0, 3, 3.4)(f)}</g>`).join(''), 2.4, tone(40), tone(75)) +
        solid(hollow, 4.4, tone(42), 'url(#caseTop)', shape.barrel ? barrelWindowSvg(shape.barrel, shape.barrel.plate ? bezelMaterial(look) : CASES[look.case]) : bezelSvg(shape, bezelMaterial(look))) },
    { left: ['hands', -6, -4],
      art: flat(hand(WATCH.hourHand, 1.7, 304.5), 5) + flat(hand(WATCH.minuteHand, 1.25, 54) + disc(0, 0, 1.1)('#c9ced2')) },
    // No cut-out: the screen glows through the dial print. The dashed line only
    // shows where it sits.
    { right: ['dial', 13.5, -3], left: ['cover', win.x, winMid],
      art: solid(opening ? (f) => `<path d="${opening}" fill="${f}"/>` : disc(0, 0, WATCH.dialRadius), 0.4, '#55585b', '#777', (opening ? `<clipPath id="openDial"><path d="${opening}"/></clipPath><g clip-path="url(#openDial)">${barrelDialSvg(look)}</g>` : dialSvg(look)) +
        `<rect x="${win.x}" y="${win.y}" width="${win.w}" height="${win.h}" rx=".25" fill="none"
          stroke="${dial.print}" stroke-width=".15" stroke-dasharray=".6 .4" opacity=".6"/>`) },
    // The screen's space, lit up here to show it. The movement
    // sits at the same height, in the middle.
    { left: ['movement', -7.65, 0], right: ['display', 4.8, oled.y],
      art: solid(box(0, 0, 15.3, 18.2, 4), 3.15, '#26282a', '#44484c',
        disc(4.6, -2.2, 3.4)('#d7dade') + disc(4.6, -2.2, 2.6)('#c3c7cb') + disc(0, 0, 1.2)('#c9a54a') +
        box(11.8, 0, 8.4, 0.9, 0.2)('#bfc4c8') + mmText(0, 5.5, 2.4, '#9aa0a5', 'MIYOTA')) +
        solid(box(0, oled.y, oled.w, oled.h, 0.3), 1.2, '#2a2d30', '#0b0c0d',
          mmText(0, oled.y + 1.4, 4, '#eef2ee', '152', 'font-weight="700"')) },
    { left: ['ring', -13.6, 4], right: ['antenna', 1.6, -14],
      art: solid(boardShape, 0.6, '#123a26', '#1f6a43',
        onBoard.map((c) => chipSvg(c)).join('') + box(12.4, 0, 6, 1, 0.2)('#bfc4c8') +
        `<path d="${roundRectPath(BOARD.hole.w, BOARD.hole.h, BOARD.hole.r)}" fill="none" stroke="#d9a441" stroke-width=".25"/>`) },
    { right: ['battery', 12, 0],
      art: solid(box(0, 0, 24, 18, 1), 1.8, '#8e959b', '#c8cdd1',
        box(-10.8, 0, 1.6, 17.8, 0.3)('#d8a13a') + mmText(1, 1.4, 3.4, '#4a5056', 'about 70 mAh')) },
    { left: ['gasket', -16.6, 0],
      art: solid(ringShape, 0.6, '#111', '#33373a') },
    { right: ['charging', 3.81, 12.5],
      art: solid(back, 1.0, tone(40), 'url(#caseTop)', `<circle r="16.6" fill="none" stroke="${tone(45)}" stroke-width=".3"/>` +
        box(0, 12.5, 11, 3, 1.5)('#1c1e20') + CONTACTS.map((x) => disc(x, 12.5, 0.75)('#e0b04a')).join('')) },
  ];
}

const DRAW = { width: 900, center: 450, top: 66, step: 104, label: 225 };

function caseDrawingSvg(layers, parts) {
  const height = DRAW.top + DRAW.step * (layers.length - 1) + 60;
  const byId = Object.fromEntries(parts.map((p) => [p.id, p]));
  let art = '', labels = '';
  layers.forEach((layer, i) => {
    const y = DRAW.top + DRAW.step * i;
    // Top layers are drawn last, so they end up in front.
    art = `<g class="layer" style="--open:${y}px;--closed:${DRAW.top + i * 4}px">${layer.art}</g>` + art;
    for (const side of ['left', 'right']) {
      if (!layer[side]) continue;
      const [id, mmX, mmY] = layer[side];
      labels += calloutSvg(byId[id], side, y, DRAW.center + mmX * PX, y + mmY * PX * TILT);
    }
  });
  return `<svg viewBox="0 0 ${DRAW.width} ${height}" role="img" aria-label="The watch opened up, with each part labeled">
    ${art}<g class="callouts">${labels}</g></svg>`;
}

// On a phone the labels beside a drawing would be too small to read. Numbered dots
// on the parts take their place, with a list under the drawing.
const PHONE = matchMedia('(max-width: 700px)');
function dotsForPhone(box, parts, left, width, size, height, top = 0) {
  const svg = box.querySelector('svg');
  if (!PHONE.matches || !svg) return;
  svg.setAttribute('viewBox', `${left} ${top} ${width} ${height || svg.viewBox.baseVal.height}`);
  const listed = [];
  for (const label of [...svg.querySelectorAll('.callout')]) {
    const part = parts.find((p) => p.id === label.dataset.part);
    const dot = label.querySelector('circle');
    if (!part) { label.remove(); continue; }
    const [x, y] = [dot.getAttribute('cx'), dot.getAttribute('cy')];
    label.innerHTML = `<circle cx="${x}" cy="${y}" r="${size}" class="tagBadge"/><text x="${x}" y="${Number(y) + size * 0.4}" text-anchor="middle" class="tagNumber" style="font-size:${size * 1.15}px">${part.number}</text>`;
    if (!listed.includes(part)) listed.push(part);
  }
  box.insertAdjacentHTML('beforeend', `<ul class="phoneKey">${listed.sort((a, b) => a.number - b.number).map((p) =>
    `<li data-part="${p.id}"><span class="badge">${p.number}</span> <b>${p.title}</b> ${p.does || ''}</li>`).join('')}</ul>`);
}

// A label box at the side of a drawing, with a line to the point px, py.
function calloutSvg(part, side, y, px, py) {
  const isLeft = side === 'left';
  const x = isLeft ? 5 : DRAW.width - DRAW.label - 5;
  const edge = isLeft ? x + DRAW.label + 4 : x - 4;
  return `<g class="callout" data-part="${part.id}">
    <path d="M${edge} ${y}H${isLeft ? edge + 22 : edge - 22}L${px} ${py}" /><circle cx="${px}" cy="${py}" r="3"/>
    <foreignObject x="${x}" y="${y - 44}" width="${DRAW.label}" height="106"><div xmlns="http://www.w3.org/1999/xhtml">
      <b><span class="badge">${part.number}</span> ${part.title}</b><br/>${part.does}</div></foreignObject></g>`;
}

// ------------------------------------------------ the ring board, from above

function boardSvg(parts) {
  const s = 14, cx = 450, cy = 250;
  const byId = Object.fromEntries(parts.map((p) => [p.id, p]));
  const at = (x, y) => [cx + x * s, cy + y * s];
  const holePath = roundRectPath(BOARD.hole.w, BOARD.hole.h, BOARD.hole.r);
  const art = `<g transform="translate(${cx} ${cy}) scale(${s})">
      <circle r="${WATCH.dialRadius}" fill="none" stroke="#94989c" stroke-width=".08" stroke-dasharray=".4 .3"/>
      <rect x="-12" y="-9" width="24" height="18" rx="1" fill="none" stroke="#8e959b" stroke-width=".1" stroke-dasharray=".5 .3"/>
      ${boardShape('#1f6a43')}
      <path d="${holePath}" fill="#f4f2ec" stroke="#d9a441" stroke-width=".18"/>
      <rect x="7.65" y="-.5" width="8" height="1" fill="#bfc4c8"/>
      ${BOARD.chips.map((c) => chipSvg(c)).join('')}
      ${mmText(0, 11.95 + 1.3, 3.4, '#eef2ee', '152', 'font-weight="700"')}
      ${CONTACTS.map((x) => `<circle cx="${x}" cy="12.5" r=".75" fill="none" stroke="#e0b04a" stroke-width=".18" stroke-dasharray=".3 .2" opacity=".55"/>`).join('')}
    </g>
    <text x="${cx}" y="${cy - 2.6 * s}" text-anchor="middle" class="dim">The movement drops in here</text>
    <text x="${cx}" y="${cy - 1.2 * s}" text-anchor="middle" class="dim">(battery underneath, dashed)</text>
    <text x="${cx}" y="${cy - WATCH.dialRadius * s - 6}" text-anchor="middle" class="dim">12</text>
    <text x="${cx + 16.4 * s}" y="${cy + 5}" class="dim">3 · crown</text>`;

  // Labels down each side, in order from top to bottom, kept from overlapping.
  let labels = '';
  for (const side of ['left', 'right']) {
    const list = BOARD.chips.filter((c) => c.side === side).sort((a, b) => a.y - b.y);
    if (side === 'left') list.push({ id: 'ring', x: -7, y: 12.6 });
    if (side === 'right') list.push({ id: 'charging', x: 3.81, y: 12.5 });
    let lastY = -99;
    for (const c of list) {
      const [px, py] = at(c.x, c.y);
      const y = Math.max(py, lastY + 74, 40);
      lastY = y;
      labels += calloutSvg(byId[c.id], side, y, px, py);
    }
  }
  return `<svg viewBox="0 0 900 600" role="img" aria-label="The ring board from above, with each chip labeled">
    ${art}<g class="callouts">${labels}</g></svg>`;
}

// ------------------------------------------------------ the desk, from above

function deskSvg(look, parts) {
  const s = 6, ox = 225, oy = 40;
  const byId = Object.fromEntries(parts.map((p) => [p.id, p]));
  const X = (mm) => (ox + mm * s).toFixed(1), Y = (mm) => (oy + mm * s).toFixed(1);
  const r = (x, y, w, h, fill, extra = '') =>
    `<rect x="${X(x)}" y="${Y(y)}" width="${w * s}" height="${h * s}" fill="${fill}" ${extra}/>`;
  const c = (x, y, rad, fill, extra = '') => `<circle cx="${X(x)}" cy="${Y(y)}" r="${rad * s}" fill="${fill}" ${extra}/>`;
  const wire = (color, pts) => `<path d="M${X(pts[0])} ${Y(pts[1])}C${X(pts[2])} ${Y(pts[3])} ${X(pts[4])} ${Y(pts[5])} ${X(pts[6])} ${Y(pts[7])}"
    fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>`;
  const tag = (id, x, y, words) => {
    const part = byId[id];
    const name = words || part.title;
    return `<g class="callout" ${part ? `data-part="${id}"` : ''}>
      ${part ? `<circle cx="${X(x)}" cy="${(oy + y * s - 4.5).toFixed(1)}" r="9" class="tagBadge"/>
      <text x="${X(x)}" y="${Y(y)}" text-anchor="middle" class="tagNumber">${part.number}</text>` : ''}
      <text x="${(ox + x * s + (part ? 13 : 0)).toFixed(1)}" y="${Y(y)}">${name}</text></g>`;
  };

  let holes = '';
  for (let col = 0; col < 30; col++) {
    for (const row of [10, 12.54, 15.08, 17.62, 20.16, 33, 35.54, 38.08, 40.62, 43.16]) {
      holes += c(4 + col * 2.54, row + 0.6, 0.38, '#cfc9bc');
    }
  }
  const film = dialColorAtSix(DIALS[look.dial]);
  const art = `
    ${r(0, 0, 82, 55, '#f4f2ec', 'rx="12" stroke="#cfc9bc"')}
    ${r(2, 2.4, 78, 0.5, '#d13b2f')}${r(2, 5, 78, 0.5, '#2f6fd1')}
    ${r(2, 49.5, 78, 0.5, '#d13b2f')}${r(2, 52.1, 78, 0.5, '#2f6fd1')}
    ${r(2, 26.3, 78, 2.6, '#e6e1d5')}${holes}

    ${r(5.5, 11.5, 21, 17.5, '#2b3035', 'rx="5"')}
    ${r(4.2, 16.5, 3.4, 7.5, '#aeb4b9', 'rx="4"')}
    ${r(10, 14, 11, 11, '#c9ced2', 'rx="2"')}
    ${r(22.3, 13, 2, 2.4, '#111', 'stroke="#e8a23a" stroke-width="2"')}
    <text x="${X(15.5)}" y="${Y(21)}" text-anchor="middle" class="onPart">XIAO</text>

    ${r(-34, 4, 25, 28, '#a8323e', 'rx="5"')}
    ${r(-24, 13, 4.5, 4.5, '#c9ced2', 'rx="1"')}
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => r(-32.5, 6 + i * 2.54, 1, 1, '#d9a441') + r(-11.5, 6 + i * 2.54, 1, 1, '#d9a441')).join('')}
    <text x="${X(-21.5)}" y="${Y(23)}" text-anchor="middle" class="onPart">GPS</text>
    ${wire('#d13b2f', [-11, 6, -2, 6, 0, 8, 6.5, 12.5])}
    ${wire('#222', [-11, 8.5, -3, 9, 0, 11, 6.5, 14.5])}
    ${wire('#7c4dbd', [-11, 11, -4, 12, 0, 25, 6.5, 26])}
    ${wire('#2a9fb5', [-11, 13.6, -5, 15, 0, 28, 6.5, 28])}

    ${r(40, 6, 15, 13, '#1d3f8a', 'rx="3"')}
    ${r(42, 8, 11, 6.2, '#000', 'rx="1"')}
    <text x="${X(47.5)}" y="${Y(12.6)}" text-anchor="middle" class="oledText">152</text>
    ${r(41.2, 7.2, 12.6, 7.8, film, `rx="1" opacity="${1 - coverLight}"`)}
    ${[0, 1, 2, 3].map((i) => r(42.4 + i * 2.54, 17, 1, 1, '#d9a441')).join('')}

    ${r(38, 34, 6, 6, '#1b1d1f', 'rx="3"')}${c(41, 37, 1.6, '#6c7176')}
    ${r(50, 34, 6, 6, '#1b1d1f', 'rx="3"')}${c(53, 37, 1.6, '#6c7176')}

    <path d="M${X(63)} ${Y(37)}a${1.5 * s} ${1.5 * s} 0 0 1 ${3 * s} 0Z" fill="#1b1d1f"/>
    ${r(68, 39.5, 4, 1.4, '#2b2e31')}${r(71, 39.5, 0.6, 1.4, '#ccc')}
    ${r(58, 43.5, 5, 1.5, '#d8c29a', 'rx="3"')}${r(59.2, 43.5, 0.5, 1.5, '#8b4b2b')}${r(60.4, 43.5, 0.5, 1.5, '#222')}

    ${wire('#d13b2f', [24, 13, 32, 3, 38, 20, 43, 18])}
    ${wire('#222', [24, 15, 33, 6, 39, 22, 45.5, 18])}
    ${wire('#e2b007', [24, 17, 34, 10, 40, 23, 48, 18])}
    ${wire('#2f6fd1', [24, 19, 35, 14, 41, 24, 50.5, 18])}
    ${wire('#2f9e5b', [24, 22, 30, 32, 34, 37, 38, 37])}
    ${wire('#2f9e5b', [24, 24, 32, 46, 46, 46, 50, 37])}
    ${wire('#e8812f', [24, 26, 40, 48, 54, 46, 58, 44])}
    ${wire('#d13b2f', [66, 36, 75, 30, 80, 26, 88, 27])}
    ${wire('#2f6fd1', [64.5, 37, 75, 40, 82, 33, 88, 30])}
    ${c(90.5, 28.5, 2.5, '#b9bec3')}${c(90.5, 28.5, 1, '#8d9298')}

    ${wire('#d13b2f', [15, 62, 14, 50, 12, 40, 11, 29.5])}
    ${wire('#222', [18, 62, 18, 50, 16, 40, 13, 29.5])}
    ${r(6, 62, 24, 18, '#c8cdd1', 'rx="5"')}${r(6, 62, 1.6, 18, '#d8a13a')}
    <text x="${X(18.5)}" y="${Y(72.5)}" text-anchor="middle" class="onPart dark">500 mAh</text>

    ${r(64, 63, 18.5, 15.3, '#44484c', 'rx="16"')}${c(77, 68, 3, '#d7dade')}
    ${r(82, 70, 5, 0.9, '#bfc4c8')}${r(86.5, 69.2, 2, 2.5, '#9aa0a5', 'rx="3"')}
    <path d="M${X(73.25)} ${Y(70.6)}L${X(69.5)} ${Y(66.5)}M${X(73.25)} ${Y(70.6)}L${X(77.5)} ${Y(64.6)}" stroke="#e4e7e9" stroke-width="3" stroke-linecap="round"/>
    ${c(73.25, 70.6, 0.7, '#c9a54a')}`;

  const tags = `
    ${tag('board', 4.5, -3.6)}
    ${tag(null, 6.7, -0.6, '<tspan class="dim">big sister of the watch chip</tspan>')}
    ${tag('gps', -34, 36.5)}
    ${tag(null, -31.8, 40, '<tspan class="dim">comes with its antenna</tspan>')}    ${tag('display', 40, -2)}
    ${tag('cover', 57, 9.5)}
    ${tag('buttons', 38, 46)}
    ${tag('switch', 56, 59.5)}
    ${tag('buzz', 86, 39)}
    ${tag('battery', 4, 86)}
    ${tag('movement', 60, 84)}
    ${tag(null, 60, 88, '<tspan class="dim">runs on its own, no wires</tspan>')}`;
  return `<svg viewBox="0 0 900 ${oy + 92 * s}" role="img" aria-label="The desk build from above: a breadboard with the parts wired up">
    ${art}${tags}</svg>`;
}

// ------------------------------------------------------ seen from the side

const CASE_ROOM = 5.5;     // about how deep a stock 39 mm VK63 case is under the dial
const TARGET_MM = 10;      // how thick the finished watch should be, at most

// Cut through from 12 (left) to 6 (right). mm: thickness, w: width, x: center,
// in mm from the center of the dial. extras sit inside a layer, `at` mm below its top.
function deskStack(look) {
  return [
    { name: 'Crystal', mm: 1.5, w: 33, fill: '#cfe6f0' },
    { name: 'Room for the hands', mm: 1.0 },
    { name: 'Dial', mm: 0.5, w: 31.8, fill: DIALS[look.dial].center },
    { id: 'movement', mm: 3.15, w: 18.2, fill: '#44484c', extras: [{ id: 'display', x: 12, w: 5, mm: 1.2, at: 0, fill: '#1a1c1e' }] },
    { id: 'board', mm: 3.3, w: 21, fill: '#2b3035' },
    { id: 'gps', mm: 3.0, w: 25, fill: '#a8323e' },
    { id: 'battery', mm: 3.8, w: 11.5, fill: '#c8cdd1' },
    { name: 'Case back', mm: 1.2, w: 33, fill: '#9aa0a5' },
  ];
}

function watchStack(look) {
  const dial = DIALS[look.dial];
  return [
    { name: 'Bezel edge', mm: 0.3 },
    { id: 'crystal', mm: 1.0, w: 31.4, fill: '#cfe6f0' },
    { name: 'Room for the hands', mm: 1.7 },
    { id: 'dial', mm: 0.4, w: 31.8, fill: dial.center },
    { id: 'movement', mm: 3.15, w: 18.2, fill: '#44484c', extras: [
      { id: 'display', x: 11.95, w: 4.9, mm: 1.2, at: 0, fill: '#1a1c1e' },
      { id: 'antenna', x: -14, w: 1.6, mm: 0.9, at: 1.65, fill: '#e9e9e6' },
      { id: 'ring', x: -12.35, w: 6.1, mm: 0.8, at: 2.55, fill: '#1f6a43' },
      { id: 'ring', x: 12.35, w: 6.1, mm: 0.8, at: 2.55, fill: '#1f6a43' },
    ] },
    { name: 'Soft foam', mm: 0.5 },
    { id: 'battery', mm: 1.8, w: 18, fill: '#c8cdd1' },
    { name: 'Case back', mm: 1.0, w: 33, fill: '#9aa0a5' },
  ];
}

function sideViewSvg(build, look, parts) {
  const phone = PHONE.matches; // narrower, with bigger words
  const [sx, cx, labelX, apart] = phone ? [6, 134, 280, 27] : [14, 390, 680, 21];
  const sy = 28, top = 46;
  const stack = build === 'desk' ? deskStack(look) : watchStack(look);
  const byId = Object.fromEntries(parts.map((p) => [p.id, p]));
  const X = (mm) => cx + mm * sx;
  const rect = (x, y, w, h, fill, extra = '') =>
    `<rect x="${X(x - w / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${(w * sx).toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}" ${extra}/>`;
  const total = stack.reduce((sum, layer) => sum + layer.mm, 0);
  let y = top, art = '', labels = '', lastLabel = -99;
  const marks = {}, named = new Set();
  const label = (atX, atY, words, id) => {
    const ly = Math.max(atY, lastLabel + apart);
    lastLabel = ly;
    labels += `<g class="callout" ${byId[id] ? `data-part="${id}"` : ''}><path d="M${atX} ${atY}H${atX + 10}L${labelX - 8} ${ly}"/>
      <circle cx="${atX}" cy="${atY}" r="2.5"/><text x="${labelX}" y="${ly + 4.5}">${words}</text></g>`;
  };
  const nameOf = (item) => (byId[item.id] ? byId[item.id].title : item.name);

  for (const layer of stack) {
    const h = layer.mm * sy;
    marks[layer.id || layer.name] = { top: y, bottom: y + h };
    if (layer.fill) {
      art += rect(layer.x || 0, y, layer.w, h, layer.fill, 'rx="2" stroke="#24272a" stroke-opacity=".35"');
      label(X((layer.x || 0) + layer.w / 2), y + h / 2, `${nameOf(layer)} <tspan>${layer.mm} mm</tspan>`, layer.id);
    } else {
      label(X(6), y + h / 2, `${layer.name} <tspan>${layer.mm} mm</tspan>`);
    }
    for (const e of layer.extras || []) {
      const ey = y + e.at * sy, eh = e.mm * sy;
      art += rect(e.x, ey, e.w, eh, e.fill, 'rx="1.5" stroke="#24272a" stroke-opacity=".3"');
      if (named.has(e.id)) continue;
      named.add(e.id);
      label(X(e.x + e.w / 2), ey + eh / 2, `${nameOf(e)} <tspan>${e.mm} mm</tspan>`, e.id);
    }
    y += h;
  }
  const bottom = Math.max(y, lastLabel) + 40;
  const brace = (x, y1, y2, color, line1, line2) => phone ? '' : `<path d="M${x + 8} ${y1}H${x}V${y2}H${x + 8}" fill="none" stroke="${color}" stroke-width="2"/>
    <text x="${x - 8}" y="${(y1 + y2) / 2 - 3}" text-anchor="end" fill="${color}" font-weight="600">${line1}
      <tspan x="${x - 8}" dy="17" fill="${color}">${line2}</tspan></text>`;
  let extra = '', behind = '';

  if (build === 'desk') {
    const dialBottom = marks.Dial.bottom, insideBottom = marks.battery.bottom;
    const room = dialBottom + CASE_ROOM * sy;
    const need = (insideBottom - dialBottom) / sy;
    extra = `<path d="M${X(-17)} ${room}H${X(17)}" stroke="#c0392b" stroke-width="2" stroke-dasharray="7 5"/>
      ${brace(X(-17.5), dialBottom, room, '#2f7d4f', 'Room in a', `stock case: ${CASE_ROOM} mm`)}
      ${brace(X(-17.5), room + 4, insideBottom, '#c0392b', 'Too tall by', `${(need - CASE_ROOM).toFixed(1)} mm`)}`;
  } else {
    // The case walls, from the top of the bezel down to the case back.
    const wall = CASES[look.case].tone(62);
    const caseBottom = top + total * sy;
    behind = rect(-17.6, top, 4, caseBottom - top, wall, 'rx="3"') + rect(17.6, top, 4, caseBottom - top, wall, 'rx="3"');
    const target = top + TARGET_MM * sy;
    extra = `<path d="M${X(-21)} ${target}H${X(21)}" stroke="#2b5f8c" stroke-width="2" stroke-dasharray="7 5"/>
      <text x="${X(21)}" y="${target + 18}" text-anchor="end" fill="#2b5f8c" class="small">Your 10 mm limit</text>
      ${brace(X(-20.2), top, caseBottom, '#2f7d4f', 'Whole watch', `about ${total.toFixed(1)} mm`)}`;
  }
  return `<svg viewBox="0 0 ${phone ? 530 : 900} ${bottom}" role="img" aria-label="Side view of the ${build} build, about ${total.toFixed(1)} mm in all">
    <text x="${X(-16.5)}" y="${top - 14}" class="dim">12 ${phone ? 'side' : "o'clock side"}</text>
    <text x="${X(16.5)}" y="${top - 14}" class="dim" text-anchor="end">6 ${phone ? 'side' : "o'clock side"}</text>
    ${behind}${art}${extra}<g class="callouts">${labels}</g></svg>`;
}

// ------------------------------------------------------------- on the page

const TOP_VIEW = {
  desk: {
    title: 'On the desk, from above',
    note: 'Drawn at real size, about 6 times. The four wires to the screen are power, ground and the two I2C lines. ' +
      'Each button goes from a pin to ground. The buzzer needs the transistor between it and the board, with the diode across the buzzer.',
  },
  watch: {
    title: 'The ring board, from above',
    note: 'Drawn 14 times real size. Nothing on the board sits on top of the movement, so it adds nothing to the thickness. ' +
      'A rough layout, not a finished circuit. Not drawn: the programming pads (bare gold spots on the board) and about 20 tiny parts.',
  },
};

const SIDE_NOTE = {
  desk: () => `<b>These are ready-made boards, which is why they can't go in the case.</b> The XIAO has nearly the same main chip as the
    watch, and the same motion sensor. The GPS is a cheaper chip than the watch's. Their extra board, pins and USB port stack up
    about twice as tall as the room in a case. The watch puts its chips on one thin ring board, and most of the code carries over.`,
  watch: (total) => `<b>About ${total.toFixed(1)} mm thick: under your 10 mm.</b> Nothing stacks on the movement except the dial.
    The board wraps around it, and only a 1.8 mm battery goes underneath. <b>The desk's 0.66 inch screen does not
    fit.</b> A 0.32 inch one does, using a pocket in the case at 6, and so do LED digits. The Build steps tab compares them. Also, the movement's coin cell is under the battery, so changing it every few years means lifting the battery out.`,
};

let currentBuild = 'watch';
let shownLook = null;

function showParts(look) {
  shownLook = look;
  const el = (id) => document.getElementById(id);
  const desk = partsFor(look, 'desk'), watch = partsFor(look, 'watch');
  el('deskTotal').textContent = dollars(sumCost(desk));
  el('watchTotal').textContent = 'about ' + dollars(sumCost(watch));
  const isWatch = currentBuild === 'watch';
  const parts = isWatch ? watch : desk;
  for (const b of document.querySelectorAll('[data-build]')) b.setAttribute('aria-pressed', b.dataset.build === currentBuild);
  el('buildIntro').textContent = BUILDS[currentBuild].intro;
  el('opened').hidden = !isWatch;
  el('caseDrawing').innerHTML = isWatch ? caseDrawingSvg(watchLayers(look), parts) : '';
  dotsForPhone(el('caseDrawing'), parts, 235, 430, 15);
  el('topTitle').textContent = TOP_VIEW[currentBuild].title;
  el('topDrawing').innerHTML = isWatch ? boardSvg(parts) : deskSvg(look, parts);
  if (isWatch) dotsForPhone(el('topDrawing'), parts, 205, 490, 15, 500);
  else dotsForPhone(el('topDrawing'), parts, -30, 930, 27, 632, -30);
  el('topNote').textContent = TOP_VIEW[currentBuild].note;
  const total = watchStack(look).reduce((sum, layer) => sum + layer.mm, 0);
  el('sideNote').className = isWatch ? 'good' : 'warning';
  el('sideNote').innerHTML = SIDE_NOTE[currentBuild](total);
  el('sideView').innerHTML = sideViewSvg(currentBuild, look, parts);
  showPriceList(look);
  showCosts(look);
}

const wholeDollars = (n) => '$' + Math.round(n).toLocaleString('en-US');
// Only the prices beside the menus. Also used while pointing at an option.
function showCostNumbers(look) {
  const el = (id) => document.getElementById(id);
  const { choices, total } = watchCost(look);
  el('phoneTotal').textContent = 'about ' + wholeDollars(total);
  for (const tag of document.querySelectorAll('[data-cost]')) {
    const part = choices.find((p) => p.id === tag.dataset.cost);
    tag.textContent = part ? (part.id === 'crystal' ? 'crystal ' : '') + wholeDollars(partCost(part)) : 'included';
  }
  el('menuCost').innerHTML = `<span>Your choices</span><b>${wholeDollars(sumCost(choices))}</b><span>Total to build one</span><b>${wholeDollars(total)}</b>`;
}

function showCosts(look) {
  const el = (id) => document.getElementById(id);
  const { choices, rest, upfront, movement, total } = watchCost(look);
  const line = (name, detail, price) => `<li><span><b>${name}</b><small>${detail}</small></span><span>${wholeDollars(price)}</span></li>`;
  const chosen = {
    case: `${SHAPES[look.shape].label}, ${CASES[look.case].label.toLowerCase()}`, bezel: bezelMaterial(look).label, dial: `${DIALS[look.dial].label}, ${DIAL_STYLES[look.style].label.toLowerCase()}`,
    crystal: SHAPES[look.shape].barrel ? 'Sapphire, custom shape' : 'Sapphire, round', hands: HANDS[look.hands].label, strap: STRAPS[look.strap].label, dots: 'On the case',
  };
  el('choicesTotal').textContent = 'about ' + wholeDollars(sumCost(choices));
  el('choiceLines').innerHTML = choices.map((p) => line(CHOICE_PARTS[p.id], chosen[p.id], partCost(p))).join('') +
    (look.bezel === 'match' ? line('Bezel', 'Part of the case', 0) : '');
  el('buildTotal').textContent = 'about ' + wholeDollars(total);
  el('buildLines').innerHTML = line('Your choices', 'From the left', sumCost(choices)) + rest.map(([name, list]) => line(name, '', sumCost(list))).join('');
  el('steelWarning').hidden = look.case !== 'steel';
  showCostNumbers(look);

  const desk = sumCost(deskParts()) - movement;
  const row = (name, note, price) => `<tr><td>${name}<small>${note}</small></td><td class="price">${dollars(price)}</td></tr>`;
  const optional = upfront.filter((p) => p.optional), needed = upfront.filter((p) => !p.optional);
  el('upfrontCosts').innerHTML = `<h2>Upfront costs, paid once</h2>
    <p>These aren't in the total above. You pay them for the first watch, not for each one after.</p>
    <table><tbody>${row('Desk version and its tools', `Mostly bought already. The movement's ${dollars(movement)} is left out, because it goes in the watch.`, desk)}
      ${needed.map((p) => row(`<a href="${p.url}" target="_blank" rel="noopener">${p.name}</a>`, p.note || '', partCost(p))).join('')}</tbody>
      <tfoot><tr><th scope="row">Upfront total</th><td class="price">${dollars(desk + sumCost(needed))}</td></tr>
      ${optional.map((p) => `<tr class="optional"><td>Optional: <a href="${p.url}" target="_blank" rel="noopener">${p.name}</a><small>${p.note}</small></td><td class="price">+ ${dollars(partCost(p))}</td></tr>`).join('')}</tfoot></table>
    <p class="note">Most of these are my estimates. Shipping and tax are extra. The ring board's $100 is in the watch total. The smallest order is 5 boards with chips on 2, and the chips are priced for one, so allow $22 to $48 more for the second set. A second watch would then cost less.</p>`;
  showOptionPrices(look, total);
}

// Each choice in the menus says what it would add or take off.
function showOptionPrices(look, total) {
  for (const [id, [part, table]] of Object.entries(LOOK_MENUS)) {
    if (part === 'dial' || part === 'subdial') continue; // these change only the print
    for (const option of document.getElementById(id).options) {
      const more = Math.round(watchCost({ ...look, [part]: option.value }).total - total);
      option.textContent = table[option.value].label + (more ? ` (${more > 0 ? '+' : '-'}$${Math.abs(more)})` : '');
    }
  }
}

function showPriceList(look) {
  const el = (id) => document.getElementById(id);
  const which = el('listBuild').value;
  el('priceList').innerHTML = priceListHtml(listedParts(look, which), listedSections(which), el('groupBy').value, el('sortBy').value);
}

PHONE.addEventListener('change', () => { if (shownLook) showParts(shownLook); });

(function setUpParts() {
  const section = document.getElementById('parts');
  const button = document.getElementById('openCase');
  if (location.hash === '#desk') currentBuild = 'desk'; // a link straight to the desk build
  document.getElementById('listBuild').value = currentBuild;
  button.addEventListener('click', () => {
    const closed = section.classList.toggle('closed');
    button.textContent = closed ? 'Open the case' : 'Close the case';
  });
  for (const b of document.querySelectorAll('[data-build]')) {
    b.addEventListener('click', () => {
      currentBuild = b.dataset.build;
      const list = document.getElementById('listBuild');
      if (list.value !== 'both') list.value = currentBuild; // the price list follows, unless it shows both
      if (shownLook) showParts(shownLook);
    });
  }
  for (const id of ['listBuild', 'groupBy', 'sortBy']) {
    document.getElementById(id).addEventListener('change', () => { if (shownLook) showPriceList(shownLook); });
  }
  // Pointing at a part lights it up in the drawings and the list.
  section.addEventListener('pointerover', (e) => {
    const over = e.target.closest('[data-part]');
    for (const el of section.querySelectorAll('[data-part]')) {
      el.classList.toggle('lit', !!over && el.dataset.part === over.dataset.part);
    }
  });
})();
