// sync.js - keeps "My builds" the same on every device, through the person's own GitHub.
//
// The list is one file in a secret gist (a small unlisted note on their account). Each device has
// its own GitHub key, which can only touch gists, never the code. The key stays in that browser.
//
// Nothing is lost if two devices change the list: each one compares its list, the one on GitHub
// and the last list they agreed on, so both sets of changes are kept. GitHub also keeps every
// older version of the note.
(function setUpSync() {
  const $id = (id) => document.getElementById(id);
  const API = 'https://api.github.com/gists', FILE = 'condor-builds.json', KEY = 'buildsSync';
  const says = $id('syncSays'), quick = $id('quickSync');
  // { key, gist, agreed: the last list this device and GitHub both had }
  let link = null, busy = null, again = false, last = 0, timer = 0;
  try { link = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* not set up, or not available */ }
  const remember = () => { try { link ? localStorage.setItem(KEY, JSON.stringify(link)) : localStorage.removeItem(KEY); } catch (e) { /* only for this visit */ } };

  function show(words, good) {
    says.textContent = words;
    $id('syncSteps').hidden = !!link;
    $id('syncOff').hidden = $id('syncNow').hidden = !link;
    quick.textContent = !link ? 'Sync my devices' : good ? 'Synced with GitHub' : 'Not synced yet';
  }

  async function github(path, options = {}) {
    let answer;
    try {
      answer = await fetch(API + path, { ...options, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${link.key}` } });
    } catch (e) { throw new Error('I couldn\'t reach GitHub. Your builds are safe here, and I\'ll try again.'); }
    if (answer.status === 401) throw new Error('GitHub says this key has run out or is wrong. Press Disconnect, then make a new one. Your builds are safe here.');
    if (answer.status === 403 && answer.headers.get('x-ratelimit-remaining') !== '0') throw new Error('This key can\'t save notes. Make a new one with the button, and don\'t change the Gists setting on that page.');
    if (answer.status === 404 && path) throw Object.assign(new Error('The list on GitHub is gone. Press Sync now to put this device\'s list back.'), { gone: true });
    if (!answer.ok) throw new Error('GitHub had a problem. Your builds are safe here, and I\'ll try again.');
    return answer.status === 204 ? null : answer.json();
  }

  const body = (builds) => JSON.stringify(builds, null, 1);
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  async function find() { // the oldest one, so every device picks the same
    const mine = (await github('?per_page=100')).filter((g) => g.files && g.files[FILE]);
    mine.sort((a, b) => a.created_at.localeCompare(b.created_at));
    return mine.length ? mine[0].id : '';
  }
  async function make(builds) {
    const create = (open) => github('', { method: 'POST', body: JSON.stringify({ description: 'My Condor watch builds', public: open, files: { [FILE]: { content: body(builds) } } }) });
    const { id } = await create(false);
    for (let n = 0; n < 3; n++) { if (await find()) return id; await pause(1200); }
    // Other devices couldn't find a secret one, so use a listed one instead.
    await github('/' + id, { method: 'DELETE' });
    return (await create(true)).id;
  }
  async function read() {
    const file = (await github('/' + link.gist)).files[FILE];
    const list = JSON.parse(file.content); // if it's damaged, stop here and change nothing
    if (!Array.isArray(list)) throw new Error('not a list');
    return list.filter(buildStore.isBuild);
  }

  const same = (b) => JSON.stringify([b.name, ...LINK_PARTS.map((part) => fullLook(b.look)[part])]);
  function merge(here, there, agreed) {
    const [h, t, a] = [here, there, agreed].map((list) => new Set(list.map(same)));
    const added = here.filter((b) => !a.has(same(b)) && !t.has(same(b)));
    const kept = there.filter((b) => !(a.has(same(b)) && !h.has(same(b)))); // not the ones deleted here
    const names = new Set(kept.map((b) => b.name.toLowerCase()));
    return [...added.map((b) => { // the same name for two different watches: keep both
      let name = b.name;
      for (let n = 2; names.has(name.toLowerCase()); n++) name = `${b.name} (${n})`;
      names.add(name.toLowerCase());
      return { ...b, name };
    }), ...kept];
  }

  async function run() {
    last = Date.now();
    try { // another tab may have synced since
      const newer = JSON.parse(localStorage.getItem(KEY));
      if (newer && newer.key === link.key) link = newer;
    } catch (e) { /* not available */ }
    let there = [];
    if (link.gist) {
      try { there = await read(); } catch (e) {
        if (e.gone) { link.gist = ''; link.agreed = []; remember(); }
        throw e;
      }
    } else {
      link.gist = await find();
      link.agreed = [];
      if (link.gist) there = await read();
    }
    const here = buildStore.read(), all = merge(here, there, link.agreed), text = (list) => JSON.stringify(list.map(same));
    if (text(all) !== text(here)) buildStore.write(all);
    if (!link.gist) link.gist = await make(all);
    else if (text(all) !== text(there)) await github('/' + link.gist, { method: 'PATCH', body: JSON.stringify({ files: { [FILE]: { content: body(all) } } }) });
    if (!link) return;
    link.agreed = all;
    remember();
  }

  // One at a time. A change made while it runs starts it once more.
  function sync() {
    clearTimeout(timer);
    if (!link) return null;
    if (busy) { again = true; return busy; }
    busy = run().then(() => {
      if (!link) return;
      const count = link.agreed.length;
      show(`On. ${count} ${count === 1 ? 'build is' : 'builds are'} the same on every device you connect.`, true);
    }, (e) => {
      if (link) show(e instanceof SyntaxError || e.message === 'not a list' ? 'I couldn\'t read the list on GitHub, so I left it and your builds alone.' : e.message);
    }).finally(() => { busy = null; if (again) { again = false; sync(); } });
    return busy;
  }

  buildStore.changed = () => { if (link) { clearTimeout(timer); timer = setTimeout(sync, 600); } };

  $id('syncForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const key = $id('syncKey').value.trim();
    if (!/^(github_pat_|ghp_)\w{20,}$/.test(key)) { says.textContent = key ? 'That isn\'t a GitHub key. It starts with github_pat_. Copy it again.' : 'Paste the key first.'; return; }
    link = { key, gist: '', agreed: [] };
    $id('syncKey').value = '';
    remember();
    show('Connecting...');
    sync();
  });
  $id('syncNow').addEventListener('click', () => { show('Checking...'); sync(); });
  $id('syncOff').addEventListener('click', () => {
    link = null;
    remember();
    show('Off on this device. Your builds are still here and on GitHub. The key is gone from this browser.');
  });
  quick.addEventListener('click', () => {
    $id('syncBox').closest('details.section').open = true;
    document.body.classList.add('menusOpen'); // on a phone, the menus are a sheet
    requestAnimationFrame(() => $id('syncBox').scrollIntoView({ block: 'center' }));
  });

  // Look for changes from other devices when the page opens, and when you come back to it.
  const back = () => { if (document.visibilityState === 'visible' && Date.now() - last > 5000) sync(); };
  document.addEventListener('visibilitychange', back);
  window.addEventListener('focus', back);
  window.addEventListener('online', sync);
  show(link ? 'Checking...' : '');
  sync();
})();
