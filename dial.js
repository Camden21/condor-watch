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
  slate:  { label: 'Slate gray',    center: '#747a7f', edge: '#26292c', stripe: 0.045, print: '#eceeed', lit: '#e6e9e4', ground: '#1c1f21', strap: '#2b2e31' },
  black:  { label: 'Black',         center: '#34373a', edge: '#0c0d0e', stripe: 0.045, print: '#e4e4e0', lit: '#dde1d8', ground: '#17191b', strap: '#222426' },
  graphite: { label: 'Graphite, red accents', center: '#3b3e42', edge: '#101113', stripe: 0.04, print: '#e6e6e2', lit: '#dde1d8', ground: '#17191b', strap: '#97272a', accent: '#d8342c' },
  matteBlack: { label: 'Matte black', center: '#1d1e20', edge: '#161719', stripe: 0, print: '#eceae2', lit: '#dde1d8', ground: '#131415', strap: '#202224' },
  charcoal: { label: 'Charcoal, matte', center: '#2b2d2f', edge: '#222426', stripe: 0, print: '#e9e5da', lit: '#dde1d8', ground: '#17191b', strap: '#26282a' },
  softSilver: { label: 'Soft silver, matte', center: '#dcddda', edge: '#cfd0ce', stripe: 0, print: '#1a1b1e', lit: '#23272b', ground: '#dcddd8', strap: '#a9acab', light: true },
  warmWhite: { label: 'Warm white, matte', center: '#f2e9d6', edge: '#eadfc9', stripe: 0, print: '#17181a', lit: '#2a2622', ground: '#e9e0ca', strap: '#b7a788', light: true },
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
  warmNylon:  { label: 'Warm gray nylon', brushed: 0, tone: (l) => `hsl(36 6% ${(18 + clampLight(l) * 0.52).toFixed(1)}%)` },
  slateNylon: { label: 'Slate nylon', brushed: 0, grain: true, tone: (l) => `hsl(210 5% ${(11 + (clampLight(l) / 100) ** 1.7 * 44).toFixed(1)}%)` },
  grayNylon:  { label: 'Gray nylon', brushed: 0, tone: (l) => `hsl(212 4% ${(16 + clampLight(l) * 0.46).toFixed(1)}%)` },
  blackNylon: { label: 'Black nylon', brushed: 0, tone: (l) => `hsl(215 5% ${(9 + clampLight(l) * 0.17).toFixed(1)}%)` },
  lightNylon: { label: 'Light gray nylon', brushed: 0, tone: (l) => `hsl(75 3% ${(46 + clampLight(l) * 0.36).toFixed(1)}%)` },
  whiteNylon: { label: 'Off-white nylon', brushed: 0, tone: (l) => `hsl(48 10% ${(58 + clampLight(l) * 0.34).toFixed(1)}%)` },
  sandResin:  { label: 'Sand resin', brushed: 0, tone: (l) => `hsl(38 20% ${(38 + clampLight(l) * 0.4).toFixed(1)}%)` },
};

// The bezel ring, when it isn't the same as the case. Ceramic is glossy, so its light and dark parts are far apart.
const ceramic = (hue, strength, dark, light) => (l) => `hsl(${hue} ${strength}% ${(dark + ((clampLight(l) - 18) / 80) ** 2 * (light - dark)).toFixed(1)}%)`;
// Rubber is flat and matte, so its light and dark parts stay close together.
const rubberTone = (hue, strength, light, range = 12) => (l) => `hsl(${hue} ${strength}% ${(light + (clampLight(l) / 100 - 0.72) * range).toFixed(1)}%)`;
const BEZELS = {
  match:        { label: 'Same as the case' },
  steelRing:    { label: 'Steel ring', brushed: 1, tone: STEEL },
  rubber:         { label: 'Matte rubber, black', rubber: 'black', brushed: 0, tone: rubberTone(215, 5, 17.4, 13) },
  rubberReef:     { label: 'Matte rubber, bright blue', rubber: 'bright blue', brushed: 0, tone: rubberTone(216, 62, 40) },
  rubberNavy:     { label: 'Matte rubber, navy', rubber: 'navy', brushed: 0, tone: rubberTone(219, 41, 19) },
  rubberPlatinum: { label: 'Matte rubber, pale platinum gray', rubber: 'pale platinum gray', brushed: 0, tone: rubberTone(75, 3, 73, 14) },
  rubberSlate:    { label: 'Matte rubber, slate gray', rubber: 'slate gray', brushed: 0, tone: rubberTone(210, 5, 38) },
  rubberGreen:    { label: 'Matte rubber, deep green', rubber: 'deep green', brushed: 0, tone: rubberTone(155, 36, 19) },
  rubberSage:     { label: 'Matte rubber, sage', rubber: 'sage', brushed: 0, tone: rubberTone(110, 11, 50) },
  rubberSand:     { label: 'Matte rubber, sand', rubber: 'sand', brushed: 0, tone: rubberTone(38, 26, 62) },
  rubberBurgundy: { label: 'Matte rubber, burgundy', rubber: 'burgundy', brushed: 0, tone: rubberTone(352, 48, 23) },
  rubberOrange:   { label: 'Matte rubber, burnt orange', rubber: 'burnt orange', brushed: 0, tone: rubberTone(20, 74, 45) },
  blackCeramic: { label: 'Black ceramic', ceramic: true, brushed: 0, tone: ceramic(215, 8, 5, 44) },
  greenCeramic: { label: 'Green ceramic', ceramic: true, brushed: 0, tone: ceramic(155, 38, 9, 42) },
  grayCeramic:  { label: 'Gray ceramic', ceramic: true, brushed: 0, tone: ceramic(212, 5, 30, 74) },
  whiteCeramic: { label: 'White ceramic', ceramic: true, brushed: 0, tone: ceramic(40, 14, 74, 99) },
  // Matte, with raised polished marks in the same color: one for each hole, 18 at the top
  holes:        { label: 'Matte gray ceramic, raised holes 3 to 18', ceramic: true, brushed: 0, raised: ['#5b6065', '#d3d8dc', '#858c92'], tone: ceramic(210, 5, 26, 82) },
  holesBlack:   { label: 'Matte black ceramic, raised holes 3 to 18', ceramic: true, brushed: 0, raised: ['#1d1f21', '#8d9499', '#3d4246'], tone: ceramic(210, 5, 8, 52) },
};
const bezelMaterial = (look) => (BEZELS[look.bezel] && BEZELS[look.bezel].tone ? BEZELS[look.bezel] : CASES[look.case]);

const STRAPS = {
  bracelet:     { label: 'Steel bracelet, polished centers', dot: '#c3c8cc' },  // always stainless steel, whatever the case
  rubber:       { label: 'Black rubber', rubber: '#202224' },
  rubberDial:   { label: 'Rubber in dial color' },
  // Thin, flat alligator with big scales, half matte, stitched in its own color
  leather:         { label: 'Alligator, brown', leather: '#553624' },
  leatherBlack:    { label: 'Alligator, black', leather: '#232427' },
  leatherNavy:     { label: 'Alligator, navy', leather: '#18213b' },
  leatherGreen:    { label: 'Alligator, green', leather: '#23422f' },
  leatherBurgundy: { label: 'Alligator, burgundy', leather: '#5c1e29' },
  leatherGray:     { label: 'Alligator, gray', leather: '#6b6d70' },
  leatherTan:      { label: 'Alligator, tan', leather: '#a67749' },
  // Smooth, with no ribs. smooth: the color as a shop would search for it
  rubberSage:   { label: 'Smooth rubber, sage green', rubber: '#6d7050', smooth: 'sage green' },
  smoothBlack:  { label: 'Smooth rubber, black', rubber: '#242527', smooth: 'black' },
  smoothGray:   { label: 'Smooth rubber, gray', rubber: '#7d7f80', smooth: 'gray' },
  smoothWhite:  { label: 'Smooth rubber, white', rubber: '#efeeea', smooth: 'white' },
  smoothRed:    { label: 'Smooth rubber, red', rubber: '#b3262b', smooth: 'red' },
  smoothOrange: { label: 'Smooth rubber, orange', rubber: '#e2691f', smooth: 'orange' },
  smoothYellow: { label: 'Smooth rubber, yellow', rubber: '#e3b62b', smooth: 'yellow' },
  smoothBlue:   { label: 'Smooth rubber, blue', rubber: '#1f5bb5', smooth: 'blue' },
  smoothNavy:   { label: 'Smooth rubber, navy', rubber: '#1f2d4a', smooth: 'navy blue' },
  smoothForest: { label: 'Smooth rubber, dark green', rubber: '#1f4a38', smooth: 'dark green' },
  smoothSand:   { label: 'Smooth rubber, sand', rubber: '#b9a78a', smooth: 'sand' },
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
  track: { label: 'Printed numbers, fine track' },
  slimNumbers: { label: 'Slim numbers, sunken middle' },
  slimMarkers: { label: 'Slim raised markers' },
  signal: { label: 'Signal: big glowing triangles' },
  slimRoman: { label: 'Slim Roman numerals, sunken middle' },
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

// The barrel case with a barrel-shaped window, in mm, from the center to the upper right. 37.5 mm wide.
const smoothPoints = (pts) => pts.slice(0, -1).flatMap((b, i) => {
  const a = pts[i - 1] || b, c = pts[i + 1], d = pts[i + 2] || c;
  return Array.from({ length: 8 }, (_, k) => {
    const t = k / 8;
    return [0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t ** 2 + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3));
  });
}).concat([pts[pts.length - 1]]);
const allSides = (corner) => { // mirrors one quarter to make the whole outline
  const right = smoothPoints([...corner, ...corner.slice(0, -1).reverse().map(([x, y]) => [x, -y])]);
  return `M${[...right.map(([x, y]) => [x, -y]), ...right.map(([x, y]) => [-x, y])].map((p) => p.map((n) => n.toFixed(2)).join(' ')).join('L')}Z`;
};
const BARREL = {
  outside: [[12.54, 18.92], [13.21, 17.07], [14.61, 14.63], [15.84, 12.65], [17.07, 10.07], [18.02, 6.72], [18.58, 3.08], [18.75, 0]],
  opening: [[10.1, 15.35], [12.45, 11.9], [14.45, 6.6], [15.4, 0]],
  screws: [13.95, 13],
};
// The barrel case with a metal bezel plate: softer corners, and a fine scale cut into the top.
const BEZEL_BARREL = {
  outside: [[12.3, 20.25], [13.05, 20], [13.5, 19.2], [14.75, 16.85], [16.35, 13.1], [17.55, 9.3], [18.4, 5], [18.75, 0]],
  opening: [[10.5, 15.3], [11.2, 15.05], [11.65, 14.3], [12.7, 11.75], [13.75, 8.6], [14.6, 4.4], [14.9, 0]],
  screws: [13.35, 13.6], plate: true,
};
// The window drawn a little smaller, for the lines printed along its edge.
const barrelInside = (mm, { opening, plate } = BARREL) => opening.map(([x, y], i) =>
  (plate ? [x * (1 - mm / 14.9), y * (1 - mm / 15.3)] : [x - mm, i ? y : y - mm]));
// How far the center is from that line, toward a given angle.
function barrelReach(angle, mm, window) {
  const [dx, dy] = polar(angle, 1).map(Math.abs), points = smoothPoints(barrelInside(mm, window));
  if (dx * points[0][1] <= dy * points[0][0]) return points[0][1] / dy; // the flat top or bottom
  const i = points.findIndex(([x, y]) => dx * y <= dy * x), [a, b] = [points[i - 1], points[i]];
  const side = ([x, y]) => dx * y - dy * x, k = side(a) / (side(a) - side(b));
  return Math.hypot(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k);
}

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
  // A little smaller, with room for a wide bezel. The case runs out past the bezel at each end and
  // stops in one edge as wide as the strap, so the two meet in a seam.
  roundSport: {
    label: 'Round, 39 mm, runs into the strap', bezel: () => ring(120)(19.1), strap: { start: 23, width: 21.4 }, pusher: 18.9, crownOut: -0.5, seam: true, draft: true,
    path: 'M15-12.46A19.5 19.5 0 0 1 15 12.46C12.1 15.95 11.1 18.4 10.7 23.1Q0 23.7-10.7 23.1C-11.1 18.4-12.1 15.95-15 12.46A19.5 19.5 0 0 1-15-12.46C-12.1-15.95-11.1-18.4-10.7-23.1Q0-23.7 10.7-23.1C11.1-18.4 12.1-15.95 15-12.46Z',
  },
  // dialScale: the window is a little narrower than a round dial, so the print and the hands are smaller.
  barrelWindow: {
    label: 'Barrel, barrel-shaped window', bezel: ring(72), strap: { start: 18.7, width: 18 }, pusher: 18.7, crownOut: -1.1, barrel: BARREL, dialScale: 0.94,
    path: allSides(BARREL.outside),
  },
  barrelBezel: {
    label: 'Barrel, metal bezel plate', bezel: ring(72), strap: { start: 20, width: 18 }, pusher: 18.4, crownOut: -1.0, barrel: BEZEL_BARREL, dialScale: 0.93,
    path: allSides(BEZEL_BARREL.outside),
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
  // Broad and mostly glow, on a thin dark stem, to read at a glance
  signal: {
    label: 'Signal, extra broad',
    half: (s, length, w) => [[0, 2.6], [s * 0.4, 2.6], [s * 0.4, -length * 0.2], [s * w * 1.3, -length * 0.27], [s * w * 1.3, -length + w * 1.9], [0, -length]],
    lume: (length, w) => [[-w * 0.98, -length * 0.27 - 0.3], [-w * 0.98, -length + w * 1.98], [0, -length + 0.5], [w * 0.98, -length + w * 1.98], [w * 0.98, -length * 0.27 - 0.3]],
  },
  lance: {
    label: 'Lance, black (no glow)', black: true,
    half: (s, length, w) => [[0, 2.4], [s * 0.36, 2.4], [s * 0.42, 0], [s * w * 0.42, -length * 0.12], [s * w * 0.95, -length * 0.52], [s * 0.1, -length], [0, -length]],
    lume: () => null,
  },
  lanceBlue: { label: 'Lance, blue (no glow)', blue: true, half: (...a) => HANDS.lance.half(...a), lume: () => null },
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

// A colored tip on the top pusher, the one that marks a shot.
const PUSHERS = {
  auto: { label: 'Comes with the dial style' }, // what every look had before this was a choice
  bezel: { label: 'Match the bezel' },
  steel: { label: 'Plain steel', color: '#c3c8cc', plain: true },
  amber: { label: 'Amber tip', color: ACCENT },
  orange: { label: 'Orange tip', color: '#e5671c' },
  red: { label: 'Red tip', color: '#c42a2c' },
  burgundy: { label: 'Burgundy tip', color: '#6d2130' },
  blue: { label: 'Bright blue tip', color: '#2a62b0' },
  navy: { label: 'Navy tip', color: '#1f2f52' },
  green: { label: 'Green tip', color: '#24634a' },
  sage: { label: 'Sage tip', color: '#7d9272' },
  sand: { label: 'Sand tip', color: '#c0aa83' },
  white: { label: 'White tip', color: '#efeeea' },
  black: { label: 'Black tip', color: '#242527' },
};
const NO_TIP = ['roman', 'bridges', 'sandpiper', 'field', 'sunray', 'track', 'slimNumbers', 'slimMarkers', 'slimRoman', 'signal'];
function tipColor(look) {
  const tip = PUSHERS[look.pusher || 'auto'];
  if (tip.color) return tip.plain ? '' : tip.color;
  if (look.pusher === 'bezel') {
    const { tone } = bezelMaterial(look);
    return tone === STEEL ? '' : tone(72); // a steel pusher already matches steel
  }
  const colors = DIALS[look.dial];
  return NO_TIP.includes(look.style) ? '' : colors.gold ? GOLD(85) : colors.accent || ACCENT;
}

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
  { name: 'Barrel Dark', shape: 'barrelBezel', style: 'slimMarkers', hands: 'baton', dial: 'charcoal', case: 'grayNylon', bezel: 'steelRing', strap: 'rubberSage' },
  { name: 'Barrel Light', shape: 'barrelBezel', style: 'slimNumbers', hands: 'lance', dial: 'warmWhite', case: 'grayNylon', bezel: 'steelRing', strap: 'rubberSage' },
  { name: 'Barrel Dressy', shape: 'barrelBezel', style: 'slimRoman', hands: 'lanceBlue', dial: 'softSilver', case: 'grayNylon', bezel: 'steelRing', strap: 'rubberSage' },
  { name: 'Barrel Sage', shape: 'barrelWindow', style: 'track', hands: 'lance', dial: 'cream', case: 'warmNylon', strap: 'rubberSage' },
  { name: 'Barrel Navy', shape: 'barrelWindow', style: 'slimRoman', hands: 'lanceBlue', dial: 'softSilver', case: 'grayNylon', bezel: 'rubber', strap: 'smoothNavy' },
  // Black nylon goes with a steel bracelet better than gray: it contrasts, where gray looks like a near miss
  { name: 'Barrel Two-Tone', shape: 'barrelWindow', style: 'track', hands: 'baton', dial: 'black', case: 'blackNylon', bezel: 'steelRing', strap: 'bracelet' },
  { name: 'Barrel Black', shape: 'barrelWindow', style: 'slimRoman', hands: 'lanceBlue', dial: 'softSilver', case: 'blackNylon', bezel: 'rubber', strap: 'bracelet' },
  { name: 'Barrel Green', shape: 'barrelWindow', style: 'slimNumbers', hands: 'signal', dial: 'matteBlack', case: 'blackResin', bezel: 'rubberGreen', strap: 'rubber' },
  { name: 'Breakwater', shape: 'roundSport', style: 'signal', hands: 'signal', dial: 'matteBlack', case: 'grayNylon', bezel: 'rubber', strap: 'smoothBlack' },
  { name: 'Breakwater Blue', shape: 'roundSport', style: 'signal', hands: 'signal', dial: 'matteBlack', case: 'grayNylon', bezel: 'rubberReef', strap: 'smoothBlack' },
  { name: 'Breakwater Navy', shape: 'roundSport', style: 'signal', hands: 'signal', dial: 'matteBlack', case: 'grayNylon', bezel: 'rubberNavy', strap: 'smoothBlack' },
  { name: 'Breakwater Platinum', shape: 'roundSport', style: 'signal', hands: 'signal', dial: 'matteBlack', case: 'grayNylon', bezel: 'rubberPlatinum', strap: 'smoothBlack' },
  { name: 'Breakwater Slate', shape: 'roundSport', style: 'signal', hands: 'signal', dial: 'matteBlack', case: 'grayNylon', bezel: 'rubberSlate', strap: 'smoothBlack' },
  { name: 'Breakwater Green', shape: 'roundSport', style: 'signal', hands: 'signal', dial: 'matteBlack', case: 'grayNylon', bezel: 'rubberGreen', strap: 'smoothBlack' },
  { name: 'Breakwater Sage', shape: 'roundSport', style: 'signal', hands: 'signal', dial: 'matteBlack', case: 'grayNylon', bezel: 'rubberSage', strap: 'smoothBlack' },
  { name: 'Breakwater Sand', shape: 'roundSport', style: 'signal', hands: 'signal', dial: 'matteBlack', case: 'grayNylon', bezel: 'rubberSand', strap: 'smoothBlack' },
  { name: 'Breakwater Burgundy', shape: 'roundSport', style: 'signal', hands: 'signal', dial: 'matteBlack', case: 'grayNylon', bezel: 'rubberBurgundy', strap: 'smoothBlack' },
  { name: 'Breakwater Orange', shape: 'roundSport', style: 'signal', hands: 'signal', dial: 'matteBlack', case: 'grayNylon', bezel: 'rubberOrange', strap: 'smoothBlack' },
  { name: 'Breakwater Tan', shape: 'roundSport', style: 'signal', hands: 'signal', dial: 'matteBlack', case: 'grayNylon', bezel: 'rubber', strap: 'leatherTan' },
  // The Barrel Dressy on each alligator strap
  { name: 'Dressy Navy', shape: 'barrelBezel', style: 'slimRoman', hands: 'lanceBlue', dial: 'softSilver', case: 'grayNylon', bezel: 'steelRing', strap: 'leatherNavy' },
  { name: 'Dressy Brown', shape: 'barrelBezel', style: 'slimRoman', hands: 'lanceBlue', dial: 'softSilver', case: 'grayNylon', bezel: 'steelRing', strap: 'leather' },
  { name: 'Dressy Black', shape: 'barrelBezel', style: 'slimRoman', hands: 'lanceBlue', dial: 'softSilver', case: 'grayNylon', bezel: 'steelRing', strap: 'leatherBlack' },
  { name: 'Dressy Green', shape: 'barrelBezel', style: 'slimRoman', hands: 'lanceBlue', dial: 'softSilver', case: 'grayNylon', bezel: 'steelRing', strap: 'leatherGreen' },
  { name: 'Dressy Burgundy', shape: 'barrelBezel', style: 'slimRoman', hands: 'lanceBlue', dial: 'softSilver', case: 'grayNylon', bezel: 'steelRing', strap: 'leatherBurgundy' },
  { name: 'Dressy Gray', shape: 'barrelBezel', style: 'slimRoman', hands: 'lanceBlue', dial: 'softSilver', case: 'grayNylon', bezel: 'steelRing', strap: 'leatherGray' },
  { name: 'Dressy Tan', shape: 'barrelBezel', style: 'slimRoman', hands: 'lanceBlue', dial: 'softSilver', case: 'grayNylon', bezel: 'steelRing', strap: 'leatherTan' },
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
let strapEnd = 42; // how far down the strap is drawn. watch3d.js draws it longer
const strapHalf = ({ start, width, taper = 0.0095 }, y) => width / 2 * (1 - (y - start) * taper);
function strapPath(strap, inset = 0) {
  const a = strapHalf(strap, strap.start) - inset, b = strapHalf(strap, strapEnd) - inset;
  return [-1, 1].map((s) =>
    `M${-a} ${s * strap.start}L${-b} ${s * strapEnd}H${b}L${a} ${s * strap.start}Z`).join('');
}

// Our own steel bracelet: wide brushed H-shaped links, with a raised polished link set into each
// joint. It narrows toward the clasp.
function braceletSvg(shapeStrap) {
  const strap = { taper: 0.0135, ...shapeStrap }, pitch = 5.1, first = strap.start - 2; // the first link starts under the case
  const stops = (list) => list.map(([at, l]) => `<stop offset="${at}" stop-color="${STEEL(l)}"/>`).join('');
  let out = `<linearGradient id="hLink" x1="0" x2="1">${stops([[0, 52], [0.06, 80], [0.3, 73], [0.7, 69], [0.94, 62], [1, 38]])}</linearGradient>` +
    `<linearGradient id="hEnd" x1="0" y1="0" x2="0" y2="1">${stops([[0, 92], [0.5, 74], [1, 46]])}</linearGradient>` +
    `<linearGradient id="centerLink" x1="0" y1="0" x2=".25" y2="1">${stops([[0, 70], [0.16, 98], [0.36, 90], [0.5, 50], [0.66, 62], [0.86, 92], [1, 48]])}</linearGradient>` +
    `<path d="${strapPath({ ...strap, start: first }, 0.4)}" fill="${STEEL(18)}"/>`;
  for (const side of [-1, 1]) {
    const at = (x, y) => `${x.toFixed(2)} ${(side * y).toFixed(2)}`;
    for (let i = 0; first + i * pitch < 43; i++) { // the wide links
      const y0 = first + i * pitch, y1 = y0 + pitch - 0.22, a = strapHalf(strap, y0), b = strapHalf(strap, y1);
      const d = `M${at(-a + 0.25, y0)}L${at(a - 0.25, y0)}L${at(a, y0 + 0.3)}L${at(b, y1 - 0.3)}L${at(b - 0.25, y1)}L${at(-b + 0.25, y1)}L${at(-b, y1 - 0.3)}L${at(-a, y0 + 0.3)}Z`;
      let light = '', dark = '';
      for (let k = 0, x = -b + 0.35; x < b - 0.3; x += 0.13, k++) { // brushed along its length
        const line = `M${at(x, y0 + 0.12)}L${at(x, y1 - 0.12)}`;
        if (noise(k + i * 50) < 0.5) light += line; else dark += line;
      }
      out += `<path d="${d}" fill="url(#hLink)"/><path d="${light}" stroke="#fff" stroke-width=".06" opacity=".2"/><path d="${dark}" stroke="#000" stroke-width=".06" opacity=".1"/>` +
        `<path d="M${at(-a + 0.25, side < 0 ? y1 : y0)}L${at(a - 0.25, side < 0 ? y1 : y0)}" stroke="#fff" stroke-width=".14" opacity=".65"/>` +
        `<path d="M${at(-a + 0.14, y0 + 0.3)}L${at(-b + 0.14, y1 - 0.3)}" stroke="#fff" stroke-width=".26" opacity=".75"/><path d="M${at(a - 0.14, y0 + 0.3)}L${at(b - 0.14, y1 - 0.3)}" stroke="${STEEL(88)}" stroke-width=".26" opacity=".7"/>`;
    }
    for (let i = 1; first + i * pitch < 45; i++) { // the polished ones, over the joints
      const y = side * (first + i * pitch - 0.11), w = strapHalf(strap, first + i * pitch) * 0.43, h = 1.72;
      out += `<rect x="${(-w - 0.16).toFixed(2)}" y="${(y - h - 0.16).toFixed(2)}" width="${(2 * w + 0.32).toFixed(2)}" height="${2 * h + 0.32}" rx=".75" fill="${STEEL(20)}"/>` +
        `<rect x="${(-w).toFixed(2)}" y="${(y - h).toFixed(2)}" width="${(2 * w).toFixed(2)}" height="${2 * h}" rx=".62" fill="url(#centerLink)"/>` +
        `<rect x="${(-w + 0.3).toFixed(2)}" y="${(y - h + 0.28).toFixed(2)}" width="${(2 * w - 0.6).toFixed(2)}" height=".42" rx=".21" fill="#fff" opacity=".8"/>`;
    }
  }
  return `<clipPath id="braceletClip"><path d="${strapPath({ ...strap, start: first })}"/></clipPath><g clip-path="url(#braceletClip)">${out}</g>`;
}

// A line down the strap at a fraction of its half width, on both sides.
function strapLines(strap, fraction, shift, extra) {
  const a = strapHalf(strap, strap.start) * fraction, b = strapHalf(strap, strapEnd) * fraction;
  return `<path d="M${-a + shift} ${strap.start}L${-b + shift} ${strapEnd}M${a + shift} ${strap.start}L${b + shift} ${strapEnd}" fill="none" ${extra}/>`;
}

const bothEnds = (half) => `<g>${half}</g><g transform="rotate(180)">${half}</g>`;

// A molded strap that continues the case: soft edges and a ribbed center.
function rubberSvg(strap, color, smooth) {
  let half = strapLines(strap, 0.57, 0, 'stroke="#000" stroke-width=".45" opacity=".5"');
  half += strapLines(strap, 0.57, 0.35, 'stroke="#fff" stroke-width=".16" opacity=".16"');
  for (let y = strap.start + 2.4; y < strapEnd; y += 2.15) {
    const w = strapHalf(strap, y) * 0.49;
    half += `<rect x="${-w}" y="${y}" width="${2 * w}" height=".5" rx=".25" opacity=".42"/>`;
    half += `<rect x="${-w}" y="${y + 0.5}" width="${2 * w}" height=".13" fill="#fff" opacity=".13"/>`;
  }
  return `<path d="${strapPath(strap)}" fill="${color}"/><path d="${strapPath(strap)}" fill="url(#strapShade)"/>${smooth ? '' : bothEnds(half)}`;
}

// A dress strap in flat alligator, cut from the part of the skin with the biggest scales: two to a
// row with a wandering crease between them, and a narrow wrinkled fold between the rows. The
// stitches are in the strap's own color and start below the first row.
function leatherSvg(strap, { leather }) {
  const f = (v) => v.toFixed(2);
  const row = strap.width * 0.74, fold = strap.width * 0.062, first = strap.width * 0.4;
  const thread = mixColor(leather, '#ffffff', 0.27);
  const half = (side) => {
    const lit = side === 1 ? 'scaleLit' : 'scaleLitTurned'; // the far half is drawn turned around
    let out = '', top = strap.start - 2, bottom = strap.start + first, stitches = bottom;
    // Where the crease sits at the top and bottom of each row, across half the strap
    const crease = side === 1 ? [[0.36, 0.3], [0.2, -0.13], [-0.14, -0.22]] : [[-0.3, -0.24], [-0.12, 0.16], [0.18, 0.26]];
    for (let n = 0; top < strapEnd + 1; n++) {
      const w = strapHalf(strap, top) + 1, [a, b] = crease[n % 3].map((v) => v * strapHalf(strap, top));
      const r = 1, lean = (b - a) / (bottom - top), bow = 0.22;
      for (const s of [-1, 1]) {
        const g = s * 0.1; // half the crease
        const d = `M${f(s * w)} ${f(top + bow * 2)}Q${f(s * w / 2)} ${f(top)} ${f(a + g + s * r)} ${f(top)}Q${f(a + g)} ${f(top)} ${f(a + g + lean * r)} ${f(top + r)}` +
          `C${f(a + g + lean * r)} ${f(top + (bottom - top) * 0.45)} ${f(b + g)} ${f(top + (bottom - top) * 0.5)} ${f(b + g - lean * r)} ${f(bottom - r)}` +
          `Q${f(b + g)} ${f(bottom)} ${f(b + g + s * r)} ${f(bottom)}Q${f(s * w / 2)} ${f(bottom)} ${f(s * w)} ${f(bottom - bow * 2)}Z`;
        out += `<path d="${d}" fill="${leather}"/><path d="${d}" fill="url(#${lit})"/><path d="${d}" fill="none" stroke="#fff" stroke-width=".09" opacity=".2"/>`;
      }
      // The fold: a raised strip between two creases, pinched here and there
      const y0 = bottom + 0.14, y1 = bottom + fold - 0.14, m = (y0 + y1) / 2;
      let x = -w;
      for (let k = 0; x < w; k++) {
        const end = x + w * (0.3 + noise(n * 23 + k * 7 + side * 41) * 0.5), q = (x + end) / 2;
        const d = `M${f(x + 0.08)} ${f(m)}Q${f(x + 0.3)} ${f(y0)} ${f(q)} ${f(y0)}Q${f(end - 0.3)} ${f(y0)} ${f(end - 0.08)} ${f(m)}Q${f(end - 0.3)} ${f(y1)} ${f(q)} ${f(y1)}Q${f(x + 0.3)} ${f(y1)} ${f(x + 0.08)} ${f(m)}Z`;
        out += `<path d="${d}" fill="${leather}"/><path d="${d}" fill="url(#${lit})"/><path d="M${f(x + 0.4)} ${f(m - side * 0.1 + 0.05)}H${f(end - 0.4)}" stroke="#fff" stroke-width=".12" opacity=".22"/>`;
        x = end;
      }
      top = bottom + fold; bottom = top + row * (1 - n * 0.06);
    }
    const sewn = { ...strap, start: stitches + 0.3 }, edge = (extra) => {
      const at = (y) => strapHalf(strap, y) * 0.86;
      return `<path d="M${f(-at(sewn.start))} ${f(sewn.start)}L${f(-at(strapEnd))} ${strapEnd}M${f(at(sewn.start))} ${f(sewn.start)}L${f(at(strapEnd))} ${strapEnd}" fill="none" ${extra}/>`;
    };
    return out + edge('stroke="#000" stroke-width=".42" opacity=".3"') + edge(`stroke="${thread}" stroke-width=".22" stroke-dasharray="1.05 .5" stroke-linecap="round"`);
  };
  const scaleStops = '<stop stop-color="#fff" stop-opacity=".16"/><stop offset=".4" stop-color="#fff" stop-opacity=".05"/><stop offset=".75" stop-opacity=".05"/><stop offset="1" stop-opacity=".24"/>';
  return `<linearGradient id="scaleLit" x1="0" y1="0" x2=".5" y2="1">${scaleStops}</linearGradient><linearGradient id="scaleLitTurned" x1="1" y1="1" x2=".5" y2="0">${scaleStops}</linearGradient>` +
    `<linearGradient id="leatherShine" x1="0" x2="1"><stop stop-opacity=".45"/><stop offset=".035" stop-color="#fff" stop-opacity=".2"/><stop offset=".08" stop-opacity=".08"/><stop offset=".3" stop-color="#fff" stop-opacity=".09"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset=".93" stop-opacity=".12"/><stop offset=".965" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-opacity=".5"/></linearGradient>` +
    `<path d="${strapPath(strap)}" fill="${mixColor(leather, '#000000', 0.55)}"/><g clip-path="url(#strapClip)"><g>${half(1)}</g><g transform="rotate(180)">${half(2)}</g></g>` +
    `<path d="${strapPath(strap)}" fill="url(#leatherShine)"/>`;
}

function strapSvg(look) {
  const { strap } = SHAPES[look.shape];
  const kind = STRAPS[look.strap];
  if (kind.leather) return leatherSvg(strap, kind);
  if (look.strap === 'bracelet') return braceletSvg(SHAPES[look.shape].barrel ? { start: strap.start, width: 24.4, taper: 0.0158 } : strap); // as wide as the barrel's end, so it needs no strap blocks
  return rubberSvg(strap, kind.rubber || DIALS[look.dial].strap, kind.smooth);
}

// The thin dark line where the case meets the strap, and the strap's own rounded end
const seamSvg = () => [-1, 1].map((s) =>
  `<path d="M-10.6 ${s * 23.3}Q0 ${s * 23.9} 10.6 ${s * 23.3}" fill="none" stroke="#000" stroke-width=".45" opacity=".7"/>` +
  `<path d="M-10.3 ${s * 23.75}Q0 ${s * 24.35} 10.3 ${s * 23.75}" fill="none" stroke="#fff" stroke-width=".14" opacity=".28"/>`).join('');

// Four lugs that hold the strap of a round case
function lugsSvg() {
  let out = '';
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const p = (x, y) => `${sx * x} ${sy * y}`;
      out += `<path d="M${p(9.9, 12)}L${p(9.9, 22.4)}Q${p(9.9, 23.4)} ${p(10.9, 23.4)}L${p(11.3, 23.4)}Q${p(12.4, 23.2)} ${p(12.9, 21.4)}L${p(17.6, 9.5)}Z" fill="url(#caseTop)" stroke="url(#caseEdge)" stroke-width=".4"/>`;
    }
  }
  return out;
}

// The square blocks at each end that hold the strap of the barrel case
function strapBlocksSvg() {
  return [-1, 1].flatMap((sx) => [-1, 1].map((sy) => {
    const x = sx < 0 ? -12.35 : 9.1, y = sy < 0 ? -23 : 17;
    return `<rect x="${x}" y="${y}" width="3.25" height="6" rx=".35" fill="url(#caseTop)" stroke="url(#caseEdge)" stroke-width=".25"/>` +
      `<rect x="${x}" y="${y}" width="3.25" height="6" rx=".35" fill="#000" opacity=".16"/><rect x="${x}" y="${sy < 0 ? -19.6 : 18.8}" width="3.25" height=".8" opacity=".3"/>`;
  })).join('');
}

// The metal plate on top: brushed, with a bright sloped edge and 60 fine lines cut into it.
function bezelPlateSvg({ outside, opening, screws, plate }, { tone, brushed, raised }) {
  const scaled = (k, m) => outside.map(([x, y]) => [x * k, y * m]);
  const d = allSides(scaled(0.985, 0.985)) + allSides(opening), top = allSides(scaled(0.94, 0.94)) + allSides(opening);
  const stops = [[0, 82], [0.3, 60], [0.55, 71], [1, 48]].map(([at, l]) => `<stop offset="${at}" stop-color="${tone(l)}"/>`).join('');
  const edge = [[0, 97], [0.4, 70], [0.6, 90], [1, 40]].map(([at, l]) => `<stop offset="${at}" stop-color="${tone(l)}"/>`).join('');
  let out = `<linearGradient id="plateTop" x1="0" y1="0" x2=".7" y2="1">${stops}</linearGradient><linearGradient id="plateEdge" x1="0" y1="0" x2="1" y2="1">${edge}</linearGradient>` +
    `<clipPath id="plateClip"><path clip-rule="evenodd" d="${top}"/></clipPath><path fill-rule="evenodd" d="${d}" fill="url(#plateEdge)"/><path fill-rule="evenodd" d="${top}" fill="url(#plateTop)"/>`;
  let light = '', dark = '';
  for (let i = 0; i < 260; i++) {
    const line = `M${(noise(i) * 36 - 18).toFixed(2)} ${(noise(i + 900) * 40 - 26).toFixed(2)}v${(3 + noise(i + 400) * 9).toFixed(1)}`;
    if (i % 2) light += line; else dark += line;
  }
  if (brushed) out += `<g clip-path="url(#plateClip)" stroke-width=".07"><path d="${light}" stroke="#fff" opacity=".2"/><path d="${dark}" stroke="#000" opacity=".13"/></g>`;
  return out + plateMarksSvg({ opening, screws, plate }, { tone, raised });
}

// What is cut into or raised on that plate: hole marks, or the fine scale.
function plateMarksSvg({ opening, screws, plate }, { tone, raised }) {
  let out = '';
  if (raised) { // one mark for each hole, 18 at the top. Every third is a number
    for (let hole = 1; hole <= 18; hole++) {
      const angle = hole * 20, [x, y] = polar(angle, barrelReach(angle, 0, { opening, plate: true }) + 1.5);
      if (Math.hypot(Math.abs(x) - screws[0], Math.abs(y) - screws[1]) < 1.5) continue;
      out += `<g transform="translate(${xy([x, y])}) rotate(${angle})">${hole % 3 ? `<rect x="-.2" y="-.55" width=".5" height="1.2" rx=".1" fill="${raised[0]}"/><rect x="-.22" y="-.6" width=".44" height="1.15" rx=".1" fill="${raised[1]}"/>`
        : `<text y=".62" text-anchor="middle" font-size="1.75" font-weight="600" font-family="system-ui, sans-serif" fill="${raised[1]}" stroke="${raised[0]}" stroke-width=".05">${hole}</text>`}</g>`;
    }
    return out;
  }
  if (!plate) return out;
  const scale = scaleColor(tone);
  for (let m = 0; m < 60; m++) {
    const five = m % 5 === 0, r = barrelReach(m * 6, 0, { opening, plate: true }) + 0.6, [x, y] = polar(m * 6, r + 0.4);
    if (Math.hypot(Math.abs(x) - screws[0], Math.abs(y) - screws[1]) < 1.6) continue;
    out += `<path d="M${xy(polar(m * 6, r))}L${xy(polar(m * 6, r + (five ? 1 : 0.6)))}" stroke="${scale}" stroke-width="${five ? 0.2 : 0.11}"/>`;
  }
  return out;
}

// The engraved scale: light on a dark bezel and dark on a white one, or it couldn't be read.
function scaleColor(tone) {
  const lightness = parseFloat(tone(70).split(' ')[2]);
  return lightness < 45 ? '#c9ced2' : lightness > 80 ? '#55595d' : tone(10);
}

// The barrel case's window, with the edge's shadow on the dial, and four screws.
function barrelWindowSvg(window, material, separate) {
  const { tone } = material;
  const { opening, screws, plate } = window, path = allSides(opening);
  let out = plate || separate ? bezelPlateSvg(window, material) : '';
  out += `<clipPath id="barrelOpening"><path d="${path}"/></clipPath><path d="${path}" fill="none" stroke="${tone(30)}" stroke-width=".9"/>` +
    `<path d="${path}" fill="none" stroke="${tone(86)}" stroke-width=".3" transform="translate(.1 .14)"/>` +
    `<g clip-path="url(#barrelOpening)"><path d="${path}" fill="none" stroke="#000" stroke-width="1.5" opacity=".2" transform="translate(.25 .35)"/></g>` +
    `<path d="${path}" fill="none" stroke="${tone(14)}" stroke-width=".16"/>`;
  [[1, -1, 20], [1, 1, 57], [-1, 1, 94], [-1, -1, 131]].forEach(([sx, sy, turn]) => {
    out += `<g transform="translate(${sx * screws[0]} ${sy * screws[1]}) rotate(${plate ? 0 : turn})"><circle r="1" fill="#000" opacity=".55"/><circle r=".88" fill="url(#cap)"/>` +
      `<path d="M-.6 0H.6${plate ? '' : 'M0 -.6V.6'}" stroke="#30353a" stroke-width=".25"/></g>`;
  });
  return out;
}

// A dial that fills the barrel window, right into the corners.
function barrelDialSvg(look) {
  const { print, edge } = DIALS[look.dial], { dialScale: size, barrel } = SHAPES[look.shape];
  if (SLIM[look.style]) return slimDialSvg(look, barrel);
  if (look.style !== 'track') return `<rect x="-20" y="-20" width="40" height="40" fill="${edge}"/><g transform="scale(${size})">${dialSvg(look)}</g>`;
  let out = '<rect x="-20" y="-20" width="40" height="40" fill="url(#dialFill)"/>';
  for (const mm of [0.75, 1.4]) out += `<path d="${allSides(barrelInside(mm, barrel))}" fill="none" stroke="${print}" stroke-width=".06"/>`;
  for (let m = 0; m < 60; m++) {
    out += `<path d="M${xy(polar(m * 6, barrelReach(m * 6, 1.4, barrel)))}L${xy(polar(m * 6, barrelReach(m * 6, 0.75, barrel)))}" stroke="${print}" stroke-width="${m % 5 ? 0.09 : 0.28}"/>`;
  }
  const far = { 1: 13.9, 2: 12.7, 3: 12, 4: 12.7, 5: 13.9, 7: 13.9, 8: 12.7, 9: 12, 10: 11.8, 11: 13.9, 12: 11.9 };
  for (const h in far) out += trackNumber(h, far[h], 4.3, print);
  return out + `<circle r="7.4" fill="none" stroke="${print}" stroke-width=".06"/>` + (WATCH.name ? nameSvg(look, print) : '') + subDialSvg(look);
}

const trackNumber = (h, r, size, color) => {
  const [x, y] = polar(h * 30, r);
  return `<text x="${x.toFixed(2)}" y="${(y + size * 0.33).toFixed(2)}" text-anchor="middle" font-size="${size}" font-family="Baskerville, 'Libre Baskerville', Cambria, Caladea, 'Times New Roman', serif" fill="${color}">${h}</text>`;
};

// ---- The three slim dials: numbers, raised markers or Roman numerals, with a raised minute track.
// The number shapes come from two free fonts, Jost and Cinzel (SIL Open Font License).
const SLIM_DIGITS = {
  0: [8.45, 'M1.76 -4.93Q1.76 -5.79 1.93 -6.51Q2.1 -7.24 2.42 -7.77Q2.75 -8.3 3.2 -8.58Q3.66 -8.87 4.23 -8.87Q4.8 -8.87 5.25 -8.58Q5.7 -8.3 6.03 -7.77Q6.35 -7.24 6.52 -6.51Q6.69 -5.79 6.69 -4.93Q6.69 -4.07 6.52 -3.35Q6.35 -2.62 6.03 -2.09Q5.7 -1.56 5.25 -1.27Q4.8 -0.99 4.23 -0.99Q3.66 -0.99 3.2 -1.27Q2.75 -1.56 2.42 -2.09Q2.1 -2.62 1.93 -3.35Q1.76 -4.07 1.76 -4.93ZM0.56 -4.93Q0.56 -3.45 1.03 -2.31Q1.49 -1.17 2.32 -0.51Q3.14 0.14 4.23 0.14Q5.31 0.14 6.13 -0.51Q6.96 -1.17 7.42 -2.31Q7.89 -3.45 7.89 -4.93Q7.89 -6.41 7.42 -7.55Q6.96 -8.69 6.13 -9.35Q5.31 -10 4.23 -10Q3.14 -10 2.32 -9.35Q1.49 -8.69 1.03 -7.55Q0.56 -6.41 0.56 -4.93Z'],
  1: [6.34, 'M1.13 -7.92 3.31 -8.56V0H4.51V-10L1.13 -9.15Z'],
  2: [8.01, 'M0.28 0H7.24V-1.13H2.75L5.89 -4.32Q6.46 -4.92 6.83 -5.66Q7.2 -6.41 7.2 -7.17Q7.2 -7.62 7.01 -8.11Q6.83 -8.61 6.45 -9.04Q6.07 -9.46 5.48 -9.74Q4.89 -10.01 4.07 -10.01Q3.06 -10.01 2.33 -9.57Q1.61 -9.13 1.23 -8.33Q0.85 -7.54 0.85 -6.48H2.04Q2.04 -7.23 2.28 -7.77Q2.52 -8.31 2.98 -8.6Q3.44 -8.89 4.07 -8.89Q4.52 -8.89 4.87 -8.73Q5.23 -8.58 5.47 -8.32Q5.72 -8.07 5.85 -7.76Q5.97 -7.45 5.97 -7.13Q5.97 -6.73 5.85 -6.37Q5.73 -6.01 5.5 -5.67Q5.27 -5.32 4.94 -4.97Z'],
  3: [7.69, 'M3.56 -4.86Q4.52 -4.86 5.24 -5.2Q5.96 -5.54 6.37 -6.11Q6.77 -6.69 6.77 -7.38Q6.77 -8.08 6.44 -8.68Q6.11 -9.27 5.5 -9.63Q4.89 -10 4.04 -10Q3.24 -10 2.61 -9.67Q1.99 -9.34 1.63 -8.76Q1.27 -8.18 1.27 -7.41H2.41Q2.41 -8.06 2.89 -8.49Q3.37 -8.92 4.06 -8.92Q4.55 -8.92 4.88 -8.72Q5.21 -8.52 5.38 -8.16Q5.55 -7.8 5.55 -7.34Q5.55 -6.99 5.42 -6.68Q5.28 -6.37 5.03 -6.13Q4.77 -5.9 4.41 -5.77Q4.04 -5.63 3.56 -5.63ZM3.99 0.14Q4.87 0.14 5.56 -0.2Q6.25 -0.54 6.65 -1.15Q7.06 -1.77 7.06 -2.61Q7.06 -3.34 6.78 -3.86Q6.51 -4.38 6.02 -4.71Q5.54 -5.04 4.91 -5.2Q4.28 -5.35 3.56 -5.35V-4.58Q4.04 -4.58 4.45 -4.46Q4.86 -4.35 5.17 -4.12Q5.48 -3.89 5.65 -3.54Q5.83 -3.2 5.83 -2.75Q5.83 -2.21 5.61 -1.82Q5.38 -1.42 4.96 -1.2Q4.55 -0.99 3.99 -0.99Q3.42 -0.99 2.99 -1.2Q2.55 -1.41 2.3 -1.77Q2.06 -2.14 2.06 -2.61H0.85Q0.85 -2.03 1.07 -1.53Q1.3 -1.03 1.7 -0.65Q2.11 -0.28 2.69 -0.07Q3.27 0.14 3.99 0.14Z'],
  4: [8.21, 'M0.28 -1.97H7.79V-3.03H5.77H5.54H2.25L5.04 -7.2V-2.63V-2.48V0H6.24V-9.86H5.75Z'],
  5: [7.94, 'M7.38 -3.24Q7.38 -4.23 7 -4.97Q6.62 -5.72 5.95 -6.14Q5.28 -6.56 4.44 -6.56Q4.07 -6.56 3.7 -6.47Q3.32 -6.38 2.97 -6.2L3.63 -8.8H7.35V-9.86H2.7L1.41 -4.61Q1.92 -4.96 2.3 -5.15Q2.69 -5.34 3.08 -5.42Q3.46 -5.49 3.93 -5.49Q4.56 -5.49 5.06 -5.21Q5.56 -4.93 5.85 -4.42Q6.14 -3.92 6.14 -3.24Q6.14 -2.56 5.88 -2.06Q5.62 -1.55 5.13 -1.27Q4.63 -0.99 3.93 -0.99Q3.39 -0.99 2.9 -1.22Q2.41 -1.45 2.04 -1.82Q1.66 -2.2 1.44 -2.62L0.42 -1.93Q0.75 -1.37 1.22 -0.89Q1.69 -0.42 2.36 -0.14Q3.03 0.14 3.93 0.14Q4.65 0.14 5.27 -0.07Q5.89 -0.28 6.37 -0.7Q6.85 -1.13 7.11 -1.76Q7.38 -2.39 7.38 -3.24Z'],
  6: [8.11, 'M1.85 -3.24Q1.85 -3.92 2.13 -4.44Q2.42 -4.97 2.92 -5.27Q3.42 -5.56 4.06 -5.56Q4.69 -5.56 5.19 -5.27Q5.69 -4.97 5.98 -4.44Q6.27 -3.92 6.27 -3.24Q6.27 -2.56 5.98 -2.05Q5.69 -1.54 5.19 -1.24Q4.69 -0.94 4.06 -0.94Q3.42 -0.94 2.92 -1.24Q2.42 -1.54 2.13 -2.05Q1.85 -2.56 1.85 -3.24ZM4.65 -9.86 1.32 -5.28Q1.04 -4.89 0.87 -4.37Q0.7 -3.85 0.7 -3.24Q0.7 -2.23 1.15 -1.46Q1.59 -0.7 2.35 -0.28Q3.11 0.14 4.06 0.14Q5.01 0.14 5.77 -0.28Q6.52 -0.7 6.96 -1.46Q7.41 -2.23 7.41 -3.24Q7.41 -3.92 7.18 -4.5Q6.96 -5.08 6.56 -5.52Q6.15 -5.96 5.63 -6.2Q5.1 -6.44 4.49 -6.44Q4.01 -6.44 3.64 -6.32Q3.27 -6.21 2.99 -5.86L3.07 -5.79L6.15 -9.86Z'],
  7: [7.39, 'M0.42 -8.73H5.54L1.35 0H2.61L7.32 -9.86H0.42Z'],
  8: [7.69, 'M1.13 -7.48Q1.13 -6.9 1.32 -6.44Q1.52 -5.99 1.88 -5.66Q2.24 -5.34 2.74 -5.17Q3.24 -5 3.85 -5Q4.45 -5 4.95 -5.17Q5.45 -5.34 5.81 -5.66Q6.17 -5.99 6.37 -6.44Q6.56 -6.9 6.56 -7.48Q6.56 -8.18 6.2 -8.75Q5.85 -9.32 5.23 -9.66Q4.62 -10 3.85 -10Q3.07 -10 2.46 -9.66Q1.85 -9.32 1.49 -8.75Q1.13 -8.18 1.13 -7.48ZM2.27 -7.34Q2.27 -7.8 2.47 -8.17Q2.68 -8.54 3.04 -8.74Q3.39 -8.94 3.85 -8.94Q4.31 -8.94 4.66 -8.74Q5.01 -8.54 5.22 -8.17Q5.42 -7.8 5.42 -7.34Q5.42 -6.87 5.2 -6.52Q4.99 -6.17 4.63 -5.97Q4.27 -5.77 3.85 -5.77Q3.42 -5.77 3.06 -5.97Q2.7 -6.17 2.49 -6.52Q2.27 -6.87 2.27 -7.34ZM0.77 -2.68Q0.77 -2.1 1.01 -1.59Q1.24 -1.08 1.65 -0.69Q2.07 -0.3 2.63 -0.08Q3.18 0.14 3.85 0.14Q4.51 0.14 5.06 -0.08Q5.62 -0.3 6.04 -0.69Q6.45 -1.08 6.68 -1.59Q6.92 -2.1 6.92 -2.68Q6.92 -3.35 6.67 -3.88Q6.42 -4.41 5.99 -4.77Q5.56 -5.13 5.01 -5.31Q4.45 -5.49 3.85 -5.49Q3.24 -5.49 2.68 -5.31Q2.13 -5.13 1.7 -4.77Q1.27 -4.41 1.02 -3.88Q0.77 -3.35 0.77 -2.68ZM1.92 -2.82Q1.92 -3.35 2.19 -3.78Q2.46 -4.21 2.91 -4.46Q3.35 -4.72 3.85 -4.72Q4.34 -4.72 4.78 -4.46Q5.23 -4.21 5.5 -3.78Q5.77 -3.35 5.77 -2.82Q5.77 -2.21 5.5 -1.79Q5.23 -1.37 4.78 -1.14Q4.34 -0.92 3.85 -0.92Q3.35 -0.92 2.91 -1.14Q2.46 -1.37 2.19 -1.79Q1.92 -2.21 1.92 -2.82Z'],
  9: [8.11, 'M6.27 -6.62Q6.27 -5.94 5.98 -5.42Q5.69 -4.9 5.19 -4.6Q4.69 -4.3 4.06 -4.3Q3.42 -4.3 2.92 -4.6Q2.42 -4.9 2.13 -5.42Q1.85 -5.94 1.85 -6.62Q1.85 -7.3 2.13 -7.81Q2.42 -8.32 2.92 -8.62Q3.42 -8.92 4.06 -8.92Q4.69 -8.92 5.19 -8.62Q5.69 -8.32 5.98 -7.81Q6.27 -7.3 6.27 -6.62ZM3.46 0 6.79 -4.58Q7.07 -4.97 7.24 -5.49Q7.41 -6.01 7.41 -6.62Q7.41 -7.63 6.96 -8.39Q6.52 -9.15 5.77 -9.58Q5.01 -10 4.06 -10Q3.11 -10 2.35 -9.58Q1.59 -9.15 1.15 -8.39Q0.7 -7.63 0.7 -6.62Q0.7 -5.94 0.93 -5.36Q1.15 -4.77 1.56 -4.34Q1.96 -3.9 2.49 -3.66Q3.01 -3.42 3.62 -3.42Q4.1 -3.42 4.47 -3.54Q4.85 -3.65 5.13 -4L5.04 -4.07L1.96 0Z'],
};
const SLIM_ROMAN = {
  I: [4.83, 'M2.89 -10V0H1.96V-10ZM2 -1.04V0H0.86V-0.14Q0.86 -0.14 0.95 -0.14Q1.04 -0.14 1.04 -0.14Q1.41 -0.14 1.68 -0.41Q1.94 -0.67 1.96 -1.04ZM2 -8.96H1.96Q1.94 -9.33 1.68 -9.59Q1.41 -9.86 1.04 -9.86Q1.04 -9.86 0.95 -9.86Q0.86 -9.86 0.86 -9.86V-10H2ZM2.84 -1.04H2.89Q2.9 -0.67 3.16 -0.41Q3.43 -0.14 3.8 -0.14Q3.8 -0.14 3.89 -0.14Q3.97 -0.14 3.99 -0.14V0H2.84ZM2.84 -8.96V-10H3.99V-9.86Q3.97 -9.86 3.89 -9.86Q3.8 -9.86 3.8 -9.86Q3.43 -9.86 3.16 -9.59Q2.9 -9.33 2.89 -8.96Z'],
  V: [10.57, 'M5.24 0.2 0.81 -9.91H2.03L5.53 -1.16ZM5.24 0.2 5.11 -0.8 8.91 -9.96H9.77L5.9 -1.27Q5.9 -1.27 5.82 -1.09Q5.74 -0.91 5.64 -0.66Q5.53 -0.4 5.45 -0.16Q5.37 0.09 5.37 0.2ZM8.51 -8.97Q8.67 -9.4 8.46 -9.63Q8.24 -9.86 7.97 -9.86H7.84V-10H10.71V-9.86Q10.71 -9.86 10.65 -9.86Q10.59 -9.86 10.59 -9.86Q10.27 -9.86 9.91 -9.65Q9.56 -9.44 9.33 -8.96ZM2.41 -8.97 1.23 -8.96Q1.01 -9.44 0.66 -9.65Q0.3 -9.86 -0.03 -9.86Q-0.03 -9.86 -0.09 -9.86Q-0.14 -9.86 -0.14 -9.86V-10H3.07V-9.86H2.94Q2.67 -9.86 2.46 -9.63Q2.26 -9.4 2.41 -8.97Z'],
  X: [9.46, 'M2.23 -10 8.59 -0.01H7.44L1.11 -10ZM2.41 -1.03Q2.29 -0.83 2.34 -0.62Q2.4 -0.41 2.56 -0.28Q2.73 -0.14 2.91 -0.14Q2.91 -0.14 3.01 -0.14Q3.1 -0.14 3.1 -0.14V0H-0.14V-0.14H0.06Q0.51 -0.14 0.9 -0.4Q1.29 -0.66 1.51 -0.99ZM4.41 -5.31 4.74 -4.7 1.77 -0.01H0.86ZM6.8 -1.03 7.97 -0.97Q8.2 -0.64 8.59 -0.39Q8.97 -0.14 9.41 -0.14H9.61V0H6.13V-0.14Q6.13 -0.14 6.21 -0.14Q6.3 -0.14 6.3 -0.14Q6.6 -0.14 6.79 -0.43Q6.99 -0.71 6.8 -1.03ZM3.56 -10V-9.86Q3.56 -9.86 3.47 -9.86Q3.39 -9.86 3.39 -9.86Q3.2 -9.86 3.04 -9.72Q2.87 -9.59 2.82 -9.38Q2.77 -9.17 2.89 -8.97L1.74 -9.01Q1.51 -9.34 1.14 -9.6Q0.76 -9.86 0.3 -9.86H0.1V-10ZM8.37 -10 5.01 -5.06 4.53 -5.4 7.44 -10ZM9.34 -10V-9.86H9.14Q8.7 -9.86 8.32 -9.6Q7.94 -9.34 7.7 -9.01L6.79 -8.97Q6.91 -9.17 6.86 -9.38Q6.81 -9.59 6.66 -9.72Q6.5 -9.86 6.3 -9.86Q6.3 -9.86 6.21 -9.86Q6.13 -9.86 6.13 -9.86V-10Z'],
};

const SLIM = { slimNumbers: true, slimMarkers: true, slimRoman: true };

// Text drawn from the shapes above. width: stretch it to this, or leave it out.
function slimText(shapes, text, x, y, height, turn = 0, width = 0) {
  const total = [...text].reduce((sum, ch) => sum + shapes[ch][0], 0), k = height / 10, kx = width ? width / total : k * 0.97;
  let at = -total / 2, out = '';
  for (const ch of text) { out += `<path transform="translate(${at.toFixed(2)} 5)" d="${shapes[ch][1]}"/>`; at += shapes[ch][0]; }
  return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${kx.toFixed(3)} ${k.toFixed(3)})">${out}</g>`;
}

function slimHours(style, color, lumeOnly, reach) {
  let out = '';
  if (style === 'slimMarkers') {
    for (let h = 1; h <= 12; h++) {
      if (h === 6) continue; // the screen
      const far = reach(h * 30) - 2.75, near = far - (h === 5 || h === 7 ? 2.5 : 4.3);
      for (const side of h === 12 ? [-0.55, 0.55] : [0]) {
        const box = (w, inset, fill) => `<rect x="${side - w / 2}" y="${-far + inset}" width="${w}" height="${far - near - 2 * inset}" rx=".05" fill="${fill}" transform="rotate(${h * 30})"/>`;
        out += lumeOnly ? box(0.46, 0.16, GLOW) : box(0.84, 0, '#7f8488') + box(0.72, 0.06, '#d9dcde') + box(0.46, 0.16, '#f1f3ee');
      }
    }
    return out;
  }
  if (lumeOnly) return '';
  const numbers = { 12: [0, -10.6], 1: [5.75, -10.5], 2: [9.75, -6], 3: [10.9, 0], 4: [9.8, 6], 5: [7.3, 10.6], 7: [-7.3, 10.6], 8: [-9.8, 6], 9: [-10.9, 0], 10: [-9.6, -6], 11: [-5.75, -10.5] };
  const roman = { 12: ['XII', 0, -10.3, 4.1, 0], 1: ['I', 5.45, -10.1, 0, 27], 2: ['II', 9.3, -5.6, 1.9, 58], 3: ['III', 10, 0, 2.8, 90], 4: ['IIII', 9.3, 5.6, 3.5, 122], 5: ['V', 7.35, 10.4, 2.3, 146],
    7: ['VII', -7.35, 10.4, 3, 214], 8: ['VIII', -9.3, 5.6, 4.1, 238], 9: ['IX', -10, 0, 2.8, 270], 10: ['X', -9.3, -5.6, 2.5, 302], 11: ['XI', -5.45, -10.1, 2.7, 333] };
  if (style === 'slimNumbers') for (const h in numbers) out += slimText(SLIM_DIGITS, h, ...numbers[h], 3);
  else for (const h in roman) { const [text, x, y, w, turn] = roman[h]; out += slimText(SLIM_ROMAN, text, x, y, h === '5' || h === '7' ? 3 : 4, turn, w); }
  return `<g fill="${color}">${out}</g>`;
}

// window: the barrel opening, or nothing for a round dial.
function slimDialSvg(look, window) {
  const { print, light } = DIALS[look.dial], { style } = look;
  const reach = window ? (a) => barrelReach(a, 0, window) : () => WATCH.dialRadius - 0.4;
  const edge = (mm) => (window ? allSides(barrelInside(mm, window)) : `M${xy(polar(0, 15.5 - mm))}A${15.5 - mm} ${15.5 - mm} 0 1 1 -.01 ${-(15.5 - mm)}Z`);
  let out = window ? '<rect x="-20" y="-20" width="40" height="40" fill="url(#dialFill)"/>' : `<circle r="${WATCH.dialRadius}" fill="url(#dialFill)"/>`;
  out += `<path fill-rule="evenodd" d="M-20-20H20V20H-20Z${edge(2.35)}" fill="${light ? '#fff' : '#000'}" opacity="${light ? 0.35 : 0.3}"${window ? '' : ' clip-path="url(#dialClip)"'}/>`; // the raised track
  out += `<path d="${edge(2.35)}" fill="none" stroke="#000" stroke-width=".12" opacity=".28"/><path d="${edge(2.45)}" fill="none" stroke="#fff" stroke-width=".08" opacity="${light ? 0.8 : 0.12}"/>`;
  if (style !== 'slimMarkers') {
    for (const mm of [1.05, 1.7]) out += `<path d="${edge(mm)}" fill="none" stroke="${print}" stroke-width=".05"/>`;
    const middle = allSides([[4.7, 6.75], [5.2, 6.6], [5.5, 6.1], [6.2, 4.6], [6.8, 2.4], [7.05, 0]]); // sunken, above the screen
    out += `<path d="${middle}" fill="#000" opacity=".045"/><path d="${middle}" fill="none" stroke="#000" stroke-width=".12" opacity=".28"/><path d="${middle}" fill="none" stroke="#fff" stroke-width=".1" opacity=".8" transform="translate(.09 .12)"/>`;
    let lines = '';
    for (let y = -6.2; y < 6.3; y += 0.36) lines += `M${-(6.9 - (Math.abs(y) / 6.7) ** 2 * 1.5).toFixed(2)} ${y.toFixed(2)}H${(6.9 - (Math.abs(y) / 6.7) ** 2 * 1.5).toFixed(2)}`;
    out += `<path d="${lines}" stroke="#000" stroke-width=".05" opacity=".1"/>`;
  }
  for (let m = 0; m < 60; m++) {
    const five = m % 5 === 0, r = reach(m * 6);
    out += `<path d="M${xy(polar(m * 6, r - 1.05))}L${xy(polar(m * 6, r - (five ? 2.05 : 1.7)))}" stroke="${print}" stroke-width="${five ? 0.24 : 0.08}"/>`;
  }
  return out + (WATCH.name ? nameSvg(look, print) : '') + slimHours(style, print, false, reach) + subDialSvg(look);
}

// Printed serif numbers inside a fine double track, and a thin ring in the middle. The screen is at 6.
function trackMarkers(color) {
  let out = '';
  for (let m = 0; m < 60; m++) out += `<path d="M${xy(polar(m * 6, 14.6))}L${xy(polar(m * 6, 15.35))}" stroke="${color}" stroke-width="${m % 5 ? 0.09 : 0.28}"/>`;
  for (const r of [14.6, 15.35, 8.6]) out += `<circle r="${r}" fill="none" stroke="${color}" stroke-width=".06"/>`;
  for (let h = 1; h <= 12; h++) {
    if (h === 6) continue;
    const low = h === 5 || h === 7; // clear of the screen
    out += trackNumber(h, low ? 13.2 : 11.8, low ? 3 : 4.4, color);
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

// The 18 raised marks on a round bezel, one for each hole.
function holeMarksSvg({ bright, deep }) {
  let out = '';
  const middle = (WIDE.inner + WIDE.field) / 2;
  for (let hole = 1; hole <= 18; hole++) {
    const angle = hole * 20;
    let d = '';
    if (hole % 3) d = `M0 ${-middle - 0.52}V${-middle + 0.52}`;
    else {
      const h = 1.22, digits = [...String(hole)].map((ch) => NUMERALS[ch]), w = h * 0.68, gap = 0.5;
      let x = -(digits.reduce((sum, digit) => sum + digit.w * w + gap, -gap)) / 2;
      for (const digit of digits) {
        for (const s of digit.strokes) d += 'M' + s.map(([u, v]) => `${(x + u * digit.w * w).toFixed(2)} ${(-middle + (v - 0.5) * h).toFixed(2)}`).join('L');
        x += digit.w * w + gap;
      }
    }
    // The light always comes from the upper left, whichever way the mark is turned
    const [lx, ly] = polar(LIGHT_FROM - angle, 0.075);
    const line = (color, width, k = 0, more = '') => `<path d="${d}" transform="translate(${(lx * k).toFixed(3)} ${(ly * k).toFixed(3)})" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
    const wide = hole % 3 ? 0.42 : 0.32;
    out += `<g transform="rotate(${angle})">${line('#000', wide + 0.1, -1.5, 'opacity=".5"')}${line(deep, wide)}${line(bright, wide * 0.62, 0.55)}</g>`;
  }
  return out;
}

// A wide matte ring with raised, polished marks for the 18 holes, and a fine grip around the outside.
const WIDE = { outer: 18.9, field: 18.3, inner: 16.45 }; // the outside matches the 3D file
function raisedBezelSvg({ tone, raised: [matte, bright, deep] }) {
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
  out += specks(900, (a, b) => polar(a * 360, WIDE.inner + 0.1 + b * (WIDE.field - WIDE.inner - 0.25)));
  out += holeMarksSvg({ bright, deep });
  return out + band(16, WIDE.inner, 'url(#innerRing)') + band(WIDE.inner - 0.03, WIDE.inner + 0.05, '#000', 'opacity=".45"');
}

function bezelSvg(shape, material) {
  const { tone, brushed } = material;
  if (material.raised) return raisedBezelSvg(material);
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

// Flat glowing shapes, no metal: big triangles at 12, 3 and 9, and blocks between. The screen is at 6.
function signalMarkers(lumeOnly) {
  const color = lumeOnly ? GLOW : LUME;
  let out = '';
  for (let hour = 0; hour < 12; hour++) {
    if (hour === 6) continue;
    const beside = hour === 5 || hour === 7, outer = 14.1;
    const points = hour === 0 ? [[-2.25, -outer], [2.25, -outer], [0, -9.5]]
      : hour % 3 === 0 ? [[-1.45, -outer], [1.45, -outer], [0, -9.9]]
        : [[-0.82, -outer], [0.82, -outer], [0.58, beside ? -11.9 : -10.7], [-0.58, beside ? -11.9 : -10.7]];
    out += `<g transform="rotate(${hour * 30})">${polygon(points, color, `stroke="${color}" stroke-width=".3" stroke-linejoin="round"`)}</g>`;
  }
  return out;
}

function markers(look, lumeOnly) {
  if (look.style === 'signal') return signalMarkers(lumeOnly);
  if (SLIM[look.style]) return lumeOnly ? slimHours(look.style, '', true, SHAPES[look.shape].barrel ? (a) => barrelReach(a, 0, SHAPES[look.shape].barrel) : () => WATCH.dialRadius - 0.4) : '';
  if (look.style === 'track') return lumeOnly ? '' : trackMarkers(DIALS[look.dial].print);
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
  const base = look.style === 'field' ? -6.5 : look.style === 'slimMarkers' ? -5.2 : SLIM[look.style] ? -3.9 : look.style === 'track' ? (SHAPES[look.shape].barrel ? -4.6 : -5.7) : -7.4; // clear of the big 12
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
  } else if (['plain', 'field', 'track'].includes(look.style)) {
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
  if (SLIM[look.style]) return slimDialSvg(look);
  const colors = DIALS[look.dial];
  const r = WATCH.dialRadius;
  let out = dialFaceSvg(look);
  out += `<circle r="${r}" fill="none" stroke="#000" stroke-width=".5" opacity=".35"/>`;
  for (let m = 0; m < 60 && look.style !== 'track'; m++) {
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
  const size = shape.dialScale || 1, scaled = (art) => (size === 1 ? art : `<g transform="scale(${size})">${art}</g>`);
  const hour = handSvg('hourHand', look.hands, WATCH.hourHand * size, 1.7 * slim);
  const minute = handSvg('minuteHand', look.hands, WATCH.minuteHand * size, 1.25 * slim);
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
      <linearGradient id="strapShade" x1="0" x2="1">${stops((STRAPS[look.strap].smooth === 'white' ? [[0, '#000', 0.26], [0.1, '#fff', 0.1], [0.3, '#000', 0], [0.8, '#000', 0.05], [1, '#000', 0.3]] :
        [[0, '#000', 0.55], [0.1, '#fff', 0.1], [0.3, '#000', 0.02], [0.8, '#000', 0.1], [1, '#000', 0.6]]))}</linearGradient>
      <radialGradient id="dialFill" cx=".42" cy=".36" r=".72">${stops([[0, colors.center], [1, colors.edge]])}</radialGradient>
      <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1">${stops([[0.1, '#fff', 0], [0.36, '#fff', 0.13], [0.5, '#fff', 0.02], [0.72, '#fff', 0.07], [0.9, '#fff', 0]])}</linearGradient>
      <radialGradient id="cap" cx=".35" cy=".3">${stops([[0, '#fff'], [1, '#7c8288']])}</radialGradient>
      <filter id="soft"><feGaussianBlur stdDeviation=".6"/></filter>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation=".35" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <clipPath id="dialClip"><circle r="${WATCH.dialRadius}"/></clipPath>      <clipPath id="bezelClip"><polygon points="${corners}"/></clipPath>
      ${shape.barrel ? `<clipPath id="barrelDial"><path d="${allSides(shape.barrel.opening)}"/></clipPath>` : ''}<clipPath id="caseClip"><path d="${shape.path}"/></clipPath>
      <clipPath id="strapClip"><path d="${strapPath(shape.strap)}"/></clipPath>
    </defs>
    ${strapSvg(look)}
    <g id="crown"${shape.crownOut ? ` transform="translate(${shape.crownOut})"` : ''}><title>Crown: pull it out and turn it to set the time</title>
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
      ${tipColor(look) ? `<rect x="${shape.pusher + 1.75}" y="-1.9" width=".95" height="3.8" rx=".4" fill="${tipColor(look)}"/>` : ''}
    </g>
    ${shape.lugs ? lugsSvg() : ''}${shape.seam ? seamSvg() : ''}${shape.barrel && look.strap !== 'bracelet' ? strapBlocksSvg() : ''}
    <path d="${shape.path}" fill="url(#caseTop)"/>
    ${material.brushed ? `<g clip-path="url(#caseClip)">${brushing(-20, 20, -22, 22)}</g>` : ''}
    ${material.grain ? `<g clip-path="url(#caseClip)">${specks(2600, (a, b) => [a * 40 - 20, b * 46 - 23], 0.35)}</g>` : ''}
    <path d="${shape.path}" fill="none" stroke="url(#caseEdge)" stroke-width=".55"/>
    ${shape.step ? caseStepSvg(shape, tone) : ''}
    ${shape.barrel ? '' : bezelSvg(shape, bezelMaterial(look))}${shape.seam ? `<circle r="16.1" fill="none" stroke="url(#caseEdge)" stroke-width=".55"/>` : ''}
    ${shape.inserts ? bezelInsertsSvg(colors) : ''}
    ${shape.barrel ? `<g clip-path="url(#barrelDial)">${barrelDialSvg(look)}</g>${barrelWindowSvg(shape.barrel, bezelMaterial(look), !!(BEZELS[look.bezel] || {}).tone)}` : dialSvg(look)}
    ${windowGhost()}${windowImage('windowDay')}
    ${hour.shadow}${hour.hand}${minute.shadow}${minute.hand}
    <circle r="${size === 1 || !SLIM[look.style] ? 1.05 : 0.85}" fill="${SLIM[look.style] && HANDS[look.hands].blue ? '#24458f' : SLIM[look.style] && HANDS[look.hands].black ? '#1c1f23' : 'url(#cap)'}" stroke="#666c72" stroke-width=".08"/>
    <ellipse cx="-5" cy="-8" rx="9" ry="4" transform="rotate(-38 -5 -8)" fill="#fff" opacity=".045"/>
    <g id="night">
      <rect x="-60" y="-60" width="120" height="120" fill="#04070b" opacity=".88"/>
      <g filter="url(#glow)">${(shape.barrel && SLIM[look.style] ? (art) => art : scaled)(markers(look, true))}${hour.lume}${minute.lume}</g>
      ${windowImage('windowNight')}
    </g>`;
}

// The metal the hands are made of.
function handTone({ style, hands, dial }) {
  const dressy = style === 'roman' || hands === 'leaf' || hands === 'breguet';
  return HANDS[hands].blue ? BLUED : HANDS[hands].black ? (l) => `hsl(215 12% ${(3 + clampLight(l) * 0.16).toFixed(1)}%)` : DIALS[dial].gold ? GOLD : dressy && (dial === 'silver' || dial === 'cream') ? BLUED : STEEL;
}

// Turn a hand, shading its two halves for the light at that angle. On light dials,
// the dressier combinations get blued steel hands.
function turnHand(svg, id, angle) {
  for (const el of svg.querySelectorAll('.' + id)) {
    el.setAttribute('transform', `rotate(${angle.toFixed(2)})`);
  }
  const tone = handTone(svg.look);
  const hand = svg.querySelector(`.${id}.hand`);
  hand.querySelector('.left').setAttribute('fill', tone(68 + 29 * facing(angle - 90)));
  hand.querySelector('.right').setAttribute('fill', tone(68 + 29 * facing(angle + 90)));
}
