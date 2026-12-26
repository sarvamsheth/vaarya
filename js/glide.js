// One scroll moves one scene, however hard the flick. Each scene then holds for a moment before the next scroll counts.
// Below the story the page scrolls normally. Phones use the browser's own snapping (see site.css).
const TRIP = 1350, HOLD = 450;

export function createGlide(scenes, rest, calm, onLeave) {
  let run = null, landed = -1e4, last = 0, began = 0, low = 0;
  const go = y => scrollTo({ top: y, behavior: 'instant' });
  const stops = () => [...scenes, rest].map((el, i) => {
    const r = el.getBoundingClientRect(), y = Math.round(r.top + scrollY);
    return { y, end: i < scenes.length ? Math.max(y, Math.round(y + r.height - innerHeight)) : Infinity };
  });
  const at = (s, y) => { let i = 0; while (i < s.length - 1 && y > s[i + 1].y - 3) i++; return i; };
  const ease = x => x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2;

  function play(to, up) {
    const s = stops();
    if (to < 0 || to >= s.length) return false;
    const from = scrollY, goal = up && to < scenes.length ? s[to].end : s[to].y, me = run = { to }, t0 = performance.now();
    onLeave(Math.min(to, scenes.length - 1));
    const ms = calm.matches ? 1 : TRIP * Math.max(.4, Math.min(1, Math.abs(goal - from) / innerHeight));
    requestAnimationFrame(function tick() {
      if (run !== me) return;
      const x = Math.min(1, (performance.now() - t0) / ms);
      go(from + (goal - from) * ease(x));
      if (x < 1) requestAnimationFrame(tick); else { run = null; landed = performance.now(); onLeave(null); }
    });
    return true;
  }
  // Returns true when the scroll was used up here, so the browser must not scroll as well.
  function push(d, amount = 0) {
    const s = stops(), y = scrollY, i = at(s, y);
    if (i === scenes.length) {
      if (d > 0 || y + amount > s[i].y) return false;
      if (y > s[i].y + 3) { go(s[i].y); landed = performance.now(); return true; }   // a fast scroll up stops at the top of this part first
      return play(i - 1, true);
    }
    if (d > 0 ? y < s[i].end - 3 : y > s[i].y + 3 && y <= s[i].end + 3) return false;   // short window: read the whole scene first
    return play(i + d, d < 0) || d < 0;
  }

  addEventListener('wheel', e => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
    const now = performance.now(), size = Math.abs(e.deltaY);
    // New after a pause, or when the coasting of the last swipe picks up again.
    const fresh = now - last > 140 || (now - began > 220 && size > low * 1.6 + 6);
    if (fresh) began = now;
    low = fresh || now - began < 220 ? size : Math.min(low, size);
    last = now;
    if (run || now - landed < HOLD || (!fresh && began < landed && now - landed < 1200)) { e.preventDefault(); return; }
    if (push(Math.sign(e.deltaY), e.deltaY * (e.deltaMode ? 30 : 1))) e.preventDefault();
  }, { passive: false });

  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, select, textarea')) return;
    const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.target.closest?.('a, button') ? 0 : e.shiftKey ? -1 : 1 }[e.key];
    if (!d) return;
    if (run || performance.now() - landed < HOLD || push(d, d * 60)) e.preventDefault();
  });

  // Dragging the scroll bar can stop between two scenes: settle on the nearest one.
  let timer = 0;
  if (!matchMedia('(hover: none)').matches) addEventListener('scroll', () => {
    clearTimeout(timer);
    if (run) return;
    timer = setTimeout(() => {
      const s = stops(), y = scrollY, i = at(s, y);
      if (run || i === scenes.length || y <= s[i].end + 3) return;
      const down = y - s[i].end > s[i + 1].y - y;
      play(down ? i + 1 : i, !down);
    }, 180);
  }, { passive: true });
}
