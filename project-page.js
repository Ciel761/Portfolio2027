(() => {
  'use strict';

  const root = document.documentElement;
  const page = document.querySelector('[data-project-page]');
  const stage = page?.querySelector('.project-page-stage');
  const openingBlock = page?.querySelector('[data-project-opening]');
  const overviewBlock = openingBlock?.hasAttribute('data-project-overview-entrance')
    ? page.querySelector('#project-overview') : null;
  const overviewGrid = overviewBlock?.querySelector('.project-overview-grid');
  const openingStage = overviewBlock && openingBlock.querySelector('.project-opening-stage');
  const openingTitle = openingStage?.querySelector('#project-title');
  const regularBlocks = [...(page?.querySelectorAll('.project-regular-block') || [])];
  const blocks = openingBlock ? [openingBlock, ...regularBlocks] : [];
  const relatedBlock = page?.querySelector('[data-project-related]');
  const navLinks = [...document.querySelectorAll('[data-project-nav]')];
  const contrastTargets = [...new Set([...navLinks, ...document.querySelectorAll(
    '.project-overlay-home, .project-overlay-header .overlay-name, .overlay-footer'
  )])];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 767px)');
  if (!page || !stage || !openingBlock || !regularBlocks.length) return;

  const initialUrl = location.href;
  const initialHash = location.hash;
  if (initialHash) history.replaceState(null, '', initialUrl.slice(0, -initialHash.length));
  openingBlock.dataset.projectPart = 'opening';
  document.body.classList.add('project-continuous-layout');

  // Ordinary sections stay in document flow and remain available to keyboard
  // and assistive-technology users, even when another section is current.
  blocks.forEach(block => {
    block.inert = false;
    block.removeAttribute('aria-hidden');
    block.setAttribute('data-visible', '');
  });

  // Each cinematic section gets its own extended scroll track and keeps its
  // scenes, media and hold. Pages can have any number of them.
  const cinematics = blocks.filter(block => block.hasAttribute('data-project-intro')).map(block => {
    const track = document.createElement('div');
    track.className = 'project-cinematic-track';
    block.before(track);
    track.append(block);
    return {
      block, track,
      scenes: [...block.querySelectorAll('[data-intro-scene]')],
      media: [...block.querySelectorAll('[data-intro-media]')],
      hold: 0, pinnedProgress: null, measuredTop: null
    };
  });
  const cinematicFor = block => cinematics.find(item => item.block === block);

  let frame = 0;
  let navigationFrame = 0;
  let viewport = 0;
  let measuredWidth = 0;
  let openingTitleInset = 0;
  let revealedLink = null;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const wheelScroll = window.createWheelScroll?.({
    // Reading sections use native input. Retain the previous wheel glide only
    // while the cinematic viewport is pinned.
    isEnabled: () => cinematics.some(({ block, hold }) => {
      const start = sectionTop(block);
      return scrollY >= start && scrollY < start + hold;
    }),
    onInput: () => cancelNavigation(false),
    onIdle() {}
  });

  function rootNumber(name, fallback) {
    const value = parseFloat(getComputedStyle(root).getPropertyValue(name));
    return Number.isFinite(value) ? value : fallback;
  }

  function pageTop() {
    return scrollY + page.getBoundingClientRect().top;
  }

  function sectionTop(block) {
    const element = cinematicFor(block)?.track || block;
    return scrollY + element.getBoundingClientRect().top;
  }

  // The cinematic renderer uses page-relative positions, just as before.
  function blockPosition(index) {
    return sectionTop(blocks[index]) - pageTop();
  }

  function blockHold(index) {
    return cinematicFor(blocks[index])?.hold ?? blocks[index].offsetHeight;
  }

  function measure() {
    const nextViewport = innerHeight;
    const resized = viewport > 0 && (nextViewport !== viewport || innerWidth !== measuredWidth);
    // Use the last rendered progress: responsive reflow above the track may
    // already have moved its live bounds by the time resize is delivered.
    const pinned = cinematics.find(item => item.pinnedProgress !== null);
    const previousProgress = pinned && (resized || Math.abs(sectionTop(pinned.block) - pinned.measuredTop) > 1)
      ? pinned.pinnedProgress : null;
    if (resized) cancelNavigation();
    viewport = nextViewport;
    measuredWidth = innerWidth;
    if (openingStage) {
      openingTitleInset = parseFloat(getComputedStyle(openingBlock).paddingBlockStart) || 0;
    }
    cinematics.forEach(item => {
      const configuredHold = parseFloat(item.block.dataset.projectHold);
      item.hold = (Number.isFinite(configuredHold) ? Math.max(0, configuredHold) : 900) * viewport / 100;
      item.track.style.height = `${viewport + item.hold}px`;
    });
    // Measure after every track has its height: each one moves those below it.
    cinematics.forEach(item => { item.measuredTop = sectionTop(item.block); });
    // Preserve scene progress on resize without repositioning ordinary text.
    if (previousProgress !== null) {
      scrollTo({ top: sectionTop(pinned.block) + previousProgress * pinned.hold, behavior: 'auto' });
    }
    render();
  }

  function smoothstep(value) {
    const progress = clamp(value, 0, 1);
    return progress * progress * (3 - 2 * progress);
  }

  function cancelNavigation(cancelWheel = true) {
    if (cancelWheel) wheelScroll?.cancel();
    if (navigationFrame) cancelAnimationFrame(navigationFrame);
    navigationFrame = 0;
  }

  function navigationTarget(block) {
    const maximum = Math.max(0, document.scrollingElement.scrollHeight - innerHeight);
    return clamp(sectionTop(block), 0, maximum);
  }

  function animateNavigation(block) {
    cancelNavigation();
    const start = scrollY;
    const distance = navigationTarget(block) - start;
    const baseDuration = Math.max(0, rootNumber('--project-nav-duration', 550));
    const maxDuration = Math.max(baseDuration, rootNumber('--project-nav-max-duration', 3500));
    const viewportDistance = Math.abs(distance) / Math.max(1, viewport);
    const duration = clamp(baseDuration * Math.sqrt(Math.max(1, viewportDistance)), baseDuration, maxDuration);
    if (reduced.matches || duration === 0 || Math.abs(distance) < 0.5) {
      scrollTo({ top: navigationTarget(block), behavior: 'auto' });
      render();
      return;
    }
    const startTime = performance.now();
    const tick = now => {
      const progress = clamp((now - startTime) / duration, 0, 1);
      // Read the real target so late media sizing doesn't strand the link.
      scrollTo({ top: start + (navigationTarget(block) - start) * smoothstep(progress), behavior: 'auto' });
      render();
      if (progress < 1) navigationFrame = requestAnimationFrame(tick);
      else navigationFrame = 0;
    };
    navigationFrame = requestAnimationFrame(tick);
  }

  // Timed arrivals (data-intro-arrive) play their own CSS entrance, so only
  // their exit follows the scroll.
  function rangeOpacity(progress, start, end, arrives = false) {
    const duration = Math.max(0.001, end - start);
    const fade = Math.min(0.04, duration / 3);
    const fadeIn = arrives ? Number(progress >= start) : smoothstep((progress - start) / fade);
    const fadeOut = smoothstep((end - progress) / fade);
    return Math.min(fadeIn, fadeOut);
  }

  function renderArrival(element, progress, start, end) {
    const arrives = element.hasAttribute('data-intro-arrive');
    if (arrives) element.toggleAttribute('data-arrived', progress >= start && progress < end);
    return arrives;
  }

  function renderCinematic({ block, scenes, media: mediaItems, hold }) {
    if (!scenes.length) return;
    const progress = hold > 0 ? clamp((scrollY - sectionTop(block)) / hold, 0, 1) : 1;
    const activeScene = reduced.matches
      ? scenes.filter(scene => !scene.hasAttribute('data-intro-persist')).reduce((closest, scene) => {
          const middle = (parseFloat(scene.dataset.start) + parseFloat(scene.dataset.end)) / 2;
          const distance = Math.abs(progress - middle);
          return !closest || distance < closest.distance ? { scene, distance } : closest;
        }, null)?.scene
      : null;

    scenes.forEach(scene => {
      const start = parseFloat(scene.dataset.start) || 0;
      const end = parseFloat(scene.dataset.end) || 1;
      const arrives = renderArrival(scene, progress, start, end);
      const opacity = reduced.matches
        ? Number(scene.hasAttribute('data-intro-persist') ? progress >= start && progress < end : scene === activeScene)
        : rangeOpacity(progress, start, end, arrives);
      const localProgress = clamp((progress - start) / Math.max(0.001, end - start), 0, 1);
      scene.style.setProperty('--intro-scene-opacity', opacity.toFixed(3));
      scene.style.setProperty('--intro-scene-shift', `${((0.5 - localProgress) * 20).toFixed(2)}vh`);
      scene.style.setProperty('--intro-scene-blur', `${((1 - opacity) * 14).toFixed(2)}px`);
      scene.style.pointerEvents = opacity >= 0.5 ? 'auto' : 'none';
    });

    mediaItems.forEach(media => {
      const start = parseFloat(media.dataset.start) || 0;
      const end = parseFloat(media.dataset.end) || 1;
      const arrives = renderArrival(media, progress, start, end);
      const opacity = reduced.matches
        ? Number(progress >= start && progress <= end)
        : rangeOpacity(progress, start, end, arrives) * 0.82;
      const localProgress = clamp((progress - start) / Math.max(0.001, end - start), 0, 1);
      media.style.setProperty('--intro-media-opacity', opacity.toFixed(3));
      media.style.setProperty('--intro-media-progress', localProgress.toFixed(4));
      media.style.setProperty('--intro-media-shift', `${((0.5 - localProgress) * 18).toFixed(2)}vh`);
      const blurRange = media.hasAttribute('data-intro-quote') ? 7 : 18;
      media.style.setProperty('--intro-media-blur', `${((1 - opacity) * blurRange).toFixed(2)}px`);
      if (media.hasAttribute('data-intro-quote')) {
        const drift = parseFloat(media.dataset.drift) || 0;
        media.style.setProperty('--intro-quote-drift', `${((0.5 - localProgress) * drift).toFixed(2)}vw`);
      }
    });
  }


  function renderOpeningTitle(openingBounds) {
    if (!openingTitle) return;
    const travel = -openingBounds.top;
    const progress = smoothstep(travel / Math.max(1, viewport * 0.65));
    const subtitleOpacity = smoothstep(travel / Math.max(1, viewport * 0.24));
    const scale = 1 - 0.32 * progress;
    const titleHeight = openingTitle.offsetHeight;
    const stageHeight = openingStage.offsetHeight;
    const compaction = titleHeight * (1 - scale);
    // The hidden subtitle leaves room for its eventual wrapping without lifting the initial title.
    const initialOffset = (stageHeight - titleHeight) * (1 - subtitleOpacity);
    const naturalTop = openingBounds.top + openingStage.offsetTop;
    // Keep the compact title near the top until the bottom of its section pushes it away.
    const dockedTop = Math.min(openingTitleInset, openingBounds.bottom - stageHeight + compaction);
    openingStage.style.setProperty('--project-title-lift', `${Math.max(initialOffset, dockedTop - naturalTop)}px`);
    openingStage.style.setProperty('--project-title-scale', scale);
    openingStage.style.setProperty('--project-title-compaction', `${compaction}px`);
    openingStage.style.setProperty('--project-subtitle-opacity', subtitleOpacity);
  }

  function render() {
    frame = 0;
    const bounds = blocks.map(block => (cinematicFor(block)?.track || block).getBoundingClientRect());
    if (overviewGrid) {
      const overviewTop = bounds[blocks.indexOf(overviewBlock)].top + overviewGrid.offsetTop;
      const progress = smoothstep((viewport - overviewTop) / Math.max(1, viewport * 0.25));
      renderOpeningTitle(bounds[0]);
      overviewGrid.style.setProperty('--project-overview-entry-progress', progress);
    }
    const readingLine = Math.min(viewport * 0.22, 160);
    let activeIndex = 0;
    bounds.forEach((rect, index) => { if (rect.top <= readingLine) activeIndex = index; });
    // A short last section may never reach the reading line at the document end.
    const maximum = Math.max(0, document.scrollingElement.scrollHeight - innerHeight);
    if (maximum > 0 && scrollY >= maximum - 2) activeIndex = blocks.length - 1;
    const activeBlock = blocks[activeIndex];
    const introActive = Boolean(cinematicFor(activeBlock));
    root.toggleAttribute('data-project-intro-active', introActive);

    const overlapsViewport = block => {
      const rect = bounds[blocks.indexOf(block)];
      return Boolean(rect && rect.top < viewport && rect.bottom > 0);
    };
    const relatedVisible = overlapsViewport(relatedBlock);
    root.toggleAttribute('data-project-related-active', relatedVisible);
    root.classList.toggle('overlay-always-clear', relatedVisible);
    cinematics.forEach(item => {
      const visible = overlapsViewport(item.block);
      item.block.inert = !visible;
      item.block.setAttribute('aria-hidden', String(!visible));
      renderCinematic(item);
      const top = sectionTop(item.block);
      if (innerHeight !== viewport || innerWidth !== measuredWidth || Math.abs(top - item.measuredTop) > 1) return;
      const local = scrollY - top;
      // Native scroll offsets can round a fractional track boundary by < 1px.
      item.pinnedProgress = local >= -1 && local <= item.hold + 1 && item.hold > 0
        ? clamp(local / item.hold, 0, 1) : null;
    });

    // Each section owns its background. Match overlay text to the surface
    // directly behind it when a white/black section boundary crosses the screen.
    const darkAt = y => {
      const index = bounds.findIndex(rect => rect.top <= y && rect.bottom > y);
      return index >= 0 && blocks[index].hasAttribute('data-project-dark');
    };
    root.style.setProperty('--document-background', '#fff');
    root.style.setProperty('--overlay-foreground', darkAt(readingLine) ? '#fff' : '#000');
    contrastTargets.forEach(target => {
      const rect = target.getBoundingClientRect();
      target.style.color = darkAt(rect.top + rect.height / 2) ? '#fff' : '#000';
    });
    // The phone bar has no fill, so its blur is tuned to the section behind it.
    const navRect = navLinks[0]?.getBoundingClientRect();
    root.toggleAttribute('data-project-nav-dark', Boolean(mobile.matches && navRect
      && darkAt(navRect.top + navRect.height / 2)));

    navLinks.forEach(link => {
      const current = link.dataset.projectNav === activeBlock.dataset.projectPart;
      link.toggleAttribute('aria-current', current);
      if (current) link.setAttribute('aria-current', 'location');
    });
    revealCurrentLink(introActive);
  }

  // The phone bar is wider than the screen on long projects. Center the current
  // link once per section change, leaving the reader's own swipes alone.
  function revealCurrentLink(introActive) {
    const link = mobile.matches && !introActive ? navLinks.find(item => item.hasAttribute('aria-current')) : null;
    if (link === revealedLink) return;
    revealedLink = link;
    const nav = link?.parentElement;
    if (!nav) return;
    const linkRect = link.getBoundingClientRect();
    const navRect = nav.getBoundingClientRect();
    nav.scrollTo({
      left: nav.scrollLeft + linkRect.left + linkRect.width / 2 - navRect.left - navRect.width / 2,
      behavior: reduced.matches ? 'auto' : 'smooth'
    });
  }

  function navigateTo(part, behavior = 'smooth') {
    const block = blocks.find(item => item.dataset.projectPart === part) || openingBlock;
    if (behavior === 'auto' || block === overviewBlock || reduced.matches) {
      cancelNavigation();
      scrollTo({ top: navigationTarget(block), behavior: 'auto' });
      render();
    } else animateNavigation(block);
  }

  function partFromHash(hash = location.hash) {
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch { return 'opening'; }
    return blocks.find(block => block.id === id)?.dataset.projectPart || 'opening';
  }

  navLinks.forEach(link => {
    link.addEventListener('click', event => {
      event.preventDefault();
      history.pushState(null, '', link.hash);
      navigateTo(link.dataset.projectNav);
    });
  });

  addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(render);
  }, { passive: true });
  if (!wheelScroll) addEventListener('wheel', cancelNavigation, { passive: true });
  ['touchstart', 'pointerdown', 'keydown', 'pagehide'].forEach(type => {
    addEventListener(type, () => cancelNavigation(), { passive: true });
  });
  addEventListener('resize', measure);
  function restoreNavigation() {
    // Plain document sections can use the browser's saved scroll position.
    if (overviewBlock && !cinematics.length) cancelNavigation();
    else navigateTo(partFromHash(), 'auto');
  }
  addEventListener('popstate', restoreNavigation);
  addEventListener('hashchange', restoreNavigation);
  addEventListener('pageshow', measure);
  reduced.addEventListener('change', () => { cancelNavigation(); render(); });
  mobile.addEventListener('change', render);
  const resizeObserver = new ResizeObserver(measure);
  resizeObserver.observe(stage);
  document.fonts?.ready.then(measure);
  measure();
  if (initialHash) {
    history.replaceState(null, '', initialUrl);
    navigateTo(partFromHash(initialHash), 'auto');
  }
})();
