/* ==========================================================================
   Taller de Joyería Martin · motor de movimiento y comportamiento
   - Todo el contenido es visible por defecto; el JS solo lo mejora.
   - Un único bucle rAF: scrub suavizado, marquesinas, diamantes 3D, polvo, cursor.
   ========================================================================== */
(function () {
  'use strict';

  /* Número de WhatsApp (único lugar donde vive). Formato: 52 + 10 dígitos. */
  const WHATSAPP = "525527549114";

  const root = document.documentElement;
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const RM = root.classList.contains('rm');
  const FINE = window.matchMedia('(pointer: fine)').matches;

  /* ---------------------------------------------------------------
     WhatsApp: todos los [data-wa] arman su enlace desde el atributo
     --------------------------------------------------------------- */
  const waURL = (t) => 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(t);
  if (!WHATSAPP) {
    root.classList.add('no-wa');
  } else {
    $$('[data-wa]').forEach((a) => {
      a.href = waURL(a.getAttribute('data-wa'));
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    });
  }

  /* ---------------------------------------------------------------
     Cargador (≤ 2.3 s); respaldo CSS a 2.5 s
     --------------------------------------------------------------- */
  const loader = $('#loader');
  const T = RM ? 600 : 1800;
  let loaderDone = false;
  function endLoader() {
    if (loaderDone) return;
    loaderDone = true;
    if (loader) loader.classList.add('ld-split');
    document.dispatchEvent(new Event('loader:done'));
    setTimeout(() => { if (loader && loader.parentNode) loader.parentNode.removeChild(loader); }, 500);
  }
  (function runLoader() {
    const num = $('#ldNum');
    const t0 = performance.now();
    (function count(now) {
      if (loaderDone || !num) return;
      const v = Math.round(clamp((now - t0) / (T - 100), 0, 1) * 100);
      num.textContent = String(v).padStart(3, '0');
      if (v < 100) requestAnimationFrame(count);
    })(t0);
    setTimeout(endLoader, T);
  })();

  /* ---------------------------------------------------------------
     Hero: letras del H1 (anime.js si existe; si no, transiciones CSS)
     --------------------------------------------------------------- */
  (function splitH1() {
    const h1 = $('#h1');
    if (!h1 || RM) return;
    let i = 0;
    $$('.line', h1).forEach((line) => {
      const build = (node, gold) => {
        Array.from(node.childNodes).forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            Array.from(n.textContent).forEach((ch) => {
              if (ch === ' ') { frag.appendChild(document.createTextNode(' ')); return; }
              const s = document.createElement('span');
              s.className = 'ch' + (gold ? ' gold' : '');
              s.style.setProperty('--i', i++);
              s.setAttribute('aria-hidden', 'true');
              s.textContent = ch;
              frag.appendChild(s);
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1) {
            const g = n.classList.contains('gold');
            if (g) n.classList.remove('gold');
            build(n, g || gold);
          }
        });
      };
      build(line, false);
    });
  })();

  let heroStarted = false;
  function startHero() {
    if (heroStarted) return;
    heroStarted = true;
    root.classList.add('hero-go');
    const chs = $$('#h1 .ch');
    if (window.anime && chs.length && !RM) {
      try {
        window.anime({
          targets: chs, translateY: ['110%', '0%'], rotate: [7, 0], opacity: [0, 1],
          duration: 1200, delay: window.anime.stagger(38), easing: 'easeOutExpo'
        });
      } catch (e) { root.classList.add('hero-css'); }
    } else {
      root.classList.add('hero-css');
    }
    setTimeout(() => root.classList.add('hero-done'), 4800);
  }
  document.addEventListener('loader:done', startHero);
  setTimeout(startHero, 2600);

  /* ---------------------------------------------------------------
     Revelado con IntersectionObserver + respaldo por geometría
     --------------------------------------------------------------- */
  const revEls = $$('[data-reveal]');
  let io = null;
  const show = (el) => el.classList.add('in');
  if (!RM) {
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((es) => {
        es.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
      }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
      revEls.forEach((el) => io.observe(el));
    } else {
      revEls.forEach(show);
    }
  } else {
    revEls.forEach(show);
  }
  function sweep() {
    const vh = window.innerHeight, vw = window.innerWidth;
    revEls.forEach((el) => {
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh * 0.94 && r.right > 0 && r.left < vw) {
        show(el);
        if (io) io.unobserve(el);
      }
    });
  }

  /* ---------------------------------------------------------------
     Manifiesto: cada palabra en un <span>
     --------------------------------------------------------------- */
  (function splitManifest() {
    const mt = $('#manifestText');
    if (!mt || RM) return;
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((tok) => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span');
            s.className = 'w';
            s.style.setProperty('--i', i++);
            s.textContent = tok;
            frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) { walk(n); }
      });
    };
    walk(mt);
    mt.style.setProperty('--n', i);
  })();

  /* ---------------------------------------------------------------
     Riel horizontal de servicios (solo escritorio, sin movimiento reducido)
     --------------------------------------------------------------- */
  const rail = $('#servicios');
  const railTrack = $('#railTrack');
  const mqDesk = window.matchMedia('(min-width: 900px)');
  function layoutRail() {
    if (!rail || !railTrack) return;
    if (mqDesk.matches && !RM) {
      const vw = rail.clientWidth;
      const max = Math.max(0, railTrack.scrollWidth - vw);
      rail.style.setProperty('--max', max);
      rail.style.setProperty('--railH', (max + window.innerHeight) + 'px');
    } else {
      rail.style.setProperty('--max', 0);
      rail.style.removeProperty('--railH');
    }
  }
  layoutRail();

  /* ---------------------------------------------------------------
     Scrub suavizado: escribe --p en cada [data-scrub]
     --------------------------------------------------------------- */
  const scr = $$('[data-scrub]').map((el) => ({ el, mode: el.getAttribute('data-scrub'), ps: null, last: '' }));
  function targetP(s) {
    const r = s.el.getBoundingClientRect();
    const vh = window.innerHeight;
    if (s.mode === 'out') return clamp(-r.top / Math.max(1, r.height), 0, 1);
    if (s.mode === 'pin') {
      const d = r.height - vh;
      if (d > 8) return clamp(-r.top / d, 0, 1);
    }
    return clamp((vh - r.top) / (vh + r.height), 0, 1);
  }
  function updateScrub(first, tabVisible) {
    scr.forEach((s) => {
      const p = targetP(s);
      if (s.ps === null || first) s.ps = p; else s.ps += (p - s.ps) * 0.085;
      if (Math.abs(p - s.ps) < 0.0004) s.ps = p;
      const v = s.ps.toFixed(4);
      if (v !== s.last) { s.last = v; s.el.style.setProperty('--p', v); }
    });
  }
  if (RM) {
    scr.forEach((s) => s.el.style.setProperty('--p', s.mode === 'out' ? 0 : 1));
  } else {
    updateScrub(true);
  }

  /* ---------------------------------------------------------------
     Marquesinas: velocidad base + empuje del scroll
     --------------------------------------------------------------- */
  const mqs = $$('[data-mq]').map((el) => {
    const track = $('.mq__track', el);
    const seq = $('.mq__seq', el);
    const o = { el, track, seq, dir: parseFloat(el.getAttribute('data-dir')) || -1, speed: parseFloat(el.getAttribute('data-speed')) || 50, x: 0, w: 0, vis: true };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { o.vis = es[0].isIntersecting; }).observe(el);
    }
    return o;
  });
  function measureMq() { mqs.forEach((m) => { m.w = m.seq ? m.seq.offsetWidth : 0; }); }
  if (RM) mqs.forEach((m) => { if (m.track) m.track.style.transform = 'none'; });
  else root.classList.contains('js') && mqs.forEach((m) => { if (m.track) m.track.style.animation = 'none'; });

  /* ---------------------------------------------------------------
     Puntero: parallax, cursor, magnéticos, brillo de metales
     --------------------------------------------------------------- */
  const ptr = { x: 0, y: 0, cx: -100, cy: -100, vx: -100, vy: -100, s: 1, ts: 1, seen: false };
  window.addEventListener('pointermove', (e) => {
    ptr.x = (e.clientX / window.innerWidth) * 2 - 1;
    ptr.y = (e.clientY / window.innerHeight) * 2 - 1;
    ptr.cx = e.clientX; ptr.cy = e.clientY;
    if (!ptr.seen) { ptr.seen = true; ptr.vx = ptr.cx; ptr.vy = ptr.cy; const c = $('#cursor'); if (c) c.style.opacity = '1'; }
  }, { passive: true });

  const cursorEl = $('#cursor');
  if (FINE && !RM && cursorEl) {
    root.classList.add('cursor-on');
    document.addEventListener('pointerover', (e) => {
      ptr.ts = e.target.closest && e.target.closest('a,button,[data-magnetic],input,textarea') ? 2.4 : 1;
    });
    document.addEventListener('mouseleave', () => { cursorEl.style.opacity = '0'; ptr.seen = false; });
  }
  if (FINE && !RM) {
    $$('[data-magnetic]').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const tx = clamp(((e.clientX - (r.left + r.width / 2)) / r.width) * 16, -8, 8);
        const ty = clamp(((e.clientY - (r.top + r.height / 2)) / r.height) * 16, -8, 8);
        b.style.setProperty('--tx', tx.toFixed(1) + 'px');
        b.style.setProperty('--ty', ty.toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
    });
  }
  $$('[data-glow]').forEach((h) => {
    h.addEventListener('pointermove', (e) => {
      const r = h.getBoundingClientRect();
      h.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      h.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
  });

  /* ---------------------------------------------------------------
     Polvo de oro del hero (canvas 2D)
     --------------------------------------------------------------- */
  function makeDust(canvas, hero) {
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return null;
    let W = 0, H = 0, dpr = 1;
    const N = window.innerWidth < 700 ? 36 : 70;
    const parts = [];
    let mx = -999, my = -999;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = hero.clientWidth; H = hero.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    resize();
    for (let i = 0; i < N; i++) {
      parts.push({ x: Math.random() * W, y: Math.random() * H, r: 0.6 + Math.random() * 1.8, vy: 6 + Math.random() * 18, f: 0.8 + Math.random() * 2.2, ph: Math.random() * 6.28, a: 0.4 + Math.random() * 0.6 });
    }
    hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
    hero.addEventListener('pointerleave', () => { mx = my = -999; });
    const api = {
      vis: true, resize,
      draw(dt, t) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        for (const p of parts) {
          p.y -= p.vy * dt;
          if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
          const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy);
          if (d < 120 && d > 0.1) { const k = (120 - d) * 0.06; p.x += (dx / d) * k; p.y += (dy / d) * k; }
          const tw = 0.5 + 0.5 * Math.sin(t * p.f + p.ph);
          ctx.fillStyle = 'rgba(232,207,138,' + (0.12 + 0.6 * tw * p.a).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
        }
      }
    };
    return api;
  }

  /* ---------------------------------------------------------------
     Diamante 3D en canvas 2D (talla brillante, perspectiva, pintor)
     --------------------------------------------------------------- */
  const GEM = (function () {
    const pts = [];
    for (let j = 0; j < 16; j++) { const a = j * Math.PI / 8; pts.push([Math.cos(a), 0, Math.sin(a)]); }
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; pts.push([0.56 * Math.cos(a), 0.38, 0.56 * Math.sin(a)]); }
    pts.push([0, -0.92, 0]);      // 24: culet
    pts.push([0, -0.27, 0]);      // 25: centro (referencia para orientar normales)
    const G = (j) => ((j % 16) + 16) % 16, Tt = (k) => 16 + (((k % 8) + 8) % 8);
    const faces = [];
    faces.push([16, 17, 18, 19, 20, 21, 22, 23]);                                   // tabla
    for (let k = 0; k < 8; k++) faces.push([Tt(k), G(2 * k - 1), G(2 * k), G(2 * k + 1)]);  // cometas
    for (let k = 0; k < 8; k++) faces.push([Tt(k), Tt(k + 1), G(2 * k + 1)]);       // triángulos estrella
    for (let j = 0; j < 16; j++) faces.push([24, G(j), G(j + 1)]);                  // pabellón
    return { pts, faces };
  })();

  function makeGem(canvas, host, opt) {
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return null;
    opt = opt || {};
    let W = 0, H = 0, dpr = 1;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = host.clientWidth || 200; H = host.clientHeight || 200;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    resize();
    const P = GEM.pts, F = GEM.faces;
    const rp = P.map(() => [0, 0, 0]);
    const sp = P.map(() => [0, 0]);
    let px = 0, py = 0;
    const sparks = [0, 1, 2, 3, 4, 5].map((i) => ({ per: 1.8 + i * 0.37, off: i * 0.31 }));
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

    function star(x, y, r, a) {
      ctx.globalAlpha = a;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 0.9);
      g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 0.9, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y);
      ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
      ctx.globalAlpha = 1;
    }

    function draw(dt, t) {
      px += (ptr.x - px) * 0.05; py += (ptr.y - py) * 0.05;
      const sway = FINE ? 0 : Math.sin(t * 0.6) * 0.22;
      const yaw = t * 0.35 + px * 0.35 * (opt.small ? 0.5 : 1) + sway;
      const pitch = (18 + 6 * Math.sin(t * 0.5)) * Math.PI / 180 + py * 0.12 * (opt.small ? 0.5 : 1);
      const cy_ = Math.cos(yaw), sy_ = Math.sin(yaw), cp = Math.cos(pitch), sp_ = Math.sin(pitch);
      const S = Math.min(W, H) * 0.36, F0 = 4;
      const cx = W / 2, cyy = H / 2;

      for (let i = 0; i < P.length; i++) {
        const v = P[i];
        const x1 = v[0] * cy_ + v[2] * sy_, z1 = -v[0] * sy_ + v[2] * cy_;
        const y2 = v[1] * cp + z1 * sp_, z2 = z1 * cp - v[1] * sp_;
        rp[i][0] = x1; rp[i][1] = y2; rp[i][2] = z2;
        const k = F0 / (z2 + F0);
        sp[i][0] = cx + x1 * S * k;
        sp[i][1] = cyy - (y2 + 0.27) * S * k;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';

      // halo
      const hr = Math.min(W, H) * 0.5;
      const hg = ctx.createRadialGradient(cx, cyy, hr * 0.1, cx, cyy, hr);
      hg.addColorStop(0, 'rgba(232,207,138,' + (0.2 + 0.05 * Math.sin(t * 1.4)).toFixed(3) + ')');
      hg.addColorStop(1, 'rgba(232,207,138,0)');
      ctx.fillStyle = hg; ctx.fillRect(0, 0, W, H);

      // luz que orbita
      const la = t * 0.6;
      let Lx = Math.cos(la) * 0.8, Ly = 0.55, Lz = -0.65 + 0.3 * Math.sin(la);
      const Ln = Math.hypot(Lx, Ly, Lz); Lx /= Ln; Ly /= Ln; Lz /= Ln;

      const vis = [];
      const ctr = rp[25];
      for (let fi = 0; fi < F.length; fi++) {
        const f = F[fi];
        const a = rp[f[0]], b = rp[f[1]], c = rp[f[2]];
        let n = cross(sub(b, a), sub(c, a));
        let cxm = 0, cym = 0, czm = 0;
        for (const id of f) { cxm += rp[id][0]; cym += rp[id][1]; czm += rp[id][2]; }
        cxm /= f.length; cym /= f.length; czm /= f.length;
        if (n[0] * (cxm - ctr[0]) + n[1] * (cym - ctr[1]) + n[2] * (czm - ctr[2]) < 0) n = [-n[0], -n[1], -n[2]];
        const nl = Math.hypot(n[0], n[1], n[2]) || 1;
        n = [n[0] / nl, n[1] / nl, n[2] / nl];
        if (n[2] < 0) vis.push({ fi, f, n, z: czm });
      }
      vis.sort((p, q) => q.z - p.z);

      const yawDeg = yaw * 57.2958;
      for (const v of vis) {
        const d = v.n[0] * Lx + v.n[1] * Ly + v.n[2] * Lz;
        const bright = clamp((d + 0.2) / 1.2, 0, 1);
        ctx.beginPath();
        v.f.forEach((id, i) => { if (i === 0) ctx.moveTo(sp[id][0], sp[id][1]); else ctx.lineTo(sp[id][0], sp[id][1]); });
        ctx.closePath();
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'hsl(212,' + (16 + 22 * bright).toFixed(0) + '%,' + (24 + 66 * bright).toFixed(0) + '%)';
        ctx.fill();
        if (bright > 0.12) {
          const hue = 190 - (((v.fi * 29 + yawDeg * 0.9) % 145) + 145) % 145;
          const al = (0.1 + 0.16 * Math.abs(Math.sin(v.fi * 1.7 + t * 1.1))) * (0.5 + bright);
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = 'hsla(' + hue.toFixed(0) + ',95%,58%,' + al.toFixed(3) + ')';
          ctx.fill();
        }
        if (d > 0.86) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.85, (d - 0.86) * 6).toFixed(3) + ')';
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = 'rgba(255,255,255,.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // destellos en cruz de 4 puntas sobre vértices
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        const cyc = t / s.per + s.off;
        const ph = cyc - Math.floor(cyc);
        const a = Math.pow(Math.max(0, Math.sin(ph * Math.PI)), 3);
        const idx = ((((Math.floor(cyc) * 7 + i * 5) % 24) + 24) % 24) || 0;
        if (a > 0.02 && rp[idx] && sp[idx] && rp[idx][2] < ctr[2] + 0.25) star(sp[idx][0], sp[idx][1], S * (0.1 + 0.08 * a), a);
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    const api = { vis: true, resize, draw };
    if (RM) draw(0, 1.2);
    return api;
  }

  /* ---------------------------------------------------------------
     Motores activos
     --------------------------------------------------------------- */
  const engines = [];
  function addEngine(e, host) {
    if (!e) return;
    engines.push(e);
    if ('IntersectionObserver' in window && host) {
      new IntersectionObserver((es) => { e.vis = es[0].isIntersecting; }, { rootMargin: '100px' }).observe(host);
    }
  }
  try {
    const dust = $('#dust'), hero = $('#inicio');
    if (dust && hero && !RM) addEngine(makeDust(dust, hero), hero);
  } catch (e) { /* decorativo */ }
  [['#gem', '#gemhost', false], ['#gem2', '#gemhost2', true]].forEach(([c, h, small]) => {
    const cv = $(c), host = $(h);
    if (!cv || !host) return;
    try {
      const g = makeGem(cv, host, { small });
      if (!g) { host.classList.add('gem-fail'); return; }
      if (!RM) addEngine(g, host);
    } catch (err) { host.classList.add('gem-fail'); }
  });

  /* ---------------------------------------------------------------
     Header, tema, capítulos, proceso, progreso (se evalúa con el scroll)
     --------------------------------------------------------------- */
  const hdr = $('#hdr'), chapters = $('#chapters');
  const themed = $$('[data-theme]');
  const chLinks = $$('#chapters a');
  const chSecs = chLinks.map((a) => $(a.getAttribute('href')));
  const steps = $$('.step');
  const wipes = $$('.wipe');
  const procNum = $('#procNum');
  let curStep = -1;

  function setStep(i) {
    if (i === curStep) return;
    curStep = i;
    steps.forEach((s, j) => s.classList.toggle('is-active', j === i));
    wipes.forEach((w, j) => w.classList.toggle('is-on', j <= i));
    if (procNum) procNum.textContent = '0' + (i + 1);
  }

  function evalScroll() {
    const y = window.scrollY, vh = window.innerHeight;
    if (hdr) hdr.classList.toggle('is-solid', y > 40);
    // tema bajo el header
    let light = false;
    for (const el of themed) {
      const r = el.getBoundingClientRect();
      if (r.top <= 36 && r.bottom > 36) {
        const th = el.getAttribute('data-theme');
        if (th === 'light') light = true;
        else if (th === 'auto') { const s = scr.find((q) => q.el === el); light = !!s && s.ps > 0.43; }
        break;
      }
    }
    if (hdr) hdr.classList.toggle('on-light', light);
    if (chapters) {
      let lightC = false;
      for (const el of themed) {
        const r = el.getBoundingClientRect();
        if (r.top <= vh / 2 && r.bottom > vh / 2) {
          const th = el.getAttribute('data-theme');
          if (th === 'light') lightC = true;
          else if (th === 'auto') { const s = scr.find((q) => q.el === el); lightC = !!s && s.ps > 0.43; }
          break;
        }
      }
      chapters.classList.toggle('on-light', lightC);
    }
    // capítulo activo
    let act = 0;
    chSecs.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= vh * 0.4) act = i; });
    chLinks.forEach((a, i) => a.classList.toggle('active', i === act));
    // paso del proceso activo (línea central de la pantalla)
    if (steps.length) {
      let idx = -1;
      steps.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        if (r.top <= vh * 0.5 && r.bottom > vh * 0.5) idx = i;
      });
      if (idx === -1) {
        const f = steps[0].getBoundingClientRect(), l = steps[steps.length - 1].getBoundingClientRect();
        if (f.top > vh * 0.5) idx = 0; else if (l.bottom <= vh * 0.5) idx = steps.length - 1;
      }
      if (idx >= 0) setStep(idx);
    }
    // progreso global
    const max = document.documentElement.scrollHeight - vh;
    root.style.setProperty('--sp', max > 0 ? clamp(y / max, 0, 1).toFixed(4) : 0);
  }

  let pending = false;
  function onScroll() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; sweep(); evalScroll(); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('scroll', onScroll, { passive: true, capture: true });
  function onResize() {
    layoutRail(); measureMq();
    engines.forEach((e) => e.resize && e.resize());
    onScroll();
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('load', () => { onResize(); setTimeout(onResize, 400); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);
  mqDesk.addEventListener && mqDesk.addEventListener('change', onResize);
  setTimeout(() => { sweep(); evalScroll(); }, 2000);
  measureMq(); sweep(); evalScroll();

  /* ---------------------------------------------------------------
     Bucle principal (rAF único)
     --------------------------------------------------------------- */
  if (!RM) {
    let last = performance.now(), lastY = window.scrollY, vel = 0, raf = 0;
    const t00 = last;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const t = (now - t00) / 1000;
      const y = window.scrollY;
      const dy = Math.abs(y - lastY); lastY = y;
      vel += (dy - vel) * 0.2;

      updateScrub(false);

      for (const m of mqs) {
        if (!m.vis || !m.w || !m.track) continue;
        const push = m.el.getAttribute('data-scroll') ? 0.15 : 0.15;
        m.x += m.speed * dt + vel * push;
        const off = m.x % m.w;
        const pos = m.dir < 0 ? -off : off - m.w;
        m.track.style.transform = 'translate3d(' + pos.toFixed(1) + 'px,0,0)';
      }

      for (const e of engines) if (e.vis) e.draw(dt, t);

      if (cursorEl && ptr.seen) {
        ptr.vx += (ptr.cx - ptr.vx) * 0.2; ptr.vy += (ptr.cy - ptr.vy) * 0.2;
        ptr.s += (ptr.ts - ptr.s) * 0.18;
        cursorEl.style.transform = 'translate3d(' + ptr.vx.toFixed(1) + 'px,' + ptr.vy.toFixed(1) + 'px,0) scale(' + ptr.s.toFixed(3) + ')';
      }
    };
    raf = requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else { last = performance.now(); raf = requestAnimationFrame(tick); }
    });
  }

  /* ---------------------------------------------------------------
     Menú móvil
     --------------------------------------------------------------- */
  const burger = $('#burger'), menu = $('#menu');
  function setMenu(open) {
    if (!burger || !menu) return;
    menu.classList.toggle('open', open);
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menu.setAttribute('aria-hidden', String(!open));
  }
  if (burger && menu) {
    burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    mqDesk.addEventListener && mqDesk.addEventListener('change', (e) => { if (e.matches) setMenu(false); });
  }

  /* ---------------------------------------------------------------
     FAQ (acordeón)
     --------------------------------------------------------------- */
  const qas = $$('.qa');
  qas.forEach((qa) => {
    const b = $('.qa__q', qa);
    b.addEventListener('click', () => {
      const open = !qa.classList.contains('open');
      qas.forEach((o) => { o.classList.remove('open'); $('.qa__q', o).setAttribute('aria-expanded', 'false'); });
      if (open) { qa.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
    });
  });
  if (qas[0]) { qas[0].classList.add('open'); $('.qa__q', qas[0]).setAttribute('aria-expanded', 'true'); }

  /* ---------------------------------------------------------------
     Asistente de contacto (4 pasos) → WhatsApp
     --------------------------------------------------------------- */
  (function wizard() {
    const form = $('#wizForm');
    if (!form) return;
    const steps = $$('.wiz__step', form);
    const dots = $$('.wiz__dots li', form);
    const bar = $('#wizBar'), msg = $('#wizMsg');
    const back = $('#wizBack'), next = $('#wizNext'), send = $('#wizSend');
    const bubble = $('.bubble'), bText = $('#bubbleText');
    const nombre = $('#fNombre'), detalle = $('#fDetalle');
    const st = { pieza: '', metal: '', servicio: '', nombre: '', detalle: '' };
    const PIEZA = { 'Anillo': 'un anillo', 'Cadena': 'una cadena', 'Pulsera': 'una pulsera', 'Aretes': 'unos aretes', 'Dije o medalla': 'un dije o medalla', 'Reloj': 'un reloj', 'Otra': 'una pieza' };
    const SERV = { 'Compostura': 'una compostura', 'Fabricación nueva': 'una fabricación nueva', 'Es urgente': 'una compostura urgente' };
    let cur = 0, tt = 0;

    function compose() {
      const metal = st.metal === 'Oro' ? ' de oro' : st.metal === 'Plata' ? ' de plata' : st.metal ? ' (todavía no sé de qué metal es)' : '';
      const d = st.detalle.trim();
      return 'Hola, soy ' + (st.nombre.trim() || '…') + '. Tengo ' + (PIEZA[st.pieza] || '…') + metal + ' y necesito ' + (SERV[st.servicio] || '…') + '.' + (d ? ' ' + d : '');
    }
    function preview(typing) {
      const m = compose();
      if (!typing || RM) { bText.textContent = m; return; }
      bubble.classList.add('typing');
      clearTimeout(tt);
      tt = setTimeout(() => { bText.textContent = m; bubble.classList.remove('typing'); }, 450);
    }
    function go(n) {
      cur = clamp(n, 0, steps.length - 1);
      steps.forEach((s, i) => s.classList.toggle('is-on', i === cur));
      dots.forEach((d, i) => d.classList.toggle('on', i <= cur));
      form.style.setProperty('--w', ((cur + 1) / steps.length).toFixed(2));
      if (bar) bar.parentNode.style.setProperty('--w', ((cur + 1) / steps.length).toFixed(2));
      back.hidden = cur === 0;
      next.hidden = cur === steps.length - 1;
      send.hidden = cur !== steps.length - 1;
      msg.textContent = '';
      msg.style.color = '';
      if (cur === steps.length - 1 && nombre) nombre.focus({ preventScroll: true });
    }
    $$('.opts', form).forEach((grp) => {
      const key = grp.getAttribute('data-key');
      $$('.opt', grp).forEach((o) => o.addEventListener('click', () => {
        $$('.opt', grp).forEach((x) => x.setAttribute('aria-pressed', 'false'));
        o.setAttribute('aria-pressed', 'true');
        st[key] = o.textContent.trim();
        msg.textContent = '';
        preview(true);
      }));
    });
    const need = ['pieza', 'metal', 'servicio'];
    const ask = ['Elija qué pieza es para continuar.', 'Elija el metal para continuar (puede ser «No estoy seguro»).', 'Cuéntenos qué necesita para continuar.'];
    next.addEventListener('click', () => {
      if (cur < 3 && !st[need[cur]]) { msg.textContent = ask[cur]; return; }
      go(cur + 1);
    });
    back.addEventListener('click', () => go(cur - 1));
    let nt = 0;
    const live = () => { st.nombre = nombre.value; st.detalle = detalle.value; clearTimeout(nt); nt = setTimeout(() => preview(false), 120); };
    nombre.addEventListener('input', live); detalle.addEventListener('input', live);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      st.nombre = nombre.value; st.detalle = detalle.value;
      for (let i = 0; i < 3; i++) { if (!st[need[i]]) { go(i); msg.textContent = ask[i]; return; } }
      if (st.nombre.trim().length < 2) { go(3); msg.textContent = 'Escriba su nombre para continuar.'; nombre.focus(); return; }
      preview(false);
      if (!WHATSAPP) { msg.textContent = 'El envío por WhatsApp no está disponible por ahora.'; return; }
      const a = document.createElement('a');
      a.href = waURL(compose()); a.target = '_blank'; a.rel = 'noopener noreferrer';
      document.body.appendChild(a); a.click(); a.remove();
      msg.style.color = '#E8CF8A';
      msg.textContent = 'Listo: se abrió su chat de WhatsApp con el mensaje preparado.';
    });
    go(0);
    preview(false);
    if (!WHATSAPP) { send.hidden = true; }
  })();

  /* ---------------------------------------------------------------
     Botón flotante de WhatsApp: se expande a los 4 s
     --------------------------------------------------------------- */
  const waF = $('#waFloat');
  if (waF && WHATSAPP) {
    setTimeout(() => waF.classList.add('wa--open'), 4000);
    setTimeout(() => waF.classList.remove('wa--open'), 9500);
  }
})();
