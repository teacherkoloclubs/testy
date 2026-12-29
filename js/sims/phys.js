/* Симуляції з фізики (7–9 класи), редакція 20261229a: «жива дошка».
   Точки, тіла й графіки тягнуться мишкою, пальцем або стрілками клавіатури. */
(function () {
  const { reg, H } = window.Sims;
  const { fmt, tx, vec, line, disc, poly, ball, block, liquid, glass, clamp, snap, C, axes, fr, cv, rrect, neg } = H;
  const G = 9.8, TAU = Math.PI * 2;

  /* =============== 1. Ціна поділки та вимірювання =============== */
  reg('scale', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(440, 400);
    let kind = 'beaker', s = {}, lens = { x: 330, y: 200 };
    const gen = () => {
      const [big, n] = H.pick([[10, 5], [10, 2], [20, 4], [50, 5], [5, 5], [2, 4], [1, 5]]), price = big / n;
      const top = kind === 'thermo' ? big * H.rnd(3, 4) : big * H.rnd(5, 7), low = kind === 'thermo' ? -big * H.rnd(1, 2) : 0, N = Math.round((top - low) / price);
      s = { big, n, price, top, low, val: low + price * H.rnd(Math.ceil(N * 0.2), Math.floor(N * 0.85)), unit: kind === 'thermo' ? '°C' : kind === 'beaker' ? 'мл' : 'мм' };
      api.state = s; ans.hidden = true; const [x, y] = mark(); lens = kind === 'ruler' ? { x: clamp(x + 60, 70, 370), y: 300 } : { x: 345, y: clamp(y, 80, 320) }; B.paint();
    };
    const Y = v => 350 - (v - s.low) / (s.top - s.low) * 290, X = v => 40 + (v - s.low) / (s.top - s.low) * 360;
    const mark = () => kind === 'ruler' ? [X(s.val), 120] : [150, Y(s.val)];
    const scene = ctx => {
      const N = Math.round((s.top - s.low) / s.price);
      if (kind === 'ruler') { block(ctx, 26, 160, 388, 74, '#F3CF86', 6);
        for (let i = 0; i <= N; i++) { const v = s.low + i * s.price, b = i % s.n === 0; line(ctx, [[X(v), 161], [X(v), 161 + (b ? 28 : 15)]], C.ink, b ? 2 : 1.2); if (b) tx(ctx, fmt(v), X(v), 208, { align: 'center', size: 14 }); } tx(ctx, s.unit, 406, 227, { align: 'right', size: 12, color: '#7A5A1E' });
        const x = X(s.val); poly(ctx, [[X(s.low), 132], [x - 22, 132], [x, 145], [x - 22, 158], [X(s.low), 158]], '#F7D9A8'); if (x - 22 > X(s.low)) block(ctx, X(s.low), 132, x - 22 - X(s.low), 26, C.violet, 2); poly(ctx, [[x - 7, 141], [x, 145], [x - 7, 149]], C.ink); return; }
      if (kind === 'beaker') { liquid(ctx, 92, Y(s.val), 116, 358 - Y(s.val), '56,148,255', 0, 0); glass(ctx, 90, 36, 120, 324); }
      else { block(ctx, 84, 22, 150, 362, '#EDEBFA', 22); rrect(ctx, 138, 36, 24, 330, 12); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = C.steel; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = C.red; ctx.fillRect(145, Y(s.val), 10, 366 - Y(s.val)); ball(ctx, 150, 366, 15, C.red); }
      for (let i = 0; i <= N; i++) { const v = s.low + i * s.price, b = i % s.n === 0, x = kind === 'beaker' ? 208 : 164; line(ctx, kind === 'beaker' ? [[x, Y(v)], [x - (b ? 34 : 18), Y(v)]] : [[x, Y(v)], [x + (b ? 22 : 12), Y(v)]], C.ink, b ? 2 : 1.2); if (b) tx(ctx, neg(v), kind === 'beaker' ? 218 : 192, Y(v) + 5, { size: 14 }); }
      tx(ctx, s.unit, kind === 'beaker' ? 218 : 192, 30, { size: 14, color: C.mute });
    };
    B.draw(() => { const { ctx } = A; scene(ctx);
      /* лупа */ const [fx, fy] = kind === 'ruler' ? [X(s.val), 176] : [kind === 'beaker' ? 192 : 172, Y(s.val)], R = 66, z = 2.3; line(ctx, [[lens.x, lens.y], [fx, fy]], 'rgba(91,75,245,.35)', 2, [5, 4]);
      ctx.save(); ctx.beginPath(); ctx.arc(lens.x, lens.y, R, 0, TAU); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 440, 400); ctx.translate(lens.x - fx * z, lens.y - fy * z); ctx.scale(z, z); scene(ctx); ctx.restore(); disc(ctx, lens.x, lens.y, R, null, C.ink, 4); disc(ctx, lens.x, lens.y, R - 4, null, 'rgba(255,255,255,.8)', 2);
      tx(ctx, 'лупа', lens.x, lens.y + R + 18, { align: 'center', size: 12, color: C.mute }); });
    A.point({ at: mark, color: C.red, shape: 'v', step: () => (kind === 'ruler' ? 360 : 290) / Math.round((s.top - s.low) / s.price), move: p => { const f = kind === 'ruler' ? (p.x - 40) / 360 : (350 - p.y) / 290, N = Math.round((s.top - s.low) / s.price); s.val = Math.round((s.low + clamp(Math.round(f * N), 1, N) * s.price) * 1e6) / 1e6; ans.hidden = true; } });
    H.seg(panel, { label: 'Прилад', options: [['beaker', '🧪 Мензурка'], ['thermo', '🌡 Термометр'], ['ruler', '📏 Лінійка']], value: kind }, v => { kind = v; gen(); });
    H.buttons(panel, [['🔄 Інший прилад', gen, 'brand'], ['👀 Показати відповідь', () => { ans.hidden = false; ans.innerHTML = `Ціна поділки: ${fmt(s.big)} : ${s.n} = <b>${fmt(s.price)} ${s.unit}</b><br>Показ приладу: <b>${neg(s.val)} ${s.unit}</b>`; }]]);
    const ans = H.note(panel, '', 'ok'); ans.hidden = true;
    H.note(panel, 'Як визначити ціну поділки:<br>1) візьми два сусідні підписані штрихи;<br>2) від більшого значення відніми менше;<br>3) поділи на кількість поділок між ними.');
    B.hint('Тягни червону точку: рівень рідини, стовпчик термометра чи олівець зміняться, а лупа покаже шкалу зблизька.');
    gen(); return B.end();
  });

  /* =============== 2. Рівномірний рух =============== */
  reg('motion', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(620, 190, { fluid: true, bg: '#DCEFFF' }), V = B.view(620, 270, { fluid: true });
    const L = cfg.length || 200, two = cfg.two !== false; let v1 = cfg.v1 || 5, v2 = cfg.v2 != null ? cfg.v2 : 3, x2 = cfg.x2 != null ? cfg.x2 : 80, dir2 = cfg.dir2 || 1, t = 0, run = false, ax;
    const X = m => 34 + m / L * (A.W - 68), a = () => v1 * t, b = () => x2 + dir2 * v2 * t, tm = () => Math.max(10, Math.ceil(L / Math.max(v1, 1))), K = 6;
    const sync = () => { S1.set(v1); if (two) { S2.set(v2); S3.set(x2); D.set(String(dir2)); } };
    B.draw(() => {
      const c = A.ctx, W = A.W; c.fillStyle = '#CDE8C4'; c.fillRect(0, 96, W, 94); for (let i = 0; i < 7; i++) { disc(c, W * (i + 0.5) / 7, 88, 11 + i % 3 * 4, '#93C98A'); c.fillStyle = '#8A6A4A'; c.fillRect(W * (i + 0.5) / 7 - 2, 88, 4, 14); }
      c.fillStyle = '#565B73'; c.fillRect(0, 100, W, 58); line(c, [[0, 129], [W, 129]], '#fff', 2, [16, 12]);
      const n = W < 420 ? 4 : 10; for (let i = 0; i <= n; i++) { const m = L * i / n; line(c, [[X(m), 158], [X(m), 166]], C.ink, 1.5); tx(c, fmt(m, 0) + (i === n ? ' м' : ''), X(m), 181, { size: 12, align: 'center', color: C.mute, in: W }); }
      if (two && b() >= -8 && b() <= L + 8) { H.car(c, X(b()), 121, 0.85, C.red, dir2); if (v2) vec(c, X(b()), 88, X(b()) + dir2 * v2 * K, 88, C.red, 4); }
      if (a() <= L + 8) { H.car(c, X(a()), 151, 0.95, C.blue, 1); vec(c, X(a()), 40, X(a()) + v1 * K, 40, C.blue, 4); }
      tx(c, `v₁ = ${fmt(v1, 1)} м/с`, X(a()), 18, { size: 13, color: C.blue, in: W, box: true }); if (two) tx(c, `v₂ = ${fmt(v2, 1)} м/с`, X(b()), 68, { size: 13, color: C.red, in: W, box: true });
      const g = V.ctx, T = tm(); ax = axes(g, { x: 46, y: 24, w: V.W - 66, h: V.H - 66, xmax: T, ymax: L, xl: 't, с', yl: 'x, м' });
      ax.path([[0, 0], [T, v1 * T]], 'rgba(37,99,235,.3)', 2); if (two) ax.path([[0, x2], [T, x2 + dir2 * v2 * T]], 'rgba(229,72,77,.3)', 2);
      ax.path([[0, 0], [t, a()]], C.blue, 4); if (two) ax.path([[0, x2], [t, b()]], C.red, 4);
      const dv = v1 - dir2 * v2, tt = two && dv > 0 ? x2 / dv : null; if (tt != null && tt > 0 && tt <= T && v1 * tt <= L && t >= tt - 0.05) { ax.drop(tt, v1 * tt, C.green); ax.dot(tt, v1 * tt, C.green, 7); tx(g, `зустріч: t = ${fmt(tt, 1)} с`, ax.X(tt), ax.Y(v1 * tt) - 14, { color: C.green, size: 13, box: true, align: 'center', in: V.W }); }
      line(g, [[ax.X(t), 24], [ax.X(t), V.H - 42]], C.mute, 1.5, [4, 4]);
      const d = Math.abs(b() - a()); api.state = { t, x1: a(), x2: b(), d };
      live.set(`${cv('x₁', C.blue)} = v₁·t = ${fmt(v1, 1)} · ${fmt(t, 1)} = ${cv(fmt(a(), 1) + ' м', C.blue)}` + (two ? `<br>${cv('x₂', C.red)} = ${fmt(x2, 0)} ${dir2 > 0 ? '+' : '−'} ${fmt(v2, 1)} · ${fmt(t, 1)} = ${cv(neg(b(), 1) + ' м', C.red)}` : ''));
      read.set([['Час t', fmt(t, 1) + ' с'], ['x₁ (синій)', fmt(a(), 1) + ' м'], ...(two ? [['x₂ (червоний)', neg(b(), 1) + ' м'], ['Відстань між ними', fmt(d, 1) + ' м']] : [])]);
    });
    A.point({ at: () => [clamp(X(a()) + v1 * K, 0, A.W - 6), 40], color: C.blue, shape: 'h', step: 3, move: p => { v1 = clamp(snap((p.x - X(a())) / K, 0.5), 1, 20); t = Math.min(t, tm()); sync(); } });
    if (two) { A.point({ at: () => [clamp(X(b()) + dir2 * v2 * K, 8, A.W - 6), 88], color: C.red, shape: 'h', step: 3, move: p => { const q = snap((p.x - X(b())) / K, 0.5); if (q) dir2 = Math.sign(q); v2 = clamp(Math.abs(q), 0, 20); sync(); } });
      A.point({ at: () => [X(clamp(b(), 0, L)), 114], color: C.red, r: 8, on: () => !run && t === 0, step: () => X(10) - X(0), move: p => { x2 = clamp(snap((p.x - 34) / (A.W - 68) * L, 10), 0, L); sync(); } }); }
    V.point({ at: () => ax ? [ax.X(t), V.H - 42] : [0, 0], color: C.ink, shape: 'h', step: () => ax.X(1) - ax.X(0), start: () => { run = false; }, move: p => { t = clamp(snap(ax.iX(p.x), 0.1), 0, tm()); } });
    const go = f => v => { f(v); t = 0; run = false; B.paint(); };
    H.buttons(panel, [['▶ Пуск / пауза', () => { if (t >= tm() - 0.01) t = 0; run = !run; }, 'brand'], ['⏮ Спочатку', () => { t = 0; run = false; B.paint(); }]]);
    const S1 = H.slider(panel, { label: 'Швидкість 1', min: 1, max: 20, step: 0.5, value: v1, unit: 'м/с' }, go(v => { v1 = v; })); let S2, S3, D;
    if (two) { S2 = H.slider(panel, { label: 'Швидкість 2', min: 0, max: 20, step: 0.5, value: v2, unit: 'м/с' }, go(v => { v2 = v; })); S3 = H.slider(panel, { label: 'Старт 2-го авто', min: 0, max: L, step: 10, value: x2, unit: 'м' }, go(v => { x2 = v; }));
      D = H.seg(panel, { label: 'Напрям 2-го авто', options: [['1', 'у той самий бік →'], ['-1', '← назустріч']], value: String(dir2) }, go(v => { dir2 = +v; })); }
    const live = H.live(panel), read = H.readout(panel, 'Покази');
    H.note(panel, 'Рівномірний рух: <b>s = v · t</b>. Графік x(t) — пряма; що більша швидкість, то крутіший графік.');
    B.hint('Тягни кінці стрілок швидкості, а точку під графіком веди вздовж часу: авто поїдуть за нею вперед і назад.');
    B.loop(dt => { if (!run) return; t = Math.min(tm(), t + dt * (cfg.speed || 2)); if (a() >= L || t >= tm()) run = false; B.paint(); });
    return B.end();
  });

  /* =============== 3. Маятник =============== */
  reg('pendulum', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(420, 400, { bg: '#EAF4FF' }), V = B.view(620, 180, { fluid: true });
    let l = 1, amp = 15, g = G, th = 0, w = 0, run = true, hold = false, tr = [], time = 0, sw = { on: false, t: 0, n: 0, last: 1 };
    const SKY = { '9.8': ['#EAF4FF', '#8CC27F'], '1.6': ['#1B1B34', '#B9BAC7'], '3.7': ['#F6D3B8', '#C2653A'], '24.8': ['#F3DFC1', '#C99A5B'] };
    const px = 210, py = 44, S = 150, reset = () => { th = amp * Math.PI / 180; w = 0; tr = []; time = 0; sw = { on: false, t: 0, n: 0, last: 1 }; B.paint(); }, T = () => TAU * Math.sqrt(l / g);
    const bob = () => [px + Math.sin(th) * l * S, py + Math.cos(th) * l * S];
    B.draw(() => { const c = A.ctx, [sky, soil] = SKY[String(g)] || SKY['9.8'], dark = g === 1.6, ik = dark ? '#fff' : C.ink; c.fillStyle = sky; c.fillRect(0, 0, 420, 400); if (dark) for (let i = 0; i < 40; i++) disc(c, (i * 97) % 420, (i * 53) % 330, i % 3 ? 0.8 : 1.6, '#fff'); c.fillStyle = soil; c.fillRect(0, 374, 420, 26);
      block(c, 100, 26, 220, 16, '#7C5A3A', 4); const [x, y] = bob(), R = l * S, A0 = amp * Math.PI / 180;
      c.save(); c.setLineDash([4, 5]); c.strokeStyle = dark ? '#8B8BB5' : '#9FA6C8'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px, py); c.lineTo(px, py + R + 22); c.stroke(); c.beginPath(); c.arc(px, py, R, Math.PI / 2 - A0, Math.PI / 2 + A0); c.stroke(); c.restore();
      if (Math.abs(th) > 0.02) { c.save(); c.fillStyle = 'rgba(239,138,23,.35)'; c.beginPath(); c.moveTo(px, py); c.arc(px, py, 38, Math.PI / 2 - Math.max(th, 0), Math.PI / 2 - Math.min(th, 0)); c.closePath(); c.fill(); c.restore(); }
      line(c, [[px, py], [x, y]], ik, 2); disc(c, px, py, 4, ik); ball(c, x, y, 17, C.violet); tx(c, neg(th * 180 / Math.PI, 0) + '°', px + (th > 0 ? 44 : -44), py + 32, { color: dark ? '#FFC670' : '#A85B00', align: th > 0 ? 'left' : 'right' });
      /* лінійка довжини */ line(c, [[40, py], [40, py + 2 * S]], ik, 2); for (let i = 0; i <= 20; i += 1) line(c, [[40, py + i * S / 10], [40 + (i % 5 ? 6 : 12), py + i * S / 10]], ik, 1.4); line(c, [[40, py + R], [px, py + R]], dark ? '#8B8BB5' : '#9FA6C8', 1.2, [3, 4]); tx(c, `l = ${fmt(l, 1)} м`, 58, py + R - 6, { color: ik });
      tx(c, '⏱ ' + fmt(sw.t, 2) + ' с', 408, 340, { size: 20, align: 'right', color: ik }); tx(c, 'коливань: ' + sw.n, 408, 362, { size: 14, align: 'right', color: ik });
      const v = V.ctx, t1 = Math.max(8, time), ax = axes(v, { x: 44, y: 22, w: V.W - 62, h: V.H - 62, xmin: t1 - 8, xmax: t1, ymin: -45, ymax: 45, gy: 15, xl: 't, с', yl: 'кут, °' }); ax.path(tr, C.violet, 2.5); if (tr.length) { const q = tr[tr.length - 1]; ax.dot(q[0], q[1], C.violet, 5); }
      const f = show.get(); api.state = { T: T(), nu: 1 / T(), l, g }; live.set(f ? `T = 2π√${fr('l', 'g')} = 2π√${fr(fmt(l, 1), fmt(g, 1))} ≈ ${cv(fmt(T(), 2) + ' с', C.violet)}` : 'T = t : N, ν = 1 : T');
      read.set([['Період T (теорія)', f ? fmt(T(), 2) + ' с' : '?'], ['Частота ν', f ? fmt(1 / T(), 2) + ' Гц' : '?'], ['Виміряно', sw.n ? `${sw.n} кол. за ${fmt(sw.t, 2)} с → T ≈ ${fmt(sw.t / sw.n, 2)} с` : '—']]); });
    A.point({ at: bob, color: C.violet, shape: 'ghost', r: 19, step: 6, start: () => { hold = true; w = 0; }, move: p => { const a = clamp(Math.atan2(p.x - px, Math.max(10, p.y - py)) * 180 / Math.PI, -40, 40); th = a * Math.PI / 180; w = 0; if (Math.abs(a) >= 5) { amp = Math.round(Math.abs(a)); sA.set(amp); } }, end: () => { hold = false; tr = []; time = 0; sw = { on: false, t: 0, n: 0, last: Math.sign(th) || 1 }; } });
    A.point({ at: () => [40, py + l * S], color: C.orange, shape: 'v', step: 15, move: p => { l = clamp(snap((p.y - py) / S, 0.1), 0.2, 2); sL.set(l); reset(); } });
    H.buttons(panel, [['⏱ Секундомір: старт', () => { sw = { on: true, t: 0, n: 0, last: Math.sign(th) || 1 }; }, 'brand'], ['⏹ Стоп', () => { sw.on = false; }], ['⏯ Пауза', () => { run = !run; }]]);
    const sL = H.slider(panel, { label: 'Довжина нитки l', min: 0.2, max: 2, step: 0.1, value: l, unit: 'м' }, v => { l = v; reset(); }), sA = H.slider(panel, { label: 'Амплітуда (кут)', min: 5, max: 40, step: 1, value: amp, unit: '°' }, v => { amp = v; reset(); });
    H.select(panel, { label: 'Де проводимо дослід', options: [['9.8', 'Земля (9,8 Н/кг)'], ['1.6', 'Місяць (1,6 Н/кг)'], ['3.7', 'Марс (3,7 Н/кг)'], ['24.8', 'Юпітер (24,8 Н/кг)']], value: '9.8' }, v => { g = +v; reset(); });
    const show = H.check(panel, { label: 'Показати формулу T = 2π√(l/g)', value: false }, () => B.paint()), live = H.live(panel), read = H.readout(panel, 'Результати');
    H.note(panel, 'Щоб точно виміряти період, зупини секундомір, наприклад, після 10 коливань: <b>T = t : N</b>.');
    B.hint('Відведи кульку вбік і відпусти. Помаранчева точка на лінійці змінює довжину нитки.');
    B.loop(dt => { if (!run || hold) return; for (let i = 0; i < 8; i++) { const h = dt / 8; w -= g / l * Math.sin(th) * h; th += w * h; } time += dt; tr.push([time, th * 180 / Math.PI]); if (tr.length > 700) tr.shift();
      if (sw.on) { sw.t += dt; const s = Math.sign(th); if (s > 0 && sw.last < 0) sw.n++; if (s) sw.last = s; } B.paint(); });
    reset(); return B.end();
  });

  /* =============== 4. Маса, об’єм, густина =============== */
  const MATS = [['дуб', 700, '#B07A43'], ['лід', 900, '#A9DCF7'], ['парафін', 900, '#EFE6C2'], ['вода', 1000, '#5AA9FF'], ['цегла', 1800, '#C2553A'], ['скло', 2500, '#8FD6CD'], ['алюміній', 2700, '#B9C0CC'], ['цинк', 7100, '#8E98A6'], ['залізо', 7800, '#6E7783'], ['мідь', 8900, '#D07B45'], ['свинець', 11300, '#5E6470'], ['золото', 19300, '#E9B520']];
  reg('density', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(460, 400, { bg: '#F1EEFF' }), V2 = B.view(300, 280, { fluid: true, basis: 280 });
    let mi = 6, V = 100, mystery = false, secret = 0, pos = { x: 230, y: 0 }, place = 'table', gm = false, gv = false, t = 0, lift = 0, ax;
    const mat = () => MATS[mystery ? secret : mi], side = () => Math.cbrt(V) * 9.4, m = () => mat()[1] * V / 1000, X0 = 320, CW = 96, BY = 338, CH = 270, Y = v => BY - v / 500 * CH;
    const home = () => place === 'pan' ? { x: 100, y: 262 - side() / 2 } : place === 'tube' ? { x: X0 + CW / 2, y: mat()[1] < 1000 ? Y(200 + V) + side() / 2 + 3 : BY - 4 - side() / 2 } : { x: 230, y: 352 - side() / 2 };
    const fresh = () => { gm = place === 'pan'; gv = place === 'tube'; pos = home(); res.hidden = true; B.paint(); };
    B.draw(() => { const c = A.ctx, [name, rho, col] = mat(), s = side(), inW = place === 'tube' && !A.dragging();
      c.fillStyle = '#E2DBFA'; c.fillRect(0, 352, 460, 48); c.fillStyle = '#CFC5F2'; c.fillRect(0, 352, 460, 5);
      block(c, 22, 276, 156, 74, '#D5D8E6', 12); block(c, 34, 262, 132, 9, '#AEB4C8', 4); c.fillStyle = '#8D93AA'; c.fillRect(92, 270, 16, 8); rrect(c, 46, 294, 108, 36, 6); c.fillStyle = '#18243A'; c.fill(); tx(c, (place === 'pan' && !A.dragging() ? fmt(m(), 0) : '0') + ' г', 144, 320, { align: 'right', color: '#7CFFB0', size: 22, max: 94 });
      const lv = inW ? 200 + V * lift : 200; const body = () => { block(c, pos.x - s / 2, pos.y - s / 2, s, s, col, 6); tx(c, mystery ? 'загадкове тіло' : name, inW ? pos.x : pos.x, inW ? BY + 34 : pos.y - s / 2 - 9, { align: 'center', size: 13, in: 460 }); };
      if (inW) body(); liquid(c, X0 + 1, Y(lv), CW - 2, BY - Y(lv), '56,148,255', t); glass(c, X0, 46, CW, BY - 46); if (!inW) body();
      if (inW && rho < 1000) { line(c, [[pos.x, 30], [pos.x, pos.y - s / 2]], '#7A5A1E', 3); tx(c, 'спиця', pos.x, 24, { align: 'center', size: 12, color: '#7A5A1E' }); }
      for (let v = 0; v <= 500; v += 25) { const b = v % 100 === 0; line(c, [[X0 + CW, Y(v)], [X0 + CW - (b ? 20 : v % 50 ? 7 : 12), Y(v)]], C.ink, b ? 2 : 1); if (b) tx(c, v, X0 + CW + 8, Y(v) + 5, { size: 13 }); } tx(c, 'мл', X0 + CW + 8, 40, { size: 13, color: C.mute });
      line(c, [[X0 - 14, Y(200)], [X0 + 30, Y(200)]], C.red, 2, [4, 3]); tx(c, 'V₁ = 200', X0 - 16, Y(200) + 5, { align: 'right', size: 12, color: C.red }); if (inW && lift > 0.98) { line(c, [[X0 - 14, Y(lv)], [X0 + 30, Y(lv)]], C.green, 2, [4, 3]); tx(c, `V₂ = ${fmt(lv, 0)}`, X0 - 16, Y(lv) + 5, { align: 'right', size: 12, color: C.green }); }
      const g = V2.ctx, mx = 250, my = Math.max(500, Math.ceil(rho / 1000 * 250 / 500) * 500); ax = axes(g, { x: 50, y: 24, w: V2.W - 70, h: V2.H - 68, xmax: mx, ymax: my, gx: 50, xl: 'V, см³', yl: 'm, г' });
      if (!mystery) { ax.fn(v => rho / 1000 * v, col, 3.5); ax.drop(V, m(), C.brand); } else tx(g, gm && gv ? 'точка готова!' : 'зміряй m і V', V2.W / 2, V2.H / 2, { align: 'center', color: C.mute }); if (mystery && gm && gv) ax.dot(V, m(), C.brand, 7);
      const kn = gm && gv; api.state = { m: m(), V, rho, rhoG: rho / 1000 };
      live.set(`ρ = ${fr('m', 'V')} = ${fr(gm || !mystery ? fmt(m(), 0) + ' г' : '?', gv || !mystery ? fmt(V, 0) + ' см³' : '?')} = ${cv(mystery ? '?' : fmt(rho / 1000, 2) + ' г/см³', C.brand)}`);
      read.set([['Маса m', gm || !mystery ? fmt(m(), 0) + ' г' : 'поклади на ваги'], ['Об’єм V = V₂ − V₁', gv || !mystery ? fmt(V, 0) + ' см³' : 'занур у воду'], ['Густина ρ', mystery ? (kn ? 'обчисли!' : '?') : fmt(rho, 0) + ' кг/м³']]); });
    A.point({ at: () => [pos.x, pos.y], hit: 40, color: C.brand, shape: 'ghost', r: 28, step: 60, start: () => { lift = 0; }, move: p => { pos = { x: clamp(p.x, 20, 440), y: clamp(p.y, 20, 352 - side() / 2) }; }, end: () => { place = pos.x < 190 && pos.y < 330 ? 'pan' : pos.x > X0 - 30 ? 'tube' : 'table'; if (place === 'pan') gm = true; if (place === 'tube') { gv = true; pos = { x: X0 + CW / 2, y: 60 }; lift = 0; } else pos = home(); } });
    V2.point({ at: () => ax ? [ax.X(V), ax.Y(m())] : [0, 0], on: () => !mystery, color: C.brand, shape: 'h', step: () => ax.X(10) - ax.X(0), move: p => { V = clamp(snap(ax.iX(p.x), 10), 10, 250); sV.set(V); pos = home(); } });
    const move = p => { place = p; if (p === 'pan') gm = true; if (p === 'tube') { gv = true; lift = 0; pos = { x: X0 + CW / 2, y: 60 }; } else pos = home(); B.paint(); };
    H.buttons(panel, [['⚖️ На ваги', () => move('pan')], ['💧 У воду', () => move('tube')], ['❓ Загадкове тіло', () => { mystery = true; secret = H.rnd(0, MATS.length - 1); if (secret === 3) secret = 6; place = 'table'; guess.el.style.display = ''; guess.set(''); fresh(); }, 'brand']]);
    const guess = H.select(panel, { label: 'З чого виготовлене тіло?', options: [['', '— обери —']].concat(MATS.map((x, i) => [i, x[0]]).filter(x => x[0] !== 3)) }, v => { if (v === '') return; res.hidden = false; const ok = MATS[+v][1] === MATS[secret][1]; res.className = 'sim-note ' + (ok ? 'ok' : 'bad'); res.innerHTML = ok ? `✅ Так! Це ${MATS[secret][0]}: ρ = ${MATS[secret][1]} кг/м³.` : '❌ Ні. Обчисли ρ = m : V і порівняй з таблицею густин.'; }); guess.el.style.display = 'none';
    const res = H.note(panel, ''); res.hidden = true;
    H.select(panel, { label: 'Речовина', options: MATS.map((x, i) => [i, `${x[0]} (${x[1]} кг/м³)`]).filter(x => x[0] !== 3), value: mi }, v => { mi = +v; mystery = false; guess.el.style.display = 'none'; fresh(); });
    const sV = H.slider(panel, { label: 'Об’єм тіла V', min: 10, max: 250, step: 10, value: V, unit: 'см³' }, v => { V = v; pos = home(); B.paint(); });
    const live = H.live(panel), read = H.readout(panel, 'Вимірювання');
    H.note(panel, '1 г/см³ = 1000 кг/м³. Об’єм тіла неправильної форми вимірюють мензуркою: V = V₂ − V₁. Тіло, що плаває, притримують спицею.');
    B.hint('Перетягни тіло на ваги, а потім у мензурку з водою. Точка на графіку змінює об’єм.');
    B.loop(dt => { t += dt; if (place === 'tube' && !A.dragging()) { const h = home(); pos.y += (h.y - pos.y) * Math.min(1, dt * 5); pos.x = h.x; lift = clamp((pos.y + side() / 2 - Y(200 + V)) / side(), 0, 1); if (Math.abs(pos.y - h.y) < 0.6) lift = 1; B.paint(); } });
    pos = home(); return B.end();
  });

  /* =============== 5. Зіткнення візків: імпульс =============== */
  reg('collision', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(620, 210, { fluid: true, bg: '#EAF1FF' }), P = B.view(620, 170, { fluid: true });
    const L = 12, K = () => (A.W - 40) / L / 1.6; let m1 = 2, m2 = 1, u1 = 3, u2 = -1, el = true, x1, x2, v1, v2, run = false, hit = false, spark = 0;
    const X = x => 20 + x / L * (A.W - 40), wd = m => (34 + m * 9) * clamp(A.W / 560, 0.62, 1), wm = m => wd(m) / (A.W - 40) * L, reset = () => { x1 = 3; x2 = 8.5; v1 = u1; v2 = u2; run = false; hit = false; spark = 0; B.paint(); };
    B.draw(() => { const c = A.ctx, W = A.W; block(c, 0, 168, W, 12, '#A9AFC6', 0); for (let i = 0; i <= L; i++) { line(c, [[X(i), 180], [X(i), 187]], C.mute, 1.2); if (i % 2 === 0) tx(c, i + (i === L ? ' м' : ''), X(i), 201, { size: 11, align: 'center', color: C.mute, in: W }); }
      const cart = (x, m, col, v, n, y) => { const w = wd(m), px = X(x), h = 34 + m * 5; block(c, px - w / 2, 158 - h, w, h, col, 8); tx(c, fmt(m, 1) + ' кг', px, 158 - h / 2 + 5, { align: 'center', color: '#fff', size: 14, max: w - 8 }); [-1, 1].forEach(q => { ball(c, px + q * w * 0.3, 160, 8, '#3A3658'); }); if (Math.abs(v) > 0.01) vec(c, px, y, px + v * K(), y, col, 4); tx(c, `v${n} = ${neg(v, 2)} м/с`, px, y - 13, { align: 'center', color: col, size: 13, box: true, in: W }); };
      cart(x1, m1, C.blue, v1, '₁', 34); cart(x2, m2, C.red, v2, '₂', 78); if (spark > 0) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = 10 + (1 - spark) * 34, q = X(x1) + wd(m1) / 2; line(c, [[q + Math.cos(a) * r * 0.5, 135 + Math.sin(a) * r * 0.5], [q + Math.cos(a) * r, 135 + Math.sin(a) * r]], `rgba(239,138,23,${spark})`, 3); }
      const g = P.ctx, cx = P.W / 2, s = Math.min(14, (P.W / 2 - 20) / 26), p1 = m1 * v1, p2 = m2 * v2, tot = p1 + p2; tx(g, 'Імпульси p = m · v, кг·м/с', 12, 22, { size: 13, color: C.mute }); line(g, [[cx, 34], [cx, 160]], C.grid, 2);
      vec(g, cx, 52, cx + p1 * s, 52, C.blue, 7); vec(g, cx + p1 * s, 90, cx + tot * s, 90, C.red, 7); line(g, [[cx + p1 * s, 52], [cx + p1 * s, 90]], C.mute, 1, [3, 3]); line(g, [[cx + tot * s, 90], [cx + tot * s, 132]], C.mute, 1, [3, 3]); vec(g, cx, 132, cx + tot * s, 132, C.violet, 9); if (Math.abs(tot) < 0.02) disc(g, cx, 132, 5, C.violet);
      tx(g, `p₁ = ${neg(p1, 2)}`, 12, 57, { color: C.blue, box: true }); tx(g, `p₂ = ${neg(p2, 2)}`, 12, 95, { color: C.red, box: true }); tx(g, `p₁ + p₂ = ${neg(tot, 2)}`, 12, 137, { color: C.violet, box: true });
      api.state = { p1, p2, p: tot, v1, v2 }; live.set(`${cv('m₁v₁', C.blue)} + ${cv('m₂v₂', C.red)} = ${cv(neg(tot, 2), C.violet)} кг·м/с`); read.set([['До удару: p₁ + p₂', neg(m1 * u1 + m2 * u2, 2) + ' кг·м/с'], ['Зараз: p₁ + p₂', neg(tot, 2) + ' кг·м/с'], ['v₁ / v₂', `${neg(v1, 2)} / ${neg(v2, 2)} м/с`]]); });
    const free = () => !run && !hit;
    A.point({ at: () => [X(x1) + v1 * K(), 34], on: free, color: C.blue, shape: 'h', step: () => K() / 2, move: p => { u1 = v1 = clamp(snap((p.x - X(x1)) / K(), 0.5), -5, 5); s1.set(u1); } });
    A.point({ at: () => [X(x2) + v2 * K(), 78], on: free, color: C.red, shape: 'h', step: () => K() / 2, move: p => { u2 = v2 = clamp(snap((p.x - X(x2)) / K(), 0.5), -5, 5); s2.set(u2); } });
    H.buttons(panel, [['▶ Пуск', () => { if (hit && !run) reset(); run = true; }, 'brand'], ['⏮ Спочатку', reset]]);
    H.seg(panel, { label: 'Удар', options: [['1', 'пружний'], ['0', 'непружний (зчепляться)']], value: '1' }, v => { el = v === '1'; reset(); });
    H.slider(panel, { label: 'Маса візка 1', min: 0.5, max: 5, step: 0.5, value: m1, unit: 'кг' }, v => { m1 = v; reset(); }); const s1 = H.slider(panel, { label: 'Швидкість візка 1', min: -5, max: 5, step: 0.5, value: u1, unit: 'м/с' }, v => { u1 = v; reset(); });
    H.slider(panel, { label: 'Маса візка 2', min: 0.5, max: 5, step: 0.5, value: m2, unit: 'кг' }, v => { m2 = v; reset(); }); const s2 = H.slider(panel, { label: 'Швидкість візка 2', min: -5, max: 5, step: 0.5, value: u2, unit: 'м/с' }, v => { u2 = v; reset(); });
    const live = H.live(panel), read = H.readout(panel, 'Закон збереження імпульсу'); H.note(panel, 'У замкненій системі сума імпульсів тіл <b>не змінюється</b>: m₁v₁ + m₂v₂ = m₁v₁′ + m₂v₂′.');
    B.hint('Тягни кінці стрілок, щоб задати швидкості, і натисни «Пуск». Фіолетова стрілка внизу під час удару не зміниться.');
    B.loop(dt => { if (spark > 0) { spark = Math.max(0, spark - dt * 2.5); if (!run) B.paint(); } if (!run) return; x1 += v1 * dt; x2 += v2 * dt; const d = (wm(m1) + wm(m2)) / 2;
      if (!hit && x2 - x1 <= d && v1 > v2) { hit = true; spark = 1; const s = m1 + m2; if (el) { const a = ((m1 - m2) * v1 + 2 * m2 * v2) / s; v2 = ((m2 - m1) * v2 + 2 * m1 * v1) / s; v1 = a; } else v1 = v2 = (m1 * v1 + m2 * v2) / s; }
      if (hit && !el) x2 = x1 + d; if ((x1 < -1 || x1 > L + 1) && (x2 < -1 || x2 > L + 1) || (Math.abs(v1) < 0.01 && Math.abs(v2) < 0.01)) run = false; B.paint(); });
    reset(); return B.end();
  });

  /* =============== 6. Закон Гука =============== */
  reg('spring', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(340, 430, { grow: 340 }), Q = B.view(300, 300, { fluid: true, basis: 280 });
    let k = 40, m = 0.2, pts = [], x = 0, v = 0, hold = false, ax; const S = 800, L0 = 90, top = 34, px = 110, lim = 0.3;
    const x0 = () => m * G / k; x = x0();
    B.draw(() => { const c = A.ctx, F = k * x, y = top + L0 + x * S, h = 24 + m * 22; block(c, 40, 16, 150, 18, '#7C5A3A', 4); H.coil(c, px, top, L0 + x * S, 9, 17, C.sky, 5); line(c, [[px, y + h - 2], [px, y + h + 12]], C.steel, 4); block(c, px - 26, y, 52, h, C.steel, 6); tx(c, fmt(m * 1000, 0) + ' г', px, y + h / 2 + 5, { align: 'center', color: '#fff', size: 13, max: 46 });
      block(c, 232, top + L0 - 10, 44, 0.32 * S + 20, '#F3CF86', 4); for (let i = 0; i <= 32; i++) { const q = top + L0 + i * S / 100; line(c, [[232, q], [232 + (i % 5 ? 9 : 17), q]], C.ink, i % 5 ? 1 : 1.8); if (i % 5 === 0) tx(c, i, 271, q + 4, { size: 11, align: 'right' }); } tx(c, 'см', 254, top + L0 - 16, { size: 12, align: 'center', color: C.mute });
      line(c, [[px + 20, top + L0], [230, top + L0]], C.mute, 1.5, [4, 4]); line(c, [[px + 28, y], [230, y]], C.red, 1.8, [5, 4]);
      const s = Math.min(26, 70 / Math.max(F, m * G, 0.1)); vec(c, 60, y + 6, 60, y + 6 + m * G * s, C.red, 4); vec(c, 60, y - 2, 60, y - 2 - F * s, C.green, 4); if (m) tx(c, 'mg', 50, y + 16, { align: 'right', color: C.red, size: 13 }); if (F * s > 12) tx(c, 'Fпр', 50, y - 8, { align: 'right', color: C.green, size: 13 });
      const g = Q.ctx, ym = Math.min(20, Math.max(2, Math.ceil(k * lim / 2) * 2)); ax = axes(g, { x: 40, y: 24, w: Q.W - 58, h: Q.H - 66, xmax: 30, ymax: ym, gx: 5, xl: 'x, см', yl: 'F, Н' }); if (show.get()) ax.fn(q => k * q / 100, 'rgba(18,150,90,.45)', 3); pts.forEach(p => ax.dot(p[0], p[1], C.brand, 5)); ax.drop(x * 100, F, C.green); ax.dot(x * 100, F, C.green, 7);
      const st = { F: m * G, x: x0(), k }; api.state = st; live.set(`k = ${fr('F', 'x')} = ${fr(fmt(F, 2) + ' Н', fmt(x, 3) + ' м')}${show.get() ? ' = ' + cv(fmt(k, 0) + ' Н/м', C.green) : ''}`);
      read.set([['Сила пружності F', fmt(F, 2) + ' Н'], ['Видовження x', fmt(x * 100, 1) + ' см = ' + fmt(x, 3) + ' м'], ['Жорсткість k = F / x', show.get() ? fmt(k, 0) + ' Н/м' : '?']]); });
    A.point({ at: () => [px, top + L0 + x * S + 36 + m * 22], color: C.red, shape: 'v', step: 16, start: () => { hold = true; v = 0; }, move: p => { x = clamp((p.y - top - L0 - 36 - m * 22) / S, 0, lim); }, end: () => { hold = false; } });
    const cap = () => { const mx = Math.min(2, Math.floor(k * lim / G * 10) / 10); sm.input.max = mx; if (m > mx) { m = mx; } sm.set(m); };
    const sm = H.slider(panel, { label: 'Маса тягарців', min: 0, max: 1.2, step: 0.1, value: m, unit: 'кг' }, q => { m = q; });
    H.select(panel, { label: 'Пружина', options: [['20', 'м’яка'], ['40', 'середня'], ['100', 'жорстка'], ['200', 'дуже жорстка']], value: '40' }, q => { k = +q; pts = []; cap(); });
    H.buttons(panel, [['📍 Записати точку на графік', () => { x = x0(); v = 0; pts.push([x * 100, k * x]); B.paint(); }, 'brand'], ['🧹 Очистити графік', () => { pts = []; B.paint(); }]]);
    const show = H.check(panel, { label: 'Показати жорсткість пружини', value: false }, () => B.paint()), live = H.live(panel), read = H.readout(panel, 'Динамометр');
    H.note(panel, 'Закон Гука: <b>F = k · x</b>. Тягарець зупиняється там, де сила пружності зрівноважує силу тяжіння: kx = mg. Довше за 30 см пружину не розтягуємо, щоб не зіпсувати.');
    B.hint('Потягни тягарець униз і відпусти: він коливатиметься, доки сили не зрівняються.');
    B.loop(dt => { if (hold) return; const M = m + 0.05; if (Math.abs(x - x0()) < 2e-4 && Math.abs(v) < 2e-3) { if (x !== x0()) { x = x0(); v = 0; B.paint(); } return; } for (let i = 0; i < 6; i++) { const h = dt / 6; v += (-(k / M) * (x - x0()) - 2.2 * v) * h; x += v * h; } if (x < 0) { x = 0; v = Math.abs(v) * 0.3; } B.paint(); });
    cap(); return B.end();
  });

  /* =============== 7. Тиск рідини =============== */
  const LIQ = [['вода', 1000, '56,148,255'], ['гас', 800, '236,196,84'], ['олія', 900, '226,178,42'], ['морська вода', 1030, '24,120,190'], ['ртуть', 13600, '150,156,172'], ['спирт', 800, '170,190,235']];
  reg('pressure', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(460, 420, { bg: '#F1F6FF' }), Q = B.view(300, 290, { fluid: true, basis: 270 });
    let li = 0, h = 2, sx = 150, atm = false, shape = 'box', t = 0, ax; const y0 = 70, S = 62, Yd = d => y0 + d * S;
    const half = d => shape === 'box' ? 110 : shape === 'cone' ? 125 - d * 19 : 45 + 80 * Math.pow(d / 5, 1.6), CX = 160;
    B.draw(() => { const c = A.ctx, [n, rho, rgb] = LIQ[li], pts = [], L2 = []; for (let i = 0; i <= 30; i++) { const d = i / 6; pts.push([CX + half(d), Yd(d)]); L2.unshift([CX - half(d), Yd(d)]); } const all = pts.concat(L2);
      const g = c.createLinearGradient(0, y0, 0, Yd(5)); g.addColorStop(0, `rgba(${rgb},.35)`); g.addColorStop(1, `rgba(${rgb},.9)`); poly(c, all, g); line(c, [[CX - half(0), y0 - 24], ...L2.slice().reverse(), ...pts.slice().reverse(), [CX + half(0), y0 - 24]], '#5C6488', 4);
      if (li === 0 || li === 3) for (let i = 0; i < 3; i++) { const fx = CX + Math.sin(t * 0.5 + i * 2) * 60, fy = Yd(1.2 + i * 1.3), d = Math.cos(t * 0.5 + i * 2) > 0 ? 1 : -1, col = ['#FF9F45', '#FFD34D', '#FF7A8A'][i], w = half(1.2 + i * 1.3); if (Math.abs(fx - CX) < w - 18) { c.save(); c.translate(fx, fy); c.scale(d, 1); c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 11, 6, 0, 0, 7); c.fill(); poly(c, [[-9, 0], [-17, -6], [-17, 6]], col); disc(c, 6, -1.5, 1.4, C.ink); c.restore(); } }
      for (let d = 0; d <= 5; d++) { line(c, [[30, Yd(d)], [38, Yd(d)]], C.ink, 1.5); tx(c, d + ' м', 26, Yd(d) + 4, { align: 'right', size: 12, color: C.mute }); }
      const y = Yd(h), p0 = rho * G * h, p = p0 + (atm ? 101300 : 0), al = 10 + Math.min(34, Math.sqrt(p0 / 1000) * 3.2); if (h > 0) for (let i = 0; i < 8; i++) { const a = i * TAU / 8; vec(c, sx + Math.cos(a) * (15 + al), y + Math.sin(a) * (15 + al), sx + Math.cos(a) * 14, y + Math.sin(a) * 14, C.red, 2.6); }
      line(c, [[sx, y], [sx, 30], [380, 30], [380, 100]], '#3B3568', 3); ball(c, sx, y, 11, '#4A4486');
      disc(c, 380, 160, 62, '#fff', C.ink, 4); const pm = atm ? 8e5 : 7e5, top2 = p > 7e5 ? 8e5 : p > 5.5e4 * 1.6 ? 8e5 : 5e4, an = q => Math.PI * 0.75 + q * Math.PI * 1.5; for (let i = 0; i <= 5; i++) { const a = an(i / 5); line(c, [[380 + Math.cos(a) * 44, 160 + Math.sin(a) * 44], [380 + Math.cos(a) * 52, 160 + Math.sin(a) * 52]], C.ink, 2); tx(c, fmt(top2 / 5000 * i, 0), 380 + Math.cos(a) * 32, 164 + Math.sin(a) * 32, { size: 12, align: 'center', color: C.mute }); }
      const a = an(Math.min(1, p / top2)); vec(c, 380, 160, 380 + Math.cos(a) * 22, 160 + Math.sin(a) * 22, C.red, 3); disc(c, 380, 160, 5, C.ink); tx(c, fmt(p / 1000, 1) + ' кПа', 380, 246, { align: 'center', size: 18, max: 130 }); tx(c, 'манометр', 380, 266, { align: 'center', size: 12, color: C.mute });
      const q = Q.ctx, ym = Math.max(5 * rho * G, 60000) / 1000 * 1.05 + (atm ? 101.3 : 0); ax = axes(q, { x: 48, y: 24, w: Q.W - 66, h: Q.H - 66, xmax: 5, gx: 1, ymax: ym, xl: 'h, м', yl: 'p, кПа' }); if (rho !== 1000) ax.fn(d => 9.8 * d + (atm ? 101.3 : 0), 'rgba(56,148,255,.4)', 2, 0, 5, [5, 4]); ax.fn(d => rho * G * d / 1000 + (atm ? 101.3 : 0), C.brand, 3.5); ax.drop(h, p / 1000, C.brand);
      api.state = { p, pk: p / 1000, rho, h }; live.set(`p = ρgh = ${rho} · 9,8 · ${fmt(h, 1)} = ${cv(fmt(p0, 0) + ' Па', C.red)}`); read.set([['Рідина', `${n}, ρ = ${rho} кг/м³`], ['Глибина h', fmt(h, 1) + ' м'], ['Тиск p = ρgh', fmt(p0, 0) + ' Па'], ...(atm ? [['з атмосферним', fmt(p, 0) + ' Па']] : [])]); });
    const fix = () => { const w = Math.max(0, half(h) - 14); sx = clamp(sx, CX - w, CX + w); };
    A.point({ at: () => [sx, Yd(h)], color: '#4A4486', r: 11, step: 6.2, move: p => { h = clamp(snap((p.y - y0) / S, 0.1), 0, 5); sx = p.x; fix(); sh.set(h); } });
    Q.point({ at: () => ax ? [ax.X(h), ax.Y(LIQ[li][1] * G * h / 1000 + (atm ? 101.3 : 0))] : [0, 0], shape: 'h', step: () => ax.X(0.1) - ax.X(0), move: p => { h = clamp(snap(ax.iX(p.x), 0.1), 0, 5); fix(); sh.set(h); } });
    H.select(panel, { label: 'Рідина', options: LIQ.map((l, i) => [i, `${l[0]} (${l[1]} кг/м³)`]), value: 0 }, v => { li = +v; B.paint(); }); const sh = H.slider(panel, { label: 'Глибина датчика h', min: 0, max: 5, step: 0.1, value: h, unit: 'м' }, v => { h = v; fix(); B.paint(); });
    H.seg(panel, { label: 'Форма посудини', options: [['box', 'пряма'], ['cone', 'вузьке дно'], ['bell', 'широке дно']], value: shape }, v => { shape = v; fix(); B.paint(); });
    H.check(panel, { label: 'Враховувати атмосферний тиск (101,3 кПа)', value: false }, v => { atm = v; B.paint(); });
    const live = H.live(panel), read = H.readout(panel, 'Гідростатичний тиск'); H.note(panel, 'Тиск рідини залежить лише від її <b>густини</b> і <b>глибини</b>. Форма посудини значення не має, а на одній глибині рідина тисне однаково в усі боки (закон Паскаля).');
    B.hint('Веди датчик у рідині вгору, вниз і вбік. Порівняй покази манометра в посудинах різної форми.'); B.loop(dt => { t += dt; if (li === 0 || li === 3) B.paint(); }); return B.end();
  });

  /* =============== 8. Архімедова сила, плавання тіл =============== */
  reg('buoyancy', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(460, 430, { bg: '#EEF6FF' });
    let rb = 700, V = 400, li = 0, held = false, y = 90, v = 0, t = 0, grab = false; const X0 = 90, W = 250, SF = 170, BT = 400, cx = X0 + W / 2;
    const side = () => 38 + Math.cbrt(V) * 6, subAt = yy => clamp((yy + side() - surf()) / side(), 0, 1); let lvl = SF; const surf = () => lvl;
    const near = () => MATS.reduce((a, m) => Math.abs(m[1] - rb) < Math.abs(a[1] - rb) ? m : a, MATS[0]);
    B.draw(() => { const c = A.ctx, s = side(), rl = LIQ[li][1], sub = subAt(y), Fa = rl * G * V / 1e6 * sub, mg = rb * G * V / 1e6, frac = Math.min(1, rb / rl), P = held ? Math.max(0, mg - Fa) : 0, mt = near();
      block(c, cx - s / 2, y, s, s, mt[2], 6); tx(c, fmt(rb, 0), cx, y + s / 2 + 2, { align: 'center', color: rb > 5000 ? '#fff' : C.ink, size: 15, max: s - 8 }); tx(c, 'кг/м³', cx, y + s / 2 + 16, { align: 'center', color: rb > 5000 ? '#fff' : C.ink, size: 13, max: s - 8 });
      liquid(c, X0 + 1, lvl, W - 2, BT - lvl, LIQ[li][2], t, 2); glass(c, X0, 70, W, BT - 70);
      if (held) { line(c, [[cx, y], [cx, 48]], '#5C6488', 2); block(c, cx - 30, 6, 60, 44, '#FDE9B8', 6); tx(c, fmt(P, 2) + ' Н', cx, 34, { align: 'center', size: 15, max: 54 }); }
      const k = Math.min(16, 105 / Math.max(mg, rl * G * V / 1e6, 0.01)), my = y + s / 2; vec(c, cx + s / 2 + 16, my, cx + s / 2 + 16, my + mg * k, C.red, 5); vec(c, cx - s / 2 - 16, my, cx - s / 2 - 16, my - Fa * k, C.green, 5);
      tx(c, `mg = ${fmt(mg, 2)} Н`, 452, clamp(my + mg * k, 90, 420), { color: C.red, align: 'right', box: true }); tx(c, `Fₐ = ${fmt(Fa, 2)} Н`, 8, clamp(my - Fa * k, 84, 420), { color: C.green, box: true });
      const sk = rb > rl, msg = held ? 'тіло на динамометрі' : sk ? 'тоне: Fₐ < mg' : rb === rl ? 'плаває всередині' : 'спливає і плаває'; tx(c, msg, held ? 452 : 452, 30, { align: 'right', size: 16, color: sk && !held ? C.red : C.green, box: true });
      const Ff = rl * G * V / 1e6 * (held || sk ? 1 : frac); api.state = { Fa: Ff, mg, P: held ? Math.max(0, mg - rl * G * V / 1e6) : 0, frac, rl };
      live.set(`Fₐ = ρ<sub>р</sub>·g·V<sub>зан</sub> = ${rl} · 9,8 · ${fmt(V * sub / 1e6, 6)} = ${cv(fmt(Fa, 2) + ' Н', C.green)}`);
      read.set([['Густина тіла', rb + ' кг/м³'], ['Густина рідини', rl + ' кг/м³'], ['Архімедова сила Fₐ', fmt(Fa, 2) + ' Н'], ['Сила тяжіння mg', fmt(mg, 2) + ' Н'], held ? ['Показ динамометра P = mg − Fₐ', fmt(P, 2) + ' Н'] : ['Занурена частина', fmt(sub * 100, 0) + ' %']]); });
    A.point({ at: () => [cx, y + side() / 2], hit: 50, r: 44, shape: 'ghost', color: C.brand, step: 14, start: () => { grab = true; v = 0; }, move: p => { y = clamp(p.y - side() / 2, held ? 60 : 20, BT - 3 - side()); }, end: () => { grab = false; } });
    const sR = H.slider(panel, { label: 'Густина тіла', min: 200, max: 11300, step: 100, value: rb, unit: 'кг/м³' }, q => { rb = q; sel.set(''); }); const sel = H.select(panel, { label: 'Готове тіло', options: [['', 'своя густина'], ...MATS.filter(m => m[1] <= 11300 && m[0] !== 'вода').map(m => [m[1] + '|' + m[0], `${m[0]} (${m[1]})`])], value: '700|дуб' }, q => { if (q) { rb = +q.split('|')[0]; sR.set(rb); } });
    H.slider(panel, { label: 'Об’єм тіла', min: 100, max: 1000, step: 50, value: V, unit: 'см³' }, q => { V = q; y = Math.min(y, BT - 3 - side()); });
    H.select(panel, { label: 'Рідина', options: LIQ.map((l, i) => [i, `${l[0]} (${l[1]} кг/м³)`]), value: 0 }, q => { li = +q; });
    H.check(panel, { label: 'Тримати тіло на нитці динамометра (повністю занурене)', value: false }, q => { held = q; if (q) { y = SF + 30; v = 0; } });
    const live = H.live(panel), read = H.readout(panel, 'Сили'); H.note(panel, 'Тіло <b>тоне</b>, якщо ρтіла > ρрідини; <b>плаває</b>, якщо ρтіла < ρрідини. Архімедова сила дорівнює вазі витісненої рідини.');
    B.hint('Візьми тіло, занур його глибоко й відпусти: побачиш, як воно спливає або тоне. З динамометром веди тіло у воду поволі.');
    B.loop(dt => { t += dt; const rl = LIQ[li][1]; lvl = SF - subAt(y) * V / 1000 * 26; if (!held && !grab) for (let i = 0; i < 4; i++) { const h = dt / 4, sub = subAt(y), a = 620 * (rb - rl * sub) / (rb + 0.5 * rl * sub); v += (a - v * (0.3 + 2.6 * sub)) * h; y += v * h; if (y > BT - 3 - side()) { y = BT - 3 - side(); v = -v * 0.15; } } B.paint(); });
    return B.end();
  });

  /* ======================= ФІЗИКА 8 ======================= */
  /* =============== Теплообмін: калориметр =============== */
  const HEAT_M = [['вода', 4200, '56,148,255'], ['олія', 1700, '226,178,42'], ['алюміній', 920], ['залізо', 460], ['мідь', 400], ['свинець', 140], ['цегла', 880]];
  const hot = (T, a = 0, b = 100) => { const f = clamp((T - a) / (b - a), 0, 1), s = [[37, 99, 235], [139, 92, 246], [239, 138, 23], [220, 38, 38]], i = Math.min(2, Math.floor(f * 3)), q = f * 3 - i; return '#' + s[i].map((x, j) => Math.round(x + (s[i + 1][j] - x) * q).toString(16).padStart(2, '0')).join(''); };
  reg('heat', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(380, 400, { bg: '#FFF7EE' }), Q = B.view(320, 320, { fluid: true, basis: 290 });
    let i1 = 0, m1 = 0.2, t1 = 20, i2 = 2, m2 = 0.1, t2 = 100, T1, T2, time, run, hist, pos, w = 0, ax;
    const eq = () => { const a = HEAT_M[i1][1] * m1, b = HEAT_M[i2][1] * m2; return (a * t1 + b * t2) / (a + b); }, sz = () => 34 + m2 * 26, lv = () => 330 - 60 - m1 * 200;
    const reset = () => { T1 = t1; T2 = t2; time = 0; run = false; hist = [[0, t1, t2]]; pos = { x: 200, y: 60 }; B.paint(); };
    const thermo = (c, x, T, col, n) => { rrect(c, x - 8, 130, 16, 190, 8); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = C.steel; c.lineWidth = 1.5; c.stroke(); const h = clamp(T / 100, 0, 1) * 170; c.fillStyle = col; c.fillRect(x - 3.5, 316 - h, 7, h + 10); ball(c, x, 326, 11, col); for (let i = 0; i <= 10; i++) line(c, [[x + 8, 316 - i * 17], [x + (i % 5 ? 12 : 16), 316 - i * 17]], C.mute, 1); tx(c, fmt(T, 1) + '°', x, 120, { align: 'center', color: col, size: 14 }); tx(c, n, x, 356, { align: 'center', size: 12, color: C.mute }); };
    B.draw(() => { const c = A.ctx, s = sz(), col = hot(T2); block(c, 16, 130, 196, 216, '#C9CDDB', 14); rrect(c, 30, 122, 168, 212, 8); c.fillStyle = '#fff'; c.fill(); liquid(c, 32, lv(), 164, 330 - lv(), HEAT_M[i1][2], w, run ? 3 : 1); glass(c, 30, 122, 168, 210);
      if (T2 > 45) { c.save(); c.shadowColor = col; c.shadowBlur = (T2 - 40) / 2; disc(c, pos.x, pos.y, s / 2.4, col); c.restore(); } block(c, pos.x - s / 2, pos.y - s / 2, s, s, col, 8); if (!run && !time) tx(c, HEAT_M[i2][0] + ', ' + fmt(m2 * 1000, 0) + ' г', pos.x, pos.y - s / 2 - 9, { align: 'center', size: 13, in: 380 }); if (run) for (let i = 0; i < 5; i++) { const q = (w * 0.6 + i / 5) % 1; disc(c, pos.x - 20 + i * 10 + Math.sin(w * 4 + i) * 4, pos.y - s / 2 - q * 60, 2.5, 'rgba(255,255,255,.8)'); }
      tx(c, `${HEAT_M[i1][0]}, ${fmt(m1 * 1000, 0)} г` + (time ? ` + ${HEAT_M[i2][0]}` : ''), 114, 372, { align: 'center', size: 13, color: C.mute }); thermo(c, 266, T1, C.blue, 'рідина'); thermo(c, 332, T2, C.red, 'тіло');
      const g = Q.ctx, tm = Math.max(60, Math.ceil(time / 20) * 20); ax = axes(g, { x: 44, y: 24, w: Q.W - 62, h: Q.H - 66, xmax: tm, ymax: 100, gy: 20, xl: 't, с', yl: 'T, °C' }); if (show.get()) { ax.path([[0, eq()], [tm, eq()]], C.green, 2, [6, 4]); tx(g, fmt(eq(), 1) + ' °C', Q.W - 26, ax.Y(eq()) - 8, { align: 'right', color: C.green, size: 13, box: true }); } ax.path(hist.map(h => [h[0], h[1]]), C.blue, 3.5); ax.path(hist.map(h => [h[0], h[2]]), C.red, 3.5);
      const c1 = HEAT_M[i1][1], c2 = HEAT_M[i2][1], Q1 = c1 * m1 * (T1 - t1), Q2 = c2 * m2 * (t2 - T2); api.state = { teq: eq(), Q: c2 * m2 * (t2 - eq()), Q1, Q2 };
      live.set(`${cv('Q<sub>відд</sub>', C.red)} = c₂m₂Δt₂ = ${cv(fmt(Q2 / 1000, 2) + ' кДж', C.red)}<br>${cv('Q<sub>отр</sub>', C.blue)} = c₁m₁Δt₁ = ${cv(fmt(Q1 / 1000, 2) + ' кДж', C.blue)}`); read.set([['Q отримала рідина', fmt(Q1 / 1000, 2) + ' кДж'], ['Q віддало тіло', fmt(Q2 / 1000, 2) + ' кДж'], ['Температура рівноваги', show.get() ? fmt(eq(), 1) + ' °C' : '?']]); });
    const drop = () => { if (time > 0) return; run = true; pos = { x: 114, y: 150 }; };
    A.point({ at: () => [pos.x, pos.y], hit: 34, r: 26, shape: 'ghost', color: C.red, on: () => time === 0 && !run, step: 30, move: p => { pos = { x: clamp(p.x, 30, 350), y: clamp(p.y, 30, 300) }; }, end: () => { if (pos.x < 205 && pos.y > 100) drop(); } });
    Q.point({ at: () => ax ? [ax.X(0), ax.Y(t1)] : [0, 0], on: () => time === 0 && !run, color: C.blue, shape: 'v', step: () => ax.Y(0) - ax.Y(1), move: p => { t1 = clamp(Math.round(ax.iY(p.y)), 0, 50); s1.set(t1); reset(); } }); Q.point({ at: () => ax ? [ax.X(0), ax.Y(t2)] : [0, 0], on: () => time === 0 && !run, color: C.red, shape: 'v', step: () => ax.Y(0) - ax.Y(1), move: p => { t2 = clamp(Math.round(ax.iY(p.y)), 50, 100); s2.set(t2); reset(); } });
    const op = HEAT_M.map((m, i) => [String(i), `${m[0]} (${m[1]} Дж/(кг·°C))`]);
    H.buttons(panel, [['▶ Опустити тіло', drop, 'brand'], ['⏮ Спочатку', reset]]); H.select(panel, { label: 'Рідина в калориметрі', options: op.slice(0, 2), value: '0' }, v => { i1 = +v; reset(); }); H.slider(panel, { label: 'Маса рідини m₁', min: 0.05, max: 0.5, step: 0.05, value: m1, unit: 'кг' }, v => { m1 = v; reset(); }); const s1 = H.slider(panel, { label: 'Температура рідини t₁', min: 0, max: 50, step: 1, value: t1, unit: '°C' }, v => { t1 = v; reset(); });
    H.select(panel, { label: 'Нагріте тіло', options: op.slice(2), value: '2' }, v => { i2 = +v; reset(); }); H.slider(panel, { label: 'Маса тіла m₂', min: 0.05, max: 1, step: 0.05, value: m2, unit: 'кг' }, v => { m2 = v; reset(); }); const s2 = H.slider(panel, { label: 'Температура тіла t₂', min: 50, max: 100, step: 1, value: t2, unit: '°C' }, v => { t2 = v; reset(); });
    const show = H.check(panel, { label: 'Показати температуру рівноваги', value: false }, () => B.paint()), live = H.live(panel), read = H.readout(panel, 'Тепловий баланс'); H.note(panel, '<b>Q = c · m · Δt</b>. Без втрат тепла: <b>Q<sub>відд</sub> = Q<sub>отр</sub></b>.');
    B.hint('Перетягни розпечене тіло в калориметр. Точки на осі графіка змінюють початкові температури.');
    B.loop(dt => { if (!run) return; w += dt; const gy = 330 - sz() / 2 - 3; pos.y += (gy - pos.y) * Math.min(1, dt * 4); const e = eq(), f = Math.exp(-dt * 0.8); T1 = e + (T1 - e) * f; T2 = e + (T2 - e) * f; time += dt * 6; if (Math.abs(T2 - T1) < 0.05) { T1 = T2 = e; run = false; pos.y = gy; } hist.push([time, T1, T2]); B.paint(); });
    reset(); return B.end();
  });

  /* =============== Плавлення та кипіння =============== */
  reg('phase', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(320, 380, { bg: '#F3F7FF' }), Q = B.view(400, 340, { fluid: true, basis: 320 });
    const ci = 2100, lam = 332000, cw = 4200, L = 2300000; let m = 0.5, P = 1000, t0 = -20, q = 0, run = false, speed = 1, w = 0, ax;
    const sg = () => { const a = ci * m * -t0, b = a + lam * m, c = b + cw * m * 100; return [a, b, c, c + L * m]; };
    const at = x => { const [a, b, c, d] = sg(); if (x < a) return { T: t0 + x / (ci * m), ph: 'нагрівання льоду', ice: 1, w: 0, v: 0, n: 0 }; if (x < b) { const f = (x - a) / (lam * m); return { T: 0, ph: 'плавлення льоду', ice: 1 - f, w: f, v: 0, n: 1 }; } if (x < c) return { T: (x - b) / (cw * m), ph: 'нагрівання води', ice: 0, w: 1, v: 0, n: 2 }; if (x < d) { const f = (x - c) / (L * m); return { T: 100, ph: 'кипіння', ice: 0, w: 1 - f, v: f, n: 3 }; } return { T: 100, ph: 'уся вода випарувалась', ice: 0, w: 0, v: 1, n: 4 }; };
    const reset = () => { q = 0; run = false; B.paint(); }, mn = x => x / P / 60, COL = [C.sky, C.blue, C.orange, C.red, C.red];
    B.draw(() => { const c = A.ctx, s = at(q), [a, b, cc, d] = sg(), X0 = 60, W = 200, BY = 280, full = 40 + m * 55, lw = full * s.w, col = COL[s.n];
      const flame = P / 1000; if (run) for (let i = 0; i < 7; i++) { const x = 88 + i * 24, h = 14 + flame * 13 + Math.sin(w * 13 + i * 2) * 4; c.fillStyle = 'rgba(255,140,30,.85)'; c.beginPath(); c.moveTo(x - 9, 338); c.quadraticCurveTo(x - 8, 338 - h * 0.6, x, 338 - h); c.quadraticCurveTo(x + 8, 338 - h * 0.6, x + 9, 338); c.fill(); c.fillStyle = 'rgba(70,130,255,.9)'; c.beginPath(); c.ellipse(x, 334, 5, h * 0.28, 0, 0, 7); c.fill(); } block(c, 72, 338, 176, 16, '#4A4A62', 5); c.fillStyle = '#6A6A80'; c.fillRect(50, 286, 220, 5); [54, 262].forEach(x => c.fillRect(x, 286, 5, 80));
      if (lw > 0.5) liquid(c, X0 + 1, BY - lw, W - 2, lw, '56,148,255', w, s.n === 3 && run ? 4 : 1); const cb = Math.ceil(s.ice * 8), sz = 40 * Math.sqrt(0.4 + 0.6 * (cb ? s.ice * 8 / cb : 0)) * (0.7 + m * 0.18); for (let i = 0; i < cb; i++) { const x = X0 + 10 + (i % 4) * 47, y = Math.min(BY - sz - 2, BY - lw - sz * 0.35) - (s.w < 0.05 ? Math.floor(i / 4) * (sz + 2) : Math.floor(i / 4) * sz * 0.5); c.save(); c.globalAlpha = 0.88; block(c, x, y, sz, sz, '#BFE6FA', 7); c.restore(); }
      if (s.n === 3) for (let i = 0; i < 16; i++) { const f = (w * (0.8 + i % 3 * 0.3) + i * 0.37) % 1; if (run) disc(c, X0 + 14 + (i * 53) % 172, BY - f * lw, 2 + f * 5, 'rgba(255,255,255,.75)', 'rgba(255,255,255,.9)', 1); }
      if (s.n >= 2 && s.T > 60) for (let i = 0; i < 7; i++) { const f = (w * 0.35 + i / 7) % 1, o = (s.T - 60) / 40 * (1 - f) * 0.45; disc(c, X0 + 24 + (i * 61) % 156 + Math.sin(w * 2 + i) * 9, 130 - f * 100, 10 + f * 16, `rgba(150,160,190,${run || s.n === 3 ? o : o * 0.4})`); } glass(c, X0, 118, W, BY - 118);
      tx(c, neg(s.T, 1) + ' °C', 160, 38, { align: 'center', size: 26, color: hot(s.T, -20, 100) }); tx(c, s.ph, 160, 62, { align: 'center', size: 15, color: col });
      const g = Q.ctx, tm = mn(d) * 1.04; ax = axes(g, { x: 44, y: 24, w: Q.W - 62, h: Q.H - 66, xmax: tm, ymin: -40, ymax: 120, gy: 20, xl: 'час, хв', yl: 't, °C' }); const kn = [[0, t0], [mn(a), 0], [mn(b), 0], [mn(cc), 100], [mn(d), 100]]; ax.path(kn, 'rgba(91,75,245,.22)', 5); kn.slice(1).forEach((p, i) => { if (mn(q) > kn[i][0]) { const e = Math.min(mn(q), p[0]), f = (e - kn[i][0]) / (p[0] - kn[i][0]); ax.path([kn[i], [e, kn[i][1] + (p[1] - kn[i][1]) * f]], COL[i], 5); } });
      if (ax.X(mn(d)) - ax.X(mn(cc)) > 120) tx(g, 'кипіння: t не змінюється', (ax.X(mn(cc)) + ax.X(mn(d))) / 2, ax.Y(100) - 12, { align: 'center', size: 12, color: C.red, max: ax.X(mn(d)) - ax.X(mn(cc)) });
      api.state = { Qmelt: lam * m, tMelt: mn(b - a), Q: q, T: s.T }; live.set([`Q = cm|Δt| (лід)`, `Q = λm = 332 · ${fmt(m, 1)} = ${cv(fmt(lam * m / 1000, 1) + ' кДж', C.blue)}`, `Q = cmΔt (вода)`, `Q = rm = 2300 · ${fmt(m, 1)} = ${cv(fmt(L * m / 1000, 0) + ' кДж', C.red)}`, 'Лишилася сама пара'][s.n]);
      read.set([['Стадія', s.ph], ['Час нагрівання', fmt(mn(q), 1) + ' хв'], ['Передано теплоти Q', fmt(q / 1000, 1) + ' кДж'], ['Плавлення триває', fmt(mn(b - a), 1) + ' хв'], ['Кипіння триває', fmt(mn(d - cc), 1) + ' хв']]); });
    Q.point({ at: () => ax ? [ax.X(mn(q)), ax.Y(at(q).T)] : [0, 0], color: C.red, shape: 'h', step: 6, start: () => { run = false; }, move: p => { q = clamp(ax.iX(p.x) * 60 * P, 0, sg()[3]); } });
    H.buttons(panel, [['🔥 Нагрівати / пауза', () => { run = !run; }, 'brand'], ['⏮ Спочатку', reset]]); H.seg(panel, { label: 'Прискорення часу', options: [['1', '×1'], ['3', '×3'], ['10', '×10']], value: '1' }, v => { speed = +v; });
    H.slider(panel, { label: 'Маса льоду m', min: 0.1, max: 2, step: 0.1, value: m, unit: 'кг' }, v => { m = v; reset(); }); H.slider(panel, { label: 'Початкова температура', min: -40, max: -5, step: 5, value: t0, unit: '°C', fmt: v => neg(v, 0) }, v => { t0 = v; reset(); }); H.slider(panel, { label: 'Потужність нагрівника P', min: 500, max: 3000, step: 250, value: P, unit: 'Вт' }, v => { P = v; B.paint(); });
    const live = H.live(panel), read = H.readout(panel, 'Покази'); H.note(panel, 'Лід: c = 2100 Дж/(кг·°C), λ = 332 кДж/кг. Вода: c = 4200 Дж/(кг·°C), r = 2,3 МДж/кг. Під час плавлення й кипіння енергія йде на зміну агрегатного стану, тому температура <b>стоїть на місці</b>.');
    B.hint('Веди червону точку вздовж графіка вперед і назад: лід тане, вода кипить, пара конденсується.');
    B.loop(dt => { w += dt; if (run) { const d = sg()[3]; q = Math.min(d, q + P * dt * 40 * speed); if (q >= d) run = false; } if (run || at(q).n === 3) B.paint(); }); return B.end();
  });

  /* =============== Закон Кулона =============== */
  reg('coulomb', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(620, 300, { fluid: true }), Q = B.view(620, 230, { fluid: true });
    const K = 9e9; let q1 = 2, q2 = -3, x1 = 0.2, r = 0.3, field = true, ax; const X = v => 24 + v * (A.W - 48), Yc = 140, x2 = () => x1 + r, F = (d = r) => K * Math.abs(q1 * q2) * 1e-12 / (d * d);
    B.draw(() => { const c = A.ctx, a = X(x1), b = X(x2()), att = q1 * q2 < 0, f = F();
      if (field) { const st = A.W < 420 ? 26 : 32; for (let x = st / 2; x < A.W; x += st) for (let y = 14; y < 262; y += st) { let ex = 0, ey = 0; [[a, q1], [b, q2]].forEach(([p, q]) => { const dx = x - p, dy = y - Yc, d2 = dx * dx + dy * dy + 40; ex += q * dx / (d2 * Math.sqrt(d2)); ey += q * dy / (d2 * Math.sqrt(d2)); }); const E = Math.hypot(ex, ey); if (E < 1e-9) continue; const al = clamp(E * 9000, 0.12, 0.85), l = st * 0.36; vec(c, x - ex / E * l, y - ey / E * l, x + ex / E * l, y + ey / E * l, `rgba(91,75,245,${al})`, 1.6); } }
      if (q1 && q2) { const l = Math.min(clamp(16 + 26 * Math.log10(1 + f * 20), 16, 90), att ? Math.max(6, (b - a) / 2 - 26) : 90), d = att ? 1 : -1; vec(c, a, Yc, a + d * (22 + l), Yc, C.green, 6); vec(c, b, Yc, b - d * (22 + l), Yc, C.green, 6); }
      [[a, q1], [b, q2]].forEach(([p, q], i) => { const col = q > 0 ? C.red : q < 0 ? C.blue : '#9A9EB5'; ball(c, p, Yc, 20, col); tx(c, q > 0 ? '+' : q < 0 ? '−' : '0', p, Yc + 8, { align: 'center', size: 24, color: '#fff' }); tx(c, `q${i ? '₂' : '₁'} = ${neg(q, 1)} мкКл`, p, i ? Yc + 46 : Yc - 32, { align: 'center', size: 13, color: col, box: true, in: A.W }); });
      line(c, [[a, 236], [b, 236]], C.ink, 2); [a, b].forEach(p => { line(c, [[p, 228], [p, 244]], C.ink, 2); line(c, [[p, Yc + 24], [p, 228]], C.mute, 1, [3, 4]); }); tx(c, `r = ${fmt(r * 100, 0)} см`, (a + b) / 2, 226, { align: 'center', box: true }); for (let i = 0; i <= 10; i++) { line(c, [[X(i / 10), 268], [X(i / 10), 275]], C.mute, 1.2); if (A.W > 420 || i % 2 === 0) tx(c, i * 10 + (i === 10 ? ' см' : ''), X(i / 10), 290, { align: 'center', size: 11, color: C.mute, in: A.W }); }
      const g = Q.ctx, ym = Math.max(0.05, F(0.12) || 0.05); ax = axes(g, { x: 50, y: 24, w: Q.W - 70, h: Q.H - 66, xmax: 80, gx: 10, ymax: ym, xl: 'r, см', yl: 'F, Н' }); ax.fn(d => F(d / 100), C.green, 3.5, 8, 80); ax.drop(r * 100, Math.min(f, ym), C.green); if (r * 2 <= 0.8 && q1 && q2) { ax.dot(r * 200, F(r * 2), C.orange, 5); tx(g, `2r → F : 4 = ${fmt(F(r * 2), 3)} Н`, ax.X(r * 200) + 8, ax.Y(F(r * 2)) - 10, { size: 12, color: '#A85B00', box: true, in: Q.W }); }
      api.state = { F: f, r }; const ft = f >= 0.01 ? fmt(f, 2) : fmt(f, 4); live.set(`F = k${fr('|q₁|·|q₂|', 'r²')} = 9·10⁹ · ${fr(`${fmt(Math.abs(q1), 1)}·${fmt(Math.abs(q2), 1)}·10⁻¹²`, fmt(r, 2) + '²')} = ${cv(ft + ' Н', C.green)}`); read.set([['Відстань r', fmt(r, 2) + ' м'], ['Сила взаємодії F', ft + ' Н'], ['Характер', !q1 || !q2 ? 'немає взаємодії' : att ? 'притягання' : 'відштовхування']]); });
    const stp = () => (A.W - 48) * 0.05;
    A.point({ at: () => [X(x1), Yc], hit: 30, shape: 'ghost', r: 22, color: C.ink, step: stp, move: p => { const e = x2(), n = clamp(snap((p.x - 24) / (A.W - 48), 0.05), 0, 0.9); r = clamp(snap(e - n, 0.05), 0.1, 0.8); x1 = snap(e - r, 0.05); rs.set(r); } }); A.point({ at: () => [X(x2()), Yc], hit: 30, shape: 'ghost', r: 22, color: C.ink, step: stp, move: p => { r = clamp(snap((p.x - 24) / (A.W - 48) - x1, 0.05), 0.1, Math.min(0.8, snap(1 - x1, 0.05))); rs.set(r); } });
    Q.point({ at: () => ax ? [ax.X(r * 100), ax.Y(Math.min(F(), Math.max(0.05, F(0.12) || 0.05)))] : [0, 0], color: C.green, shape: 'h', step: () => ax.X(5) - ax.X(0), move: p => { r = clamp(snap(ax.iX(p.x) / 100, 0.05), 0.1, 0.8); if (x1 + r > 1) x1 = snap(1 - r, 0.05); rs.set(r); } });
    H.slider(panel, { label: 'Заряд q₁', min: -5, max: 5, step: 0.5, value: q1, unit: 'мкКл', fmt: v => neg(v, 1) }, v => { q1 = v; B.paint(); }); H.slider(panel, { label: 'Заряд q₂', min: -5, max: 5, step: 0.5, value: q2, unit: 'мкКл', fmt: v => neg(v, 1) }, v => { q2 = v; B.paint(); }); const rs = H.slider(panel, { label: 'Відстань r', min: 0.1, max: 0.8, step: 0.05, value: r, unit: 'м' }, v => { r = v; if (x1 + r > 1) x1 = snap(1 - r, 0.05); B.paint(); });
    H.check(panel, { label: 'Показати поле навколо зарядів', value: field }, v => { field = v; B.paint(); }); const live = H.live(panel), read = H.readout(panel, 'Взаємодія'); H.note(panel, 'k = 9·10⁹ Н·м²/Кл². 1 мкКл = 10⁻⁶ Кл. Однойменні заряди відштовхуються, різнойменні — притягуються.');
    B.hint('Тягни заряди ближче й далі. Стрілочки поля повертаються за ними, а сила росте за графіком.'); return B.end();
  });

  /* =============== Електричне коло =============== */
  reg('circuit', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(460, 380), Q = B.view(300, 260, { fluid: true, basis: 280 });
    let U = 6, R1 = 4, R2 = 6, mode = cfg && cfg.mode || 'series', ph = 0, ax; const L = 60, R = 410, T = 80, D = 330;
    const calc = () => { if (mode === 'one') { const I = U / R1; return { R: R1, I, I1: I, I2: 0, U1: U, U2: 0 }; } if (mode === 'series') { const q = R1 + R2, I = U / q; return { R: q, I, I1: I, I2: I, U1: I * R1, U2: I * R2 }; } const q = R1 * R2 / (R1 + R2); return { R: q, I: U / q, I1: U / R1, I2: U / R2, U1: U, U2: U }; };
    const wire = (c, p) => { line(c, p, '#3B3568', 6); line(c, p, '#7A73B8', 2.5); };
    const flow = (c, pts, I) => { let len = 0; const sg = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); sg.push(l); len += l; } const n = Math.floor(len / 24); for (let k = 0; k < n; k++) { let d = ((k * len / n + ph * Math.min(I, 4) * 26) % len + len) % len, i = 0; while (i < sg.length - 1 && d > sg[i]) { d -= sg[i]; i++; } const f = d / sg[i]; disc(c, pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, 3.6, '#FFC23D', '#8A5A00', 0.8); } };
    /* резистор-лампа: світіння за потужністю */
    const lamp = (c, x, y, r, P, n) => { const g = clamp(P / 14, 0, 1); if (g > 0.01) { const q = c.createRadialGradient(x, y, 6, x, y, 30 + g * 42); q.addColorStop(0, `rgba(255,196,40,${0.25 + g * 0.65})`); q.addColorStop(1, 'rgba(255,196,40,0)'); disc(c, x, y, 30 + g * 42, q); } disc(c, x, y, 22, `rgb(255,${Math.round(252 - g * 30)},${Math.round(238 - g * 150)})`, C.ink, 2.5); const p = []; for (let i = 0; i <= 12; i++) p.push([x - 12 + i * 2, y + (i % 2 ? -5 : 5)]); line(c, p, g > 0.05 ? '#E25A00' : C.steel, 2); tx(c, `R${n} = ${r} Ом`, x, y - 30, { align: 'center', size: 13, box: true }); };
    const meter = (c, x, y, l, s, col) => { disc(c, x, y, 21, '#fff', col, 3); tx(c, l, x, y + 7, { align: 'center', size: 19, color: col }); tx(c, s, x, y + 40, { align: 'center', size: 14, color: col, box: true }); };
    B.draw(() => { const c = A.ctx, k = calc();
      if (mode === 'parallel') { const m1 = [[L, 200], [L, T], [R, T], [R, D], [L, D], [L, 200]], b = [[130, T], [130, 190], [320, 190], [320, T]]; wire(c, m1); wire(c, b); flow(c, m1, k.I1); flow(c, b, k.I2); disc(c, 130, T, 5, '#3B3568'); disc(c, 320, T, 5, '#3B3568'); lamp(c, 225, T, R1, k.U1 * k.I1, '₁'); lamp(c, 225, 190, R2, k.U2 * k.I2, '₂'); tx(c, `I₁ = ${fmt(k.I1, 2)} А`, 262, T + 26, { size: 12, color: C.mute, box: true }); tx(c, `I₂ = ${fmt(k.I2, 2)} А`, 262, 216, { size: 12, color: C.mute, box: true }); line(c, [[130, 190], [130, 258], [204, 258]], C.green, 2); line(c, [[246, 258], [320, 258], [320, 190]], C.green, 2); meter(c, 225, 258, 'V', fmt(k.U1, 2) + ' В', C.green); }
      else { const lp = [[L, 200], [L, T], [R, T], [R, D], [L, D], [L, 200]]; wire(c, lp); flow(c, lp, k.I); const xs = mode === 'one' ? [[235, R1, k.U1, '₁']] : [[160, R1, k.U1, '₁'], [312, R2, k.U2, '₂']]; xs.forEach(([x, r, u, n]) => { line(c, [[x - 44, T], [x - 44, 168], [x - 21, 168]], C.green, 2); line(c, [[x + 44, T], [x + 44, 168], [x + 21, 168]], C.green, 2); lamp(c, x, T, r, u * k.I, n); meter(c, x, 168, 'V', fmt(u, 2) + ' В', C.green); }); }
      meter(c, R, 214, 'A', '', C.red); tx(c, fmt(k.I, 2) + ' А', R, 256, { align: 'center', size: 16, color: C.red, box: true });
      /* батарея */ c.fillStyle = '#fff'; c.fillRect(L - 26, 176, 52, 52); block(c, L - 17, 172, 34, 60, '#2F9E6E', 6); block(c, L - 7, 164, 14, 9, '#C9CDDB', 2); c.fillStyle = '#1B1640'; c.fillRect(L - 17, 212, 34, 20); tx(c, '+', L, 192, { align: 'center', color: '#fff', size: 18 }); tx(c, '−', L, 228, { align: 'center', color: '#fff', size: 18 }); tx(c, fmt(U, 1) + ' В', L + 26, 206, { size: 16, box: true });
      /* реостати */ line(c, [[96, 358], [226, 358]], '#CFC8F0', 6); line(c, [[96, 358], [96 + (R1 - 1) / 19 * 130, 358]], C.orange, 6); if (mode !== 'one') { line(c, [[286, 358], [416, 358]], '#CFC8F0', 6); line(c, [[286, 358], [286 + (R2 - 1) / 19 * 130, 358]], C.violet, 6); tx(c, 'R₂', 262, 363, { size: 14, color: C.violet }); } tx(c, 'R₁', 72, 363, { size: 14, color: '#A85B00' });
      const g = Q.ctx; ax = axes(g, { x: 42, y: 24, w: Q.W - 60, h: Q.H - 66, xmax: 12, gx: 2, ymax: Math.max(1, Math.ceil(12 / k.R)), xl: 'U, В', yl: 'I, А' }); ax.fn(u => u / k.R, C.red, 3.5); ax.drop(U, k.I, C.red);
      api.state = k; live.set(`I = ${fr('U', 'R')} = ${fr(fmt(U, 1) + ' В', fmt(k.R, 2) + ' Ом')} = ${cv(fmt(k.I, 2) + ' А', C.red)}`); read.set([['Загальний опір R', fmt(k.R, 2) + ' Ом'], ['Сила струму I (амперметр)', fmt(k.I, 2) + ' А'], ['I₁ / I₂', `${fmt(k.I1, 2)} / ${fmt(k.I2, 2)} А`], ['U₁ / U₂', `${fmt(k.U1, 2)} / ${fmt(k.U2, 2)} В`]]); });
    A.point({ at: () => [96 + (R1 - 1) / 19 * 130, 358], color: C.orange, shape: 'h', step: 7, move: p => { R1 = clamp(Math.round((p.x - 96) / 130 * 19) + 1, 1, 20); s1.set(R1); } }); A.point({ at: () => [286 + (R2 - 1) / 19 * 130, 358], on: () => mode !== 'one', color: C.violet, shape: 'h', step: 7, move: p => { R2 = clamp(Math.round((p.x - 286) / 130 * 19) + 1, 1, 20); s2.set(R2); } });
    Q.point({ at: () => ax ? [ax.X(U), ax.Y(calc().I)] : [0, 0], color: C.red, shape: 'h', step: () => ax.X(0.5) - ax.X(0), move: p => { U = clamp(snap(ax.iX(p.x), 0.5), 1.5, 12); su.set(U); } });
    H.seg(panel, { label: 'Схема', options: [['one', 'один резистор'], ['series', 'послідовно'], ['parallel', 'паралельно']], value: mode }, v => { mode = v; B.paint(); }); const su = H.slider(panel, { label: 'Напруга джерела U', min: 1.5, max: 12, step: 0.5, value: U, unit: 'В' }, v => { U = v; B.paint(); }), s1 = H.slider(panel, { label: 'Опір R₁', min: 1, max: 20, step: 1, value: R1, unit: 'Ом' }, v => { R1 = v; B.paint(); }), s2 = H.slider(panel, { label: 'Опір R₂', min: 1, max: 20, step: 1, value: R2, unit: 'Ом' }, v => { R2 = v; B.paint(); });
    const live = H.live(panel), read = H.readout(panel, 'Вимірювання'); H.note(panel, 'Послідовно: R = R₁ + R₂, струм однаковий. Паралельно: 1/R = 1/R₁ + 1/R₂, напруга однакова. Резистори тут — лампи: що більша потужність, то яскравіше світло.');
    B.hint('Веди повзунки реостатів під схемою і точку на графіку I(U): заряди біжать швидше, а лампи світять яскравіше.'); B.loop(dt => { ph += dt; B.paint(); }); return B.end();
  });

  /* =============== Робота і потужність струму =============== */
  const APPL = [['🫖', 'Чайник', 2000], ['👔', 'Праска', 1200], ['📺', 'Телевізор', 100], ['🧊', 'Холодильник', 150], ['💡', 'Лампа LED', 10], ['🔆', 'Лампа розжар.', 100], ['🍲', 'Мікрохвильовка', 800], ['🚿', 'Бойлер', 1500], ['💻', 'Ноутбук', 60]];
  reg('power', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(460, 400), Q = B.view(300, 250, { fluid: true, basis: 280 });
    const U = 220, on = { 0: true, 2: true }; let hours = 2, tariff = 4.32, fuse = 16, ph = 0, ax; const box = i => [10 + (i % 3) * 124, 10 + Math.floor(i / 3) * 72], sum = () => APPL.reduce((a, x, i) => a + (on[i] ? x[2] : 0), 0);
    B.draw(() => { const c = A.ctx, P = sum(), I = P / U, E = P * hours * 30 / 1000, over = I > fuse, ht = clamp((I / fuse) ** 2, 0, 1);
      APPL.forEach((a, i) => { const [x, y] = box(i), w = on[i]; c.save(); if (w && !over) { c.shadowColor = 'rgba(18,150,90,.45)'; c.shadowBlur = 12; } rrect(c, x, y, 116, 62, 12); c.fillStyle = w ? (over ? '#F1F0F7' : '#DFF7EA') : '#F1F0F7'; c.fill(); c.restore(); rrect(c, x, y, 116, 62, 12); c.strokeStyle = w ? (over ? C.red : C.green) : '#D9D6EA'; c.lineWidth = 2.5; c.stroke(); c.save(); c.globalAlpha = w && !over ? 1 : 0.5; tx(c, a[0], x + 8, y + 26, { size: 19 }); c.restore(); tx(c, a[2] + ' Вт', x + 108, y + 25, { size: 13, align: 'right' }); tx(c, a[1], x + 8, y + 49, { size: 13, max: 100, color: w ? C.ink : C.mute }); });
      const y = 252; const g = c.createLinearGradient(0, y - 9, 0, y + 9); const rc = `rgb(${Math.round(90 + ht * 150)},${Math.round(84 - ht * 30)},${Math.round(130 - ht * 110)})`; g.addColorStop(0, rc); g.addColorStop(0.5, '#fff'); g.addColorStop(1, rc); if (ht > 0.3) { c.save(); c.shadowColor = '#FF5A1F'; c.shadowBlur = ht * 26; line(c, [[14, y], [372, y]], rc, 12); c.restore(); } line(c, [[14, y], [372, y]], rc, 13); if (!over) for (let i = 0; i < 12; i++) disc(c, 16 + ((i * 30 + ph * I * 9) % 356), y, 3.4, '#FFC23D', '#8A5A00', 0.8); tx(c, 'провід гріється: Q = I²Rt', 190, 282, { align: 'center', size: 12, color: C.mute });
      block(c, 132, 296, 116, 58, over ? '#E5484D' : '#D5D8E6', 10); tx(c, fuse + ' А', 190, 320, { align: 'center', size: 18, color: over ? '#fff' : C.ink }); tx(c, over ? 'ВИМКНЕНО' : 'запобіжник', 190, 341, { align: 'center', size: 12, color: over ? '#fff' : C.mute }); if (over) tx(c, '⚡ Струм завеликий: запобіжник розімкнув коло', 190, 380, { align: 'center', size: 13, color: C.red, max: 360 });
      rrect(c, 396, 16, 34, 320, 8); c.fillStyle = '#EEECF9'; c.fill(); const h = clamp(I / 30, 0, 1) * 320; c.fillStyle = over ? C.red : C.green; c.fillRect(396, 336 - h, 34, h); const fy = 336 - fuse / 30 * 320; line(c, [[388, fy], [438, fy]], C.red, 3); tx(c, 'межа', 434, fy - 6, { size: 12, color: C.red, align: 'right', box: true }); tx(c, fmt(I, 1) + ' А', 413, 360, { align: 'center', size: 16 });
      const q = Q.ctx, ym = Math.max(1, P * 12 / 1000); ax = axes(q, { x: 44, y: 24, w: Q.W - 62, h: Q.H - 66, xmax: 12, gx: 2, ymax: ym, xl: 't, год', yl: 'A за добу, кВт·год' }); ax.fill([[0, 0], [hours, 0], [hours, P * hours / 1000]], 'rgba(239,138,23,.2)'); ax.fn(t => P * t / 1000, C.orange, 3.5); ax.drop(hours, P * hours / 1000, C.orange);
      api.state = { P, I, E, cost: E * tariff }; live.set(`I = ${fr('P', 'U')} = ${fr(P + ' Вт', '220 В')} = ${cv(fmt(I, 2) + ' А', over ? C.red : C.green)}`); read.set([['Сумарна потужність P', P + ' Вт'], ['Сила струму I = P / U', fmt(I, 2) + ' А'], ['Енергія за місяць (30 днів)', fmt(E, 1) + ' кВт·год'], ['Вартість', fmt(E * tariff, 2) + ' грн']]); });
    A.tap(p => { APPL.forEach((a, i) => { const [x, y] = box(i); if (p.x > x && p.x < x + 116 && p.y > y && p.y < y + 62) on[i] = !on[i]; }); });
    Q.point({ at: () => ax ? [ax.X(hours), ax.Y(sum() * hours / 1000)] : [0, 0], color: C.orange, shape: 'h', step: () => ax.X(0.5) - ax.X(0), move: p => { hours = clamp(snap(ax.iX(p.x), 0.5), 0.5, 12); sh.set(hours); } });
    const sh = H.slider(panel, { label: 'Годин роботи на добу', min: 0.5, max: 12, step: 0.5, value: hours, unit: 'год' }, v => { hours = v; B.paint(); }); H.slider(panel, { label: 'Тариф', min: 1, max: 10, step: 0.01, value: tariff, unit: 'грн/кВт·год' }, v => { tariff = v; B.paint(); }); H.select(panel, { label: 'Запобіжник', options: [['6', '6 А'], ['10', '10 А'], ['16', '16 А'], ['25', '25 А']], value: '16' }, v => { fuse = +v; B.paint(); });
    const live = H.live(panel), read = H.readout(panel, 'Лічильник'); H.note(panel, 'Напруга в мережі 220 В. <b>P = U · I</b>, <b>A = P · t</b>. 1 кВт·год = 3,6 МДж. Закон Джоуля — Ленца: <b>Q = I²Rt</b>.'); B.hint('Торкайся приладів, щоб увімкнути чи вимкнути їх. Провід розжарюється, а запобіжник рятує від пожежі.'); B.loop(dt => { ph += dt; B.paint(); }); return B.end();
  });

  /* ======================= ФІЗИКА 9 ======================= */
  /* =============== Електроліз =============== */
  const ELECTRO = [['CuSO₄ → мідь', 0.329, '#D07B45', '60,140,235', 'Cu²⁺'], ['AgNO₃ → срібло', 1.118, '#C9CED6', '190,200,225', 'Ag⁺'], ['ZnSO₄ → цинк', 0.339, '#9AA3AE', '205,215,230', 'Zn²⁺'], ['NiSO₄ → нікель', 0.304, '#A7B0A0', '90,190,120', 'Ni²⁺']];
  reg('electrolysis', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(460, 390), Q = B.view(300, 270, { fluid: true, basis: 280 });
    let ei = 0, I = 2, run = false, t = 0, w = 0, ax; const mk = s => ({ x: 130 + Math.random() * 200, y: 150 + Math.random() * 160, s, d: Math.random() * 6 }), ions = Array.from({ length: 26 }, (_, i) => mk(i % 2 ? 1 : -1)), m = () => ELECTRO[ei][1] * I * t, reset = () => { t = 0; run = false; B.paint(); };
    B.draw(() => { const c = A.ctx, [nm, k, met, sol, ion] = ELECTRO[ei], M = m(), th = Math.min(16, M / 120);
      line(c, [[112, 70], [112, 36], [196, 36]], '#3B3568', 4); line(c, [[264, 36], [348, 36], [348, 70]], '#3B3568', 4); block(c, 196, 14, 68, 44, '#2F9E6E', 8); tx(c, fmt(I, 1) + ' А', 230, 42, { align: 'center', color: '#fff', size: 17 }); if (run) for (let i = 0; i < 4; i++) { const f = (w * I * 0.3 + i / 4) % 1; disc(c, 196 - f * 84, 36, 4, '#FFC23D', '#8A5A00', 0.8); disc(c, 348 - f * 84, 36, 4, '#FFC23D', '#8A5A00', 0.8); }
      liquid(c, 62, 130, 336, 212, sol, w, 1.5); if (th > 0.05) { c.fillStyle = met; c.beginPath(); c.moveTo(100, 130); for (let i = 0; i <= 18; i++) c.lineTo(100 - th * (0.75 + 0.25 * Math.sin(i * 2.1)), 130 + i * 10); c.lineTo(100, 316); c.fill(); c.beginPath(); c.moveTo(124, 130); for (let i = 0; i <= 18; i++) c.lineTo(124 + th * (0.75 + 0.25 * Math.cos(i * 1.7)), 130 + i * 10); c.lineTo(124, 316); c.fill(); }
      block(c, 100, 70, 24, 246, '#70748C', 3); block(c, 336, 70, 24, 246, ei === 0 ? '#D07B45' : '#55586E', 3); glass(c, 60, 104, 340, 240);
      ions.forEach(o => { ball(c, o.x, o.y, 11, o.s > 0 ? C.red : C.blue); tx(c, o.s > 0 ? '+' : '−', o.x, o.y + 5, { align: 'center', color: '#fff', size: 15 }); }); tx(c, '− катод', 88, 94, { align: 'right', color: C.blue, size: 14 }); tx(c, 'анод +', 372, 94, { color: C.red, size: 14 }); tx(c, `йони ${ion} пливуть до катода`, 60, 372, { size: 13, color: C.mute }); tx(c, '⏱ ' + fmt(t / 60, 1) + ' хв', 400, 372, { align: 'right', size: 16 });
      const g = Q.ctx, T = Math.max(30, Math.ceil(t / 600) * 10 + 10); ax = axes(g, { x: 52, y: 24, w: Q.W - 70, h: Q.H - 66, xmax: T, ymax: k * I * T * 60, xl: 't, хв', yl: 'm, мг' }); ax.fn(x => k * I * x * 60, 'rgba(91,75,245,.25)', 3); ax.path([[0, 0], [t / 60, M]], C.brand, 4); ax.drop(t / 60, M, C.brand);
      api.state = { m: M, q: I * t, t }; live.set(`m = k·I·t = ${fmt(k, 3)} · ${fmt(I, 1)} · ${fmt(t, 0)} = ${cv(fmt(M, 1) + ' мг', C.brand)}`); read.set([['Пройшов заряд q = I·t', fmt(I * t, 0) + ' Кл'], ['Виділилось металу m = k·I·t', fmt(M, 1) + ' мг'], ['Електрохім. еквівалент k', fmt(k, 3) + ' мг/Кл']]); });
    Q.point({ at: () => ax ? [ax.X(t / 60), ax.Y(m())] : [0, 0], shape: 'h', step: () => ax.X(1) - ax.X(0), start: () => { run = false; }, move: p => { t = clamp(Math.round(ax.iX(p.x)), 0, 120) * 60; } });
    H.buttons(panel, [['▶ Пуск / пауза', () => { run = !run; }, 'brand'], ['⏮ Спочатку', reset], ['⏩ +10 хв', () => { t += 600; B.paint(); }]]); H.select(panel, { label: 'Електроліт', options: ELECTRO.map((e, i) => [String(i), e[0]]), value: '0' }, v => { ei = +v; reset(); }); H.slider(panel, { label: 'Сила струму I', min: 0.5, max: 5, step: 0.5, value: I, unit: 'А' }, v => { I = v; B.paint(); });
    const live = H.live(panel), read = H.readout(panel, 'Електроліз'); H.note(panel, 'Позитивні йони металу рухаються до <b>катода</b> (−) і осідають на ньому. Закон Фарадея: <b>m = k · I · t</b>. Час прискорено: 1 с = 1 хв.'); B.hint('Натисни «Пуск» або веди точку вздовж графіка: катод на очах вкривається металом.');
    B.loop(dt => { w += dt; ions.forEach(o => { o.x += Math.sin(w * 3 + o.d) * 0.4 - (run ? o.s * I * 14 * dt : 0); o.y += Math.cos(w * 2.3 + o.d * 2) * 0.4; if (o.x < 136) { if (run && o.s > 0) Object.assign(o, mk(1), { x: 318 }); else o.x = 136; } if (o.x > 324) { if (run && o.s < 0) Object.assign(o, mk(-1), { x: 142 }); else o.x = 324; } o.y = clamp(o.y, 146, 328); }); if (run) t += dt * 60; B.paint(); }); return B.end();
  });

  /* =============== Сила Ампера =============== */
  reg('ampere', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(440, 360, { bg: '#F6F5FF' }), Q = B.view(280, 260, { basis: 250 });
    let Bm = 0.5, I = 4, l = 0.2, ang = 90, dI = 1, dB = 1, y = 0, w = 0; const F = () => Bm * I * l * Math.sin(ang * Math.PI / 180), up = () => dI * dB;
    B.draw(() => { const c = A.ctx, f = F(), u = up(), pole = (x, n) => { block(c, x, 100, 92, 170, n === 'N' ? C.red : C.blue, 12); tx(c, n, x + 46, 200, { align: 'center', size: 42, color: '#fff' }); }; pole(16, dB > 0 ? 'N' : 'S'); pole(332, dB > 0 ? 'S' : 'N');
      const n = Math.round(3 + Bm * 5); for (let i = 0; i < n; i++) { const q = 116 + i * 138 / Math.max(1, n - 1); vec(c, dB > 0 ? 112 : 328, q, dB > 0 ? 328 : 112, q, 'rgba(91,75,245,.35)', 2); }
      const wy = 186 - y; line(c, [[196, 30], [220, wy]], C.mute, 2); line(c, [[244, 30], [220, wy]], C.mute, 2); block(c, 180, 18, 80, 14, '#7C5A3A', 4); if (f > 0.001) { vec(c, 220, wy, 220, wy - u * (34 + Math.min(70, f * 45)), C.green, 7); tx(c, `F = ${fmt(f, 2)} Н`, 234, wy - u * (30 + Math.min(70, f * 45)) + 5, { color: C.green, box: true, size: 15 }); }
      if (I > 0) for (let i = 1; i <= 3; i++) disc(c, 220, wy, 20 + i * 9 + (w * 8 % 9), null, `rgba(239,138,23,${0.4 - i * 0.1})`, 2); ball(c, 220, wy, 18, '#E9A05B'); if (dI > 0) disc(c, 220, wy, 6, C.ink); else { line(c, [[211, wy - 9], [229, wy + 9]], C.ink, 4); line(c, [[229, wy - 9], [211, wy + 9]], C.ink, 4); }
      tx(c, dI > 0 ? '⊙ струм тече до нас' : '⊗ струм тече від нас', 220, 312, { align: 'center', color: '#A85B00' }); tx(c, 'лінії поля: від N до S', 220, 336, { align: 'center', size: 13, color: C.mute });
      const g = Q.ctx, a = ang * Math.PI / 180, R = 92; tx(g, 'Вид згори: кут α', 140, 22, { align: 'center', size: 14 }); for (let i = 0; i < 6; i++) vec(g, dB > 0 ? 18 : 262, 50 + i * 34, dB > 0 ? 262 : 18, 50 + i * 34, 'rgba(91,75,245,.25)', 2); const ex = 140 + Math.cos(a) * R, ey = 135 - Math.sin(a) * R; line(g, [[140 - Math.cos(a) * R, 135 + Math.sin(a) * R], [ex, ey]], '#C77B33', 9); line(g, [[140 - Math.cos(a) * R, 135 + Math.sin(a) * R], [ex, ey]], '#F3BC85', 4); g.save(); g.fillStyle = 'rgba(239,138,23,.3)'; g.beginPath(); g.moveTo(140, 135); g.arc(140, 135, 34, -a, 0); g.closePath(); g.fill(); g.restore(); tx(g, ang + '°', 182, 122, { size: 15, color: '#A85B00', box: true });
      api.state = { F: f }; live.set(`F = B·I·l·sin α = ${fmt(Bm, 1)} · ${fmt(I, 1)} · ${fmt(l, 2)} · ${fmt(Math.sin(a), 2)} = ${cv(fmt(f, 3) + ' Н', C.green)}`); read.set([['Сила Ампера F', fmt(f, 3) + ' Н'], ['Напрям сили', f < 0.001 ? '—' : u > 0 ? 'вгору ↑' : 'вниз ↓']]); });
    Q.point({ at: () => [140 + Math.cos(ang * Math.PI / 180) * 92, 135 - Math.sin(ang * Math.PI / 180) * 92], color: C.orange, step: 9, move: p => { ang = clamp(snap(Math.atan2(135 - p.y, p.x - 140) * 180 / Math.PI, 5), 0, 90); if (p.x < 140 && p.y < 135) ang = 90; sa.set(ang); } });
    H.buttons(panel, [['🔄 Змінити напрям струму', () => { dI = -dI; }, 'brand'], ['🧲 Поміняти полюси', () => { dB = -dB; }]]); H.slider(panel, { label: 'Магнітна індукція B', min: 0.1, max: 1.5, step: 0.1, value: Bm, unit: 'Тл' }, v => { Bm = v; }); H.slider(panel, { label: 'Сила струму I', min: 0, max: 10, step: 0.5, value: I, unit: 'А' }, v => { I = v; }); H.slider(panel, { label: 'Довжина провідника l', min: 0.05, max: 0.5, step: 0.05, value: l, unit: 'м' }, v => { l = v; }); const sa = H.slider(panel, { label: 'Кут α між провідником і полем', min: 0, max: 90, step: 5, value: ang, unit: '°' }, v => { ang = v; });
    const live = H.live(panel), read = H.readout(panel, 'Сила Ампера'); H.note(panel, '<b>Правило лівої руки:</b> лінії поля входять у долоню, чотири пальці — за струмом, відігнутий великий палець покаже напрям сили Ампера.'); B.hint('Поверни провідник на виді згори за помаранчеву точку. Зміни напрям струму й подивись, куди відскочить провідник.');
    B.loop(dt => { w += dt; const g = up() * Math.min(52, F() * 26); y += (g - y) * Math.min(1, dt * 5); B.paint(); }); return B.end();
  });

  /* =============== Механічні хвилі =============== */
  reg('wave', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(620, 320, { fluid: true, bg: '#F1F6FF' }), Q = B.view(620, 190, { fluid: true });
    let v = 2, nu = 0.5, am = 4, t = 0, run = true, mark = true, mode = 'sin', src = [], hand = 0, xp = 3, c1 = 2, c2 = 6; const Lm = 10, X0 = 38, X = x => X0 + x / Lm * (A.W - X0 - 16), Yc = 126, K = 9.5, lam = () => v / nu, dtS = 1 / 60;
    const yAt = x => { const tt = t - x / v; if (tt < 0) return 0; if (mode === 'sin') return am * Math.sin(TAU * nu * tt); const i = src.length - 1 - (x / v) / dtS, k = Math.floor(i); return k < 0 ? 0 : src[k] + ((src[k + 1] != null ? src[k + 1] : src[k]) - src[k]) * (i - k); };
    const reset = () => { t = 0; src = []; hand = 0; B.paint(); };
    B.draw(() => { const c = A.ctx; for (let x = 0; x <= Lm; x++) { line(c, [[X(x), 24], [X(x), 226]], '#DFE4F8', 1); tx(c, x + (x === Lm ? ' м' : ''), X(x), 244, { align: 'center', size: 12, color: C.mute, in: A.W }); } line(c, [[X0, Yc], [A.W - 16, Yc]], '#C5CBE8', 1.2, [5, 5]);
      const p = []; for (let i = 0; i <= 240; i++) { const x = i / 240 * Lm; p.push([X(x), Yc - yAt(x) * K]); } line(c, p, '#3730A3', 7); line(c, p, '#8B7CFF', 3.5); for (let i = 1; i < 20; i++) { const x = i / 2; if (Math.abs(x - xp) > 0.2) disc(c, X(x), Yc - yAt(x) * K, 4, '#fff', '#3730A3', 2); }
      line(c, [[X(xp), Yc - am * K], [X(xp), Yc + am * K]], 'rgba(229,72,77,.4)', 2); vec(c, A.W - 110, 20, A.W - 40, 20, C.green, 4); tx(c, `v = ${fmt(v, 1)} м/с`, A.W - 118, 25, { align: 'right', size: 13, color: C.green });
      block(c, 4, Yc - yAt(0) * K - 16, 24, 32, '#F0B98D', 8);
      line(c, [[X(c1), 272], [X(c2), 272]], C.green, 3); [c1, c2].forEach(q => line(c, [[X(q), 40], [X(q), 272]], 'rgba(18,150,90,.55)', 1.5, [5, 4])); tx(c, fmt(Math.abs(c2 - c1), 1) + ' м', (X(c1) + X(c2)) / 2, 298, { align: 'center', color: C.green, size: 15, box: true });
      if (mark && mode === 'sin') tx(c, `λ = ${fmt(lam(), 2)} м`, 44, 25, { color: C.brand, box: true, size: 15 });
      const g = Q.ctx, T0 = Math.max(0, t - 6), ax = axes(g, { x: 40, y: 24, w: Q.W - 58, h: Q.H - 66, xmin: T0, xmax: T0 + 6, gx: 1, ymin: -8, ymax: 8, gy: 4, xl: 't, с', yl: 'зміщення червоної точки, см' }), h = []; for (let i = 0; i <= 200; i++) { const q = T0 + (t - T0) * i / 200, tt = q - xp / v; h.push([q, tt < 0 ? 0 : mode === 'sin' ? am * Math.sin(TAU * nu * tt) : (src[Math.round(tt / dtS)] || 0)]); } ax.path(h, C.red, 3); ax.dot(t, yAt(xp), C.red, 5);
      api.state = { lam: lam(), T: 1 / nu, v, nu }; live.set(mode === 'sin' ? `λ = ${fr('v', 'ν')} = ${fr(fmt(v, 1) + ' м/с', fmt(nu, 1) + ' Гц')} = ${cv(fmt(lam(), 2) + ' м', C.brand)}` : 'Хитай рукою кінець шнура, і хвиля побіжить!'); read.set([['Довжина хвилі λ = v / ν', fmt(lam(), 2) + ' м'], ['Період T = 1 / ν', fmt(1 / nu, 2) + ' с'], ['Час від початку', fmt(t, 1) + ' с']]); });
    const st = () => X(0.5) - X(0); A.point({ at: () => [X(xp), Yc - yAt(xp) * K], color: C.red, shape: 'h', step: st, move: p => { xp = clamp(snap((p.x - X0) / (X(1) - X(0)), 0.1), 0.2, 9.8); } }); A.point({ at: () => [16, Yc - (mode === 'hand' ? hand : 0) * K], on: () => mode === 'hand', color: C.orange, r: 12, shape: 'v', step: 14, move: p => { hand = clamp((Yc - p.y) / K, -9, 9); }, end: () => { hand = 0; } });
    A.point({ at: () => [X(c1), 272], color: C.green, shape: 'h', step: st, move: p => { c1 = clamp(snap((p.x - X0) / (X(1) - X(0)), 0.1), 0, 10); } }); A.point({ at: () => [X(c2), 272], color: C.green, shape: 'h', step: st, move: p => { c2 = clamp(snap((p.x - X0) / (X(1) - X(0)), 0.1), 0, 10); } });
    H.seg(panel, { label: 'Хто хитає шнур', options: [['sin', '⚙️ вібратор'], ['hand', '✋ я сам']], value: mode }, x => { mode = x; reset(); }); H.slider(panel, { label: 'Швидкість хвилі v', min: 0.5, max: 5, step: 0.5, value: v, unit: 'м/с' }, x => { v = x; reset(); }); H.slider(panel, { label: 'Частота ν', min: 0.2, max: 2, step: 0.1, value: nu, unit: 'Гц' }, x => { nu = x; reset(); }); H.slider(panel, { label: 'Амплітуда', min: 1, max: 7, step: 0.5, value: am, unit: 'см' }, x => { am = x; B.paint(); });
    H.check(panel, { label: 'Показати довжину хвилі', value: mark }, x => { mark = x; B.paint(); }); H.buttons(panel, [['⏯ Пауза', () => { run = !run; }, 'brand'], ['⏮ Спочатку', reset]]); const live = H.live(panel), read = H.readout(panel, 'Хвиля');
    H.note(panel, 'Точки шнура лише коливаються вгору-вниз, а хвиля переносить енергію вздовж нього. <b>v = λ · ν = λ / T</b>.'); B.hint('Зеленими точками зміряй відстань між гребенями. Обери «я сам» і хитай кінець шнура вгору-вниз.');
    let acc = 0; B.loop(dt => { if (!run) return; acc += dt; while (acc >= dtS) { acc -= dtS; t += dtS; if (mode === 'hand') { const l = src.length ? src[src.length - 1] : 0; src.push(l + (hand - l) * 0.35); if (src.length > 6000) { src.splice(0, 0); } } } B.paint(); }); return B.end();
  });

  /* =============== Лінзи =============== */
  reg('lens', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(620, 380, { fluid: true }); let Fc = 10, conv = true, d = 25, h = 8; const sc = () => (A.W - 16) / 104, CX = () => 8 + 52 * sc(), CY = 180;
    const candle = (c, x, hh, col, al) => { const H0 = hh, s = Math.sign(H0) || 1, a = Math.abs(H0); if (a < 2) return; c.save(); c.globalAlpha = al; c.translate(x, CY); c.scale(1, s > 0 ? 1 : -1); const w = clamp(a * 0.16, 2, 16); block(c, -w / 2, -a * 0.68, w, a * 0.68, col, 2); line(c, [[0, -a * 0.68], [0, -a * 0.76]], C.ink, 1.5); c.fillStyle = '#FF9A1F'; c.beginPath(); c.moveTo(0, -a); c.quadraticCurveTo(w * 0.75, -a * 0.8, 0, -a * 0.72); c.quadraticCurveTo(-w * 0.75, -a * 0.8, 0, -a); c.fill(); c.restore(); };
    B.draw(() => { const c = A.ctx, s = sc(), cx = CX(), F = conv ? Fc : -Fc, f = Math.abs(d - F) < 1e-6 ? Infinity : d * F / (d - F), Gm = isFinite(f) ? -f / d : Infinity, hi = isFinite(f) ? Gm * h : 0, ox = cx - d * s, oy = CY - h * s;
      line(c, [[0, CY], [A.W, CY]], C.mute, 1.5); for (let i = -50; i <= 50; i += 10) line(c, [[cx + i * s, CY - 4], [cx + i * s, CY + 4]], C.mute, 1);
      c.save(); const lh = 140; c.fillStyle = 'rgba(56,148,255,.22)'; c.strokeStyle = C.blue; c.lineWidth = 2; c.beginPath(); const b = 4 + 80 / Fc; if (conv) { c.moveTo(cx, CY - lh); c.quadraticCurveTo(cx + b * 2, CY, cx, CY + lh); c.quadraticCurveTo(cx - b * 2, CY, cx, CY - lh); } else { c.moveTo(cx - b - 3, CY - lh); c.quadraticCurveTo(cx + b - 5, CY, cx - b - 3, CY + lh); c.lineTo(cx + b + 3, CY + lh); c.quadraticCurveTo(cx - b + 5, CY, cx + b + 3, CY - lh); c.closePath(); } c.fill(); c.stroke(); c.restore();
      const E = A.W + 20, ext = (x1, y1, x2, y2, X) => [X, y1 + (y2 - y1) * (X - x1) / (x2 - x1)], ray = (p, col, dash) => line(c, p, col, dash ? 1.8 : 2.6, dash ? [5, 5] : null), fx = cx + F * s; c.save(); c.beginPath(); c.rect(0, 0, A.W, 344); c.clip();
      ray([[ox, oy], [cx, oy], ext(cx, oy, fx, CY, E)], C.red); if (!conv) ray([[cx, oy], [fx, CY]], C.red, 1); ray([[ox, oy], ext(ox, oy, cx, CY, E)], C.orange);
      if (isFinite(f)) { const ix = cx + f * s, iy = CY - hi * s; if (Math.abs(iy - CY) < 2500) ray([[ox, oy], [cx, iy], [E, iy]], C.green); if (f < 0) { ray([[cx, oy], [ix, iy]], C.red, 1); ray([[ox, oy], [ix, iy]], C.orange, 1); ray([[cx, iy], [ix, iy]], C.green, 1); } if (Math.abs(ix) < 3000 && Math.abs(hi * s) < 900) { candle(c, ix, hi * s, '#7C3AED', f > 0 ? 1 : 0.45); tx(c, f > 0 ? 'дійсне' : 'уявне', ix, hi > 0 ? CY + 40 : CY - 10, { align: 'center', size: 13, color: C.violet, box: true }); } }
      candle(c, ox, h * s, '#2F9E6E', 1); c.restore(); for (const q of [-2, -1, 1, 2]) { const x = cx + q * Fc * s; if (x > 6 && x < A.W - 6) { disc(c, x, CY, 4, C.ink); tx(c, Math.abs(q) === 2 ? '2F' : 'F', x, CY + 20, { align: 'center', size: 13 }); } }
      tx(c, `d = ${fmt(d, 0)} см`, cx - 8, 368, { align: 'right', size: 13, color: C.green }); line(c, [[ox, 348], [cx, 348]], C.green, 2); if (isFinite(f) && cx + f * s < A.W && f > 0) { line(c, [[cx, 348], [cx + f * s, 348]], C.violet, 2); tx(c, `f = ${fmt(f, 1)} см`, cx + 8, 368, { size: 13, color: C.violet }); }
      const D = 100 / F; api.state = { f, D, G: Math.abs(Gm) }; live.set(isFinite(f) ? `${fr('1', 'F')} = ${fr('1', 'd')} + ${fr('1', 'f')} → f = ${cv(neg(f, 1) + ' см', C.violet)}` : 'd = F: промені паралельні, зображення немає');
      read.set([['Відстань до предмета d', fmt(d, 1) + ' см'], ['Відстань до зображення f', isFinite(f) ? neg(f, 1) + ' см' : 'немає (∞)'], ['Збільшення Г = |f| / d', isFinite(f) ? fmt(Math.abs(Gm), 2) : '—'], ['Оптична сила D = 1/F', neg(D, 1) + ' дптр'], ['Зображення', !isFinite(f) ? '—' : `${f > 0 ? 'дійсне, перевернуте' : 'уявне, пряме'}, ${Math.abs(Gm) > 1.001 ? 'збільшене' : Math.abs(Gm) < 0.999 ? 'зменшене' : 'такого самого розміру'}`]]); });
    A.point({ at: () => [CX() - d * sc(), CY - h * sc()], color: C.green, step: () => sc(), move: p => { d = clamp(Math.round((CX() - p.x) / sc()), 3, 50); h = clamp(Math.round((CY - p.y) / sc()), 2, 10); ds.set(d); hs.set(h); } }); A.point({ at: () => [CX() - Fc * sc(), CY], color: C.ink, shape: 'h', step: () => sc(), move: p => { Fc = clamp(Math.round((CX() - p.x) / sc()), 5, 20); fs.set(Fc); } });
    H.seg(panel, { label: 'Лінза', options: [['1', 'збиральна'], ['0', 'розсіювальна']], value: '1' }, v => { conv = v === '1'; B.paint(); }); const fs = H.slider(panel, { label: 'Фокусна відстань F', min: 5, max: 20, step: 1, value: Fc, unit: 'см' }, v => { Fc = v; B.paint(); }), ds = H.slider(panel, { label: 'Відстань до предмета d', min: 3, max: 50, step: 1, value: d, unit: 'см' }, v => { d = v; B.paint(); }), hs = H.slider(panel, { label: 'Висота предмета', min: 2, max: 10, step: 1, value: h, unit: 'см' }, v => { h = v; B.paint(); });
    const live = H.live(panel), read = H.readout(panel, 'Зображення'); H.note(panel, 'Для уявного зображення f < 0, для розсіювальної лінзи F < 0. D = 1/F (F у метрах).'); B.hint('Тягни полум’я свічки: змінюються відстань і висота. Чорна точка F робить лінзу сильнішою чи слабшою.'); return B.end();
  });

  /* =============== Радіоактивний розпад =============== */
  const ISO = [['Йод-131', 8, 'діб'], ['Радон-222', 3.8, 'доби'], ['Кобальт-60', 5.3, 'років'], ['Цезій-137', 30, 'років'], ['Стронцій-90', 29, 'років']];
  reg('decay', (stage, panel, cfg, api) => {
    const B = H.board(stage), A = B.view(320, 350, { bg: '#17132F' }), Q = B.view(360, 330, { fluid: true, basis: 300 }); const N0 = 400; let ii = 0, nuc, t = 0, run = false, hist, sp = 1, fl = [], mk = 1, ax;
    const cnt = () => nuc.reduce((a, b) => a + b, 0), reset = () => { nuc = new Array(N0).fill(1); t = 0; run = false; fl = []; hist = [[0, N0]]; B.paint(); }, pos = i => [18 + (i % 20) * 15, 18 + Math.floor(i / 20) * 15];
    B.draw(() => { const c = A.ctx, [nm, T, u] = ISO[ii], N = cnt(); nuc.forEach((a, i) => { const [x, y] = pos(i); disc(c, x, y, a ? 5.6 : 4.4, a ? '#FFB02E' : '#4B466F'); if (a) disc(c, x - 1.5, y - 1.8, 1.8, '#FFE9B8'); }); fl.forEach(q => { const [x, y] = pos(q.i), r = (1 - q.a) * 34; disc(c, x, y, 9 * q.a + 3, `rgba(255,255,255,${q.a})`); line(c, [[x + Math.cos(q.d) * r * 0.5, y + Math.sin(q.d) * r * 0.5], [x + Math.cos(q.d) * r, y + Math.sin(q.d) * r]], `rgba(120,255,190,${q.a})`, 2.5); });
      tx(c, `${N} ядер із ${N0}`, 18, 338, { color: '#fff', size: 15 }); disc(c, 196, 333, 5, '#FFB02E'); tx(c, 'ще ціле', 206, 338, { color: '#D9D5F5', size: 12 }); const g = Q.ctx, tm = Math.max(5, Math.ceil(t / T)) * T; ax = axes(g, { x: 46, y: 24, w: Q.W - 64, h: Q.H - 66, xmax: tm, gx: T * Math.max(1, Math.round(tm / T / 5)), ymax: N0, gy: 100, xl: 't, ' + u, yl: 'N' }); ax.fn(x => N0 * 2 ** (-x / T), 'rgba(91,75,245,.45)', 3); ax.path(hist, C.red, 3); ax.dot(t, N, C.red, 5);
      const nx = N0 * 2 ** (-mk); ax.drop(mk * T, nx, C.violet); tx(g, `${fmt(mk, 1)} T½ → ${fmt(nx, 0)} ядер`, ax.X(mk * T) + 12, ax.Y(nx) - 12, { size: 13, color: C.violet, box: true, in: Q.W });
      api.state = { N, t, T }; live.set(`N = N₀ · 2<sup>−t/T½</sup> = 400 · 2<sup>−${fmt(t / T, 2)}</sup> ≈ ${cv(fmt(N0 * 2 ** (-t / T), 0), C.violet)}`); read.set([['Ізотоп', `${nm}, T½ = ${fmt(T, 1)} ${u}`], ['Минуло часу', `${fmt(t, 1)} ${u} (${fmt(t / T, 2)} T½)`], ['Залишилось ядер N', N + ' з ' + N0], ['Теорія N = N₀·2^(−t/T)', fmt(N0 * 2 ** (-t / T), 0)]]); });
    Q.point({ at: () => ax ? [ax.X(mk * ISO[ii][1]), ax.Y(N0 * 2 ** (-mk))] : [0, 0], color: C.violet, shape: 'h', step: () => (ax.X(ISO[ii][1]) - ax.X(0)) / 2, move: p => { mk = clamp(snap(ax.iX(p.x) / ISO[ii][1], 0.1), 0, 5); } });
    H.buttons(panel, [['▶ Пуск / пауза', () => { run = !run; }, 'brand'], ['⏮ Спочатку', reset]]); H.select(panel, { label: 'Радіоактивний ізотоп', options: ISO.map((x, i) => [String(i), `${x[0]} (T½ = ${fmt(x[1], 1)} ${x[2]})`]), value: '0' }, v => { ii = +v; reset(); }); H.seg(panel, { label: 'Швидкість', options: [['0.5', 'повільно'], ['1', 'звичайно'], ['3', 'швидко']], value: '1' }, v => { sp = +v; });
    const live = H.live(panel), read = H.readout(panel, 'Розпад'); H.note(panel, 'За <b>період напіврозпаду T½</b> розпадається приблизно половина наявних ядер. Яке саме ядро розпадеться наступним, передбачити не можна.'); B.hint('Натисни «Пуск» і порівняй випадковий розпад із теорією. Фіолетова точка показує, скільки ядер лишиться через кілька періодів.');
    B.loop(dt => { if (fl.length) { fl.forEach(q => { q.a -= dt * 2; }); fl = fl.filter(q => q.a > 0); if (!run) B.paint(); } if (!run) return; const T = ISO[ii][1], dd = dt * T / 3 * sp, p = 1 - 2 ** (-dd / T); t += dd; for (let i = 0; i < N0; i++) if (nuc[i] && Math.random() < p) { nuc[i] = 0; fl.push({ i, a: 1, d: Math.random() * TAU }); } hist.push([t, cnt()]); if (t > 8 * T || !cnt()) run = false; B.paint(); }); reset(); return B.end();
  });
})();
