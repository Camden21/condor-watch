// sidebar.js - the prices and menus beside the watch, one section open at a time.
// On a phone they are a sheet that opens over the page, with a small watch on top.
// On a computer the small watch shows only while the big one is out of sight.
(function setUpSidebar() {
  const byId = (id) => document.getElementById(id);
  const side = byId('controls');
  const sections = [...side.querySelectorAll('.section')];
  for (const section of sections) {
    section.addEventListener('toggle', () => {
      if (!section.open) return;
      for (const other of sections) if (other !== section) other.open = false;
      // Closing a long one above can carry this one off the screen.
      requestAnimationFrame(() => section.querySelector('summary').scrollIntoView({ block: 'nearest' }));
    });
  }

  const picture = byId('sideWatch');
  const redraw = () => drawStill(picture, (w, h) => watchPicture(trying || currentLook(), null, '-25 -32 50 64', w, h));
  document.addEventListener('lookchanged', redraw);

  // Pointing at an option, a design or a saved build shows it on the watch. Moving away puts yours back.
  let waiting = 0;
  const preview = (look) => {
    cancelAnimationFrame(waiting);
    waiting = requestAnimationFrame(() => {
      if (!look && !trying) return;
      tryLook(look && !sameLook(look, currentLook()) ? look : null);
      if (!side.classList.contains('bigSeen')) redraw();
    });
  };
  const previews = (box, lookOf) => {
    box.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') preview(lookOf(e.target)); });
    box.addEventListener('pointerleave', () => preview(null));
    box.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) preview(lookOf(e.target)); });
    box.addEventListener('focusout', () => preview(null));
    box.addEventListener('click', () => cancelAnimationFrame(waiting)); // the click has chosen, so there is nothing to preview
  };
  for (const id of ['gallery', 'buildRow']) previews(byId(id), (at) => (at.closest('button') || {}).look || null);

  // Each design menu becomes a list that stays open, because a browser's own menu can't show previews.
  // The menu itself stays, hidden: it still holds the choice for the rest of the page.
  const dot = {
    dial: (d) => d.center, strap: (s) => s.rubber || s.leather || s.dot,
    case: (c) => c.tone(62), bezel: (b) => b.tone && b.tone(62), pusher: (p) => p.color,
  };
  const lists = [];
  for (const [id, [part, table]] of Object.entries(LOOK_MENUS)) {
    const select = byId(id), label = select.closest('label');
    const box = document.createElement('div'), head = document.createElement('button'), list = document.createElement('div');
    box.className = 'pick';
    head.type = 'button';
    head.className = 'pickHead';
    list.className = 'pickList';
    list.id = id + 'List';
    list.hidden = true;
    const title = label.firstChild.textContent.trim(), cost = label.querySelector('.partCost');
    head.setAttribute('aria-controls', list.id);
    label.replaceWith(box);
    select.hidden = true;
    const name = document.createElement('span'), now = document.createElement('b');
    name.append(title, ...(cost ? [cost] : []));
    head.append(name, now);
    box.append(head, list, select);
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', title);

    const options = [...select.options].map((option) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.value = option.value;
      const color = dot[part] && dot[part](table[option.value]);
      const words = document.createElement('span'), more = document.createElement('small');
      if (dot[part]) {
        const spot = document.createElement('i');
        if (color) spot.style.background = color;
        else spot.className = 'none';
        button.append(spot);
      }
      words.textContent = table[option.value].label;
      button.append(words, more);
      button.addEventListener('click', () => { select.value = option.value; lookChanged(); });
      return button;
    });
    list.append(...options);
    const refresh = () => {
      now.textContent = table[select.value].label;
      options.forEach((button, i) => {
        button.setAttribute('aria-pressed', button.value === select.value);
        button.lastChild.textContent = (select.options[i].textContent.match(/\([+-]\$\d+\)$/) || [''])[0].slice(1, -1);
      });
    };
    const open = (yes) => { list.hidden = !yes; head.setAttribute('aria-expanded', yes); };
    head.addEventListener('click', () => {
      const yes = list.hidden;
      for (const other of lists) other(false);
      open(yes);
      if (!yes) return;
      const chosen = options.find((button) => button.value === select.value);
      list.scrollTop = chosen.offsetTop - list.offsetTop - 60;
      box.scrollIntoView({ block: 'nearest' });
    });
    list.addEventListener('keydown', (e) => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key], at = options.indexOf(e.target);
      if (step) { e.preventDefault(); (options[at + step] || e.target).focus(); }
      if (e.key === 'Escape') { e.stopPropagation(); open(false); head.focus(); }
    });
    previews(list, (at) => { const button = at.closest('button'); return button && { ...currentLook(), [part]: button.value }; });
    document.addEventListener('lookchanged', refresh);
    lists.push(open);
    open(false);
    refresh();
  }
  redraw();

  const showMenus = (open) => document.body.classList.toggle('menusOpen', open); // only does something on a phone
  byId('openMenus').addEventListener('click', () => { showMenus(true); byId('closeMenus').focus(); });
  byId('closeMenus').addEventListener('click', () => { showMenus(false); byId('openMenus').focus(); });
  side.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) showMenus(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') showMenus(false); });
  byId('sideShow').addEventListener('click', () => { showMenus(false); window.scrollTo(0, 0); });

  new IntersectionObserver(([big]) => side.classList.toggle('bigSeen', big.intersectionRatio > 0.35), { threshold: [0, 0.35, 0.7] }).observe(byId('watch'));
})();
