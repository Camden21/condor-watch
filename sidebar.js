// sidebar.js - the menus beside the watch. One section is open at a time, and a small
// picture of the watch with its price stays on screen while you change things.
(function setUpSidebar() {
  const side = document.getElementById('controls');
  const sections = [...side.querySelectorAll('.section')];
  for (const section of sections) {
    section.addEventListener('toggle', () => {
      if (!section.open) return;
      for (const other of sections) if (other !== section) other.open = false;
      // Closing a long one above can carry this one off the screen.
      requestAnimationFrame(() => section.querySelector('summary').scrollIntoView({ block: 'nearest' }));
    });
  }
  const picture = document.getElementById('sideWatch');
  const redraw = () => drawStill(picture, (w, h) => watchPicture(currentLook(), null, '-25 -32 50 64', w, h));
  document.addEventListener('lookchanged', redraw);
  redraw();
  document.getElementById('sideShow').addEventListener('click', () => document.getElementById('watch').scrollIntoView({ block: 'center' }));
})();
