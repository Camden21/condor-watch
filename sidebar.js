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
  const redraw = () => drawStill(picture, (w, h) => watchPicture(currentLook(), null, '-25 -32 50 64', w, h));
  document.addEventListener('lookchanged', redraw);
  redraw();

  const showMenus = (open) => document.body.classList.toggle('menusOpen', open); // only does something on a phone
  byId('openMenus').addEventListener('click', () => { showMenus(true); byId('closeMenus').focus(); });
  byId('closeMenus').addEventListener('click', () => { showMenus(false); byId('openMenus').focus(); });
  side.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) showMenus(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') showMenus(false); });
  byId('sideShow').addEventListener('click', () => { showMenus(false); window.scrollTo(0, 0); });

  new IntersectionObserver(([big]) => side.classList.toggle('bigSeen', big.intersectionRatio > 0.35), { threshold: [0, 0.35, 0.7] }).observe(byId('watch'));
})();
