const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const smoothingTime = 55;
let frame = 0;
let target = 0;
let position = 0;
let previousTime = 0;
let lastScrollY = 0;

function stopScrolling() {
  window.cancelAnimationFrame(frame);
  frame = 0;
}

function advanceScroll(time) {
  // Yield to native scrolling and to the photo viewer's scroll lock.
  if (window.scrollY !== lastScrollY || root.classList.contains('photo-viewer-open')) {
    frame = 0;
    return;
  }

  const elapsed = Math.max(0, time - previousTime);
  position += (target - position) * (1 - Math.exp(-elapsed / smoothingTime));
  const finished = Math.abs(target - position) < 0.5;
  window.scrollTo({ top: finished ? target : position, behavior: 'instant' });
  lastScrollY = window.scrollY;
  previousTime = time;
  frame = finished ? 0 : window.requestAnimationFrame(advanceScroll);
}

function onWheel(event) {
  const { deltaMode, deltaX, deltaY } = event;
  if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey
    || Math.abs(deltaY) <= Math.abs(deltaX) || root.classList.contains('photo-viewer-open')) {
    stopScrolling();
    return;
  }

  if (!frame || window.scrollY !== lastScrollY) {
    stopScrolling();
    target = position = lastScrollY = window.scrollY;
    previousTime = performance.now();
  }

  let unit = 1;
  if (deltaMode === WheelEvent.DOM_DELTA_LINE) unit = parseFloat(getComputedStyle(document.body).lineHeight) || 16;
  if (deltaMode === WheelEvent.DOM_DELTA_PAGE) unit = root.clientHeight;
  const limit = root.scrollHeight - root.clientHeight;
  target = Math.min(limit, Math.max(0, target + deltaY * unit));
  if (!frame && target === position) return;

  event.preventDefault();
  if (!frame) frame = window.requestAnimationFrame(advanceScroll);
}

function updateWheelListener() {
  if (reducedMotion.matches) {
    window.removeEventListener('wheel', onWheel);
    stopScrolling();
  } else {
    window.addEventListener('wheel', onWheel, { passive: false });
  }
}

window.addEventListener('pointerdown', stopScrolling, { passive: true });
window.addEventListener('keydown', stopScrolling);
window.addEventListener('hashchange', stopScrolling);
reducedMotion.addEventListener('change', updateWheelListener);
updateWheelListener();
