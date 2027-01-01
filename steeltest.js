// steeltest.js - the two outdoor GPS tests on the Do now tab: steel, and the watch's own metal parts.
// Each records five runs from the golf software over USB and compares them. The rules match watch-code/antenna-test/gps_chart.py.
// Only signal strengths are kept, in this browser. Never a position.

const STEEL_RUNS = [
  ['No metal', 'No metal near the antenna'],
  ['10 mm', 'Steel 10 mm away (5 nickels)'],
  ['4 mm', 'Steel 4 mm away (2 nickels)'],
  ['2 mm', 'Steel 2 mm away (1 nickel)'],
  ['No metal again', 'Steel taken away'],
];
// The first and last runs are always without metal, in both tests.
const METAL_RUNS = [
  ['GPS alone', 'Miyota and battery far away'],
  ['Miyota touching', 'Miyota touching the antenna\'s edge'],
  ['Miyota 4 mm away', 'Miyota 4 mm away (2 nickels)'],
  ['With battery', 'The same, with the pretend battery under the Miyota'],
  ['GPS alone again', 'Everything taken away'],
];
const STEEL_PASS = 3, STEEL_FAIL = 6; // dB lost
const LOW_SKY = 15, FAINT = 25;  // satellites this low or faint are too jumpy to compare

// 'SIGNAL,1798387200,1,7,GP05:67:41' -> { utc, fix, satellites: [[name, height, strength]] }, or null
function readSignal(line) {
  if (!/^SIGNAL,\d+,[01],\d+(,[A-Z]+\d+:-?\d+:\d+)*$/.test(line)) return null;
  const parts = line.split(',');
  return {
    utc: Number(parts[1]), fix: parts[2] === '1',
    satellites: parts.slice(4).map((p) => p.split(':')).map(([name, height, strength]) => [name, Number(height), Number(strength)]).filter((s) => s[2]),
  };
}

const middleOf = (list) => {
  const s = [...list].sort((a, b) => a - b), n = s.length >> 1;
  return s.length % 2 ? s[n] : (s[n - 1] + s[n]) / 2;
};
const meanOf = (list) => list.reduce((a, b) => a + b, 0) / list.length;

// One run, boiled down to the middle strength of each satellite.
function steelSummary(signals) {
  const rows = signals.slice(Math.max(10, Math.floor(signals.length / 10))); // skip the start, while your hands move away
  const seen = {}, heights = {}, best = [];
  for (const { satellites } of rows) {
    for (const [name, height, strength] of satellites) {
      (seen[name] = seen[name] || []).push(strength);
      heights[name] = height;
    }
    const gps = satellites.filter(([name]) => name.startsWith('GP')).map((s) => s[2]).sort((a, b) => b - a).slice(0, 4);
    if (gps.length === 4) best.push(meanOf(gps));
  }
  const middle = {};
  for (const name of Object.keys(seen)) if (seen[name].length * 2 > rows.length) middle[name] = middleOf(seen[name]);
  return { time: middleOf(rows.map((r) => r.utc)), best4: best.length * 2 > rows.length ? meanOf(best) : null, middle, heights };
}

// How much each run changed against no metal, satellite by satellite. Satellites move, so once the last
// run is in, it uses the value in between the two no-metal runs.
function steelCompare(runs, total = 5) {
  const first = runs[0], last = runs[total - 1] || first;
  const results = runs.map((run, i) => {
    if (!run || i === 0 || i === total - 1) return null;
    const part = last.time > first.time ? (run.time - first.time) / (last.time - first.time) : 0;
    const changes = [];
    let lost = 0;
    for (const [name, a] of Object.entries(first.middle)) {
      const b = last.middle[name] || 0;
      if (Math.min(a, b) < FAINT || Math.min(first.heights[name], last.heights[name]) < LOW_SKY) continue;
      if (name in run.middle) changes.push(run.middle[name] - (a + (b - a) * part));
      else lost += 1;
    }
    if (changes.length + lost < 4) return { change: null, lost: null, verdict: 'Can\'t tell' };
    const change = changes.length ? meanOf(changes) : null;
    return { change, lost, verdict: change === null || change < -STEEL_FAIL || lost >= 3 ? 'Fail' : change >= -STEEL_PASS && lost <= 1 ? 'Good enough' : 'Borderline' };
  });
  let drift = null;
  if (last !== first) {
    const both = Object.keys(first.middle).filter((n) => n in last.middle && Math.min(first.middle[n], last.middle[n]) >= FAINT && first.heights[n] >= LOW_SKY);
    if (both.length) drift = meanOf(both.map((n) => Math.abs(first.middle[n] - last.middle[n])));
  }
  return { results, drift };
}

// Plain words for the whole test, once all five runs are in. It goes by the worst of the runs in judge.
function steelAnswer(runs, test = STEEL_TEST) {
  const { results, drift } = steelCompare(runs);
  const unsure = test.judge.map((i) => results[i]).find((r) => r.change === null && r.lost === null);
  const order = ['Good enough', 'Borderline', 'Fail'];
  const close = unsure || test.judge.map((i) => results[i]).sort((a, b) => order.indexOf(b.verdict) - order.indexOf(a.verdict))[0];
  if (runs[0].best4 !== null && runs[0].best4 < 35) return 'The signal was weak even with no metal, so this test doesn\'t count. Try a more open spot.';
  if (close.change === null && close.lost === null) return 'Not enough satellites to compare. Try a more open spot, on another day.';
  if (drift !== null && drift > 3) return `The sky changed by about ${drift.toFixed(1)} dB during the test, so this doesn't count. Start over, and check that nothing moved.`;
  return test.answers[close.verdict];
}

const STEEL_TEST = {
  box: 'steelTest', store: 'watchSteel', name: 'Steel test', runs: STEEL_RUNS, seconds: 60, judge: [3],
  answers: {
    'Good enough': 'A good sign for steel. It doesn\'t prove a steel case works, because the watch\'s antenna is smaller and a case goes all the way around.',
    Borderline: 'Borderline. Steel this close costs you signal. Try again another day before deciding.',
    Fail: 'A bad sign for steel. Steel this close blocks too much, so stay with a plastic case.',
  },
};
// The touching run is meant to be bad, so it doesn't count toward the answer.
const METAL_TEST = {
  box: 'metalTest', store: 'watchMetal', name: 'GPS antenna test', runs: METAL_RUNS, seconds: 60, judge: [2, 3],
  answers: {
    'Good enough': 'A good sign. The Miyota and battery don\'t cost much signal at 4 mm. It isn\'t proof, because the watch\'s real antenna is smaller and needs its own test.',
    Borderline: 'Borderline. Repeat it on another day, and plan on the circuit board\'s layout fixes before ordering it.',
    Fail: 'A bad sign. Don\'t order the circuit board as it is drawn. Send me the results.',
  },
};

// Reads signal lines until onSignal returns true. Throws an Error with plain words if they stop.
async function listenForSignals(port, onSignal) {
  await port.open({ baudRate: 115200 });
  let turnedOn = false, timer = 0, silent = false, asked = false;
  const send = async (letter) => {
    const writer = port.writable.getWriter();
    try { await writer.write(new TextEncoder().encode(letter)); } finally { writer.releaseLock(); }
  };
  try {
    await port.setSignals({ dataTerminalReady: true });
    const reader = port.readable.getReader(), decoder = new TextDecoder();
    // s turns the lines on or off, so it is only sent when none have come for 3 seconds.
    const wait = (ms) => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        if (!asked) { asked = turnedOn = true; await send('s').catch(() => {}); wait(6000); return; }
        silent = true;
        reader.cancel().catch(() => {});
      }, ms);
    };
    wait(3000);
    let text = '';
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const lines = (text + decoder.decode(value, { stream: true })).split('\n');
        text = lines.pop();
        for (const line of lines) {
          const signal = readSignal(line.trim());
          if (!signal) continue;
          asked = true;
          wait(6000);
          if (onSignal(signal)) return;
        }
      }
      throw new Error(silent ? 'No signal strengths are coming. Load the newest golf software (step 6), and check the GPS wires.' : 'The XIAO was unplugged. Check the cable, then record this one again.');
    } finally {
      clearTimeout(timer);
      reader.releaseLock();
    }
  } finally {
    if (turnedOn) await send('s').catch(() => {});
    await port.close().catch(() => {});
  }
}

function setUpSignalTest(test) {
  const box = document.getElementById(test.box);
  let runs = [], port = null, busy = false, message = '', awake = null, stop = false;
  try { runs = JSON.parse(localStorage.getItem(test.store)) || []; } catch (e) { /* nothing saved yet */ }
  const save = () => { try { localStorage.setItem(test.store, JSON.stringify(runs)); } catch (e) { /* not available */ } };
  const lossWords = (r) => (r.change === null ? (r.lost === null ? 'Not enough satellites' : 'Every satellite lost')
    : `${r.change > -0.05 ? 'No loss' : `${(-r.change).toFixed(1)} dB lost`}${r.lost ? `, ${r.lost} satellite${r.lost > 1 ? 's' : ''} lost` : ''}`);

  function draw() {
    const next = runs.length, finished = next === test.runs.length;
    const { results, drift } = next ? steelCompare(runs) : { results: [], drift: null };
    box.innerHTML = `<ol class="steelRuns">${test.runs.map(([label, what], i) => `<li class="${i < next ? 'ok' : i === next ? 'next' : ''}"><b>${label}</b> <span>${
      i < next ? (results[i] ? `${lossWords(results[i])}. <b>${results[i].verdict}</b>` : runs[i].best4 === null ? 'Recorded' : `Recorded. Strength ${runs[i].best4.toFixed(0)}`) : what}</span></li>`).join('')}</ol>
      ${finished ? `<p class="steelAnswer"><b>${steelAnswer(runs, test)}</b>${drift === null ? '' : ` The sky itself changed by about ${drift.toFixed(1)} dB.`}</p>`
        : `<p><button type="button" id="${test.box}Record" ${busy ? 'disabled' : ''}>Record: ${test.runs[next][0]}</button>${busy ? ` <button type="button" id="${test.box}Stop">Stop</button>` : ''}</p>`}
      <p id="${test.box}Says" role="status">${message}</p>
      ${next && !busy ? `<p>${finished ? `<button type="button" id="${test.box}Copy">Copy my results</button> ` : ''}<button type="button" id="${test.box}Redo">Redo the last one</button> <button type="button" id="${test.box}Over">Start over</button></p>` : ''}`;
    const on = (id, act) => { const b = document.getElementById(id); if (b) b.addEventListener('click', act); };
    on(`${test.box}Record`, record);
    on(`${test.box}Stop`, () => { stop = true; });
    on(`${test.box}Redo`, () => { runs.pop(); message = ''; save(); draw(); });
    on(`${test.box}Over`, () => { if (confirm('Erase these results and start over?')) { runs = []; message = ''; save(); draw(); } });
    on(`${test.box}Copy`, async () => {
      const text = `${test.name}: ${results.map((r, i) => (r ? `${test.runs[i][0]}: ${lossWords(r)} (${r.verdict})` : '')).filter(Boolean).join('; ')}. ${test.runs[0][0]}: ${runs[0].best4 === null ? '?' : runs[0].best4.toFixed(1)} dB-Hz. Sky changed: ${drift === null ? '?' : drift.toFixed(1)} dB.`;
      try { await navigator.clipboard.writeText(text); tell('Copied. Paste it to me in the chat.'); } catch (e) { tell(text); }
    });
  }
  const tell = (words) => { message = words; const p = document.getElementById(`${test.box}Says`); if (p) p.textContent = words; };

  async function record() {
    if (!navigator.serial) { tell('This browser can\'t talk to a USB device. Open this page in Chrome or Edge on the laptop.'); return; }
    const label = test.runs[runs.length][0];
    const signals = [];
    let waited = 0;
    busy = true;
    stop = false;
    message = port ? 'Starting...' : 'Pick XIAO nRF52840 Sense in the list, then press Connect.';
    draw();
    try {
      port = port || await navigator.serial.requestPort();
      if (navigator.wakeLock) awake = await navigator.wakeLock.request('screen').catch(() => null); // keep the laptop awake
      tell('Listening to the GPS...');
      await listenForSignals(port, (signal) => {
        if (stop) return true;
        if (!signals.length && !signal.fix && waited < 180) {
          waited += 1;
          tell(`Waiting for the GPS to find its position, for up to 3 minutes. ${signal.satellites.length} satellites heard.`);
          return false;
        }
        signals.push(signal);
        const left = test.seconds - signals.length;
        tell(`Recording "${label}". ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left. ${signal.satellites.length} satellites heard. Step back and don't touch anything.`);
        return left <= 0;
      });
      if (stop) message = 'Stopped. Nothing was saved for this one.';
      else {
        runs.push(steelSummary(signals));
        save();
        message = runs.length === test.runs.length ? 'All five are done.' : `Saved. Next: ${test.runs[runs.length][1].toLowerCase()}. Set it up, then press Record.`;
      }
    } catch (e) {
      message = e.name === 'NotFoundError' ? 'Nothing was picked. If the list was empty, check the USB cable.'
        : /^(No signal|The XIAO)/.test(e.message) ? e.message : 'Could not connect. Unplug the XIAO, plug it back in and try again.';
      port = null;
    }
    if (awake) awake.release().catch(() => {});
    awake = null;
    busy = false;
    draw();
  }
  draw();
}
