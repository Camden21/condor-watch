// builds.js - "My builds": watches the person has named and saved, in the sidebar.
// Kept in this browser only: localStorage watchBuilds, [{ name, look }], newest first.
// sync.js can keep the list the same on every device through GitHub. A link can also carry it across.
//
// Never lose one: a saved build is always kept exactly as it was saved, even if this
// version of the site can't draw it. If you take an option out of dial.js, add it here.
// part: { its key: [what it was called, the key to draw instead] }
const REMOVED_OPTIONS = {
  shape: { roundWide: ['Round, wide bezel', 'cushionRound'] },
  dial: { royal: ['Royal blue', 'blue'] },
  bezel: { holesBlue: ['Matte blue ceramic, raised holes', 'holes'], holesGloss: ['Glossy blue ceramic, silver holes', 'holes'] },
  strap: { links: ['Three-row bracelet', 'bracelet'] },
  style: { pips: ['Round glowing markers', 'plain'] },
};
const PART_NAMES = { shape: 'case shape', case: 'case material', bezel: 'bezel', style: 'dial style', dial: 'dial color', hands: 'hands', strap: 'strap', subdial: 'sub-dial', pusher: 'top pusher' };

// What to draw for a saved look, and which of its options are gone: [{ part, was, now }].
function drawable(saved) {
  const look = {}, missing = [];
  for (const [part, table] of Object.values(LOOK_MENUS)) {
    const key = fullLook(saved)[part];
    if (Object.hasOwn(table, key)) { look[part] = key; continue; }
    const gone = REMOVED_OPTIONS[part] || {};
    const [was, instead] = Object.hasOwn(gone, key) ? gone[key] : [String(key || 'not saved'), ''];
    look[part] = Object.hasOwn(table, instead) ? instead : fullLook(DESIGNS[0])[part];
    missing.push({ part, was, now: table[look[part]].label });
  }
  return { look, missing };
}

// The link: every build's name and choices, after the #, which browsers don't send to any server.
const LINK_PARTS = ['shape', 'case', 'bezel', 'style', 'dial', 'hands', 'strap', 'subdial', 'pusher']; // only ever add to the end
function buildsToCode(builds) {
  const text = JSON.stringify(builds.map((b) => [b.name, ...LINK_PARTS.map((part) => fullLook(b.look)[part])]));
  return btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function codeToBuilds(code) {
  const text = new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
  return rowsToBuilds(JSON.parse(text));
}
function rowsToBuilds(rows) {
  return rows.filter((row) => Array.isArray(row) && typeof row[0] === 'string' && row[0].trim()).slice(0, 200).map(([name, ...keys]) =>
    ({ name: name.trim().slice(0, 40), look: Object.fromEntries(LINK_PARTS.map((part, i) => [part, keys[i]]).filter(([, key]) => typeof key === 'string')) }));
}

// For sync.js: the list, and a call each time the person changes it.
const buildStore = { changed: () => {} };

(function setUpBuilds() {
  const $id = (id) => document.getElementById(id);
  const box = $id('myBuilds'), row = $id('buildRow'), nameBox = $id('buildName'), says = $id('buildSays');
  const MOST = 40;
  const isBuild = (b) => !!b && typeof b.name === 'string' && !!b.look && typeof b.look === 'object';
  let inMemory = [], works = true; // used when this browser won't let the site save

  // Always read again before changing anything: another tab may have saved since.
  function stored() {
    let text;
    try { text = localStorage.getItem('watchBuilds'); } catch (e) { works = false; }
    if (!works) return inMemory;
    try {
      const list = JSON.parse(text || '[]');
      if (Array.isArray(list)) return list;
    } catch (e) { /* damaged */ }
    try { localStorage.setItem('watchBuildsDamaged', text); } catch (e) { /* no room */ }
    return [];
  }
  const builds = () => stored().filter(isBuild);

  function keep(list, fromSync) {
    inMemory = list;
    try { localStorage.setItem('watchBuilds', JSON.stringify(list)); works = true; } catch (e) { works = false; }
    // Ask the browser not to clear this when it runs low on room.
    if (works && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    draw();
    if (!fromSync) buildStore.changed();
    return works;
  }
  Object.assign(buildStore, { isBuild, read: builds, write: (list) => keep(list, true) });

  // Messages show beside the button that was used: the quick one by the watch, or the sidebar's.
  let spot = says;
  function say(words, undo) {
    const here = spot;
    for (const other of [says, $id('quickSays')]) other.textContent = '';
    here.textContent = words;
    if (!undo) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Undo';
    button.addEventListener('click', () => { spot = here; undo(); say('Undone.'); spot = says; });
    here.append(' ', button);
  }

  const text = (b) => JSON.stringify([b.name, b.look]);
  const without = (list, gone) => { const texts = gone.map(text); return list.filter((b) => !isBuild(b) || !texts.includes(text(b))); };

  let drawn = '';
  function draw() {
    const list = builds();
    drawn = JSON.stringify(list);
    row.replaceChildren(...list.map((build) => {
      const { look, missing } = drawable(build.look);
      const card = document.createElement('div');
      const open = document.createElement('button'), remove = document.createElement('button');
      open.type = remove.type = 'button';
      open.className = 'open';
      open.append(smallWatch(look), build.name);
      if (missing.length) {
        const note = document.createElement('small');
        note.textContent = `${missing.length} ${missing.length === 1 ? 'part' : 'parts'} changed`;
        open.append(note);
      }
      open.look = look; // for previews, in sidebar.js
      open.addEventListener('click', () => {
        applyLook(look);
        say(missing.length ? `"${build.name}" used options that are no longer on the site: ${missing.map((m) =>
          `${PART_NAMES[m.part]} "${m.was}" (showing "${m.now}" instead)`).join(', ')}. Your saved build hasn't been changed.` : '');
      });
      remove.className = 'remove';
      remove.textContent = '×';
      remove.title = `Delete ${build.name}`;
      remove.setAttribute('aria-label', remove.title);
      remove.addEventListener('click', () => {
        keep(without(stored(), [build]));
        say(`Deleted "${build.name}".`, () => keep([build, ...stored()]));
      });
      card.append(open, remove);
      return card;
    }));
    row.hidden = !list.length;
    $id('buildCount').textContent = list.length ? ` (${list.length})` : '';
    $id('seeBuilds').hidden = !list.length;
    $id('seeBuilds').textContent = `My builds (${list.length})`;
    for (const id of ['copyBuilds', 'sendBuilds']) $id(id).disabled = !list.length;
    markOpen();
  }

  function markOpen() {
    const look = currentLook();
    builds().forEach((b, i) => { if (row.children[i]) row.children[i].firstChild.setAttribute('aria-pressed', sameLook(drawable(b.look).look, look)); });
  }

  function save(typed) {
    const name = typed.trim().replace(/\s+/g, ' ');
    const all = stored(), build = { name, look: currentLook() };
    const old = all.filter((b) => isBuild(b) && b.name.toLowerCase() === name.toLowerCase());
    if (!old.length && builds().length >= MOST) { say(`You have ${MOST} saved builds. Delete one first.`); return false; }
    const saved = keep([build, ...without(all, old)]);
    if (!saved) say(`"${name}" will be gone when you close this page, because this browser isn't letting the site save. Copy the link to keep it.`);
    else if (old.length) say(`Replaced your old "${name}".`, () => keep([...old, ...without(stored(), [build])]));
    else if (spot === says) say(`Saved "${name}".`);
    else say(`Saved "${name}".`, () => keep(without(stored(), [build])));
    return true;
  }

  box.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!nameBox.value.trim()) { say('Type a name first.'); nameBox.focus(); return; }
    if (save(nameBox.value)) nameBox.value = '';
  });

  // The quick one beside the watch. With no name typed, it picks the next free "Build 1", "Build 2"...
  $id('quickSave').addEventListener('submit', (e) => {
    e.preventDefault();
    const quick = $id('quickName'), names = builds().map((b) => b.name.toLowerCase());
    let n = 1;
    while (names.includes(`build ${n}`)) n++;
    spot = $id('quickSays');
    const already = !quick.value.trim() && builds().find((b) => sameLook(drawable(b.look).look, currentLook()));
    if (already) say(`You already saved this one as "${already.name}".`);
    else if (save(quick.value.trim() || `Build ${n}`)) quick.value = '';
    spot = says;
  });
  $id('seeBuilds').addEventListener('click', () => {
    box.closest('details').open = true;
    document.body.classList.add('menusOpen'); // on a phone, the menus are a sheet
    $id('buildRow').querySelector('button').focus();
  });

  // ---- moving builds between devices

  const link = () => `${location.href.split(/[?#]/)[0]}#builds=${buildsToCode(builds())}`;

  // The ones in a list that aren't here yet. A different watch with a name already in use gets a number.
  function newOnes(incoming, all) {
    const added = [];
    for (const build of incoming) {
      const names = [...all, ...added].filter(isBuild);
      const { name } = build, same = (b) => b.name.toLowerCase().replace(/ \(\d+\)$/, '') === name.toLowerCase().replace(/ \(\d+\)$/, '');
      if (names.some((b) => same(b) && LINK_PARTS.every((part) => fullLook(b.look)[part] === fullLook(build.look)[part]))) continue; // already here
      for (let n = 2; names.some((b) => b.name.toLowerCase() === build.name.toLowerCase()); n++) build.name = `${name.replace(/ \(\d+\)$/, '')} (${n})`;
      added.push(build);
    }
    return added;
  }

  // Adds the builds in a link to the ones here. Nothing here is replaced.
  function addFrom(address) {
    let incoming;
    try { incoming = codeToBuilds(address.match(/builds=([\w-]+)/)[1]); } catch (e) { incoming = []; }
    if (!incoming.length) { say('I couldn\'t read any builds in that link. Copy it again, and make sure you get all of it.'); return; }
    const all = stored(), added = newOnes(incoming, all);
    if (!added.length) { say('You already have every build in that link.'); return; }
    const saved = keep([...added, ...all]);
    say(`Added ${added.map((b) => `"${b.name}"`).join(', ')}.${saved ? '' : ' This browser isn\'t letting the site save, so they will be gone when you close this page.'}`,
      () => keep(without(stored(), added)));
  }

  $id('copyBuilds').addEventListener('click', async () => {
    const address = link();
    try {
      await navigator.clipboard.writeText(address);
      say('Link copied. Send it to yourself, then open it on the other device. It holds the builds you have now, so copy a new one after you save more.');
    } catch (e) { // not allowed here: show it to copy by hand
      $id('buildLink').closest('details').open = true;
      $id('buildLink').value = address;
      $id('buildLink').select();
      say('Copy the link from the box.');
    }
  });
  $id('sendBuilds').hidden = !navigator.share;
  $id('sendBuilds').addEventListener('click', () => { navigator.share({ title: 'My Condor builds', url: link() }).catch(() => {}); });
  $id('addBuilds').addEventListener('click', () => { addFrom($id('buildLink').value); $id('buildLink').value = ''; });
  $id('buildLink').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $id('addBuilds').click(); } });

  // This page was opened from a link. Take the builds out of the address, so reloading doesn't add them again.
  function fromAddress() {
    if (!location.hash.startsWith('#builds=')) return;
    const address = location.hash;
    history.replaceState(null, '', location.pathname + location.search);
    addFrom(address);
    box.closest('details').open = true;
    document.body.classList.add('menusOpen');
  }

  // The builds that come with the site (mybuilds.js), each added once to this browser.
  function addSiteBuilds() {
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem('siteBuildsSeen')) || []; } catch (e) { /* first visit, or not available */ }
    const fresh = SITE_BUILDS.filter((r) => !seen.includes(r.join('|')));
    if (!fresh.length) return;
    const all = stored(), added = newOnes(rowsToBuilds(fresh), all);
    if (added.length && !keep([...all, ...added])) return;
    try { localStorage.setItem('siteBuildsSeen', JSON.stringify([...seen, ...fresh.map((r) => r.join('|'))])); } catch (e) { /* not available */ }
  }

  document.addEventListener('lookchanged', markOpen);
  const refresh = () => { if (JSON.stringify(builds()) !== drawn) draw(); };
  window.addEventListener('storage', refresh); // saved in another tab
  window.addEventListener('pageshow', refresh);
  window.addEventListener('hashchange', fromAddress);
  draw();
  addSiteBuilds();
  fromAddress();
})();
