(() => {
  'use strict';
  const projects = window.PORTFOLIO_PROJECTS;
  if (!Array.isArray(projects)) return;

  // Resolve from the script, so root hosting, subdirectory hosting and local
  // file previews all match the same project paths.
  const siteRoot = new URL('.', document.currentScript.src);
  const pageKey = url => url.origin + url.pathname;
  const hidden = new Set(projects.filter(project => project.visible === false)
    .map(project => pageKey(new URL(project.path, siteRoot))));
  const hiddenHomeSections = new Set(Object.entries(window.PORTFOLIO_HOME_SECTIONS || {})
    .filter(([, visible]) => visible === false).map(([id]) => id));
  if (!hidden.size && !hiddenHomeSections.size) return;

  if (hidden.has(pageKey(new URL(location.href)))) {
    document.body.replaceChildren();
    location.replace(new URL('index.html#home', siteRoot).href);
    return;
  }

  // Run before carousel/timeline setup so removed cards create no empty
  // slots, indicators or keyboard stops.
  document.querySelectorAll('a[href]').forEach(link => {
    let destination;
    try { destination = new URL(link.getAttribute('href'), document.baseURI); } catch { return; }
    if (!hidden.has(pageKey(destination))) return;
    const entry = link.closest('.theme-project-item, .related-card-item, .card-item');
    if (entry && !link.hasAttribute('data-optional-project-link')) entry.remove();
    else link.replaceWith(document.createTextNode(link.textContent));
  });

  document.querySelectorAll('[data-theme-group]').forEach(group => {
    if (!group.querySelector('.theme-project-item')) group.remove();
  });

  const removeSection = section => {
    const ids = new Set([section.id, ...[...section.querySelectorAll('[id]')].map(element => element.id)]);
    document.querySelectorAll('.overlay-nav a[href^="#"]').forEach(link => {
      let id;
      try { id = decodeURIComponent(link.hash.slice(1)); } catch { return; }
      if (ids.has(id)) link.remove();
    });
    section.remove();
  };

  document.querySelectorAll('.layout-block').forEach(section => {
    if (hiddenHomeSections.has(section.getAttribute('aria-labelledby') || section.id)) removeSection(section);
    else if (section.querySelector('.card-track') && !section.querySelector('.card-item')) removeSection(section);
    else if (section.hasAttribute('data-featured-themes') && !section.querySelector('[data-theme-group]')) removeSection(section);
  });
  document.querySelectorAll('[data-project-related]').forEach(section => {
    if (!section.querySelector('.related-card-item')) removeSection(section);
  });
})();
