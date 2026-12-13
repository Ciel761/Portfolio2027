// Run: node tests/homepage-startup.test.cjs
// Regression checks against the production homepage runtime, with controlled
// page lifecycle events and scroll restoration. This is not a rendering test.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync(path.join(__dirname, '../layout.js'), 'utf8');

function harness({ hash = '', height = 800, restoredScroll = 0, reduced = false, withWheel = false, naturalStageHeight = height, brokenCard = false, staleMainRect = false } = {}) {
  const listeners = new Map();
  const frames = new Map();
  const observers = [];
  let frameId = 0;
  let now = 0;
  const timers = new Map();
  function element(id = '') {
    const classes = new Set(); const attrs = {};
    return {
      id, attrs, dataset: {}, offsetTop: 0, offsetHeight: 40,
      style: { values: {}, setProperty(k, v) { this.values[k] = v; } },
      classList: { add(k) { classes.add(k); }, remove(k) { classes.delete(k); },
        contains(k) { return classes.has(k); }, toggle(k, v) { v ? classes.add(k) : classes.delete(k); } },
      hasAttribute(k) { return Object.hasOwn(attrs, k); }, getAttribute(k) { return attrs[k] || null; },
      setAttribute(k, v) { attrs[k] = v; }, removeAttribute(k) { delete attrs[k]; },
      toggleAttribute(k, v) { v ? attrs[k] = '' : delete attrs[k]; },
      querySelector() { return null; }, querySelectorAll() { return []; }, addEventListener() {}
    };
  }
  const root = element(); const stage = element();
  Object.defineProperty(stage, 'clientHeight', {
    get: () => root.classList.contains('block-layout') ? height : naturalStageHeight,
    set: value => { height = value; }
  });
  stage.clientWidth = 1200;
  const main = element();
  const names = ['home', 'featured', 'research', 'design', 'news', 'experience', 'contact'];
  const headings = names.map(id => ({ id: id + '-heading', textContent: id, offsetTop: 0, offsetHeight: 40 }));
  const blocks = names.map((id, index) => {
    const block = element(id); block.attrs['aria-labelledby'] = headings[index].id;
    block.querySelector = selector => selector === ':scope > h1' ? headings[index] : null;
    block.querySelectorAll = selector => selector === '[id]' ? [headings[index]] : [];
    return block;
  });
  blocks.at(-1).attrs['data-home-contact'] = '';
  const navLinks = names.map(id => {
    const link = element(); link.hash = '#' + id;
    link.addEventListener = (name, fn) => { if (name === 'click') link.click = fn; };
    return link;
  });
  const errors = [];
  const failedRow = element(); failedRow.closest = () => null;
  failedRow.querySelector = () => { throw new Error('Card enhancement unavailable'); };
  const context = {
    console: { error: (...args) => errors.push(args) },
    document: {
      documentElement: root,
      querySelector(selector) { return blocks.find(block => '#' + block.id === selector) || ({ main, '.block-stage': stage, '[data-home-contact]': blocks.at(-1) })[selector] || null; },
      querySelectorAll(selector) { return selector === '.layout-block' ? blocks : selector === '.overlay-nav a[href^="#"]' ? navLinks : selector === '.card-row' && brokenCard ? [failedRow] : []; },
      getElementById(id) { return headings.find(h => h.id === id) || null; }
    },
    location: { href: 'https://ciel761.github.io/Portfolio2027/' + hash, hash },
    history: { scrollRestoration: 'auto', replaceState() {}, pushState() {} },
    matchMedia: () => ({ matches: reduced, addEventListener() {} }),
    innerHeight: height, innerWidth: 1200, scrollY: restoredScroll,
    performance: { now: () => now }, Element: class {},
    getComputedStyle: () => ({ getPropertyValue: key => ({
      '--block-height': '250', '--transition-height': '50', '--block-entrance-height': '125'
    })[key] || '' }),
    addEventListener(name, callback) {
      if (!listeners.has(name)) listeners.set(name, []);
      listeners.get(name).push(callback);
    },
    requestAnimationFrame(callback) { frames.set(++frameId, callback); return frameId; },
    cancelAnimationFrame(id) { frames.delete(id); },
    setTimeout(callback, delay) { timers.set(++frameId, { callback, due: now + delay }); return frameId; },
    clearTimeout(id) { timers.delete(id); },
    ResizeObserver: class { constructor(callback) { observers.push(callback); } observe() {} }
  };
  main.getBoundingClientRect = () => ({ top: staleMainRect ? 0 : -context.scrollY });
  blocks.forEach(block => { block.closest = () => block; });
  context.window = context;
  context.document.body = {};
  context.document.scrollingElement = { scrollHeight: 20000 };
  context.scrollTo = ({ top }) => { context.scrollY = top; };
  if (withWheel) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../wheel-scroll.js'), 'utf8'), context);
  vm.runInNewContext(source.replace(/\}\)\(\);\s*$/, `
    globalThis.testing = { measure, render, timelineState, blockStart, animateSectionNavigation };
  })();`), context);
  function fire(name, event = {}) { (listeners.get(name) || []).forEach(fn => fn(event)); }
  function flush() { const batch = [...frames.values()]; frames.clear(); batch.forEach(fn => fn(1000)); }
  function advance(milliseconds) {
    const end = now + milliseconds;
    while (now < end) {
      now = Math.min(end, now + 10);
      for (const [id, timer] of [...timers]) {
        if (timer.due <= now && timers.delete(id)) timer.callback();
      }
      const batch = [...frames.values()]; frames.clear(); batch.forEach(fn => fn(now));
    }
  }
  function wheel(deltaY) {
    const event = { deltaY, deltaX: 0, deltaMode: 0, cancelable: true,
      composedPath: () => [context.document.body], preventDefault() { this.defaultPrevented = true; } };
    fire('wheel', event);
    return event;
  }
  const active = () => blocks.find(block => block.attrs['aria-hidden'] === 'false')?.id;
  return { context, root, stage, blocks, api: context.testing, active, navLinks, errors, fire, flush, observers, advance, wheel };
}

let passed = 0;
function test(name, run) { run(); passed += 1; console.log(`PASS ${name}`); }

test('fresh URL starts on Home even with an old Contact scroll offset', () => {
  const h = harness({ restoredScroll: 9600 }); h.flush();
  assert.equal(h.context.scrollY, 0); assert.equal(h.active(), 'home');
});

test('late Safari scroll restoration is reconciled at pageshow', () => {
  const h = harness(); h.flush(); h.context.scrollY = 9600;
  h.fire('scroll'); h.flush(); assert.equal(h.active(), 'contact');
  h.fire('pageshow', { persisted: false }); h.flush();
  assert.equal(h.context.scrollY, 0); assert.equal(h.active(), 'home');
});

for (const hash of ['#contact', '#home', '#research']) {
  test(`explicit ${hash} link is respected`, () => {
    const h = harness({ hash }); h.flush();
    assert.equal(h.active(), hash.slice(1));
  });
}

test('late pageshow does not move a reader who already started scrolling', () => {
  const h = harness(); h.flush(); h.fire('wheel');
  h.context.scrollY = h.api.blockStart(2); h.fire('scroll'); h.flush();
  h.fire('pageshow', { persisted: false }); h.flush();
  assert.equal(h.active(), 'research');
});

test('back-forward cache restores the prior reading position', () => {
  const h = harness(); h.flush(); h.context.scrollY = h.api.blockStart(3);
  h.fire('scroll'); h.flush(); h.fire('pagehide'); h.context.scrollY = 0;
  h.fire('pageshow', { persisted: true });
  assert.equal(h.active(), 'design'); assert.equal(h.context.scrollY, h.api.blockStart(3));
});

test('zero initial viewport does not enable an invalid timeline or select Contact', () => {
  const h = harness({ height: 0 }); h.flush();
  assert.equal(h.root.classList.contains('block-layout'), false);
  assert.equal(h.api.timelineState(0).index, 0);
  h.stage.clientHeight = 800; h.context.innerHeight = 800; h.api.measure();
  assert.equal(h.active(), 'home');
});

test('nonfinite scroll measurements never select the terminal section', () => {
  const h = harness(); assert.equal(h.api.timelineState(NaN).index, 0);
});

test('scrolling and history navigation still reach other sections', () => {
  const h = harness(); h.flush();
  h.context.scrollY = h.api.blockStart(4); h.fire('scroll'); h.flush(); assert.equal(h.active(), 'news');
  h.context.location.hash = '#home'; h.fire('popstate'); assert.equal(h.active(), 'home');
});

test('reduced-motion startup still displays Home', () => {
  const h = harness({ reduced: true, restoredScroll: 9600 }); h.flush(); assert.equal(h.active(), 'home');
});

test('mouse wheel steps accumulate and finish the entrance in their direction', () => {
  const h = harness({ withWheel: true }); h.flush();
  const start = h.api.blockStart(2);
  h.context.scrollY = start; h.api.render();
  assert.equal(h.wheel(100).defaultPrevented, true);
  h.advance(90); assert.ok(h.context.scrollY > start && h.context.scrollY < start + 100);
  h.wheel(100); h.advance(180);
  assert.equal(h.context.scrollY, start + 200, 'Ticks accumulate without losing distance');
  h.advance(340); assert.equal(h.context.scrollY, start + 200, 'No snap between wheel ticks');
  h.advance(600); assert.equal(h.context.scrollY, start + 1000, 'Forward entrance settles ahead');
  h.wheel(-100); h.advance(180 + 350 + 550);
  assert.equal(h.context.scrollY, start, 'Reverse input settles back to the title');
});

test('card snapping does not compete with explicit section navigation', () => {
  const h = harness({ withWheel: true }); h.flush();
  const target = h.api.blockStart(3);
  h.api.animateSectionNavigation(target);
  for (let step = 0; step < 400; step += 1) { h.advance(10); h.fire('scroll'); }
  assert.equal(h.context.scrollY, target);
});

test('first measurement uses the viewport instead of the unpinned document height', () => {
  const h = harness({ naturalStageHeight: 12000 });
  assert.equal(h.api.blockStart(2), 3200);
  h.navLinks[2].click({ preventDefault() {} }); h.advance(4000);
  assert.equal(h.active(), 'research'); assert.equal(h.context.scrollY, 3200);
});

test('a failed card enhancement leaves scrolling and navigation working', () => {
  const h = harness({ brokenCard: true }); h.flush();
  assert.equal(h.errors.length, 1);
  h.navLinks[2].click({ preventDefault() {} }); h.advance(4000);
  assert.equal(h.active(), 'research');
  h.context.scrollY = h.api.blockStart(4); h.fire('scroll'); h.flush();
  assert.equal(h.active(), 'news');
});

test('section rendering follows document scrolling without reading a moving main rectangle', () => {
  const h = harness({ staleMainRect: true }); h.flush();
  h.context.scrollY = h.api.blockStart(2); h.fire('scroll'); h.flush();
  assert.equal(h.active(), 'research');
  h.context.location.hash = '#contact'; h.fire('hashchange');
  assert.equal(h.active(), 'contact');
  assert.equal(h.context.scrollY, h.api.blockStart(6));
});

console.log(`${passed} homepage startup and scroll checks passed.`);
module.exports = { passed };
