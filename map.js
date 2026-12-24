// map.js - side panel map of the current hole. Simulator only, not for the watch.
// Drawn with the direction of play pointing up.

// shots: where you hit from on this hole, from withLengths() in round.js.
function drawHoleMap(canvas, hole, me, shots = []) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = '#dfe8d2';
  ctx.fillRect(0, 0, W, H);
  ctx.font = '24px system-ui, sans-serif';
  ctx.textAlign = 'center';

  const green = hole && hole.green;
  const start = hole && (hole.tee || (green && green.c));
  if (!start) {
    ctx.fillStyle = '#555';
    ctx.fillText(hole ? 'This hole is not mapped' : 'Choose a course to see the map', W / 2, H / 2);
    return;
  }

  // Local yards, turned so that tee to green points up.
  const end = green ? green.c : hole.line[hole.line.length - 1];
  const direction = toLocalYards(start, end);
  const turn = Math.atan2(direction.x, direction.y);
  const rotate = ({ x, y }) => ({
    x: x * Math.cos(turn) - y * Math.sin(turn),
    y: x * Math.sin(turn) + y * Math.cos(turn),
  });
  const place = (p) => rotate(toLocalYards(start, p));

  // Fit the hole, and me too unless I am far away.
  const meAt = place(me);
  const nearby = haversineYards(me[0], me[1], end[0], end[1]) < 1000;
  const shown = [start, end, ...hole.line, ...(green ? green.p : []),
    ...hole.haz.flatMap((h) => h.p)].map(place);
  if (nearby) shown.push(meAt);
  shown.push(...shots.map((s) => place([s.lat, s.lon])));
  const xs = shown.map((p) => p.x), ys = shown.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const margin = 50;
  const scale = Math.min((W - 2 * margin) / Math.max(maxX - minX, 40),
    (H - 2 * margin - 30) / Math.max(maxY - minY, 40));
  const toCanvas = (p) => [
    W / 2 + (p.x - (minX + maxX) / 2) * scale,
    (H - 30) / 2 - (p.y - (minY + maxY) / 2) * scale,
  ];
  const at = (p) => toCanvas(place(p));

  const trace = (points) => {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(...at(p));
  };
  const dot = ([x, y], radius, color, label) => {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    if (label) {
      ctx.fillStyle = '#222';
      ctx.textAlign = 'left';
      ctx.fillText(label, x + radius + 5, y + 7);
    }
  };

  for (const h of hole.haz) {
    const color = h.t === 'w' ? '#6fa8d6' : '#e6cf8f';
    if (h.p.length < 3) { dot(at(h.p[0]), 5, color); continue; }
    trace(h.p);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = h.t === 'w' ? '#3f78a6' : '#b3964a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  if (green && green.p.length >= 3) {
    trace(green.p);
    ctx.closePath();
    ctx.fillStyle = '#6cb35a';
    ctx.fill();
  }
  if (hole.line.length) {
    trace(hole.line);
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (hole.tee) dot(at(hole.tee), 6, '#222', 'Tee');
  if (green) {
    if (green.f) dot(at(green.f), 4, '#222', 'F');
    if (green.b) dot(at(green.b), 4, '#222', 'B');
    dot(at(green.c), 4, '#222'); // no label: it would cover F and B
  }
  if (hole.pin) dot(at(hole.pin), 4, '#c33');
  if (shots.length) {
    const spots = shots.map((s) => [s.lat, s.lon]);
    const line = (points, dashes) => {
      trace(points);
      ctx.setLineDash(dashes);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = '#1d4fa3';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.setLineDash([]);
    };
    line(spots, []);
    if (green) line([spots.at(-1), green.c], [4, 7]); // where the last one finished isn't known
    spots.forEach((p) => dot(at(p), 6, '#1d4fa3'));
    ctx.textAlign = 'left';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#fff';
    shots.forEach((s, i) => {
      if (s.yards === null) return;
      const [a, b] = [at(spots[i]), at(spots[i + 1])];
      const [x, y] = [(a[0] + b[0]) / 2 + 12, (a[1] + b[1]) / 2 + 7];
      ctx.strokeText(s.yards, x, y);
      ctx.fillStyle = '#1d4fa3';
      ctx.fillText(s.yards, x, y);
    });
  }
  if (nearby) {
    const [x, y] = toCanvas(meAt);
    dot([x, y], 9, '#fff');
    dot([x, y], 7, '#d22');
    ctx.fillStyle = '#b11';
    ctx.textAlign = 'right';
    ctx.fillText('Me', x - 13, y + 7);
  }

  // Scale bar and north arrow
  const bar = [200, 100, 50, 20, 10].find((yards) => yards * scale <= W / 2) || 10;
  ctx.fillStyle = '#222';
  ctx.fillRect(20, H - 18, bar * scale, 4);
  ctx.textAlign = 'left';
  ctx.fillText(bar + ' yd', 20, H - 26);
  const nx = W - 35, ny = H - 35;
  const north = rotate({ x: 0, y: 1 });
  ctx.beginPath();
  ctx.moveTo(nx - north.x * 12, ny + north.y * 12);
  ctx.lineTo(nx + north.x * 12, ny - north.y * 12);
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillText('N', nx + north.x * 24, ny - north.y * 24 + 7);
}
