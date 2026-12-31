// realsize.js - shows the watch at its true size on a phone, to hold against a wrist.
// A web page can't ask a phone how big its screen is, so the width of the glass
// comes from this list. Anything not on it starts from a guess, and a bank card
// (85.60 x 53.98 mm everywhere) sets it exactly.

// 'screen size at zoom level': how wide the lit screen is, in mm
const PHONE_WIDTHS = {
  '375x812@3': 62.4, // iPhone X, XS, 11 Pro. The 12 and 13 mini report the same, but are 57.6
  '390x844@3': 64.6, '393x852@3': 65.1, '402x874@3': 66.6, '414x896@3': 68.9, '414x896@2': 64.5,
  '420x912@3': 69.6, '428x926@3': 71.2, '430x932@3': 71.2, '440x956@3': 72.9,
  '375x667@2': 58.4, '414x736@3': 68.4, '320x568@2': 49.9, '320x693@3': 62.4,
};
const CARD = { w: 53.98, h: 85.6 };

(() => {
  const short = Math.min(screen.width, screen.height), long = Math.max(screen.width, screen.height);
  const known = PHONE_WIDTHS[`${short}x${long}@${Math.round(devicePixelRatio)}`];
  const guess = known || short / 6.04;
  const KEY = 'screenWidthMm'; // remembered after checking with a card
  let width = guess, checked = false, card = false, lit = false, index = 0, box = null;
  try { const saved = +localStorage.getItem(KEY); if (saved > 30 && saved < 400) { width = saved; checked = true; } } catch (e) { /* not available */ }

  // Page pixels in one real mm. Safari's text-size zoom and pinching both change it.
  function pixelsPerMm() {
    const across = innerWidth > innerHeight ? long : short;
    const pageZoom = document.documentElement.clientWidth / across;
    return (short / width) * (pageZoom > 0.4 && pageZoom < 2.6 ? pageZoom : 1) / (window.visualViewport ? visualViewport.scale : 1);
  }

  function caseSize(look) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.innerHTML = `<path d="${SHAPES[look.shape].path}"/>`;
    svg.style.cssText = 'position:absolute;visibility:hidden';
    document.body.append(svg);
    const b = svg.firstChild.getBBox();
    svg.remove();
    const mm = (v) => (Math.round(v * 2) / 2).toString();
    return SHAPES[look.shape].barrel ? `${mm(b.width)} mm wide, 46 mm tip to tip` : `${mm(b.width)} mm wide, case ${mm(b.height)} mm tall`;
  }

  // The gallery, with your own mix first if it isn't one of them.
  const isMine = () => !DESIGNS.some((d) => sameLook(d, currentLook()));
  const choices = () => [...(isMine() ? [{ name: 'Your watch', look: currentLook() }] : []), ...DESIGNS.map((d) => ({ name: d.name, look: fullLook(d) }))];

  function draw() {
    if (!box) return;
    const k = pixelsPerMm(), stage = box.querySelector('.rsStage');
    if (card) {
      stage.innerHTML = `<div class="rsCard" style="width:${CARD.w * k}px;height:${CARD.h * k}px"><b>Hold a bank card here</b><span>Move the slider until this box is exactly as wide as the card.</span></div>`;
    } else {
      const list = choices(), { name, look } = list[((index % list.length) + list.length) % list.length];
      const picture = watchPicture(look, lit ? (d) => drawCenter(d, { fix: 'fix', centerYards: 152 }) : null, '-27 -42 54 84', 54 * 8, 84 * 8);
      update(); // the picture borrowed the screen
      stage.innerHTML = `<img alt="${name}, drawn at its real size" src="${picture}" style="width:${54 * k}px;height:${84 * k}px">`;
      box.querySelector('.rsName').textContent = name;
      box.querySelector('.rsSize').textContent = caseSize(look);
    }
    box.classList.toggle('rsChecking', card);
    box.querySelector('.rsNote').textContent = checked ? 'Size checked with a card.' : known ? 'Sized for your phone.' : 'I don\'t know this phone, so check the size first.';
    box.querySelector('.rsCheck').textContent = card ? 'Done' : 'Check size';
  }

  function close() {
    box.remove();
    box = null;
    document.documentElement.classList.remove('rsOpen');
    $('wristSize').focus();
  }

  function open() {
    if (box) return;
    box = document.createElement('div');
    box.id = 'realSizeView';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'The watch at its real size');
    box.innerHTML = `<div class="rsStage"></div>
      <div class="rsTop"><button class="rsPrev" aria-label="Previous design">&#8249;</button><div><b class="rsName"></b><span class="rsSize"></span></div><button class="rsNext" aria-label="Next design">&#8250;</button></div>
      <div class="rsBottom"><label class="rsSlide">Smaller <input type="range" min="${(guess * 0.8).toFixed(1)}" max="${(guess * 1.25).toFixed(1)}" step=".1" aria-label="Card width"> Bigger</label>
        <button class="rsLight">Yards</button><button class="rsCheck"></button><button class="rsClose">Close</button><span class="rsNote" role="status"></span></div>`;
    document.body.append(box);
    document.documentElement.classList.add('rsOpen');
    const on = (name, act) => box.querySelector(name).addEventListener('click', () => { act(); draw(); });
    on('.rsPrev', () => { index--; });
    on('.rsNext', () => { index++; });
    on('.rsLight', () => { lit = !lit; });
    on('.rsCheck', () => { card = !card; });
    box.querySelector('.rsClose').addEventListener('click', close);
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    const slide = box.querySelector('input'), sum = +slide.min + +slide.max;
    slide.value = sum - width; // to the right makes the box bigger, which means a narrower screen
    slide.addEventListener('input', () => {
      width = sum - slide.value;
      checked = true;
      try { localStorage.setItem(KEY, width.toFixed(1)); } catch (e) { /* not available */ }
      draw();
    });
    index = isMine() ? 0 : DESIGNS.findIndex((d) => sameLook(d, currentLook()));
    card = false;
    draw();
    box.querySelector('.rsNext').focus({ preventScroll: true });
  }

  $('wristSize').addEventListener('click', open);
  addEventListener('resize', draw);
  if (window.visualViewport) visualViewport.addEventListener('resize', draw);
  if (new URLSearchParams(location.search).has('realsize')) open();
})();
