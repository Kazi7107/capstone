/* Redline portfolio: small progressive enhancements. The page is complete without this file. */
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);

  /* Sticky header shadow + reading progress */
  const header = document.querySelector('.site-header');
  const bar = document.createElement('div');
  bar.className = 'rev-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.prepend(bar);
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = root.scrollHeight - innerHeight;
      bar.style.setProperty('--read', max > 0 ? Math.min(1, scrollY / max) : 0);
      if (header) header.classList.toggle('is-stuck', scrollY > 8);
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Reveal: bars fill and step badges light as they enter the viewport */
  const revealables = document.querySelectorAll('[data-reveal], .step');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    revealables.forEach((el) => io.observe(el));
  } else {
    revealables.forEach((el) => el.classList.add('is-in'));
  }

  /* TOC scroll-spy */
  const tocLinks = [...document.querySelectorAll('.toc a[href^="#"]')];
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const byId = new Map(tocLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const visible = new Set();
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
      const first = [...byId.keys()].find((id) => visible.has(id));
      if (first) tocLinks.forEach((a) => {
        const on = a === byId.get(first);
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
    }, { rootMargin: '-20% 0px -55% 0px' });
    byId.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  }

  /* Count-up for numbers marked data-count (runs when visible) */
  const counters = document.querySelectorAll('[data-count]');
  const runCount = (el) => {
    const to = Number(el.dataset.count), prefix = el.dataset.prefix || '', t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = prefix + money(to * easeOut(k));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (counters.length && 'IntersectionObserver' in window && !reduce) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach((el) => cio.observe(el));
  }

  /* Hero gauge: the needle revs from $0 past the sticker price into the redline */
  const gauge = document.querySelector('[data-gauge]');
  if (gauge && !reduce) {
    const value = gauge.querySelector('.gauge-value');
    const total = Number(gauge.dataset.total);
    const sticker = Number(gauge.dataset.sticker);
    const stopAt = (sticker / total) * 100;
    const phases = [
      { from: 0, to: stopAt, dur: 1100, delay: 450 },
      { from: stopAt, to: 100, dur: 1300, delay: 550 },
    ];
    const set = (p) => {
      gauge.style.setProperty('--p', p.toFixed(2));
      value.textContent = money((p / 100) * total);
      gauge.classList.toggle('is-red', p >= 80);
    };
    set(0);
    let i = 0;
    const run = () => {
      const ph = phases[i];
      setTimeout(() => {
        const t0 = performance.now();
        const step = (t) => {
          const k = Math.min(1, (t - t0) / ph.dur);
          set(ph.from + (ph.to - ph.from) * easeOut(k));
          if (k < 1) requestAnimationFrame(step);
          else if (++i < phases.length) run();
          else value.textContent = money(total);
        };
        requestAnimationFrame(step);
      }, ph.delay);
    };
    run();
  }

  /* Live estimate in the app mockup: drag miles per year, the estimate recalculates */
  const calc = document.querySelector('[data-calc]');
  if (calc) {
    const slider = calc.querySelector('input[type="range"]');
    const base = { dep: 8500, fuel: 7850, ins: 7400, mnt: 2900, rep: 1200, tax: 3650 };
    const sticker = 19800;
    const model = (m) => {
      const r = m / 12000;
      return {
        dep: base.dep * (0.8 + 0.2 * r),
        fuel: base.fuel * r,
        ins: base.ins,
        mnt: base.mnt * (0.5 + 0.5 * r),
        rep: base.rep * (0.4 + 0.6 * r),
        tax: base.tax,
      };
    };
    const round50 = (n) => Math.round(n / 50) * 50;
    const out = (k) => calc.querySelectorAll(`[data-out="${k}"]`);
    const write = (k, text) => out(k).forEach((el) => { if (el.textContent !== text) { el.textContent = text; } });
    let last = null;
    const update = () => {
      const m = Number(slider.value);
      const pct = ((m - slider.min) / (slider.max - slider.min)) * 100;
      slider.style.setProperty('--v', pct + '%');
      const lines = model(m);
      Object.keys(lines).forEach((k) => (lines[k] = round50(lines[k])));
      const total = Object.values(lines).reduce((a, b) => a + b, 0);
      write('miles', m.toLocaleString('en-US'));
      write('total', money(total));
      write('month', money(total / 60));
      write('year', money(total / 5));
      write('story', Math.round((sticker / total) * 100) + '%');
      Object.entries(lines).forEach(([k, v]) => {
        write(k + '-5', money(v));
        write(k + '-y', money(v / 5));
        const seg = calc.querySelector(`.seg.${k}`);
        if (seg) {
          const share = (v / total) * 100;
          seg.style.setProperty('--w', share.toFixed(1));
          const label = seg.querySelector('.pct');
          if (label) label.textContent = Math.round(share) + '%';
          const name = seg.dataset.name;
          seg.dataset.tip = `${name} · ${money(v)} · ${Math.round(share)}%`;
          seg.setAttribute('aria-label', `${name}, ${money(v)}, ${Math.round(share)} percent`);
        }
      });
      const url = calc.querySelector('[data-out="url"]');
      if (url) url.textContent = `redline-wa.vercel.app/car/2019-honda-civic-ex?zip=98105&miles=${m}`;
      if (last !== null && last !== total) {
        out('total').forEach((el) => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); });
      }
      last = total;
    };
    slider.addEventListener('input', update);
    update();
  }
})();
