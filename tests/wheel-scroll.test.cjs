// Run: node tests/wheel-scroll.test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../wheel-scroll.js'), 'utf8');

function harness({ reduced = false, enabled = true, top = 500 } = {}) {
  let now = 0, id = 0, idle = 0;
  const frames = new Map(), listeners = new Map();
  const body = {}, root = {};
  class Element {}
  const context = {
    document: { body, documentElement: root, scrollingElement: { scrollHeight: 5000 } },
    Element, innerHeight: 800, scrollY: top, performance: { now: () => now },
    getComputedStyle: element => ({ lineHeight: '20px', overflowY: element.overflowY || 'visible' }),
    matchMedia: () => ({ matches: reduced, addEventListener() {} }),
    addEventListener(type, callback) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(callback);
    },
    requestAnimationFrame(callback) { frames.set(++id, callback); return id; },
    cancelAnimationFrame(id) { frames.delete(id); },
    scrollTo({ top }) { context.scrollY = top; }
  };
  context.window = context;
  vm.runInNewContext(source, context);
  const controller = context.createWheelScroll({ isEnabled: () => enabled, onInput() {}, onIdle() { idle += 1; } });
  function fire(type, event = {}) { for (const fn of listeners.get(type) || []) fn(event); }
  function wheel(overrides = {}) {
    const event = { deltaY: 100, deltaX: 0, deltaMode: 0, cancelable: true,
      composedPath: () => [body, root], preventDefault() { this.defaultPrevented = true; }, ...overrides };
    fire('wheel', event);
    return event;
  }
  function advance(milliseconds) {
    const end = now + milliseconds;
    while (now < end) {
      now = Math.min(end, now + 10);
      const batch = [...frames.values()]; frames.clear(); batch.forEach(fn => fn(now));
    }
  }
  return { context, controller, wheel, fire, advance, Element, body, get idle() { return idle; } };
}

let passed = 0;
function test(name, run) { run(); passed += 1; console.log(`PASS ${name}`); }

test('wheel steps ease to the exact distance and accumulate across a burst', () => {
  const h = harness();
  assert.equal(h.wheel().defaultPrevented, true);
  assert.equal(h.context.scrollY, 500);
  h.advance(60); assert.ok(h.context.scrollY > 500 && h.context.scrollY < 600);
  h.wheel(); h.advance(180);
  assert.equal(h.context.scrollY, 700);
  assert.equal(h.controller.active, false); assert.equal(h.idle, 1);
});

test('reversing direction discards unfinished forward travel', () => {
  const h = harness(); h.wheel(); h.advance(60);
  const reversedAt = h.context.scrollY;
  h.wheel({ deltaY: -100 }); h.advance(180);
  assert.equal(h.context.scrollY, reversedAt - 100);
  assert.equal(h.controller.direction, -1);
});

for (const [deltaMode, deltaY, distance] of [[0, 100, 100], [1, 3, 60], [2, 1, 800]]) {
  test(`normalizes delta mode ${deltaMode}`, () => {
    const h = harness(); h.wheel({ deltaMode, deltaY }); h.advance(180);
    assert.equal(h.context.scrollY, 500 + distance);
  });
}

for (const event of [
  { deltaY: 2.5 }, { deltaY: 12 }, { deltaX: 40 }, { ctrlKey: true },
  { metaKey: true }, { shiftKey: true }, { cancelable: false }, { defaultPrevented: true }
]) {
  test(`leaves fine, horizontal, modified or unowned input native: ${JSON.stringify(event)}`, () => {
    const h = harness(); const e = h.wheel(event); h.advance(500);
    assert.equal(h.context.scrollY, 500);
    assert.equal(Boolean(e.defaultPrevented), Boolean(event.defaultPrevented));
    assert.equal(h.controller.direction, 0);
  });
}

test('fine input cancels a pending glide immediately', () => {
  const h = harness(); h.wheel(); h.advance(60);
  const stopped = h.context.scrollY;
  h.wheel({ deltaY: 3.5 }); h.advance(500);
  assert.equal(h.context.scrollY, stopped);
});

test('a trackpad gesture stays native when its later samples become large integers', () => {
  const h = harness(); h.wheel({ deltaY: 2.5 }); h.advance(20);
  assert.equal(h.wheel({ deltaY: 100 }).defaultPrevented, undefined);
  h.advance(300);
  assert.equal(h.wheel({ deltaY: 100 }).defaultPrevented, true, 'A later wheel gesture is classified afresh');
});

test('nested vertical reading areas retain native scrolling', () => {
  const h = harness(); const nested = new h.Element();
  Object.assign(nested, { overflowY: 'auto', scrollHeight: 600, clientHeight: 300 });
  const event = h.wheel({ composedPath: () => [nested, h.body] }); h.advance(500);
  assert.equal(event.defaultPrevented, undefined); assert.equal(h.context.scrollY, 500);
});

for (const type of ['pointerdown', 'touchstart', 'keydown', 'resize', 'pagehide', 'blur']) {
  test(`${type} stops unfinished wheel movement`, () => {
    const h = harness(); h.wheel(); h.advance(60); const stopped = h.context.scrollY;
    h.fire(type); h.advance(500); assert.equal(h.context.scrollY, stopped);
    assert.equal(h.controller.direction, 0);
  });
}

for (const options of [{ reduced: true }, { enabled: false }]) {
  test(`native scrolling when ${JSON.stringify(options)}`, () => {
    const h = harness(options); assert.equal(h.wheel().defaultPrevented, undefined);
    h.advance(500); assert.equal(h.context.scrollY, 500);
  });
}

test('clamps both document boundaries without retaining overscroll', () => {
  const h = harness({ top: 4150 }); h.wheel(); h.wheel(); h.advance(180);
  assert.equal(h.context.scrollY, 4200);
  h.wheel({ deltaY: -100 }); h.advance(180); assert.equal(h.context.scrollY, 4100);
  const start = harness({ top: 20 }); start.wheel({ deltaY: -100 }); start.advance(180);
  assert.equal(start.context.scrollY, 0);
});

console.log(`${passed} wheel input checks passed.`);
