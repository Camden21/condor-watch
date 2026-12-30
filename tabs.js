// tabs.js - the tabs at the top. The address remembers the open one:
// index.html#now opens Do now, #steps opens Build steps, #lesson opens the Build lesson, #courses opens Courses, and #photos opens Photos.

(function setUpTabs() {
  const tabs = document.querySelectorAll('[data-tab]');
  const pages = ['now', 'photos', 'steps', 'lesson', 'courses'].map((id) => document.getElementById(id));
  const show = (name) => {
    if (name === 'watch') delete document.body.dataset.show;
    else document.body.dataset.show = name;
    for (const page of pages) page.hidden = page.id !== name;
    for (const b of tabs) b.setAttribute('aria-pressed', b.dataset.tab === name);
  };
  const follow = () => {
    const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    const page = target && pages.find((p) => p.contains(target));
    show(page ? page.id : 'watch');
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