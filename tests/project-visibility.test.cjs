// Run: node tests/project-visibility.test.cjs
// Browser DOM/carousel checks: open tests/project-visibility.test.html via the local server.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { URL } = require('node:url');
const config = fs.readFileSync(path.join(__dirname, '../projects.config.js'), 'utf8');
const runtime = fs.readFileSync(path.join(__dirname, '../project-visibility.js'), 'utf8');
const context = { window: {} };
vm.runInNewContext(config, context);
const projects = context.window.PORTFOLIO_PROJECTS;
let passed = 0;
function test(name, run) { run(); passed += 1; console.log(`PASS ${name}`); }

test('all nine project pages have boolean visibility settings and valid paths', () => {
  assert.equal(projects.length, 9);
  assert.equal(new Set(projects.map(project => project.id)).size, 9);
  assert.equal(new Set(projects.map(project => project.path)).size, 9);
  for (const project of projects) {
    assert.equal(typeof project.visible, 'boolean');
    assert.ok(fs.existsSync(path.join(__dirname, '..', project.path)));
  }
});

for (const project of projects) {
  for (const root of ['https://example.com/', 'https://example.com/portfolio/', 'file:///local/portfolio/']) {
    test(`hidden ${project.id} redirects under ${root}`, () => {
      let redirected, cleared = false;
      const current = new URL(project.path + '?view=full#details', root);
      vm.runInNewContext(runtime, {
        URL, Set,
        window: { PORTFOLIO_PROJECTS: projects.map(item => ({ ...item, visible: item.id !== project.id })) },
        document: {
          currentScript: { src: new URL('project-visibility.js', root).href },
          body: { replaceChildren() { cleared = true; } },
          querySelectorAll() { throw new Error('Hidden project content should not initialize'); }
        },
        location: { href: current.href, replace(value) { redirected = value; } }
      });
      assert.equal(redirected, new URL('index.html#home', root).href);
      assert.equal(cleared, true);
    });
  }
}

test('an all-visible selection preserves the page without filtering', () => {
  vm.runInNewContext(runtime, { URL, Set, window: { PORTFOLIO_PROJECTS: projects.map(project => ({ ...project, visible: true })) },
    document: { currentScript: { src: 'https://example.com/project-visibility.js' } } });
});

test('missing configuration leaves ordinary page rendering available', () => {
  vm.runInNewContext(runtime, { window: {} });
});

console.log(`${passed} project configuration and route checks passed.`);
