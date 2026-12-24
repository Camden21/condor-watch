// holes.js - the "Courses" tab: every hole of one course, and what the watch
// would show from any spot between the tee and the green.

(function setUpHoles() {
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

  const stillMissing = (c) => [
    c.missing.length ? `${c.missing.length > 1 ? 'Holes' : 'Hole'} ${c.missing.join(', ')}` : '',
    c.noGreen.length ? `${c.noGreen.length === c.holes ? 'All greens' : `Green ${c.noGreen.join(', ')}`} (yards go to the end of the hole line)` : '',
  ].filter(Boolean).join('. ') || 'Nothing';
  // Checked in December 2026. Someone can add these at openstreetmap.org.
  const NOT_MAPPED = {
    'Ventura County': 'Camarillo Springs, Las Posas, Spanish Hills, Saticoy Regional, Mountain View (Santa Paula)',
    'Los Angeles': 'Malibu, Oakmont, Porter Valley, Azusa Greens, Oaks at Valencia, Rolling Hills',
    'Orange County and Corona': 'Mesa Verde, San Juan Hills, Newport Beach, Yorba Linda',
    'Santa Barbara': 'Rancho San Marcos, Alisal Ranch, Alisal River',
    Austin: 'Balcones, Great Hills, Grey Rock, Pedernales, Highland Lakes, Harvey Penick, Berry Creek, Blackhawk. Live Oak is left out because its hole numbers look mixed up',
    Dallas: 'Dallas Country Club, Preston Trail, Oak Cliff, Lakewood, Royal Oaks, Sherrill Park, Gleneagles, Lantana, Prairie Lakes',
  };

  const hazards = (hole) => (hole.haz.length
    ? hole.haz.map((h) => `${h.t === 'w' ? 'Water' : 'Bunker'} ${h.f === h.c ? (h.f > 100 ? 'behind the green' : `at ${h.f}`) : `${h.f}-${h.c}`}`).join(', ') : 'None mapped');

  const card = (hole) => {
    const path = playLine(hole);
    return `<article class="hole" data-hole="${hole.n}">
      <h3>Hole ${hole.n} <span>${hole.par ? `Par ${hole.par}` : 'Par not mapped'}${path ? ` · ${Math.round(lengthOf(path))} yards` : ''}</span></h3>
      <p class="shots" hidden></p>
      <canvas class="holeMap" width="520" height="620" role="img" aria-label="Map of hole ${hole.n}"></canvas>
      ${path ? `<div class="seen"><canvas class="holeScreen" width="${LCD_WIDTH}" height="${LCD_HEIGHT}" role="img" aria-label="What the watch shows"></canvas>
        <dl><dt>Front</dt><dd data-to="f"></dd><dt>Center</dt><dd data-to="c"></dd><dt>Back</dt><dd data-to="b"></dd></dl></div>
        <p class="gps"></p><p><b>From the tee, front to carry:</b> ${hazards(hole)}</p>`
    : '<p>Only the green is mapped here, so the watch could show yards to the green but not the length, par or bunkers.</p>'}
    </article>`;
  };

  box.innerHTML = `<h2>Courses</h2>
    <div class="holeControls">
      <label>Area <select id="tabArea"><option value="">All areas (${courseList.length} courses)</option>${courseAreas.map((a) =>
    `<option value="${a}">${a} (${courseList.filter((c) => c.area === a).length})</option>`).join('')}</select></label>
      <label>Course <select id="tabCourse"></select></label>
      <label>Where you are standing: <b id="alongText"></b>
        <input id="along" type="range" min="0" max="100" value="0"></label>
    </div>
    <p id="courseSummary"></p>
    <h2 id="my-rounds">Round Replay</h2>
    <p>Every shot you mark is saved with the round. Open one to see the shots on the hole maps below. <button id="playSample">Make a sample round on this course</button></p>
    <div id="roundList"></div>
    <h2 id="holes">The holes</h2>
    <div id="holeGrid"></div>
    <p class="note">Lengths run from the mapped tee along the dashed line to the middle of the green. Your scorecard may differ, because it depends on the
      tee box you play and the map is drawn by volunteers. Red dot: you. F and B: front and back of the green. Small red dot on the green: the mapped pin,
      which the watch ignores because pins move. Map data © OpenStreetMap contributors.</p>
    <h2 id="course-list">All ${courseList.length} courses</h2>
    <p>Choose a name to open it. ${courseList.filter((c) => !c.missing.length && !c.noGreen.length).length} have every hole and green mapped. The others say what is missing.</p>
    ${courseAreas.map((a) => {
    const rows = courseList.filter((c) => c.area === a).sort((x, y) => x.name.localeCompare(y.name));
    return `<details><summary>${a} (${rows.length})</summary><div class="tableWrap"><table><thead><tr><th>Course</th><th>City</th><th>Holes</th><th>Par</th><th>Yards</th><th>Still missing</th></tr></thead>
      <tbody>${rows.map((c) => `<tr><td><button class="link" data-open="${c.id}">${c.name}</button></td><td>${c.city}</td><td>${c.holes}</td><td>${c.par || '-'}</td><td>${c.yards.toLocaleString()}</td><td>${stillMissing(c)}</td></tr>`).join('')}</tbody></table></div>
      ${NOT_MAPPED[a] ? `<p><b>Not included, because the free map doesn't have enough of their holes:</b> ${NOT_MAPPED[a]}.</p>` : ''}</details>`;
  }).join('')}
    <h2 id="find-hole">How the watch knows the course and the hole</h2>
    <p>GPS only gives the watch a position: two numbers. It compares them with the course maps stored in its memory.</p>
    <ol>
      <li><b>Course:</b> it picks the stored course you are standing on. If two courses have tees side by side, press the crown to switch. <i>Works in the simulator: use "Arrive here, let the watch find it".</i></li>
      <li><b>First hole:</b> it picks the closest tee, so starting on the 10th works too. It must be within 60 yards. <i>Works in the simulator.</i></li>
      <li><b>Next hole:</b> once you have been within 40 yards of the green, it waits until you are within 30 yards of the next tee, then moves on. <i>Works in the simulator.</i></li>
      <li><b>If it is wrong:</b> hold the crown for 1 second to move to the next hole. <i>Works in the simulator.</i></li>
    </ol>
    <p>It stays on your hole until you finish it, so walking near another fairway doesn't change it. A course has to be loaded before you play it: with no map
      stored, the watch can still measure your shots, but not yards to the green.</p>
    <p><b>Your shots:</b> the watch saves your position when you swing, then measures the distance from there to where you stand now.</p>`;

  const $in = (id) => document.getElementById(id);
  if (!courseList.length) { $in('courseSummary').textContent = 'No courses are loaded.'; return; }
  let course = { holes: [] };
  let replay = null; // the saved round being shown

  function showPosition() {
    const share = Number($in('along').value) / 100;
    $in('alongText').textContent = share === 0 ? 'on the tee' : share === 1 ? 'middle of the green' : `${Math.round(share * 100)}% of the way to the green`;
    for (const hole of course.holes) {
      const el = box.querySelector(`[data-hole="${hole.n}"]`);
      const path = playLine(hole);
      const me = path ? pointAlong(path, lengthOf(path) * share) : [0, 0]; // 0,0 is far away, so no red dot
      const shots = replay ? withLengths(replay.shots).filter((s) => s.hole === hole.n) : [];
      drawHoleMap(el.querySelector('.holeMap'), hole, replay ? [0, 0] : me, shots); // no red dot during a replay
      const note = el.querySelector('.shots');
      note.hidden = !replay;
      note.innerHTML = shots.length ? `<b>Your shots:</b> ${shots.map((s) => (s.yards === null ? 'then to the green' : s.yards)).join(', ')}` : 'No shots saved on this hole.';
      if (!path) continue;
      const to = (p) => (p ? Math.round(yardsBetween(me, p)) : -1);
      const green = hole.green || {};
      for (const dd of el.querySelectorAll('[data-to]')) dd.textContent = formatYards(to(green[dd.dataset.to]));
      paintScreen(el.querySelector('.holeScreen'), to(green.c));
      el.querySelector('.gps').innerHTML = `<b>GPS position:</b> ${me[0].toFixed(5)}, ${me[1].toFixed(5)}`;
    }
  }

  // The rounds saved in this browser, newest first.
  function showRounds() {
    const rounds = savedRounds();
    if (replay && !rounds.some((r) => r.startedAt === replay.startedAt)) replay = null;
    $in('roundList').innerHTML = rounds.length ? `<div class="tableWrap"><table><thead><tr><th>Date</th><th>Course</th><th>Holes</th><th>Shots</th><th>Longest</th><th></th></tr></thead><tbody>${
      rounds.map((r) => {
        const { shots, holes, longest } = roundSummary(r.shots);
        const open = replay && replay.startedAt === r.startedAt;
        return `<tr><td>${new Date(r.startedAt).toLocaleDateString()}${r.sample ? ' (sample)' : ''}</td><td data-name></td><td>${holes}</td><td>${shots}</td><td>${longest < 0 ? '-' : longest + ' yards'}</td>
          <td><button data-replay="${r.startedAt}">${open ? 'Close' : 'Open'}</button> <button data-forget="${r.startedAt}">Delete</button></td></tr>`;
      }).join('')}</tbody></table></div>
      <p class="note">Shots don't include putts, because the watch can't feel them. Rounds are kept in this browser only.</p>` : '<p class="note">No rounds yet.</p>';
    $in('roundList').querySelectorAll('[data-name]').forEach((td, i) => { td.textContent = rounds[i].name; }); // may come from a loaded file
  }

  function openRound(round) {
    const known = !round || courseList.some((c) => c.id === round.id); // not one from a loaded file
    if (!known) { $in('courseSummary').textContent = `${round.name} isn't in the course list, so its holes can't be drawn.`; return; }
    replay = round;
    showRounds();
    if (!round || $in('tabCourse').value === round.id) { showPosition(); return; }
    $in('tabArea').value = '';
    fillCourses(round.id, true);
  }

  function openCourse(keepReplay) {
    const id = $in('tabCourse').value;
    if (keepReplay !== true && replay) { replay = null; showRounds(); }
    loadCourse(id).then((data) => { if ($in('tabCourse').value === id) showCourse(data); })
      .catch(() => { $in('courseSummary').textContent = 'That course file could not be opened.'; });
  }

  function fillCourses(id, keepReplay) {
    $in('tabCourse').replaceChildren(...courseOptions($in('tabArea').value));
    if (id) $in('tabCourse').value = id;
    openCourse(keepReplay);
  }

  function showCourse(data) {
    course = data;
    const mapped = course.holes.filter(playLine);
    const total = mapped.reduce((sum, h) => sum + Math.round(lengthOf(playLine(h))), 0);
    const par = mapped.reduce((sum, h) => sum + (h.par || 0), 0);
    const { missing } = courseList.find((c) => c.id === $in('tabCourse').value);
    $in('courseSummary').innerHTML = `<b>${course.name}:</b> ${total.toLocaleString()} yards, ${mapped.every((h) => h.par) ? `par ${par}` : 'par not fully mapped'}, ${mapped.length} holes mapped.${
      missing.length ? ` Not on the map: ${missing.length > 1 ? 'holes' : 'hole'} ${missing.join(', ')}, so the totals are too low.` : ''}`;
    $in('holeGrid').innerHTML = course.holes.map(card).join('');
    showPosition();
  }
  $in('tabCourse').addEventListener('change', openCourse);
  $in('tabArea').addEventListener('change', () => fillCourses());
  $in('playSample').addEventListener('click', () => {
    const round = sampleRound($in('tabCourse').value, course, Date.now());
    saveRound(round);
    openRound(round);
  });
  document.addEventListener('roundschanged', () => { const was = replay; showRounds(); if (was && !replay) showPosition(); });
  box.addEventListener('click', (e) => {
    const { replay: startedAt, forget } = e.target.dataset;
    if (forget) deleteRound(Number(forget));
    if (startedAt) {
      const round = savedRounds().find((r) => r.startedAt === Number(startedAt));
      openRound(replay && replay.startedAt === round.startedAt ? null : round);
    }
    const id = e.target.dataset.open;
    if (!id) return;
    $in('tabArea').value = '';
    fillCourses(id);
    box.scrollIntoView();
  });
  $in('along').addEventListener('input', showPosition);
  showRounds();
  fillCourses(courseList.some((c) => c.id === FIRST_COURSE) ? FIRST_COURSE : '');
})();