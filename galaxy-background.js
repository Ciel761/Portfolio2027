(() => {
  'use strict';

  const root = document.documentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const surfaceSettings = [
    {
      selector: '[data-galaxy-background]',
      lineWidth: 1,
      layers: [
        { density: 50, parallax: 0.2, opacity: 0.8 },
        { density: 100, parallax: 0.35, opacity: 0.6 },
        { density: 500, parallax: 0.015, opacity: 0.3 }
      ]
    },
    {
      selector: '[data-galaxy-foreground]',
      lineWidth: 3,
      layers: [
        { density: 10, parallax: 0.8, opacity: 1 }
      ]
    }
  ];

  const surfaces = surfaceSettings.flatMap(surfaceSetting => {
    const canvas = document.querySelector(surfaceSetting.selector);
    const context = canvas?.getContext('2d');
    return canvas && context ? [{
      canvas,
      context,
      lineWidth: surfaceSetting.lineWidth,
      settings: surfaceSetting.layers,
      layers: []
    }] : [];
  });
  if (!surfaces.length) return;

  let width = 0;
  let height = 0;
  let frame = 0;
  let lastScroll = scrollY;
  let lastScrollTime = 0;

  // Advance in 60Hz steps of elapsed time, so the motion keeps its speed when
  // the display runs at 30Hz (Low Power Mode) or 120Hz.
  const stepDuration = 1000 / 60;
  let lastFrame = 0;
  let pendingTime = 0;
  function elapsedSteps(now) {
    pendingTime += lastFrame ? Math.min(100, Math.max(0, now - lastFrame)) : stepDuration;
    lastFrame = now;
    const steps = Math.round(pendingTime / stepDuration);
    pendingTime -= steps * stepDuration;
    return steps;
  }
  function resetClock() {
    lastFrame = 0;
    pendingTime = 0;
  }

  function randomLine() {
    return {
      x: Math.random(),
      y: Math.random(),
      length: 1 + Math.random() * 4,
      opacity: 0.55 + Math.random() * 0.45
    };
  }

  function createLayers() {
    const areaScale = Math.max(0.65, Math.min(2, width * height / 1_300_000));
    surfaces.forEach(surface => {
      surface.layers = surface.settings.map(settings => ({
        ...settings,
        stretch: 0,
        targetStretch: 0,
        lines: Array.from({ length: Math.round(settings.density * areaScale) }, randomLine)
      }));
    });
  }

  function resize() {
    const pixelRatio = Math.min(devicePixelRatio || 1, 2);
    width = innerWidth;
    height = innerHeight;
    surfaces.forEach(({ canvas, context }) => {
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    });
    createLayers();
    requestDraw();
  }

  function wrappedY(value, range) {
    return ((value % range) + range) % range;
  }

  function draw(now) {
    frame = 0;
    const steps = elapsedSteps(now);
    const foreground = getComputedStyle(root).getPropertyValue('--overlay-foreground').trim() || '#000';
    let animationActive = false;

    surfaces.forEach(({ context, lineWidth, layers }) => {
      context.clearRect(0, 0, width, height);
      context.strokeStyle = foreground;
      context.lineWidth = lineWidth;

      layers.forEach(layer => {
        for (let step = 0; step < steps; step++) {
          layer.stretch += (layer.targetStretch - layer.stretch) * 0.18;
          layer.targetStretch *= 0.86;
        }
        const parallaxOffset = reducedMotion.matches ? 0 : scrollY * layer.parallax;

        layer.lines.forEach(line => {
          const x = line.x * width;
          const y = wrappedY(line.y * height - parallaxOffset, height + 12) - 6;
          const directionalStretch = reducedMotion.matches ? 0 : layer.stretch;
          const lineTop = y - line.length / 2 + Math.min(0, directionalStretch);
          const lineBottom = y + line.length / 2 + Math.max(0, directionalStretch);
          context.globalAlpha = layer.opacity * line.opacity;
          context.beginPath();
          context.moveTo(x, lineTop);
          context.lineTo(x, lineBottom);
          context.stroke();
        });

        if (Math.abs(layer.targetStretch) > 0.05 || Math.abs(layer.targetStretch - layer.stretch) > 0.05) {
          animationActive = true;
        }
      });
      context.globalAlpha = 1;
    });

    if (animationActive) frame = requestAnimationFrame(draw);
    else resetClock();
  }

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function handleScroll() {
    // Scroll events arrive once per frame. Scale longer frames back to 60Hz so
    // the streaks keep their length; a gap over 100ms starts a new gesture.
    const now = performance.now();
    const elapsed = now - lastScrollTime;
    const frames = elapsed < 100 ? Math.max(1, elapsed / stepDuration) : 1;
    const scrollDisplacement = (scrollY - lastScroll) / frames;
    lastScroll = scrollY;
    lastScrollTime = now;

    surfaces.forEach(surface => {
      surface.layers.forEach(layer => {
        const lineDisplacement = scrollDisplacement * layer.parallax;
        const directionalStretch = Math.max(-220, Math.min(220, lineDisplacement * 16));
        if (Math.sign(directionalStretch) !== Math.sign(layer.targetStretch)
            || Math.abs(directionalStretch) > Math.abs(layer.targetStretch)) {
          layer.targetStretch = directionalStretch;
        }
      });
    });
    requestDraw();
  }

  addEventListener('scroll', handleScroll, { passive: true });
  addEventListener('resize', resize);
  reducedMotion.addEventListener('change', requestDraw);
  resize();
})();
