// round.js - two jobs that will move to the real watch: working out which course
// and hole you are at, and keeping the shots of a round. No page code in here.
// Positions are [lat, lon].

const NEAR_COURSE_YARDS = 500;  // this far outside a course still counts as being there
const AT_TEE_YARDS = 60;        // GPS error plus a big tee area
const MAX_ROUNDS = 50;

// ---------------------------------------------------------- course finder

// box: [south, west, north, east], in the course list for every course.
function yardsOutside([lat, lon], [south, west, north, east]) {
  const nearest = [Math.max(south, Math.min(north, lat)), Math.max(west, Math.min(east, lon))];
  return haversineYards(lat, lon, ...nearest);
}

function boxOf(course) {
  const points = course.holes.flatMap((h) => [...h.line, ...(h.tee ? [h.tee] : []), ...(h.green ? [h.green.c] : [])]);
  const lats = points.map((p) => p[0]), lons = points.map((p) => p[1]);
  return [Math.min(...lats), Math.min(...lons), Math.max(...lats), Math.max(...lons)];
}

const coursesNear = (pos, list) => list.filter((c) => yardsOutside(pos, c.box) <= NEAR_COURSE_YARDS);

function closestTee(pos, course) {
  let best = null;
  for (const hole of course.holes) {
    if (!hole.tee) continue;
    const yards = haversineYards(...pos, ...hole.tee);
    if (!best || yards < best.yards) best = { hole: hole.n, yards };
  }
  return best;
}

// Every course with a tee where you stand, closest first. Clubs with two courses
// can have tees side by side, so there may be more than one.
// open(id) gives the course data, as a promise.
async function findCourse(pos, list, open) {
  const near = coursesNear(pos, list);
  const found = [];
  for (const { id } of near) {
    const course = await open(id).catch(() => null); // one bad file shouldn't stop the search
    const tee = course && closestTee(pos, course);
    if (tee && tee.yards <= AT_TEE_YARDS) found.push({ id, course, ...tee });
  }
  return { near: near.length > 0, found: found.sort((a, b) => a.yards - b.yards) };
}

// A course name for the small screen: two lines of ten letters at most.
function shortName(name) {
  const words = name.normalize('NFKD').replace(/[\u0300-\u036f']/g, '').toUpperCase()
    .replace(/\b(GOLF|COUNTRY) (&|AND) (GOLF|COUNTRY) CLUB\b|\b(GOLF|COUNTRY) (COURSE|CLUB|LINKS)\b/g, ' ')
    .replace(/[^A-Z0-9-]+/g, ' ').replace(/ - /g, ' ').trim().replace(/^THE /, '').replace(/^((CLUB|COURSE|LINKS) )?AT (THE )?/, '').trim().split(' ').filter(Boolean);
  while (words.length > 1 && /^(COURSE|CLUB|GOLF)$/.test(words.at(-1))) words.pop();
  const lines = [''];
  for (const word of words.length ? words : ['COURSE']) {
    const joined = (lines.at(-1) + ' ' + word).trim();
    if (joined.length <= 10) lines[lines.length - 1] = joined;
    else if (!lines[0]) lines[0] = word.slice(0, 10);
    else if (lines.length < 2) lines.push(word.slice(0, 10));
    else { // too long: the last word tells a club's courses apart
      lines[1] = words.at(-1).slice(0, 10);
      if (lines[0].length <= 4) lines[0] = `${words[0]} ${words[1]}`.slice(0, 10).trim(); // LOS says too little
      break;
    }
  }
  return lines;
}

// ------------------------------------------------------------------ shots
// shots: [{ hole, lat, lon, at }], in order: the spots you hit from.

// How far a shot went is known only once you hit the next one on the same hole.
// So the last shot on each hole has no length: yards is null.
function withLengths(shots) {
  return shots.map((s, i) => {
    const next = shots[i + 1];
    return { ...s, yards: next && next.hole === s.hole ? Math.round(haversineYards(s.lat, s.lon, next.lat, next.lon)) : null };
  });
}

function roundSummary(shots) {
  return { shots: shots.length, holes: new Set(shots.map((s) => s.hole)).size,
    longest: Math.max(-1, ...withLengths(shots).map((s) => s.yards ?? -1)) };
}

// Saved rounds, newest first. Kept in this browser only.
let roundsHere = [];
function savedRounds() {
  try { roundsHere = JSON.parse(localStorage.getItem('watchRounds')) || []; } catch (e) { /* use the ones in memory */ }
  return roundsHere;
}
function keepRounds(rounds) {
  roundsHere = rounds.slice(0, MAX_ROUNDS);
  try { localStorage.setItem('watchRounds', JSON.stringify(roundsHere)); } catch (e) { /* only until the page closes */ }
  document.dispatchEvent(new Event('roundschanged'));
}
const saveRound = (round) => keepRounds([round, ...savedRounds()]);
const deleteRound = (startedAt) => keepRounds(savedRounds().filter((r) => r.startedAt !== startedAt));

// A made-up round, to show what Round Replay looks like.
function sampleRound(id, course, now, random = Math.random) {
  const shots = [];
  let at = now;
  for (const hole of course.holes) {
    if (!hole.tee || !hole.green) continue;
    const path = [hole.tee, ...hole.line.slice(1, -1), hole.green.c];
    let pos = hole.tee;
    for (let n = 0; n < 6; n++) {
      const left = haversineYards(...pos, ...hole.green.c);
      if (n && left < 12) break; // on the green: the watch can't feel putts
      shots.push({ hole: hole.n, lat: pos[0], lon: pos[1], at });
      at += 4 * 60000;
      const full = n ? 150 + random() * 40 : 205 + random() * 55;
      const spot = walkPath(pos, path, Math.min(left, full));
      const miss = Math.min(left, full) * 0.07; // yards either way
      const perDegree = toRad(1) * EARTH_RADIUS_M / METERS_PER_YARD;
      pos = [spot.lat + (random() * 2 - 1) * miss / perDegree,
        spot.lon + (random() * 2 - 1) * miss / perDegree / Math.cos(toRad(spot.lat))];
    }
  }
  return { id, name: course.name, startedAt: now, endedAt: at, shots, sample: true };
}
