// courselist.js - finds and loads golf courses. courses/courses.js lists them
// all. Each course is its own small file, opened only when it is chosen.

const courseList = window.COURSE_LIST || [];
const FIRST_COURSE = 'rancho-park-golf-course'; // the one that is open at the start
const AREA_ORDER = ['Ventura County', 'Los Angeles', 'Orange County and Corona', 'Santa Barbara', 'Austin', 'Dallas'];
const courseAreas = [...new Set(courseList.map((c) => c.area))]
  .sort((a, b) => (AREA_ORDER.indexOf(a) + 99) % 99 - (AREA_ORDER.indexOf(b) + 99) % 99 || a.localeCompare(b)); // then the states, A to Z
const loadedCourses = {};

function gotCourse(id, data) { loadedCourses[id] = data; } // each course file calls this

function loadCourse(id) {
  if (loadedCourses[id]) return Promise.resolve(loadedCourses[id]);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `courses/${id}.js?v=${window.COURSE_VERSION}`;
    script.onload = () => (loadedCourses[id] ? resolve(loadedCourses[id]) : reject(new Error(id)));
    script.onerror = () => { script.remove(); reject(new Error(id)); };
    document.head.append(script);
  });
}

const courseLabel = (c) => `${c.name}${c.city && !c.name.includes(c.city) ? `, ${c.city}` : ''}${c.missing.length ? ` (${c.holes} holes mapped)` : ''}`;

// The courses as menu choices, grouped by area.
function courseOptions(area = '') {
  return courseAreas.filter((a) => !area || a === area).map((a) => {
    const group = document.createElement('optgroup');
    group.label = a;
    group.append(...courseList.filter((c) => c.area === a).sort((x, y) => x.name.localeCompare(y.name))
      .map((c) => new Option(courseLabel(c), c.id)));
    return group;
  });
}
