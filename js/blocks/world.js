/* «Кубохутір» — світ із блоків (рушій).
   Малює об'ємний світ на звичайному canvas 2D: без WebGL, бібліотек і запитів в інтернет.
   Координати: x — праворуч, y — до глядача, z — угору. Одна клітинка = 1.
   window.BlocksWorld(canvas, { n }) → об'єкт світу (див. методи внизу файла). */
(function () {
  'use strict';
  const PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const dark = (c, t) => mix(c, '#2A1B4A', t), light = (c, t) => mix(c, '#FFFFFF', t);

  /* ---------- блоки: власні малюнки, схожі на дитячі дерев'яні кубики ---------- */
  const TYPES = {
    wood: { name: 'Дошка', c: '#E9A65B' }, post: { name: 'Стовпчик', c: '#A86B3C' }, brick: { name: 'Цегла', c: '#E2725B' },
    stone: { name: 'Камінь', c: '#A7A9C9' }, hay: { name: 'Сіно', c: '#F2C94C' }, leaf: { name: 'Листя', c: '#58B368' },
    roof: { name: 'Черепиця', c: '#8E5BD0' }, glass: { name: 'Скло', c: '#9BE3F2', a: .55 }, lamp: { name: 'Ліхтарик', c: '#FFD84D', glow: 1 },
    snow: { name: 'Сніг', c: '#EAF3FF' }, star: { name: 'Зірка', c: '#F58FB6' }, clover: { name: 'Конюшина', c: '#6CC04A', h: .22 }
  };
  const TX = 64, texCache = {};
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function texture(type, face) {            /* face: 0 — верх, 1 — світлий бік, 2 — тінь */
    const key = type + face; if (texCache[key]) return texCache[key];
    const cv = document.createElement('canvas'); cv.width = cv.height = TX;
    const c = cv.getContext('2d'), T = TYPES[type];
    const base = face === 0 ? light(T.c, .18) : face === 1 ? T.c : dark(T.c, .2);
    const lo = dark(base, .16), hi = light(base, .28);
    if (T.a) c.globalAlpha = T.a;
    c.fillStyle = lo; c.fillRect(0, 0, TX, TX);
    c.fillStyle = base; rr(c, 3, 3, TX - 6, TX - 6, 11); c.fill();
    c.globalAlpha = 1; c.lineCap = 'round';
    const line = (x1, y1, x2, y2, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
    const dot = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
    if (type === 'wood') { line(5, 23, 59, 23, 2.5, lo); line(5, 42, 59, 42, 2.5, lo); line(14, 13, 30, 13, 2, hi); line(36, 33, 50, 33, 2, hi); line(12, 52, 26, 52, 2, hi); dot(10, 33, 2, lo); dot(54, 13, 2, lo); dot(54, 52, 2, lo); }
    if (type === 'post') { for (const x of [17, 32, 47]) line(x, 9, x, 55, 2.5, lo); line(24, 14, 24, 32, 2, hi); line(40, 30, 40, 50, 2, hi); if (!face) { c.fillStyle = base; rr(c, 3, 3, 58, 58, 11); c.fill(); for (const r of [6, 13, 20]) { c.strokeStyle = lo; c.lineWidth = 2.5; c.beginPath(); c.arc(32, 32, r, 0, 7); c.stroke(); } } }
    if (type === 'brick') { line(5, 22, 59, 22, 3, hi); line(5, 42, 59, 42, 3, hi); line(26, 6, 26, 21, 3, hi); line(42, 24, 42, 41, 3, hi); line(20, 43, 20, 58, 3, hi); }
    if (type === 'stone') { for (const [x, y, w, h] of [[8, 9, 26, 18], [39, 9, 17, 24], [8, 32, 18, 23], [31, 38, 25, 17]]) { c.fillStyle = hi; rr(c, x, y, w, h, 7); c.fill(); } }
    if (type === 'hay') { for (let i = 0; i < 9; i++) line(8 + i * 6, 12 + (i * 7) % 13, 11 + i * 6, 30 + (i * 11) % 22, 2, i % 2 ? lo : hi); line(5, 45, 59, 45, 4, '#D9573F'); }
    if (type === 'leaf') { for (const [x, y, r] of [[17, 18, 9], [42, 15, 8], [31, 34, 10], [52, 36, 7], [14, 43, 8], [40, 51, 8]]) { dot(x, y, r, lo); dot(x - 1.5, y - 2, r - 2, hi); } dot(49, 24, 2.6, '#FFF1A8'); dot(24, 51, 2.6, '#FFF1A8'); }
    if (type === 'roof') for (let r = 0; r < 4; r++) for (let i = -1; i < 4; i++) { c.fillStyle = (i + r) % 2 ? hi : base; c.strokeStyle = lo; c.lineWidth = 2; c.beginPath(); c.arc(i * 18 + (r % 2 ? 9 : 0) + 10, r * 15 + 4, 9.5, 0, PI); c.fill(); c.stroke(); }
    if (type === 'glass') { c.globalAlpha = .9; line(16, 40, 40, 14, 5, '#FFFFFF'); line(34, 48, 48, 33, 3, '#FFFFFF'); c.globalAlpha = 1; c.strokeStyle = '#5BB7CF'; c.lineWidth = 3; rr(c, 3, 3, 58, 58, 11); c.stroke(); }
    if (type === 'lamp') { dot(32, 32, 19, '#FFF4C2'); dot(32, 32, 11, '#FFFFFF'); for (let i = 0; i < 8; i++) line(32 + 22 * cos(i * PI / 4), 32 + 22 * sin(i * PI / 4), 32 + 25 * cos(i * PI / 4), 32 + 25 * sin(i * PI / 4), 3, '#E08A1E'); }
    if (type === 'snow') { if (face) { c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(3, 3); c.lineTo(61, 3); c.lineTo(61, 20); c.quadraticCurveTo(50, 32, 42, 20); c.quadraticCurveTo(32, 36, 22, 21); c.quadraticCurveTo(12, 32, 3, 18); c.fill(); } for (let i = 0; i < 3; i++) line(32 + 9 * cos(i * PI / 3), 44 + 9 * sin(i * PI / 3), 32 - 9 * cos(i * PI / 3), 44 - 9 * sin(i * PI / 3), 2, '#9FC3EE'); }
    if (type === 'star') { c.fillStyle = '#FFF6D6'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 9 : 20; c.lineTo(32 + r * cos(a), 33 + r * sin(a)); } c.closePath(); c.lineJoin = 'round'; c.strokeStyle = '#FFF6D6'; c.lineWidth = 5; c.stroke(); c.fill(); }
    if (type === 'clover' && !face) for (const [x, y] of [[18, 18], [45, 22], [24, 46], [48, 48]]) { for (let i = 0; i < 3; i++) dot(x + 5 * cos(i * 2.1 - 1.57), y + 5 * sin(i * 2.1 - 1.57), 4.6, i ? '#3F9A35' : '#4DAA3E'); dot(x, y, 2, '#D9F7B0'); }
    return (texCache[key] = cv);
  }

  /* ---------- тварини-пухнастики: круглі, намальовані кривими ---------- */
  const ANIMALS = { rabbit: 'Кролик', goose: 'Гуска', goat: 'Коза', sheep: 'Баранець', hedgehog: 'Їжачок' };
  const ell = (c, x, y, a, b, col, rot) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, rot || 0, 0, 7); c.fill(); };
  function eyes(c, x, y, gap, blink) {
    for (const s of [-1, 1]) { if (blink) { c.strokeStyle = '#2B2140'; c.lineWidth = .025; c.beginPath(); c.arc(x + s * gap, y, .04, .2, PI - .2); c.stroke(); } else { ell(c, x + s * gap, y, .045, .055, '#2B2140'); ell(c, x + s * gap + .014, y - .02, .015, .017, '#FFFFFF'); } }
  }
  /* малюємо в одиницях клітинки: (0,0) — точка на землі, вгору — від'ємні y */
  function drawAnimal(c, kind, t, flip, hop) {
    const blink = (t * .001 + kind.length) % 3.7 < .13, sq = hop ? 1 + .1 * sin(hop * PI) : 1 + .015 * sin(t * .003);
    c.save(); if (flip) c.scale(-1, 1); c.scale(1 / sq, sq);
    if (kind === 'rabbit') {
      ell(c, -.1, -.72, .065, .2, '#F3E9E2', -.12); ell(c, .1, -.72, .065, .2, '#FFFFFF', .12); ell(c, .1, -.71, .032, .14, '#F7B5C1', .12); ell(c, -.1, -.71, .032, .14, '#F7B5C1', -.12);
      ell(c, -.3, -.2, .09, .09, '#FFFFFF'); ell(c, 0, -.3, .31, .3, '#FFFFFF'); ell(c, .04, -.15, .2, .14, '#F6EEE8'); ell(c, -.13, -.04, .1, .05, '#F3E3DA'); ell(c, .15, -.04, .1, .05, '#F3E3DA');
      eyes(c, .05, -.37, .1, blink); ell(c, -.1, -.29, .05, .03, '#FFC9D3'); ell(c, .2, -.29, .05, .03, '#FFC9D3'); ell(c, .05, -.3, .028, .02, '#EF7F95');
    } else if (kind === 'goose') {
      ell(c, .1, -.02, .09, .035, '#F28C28'); ell(c, -.06, -.02, .09, .035, '#F28C28');
      ell(c, -.05, -.25, .33, .23, '#FFFFFF'); ell(c, -.13, -.26, .2, .13, '#DCE8F5', -.2); ell(c, .18, -.46, .09, .22, '#FFFFFF', .12); ell(c, .21, -.66, .15, .14, '#FFFFFF');
      ell(c, .38, -.63, .1, .045, '#F28C28', .1); eyes(c, .22, -.69, .07, blink); ell(c, .1, -.38, .13, .045, '#4C8DD9', .35);
    } else if (kind === 'goat') {
      ell(c, -.14, -.05, .06, .07, '#7A5A46'); ell(c, .14, -.05, .06, .07, '#7A5A46'); ell(c, 0, -.3, .31, .27, '#D9B08C'); ell(c, .05, -.18, .18, .13, '#F2DCC4');
      c.strokeStyle = '#8B7B6B'; c.lineWidth = .055; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(.03 + s * .08, -.55); c.quadraticCurveTo(.03 + s * .12, -.72, .03 + s * .22, -.7); c.stroke(); }
      ell(c, -.24, -.47, .11, .05, '#C2946C', .4); ell(c, .3, -.47, .11, .05, '#C2946C', -.4); eyes(c, .04, -.4, .1, blink); ell(c, .04, -.18, .045, .085, '#A98563'); ell(c, .04, -.29, .1, .065, '#F9EBDC'); ell(c, .04, -.31, .032, .022, '#7A5A46');
    } else if (kind === 'sheep') {
      ell(c, -.13, -.05, .055, .07, '#5A4A5E'); ell(c, .13, -.05, .055, .07, '#5A4A5E');
      for (const [x, y, r] of [[-.22, -.22, .15], [.22, -.22, .15], [-.24, -.4, .15], [.24, -.4, .15], [0, -.54, .17], [0, -.17, .17], [-.12, -.5, .15], [.13, -.5, .15], [0, -.33, .24]]) ell(c, x, y, r, r, '#FFF7E8');
      ell(c, .04, -.33, .17, .15, '#6E5B73'); ell(c, -.17, -.38, .08, .04, '#6E5B73', .3); ell(c, .25, -.38, .08, .04, '#6E5B73', -.3); for (const s of [-1, 1]) ell(c, .04 + s * .07, -.35, .05, .055, '#FFFFFF'); eyes(c, .04, -.35, .07, blink); ell(c, .04, -.25, .03, .02, '#F3B8C6'); ell(c, .02, -.5, .1, .08, '#FFFFFF');
    } else {
      c.fillStyle = '#8A6248'; c.beginPath(); c.moveTo(.2, -.05); for (let i = 0; i <= 11; i++) { const a = -.15 - i * (PI - .1) / 11, r = i % 2 ? .3 : .42; c.lineTo(-.04 + r * cos(a), -.12 + r * sin(a)); } c.closePath(); c.lineJoin = 'round'; c.strokeStyle = '#8A6248'; c.lineWidth = .05; c.stroke(); c.fill();
      ell(c, .1, -.17, .24, .16, '#F4D9B8'); ell(c, .35, -.16, .045, .04, '#2B2140'); eyes(c, .16, -.23, .075, blink); ell(c, .04, -.14, .045, .03, '#F5B59B'); ell(c, -.08, -.02, .07, .035, '#D9A982'); ell(c, .14, -.02, .07, .035, '#D9A982'); ell(c, -.08, -.48, .09, .08, '#E5484D'); ell(c, -.04, -.56, .05, .02, '#58B368', -.5);
    }
    c.restore();
  }
  /* Будько: літаючий будівельник у касці. look: 1 — обличчям до нас, 0 — боком, −1 — спиною */
  function drawBot(c, t, side, look, load, mood) {
    const p = sin(t * .05);
    c.fillStyle = 'rgba(60,40,110,.28)'; c.beginPath(); c.ellipse(0, -1.02, .3 * Math.abs(p) + .06, .035, 0, 0, 7); c.fill();
    c.strokeStyle = '#6B5B95'; c.lineWidth = .05; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -1); c.lineTo(0, -.88); c.stroke();
    for (const s of [-1, 1]) { c.strokeStyle = '#1E8C95'; c.lineWidth = .075; c.beginPath(); c.moveTo(s * .27, -.42); c.quadraticCurveTo(s * .42, -.36, s * .3, -.17); c.stroke(); ell(c, s * .29, -.15, .065, .06, '#FFB11F'); }
    if (load) { c.fillStyle = dark(TYPES[load].c, .2); rr(c, -.19, -.2, .38, .3, .06); c.fill(); c.fillStyle = TYPES[load].c; rr(c, -.16, -.17, .32, .24, .05); c.fill(); }
    ell(c, 0, -.46, .33, .33, '#1E8C95'); ell(c, -.015, -.48, .3, .3, '#35B8BF');
    if (look > -.35) { const dx = side * .11; c.fillStyle = '#17324D'; rr(c, -.21 + dx, -.57, .42, .21, .1); c.fill();
      for (const s of [-1, 1]) { const x = s * .095 + dx * 1.15; if (mood === 'sad') { c.strokeStyle = '#8CF3FF'; c.lineWidth = .035; c.beginPath(); c.arc(x, -.43, .045, PI + .3, -.3); c.stroke(); } else if (mood === 'happy') { c.strokeStyle = '#8CF3FF'; c.lineWidth = .035; c.beginPath(); c.arc(x, -.45, .045, PI, 0); c.stroke(); } else if (t % 3100 < 120) ell(c, x, -.465, .045, .012, '#8CF3FF'); else ell(c, x, -.465, .04, .055, '#8CF3FF'); }
      ell(c, -.17 + dx, -.31, .045, .03, '#FF9EAE'); ell(c, .17 + dx, -.31, .045, .03, '#FF9EAE');
    } else { c.fillStyle = '#1E8C95'; rr(c, -.15, -.58, .3, .28, .07); c.fill(); ell(c, 0, -.44, .06, .06, '#FFB11F'); }
    c.fillStyle = '#FFB11F'; c.beginPath(); c.arc(0, -.63, .29, PI, 0); c.closePath(); c.fill(); c.fillStyle = '#E8920C'; rr(c, -.35, -.66, .7, .075, .037); c.fill(); c.fillStyle = '#FFD071'; rr(c, -.05, -.91, .1, .25, .05); c.fill();
  }

  /* ---------- сам світ ---------- */
  const SCENES = {
    day: { sky: ['#5EC4F2', '#CFF1FF'], hill: ['#A9DDB4', '#7CC98C'], g: ['#8FD46B', '#83CA60'], edge: '#5FA94A', soil: ['#C98B5A', '#A96E45'], ink: '#1B4B2A' },
    evening: { sky: ['#3B2F7D', '#F59A7A'], hill: ['#7B63A8', '#5A4A8E'], g: ['#6FA468', '#659A60'], edge: '#477E4A', soil: ['#8F5F5C', '#6E4754'], ink: '#FFFFFF', night: .3 },
    snow: { sky: ['#8FC4EC', '#EAF6FF'], hill: ['#D7E8F7', '#BCD6EE'], g: ['#F4F9FF', '#E6F0FB'], edge: '#C4D8EE', soil: ['#A9B7D6', '#8A9BC2'], ink: '#24406B', flakes: 1 }
  };
  window.BlocksWorld = function (canvas, opt) {
    opt = opt || {};
    const ctx = canvas.getContext('2d');
    const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const W = {
      n: opt.n || 12, maxZ: 10, blocks: new Map(), yaw: .62, pitch: .72, zoom: 1, scene: 'day', reduce,
      props: [], shiftX: 0, shiftY: 0, marks: [], ghosts: [], labels: [], animals: [], bot: null, cursor: null, hover: null, lift: 0, glow: null, dims: null, handle: null, focus: null, autoSpin: 0
    };
    let w = 0, h = 0, dpr = 1, S = 30, ox = 0, oy = 0, faces = [], dirty = true, sorted = null, raf = 0, last = 0, dead = false, cy = 1, sy = 0, cp = 1, sp = 0;
    const parts = [], pops = new Map(), tweens = [];
    const K = (x, y, z) => x + ',' + y + ',' + z;
    W.key = K;
    W.inside = (x, y) => x >= 0 && y >= 0 && x < W.n && y < W.n;
    W.get = (x, y, z) => { const b = W.blocks.get(K(x, y, z)); return b ? b.t : null; };
    W.set = (x, y, z, t, quiet) => { const k = K(x, y, z); if (t) { W.blocks.set(k, { x, y, z, t }); if (!quiet && !reduce) pops.set(k, performance.now()); } else W.blocks.delete(k); sorted = null; W.touch(); };
    W.clear = () => { W.blocks.clear(); pops.clear(); sorted = null; W.touch(); };
    W.top = (x, y) => { let z = 0; for (let i = 0; i < 40; i++) if (W.blocks.has(K(x, y, i))) z = i + 1; return z; };
    W.count = t => { if (!t) return W.blocks.size; let n = 0; W.blocks.forEach(b => { if (b.t === t) n++; }); return n; };
    W.touch = () => { dirty = true; };

    function camera() {
      cy = cos(W.yaw); sy = sin(W.yaw); cp = cos(W.pitch); sp = sin(W.pitch);
      const f = W.focus, span = f ? f.r : W.n;
      S = Math.min(w / (span * 1.4), h / (span * 1.34 * sp + 3.2 * cp)) * W.zoom;
      const fx = f ? f.x : W.n / 2, fy = f ? f.y : W.n / 2;
      ox = w * (.5 + W.shiftX) - S * (fx * cy - fy * sy); oy = h * (.55 + W.shiftY) - S * ((fx * sy + fy * cy) * sp);
    }
    const P = (x, y, z) => [ox + S * (x * cy - y * sy), oy + S * ((x * sy + y * cy) * sp - z * cp)];
    W.project = P;
    const depth = (x, y, z) => (x * sy + y * cy) * cp + z * sp;
    W.unproject = (px, py) => { const a = (px - ox) / S, b = (py - oy) / S / sp; return [a * cy + b * sy, -a * sy + b * cy]; };

    /* помітна грань для z із «розсуванням» шарів */
    const Z = z => z * (1 + W.lift);
    function quad(tex, a, u, v, alpha) {
      const e = .012; ctx.setTransform(dpr * (u[0] - a[0]) / TX, dpr * (u[1] - a[1]) / TX, dpr * (v[0] - a[0]) / TX, dpr * (v[1] - a[1]) / TX, dpr * a[0], dpr * a[1]);
      if (alpha != null) ctx.globalAlpha = alpha;
      ctx.drawImage(tex, -TX * e, -TX * e, TX * (1 + 2 * e), TX * (1 + 2 * e)); if (alpha != null) ctx.globalAlpha = 1;
    }
    const base = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const poly = pts => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); };

    function drawBlock(b, now, alpha) {
      const T = TYPES[b.t], H = T.h || 1, { x, y, z } = b, k = K(x, y, z);
      const solid = q => { const o = W.blocks.get(q); return o && !TYPES[o.t].h && !(TYPES[o.t].a && !T.a); };
      let g = 1; const p0 = pops.get(k); if (p0 != null) { const q = (now - p0) / 260; if (q >= 1) pops.delete(k); else g = q < .6 ? .4 + q * 1.15 : 1.09 - (q - .6) * .225; }
      const m = (1 - g) / 2, x0 = x + m, x1 = x + 1 - m, y0 = y + m, y1 = y + 1 - m, z0 = Z(z), z1 = z0 + H * g, open = W.lift > .02 || g !== 1;
      const xf = sy >= 0 ? x1 : x0, yf = cy >= 0 ? y1 : y0, zt = z0 + H, X = sy >= 0 ? x + 1 : x, Y = cy >= 0 ? y + 1 : y, lit = Math.abs(cy) > Math.abs(sy);
      if (open || !solid(K(x + (sy >= 0 ? 1 : -1), y, z))) { const f = sy >= 0 ? [P(xf, y1, z1), P(xf, y0, z1), P(xf, y1, z0)] : [P(xf, y0, z1), P(xf, y1, z1), P(xf, y0, z0)]; quad(texture(b.t, lit ? 2 : 1), f[0], f[1], f[2], alpha); if (!alpha) faces.push({ b, n: [sy >= 0 ? 1 : -1, 0, 0], p: g === 1 ? f : [P(X, y, zt), P(X, y + 1, zt), P(X, y, z0)] }); }
      if (open || !solid(K(x, y + (cy >= 0 ? 1 : -1), z))) { const f = cy >= 0 ? [P(x0, yf, z1), P(x1, yf, z1), P(x0, yf, z0)] : [P(x1, yf, z1), P(x0, yf, z1), P(x1, yf, z0)]; quad(texture(b.t, lit ? 1 : 2), f[0], f[1], f[2], alpha); if (!alpha) faces.push({ b, n: [0, cy >= 0 ? 1 : -1, 0], p: g === 1 ? f : [P(x, Y, zt), P(x + 1, Y, zt), P(x, Y, z0)] }); }
      if (open || H < 1 || !solid(K(x, y, z + 1))) { const f = [P(x0, y0, z1), P(x1, y0, z1), P(x0, y1, z1)]; quad(texture(b.t, 0), f[0], f[1], f[2], alpha); if (!alpha) faces.push({ b, n: [0, 0, 1], p: g === 1 ? f : [P(x, y, zt), P(x + 1, y, zt), P(x, y + 1, zt)] });
        if (W.glow && W.glow.has(k)) { base(); poly([f[0], f[1], P(x1, y1, z1), f[2]]); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(); } }
      if (T.glow && SCENES[W.scene].night) { base(); const q = P(x + .5, y + .5, z0 + .5), r = S * 2.1, gr = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); gr.addColorStop(0, 'rgba(255,214,100,.5)'); gr.addColorStop(1, 'rgba(255,214,100,0)'); ctx.fillStyle = gr; ctx.fillRect(q[0] - r, q[1] - r, 2 * r, 2 * r); }
    }
    function cellPoly(x, y, z, m, hgt) { return [P(x + m, y + m, z), P(x + 1 - m, y + m, z), P(x + 1 - m, y + 1 - m, z), P(x + m, y + 1 - m, z)]; }
    function wire(x, y, z, col, now, fill) {
      base(); const pulse = reduce ? .6 : .55 + .25 * sin(now * .005); const zz = Z(z);
      const A = cellPoly(x, y, zz, .06), B = cellPoly(x, y, zz + .94, .06);
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.4, S * .045); ctx.lineJoin = 'round'; ctx.globalAlpha = pulse;
      if (fill) { ctx.fillStyle = col; ctx.globalAlpha = pulse * .28; poly(B); ctx.fill(); ctx.globalAlpha = pulse; }
      ctx.setLineDash([S * .16, S * .12]); poly(A); ctx.stroke(); poly(B); ctx.stroke(); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(A[i][0], A[i][1]); ctx.lineTo(B[i][0], B[i][1]); ctx.stroke(); }
      ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    /* місце для блока: напівпрозорий об'єм без зайвих ліній усередині; flat — плитка на землі */
    function ghost(g, now, set) {
      base(); const { x, y, z } = g, H = g.flat ? .14 : 1, z0 = Z(z), z1 = z0 + H, has = (a, b, c) => !g.flat && set.has(K(a, b, c)), pulse = reduce ? .75 : .7 + .25 * sin(now * .005 + (x + y) * .6), m = g.flat ? .07 : 0;
      const a0 = x + m, a1 = x + 1 - m, b0 = y + m, b1 = y + 1 - m, xf = sy >= 0 ? a1 : a0, yf = cy >= 0 ? b1 : b0, F = [];
      if (!has(x + (sy >= 0 ? 1 : -1), y, z)) F.push([[P(xf, b0, z0), P(xf, b1, z0), P(xf, b1, z1), P(xf, b0, z1)], .34]);
      if (!has(x, y + (cy >= 0 ? 1 : -1), z)) F.push([[P(a0, yf, z0), P(a1, yf, z0), P(a1, yf, z1), P(a0, yf, z1)], .46]);
      if (!has(x, y, z + 1)) F.push([[P(a0, b0, z1), P(a1, b0, z1), P(a1, b1, z1), P(a0, b1, z1)], g.flat ? .9 : .6]);
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1.2, S * .035); for (const [q, a] of F) { poly(q); ctx.globalAlpha = a * pulse; ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.globalAlpha = .85; ctx.strokeStyle = '#FFFFFF'; ctx.stroke(); } ctx.globalAlpha = 1;
    }
    /* дерево й соняшник — прикраси острова */
    function drawProp(c, kind, t) {
      const sw = reduce ? 0 : sin(t * .0012) * .02;
      if (kind === 'tree') { c.fillStyle = '#8A5A3A'; rr(c, -.09, -.75, .18, .78, .06); c.fill(); for (const [x, y, r, k] of [[-.3, -.95, .34, '#3E9A52'], [.3, -.98, .34, '#3E9A52'], [0, -1.35, .42, '#4DB062'], [0, -1, .42, '#4DB062'], [-.12, -1.48, .2, '#7ACB82'], [-.34, -1.06, .13, '#7ACB82']]) ell(c, x + sw * -y * 1.5, y, r, r, k); for (const [x, y] of [[.2, -1.2], [-.2, -.85], [.36, -.88]]) ell(c, x, y, .06, .06, '#E5484D'); }
      else { c.strokeStyle = '#3E9A52'; c.lineWidth = .06; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(.06, -.5, sw * 2, -.95); c.stroke(); ell(c, .14, -.4, .14, .06, '#4DB062', -.5); for (let i = 0; i < 12; i++) ell(c, sw * 2 + .2 * cos(i * .5236), -1.02 + .2 * sin(i * .5236), .1, .055, i % 2 ? '#FFC93C' : '#F5B31B', i * .5236); ell(c, sw * 2, -1.02, .13, .13, '#6B3F1D'); }
    }
    function pill(text, x, y, size, bg, fg) {
      ctx.font = `800 ${size}px ${opt.font || 'Nunito, Manrope, system-ui, sans-serif'}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = ctx.measureText(text).width, pw = tw + size * .95, ph = size * 1.5; ctx.fillStyle = bg; rr(ctx, x - pw / 2, y - ph / 2, pw, ph, ph / 2); ctx.fill(); ctx.fillStyle = fg; ctx.fillText(text, x, y + size * .06);
    }

    function sky(now) {
      const C = SCENES[W.scene], g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, C.sky[0]); g.addColorStop(1, C.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const R = Math.min(w, h), par = W.yaw * R * .35, wrap = v => ((v % (w * 1.5)) + w * 1.5) % (w * 1.5) - w * .25;
      ell(ctx, wrap(w * .8 - par * .4), h * .15, R * .075, R * .075, C.night ? '#FFF3CF' : '#FFE27A'); if (C.night) for (let i = 0; i < 26; i++) ell(ctx, wrap(i * 97.3 - par * .4), (i * 53.7) % (h * .42), 1.3, 1.3, '#FFFFFF');
      ctx.globalAlpha = C.night ? .35 : .9; for (let i = 0; i < 4; i++) { const x = wrap(i * w * .4 + 40 - par * .6 + (reduce ? 0 : now * .006)), y = h * (.09 + .075 * ((i * 2) % 3)), r = R * (.035 + .012 * (i % 3)); for (const [a, b, q] of [[-1.5, .3, .8], [0, 0, 1.25], [1.4, .25, .9], [.3, .6, 1.1]]) ell(ctx, x + a * r, y + b * r, q * r * 1.25, q * r * .8, '#FFFFFF'); } ctx.globalAlpha = 1;
      for (let L = 0; L < 2; L++) { ctx.fillStyle = C.hill[L]; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w + 12; x += 12) { const a = (x + par * (.8 + L * .5)) / R; ctx.lineTo(x, h * (.5 + L * .13) - R * (.055 * sin(a * 2.1 + L * 2) + .035 * sin(a * 4.7 + L))); } ctx.lineTo(w, h); ctx.closePath(); ctx.fill(); }
    }
    function ground(now) {
      const C = SCENES[W.scene], n = W.n, m = .35;
      /* край острівця з округлими кутами */
      const ring = (z, ex) => { const r = 1.1, pts = []; for (const [qx, qy, a0] of [[n + ex - r, n + ex - r, 0], [r - ex, n + ex - r, 1], [r - ex, r - ex, 2], [n + ex - r, r - ex, 3]]) for (let i = 0; i <= 5; i++) { const a = (a0 + i / 5) * PI / 2; pts.push(P(qx + r * cos(a), qy + r * sin(a), z)); } return pts; };
      const soil = (z0, z1, ex, col) => { ctx.fillStyle = col; const a = ring(z0, ex), b = ring(z1, ex); poly(b); ctx.fill(); for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length; poly([a[i], a[j], b[j], b[i]]); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.stroke(); } };
      ctx.fillStyle = 'rgba(30,20,70,.16)'; poly(ring(-2.1, -.2)); ctx.fill();
      soil(-.9, -1.55, -.35, C.soil[1]); soil(-.3, -1, m - .1, C.soil[0]); soil(0, -.36, m, C.edge);
      ctx.fillStyle = C.g[1]; poly(ring(0, m)); ctx.fill();
      ctx.fillStyle = C.g[0]; for (let y = 0; y < n; y++) for (let x = (y % 2); x < n; x += 2) { poly(cellPoly(x, y, 0, 0)); ctx.fill(); }
      /* квіточки по краю */
      for (let i = 0; i < n; i++) for (const [x, y] of [[i + .5, -.16], [i + .2, n + .16], [-.16, i + .4], [n + .16, i + .7]]) if ((i * 7 + Math.round(x * 3 + y * 5)) % 3 === 0) { const p = P(x, y, 0); if (W.scene === 'snow') continue; for (let q = 0; q < 5; q++) ell(ctx, p[0] + S * .055 * cos(q * 1.26), p[1] + S * .04 * sin(q * 1.26), S * .042, S * .035, i % 2 ? '#FFFFFF' : '#FFC2DA'); ell(ctx, p[0], p[1], S * .032, S * .028, '#FFC93C'); }
      for (const k of W.marks) { const q = cellPoly(k.x, k.y, 0, k.m == null ? .05 : k.m); ctx.globalAlpha = k.a || .8; ctx.fillStyle = k.c || '#FFFFFF'; poly(q); ctx.fill(); ctx.globalAlpha = 1; if (k.t) { const p = P(k.x + .5, k.y + .5, 0); ctx.font = `800 ${Math.max(11, S * .42)}px ${opt.font || 'Nunito, Manrope, system-ui, sans-serif'}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#24402A'; ctx.fillText(k.t, p[0], p[1]); } }
    }

    function draw(now) {
      base(); camera(); faces = []; sky(now); ground(now);
      if (!sorted || sorted.yaw !== W.yaw || sorted.pitch !== W.pitch) { sorted = [...W.blocks.values()].map(b => ({ d: depth(b.x + .5, b.y + .5, b.z + .5), b })); sorted.sort((a, b) => a.d - b.d); sorted.yaw = W.yaw; sorted.pitch = W.pitch; }
      const extra = [];
      const gs = new Set(W.ghosts.map(g => K(g.x, g.y, g.z))); for (const g of W.ghosts) extra.push({ d: depth(g.x + .5, g.y + .5, g.z + .5), f: () => ghost(g, now, gs) });
      for (const q of W.props) extra.push({ d: depth(q.x + .5, q.y + .5, .5), f: () => { base(); const p = P(q.x + .5, q.y + .5, 0), u = S * (q.s || 1.15); ell(ctx, p[0], p[1], u * .34, u * .13, 'rgba(30,20,70,.2)'); ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(u, u); drawProp(ctx, q.kind, now + q.x * 900); ctx.restore(); } });
      if (W.hover) { const g = W.hover; extra.push({ d: depth(g.x + .5, g.y + .5, g.z + .5) + .01, f: () => g.t ? drawBlock(Object.assign({}, g), now, .5) : wire(g.x, g.y, g.z, g.c || '#FFFFFF', now) }); }
      if (W.cursor) { const g = W.cursor; extra.push({ d: depth(g.x + .5, g.y + .5, g.z + .5) + .02, f: () => wire(g.x, g.y, g.z, '#5B2BD9', now, 1) }); }
      for (const a of W.animals) extra.push({ d: depth(a.px + .5, a.py + .5, a.pz + .45), f: () => { base(); const p = P(a.px + .5, a.py + .5, a.pz), u = S * 1.3; ell(ctx, p[0], p[1], u * .28, u * .1, 'rgba(30,20,70,.2)'); ctx.save(); ctx.translate(p[0], p[1] - u * (a.hop ? .32 * sin(a.hop * PI) : 0)); ctx.scale(u, u); drawAnimal(ctx, a.kind, now + a.seed * 700, a.flip, a.hop); ctx.restore(); if (a.say) pill(a.say, p[0], p[1] - u * 1.05, Math.max(12, S * .32), '#FFFFFF', '#2B2140'); } });
      if (W.bot) { const b = W.bot; extra.push({ d: depth(b.px + .5, b.py + .5, b.pz + 1), f: () => {
        base(); const a = b.dir * PI / 2 + (b.turn || 0), fx = cos(a), fy = sin(a), q = P(b.px + .5, b.py + .5, b.pz + .03);
        ctx.globalAlpha = .9; ctx.fillStyle = '#FFFFFF'; const pt = (f, s) => P(b.px + .5 + fx * f - fy * s, b.py + .5 + fy * f + fx * s, b.pz + .03);
        poly([pt(.98, 0), pt(.6, .3), pt(.6, .12), pt(.1, .12), pt(.1, -.12), pt(.6, -.12), pt(.6, -.3)]); ctx.fill(); ctx.strokeStyle = '#5B2BD9'; ctx.lineWidth = Math.max(1.5, S * .05); ctx.lineJoin = 'round'; ctx.stroke(); ctx.globalAlpha = 1;
        ell(ctx, q[0], q[1], S * .24, S * .1, 'rgba(30,20,70,.22)');
        const u = S * 1.35; ctx.save(); ctx.translate(q[0], q[1] - S * (.34 + (reduce ? 0 : .05 * sin(now * .004)))); ctx.scale(u, u); drawBot(ctx, now, fx * cy - fy * sy, fx * sy + fy * cy, b.load, b.mood); ctx.restore(); } }); }
      extra.sort((a, b) => a.d - b.d);
      let e = 0; for (const s of sorted) { while (e < extra.length && extra[e].d <= s.d) extra[e++].f(); drawBlock(s.b, now); } while (e < extra.length) extra[e++].f();
      base();
      if (W.dims) { const d = W.dims, C2 = '#FFFFFF'; const lab = (x, y, t) => { const p = P(x, y, 0); pill(t, p[0], p[1], Math.max(14, S * .5), '#5B2BD9', C2); }; const yy = cy >= 0 ? d.y + d.l + 1.6 : d.y - 1.6, xx = sy >= 0 ? d.x + d.w + 1.6 : d.x - 1.6; lab(d.x + d.w / 2, yy, String(d.w)); lab(xx, d.y + d.l / 2, String(d.l)); }
      if (W.handle) { const p = P(W.handle.x + .5, W.handle.y + .5, 0), r = Math.max(13, S * .5) * (reduce ? 1 : 1 + .06 * sin(now * .006)); ell(ctx, p[0], p[1], r, r, '#FFFFFF'); ell(ctx, p[0], p[1], r * .8, r * .8, '#F2387C'); ctx.fillStyle = '#FFFFFF'; for (const a of [0, 1, 2, 3]) { ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(a * PI / 2 + PI / 4); ctx.beginPath(); ctx.moveTo(r * .62, 0); ctx.lineTo(r * .3, r * .22); ctx.lineTo(r * .3, -r * .22); ctx.fill(); ctx.restore(); } }
      for (const l of W.labels) { const p = P(l.x, l.y, l.lz ? Z(l.z) : l.z); pill(l.t, p[0], p[1], Math.max(15, S * .5) * (l.s || 1), l.bg || '#FFFFFF', l.fg || '#2B2140'); }
      for (const q of parts) { ctx.globalAlpha = clamp(q.life / 400, 0, 1); ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.r); ctx.fillStyle = q.c; ctx.fillRect(-q.s / 2, -q.s / 2, q.s, q.s * .7); ctx.restore(); } ctx.globalAlpha = 1;
      if (SCENES[W.scene].flakes && !reduce) for (let i = 0; i < 60; i++) ell(ctx, (i * 137.5 + sin(now * .0006 + i) * 22) % w, (i * 71.3 + now * (.02 + (i % 5) * .006)) % h, 1.4 + i % 3, 1.4 + i % 3, 'rgba(255,255,255,.9)');
      if (SCENES[W.scene].night) { ctx.fillStyle = `rgba(35,20,90,${SCENES[W.scene].night * .35})`; ctx.fillRect(0, 0, w, h); }
    }

    /* ---------- рух ---------- */
    W.tween = (ms, step, done) => { if (reduce) ms = Math.min(ms, 60); const t = { t0: performance.now(), ms, step, done }; tweens.push(t); W.touch(); return t; };
    W.addAnimal = (kind, x, y, z) => { const a = { kind, x, y, z: z || 0, px: x, py: y, pz: z || 0, hop: 0, flip: Math.random() < .5, seed: Math.random() * 9, next: performance.now() + 600 + Math.random() * 1800, say: '' }; W.animals.push(a); W.touch(); return a; };
    W.hopTo = (a, x, y) => { const z = W.standZ(x, y), sx = a.px, s2 = a.py, s3 = a.pz; a.flip = ((x - a.x) * cy - (y - a.y) * sy) < 0; a.x = x; a.y = y; a.z = z; W.tween(340, q => { a.px = sx + (x - sx) * q; a.py = s2 + (y - s2) * q; a.pz = s3 + (z - s3) * q; a.hop = q; }, () => { a.hop = 0; }); };
    W.standZ = (x, y) => { let z = W.top(x, y); if (z && TYPES[W.get(x, y, z - 1)].h) z = z - 1 + TYPES[W.get(x, y, z - 1)].h; return z; };
    W.cheer = () => W.animals.forEach((a, i) => { for (let r = 0; r < 3; r++) setTimeout(() => { if (!dead) W.tween(330, q => { a.hop = q; }, () => { a.hop = 0; }); }, i * 90 + r * 400); });
    W.mayWalk = null;                        /* (тварина, x, y) → чи можна туди стрибнути */
    function wander(now) {
      for (const a of W.animals) { if (a.hop || now < a.next) continue; a.next = now + 900 + Math.random() * 2600; if (reduce) continue;
        const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(d => [a.x + d[0], a.y + d[1]]).filter(([x, y]) => W.inside(x, y) && Math.abs(W.standZ(x, y) - a.z) < .5 && !W.animals.some(o => o !== a && o.x === x && o.y === y) && !W.props.some(q => q.x === x && q.y === y) && !(W.bot && W.bot.x === x && W.bot.y === y) && (!W.mayWalk || W.mayWalk(a, x, y)));
        if (opts.length && Math.random() < .75) { const o = opts[Math.floor(Math.random() * opts.length)]; W.hopTo(a, o[0], o[1]); } }
    }
    W.confetti = () => { if (reduce) return; const col = ['#F2387C', '#FFC93C', '#35B8BF', '#8E5BD0', '#58B368', '#FFFFFF']; for (let i = 0; i < 90; i++) parts.push({ x: w * (.2 + Math.random() * .6), y: h * .5, vx: (Math.random() - .5) * .5, vy: -.35 - Math.random() * .4, r: Math.random() * 6, vr: (Math.random() - .5) * .012, s: 7 + Math.random() * 7, c: col[i % 6], life: 1700 + Math.random() * 900 }); };
    W.busy = () => tweens.length > 0;

    function frame(now) {
      if (dead) return; raf = requestAnimationFrame(frame);
      const dt = Math.min(60, now - last), live = tweens.length || parts.length || pops.size;
      /* у спокої малюємо рідше, щоб слабкий ноутбук не грівся */
      const idle = reduce ? 1e9 : (W.animals.length || W.bot || W.ghosts.length || W.handle || W.autoSpin || SCENES[W.scene].flakes) ? 45 : 90;
      if (!dirty && !live && now - last < idle) return;
      last = now; dirty = false;
      if (document.hidden || !w) return;
      for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i], q = clamp((now - t.t0) / t.ms, 0, 1); t.step(q); if (q >= 1) { tweens.splice(i, 1); t.done && t.done(); } }
      for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += .0009 * dt; q.r += q.vr * dt; q.life -= dt; if (q.life < 0 || q.y > h + 20) parts.splice(i, 1); }
      if (W.autoSpin && !reduce) W.yaw += W.autoSpin * dt;
      wander(now); draw(now);
    }
    W.render = () => { if (w) draw(performance.now()); };
    W.resize = () => { const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return; w = r.width; h = r.height; dpr = Math.min(window.devicePixelRatio || 1, 2); if (w * h * dpr * dpr > 2.4e6) dpr = Math.max(1, Math.sqrt(2.4e6 / (w * h))); canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); W.touch(); };
    W.size = () => ({ w, h, S });

    /* ---------- що під пальцем ---------- */
    W.pick = (px, py) => {
      for (let i = faces.length - 1; i >= 0; i--) { const f = faces[i], [a, u, v] = f.p, ux = u[0] - a[0], uy = u[1] - a[1], vx = v[0] - a[0], vy = v[1] - a[1], D = ux * vy - uy * vx; if (Math.abs(D) < 1e-6) continue; const qx = px - a[0], qy = py - a[1], s = (qx * vy - qy * vx) / D, t = (ux * qy - uy * qx) / D; if (s >= 0 && s <= 1 && t >= 0 && t <= 1) return { b: f.b, n: f.n, to: { x: f.b.x + f.n[0], y: f.b.y + f.n[1], z: f.b.z + f.n[2] } }; }
      const g = W.unproject(px, py), x = Math.floor(g[0]), y = Math.floor(g[1]); return W.inside(x, y) ? { b: null, to: { x, y, z: 0 } } : null;
    };
    W.pickAnimal = (px, py) => W.animals.find(a => { const p = P(a.px + .5, a.py + .5, a.pz + .5); return Math.hypot(p[0] - px, p[1] - py) < S * .5; });

    /* ---------- мишка, палець, два пальці, коліщатко ---------- */
    const ptr = new Map(); let mode = null, start = null, pinch = null;
    const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const on = (n, f, o) => canvas.addEventListener(n, f, o);
    on('pointerdown', e => {
      if (canvas.setPointerCapture) try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* старі браузери */ }
      const p = at(e); ptr.set(e.pointerId, p); W.cursor = null; W.autoSpin = 0;
      if (ptr.size === 1) { start = { p, yaw: W.yaw, pitch: W.pitch, right: e.button === 2 }; mode = W.onGrab && W.onGrab(p[0], p[1]) ? 'grab' : 'tap'; }
      else if (ptr.size === 2) { mode = 'pinch'; const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: W.zoom, mx: (a[0] + b[0]) / 2, yaw: W.yaw }; }
    });
    on('pointermove', e => {
      const p = at(e);
      if (!ptr.has(e.pointerId)) { if (e.pointerType !== 'touch' && W.onHover) W.onHover(p[0], p[1]); return; }
      ptr.set(e.pointerId, p);
      if (mode === 'grab') return W.onDrag && W.onDrag(p[0], p[1]);
      if (mode === 'pinch' && ptr.size >= 2) { const [a, b] = [...ptr.values()]; W.zoom = clamp(pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d, .6, 2.6); W.yaw = pinch.yaw - ((a[0] + b[0]) / 2 - pinch.mx) * .008; return W.touch(); }
      if (!start) return; const dx = p[0] - start.p[0], dy = p[1] - start.p[1];
      if (mode === 'tap' && Math.hypot(dx, dy) > (e.pointerType === 'touch' ? 12 : 6)) { mode = 'turn'; W.hover = null; }
      if (mode === 'turn') { W.yaw = start.yaw - dx * .009; W.pitch = clamp(start.pitch + dy * .006, .3, 1.35); W.touch(); }
    });
    const up = (e, cancel) => {
      const p = at(e), had = ptr.delete(e.pointerId); if (!had) return;
      if (mode === 'tap' && !cancel && start) W.onTap && W.onTap(p[0], p[1], start.right);
      if (mode === 'grab') W.onDrop && W.onDrop();
      if (!ptr.size) { mode = null; start = null; } else if (mode === 'pinch') mode = 'wait';
    };
    on('pointerup', e => up(e)); on('pointercancel', e => up(e, true)); on('pointerleave', () => { if (!ptr.size && W.hover) { W.hover = null; W.touch(); } });
    on('contextmenu', e => e.preventDefault());
    on('wheel', e => { if (!e.ctrlKey && !W.wheelZoom) return; e.preventDefault(); W.zoom = clamp(W.zoom * (e.deltaY < 0 ? 1.1 : .91), .6, 2.6); W.touch(); }, { passive: false });
    W.turn = d => { const a = W.yaw, b = a + d; W.tween(280, q => { W.yaw = a + (b - a) * q; }); };
    W.zoomBy = k => { W.zoom = clamp(W.zoom * k, .6, 2.6); W.touch(); };
    W.view = v => { if (v.yaw != null) W.yaw = v.yaw; if (v.pitch != null) W.pitch = v.pitch; W.zoom = v.zoom || 1; W.touch(); };

    /* ---------- загони: клітинки, з яких не вийти на край світу ---------- */
    W.pens = () => {
      const n = W.n, seen = new Uint8Array(n * n), wall = (x, y) => { const t = W.get(x, y, 0); return !!t && !TYPES[t].h; }, out = [];
      for (let i = 0; i < n * n; i++) { const sx = i % n, sy0 = (i - sx) / n; if (seen[i] || wall(sx, sy0)) continue;
        const st = [[sx, sy0]], cells = []; let open = false, sides = 0; seen[i] = 1;
        while (st.length) { const [x, y] = st.pop(); cells.push([x, y]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy; if (!W.inside(a, b)) { open = true; continue; } if (wall(a, b)) { sides++; continue; } if (!seen[a + b * n]) { seen[a + b * n] = 1; st.push([a, b]); } } }
        if (open) continue; const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), pw = Math.max(...xs) - x0 + 1, pl = Math.max(...ys) - y0 + 1;
        out.push({ cells, area: cells.length, perimeter: sides, x: x0, y: y0, w: pw, l: pl, rect: pw * pl === cells.length }); }
      return out;
    };
    const ro = window.ResizeObserver ? new ResizeObserver(() => { W.resize(); W.render(); }) : null; if (ro) ro.observe(canvas); const onR = () => W.resize(); window.addEventListener('resize', onR);
    W.destroy = () => { dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); window.removeEventListener('resize', onR); };
    W.resize(); raf = requestAnimationFrame(frame);
    return W;
  };
  window.BlocksWorld.TYPES = TYPES; window.BlocksWorld.ANIMALS = ANIMALS; window.BlocksWorld.SCENES = SCENES;
  /* картинка блока чи тварини для кнопки */
  window.BlocksWorld.icon = (kind, px) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = px || 72; const c = cv.getContext('2d'), s = cv.width;
    if (ANIMALS[kind]) { c.translate(s * .47, s * .88); c.scale(s * .92, s * .92); drawAnimal(c, kind, 1000, false, 0); return cv; }
    if (kind === 'bot') { c.translate(s * .5, s * .97); c.scale(s * .86, s * .86); drawBot(c, 1000, .2, 1, null, null); return cv; }
    const q = (a, u, v, f) => { c.setTransform((u[0] - a[0]) * s / TX, (u[1] - a[1]) * s / TX, (v[0] - a[0]) * s / TX, (v[1] - a[1]) * s / TX, a[0] * s, a[1] * s); c.drawImage(texture(kind, f), 0, 0); };
    const H = TYPES[kind].h ? .2 : .47, t = TYPES[kind].h ? .3 : .03; q([.07, t + .235], [.5, t + .47], [.07, t + .235 + H], 1); q([.5, t + .47], [.93, t + .235], [.5, t + .47 + H], 2); q([.5, t], [.93, t + .235], [.07, t + .235], 0); return cv;
  };
})();
