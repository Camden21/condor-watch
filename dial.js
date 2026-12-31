// dial.js - draws the physical watch: case, strap, dial and hands.
// Everything is in millimeters with 0,0 at the center of the dial, so these
// numbers can be used for a real case. Angles are clockwise from 12 o'clock.

const WATCH = {
  viewWidth: 54,
  viewHeight: 84,
  name: 'CONDOR',      // optional small text under 12 o'clock
  bezelOuter: 18.9,
  bezelFlat: 18.1,     // inside the polished edge
  dialRadius: 15.9,
  pixel: 0.157,        // window pixel size, assumed; check against the real part
  windowTop: 7,
  hourHand: 9.2,
  minuteHand: 13.6,
};
WATCH.windowWidth = LCD_WIDTH * WATCH.pixel;
WATCH.windowHeight = LCD_HEIGHT * WATCH.pixel;

// ---------------------------------------------------------- design options

// lit/ground are the two colors of the 1-bit window. strap is the color of a
// rubber strap made to match the dial.
const DIALS = {
  blue:   { label: 'Midnight blue', center: '#2c4a66', edge: '#0c1826', stripe: 0.055, print: '#dfe5ea', lit: '#dde1d8', ground: '#122234', strap: '#1d3247' },
  green:  { label: 'Fairway green', center: '#2f5344', edge: '#0c1c16', stripe: 0.055, print: '#e2e8e0', lit: '#dde1d8', ground: '#12271f', strap: '#22402f' },
  royal:  { label: 'Royal blue',    center: '#1f57c8', edge: '#0f2f86', stripe: 0.03, print: '#f3f6fa', lit: '#eef1ec', ground: '#0a1f57', strap: '#17409c' },
  slate:  { label: 'Slate gray',    center: '#747a7f', edge: '#26292c', stripe: 0.045, print: '#eceeed', lit: '#e6e9e4', ground: '#1c1f21', strap: '#2b2e31' },
  black:  { label: 'Black',         center: '#34373a', edge: '#0c0d0e', stripe: 0.045, print: '#e4e4e0', lit: '#dde1d8', ground: '#17191b', strap: '#222426' },
  graphite: { label: 'Graphite, red accents', center: '#3b3e42', edge: '#101113', stripe: 0.04, print: '#e6e6e2', lit: '#dde1d8', ground: '#17191b', strap: '#97272a', accent: '#d8342c' },
  silver: { label: 'Silver',        center: '#f1f1ec', edge: '#c3c5c3', stripe: 0.07,  print: '#33383d', lit: '#23272b', ground: '#dcddd8', strap: '#a9acab', light: true },
  cream:  { label: 'Cream',         center: '#f6efdd', edge: '#d8ccb0', stripe: 0.06,  print: '#2e2a26', lit: '#2a2622', ground: '#e9e0ca', strap: '#b7a788', light: true },
  // Our own turquoise: a famous jeweler owns a very similar blue as a trademark.
  turquoise: { label: 'Lagoon turquoise', center: '#7fd0c8', edge: '#4fa8a4', stripe: 0.05, print: '#12363a', lit: '#ffffff', ground: '#5fb5b0', strap: '#1c4a4d', light: true },
  creamGold: { label: 'Cream and gold', center: '#f8f1e0', edge: '#dccfb2', stripe: 0.05, print: '#4a3524', lit: '#2a2622', ground: '#e9e0ca', strap: '#5b4230', light: true, gold: true },
  racing: { label: 'Racing charcoal, orange', center: '#33373a', edge: '#0f1112', stripe: 0.04, print: '#f0efe9', lit: '#dde1d8', ground: '#17191b', strap: '#202224', accent: '#f26a1b' },
};

const clampLight = (l) => Math.max(18, Math.min(98, l));
const STEEL = (l) => `hsl(212 6% ${clampLight(l).toFixed(1)}%)`;
const GOLD = (l) => `hsl(41 48% ${(clampLight(l) * 0.72).toFixed(1)}%)`;
const BLUED = (l) => `hsl(218 58% ${(clampLight(l) * 0.46).toFixed(1)}%)`;

// tone turns a steel lightness (18-98) into this material's color.
// brushed is how strongly the brushing shows; resin has none.
const CASES = {
  steel:      { label: 'Stainless steel', brushed: 1, tone: STEEL },
  blackResin: { label: 'Black resin', brushed: 0, tone: (l) => `hsl(215 7% ${(6 + clampLight(l) * 0.2).toFixed(1)}%)` },
  slateNylon: { label: 'Slate nylon', brushed: 0, grain: true, tone: (l) => `hsl(210 5% ${(11 + (clampLight(l) / 100) ** 1.7 * 44).toFixed(1)}%)` },
  grayNylon:  { label: 'Gray nylon', brushed: 0, tone: (l) => `hsl(212 4% ${(16 + clampLight(l) * 0.46).toFixed(1)}%)` },
  sandResin:  { label: 'Sand resin', brushed: 0, tone: (l) => `hsl(38 20% ${(38 + clampLight(l) * 0.4).toFixed(1)}%)` },
};

// The bezel ring, when it isn't the same as the case. Ceramic is glossy, so its light and dark parts are far apart.
const ceramic = (hue, strength, dark, light) => (l) => `hsl(${hue} ${strength}% ${(dark + ((clampLight(l) - 18) / 80) ** 2 * (light - dark)).toFixed(1)}%)`;
const BEZELS = {
  match:        { label: 'Same as the case' },
  steelRing:    { label: 'Steel ring', brushed: 1, tone: STEEL },
  blackCeramic: { label: 'Black ceramic', ceramic: true, brushed: 0, tone: ceramic(215, 8, 5, 44) },
  greenCeramic: { label: 'Green ceramic', ceramic: true, brushed: 0, tone: ceramic(155, 38, 9, 42) },
  grayCeramic:  { label: 'Gray ceramic', ceramic: true, brushed: 0, tone: ceramic(212, 5, 30, 74) },
  whiteCeramic: { label: 'White ceramic', ceramic: true, brushed: 0, tone: ceramic(40, 14, 74, 99) },
  // Matte, with raised polished marks in the same color: one for each hole, 18 at the top
  holes:        { label: 'Matte gray ceramic, raised holes 3 to 18', ceramic: true, brushed: 0, raised: ['#5b6065', '#d3d8dc', '#858c92'], tone: ceramic(210, 5, 26, 82) },
  holesBlue:    { label: 'Matte blue ceramic, raised holes 3 to 18', ceramic: true, brushed: 0, raised: ['#1f3a63', '#c3d0e2', '#5f7ba3'], tone: ceramic(215, 48, 14, 62) },
  holesGloss:   { label: 'Glossy blue ceramic, silver holes 3 to 18', ceramic: true, gloss: true, brushed: 0, raised: ['#0f3a98', '#edf0f2', '#9aa5b0'], tone: ceramic(220, 72, 14, 66) },
  holesBlack:   { label: 'Matte black ceramic, raised holes 3 to 18', ceramic: true, brushed: 0, raised: ['#1d1f21', '#8d9499', '#3d4246'], tone: ceramic(210, 5, 8, 52) },
};
const bezelMaterial = (look) => (BEZELS[look.bezel] && BEZELS[look.bezel].tone ? BEZELS[look.bezel] : CASES[look.case]);

const STRAPS = {
  links:        { label: 'Three-row bracelet' },  // same material as the case
  bracelet:     { label: 'Integrated bracelet' },  // same material as the case
  rubber:       { label: 'Black rubber', rubber: '#202224' },
  rubberDial:   { label: 'Rubber in dial color' },
  leather:      { label: 'Brown alligator leather', leather: '#6b4128', thread: '#d9c3a0' },
  leatherBlack: { label: 'Black alligator leather', leather: '#27262a', thread: '#77757a' },
  rubberSand:   { label: 'Sand rubber', rubber: '#a8977a' },
  rubberRed:    { label: 'Red rubber', rubber: '#97272a' },
};

// The accent color on the top pusher. The Clubhouse and Tonneau dials keep a plain one.
const ACCENT = '#e9b52c';

const DIAL_STYLES = {
  baton:   { label: 'Baton markers' },
  fairway: { label: 'Fairway stripes, baton markers' },
  roman:   { label: 'Roman numerals' },
  bridges: { label: 'Printed bridges, big 12' },  // looks like a see-through movement; it's only print
  chrono:  { label: 'Chronograph sub-dials' },
  sandpiper: { label: 'Sandpiper, hole 11, big 12' },
  plain: { label: 'Plain, baton markers' },
  dimples: { label: 'Golf ball dimples, baton markers' },
  racing: { label: 'Racing: big numbers, bold track' },
  classic: { label: 'Classic: slim markers' },
  field: { label: 'Field: big 12, 3 and 9' },
  sunray: { label: 'Sunray, baton markers' },
  pips: { label: 'Round glowing markers' },
};

// Outlines of the bezel: a list of points at about radius r.
const ring = (count) => (r) => Array.from({ length: count }, (_, i) => polar(i * 360 / count, r));
const softSquare = (r) => Array.from({ length: 72 }, (_, i) => {
  const [x, y] = polar(i * 5, 1);
  const k = 0.947 * r / (x ** 4 + y ** 4) ** 0.25;
  return [x * k, y * k];
});

// A barrel: taller than wide, the sides bulging, the ends a little narrower.
const barrel = (r) => Array.from({ length: 96 }, (_, i) => {
  const t = i * 2 * Math.PI / 96, s = Math.sin(t), c = -Math.cos(t), n = 2.7;
  const k = (Math.abs(s) ** n + Math.abs(c) ** n) ** (-1 / n);
  const y = c * k * r * 1.1;
  return [s * k * r * (1 - 0.2 * (y / (r * 1.1)) ** 2), y];
});

// strap: where it starts (mm from the center) and its width there.
// pusher: how far out the two pushers sit.
const SHAPES = {
  cushion: {
    label: 'Cushion, 12-sided bezel', bezel: ring(12), strap: { start: 21, width: 25.4 }, pusher: 20.5,
    path: 'M-13-21L13-21C17.2-19.5 19.5-11.5 19.5 0C19.5 11.5 17.2 19.5 13 21L-13 21C-17.2 19.5-19.5 11.5-19.5 0C-19.5-11.5-17.2-19.5-13-21Z',
  },
  cushionRound: { // the cushion case with a plain round bezel
    label: 'Cushion, round bezel', bezel: ring(120), strap: { start: 21, width: 25.4 }, pusher: 20.5,
    path: 'M-13-21L13-21C17.2-19.5 19.5-11.5 19.5 0C19.5 11.5 17.2 19.5 13 21L-13 21C-17.2 19.5-19.5 11.5-19.5 0C-19.5-11.5-17.2-19.5-13-21Z',
  },
  round: {
    label: 'Round with lugs', bezel: ring(72), strap: { start: 16.5, width: 19.4 }, pusher: 19.2, lugs: true,
    path: 'M0-20A20 20 0 0 1 0 20A20 20 0 0 1 0-20Z',
  },
  // A bigger round case, so the bezel can be twice as wide. 42 mm across. No 3D files yet.
  roundWide: {
    label: 'Round, wide bezel', bezel: (r) => ring(120)(r + 1.9), strap: { start: 17.5, width: 20 }, pusher: 20.5, out: 1.5, lugs: true,
    wide: { outer: 20.8, field: 20.25, inner: 16.3, numbers: 2.15 },
    path: 'M0-21A21 21 0 0 1 0 21A21 21 0 0 1 0-21Z',
  },
  square: {
    label: 'Soft square', bezel: softSquare, strap: { start: 21, width: 25 }, pusher: 21.7,
    path: 'M-12.5-21H12.5C17.5-21 19.5-19 19.5-14V14C19.5 19 17.5 21 12.5 21H-12.5C-17.5 21-19.5 19-19.5 14V-14C-19.5-19-17.5-21-12.5-21Z',
  },
  // step: a line around the side at mid-height, so it reads as two layers.
  // inserts: two round inserts in the bezel, at 12 (over the GPS antenna) and 6 (over the screen).
  tonneau: {
    label: 'Tonneau (barrel)', bezel: barrel, strap: { start: 21.5, width: 24.5 }, pusher: 21.7, step: true, inserts: true,
    // each side is one arc, widest at 3 and 9, with small rounded corners
    path: 'M-11.4-22.7Q0-23.3 11.4-22.7Q13.4-22.45 14.1-20.85A43 43 0 0 1 14.1 20.85Q13.4 22.45 11.4 22.7Q0 23.3-11.4 22.7Q-13.4 22.45-14.1 20.85A43 43 0 0 1-14.1-20.85Q-13.4-22.45-11.4-22.7Z',
  },
};

// half(s, length, w) is the outline of one side of a hand (s is -1 or 1),
// pointing up from 0,0. lume is its luminous strip, or null for none.
const strip = (w, length) => [[-w, -length + 1], [w, -length + 1], [w, -3], [-w, -3]];
const leafEdge = (s, length, w) => Array.from({ length: 21 }, (_, i) =>
  [s * (0.14 + w * Math.sin(Math.PI * (i / 20) ** 0.8)) * (i === 20 ? 0 : 1), -0.8 - (length - 0.8) * i / 20]);
const halfCircle = (s, y, r, from, to) => Array.from({ length: 17 }, (_, i) => {
  const a = (from + (to - from) * i / 16) * Math.PI / 180; // 0 = bottom, 180 = top
  return [s * r * Math.sin(a), y + r * Math.cos(a)];
});
const HANDS = {
  baton: {
    label: 'Baton',
    half: (s, length, w) => [[0, 2.6], [s * w, 2.6], [s * w, 0], [s * w * 0.72, -length + 0.5], [0, -length]],
    lume: (length, w) => strip(w * 0.34, length),
  },
  dauphine: {
    label: 'Dauphine',
    half: (s, length, w) => [[0, 2.8], [s * w * 1.75, -0.8], [0, -length]],
    lume: (length, w) => [[-w * 0.6, -2.6], [0, -length + 2.2], [w * 0.6, -2.6]],
  },
  leaf: {
    label: 'Leaf',
    half: (s, length, w) => [[0, 2.6], [s * 0.2, 2.6], ...leafEdge(s, length, w * 1.25), [0, -length]],
    lume: (length, w) => strip(w * 0.22, length * 0.86),
  },
  // Our own field-watch hands: a round glowing spot on the hour hand, so the two are easy to tell apart.
  beacon: {
    label: 'Beacon',
    half: (s, length, w) => (length > 11
      ? [[0, 2.6], [s * w * 0.9, 2.6], [s * w * 0.9, -length + 1.3], [0, -length]]
      : [[0, 2.6], [s * w * 0.75, 2.6], [s * w * 0.75, -length + 3.8], ...halfCircle(s, -length + 2.7, 1.3, 33, 158), [0, -length]]),
    lume: (length, w) => (length > 11 ? strip(w * 0.42, length - 0.6)
      : Array.from({ length: 24 }, (_, i) => { const [x, y] = polar(i * 15, 0.9); return [x, y - length + 2.7]; })),
  },
  breguet: {
    label: 'Breguet (no glow)',
    half: (s, length, w) => {
      const y = -length * 0.72, r = 0.45 + w * 0.75, hole = r - 0.34;
      return [[0, 2.8], [s * 0.24, 2.8], [s * 0.2, y + r], ...halfCircle(s, y, r, 12, 168),
        [s * 0.16, y - r], [0, -length], [0, y - hole], ...halfCircle(s, y, hole, 180, 0)];
    },
    lume: () => null,
  },
};

// The gallery. Each one is a starting point; the menus change single parts.
// A dark circle printed at 6, chronograph style. The screen hides inside it,
// which lets a light dial show light text (a "panda" dial).
const SUBDIALS = {
  none: { label: 'None' },
  dark: { label: 'Dark circle at 6 (panda)' },
};
const SUB = { y: 9.6, r: 5.9 }; // just covers the screen's corners

// Light text needs something dark behind the screen: a dark dial, or the sub-dial.
const darkBehindScreen = (look) => !DIALS[look.dial].light || look.subdial === 'dark';

function subDialSvg(look) {
  if (look.subdial !== 'dark') return '';
  const colors = DIALS[look.dial];
  const fill = colors.light ? colors.print : colors.edge;
  const edge = colors.light ? '#9a9ea3' : colors.print;
  let rings = ''; // fine circular grain, as on real sub-dials
  for (let r = 0.6; r < SUB.r; r += 0.32) {
    rings += `<circle cy="${SUB.y}" r="${r.toFixed(2)}" fill="none" stroke="#fff" stroke-width=".05" opacity=".07"/>`;
  }
  return `<circle cy="${SUB.y + 0.12}" r="${SUB.r + 0.2}" fill="#000" opacity=".25"/>` +
    `<circle cy="${SUB.y}" r="${SUB.r}" fill="${fill}"/>${rings}` +
    `<circle cy="${SUB.y}" r="${SUB.r - 0.1}" fill="none" stroke="${edge}" stroke-width=".16" opacity=".8"/>` +
    `<text y="${SUB.y + 4.75}" text-anchor="middle" font-size="1.05" letter-spacing=".18" font-family="system-ui, sans-serif" fill="${edge}">YDS</text>`;
}

const DESIGNS = [
  { name: 'Clubhouse',   shape: 'cushion', style: 'roman', hands: 'baton',    dial: 'green',  case: 'steel',      strap: 'rubberDial' },
  { name: 'Ridgeline',   shape: 'cushionRound', style: 'field', hands: 'beacon', dial: 'green', case: 'steel', strap: 'rubberDial' },
  { name: 'Slate', shape: 'cushionRound', style: 'sunray', hands: 'baton', dial: 'slate', case: 'slateNylon', bezel: 'holes', strap: 'rubber' },
  { name: 'Slate Green', shape: 'cushionRound', style: 'sunray', hands: 'baton', dial: 'green', case: 'slateNylon', bezel: 'holes', strap: 'rubberDial' },
  { name: 'Marshal Slate', shape: 'roundWide', style: 'plain', hands: 'baton', dial: 'slate', case: 'slateNylon', bezel: 'holes', strap: 'rubber' },
  { name: 'Marshal Black', shape: 'roundWide', style: 'plain', hands: 'baton', dial: 'black', case: 'blackResin', bezel: 'holes', strap: 'rubber' },
  { name: 'Marshal Green', shape: 'roundWide', style: 'plain', hands: 'baton', dial: 'green', case: 'blackResin', bezel: 'holes', strap: 'rubber' },
  { name: 'Marshal Blue', shape: 'roundWide', style: 'plain', hands: 'baton', dial: 'black', case: 'blackResin', bezel: 'holesBlue', strap: 'rubber' },
  { name: 'Marshal Blue Dial', shape: 'roundWide', style: 'plain', hands: 'baton', dial: 'blue', case: 'blackResin', bezel: 'holesBlue', strap: 'rubber' },
  { name: 'Marshal Blue Gray', shape: 'roundWide', style: 'plain', hands: 'baton', dial: 'slate', case: 'slateNylon', bezel: 'holesBlue', strap: 'rubber' },
  { name: 'Bluebird', shape: 'roundWide', style: 'pips', hands: 'beacon', dial: 'royal', case: 'steel', bezel: 'holesGloss', strap: 'links' },
  { name: 'Bluebird Sport', shape: 'roundWide', style: 'pips', hands: 'beacon', dial: 'royal', case: 'steel', bezel: 'holesGloss', strap: 'rubberDial' },
  { name: 'Tonneau',     shape: 'tonneau', style: 'bridges', hands: 'baton',  dial: 'graphite', case: 'blackResin', strap: 'rubberRed' },
  { name: 'Sandpiper',   shape: 'tonneau', style: 'sandpiper', hands: 'baton', dial: 'graphite', case: 'blackResin', strap: 'rubberSand' },
  { name: 'Sandpiper Green', shape: 'tonneau', style: 'sandpiper', hands: 'leaf', dial: 'green', case: 'steel', strap: 'rubber' },
  { name: 'Ironworks',   shape: 'cushion', style: 'bridges', hands: 'baton', dial: 'racing', case: 'steel', strap: 'rubber' },
  { name: 'Lagoon',      shape: 'cushionRound', style: 'plain', hands: 'baton', dial: 'turquoise', case: 'steel', strap: 'bracelet' },
  { name: 'Lagoon Dimple', shape: 'cushionRound', style: 'dimples', hands: 'baton', dial: 'turquoise', case: 'steel', strap: 'rubberDial' },
  { name: 'Back Nine',   shape: 'cushionRound', style: 'racing', hands: 'baton', dial: 'racing', case: 'blackResin', strap: 'rubber' },
  { name: 'Gold Tee',    shape: 'cushionRound', style: 'classic', hands: 'dauphine', dial: 'creamGold', case: 'steel', strap: 'leather', subdial: 'dark' },
  { name: 'Clubhouse Sport', shape: 'cushionRound', style: 'fairway', hands: 'baton', dial: 'green', case: 'steel',  strap: 'rubberDial' },
  { name: 'Bunker', shape: 'cushionRound', style: 'fairway', hands: 'baton', dial: 'cream', case: 'steel', strap: 'rubberSand' },
  { name: 'Links', shape: 'cushionRound', style: 'fairway', hands: 'baton', dial: 'green', case: 'sandResin', strap: 'rubberSand' },
  { name: 'Twilight', shape: 'cushionRound', style: 'fairway', hands: 'baton', dial: 'black', case: 'blackResin', strap: 'rubber' },
  { name: 'Nineteenth', shape: 'round', style: 'fairway', hands: 'dauphine', dial: 'green', case: 'steel', strap: 'leather' },
  { name: 'Member', shape: 'round', style: 'baton', hands: 'leaf', dial: 'cream', case: 'steel', strap: 'leatherBlack' },
  { name: 'Scorecard', shape: 'round', style: 'chrono', hands: 'dauphine', dial: 'cream', case: 'steel', strap: 'leather', subdial: 'dark' },
  { name: 'Range', shape: 'square', style: 'fairway', hands: 'baton', dial: 'green', case: 'blackResin', strap: 'rubber' },
];

const LUME = '#dfe6cf';
const GLOW = '#8dffc4';
const LIGHT_FROM = 315; // the light comes from the upper left

// ---------------------------------------------------------------- helpers

function polar(angle, r) {
  const a = angle * Math.PI / 180;
  return [r * Math.sin(a), -r * Math.cos(a)];
}
const xy = (p) => p.map((v) => v.toFixed(3)).join(',');
const polygon = (points, fill, extra = '') =>
  `<polygon points="${points.map(xy).join(' ')}" fill="${fill}" ${extra}/>`;
const facing = (angle) => Math.cos((angle - LIGHT_FROM) * Math.PI / 180);

// Repeatable "random" numbers, so the brushing looks the same every time.
function noise(seed) {
  const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function brushing(x0, x1, y0, y1) {
  let out = '';
  for (let x = x0, i = 0; x < x1; x += 0.11, i++) {
    const tone = noise(i) < 0.5 ? '#fff' : '#000';
    out += `<path d="M${x.toFixed(2)} ${y0}V${y1}" stroke="${tone}" stroke-width=".07" opacity="${(noise(i + 900) * 0.16).toFixed(3)}"/>`;
  }
  return out;
}

// --------------------------------------------------------- case and straps

// Half the strap's width at y mm from the center, and its outline on both sides.
const strapHalf = ({ start, width }, y) => width / 2 * (1 - (y - start) * 0.0095);
function strapPath(strap, inset = 0) {
  const a = strapHalf(strap, strap.start) - inset, b = strapHalf(strap, 42) - inset;
  return [-1, 1].map((s) =>
    `M${-a} ${s * strap.start}L${-b} ${s * 42}H${b}L${a} ${s * strap.start}Z`).join('');
}

function braceletSvg(strap, { tone, brushed }) {
  const k = strap.width / 25.4;
  let out = `<path d="${strapPath(strap, 0.5)}" fill="${tone(20)}"/>`;
  for (const side of [-1, 1]) {
    for (let i = Math.ceil((42 - strap.start) / 4.75) - 1; i >= 0; i--) {
      const near = strap.start + i * 4.75;
      const width = 2 * strapHalf(strap, near);
      const y = side > 0 ? near : -near - 4.1;
      const gapY = side > 0 ? near + 3.5 : -near - 5.4;
      for (const x of [-width * 0.27, width * 0.27]) {
        out += `<rect x="${x - 2.1 * k}" y="${gapY}" width="${4.2 * k}" height="1.9" rx=".5" fill="url(#smallLink)" stroke="${tone(24)}" stroke-width=".12"/>`;
      }
      out += `<rect x="${-width / 2}" y="${y}" width="${width}" height="4.1" rx=".75" fill="url(#link)" stroke="${tone(34)}" stroke-width=".14"/>`;
      out += `<rect x="${-width / 2 + 0.3}" y="${y + 0.2}" width="${width - 0.6}" height=".28" rx=".14" fill="#fff" opacity="${brushed ? 0.6 : 0.12}"/>`;
    }
  }
  if (brushed) out += `<g clip-path="url(#strapClip)">${brushing(-12.6, 12.6, -42, 42)}</g>`;
  return out;
}

// Three rows of links: brushed on the outside, polished in the middle.
function linksSvg(strap, { tone }) {
  let out = `<path d="${strapPath(strap)}" fill="${tone(16)}"/>`;
  const pitch = 3.3;
  for (const side of [-1, 1]) {
    for (let i = 0; strap.start + i * pitch < 43; i++) {
      const near = strap.start + i * pitch, half = strapHalf(strap, near), middle = half * 0.46;
      const y = (d) => (side > 0 ? near + d : -near - d - pitch + 0.14);
      for (const s of [-1, 1]) {
        const x = s < 0 ? -half : middle + 0.07;
        out += `<rect x="${x.toFixed(2)}" y="${y(0).toFixed(2)}" width="${(half - middle - 0.07).toFixed(2)}" height="${pitch - 0.14}" rx=".35" fill="url(#link)"/>`;
        for (let k = 0.25; k < half - middle - 0.2; k += 0.3) out += `<path d="M${(x + k).toFixed(2)} ${(y(0) + 0.12).toFixed(2)}v${pitch - 0.4}" stroke="${noise(k * 40 + i * 7) > 0.5 ? '#fff' : '#000'}" stroke-width=".07" opacity="${(0.05 + noise(k * 90 + i) * 0.09).toFixed(2)}"/>`;
      }
      out += `<rect x="${(-middle).toFixed(2)}" y="${y(pitch / 2).toFixed(2)}" width="${(2 * middle).toFixed(2)}" height="${pitch - 0.14}" rx=".35" fill="url(#link)"/>` + // a soft polish, a little darker toward the bottom edge
        `<rect x="${(-middle).toFixed(2)}" y="${y(pitch / 2).toFixed(2)}" width="${(2 * middle).toFixed(2)}" height="${pitch - 0.14}" rx=".35" fill="url(#smallLink)" opacity=".3"/>`;
    }
  }
  return `<g clip-path="url(#strapClip)">${out}<path d="${strapPath(strap)}" fill="url(#strapShade)" opacity=".5"/></g>`;
}

// A line down the strap at a fraction of its half width, on both sides.
function strapLines(strap, fraction, shift, extra) {
  const a = strapHalf(strap, strap.start) * fraction, b = strapHalf(strap, 42) * fraction;
  return `<path d="M${-a + shift} ${strap.start}L${-b + shift} 42M${a + shift} ${strap.start}L${b + shift} 42" fill="none" ${extra}/>`;
}

const bothEnds = (half) => `<g>${half}</g><g transform="rotate(180)">${half}</g>`;

// A molded strap that continues the case: soft edges and a ribbed center.
function rubberSvg(strap, color) {
  let half = strapLines(strap, 0.57, 0, 'stroke="#000" stroke-width=".45" opacity=".5"');
  half += strapLines(strap, 0.57, 0.35, 'stroke="#fff" stroke-width=".16" opacity=".16"');
  for (let y = strap.start + 2.4; y < 42; y += 2.15) {
    const w = strapHalf(strap, y) * 0.49;
    half += `<rect x="${-w}" y="${y}" width="${2 * w}" height=".5" rx=".25" opacity=".42"/>`;
    half += `<rect x="${-w}" y="${y + 0.5}" width="${2 * w}" height=".13" fill="#fff" opacity=".13"/>`;
  }
  return `<path d="${strapPath(strap)}" fill="${color}"/><path d="${strapPath(strap)}" fill="url(#strapShade)"/>${bothEnds(half)}`;
}

// Glossy alligator pattern: big, squarish scales down the middle, small round
// ones toward the edges, with dark creases between them and stitched edges.
function leatherSvg(strap, { leather, thread }) {
  const step = 3.1;
  const bumpy = (seed, size) => (noise(seed) - 0.5) * size;
  // One padded scale: rounded corners, lit at the upper left, darker below
  const scale = (points, round) => {
    const d = `M${points.map(xy).join('L')}Z`;
    return `<path d="${d}" fill="${leather}" stroke="${leather}" stroke-width="${round}" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="url(#scaleShine)" stroke="url(#scaleShine)" stroke-width="${round}" stroke-linejoin="round"/>`;
  };
  const scales = (side) => {
    let out = '';
    const cuts = [-0.55, -0.18, 0.18, 0.55];
    // Corners are shared between neighbors, so the creases run on like real ones
    const corner = (row, c) => {
      const y = strap.start - 0.6 + row * step + bumpy(row * 13 + c * 5 + side, 0.7);
      return [cuts[c] * strapHalf(strap, y) + bumpy(row * 17 + c * 3 + side + 40, 0.7), y];
    };
    const gap = 0.36;
    for (let row = 0; strap.start + (row - 1) * step < 42; row++) {
      for (let c = 0; c < 3; c++) {
        const [a, b, d, e] = [corner(row, c), corner(row, c + 1), corner(row + 1, c + 1), corner(row + 1, c)];
        out += scale([[a[0] + gap, a[1] + gap], [b[0] - gap, b[1] + gap], [d[0] - gap, d[1] - gap], [e[0] + gap, e[1] - gap]], 0.5);
      }
    }
    const small = step / 2;
    for (const s of [-1, 1]) {
      for (let row = 0; strap.start + (row - 1) * small < 42; row++) {
        for (let c = 0; c < 2; c++) {
          const y = strap.start + (row + (c ? 0.5 : 0)) * small + bumpy(row * 7 + c + s + side, 0.25);
          const half = strapHalf(strap, y), x = s * half * (c ? 0.89 : 0.69);
          const w = half * 0.095 - 0.32, h = small / 2 - 0.36;
          out += scale([[x - w, y - h * 0.6], [x, y - h], [x + w, y - h * 0.6], [x + w, y + h * 0.6], [x, y + h], [x - w, y + h * 0.6]], 0.5);
        }
      }
    }
    return out + strapLines(strap, 0.91, 0, `stroke="${thread}" stroke-width=".26" stroke-dasharray=".95 .55" stroke-linecap="round"`);
  };
  return `<radialGradient id="scaleShine" cx=".38" cy=".3" r=".8"><stop stop-color="#fff" stop-opacity=".26"/><stop offset=".5" stop-color="#fff" stop-opacity=".04"/><stop offset=".55" stop-opacity=".02"/><stop offset="1" stop-opacity=".3"/></radialGradient>` +
    `<path d="${strapPath(strap)}" fill="${leather}"/><path d="${strapPath(strap)}" opacity=".5"/>` +
    `<g clip-path="url(#strapClip)"><g>${scales(1)}</g><g transform="rotate(180)">${scales(2)}</g></g>` +
    `<path d="${strapPath(strap)}" fill="url(#strapShade)"/>`;
}

function strapSvg(look) {
  const { strap } = SHAPES[look.shape];
  const kind = STRAPS[look.strap];
  if (kind.leather) return leatherSvg(strap, kind);
  if (look.strap === 'links') return linksSvg(strap, CASES[look.case]);
  if (look.strap === 'bracelet') return braceletSvg(strap, CASES[look.case]);
  return rubberSvg(strap, kind.rubber || DIALS[look.dial].strap);
}

// Four lugs that hold the strap of a round case
function lugsSvg(shape) {
  let out = '';
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const p = (x, y) => `${sx * x} ${sy * y}`;
      if (shape.wide) { // fuller, and they flow out of the case
        out += `<path d="M${p(10.1, 12)}L${p(10.1, 23.3)}Q${p(10.1, 24.1)} ${p(10.9, 24.1)}L${p(13.2, 23.9)}Q${p(14.3, 23.7)} ${p(14.7, 22.4)}Q${p(15.9, 16)} ${p(19.2, 8.4)}L${p(12, 7)}Z" fill="url(#caseTop)" stroke="url(#caseEdge)" stroke-width=".4"/>` +
          `<path d="M${p(13.9, 23.5)}Q${p(15, 16.6)} ${p(18, 9.6)}" fill="none" stroke="${sx < 0 || sy < 0 ? '#fff' : '#000'}" stroke-width=".22" opacity=".28"/>`;
        continue;
      }
      out += `<path d="M${p(9.9, 12)}L${p(9.9, 22.4)}Q${p(9.9, 23.4)} ${p(10.9, 23.4)}L${p(11.3, 23.4)}Q${p(12.4, 23.2)} ${p(12.9, 21.4)}L${p(17.6, 9.5)}Z" fill="url(#caseTop)" stroke="url(#caseEdge)" stroke-width=".4"/>`;
    }
  }
  return out;
}

// Tiny specks, so a matte surface doesn't look like flat color. Two paths, to keep the drawing small.
function specks(count, place, strength = 1) {
  let light = '', dark = '';
  for (let i = 0; i < count; i++) {
    const d = `M${xy(place(noise(i), noise(i + 5000)))}h.01`;
    if (i % 2) light += d; else dark += d;
  }
  return `<path d="${light}" stroke="#fff" stroke-width=".13" stroke-linecap="round" opacity="${0.1 * strength}"/><path d="${dark}" stroke="#000" stroke-width=".13" stroke-linecap="round" opacity="${0.17 * strength}"/>`;
}

// A wide matte ring with raised, polished marks for the 18 holes, and a fine grip around the outside.
const RAISED = { outer: 18.9, field: 18.3, inner: 16.45, numbers: 1.22 }; // the outside matches the 3D file
function raisedBezelSvg({ tone: own, gloss, raised: [matte, bright, deep] }, WIDE) {
  const tone = gloss ? STEEL : own; // the glossy one is a ceramic ring inside a silver edge
  const band = (r0, r1, color, extra = '') => `<circle r="${(r0 + r1) / 2}" fill="none" stroke="${color}" stroke-width="${r1 - r0}" ${extra}/>`;
  let out = `<circle r="${WIDE.outer}" cx=".3" cy=".6" opacity=".45" filter="url(#soft)"/><circle r="${WIDE.outer}" fill="${tone(40)}"/>`;
  for (let a = 0; a < 360; a += 3) {
    out += polygon([polar(a, WIDE.outer), polar(a + 1.7, WIDE.outer), polar(a + 1.7, WIDE.field), polar(a, WIDE.field)], tone(56 + 40 * facing(a)));
  }
  out += band(WIDE.field - 0.12, WIDE.field + 0.05, '#0c0d0e', 'opacity=".75"') + band(WIDE.inner, WIDE.field - 0.1, matte);
  for (let a = 0; a < 360; a += 2) { // soft light across the matte part
    const light = Math.cos(2 * (a - LIGHT_FROM) * Math.PI / 180) * 0.1 + facing(a) * 0.09;
    out += `<path d="M${xy(polar(a, WIDE.inner))}L${xy(polar(a, WIDE.field - 0.1))}" stroke="${light > 0 ? '#fff' : '#000'}" stroke-width=".68" opacity="${Math.abs(light).toFixed(3)}"/>`;
  }
  if (gloss) { // two bright reflections with soft edges, and a polished lip
    const mid = (WIDE.inner + WIDE.field - 0.1) / 2;
    for (let a = 0; a < 360; a += 1) {
      const shine = Math.max(0, Math.cos(2 * (a - LIGHT_FROM) * Math.PI / 180)) ** 5 * (0.16 + 0.26 * Math.max(0, facing(a)));
      if (shine > 0.01) out += `<path d="M${xy(polar(a, WIDE.inner))}L${xy(polar(a + 0.0, WIDE.field - 0.1))}" stroke="#cfe0ff" stroke-width="${(mid * Math.PI / 180 * 1.05).toFixed(3)}" opacity="${shine.toFixed(3)}"/>`;
    }
    out += band(WIDE.field - 0.24, WIDE.field - 0.12, '#a9c4ff', 'opacity=".45"');
  } else out += specks(900, (a, b) => polar(a * 360, WIDE.inner + 0.1 + b * (WIDE.field - WIDE.inner - 0.25)));
  const middle = (WIDE.inner + WIDE.field) / 2;
  for (let hole = 1; hole <= 18; hole++) {
    const angle = hole * 20;
    let d = '';
    if (hole % 3) d = `M0 ${-middle - 0.43 * WIDE.numbers}V${-middle + 0.43 * WIDE.numbers}`;
    else {
      const h = WIDE.numbers, digits = [...String(hole)].map((ch) => NUMERALS[ch]), w = h * 0.68, gap = h * 0.41;
      let x = -(digits.reduce((sum, digit) => sum + digit.w * w + gap, -gap)) / 2;
      for (const digit of digits) {
        for (const s of digit.strokes) d += 'M' + s.map(([u, v]) => `${(x + u * digit.w * w).toFixed(2)} ${(-middle + (v - 0.5) * h).toFixed(2)}`).join('L');
        x += digit.w * w + gap;
      }
    }
    // The light always comes from the upper left, whichever way the mark is turned
    const [lx, ly] = polar(LIGHT_FROM - angle, 0.075);
    const line = (color, width, k = 0, more = '') => `<path d="${d}" transform="translate(${(lx * k).toFixed(3)} ${(ly * k).toFixed(3)})" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
    const wide = WIDE.numbers * (hole % 3 ? 0.34 : 0.24);
    if (gloss) out += `<g transform="rotate(${angle})">${line('#071a48', wide * 0.8, 1)}${line(deep, wide * 0.72)}${line(bright, wide * 0.6, -0.3)}</g>`; // cut in and filled with silver
    else out += `<g transform="rotate(${angle})">${line('#000', wide + 0.1, -1.5, 'opacity=".5"')}${line(deep, wide)}${line(bright, wide * 0.62, 0.55)}</g>`;
  }
  return out + band(Math.min(16, WIDE.inner - 0.3), WIDE.inner, 'url(#innerRing)') + band(WIDE.inner - 0.03, WIDE.inner + 0.05, '#000', 'opacity=".45"');
}

function bezelSvg(shape, material) {
  const { tone, brushed } = material;
  if (material.raised) return raisedBezelSvg(material, shape.wide || RAISED);
  const outer = shape.bezel(WATCH.bezelOuter), flat = shape.bezel(WATCH.bezelFlat);
  let out = `<g transform="translate(.25 .5)" opacity=".35" filter="url(#soft)">${polygon(outer, '#000')}</g>`;
  // Edge: facets that each catch the light according to the way they face
  outer.forEach((a, i) => {
    const j = (i + 1) % outer.length;
    const b = outer[j];
    const normal = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
    const color = tone(64 + 32 * facing(normal));
    out += polygon([a, b, flat[j], flat[i]], color,
      `stroke="${outer.length > 12 ? color : tone(33)}" stroke-width=".04"`);
  });
  // Circular brushing on the flat top, or a plain matte surface for resin
  out += '<g clip-path="url(#bezelClip)">';
  for (let a = 0; a < 360; a += 1) {
    const shine = 72 + (brushed ? 13 : 5) * Math.cos(2 * (a - LIGHT_FROM) * Math.PI / 180) +
      5 * brushed * (noise(a) - 0.5);
    out += `<path d="M${xy(polar(a, 15))}L${xy(polar(a, 25))}" stroke="${tone(shine)}" stroke-width=".45"/>`;
  }
  out += '</g><circle r="16.25" fill="none" stroke="url(#innerRing)" stroke-width=".7"/>';
  return out;
}

// A line around the case just inside its edge, so the side reads as two layers.
function caseStepSvg(shape, tone) {
  return `<path d="${shape.path}" transform="scale(.955 .965)" fill="none" stroke="${tone(30)}" stroke-width=".3"/>` +
    `<path d="${shape.path}" transform="translate(-.12 -.12) scale(.955 .965)" fill="none" stroke="${tone(96)}" stroke-width=".1" opacity=".7"/>`;
}

// Two round inserts in the bezel: at 12 over the GPS antenna, at 6 over the screen.
function bezelInsertsSvg(colors) {
  const accent = colors.accent || colors.print;
  return [-1, 1].map((s) => {
    const y = s * 18.1;
    return `<circle cy="${y + 0.12}" r="1.2" fill="#000" opacity=".35"/>` +
      `<circle cy="${y}" r="1.1" fill="url(#polish)"/>` +
      `<circle cy="${y}" r=".72" fill="${accent}"/>` +
      `<circle cx="-.2" cy="${y - 0.22}" r=".22" fill="#fff" opacity=".35"/>`;
  }).join('');
}

// ------------------------------------------------------------------- dial

// skip: hours with no marker (the screen is always at 6).
function batonMarkers(lumeOnly, skip = []) {
  let out = '';
  for (let hour = 0; hour < 12; hour++) {
    if (hour === 6 || skip.includes(hour)) continue; // the window is here
    const beside = hour === 5 || hour === 7;
    const inner = beside ? 12.3 : 10.9, outer = 14.1, half = 0.46;
    const angle = hour * 30;
    for (const dx of hour === 0 ? [-0.72, 0.72] : [0]) {
      out += `<g transform="rotate(${angle})">`;
      if (!lumeOnly) {
        out += `<rect x="${dx - half + 0.1}" y="${-outer + 0.14}" width="${2 * half}" height="${outer - inner}" opacity=".4"/>`;
        out += `<rect x="${dx - half}" y="${-outer}" width="${half}" height="${outer - inner}" fill="${STEEL(70 + 27 * facing(angle - 90))}"/>`;
        out += `<rect x="${dx}" y="${-outer}" width="${half}" height="${outer - inner}" fill="${STEEL(70 + 27 * facing(angle + 90))}"/>`;
      }
      out += `<rect x="${dx - 0.17}" y="${-outer + 0.35}" width=".34" height="${outer - inner - 0.7}" rx=".1" fill="${lumeOnly ? GLOW : LUME}"/></g>`;
    }
  }
  return out;
}

// Slim printed numerals with their feet toward the center, and IIII for 4 as
// on most classic dials. Small luminous dots sit on the minute track.
const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', '', 'VII', 'VIII', 'IX', 'X', 'XI'];

function romanMarkers(lumeOnly, print) {
  let out = '';
  for (let hour = 0; hour < 12; hour++) {
    const [x, y] = polar(hour * 30, 14.85);
    out += `<circle cx="${x}" cy="${y}" r=".23" fill="${lumeOnly ? GLOW : LUME}" ${lumeOnly ? '' : `stroke="${print}" stroke-width=".07"`}/>`;
    if (lumeOnly || !ROMAN[hour]) continue;
    const beside = hour === 5 || hour === 7; // smaller, next to the window
    const base = beside ? 12.4 : 10.6;
    const size = (14.1 - base) / 0.66; // capitals are about 0.66 of the font size
    out += `<text transform="rotate(${hour * 30}) translate(0 ${-base}) scale(${beside ? 0.66 : 0.6} 1)" text-anchor="middle" font-family="'Times New Roman', Times, serif" font-size="${size}" fill="${print}">${ROMAN[hour]}</text>`;
  }
  return out;
}

// A big, tall, narrow 12 of our own drawing, filled with lume.
function bigTwelve(lumeOnly) {
  const top = -14, bottom = -9.4;
  const d = `M-1.55 ${top + 0.8}L-1.05 ${top}V${bottom}` +
    `M-.1 ${top + 1.1}Q-.1 ${top} .7 ${top}Q1.5 ${top} 1.5 ${top + 1.2}Q1.5 ${top + 2.1} -.1 ${bottom}H1.55`;
  const line = (stroke, width, extra = '') =>
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  if (lumeOnly) return line(GLOW, 0.45);
  return line('#000', 0.95, 'opacity=".45" transform="translate(.1 .14)"') + line(STEEL(86), 0.85) + line(LUME, 0.42);
}

// Big numbers with rounded ends, like the ones in the window. 6 is left for the screen.
function racingMarkers(lumeOnly, { accent, print }) {
  let out = '';
  for (const hour of [12, 2, 4, 8, 10]) {
    const [cx, cy] = polar(hour * 30, hour === 12 ? 11.3 : 10.7);
    const h = hour === 12 ? 3.3 : 3, w = h * 0.5, gap = 0.75;
    const digits = [...String(hour)].map((ch) => NUMERALS[ch]);
    let x = cx - (digits.reduce((sum, d) => sum + d.w * w + gap, -gap)) / 2;
    let d = '';
    for (const digit of digits) {
      for (const stroke of digit.strokes) d += 'M' + stroke.map(([u, v]) => `${(x + u * digit.w * w).toFixed(2)} ${(cy + (v - 0.5) * h).toFixed(2)}`).join('L');
      x += digit.w * w + gap;
    }
    const line = (stroke, width) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
    out += lumeOnly ? line(GLOW, 0.45) : line(print, 0.72) + line(LUME, 0.36);
  }
  for (const hour of [3, 9]) {
    out += `<rect transform="rotate(${hour * 30})" x="-.55" y="-13" width="1.1" height="2.7" rx=".2" fill="${lumeOnly ? GLOW : accent}"/>`;
  }
  return out;
}

// Slim markers with a small glowing dot outside each.
function slimMarkers(lumeOnly, tone) {
  let out = '';
  for (let hour = 0; hour < 12; hour++) {
    if (hour === 6) continue;
    const inner = hour === 5 || hour === 7 ? 12.4 : 9.9, angle = hour * 30;
    for (const dx of hour === 0 ? [-0.45, 0.45] : [0]) {
      if (lumeOnly) continue;
      out += `<g transform="rotate(${angle})"><rect x="${dx - 0.2}" y="-13.9" width=".52" height="${14.05 - inner}" opacity=".25"/>` +
        `<path d="M${dx - 0.25} -14L${dx} -14V${-inner + 0.35}L${dx - 0.25} ${-inner}Z" fill="${tone(70 + 27 * facing(angle - 90))}"/>` +
        `<path d="M${dx + 0.25} -14L${dx} -14V${-inner + 0.35}L${dx + 0.25} ${-inner}Z" fill="${tone(70 + 27 * facing(angle + 90))}"/></g>`;
    }
    const [x, y] = polar(angle, 14.8);
    out += `<circle cx="${x}" cy="${y}" r=".24" fill="${lumeOnly ? GLOW : LUME}" ${lumeOnly ? '' : `stroke="${tone(60)}" stroke-width=".08"`}/>`;
  }
  return out;
}

// A field watch: big 12, 3 and 9 in our own lettering, a small triangle over the 12, plain bars between. 6 is the screen.
function fieldMarkers(lumeOnly) {
  let out = '';
  const line = (d, stroke, width) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  for (const [number, cx, cy, h] of [['12', 0, -11.15, 3.2], ['3', 11.6, 0, 3.7], ['9', -11.6, 0, 3.7]]) {
    const digits = [...number].map((ch) => NUMERALS[ch]), size = h * 0.62, gap = 1.25;
    let x = cx - digits.reduce((sum, digit) => sum + digit.w * size + gap, -gap) / 2, d = '';
    for (const digit of digits) {
      for (const s of digit.strokes) d += 'M' + s.map(([u, v]) => `${(x + u * digit.w * size).toFixed(2)} ${(cy + (v - 0.5) * h).toFixed(2)}`).join('L');
      x += digit.w * size + gap;
    }
    out += lumeOnly ? line(d, GLOW, 0.45) : `<g transform="translate(.1 .14)" opacity=".4">${line(d, '#000', 0.95)}</g>` + line(d, STEEL(88), 0.9) + line(d, LUME, 0.46);
  }
  if (!lumeOnly) out += polygon([[-0.95, -15.2], [0.95, -15.2], [0, -13.5]], STEEL(90));
  out += polygon([[-0.6, -15], [0.6, -15], [0, -13.92]], lumeOnly ? GLOW : LUME);
  return out + batonMarkers(lumeOnly, [0, 3, 9]);
}

// Round glowing markers in polished rims, with bars at 3 and 9 and two at 12. The screen is at 6.
function roundMarkers(lumeOnly) {
  let out = '';
  for (const h of [1, 2, 4, 5, 7, 8, 10, 11]) {
    const small = h === 5 || h === 7; // beside the screen
    const [x, y] = polar(h * 30, small ? 13.05 : 12.35), R = small ? 0.95 : 1.45;
    if (!lumeOnly) out += `<circle cx="${x + 0.12}" cy="${y + 0.22}" r="${R}" opacity=".45"/><circle cx="${x}" cy="${y}" r="${R}" fill="url(#cap)"/><circle cx="${x}" cy="${y}" r="${R - 0.02}" fill="none" stroke="#5d646b" stroke-width=".06"/>`;
    out += `<circle cx="${x}" cy="${y}" r="${R - 0.24}" fill="${lumeOnly ? GLOW : LUME}"/>`;
  }
  for (const s of [-1, 1]) { // 3 and 9
    if (!lumeOnly) out += `<rect x="${s * 12.4 - 1.6}" y="-.52" width="3.4" height="1.44" rx=".12" opacity=".4"/><rect x="${s * 12.4 - 1.7}" y="-.72" width="3.4" height="1.44" rx=".12" fill="url(#cap)"/>`;
    out += `<rect x="${s * 12.4 - 1.42}" y="-.45" width="2.84" height=".9" rx=".06" fill="${lumeOnly ? GLOW : LUME}"/>`;
  }
  for (const dx of [-0.85, 0.85]) { // 12
    if (!lumeOnly) out += `<rect x="${dx - 0.55}" y="-13.9" width="1.3" height="3.4" rx=".1" opacity=".4"/><rect x="${dx - 0.65}" y="-14.1" width="1.3" height="3.4" rx=".1" fill="url(#cap)"/>`;
    out += `<rect x="${dx - 0.41}" y="-13.85" width=".82" height="2.9" rx=".06" fill="${lumeOnly ? GLOW : LUME}"/>`;
  }
  return out;
}

function markers(look, lumeOnly) {
  if (look.style === 'pips') return roundMarkers(lumeOnly);
  if (look.style === 'field') return fieldMarkers(lumeOnly);
  if (look.style === 'racing') return racingMarkers(lumeOnly, { accent: ACCENT, ...DIALS[look.dial] });
  if (look.style === 'classic') return slimMarkers(lumeOnly, DIALS[look.dial].gold ? GOLD : STEEL);
  if (look.style === 'roman') return romanMarkers(lumeOnly, DIALS[look.dial].print);
  if (look.style === 'bridges' || look.style === 'sandpiper') return batonMarkers(lumeOnly, [0]) + bigTwelve(lumeOnly);
  if (look.style === 'chrono') return batonMarkers(lumeOnly, [3, 9]); // the sub-dials are here
  return batonMarkers(lumeOnly);
}

// Capitals for the name on baton dials, drawn with round-ended strokes like the
// numerals in the window. Points run from 0,0 (top left) to 1,1; w is the width
// compared with the height.
const LETTERS = {
  A: { w: 0.85, strokes: [[[0, 1], [0.5, 0], [1, 1]], [[0.18, 0.66], [0.82, 0.66]]] },
  B: { w: 0.7, strokes: [[[0, 0.48], [0.55, 0.48], ...arc(0.55, 0.74, 0.45, 0.26, -90, 90),
    [0, 1], [0, 0], [0.52, 0], ...arc(0.52, 0.24, 0.4, 0.24, -90, 90)]] },
  C: { w: 0.9, strokes: [arc(0.5, 0.5, 0.5, 0.5, -45, -315)] },
  D: { w: 0.85, strokes: [[[0.4, 1], [0, 1], [0, 0], [0.4, 0], ...arc(0.4, 0.5, 0.6, 0.5, -90, 90)]] },
  E: { w: 0.62, strokes: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.48], [0.88, 0.48]]] },
  F: { w: 0.6, strokes: [[[1, 0], [0, 0], [0, 1]], [[0, 0.48], [0.88, 0.48]]] },
  G: { w: 0.92, strokes: [[...arc(0.5, 0.5, 0.5, 0.5, -45, -360), [0.58, 0.5]]] },
  H: { w: 0.8, strokes: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.48], [1, 0.48]]] },
  I: { w: 0, strokes: [[[0, 0], [0, 1]]] },
  J: { w: 0.5, strokes: [[[1, 0], ...arc(0.5, 0.72, 0.5, 0.28, 0, 160)]] },
  K: { w: 0.75, strokes: [[[0, 0], [0, 1]], [[0.95, 0], [0, 0.62]], [[0.35, 0.4], [1, 1]]] },
  L: { w: 0.58, strokes: [[[0, 0], [0, 1], [1, 1]]] },
  M: { w: 0.95, strokes: [[[0, 1], [0, 0], [0.5, 0.75], [1, 0], [1, 1]]] },
  N: { w: 0.82, strokes: [[[0, 1], [0, 0], [1, 1], [1, 0]]] },
  O: { w: 1, strokes: [arc(0.5, 0.5, 0.5, 0.5, 0, 360)] },
  P: { w: 0.68, strokes: [[[0, 1], [0, 0], [0.52, 0], ...arc(0.52, 0.27, 0.48, 0.27, -90, 90), [0, 0.54]]] },
  Q: { w: 1, strokes: [arc(0.5, 0.5, 0.5, 0.5, 0, 360), [[0.62, 0.7], [0.98, 1.04]]] },
  R: { w: 0.72, strokes: [[[0, 1], [0, 0], [0.5, 0], ...arc(0.5, 0.27, 0.45, 0.27, -90, 90), [0, 0.54]],
    [[0.5, 0.54], [1, 1]]] },
  S: { w: 0.68, strokes: [[...arc(0.5, 0.245, 0.45, 0.245, -25, -270), ...arc(0.5, 0.745, 0.5, 0.255, -90, 155)]] },
  T: { w: 0.78, strokes: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]] },
  U: { w: 0.8, strokes: [[[0, 0], ...arc(0.5, 0.62, 0.5, 0.38, 180, 0), [1, 0]]] },
  V: { w: 0.82, strokes: [[[0, 0], [0.5, 1], [1, 0]]] },
  W: { w: 1.2, strokes: [[[0, 0], [0.25, 1], [0.5, 0.1], [0.75, 1], [1, 0]]] },
  X: { w: 0.78, strokes: [[[0, 0], [1, 1]], [[1, 0], [0, 1]]] },
  Y: { w: 0.8, strokes: [[[0, 0], [0.5, 0.5], [1, 0]], [[0.5, 0.5], [0.5, 1]]] },
  Z: { w: 0.75, strokes: [[[0, 0], [1, 0], [0, 1], [1, 1]]] },
  ' ': { w: 0.3, strokes: [] },
};

// The name under 12 o'clock, in the same kind of lettering as the window:
// serif on Roman dials, round-ended strokes on baton dials.
function nameSvg(look, color) {
  const base = look.style === 'field' ? -6.5 : -7.4; // clear of the big 12
  if (look.style === 'roman') {
    return `<text y="${base}" text-anchor="middle" font-family="Georgia, serif" font-size="1.5" letter-spacing=".25" fill="${color}">${WATCH.name}</text>`;
  }
  const height = 0.92, thick = 0.14, gap = 0.5;
  const letters = [...WATCH.name.toUpperCase()].map((ch) => LETTERS[ch]).filter(Boolean);
  let x = -(letters.reduce((sum, l) => sum + l.w * height + gap, -gap)) / 2;
  let path = '';
  for (const { w, strokes } of letters) {
    for (const stroke of strokes) {
      path += 'M' + stroke.map(([u, v]) =>
        `${(x + u * w * height).toFixed(3)} ${(base - thick / 2 - (1 - v) * height).toFixed(3)}`).join('L');
    }
    x += w * height + gap;
  }
  return `<path d="${path}" fill="none" stroke="${color}" stroke-width="${thick}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

// Hole 11 at Sandpiper in Goleta, drawn like the bridges of a mechanical watch: from a
// high tee down to a green by the ocean. The green and its bunkers have their real
// outlines (© OpenStreetMap contributors), at twice the scale of the hole. The height
// lines, shore and palms are only drawn. The screen hides in the ocean.
const SANDPIPER = {
  tee: [8.3,-6.0], green: [-6.4,2.3],
  greenShape: [[-5.13,-0.25],[-4.0,0.4],[-4.47,2.39],[-7.36,4.55],[-8.46,4.65],[-9.0,3.67],[-8.75,2.74]],
  bunkers: [[[-5.51,-2.58],[-4.91,-1.9],[-5.01,-1.39],[-5.85,-0.61],[-6.15,-0.59],[-6.67,-1.27]],[[-7.45,-0.37],[-6.87,-0.36],[-6.71,-0.08],[-6.91,0.81],[-8.14,1.65],[-8.61,1.82],[-8.96,1.66],[-8.99,0.96]],[[-3.43,3.02],[-3.61,3.8],[-4.52,4.35],[-5.45,5.61],[-6.5,5.37],[-6.6,4.5],[-5.99,3.69],[-4.07,2.89]]],
};
function sandpiperFace(colors) {
  const plate = mixColor(colors.center, '#ffffff', 0.12);
  const { tee, green, greenShape, bunkers } = SANDPIPER;
  const line = (d, stroke, width, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" ${more}/>`;
  const area = (points, fill) => polygon(points, fill, `stroke="${fill}" stroke-width=".3" stroke-linejoin="round"`);
  const jewel = ([x, y]) => `<circle cx="${x}" cy="${y}" r=".62" fill="${STEEL(70)}"/><circle cx="${x}" cy="${y}" r=".42" fill="${colors.accent || '#000'}"/>` +
    `<circle cx="${x - 0.12}" cy="${y - 0.14}" r=".12" fill="#fff" opacity=".6"/>`;
  let out = `<circle r="${WATCH.dialRadius}" fill="#000" opacity=".25"/>`;
  // Height lines around the high tee, where the first Tonneau has gears
  for (let i = 1; i <= 6; i++) {
    out += `<ellipse cx="${tee[0] - i * 0.35}" cy="${tee[1] + i * 0.3}" rx="${1.1 + i * 1.25}" ry="${0.8 + i * 0.95}" transform="rotate(-30 ${tee})" fill="none" stroke="${plate}" stroke-width=".26" opacity="${1 - i * 0.1}"/>`;
  }
  // The ocean: everything below the shore, down to the edge of the dial
  const shore = 'M-17 4.6C-12.5 4.4-10.5 5.4-7 5.5C-3 5.6-1 4.9 3 5.2C8 5.6 11 5.9 17 5.2';
  out += `<path d="${shore}V17H-17Z" fill="#0b2531"/>`;
  for (let i = 1; i <= 7; i++) {
    let wave = `M-17 ${5.6 + i * 1.3}`;
    for (let x = -17; x < 17; x += 3.4) wave += `q.85-${0.5} 1.7 0t1.7 0`;
    out += line(wave, '#fff', 0.16, 'opacity=".07"');
  }
  out += line(shore, '#d9c39a', 0.85) + line(shore, '#eef3f3', 0.26, 'transform="translate(0 .75)"');
  // The shot, as the long bridge
  const d = `M${tee}L${green}`;
  out += line(d, '#000', 2.35, 'stroke-opacity=".55"') + line(d, plate, 2) + line(d, '#fff', 0.9, 'opacity=".08" transform="translate(-.1 -.2)"');
  out += area(greenShape, '#3f7a55') + bunkers.map((b) => area(b, '#d9c39a')).join('');
  // Palms: a curved trunk and seven leaves
  const palm = (x, y, tall, size) => {
    const top = [x + tall * 0.14, y - tall];
    let p = line(`M${x} ${y}Q${x - tall * 0.06} ${y - tall * 0.6} ${top}`, '#8b7a5c', 0.42);
    for (const [lx, ly] of [[-1, 0.35], [-0.95, -0.25], [-0.5, -0.65], [0.1, -0.75], [0.6, -0.6], [1, -0.15], [0.9, 0.45]]) {
      p += line(`M${top}q${lx * size * 0.45} ${ly * size * 0.5 - size * 0.32} ${lx * size} ${ly * size}`, '#5f9a72', 0.36);
    }
    return p;
  };
  out += palm(7.2, 5.3, 4.6, 1.9) + palm(4.7, 5.2, 3, 1.4) + palm(-10.2, 4.6, 3.4, 1.3);
  return out + jewel(tee) + jewel(green);
}

// A printed pattern that looks like the bridges and wheels of a see-through
// movement. It is only ink: the dial stays solid so the screen can hide, and
// there is no metal over the GPS antenna. The screen hides in a dark band at 6
// with a faint golf-ball dimple texture.
function bridgesFace(colors) {
  const accent = colors.accent || colors.print;
  const plate = mixColor(colors.center, '#ffffff', 0.1);
  const bridge = ([x1, y1], [x2, y2], width) =>
    `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#000" stroke-opacity=".55" stroke-width="${width + 0.35}" stroke-linecap="round"/>` +
    `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${plate}" stroke-width="${width}" stroke-linecap="round"/>` +
    `<path d="M${x1 - 0.1} ${y1 - 0.12}L${x2 - 0.1} ${y2 - 0.12}" stroke="#fff" stroke-opacity=".08" stroke-width="${width * 0.55}" stroke-linecap="round"/>`;
  const wheel = (x, y, r) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width=".7"/>` +
    `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${plate}" stroke-width=".45" stroke-dasharray=".22 .2"/>` +
    `<circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="none" stroke="${plate}" stroke-width=".18" opacity=".7"/>`;
  const jewel = (x, y) =>
    `<circle cx="${x}" cy="${y}" r=".55" fill="${STEEL(70)}"/><circle cx="${x}" cy="${y}" r=".36" fill="${accent}"/>` +
    `<circle cx="${x - 0.11}" cy="${y - 0.12}" r=".11" fill="#fff" opacity=".6"/>`;
  let out = `<circle r="${WATCH.dialRadius}" fill="#000" opacity=".25"/>`;
  out += wheel(-7.2, -1.2, 3.4) + wheel(7.8, -7.4, 2.4) + wheel(6.4, 2.6, 1.8);
  // Kept clear of the name under 12
  out += bridge([-14.2, -3.2], [-5.6, -10.6], 2.4) + bridge([-12.5, 4], [12.8, -2.2], 2.9) + bridge([6, -10.4], [11.2, 2.6], 1.8);
  out += jewel(-7.2, -1.2) + jewel(7.8, -7.4) + jewel(6.4, 2.6) + jewel(-11.6, 3.4);
  // The dark band at 6, with dimples and a thin accent line along its top
  const top = WATCH.windowTop - 0.9;
  out += `<rect x="-17" y="${top}" width="34" height="12" fill="${mixColor(colors.edge, '#000000', 0.5)}"/>`;
  for (let row = 0, y = top + 0.6; y < 16; row++, y += 0.78) {
    for (let x = -16 + (row % 2) * 0.45; x < 16; x += 0.9) {
      out += `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r=".26" fill="#fff" opacity=".045"/>`;
    }
  }
  return out + `<path d="M-17 ${top}H17" stroke="${accent}" stroke-width=".16"/>`;
}

// Chronograph sub-dials at 3 and 9, with their small hands resting at 12 as a
// real chronograph's do when stopped. Printed only: the Miyota 2035 can't drive
// them (a real chronograph movement is thicker).
function chronoSubDials(look) {
  if (look.style !== 'chrono') return '';
  const colors = DIALS[look.dial];
  const dark = look.subdial === 'dark';
  const fill = dark ? (colors.light ? colors.print : colors.edge) : mixColor(colors.center, colors.edge, 0.45);
  const ink = dark && colors.light ? '#c9cdd1' : colors.print;
  let out = '';
  for (const x of [-8, 8]) {
    const r = 4.1;
    out += `<circle cx="${x}" cy=".12" r="${r + 0.2}" fill="#000" opacity=".25"/><circle cx="${x}" r="${r}" fill="${fill}"/>`;
    for (let rr = 0.5; rr < r; rr += 0.3) {
      out += `<circle cx="${x}" r="${rr.toFixed(2)}" fill="none" stroke="#fff" stroke-width=".05" opacity=".07"/>`;
    }
    for (let i = 0; i < 12; i++) {
      const [ax, ay] = polar(i * 30, r - 0.25), [bx, by] = polar(i * 30, r - (i % 3 ? 0.75 : 1.1));
      out += `<path d="M${(x + ax).toFixed(2)} ${ay.toFixed(2)}L${(x + bx).toFixed(2)} ${by.toFixed(2)}" stroke="${ink}" stroke-width="${i % 3 ? 0.09 : 0.17}"/>`;
    }
    out += `<circle cx="${x}" r="${r - 0.1}" fill="none" stroke="${ink}" stroke-width=".1" opacity=".6"/>`;
    out += `<path d="M${x} .6V${-r + 0.7}" stroke="${STEEL(85)}" stroke-width=".22" stroke-linecap="round"/><circle cx="${x}" r=".34" fill="${STEEL(80)}"/>`;
  }
  return out;
}

// The dial's surface alone: its color and pattern, without the printing.
function dialFaceSvg(look) {
  const colors = DIALS[look.dial];
  const r = WATCH.dialRadius;
  let out = `<circle r="${r}" fill="url(#dialFill)"/><g clip-path="url(#dialClip)">`;
  if (look.style === 'roman') {
    // Fine engraved rays from the center
    for (let a = 0; a < 360; a += 3) {
      out += `<path d="M${xy(polar(a, 1))}L${xy(polar(a, 10.2))}" stroke="${a % 2 ? '#fff' : '#000'}" stroke-width=".09" opacity=".17"/>`;
    }
    out += `<circle r="10.2" fill="none" stroke="${colors.print}" stroke-width=".07" opacity=".5"/>`;
  } else if (look.style === 'bridges') {
    out += bridgesFace(colors);
  } else if (look.style === 'sandpiper') {
    out += sandpiperFace(colors);
  } else if (look.style === 'sunray') {
    // Fine brushing from the center, which catches the light in two wide beams
    for (let a = 0; a < 360; a += 1.5) {
      const beam = Math.cos(2 * (a - LIGHT_FROM - 8) * Math.PI / 180) * 0.085 + (noise(a * 3) - 0.5) * 0.055;
      out += `<path d="M0 0L${xy(polar(a, r))}" stroke="${beam > 0 ? '#fff' : '#000'}" stroke-width=".42" opacity="${Math.abs(beam).toFixed(3)}"/>`;
    }
  } else if (['plain', 'field', 'pips'].includes(look.style)) {
    // Nothing but the color
  } else if (look.style === 'dimples') {
    // Rows of golf ball dimples: each has a shaded top and a lit bottom
    const step = 1.5;
    for (let row = -13; row <= 13; row++) {
      for (let col = -12; col <= 12; col++) {
        const x = (col + (row % 2 ? 0.5 : 0)) * step, y = row * step * 0.866;
        if (Math.hypot(x, y) > r) continue;
        out += `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r=".6" fill="#000" opacity=".1"/><circle cx="${(x + 0.07).toFixed(2)}" cy="${(y + 0.12).toFixed(2)}" r=".5" fill="${colors.center}" opacity=".75"/>`;
      }
    }
  } else if (look.style === 'racing') {
    // A dark band for the minutes, with the first quarter hour in the accent color
    const accent = colors.accent || ACCENT;
    out += `<circle r="14.55" fill="none" stroke="#000" stroke-width="2.7" opacity=".45"/><circle r="13.2" fill="none" stroke="${colors.print}" stroke-width=".12" opacity=".7"/>`;
    out += `<path d="M${xy(polar(0, 15.55))}A15.55 15.55 0 0 1 ${xy(polar(90, 15.55))}" fill="none" stroke="${accent}" stroke-width=".7"/>`;
    for (const x of [-1.05, 1.05]) out += `<path d="M${x} ${-r}V${r}" stroke="${accent}" stroke-width=".5" opacity=".28"/>`;
  } else if (look.style === 'classic') {
    // Fine rays, very faint, and a thin ring
    for (let a = 0; a < 360; a += 2) out += `<path d="M${xy(polar(a, 1))}L${xy(polar(a, r))}" stroke="${a % 4 ? '#fff' : '#000'}" stroke-width=".09" opacity=".08"/>`;
    out += `<circle r="9.2" fill="none" stroke="${colors.gold ? GOLD(75) : colors.print}" stroke-width=".1" opacity=".55"/>`;
  } else if (look.style === 'fairway') {
    // Wide mowing stripes on a slant, bold enough to print
    out += '<g transform="rotate(32)">';
    for (let i = -7; i <= 7; i++) {
      out += `<rect x="${i * 2.6 - 1.3}" y="${-r}" width="2.6" height="${2 * r}" fill="${i % 2 ? '#fff' : '#000'}" opacity="${i % 2 ? colors.stripe * 1.7 : colors.stripe * 2.2}"/>`;
    }
    out += '</g>';
  } else {
    // Alternating bands, like a mown fairway seen from far away
    const band = 1.3;
    for (let i = -13; i <= 13; i++) {
      out += `<rect x="${i * band - band / 2}" y="${-r}" width="${band}" height="${2 * r}" fill="${i % 2 ? '#fff' : '#000'}" opacity="${colors.stripe * (i % 2 ? 1 : 0.6)}"/>`;
      out += `<path d="M${i * band - band / 2} ${-r}v${2 * r}" stroke="#000" stroke-width=".06" opacity=".28"/>`;
    }
  }
  return out + `<circle r="${r}" fill="url(#sheen)"/></g>`;
}

function dialSvg(look) {
  const colors = DIALS[look.dial];
  const r = WATCH.dialRadius;
  let out = dialFaceSvg(look);
  out += `<circle r="${r}" fill="none" stroke="#000" stroke-width=".5" opacity=".35"/>`;
  for (let m = 0; m < 60; m++) {
    const five = m % 5 === 0;
    if (five && (look.style === 'roman' || look.style === 'classic')) continue; // a dot goes here
    out += `<path d="M${xy(polar(m * 6, 15.2))}L${xy(polar(m * 6, five ? 14.45 : 14.75))}" stroke="${colors.print}" stroke-width="${five ? 0.18 : 0.09}" opacity=".9"/>`;
  }
  if (WATCH.name) out += nameSvg(look, colors.print);
  return out + chronoSubDials(look) + markers(look, false) + subDialSvg(look);
}

// A steel frame with four beveled sides, like the one around a date window
function windowFrameSvg() {
  const w = WATCH.windowWidth / 2, top = WATCH.windowTop, bottom = top + WATCH.windowHeight;
  const b = 0.2;
  const o = [[-w - b, top - b], [w + b, top - b], [w + b, bottom + b], [-w - b, bottom + b]];
  const i = [[-w, top], [w, top], [w, bottom], [-w, bottom]];
  return `<rect x="${-w - b + 0.1}" y="${top - b + 0.15}" width="${2 * (w + b)}" height="${bottom - top + 2 * b}" opacity=".4"/>` +
    [80, 52, 46, 74].map((shade, n) =>
      polygon([o[n], o[(n + 1) % 4], i[(n + 1) % 4], i[n]], STEEL(shade))).join('');
}

// The hidden window. The dial is printed on thin see-through plastic with a
// backing behind it everywhere, so with the screen off that spot looks like the
// rest of the dial. coverLight is how see-through the print is over the screen:
// higher reads more easily, but lets a faint outline of the screen show at rest.
// Dark dials: a white OLED behind black backing, so the text glows light.
// Light dials (light: true): a reflective screen behind white backing, so the text is black.
let coverLight = 0.65;
function setCoverLight(value) { coverLight = value; }
const ghostOpacity = () => Math.max(0, coverLight - 0.35) * 0.28;

function mixColor(a, b, t) {
  const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [pa, pb] = [parts(a), parts(b)];
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// The dial's color down at 6, where the screen sits (its shading darkens toward the edge).
const dialColorAtSix = (colors) => mixColor(colors.center, colors.edge, 0.6);

// The screen's lit pixels, seen through the dial. Off pixels are clear, so the
// dial shows through untouched. A drawn shape, not a picture: Safari on an iPhone
// showed the picture's light text as black.
const windowImage = (id) =>
  `<path id="${id}" transform="translate(${-WATCH.windowWidth / 2} ${WATCH.windowTop}) scale(${WATCH.windowWidth / LCD_WIDTH} ${WATCH.windowHeight / LCD_HEIGHT})" shape-rendering="crispEdges" opacity="${coverLight}"/>`;

// The screen's edge, faintly visible through the print even when it is off.
const windowGhost = () => {
  const w = WATCH.windowWidth + 1.2, h = WATCH.windowHeight + 1.2;
  return `<rect x="${-w / 2}" y="${WATCH.windowTop - 0.6}" width="${w}" height="${h}" rx=".3" fill="#000" opacity="${ghostOpacity().toFixed(3)}"/>`;
};

function handSvg(id, type, length, width) {
  const w = width / 2;
  const { half, lume } = HANDS[type];
  const sides = (fill) => [['left', -1], ['right', 1]].map(([name, s]) =>
    polygon(half(s, length, w), fill, `class="${name}"`)).join('');
  const glow = lume(length, w);
  return {
    shadow: `<g transform="translate(.22 .38)" opacity=".38"><g class="${id}">${sides('#000')}</g></g>`,
    hand: `<g class="${id} hand">${sides('#888')}${glow ? polygon(glow, LUME) : ''}</g>`,
    lume: glow ? polygon(glow, GLOW, `class="${id}"`) : '',
  };
}

// --------------------------------------------------------------- the watch

// look = { shape, style, hands, dial, case, strap }, with keys from the tables above.
function buildWatch(svg, look) {
  const colors = DIALS[look.dial];
  const material = CASES[look.case];
  const { tone } = material;
  const shape = SHAPES[look.shape];
  const slim = look.style === 'roman' ? 0.8 : 1;
  const hour = handSvg('hourHand', look.hands, WATCH.hourHand, 1.7 * slim);
  const minute = handSvg('minuteHand', look.hands, WATCH.minuteHand, 1.25 * slim);
  const corners = shape.bezel(WATCH.bezelFlat).map(xy).join(' ');
  const stops = (list) => list.map(([at, color, opacity = 1]) =>
    `<stop offset="${at}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('');
  const shades = (paint, list) => stops(list.map(([at, light]) => [at, paint(light)]));
  let flutes = '';
  for (let y = -2.3; y <= 2.31; y += 0.46) flutes += `<path d="M20.5 ${y.toFixed(2)}h2.3" stroke="#3f454b" stroke-width=".16"/>`;

  svg.look = look;
  svg.setAttribute('viewBox',
    `${-WATCH.viewWidth / 2} ${-WATCH.viewHeight / 2} ${WATCH.viewWidth} ${WATCH.viewHeight}`);
  svg.innerHTML = `
    <defs>
      <linearGradient id="caseTop" x1="0" y1="0" x2="1" y2="1">${shades(tone, [[0, 88], [0.35, 72], [0.6, 80], [1, 55]])}</linearGradient>
      <linearGradient id="caseEdge" x1="0" y1="0" x2="1" y2="1">${shades(tone, [[0, 98], [0.45, 62], [0.6, 94], [1, 31]])}</linearGradient>
      <linearGradient id="link" x1="0" x2="1">${shades(tone, [[0, 46], [0.12, 77], [0.4, 86], [0.75, 70], [1, 41]])}</linearGradient>
      <linearGradient id="smallLink" x1="0" y1="0" x2="0" y2="1">${shades(tone, [[0, 38], [0.4, 98], [0.6, 66], [1, 33]])}</linearGradient>
      <linearGradient id="polish" x1="0" y1="0" x2="0" y2="1">${shades(STEEL, [[0, 38], [0.4, 98], [0.6, 66], [1, 33]])}</linearGradient>
      <linearGradient id="innerRing" x1="0" y1="0" x2="1" y2="1">${shades(bezelMaterial(look).tone, [[0, 32], [0.5, 80], [1, 98]])}</linearGradient>
      <linearGradient id="strapShade" x1="0" x2="1">${stops([[0, '#000', 0.55], [0.1, '#fff', 0.1], [0.3, '#000', 0.02], [0.8, '#000', 0.1], [1, '#000', 0.6]])}</linearGradient>
      <radialGradient id="dialFill" cx=".42" cy=".36" r=".72">${stops([[0, colors.center], [1, colors.edge]])}</radialGradient>
      <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1">${stops([[0.1, '#fff', 0], [0.36, '#fff', 0.13], [0.5, '#fff', 0.02], [0.72, '#fff', 0.07], [0.9, '#fff', 0]])}</linearGradient>
      <radialGradient id="cap" cx=".35" cy=".3">${stops([[0, '#fff'], [1, '#7c8288']])}</radialGradient>
      <filter id="soft"><feGaussianBlur stdDeviation=".6"/></filter>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation=".35" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <clipPath id="dialClip"><circle r="${WATCH.dialRadius}"/></clipPath>      <clipPath id="bezelClip"><polygon points="${corners}"/></clipPath>
      <clipPath id="caseClip"><path d="${shape.path}"/></clipPath>
      <clipPath id="strapClip"><path d="${strapPath(shape.strap)}"/></clipPath>
    </defs>
    ${strapSvg(look)}
    <g id="crown"${shape.out ? ` transform="translate(${shape.out})"` : ''}><title>Crown: pull it out and turn it to set the time</title>
      <rect x="19.3" y="-1.5" width="1.6" height="3" fill="#6c7278"/>
      <rect x="20.4" y="-2.6" width="2.5" height="5.2" rx=".6" fill="url(#polish)"/>${flutes}
    </g>
    <g id="bottomPusher" class="control" transform="rotate(31)"><title>Bottom pusher: next page, or hold for the next hole</title>
      <rect x="${shape.pusher - 1}" y="-3.4" width="5" height="6.8" fill="transparent"/>
      <rect x="${shape.pusher}" y="-1.9" width="2.7" height="3.8" rx=".5" fill="url(#polish)"/>
    </g>
    <g id="topPusher" class="control" transform="rotate(-31)"><title>Top pusher: mark your shot</title>
      <rect x="${shape.pusher - 1}" y="-3.4" width="5" height="6.8" fill="transparent"/>
      <rect x="${shape.pusher}" y="-1.9" width="2.7" height="3.8" rx=".5" fill="url(#polish)"/>
      ${!['roman', 'bridges', 'sandpiper', 'field', 'sunray'].includes(look.style) && !shape.wide ? `<rect x="${shape.pusher + 1.75}" y="-1.9" width=".95" height="3.8" rx=".4" fill="${colors.gold ? GOLD(85) : colors.accent || ACCENT}"/>` : ''}
    </g>
    ${shape.lugs ? lugsSvg(shape) : ''}
    <path d="${shape.path}" fill="url(#caseTop)"/>
    ${material.brushed ? `<g clip-path="url(#caseClip)">${brushing(-20, 20, -22, 22)}</g>` : ''}
    ${material.grain ? `<g clip-path="url(#caseClip)">${specks(2600, (a, b) => [a * 40 - 20, b * 46 - 23], 0.35)}</g>` : ''}
    <path d="${shape.path}" fill="none" stroke="url(#caseEdge)" stroke-width=".55"/>
    ${shape.step ? caseStepSvg(shape, tone) : ''}
    ${bezelSvg(shape, bezelMaterial(look))}
    ${shape.inserts ? bezelInsertsSvg(colors) : ''}
    ${dialSvg(look)}
    ${windowGhost()}${windowImage('windowDay')}
    ${hour.shadow}${hour.hand}${minute.shadow}${minute.hand}
    <circle r="1.05" fill="url(#cap)" stroke="#666c72" stroke-width=".08"/>
    <ellipse cx="-5" cy="-8" rx="9" ry="4" transform="rotate(-38 -5 -8)" fill="#fff" opacity=".045"/>
    <g id="night">
      <rect x="-60" y="-60" width="120" height="120" fill="#04070b" opacity=".88"/>
      <g filter="url(#glow)">${markers(look, true)}${hour.lume}${minute.lume}</g>
      ${windowImage('windowNight')}
    </g>`;
}

// Turn a hand, shading its two halves for the light at that angle. On light dials,
// the dressier combinations get blued steel hands.
function turnHand(svg, id, angle) {
  for (const el of svg.querySelectorAll('.' + id)) {
    el.setAttribute('transform', `rotate(${angle.toFixed(2)})`);
  }
  const { style, hands, dial } = svg.look;
  const dressy = style === 'roman' || hands === 'leaf' || hands === 'breguet';
  const tone = DIALS[dial].gold ? GOLD : dressy && (dial === 'silver' || dial === 'cream') ? BLUED : STEEL;
  const hand = svg.querySelector(`.${id}.hand`);
  hand.querySelector('.left').setAttribute('fill', tone(68 + 29 * facing(angle - 90)));
  hand.querySelector('.right').setAttribute('fill', tone(68 + 29 * facing(angle + 90)));
}
