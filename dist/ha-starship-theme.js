/* Starship theme for Home Assistant. MIT license. */
if (!customElements.get('htp-hud-card')) {
{ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;500;600;700&family=Orbitron:wght@500;700&family=Antonio:wght@400&family=Share+Tech+Mono&family=Graduate&display=swap'; document.head.appendChild(l); }

// ===== theme choice and moving backgrounds =====
(() => {
// 1. Remembers the theme picked on this device by this user (localStorage) and applies it only here.
// 2. All-capitals, single-weight text for themes that set --htp-case (Starship).
// 3. Falling code behind the dashboard for the Code Rain theme.
// 4. Football field with random X and O plays drawn on it, and a pass across it now and then, for the Game Day theme.
(() => {
  // Home Assistant's own "settheme" event saves the choice on the server and copies it to all of the user's devices,
  // so this applies the theme directly and keeps the choice in this browser, one per user.
  const KEY = 'htpTheme:', dark = window.matchMedia('(prefers-color-scheme: dark)');
  const ha = () => document.querySelector('home-assistant');
  const ready = (e) => e && e.hass && e.hass.user && e.hass.themes && e.hass.themes.themes && typeof e._updateHass === 'function' && typeof e._applyTheme === 'function';
  const picked = (id) => { try { return localStorage.getItem(KEY + id); } catch (_) { return null; } };
  const othersPicked = (id) => { try { return Object.keys(localStorage).some((k) => k.startsWith(KEY) && k !== KEY + id); } catch (_) { return false; } };
  function apply(e, theme) {
    e._updateHass({ selectedTheme: { ...e.hass.selectedTheme, theme } });
    e._applyTheme(dark.matches);
    textCase();
    // card-mod keeps the old theme's tile styles until it is told to look again
    setTimeout(() => document.dispatchEvent(new Event('cm_update')), 50);
  }
  // both properties are inherited, so setting them on the page reaches every card
  function textCase() {
    const s = document.documentElement.style, c = getComputedStyle(document.documentElement).getPropertyValue('--htp-case').trim();
    if (s.textTransform !== c) { s.textTransform = c; s.fontSynthesis = c ? 'none' : ''; }
  }
  function check() {
    const e = ha();
    if (!ready(e)) return;
    textCase();
    if (!e.__htpTheme) {
      e.__htpTheme = true;
      // a theme picked in the user profile replaces the choice made here
      e.addEventListener('settheme', (ev) => { if (ev.detail && ev.detail.theme !== undefined) localStorage.removeItem(KEY + e.hass.user.id); }, true);
    }
    const id = e.hass.user.id, now = (e.hass.selectedTheme && e.hass.selectedTheme.theme) || '';
    let want = picked(id);
    if (want && !e.hass.themes.themes[want]) want = null; // theme was removed
    // someone else's choice on a shared browser must not carry over to a user who has not picked one
    if (!want) { if (now && othersPicked(id)) apply(e, ''); return; }
    if (now !== want) apply(e, want);
  }
  window.htpTheme = {
    set(theme) {
      const e = ha();
      if (!ready(e)) return false;
      localStorage.setItem(KEY + e.hass.user.id, theme);
      apply(e, theme);
      return true;
    },
  };
  // quick at first so the default theme barely shows while a page loads, then once a second
  let n = 0;
  const fast = setInterval(() => { check(); if (++n > 80) clearInterval(fast); }, 100);
  setInterval(check, 1000);
})();

// Falling green code behind the dashboard, shown only while the active theme sets --htp-rain (Code Rain).
// Loaded on every page via frontend: extra_module_url. Drawn inside Home Assistant's own view background, so cards stay on top.
(() => {
  const GLYPHS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン0123456789Z:."=*+-<>¦';
  const SIZE = 18, FPS = 14;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;opacity:1';
  const g = canvas.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let drops = [], raf = 0, last = 0;
  const pick = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];
  const reset = (d, rows, anywhere) => { d.y = anywhere ? Math.random() * rows * 1.5 - rows * 0.5 : -Math.random() * 20; d.v = 0.35 + Math.random() * 0.75; return d; };

  function size() {
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    g.fillStyle = '#000'; g.fillRect(0, 0, canvas.width, canvas.height);
    const rows = canvas.height / SIZE;
    drops = Array.from({ length: Math.ceil(canvas.width / SIZE) }, () => reset({}, rows, true));
  }
  function step() {
    const rows = canvas.height / SIZE;
    g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, 0, canvas.width, canvas.height);
    g.font = `${SIZE - 2}px "MS Gothic", "Noto Sans Mono CJK JP", monospace`; g.textAlign = 'center';
    drops.forEach((d, i) => {
      const x = i * SIZE + SIZE / 2, was = Math.floor(d.y);
      d.y += d.v;
      const row = Math.floor(d.y);
      if (row !== was) {
        // the old leading character turns green, the new one is bright
        g.fillStyle = '#000'; g.fillRect(x - SIZE / 2, was * SIZE - SIZE + 3, SIZE, SIZE);
        g.fillStyle = '#00e845'; g.fillText(d.c || pick(), x, was * SIZE);
        d.c = pick();
        g.fillStyle = '#d6ffe0'; g.fillText(d.c, x, row * SIZE);
      }
      if (row > rows + 4) reset(d, rows, false);
    });
  }
  function loop(t) {
    raf = requestAnimationFrame(loop); // the browser pauses this by itself when the tab is hidden
    if (t - last < 1000 / FPS) return;
    last = t; step();
  }
  function start() { if (raf) return; size(); if (still.matches) { for (let i = 0; i < 90; i++) step(); raf = -1; } else raf = requestAnimationFrame(loop); }
  function stop() { if (raf > 0) cancelAnimationFrame(raf); raf = 0; canvas.remove(); }

  let bg = null;
  function find(root, depth) {
    for (const e of root.querySelectorAll('home-assistant, home-assistant-main, ha-panel-lovelace, hui-root, hui-view-background')) {
      if (e.localName === 'hui-view-background') return e;
      const r = e.shadowRoot && depth < 8 && find(e.shadowRoot, depth + 1);
      if (r) return r;
    }
    return null;
  }
  function check() {
    const on = getComputedStyle(document.documentElement).getPropertyValue('--htp-rain').trim() === '1';
    if (!on) { if (raf) stop(); return; }
    if (!bg || !bg.isConnected) bg = find(document, 0);
    if (!bg) { if (raf) stop(); return; }
    const host = bg.shadowRoot || bg;
    if (canvas.parentNode !== host) host.appendChild(canvas);
    start();
  }
  // --- Game Day: the field is drawn once; only the ball moves, so it stays light on small devices ---
  const field = document.createElement('canvas');
  field.setAttribute('aria-hidden', 'true');
  field.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none';
  window.htpField = (cv, w, h) => {
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d'), gap = Math.max(96, w / 12), mid = w / 2, n = Math.ceil(mid / gap);
    for (let i = -n; i < n; i++) if (i % 2) { c.fillStyle = 'rgba(255,244,226,.022)'; c.fillRect(mid + i * gap, 0, gap, h); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = -n; i <= n; i++) {
      const x = Math.round(mid + i * gap);
      c.fillStyle = i ? 'rgba(255,244,226,.13)' : 'rgba(216,184,114,.42)'; c.fillRect(x - 1, 0, i ? 2 : 3, h);
      c.fillStyle = 'rgba(255,244,226,.16)';
      for (let k = 1; k < 5; k++) for (const y of [0, h * 0.36, h * 0.64, h - 12]) c.fillRect(Math.round(x + (k * gap) / 5), y, 1.5, 12);
      const yd = 50 - Math.abs(i) * 10;
      if (yd > 0) { c.fillStyle = 'rgba(216,184,114,.20)'; c.font = Math.round(gap * 0.3) + "px Graduate, Georgia, serif"; for (const [y, a] of [[h * 0.16, Math.PI], [h * 0.84, 0]]) { c.save(); c.translate(x, y); c.rotate(a); c.fillText(String(yd).split('').join(' '), 0, 0); c.restore(); } }
    }
    // stadium lights from the top corners
    for (const x of [0, w]) { const s = c.createRadialGradient(x, -30, 0, x, -30, Math.max(w, h) * 0.55); s.addColorStop(0, 'rgba(255,240,205,.30)'); s.addColorStop(0.25, 'rgba(255,226,170,.09)'); s.addColorStop(1, 'rgba(255,226,170,0)'); c.fillStyle = s; c.fillRect(0, 0, w, h); }
  };
  // --- random plays in chalk: a real formation of 11 against 11, with routes or a run; the main path is gold ---
  const rnd = (a, b) => a + Math.random() * (b - a), any = (a) => a[(Math.random() * a.length) | 0], lim = (x, a, b) => Math.min(b, Math.max(a, x));
  const ROUTES = { go: [[8.5, 0]], slant: [[1.5, 0], [4.6, -3.6]], out: [[4, 0], [4, 2.2]], dig: [[4.6, 0], [4.6, -5]], curl: [[5.4, 0], [4.4, -0.9]], post: [[5, 0], [9, -3.4]], corner: [[5, 0], [8.4, 2.4]], cross: [[1.5, -0.5], [3.2, -8]], flat: [[-0.4, 2.4], [1.4, 4.6]], wheel: [[-0.4, 3], [1.4, 5], [7, 5.3]] };
  // Defensive calls. Players: a b c e = line, w m s = linebackers, l r = corners, f g = safeties.
  // R = rush, B = blitz (gold), 1-5 = man coverage on that receiver counted across the field, or a zone from ZONES. Always 11 players.
  const ZONES = { half: [9, 0.5, 0.42, 1.5], third: [9, 0.68, 0.29, 1.5], mid: [9, 0, 0.29, 1.5], qtrOut: [8.6, 0.76, 0.21, 1.5], qtrIn: [8.6, 0.27, 0.21, 1.5], flat: [2.8, 0.8, 0.17, 1.2], hook: [4.7, 0.34, 0.17, 1.1], hole: [4.9, 0, 0.14, 1.1], pole: [8.2, 0, 0.13, 1.6] };
  const LINE = { a: 'R', b: 'R', c: 'R', e: 'R' };
  const CALLS = [
    ['COVER 0 BLITZ', { ...LINE, w: 'B', m: 'B', s: '4', l: '1', r: '5', f: '2', g: '3' }],
    ['COVER 1 MAN', { ...LINE, w: '2', m: '3', s: '4', l: '1', r: '5', f: 'mid', g: 'hole' }],
    ['COVER 2', { ...LINE, w: '-hook', m: 'hole', s: '+hook', l: '-flat', r: '+flat', f: '-half', g: '+half' }],
    ['TAMPA 2', { ...LINE, w: '-hook', m: 'pole', s: '+hook', l: '-flat', r: '+flat', f: '-half', g: '+half' }],
    ['COVER 3', { ...LINE, w: '-flat', m: '-hook', s: '+hook', l: '-third', r: '+third', f: 'mid', g: '+flat' }],
    ['COVER 4', { ...LINE, w: '-hook', m: 'hole', s: '+hook', l: '-qtrOut', r: '+qtrOut', f: '-qtrIn', g: '+qtrIn' }],
    ['COVER 6', { ...LINE, w: '-hook', m: 'hole', s: '+hook', l: '-qtrOut', r: '+flat', f: '-qtrIn', g: '+half' }],
    ['ZONE BLITZ', { ...LINE, e: '+hook', w: 'B', m: 'B', s: '+flat', l: '-third', r: '+third', f: 'mid', g: '-hook' }],
    ['DOUBLE A-GAP BLITZ', { ...LINE, w: 'A', m: 'B', s: '4', l: '1', r: '5', f: '2', g: '3' }],
    ['CORNER BLITZ', { ...LINE, w: '-hook', m: 'hole', s: '+hook', l: 'B', r: '+third', f: '-third', g: 'mid' }],
    ['SAFETY BLITZ', { ...LINE, w: '2', m: '3', s: '4', l: '1', r: '5', f: 'mid', g: 'B' }],
  ];
  let calls = [];
  const nextCall = () => { if (!calls.length) calls = CALLS.map((c) => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map((c) => c[1]); return calls.pop(); }; // every call once before any repeats
  // returns the pen strokes, in drawing order, for an area that starts at x0
  function makePlay(x0, w, h, call = Math.random() < 0.5 ? nextCall() : null) {
    const vis = w - x0, dir = any([1, -1]), side = any([1, -1]), d = lim(vis * 0.045, 12, 62), s = lim(h * 0.045, 9, 44), R = lim(s * 0.34, 3, 13);
    const line = Math.max(vis * rnd(0.3, 0.42), d * 4.8), lx = dir > 0 ? x0 + line : w - line, cy = h * rnd(0.46, 0.54), V = (h * 0.5) / s - 2, out = [];
    const P = (u, v) => [lx + dir * u * d, cy + v * s];
    const pen = (pts, o = {}) => out.push({ pts, color: '#fff4e2', width: Math.max(1.4, R * 0.22), ...o });
    const O = (u, v) => { const [x, y] = P(u, v), a0 = rnd(0, 6); pen(Array.from({ length: 19 }, (_, i) => { const a = a0 + (i / 18) * 6.6, q = R * (1 + 0.05 * Math.sin(a * 2 + a0)); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), { raw: 1 }); };
    const X = (u, v) => { const [x, y] = P(u, v), q = R * 0.95; for (const k of [1, -1]) pen([[x - q, y - q * k], [x + q, y + q * k]], { color: '#ff6a5a' }); };
    const path = (pts, o = {}) => { // starts at the edge of the circle; ends in an arrow, or a bar for a block
      const p = pts.map(([u, v]) => P(u, lim(v, -V, V))), a = Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]);
      p[0] = [p[0][0] + Math.cos(a) * R * 1.3, p[0][1] + Math.sin(a) * R * 1.3]; pen(p, o);
      const [x, y] = p[p.length - 1], [q, r] = p[p.length - 2], e = Math.atan2(y - r, x - q), z = R * 0.95, tip = (b) => [x + Math.cos(e + b) * z, y + Math.sin(e + b) * z];
      pen(o.block ? [tip(1.57), tip(-1.57)] : [tip(2.6), [x, y], tip(-2.6)], { ...o, dash: 0 });
    };
    const wide = V - 0.6, form = any(['i', 'gun', 'trips']);
    const men = form === 'i' ? [[-2.8, 0, 'b'], [-4.4, 0, 'b'], [-0.35, 3 * side, 's'], [-0.35, -wide, 'w'], [-0.9, wide, 'w']]
      : form === 'gun' ? [[-3.4, 1.7 * side, 'b'], [-0.9, wide * 0.62, 's'], [-0.9, -wide * 0.62, 's'], [-0.35, wide, 'w'], [-0.35, -wide, 'w']]
        : [[-3.4, -1.7 * side, 'b'], [-0.9, wide * 0.5 * side, 's'], [-0.35, wide * 0.75 * side, 's'], [-0.9, wide * side, 'w'], [-0.35, -wide * side, 'w']];
    const qb = form === 'i' ? -1.4 : -3.4;
    pen([P(0.3, -V), P(0.3, V)], { dash: 9, width: 1.4, color: '#d8b872' });
    for (const v of [0, -1, 1, -2, 2]) O(-0.35, v);
    O(qb, 0); for (const [u, v] of men) O(u, v);
    if (call) defence(call); else offence();
    function defence([name, job]) {
      const at = { a: [1.15, -3], b: [1.15, -1], c: [1.15, 1], e: [1.15, 3], w: [3.1, -3.4], m: [3.1, 0], s: [3.1, 3.4], l: [2.6, -wide], r: [2.6, wide], f: [6.8, -wide * 0.42], g: [6.8, wide * 0.42] };
      const gap = { a: -2.7, b: -1.5, c: 1.5, e: 2.7, w: -3.5, m: 0.5, s: 3.5, l: -4.2, r: 4.2, f: -3.5, g: 3.5 }, recv = [...men].sort((p, q) => p[1] - q[1]);
      const red = { color: '#ff6a5a' }, late = [];
      for (const k in at) X(...at[k]);
      for (const k in job) {
        const [u, v] = at[k], j = job[k];
        if (j === 'R' || j === 'B' || j === 'A') { const y = j === 'A' ? -0.5 : gap[k], p = [[u, v], [-0.35, y], [Math.min(-1, qb + 0.9), y * 0.45]]; if (j === 'R') path(p, red); else late.push(p); }
        else if (/^[1-5]$/.test(j)) { const m = recv[j - 1], L = Math.hypot((m[0] - u) * d, (m[1] - v) * s), z = Math.max(0.1, 1 - (R * 2) / L); path([[u, v], [u + (m[0] - u) * z, v + (m[1] - v) * z]], { dash: 6 }); }
        else {
          const g = j[0] === '-' ? -1 : 1, [zu, zv, zr, zd] = ZONES[j.replace(/^[-+]/, '')], c = [zu, zv * g * V], [cx, cz] = P(...c);
          if (Math.hypot((c[0] - u) * d, (c[1] - v) * s) > R * 3) path([[u, v], c], red);
          pen(Array.from({ length: 41 }, (_, i) => [cx + Math.cos((i / 40) * 6.2832) * zd * d, cz + Math.sin((i / 40) * 6.2832) * zr * V * s]), { raw: 1, dash: 9, color: '#d8b872' });
        }
      }
      for (const p of late) path(p, { color: '#ffd24a', width: Math.max(1.8, R * 0.3), curve: 1 });
      const size = Math.round(lim(s * 0.5, 7, 20)), half = name.length * size * 0.42 + 6, [px, ty] = P(-3.4, V * 0.62), tx = lim(px, x0 + half, w - half); pen([[tx, ty], [tx, ty]], { raw: 1, text: name, size, color: '#ffd24a' });
    }
    function offence() {
    const front = any([[[-3, -1, 1, 3], [-3.4, 0, 3.4]], [[-2, 0, 2], [-4.4, -1.5, 1.5, 4.4]], [[-3, -1, 1, 3], [-1.8, 1.8, wide * 0.55 * side]]]);
    for (const v of front[0]) X(1.15, v);
    for (const v of front[1]) X(3.1, v);
    for (const v of [-wide, wide]) X(2.6, v);
    for (const v of [-wide * 0.42, wide * 0.42]) X(6.8, v);
    const gold = { color: '#ffd24a', width: Math.max(1.8, R * 0.3) };
    for (const v of [0, -1, 1, -2, 2]) path([[-0.35, v], [0.7, v + rnd(-0.3, 0.3)]], { block: 1 });
    if (Math.random() < 0.35) { // run: the deepest back carries, everyone else blocks
      const back = men.reduce((a, b) => (b[0] < a[0] ? b : a)), hole = any([0.5, 1.5, 2.6, 4]) * side;
      for (const m of men) if (m !== back) path([[m[0], m[1]], m[2] === 'b' ? [0.9, hole + 0.5 * side] : [m[0] + 2, m[1] - Math.sign(m[1]) * 0.4]], { block: 1 });
      path([[back[0], back[1]], [-1.5, hole * 0.6], [0.8, hole], [3.6, hole + 0.6 * side], [8, hole + 2 * side]], { ...gold, curve: 1 });
    } else {
      const used = [], ends = men.map((m) => {
        const kinds = (m[2] === 'b' ? ['flat', 'wheel'] : m[2] === 'w' ? ['go', 'slant', 'dig', 'curl', 'post'] : ['out', 'corner', 'cross', 'dig', 'post', 'go']).filter((k) => !used.includes(k)), k = any(kinds), g = Math.sign(m[1]) || (used.length ? -side : side);
        used.push(k); return [[m[0], m[1]], ...ROUTES[k].map(([u, v]) => [u, m[1] + v * g])];
      });
      const main = (Math.random() * 5) | 0; let from = qb;
      if (form === 'i') { from = -3.6; path([[qb, 0], [from, 0.45]], { dash: 5 }); }
      ends.forEach((e, i) => i !== main && path(e)); path(ends[main], gold);
      const e = ends[main][ends[main].length - 1]; path([[from, 0], [e[0] - 0.5, lim(e[1], -V, V)]], { ...gold, dash: 8, width: 1.8 });
    }
    }
    // small steps with a slight wobble, so it looks drawn by hand
    return out.map((o) => {
      let p = o.pts;
      if (o.curve) { const q = [p[0]]; for (let i = 1; i < p.length - 1; i++) { const m = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2], a = q[q.length - 1]; for (let k = 1; k <= 8; k++) { const z = k / 8; q.push([0, 1].map((n) => (1 - z) ** 2 * a[n] + 2 * z * (1 - z) * p[i][n] + z * z * m[n])); } } q.push(p[p.length - 1]); p = q; }
      if (o.raw) return { ...o, pts: p };
      const q = [p[0]], ph = rnd(0, 6), am = Math.min(1.3, R * 0.12); let run = 0;
      for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], L = Math.hypot(bx - ax, by - ay) || 1, n = Math.max(1, Math.round(L / 6)); for (let k = 1; k <= n; k++) { const j = k === n ? 0 : am * Math.sin((run + (L * k) / n) / 17 + ph); q.push([ax + ((bx - ax) * k) / n - ((by - ay) / L) * j, ay + ((by - ay) * k) / n + ((bx - ax) / L) * j]); } run += L; }
      return { ...o, pts: q };
    });
  }
  const steps = (play) => play.flatMap((o) => { let run = 0; return o.pts.slice(1).map((b, i) => { const a = o.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); run += L; return { a, b, L, o, skip: o.dash && Math.floor(run / o.dash) % 2 }; }); });
  const ink = (c, s) => { if (s.skip) return; if (s.o.text) { c.fillStyle = s.o.color; c.font = s.o.size + 'px Graduate, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s.o.text, ...s.a); return; } c.strokeStyle = s.o.color; c.lineWidth = s.o.width; c.lineCap = 'round'; c.beginPath(); c.moveTo(...s.a); c.lineTo(...s.b); c.stroke(); };
  window.htpCalls = CALLS;
  window.htpPlay = (cv, alpha, call) => { const c = cv.getContext('2d'); c.save(); c.globalAlpha = alpha; for (const s of steps(makePlay(0, cv.width, cv.height, call))) ink(c, s); c.restore(); };
  const board = document.createElement('canvas');
  board.setAttribute('aria-hidden', 'true');
  board.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;transition:opacity 1.5s';
  const CHALK = 0.68;
  let boardRaf = 0, nextPlay = 0, boardSize = '';
  function wipe() { cancelAnimationFrame(boardRaf); boardRaf = 0; nextPlay = 0; boardSize = ''; board.remove(); }
  function newPlay(x0) {
    cancelAnimationFrame(boardRaf);
    board.width = window.innerWidth; board.height = window.innerHeight; board.style.opacity = CHALK;
    const c = board.getContext('2d'), list = steps(makePlay(x0, board.width, board.height));
    nextPlay = Infinity;
    if (still.matches) { list.forEach((s) => ink(c, s)); return; }
    const speed = list.reduce((n, s) => n + s.L, 0) / 9000; let i = 0, was = 0, owed = 0; // nine seconds to draw
    const draw = (now) => {
      owed += speed * Math.min(100, was ? now - was : 16); was = now;
      while (i < list.length && owed > 0) { owed -= list[i].L; ink(c, list[i++]); }
      if (i < list.length) boardRaf = requestAnimationFrame(draw); else { boardRaf = 0; nextPlay = Date.now() + 14000; }
    };
    boardRaf = requestAnimationFrame(draw);
  }
  function checkBoard(host) {
    const x0 = Math.max(0, Math.round((bg.parentElement || bg).getBoundingClientRect().left)), size = [window.innerWidth, window.innerHeight, x0].join();
    if (board.parentNode !== host) host.appendChild(board);
    if (size !== boardSize) { boardSize = size; newPlay(x0); return; }
    if (Date.now() < nextPlay) return;
    // rub it out, then draw another one
    nextPlay = Infinity; board.style.opacity = 0;
    setTimeout(() => { if (board.parentNode && boardSize === size) newPlay(x0); }, 1700);
  }
  const BALL = '<div style="position:absolute;right:52px;top:14px;width:190px;height:14px;border-radius:7px;background:linear-gradient(90deg,rgba(216,184,114,0),rgba(255,210,74,.75));filter:blur(3px)"></div>'
    + '<svg viewBox="0 0 72 42" width="72" height="42" style="position:relative;display:block"><defs><radialGradient id="htpb" cx=".45" cy=".3" r=".8"><stop offset="0" stop-color="#c8763a"/><stop offset=".6" stop-color="#8a4318"/><stop offset="1" stop-color="#4a1f08"/></radialGradient><clipPath id="htpc"><path d="M1 21Q18 1 36 1T71 21Q54 41 36 41T1 21Z"/></clipPath></defs>'
    + '<g clip-path="url(#htpc)"><rect width="72" height="42" fill="url(#htpb)"/><path d="M14 0Q19 21 14 42M58 0Q53 21 58 42" fill="none" stroke="#fff4e2" stroke-width="3.5"/><g class="l"><path d="M24 21H48M28 17v8M33 17v8M39 17v8M44 17v8" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></g></g></svg>';
  let passAt = 0, kicked = false;
  function pass(host) {
    const w = window.innerWidth, h = window.innerHeight, b = document.createElement('div'), back = Math.random() < 0.4;
    b.setAttribute('aria-hidden', 'true');
    b.style.cssText = 'position:fixed;left:0;top:0;width:72px;height:42px;pointer-events:none;will-change:transform' + (host === document.body ? ';z-index:9' : '');
    b.innerHTML = BALL; host.appendChild(b);
    const y0 = h * (0.55 + Math.random() * 0.3), top = h * (0.12 + Math.random() * 0.15), N = 30, at = (k) => [-260 + (w + 520) * k, y0 - (y0 - top) * 4 * k * (1 - k)];
    const frames = Array.from({ length: N + 1 }, (_, i) => { const k = i / N, [x, y] = at(k), [x2, y2] = at(k + 0.01), a = Math.atan2(y2 - y, x2 - x); return { transform: back ? `translate(${w - x}px,${y}px) scaleX(-1) rotate(${a}rad)` : `translate(${x}px,${y}px) rotate(${a}rad)` }; });
    b.querySelector('.l').animate([{ transform: 'translateY(-26px)' }, { transform: 'translateY(26px)' }], { duration: 260, iterations: Infinity });
    const fly = b.animate(frames, { duration: 2600 + w / 3, easing: 'linear' });
    fly.onfinish = fly.oncancel = () => b.remove();
    setTimeout(() => b.remove(), 6000);
  }
  let fieldSize = '';
  function checkField() {
    const on = getComputedStyle(document.documentElement).getPropertyValue('--htp-field').trim() === '1';
    if (!on) { if (field.parentNode) field.remove(); if (boardSize) wipe(); kicked = false; return; }
    if (!bg || !bg.isConnected) bg = find(document, 0);
    if (!bg) { field.remove(); wipe(); return; }
    const host = bg.shadowRoot || bg, size = window.innerWidth + 'x' + window.innerHeight + (document.fonts && document.fonts.check('20px Graduate') ? 'f' : '');
    if (field.parentNode !== host) host.appendChild(field);
    if (size !== fieldSize) { fieldSize = size; window.htpField(field, window.innerWidth, window.innerHeight); }
    checkBoard(host);
    if (still.matches || document.hidden) return;
    // the opening pass flies over the cards; later ones stay behind them
    if (!kicked) { kicked = true; passAt = Date.now() + 18000; pass(document.body); } else if (Date.now() > passAt) { passAt = Date.now() + 18000 + Math.random() * 14000; pass(host); }
  }
  setInterval(checkField, 1000);
  setTimeout(checkField, 0);

  window.addEventListener('resize', () => { if (raf) { size(); if (raf < 0) for (let i = 0; i < 90; i++) step(); } });
  setInterval(check, 1000);
  check();
})();
})();

// ===== header and panel cards =====
(() => {
// htp-hud-card: animated holographic HUD header for Home Assistant (spinning rings, clock, greeting, status readouts).
// type: custom:htp-hud-card; every option is in the README
const CSS = `
:host { display:block; }
ha-card { container-type:inline-size; }
ha-card { position:relative; overflow:hidden; padding:18px 20px; min-height:190px;
  background: radial-gradient(ellipse at 18% 50%, rgba(var(--htp-c1-rgb,0,212,255),.16), transparent 60%), rgba(var(--htp-bg-rgb,4,12,20),.82) !important;
  border:1px solid rgba(var(--htp-c1-rgb,0,212,255),.55); box-shadow:0 0 22px rgba(var(--htp-c1-rgb,0,212,255),.25), inset 0 0 40px rgba(var(--htp-c1-rgb,0,212,255),.08);
  font-family:var(--htp-body,'Rajdhani',Roboto,sans-serif); color:var(--htp-text,#d9f6ff); }
.scan { position:absolute; inset:0; pointer-events:none;
  background:repeating-linear-gradient(0deg, rgba(var(--htp-c1-rgb,0,212,255),.05) 0 1px, transparent 1px 3px); }
.sweep { position:absolute; left:0; right:0; height:60px; top:-60px; pointer-events:none;
  background:linear-gradient(180deg, transparent, rgba(var(--htp-c1-rgb,0,212,255),.10), transparent); animation:sweep 6s linear infinite; }
.corner { position:absolute; width:18px; height:18px; border:2px solid var(--htp-c1,#00d4ff); filter:drop-shadow(0 0 4px var(--htp-c1,#00d4ff)); }
.tl { top:6px; left:6px; border-right:none; border-bottom:none; }
.tr { top:6px; right:6px; border-left:none; border-bottom:none; }
.bl { bottom:6px; left:6px; border-right:none; border-top:none; }
.br { bottom:6px; right:6px; border-left:none; border-top:none; }
.wrap { position:relative; display:flex; gap:22px; align-items:center; }
.core { flex:0 0 170px; height:170px; position:relative; }
.core svg { width:100%; height:100%; overflow:visible; }
.spin { transform-origin:100px 100px; animation:spin linear infinite; }
.r1 { animation-duration:22s; } .r2 { animation-duration:14s; animation-direction:reverse; }
.r3 { animation-duration:9s; } .r4 { animation-duration:30s; animation-direction:reverse; }
.pulse { transform-origin:100px 100px; animation:pulse 3s ease-in-out infinite; }
.coretext { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; }
.coretext .v { font-family:var(--htp-head,'Orbitron',sans-serif); font-size:26px; font-weight:700; color:var(--htp-hi,#eaffff); text-shadow:0 0 10px var(--htp-c1,#00d4ff); }
.coretext .l { font-size:10px; letter-spacing:3px; color:var(--htp-c3,#7fd9f0); }
.info { flex:1; min-width:0; }
.tag { font-family:var(--htp-head,'Orbitron',sans-serif); font-size:11px; letter-spacing:4px; color:var(--htp-c1,#00d4ff); display:flex; align-items:center; gap:8px; }
.dot { width:7px; height:7px; border-radius:50%; background:var(--htp-ok,#00ffa3); box-shadow:0 0 8px var(--htp-ok,#00ffa3); animation:blink 1.6s infinite; }
.clock { font-family:var(--htp-head,'Orbitron',sans-serif); font-size:44px; font-weight:700; line-height:1.05; margin-top:4px;
  color:var(--htp-hi,#eaffff); text-shadow:0 0 14px rgba(var(--htp-c1-rgb,0,212,255),.9); letter-spacing:2px; }
.clock .s { font-size:20px; color:var(--htp-c3,#7fd9f0); margin-left:4px; }
.date { font-size:14px; letter-spacing:3px; color:var(--htp-dim,#7fb8cc); text-transform:uppercase; }
.greet { margin-top:6px; font-size:19px; font-weight:600; color:var(--htp-text,#d9f6ff); white-space:nowrap; overflow:hidden; border-right:2px solid var(--htp-c1,#00d4ff);
  width:fit-content; max-width:0; animation:type 1.8s steps(40,end) .3s forwards, caret .8s step-end infinite; }
.grid { margin-top:10px; display:grid; grid-template-columns:repeat(auto-fill, minmax(150px, 1fr)); gap:6px 14px; }
.row { display:flex; align-items:center; gap:8px; font-size:14px; border-left:2px solid rgba(var(--htp-c1-rgb,0,212,255),.5); padding:2px 0 2px 8px;
  background:linear-gradient(90deg, rgba(var(--htp-c1-rgb,0,212,255),.08), transparent); opacity:0; animation:fadein .5s forwards; }
.row b { font-weight:600; color:var(--htp-hi,#eaffff); margin-left:auto; text-align:right; }
.row.warn { border-left-color:var(--htp-warn,#ffb000); } .row.warn b { color:var(--htp-warn,#ffb000); }
.row.ok b { color:var(--htp-ok,#00ffa3); }
.row span { color:var(--htp-dim,#7fb8cc); letter-spacing:1px; text-transform:uppercase; font-size:12px; }
@keyframes spin { to { transform:rotate(360deg); } }
@keyframes pulse { 0%,100% { opacity:.55; transform:scale(.94); } 50% { opacity:1; transform:scale(1.04); } }
@keyframes blink { 50% { opacity:.25; } }
@keyframes sweep { to { top:100%; } }
@keyframes type { to { max-width:100%; } }
@keyframes caret { 50% { border-color:transparent; } }
@keyframes fadein { to { opacity:1; } }
.vac { position:absolute; top:14px; right:20px; z-index:3; display:none; align-items:center; gap:6px; font-family:var(--htp-head,'Orbitron',sans-serif); font-size:10px; letter-spacing:2px; padding:6px 10px;
  color:var(--htp-c3,#7fd9f0); background:rgba(var(--htp-c1-rgb,0,212,255),.06); border:1px solid rgba(var(--htp-c1-rgb,0,212,255),.45); border-radius:2px; cursor:pointer; text-transform:uppercase; transition:all .2s; }
.vac.show { display:flex; }
.vac ha-icon { --mdc-icon-size:16px; display:flex; }
.vac:hover { box-shadow:0 0 10px rgba(var(--htp-c1-rgb,0,212,255),.5); }
.vac.on { color:var(--htp-warn,#ffb000); border-color:var(--htp-warn,#ffb000); background:rgba(var(--htp-warn-rgb,255,176,0),.10); animation:vacglow 2s ease-in-out infinite; }
.vac.arm { color:#fff; border-color:var(--htp-err,#ff5a5a); background:rgba(var(--htp-err-rgb,255,90,90),.15); }
@keyframes vacglow { 0%,100% { box-shadow:0 0 6px rgba(var(--htp-warn-rgb,255,176,0),.4); } 50% { box-shadow:0 0 20px rgba(var(--htp-warn-rgb,255,176,0),.95); } }
.gh { position:absolute; top:50px; right:20px; z-index:2; display:none; align-items:center; gap:18px; padding:8px 16px 8px 14px; cursor:pointer;
  border-left:2px solid rgba(var(--htp-ok-rgb,0,255,163),.6); background:linear-gradient(90deg, rgba(var(--htp-ok-rgb,0,255,163),.08), transparent); transition:box-shadow .2s; }
.gh.show { display:flex; } .gh:hover { box-shadow:0 0 12px rgba(var(--htp-ok-rgb,0,255,163),.3); }
.gh ha-icon { --mdc-icon-size:30px; color:var(--htp-ok,#00ffa3); filter:drop-shadow(0 0 6px rgba(var(--htp-ok-rgb,0,255,163),.7)); display:flex; }
.gh .t { font-family:var(--htp-head,'Orbitron',sans-serif); font-size:34px; font-weight:700; line-height:1; color:var(--htp-hi,#eaffff); text-shadow:0 0 12px rgba(var(--htp-ok-rgb,0,255,163),.8); }
.gh .l { font-family:var(--htp-head,'Orbitron',sans-serif); font-size:10px; letter-spacing:3px; color:var(--htp-ok,#00ffa3); margin-bottom:4px; }
.gh .kv { display:flex; flex-direction:column; gap:3px; font-size:13px; }
.gh .kv span { color:var(--htp-dim,#7fb8cc); letter-spacing:1px; text-transform:uppercase; font-size:11px; margin-right:8px; }
.gh .kv b { color:var(--htp-hi,#eaffff); font-weight:600; }
.gh .kv .ago { color:var(--htp-dim,#7fb8cc); font-size:11px; letter-spacing:1px; }
.gh.cold { border-left-color:var(--htp-warn,#ffb000); } .gh.cold .t { color:var(--htp-warn,#ffb000); text-shadow:0 0 12px rgba(var(--htp-warn-rgb,255,176,0),.8); }
.gh.stale .t, .gh.stale .kv b { opacity:.55; }
@container (max-width:860px) { .gh { display:none !important; } }
@container (max-width:560px) { .wrap { flex-direction:column; } .core { flex-basis:150px; height:150px; width:150px; } .clock { font-size:36px; } .info { width:100%; } }

ha-card { border-style:solid; border-width:var(--htp-bt,1px) var(--htp-br,1px) var(--htp-bb,1px) var(--htp-bl,1px); border-color:var(--htp-frame,rgba(var(--htp-c1-rgb,0,212,255),.55)); border-radius:var(--htp-radius,2px); }
.corner { display:var(--htp-corner,block); } .scan, .sweep { display:var(--htp-scan,block); }
.tt::after { content:var(--htp-tag,"HOME HUD \\00b7  ALL SYSTEMS ONLINE"); }
@container style(--htp-btn: pills) {
  .btn, .alloff, .vac, .chip, .eb, button.x, .btns button { border-radius:999px; text-transform:uppercase; }
  .btn:not(.go, .warnb, .ghost, .chg), .alloff:not(.arm), .vac:not(.on, .arm), button.chip:not(.on), button:not([class]) { background:#465785; border-color:#465785; color:#fff; }
  .btn:not(.go, .warnb, .ghost, .chg):hover, .alloff:not(.arm):hover, .vac:not(.on, .arm):hover, button.chip:not(.on):hover, button:not([class]):hover { background:#759de2; border-color:#759de2; color:#000; }
  button:not([class]) { border-radius:999px; text-transform:uppercase; }
}
`;

function ticks(n, r1, r2) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    s += `<line x1="${100 + r1 * Math.cos(a)}" y1="${100 + r1 * Math.sin(a)}" x2="${100 + r2 * Math.cos(a)}" y2="${100 + r2 * Math.sin(a)}"/>`;
  }
  return s;
}

const CORE_SVG = `
<svg viewBox="0 0 200 200">
  <defs>
    <radialGradient id="g"><stop offset="0" stop-color="var(--htp-c2,#7cf9ff)" stop-opacity=".55"/><stop offset=".6" stop-color="var(--htp-c1,#00d4ff)" stop-opacity=".12"/><stop offset="1" stop-color="var(--htp-c1,#00d4ff)" stop-opacity="0"/></radialGradient>
    <filter id="glow"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <g filter="url(#glow)" fill="none" stroke="var(--htp-c1,#00d4ff)">
    <g class="spin r4" stroke-opacity=".45" stroke-width="1">${ticks(72, 92, 97)}</g>
    <circle cx="100" cy="100" r="88" stroke-opacity=".35" stroke-width="1"/>
    <g class="spin r1"><circle cx="100" cy="100" r="80" stroke-width="3" stroke-dasharray="90 36 20 36" stroke-linecap="round"/></g>
    <g class="spin r2"><circle cx="100" cy="100" r="68" stroke-width="1.5" stroke-dasharray="4 6" stroke-opacity=".8"/></g>
    <g class="spin r3"><circle cx="100" cy="100" r="58" stroke-width="5" stroke-dasharray="40 50" stroke="var(--htp-c2,#7cf9ff)" stroke-opacity=".75"/></g>
    <g class="spin r2" stroke="var(--htp-warn,#ffb000)" stroke-width="2"><path d="M100 26 a74 74 0 0 1 52 21.7"/></g>
    <circle cx="100" cy="100" r="47" stroke-opacity=".6"/>
  </g>
  <circle class="pulse" cx="100" cy="100" r="46" fill="url(#g)"/>
</svg>`;


// Round temperature gauge per theme (--htp-core: warp | code | arc | ball). HUD Blue and any theme without it keep CORE_SVG.
const around = (n, f) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(i * 360) / n} 100 100)">${f(i)}</g>`).join('');

const WARP_CORE = (() => {
  // a tall glowing column between metal struts; light runs from both ends into the wide reaction chamber
  const seg = [0, 1, 2, 3, 4, 5].map((i) => [9 + i * 9.6, 191 - i * 9.6 - 8].map((y) => `<rect class="wseg" style="animation-delay:${(i * 0.13).toFixed(2)}s" x="74" y="${y.toFixed(1)}" width="52" height="8" rx="3"/>`).join('')).join('');
  const band = [0, 1, 2, 3, 4, 5].map((i) => [17.4 + i * 9.6, 181.4 - i * 9.6].map((y) => `<rect x="70" y="${y.toFixed(1)}" width="60" height="1.4"/>`).join('')).join('');
  const side = [0, 1, 2].map((i) => [31 - i * 12, 159 + i * 12].map((x) => `<rect class="wcon" style="animation-delay:${((2 - i) * 0.18).toFixed(2)}s" x="${x}" y="97" width="10" height="6" rx="3"/>`).join('')).join('');
  return `<svg class="cx warp" viewBox="0 0 200 200"><defs>
    <linearGradient id="wt" x1="0" x2="1"><stop offset="0" stop-color="#1b62b8"/><stop offset=".5" stop-color="#d9f3ff"/><stop offset="1" stop-color="#1b62b8"/></linearGradient>
    <linearGradient id="wm" x1="0" x2="1"><stop offset="0" stop-color="#39334a"/><stop offset=".5" stop-color="#b9afcb"/><stop offset="1" stop-color="#39334a"/></linearGradient>
    <linearGradient id="ww" x1="0" x2="1"><stop offset="0" stop-color="#7cc8ff"/><stop offset=".2" stop-color="#0d4a94"/><stop offset=".5" stop-color="#072449"/><stop offset=".8" stop-color="#0d4a94"/><stop offset="1" stop-color="#7cc8ff"/></linearGradient>
    <radialGradient id="wh"><stop offset="0" stop-color="#4aa8ff" stop-opacity=".5"/><stop offset="1" stop-color="#4aa8ff" stop-opacity="0"/></radialGradient>
    <filter id="wf" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <ellipse class="wrim" cx="100" cy="100" rx="98" ry="100" fill="url(#wh)"/>
    <g fill="#1c1826" stroke="#6b5b85" stroke-width="1"><rect x="2" y="93" width="196" height="14" rx="6"/><rect x="68" y="4" width="64" height="192"/></g>
    <g filter="url(#wf)" fill="url(#wt)">${seg}</g><g fill="#2b2538">${band}</g>
    <g fill="url(#wm)"><rect x="60" y="4" width="7" height="192" rx="2"/><rect x="133" y="4" width="7" height="192" rx="2"/><path d="M50 0h100l-8 7H58zM50 200h100l-8 -7H58z"/></g>
    <g filter="url(#wf)" fill="#ff9a4d">${side}</g>
    <path d="M52 64h96l14 13v46l-14 13H52l-14 -13V77z" fill="#1c1826" stroke="url(#wm)" stroke-width="3"/>
    <g fill="url(#wm)"><rect x="50" y="66" width="100" height="6" rx="2"/><rect x="50" y="128" width="100" height="6" rx="2"/></g>
    <rect class="wrim" x="46" y="76" width="108" height="48" rx="8" fill="url(#ww)" stroke="#9fd8ff" stroke-width="2" filter="url(#wf)"/></svg>`;
})();

const CODE_CORE = (() => {
  const G = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホ0123456789Z:=*+';
  const ring = (id, r, size, cls, op) => { const n = Math.floor((2 * Math.PI * r) / (size * 1.12)); let s = ''; for (let i = 0; i < n; i++) s += G[(i * 17 + r * 7) % G.length]; return `<path id="${id}" d="M${100 - r} 100a${r} ${r} 0 0 1 ${2 * r} 0a${r} ${r} 0 0 1 ${-2 * r} 0" fill="none"/><g class="spin ${cls}" opacity="${op}"><text font-size="${size}" textLength="${(2 * Math.PI * r).toFixed(0)}"><textPath href="#${id}">${s}</textPath></text></g>`; };
  return `<svg class="cx code" viewBox="0 0 200 200"><defs><radialGradient id="mg"><stop offset="0" stop-color="#00ff41" stop-opacity=".28"/><stop offset="1" stop-color="#00ff41" stop-opacity="0"/></radialGradient>
    <filter id="mf"><feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <circle class="pulse" cx="100" cy="100" r="60" fill="url(#mg)"/>
    <g fill="#00ff41" font-family="'MS Gothic','Noto Sans Mono CJK JP',monospace" filter="url(#mf)">${ring('m1', 87, 12, 'r4', 0.5)}${ring('m2', 70, 13, 'r2', 0.8)}<g fill="#b6ffc8">${ring('m3', 53, 11, 'r1', 0.95)}</g></g>
    <g fill="none" stroke="#00ff41"><circle cx="100" cy="100" r="47" stroke-opacity=".55" stroke-dasharray="2 4"/><g class="spin r3"><circle cx="100" cy="100" r="82.5" stroke-width="1.5" stroke-dasharray="60 458" stroke="#b6ffc8"/></g></g></svg>`;
})();

const ARC_CORE = `<svg class="cx arc" viewBox="0 0 200 200"><defs>
    <radialGradient id="ig"><stop offset="0" stop-color="#e9fbff" stop-opacity=".35"/><stop offset=".55" stop-color="#8fe6ff" stop-opacity=".22"/><stop offset="1" stop-color="#57cfff" stop-opacity="0"/></radialGradient>
    <linearGradient id="ic" x1="0" x2="1"><stop offset="0" stop-color="#7a3d12"/><stop offset=".5" stop-color="#ffcf7a"/><stop offset="1" stop-color="#7a3d12"/></linearGradient>
    <filter id="if" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <circle cx="100" cy="100" r="95" fill="#1c0a08" stroke="#c9921f" stroke-width="3"/><circle cx="100" cy="100" r="89" fill="none" stroke="#a3201a" stroke-width="4"/>
    <circle class="ihum" cx="100" cy="100" r="70" fill="none" stroke="#a8ecff" stroke-width="15" filter="url(#if)"/>
    ${around(10, () => '<path d="M87 14h26l-4 33h-18z" fill="#2a1410" stroke="#c9921f" stroke-width="1"/><g stroke="url(#ic)" stroke-width="3.4"><path d="M88.500 20h23M89 25.500h22M89.500 31h21M90 36.500h20M90.500 42h19"/></g>')}
    <g class="spin r4" fill="none" stroke="#ffd27a" stroke-width="1.500" stroke-dasharray="3 5"><circle cx="100" cy="100" r="84"/></g>
    <circle cx="100" cy="100" r="49" fill="#0b1417" stroke="#c9921f" stroke-width="2"/><circle cx="100" cy="100" r="45" fill="none" stroke="#c8f4ff" stroke-width="2.500" filter="url(#if)"/>
    <circle class="pulse" cx="100" cy="100" r="44" fill="url(#ig)"/></svg>`;

const BALL_CORE = `<svg class="cx ball" viewBox="0 0 200 200"><defs>
    <radialGradient id="bg" cx=".5" cy=".28" r=".75"><stop offset="0" stop-color="#b5652c"/><stop offset=".55" stop-color="#7a3712"/><stop offset="1" stop-color="#351405"/></radialGradient>
    <clipPath id="bc"><path d="M22 100Q58 47 100 47T178 100Q142 153 100 153T22 100Z"/></clipPath>
    <filter id="bf" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.800" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <circle cx="100" cy="100" r="93" fill="#1a0506" stroke="#aa0000" stroke-width="10"/><circle cx="100" cy="100" r="86" fill="none" stroke="#d8b872" stroke-width="1.500"/><circle cx="100" cy="100" r="99" fill="none" stroke="#d8b872" stroke-width="1.500"/>
    <g fill="#ffe9b8" filter="url(#bf)">${around(24, (i) => `<circle class="bulb" style="animation-delay:${((i % 6) * 0.2).toFixed(1)}s" cx="100" cy="7" r="2.600"/>`)}</g>
    <g class="spin r1" fill="none" stroke="#d8b872" stroke-width="2.500" stroke-linecap="round"><path d="M100 21a79 79 0 0 1 56 23M100 179a79 79 0 0 1 -56 -23"/></g>
    <g class="rock"><g clip-path="url(#bc)"><rect x="20" y="44" width="160" height="112" fill="url(#bg)"/><path d="M50 40Q63 100 50 160M150 40Q137 100 150 160" fill="none" stroke="#fff4e2" stroke-width="7"/></g>
    <path d="M22 100Q58 47 100 47T178 100Q142 153 100 153T22 100Z" fill="none" stroke="#d8b872" stroke-opacity=".7" stroke-width="1.500"/>
    <path d="M78 63H122M84 58v10M92 58v10M100 58v10M108 58v10M116 58v10" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/></g></svg>`;

const THEME_CORES = WARP_CORE + CODE_CORE + ARC_CORE + BALL_CORE;
const THEME_CORES_CSS = `
.core .cx { display:none; }
${['warp', 'code', 'arc', 'ball'].map((k) => `@container style(--htp-core: ${k}) { .core > svg:first-child { display:none; } .core .cx.${k} { display:block; } }`).join('\n')}
@container style(--htp-core: warp) { .coretext .v { color:#fff; font-size:25px; line-height:1; text-shadow:0 0 9px #58b4ff; } .coretext .l { color:#cfe9ff; font-size:9px; letter-spacing:1.5px; } }
@container style(--htp-core: code) { .coretext .v { font-size:25px; } .coretext .l { font-size:9px; letter-spacing:1px; } }
@container style(--htp-core: arc) { .coretext .v { color:#f2fdff; font-size:24px; text-shadow:0 0 10px #6fdcff; } .coretext .l { color:#a8ecff; font-size:8.5px; letter-spacing:1.5px; } }
@container style(--htp-core: ball) { .coretext { padding-top:10px; box-sizing:border-box; } .coretext .v { color:#fff; font-size:27px; line-height:1.1; text-shadow:0 2px 3px #2a0d02; } .coretext .l { color:#ffe9b8; letter-spacing:1.5px; text-shadow:0 1px 2px #2a0d02; } }
.wseg { opacity:.85; animation:wrun 1.5s linear infinite; } .wcon { opacity:.8; animation:wrun 1.5s linear infinite; } .wrim { animation:whum 1.5s ease-in-out infinite; }
.ihum { opacity:.85; animation:whum 3s ease-in-out infinite; } .bulb { animation:wrun 1.2s linear infinite; } .rock { transform-origin:100px 100px; animation:rock 5s ease-in-out infinite; }
@keyframes wrun { 0% { opacity:1; } 60%,100% { opacity:.22; } }
@keyframes whum { 0%,100% { opacity:.72; } 50% { opacity:1; } }
@keyframes rock { 0%,100% { transform:rotate(-5deg); } 50% { transform:rotate(5deg); } }
`;

// Outside temperature at the location set in Home Assistant, used when no `outside` entity is chosen.
// Asks open-meteo.com at most every 15 minutes, with the location rounded to 2 decimals.
const GEO = { key: '', next: 0, value: null, cards: new Set() };
function geoTemp(hass, card) {
  const { latitude: lat, longitude: lon, unit_system: units } = hass.config || {};
  if (typeof lat !== 'number' || typeof lon !== 'number' || (!lat && !lon)) return null;
  GEO.cards.add(card);
  const unit = units && units.temperature === '\u00B0F' ? 'fahrenheit' : 'celsius';
  const key = `latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=temperature_2m&temperature_unit=${unit}`;
  if (GEO.key !== key) Object.assign(GEO, { key, next: 0, value: null });
  if (Date.now() >= GEO.next) {
    GEO.next = Date.now() + 15 * 60000;
    fetch(`https://api.open-meteo.com/v1/forecast?${key}`, { referrerPolicy: 'no-referrer' })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((d) => { if (GEO.key === key) { GEO.value = d.current.temperature_2m; GEO.cards.forEach((c) => { if (c.isConnected) c.hass = c._hass; else GEO.cards.delete(c); }); } })
      .catch(() => { GEO.next = Date.now() + 5 * 60000; });
  }
  return GEO.value;
}

class HtpHudCard extends HTMLElement {
  setConfig(config) {
    this._config = { locks: [], people: [], ...config };
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `<style>${CSS}${THEME_CORES_CSS}
.row.click { cursor:pointer; } .row.click:hover { border-color:rgba(var(--htp-ok-rgb,0,255,163),.6); box-shadow:0 0 10px rgba(var(--htp-c1-rgb,0,212,255),.35); }</style>
      <ha-card>
        <div class="scan"></div><div class="sweep"></div>
        <i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>
        <button class="vac" id="vac" title="House Sitter: tap twice to switch"><ha-icon icon="mdi:airplane"></ha-icon><span id="vact">Vacation</span></button>
        <div class="gh" id="gh" ><ha-icon icon="${(this._config.climate_box || {}).icon || 'mdi:thermometer'}"></ha-icon><div><div class="l">${(this._config.climate_box || {}).name || 'SENSOR'}</div><div class="t" id="ght">--</div></div><div class="kv" id="ghk"></div></div>
        <div class="wrap">
          <div class="core">${CORE_SVG}${THEME_CORES}<div class="coretext"><div class="v" id="out">--</div><div class="l">OUTSIDE</div></div></div>
          <div class="info">
            <div class="tag"><i class="dot"></i><span class="tt"></span></div>
            <div class="clock" id="clock"></div>
            <div class="date" id="date"></div>
            <div class="greet" id="greet"></div>
            <div class="grid" id="grid"></div>
          </div>
        </div>
      </ha-card>`;
    this._rendered = '';
    this.shadowRoot.getElementById('vac').addEventListener('click', (ev) => {
      ev.stopPropagation();
      const ent = this._sitter();
      if (!ent || !this._hass) return;
      if (!this._vacArm) {
        this._vacArm = true;
        this._vacUpdate();
        clearTimeout(this._vacTimer);
        this._vacTimer = setTimeout(() => { this._vacArm = false; this._vacUpdate(); }, 4000);
        return;
      }
      this._vacArm = false;
      clearTimeout(this._vacTimer);
      this._hass.callService('switch', 'toggle', { entity_id: ent });
    });
    this.shadowRoot.getElementById('gh').addEventListener('click', () => {
      const e = (this._config.climate_box || {}).temperature;
      if (e) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: e }, bubbles: true, composed: true }));
    });
    this.shadowRoot.getElementById('grid').addEventListener('click', (ev) => {
      const row = ev.composedPath().find((n) => n.dataset && n.dataset.entity);
      if (row) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: row.dataset.entity }, bubbles: true, composed: true }));
    });
  }

  connectedCallback() { this._tick(); this._timer = setInterval(() => this._tick(), 1000); }
  disconnectedCallback() { clearInterval(this._timer); }

  _tick() {
    const root = this.shadowRoot;
    if (!root) return;
    const now = new Date();
    const hm = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/i, '');
    const ampm = now.getHours() < 12 ? 'AM' : 'PM';
    root.getElementById('clock').innerHTML = `${hm}<span class="s">${String(now.getSeconds()).padStart(2, '0')} ${ampm}</span>`;
    root.getElementById('date').textContent = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }

  // The House Sitter switch, or nothing when House Sitter is not installed.
  _sitter() {
    const ents = this._hass && this._hass.entities;
    if (!ents || this._config.vacation === false) return undefined;
    if (ents !== this._sitterIn) {
      this._sitterIn = ents;
      this._sitterId = Object.keys(ents).find((id) => id.startsWith('switch.') && ents[id].platform === 'house_sitter');
    }
    return this._sitterId;
  }

  _vacUpdate() {
    const root = this.shadowRoot, ent = this._sitter(), b = root && root.getElementById('vac');
    if (!b) return;
    const s = ent && this._hass && this._hass.states[ent];
    b.classList.toggle('show', !!s);
    if (!s) return;
    const on = s.state === 'on';
    b.classList.toggle('on', on && !this._vacArm);
    b.classList.toggle('arm', !!this._vacArm);
    const label = this._vacArm ? (on ? 'Tap to end' : 'Tap to start') : (on ? 'Vacation on' : 'Vacation');
    const sp = root.getElementById('vact');
    if (sp.textContent !== label) sp.textContent = label;
    b.querySelector('ha-icon').setAttribute('icon', on ? 'mdi:airplane-takeoff' : 'mdi:airplane');
  }

  set hass(hass) {
    this._hass = hass;
    this._vacUpdate();
    const c = this._config;
    const root = this.shadowRoot;
    if (!root) return;
    const st = (e) => hass.states[e];
    const num = (v) => (v === undefined || v === null || isNaN(parseFloat(v)) ? null : Math.round(parseFloat(v)));
    const out = c.outside && st(c.outside);
    const outV = num(!c.outside ? geoTemp(hass, this) : !out ? null : c.outside.startsWith('weather.') ? out.attributes.temperature : out.state);
    root.getElementById('out').textContent = outV === null ? '--' : `${outV}°`;
    const gc = c.climate_box || {}, gt = gc.temperature && st(gc.temperature), gh = root.getElementById('gh');
    gh.classList.toggle('show', !!gt);
    if (gt) {
      const tv = num(gt.state), hv = gc.humidity && st(gc.humidity) ? num(st(gc.humidity).state) : null, bv = gc.battery && st(gc.battery) ? num(st(gc.battery).state) : null;
      const age = (Date.now() - new Date(gt.last_updated).getTime()) / 60000;
      const ago = age < 1.5 ? 'just now' : age < 90 ? `${Math.round(age)} min ago` : `${Math.round(age / 60)} h ago`;
      const tt = tv === null ? '--' : `${tv}\u00B0`;
      const ghT = root.getElementById('ght');
      if (ghT.textContent !== tt) ghT.textContent = tt;
      gh.classList.toggle('cold', tv !== null && tv <= 36);
      gh.classList.toggle('stale', tv === null || age > 300);
      const kv = `${hv === null ? '' : `<div><span>Humidity</span><b>${hv}%</b></div>`}${bv === null ? '' : `<div><span>Battery</span><b>${bv}%</b></div>`}<div class="ago">updated ${ago}</div>`;
      const ghK = root.getElementById('ghk');
      if (ghK.innerHTML !== kv) ghK.innerHTML = kv;
    }
    const h = new Date().getHours();
    const uid = hass.user && hass.user.id;
    const me = Object.values(hass.states).find((s) => s.entity_id.startsWith('person.') && s.attributes.user_id === uid);
    const first = (c.name || (me && me.attributes.friendly_name) || (hass.user && hass.user.name) || '').split(' ')[0];
    const greet = `${h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}${first ? ', ' + first : ''}.`;
    const g = root.getElementById('greet');
    if (g.textContent !== greet) g.textContent = greet;
    const rows = [];
    const cl = st(c.climate);
    if (cl) {
      const cur = num(cl.attributes.current_temperature);
      rows.push(['Inside', cur === null ? '--' : `${cur}°`, '']);
      rows.push(['HVAC', (cl.attributes.hvac_action || cl.state).replace(/_/g, ' '), '']);
    }
    if (c.locks.length) {
      const open = c.locks.filter((e) => st(e) && st(e).state !== 'locked');
      rows.push(['Doors', open.length ? `${open.length} unlocked` : 'Secured', open.length ? 'warn' : 'ok']);
    }
    for (const p of c.people) {
      const s = st(p);
      if (!s) continue;
      const name = (s.attributes.friendly_name || p).split(' ')[0];
      const work = (c.work || {})[p];
      const val = s.state === 'home' ? 'Home' : s.state === 'not_home' ? 'Away' : s.state === work ? 'Work' : s.state;
      rows.push([name, val, s.state === 'home' ? 'ok' : '', p]);
    }
    if (c.battery && st(c.battery)) {
      const tb = num(st(c.battery).state);
      const chg = c.battery_charging && st(c.battery_charging) && st(c.battery_charging).state === 'on';
      rows.push([c.battery_name || 'Battery', tb === null ? 'Offline' : `${Math.round(tb)}%${chg ? ' ⚡' : ''}`, tb === null || tb <= 25 ? 'warn' : chg ? 'ok' : '', c.battery]);
    }
    if (c.alarm && st(c.alarm)) {
      const a = st(c.alarm).state;
      rows.push(['Alarm', a.replace(/_/g, ' '), a === 'triggered' ? 'warn' : a.startsWith('armed') ? 'ok' : '']);
    }
    const html = rows.map(([k, v, cls, ent], i) => `<div class="row ${cls}${ent ? ' click' : ''}"${ent ? ` data-entity="${ent}" title="Open ${k}"` : ''} style="animation-delay:${0.6 + i * 0.12}s"><span>${k}</span><b>${v}</b></div>`).join('');
    if (html !== this._rendered) {
      const grid = root.getElementById('grid');
      grid.innerHTML = this._rendered ? html.replace(/animation-delay:[^"]+/g, 'animation:none;opacity:1') : html;
      this._rendered = html;
    }
  }

  getCardSize() { return 4; }
  getGridOptions() { return { columns: 'full', min_rows: 3 }; }
}

customElements.define('htp-hud-card', HtpHudCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'htp-hud-card', name: 'HUD Header', description: 'Animated holographic HUD header' });

// ---------------------------------------------------------------------------
// htp-panel-card: a HUD frame that groups other cards under one title.
// type: custom:htp-panel-card; title, icon, code (optional), show_active (default true), cards: [...]
// ---------------------------------------------------------------------------
const PANEL_CSS = `
:host { display:block; }
ha-card { position:relative; overflow:hidden; padding:12px 14px 14px; height:100%; box-sizing:border-box;
  background: linear-gradient(160deg, rgba(var(--htp-c1-rgb,0,212,255),.10), transparent 40%), rgba(var(--htp-bg-rgb,4,12,20),.82) !important;
  border:1px solid rgba(var(--htp-c1-rgb,0,212,255),.45); border-radius:2px;
  box-shadow:0 0 20px rgba(var(--htp-c1-rgb,0,212,255),.18), inset 0 0 32px rgba(var(--htp-c1-rgb,0,212,255),.06); font-family:var(--htp-body,'Rajdhani',Roboto,sans-serif); }
.scan { position:absolute; inset:0; pointer-events:none; background:repeating-linear-gradient(0deg, rgba(var(--htp-c1-rgb,0,212,255),.04) 0 1px, transparent 1px 3px); }
.sweep { position:absolute; left:0; right:0; height:50px; top:-50px; pointer-events:none;
  background:linear-gradient(180deg, transparent, rgba(var(--htp-c1-rgb,0,212,255),.07), transparent); animation:sweep 9s linear infinite; animation-delay:var(--delay, 0s); }
.corner { position:absolute; width:14px; height:14px; border:2px solid var(--htp-c1,#00d4ff); filter:drop-shadow(0 0 4px var(--htp-c1,#00d4ff)); z-index:2; }
.tl { top:4px; left:4px; border-right:none; border-bottom:none; } .tr { top:4px; right:4px; border-left:none; border-bottom:none; }
.bl { bottom:4px; left:4px; border-right:none; border-top:none; } .br { bottom:4px; right:4px; border-left:none; border-top:none; }
.head { position:relative; display:flex; align-items:center; gap:10px; margin:2px 4px 12px; }
.ring { width:28px; height:28px; flex:0 0 28px; position:relative; }
.ring svg { width:100%; height:100%; animation:spin 8s linear infinite; }
.ring ha-icon { position:absolute; inset:0; margin:auto; width:14px; height:14px; --mdc-icon-size:14px; color:var(--htp-c2,#7cf9ff); display:flex; }
.title { font-family:var(--htp-head,'Orbitron',sans-serif); font-size:13px; font-weight:700; letter-spacing:3px; text-transform:uppercase;
  color:var(--htp-c1,#00d4ff); text-shadow:0 0 8px rgba(var(--htp-c1-rgb,0,212,255),.7); white-space:nowrap; }
.line { flex:1; height:1px; background:linear-gradient(90deg, rgba(var(--htp-c1-rgb,0,212,255),.7), rgba(var(--htp-c1-rgb,0,212,255),.05)); position:relative; }
.line::after { content:''; position:absolute; top:-1px; width:30px; height:3px; background:var(--htp-c2,#7cf9ff); box-shadow:0 0 6px var(--htp-c2,#7cf9ff); animation:scan 4s ease-in-out infinite alternate; }
.title { min-width:0; overflow:hidden; text-overflow:ellipsis; }
.line { min-width:36px; }
.meta { flex-shrink:0; font-size:11px; letter-spacing:2px; color:var(--htp-dim,#7fb8cc); white-space:nowrap; text-transform:uppercase; }
.meta b { color:var(--htp-ok,#00ffa3); font-weight:600; }
.body { position:relative; display:grid; grid-template-columns:repeat(12, 1fr); gap:8px;
  --ha-card-background: linear-gradient(90deg, rgba(var(--htp-c1-rgb,0,212,255),.07), rgba(var(--htp-c1-rgb,0,212,255),.02));
  --ha-card-border-color: rgba(var(--htp-c1-rgb,0,212,255),.18); --ha-card-box-shadow: none; --ha-card-border-radius: var(--htp-tile-radius,2px); }
.body > * { grid-column: span var(--span, 6); min-width:0; }
.body > .full { grid-column: 1 / -1; }
@container (max-width:600px) { .body > .small { grid-column: span 6; } }
@container (max-width:300px) { .body > * { grid-column: 1 / -1; } }
ha-card { container-type:inline-size; }
@keyframes spin { to { transform:rotate(360deg); } }
@keyframes sweep { to { top:100%; } }
@keyframes scan { from { left:0; } to { left:calc(100% - 30px); } }

ha-card { border-style:solid; border-width:var(--htp-bt,1px) var(--htp-br,1px) var(--htp-bb,1px) var(--htp-bl,1px); border-color:var(--htp-frame,rgba(var(--htp-c1-rgb,0,212,255),.45)); border-radius:var(--htp-radius,2px); }
.corner { display:var(--htp-corner,block); } .scan, .sweep { display:var(--htp-scan,block); }

.ring svg { display:var(--htp-ring,inline); }
.title { color:var(--htp-title,var(--htp-c1,#00d4ff)); background:var(--htp-title-bg,transparent); padding:var(--htp-title-pad,0px); border-radius:var(--htp-title-radius,0px); text-shadow:var(--htp-title-glow,0 0 8px rgba(var(--htp-c1-rgb,0,212,255),.7)); font-size:var(--htp-title-size,13px); letter-spacing:var(--htp-title-gap,3px); line-height:var(--htp-title-lh,normal); }
.line { height:var(--htp-line-h,1px); border-radius:var(--htp-line-r,0px); background:var(--htp-line-bg,linear-gradient(90deg, rgba(var(--htp-c1-rgb,0,212,255),.7), rgba(var(--htp-c1-rgb,0,212,255),.05))); } .line::after { display:var(--htp-line-dot,block); }
`;

const RING_SVG = `<svg viewBox="0 0 28 28" fill="none" stroke="var(--htp-c1,#00d4ff)">
  <circle cx="14" cy="14" r="12.5" stroke-width="1.5" stroke-dasharray="14 5 3 5" />
  <circle cx="14" cy="14" r="9" stroke-width=".8" stroke-opacity=".5" /></svg>`;

const ACTIVE = new Set(['on', 'unlocked', 'open', 'heat', 'cool', 'heat_cool', 'auto', 'dry', 'fan_only', 'playing']);

let panelCount = 0;

class HtpPanelCard extends HTMLElement {
  setConfig(config) {
    if (!config.cards || !Array.isArray(config.cards)) throw new Error('htp-panel-card needs a list of cards');
    this._config = config;
    this._index = panelCount++;
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    const icon = config.icon ? `<ha-icon icon="${config.icon}"></ha-icon>` : '';
    this.shadowRoot.innerHTML = `<style>${PANEL_CSS}</style>
      <ha-card style="--delay:${(this._index * 1.7) % 9}s">
        <div class="scan"></div><div class="sweep"></div>
        <i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>
        <div class="head">
          <div class="ring">${RING_SVG}${icon}</div>
          <div class="title">${config.title || ''}</div>
          <div class="line"></div>
          <div class="meta" id="meta">${config.code || ''}</div>
        </div>
        <div class="body" id="body"></div>
      </ha-card>`;
    this._cards = [];
    this._build();
  }

  async _build() {
    const helpers = await window.loadCardHelpers();
    const body = this.shadowRoot.getElementById('body');
    body.innerHTML = '';
    this._cards = this._config.cards.map((cfg) => {
      const el = helpers.createCardElement(cfg);
      const cols = cfg.grid_options && cfg.grid_options.columns;
      if (cols === 'full' || cols >= 12 || cfg.type === 'heading') el.classList.add('full');
      else if (typeof cols === 'number') {
        el.style.setProperty('--span', cols);
        if (cols < 6) el.classList.add('small');
      }
      if (this._hass) el.hass = this._hass;
      body.appendChild(el);
      return el;
    });
  }

  set hass(hass) {
    this._hass = hass;
    this._cards.forEach((c) => (c.hass = hass));
    const ents = this._config.cards.map((c) => c.entity).filter(Boolean);
    if (this._config.show_active !== false && ents.length) {
      const on = ents.filter((e) => hass.states[e] && ACTIVE.has(hass.states[e].state)).length;
      const meta = `<b>${on}</b> / ${ents.length} active`;
      const m = this.shadowRoot.getElementById('meta');
      if (m.innerHTML !== meta) m.innerHTML = meta;
    }
  }

  getCardSize() { return 1 + Math.ceil(this._config.cards.length / 2); }
  getGridOptions() { return { columns: 'full' }; }
}

customElements.define('htp-panel-card', HtpPanelCard);
window.customCards.push({ type: 'htp-panel-card', name: 'HUD Panel', description: 'HUD frame that groups cards' });
})();

// ===== room cards =====
(() => {
// htp-rooms-card: room tiles in the HUD style; tapping a room opens a popup with that room's switches.
// type: custom:htp-rooms-card
// title, icon, code (optional)
// all_tiles: true adds ALL ON and ALL OFF tiles after the last room (lights only, fans skipped; acts on the first tap)
// all_skip: [entity, ...] never switched by those two tiles
// rooms: [{ name, icon, entities: [{ entity, name, icon, hold_action (optional, perform-action with confirmation) }] }]
const RC_ON = new Set(['on', 'open', 'playing']);

const RC_CSS = `
:host { display:block; }
ha-card { position:relative; overflow:hidden; padding:12px 14px 14px; height:100%; box-sizing:border-box; container-type:inline-size;
  background: linear-gradient(160deg, rgba(var(--htp-c1-rgb,0,212,255),.10), transparent 40%), rgba(var(--htp-bg-rgb,4,12,20),.82) !important;
  border:1px solid rgba(var(--htp-c1-rgb,0,212,255),.45); border-radius:2px;
  box-shadow:0 0 20px rgba(var(--htp-c1-rgb,0,212,255),.18), inset 0 0 32px rgba(var(--htp-c1-rgb,0,212,255),.06); font-family:var(--htp-body,'Rajdhani',Roboto,sans-serif); }
.scan { position:absolute; inset:0; pointer-events:none; background:repeating-linear-gradient(0deg, rgba(var(--htp-c1-rgb,0,212,255),.04) 0 1px, transparent 1px 3px); }
.corner { position:absolute; width:14px; height:14px; border:2px solid var(--htp-c1,#00d4ff); filter:drop-shadow(0 0 4px var(--htp-c1,#00d4ff)); z-index:2; }
.tl { top:4px; left:4px; border-right:none; border-bottom:none; } .tr { top:4px; right:4px; border-left:none; border-bottom:none; }
.bl { bottom:4px; left:4px; border-right:none; border-top:none; } .br { bottom:4px; right:4px; border-left:none; border-top:none; }
.head { position:relative; display:flex; align-items:center; gap:10px; margin:2px 4px 12px; }
.ring { width:28px; height:28px; flex:0 0 28px; position:relative; }
.ring svg { width:100%; height:100%; animation:spin 8s linear infinite; }
.ring ha-icon { position:absolute; inset:0; margin:auto; width:14px; height:14px; --mdc-icon-size:14px; color:var(--htp-c2,#7cf9ff); display:flex; }
.title { font-family:var(--htp-head,'Orbitron',sans-serif); font-size:13px; font-weight:700; letter-spacing:3px; text-transform:uppercase; color:var(--htp-c1,#00d4ff);
  text-shadow:0 0 8px rgba(var(--htp-c1-rgb,0,212,255),.7); white-space:nowrap; min-width:0; overflow:hidden; text-overflow:ellipsis; }
.line { flex:1; min-width:36px; height:1px; background:linear-gradient(90deg, rgba(var(--htp-c1-rgb,0,212,255),.7), rgba(var(--htp-c1-rgb,0,212,255),.05)); }
.meta { flex-shrink:0; font-size:11px; letter-spacing:2px; color:var(--htp-dim,#7fb8cc); white-space:nowrap; text-transform:uppercase; }
.meta b { color:var(--htp-ok,#00ffa3); font-weight:600; }
.grid { position:relative; display:grid; grid-template-columns:repeat(auto-fill, minmax(var(--htp-room-min,150px), 1fr)); gap:8px; }
.room { display:flex; align-items:center; gap:10px; padding:10px 12px; cursor:pointer; user-select:none;
  background:linear-gradient(90deg, rgba(var(--htp-c1-rgb,0,212,255),.07), rgba(var(--htp-c1-rgb,0,212,255),.02)); border:1px solid rgba(var(--htp-c1-rgb,0,212,255),.18); transition:border-color .2s, box-shadow .2s; }
.room:hover { border-color:rgba(var(--htp-c1-rgb,0,212,255),.6); box-shadow:0 0 10px rgba(var(--htp-c1-rgb,0,212,255),.3); }
.room ha-icon { --mdc-icon-size:22px; color:var(--htp-dim2,#4f8ba0); flex:0 0 auto; }
.room .n { font-size:15px; font-weight:600; color:var(--htp-text,#d9f6ff); letter-spacing:.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.room .s { font-size:12px; color:var(--htp-dim,#7fb8cc); letter-spacing:1px; }
.room.lit { border-color:rgba(var(--htp-lit-rgb,255,196,0),.55); box-shadow:0 0 12px rgba(var(--htp-warn-rgb,255,176,0),.22); background:linear-gradient(90deg, rgba(var(--htp-warn-rgb,255,176,0),.12), rgba(var(--htp-c1-rgb,0,212,255),.02)); }
.room.lit ha-icon { color:var(--htp-lit,#ffc400); filter:drop-shadow(0 0 5px rgba(var(--htp-lit-rgb,255,196,0),.7)); }
.room.lit .s { color:var(--htp-lit2,#ffd76a); }
.room.warn .s { color:var(--htp-err,#ff8a65); }
.txt { min-width:0; }
.alloff { flex-shrink:0; font-family:var(--htp-head,'Orbitron',sans-serif); font-size:10px; letter-spacing:2px; color:var(--htp-c3,#7fd9f0); background:rgba(var(--htp-c1-rgb,0,212,255),.06);
  border:1px solid rgba(var(--htp-c1-rgb,0,212,255),.4); padding:5px 9px; cursor:pointer; }
.alloff:hover { background:rgba(var(--htp-c1-rgb,0,212,255),.16); }
.alloff.arm { color:var(--htp-ink,#04121c); background:var(--htp-warn,#ffb000); border-color:var(--htp-warn,#ffb000); }
.room.all { border-color:rgba(var(--htp-c1-rgb,0,212,255),.45); }
.room.all ha-icon { color:var(--htp-c1,#00d4ff); }
.room.all:focus-visible { outline:2px solid var(--htp-c2,#7cf9ff); outline-offset:2px; }
@keyframes spin { to { transform:rotate(360deg); } }

ha-card { border-style:solid; border-width:var(--htp-bt,1px) var(--htp-br,1px) var(--htp-bb,1px) var(--htp-bl,1px); border-color:var(--htp-frame,rgba(var(--htp-c1-rgb,0,212,255),.45)); border-radius:var(--htp-radius,2px); }
.corner { display:var(--htp-corner,block); } .scan, .sweep { display:var(--htp-scan,block); }

.ring svg { display:var(--htp-ring,inline); }
.title { color:var(--htp-title,var(--htp-c1,#00d4ff)); background:var(--htp-title-bg,transparent); padding:var(--htp-title-pad,0px); border-radius:var(--htp-title-radius,0px); text-shadow:var(--htp-title-glow,0 0 8px rgba(var(--htp-c1-rgb,0,212,255),.7)); font-size:var(--htp-title-size,13px); letter-spacing:var(--htp-title-gap,3px); line-height:var(--htp-title-lh,normal); }
.line { height:var(--htp-line-h,1px); border-radius:var(--htp-line-r,0px); background:var(--htp-line-bg,linear-gradient(90deg, rgba(var(--htp-c1-rgb,0,212,255),.7), rgba(var(--htp-c1-rgb,0,212,255),.05))); } .line::after { display:var(--htp-line-dot,block); }

.room, .sw { border-radius:var(--htp-tile-radius,0px); }
.room .n { font-size:var(--htp-name-size,15px); letter-spacing:var(--htp-name-gap,.5px); }
ha-card.lit { border-color:var(--htp-frame,rgba(var(--htp-lit-rgb,255,196,0),.55)); }
@container style(--htp-btn: pills) {
  .btn, .alloff, .vac, .chip, .eb, button.x, .btns button { border-radius:999px; text-transform:uppercase; }
  .btn:not(.go, .warnb, .ghost, .chg), .alloff:not(.arm), .vac:not(.on, .arm), button.chip:not(.on), button:not([class]) { background:#465785; border-color:#465785; color:#fff; }
  .btn:not(.go, .warnb, .ghost, .chg):hover, .alloff:not(.arm):hover, .vac:not(.on, .arm):hover, button.chip:not(.on):hover, button:not([class]):hover { background:#759de2; border-color:#759de2; color:#000; }
  button:not([class]) { border-radius:999px; text-transform:uppercase; }
}
@container style(--htp-btn: pills) {
  .grid .room, .list .sw { gap:0; padding:0; height:44px; box-sizing:border-box; border:0 !important; border-radius:22px; overflow:hidden; box-shadow:none !important; background:linear-gradient(90deg, #759de2 0 42px, #000 42px 47px, #465785 47px) !important; }
  .grid .room:hover, .list .sw:hover { filter:brightness(1.15); }
  .grid .room > ha-icon:first-child, .list .sw > ha-icon:first-child { flex:0 0 42px; display:flex; justify-content:center; padding-left:3px; box-sizing:border-box; color:#fff; filter:none; }
  .grid .room.lit > ha-icon:first-child, .list .sw.on > ha-icon:first-child { color:#ffb87e; }
  .grid .txt, .list .txt { flex:1; min-width:0; display:flex; flex-direction:column-reverse; padding:0 16px 0 13px; text-align:right; }
  .grid .txt .n, .list .txt .n { font-size:13px; line-height:1.2; letter-spacing:.2px; color:#fff; }
  .grid .txt .s, .list .txt .s { font-size:17px; line-height:1.2; letter-spacing:.2px; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .grid .room.all .txt { flex-direction:column; }
  .grid .room.all .txt .n { font-size:17px; } .grid .room.all .txt .s { font-size:13px; }
  div.list { grid-template-columns:repeat(auto-fill, minmax(155px, 1fr)); }
  @container (max-width:380px) { .title { font-size:20px; } .line { min-width:0; } }
  .list .sw .i { color:#fff; margin-right:7px; } .list .sw:has(.i) .txt { padding:0 2px 0 10px; }
}
@container style(--htp-btn: gameday) {
  .grid .room.lit, .list .sw.on { border-color:#d8b872 !important; box-shadow:0 0 14px rgba(200,16,16,.5) !important; background:linear-gradient(90deg, #d8b872 0 3px, transparent 3px 5px, #fff4e2 5px 7px, transparent 7px) left top / 9px 100% no-repeat, linear-gradient(100deg, #b80c0c, #6e0404) !important; padding-left:17px; }
  .grid .room.lit .n, .list .sw.on .n { color:#fff; }
  .grid .room.lit .s, .list .sw.on .s { color:#ffe39a; }
  .grid .room.lit ha-icon, .list .sw.on ha-icon { color:#ffd86b; }
}
`;

const RC_POP_CSS = `
:host { position:fixed; inset:0; z-index:9999; display:flex; align-items:center; justify-content:center; background:rgba(var(--htp-bg-rgb,0,6,12),.72); font-family:var(--htp-body,'Rajdhani',Roboto,sans-serif); color:var(--htp-text,#d9f6ff); }
.box { position:relative; width:min(520px, calc(100vw - 28px)); max-height:calc(100vh - 40px); overflow:auto; padding:16px 18px 14px; background:rgba(var(--htp-bg-rgb,4,12,20),.97);
  border:1px solid rgba(var(--htp-c1-rgb,0,212,255),.55); box-shadow:0 0 28px rgba(var(--htp-c1-rgb,0,212,255),.3), inset 0 0 40px rgba(var(--htp-c1-rgb,0,212,255),.08); }
.hd { display:flex; align-items:center; gap:10px; margin-bottom:12px; }
.hd ha-icon { --mdc-icon-size:22px; color:var(--htp-c1,#00d4ff); }
.ttl { font-family:var(--htp-head,'Orbitron',sans-serif); font-size:14px; letter-spacing:4px; color:var(--htp-c1,#00d4ff); text-transform:uppercase; }
.cnt { font-size:12px; letter-spacing:2px; color:var(--htp-dim,#7fb8cc); }
.sp { flex:1; }
button { font-family:var(--htp-head,'Orbitron',sans-serif); font-size:10px; letter-spacing:2px; color:var(--htp-c3,#7fd9f0); background:rgba(var(--htp-c1-rgb,0,212,255),.06); border:1px solid rgba(var(--htp-c1-rgb,0,212,255),.4); padding:6px 10px; cursor:pointer; }
button:hover { background:rgba(var(--htp-c1-rgb,0,212,255),.16); }
button.x { font-size:15px; padding:2px 10px; }
.list { display:grid; grid-template-columns:repeat(auto-fill, minmax(210px, 1fr)); gap:8px; }
.sw { display:flex; align-items:center; gap:10px; padding:10px 12px; cursor:pointer; user-select:none; border:1px solid rgba(var(--htp-c1-rgb,0,212,255),.2);
  background:linear-gradient(90deg, rgba(var(--htp-c1-rgb,0,212,255),.07), rgba(var(--htp-c1-rgb,0,212,255),.02)); transition:border-color .15s, box-shadow .15s; }
.sw:hover { border-color:rgba(var(--htp-c1-rgb,0,212,255),.6); }
.sw ha-icon { --mdc-icon-size:24px; color:var(--htp-dim2,#4f8ba0); }
.sw .n { font-size:15px; font-weight:600; letter-spacing:.5px; }
.sw .s { font-size:12px; color:var(--htp-dim,#7fb8cc); letter-spacing:1px; text-transform:uppercase; }
.sw.on { border-color:rgba(var(--htp-lit-rgb,255,196,0),.6); box-shadow:0 0 12px rgba(var(--htp-warn-rgb,255,176,0),.25); background:linear-gradient(90deg, rgba(var(--htp-warn-rgb,255,176,0),.14), rgba(var(--htp-c1-rgb,0,212,255),.02)); }
.sw.on ha-icon { color:var(--htp-lit,#ffc400); filter:drop-shadow(0 0 5px rgba(var(--htp-lit-rgb,255,196,0),.7)); }
.sw.on.fan ha-icon { color:var(--htp-c1,#00d4ff); filter:drop-shadow(0 0 5px rgba(var(--htp-c1-rgb,0,212,255),.8)); animation:spin 1.6s linear infinite; }
.sw.on .s { color:var(--htp-lit2,#ffd76a); }
.sw.na { opacity:.55; } .sw.na .s { color:var(--htp-err,#ff8a65); }
.sw .txt { flex:1; min-width:0; }
.sw .i { --mdc-icon-size:18px; color:var(--htp-dim2,#4f8ba0); padding:4px; }
.sw .i:hover { color:var(--htp-c1,#00d4ff); }
.ft { display:flex; gap:8px; margin-top:12px; font-size:11px; color:var(--htp-dim2,#4f8ba0); letter-spacing:1px; align-items:center; }
@keyframes spin { to { transform:rotate(360deg); } }

.room, .sw { border-radius:var(--htp-tile-radius,0px); }
.room .n { font-size:var(--htp-name-size,15px); letter-spacing:var(--htp-name-gap,.5px); }
.box { border-radius:var(--htp-radius,0px); }
@container style(--htp-btn: pills) {
  .btn, .alloff, .vac, .chip, .eb, button.x, .btns button { border-radius:999px; text-transform:uppercase; }
  .btn:not(.go, .warnb, .ghost, .chg), .alloff:not(.arm), .vac:not(.on, .arm), button.chip:not(.on), button:not([class]) { background:#465785; border-color:#465785; color:#fff; }
  .btn:not(.go, .warnb, .ghost, .chg):hover, .alloff:not(.arm):hover, .vac:not(.on, .arm):hover, button.chip:not(.on):hover, button:not([class]):hover { background:#759de2; border-color:#759de2; color:#000; }
  button:not([class]) { border-radius:999px; text-transform:uppercase; }
}
@container style(--htp-btn: pills) {
  .grid .room, .list .sw { gap:0; padding:0; height:44px; box-sizing:border-box; border:0 !important; border-radius:22px; overflow:hidden; box-shadow:none !important; background:linear-gradient(90deg, #759de2 0 42px, #000 42px 47px, #465785 47px) !important; }
  .grid .room:hover, .list .sw:hover { filter:brightness(1.15); }
  .grid .room > ha-icon:first-child, .list .sw > ha-icon:first-child { flex:0 0 42px; display:flex; justify-content:center; padding-left:3px; box-sizing:border-box; color:#fff; filter:none; }
  .grid .room.lit > ha-icon:first-child, .list .sw.on > ha-icon:first-child { color:#ffb87e; }
  .grid .txt, .list .txt { flex:1; min-width:0; display:flex; flex-direction:column-reverse; padding:0 16px 0 13px; text-align:right; }
  .grid .txt .n, .list .txt .n { font-size:13px; line-height:1.2; letter-spacing:.2px; color:#fff; }
  .grid .txt .s, .list .txt .s { font-size:17px; line-height:1.2; letter-spacing:.2px; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .grid .room.all .txt { flex-direction:column; }
  .grid .room.all .txt .n { font-size:17px; } .grid .room.all .txt .s { font-size:13px; }
  div.list { grid-template-columns:repeat(auto-fill, minmax(155px, 1fr)); }
  @container (max-width:380px) { .title { font-size:20px; } .line { min-width:0; } }
  .list .sw .i { color:#fff; margin-right:7px; } .list .sw:has(.i) .txt { padding:0 2px 0 10px; }
}
@container style(--htp-btn: gameday) {
  .grid .room.lit, .list .sw.on { border-color:#d8b872 !important; box-shadow:0 0 14px rgba(200,16,16,.5) !important; background:linear-gradient(90deg, #d8b872 0 3px, transparent 3px 5px, #fff4e2 5px 7px, transparent 7px) left top / 9px 100% no-repeat, linear-gradient(100deg, #b80c0c, #6e0404) !important; padding-left:17px; }
  .grid .room.lit .n, .list .sw.on .n { color:#fff; }
  .grid .room.lit .s, .list .sw.on .s { color:#ffe39a; }
  .grid .room.lit ha-icon, .list .sw.on ha-icon { color:#ffd86b; }
}
`;

const RC_RING = `<svg viewBox="0 0 28 28" fill="none" stroke="var(--htp-c1,#00d4ff)"><circle cx="14" cy="14" r="12.5" stroke-width="1.5" stroke-dasharray="14 5 3 5" /><circle cx="14" cy="14" r="9" stroke-width=".8" stroke-opacity=".5" /></svg>`;

const rcEsc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

class HtpRoomsCard extends HTMLElement {
  setConfig(config) {
    if (!Array.isArray(config.rooms)) throw new Error('htp-rooms-card needs rooms');
    this._config = config;
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `<style>${RC_CSS}</style><ha-card><div class="scan"></div>
      <i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>
      <div class="head"><div class="ring">${RC_RING}${config.icon ? `<ha-icon icon="${rcEsc(config.icon)}"></ha-icon>` : ''}</div>
        <div class="title">${rcEsc(config.title || 'Rooms')}</div><div class="line"></div><div class="meta" id="meta">${rcEsc(config.code || '')}</div>
        ${config.all_off ? '<button class="alloff" id="alloff" title="Turn off every light and switch on this card">ALL OFF</button>' : ''}</div>
      <div class="grid" id="grid">${config.rooms.map((r, i) => `<div class="room" data-i="${i}"><ha-icon icon="${rcEsc(r.icon || 'mdi:door')}"></ha-icon>
        <div class="txt"><div class="n">${rcEsc(r.name)}</div><div class="s" id="s${i}">--</div></div></div>`).join('')}${config.all_tiles ? ['on', 'off'].map((w) => `<div class="room all" data-all="${w}" role="button" tabindex="0" title="Turn ${w} every light on this card. Fans are left alone."><ha-icon icon="mdi:lightbulb-${w === 'on' ? 'group' : 'group-off'}"></ha-icon>
        <div class="txt"><div class="n">ALL ${w.toUpperCase()}</div><div class="s">--</div></div></div>`).join('') : ''}</div></ha-card>`;
    this.shadowRoot.querySelectorAll('.room.all').forEach((el) => {
      el.addEventListener('click', () => this._all(el.dataset.all));
      el.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); this._all(el.dataset.all); } });
    });
    this.shadowRoot.querySelectorAll('.room[data-i]').forEach((el) => el.addEventListener('click', () => this._open(+el.dataset.i)));
    const ao = this.shadowRoot.getElementById('alloff');
    if (ao) ao.addEventListener('click', () => {
      if (!this._hass) return;
      if (!this._aoArm) {
        this._aoArm = true; ao.textContent = 'CONFIRM?'; ao.classList.add('arm');
        clearTimeout(this._aoT);
        this._aoT = setTimeout(() => { this._aoArm = false; ao.textContent = 'ALL OFF'; ao.classList.remove('arm'); }, 4000);
        return;
      }
      clearTimeout(this._aoT); this._aoArm = false; ao.textContent = 'ALL OFF'; ao.classList.remove('arm');
      this._config.rooms.forEach((r) => this._ents(r).forEach((e) => {
        const st = this._hass.states[e.entity];
        if (st && RC_ON.has(st.state)) this._toggle(e.entity);
      }));
    });
    this._sig = '';
  }

  _isFan(e) { return e.entity.startsWith('fan.') || /fan$/.test(e.icon || ''); }

  // Lights that ALL ON or ALL OFF would switch: fans, offline switches and anything in all_skip are left out
  _lightsToTurn(way) {
    return this._config.rooms.flatMap((r) => this._ents(r)).filter((e) => !this._isFan(e) && !(this._config.all_skip || []).includes(e.entity) && this._hass.states[e.entity] && this._hass.states[e.entity].state === (way === 'on' ? 'off' : 'on'));
  }

  _allText() {
    this.shadowRoot.querySelectorAll('.room.all').forEach((el) => {
      const way = el.dataset.all, n = this._lightsToTurn(way).length;
      el.querySelector('.s').textContent = n ? `${n} light${n === 1 ? '' : 's'} ${way === 'on' ? 'off' : 'on'}` : `all lights ${way}`;
    });
  }

  _all(way) {
    if (this._hass) this._lightsToTurn(way).forEach((e) => this._toggle(e.entity));
  }

  _ents(room) { return (room.entities || []).map((e) => (typeof e === 'string' ? { entity: e } : e)); }

  set hass(hass) {
    this._hass = hass;
    const parts = [];
    let on = 0, total = 0;
    this._config.rooms.forEach((r, i) => {
      const ents = this._ents(r);
      const n = ents.filter((e) => hass.states[e.entity] && RC_ON.has(hass.states[e.entity].state)).length;
      const na = ents.filter((e) => !hass.states[e.entity] || hass.states[e.entity].state === 'unavailable').length;
      on += n; total += ents.length;
      parts.push([i, n, na, ents.length]);
    });
    const sig = JSON.stringify(parts);
    if (sig !== this._sig) {
      this._sig = sig;
      for (const [i, n, na, t] of parts) {
        const el = this.shadowRoot.querySelector(`.room[data-i="${i}"]`);
        el.classList.toggle('lit', n > 0);
        el.classList.toggle('warn', n === 0 && na > 0);
        this.shadowRoot.getElementById('s' + i).textContent = n > 0 ? `${n} of ${t} on` : na > 0 ? `${na} offline` : t === 1 ? 'off' : `all ${t} off`;
      }
      this.shadowRoot.getElementById('meta').innerHTML = `<b>${on}</b> / ${total} on`;
    }
    this._allText();
    if (this._pop) this._pop.render();
  }

  _toggle(id) {
    const st = this._hass.states[id];
    if (!st || st.state === 'unavailable') return;
    const domain = id.split('.')[0];
    const svc = RC_ON.has(st.state) ? 'turn_off' : 'turn_on';
    this._hass.callService(['light', 'switch', 'fan', 'input_boolean'].includes(domain) ? domain : 'homeassistant', svc, { entity_id: id });
  }

  _more(id) { this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: id }, bubbles: true, composed: true })); }

  _hold(e) {
    const h = e.hold_action;
    if (!h || h.action !== 'perform-action') return this._more(e.entity);
    if (h.confirmation && !window.confirm(h.confirmation.text || 'Are you sure?')) return;
    const [d, s] = h.perform_action.split('.');
    this._hass.callService(d, s, h.data || {}, h.target || {});
  }

  _open(i) {
    const room = this._config.rooms[i];
    const ents = this._ents(room);
    const host = document.createElement('div');
    const sh = host.attachShadow({ mode: 'open' });
    sh.innerHTML = `<style>${RC_POP_CSS}</style><div class="box"><div class="hd"><ha-icon icon="${rcEsc(room.icon || 'mdi:door')}"></ha-icon>
      <span class="ttl">${rcEsc(room.name)}</span><span class="cnt" id="cnt"></span><span class="sp"></span>
      <button id="off">ALL OFF</button><button class="x" id="x" title="Close">&times;</button></div>
      <div class="list">${ents.map((e, k) => `<div class="sw" data-k="${k}"><ha-icon class="ic" icon="${rcEsc(e.icon || 'mdi:lightbulb')}"></ha-icon>
        <div class="txt"><div class="n">${rcEsc(e.name || e.entity)}</div><div class="s" id="t${k}">--</div></div>
        <ha-icon class="i" data-k="${k}" icon="mdi:dots-vertical" title="Details"></ha-icon></div>`).join('')}</div>
      <div class="ft">Tap to switch · hold or ⋮ for details</div></div>`;
    document.body.appendChild(host);
    const close = () => { document.removeEventListener('keydown', onKey); host.remove(); this._pop = null; };
    const onKey = (ev) => { if (ev.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    host.addEventListener('click', (ev) => { if (ev.composedPath()[0] === host) close(); });
    sh.getElementById('x').onclick = close;
    sh.getElementById('off').onclick = () => {
      const ids = ents.map((e) => e.entity).filter((id) => this._hass.states[id] && RC_ON.has(this._hass.states[id].state));
      ids.forEach((id) => this._toggle(id));
    };
    sh.querySelectorAll('.sw').forEach((el) => {
      const e = ents[+el.dataset.k];
      let timer = null, held = false;
      const down = () => { held = false; timer = setTimeout(() => { held = true; this._hold(e); }, 550); };
      const up = () => clearTimeout(timer);
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointerleave', up);
      el.addEventListener('click', (ev) => {
        if (ev.composedPath().some((n) => n.classList && n.classList.contains('i'))) { close(); this._more(e.entity); return; }
        if (held) return;
        this._toggle(e.entity);
      });
    });
    this._pop = {
      render: () => {
        let on = 0;
        ents.forEach((e, k) => {
          const st = this._hass.states[e.entity];
          const s = st ? st.state : 'unavailable';
          const isOn = RC_ON.has(s);
          if (isOn) on++;
          const el = sh.querySelector(`.sw[data-k="${k}"]`);
          el.classList.toggle('on', isOn);
          el.classList.toggle('na', !st || s === 'unavailable');
          el.classList.toggle('fan', /fan$/.test(e.icon || '') || e.entity.startsWith('fan.'));
          const t = isOn ? 'on' : s === 'unavailable' ? 'offline' : s === 'off' ? 'off' : s;
          const te = sh.getElementById('t' + k);
          if (te.textContent !== t) te.textContent = t;
        });
        sh.getElementById('cnt').textContent = `${on} / ${ents.length} ON`;
      },
    };
    this._pop.render();
  }

  disconnectedCallback() { if (this._pop) { /* popup lives on body; leave it until closed */ } }
  getCardSize() { return 1 + Math.ceil(this._config.rooms.length / 3); }
  getGridOptions() { return { columns: 'full' }; }
}

customElements.define('htp-rooms-card', HtpRoomsCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'htp-rooms-card', name: 'HUD Rooms', description: 'Room tiles with a popup of each room\'s switches' });

// ---------------------------------------------------------------------------
// htp-room-card: one room as its own HUD card, switches shown inline.
// type: custom:htp-room-card; name, icon, entities: [{ entity, name, icon, hold_action }]
// ---------------------------------------------------------------------------
const RC1_CSS = RC_CSS + `
.list { position:relative; display:grid; grid-template-columns:repeat(auto-fill, minmax(140px, 1fr)); gap:8px; }
.sw { display:flex; align-items:center; gap:8px; padding:9px 10px; cursor:pointer; user-select:none; border:1px solid rgba(var(--htp-c1-rgb,0,212,255),.2);
  background:linear-gradient(90deg, rgba(var(--htp-c1-rgb,0,212,255),.07), rgba(var(--htp-c1-rgb,0,212,255),.02)); transition:border-color .15s, box-shadow .15s; min-width:0; }
.sw:hover { border-color:rgba(var(--htp-c1-rgb,0,212,255),.6); }
.sw ha-icon.ic { --mdc-icon-size:22px; color:var(--htp-dim2,#4f8ba0); flex:0 0 auto; }
.sw .n { font-size:14px; font-weight:600; letter-spacing:.4px; color:var(--htp-text,#d9f6ff); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.sw .s { font-size:11px; color:var(--htp-dim,#7fb8cc); letter-spacing:1px; text-transform:uppercase; }
.sw .txt { flex:1; min-width:0; }
.sw .i { --mdc-icon-size:16px; color:var(--htp-dim2,#4f8ba0); padding:2px; flex:0 0 auto; }
.sw .i:hover { color:var(--htp-c1,#00d4ff); }
.sw.on { border-color:rgba(var(--htp-lit-rgb,255,196,0),.6); box-shadow:0 0 12px rgba(var(--htp-warn-rgb,255,176,0),.25); background:linear-gradient(90deg, rgba(var(--htp-warn-rgb,255,176,0),.14), rgba(var(--htp-c1-rgb,0,212,255),.02)); }
.sw.on ha-icon.ic { color:var(--htp-lit,#ffc400); filter:drop-shadow(0 0 5px rgba(var(--htp-lit-rgb,255,196,0),.7)); }
.sw.on.fan ha-icon.ic { color:var(--htp-c1,#00d4ff); filter:drop-shadow(0 0 5px rgba(var(--htp-c1-rgb,0,212,255),.8)); animation:spin 1.6s linear infinite; }
.sw.on .s { color:var(--htp-lit2,#ffd76a); }
.sw.na { opacity:.55; } .sw.na .s { color:var(--htp-err,#ff8a65); }
ha-card.lit { border-color:rgba(var(--htp-lit-rgb,255,196,0),.55); box-shadow:0 0 20px rgba(var(--htp-warn-rgb,255,176,0),.18), inset 0 0 32px rgba(var(--htp-warn-rgb,255,176,0),.05) !important; }
@container (max-width:460px) { .title { font-size:13.5px; letter-spacing:.6px; flex-shrink:0; } .line { min-width:0; } .head { gap:8px; } }
@container (max-width:460px) and style(--htp-btn: pills) { .title { font-size:20px; letter-spacing:.3px; } }
@container (min-width:700px) and (max-width:900px) and (not style(--htp-btn: pills)) { .sw { gap:5px; padding:9px 6px; } .sw .n { font-size:13px; letter-spacing:0; } .sw .i { padding:0; } }
`;

class HtpRoomCard extends HTMLElement {
  setConfig(config) {
    if (!Array.isArray(config.entities)) throw new Error('htp-room-card needs entities');
    this._config = config;
    this._ents = config.entities.map((e) => (typeof e === 'string' ? { entity: e } : e));
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `<style>${RC1_CSS}</style><ha-card id="card"><div class="scan"></div>
      <i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>
      <div class="head"><div class="ring">${RC_RING}<ha-icon icon="${rcEsc(config.icon || 'mdi:door')}"></ha-icon></div>
        <div class="title">${rcEsc(config.name || 'Room')}</div><div class="line"></div><div class="meta" id="meta"></div>
        ${this._ents.length > 1 ? '<button class="alloff" id="off" title="Turn off everything in this room">ALL OFF</button>' : ''}</div>
      <div class="list">${this._ents.map((e, k) => `<div class="sw" data-k="${k}"><ha-icon class="ic" icon="${rcEsc(e.icon || 'mdi:lightbulb')}"></ha-icon>
        <div class="txt"><div class="n">${rcEsc(e.name || e.entity)}</div><div class="s" id="t${k}">--</div></div>
        <ha-icon class="i" icon="mdi:dots-vertical" title="Details"></ha-icon></div>`).join('')}</div></ha-card>`;
    const off = this.shadowRoot.getElementById('off');
    if (off) off.onclick = () => this._ents.forEach((e) => { const st = this._hass && this._hass.states[e.entity]; if (st && RC_ON.has(st.state)) this._toggle(e.entity); });
    this.shadowRoot.querySelectorAll('.sw').forEach((el) => {
      const e = this._ents[+el.dataset.k];
      let timer = null, held = false;
      el.addEventListener('pointerdown', () => { held = false; timer = setTimeout(() => { held = true; this._hold(e); }, 550); });
      el.addEventListener('pointerup', () => clearTimeout(timer));
      el.addEventListener('pointerleave', () => clearTimeout(timer));
      el.addEventListener('click', (ev) => {
        if (ev.composedPath().some((n) => n.classList && n.classList.contains('i'))) { this._more(e.entity); return; }
        if (!held) this._toggle(e.entity);
      });
    });
    this._sig = '';
  }

  set hass(hass) {
    this._hass = hass;
    const states = this._ents.map((e) => (hass.states[e.entity] ? hass.states[e.entity].state : 'unavailable'));
    const sig = states.join('|');
    if (sig === this._sig) return;
    this._sig = sig;
    let on = 0;
    states.forEach((s, k) => {
      const e = this._ents[k];
      const isOn = RC_ON.has(s);
      if (isOn) on++;
      const el = this.shadowRoot.querySelector(`.sw[data-k="${k}"]`);
      el.classList.toggle('on', isOn);
      el.classList.toggle('na', s === 'unavailable');
      el.classList.toggle('fan', /fan$/.test(e.icon || '') || e.entity.startsWith('fan.'));
      this.shadowRoot.getElementById('t' + k).textContent = isOn ? 'on' : s === 'unavailable' ? 'offline' : s;
    });
    this.shadowRoot.getElementById('meta').innerHTML = `<b>${on}</b> / ${this._ents.length} on`;
    this.shadowRoot.getElementById('card').classList.toggle('lit', on > 0);
  }

  getCardSize() { return 1 + Math.ceil(this._ents.length / 2); }
  getGridOptions() { return { columns: 'full' }; }
}
['_toggle', '_more', '_hold'].forEach((m) => { HtpRoomCard.prototype[m] = HtpRoomsCard.prototype[m]; });

customElements.define('htp-room-card', HtpRoomCard);
window.customCards.push({ type: 'htp-room-card', name: 'HUD Room', description: 'One room with its switches shown inline' });
})();

// ===== theme picker =====
(() => {
// htp-theme-card: one-tap theme switcher.
// type: custom:htp-theme-card
// preview: true shows a small picture of each theme, made from the real cards with sample readings.
// The choice is kept per user and per device by htp-theme-fx.js (window.htpTheme). Choices are the TH_SWATCH names that exist as themes.
const TH_SWATCH = {
  'HUD Blue': ['#00d4ff', '#7cf9ff', '#ffb000'], Starship: ['#ff9900', '#cc99cc', '#99ccff'],
  'Code Rain': ['#003b0f', '#00ff41', '#b6ffc8'], 'Red Armor': ['#ff4a3d', '#ffc233', '#a3201a'],
  'Game Day': ['#aa0000', '#fff4e2', '#d8b872'],
};
const TH_CSS = `
:host { display:block; font-family:var(--primary-font-family, Rajdhani, sans-serif); color:var(--primary-text-color, #d9f6ff); }
.g { display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:8px; }
.g.pv { grid-template-columns:repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap:16px; }
button { text-transform:inherit; display:flex; align-items:center; gap:10px; min-height:48px; padding:8px 12px; font:inherit; font-size:15px; font-weight:600; color:inherit; text-align:left; cursor:pointer;
  background:rgba(var(--htp-c1-rgb,0,212,255),.05); border:1px solid rgba(var(--htp-c1-rgb,0,212,255),.25); border-radius:var(--htp-tile-radius,2px); transition:border-color .2s, box-shadow .2s; }
button:hover { border-color:rgba(var(--htp-c1-rgb,0,212,255),.7); }
button:focus-visible { outline:2px solid var(--htp-c2,#7cf9ff); outline-offset:2px; }
button[aria-checked=true] { border-color:var(--htp-c1,#00d4ff); background:rgba(var(--htp-c1-rgb,0,212,255),.16); box-shadow:0 0 12px rgba(var(--htp-c1-rgb,0,212,255),.35); }
.w { display:flex; flex:0 0 36px; height:22px; border-radius:4px; overflow:hidden; } .w i { flex:1; }
.k { margin-left:auto; color:var(--htp-c1,#00d4ff); }
.pv button { flex-direction:column; align-items:stretch; padding:10px; min-width:0; }
.cap { display:flex; align-items:center; gap:10px; font-size:17px; }
.cap .k { font-size:14px; } .cap .use { margin-left:auto; font-size:14px; font-weight:500; color:var(--secondary-text-color,#7fb8cc); }
.shot { position:relative; overflow:hidden; pointer-events:none; border-radius:6px; background:#000; }
.stage { position:absolute; left:0; top:0; width:900px; transform-origin:0 0; box-sizing:border-box; padding:18px; display:grid; gap:14px; isolation:isolate; }
.stage canvas { position:absolute; inset:0; width:100%; height:100%; z-index:-1; }
`;
const TH_W = 900;

// Sample house for the previews, so nothing private or live is needed
function sampleHass(real) {
  const now = new Date().toISOString(), states = {};
  const add = (entity_id, state, attributes = {}) => { states[entity_id] = { entity_id, state, attributes, last_updated: now, last_changed: now }; };
  add('p.out', '68'); add('p.climate', 'heat_cool', { current_temperature: 71, hvac_action: 'idle' }); add('p.lock1', 'locked'); add('p.lock2', 'unlocked');
  add('p.gt', '74'); add('p.gh', '55'); add('p.gb', '100');
  ['on', 'off', 'off', 'on', 'off', 'off'].forEach((s, i) => add('light.p' + i, s));
  return { states, user: real.user, themes: real.themes, locale: real.locale, language: real.language, callService() {}, callWS: async () => ({}) };
}

// Falling code for the Code Rain preview; draws only while it is on screen
function smallRain(canvas, w, h) {
  const g = canvas.getContext('2d'), S = 20, chars = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789';
  canvas.width = w; canvas.height = h;
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const drops = Array.from({ length: Math.ceil(w / S) }, () => Math.random() * (h / S) * 1.6 - h / S / 2);
  const step = () => {
    g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, 0, w, h);
    g.font = '17px "MS Gothic", "Noto Sans Mono CJK JP", monospace';
    drops.forEach((y, i) => {
      g.fillStyle = '#00e845'; g.fillText(chars[(Math.random() * chars.length) | 0], i * S, Math.floor(y) * S);
      drops[i] = y * S > h ? -Math.random() * 12 : y + 1;
    });
  };
  for (let i = 0; i < 40; i++) step();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  let seen = false;
  const io = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; });
  io.observe(canvas);
  const t = setInterval(() => { if (seen && !document.hidden) step(); }, 110);
  return () => { clearInterval(t); io.disconnect(); };
}

class HtpThemeCard extends HTMLElement {
  setConfig(config) {
    this._config = config;
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this._sig = ''; this._built = '';
  }

  connectedCallback() { if (this._parked) { this._parked = false; this._built = ''; this._sig = ''; if (this._hass) this.hass = this._hass; } }
  disconnectedCallback() { this._cleanup(); this._parked = true; }
  _cleanup() { (this._off || []).forEach((f) => f()); this._off = []; }

  _choose(o) {
    if (!window.htpTheme || !window.htpTheme.set(o)) window.alert('The theme could not be changed. Reload the page and try again.');
  }

  set hass(hass) {
    this._hass = hass;
    if (this._parked) return;
    const themes = hass.themes || {}, opts = Object.keys(TH_SWATCH).filter((o) => themes.themes && themes.themes[o]);
    const cur = (hass.selectedTheme && hass.selectedTheme.theme) || (themes.darkMode && themes.default_dark_theme) || themes.default_theme;
    const sig = JSON.stringify([cur, opts]);
    if (sig === this._sig) return;
    this._sig = sig;
    const root = this.shadowRoot;
    if (!opts.length) { this._cleanup(); this._built = ''; root.innerHTML = `<style>${TH_CSS}</style>No themes found`; return; }
    if (this._built !== JSON.stringify(opts)) { this._built = JSON.stringify(opts); this._build(opts); }
    root.querySelectorAll('button').forEach((b) => {
      const on = b.dataset.o === cur;
      b.setAttribute('aria-checked', String(on));
      b.querySelector('.end').innerHTML = on ? `<span class="k">✓${this._config.preview ? ' In use' : ''}</span>` : this._config.preview ? '<span class="use">Tap to use</span>' : '';
    });
  }

  _build(opts) {
    this._cleanup();
    const pv = !!this._config.preview;
    this.shadowRoot.innerHTML = `<style>${TH_CSS} .end { display:contents; }</style><div class="g${pv ? ' pv' : ''}" role="radiogroup" aria-label="Theme"></div>`;
    const g = this.shadowRoot.querySelector('.g');
    for (const o of opts) {
      const b = document.createElement('button');
      b.dataset.o = o; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', o);
      const sw = `<span class="w">${(TH_SWATCH[o] || ['#888']).map((c) => `<i style="background:${c}"></i>`).join('')}</span>`;
      b.innerHTML = pv ? `<div class="shot" inert aria-hidden="true"><div class="stage"></div></div><div class="cap">${sw}<span class="n"></span><span class="end"></span></div>` : `${sw}<span class="n"></span><span class="end"></span>`;
      b.querySelector('.n').textContent = o;
      b.onclick = () => this._choose(o);
      g.appendChild(b);
      if (pv) this._preview(b.querySelector('.shot'), o);
    }
  }

  _preview(shot, name) {
    const stage = shot.firstChild, all = (this._hass.themes && this._hass.themes.themes) || {}, vars = all[name] || {};
    // clear settings that the theme in use has and this one does not, then apply this one
    for (const t of Object.values(all)) for (const k of Object.keys(t)) if (k.startsWith('htp-') && !(k in vars)) stage.style.setProperty('--' + k, 'initial');
    for (const [k, v] of Object.entries(vars)) if (typeof v === 'string' || typeof v === 'number') stage.style.setProperty('--' + k, String(v));
    stage.style.background = String(vars['lovelace-background'] || vars['primary-background-color'] || '#000').replace(/\s+fixed\s*$/, '');
    stage.style.color = 'var(--primary-text-color)';
    stage.style.textTransform = vars['htp-case'] || 'none'; stage.style.fontSynthesis = vars['htp-case'] ? 'none' : 'weight style small-caps';
    const hass = sampleHass(this._hass);
    const cards = [
      { type: 'htp-hud-card', outside: 'p.out', climate: 'p.climate', locks: ['p.lock1', 'p.lock2'], people: [] },
      { type: 'htp-rooms-card', title: 'Lights', icon: 'mdi:lightbulb-group', rooms: [['Kitchen', 'silverware-fork-knife'], ['Hall', 'door'], ['Office', 'desk'], ['Bedroom', 'bed'], ['Bath', 'bathtub'], ['Outside', 'home-outline']].map(([n, i], k) => ({ name: n, icon: 'mdi:' + i, entities: ['light.p' + k] })) },
    ];
    Promise.all(cards.map((c) => customElements.whenDefined(c.type))).then(() => {
      if (!stage.isConnected) return;
      for (const c of cards) {
        const el = document.createElement(c.type);
        el.setConfig(c); el.hass = hass;
        // jump straight to the end of every animation: a still picture is easier on small devices
        const st = document.createElement('style');
        st.textContent = '*, *::before, *::after { animation-duration:1ms !important; animation-delay:0s !important; animation-iteration-count:1 !important; }';
        el.shadowRoot.appendChild(st);
        stage.appendChild(el);
      }
    });
    const canvas = String(vars['htp-rain'] || '') === '1' ? stage.appendChild(document.createElement('canvas')) : null;
    const field = String(vars['htp-field'] || '') === '1' && window.htpField ? stage.appendChild(document.createElement('canvas')) : null;
    let rain = null, fieldH = 0;
    const fit = () => {
      const k = shot.clientWidth / TH_W;
      if (!k) return;
      stage.style.transform = `scale(${k})`;
      shot.style.height = Math.round(stage.offsetHeight * k) + 'px';
      if (field && fieldH !== stage.offsetHeight) { fieldH = stage.offsetHeight; window.htpField(field, TH_W, fieldH); if (window.htpPlay) window.htpPlay(field, 0.55); }
      if (canvas && !rain && stage.offsetHeight > 200) { rain = smallRain(canvas, TH_W, stage.offsetHeight); this._off.push(rain); }
    };
    const ro = new ResizeObserver(fit);
    ro.observe(shot); ro.observe(stage);
    this._off.push(() => ro.disconnect());
  }

  getCardSize() { return this._config && this._config.preview ? 10 : 2; }
  getGridOptions() { return { columns: 'full' }; }
}
customElements.define('htp-theme-card', HtpThemeCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'htp-theme-card', name: 'HUD Themes', description: 'One-tap theme switcher, with optional previews' });
})();
}
