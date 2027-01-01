// tabs.js - the tabs at the top. The address remembers the open one:
// index.html#now opens Do now, #shopping opens Shopping, #steps opens Build steps, #lesson opens the Build lesson, #courses opens Courses, and #photos opens Photos.

(function setUpTabs() {
  const tabs = document.querySelectorAll('[data-tab]');
  const pages = ['now', 'shopping', 'photos', 'steps', 'lesson', 'courses'].map((id) => document.getElementById(id));
  // Each page is built the first time it opens. All of them at once is too much for a phone.
  const builders = { now: setUpNow, shopping: setUpShopping, steps: setUpSteps, lesson: setUpLesson, courses: setUpHoles };
  const build = (id) => {
    const make = builders[id];
    delete builders[id];
    if (make) make();
  };
  const show = (name) => {
    build(name);
    if (name === 'watch') delete document.body.dataset.show;
    else document.body.dataset.show = name;
    for (const page of pages) page.hidden = page.id !== name;
    for (const b of tabs) b.setAttribute('aria-pressed', b.dataset.tab === name);
  };
  const follow = () => {
    const id = location.hash.slice(1);
    let target = id && document.getElementById(id);
    // A link into a page that isn't built yet: build them until it turns up.
    for (const page of id && !target ? Object.keys(builders) : []) {
      build(page);
      target = document.getElementById(id);
      if (target) break;
    }
    const page = target && pages.find((p) => p.contains(target));
    show(page ? page.id : 'watch');
    openFolds(target);
    if (target) (target === page ? document.body : target).scrollIntoView();
  };
  for (const b of tabs) {
    b.addEventListener('click', () => {
      const name = b.dataset.tab;
      history.replaceState(null, '', name === 'watch' ? location.pathname + location.search : '#' + name);
      show(name);
      window.scrollTo(0, 0);
    });
  }
  window.addEventListener('hashchange', follow);
  follow();
})();