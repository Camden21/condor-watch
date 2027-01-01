// progress.js - what the three instruction pages share (Do now, Build steps, Build lesson): steps that fold
// away, a check mark on the ones that are done, and a "Go to a step" menu that says what comes next.

// Ticks saved in this browser, on top of the steps that are finished for everyone.
function savedTicks(store, finished) {
  const done = Object.fromEntries(finished.map((id) => [id, true]));
  try { return { ...done, ...JSON.parse(localStorage.getItem(store)) }; } catch (e) { return done; }
}
const saveTicks = (store, done) => { try { localStorage.setItem(store, JSON.stringify(done)); } catch (e) { /* not available */ } };

// One step that opens and closes. mark: its number, or anything short. It turns into a check mark when done.
const foldStep = ({ id, mark, title, side = '', body, done, open }) => `<details class="fold${done ? ' done' : ''}"${open ? ' open' : ''}>
  <summary><h2 id="${id}"><span class="mark" data-mark="${mark}">${done ? '&#10003;' : mark}</span> <span class="name">${title}</span> <small>${side}</small></h2></summary>
  <div class="foldBody">${body}</div></details>`;
function markFold(fold, done) {
  const mark = fold.querySelector('.mark');
  fold.classList.toggle('done', done);
  mark.textContent = done ? '\u2713' : mark.dataset.mark;
}

// Opens whatever a spot on the page is folded inside.
function openFolds(spot) {
  for (let d = spot && spot.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
}
function goToStep(id) {
  const spot = document.getElementById(id);
  if (!spot) return;
  openFolds(spot);
  history.replaceState(null, '', `#${id}`);
  spot.scrollIntoView();
}

// The menu at the top of a page. list() gives the steps as they are now: { id, title, done, group }.
// Returns a function that redraws it after a tick.
function setUpStepMenu(box, list) {
  const plain = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent.trim(); };
  const clean = (s) => plain(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const draw = () => {
    const steps = list(), next = steps.find((s) => !s.done), groups = [...new Set(steps.map((s) => s.group))];
    const option = (s) => `<option value="${s.id}"${s === next ? ' selected' : ''}>${s.done ? '\u2713' : s === next ? '\u25B6' : '\u25CB'} ${clean(s.title)}</option>`;
    box.innerHTML = `<p class="count"><b>${steps.filter((s) => s.done).length} of ${steps.length} done.</b> ${next ? `Next: <a href="#${next.id}">${clean(next.title)}</a>` : 'Everything here is done!'}</p>
      <label>Go to a step <select>${groups.map((g) => { const some = steps.filter((s) => s.group === g).map(option).join(''); return g ? `<optgroup label="${clean(g)}">${some}</optgroup>` : some; }).join('')}</select></label>
      ${next ? '<button type="button">Open it</button>' : ''}
      <p class="note">&#10003; done &nbsp; &#9654; next &nbsp; &#9675; still to do</p>`;
    const pick = box.querySelector('select');
    pick.addEventListener('change', () => goToStep(pick.value));
    box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => goToStep(pick.value))); // for the one already chosen
  };
  draw();
  return draw;
}
