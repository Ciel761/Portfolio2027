(async () => {
  const root = new URL('../', location.href);
  const projects = window.PORTFOLIO_PROJECTS;
  let passed = 0, failed = 0;
  const sources = new Map();
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const count = (doc, selector) => doc.querySelectorAll(selector).length;

  async function check(name, page, hiddenIds, verify, sections = { design: true }, size) {
    const result = document.createElement('li');
    result.textContent = name;
    document.querySelector('#results').append(result);
    const frame = document.createElement('iframe');
    if (size) {
      frame.style.width = size.width + 'px';
      frame.style.height = size.height + 'px';
    }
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
      if (doc.querySelector('[data-project-page]')) {
        assert(frame.contentWindow.getComputedStyle(doc.querySelector('.project-page-stage')).position === 'static', 'Project stage must use document flow');
        doc.querySelectorAll('[data-project-content-height]').forEach(section => {
          const style = frame.contentWindow.getComputedStyle(section);
          assert(style.position === 'relative' && style.transform === 'none', `Section is still translated: ${section.id}`);
          assert(!section.hasAttribute('inert') && section.getAttribute('aria-hidden') !== 'true', `Reading section is inaccessible: ${section.id}`);
        });
      }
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
    assert(count(doc, '[aria-labelledby="research"] .card-item') === 7, 'Research card count, including Scholar');
    assert(count(doc, '[aria-labelledby="design"] .card-item') === 4, 'Design card count');
    assert(count(doc, '[data-theme-group]') === 3, 'Theme count');
  });

  await check('Homepage Research navigation reveals the section and keeps the sticky stage unfiltered', 'index.html', [], async (doc, win) => {
    const stage = doc.querySelector('.block-stage');
    assert(win.getComputedStyle(stage).filter === 'none', 'Sticky stage must remain unfiltered');
    doc.documentElement.classList.add('focus-on-overlay', 'focus-on-scroll');
    assert(win.getComputedStyle(stage).filter === 'none', 'Focus must not filter the sticky surface');
    doc.documentElement.classList.remove('focus-on-overlay', 'focus-on-scroll');
    // Wait for initial lifecycle reconciliation before mimicking a real click.
    await new Promise(resolve => win.requestAnimationFrame(() => win.requestAnimationFrame(resolve)));
    // srcdoc cannot push the base URL into history; test section movement here.
    // Real URL/history behavior is covered by the startup suite and live preview.
    win.history.pushState = () => {};
    doc.querySelector('.overlay-nav a[href="#research"]').click();
    await new Promise(resolve => setTimeout(resolve, 4000));
    const research = doc.querySelector('[aria-labelledby="research"]');
    assert(research.getAttribute('aria-hidden') === 'false' && !research.inert, 'Research remains inactive after navigation');
    assert(win.getComputedStyle(research).visibility === 'visible', 'Research is still hidden');
    assert(Math.abs(research.getBoundingClientRect().top) < 1, 'Research is not aligned with the viewport');
    assert(win.scrollY > 0, 'Document did not scroll to Research');
  }, { design: false, 'featured-themes': false });

  const narrowSizes = [[320, 568], [390, 844], [602, 768], [705, 768], [844, 390], [900, 1200]];
  for (const [width, height] of narrowSizes) {
    await check(`Responsive opening and News at ${width} × ${height}`, 'index.html', [], async (doc, win) => {
      const settled = () => new Promise(resolve => win.requestAnimationFrame(() => win.requestAnimationFrame(resolve)));
      await settled();
      const bio = doc.querySelector('.home-biography');
      const summary = bio.querySelector('summary');
      const nav = doc.querySelector('.overlay-nav');
      assert(!bio.open && summary.getBoundingClientRect().bottom <= nav.getBoundingClientRect().top,
        'Compact opening and bio control must fit above navigation');
      summary.click();
      assert(bio.open && bio.querySelector('p').offsetHeight > 0, 'Full biography must open');
      summary.click();
      const news = doc.querySelector('.news-carousel-cards');
      const cards = [...news.querySelectorAll('article')];
      const boxes = cards.map(card => card.getBoundingClientRect());
      cards.forEach(card => {
        const slot = card.querySelector('.news-card-media').getBoundingClientRect();
        const date = card.querySelector('.news-card-date').getBoundingClientRect();
        assert(slot.width > 0 && Math.abs(slot.height - slot.width * 9 / 16) < 1, 'News image slot must reserve a 16:9 area');
        assert(slot.bottom < date.top, 'News image slot must sit above the date');
      });
      assert(boxes[0].top >= news.querySelector('h1').getBoundingClientRect().bottom, 'News heading overlaps the first card');
      if (width < 576) assert(boxes[0].left === boxes[1].left, 'Phone News must use one column');
      else assert(boxes[1].left > boxes[0].right && boxes[1].top > boxes[0].top, 'Wide News needs staggered columns');
      boxes.forEach((box, index) => {
        assert(box.left >= 0 && box.right <= width && box.top >= (boxes[index - 1]?.top || 0), 'Visual order or width is incorrect');
        boxes.slice(0, index).forEach(earlier => {
          assert(box.left >= earlier.right || box.right <= earlier.left || box.top >= earlier.bottom, 'News cards overlap');
        });
      });
      assert([...news.querySelectorAll('a')].every(link => link.tabIndex === 0), 'News links must remain in tab order');
      const radiusCard = doc.querySelector('.research-image-card');
      const radius = parseFloat(win.getComputedStyle(radiusCard).borderTopLeftRadius);
      assert(Math.abs(radius - radiusCard.offsetWidth * 0.095) < 1.5, 'Research radius must follow card width');
      assert(doc.documentElement.scrollWidth <= width, 'Homepage overflows horizontally');
      const lastTop = boxes.at(-1).top + win.scrollY;
      win.scrollTo(0, lastTop - height / 2);
      await settled();
      assert(Math.abs(cards.at(-1).getBoundingClientRect().top - height / 2) < 2, 'Last News card must move with the document');
    }, { design: false, 'featured-themes': false }, { width, height });
  }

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

  await check('Cinematic introduction retains its isolated 900vh sticky sequence', 'research/immersive-scholarly-sensemaking.html', [], (doc, win) => {
    const intro = doc.querySelector('[data-project-intro]');
    const track = doc.querySelector('.project-cinematic-track');
    assert(win.getComputedStyle(intro).position === 'sticky', 'Introduction must remain sticky');
    assert(Math.abs(track.getBoundingClientRect().height - win.innerHeight * 10) < 1, 'Track must contain a viewport plus the 900vh hold');
    assert(intro.dataset.projectHold === '900', 'Original cinematic hold changed');
  });

  await check('An empty featured theme disappears', 'index.html', ['future-work', 'metaverse-workspace'], doc => {
    assert(count(doc, '[data-theme-group]') === 2, 'Empty Remote Working group remains');
    assert(count(doc, '.featured-theme-indicator button') === 2, 'Theme indicator count');
  });

  const research = projects.filter(project => project.path.startsWith('research/')).map(project => project.id);
  await check('Research retains the final Scholar card when all project cards are hidden', 'index.html', [...research, 'tangible-dial'], doc => {
    assert(count(doc, '[aria-labelledby="research"] .card-item') === 1, 'Only the Scholar card should remain');
    assert(doc.querySelector('[aria-labelledby="research"] .card.scholar-card'), 'Scholar card remains');
    assert(doc.querySelector('.overlay-nav a[href="#research"]'), 'Research navigation remains');
  });

  const design = projects.filter(project => project.path.startsWith('design/')).map(project => project.id);
  await check('An empty Design section and its navigation disappear', 'index.html', design, doc => {
    assert(!doc.querySelector('[aria-labelledby="design"]'), 'Empty Design section remains');
    assert(!doc.querySelector('.overlay-nav a[href="#design"]'), 'Empty Design navigation remains');
  });

  await check('All projects can be hidden without empty carousels or themes', 'index.html', projects.map(project => project.id), doc => {
    assert(!doc.querySelector('[data-featured-themes]'), 'Empty themes remain');
    assert(!doc.querySelector('[aria-labelledby="design"]'), 'Empty Design section remains');
    assert(count(doc, '[aria-labelledby="research"] .card-item') === 1, 'Research retains only the Scholar card');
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
