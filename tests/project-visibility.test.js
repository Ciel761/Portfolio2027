(async () => {
  const root = new URL('../', location.href);
  const projects = window.PORTFOLIO_PROJECTS;
  let passed = 0, failed = 0;
  const sources = new Map();
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const count = (doc, selector) => doc.querySelectorAll(selector).length;

  async function check(name, page, hiddenIds, verify, sections = { design: true }) {
    const result = document.createElement('li');
    result.textContent = name;
    document.querySelector('#results').append(result);
    const frame = document.createElement('iframe');
    let timeout;
    try {
      const url = new URL(page, root);
      if (!sources.has(page)) {
        const response = await fetch(url);
        assert(response.ok, `Could not load ${page}`);
        sources.set(page, await response.text());
      }
      const config = projects.map(project => ({ ...project, visible: !hiddenIds.includes(project.id) }));
      let source = sources.get(page).replace('<head>', `<head><base href="${url.href}"><script>window.testErrors=[];addEventListener('error',e=>testErrors.push(e.message));<\/script>`);
      source = source.replace(/<script src="[^"]*projects\.config\.js" defer><\/script>/,
        `<script>window.PORTFOLIO_PROJECTS=${JSON.stringify(config)};window.PORTFOLIO_HOME_SECTIONS=${JSON.stringify(sections)};<\/script>`);
      const loaded = new Promise((resolve, reject) => {
        frame.onload = resolve;
        timeout = setTimeout(() => reject(new Error('Frame load timed out')), 10000);
      });
      frame.srcdoc = source;
      document.body.append(frame);
      await loaded;
      assert(frame.contentWindow.testErrors.length === 0, frame.contentWindow.testErrors.join('; '));
      const doc = frame.contentDocument;
      const hiddenPaths = config.filter(project => !project.visible).map(project => new URL(project.path, root).pathname);
      doc.querySelectorAll('a[href]').forEach(link => {
        assert(!hiddenPaths.includes(new URL(link.href).pathname), `Hidden entry remains: ${link.href}`);
      });
      await verify(doc, frame.contentWindow);
      result.className = 'pass'; result.textContent += ' — PASS'; passed += 1;
    } catch (error) {
      result.className = 'fail'; result.textContent += ` — FAIL: ${error.message}`; failed += 1;
    } finally {
      clearTimeout(timeout); frame.remove();
      document.querySelector('#summary').textContent = `${passed} passed; ${failed} failed`;
    }
  }

  await check('All nine projects remain visible when enabled', 'index.html', [], doc => {
    assert(count(doc, '[aria-labelledby="research"] .card-item') === 6, 'Research card count');
    assert(count(doc, '[aria-labelledby="design"] .card-item') === 4, 'Design card count');
    assert(count(doc, '[data-theme-group]') === 3, 'Theme count');
  });

  await check('The Design section toggle removes its section and navigation independently', 'index.html', [], doc => {
    assert(!doc.querySelector('[aria-labelledby="design"]'), 'Design section remains');
    assert(!doc.querySelector('.overlay-nav a[href="#design"]'), 'Design navigation remains');
    assert(doc.querySelector('[aria-labelledby="research"]'), 'Research remains available');
    assert([...doc.querySelectorAll('[aria-labelledby="research"] a')].some(link => link.href.endsWith('/design/tangible-dial.html')), 'Design projects remain independently visible');
  }, { design: false });

  for (const project of projects) {
    await check(`Hide ${project.title} everywhere on the homepage`, 'index.html', [project.id], doc => {
      const surviving = projects.find(other => other.id !== project.id);
      assert([...doc.querySelectorAll('a[href]')].some(link => link.href === new URL(surviving.path, root).href), 'Other projects remain');
      doc.querySelectorAll('.card-row').forEach(row => {
        assert(row.querySelectorAll('.card').length === row.parentElement.querySelectorAll('.card-indicator button').length, 'Indicators match remaining cards');
      });
    });
  }

  await check('An empty featured theme disappears', 'index.html', ['future-work', 'metaverse-workspace'], doc => {
    assert(count(doc, '[data-theme-group]') === 2, 'Empty Remote Working group remains');
    assert(count(doc, '.featured-theme-indicator button') === 2, 'Theme indicator count');
  });

  const research = projects.filter(project => project.path.startsWith('research/')).map(project => project.id);
  await check('An empty Research section and its navigation disappear', 'index.html', [...research, 'tangible-dial'], doc => {
    assert(!doc.querySelector('[aria-labelledby="research"]'), 'Empty Research section remains');
    assert(!doc.querySelector('.overlay-nav a[href="#research"]'), 'Empty Research navigation remains');
  });

  const design = projects.filter(project => project.path.startsWith('design/')).map(project => project.id);
  await check('An empty Design section and its navigation disappear', 'index.html', design, doc => {
    assert(!doc.querySelector('[aria-labelledby="design"]'), 'Empty Design section remains');
    assert(!doc.querySelector('.overlay-nav a[href="#design"]'), 'Empty Design navigation remains');
  });

  await check('All projects can be hidden without empty carousels or themes', 'index.html', projects.map(project => project.id), doc => {
    assert(!doc.querySelector('[data-featured-themes]'), 'Empty themes remain');
    assert(!doc.querySelector('[aria-labelledby="research"], [aria-labelledby="design"]'), 'Empty project sections remain');
    assert(doc.querySelector('[aria-labelledby="news"] .card-item'), 'Independent news should remain');
    assert(doc.querySelector('[aria-labelledby="experience"] .card-item'), 'Experience should remain');
  });

  for (const project of projects) {
    await check(`Empty related section is removed from ${project.title}`, project.path,
      projects.filter(other => other.id !== project.id).map(other => other.id), doc => {
        assert(!doc.querySelector('[data-project-related]'), 'Empty related section remains');
        assert(!doc.querySelector('[data-project-nav="related-projects"]'), 'Empty related navigation remains');
        assert(doc.querySelector('[data-project-opening]'), 'Visible project content remains');
      });
  }

  document.title = `${failed ? 'FAIL' : 'PASS'}: ${passed} visibility checks`;
})();
