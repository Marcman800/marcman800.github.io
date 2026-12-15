// Home page scroll: one rAF loop, Lenis smoothing, the mandala dive, reveals and the Cape Town clock.
(() => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const range = (v, a, b) => clamp((v - a) / (b - a));
  const smooth = (t) => t * t * (3 - 2 * t);
  const easeOut = (t) => 1 - (1 - t) ** 3;

  // Beats, as windows of stage progress:
  // 0.02–0.14  the headline block lifts away
  // 0.00–0.80  the mandala turns 120°
  // 0.04–0.70  the camera dives into the eye (scale 1 → 34) and glides it to centre
  // 0.22–0.42  the work fades up inside the pupil
  // 0.74–0.88  the caption card lands; it holds to the end
  const BEATS = { copy: [0.02, 0.14], turn: [0, 0.8], dive: [0.04, 0.7], work: [0.22, 0.42], cap: [0.74, 0.88] };
  const PUPIL = 0.052; // pupil radius as a share of the mark's width, measured from the artwork
  const ORIGIN = [0.503, 0.494]; // pupil centre within the mark
  const MAX_SCALE = 34;

  const stage = document.querySelector('.dive');
  const mark = stage?.querySelector('.dive-mark');
  const eye = stage?.querySelector('.dive-eye');
  const eyeImg = eye?.querySelector('img');
  const copy = stage?.querySelector('.dive-copy');
  const hint = stage?.querySelector('.dive-hint');
  const cap = stage?.querySelector('.dive-cap');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lenis = !reduced && window.Lenis ? new window.Lenis({ autoRaf: false, lerp: 0.09, wheelMultiplier: 0.9, anchors: true }) : null;

  let last = -1;
  let lastW = 0;
  function render() {
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const vw = innerWidth;
    const vh = innerHeight;
    if (rect.bottom < 0 || rect.top > vh) return;
    const p = clamp(-rect.top / Math.max(1, rect.height - vh));
    if (Math.abs(p - last) < 0.00005 && vw === lastW) return;
    last = p;
    lastW = vw;

    const wide = vw / vh > 1.1;
    const size = wide ? Math.min(vh * 0.82, vw * 0.5) : Math.min(vw * 0.88, vh * 0.5);
    const cx0 = wide ? vw - vw * 0.06 - size / 2 : vw / 2;
    const cy0 = wide ? vh / 2 : vh * 0.15 + size / 2;

    const d = smooth(range(p, ...BEATS.dive));
    const s = Math.exp(lerp(0, Math.log(MAX_SCALE), d));
    const glide = easeOut(range(p, BEATS.dive[0], BEATS.dive[0] + 0.3));
    const cx = lerp(cx0, vw / 2, glide);
    const cy = lerp(cy0, vh / 2, glide);
    const rot = 120 * range(p, ...BEATS.turn);

    mark.style.width = `${size}px`;
    mark.style.transform = `translate3d(${cx - size * ORIGIN[0]}px, ${cy - size * ORIGIN[1]}px, 0) rotate(${rot}deg) scale(${s})`;

    const r = PUPIL * size * s;
    const w = range(p, ...BEATS.work);
    eye.style.clipPath = `circle(${r.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
    eye.style.opacity = String(w);
    eyeImg.style.transform = `scale(${lerp(1.35, 1, d)})`;

    const out = range(p, ...BEATS.copy);
    copy.style.opacity = String(1 - out);
    copy.style.transform = `translate3d(0, ${-out * 8}vh, 0)`;
    copy.style.visibility = out >= 1 ? 'hidden' : '';
    if (hint) hint.style.opacity = String(1 - out);

    const c = easeOut(range(p, ...BEATS.cap));
    cap.style.opacity = String(c);
    cap.style.transform = `translate3d(0, ${(1 - c) * 6}vh, 0)`;
    cap.classList.toggle('is-on', c > 0.5);
  }

  const loop = (time) => {
    lenis?.raf(time);
    render();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  addEventListener('resize', () => { last = -1; });

  // Reveals: shown once, never replayed.
  const targets = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -10% 0px' });
    targets.forEach((el) => io.observe(el));
  } else targets.forEach((el) => el.classList.add('is-in'));

  // Local time in Cape Town, for the kicker.
  const clock = document.querySelector('[data-clock]');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('en-ZA', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Johannesburg' });
    const tick = () => { clock.textContent = fmt.format(new Date()); };
    tick();
    setInterval(tick, 30000);
  }
})();
