// builds.js - "My builds": watches the person has named and saved, above the gallery.
// They are kept in this browser only: localStorage watchBuilds, [{ name, look }], newest first.

(function setUpBuilds() {
  const box = document.getElementById('myBuilds');
  const row = document.getElementById('buildRow');
  const nameBox = document.getElementById('buildName');
  const says = document.getElementById('buildSays');
  const MOST = 40;
  const usable = (b) => b && typeof b.name === 'string' && b.look &&
    Object.values(LOOK_MENUS).every(([part, table]) => Object.hasOwn(table, fullLook(b.look)[part]));

  let builds = [];
  try { builds = (JSON.parse(localStorage.getItem('watchBuilds')) || []).filter(usable); } catch (e) { /* none saved, or not available */ }

  function say(words, undoTo) {
    says.textContent = words;
    if (!undoTo) return;
    const undo = document.createElement('button');
    undo.type = 'button';
    undo.textContent = 'Undo';
    undo.addEventListener('click', () => { keep(undoTo); say('Undone.'); });
    says.append(' ', undo);
  }

  function keep(list) {
    builds = list;
    let saved = true;
    try { localStorage.setItem('watchBuilds', JSON.stringify(builds)); } catch (e) { saved = false; }
    draw();
    return saved;
  }

  function draw() {
    row.replaceChildren(...builds.map((build) => {
      const card = document.createElement('div');
      const open = document.createElement('button'), remove = document.createElement('button');
      const picture = new Image();
      picture.alt = '';
      picture.src = watchPicture(build.look, null, '-25 -32 50 64', 300, 384);
      open.type = remove.type = 'button';
      open.className = 'open';
      open.append(picture, build.name);
      open.addEventListener('click', () => applyLook(build.look));
      remove.className = 'remove';
      remove.textContent = '×';
      remove.title = `Delete ${build.name}`;
      remove.setAttribute('aria-label', remove.title);
      remove.addEventListener('click', () => {
        const before = builds;
        keep(builds.filter((b) => b !== build));
        say(`Deleted "${build.name}".`, before);
      });
      card.append(open, remove);
      return card;
    }));
    row.hidden = !builds.length;
    markOpen();
  }

  function markOpen() {
    const look = currentLook();
    builds.forEach((b, i) => row.children[i].firstChild.setAttribute('aria-pressed', sameLook(b.look, look)));
  }

  box.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameBox.value.trim().replace(/\s+/g, ' ');
    if (!name) { say('Type a name first.'); nameBox.focus(); return; }
    const before = builds, look = currentLook();
    const sameName = (b) => b.name.toLowerCase() === name.toLowerCase();
    const replaced = builds.some(sameName);
    if (!replaced && builds.length >= MOST) { say(`You have ${MOST} saved builds. Delete one first.`); return; }
    const saved = keep([{ name, look }, ...builds.filter((b) => !sameName(b))]);
    nameBox.value = '';
    if (!saved) say(`"${name}" will be gone when you close this page, because this browser isn't letting the site save.`);
    else say(replaced ? `Replaced your old "${name}".` : `Saved "${name}".`, replaced ? before : null);
  });
  document.addEventListener('lookchanged', markOpen);
  draw();
})();
