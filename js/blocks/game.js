/* «Кубохутір» — сама гра: меню, рівні, програма для Будька, вільне будівництво.
   Kubohutir.open(root, { level, go(id), stars(ch, i), save(ch, i, n), uid, staff }) → { show(id), destroy() }
   Усі параметри необов'язкові: без них гра працює сама по собі й зберігає зірки в цьому браузері. */
(function () {
  'use strict';
  const { CH, LEVELS, QUESTS, util } = window.BlocksData, World = window.BlocksWorld, TYPES = World.TYPES, ANIMALS = World.ANIMALS;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pl = (n, a, b, c) => { const m = n % 100, k = n % 10; return n + ' ' + (m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c); };
  const blocksN = n => pl(n, 'блок', 'блоки', 'блоків');
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- значки (власні, SVG) ---------- */
  const I = {
    fwd: '<path d="M12 20V6M5.5 12 12 5l6.5 7"/>', right: '<path d="M6 20v-7a4 4 0 0 1 4-4h8M13.5 4 19 9l-5.500 5"/>', left: '<path d="M18 20v-7a4 4 0 0 0-4-4H6M10.500 4 5 9l5.500 5"/>',
    put: '<path d="M12 3v7M8.500 7 12 10.500 15.500 7"/><rect x="5.500" y="13" width="13" height="8" rx="2"/>', row: '<rect x="2" y="9" width="5.600" height="6" rx="1.500"/><rect x="9.200" y="9" width="5.600" height="6" rx="1.500"/><rect x="16.400" y="9" width="5.600" height="6" rx="1.500"/>',
    rep: '<path d="M4 11a7 7 0 0 1 12-4.500L19 9M19 4v5h-5M20 13a7 7 0 0 1-12 4.500L5 15M5 20v-5h5"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>', play: '<path d="M7 4.500v15l12-7.500z" fill="currentColor"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
    snd: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
    rl: '<path d="M5 5v5h5M5.500 10A7.500 7.500 0 1 1 5 14"/>', rr: '<path d="M19 5v5h-5M18.500 10A7.500 7.500 0 1 0 19 14"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    undo: '<path d="M9 5 4 10l5 5M4 10h10a5.500 5.500 0 0 1 0 11h-3"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13"/>', hand: '<path d="M5 14l6 6h5l4-5-7-9-4 3zM9 9l-4 5"/>', sun: '<circle cx="12" cy="12" r="4.500"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    bulb: '<path d="M9 18h6M10 21h4M8.500 15a6.500 6.500 0 1 1 7 0c-.6.600-.8 1.500-.8 3H9.300c0-1.500-.2-2.400-.8-3z"/>', fast: '<path d="M4 5.500v13l8-6.500zM12 5.500v13l8-6.500z" fill="currentColor"/>', code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>', ok: '<path d="m4 12.500 5.500 5.500L20 6.500"/>', star: '<path d="m12 2.800 2.800 5.900 6.400.8-4.700 4.500 1.200 6.400L12 17.300l-5.700 3.100 1.200-6.400L2.800 9.500l6.400-.8z" fill="currentColor"/>'
  };
  const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;
  const starRow = n => `<span class="kh-stars" role="img" aria-label="Зірок: ${n} з 3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">${ic('star')}</i>`).join('')}</span>`;
  const picCache = {};
  const pic = (kind, px) => { const k = kind + (px || 72); if (!picCache[k]) { try { picCache[k] = World.icon(kind, px).toDataURL(); } catch (e) { picCache[k] = ''; } } return `<img src="${picCache[k]}" alt="" draggable="false">`; };

  const CMD = { put: ['постав блок', 'put'], fwd: ['вперед', 'fwd'], left: ['ліворуч', 'left'], right: ['праворуч', 'right'], row: ['ряд', 'row'], rep: ['Повторити', 'rep'] };
  const countCmds = L => L.reduce((a, c) => a + 1 + (c.body ? countCmds(c.body) : 0), 0);
  const cloneProg = L => JSON.parse(JSON.stringify(L));

  /* ---------- звуки без файлів ---------- */
  let AC = null, muted = false;
  try { muted = localStorage.getItem('kubohutir:mute') === '1'; } catch (e) { /* без сховища */ }
  function note(f, ms, type, vol, at) {
    if (muted) return;
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); const t = AC.currentTime + (at || 0), o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol || .09, t); g.gain.exponentialRampToValueAtTime(.0001, t + ms / 1000); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + ms / 1000 + .02); } catch (e) { /* без звуку */ }
  }
  const SCALE = [392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319];
  const snd = { put: i => note(SCALE[(i || 0) % 10], 170), take: () => note(240, 130, 'sine'), no: () => { note(230, 150, 'sine', .08); note(185, 220, 'sine', .08, .12); }, step: () => note(330, 60, 'sine', .035), ok: () => [523, 659, 784].forEach((f, i) => note(f, 200, 'triangle', .08, i * .09)), win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, 260, 'triangle', .09, i * .12)) };

  function open(root, opt) {
    opt = opt || {};
    const uid = opt.uid || 'guest', LS = 'kubohutir:' + uid + ':';
    const ls = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(LS + k)); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { /* без сховища */ } } };
    const getStars = opt.stars || ((c, i) => (ls.get('stars', {})[c + '-' + i] || 0));
    const saveStars = opt.save || ((c, i, n) => { const s = ls.get('stars', {}); s[c + '-' + i] = Math.max(s[c + '-' + i] || 0, n); ls.set('stars', s); });
    let W = null, job = 0, stopFns = [], dead = false;
    const go = id => opt.go ? opt.go(id || '') : show(id);
    root.classList.add('kh');
    const ro = window.ResizeObserver ? new ResizeObserver(() => fit()) : null;
    const fit = () => { const w = root.clientWidth || 800; root.classList.toggle('kh-wide', w >= 820); root.classList.toggle('kh-slim', w < 560); };
    if (ro) ro.observe(root); fit();

    function clean() { job++; stopFns.forEach(f => f()); stopFns = []; if (W) { W.destroy(); W = null; } }
    function show(id) {
      if (dead) return; clean();
      const L = LEVELS.find(l => l.id === id);
      if (id === 'free') free(); else if (L) level(L); else menu();
      if (root.scrollIntoView && root.getBoundingClientRect().top < 0) root.scrollIntoView();
    }

    /* ================= меню ================= */
    function menu() {
      const got = LEVELS.reduce((a, l) => a + getStars(l.ch, l.i), 0), next = LEVELS.find(l => !getStars(l.ch, l.i));
      root.innerHTML = `<div class="kh-hero"><canvas class="kh-cv" role="img" aria-label="Хутір із блоків: хатка, загони і тварини"></canvas>
          <div class="kh-hero-t"><h1>Кубохутір</h1><p>Будуй із блоків, лічи й складай команди для Будька.</p>
          <button class="kh-btn big" data-go="${next ? next.id : 'free'}">${ic('play')} ${got ? (next ? 'Грати далі' : 'Будувати') : 'Почати гру'}</button></div>
          <span class="kh-total">${ic('star')} ${got} з ${LEVELS.length * 3}</span><button class="kh-ib kh-mute" data-mute aria-label="Звук"></button></div>
        <div class="kh-map">${CH.map(c => `<section><h2>${pic(c.block, 64)}<span>${esc(c.t)}<small>${esc(c.sub)}</small></span></h2>
          <div class="kh-lv">${LEVELS.filter(l => l.ch === c.id).map(l => { const s = getStars(l.ch, l.i); return `<button class="kh-lvl ${next && next.id === l.id ? 'next' : ''} ${s ? 'done' : ''}" data-go="${l.id}"><b>${l.i + 1}</b><span>${esc(l.t)}<small>${esc(l.learn)}</small></span>${starRow(s)}</button>`; }).join('')}</div></section>`).join('')}
          <section class="kh-freecard"><h2>${pic('bot', 96)}<span>Вільне будівництво<small>Усі блоки, звірята й Будько. Будуй, що захочеш!</small></span></h2><button class="kh-btn big" data-go="free">Будувати</button></section></div>
        ${opt.staff ? `<details class="kh-staff"><summary>Для вчителя: теми й відповіді</summary>${CH.map(c => `<h3>${esc(c.t)}</h3><p>${esc(c.topic)}</p><ul>${LEVELS.filter(l => l.ch === c.id).map(l => `<li><b>${esc(l.t)}.</b> ${esc(l.learn)}. ${answers(l)}</li>`).join('')}</ul>`).join('')}</details>` : ''}`;
      W = World(root.querySelector('canvas'), { n: 14 }); diorama(W); W.autoSpin = .00009; const slim = root.clientWidth < 560; W.zoom = slim ? 1 : 1.08; W.shiftX = slim ? 0 : .17; W.shiftY = slim ? .16 : .1;
      root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go)); muteBtn();
    }
    function answers(l) {
      const progT = L => L.map(c => c.body ? `Повторити ${c.n} [${progT(c.body)}]` : CMD[c.op][0] + (c.n ? ' ' + c.n : '')).join(', ');
      return l.steps.map(s => s.do === 'ask' ? 'Відповідь: ' + s.a + '.' : s.do === 'pen' ? `Загін: ${s.max ? '5 і 5' : s.area === 16 ? '8 і 2' : '6 і 4'}.` : s.do === 'code' ? 'Програма: ' + esc(progT(window.BlocksData.SOL[l.id])) + '.' : '').filter(Boolean).join(' ');
    }
    function diorama(V) {
      const s = (x, y, z, t) => V.set(x, y, z, t, true);
      for (let z = 0; z < 3; z++) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i % 3 === 0 || j % 3 === 0) { if (i === 1 && j === 3 && z < 2) continue; s(1 + i, 1 + j, z, z === 1 && (i === 3 && j === 1 || i === 2 && j === 3) ? 'glass' : (i % 3 === 0 && j % 3 === 0) ? 'post' : 'snow'); }
      for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) for (let j = k; j < 4 - k; j++) s(1 + i, 1 + j, 3 + k, 'roof');
      s(4, 2, 5, 'brick'); s(2, 5, 0, 'clover');
      util.sides(8, 2, 4, 3).flat().forEach(c => s(c[0], c[1], 0, 'wood')); util.corners(8, 2, 4, 3).forEach(c => { s(c[0], c[1], 0, 'post'); }); s(7, 1, 1, 'lamp'); s(12, 5, 1, 'lamp');
      util.sides(8, 9, 3, 3).flat().forEach(c => s(c[0], c[1], 0, 'leaf')); util.corners(8, 9, 3, 3).forEach(c => s(c[0], c[1], 0, 'leaf')); util.rows(8, 9, 3, 2).flat().forEach(c => s(c[0], c[1], 0, 'clover'));
      util.rows(2, 8, 3, 2).flat().forEach(c => { s(c[0], c[1], 0, 'hay'); }); s(2, 8, 1, 'hay'); s(3, 8, 1, 'hay'); s(5, 11, 0, 'star'); s(5, 11, 1, 'star'); s(6, 11, 0, 'stone');
      V.props = [['tree', 6, 1], ['tree', 13, 7], ['tree', 0, 6], ['sunflower', 6, 6], ['sunflower', 7, 6], ['sunflower', 12, 12], ['tree', 7, 13], ['sunflower', 0, 10]].map(p => ({ kind: p[0], x: p[1], y: p[2] }));
      V.addAnimal('sheep', 9, 3); V.addAnimal('goat', 11, 2); V.addAnimal('rabbit', 9, 11); V.addAnimal('goose', 4, 6); V.addAnimal('hedgehog', 2, 12);
      V.bot = { x: 5, y: 9, px: 5, py: 9, pz: 0, dir: 1, load: 'star', mood: 'happy' };
    }
    function muteBtn() { root.querySelectorAll('[data-mute]').forEach(b => { const d = () => { b.innerHTML = ic(muted ? 'mute' : 'snd'); b.setAttribute('aria-pressed', String(!muted)); }; d(); b.onclick = () => { muted = !muted; try { localStorage.setItem('kubohutir:mute', muted ? '1' : '0'); } catch (e) { /* ignore */ } d(); snd.put(3); }; }); }

    /* ================= екран гри ================= */
    function screen(title, sub, n) {
      root.innerHTML = `<div class="kh-top"><button class="kh-ib" data-home aria-label="До всіх рівнів">${ic('back')}</button><div class="kh-title"><b>${esc(title)}</b><small>${esc(sub)}</small></div><button class="kh-ib" data-mute aria-label="Звук"></button></div>
        <div class="kh-play"><div class="kh-stage"><canvas class="kh-cv" tabindex="0" role="application" aria-label="Світ із блоків. Стрілки рухають рамку, пробіл ставить блок, Delete прибирає, Q та E крутять світ."></canvas>
          <div class="kh-hud" hidden></div>
          <div class="kh-view"><button class="kh-ib" data-v="l" aria-label="Повернути світ ліворуч">${ic('rl')}</button><button class="kh-ib" data-v="r" aria-label="Повернути світ праворуч">${ic('rr')}</button><button class="kh-ib" data-v="+" aria-label="Ближче">${ic('plus')}</button><button class="kh-ib" data-v="-" aria-label="Далі">${ic('minus')}</button></div></div>
          <div class="kh-side"><div class="kh-say"><span class="kh-face">${pic('bot', 120)}</span><p aria-live="polite"></p></div><div class="kh-act"></div></div></div>`;
      W = World(root.querySelector('canvas'), { n });
      root.querySelector('[data-home]').onclick = () => go('');
      root.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const v = b.dataset.v; if (v === 'l') W.turn(-Math.PI / 4); else if (v === 'r') W.turn(Math.PI / 4); else W.zoomBy(v === '+' ? 1.2 : 1 / 1.2); });
      muteBtn();
      const sayEl = root.querySelector('.kh-say p'), sayBox = root.querySelector('.kh-say'), hud = root.querySelector('.kh-hud');
      return { act: root.querySelector('.kh-act'), cv: root.querySelector('canvas'),
        say(t, mood) { sayEl.textContent = t; sayBox.classList.remove('good', 'bad', 'pop'); void sayBox.offsetWidth; sayBox.classList.add('pop'); if (mood) sayBox.classList.add(mood); },
        hud(t) { hud.hidden = !t; hud.innerHTML = t || ''; } };
    }
    /* клавіатура: рамка на землі; tap(x, y, z) ставить, del прибирає */
    function keys(cv, onPut, onDel) {
      const cur = { x: Math.floor(W.n / 2), y: Math.floor(W.n / 2) };
      const f = e => {
        const k = e.key; if (k === 'q' || k === 'й') return W.turn(-Math.PI / 4); if (k === 'e' || k === 'у') return W.turn(Math.PI / 4);
        const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
        if (d) { e.preventDefault(); const q = Math.round(W.yaw / (Math.PI / 2)), c = Math.round(Math.cos(q * Math.PI / 2)), s = Math.round(Math.sin(q * Math.PI / 2)); const nx = cur.x + d[0] * c + d[1] * s, ny = cur.y - d[0] * s + d[1] * c; if (W.inside(nx, ny)) { cur.x = nx; cur.y = ny; } W.cursor = { x: cur.x, y: cur.y, z: W.top(cur.x, cur.y) }; W.touch(); }
        else if (k === ' ' || k === 'Enter') { e.preventDefault(); if (W.cursor) { onPut(cur.x, cur.y, W.top(cur.x, cur.y)); if (W && W.cursor) W.cursor.z = W.top(cur.x, cur.y); } }
        else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); if (W.cursor && onDel) { onDel(cur.x, cur.y, W.top(cur.x, cur.y) - 1); W.cursor.z = W.top(cur.x, cur.y); } }
      };
      cv.addEventListener('keydown', f);
    }

    /* ================= рівень ================= */
    async function level(L) {
      const me = ++job, ch = CH.find(c => c.id === L.ch), ui = screen(L.t, ch.t + ' · рівень ' + (L.i + 1), L.n), alive = () => me === job && !dead;
      const R = { L, ui, alive, errors: 0, err() { this.errors++; } };
      if (L.grass) { const [x, y, w, l] = L.grass; W.marks = util.rows(x, y, w, l).flat().map(c => ({ x: c[0], y: c[1], c: '#F3FFB8', a: .55, m: .03 })); W.mayWalk = (a, i, j) => i >= x && j >= y && i < x + w && j < y + l; }
      if (L.keep) { const [x, y, w, l] = L.keep; W.mayWalk = (a, i, j) => i >= x && j >= y && i < x + w && j < y + l; }
      if (L.fence) { const [x, y, w, l, t] = L.fence; util.sides(x, y, w, l).flat().concat(util.corners(x, y, w, l)).forEach(c => W.set(c[0], c[1], 0, t, true)); }
      if (!W.mayWalk) { const busy = new Set(L.steps.flatMap(s => [].concat((s.groups || []).flat(), s.target || [], s.build || [])).map(c => c[0] + ',' + c[1])); const st = L.steps.find(s => s.start); if (st) busy.add(st.start[0] + ',' + st.start[1]); W.mayWalk = (a, i, j) => !busy.has(i + ',' + j); }
      (L.animals || []).forEach(a => W.addAnimal(a[0], a[1], a[2]));
      if (!L.steps.some(s => s.do === 'pen')) W.props = [['tree', 0, 0], ['sunflower', L.n - 1, 0], ['sunflower', 0, L.n - 1]].map(p => ({ kind: p[0], x: p[1], y: p[2] }));
      const face = W; /* світ цього рівня */
      for (const s of L.steps) { await STEP[s.do](s, R); if (!alive()) return; }
      /* ---- перемога ---- */
      face.marks = []; face.ghosts = []; face.labels = []; face.glow = null; if (face.bot) face.bot.mood = 'happy';
      if (L.onto) face.animals.forEach((a, i) => { const c = L.onto[i]; if (c) face.hopTo(a, c[0], c[1]); });
      if (L.feast) L.feast.forEach((k, i) => face.addAnimal(k, L.grass[0] + 1 + i * 2, L.grass[1] + 1 + i % 2, .22));
      if (L.feast) face.animals.forEach(a => { a.pz = a.z = face.standZ(a.x, a.y); });
      if (L.lamp) { const z = face.top(L.lamp[0], L.lamp[1]); face.set(L.lamp[0], L.lamp[1], z, 'lamp'); face.scene = 'evening'; }
      face.confetti(); snd.win(); await wait(500); if (!alive()) return; face.cheer(); face.dims = null;
      const st = R.errors === 0 ? 3 : R.errors <= 2 ? 2 : 1; saveStars(L.ch, L.i, st);
      const nx = LEVELS[LEVELS.indexOf(L) + 1];
      ui.say(L.win, 'good'); ui.hud('');
      ui.act.innerHTML = `<div class="kh-end">${starRow(st)}<b>${st === 3 ? 'Чудово!' : st === 2 ? 'Гарна робота!' : 'Готово!'}</b><div><button class="kh-btn" data-a="next">${nx ? 'Далі: ' + esc(nx.t) : 'Вільне будівництво'}</button><button class="kh-btn ghost" data-a="again">Ще раз</button></div></div>`;
      ui.act.querySelector('[data-a=next]').onclick = () => go(nx ? nx.id : 'free'); ui.act.querySelector('[data-a=again]').onclick = () => show(L.id);
    }
    const once = f => new Promise(f);
    const setDims = d => { W.dims = d ? { x: d[0], y: d[1], w: d[2], l: d[3] } : null; W.touch(); };

    /* по черзі підсвітити ряди й підписати, скільки вже разом */
    async function countUp(groups, alive) {
      W.labels = []; const lit = new Set(); let sum = 0;
      for (const g of groups) { g.forEach(c => lit.add(W.key(c[0], c[1], c[2]))); sum += g.length; W.glow = lit; const e = g[g.length - 1]; W.labels.push({ x: e[0] + .5, y: e[1] + .5, z: 1.3, t: String(sum), bg: '#5B2BD9', fg: '#FFFFFF' }); snd.put(W.labels.length); W.touch(); await wait(620); if (!alive()) return; }
      await wait(1200); if (!alive()) return; W.glow = null; W.labels = []; W.touch();
    }
    /* розсунути шари, щоб було видно всі блоки */
    async function liftUp(alive, stay) {
      const zs = {}; W.blocks.forEach(b => { (zs[b.z] = zs[b.z] || []).push(b); });
      await once(r => W.tween(700, q => { W.lift = 1.5 * q; }, r)); if (!alive()) return;
      let i = 0; for (const z in zs) { const L = zs[z], x = Math.max(...L.map(b => b.x)) + 1.5, y = Math.max(...L.map(b => b.y)) + .5; W.labels.push({ x, y, z: +z + .3, lz: 1, t: String(L.length), bg: '#5B2BD9', fg: '#FFFFFF' }); snd.put(i++ * 2); W.touch(); await wait(500); if (!alive()) return; }
      await wait(stay || 1800); if (!alive()) return; W.labels = []; await once(r => W.tween(500, q => { W.lift = 1.5 * (1 - q); }, r));
    }

    const STEP = {
      tell(s, R) { setDims(s.dims); R.ui.say(s.text); return once(r => { R.ui.act.innerHTML = `<button class="kh-btn big" data-a>${esc(s.btn || 'Далі')}</button>`; R.ui.act.firstChild.onclick = () => { R.ui.act.innerHTML = ''; r(); }; }); },

      /* ---- поставити блоки ---- */
      place(s, R) {
        const { ui, alive } = R, G = s.groups, done = G.map(() => 0), cellG = new Map(); let n = 0, lock = false;
        const total = G.reduce((a, g) => a + g.length, 0); G.forEach((g, i) => g.forEach(c => cellG.set(c[0] + ',' + c[1], i)));
        const full = i => done[i] >= G[i].length, soloLeft = () => G.slice(0, s.solo).some((_, i) => !full(i));
        const openG = i => !full(i) && (i < s.solo || !soloLeft());
        const h = () => ui.hud(`${pic(s.block, 40)} <b>${n}</b> з ${total}`);
        const ghosts = () => { W.ghosts = G.flatMap((g, i) => openG(i) ? g.filter(c => !W.get(c[0], c[1], c[2])).map(c => ({ x: c[0], y: c[1], z: c[2], flat: 1 })) : []); W.touch(); };
        setDims(null); ui.say(s.text); ui.act.innerHTML = `<p class="kh-tip">Торкнися світлої клітинки. Щоб покрутити світ, веди пальцем або мишкою.</p>`; h(); ghosts();
        return once(res => {
          const finish = async () => { if (s.corners) { await wait(250); if (!alive()) return res(); s.corners.forEach((c, i) => setTimeout(() => { if (alive()) { W.set(c[0], c[1], 0, 'post'); snd.put(i + 5); } }, i * 130)); await wait(700); } W.onTap = null; W.hover = null; W.onHover = null; W.ghosts = []; W.cursor = null; snd.ok(); await wait(400); res(); };
          const put = async (x, y) => {
            if (lock) return; const i = cellG.get(x + ',' + y);
            if (i == null || !openG(i)) { if (i == null) { snd.no(); ui.say('Тут блок не потрібен. Шукай світлу клітинку.', 'bad'); } return; }
            if (i < s.solo) { const c = G[i].find(q => q[0] === x && q[1] === y); if (W.get(c[0], c[1], c[2])) return; W.set(c[0], c[1], c[2], s.block); done[i]++; n++; snd.put(n - 1); h(); ghosts(); if (full(i) && !soloLeft() && n < total && s.next) ui.say(s.next); }
            else { lock = true; const g = G[i]; for (let k = 0; k < g.length; k++) { const c = g[k]; W.set(c[0], c[1], c[2], s.block); done[i]++; n++; snd.put(k); h(); ghosts(); await wait(W.reduce ? 20 : 95); if (!alive()) return res(); } lock = false; }
            if (n >= total) { lock = true; finish(); }
          };
          /* палець неточний: пробуємо сусідню з гранню клітинку, землю під пальцем і найближчу світлу */
          const aim = (px, py) => {
            const ok = (x, y) => { const i = cellG.get(x + ',' + y); return i != null && openG(i) && !W.get(x, y, G[i][0][2]); }, p = W.pick(px, py), g = W.unproject(px, py), gx = Math.floor(g[0]), gy = Math.floor(g[1]);
            if (ok(gx, gy)) return [gx, gy]; if (p && ok(p.to.x, p.to.y)) return [p.to.x, p.to.y];
            let b = null, bd = .95; W.ghosts.forEach(q => { const d = Math.hypot(q.x + .5 - g[0], q.y + .5 - g[1]); if (d < bd) { bd = d; b = [q.x, q.y]; } }); return b || (W.inside(gx, gy) ? [gx, gy] : null);
          };
          W.onTap = (px, py) => { const c = aim(px, py); if (c) put(c[0], c[1]); };
          W.onHover = (px, py) => { const c = aim(px, py), i = c && cellG.get(c[0] + ',' + c[1]); W.hover = i != null && openG(i) ? { x: c[0], y: c[1], z: G[i][0][2], t: s.block } : null; ui.cv.style.cursor = W.hover ? 'pointer' : 'grab'; W.touch(); };
          keys(ui.cv, (x, y) => put(x, y)); R.test = put;
        });
      },

      async copy(s, R) {
        const { ui, alive } = R, base = [...W.blocks.values()].filter(b => b.z === 0); ui.say(s.text); ui.act.innerHTML = '';
        const b0 = base[0], bot = W.bot = { x: b0.x, y: b0.y, px: b0.x, py: b0.y - 2, pz: 2, dir: 1, load: b0.t };
        for (let z = 1; z <= s.layers; z++) for (const [i, b] of base.entries()) { const sx = bot.px, sy = bot.py; await once(r => W.tween(150, q => { bot.px = sx + (b.x - sx) * q; bot.py = sy + (b.y - sy) * q; bot.pz = z + 1; }, r)); if (!alive()) return; bot.x = b.x; bot.y = b.y; W.set(b.x, b.y, z, b.t); snd.put(i); ui.hud(`${pic(b.t, 40)} <b>${W.count()}</b>`); }
        ui.hud(''); await wait(400); if (alive()) { const sx = bot.px; await once(r => W.tween(400, q => { bot.px = sx + 2.5 * q; }, r)); W.bot = null; }
      },

      /* ---- запитання: відповідь набираємо цифрами ---- */
      ask(s, R) {
        const { ui, alive } = R;
        if (s.build) { W.clear(); s.build.forEach(c => W.set(c[0], c[1], c[2], s.block, true)); W.animals.forEach(a => { a.pz = a.z = W.standZ(a.x, a.y); }); }
        setDims(s.dims); ui.say(s.text); ui.hud(''); let v = '', tries = 0, lock = false;
        return once(res => {
          ui.act.innerHTML = `<div class="kh-ask"><output class="kh-num" aria-label="Твоя відповідь"></output><div class="kh-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button data-d="${d}">${d}</button>`).join('')}<button data-d="del" aria-label="Стерти">${ic('x')}</button><button data-d="0">0</button><button data-d="ok" class="ok" aria-label="Перевірити">${ic('ok')}</button></div><button class="kh-btn ghost" data-hint>${ic('bulb')} Підказка</button></div>`;
          const out = ui.act.querySelector('.kh-num'), draw = () => { out.textContent = v || '?'; out.classList.toggle('empty', !v); };
          const help = async () => { if (lock) return; lock = true; ui.say(s.hint); if (s.rows && s.rows[0] && W.get(...s.rows[0][0])) await countUp(s.rows, alive); else if (s.lift) await liftUp(alive); lock = false; };
          const check = async () => {
            if (lock || !v) return;
            if (+v === s.a) { lock = true; document.removeEventListener('keydown', key); out.classList.add('good'); snd.ok(); ui.say('Правильно! ' + s.a + '.', 'good'); if (s.lift && !s.seen) await liftUp(alive, 900); else await wait(900); if (!alive()) return res(); ui.act.innerHTML = ''; setDims(null); return res(); }
            tries++; R.err(); snd.no(); out.classList.remove('shake'); void out.offsetWidth; out.classList.add('shake');
            ui.say((+v < s.a ? 'Замало. ' : 'Забагато. ') + s.hint, 'bad'); v = ''; draw(); if (tries >= 2) { await wait(900); if (alive()) help(); }
          };
          const press = d => { if (lock) return; if (d === 'ok') return check(); if (d === 'del') v = v.slice(0, -1); else if (v.length < 3) { v = v === '0' ? d : v + d; snd.step(); } draw(); };
          const key = e => { if (!alive()) return document.removeEventListener('keydown', key); if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') { e.preventDefault(); press('del'); } else if (e.key === 'Enter' && v && !(e.target && e.target.tagName === 'BUTTON')) { e.preventDefault(); check(); } };
          document.addEventListener('keydown', key); stopFns.push(() => document.removeEventListener('keydown', key));
          ui.act.querySelectorAll('[data-d]').forEach(b => b.onclick = () => press(b.dataset.d)); ui.act.querySelector('[data-hint]').onclick = help; draw(); R.press = press; R.help = help;
        });
      },

      /* ---- загін, який тягнемо за кут ---- */
      pen(s, R) {
        const { ui, alive } = R, X = 1, Y = 1, max = W.n - 2; let [w, l] = s.from, tries = 0, lock = false;
        W.animals = [];
        const draw = quiet => {
          W.clear(); util.sides(X, Y, w, l).flat().forEach(c => W.set(c[0], c[1], 0, 'wood', true)); util.corners(X, Y, w, l).forEach(c => W.set(c[0], c[1], 0, 'post', true));
          W.marks = util.rows(X, Y, w, l).flat().map(c => ({ x: c[0], y: c[1], c: '#F3FFB8', a: .6, m: .04 })); setDims([X, Y, w, l]); W.handle = { x: X + w, y: Y + l };
          const p = (w + l) * 2; ui.act.querySelector('.kh-facts').innerHTML = `<div class="${p === s.p ? 'ok' : ''}"><small>Периметр</small><b>${p}</b><i>треба ${s.p}</i></div><div class="${s.area === w * l ? 'ok' : ''}"><small>Трава</small><b>${w * l}</b><i>${s.area ? 'треба ' + s.area : 'якнайбільше'}</i></div>`;
          ui.act.querySelector('[data-n=w]').textContent = w; ui.act.querySelector('[data-n=l]').textContent = l; if (!quiet) snd.put(w + l - 2);
        };
        ui.say(s.text); ui.hud('');
        ui.act.innerHTML = `<div class="kh-facts"></div><div class="kh-steps">${[['w', 'Довжина'], ['l', 'Ширина']].map(([k, t]) => `<div><small>${t}</small><button data-s="${k}-" aria-label="${t}: менше">${ic('minus')}</button><b data-n="${k}"></b><button data-s="${k}+" aria-label="${t}: більше">${ic('plus')}</button></div>`).join('')}</div><div class="kh-rowb"><button class="kh-btn" data-ok>Перевірити</button><button class="kh-btn ghost" data-hint>${ic('bulb')} Підказка</button></div>`;
        const set = (a, b) => { a = Math.max(1, Math.min(max, a)); b = Math.max(1, Math.min(max, b)); if (lock || (a === w && b === l)) return; w = a; l = b; draw(); };
        draw(true);
        W.onGrab = (px, py) => { const p = W.project(W.handle.x + .5, W.handle.y + .5, 0); return Math.hypot(p[0] - px, p[1] - py) < Math.max(34, W.size().S * .9); };
        W.onDrag = (px, py) => { const g = W.unproject(px, py); set(Math.floor(g[0]) - X, Math.floor(g[1]) - Y); };
        W.onHover = (px, py) => { ui.cv.style.cursor = W.onGrab && W.onGrab(px, py) ? 'move' : 'grab'; };
        return once(res => {
          const check = async () => {
            if (lock) return; const p = (w + l) * 2, a = w * l, good = p === s.p && (s.max ? a === s.max : a === s.area);
            if (!good) { R.err(); tries++; snd.no(); ui.say(p !== s.p ? `Зараз уздовж сторін ${blocksN(p)}, а треба рівно ${s.p}.` : s.max ? `Паркан правильний. Але можна ще більше трави, ніж ${a}!` : `Паркан правильний, а трави ${a} замість ${s.area}.`, 'bad'); if (tries >= 2) { await wait(2200); if (alive() && !lock) ui.say(s.hint); } return; }
            lock = true; W.handle = null; W.onGrab = W.onDrag = null; snd.ok(); ui.say(s.max ? `Так! ${w} на ${l}: ${a} клітинок. Більше не вийде.` : `Так! ${Math.max(w, l)} на ${Math.min(w, l)}: периметр ${p}, трави ${a}.`, 'good');
            W.mayWalk = (q, i, j) => i >= X && j >= Y && i < X + w && j < Y + l; for (let i = 0; i < 3; i++) W.addAnimal(s.who, X + (i * 2) % w, Y + (i % l)); W.cheer(); await wait(2100); if (!alive()) return res(); W.animals = []; res();
          };
          ui.act.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const k = b.dataset.s, d = k[1] === '+' ? 1 : -1; k[0] === 'w' ? set(w + d, l) : set(w, l + d); });
          ui.act.querySelector('[data-ok]').onclick = check; ui.act.querySelector('[data-hint]').onclick = () => ui.say(s.hint); R.setPen = set; R.checkPen = check;
        });
      },

      /* ---- програма для Будька ---- */
      code(s, R) {
        const { ui, alive } = R, T = s.target, key = c => W.key(c[0], c[1], c[2]), want = new Set(T.map(key)), given = JSON.stringify(s.prog || []); let fails = 0, hintN = 0;
        const reset = () => { W.clear(); W.labels = []; W.bot = botAt(s.start, s.block); W.ghosts = T.map(c => ({ x: c[0], y: c[1], z: c[2] })); W.touch(); };
        setDims(null); reset(); ui.say(s.text);
        return once(res => {
          const ed = editor(ui.act, { palette: s.palette, max: s.max, prog: s.prog, dirty: reset, hint: () => ui.say(s.hints[Math.min(hintN++, s.hints.length - 1)]),
            run: async tok => {
              reset(); W.bot.mood = null;
              const r = await exec(ed.prog, tok, { block: s.block, on: ed.mark, fast: ed.fast, placed: k => { W.ghosts = W.ghosts.filter(g => W.key(g.x, g.y, g.z) !== k); } });
              if (!alive() || tok.stop) return;
              const have = [...W.blocks.keys()], miss = T.filter(c => !W.blocks.has(key(c))), extra = have.filter(k => !want.has(k));
              if (!miss.length && !extra.length && !r) { ed.lock(); W.bot.mood = 'happy'; snd.ok(); ui.say('Усе точно за планом!', 'good'); await wait(1300); ui.act.innerHTML = ''; return res(); }
              /* запустити програму, дану в завданні, — не помилка */ if (!(s.prog && s.prog.length && JSON.stringify(ed.prog) === given)) { R.err(); fails++; } W.bot.mood = 'sad'; snd.no(); W.labels = extra.slice(0, 4).map(k => { const c = k.split(',').map(Number); return { x: c[0] + .5, y: c[1] + .5, z: c[2] + 1.3, t: 'зайвий', bg: '#E5305F', fg: '#FFFFFF', s: .62 }; }); W.touch();
              ui.say((r === 'edge' ? 'Ой, далі край острова! ' : '') + (!have.length ? 'Жодного блока ще немає. Додай команду, яка ставить блоки.' : miss.length && extra.length ? `Не туди: ${pl(extra.length, 'блок зайвий', 'блоки зайві', 'блоків зайві')}, а ${pl(miss.length, 'місце порожнє', 'місця порожні', 'місць порожні')}.` : miss.length ? `Майже! Бракує ще ${pl(miss.length, 'блока', 'блоків', 'блоків')}.` : extra.length ? `План готовий, але ${pl(extra.length, 'блок зайвий', 'блоки зайві', 'блоків зайві')}.` : '') + (fails >= 2 ? ' ' + s.hints[Math.min(fails - 2, s.hints.length - 1)] : ' Зміни програму й запусти знову.'), 'bad');
            } });
          R.ed = ed;
        });
      }
    };
    const botAt = (c, block) => ({ x: c[0], y: c[1], px: c[0], py: c[1], pz: W.top(c[0], c[1]), dir: c[2] || 0, turn: 0, load: block, mood: null });

    /* виконавець: проходить програму команда за командою. Повертає '' | 'edge' | 'high' | 'many' */
    async function exec(prog, tok, o) {
      const V = W, DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], b = V.bot; let steps = 0, put = 0, bad = '';
      const ms = () => V.reduce ? 60 : o.fast() ? 70 : 230;
      const tween = f => once(r => V.tween(ms(), f, r));
      const place = async () => { const z = V.top(b.x, b.y); if (z >= V.maxZ) { bad = 'high'; return; } if (V.blocks.size >= 900) { bad = 'many'; return; } V.set(b.x, b.y, z, o.block); snd.put(put++); o.placed && o.placed(V.key(b.x, b.y, z)); V.animals.forEach(a => { if (a.x === b.x && a.y === b.y) { a.pz = a.z = V.standZ(a.x, a.y); } }); const s = b.pz; await tween(q => { b.pz = s + (z + 1 - s) * q; }); };
      const fwd = async () => { const x = b.x + DX[b.dir], y = b.y + DY[b.dir]; if (!V.inside(x, y)) { bad = 'edge'; const sx = b.px, sy = b.py; await tween(q => { const k = .3 * Math.sin(q * Math.PI); b.px = sx + DX[b.dir] * k; b.py = sy + DY[b.dir] * k; }); return; } const sx = b.px, sy = b.py, sz = b.pz, z = V.top(x, y); b.x = x; b.y = y; snd.step(); await tween(q => { b.px = sx + (x - sx) * q; b.py = sy + (y - sy) * q; b.pz = Math.max(sz + (z - sz) * q, q > .3 && q < .7 ? Math.max(sz, z) : 0); }); };
      const turn = async d => { snd.step(); await tween(q => { b.turn = d * q * Math.PI / 2; }); b.dir = (b.dir + d + 4) % 4; b.turn = 0; };
      const go = async L => {
        for (const c of L) { if (tok.stop || bad || dead || V !== W) return; if (++steps > 600) { bad = 'many'; return; } o.on(c);
          if (c.op === 'put') await place(); else if (c.op === 'fwd') await fwd(); else if (c.op === 'right') await turn(1); else if (c.op === 'left') await turn(-1);
          else if (c.op === 'row') for (let i = 0; i < c.n && !bad && !tok.stop; i++) { o.on(c, i + 1); await place(); if (!bad) await fwd(); if (dead || V !== W) return; }
          else if (c.op === 'rep') for (let i = 0; i < c.n && !bad && !tok.stop; i++) { o.on(c, i + 1); if (!c.body.length) break; await go(c.body); if (dead || V !== W) return; } }
      };
      await go(prog); o.on(null); return bad;
    }

    /* редактор програми: блоки команд, усередині «Повторити» — свої команди */
    function editor(box, o) {
      const E = { prog: cloneProg(o.prog || []), locked: false }; let cur = { list: E.prog, at: E.prog.length }, tok = null, isFast = false, els = new Map();
      box.innerHTML = `<div class="kh-code"><div class="kh-pal">${o.palette.map(p => `<button class="kh-c ${p}" data-add="${p}">${ic(CMD[p][1])}<span>${CMD[p][0]}</span></button>`).join('')}</div>
        <div class="kh-prog" aria-label="Програма"></div>
        <div class="kh-rowb"><button class="kh-btn" data-run></button><button class="kh-ib" data-fast aria-label="Швидше" aria-pressed="false">${ic('fast')}</button><button class="kh-ib" data-wipe aria-label="Очистити програму">${ic('trash')}</button>${o.hint ? `<button class="kh-ib" data-hint aria-label="Підказка">${ic('bulb')}</button>` : ''}<span class="kh-lim"></span></div></div>`;
      const P = box.querySelector('.kh-prog'), runB = box.querySelector('[data-run]'), lim = box.querySelector('.kh-lim');
      const depthOf = (list, L, d) => { if (list === L) return d; for (const c of L) if (c.body) { const r = depthOf(list, c.body, d + 1); if (r >= 0) return r; } return -1; };
      const changed = () => { o.dirty && o.dirty(); draw(); };
      const slot = (list, i) => { const b = document.createElement('button'); b.className = 'kh-slot' + (cur.list === list && cur.at === i ? ' on' : ''); b.setAttribute('aria-label', 'Вставляти команди сюди'); b.onclick = () => { if (tok) return; cur = { list, at: i }; draw(); }; return b; };
      function drawList(L, host) {
        host.appendChild(slot(L, 0));
        L.forEach((c, i) => {
          const d = document.createElement('div'); d.className = 'kh-cmd ' + c.op; els.set(c, d);
          d.innerHTML = `<div class="kh-line">${ic(CMD[c.op][1])}<span>${CMD[c.op][0]}</span>${c.n ? `<span class="kh-n"><button data-m aria-label="Менше">${ic('minus')}</button><b>${c.n}</b><button data-p aria-label="Більше">${ic('plus')}</button></span>` : ''}<button class="kh-del" aria-label="Видалити команду">${ic('x')}</button></div>`;
          const q = s => d.querySelector(':scope > .kh-line ' + s), num = v => { if (tok) return; const n = Math.max(1, Math.min(20, c.n + v)); if (n !== c.n) { c.n = n; snd.step(); changed(); } };
          if (c.n) { q('[data-m]').onclick = () => num(-1); q('[data-p]').onclick = () => num(1); }
          q('.kh-del').onclick = () => { if (tok) return; L.splice(i, 1); snd.take(); if (depthOf(cur.list, E.prog, 0) < 0) cur = { list: L, at: i }; else if (cur.list === L && cur.at > i) cur.at--; changed(); };
          if (c.body) { const b = document.createElement('div'); b.className = 'kh-body'; drawList(c.body, b); d.appendChild(b); }
          host.appendChild(d); host.appendChild(slot(L, i + 1));
        });
      }
      function draw() {
        els = new Map(); P.innerHTML = ''; drawList(E.prog, P); const n = countCmds(E.prog);
        if (!n) { const h = document.createElement('p'); h.className = 'kh-tip'; h.textContent = 'Натискай команди вгорі, і вони з’являться тут.'; P.appendChild(h); }
        lim.textContent = o.max ? `Команд: ${n} з ${o.max}` : n ? `Команд: ${n}` : ''; lim.classList.toggle('over', !!o.max && n > o.max);
        runB.innerHTML = tok ? ic('stop') + ' Стоп' : ic('play') + ' Запустити'; runB.disabled = !tok && (!n || E.locked || (o.max && n > o.max)); box.querySelectorAll('[data-add],[data-wipe]').forEach(b => { b.disabled = !!tok || E.locked; }); P.classList.toggle('busy', !!tok);
      }
      E.add = op => { if (tok || E.locked) return; if (countCmds(E.prog) >= (o.max || 30)) { snd.no(); lim.classList.remove('shake'); void lim.offsetWidth; lim.classList.add('shake'); return; } if (op === 'rep' && depthOf(cur.list, E.prog, 0) >= 2) { snd.no(); return; } const c = op === 'rep' ? { op, n: 2, body: [] } : op === 'row' ? { op, n: 3 } : { op }; cur.list.splice(cur.at, 0, c); cur = c.body ? { list: c.body, at: 0 } : { list: cur.list, at: cur.at + 1 }; snd.step(); changed(); const e = els.get(c); if (e && e.scrollIntoView && P.scrollHeight > P.clientHeight) P.scrollTop = Math.max(0, e.offsetTop - P.clientHeight / 2); };
      E.set = p => { E.prog = cloneProg(p); cur = { list: E.prog, at: E.prog.length }; changed(); };
      E.mark = (c, i) => { P.querySelectorAll('.now').forEach(x => x.classList.remove('now')); if (!c) return; const e = els.get(c); if (e) { e.classList.add('now'); const b = e.querySelector(':scope > .kh-line .kh-n b'); if (b && i) b.textContent = i + '/' + c.n; } };
      E.fast = () => isFast; E.lock = () => { E.locked = true; };
      E.run = async () => { if (tok) { tok.stop = true; return; } if (E.locked || !E.prog.length || (o.max && countCmds(E.prog) > o.max)) return; tok = { stop: false }; const t = tok; stopFns.push(() => { t.stop = true; }); draw(); const st = root.querySelector('.kh-stage'), bx = st.getBoundingClientRect(); if (st.scrollIntoView && (bx.top < 0 || bx.bottom > window.innerHeight)) st.scrollIntoView({ behavior: W.reduce ? 'auto' : 'smooth', block: 'center' }); await o.run(t); tok = null; if (box.isConnected && P.isConnected) draw(); };
      runB.onclick = E.run; box.querySelectorAll('[data-add]').forEach(b => b.onclick = () => E.add(b.dataset.add));
      box.querySelector('[data-fast]').onclick = e => { isFast = !isFast; e.currentTarget.classList.toggle('on', isFast); e.currentTarget.setAttribute('aria-pressed', String(isFast)); };
      box.querySelector('[data-wipe]').onclick = () => { if (tok || !E.prog.length) return; E.prog = []; cur = { list: E.prog, at: 0 }; snd.take(); changed(); };
      if (o.hint) box.querySelector('[data-hint]').onclick = o.hint; draw(); return E;
    }

    /* ================= вільне будівництво ================= */
    function free() {
      const ui = screen('Вільне будівництво', 'Твій власний хутір', 16), me = job, face = W, sv = ls.get('free', null), done = new Set(ls.get('quests', []));
      let tool = 'put', block = 'wood', kind = 'rabbit', hist = [], tab = 'blocks', prog = (sv && sv.prog) || [{ op: 'rep', n: 4, body: [{ op: 'row', n: 5 }, { op: 'right' }] }], armed = 0;
      W.focus = null; W.maxZ = 10;
      if (sv) { (sv.b || []).forEach(b => { if (TYPES[b[3]] && W.inside(b[0], b[1]) && b[2] < W.maxZ) W.set(b[0], b[1], b[2], b[3], true); }); (sv.a || []).forEach(a => { if (ANIMALS[a[0]] && W.inside(a[1], a[2])) W.addAnimal(a[0], a[1], a[2], W.standZ(a[1], a[2])); }); if (World.SCENES[sv.s]) W.scene = sv.s; if (sv.bot && W.inside(sv.bot[0], sv.bot[1])) W.bot = botAt(sv.bot, 'wood'); }
      const save = () => ls.set('free', { b: [...face.blocks.values()].map(b => [b.x, b.y, b.z, b.t]), a: face.animals.map(a => [a.kind, a.x, a.y]), s: face.scene, bot: face.bot ? [face.bot.x, face.bot.y, face.bot.dir] : null, prog });
      const seat = () => { face.animals.forEach(a => { a.pz = a.z = face.standZ(a.x, a.y); }); if (face.bot) { face.bot.pz = face.top(face.bot.x, face.bot.y); } };
      const snap = () => { hist.push({ b: [...face.blocks.values()].map(b => [b.x, b.y, b.z, b.t]), a: face.animals.map(a => [a.kind, a.x, a.y]) }); if (hist.length > 60) hist.shift(); };
      function facts() {
        const pens = face.pens(); let height = 0; face.blocks.forEach(b => { height = Math.max(height, b.z + 1); });
        const st = { pens, height, count: face.count(), animals: face.animals }; let fresh = null; QUESTS.forEach(q => { if (!done.has(q.id) && q.ok(st)) { done.add(q.id); fresh = q; } });
        const p = pens.sort((a, b) => b.area - a.area)[0]; ui.hud(`<b>${blocksN(st.count)}</b>${p ? `<span>${pens.length > 1 ? 'Найбільший загін' : 'Загін'}${p.rect ? ` ${Math.max(p.w, p.l)} на ${Math.min(p.w, p.l)}` : ''}: периметр ${p.perimeter}, площа ${p.area}</span>` : ''}`);
        if (fresh) { ls.set('quests', [...done]); snd.ok(); face.confetti(); ui.say('Завдання виконано: ' + fresh.t.toLowerCase() + '!', 'good'); if (tab === 'ideas') panel(); }
        save();
      }
      const put = (x, y, z) => {
        if (tool === 'animal') { if (face.animals.length >= 12) { snd.no(); return ui.say('Дванадцять звірят уже гуляють, більше не вміститься.'); } if (face.animals.some(a => a.x === x && a.y === y)) return; snap(); face.addAnimal(kind, x, y, face.standZ(x, y)); snd.put(4); return facts(); }
        if (tool === 'bot') { face.bot = botAt([x, y, face.bot ? face.bot.dir : 0], block); face.touch(); snd.put(2); return save(); }
        if (z >= face.maxZ) { snd.no(); return ui.say('Вище неба не будуємо: найбільше 10 блоків угору.'); } if (face.count() >= 900) { snd.no(); return ui.say('На острові вже 900 блоків. Прибери щось, і будуй далі.'); }
        snap(); face.set(x, y, z, block); seat(); snd.put(z); facts();
      };
      const del = (x, y, z) => { if (z < 0 || !face.get(x, y, z)) return; snap(); face.set(x, y, z, null); seat(); snd.take(); facts(); };
      let running = false;
      W.onTap = (px, py, right) => { if (running) return; const an = face.pickAnimal(px, py), p = face.pick(px, py);
        if (tool === 'del' || right) { if (an) { snap(); face.animals.splice(face.animals.indexOf(an), 1); snd.take(); return facts(); } if (p && p.b) del(p.b.x, p.b.y, p.b.z); return; }
        if (an && tool === 'animal') { an.say = 'Привіт!'; face.touch(); face.tween(330, q => { an.hop = q; }, () => { an.hop = 0; }); setTimeout(() => { an.say = ''; face.touch(); }, 1200); return; }
        if (tool === 'bot' && face.bot) { const q = face.project(face.bot.px + .5, face.bot.py + .5, face.bot.pz + .7); if (Math.hypot(q[0] - px, q[1] - py) < face.size().S * .6) { face.bot.dir = (face.bot.dir + 1) % 4; snd.step(); face.touch(); return save(); } }
        if (!p || !face.inside(p.to.x, p.to.y) || p.to.z < 0) return; put(p.to.x, p.to.y, tool === 'put' ? p.to.z : 0); };
      W.onHover = (px, py) => { const p = running ? null : face.pick(px, py); face.hover = !p ? null : tool === 'del' ? (p.b ? { x: p.b.x, y: p.b.y, z: p.b.z, c: '#E5305F' } : null) : face.inside(p.to.x, p.to.y) && p.to.z >= 0 && p.to.z < face.maxZ ? (tool === 'put' ? Object.assign({ t: block }, p.to) : { x: p.to.x, y: p.to.y, z: face.top(p.to.x, p.to.y) }) : null; ui.cv.style.cursor = face.hover ? 'pointer' : 'grab'; face.touch(); };
      keys(ui.cv, put, del);
      ui.say(sv ? 'Твій хутір чекав на тебе. Будуємо далі!' : 'Обери блок і торкнися землі. Веди пальцем або мишкою, щоб крутити світ.');
      function panel() {
        const TABS = [['blocks', 'Блоки'], ['animals', 'Звірята'], ['code', 'Будько'], ['ideas', 'Ідеї']];
        ui.act.innerHTML = `<div class="kh-tabs" role="tablist">${TABS.map(t => `<button role="tab" aria-selected="${tab === t[0]}" data-t="${t[0]}">${t[1]}</button>`).join('')}</div><div class="kh-tabp"></div>
          <div class="kh-rowb kh-tools"><button class="kh-ib txt ${tool === 'del' ? 'on' : ''}" data-x="del" aria-pressed="${tool === 'del'}">${ic('hand')} Прибрати</button><button class="kh-ib" data-x="undo" aria-label="Крок назад">${ic('undo')}</button><button class="kh-ib" data-x="scene" aria-label="Змінити погоду й час">${ic('sun')}</button><button class="kh-ib txt" data-x="clear">${ic('trash')} Очистити</button></div>`;
        const B = ui.act.querySelector('.kh-tabp'), pick = (sel, k) => ui.act.querySelectorAll(sel).forEach(b => b.classList.toggle('on', b.dataset.k === k));
        ui.act.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { if (running) return; tab = b.dataset.t; tool = tab === 'animals' ? 'animal' : tab === 'code' ? 'bot' : 'put'; if (tab === 'code' && !face.bot) { face.bot = botAt([5, 5, 0], block); face.touch(); } if (tab === 'code') ui.say('Торкнися землі, щоб переставити Будька. Торкнися Будька, щоб повернути його.'); panel(); });
        if (tab === 'blocks') { B.innerHTML = `<div class="kh-inv">${Object.keys(TYPES).map(t => `<button data-k="${t}" class="${t === block && tool === 'put' ? 'on' : ''}">${pic(t)}<small>${TYPES[t].name}</small></button>`).join('')}</div>`; B.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { block = b.dataset.k; tool = 'put'; if (face.bot) face.bot.load = block; pick('.kh-inv [data-k]', block); delBtn(); snd.step(); }); }
        if (tab === 'animals') { B.innerHTML = `<div class="kh-inv">${Object.keys(ANIMALS).map(t => `<button data-k="${t}" class="${t === kind && tool === 'animal' ? 'on' : ''}">${pic(t)}<small>${ANIMALS[t]}</small></button>`).join('')}</div>`; B.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; tool = 'animal'; pick('.kh-inv [data-k]', kind); delBtn(); snd.step(); }); }
        if (tab === 'ideas') B.innerHTML = `<ul class="kh-quests">${QUESTS.map(q => `<li class="${done.has(q.id) ? 'ok' : ''}">${ic(done.has(q.id) ? 'ok' : 'star')} ${esc(q.t)}</li>`).join('')}</ul>`;
        if (tab === 'code') { const ed = editor(B, { palette: ['put', 'fwd', 'left', 'right', 'row', 'rep'], prog, dirty: () => { prog = ed.prog; save(); },
          run: async tok => { snap(); running = true; face.hover = null; face.bot.mood = null; const r = await exec(ed.prog, tok, { block, on: ed.mark, fast: ed.fast }); running = false; if (me !== job) return; face.bot.mood = r ? 'sad' : 'happy'; if (r) { snd.no(); ui.say(r === 'edge' ? 'Далі край острова, тож я зупинився. Поверни мене або почни з іншого місця.' : r === 'high' ? 'Тут уже 10 блоків угору, вище не можна. Почни з іншого місця.' : 'Забагато блоків для одного разу. Зменш числа.', 'bad'); } else { snd.ok(); ui.say('Готово! Програму виконано.', 'good'); } facts(); } }); R.ed = ed; }
        const delBtn = () => { const b = ui.act.querySelector('[data-x=del]'); b.classList.toggle('on', tool === 'del'); b.setAttribute('aria-pressed', String(tool === 'del')); };
        ui.act.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { if (running) return; const x = b.dataset.x;
          if (x === 'del') { tool = tool === 'del' ? (tab === 'animals' ? 'animal' : tab === 'code' ? 'bot' : 'put') : 'del'; delBtn(); ui.act.querySelectorAll('.kh-inv .on').forEach(q => q.classList.remove('on')); if (tool !== 'del') pick('.kh-inv [data-k]', tab === 'animals' ? kind : block); ui.say(tool === 'del' ? 'Торкнися того, що треба прибрати.' : 'Будуємо далі!'); }
          if (x === 'undo') { const h = hist.pop(); if (!h) { snd.no(); return; } face.clear(); face.animals = []; h.b.forEach(q => face.set(q[0], q[1], q[2], q[3], true)); h.a.forEach(q => face.addAnimal(q[0], q[1], q[2], face.standZ(q[1], q[2]))); seat(); snd.take(); facts(); }
          if (x === 'scene') { const S = Object.keys(World.SCENES); face.scene = S[(S.indexOf(face.scene) + 1) % S.length]; face.touch(); snd.step(); save(); }
          if (x === 'clear') { if (Date.now() - armed > 4000) { armed = Date.now(); b.classList.add('warn'); b.lastChild.textContent = ' Точно?'; setTimeout(() => { if (b.isConnected) { b.classList.remove('warn'); b.lastChild.textContent = ' Очистити'; } }, 4000); return; } armed = 0; snap(); face.clear(); face.animals = []; if (face.bot) face.bot.pz = 0; snd.take(); ui.say('Острів чистий. Якщо шкода, натисни «Крок назад».'); facts(); panel(); } });
      }
      const R = { put, del, facts, panel, tab: t => { tab = t; tool = t === 'animals' ? 'animal' : t === 'code' ? 'bot' : 'put'; panel(); } }; api.freeR = R;
      panel(); facts();
    }

    const api = { show, destroy() { dead = true; clean(); if (ro) ro.disconnect(); root.classList.remove('kh'); }, get world() { return W; }, active: false };
    show(opt.level || '');
    return api;
  }
  /* розв'язки програм — для вчителя й самоперевірки гри */
  const c = (op, n, body) => body ? { op, n, body } : n ? { op, n } : { op };
  window.BlocksData.SOL = {
    'r3-1': [c('put'), c('fwd'), c('put'), c('fwd'), c('put'), c('fwd'), c('put')], 'r3-2': [c('rep', 8, [c('put'), c('fwd')])], 'r3-3': [c('rep', 4, [c('row', 5), c('right')])],
    'r3-4': [c('row', 5), c('right'), c('row', 4)], 'r3-5': [c('rep', 2, [c('row', 6), c('right'), c('row', 4), c('right')])], 'r3-6': [c('rep', 12, [c('row', 3), c('right')])]
  };
  window.Kubohutir = { open };
})();
