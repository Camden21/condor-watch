// holes.js - the "Courses" tab: every hole of one course, and what the watch
// would show from any spot between the tee and the green.

(function setUpHoles() {
  const list = (window.COURSES || []).map((c) => c.data);
  const box = document.getElementById('courses');
  const screen = new GFX(LCD_WIDTH, LCD_HEIGHT);
  const yardsBetween = (a, b) => haversineYards(a[0], a[1], b[0], b[1]);

  // The line you walk: tee, the bends, then the middle of the green.
  function playLine(hole) {
    if (!hole.tee) return null;
    const bends = hole.line.slice(1, -1);
    const end = hole.green ? hole.green.c : hole.line[hole.line.length - 1];
    return [hole.tee, ...bends, end];
  }
  const lengthOf = (path) => path.slice(1).reduce((sum, p, i) => sum + yardsBetween(path[i], p), 0);

  function pointAlong(path, yards) {
    for (let i = 0; i + 1 < path.length; i++) {
      const [a, b] = [path[i], path[i + 1]];
      const step = yardsBetween(a, b);
      if (yards <= step && step > 0) return [0, 1].map((k) => a[k] + (b[k] - a[k]) * yards / step);
      yards -= step;
    }
    return path[path.length - 1];
  }

  function paintScreen(canvas, centerYards) {
    useSerifNumerals(false);
    screen.clearDisplay();
    drawCenter(screen, { fix: 'fix', centerYards });
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0b0c0d';
    ctx.fillRect(0, 0, LCD_WIDTH, LCD_HEIGHT);
    ctx.fillStyle = '#f7fafc';
    screen.buffer.forEach((v, i) => { if (v === BLACK) ctx.fillRect(i % LCD_WIDTH, Math.floor(i / LCD_WIDTH), 1, 1); });
  }

  const hazards = (hole) => (hole.haz.length
    ? hole.haz.map((h) => `${h.t === 'w' ? 'Water' : 'Bunker'} ${h.f === h.c ? (h.f > 100 ? 'behind the green' : `at ${h.f}`) : `${h.f}-${h.c}`}`).join(', ') : 'None mapped');

  const card = (hole) => {
    const path = playLine(hole);
    return `<article class="hole" data-hole="${hole.n}">
      <h3>Hole ${hole.n} <span>${hole.par ? `Par ${hole.par}` : 'Par not mapped'}${path ? ` · ${Math.round(lengthOf(path))} yards` : ''}</span></h3>
      <canvas class="holeMap" width="520" height="620" role="img" aria-label="Map of hole ${hole.n}"></canvas>
      ${path ? `<div class="seen"><canvas class="holeScreen" width="${LCD_WIDTH}" height="${LCD_HEIGHT}" role="img" aria-label="What the watch shows"></canvas>
        <dl><dt>Front</dt><dd data-to="f"></dd><dt>Center</dt><dd data-to="c"></dd><dt>Back</dt><dd data-to="b"></dd></dl></div>
        <p class="gps"></p><p><b>From the tee, front to carry:</b> ${hazards(hole)}</p>`
    : '<p>Only the green is mapped here, so the watch could show yards to the green but not the length, par or bunkers.</p>'}
    </article>`;
  };

  box.innerHTML = `<h2>Courses</h2>
    <div class="holeControls">
      <label>Course <select id="tabCourse">${list.map((c, i) => `<option value="${i}">${c.name}</option>`).join('')}</select></label>
      <label>Where you are standing: <b id="alongText"></b>
        <input id="along" type="range" min="0" max="100" value="0"></label>
    </div>
    <p id="courseSummary"></p>
    <div id="holeGrid"></div>
    <p class="note">Lengths run from the mapped tee along the dashed line to the middle of the green. Your scorecard may differ, because it depends on the
      tee box you play and the map is drawn by volunteers. Red dot: you. F and B: front and back of the green. Small red dot on the green: the mapped pin,
      which the watch ignores because pins move. Map data © OpenStreetMap contributors.</p>
    <h2 id="find-hole">How the watch knows the course and the hole</h2>
    <p>GPS only gives the watch a position: two numbers. It compares them with the course maps stored in its memory.</p>
    <ol>
      <li><b>Course:</b> it picks the stored course you are standing on. <i>Planned. In the simulator you choose the course yourself.</i></li>
      <li><b>First hole:</b> it picks the closest tee, so starting on the 10th works too. <i>Planned.</i></li>
      <li><b>Next hole:</b> once you have been within 40 yards of the green, it waits until you are within 30 yards of the next tee, then moves on. <i>Works in the simulator.</i></li>
      <li><b>If it is wrong:</b> hold the crown for 1 second to move to the next hole. <i>Works in the simulator.</i></li>
    </ol>
    <p>It stays on your hole until you finish it, so walking near another fairway doesn't change it. A course has to be loaded before you play it: with no map
      stored, the watch can still measure your shots, but not yards to the green.</p>
    <p><b>Your shots:</b> the watch saves your position when you swing, then measures the distance from there to where you stand now.</p>`;

  const $in = (id) => document.getElementById(id);
  if (!list.length) { $in('courseSummary').textContent = 'No courses are loaded.'; return; }
  let course = list[0];

  function showPosition() {
    const share = Number($in('along').value) / 100;
    $in('alongText').textContent = share === 0 ? 'on the tee' : share === 1 ? 'middle of the green' : `${Math.round(share * 100)}% of the way to the green`;
    for (const hole of course.holes) {
      const el = box.querySelector(`[data-hole="${hole.n}"]`);
      const path = playLine(hole);
      const me = path ? pointAlong(path, lengthOf(path) * share) : [0, 0]; // 0,0 is far away, so no red dot
      drawHoleMap(el.querySelector('.holeMap'), hole, me);
      if (!path) continue;
      const to = (p) => (p ? Math.round(yardsBetween(me, p)) : -1);
      const green = hole.green || {};
      for (const dd of el.querySelectorAll('[data-to]')) dd.textContent = formatYards(to(green[dd.dataset.to]));
      paintScreen(el.querySelector('.holeScreen'), to(green.c));
      el.querySelector('.gps').innerHTML = `<b>GPS position:</b> ${me[0].toFixed(5)}, ${me[1].toFixed(5)}`;
    }
  }

  function showCourse() {
    course = list[Number($in('tabCourse').value)];
    const mapped = course.holes.filter(playLine);
    const total = mapped.reduce((sum, h) => sum + Math.round(lengthOf(playLine(h))), 0);
    const par = mapped.reduce((sum, h) => sum + (h.par || 0), 0);
    const missing = course.holes.length - mapped.length;
    $in('courseSummary').innerHTML = `<b>${course.name}:</b> ${total.toLocaleString()} yards, par ${par}, ${mapped.length} holes mapped.${
      missing ? ` The other ${missing} holes have only their greens on the map, so they are not in the totals.` : ''}`;
    $in('holeGrid').innerHTML = course.holes.map(card).join('');
    showPosition();
  }
  $in('tabCourse').addEventListener('change', showCourse);
  $in('along').addEventListener('input', showPosition);
  showCourse();
})();