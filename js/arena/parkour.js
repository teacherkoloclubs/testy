/* =====================================================================
   «Паркур знань» — 3D-гра для 5–9 класів. Світ «Небесні острови».
   Рушій — js/arena/three.js (three.js, MIT), працює без інтернету. Зміст — із матеріалів уроку (js/arena/mine.js).
   Смуга складається з п'яти ділянок; після кожної — брама знань: стань на плиту з правильною відповіддю.
   Набір і порядок ділянок залежать від уроку, але для одного уроку завжди ті самі (тому діє «привид» рекорду).
   ParkourGame(st, M, api, tools) → запускає гру в елементі st.
   ===================================================================== */
(function () {
  'use strict';
  const G = 27, JUMP = 10.4, SPEED = 6.6, HALF = 0.3, TALL = 1.55, STEP = 1 / 90;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const HERO = ['#FF6B4A', '#2F80ED', '#27AE60', '#9B51E0', '#F2B705', '#EB5E9C'], ANS = ['#E8505B', '#2F80ED', '#F2A900', '#27A567'], ABC = 'АБВГ';
  const NAMES = { isles: 'Острови', ferry: 'Пороми', spin: 'Вертушки', crumble: 'Хиткі плити', pads: 'Трампліни', blink: 'Блимавки' };

  window.ParkourGame = function (st, M, api, tools) {
    const T = window.THREE3, { esc, rt, shuffle, pairQ, plain } = tools;
    const jr = api.cls <= 4, small = matchMedia('(pointer:coarse)').matches;
    const pref = (k, d) => { const v = api.pref.get(k); return v == null ? d : v; };

    /* ---------- запитання: спершу з уроку, далі з пройдених уроків розділу ---------- */
    const bank = (() => {
      const norm = (o) => shuffle(o.qs.filter(q => q.a.length <= 4).map(q => ({ q: q.q, e: q.e, a: q.a, c: q.c, ex: q.ex })));
      const tf = o => shuffle(o.tf).map(x => ({ q: x.q, a: ['Правда', 'Неправда'], c: x.ok ? 0 : 1, ex: x.ex, tf: 1 }));
      const terms = shuffle(M.terms.map(p => pairQ(p, M.terms)).filter(Boolean)).slice(0, 4);
      const own = norm(M.own), otf = tf(M.own), past = norm(M.past), ptf = tf(M.past), r = [];
      while (own.length || otf.length) { r.push(...own.splice(0, 3)); r.push(...otf.splice(0, 1)); }
      const rest = shuffle(past.concat(ptf.slice(0, 6), terms)); return r.concat(rest);
    })();
    let bi = 0; const nextQ = () => { const q = bank[bi++ % bank.length], o = q.tf ? [0, 1] : shuffle(q.a.map((_, i) => i)); return { q: q.q, e: q.e, ex: q.ex, a: o.map(i => q.a[i]), c: o.indexOf(q.c) }; };

    /* ---------- розмітка ---------- */
    let hero = pref('hero', HERO[0]), low = pref('low', false), snd = pref('snd', false);
    st.innerHTML = `<div class="pk" tabindex="-1"><div class="pk-view"></div>
      <div class="pk-hud"><span class="pk-chip" data-t>⏱ 0:00</span><span class="pk-chip" data-c>🪙 0/0</span><span class="pk-chip" data-g></span><i></i>
        <button type="button" data-snd title="Звук" aria-label="Звук"></button><button type="button" data-low title="Простіша графіка для слабких комп’ютерів" aria-label="Простіша графіка"></button><button type="button" data-full title="На весь екран" aria-label="На весь екран">⛶</button><button type="button" data-pause title="Пауза (P)" aria-label="Пауза">⏸</button></div>
      <div class="pk-prog" aria-hidden="true"><i></i></div><div class="pk-toast" aria-live="polite"></div><div class="pk-quiz" hidden aria-live="polite"></div>
      <button type="button" class="pk-help" hidden>🪂 Перенести до брами</button>
      <div class="pk-touch" ${small ? '' : 'hidden'}><div class="pk-joy"><i></i></div><button type="button" class="pk-jump" aria-label="Стрибок"><svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V5M5 12l7-7 7 7"/></svg></button></div>
      <div class="pk-over"></div></div>`;
    const $ = s => st.querySelector(s), root = $('.pk'), view = $('.pk-view'), over = $('.pk-over'), quizEl = $('.pk-quiz'), toastEl = $('.pk-toast');

    let ren;
    try { ren = new T.WebGLRenderer({ antialias: !low, powerPreference: 'high-performance' }); } catch (e) { ren = null; }
    if (!ren) { st.innerHTML = '<div class="ar-note no"><b>3D тут не працює.</b> Браузер або відеокарта не підтримують WebGL. Спробуй інший браузер чи комп’ютер або обери іншу гру.</div>'; return; }
    ren.outputColorSpace = T.SRGBColorSpace; view.appendChild(ren.domElement);
    const cv = ren.domElement; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Тривимірний світ гри');

    /* ---------- сцена ---------- */
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, 0.1, 260), FOG = '#CFEBFA';
    { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#3C8FE0'); g.addColorStop(0.45, '#8CCBF3'); g.addColorStop(0.72, '#DDF1FA'); g.addColorStop(1, '#FFF3DC'); x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; scene.background = t; }
    scene.fog = new T.Fog(FOG, 38, 120);
    scene.add(new T.HemisphereLight('#EAF6FF', '#C9A98A', 2.1));
    const sun = new T.DirectionalLight('#FFF1D2', 2.6); sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = sc.bottom = -20; sc.right = sc.top = 20; sc.near = 1; sc.far = 70; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
    const mats = {}, mat = (c, o) => { const k = c + JSON.stringify(o || {}); return mats[k] || (mats[k] = new T.MeshLambertMaterial(Object.assign({ color: c }, o))); };
    const geos = {}, geo = (k, f) => geos[k] || (geos[k] = f());
    const mesh = (g, m, x, y, z, par, sh) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); q.castShadow = sh !== 0; q.receiveShadow = true; (par || scene).add(q); return q; };
    const rbox = (w, h, d, r) => geo(['b', w.toFixed(2), h.toFixed(2), d.toFixed(2)].join(), () => new T.RoundedBoxGeometry(w, h, d, 2, Math.min(r || 0.14, h / 2.1)));
    const letterTex = (s, bg, fg, w, h, size) => { const c = document.createElement('canvas'); c.width = w || 256; c.height = h || 256; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = fg || '#fff'; x.font = `800 ${size || 170}px Manrope, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, c.width / 2, c.height / 2 + 8); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };

    /* ---------- складові смуги ---------- */
    const CT = jr ? 1.5 : 0.75; /* скільки секунд тримається хитка плита */
    const R = rng(hash(M.course.id + ':' + M.lesson.id)), S = [], coins = [], bars = [], gates = [], anim = [], secs = [];
    /* S — тверді тіла: x, z — центр, y — верх, w × h × d (коробка) або r (диск) */
    const solid = o => { o = Object.assign({ on: true, dx: 0, dy: 0, dz: 0, h: 0.6 }, o); if (o.r) { o.w = o.d = o.r * 2; } S.push(o); return o; };
    const slab = (x, y, z, w, d, col, o) => { const h = 0.6, m = mesh(rbox(w, h, d), mat(col), x, y - h / 2, z); mesh(rbox(w * 0.86, 0.3, d * 0.86), mat('#5C4A78'), 0, -h / 2 - 0.1, 0, m); return solid(Object.assign({ x, y, z, w, d, h, m, my: -h / 2 }, o)); };
    const island = (x, y, z, r, o) => { const g = new T.Group(); g.position.set(x, y, z); scene.add(g);
      mesh(geo('ig' + r, () => new T.CylinderGeometry(r, r * 0.97, 0.45, 22)), mat('#74CF5C'), 0, -0.22, 0, g); mesh(geo('id' + r, () => new T.CylinderGeometry(r * 0.96, r * 0.78, 0.8, 14)), mat('#C08752'), 0, -0.82, 0, g); mesh(geo('ir' + r, () => new T.ConeGeometry(r * 0.78, r * 1.25, 9)), mat('#8F6F93'), 0, -1.2 - r * 0.62, 0, g).rotation.x = Math.PI;
      return solid(Object.assign({ x, y, z, r, h: 1.2, m: g, my: 0 }, o)); };
    const bigIsle = (x, y, z, w, d) => { const g = new T.Group(); g.position.set(x, y, z); scene.add(g); mesh(rbox(w, 0.5, d, 0.2), mat('#74CF5C'), 0, -0.25, 0, g); mesh(rbox(w * 0.96, 1.2, d * 0.94, 0.3), mat('#C08752'), 0, -1, 0, g); [[-0.28, 0.9], [0.05, 1.25], [0.3, 0.8]].forEach(([k, s]) => { mesh(geo('rk', () => new T.ConeGeometry(1, 1, 8)), mat('#8F6F93'), k * w, -1.5 - d * 0.42 * s, 0, g).scale.set(w * 0.2, d * 0.85 * s, d * 0.42); g.children[g.children.length - 1].rotation.x = Math.PI; }); return solid({ x, y, z, w, d, h: 1.6, m: g, my: 0 }); };
    const tree = (x, y, z, s) => { const g = new T.Group(); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g); mesh(geo('tt', () => new T.CylinderGeometry(0.14, 0.2, 1.2, 7)), mat('#8A5A3B'), 0, 0.6, 0, g); if (R() < 0.5) [[1.5, 0.95], [2.15, 0.7], [2.7, 0.45]].forEach(([h, r]) => mesh(geo('tc', () => new T.ConeGeometry(1, 1.1, 9)), mat('#3FA65B'), 0, h, 0, g).scale.setScalar(r)); else mesh(geo('ti', () => new T.IcosahedronGeometry(0.95, 1)), mat('#F29CB7'), 0, 1.9, 0, g); };
    const coinG = new T.CylinderGeometry(0.34, 0.34, 0.1, 18); coinG.rotateX(Math.PI / 2);
    const coin = (x, y, z, on) => { const m = mesh(coinG, mat('#FFC928', { emissive: '#7A4B00' }), x, y + 0.9, z); coins.push({ x, y: y + 0.9, z, m, got: false, on }); };

    /* ділянки: отримують і повертають точку краю {x, y, z}; шлях іде у бік −z */
    const PAL = ['#FF8A5C', '#FFC145', '#5CC8D7', '#A98BEB', '#FF7FA3'];
    const SEC = {
      isles(c) { let { x, y, z } = c; const n = jr ? 5 : 6; for (let i = 0; i < n; i++) { const r = lerp(2, 1.45, i / n) + R() * 0.2 + (jr ? 0.5 : 0); z -= r + (jr ? 1.5 : 2.4) + R() * 0.5; x = clamp(x + (R() - 0.5) * (jr ? 3 : 4.4), -5, 5); y += R() * (jr ? 0.35 : 0.75); island(x, y, z, +r.toFixed(1)); if (i % 2 || i === 0) coin(x, y, z); z -= r; } return { x, y, z }; },
      ferry(c, p) { let { x, y, z } = c; for (let i = 0; i < 4; i++) { z -= 1.4 + 2.2; const o = slab(x, y, z, 3, 2.8, PAL[p]), a = 2.6, w = 0.95 + R() * 0.25, f = R() * 6, up = i === 2; o.move = t => up ? [x, y + (Math.sin(t * w + f) + 1) * 0.8, o.z0] : [x + Math.sin(t * w + f) * a, y, o.z0]; o.z0 = z; o.x0 = x; coin(0, 0, 0, o); z -= 1.4; if (up) y += 0.8; if (i === 1) { z -= 2.4 + 1.4; island(x, y, z, 1.6); z -= 1.6; } } return { x, y, z }; },
      spin(c, p) { let { x, y, z } = c; for (let i = 0; i < 2; i++) { const r = 4.6; z -= r + 2.2; const o = solid({ x, y, z, r, h: 0.6, my: -0.3 }); o.m = mesh(geo('sd', () => new T.CylinderGeometry(r, r * 0.94, 0.6, 36)), mat(PAL[p]), x, y - 0.3, z); mesh(geo('sr', () => new T.TorusGeometry(r * 0.62, 0.09, 6, 40)), mat('#ffffff'), 0, 0.31, 0, o.m, 0).rotation.x = Math.PI / 2;
          mesh(geo('sp', () => new T.CylinderGeometry(0.45, 0.6, 1.1, 14)), mat('#4B3B73'), x, y + 0.55, z); solid({ x, y: y + 1.1, z, r: 0.5, h: 1.1 }); const b = mesh(rbox(r * 1.94, 0.42, 0.42), mat('#E5383B'), x, y + 0.42, z); bars.push({ x, y: y + 0.42, z, r: r * 0.97, a: R() * 3, w: (i ? -1 : 1) * (jr ? 0.7 : 1.15 + i * 0.25), m: b });
          coin(x - 2.9, y, z); coin(x + 2.9, y, z); y += 0.3; z -= r; } return { x, y, z }; },
      crumble(c, p) { let { x, y, z } = c; const U = jr ? 1.55 : 1.2; for (let i = 0; i < (jr ? 5 : 8); i++) { z -= U + (jr ? 1.9 : 2.4); x = clamp(x + (i % 2 ? 1 : -1) * (0.9 + R() * 1.1), -5, 5); y += 0.18; slab(x, y, z, U * 2, U * 2, i % 2 ? PAL[p] : '#FFF0D0', { crumble: 1, ct: -1 }); if (i % 3 === 1) coin(x, y, z); z -= U; } return { x, y, z }; },
      pads(c, p) { let { x, y, z } = c; for (let i = 0; i < 3; i++) { z -= 1.8 + 2.2; const o = slab(x, y, z, 3, 3.6, '#5B4B8A'); const m = mesh(geo('tp', () => new T.CylinderGeometry(1, 1.1, 0.25, 22)), mat('#FF5FA2', { emissive: '#5A0F35' }), 0, 0.36, -0.4, o.m); solid({ x, y: y + 0.18, z: z - 0.4, r: 1, h: 0.2, pad: 17.2, m: null, pm: m }); z -= 1.8; y += 3.6; z -= 2.6 + 2; x = clamp(x + (R() - 0.5) * 3, -4, 4); island(x, y, z, 2.2); coin(x, y, z); coin(x, y - 0.6, z + 4.6); z -= 2.2; } return { x, y, z }; },
      blink(c, p) { let { x, y, z } = c; for (let i = 0; i < 6; i++) { z -= 1.35 + 2.3; x = clamp(x + (R() - 0.5) * 2.4, -5, 5); y += R() * 0.4; const col = i % 2 ? '#3FC1C9' : '#FFB100', o = slab(x, y, z, 2.7, 2.7, col, { blink: i % 2 }); o.m.material = new T.MeshLambertMaterial({ color: col, transparent: true }); if (i % 2) coin(x, y, z); z -= 1.35; } return { x, y, z }; }
    };

    /* брама знань */
    const gateAt = (c, n) => {
      const d = 9, z0 = c.z - 2.4, zc = z0 - d / 2, y = c.y; bigIsle(c.x, y, zc, 15, d); tree(c.x - 6.2, y, zc + 2.4, 1.1); tree(c.x + 6.3, y, zc + 1.6, 0.95); tree(c.x - 6.4, y, zc - 2.6, 0.8);
      mesh(geo('fp', () => new T.CylinderGeometry(0.07, 0.07, 2.4, 8)), mat('#fff'), c.x + 3.6, y + 1.2, zc + 3); const flag = mesh(rbox(1.1, 0.65, 0.06, 0.03), mat('#B9BED0'), c.x + 3, y + 2.05, zc + 3); 
      const pz = z0 - d - 1 - 1.35, g = { n, x: c.x, y, z0, z1: z0 - d, flag, spawn: { x: c.x, y: y + 0.05, z: zc + 1.6 }, pads: [], done: false, seen: false, pz };
      for (let i = 0; i < 4; i++) { const x = c.x + (i - 1.5) * 3.5, o = slab(x, y, pz, 2.7, 2.7, ANS[i], { ans: i }); const f = mesh(geo('lp', () => new T.PlaneGeometry(1.8, 1.8)), new T.MeshLambertMaterial({ map: letterTex(ABC[i], ANS[i]) }), 0, 0.306, 0, o.m, 0); f.rotation.x = -Math.PI / 2; g.pads.push(o); o.y0 = y; o.vy = 0; o.falling = false; }
      const wz = pz - 1.35 - 0.8, wm = new T.MeshBasicMaterial({ color: '#7DE3FF', transparent: true, opacity: 0.34, side: T.DoubleSide, depthWrite: false }); g.wall = solid({ x: c.x, y: y + 9, z: wz, w: 40, d: 0.3, h: 14, wall: 1 }); g.wall.m = new T.Mesh(new T.PlaneGeometry(16, 5), wm); g.wall.m.position.set(c.x, y + 2.3, wz); scene.add(g.wall.m); g.wall.my = -6.7;
      [-8.2, 8.2].forEach(k => { mesh(geo('pil', () => new T.CylinderGeometry(0.42, 0.55, 6.2, 10)), mat('#6A5AA8'), c.x + k, y + 1.9, wz); mesh(geo('pib', () => new T.SphereGeometry(0.62, 14, 10)), mat('#FFC928', { emissive: '#7A4B00' }), c.x + k, y + 5.3, wz); });
      const shore = wz - 0.7 - 1.8; bigIsle(c.x, y, shore, 11, 3.6); gates.push(g); return { x: c.x, y, z: shore - 1.8 }; };

    /* складання смуги */
    const order = ['isles'].concat((() => { const a = jr ? ['spin', 'crumble', 'pads'] : ['ferry', 'spin', 'crumble', 'pads', 'blink']; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, jr ? 2 : 4); })());
    bigIsle(0, 0, 1.5, 12, 10); tree(-4.6, 0, 4, 1.2); tree(4.8, 0, 3.2, 1); tree(4.4, 0, -1.6, 0.7);
    let cur = { x: 0, y: 0, z: -3.5 }; order.forEach((k, i) => { const a = cur.z; cur = SEC[k](cur, i % PAL.length); secs.push({ k, z: a }); cur = gateAt(cur, i); });
    const fin = { x: cur.x, y: cur.y, z: cur.z - 2.4 - 5 }; bigIsle(fin.x, fin.y, fin.z, 13, 10); tree(fin.x - 5, fin.y, fin.z - 3, 1.2); tree(fin.x + 5, fin.y, fin.z - 3, 1.1);
    const ring = mesh(new T.TorusGeometry(1.9, 0.24, 12, 36), mat('#FFC928', { emissive: '#8A5600' }), fin.x, fin.y + 2, fin.z - 1.4), ringIn = new T.Mesh(new T.CircleGeometry(1.7, 30), new T.MeshBasicMaterial({ color: '#B98CFF', transparent: true, opacity: 0.55, side: T.DoubleSide })); ringIn.position.copy(ring.position); scene.add(ringIn);
    const END = fin.z, topY = fin.y;
    { /* хмари й далекі острови */
      const N = 150, im = new T.InstancedMesh(new T.SphereGeometry(1, 10, 7), new T.MeshLambertMaterial({ color: '#fff', emissive: '#9FB6C8' }), N), o = new T.Object3D(); for (let i = 0; i < N; i += 3) { const x = (R() - 0.5) * 150, z = 20 - R() * (-END + 70), y = topY * clamp(z / END, 0, 1) - 13 - R() * 8 + (Math.abs(x) > 40 ? R() * 26 : 0); for (let j = 0; j < 3; j++) { const s = 2.4 + R() * 3.4; o.position.set(x + (j - 1) * 3.6, y + R(), z + R() * 2); o.scale.set(s * 1.25, s * 0.62, s); o.updateMatrix(); im.setMatrixAt(i + j, o.matrix); } } scene.add(im);
      for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, z = 5 - (i + R()) * (-END + 10) / 9, r = [3, 4, 5][i % 3], x = s * (19 + R() * 14), y = topY * clamp(z / END, 0, 1) - 3 + R() * 6; island(x, y, z, r); S.pop(); tree(x, y, z, 1.6); } }

    /* ---------- герой: мандрівник у шоломі з наплічником ---------- */
    const makeHero = (col, ghost) => {
      const g = new T.Group(), mk = c => ghost ? new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.28, depthWrite: false }) : new T.MeshLambertMaterial({ color: c }), add = (ge, m, x, y, z, p) => { const q = new T.Mesh(ge, m); q.position.set(x, y, z); q.castShadow = !ghost; (p || g).add(q); return q; };
      const suit = mk(col), dark = mk('#2B2350'), skin = mk('#FFD3AE'), white = mk('#FFFFFF');
      add(new T.CapsuleGeometry(0.29, 0.34, 4, 12), suit, 0, 0.72, 0); add(new T.SphereGeometry(0.36, 18, 14), white, 0, 1.33, 0); const face = add(new T.SphereGeometry(0.3, 16, 12), skin, 0, 1.31, 0.11); face.scale.set(0.95, 0.82, 0.92); [-0.1, 0.1].forEach(x => add(new T.SphereGeometry(0.045, 8, 8), dark, x, 1.34, 0.375)); add(new T.CapsuleGeometry(0.018, 0.1, 2, 6), dark, 0, 1.22, 0.365).rotation.z = Math.PI / 2;
      add(new T.RoundedBoxGeometry(0.42, 0.46, 0.24, 2, 0.08), dark, 0, 0.8, -0.3); add(new T.CylinderGeometry(0.03, 0.03, 0.22, 6), dark, 0.2, 1.72, 0); add(new T.SphereGeometry(0.07, 8, 8), suit, 0.2, 1.84, 0);
      const limb = (x, y, m, h) => { const p = new T.Group(); p.position.set(x, y, 0); g.add(p); add(new T.CapsuleGeometry(0.1, h, 3, 8), m, 0, -h / 2 - 0.04, 0, p); return p; };
      g.L = [limb(-0.15, 0.48, dark, 0.26), limb(0.15, 0.48, dark, 0.26)]; g.A = [limb(-0.37, 0.95, suit, 0.24), limb(0.37, 0.95, suit, 0.24)]; g.suit = suit; scene.add(g); return g; };
    const pose = (g, sp, air, t) => { const s = air ? 0.9 : Math.sin(t * 13) * clamp(sp / SPEED, 0, 1) * 0.95; g.L[0].rotation.x = s; g.L[1].rotation.x = air ? -0.4 : -s; g.A[0].rotation.x = air ? -2.5 : -s; g.A[1].rotation.x = air ? -2.5 : s; g.A[0].rotation.z = air ? -0.4 : -0.12; g.A[1].rotation.z = air ? 0.4 : 0.12; };
    const me = makeHero(hero), blob = new T.Mesh(new T.CircleGeometry(0.42, 20), new T.MeshBasicMaterial({ color: '#1B1640', transparent: true, opacity: 0.32, depthWrite: false })); blob.rotation.x = -Math.PI / 2; scene.add(blob);

    /* ---------- стан ---------- */
    const P = { x: 0, y: 0.05, z: 2.5, vx: 0, vy: 0, vz: 0, on: null, air: 0, buf: 0, face: Math.PI, kx: 0, kz: 0 };
    const rec = api.rec.get('ghost', null), track = []; let ghost = rec && rec.p && rec.v === 1 ? makeHero('#fff', true) : null; if (ghost) ghost.visible = false;
    let mode = 'start', time = 0, w = 0, got = 0, wrong = 0, gi = 0, quiz = null, hold = 0, holdK = -1, falls = 0, secFalls = 0, spawn = { x: 0, y: 0.05, z: 2.5 }, yaw = 0, pitch = 0.36, camY = 0, lastSec = -1, winT = 0;
    const K = { f: 0, b: 0, l: 0, r: 0, tl: 0, tr: 0 }, J = { x: 0, y: 0 };

    /* ---------- звук ---------- */
    let ac = null; const beep = (f, d, type, v, to) => { if (!snd) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v || 0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); } catch (e) { /* звук недоступний */ } };
    const SFX = { jump: () => beep(330, 0.16, 'triangle', 0.07, 620), coin: () => { beep(988, 0.08, 'square', 0.03); setTimeout(() => beep(1319, 0.18, 'square', 0.03), 70); }, ok: () => [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle', 0.09), i * 90)), bad: () => beep(220, 0.4, 'sawtooth', 0.05, 90), pad: () => beep(260, 0.3, 'sine', 0.1, 1040), hit: () => beep(140, 0.18, 'square', 0.06, 70) };

    /* ---------- інтерфейс ---------- */
    let toastT = 0; const toast = (h, ms) => { toastEl.innerHTML = h; toastEl.classList.add('on'); toastT = w + (ms || 2.4); };
    const chips = () => { $('[data-c]').textContent = `🪙 ${got}/${coins.length}`; $('[data-g]').textContent = `🚪 ${gi}/${gates.length}`; };
    const btns = () => { $('[data-snd]').textContent = snd ? '🔊' : '🔇'; $('[data-low]').textContent = low ? '🐢' : '✨'; };
    const card = (h, b) => { over.innerHTML = `<div class="pk-card">${h}</div>`; over.hidden = false; const x = over.querySelector('[data-go]'); if (x) { x.onclick = b; x.focus({ preventScroll: true }); } };
    const KEYS = small ? 'Ліворуч — <b>джойстик</b>, праворуч — <b>стрибок</b>. Проведи пальцем по екрану, щоб повернути камеру.' : '<b>W A S D</b> або <b>стрілки</b> — біг, <b>пробіл</b> — стрибок. Тягни мишкою або тисни <b>Q</b> / <b>E</b>, щоб повернути камеру. <b>P</b> — пауза.';
    const startCard = () => { card(`<h3>Небесні острови</h3><p>Добіжи до золотого порталу. Дорогою — <b>${gates.length === 5 ? 'п’ять брам' : 'три брами'}</b>: стань на плиту з правильною відповіддю. Хибна плита провалиться.</p><p class="pk-keys">${KEYS}</p>
        <div class="pk-hero" role="group" aria-label="Колір костюма">${HERO.map((c, i) => `<button type="button" data-h="${c}" class="${c === hero ? 'on' : ''}" style="--h:${c}" aria-label="Колір ${i + 1}"></button>`).join('')}</div>
        ${rec ? `<p class="pk-rec">👻 Твій рекорд: <b>${mmss(rec.t)}</b>. Напівпрозорий привид покаже, як ти тоді біг(ла).</p>` : ''}<button type="button" class="btn brand" data-go>Почати</button>`, () => { over.hidden = true; mode = 'play'; if (small && innerWidth < 1000) full(true); root.focus({ preventScroll: true }); toast(`Ділянка 1: <b>${NAMES[order[0]]}</b>`); });
      over.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { hero = b.dataset.h; api.pref.set('hero', hero); me.suit.color.set(hero); over.querySelectorAll('[data-h]').forEach(x => x.classList.toggle('on', x === b)); }); };
    const pause = on => { if (on && mode === 'play') { mode = 'pause'; clearKeys(); card(`<h3>Пауза</h3><p class="pk-keys">${KEYS}</p><button type="button" class="btn brand" data-go>Продовжити</button>`, () => pause(false)); } else if (!on && mode === 'pause') { mode = 'play'; over.hidden = true; root.focus({ preventScroll: true }); } };
    const clearKeys = () => { for (const k in K) K[k] = 0; J.x = J.y = 0; const i = $('.pk-joy i'); if (i) i.style.transform = ''; };
    const setLow = v => { low = v; const pr = window.devicePixelRatio || 1; ren.setPixelRatio(low ? Math.min(1, pr) * 0.8 : Math.min(pr, 1.75)); ren.shadowMap.enabled = !low; ren.shadowMap.type = T.PCFSoftShadowMap; sun.castShadow = !low; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); scene.fog.far = low ? 80 : 120; size(); btns(); };
    const size = () => { const W = root.clientWidth, Hh = root.clientHeight; if (!W || !Hh) return; ren.setSize(W, Hh); cam.aspect = W / Hh; cam.fov = W < Hh ? 70 : 58; cam.updateProjectionMatrix(); };

    /* ---------- брама: запитання ---------- */
    const ask = g => { quiz = { g, q: nextQ(), lock: false }; hold = 0; holdK = -1; g.pads.forEach((p, i) => { p.falling = false; p.vy = 0; p.y = p.y0; p.on = i < quiz.q.a.length; p.m.visible = p.on; p.x = g.x + (i - (quiz.q.a.length - 1) / 2) * 3.5; });
      quizEl.innerHTML = `<div class="pk-qh"><b>Брама ${g.n + 1}</b><span>⏱ час зупинено, читай спокійно</span></div><h3>${quiz.q.e ? esc(quiz.q.e) + ' ' : ''}${rt(quiz.q.q)}</h3><div class="pk-ans">${quiz.q.a.map((a, i) => `<button type="button" data-k="${i}" style="--h:${ANS[i]}"><i>${ABC[i]}</i><span>${rt(a)}</span></button>`).join('')}</div>`; quizEl.hidden = false; quizEl.className = 'pk-quiz'; quizEl.querySelectorAll('[data-k]').forEach(b => b.onclick = () => choose(+b.dataset.k, true)); };
    const choose = (k, hop) => { if (!quiz || quiz.lock || mode !== 'play' || k >= quiz.q.a.length) return; const { g, q } = quiz, p = g.pads[k]; quiz.lock = true; if (hop) { P.x = p.x; P.z = p.z; P.y = p.y + 0.4; P.vx = P.vy = P.vz = 0; P.on = null; }
      quizEl.querySelectorAll('[data-k]').forEach(b => { b.disabled = true; const i = +b.dataset.k; b.classList.add(i === q.c ? 'good' : i === k ? 'bad' : 'off'); });
      if (k === q.c) { SFX.ok(); g.done = true; gi = g.n + 1; g.wall.on = false; anim.push({ t: 0, f: t => { g.wall.m.material.opacity = 0.34 * (1 - t / 0.8); g.wall.m.scale.y = 1 - t / 0.8 * 0.98; if (t >= 0.8) g.wall.m.visible = false; return t < 0.8; } }); burst(p.x, p.y + 1, p.z); chips(); secFalls = 0; $('.pk-help').hidden = true;
        quizEl.classList.add('done'); quizEl.insertAdjacentHTML('beforeend', `<div class="pk-fb ok"><b>Правильно, брама відчинена.</b> ${q.ex ? rt(q.ex) : 'Біжи далі!'}</div>`); quiz = null; const till = w + 7; anim.push({ t: 0, f: () => { if (quiz) return false; if (w > till || P.z < g.pz - 7) { quizEl.hidden = true; return false; } return true; } }); }
      else { SFX.bad(); wrong++; p.falling = true; quizEl.insertAdjacentHTML('beforeend', `<div class="pk-fb no"><b>Ні. Правильна відповідь: ${ABC[q.c]}.</b> ${q.ex ? rt(q.ex) : ''}<button type="button" class="btn brand sm" data-n>Нове запитання</button></div>`); quizEl.querySelector('[data-n]').onclick = again; } };
    const again = () => { if (quiz && quiz.lock) { ask(quiz.g); root.focus({ preventScroll: true }); if (P.z < quiz.g.z1) respawn(true); } };

    /* ---------- ефекти ---------- */
    const bits = []; for (let i = 0; i < 26; i++) { const m = new T.Mesh(geo('bit', () => new T.BoxGeometry(0.16, 0.16, 0.16)), mat(PAL[i % 5], { emissive: '#222' })); m.visible = false; scene.add(m); bits.push({ m, l: 0, v: [0, 0, 0] }); }
    const burst = (x, y, z) => bits.forEach(b => { b.l = 1; b.m.visible = true; b.m.position.set(x, y, z); b.v = [(Math.random() - 0.5) * 7, 4 + Math.random() * 5, (Math.random() - 0.5) * 7]; });

    /* ---------- фізика ---------- */
    const inside = (o, x, z, m) => o.r ? Math.hypot(x - o.x, z - o.z) < o.r + m : Math.abs(x - o.x) < o.w / 2 + m && Math.abs(z - o.z) < o.d / 2 + m;
    const respawn = quiet => { for (const o of S) if (o.crumble) { o.ct = -1; o.on = true; } Object.assign(P, { x: spawn.x, y: spawn.y, z: spawn.z, vx: 0, vy: 0, vz: 0, on: null, kx: 0, kz: 0 }); hold = 0; holdK = -1; if (!quiet) { falls++; if (!quiz) { secFalls++; if (secFalls >= (jr ? 2 : 4) && gates[gi]) $('.pk-help').hidden = false; } } };
    const moveWorld = (t, dt) => { for (const o of S) { if (o.move) { const [x, y, z] = o.move(t); o.dx = x - o.x; o.dy = y - o.y; o.dz = z - o.z; o.x = x; o.y = y; o.z = z; }
        if (o.blink != null) { const ph = (t / 1.9 + o.blink) % 2 ; o.on = ph < 1.35; const warn = ph > 1 && ph < 1.35; o.m.material.opacity = o.on ? warn ? 0.55 + 0.35 * Math.sin(t * 28) : 1 : 0.13; }
        if (o.crumble) { if (o.ct >= 0) { o.ct += dt; if (o.ct > CT && o.on) o.on = false; if (o.ct > 3.4) { o.ct = -1; o.on = true; } } }
        if (o.falling) { o.vy -= G * dt; o.y += o.vy * dt; if (o.y < o.y0 - 1.2) o.on = false; if (o.y < o.y0 - 30) o.falling = false; } } };
    const physics = dt => {
      let ix = 0, iz = 0; if (mode === 'play') { ix = K.r - K.l + J.x; iz = K.f - K.b - J.y; const L = Math.hypot(ix, iz); if (L > 1) { ix /= L; iz /= L; } }
      const sn = Math.sin(yaw), cs = Math.cos(yaw), wx = (ix * cs - iz * sn) * SPEED, wz = (-ix * sn - iz * cs) * SPEED, a = P.on ? 16 : 10; P.vx = lerp(P.vx, wx, 1 - Math.exp(-a * dt)); P.vz = lerp(P.vz, wz, 1 - Math.exp(-a * dt)); P.kx *= Math.exp(-3 * dt); P.kz *= Math.exp(-3 * dt);
      if (Math.hypot(wx, wz) > 0.6) { let d = Math.atan2(wx, wz) - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); P.face += d * (1 - Math.exp(-14 * dt)); }
      if (P.on) { P.x += P.on.dx; P.z += P.on.dz; P.y += P.on.dy; }
      P.x += (P.vx + P.kx) * dt; P.z += (P.vz + P.kz) * dt;
      for (const o of S) { if (!o.on || P.y > o.y - 0.32 || P.y + TALL < o.y - o.h || !inside(o, P.x, P.z, HALF)) continue; if (o.r) { const dx = P.x - o.x, dz = P.z - o.z, L = Math.hypot(dx, dz) || 1; P.x = o.x + dx / L * (o.r + HALF); P.z = o.z + dz / L * (o.r + HALF); } else { const px = o.w / 2 + HALF - Math.abs(P.x - o.x), pz = o.d / 2 + HALF - Math.abs(P.z - o.z); if (px < pz) P.x += px * Math.sign(P.x - o.x || 1); else P.z += pz * Math.sign(P.z - o.z || 1); } }
      const y0 = P.y; P.vy -= G * (P.vy > 0 && !K.j && !P.boost ? 1.5 : 1) * dt; if (P.vy < 0) P.boost = false; P.y += P.vy * dt; let g = null;
      if (P.vy <= 0) for (const o of S) { if (!o.on || o.wall || !inside(o, P.x, P.z, HALF * 0.75)) continue; const lim = P.on === o ? 0.4 : 0.34; if (y0 >= o.y - lim && P.y <= o.y + (P.on === o ? 0.05 : 0) && (!g || o.y > g.y)) g = o; }
      if (g) { P.y = g.y; P.vy = 0; P.air = 0; if (g.pad) { P.vy = g.pad; P.boost = true; g.pt = 0.3; SFX.pad(); g = null; } else if (g.crumble && g.ct < 0) g.ct = 0; } else P.air += dt; P.on = g;
      P.buf -= dt; if (P.buf > 0 && (P.on || (P.air < 0.12 && P.vy <= 0))) { P.vy = JUMP; P.on = null; P.buf = 0; P.air = 1; SFX.jump(); }
      for (const b of bars) { const dx = P.x - b.x, dz = P.z - b.z, L = Math.hypot(dx, dz); if (L > b.r + 0.3 || P.y > b.y + 0.21 || P.y + TALL < b.y - 0.2) continue; const ax = Math.cos(b.a), az = -Math.sin(b.a), off = dx * -az + dz * ax; if (Math.abs(off) < 0.21 + HALF && Math.hypot(P.kx, P.kz) < 5) { const s = Math.sign(off) || 1; P.kx = -az * s * 10 + dx / (L || 1) * 3; P.kz = ax * s * 10 + dz / (L || 1) * 3; P.vy = 5; P.on = null; SFX.hit(); } }
      const floor = (() => { let f = Math.min(spawn.y, gates[gi] ? gates[gi].y : topY) - 9; return f; })(); if (P.y < floor) respawn();
    };
    const rules = dt => {
      for (const c of coins) if (!c.got && Math.hypot(P.x - c.x, P.z - c.z) < 0.85 && Math.abs(P.y + 0.8 - c.y) < 1.15) { c.got = true; c.m.visible = false; got++; SFX.coin(); chips(); }
      const g = gates[gi]; if (g && !g.done) { if (!g.seen && P.on && P.z < g.z0 && P.z > g.z1) { g.seen = true; spawn = g.spawn; g.flag.material = mat('#2ECC71'); secFalls = 0; $('.pk-help').hidden = true; ask(g); } }
      const s = secs.findIndex((x, i) => P.z < x.z && (!secs[i + 1] || P.z >= secs[i + 1].z)); if (s > lastSec) { if (s > 0) { toast(`Ділянка ${s + 1}: <b>${NAMES[order[s]]}</b>`); spawn = { x: gates[s - 1].x, y: gates[s - 1].y + 0.05, z: secs[s].z + 1.8 }; } lastSec = s; }
      if (quiz && !quiz.lock) { const k = P.on && P.on.ans != null && quiz.g.pads.includes(P.on) ? P.on.ans : -1; if (k !== holdK) { holdK = k; hold = 0; } if (k >= 0) { hold += dt; const b = quizEl.querySelector(`[data-k="${k}"]`); quizEl.querySelectorAll('[data-k]').forEach(x => { x.classList.toggle('sel', x === b); x.style.setProperty('--p', x === b ? clamp(hold / 1.1, 0, 1) : 0); }); if (hold > 1.1) choose(k); } else if (hold === 0) quizEl.querySelectorAll('.sel').forEach(x => { x.classList.remove('sel'); x.style.setProperty('--p', 0); }); }
      if (gi === gates.length && Math.hypot(P.x - ring.position.x, P.z - ring.position.z) < 1.7 && P.y > topY - 1) { mode = 'win'; winT = 0; quizEl.hidden = true; SFX.ok(); burst(P.x, P.y + 1.4, P.z); toast('🏁 Фініш!', 5); }
    };
    const finish = () => { const better = !rec || time < rec.t; if (better) api.rec.ghost({ v: 1, t: Math.round(time * 10) / 10, p: track }); const s = wrong <= 1 ? 3 : wrong <= 3 ? 2 : 1;
      full(false); const all = got === coins.length; dispose(); api.done(s, `Смугу пройдено за ${mmss(time)}. ${wrong ? `Помилок біля брам: ${wrong}.` : 'Усі брами — з першої спроби.'} Монет: ${got} з ${coins.length}${all ? ' — усі до однієї' : ''}. ${rec ? better ? `Новий рекорд! Попередній — ${mmss(rec.t)}.` : `Рекорд: ${mmss(rec.t)}.` : 'Наступного разу з тобою побіжить привид цього рекорду.'}`, '<p class="ar-sub">Зірки дають за відповіді: 3 — щонайбільше одна помилка, 2 — щонайбільше три.</p>'); };

    /* ---------- малювання ---------- */
    const V = new T.Vector3(); let lastT = 0, acc = 0, raf = 0, dead = false, slowN = 0, fpsN = 0, fpsT = 0, walkT = 0;
    const ghostAt = t => { if (!ghost) return; const i = t * 5, n = Math.floor(i), p = rec.p, u = i - n; if (mode === 'start' || (n + 1) * 3 + 2 >= p.length) { ghost.visible = false; return; } const a = n * 3, b = a + 3, x = lerp(p[a], p[b], u) / 20, y = lerp(p[a + 1], p[b + 1], u) / 20, z = lerp(p[a + 2], p[b + 2], u) / 20, dx = p[b] - p[a], dz = p[b + 2] - p[a + 2]; ghost.visible = Math.hypot(x - P.x, z - P.z) > 0.9; ghost.position.set(x, y, z); if (Math.hypot(dx, dz) > 2) ghost.rotation.y = Math.atan2(dx, dz); pose(ghost, Math.hypot(dx, dz) / 20 * 5, Math.abs(p[b + 1] - p[a + 1]) > 6, t); };
    const draw = dt => {
      for (const o of S) { if (!o.m) { if (o.pm) { o.pt = Math.max(0, (o.pt || 0) - dt); o.pm.scale.y = 1 + o.pt * 5; } continue; } if (o.move || o.ans != null) o.m.position.set(o.x, o.y + o.my, o.z); else if (o.crumble) { const c = o.ct; o.m.position.set(o.x + (c >= 0 && c < CT ? Math.sin(w * 60) * 0.05 : 0), o.y + o.my - (c > CT ? Math.pow(c - CT, 2) * 14 : 0), o.z); o.m.visible = c < CT + 1.2; if (c > 3.1 || c < 0) o.m.visible = true, o.m.position.y = o.y + o.my; } }
      for (const c of coins) if (!c.got) { if (c.on) { c.x = c.on.x; c.z = c.on.z; c.y = c.on.y + 0.9; c.m.position.set(c.x, c.y, c.z); } c.m.rotation.y = w * 2.6 + c.z; }
      for (const b of bars) b.m.rotation.y = b.a;
      ring.rotation.z = w; ringIn.material.opacity = 0.45 + Math.sin(w * 3) * 0.12;
      for (const b of bits) if (b.l > 0) { b.l -= dt * 0.9; b.v[1] -= 16 * dt; b.m.position.x += b.v[0] * dt; b.m.position.y += b.v[1] * dt; b.m.position.z += b.v[2] * dt; b.m.rotation.x += dt * 7; b.m.rotation.y += dt * 5; if (b.l <= 0) b.m.visible = false; }
      const sp = Math.hypot(P.vx, P.vz); walkT += dt * (0.4 + sp / SPEED * 0.6); me.position.set(P.x, P.y, P.z); me.rotation.y = P.face; pose(me, sp, !P.on && P.air > 0.09, walkT); if (mode === 'win') { me.position.y += Math.abs(Math.sin(winT * 7)) * 0.7; me.rotation.y = P.face + winT * 6; pose(me, 0, true, 0); }
      let gy = -99; for (const o of S) if (o.on && !o.wall && o.y <= P.y + 0.1 && o.y > gy && inside(o, P.x, P.z, 0)) gy = o.y; blob.visible = gy > -90 && P.y - gy < 14; blob.position.set(P.x, gy + 0.03, P.z); blob.scale.setScalar(clamp(1.1 - (P.y - gy) * 0.07, 0.35, 1.1));
      camY = lerp(camY, P.y, 1 - Math.exp(-(P.on ? 7 : 2.6) * dt)); if (P.y < camY - 3) camY = P.y + 3; const D = (cam.aspect < 1 ? 9.6 : 8.2) + (quiz ? 2.2 : 0); if (draw.d == null) draw.d = D; draw.d = lerp(draw.d, D, 1 - Math.exp(-3 * dt)); const cp = Math.cos(pitch), d = draw.d; cam.position.set(P.x + Math.sin(yaw) * cp * d, camY + 1.4 + Math.sin(pitch) * d, P.z + Math.cos(yaw) * cp * d); V.set(P.x, camY + (quiz ? 2 : 1.3), P.z); cam.lookAt(V);
      sun.position.set(P.x + 12, P.y + 26, P.z + 14); sun.target.position.set(P.x, P.y, P.z - 5);
      ren.render(scene, cam);
    };
    const tick = () => { w += STEP; yaw += (K.tl - K.tr) * 1.9 * STEP; moveWorld(w, STEP); for (const b of bars) b.a += b.w * STEP; physics(STEP); if (mode === 'play') { rules(STEP); if (!quiz) { time += STEP; const n = Math.floor(time * 5); while (track.length / 3 <= n && track.length < 9000) track.push(Math.round(P.x * 20), Math.round(P.y * 20), Math.round(P.z * 20)); } } else { winT += STEP; } };
    const frame = now => { if (dead) return; raf = requestAnimationFrame(frame); if (!document.body.contains(root)) { dispose(); return; } let dt = Math.min(0.1, (now - lastT) / 1000 || 0); lastT = now; if (mode === 'pause') return;
      if (mode === 'play' || mode === 'win') {
        acc += dt; while (acc >= STEP) { acc -= STEP; tick(); }
        for (let i = anim.length - 1; i >= 0; i--) { anim[i].t += dt; if (!anim[i].f(anim[i].t)) anim.splice(i, 1); }
        if (mode === 'win' && winT > 1.9) { finish(); return; }
        if (toastT && w > toastT) { toastEl.classList.remove('on'); toastT = 0; }
        fpsN++; fpsT += dt; if (fpsT > 2.5) { const f = fpsN / fpsT; fpsN = fpsT = 0; api.fps = f; if (!low && f < 26) { if (++slowN >= 2) { setLow(true); api.pref.set('low', true); toast('Увімкнено простішу графіку, щоб гра йшла плавніше', 4); } } else slowN = 0; }
        $('[data-t]').textContent = '⏱ ' + mmss(time); $('.pk-prog i').style.width = clamp(P.z / END * 100, 0, 100) + '%';
      } else { yaw = Math.sin(now / 4200) * 0.5; }
      ghostAt(time); draw(dt); };

    /* ---------- керування ---------- */
    const MAP = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyQ: 'tl', KeyE: 'tr', Space: 'j' };
    const jump = on => { K.j = on ? 1 : 0; if (on) P.buf = 0.13; };
    const kd = e => { if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (mode === 'start') return; if (e.code === 'KeyP' || (e.code === 'Escape' && !document.fullscreenElement)) { if (e.code === 'Escape' && root.classList.contains('full')) { full(false); return; } if (!e.repeat) pause(mode === 'play'); return; } if (mode !== 'play') return;
      const k = MAP[e.code]; if (k) { e.preventDefault(); if (k === 'j') { if (!e.repeat) jump(true); } else K[k] = 1; return; } if (e.code === 'Enter' && quiz && quiz.lock) { e.preventDefault(); again(); return; } const n = /^(Digit|Numpad)([1-4])$/.exec(e.code); if (n && quiz && !e.repeat) { e.preventDefault(); choose(+n[2] - 1, true); } };
    const ku = e => { const k = MAP[e.code]; if (k) { if (k === 'j') jump(false); else K[k] = 0; } };
    const blur = () => { clearKeys(); K.j = 0; }, vis = () => { if (document.hidden) pause(true); };
    let ro = null; const L = [[document, 'keydown', kd], [document, 'keyup', ku], [window, 'blur', blur], [document, 'visibilitychange', vis], [document, 'fullscreenchange', () => { if (!document.fullscreenElement && root.classList.contains('full')) full(false); }]]; L.forEach(([t, n, f]) => t.addEventListener(n, f));
    let drag = null; cv.style.touchAction = 'none'; cv.addEventListener('pointerdown', e => { if (mode !== 'play') return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; yaw -= (e.clientX - drag.x) * 0.0052; pitch = clamp(pitch + (e.clientY - drag.y) * 0.004, 0.08, 1.1); drag.x = e.clientX; drag.y = e.clientY; }); ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { drag = null; }));
    const joy = $('.pk-joy'), kn = $('.pk-joy i'); let jid = null; const jm = e => { const r = joy.getBoundingClientRect(), R2 = r.width / 2; let x = (e.clientX - r.left - R2) / R2 * 1.25, y = (e.clientY - r.top - R2) / R2 * 1.25; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (l < 0.16) x = y = 0; J.x = x; J.y = y; kn.style.transform = `translate(${x * R2 * 0.6}px,${y * R2 * 0.6}px)`; }; joy.addEventListener('pointerdown', e => { e.preventDefault(); jid = e.pointerId; joy.setPointerCapture(jid); jm(e); }); joy.addEventListener('pointermove', e => { if (e.pointerId === jid) jm(e); }); ['pointerup', 'pointercancel'].forEach(n => joy.addEventListener(n, () => { jid = null; J.x = J.y = 0; kn.style.transform = ''; }));
    const jb = $('.pk-jump'); jb.addEventListener('pointerdown', e => { e.preventDefault(); jump(true); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => jb.addEventListener(n, () => jump(false)));
    window.addEventListener('touchstart', L.touch = () => { $('.pk-touch') && ($('.pk-touch').hidden = false); }, { passive: true, once: true });
    const full = on => { root.classList.toggle('full', on); document.documentElement.classList.toggle('pk-lock', on); if (on && root.requestFullscreen) root.requestFullscreen().catch(() => { /* лишається режим на все вікно */ }); if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {}); size(); };
    const foc = () => root.focus({ preventScroll: true });
    $('[data-full]').onclick = () => { full(!root.classList.contains('full')); foc(); }; $('[data-snd]').onclick = () => { snd = !snd; api.pref.set('snd', snd); btns(); SFX.coin(); foc(); }; $('[data-low]').onclick = () => { setLow(!low); api.pref.set('low', low); toast(low ? 'Проста графіка: швидше на слабких комп’ютерах' : 'Повна графіка з тінями'); foc(); }; $('[data-pause]').onclick = () => pause(mode === 'play');
    $('.pk-help').onclick = () => { const g = gates[gi]; if (!g) return; $('.pk-help').hidden = true; secFalls = 0; Object.assign(P, { x: g.x, y: g.y + 0.1, z: g.z0 - 1.5, vx: 0, vy: 0, vz: 0, on: null }); foc(); };
    const dispose = () => { if (dead) return; dead = true; cancelAnimationFrame(raf); L.forEach(([t, n, f]) => t.removeEventListener(n, f)); window.removeEventListener('touchstart', L.touch); if (ro) ro.disconnect(); document.documentElement.classList.remove('pk-lock'); if (document.fullscreenElement === root) document.exitFullscreen().catch(() => {}); scene.traverse(o => { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); }); ren.dispose(); if (ren.forceContextLoss) ren.forceContextLoss(); if (ac) ac.close().catch(() => {}); };
    api.off(dispose);
    if (window.ResizeObserver) { ro = new ResizeObserver(size); ro.observe(root); } else { L.push([window, 'resize', size]); window.addEventListener('resize', size); }
    chips(); setLow(low); startCard(); raf = requestAnimationFrame(frame);
    st._pk = { tick, P, S, K, gates, secs, coins, bars, order, END, ring, jump, get mode() { return mode; }, get gi() { return gi; }, get quiz() { return quiz; }, get falls() { return falls; }, get time() { return time; }, get w() { return w; }, setYaw(v) { yaw = v; }, choose, again, info: () => ren.info.render };
  };
})();
