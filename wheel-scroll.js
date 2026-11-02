(() => {
  'use strict';

  // Shared by the homepage and project timelines. Fine pixel input stays native;
  // line/page deltas and coarse wheel ticks get a short, interruptible glide.
  window.createWheelScroll = ({ isEnabled, onInput, onIdle }) => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let target = 0;
    let direction = 0;
    let lastWheelTime = -Infinity;
    let fineGesture = false;
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const cancel = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      direction = 0;
    };

    function nestedScroller(event) {
      for (const element of event.composedPath()) {
        if (element === document.body || element === document.documentElement) break;
        if (!(element instanceof Element)) continue;
        if (/^(auto|scroll)$/.test(getComputedStyle(element).overflowY)
          && element.scrollHeight > element.clientHeight + 1) return true;
      }
      return false;
    }

    addEventListener('wheel', event => {
      onInput();
      const delta = event.deltaY;
      // Browsers do not expose a device type. Use conservative input-shape
      // detection; a high-resolution mouse with fine deltas also stays native.
      const coarse = event.deltaMode !== 0 || (Number.isInteger(delta)
        && (Math.abs(delta) >= 50 || Math.abs(event.wheelDeltaY) === 120));
      const now = performance.now();
      if (now - lastWheelTime > 250) fineGesture = false;
      lastWheelTime = now;
      // Once a gesture shows fine input, keep its faster trackpad samples
      // native too, rather than switching modes halfway through a swipe.
      if (event.deltaMode === 0 && (!coarse || event.deltaX !== 0)) fineGesture = true;
      if (!isEnabled() || event.defaultPrevented || !event.cancelable
        || reduced.matches || event.ctrlKey || event.metaKey || event.shiftKey
        || !Number.isFinite(delta) || delta === 0 || event.deltaX !== 0
        || !coarse || fineGesture || nestedScroller(event)) {
        cancel();
        return;
      }

      const nextDirection = Math.sign(delta);
      if (!frame || nextDirection !== direction) target = scrollY;
      direction = nextDirection;
      const lineHeight = parseFloat(getComputedStyle(document.documentElement).lineHeight) || 20;
      const pixels = delta * (event.deltaMode === 1 ? lineHeight : event.deltaMode === 2 ? innerHeight : 1);
      const maxScroll = Math.max(0, document.scrollingElement.scrollHeight - innerHeight);
      target = clamp(target + pixels, 0, maxScroll);
      event.preventDefault();
      if (frame) cancelAnimationFrame(frame);
      const start = scrollY;
      const started = performance.now();
      const tick = now => {
        const progress = clamp((now - started) / 180, 0, 1);
        scrollTo({ top: start + (target - start) * (1 - Math.pow(1 - progress, 3)), behavior: 'auto' });
        if (progress < 1) frame = requestAnimationFrame(tick);
        else {
          frame = 0;
          onIdle();
        }
      };
      frame = requestAnimationFrame(tick);
    }, { passive: false });

    ['pointerdown', 'touchstart', 'keydown', 'resize', 'pagehide', 'blur'].forEach(type => {
      addEventListener(type, cancel, { passive: true });
    });
    reduced.addEventListener('change', cancel);
    return { cancel, get active() { return Boolean(frame); }, get direction() { return direction; } };
  };
})();
