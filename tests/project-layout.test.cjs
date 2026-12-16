// Run: node tests/project-layout.test.cjs
// Production runtime with a controlled clock and native-flow geometry.
// Browser checks additionally verify actual CSS layout and sticky positioning.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../project-page.js'), 'utf8');

function harness({ cinematic = true, reduced = false, viewport = 1000, methodsHeight = 1600, hash = '', mobile = false, withWheel = false, overviewEntrance = false, second = false } = {}) {
  let now = 0, id = 0;
  const listeners = new Map(), frames = new Map();
  const scrolls = [], historyCalls = [];
  const classes = new Set();
  let context, order;
  function element(attrs = {}, height = 0) {
    const handlers = new Map();
    const node = {
      attrs: { ...attrs }, dataset: {}, children: [], offsetHeight: height, inert: true,
      style: { values: {}, setProperty(key, value) { this.values[key] = value; } },
      classList: { add(name) { classes.add(name); }, contains(name) { return classes.has(name); },
        toggle(name, on) { on ? classes.add(name) : classes.delete(name); } },
      hasAttribute(key) { return Object.hasOwn(this.attrs, key); },
      setAttribute(key, value) { this.attrs[key] = value; },
      removeAttribute(key) { delete this.attrs[key]; },
      toggleAttribute(key, value) { value ? this.attrs[key] = '' : delete this.attrs[key]; },
      querySelector() { return null; }, querySelectorAll() { return []; },
      addEventListener(type, fn) { handlers.set(type, fn); },
      fire(type, event) { handlers.get(type)?.(event); },
      before(other) { order.splice(order.indexOf(this), 0, other); },
      append(child) { this.children.push(child); order.splice(order.indexOf(child), 1); },
      getBoundingClientRect() {
        let top = 0;
        for (const sibling of order) {
          if (sibling === this) break;
          top += heightOf(sibling);
        }
        return { top: top - context.scrollY, bottom: top - context.scrollY + heightOf(this), height: heightOf(this) };
      }
    };
    return node;
  }
  const heightOf = node => parseFloat(node.style.height) || node.offsetHeight;
  const root = element(), body = element(), stage = element();
  const ordinary = (id, part, height, dark = false) => {
    const node = element({ 'data-project-content-height': '', 'aria-hidden': 'true', ...(dark ? { 'data-project-dark': '' } : {}) }, height);
    node.id = id; node.dataset.projectPart = part;
    return node;
  };
  const opening = ordinary('project-opening', 'opening', overviewEntrance ? viewport : 300);
  const openingStage = element({}, 300);
  const openingTitle = element({}, 220);
  openingStage.offsetTop = viewport - 360;
  opening.querySelector = selector => selector === '.project-opening-stage' ? openingStage : null;
  openingStage.querySelector = selector => selector === '#project-title' ? openingTitle : null;
  const overview = ordinary('project-overview', 'overview', 500);
  const overviewGrid = element();
  overviewGrid.offsetTop = 64;
  if (overviewEntrance) opening.setAttribute('data-project-overview-entrance', '');
  overview.querySelector = selector => selector === '.project-overview-grid' ? overviewGrid : null;
  const methods = ordinary('project-section-four', 'section-four', methodsHeight);
  const next = ordinary('project-section-five', 'section-five', 650, true);
  const related = ordinary('project-related-projects', 'related-projects', 400, true);
  const intro = element({ 'data-project-intro': '', 'data-project-dark': '' }, viewport);
  intro.id = 'project-section-three'; intro.dataset = { projectPart: 'section-three', projectHold: '900' };
  const scenes = [element(), element()];
  scenes[0].dataset = { start: '0', end: '0.2' }; scenes[1].dataset = { start: '0.2', end: '0.4' };
  const media = element(); media.dataset = { start: '0.1', end: '0.3' };
  intro.querySelectorAll = selector => selector === '[data-intro-scene]' ? scenes : [media];
  const later = element({ 'data-project-intro': '', 'data-project-dark': '' }, viewport);
  later.id = 'project-section-six'; later.dataset = { projectPart: 'section-six', projectHold: '700' };
  const laterScene = element(); laterScene.dataset = { start: '0', end: '1' };
  later.querySelectorAll = selector => selector === '[data-intro-scene]' ? [laterScene] : [];
  order = [opening, overview, ...(cinematic ? [intro] : []), methods, ...(second ? [later] : []), next, related];
  const regular = order.slice(1);
  const nav = order.map(block => {
    const link = element(); link.dataset.projectNav = block.dataset.projectPart; link.hash = '#' + block.id;
    link.getBoundingClientRect = () => ({ top: 300, bottom: 320, height: 20 });
    return link;
  });
  const page = element();
  page.getBoundingClientRect = () => ({ top: -context.scrollY });
  page.querySelector = selector => ({ '.project-page-stage': stage, '[data-project-opening]': opening,
    '#project-overview': overview,
    '[data-project-related]': related })[selector] || null;
  page.querySelectorAll = () => regular;
  context = {
    window: null, document: { documentElement: root, body, createElement: () => element(),
      querySelector: () => page, querySelectorAll: selector => selector === '[data-project-nav]' ? nav : [],
      scrollingElement: { get scrollHeight() { return order.reduce((sum, node) => sum + heightOf(node), 0); } } },
    location: { href: 'https://example.com/research/example.html' + hash, hash },
    history: { replaceState(...args) { historyCalls.push(args); }, pushState(...args) { historyCalls.push(args); } },
    matchMedia: query => ({ matches: query.includes('max-width') ? mobile : reduced, addEventListener() {} }),
    innerHeight: viewport, innerWidth: 1200, scrollY: 0, Element: class {}, performance: { now: () => now },
    getComputedStyle: () => ({ lineHeight: '20px', paddingBlockStart: '48px', getPropertyValue: () => '' }),
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, []); listeners.get(type).push(fn); },
    requestAnimationFrame(fn) { frames.set(++id, fn); return id; }, cancelAnimationFrame(id) { frames.delete(id); },
    ResizeObserver: class { observe() {} }
  };
  context.window = context;
  function fire(type, event = {}) { for (const fn of listeners.get(type) || []) fn(event); }
  context.scrollTo = ({ top }) => {
    context.scrollY = Math.min(Math.max(0, top), Math.max(0, context.document.scrollingElement.scrollHeight - context.innerHeight));
    scrolls.push(context.scrollY); fire('scroll');
  };
  if (withWheel) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../wheel-scroll.js'), 'utf8'), context);
  vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, `
    globalThis.testing = { measure, render, navigateTo, blockPosition, blockHold, partFromHash,
      get introTrack() { return cinematics[0]?.track; }, get cinematics() { return cinematics; } };
  })();`), context);
  function advance(milliseconds) {
    const end = now + milliseconds;
    while (now < end) {
      now = Math.min(end, now + 10);
      const batch = [...frames.values()]; frames.clear(); batch.forEach(fn => fn(now));
    }
  }
  function scroll(top) { context.scrollY = top; fire('scroll'); advance(10); }
  function wheel(deltaY) {
    const event = { deltaY, deltaX: 0, deltaMode: 0, cancelable: true,
      composedPath: () => [body], preventDefault() { this.defaultPrevented = true; } };
    fire('wheel', event); return event;
  }
  const current = () => nav.find(link => link.attrs['aria-current'])?.dataset.projectNav;
  return { context, api: context.testing, opening, openingStage, overview, overviewGrid, methods, next, related, intro, scenes, media,
    nav, scrolls, historyCalls, fire, advance, scroll, wheel, current };
}

let passed = 0;
function test(name, run) { run(); passed += 1; console.log(`PASS ${name}`); }

for (const cinematic of [false, true]) {
  test(`ordinary sections remain accessible and in flow, cinematic=${cinematic}`, () => {
    const h = harness({ cinematic });
    for (const block of [h.opening, h.overview, h.methods, h.next, h.related]) {
      assert.equal(block.inert, false); assert.equal(block.attrs['aria-hidden'], undefined);
    }
    assert.equal(h.api.blockPosition(1), 300, 'Overview starts directly after the title');
    h.scroll(h.api.blockPosition(cinematic ? 3 : 2) + 100); h.advance(3000);
    assert.equal(h.scrolls.length, 0, 'Reading/pauses never trigger automatic scrolling');
    assert.equal(h.methods.style.values['--project-block-offset'], undefined);
  });
}

for (const viewport of [640, 1000]) {
  test(`navigation tracks actual short/tall section positions at ${viewport}px`, () => {
    const h = harness({ viewport, cinematic: false, methodsHeight: viewport * 2.5 });
    h.api.navigateTo('overview', 'auto'); assert.equal(h.context.scrollY, 300);
    h.api.navigateTo('section-four', 'auto'); assert.equal(h.context.scrollY, 800);
    assert.equal(h.current(), 'section-four');
  });
}

test('the overview entrance follows scroll in both directions on opted-in pages', () => {
  const pilot = harness({ cinematic: false, overviewEntrance: true });
  const property = '--project-overview-entry-progress';
  const progress = () => pilot.overviewGrid.style.values[property];
  assert.equal(progress(), 0);
  pilot.scroll(189);
  assert.equal(progress(), 0.5);
  pilot.scroll(314);
  assert.equal(progress(), 1);
  pilot.scroll(189);
  assert.equal(progress(), 0.5);
  assert.equal(harness({ cinematic: false }).overviewGrid.style.values[property], undefined);
});

test('the pilot opens the overview immediately and lets history restore scroll', () => {
  const pilot = harness({ cinematic: false, overviewEntrance: true });
  pilot.api.navigateTo('overview');
  assert.equal(pilot.context.scrollY, 1000);
  assert.equal(pilot.current(), 'overview');
  pilot.scroll(180);
  pilot.fire('popstate');
  pilot.fire('hashchange');
  assert.equal(pilot.context.scrollY, 180);
});

test('the pilot title shrinks and reveals the subtitle as the overview enters', () => {
  const pilot = harness({ cinematic: false, overviewEntrance: true });
  const styles = pilot.openingStage.style.values;
  const scale = () => styles['--project-title-scale'];
  const opacity = () => styles['--project-subtitle-opacity'];
  const titleTop = () => 640 - pilot.context.scrollY + parseFloat(styles['--project-title-lift']);
  assert.equal(titleTop(), 720);
  assert.equal(scale(), 1);
  assert.equal(opacity(), 0);
  pilot.scroll(120);
  assert.equal(opacity(), 0.5);
  pilot.scroll(325);
  assert.equal(scale(), 0.84);
  assert.equal(opacity(), 1);
  assert.equal(titleTop(), 315);
  pilot.scroll(700);
  assert(Math.abs(scale() - 0.68) < 0.001);
  assert.equal(titleTop(), 48);
  pilot.scroll(900);
  assert(titleTop() < 0);
  assert(Math.abs(titleTop() + 220 * scale() + 80 - 100) < 0.001);
  pilot.scroll(0);
  assert.equal(titleTop(), 720);
  assert.equal(scale(), 1);
  assert.equal(opacity(), 0);
});

test('a short final section becomes current at the real document end', () => {
  const h = harness({ cinematic: false }); h.api.navigateTo('related-projects', 'auto');
  assert.equal(h.context.scrollY, h.context.document.scrollingElement.scrollHeight - 1000);
  assert.equal(h.current(), 'related-projects');
});

test('explicit navigation finishes at the section even after layout changes', () => {
  const h = harness(); h.api.navigateTo('section-four'); h.advance(300);
  h.opening.offsetHeight += 200; h.advance(4000);
  assert.equal(h.context.scrollY, h.api.blockPosition(3));
  const count = h.scrolls.length; h.advance(2000); assert.equal(h.scrolls.length, count);
});

for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
  test(`${type} interrupts explicit navigation`, () => {
    const h = harness(); h.api.navigateTo('section-four'); h.advance(100);
    h.fire(type); const position = h.context.scrollY; h.advance(4000);
    assert.equal(h.context.scrollY, position);
  });
}

test('coarse wheel input stays native in ordinary reading sections', () => {
  const h = harness({ withWheel: true }); h.api.navigateTo('section-four', 'auto');
  const before = h.context.scrollY;
  assert.equal(h.wheel(100).defaultPrevented, undefined); h.advance(3000);
  assert.equal(h.context.scrollY, before, 'Runtime leaves the native wheel action to the browser');
});

test('the cinematic hold remains 900vh inside a viewport-plus-hold track', () => {
  const h = harness(); assert.equal(h.api.blockHold(2), 9000);
  assert.equal(parseFloat(h.api.introTrack.style.height), 10000);
  assert.equal(h.api.blockPosition(3), h.api.blockPosition(2) + 10000);
});

test('cinematic scene/media opacity retains the existing timing formulas', () => {
  const h = harness(); h.scroll(h.api.blockPosition(2) + 9000 * 0.1);
  assert.equal(h.scenes[0].style.values['--intro-scene-opacity'], '1.000');
  assert.equal(h.scenes[1].style.values['--intro-scene-opacity'], '0.000');
  h.scroll(h.api.blockPosition(2) + 9000 * 0.25);
  assert.equal(h.scenes[1].style.values['--intro-scene-opacity'], '1.000');
  assert.equal(h.media.style.values['--intro-media-opacity'], '0.820');
  assert.equal(h.scenes[1].style.pointerEvents, 'auto');
});

test('cinematic wheel input glides without idle snapping', () => {
  const h = harness({ withWheel: true }); h.scroll(h.api.blockPosition(2) + 1800);
  const before = h.context.scrollY;
  assert.equal(h.wheel(100).defaultPrevented, true); h.advance(180);
  assert.equal(h.context.scrollY, before + 100);
  const count = h.scrolls.length; h.advance(3000); assert.equal(h.scrolls.length, count);
});

test('cinematic resize preserves scene progress', () => {
  const h = harness(); h.scroll(h.api.blockPosition(2) + 4500);
  h.context.innerHeight = 800; h.api.measure();
  assert.equal(h.api.blockHold(2), 7200);
  assert.equal(h.context.scrollY, h.api.blockPosition(2) + 3600);
});

test('fractional cinematic boundary rounding retains the opening scene on resize', () => {
  const h = harness(); h.scroll(h.api.blockPosition(2) - 0.2);
  h.opening.offsetHeight += 500; h.context.innerWidth = 600; h.api.measure();
  assert.equal(h.context.scrollY, h.api.blockPosition(2));
});

test('ordinary content resizing does not programmatically move the reader', () => {
  const h = harness(); h.scroll(h.api.blockPosition(3) + 200);
  h.opening.offsetHeight += 500; h.api.measure();
  assert.equal(h.scrolls.length, 0);
});

test('responsive reflow above the cinematic track preserves its scene progress', () => {
  const h = harness(); h.scroll(h.api.blockPosition(2) + 4500);
  h.opening.offsetHeight += 500; h.context.innerWidth = 600; h.api.measure();
  assert.equal(h.context.scrollY, h.api.blockPosition(2) + 4500);
});

test('layout reflow cannot overwrite cached cinematic progress before measurement', () => {
  const h = harness(); h.scroll(h.api.blockPosition(2) + 4500);
  h.opening.offsetHeight += 500; h.api.render(); h.api.measure();
  assert.equal(h.context.scrollY, h.api.blockPosition(2) + 4500);
});

test('a second cinematic section has its own track, hold and scene progress', () => {
  const h = harness({ second: true });
  assert.equal(h.api.cinematics.length, 2);
  assert.equal(h.api.blockHold(2), 9000); assert.equal(h.api.blockHold(4), 7000);
  assert.equal(h.api.blockPosition(5), h.api.blockPosition(4) + 8000);
  h.scroll(h.api.blockPosition(4) + 3500);
  assert.equal(h.current(), 'section-six');
  assert.equal(h.api.cinematics[0].pinnedProgress, null); assert.equal(h.api.cinematics[1].pinnedProgress, 0.5);
  assert.equal(h.api.cinematics[0].block.inert, true); assert.equal(h.api.cinematics[1].block.inert, false);
  h.context.innerHeight = 800; h.api.measure();
  assert.equal(h.context.scrollY, h.api.blockPosition(4) + 2800);
});

test('reduced motion navigates immediately and shows a stable cinematic scene', () => {
  const h = harness({ reduced: true }); h.api.navigateTo('section-four');
  assert.equal(h.context.scrollY, h.api.blockPosition(3));
  h.scroll(h.api.blockPosition(2) + 2250);
  assert.equal(h.scenes[1].style.values['--intro-scene-opacity'], '1.000');
  assert.equal(h.scenes[0].style.values['--intro-scene-opacity'], '0.000');
});

test('a persistent scene stays visible with the active scene under reduced motion', () => {
  const h = harness({ reduced: true }); h.scenes[0].setAttribute('data-intro-persist', '');
  h.scenes[0].dataset = { start: '0', end: '0.4' };
  h.scroll(h.api.blockPosition(2) + 2700);
  assert.equal(h.scenes[0].style.values['--intro-scene-opacity'], '1.000');
  assert.equal(h.scenes[1].style.values['--intro-scene-opacity'], '1.000');
  h.scroll(h.api.blockPosition(2) + 4500);
  assert.equal(h.scenes[0].style.values['--intro-scene-opacity'], '0.000');
});

test('initial deep links resolve to actual section positions', () => {
  const h = harness({ hash: '#project-section-four' });
  assert.equal(h.context.scrollY, h.api.blockPosition(3));
  assert.equal(h.current(), 'section-four');
});

test('hash changes and history navigation resolve sections without snaps', () => {
  const h = harness({ cinematic: false }); h.context.location.hash = '#project-overview'; h.fire('hashchange');
  assert.equal(h.context.scrollY, 300); h.context.location.hash = '#project-section-four'; h.fire('popstate');
  assert.equal(h.context.scrollY, 800);
});

test('navigation click updates history and arrives at its section', () => {
  const h = harness({ cinematic: false }); const link = h.nav.find(link => link.dataset.projectNav === 'overview');
  link.fire('click', { preventDefault() {} }); h.advance(2000);
  assert.equal(h.historyCalls.at(-1)[2], '#project-overview'); assert.equal(h.context.scrollY, 300);
});

test('desktop navigation text follows the dark section behind each link', () => {
  const h = harness({ cinematic: false }); h.scroll(h.api.blockPosition(3) - 200);
  assert.equal(h.nav[0].style.color, '#fff');
});

test('mobile top navigation text follows the section behind the bar', () => {
  const h = harness({ mobile: true, cinematic: false });
  assert.equal(h.nav[0].style.color, '#000');
  h.scroll(h.api.blockPosition(3) - 200);
  assert.equal(h.nav[0].style.color, '#fff');
});

console.log(`${passed} continuous project layout checks passed.`);
module.exports = { passed };
