// now.js - the "Do now" tab: what can be done today, with a picture for each step.
// Change it as parts arrive. The browser remembers ticked steps by id, and the
// drawings are in lesson-art.js.

const NOW_STEPS = [
  ['bag', 'Check your parts', '10 minutes', `
    <p>Take everything out of the Adafruit bag and match it to these pictures. <b>Leave the small parts in their labeled bags.</b></p>
    ${art('nowBag')}
    <p><b>Now look at the XIAO.</b> Don't solder or push anything into it.</p>
    ${art('nowXiao')}`],
  ['light', 'See if the XIAO turns on', '10 minutes', `
    <p>You need the Adafruit USB cable and a normal USB phone charger.</p>
    ${art('nowLight')}
    <p><b>No light?</b> Don't send it back yet. Try another charger, then tell me. A light is a good sign, but the full test still needs a computer.</p>`],
  ['meter', 'Learn the multimeter', '15 minutes', `
    <p>You need the multimeter and any AA or AAA battery. The drawings match your meter, the red <b>AstroAI AM33B</b>. Peel the clear film off its screen first.</p>
    ${art('nowMeter')}
    <ul>
      <li><b>Number stuck?</b> You may have pressed HOLD, the left yellow button. Press it again.</li>
      <li><b>Too dark to read?</b> The right yellow button is the light.</li>
      <li><b>Screen went blank?</b> It switches itself off to save its battery. Turn the dial to OFF, then back.</li>
      <li><b>Finished with the meter?</b> Turn the dial to OFF.</li>
    </ul>
    <p class="warning"><b>Never put the tips in a wall socket.</b> Don't test the 500 mAh battery yet either.</p>`],
  ['button', 'Test a button', '5 minutes', `
    <p>You are checking that a button works. Pressing it should connect its legs, and the meter beeps when they are connected. You need the meter, with its leads still plugged in, and one button.</p>
    ${art('nowButton')}
    <ul>
      <li><b>Quiet, then a beep when you push?</b> The button works. Put it back in its bag.</li>
      <li><b>Beeps all the time?</b> Your two legs are on the same side, and those are always joined. Use opposite corners.</li>
      <li><b>Never beeps?</b> Touch the tips together. If that beeps, press the tips firmly on bare metal and try again, or try another button.</li>
    </ul>`],
  ['solder', 'Practice soldering', '30 minutes', `
    <p>Solder is soft metal that melts and joins wires. You are practicing on two spare resistors, so it doesn't matter if they get ruined.</p>
    <p class="warning"><b>You need a metal soldering iron stand first.</b> Don't lean the iron on something else.</p>
    <p class="warning"><b>The tip is hot enough to burn you badly.</b> Hold only the grip, keep it away from anything that burns, and never leave it on by itself.</p>
    ${art('nowSolder')}
    <ul>
      <li><b>Do 5 joints.</b> Each resistor has two legs, so 6 resistors in a chain make 5 joints. You need only 2 of your 25 for the watch.</li>
      <li><b>Wipe the tip</b> on the damp towel before each joint.</li>
      <li><b>Test them:</b> wait a minute until they are cool, then tug gently. They shouldn't slide or come apart. Send me a photo and I'll check them.</li>
      <li><b>Solder won't stick?</b> The wires are too cold. Hold the iron on them a little longer before you add solder.</li>
      <li><b>Burned yourself?</b> Hold it under cool running water for 20 minutes. Get medical help if it is large, blistered or on your face.</li>
    </ul>`],
  ['online', 'Check two things online', '5 minutes', art('nowOnline')],
];

function setUpNow() {
  const box = document.getElementById('now');
  let done = {};
  try { done = JSON.parse(localStorage.getItem('watchNow')) || {}; } catch (e) { /* nothing saved yet */ }
  box.innerHTML = `<h2>Do now: no computer needed</h2>
    <p>Everything you can do with the parts that are here. Work from top to bottom, and tick each step when it's done. Your ticks are saved in this browser only.</p>
    <p id="nowCount" role="status"></p>
    ${NOW_STEPS.map(([id, title, time, body], i) => `<section class="task${done[id] ? ' done' : ''}">
      <h2 id="n-${id}"><span class="number">${i + 1}</span> ${title} <small>${time}</small></h2>
      ${body}
      <label class="tick"><input type="checkbox" data-now="${id}" ${done[id] ? 'checked' : ''}> Step ${i + 1} is done</label></section>`).join('')}
    <h2 id="n-wait">Don't do these yet</h2>
    ${art('nowWait')}
    <h2 id="n-next">When you're back at your PC</h2>
    <p>Do the full XIAO test first, before the Amazon return deadline. It is step 2 of the <a href="#l-alone">Build lesson</a>.</p>`;
  const count = () => {
    const n = NOW_STEPS.filter(([id]) => done[id]).length;
    document.getElementById('nowCount').innerHTML = n === NOW_STEPS.length ? '<b>All done!</b> The rest needs your PC, or parts that are on the way.' : `<b>${n} of ${NOW_STEPS.length} done.</b>`;
  };
  count();
  box.addEventListener('change', (e) => {
    const id = e.target.dataset.now;
    if (!id) return;
    done[id] = e.target.checked;
    e.target.closest('.task').classList.toggle('done', e.target.checked);
    try { localStorage.setItem('watchNow', JSON.stringify(done)); } catch (err) { /* not available */ }
    count();
  });
}
