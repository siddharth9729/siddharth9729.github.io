/* ==========================================================================
   Siddharth Singh — portfolio interactions
   Hand-written vanilla JS. Data lives in assets/data.js (generated from the
   project CSVs). No libraries, no tracking, no build step.
   ========================================================================== */

(function () {
  'use strict';

  const data = window.PORTFOLIO_DATA;
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const cssVar = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  const fmtInt = (n) => Number(n).toLocaleString('en-US');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ------------------------------------------------------------------------
     Theme
     ------------------------------------------------------------------------ */

  const themeToggle = $('#theme-toggle');

  function syncThemeLabel() {
    if (!themeToggle) return;
    const dark = root.getAttribute('data-theme') === 'dark';
    themeToggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }

  function setTheme(theme) {
    root.setAttribute('data-theme', theme);
    try { localStorage.setItem('ss-theme', theme); } catch (e) {}
    syncThemeLabel();
    redrawCanvases();
  }

  if (themeToggle) {
    syncThemeLabel();
    themeToggle.addEventListener('click', () => {
      setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
  }

  /* ------------------------------------------------------------------------
     Header, scroll progress, mobile nav, active section
     ------------------------------------------------------------------------ */

  const header = $('#site-header');
  const progressBar = $('#scroll-progress');
  const navLinks = $$('#site-nav a');
  const spySections = ['work', 'toolbox', 'background', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  let scrollTicking = false;

  function updateActiveNav() {
    if (!navLinks.length) return;
    const y = window.scrollY || window.pageYOffset;
    const marker = y + window.innerHeight * 0.42;
    let currentId = '';
    spySections.forEach((sec) => {
      const top = sec.getBoundingClientRect().top + y;
      if (top <= marker) currentId = sec.id;
    });
    if (window.innerHeight + y >= document.documentElement.scrollHeight - 4) {
      currentId = 'contact';
    }
    navLinks.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + currentId));
  }

  function onScrollFrame() {
    const y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-scrolled', y > 14);
    if (progressBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1) : 0})`;
    }
    updateActiveNav();
    scrollTicking = false;
  }

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(onScrollFrame);
    }
  }, { passive: true });
  onScrollFrame();

  const navToggle = $('#nav-toggle');
  const siteNav = $('#site-nav');

  function closeNav() {
    if (!siteNav || !navToggle) return;
    siteNav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
  }

  if (navToggle && siteNav) {
    navToggle.addEventListener('click', () => {
      const open = siteNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    $$('a', siteNav).forEach((a) => a.addEventListener('click', closeNav));
    document.addEventListener('click', (e) => {
      if (!siteNav.classList.contains('is-open')) return;
      if (!e.target.closest('#site-nav') && !e.target.closest('#nav-toggle')) closeNav();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeNav();
    });
  }

  /* ------------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------------ */

  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ------------------------------------------------------------------------
     Hero counters
     ------------------------------------------------------------------------ */

  function runCounters() {
    if (reduceMotion) return;
    $$('[data-count]').forEach((el) => {
      const target = Number(el.dataset.count);
      if (!Number.isFinite(target)) return;
      const duration = 1400;
      const start = performance.now();
      const prefix = target >= 1000 ? '' : '';
      function frame(now) {
        const p = clamp((now - start) / duration, 0, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = prefix + fmtInt(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  const heroStats = $('.hero-stats');
  if (heroStats) {
    if ('IntersectionObserver' in window) {
      const counterObserver = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          runCounters();
          counterObserver.disconnect();
        }
      }, { threshold: 0.25 });
      counterObserver.observe(heroStats);
    } else {
      runCounters();
    }
  }

  /* ------------------------------------------------------------------------
     Hero dot field (real lead vs infant mortality points)
     ------------------------------------------------------------------------ */

  const heroCanvas = $('#hero-canvas');
  const heroSection = $('.hero');

  function drawHero() {
    if (!heroCanvas || !data || !data.water) return;
    if (window.matchMedia('(max-width: 860px)').matches) return;
    const rect = heroCanvas.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w < 10 || h < 10) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (heroCanvas.width !== Math.round(w * dpr) || heroCanvas.height !== Math.round(h * dpr)) {
      heroCanvas.width = Math.round(w * dpr);
      heroCanvas.height = Math.round(h * dpr);
    }
    const ctx = heroCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const water = data.water;
    const xVals = water.vars[0].values;
    const yVals = water.y;
    const ink = cssVar('--ink');
    const accent = cssVar('--accent');
    const pad = { l: 30, r: 24, t: 70, b: 60 };
    const plotW = w - pad.l - pad.r;
    const plotH = h - pad.t - pad.b;
    const xMax = 20;

    // base layer: ink dots
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    for (let i = 0; i < water.n; i++) {
      const x = pad.l + (xVals[i] / xMax) * plotW;
      const y = pad.t + (1 - yVals[i] / 100) * plotH;
      const r = 1.0 + ((i * 37) % 9) / 9 * 1.15;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.fill();

    // accent subset
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    for (let i = 0; i < water.n; i += 9) {
      const x = pad.l + (xVals[i] / xMax) * plotW;
      const y = pad.t + (1 - yVals[i] / 100) * plotH;
      const r = 1.2 + ((i * 13) % 7) / 7 * 1.3;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (heroSection && heroCanvas && !reduceMotion) {
    let raf = null;
    let tx = 0, ty = 0;
    heroSection.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = heroSection.getBoundingClientRect();
      tx = clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5);
      ty = clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5);
      if (!raf) {
        raf = requestAnimationFrame(() => {
          heroCanvas.style.transform = `translate3d(${(-tx * 22).toFixed(2)}px, ${(-ty * 16).toFixed(2)}px, 0)`;
          raf = null;
        });
      }
    });
    heroSection.addEventListener('pointerleave', () => {
      heroCanvas.style.transform = 'translate3d(0, 0, 0)';
    });
  }

  /* ------------------------------------------------------------------------
     Scatter explorer — water dataset
     ------------------------------------------------------------------------ */

  const scatterCanvas = $('#scatter-canvas');
  const scatterBox = scatterCanvas ? scatterCanvas.parentElement : null;
  const scatterTooltip = $('#chart-tooltip');
  const rValueEl = $('#r-value');
  const rNoteEl = $('#r-note');
  const xLabelEl = $('#x-label');
  const varButtons = $$('.var-btn');
  const corrGrid = $('#corr-grid');

  let scatterState = null;

  function niceMax(v) {
    if (!(v > 0)) return 1;
    const exp = Math.floor(Math.log10(v));
    const base = v / Math.pow(10, exp);
    const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    let pick = 10;
    for (let i = 0; i < steps.length; i++) {
      if (base <= steps[i] + 1e-9) { pick = steps[i]; break; }
    }
    return pick * Math.pow(10, exp);
  }

  function pearson(a, b) {
    const n = Math.min(a.length, b.length);
    let ma = 0, mb = 0;
    for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; }
    ma /= n; mb /= n;
    let num = 0, da = 0, db = 0;
    for (let i = 0; i < n; i++) {
      const x = a[i] - ma;
      const y = b[i] - mb;
      num += x * y;
      da += x * x;
      db += y * y;
    }
    return num / Math.sqrt(da * db || 1);
  }

  function formatR(r) {
    return (r >= 0 ? '+' : '−') + Math.abs(r).toFixed(3);
  }

  function noteFor(r, label) {
    const abs = Math.abs(r);
    const pct = r * r * 100;
    const strength = abs < 0.1 ? 'Effectively no linear relationship' : abs < 0.3 ? 'A weak linear relationship' : 'A clear linear relationship';
    const explained = pct < 0.05 ? 'less than 0.1%' : `about ${pct.toFixed(1)}%`;
    return `${strength} — r² means ${explained} of the variation in infant mortality is explained by ${label.toLowerCase()}.`;
  }

  function fmtPointValue(def, v) {
    if (def.key === 'gdp') return fmtInt(Math.round(v)) + ' USD';
    if (def.key === 'healthcare') return v.toFixed(1) + ' / 100';
    if (def.key === 'cleanwater' || def.key === 'sanitation') return v.toFixed(1) + '%';
    if (def.key === 'nitrate') return v.toFixed(1) + ' mg/L';
    return v.toFixed(1) + ' ' + def.unit;
  }

  function tickText(v, max) {
    if (v === 0) return '0';
    if (max >= 10000) return (v / 1000) + 'k';
    if (Number.isInteger(v)) return fmtInt(v);
    return Number(v.toFixed(1)).toString();
  }

  function initScatter() {
    if (!scatterCanvas || !data || !data.water) return;
    const water = data.water;
    const yVals = water.y;
    const n = water.n;
    const varsByKey = {};
    water.vars.forEach((v) => { varsByKey[v.key] = v; });

    function normFor(def) {
      let max = 0;
      for (let i = 0; i < def.values.length; i++) if (def.values[i] > max) max = def.values[i];
      const xMax = niceMax(max);
      const norm = new Float32Array(def.values.length);
      for (let i = 0; i < def.values.length; i++) norm[i] = def.values[i] / xMax;
      return { norm, xMax };
    }

    const first = varsByKey.lead || water.vars[0];
    const firstN = normFor(first);

    scatterState = {
      varsByKey,
      fullList: null,
      activeKey: first.key,
      activeVar: first,
      currentNorm: firstN.norm,
      targetNorm: firstN.norm,
      xMax: firstN.xMax,
      animating: false,
      hover: -1,
      screenX: new Float32Array(n),
      screenY: new Float32Array(n),
      layout: null
    };

    const state = scatterState;

    function readColors() {
      return {
        ink: cssVar('--ink'),
        accent: cssVar('--accent'),
        muted: cssVar('--muted'),
        line: cssVar('--line-strong'),
        grid: cssVar('--chart-grid')
      };
    }

    function computeLayout() {
      const rect = scatterCanvas.getBoundingClientRect();
      const W = Math.max(1, Math.round(rect.width));
      const H = Math.max(1, Math.round(rect.height));
      const m = { l: W < 420 ? 40 : 46, r: 14, t: 12, b: 28 };
      return { W, H, m, plotW: W - m.l - m.r, plotH: H - m.t - m.b };
    }

    function draw(norm) {
      const L = computeLayout();
      state.layout = L;
      const { W, H, m, plotW, plotH } = L;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (scatterCanvas.width !== Math.round(W * dpr) || scatterCanvas.height !== Math.round(H * dpr)) {
        scatterCanvas.width = Math.round(W * dpr);
        scatterCanvas.height = Math.round(H * dpr);
      }
      const ctx = scatterCanvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const c = readColors();
      const xMax = state.xMax;
      const yMax = 100;

      ctx.font = '10px "IBM Plex Mono", ui-monospace, monospace';
      ctx.lineWidth = 1;

      // Horizontal grid + y ticks
      const yTicks = [0, 25, 50, 75, 100];
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'right';
      yTicks.forEach((val) => {
        const y = Math.round(m.t + plotH * (1 - val / yMax)) + 0.5;
        ctx.strokeStyle = c.grid;
        ctx.beginPath();
        ctx.moveTo(m.l, y);
        ctx.lineTo(W - m.r, y);
        ctx.stroke();
        ctx.fillStyle = c.muted;
        ctx.fillText(String(val), m.l - 8, y);
      });

      // Vertical grid + x ticks
      const xTickCount = 4;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let i = 0; i <= xTickCount; i++) {
        const val = (xMax / xTickCount) * i;
        const x = Math.round(m.l + plotW * (val / xMax)) + 0.5;
        ctx.strokeStyle = c.grid;
        ctx.beginPath();
        ctx.moveTo(x, m.t);
        ctx.lineTo(x, H - m.b);
        ctx.stroke();
        ctx.fillStyle = c.muted;
        ctx.fillText(tickText(val, xMax), clamp(x, m.l + 14, W - m.r - 14), H - m.b + 8);
      }

      // Axis lines
      ctx.strokeStyle = c.line;
      ctx.beginPath();
      ctx.moveTo(m.l + 0.5, m.t);
      ctx.lineTo(m.l + 0.5, H - m.b + 0.5);
      ctx.lineTo(W - m.r, H - m.b + 0.5);
      ctx.stroke();

      // Points
      const radius = W < 420 ? 2.0 : 2.35;
      ctx.fillStyle = c.accent;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = m.l + norm[i] * plotW;
        const y = m.t + (1 - yVals[i] / yMax) * plotH;
        state.screenX[i] = x;
        state.screenY[i] = y;
        ctx.moveTo(x + radius, y);
        ctx.arc(x, y, radius, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.globalAlpha = 1;

      // Hovered point
      if (state.hover >= 0 && state.hover < n) {
        const hx = state.screenX[state.hover];
        const hy = state.screenY[state.hover];
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(hx, hy, radius + 4.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = c.ink;
        ctx.beginPath();
        ctx.arc(hx, hy, radius + 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawCurrent() {
      if (!scatterState) return;
      draw(scatterState.currentNorm);
    }

    function selectVar(key) {
      if (!varsByKey[key] || key === state.activeKey) return;
      state.activeKey = key;
      state.activeVar = varsByKey[key];
      state.hover = -1;
      if (scatterTooltip) scatterTooltip.classList.remove('is-visible');

      varButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.var === key));

      const def = state.activeVar;
      if (xLabelEl) xLabelEl.innerHTML = `${def.label} <span>${def.unit}</span>`;
      const r = pearson(def.values, yVals);
      if (rValueEl) rValueEl.textContent = formatR(r);
      if (rNoteEl) rNoteEl.textContent = noteFor(r, def.label);

      const nxt = normFor(def);
      const prev = state.currentNorm;

      if (reduceMotion) {
        state.currentNorm = nxt.norm;
        state.targetNorm = nxt.norm;
        state.xMax = nxt.xMax;
        draw(state.currentNorm);
        return;
      }

      state.targetNorm = nxt.norm;
      state.xMax = nxt.xMax;
      state.animating = true;
      const start = performance.now();
      const duration = 520;
      const tmp = new Float32Array(n);

      function frame(now) {
        const p = clamp((now - start) / duration, 0, 1);
        const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        for (let i = 0; i < n; i++) tmp[i] = lerp(prev[i], nxt.norm[i], e);
        state.currentNorm = tmp;
        draw(tmp);
        if (p < 1) {
          requestAnimationFrame(frame);
        } else {
          state.animating = false;
          state.currentNorm = nxt.norm;
        }
      }
      requestAnimationFrame(frame);
    }

    varButtons.forEach((btn) => {
      btn.addEventListener('click', () => selectVar(btn.dataset.var));
    });

    // Tooltip / hover
    if (scatterTooltip) {
      const showTooltip = (i) => {
        if (!state.layout) return;
        const water = data.water;
        const def = state.activeVar;
        const country = water.countries[water.countryIdx[i]];
        const region = water.regions[water.regionIdx[i]];
        const year = water.years[water.yearIdx[i]];
        scatterTooltip.innerHTML =
          `<span class="tt-loc">${country} · ${region} · ${year}</span>` +
          `<span>${def.label}: ${fmtPointValue(def, def.values[i])}</span><br>` +
          `<span>Infant mortality: ${yVals[i].toFixed(1)} per 1,000</span>`;
        scatterTooltip.style.left = state.screenX[i] + 'px';
        scatterTooltip.style.top = state.screenY[i] + 'px';
        scatterTooltip.classList.add('is-visible');
      };

      scatterCanvas.addEventListener('mousemove', (e) => {
        if (state.animating) return;
        const rect = scatterCanvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        let best = -1;
        let bestD = 18 * 18;
        for (let i = 0; i < n; i++) {
          const dx = state.screenX[i] - mx;
          const dy = state.screenY[i] - my;
          const d = dx * dx + dy * dy;
          if (d < bestD) { bestD = d; best = i; }
        }
        if (best !== state.hover) {
          state.hover = best;
          draw(state.currentNorm);
        }
        if (best >= 0) {
          showTooltip(best);
          scatterCanvas.style.cursor = 'pointer';
        } else {
          scatterTooltip.classList.remove('is-visible');
          scatterCanvas.style.cursor = 'crosshair';
        }
      });

      scatterCanvas.addEventListener('mouseleave', () => {
        scatterTooltip.classList.remove('is-visible');
        if (state.hover !== -1) {
          state.hover = -1;
          draw(state.currentNorm);
        }
      });
    }

    // Sync initial readout with computed values
    const initialR = pearson(state.activeVar.values, yVals);
    if (rValueEl) rValueEl.textContent = formatR(initialR);
    if (rNoteEl) rNoteEl.textContent = noteFor(initialR, state.activeVar.label);
    if (xLabelEl) xLabelEl.innerHTML = `${state.activeVar.label} <span>${state.activeVar.unit}</span>`;

    // Correlation ranking list
    if (corrGrid && water.allCorr) {
      const list = water.allCorr.slice().sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
      const maxAbs = Math.max.apply(null, list.map((d) => Math.abs(d.r))) || 1;
      corrGrid.innerHTML = list.map((item) => {
        const w = Math.max(1.5, (Math.abs(item.r) / maxAbs) * 100);
        const lead = /lead/i.test(item.label);
        const sign = item.r >= 0 ? '+' : '−';
        return `<div class="corr-row${lead ? ' is-lead' : ''}" title="${item.label}: r = ${sign}${Math.abs(item.r).toFixed(3)}">
          <span class="corr-name">${item.label}</span>
          <span class="corr-track"><i style="width:${w.toFixed(1)}%"></i></span>
          <span class="corr-val">${sign}${Math.abs(item.r).toFixed(3)}</span>
        </div>`;
      }).join('');
    }

    // Draw once layout is settled (fonts included)
    draw(state.currentNorm);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => draw(state.currentNorm)).catch(() => {});
    }

    state.drawCurrent = drawCurrent;
  }

  /* ------------------------------------------------------------------------
     Mini projects — Netflix stacked bars
     ------------------------------------------------------------------------ */

  let netflixBuilt = false;

  function buildNetflix() {
    const el = $('#netflix-chart');
    if (!el || !data || !data.netflix || netflixBuilt) return;
    const d = data.netflix;
    const max = 1200;

    const axis = document.createElement('div');
    axis.className = 'nv-axis';
    [1200, 800, 400, 0].forEach((v) => {
      const s = document.createElement('span');
      s.textContent = fmtInt(v);
      axis.appendChild(s);
    });

    const plot = document.createElement('div');
    plot.className = 'nv-plot';
    const cols = document.createElement('div');
    cols.className = 'nv-cols';

    d.years.forEach((year, i) => {
      const m = d.movies[i];
      const s = d.shows[i];
      const total = m + s;

      const col = document.createElement('div');
      col.className = 'nv-col';
      col.title = `${year} · ${fmtInt(m)} movies · ${fmtInt(s)} TV shows`;

      const bar = document.createElement('div');
      bar.className = 'nv-bar';
      bar.style.height = (total / max * 100).toFixed(2) + '%';

      const segM = document.createElement('i');
      segM.className = 'nv-seg nv-movies';
      segM.style.height = (m / total * 100).toFixed(2) + '%';

      const segS = document.createElement('i');
      segS.className = 'nv-seg nv-shows';
      segS.style.height = (s / total * 100).toFixed(2) + '%';

      bar.append(segM, segS);
      col.appendChild(bar);

      const yl = document.createElement('span');
      yl.className = 'nv-year';
      yl.textContent = String(year);
      col.appendChild(yl);

      cols.appendChild(col);
    });

    plot.appendChild(cols);
    el.append(axis, plot);
    netflixBuilt = true;
  }

  function animateNetflix() {
    const el = $('#netflix-chart');
    if (!el) return;
    const cols = $$('.nv-col', el);
    if (reduceMotion) {
      cols.forEach((c) => c.classList.add('is-drawn'));
      return;
    }
    cols.forEach((c) => {
      c.classList.remove('is-drawn');
      const bar = $('.nv-bar', c);
      if (bar) bar.style.transitionDelay = '0ms';
    });
    requestAnimationFrame(() => {
      cols.forEach((c, i) => {
        const bar = $('.nv-bar', c);
        if (bar) bar.style.transitionDelay = (i * 30) + 'ms';
        c.classList.add('is-drawn');
      });
    });
  }

  /* ------------------------------------------------------------------------
     Mini projects — IPL horizontal bars
     ------------------------------------------------------------------------ */

  let iplMetric = 'runs';

  function renderIpl(metric) {
    const el = $('#ipl-chart');
    if (!el || !data || !data.ipl) return;
    iplMetric = metric;
    const list = metric === 'wins' ? data.ipl.teams : data.ipl.batsmen;
    const max = list[0][1];

    el.dataset.metric = metric;
    el.setAttribute('aria-label', metric === 'wins'
      ? 'Bar chart of IPL teams ranked by matches won'
      : 'Bar chart of IPL batsmen ranked by career runs');

    el.innerHTML = list.map(([name, val]) =>
      `<div class="hbar">` +
        `<span class="hbar-name" title="${name}">${name}</span>` +
        `<span class="hbar-track"><i class="hbar-fill"></i></span>` +
        `<span class="hbar-val">${fmtInt(val)}</span>` +
      `</div>`
    ).join('');

    const fills = $$('.hbar-fill', el);
    fills.forEach((f) => { f.style.width = '0%'; });

    if (reduceMotion) {
      fills.forEach((f, i) => { f.style.width = (list[i][1] / max * 100).toFixed(1) + '%'; });
      return;
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      fills.forEach((f, i) => {
        f.style.transitionDelay = (i * 32) + 'ms';
        f.style.width = (list[i][1] / max * 100).toFixed(1) + '%';
      });
    }));
  }

  const segButtons = $$('.seg[data-ipl]');
  segButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      segButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      renderIpl(btn.dataset.ipl);
    });
  });

  /* ------------------------------------------------------------------------
     Tabs
     ------------------------------------------------------------------------ */

  const tabs = $$('.tab');
  const panels = $$('.tab-panel');
  let iplReady = false;

  function activateTab(tab) {
    const name = tab.dataset.tab;
    tabs.forEach((t) => {
      const on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p) => {
      const on = p.dataset.panel === name;
      p.classList.toggle('is-active', on);
      p.hidden = !on;
    });

    if (name === 'netflix') {
      buildNetflix();
      animateNetflix();
    }
    if (name === 'ipl') {
      const el = $('#ipl-chart');
      if (!iplReady) {
        renderIpl(iplMetric);
        iplReady = true;
      } else {
        renderIpl(iplMetric);
      }
    }
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => activateTab(tab));
  });

  const tablist = $('.tablist');
  if (tablist) {
    tablist.addEventListener('keydown', (e) => {
      const idx = tabs.indexOf(document.activeElement);
      if (idx < 0) return;
      let next = -1;
      if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next < 0) return;
      e.preventDefault();
      tabs[next].focus();
      activateTab(tabs[next]);
    });
  }

  /* ------------------------------------------------------------------------
     Init / resize / theme hooks
     ------------------------------------------------------------------------ */

  function redrawCanvases() {
    drawHero();
    if (scatterState && scatterState.drawCurrent) scatterState.drawCurrent();
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(redrawCanvases, 140);
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => redrawCanvases()).catch(() => {});
  }

  function init() {
    requestAnimationFrame(() => document.body.classList.add('is-loaded'));
    drawHero();
    initScatter();
    buildNetflix();
    animateNetflix();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
