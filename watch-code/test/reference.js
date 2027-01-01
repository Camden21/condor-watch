// reference.js - draws many moments in the simulator, for test.cpp to compare with.
// Each line: course, hole, latitude, longitude, time, page, the 64 x 36 dots.
window.addEventListener('load', () => setTimeout(async () => {
  let seed = 11;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const out = [];
  let time = 0;
  // The time zone by state, checked by hand, so it doesn't repeat the watch's own rule.
  const ZONES = { '-10': 'Hawaii', '-9': 'Alaska', '-8': 'Ventura County|Los Angeles|Orange County and Corona|Santa Barbara|Washington|Oregon|Nevada',
    '-7': 'Arizona|Colorado|Idaho|Montana|New Mexico|Utah|Wyoming', '-6': 'Austin|Dallas|Alabama|Arkansas|Illinois|Iowa|Kansas|Louisiana|Minnesota|Mississippi|Missouri|Nebraska|North Dakota|Oklahoma|South Dakota|Wisconsin' };
  const CENTRAL_PART = ['bear-trace-golf-course', 'mineral-mound-state-park-golf-course']; // the parts of Tennessee and Kentucky on Central time
  const hoursFromUtc = (area, summer) => {
    const winter = Number(Object.keys(ZONES).find((z) => ZONES[z].split('|').includes(area)) || -5);
    return winter + (summer && area !== 'Arizona' && area !== 'Hawaii' ? 1 : 0);
  };
  nowUtc = () => time;
  $('tzAuto').checked = false;
  const take = (course, page) => {
    const pageList = page.golf ? SLOPE_PAGES : EVERYDAY_PAGES;
    useSerifNumerals(false); // every time, because choosing a course sets it again for the look
    display.clearDisplay();
    pageList.find((p) => p.name === page.name).draw(display, buildData());
    let dots = '';
    for (let i = 0; i < display.buffer.length; i += 4) dots += [0, 1, 2, 3].reduce((v, k) => v * 2 + (display.buffer[i + k] === BLACK ? 1 : 0), 0).toString(16);
    out.push([course, state.holeNumber, state.lat.toFixed(7), state.lon.toFixed(7), time / 1000, page.id, dots].join(' '));
  };
  for (let n = 0; n < 60; n++) {
    const index = Math.floor(n * courseList.length / 60);
    const course = await loadCourse(courseList[index].id);
    const summer = n % 2;
    time = (summer ? Date.UTC(2026, 6, 3) : Date.UTC(2027, 0, 9)) + Math.floor(random() * 20 * 86400) * 1000;
    selectCourse(course, courseList[index].id);
    const hole = course.holes[Math.floor(random() * course.holes.length)];
    setHole(hole.n);
    const a = hole.tee || hole.green.c, b = (hole.green && hole.green.c) || hole.line.at(-1), f = random();
    moveTo(Number((a[0] + (b[0] - a[0]) * f + (random() - 0.5) * 5e-4).toFixed(7)), Number((a[1] + (b[1] - a[1]) * f + (random() - 0.5) * 5e-4).toFixed(7)));
    $('tzOffset').value = hoursFromUtc(CENTRAL_PART.includes(courseList[index].id) ? 'Alabama' : courseList[index].area, summer);
    state.steps = Math.floor(random() ** 3 * 30000);
    ['CENTER', 'FRONT/BACK', 'BEND', 'LAST SHOT', 'HOLE', 'PACE', 'ROUND', 'SUNSET', 'SUN TIMES', 'GPS'].forEach((name, id) => take(index, { name, id, golf: true }));
    take(index, { name: 'PLAYS LIKE', id: 15, golf: true });
    take(index, { name: 'STEPS', id: '10:' + state.steps });
    state.battery = Math.floor(random() * 101);
    state.onUsb = true;
    take(index, { name: 'BATTERY', id: '14:' + state.battery });
    ['MY CAR', 'TIMER', 'MOON'].forEach((name, i) => take(index, { name, id: 11 + i }));
  }
  const p = document.createElement('pre');
  p.id = 'RES';
  p.textContent = '\n' + out.join('\n') + '\n';
  document.body.replaceChildren(p);
}, 500));
