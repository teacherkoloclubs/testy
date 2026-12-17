/* Симуляції з біології (7–9 кл.): мікроскоп, ріст популяції бактерій, клітина-конструктор, ланцюги живлення.
   Малюнки — власний код (canvas), дані — у data/sims/bio*.js (cfg). */
(function () {
  const { reg, H } = window.Sims;
  const { fmt, text, rrect } = H;
  const C = { ink: '#1F2340', mute: '#6B6F8E', brand: '#4F46E5', red: '#E5484D', green: '#16A34A', orange: '#F59E0B', blue: '#2563EB', violet: '#8B5CF6' };

  /* ============ 1. Мікроскоп: збільшення окуляра × об’єктива, різкість, препарати ============ */
  reg('microscope', (stage, panel, cfg, api) => {
    const st = H.canvas(stage, 560, 400); const P = cfg.preps || ['onion', 'cork', 'pond', 'blood'];
    const NAMES = { onion: 'Шкірка цибулі', cork: 'Зріз корка (як у Р. Гука)', pond: 'Крапля води зі ставка', blood: 'Мазок крові жаби', leaf: 'Листок елодеї' };
    let ok = 10, ob = 10, focus = 0.4, prep = P[0], t = 0;
    const rd = H.readout(panel, 'Мікроскоп');
    H.select(panel, { label: 'Препарат', options: P.map(p => [p, NAMES[p] || p]) }, v => { prep = v; });
    H.seg(panel, { label: 'Окуляр', options: [['5', '5×'], ['10', '10×'], ['15', '15×']], value: '10' }, v => { ok = +v; });
    H.seg(panel, { label: 'Об’єктив', options: [['4', '4×'], ['10', '10×'], ['40', '40×']], value: '10' }, v => { ob = +v; focus = Math.random() * .8; });
    H.slider(panel, { label: 'Гвинт різкості', min: 0, max: 1, step: 0.02, value: focus, dec: 2 }, v => { focus = v; });
    H.note(panel, H.rt('💡 Збільшення = окуляр × об’єктив. Обертай **гвинт різкості**, доки зображення не стане чітким.'));
    const best = { 4: .5, 10: .62, 40: .74 };
    const stop = H.loop(dt => {
      t += dt; const { ctx } = st; st.clear('#0F172A'); const k = ok * ob, z = Math.max(.35, Math.min(5, k / 100)); const blur = Math.min(8, Math.abs(focus - best[ob]) * 30);
      ctx.save(); ctx.beginPath(); ctx.arc(280, 200, 180, 0, 7); ctx.clip(); ctx.fillStyle = '#FEFCE8'; ctx.fillRect(100, 20, 360, 360);
      ctx.filter = `blur(${blur.toFixed(1)}px)`; ctx.translate(280, 200); ctx.scale(z, z);
      if (prep === 'onion' || prep === 'cork' || prep === 'leaf') {
        const w = 70, h = 34; for (let r = -6; r <= 6; r++) for (let c = -4; c <= 4; c++) { const x = c * w + (r % 2) * w / 2, y = r * h;
          ctx.strokeStyle = prep === 'cork' ? '#92400E' : '#65A30D'; ctx.lineWidth = prep === 'cork' ? 4 : 2; ctx.strokeRect(x - w / 2, y - h / 2, w - 2, h - 2);
          if (prep === 'onion') { ctx.fillStyle = '#A78BFA'; ctx.beginPath(); ctx.ellipse(x - 8, y, 6, 5, 0, 0, 7); ctx.fill(); }
          if (prep === 'leaf') for (let i = 0; i < 6; i++) { ctx.fillStyle = '#22C55E'; ctx.beginPath(); ctx.arc(x - 25 + ((i * 11 + t * 8) % 50), y - 8 + (i % 3) * 7, 3.5, 0, 7); ctx.fill(); } }
      } else if (prep === 'pond') {
        for (let i = 0; i < 7; i++) { const a = t * .4 + i * 1.7, x = Math.cos(a) * (60 + i * 15), y = Math.sin(a * 1.3) * (40 + i * 8);
          ctx.fillStyle = i % 3 ? '#86EFAC' : '#FDE68A'; ctx.beginPath(); ctx.ellipse(x, y, 16, 7, a, 0, 7); ctx.fill(); ctx.strokeStyle = '#475569'; ctx.stroke(); }
      } else {
        for (let i = 0; i < 26; i++) { const x = ((i * 47) % 320) - 160, y = ((i * 71) % 260) - 130; ctx.fillStyle = '#FCA5A5'; ctx.beginPath(); ctx.ellipse(x, y, 14, 9, i, 0, 7); ctx.fill(); ctx.fillStyle = '#7F1D1D'; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill(); }
      }
      ctx.restore(); ctx.strokeStyle = '#334155'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(280, 200, 182, 0, 7); ctx.stroke();
      text(ctx, '×' + k, 470, 40, { color: '#fff', bold: true, size: 18 }); text(ctx, blur < 1.2 ? '✔ різко' : 'нечітко', 470, 64, { color: blur < 1.2 ? '#86EFAC' : '#FCA5A5', size: 13 });
      rd.set([['Окуляр × об’єктив', `${ok} × ${ob}`], ['Збільшення', '×' + k], ['Різкість', blur < 1.2 ? 'добра' : 'покрути гвинт'], ['Препарат', NAMES[prep] || prep]]);
      api.state = { k, sharp: blur < 1.2 };
    });
    return { destroy() { stop(); st.destroy(); } };
  });

  /* ============ 2. Ріст популяції бактерій: поділ навпіл ============ */
  reg('bacteria', (stage, panel, cfg, api) => {
    const st = H.canvas(stage, 580, 360); let g = cfg.g || 30, hours = cfg.h || 4, cap = cfg.cap || 0, run = 0, playing = false;
    const rd = H.readout(panel, 'Популяція');
    H.slider(panel, { label: 'Час поділу (хв)', min: 20, max: 60, step: 5, value: g, unit: 'хв' }, v => { g = v; run = 0; });
    H.slider(panel, { label: 'Тривалість досліду', min: 1, max: 8, step: 1, value: hours, unit: 'год' }, v => { hours = v; run = 0; });
    H.check(panel, { label: 'Обмежена їжа (насичення)', value: !!cap }, v => { cap = v ? 1 : 0; run = 0; });
    H.buttons(panel, [['▶ Запустити', () => { run = 0; playing = true; }, 'brand']]);
    const N = tm => { const n = Math.pow(2, tm / g); return cap ? 5000 / (1 + (5000 - 1) * Math.exp(-Math.LN2 / g * tm)) : n; };
    const stop = H.loop(dt => {
      if (playing) { run += dt * 60; if (run >= hours * 60) { run = hours * 60; playing = false; } }
      const { ctx } = st; st.clear('#fff'); const box = { x: 60, y: 20, w: 490, h: 280 }; const T = hours * 60, maxN = Math.max(2, N(T));
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(box.x, box.y); ctx.lineTo(box.x, box.y + box.h); ctx.lineTo(box.x + box.w, box.y + box.h); ctx.stroke();
      ctx.strokeStyle = C.green; ctx.lineWidth = 3; ctx.beginPath();
      for (let m = 0; m <= run; m += 2) { const x = box.x + m / T * box.w, y = box.y + box.h - N(m) / maxN * box.h; m ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
      for (let hh = 0; hh <= hours; hh++) text(ctx, hh + ' год', box.x + hh * 60 / T * box.w, box.y + box.h + 18, { align: 'center', size: 11, color: C.mute });
      text(ctx, 'кількість бактерій', box.x + 6, box.y + 10, { size: 11, color: C.mute });
      const n = Math.round(N(run)); text(ctx, n.toLocaleString('uk-UA'), 520, 50, { align: 'right', bold: true, size: 22, color: C.green });
      rd.set([['Час', fmt(run / 60, 2) + ' год'], ['Поділів', fmt(Math.floor(run / g), 0)], ['Бактерій', n.toLocaleString('uk-UA')]]);
      api.state = { n, g, hours };
    });
    return { destroy() { stop(); st.destroy(); } };
  });

  /* ============ 3. Клітина: органели рослинної, тваринної, грибної, бактеріальної ============ */
  reg('cell', (stage, panel, cfg, api) => {
    const st = H.canvas(stage, 560, 380); let kind = cfg.kind || 'plant', sel = null;
    const ORG = {
      wall: ['Клітинна стінка', 'міцна оболонка: у рослин — целюлоза, у грибів — хітин, у бактерій — муреїн'],
      mem: ['Плазматична мембрана', 'межа клітини, регулює надходження речовин'],
      nuc: ['Ядро', 'зберігає спадкову інформацію, керує клітиною'],
      chl: ['Хлоропласт', 'фотосинтез; зелений пігмент хлорофіл'],
      mit: ['Мітохондрія', '«енергетична станція» клітини'],
      vac: ['Вакуоля', 'клітинний сік, запас речовин і води'],
      rib: ['Рибосоми', 'синтез білків'],
      dna: ['Нуклеоїд (ДНК)', 'спадковий матеріал прокаріотів без ядерної оболонки'],
      fla: ['Джгутик', 'рух'],
      cap: ['Капсула', 'слизовий захисний шар бактерії']
    };
    const SETS = { plant: ['wall', 'mem', 'nuc', 'chl', 'mit', 'vac', 'rib'], animal: ['mem', 'nuc', 'mit', 'rib'], fungus: ['wall', 'mem', 'nuc', 'mit', 'vac', 'rib'], bact: ['cap', 'wall', 'mem', 'dna', 'rib', 'fla'] };
    const KN = { plant: 'Рослинна клітина', animal: 'Тваринна клітина', fungus: 'Клітина гриба', bact: 'Бактерія (прокаріот)' };
    const rd = H.readout(panel, 'Органела');
    H.seg(panel, { label: 'Клітина', options: Object.keys(KN).filter(k => !cfg.only || cfg.only.includes(k)).map(k => [k, KN[k]]), value: kind }, v => { kind = v; sel = null; draw(); });
    H.note(panel, '👆 Клацни на частину клітини, щоб дізнатися її назву й функцію.');
    let hits = [];
    function draw() {
      const { ctx } = st; st.clear('#fff'); hits = []; const S = SETS[kind]; const has = k => S.includes(k);
      const cx = 280, cy = 190, rx = kind === 'bact' ? 170 : 220, ry = kind === 'bact' ? 80 : 150;
      const reg2 = (k, f) => hits.push([k, f]);
      if (has('cap')) { ctx.fillStyle = '#FEF9C3'; ctx.beginPath(); ctx.ellipse(cx, cy, rx + 22, ry + 22, 0, 0, 7); ctx.fill(); reg2('cap', p => ((p.x - cx) / (rx + 22)) ** 2 + ((p.y - cy) / (ry + 22)) ** 2 < 1 && ((p.x - cx) / (rx + 12)) ** 2 + ((p.y - cy) / (ry + 12)) ** 2 > 1); }
      if (has('wall')) { ctx.fillStyle = kind === 'fungus' ? '#E7E5E4' : kind === 'bact' ? '#FDE68A' : '#BBF7D0'; if (kind === 'plant') { rrect(ctx, cx - rx - 12, cy - ry - 12, 2 * rx + 24, 2 * ry + 24, 14); ctx.fill(); } else { ctx.beginPath(); ctx.ellipse(cx, cy, rx + 12, ry + 12, 0, 0, 7); ctx.fill(); }
        reg2('wall', p => Math.abs(p.x - cx) < rx + 12 && Math.abs(p.y - cy) < ry + 12 && !(((p.x - cx) / rx) ** 2 + ((p.y - cy) / ry) ** 2 < 1)); }
      ctx.fillStyle = '#F5F3FF'; ctx.strokeStyle = C.violet; ctx.lineWidth = 3; ctx.beginPath(); if (kind === 'plant') rrect(ctx, cx - rx, cy - ry, 2 * rx, 2 * ry, 10); else ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fill(); ctx.stroke();
      if (has('vac')) { ctx.fillStyle = '#DBEAFE'; ctx.beginPath(); ctx.ellipse(cx + 40, cy + 10, kind === 'plant' ? 110 : 40, kind === 'plant' ? 80 : 28, 0, 0, 7); ctx.fill(); reg2('vac', p => ((p.x - cx - 40) / (kind === 'plant' ? 110 : 40)) ** 2 + ((p.y - cy - 10) / (kind === 'plant' ? 80 : 28)) ** 2 < 1); }
      if (has('nuc')) { ctx.fillStyle = '#C4B5FD'; ctx.beginPath(); ctx.arc(cx - 130, cy - 60, 36, 0, 7); ctx.fill(); ctx.fillStyle = '#7C3AED'; ctx.beginPath(); ctx.arc(cx - 124, cy - 56, 11, 0, 7); ctx.fill(); reg2('nuc', p => Math.hypot(p.x - cx + 130, p.y - cy + 60) < 36); }
      if (has('dna')) { ctx.strokeStyle = '#7C3AED'; ctx.lineWidth = 3; ctx.beginPath(); for (let a = 0; a < 20; a += .2) ctx.lineTo(cx + Math.cos(a * 3) * 40 + a * 2 - 20, cy + Math.sin(a * 2.3) * 22); ctx.stroke(); reg2('dna', p => Math.abs(p.x - cx) < 50 && Math.abs(p.y - cy) < 30); }
      if (has('chl')) [[-150, 70], [-60, -110], [120, -110], [170, 90], [-170, 0]].forEach(([dx, dy]) => { ctx.fillStyle = '#22C55E'; ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, 26, 13, .4, 0, 7); ctx.fill(); reg2('chl', p => Math.hypot(p.x - cx - dx, p.y - cy - dy) < 24); });
      if (has('mit')) [[-60, 100], [60, -70], [-120, 40]].forEach(([dx, dy]) => { ctx.fillStyle = '#FB923C'; ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, 22, 11, -.3, 0, 7); ctx.fill(); ctx.strokeStyle = '#9A3412'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = -14; i <= 14; i += 7) { ctx.moveTo(cx + dx + i, cy + dy - 7); ctx.lineTo(cx + dx + i + 3, cy + dy + 7); } ctx.stroke(); reg2('mit', p => Math.hypot(p.x - cx - dx, p.y - cy - dy) < 22); });
      if (has('rib')) for (let i = 0; i < 26; i++) { const x = cx - rx + 30 + ((i * 53) % (2 * rx - 60)), y = cy - ry + 25 + ((i * 37) % (2 * ry - 50)); ctx.fillStyle = '#1E293B'; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fill(); reg2('rib', p => Math.hypot(p.x - x, p.y - y) < 6); }
      if (has('fla')) { ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx + rx + 20, cy); for (let i = 0; i < 6; i++) ctx.quadraticCurveTo(cx + rx + 35 + i * 22, cy + (i % 2 ? 22 : -22), cx + rx + 45 + i * 22, cy); ctx.stroke(); reg2('fla', p => p.x > cx + rx + 18 && Math.abs(p.y - cy) < 26); }
      reg2('mem', p => Math.abs(((p.x - cx) / rx) ** 2 + ((p.y - cy) / ry) ** 2 - 1) < .12);
      text(ctx, KN[kind], 20, 28, { bold: true, size: 17 });
      if (sel) { const o = ORG[sel]; ctx.fillStyle = 'rgba(31,35,64,.85)'; rrect(ctx, 20, 330, 520, 40, 10); ctx.fill(); text(ctx, `${o[0]}: ${o[1]}`, 30, 355, { color: '#fff', size: 13 }); }
      rd.set(sel ? [['Назва', ORG[sel][0]], ['Функція', ORG[sel][1]]] : [['Частин у клітині', S.length], ['Обери', '👆 клацни на органелу']]);
      api.state = { kind, sel, has: S.slice() };
    }
    const pick = e => { const p = st.pos(e); const h = [...hits].reverse().find(([, f]) => f(p)); if (h) { sel = h[0]; draw(); } };
    st.cv.addEventListener('click', pick); st.onfit = draw; draw();
    return { destroy() { st.cv.removeEventListener('click', pick); st.destroy(); } };
  });

  /* ============ 4. Ланцюг живлення: склади й перевір ============ */
  reg('foodchain', (stage, panel, cfg, api) => {
    const chains = cfg.chains || [['🌱 Трава', '🐛 Гусінь', '🐦 Синиця', '🦅 Яструб']]; let ci = 0, pick = [], deck = [];
    const items = () => chains[ci].items || chains[ci];
    const shuffleDeck = () => { deck = H.shuffle(items()); };
    const box = H.el('div', 'cl-box'); stage.appendChild(box);
    const rd = H.readout(panel, 'Ланцюг');
    H.select(panel, { label: 'Екосистема', options: chains.map((c, i) => [i, c.name || ('Ланцюг ' + (i + 1))]) }, v => { ci = +v; pick = []; shuffleDeck(); draw(); });
    H.buttons(panel, [['↺ Спочатку', () => { pick = []; shuffleDeck(); draw(); }, 'light']]);
    H.note(panel, '👆 Натискай організми в порядку передачі енергії: від продуцента до хижака.');
    function draw() {
      const c = items(), cards = deck;
      const ok = pick.length === c.length && pick.every((x, i) => x === c[i]);
      box.innerHTML = `<div class="cl-deck">${cards.map(x => `<button type="button" class="cl-card ${pick.includes(x) ? 'on' : ''}" data-x="${api.esc(x)}">${api.esc(x)}</button>`).join('')}</div>
        <div class="fc-chain">${pick.map((x, i) => `<span class="cl-card ${x === c[i] ? 'ok' : 'bad'}">${api.esc(x)}</span>`).join(' <b>→</b> ') || '<span class="muted">Твій ланцюг з’явиться тут</span>'}</div>`;
      box.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { const x = b.dataset.x; if (!pick.includes(x)) pick.push(x); draw(); });
      rd.set([['Ланок', pick.length + ' з ' + c.length], ['Результат', ok ? '✅ Правильно!' : pick.length === c.length ? '❌ Є помилка' : '—']]);
      api.state = { ok, n: c.length };
    }
    shuffleDeck(); draw();
    return { destroy() {} };
  });

  /* ============ 5. Серце: серцевий цикл, пульс, хвилинний об'єм ============ */
  reg('heart', (stage, panel, cfg, api) => {
    const st = H.canvas(stage, 580, 360); let bpm = cfg.bpm || 70, sv = cfg.sv || 70, t = 0;
    const rd = H.readout(panel, 'Робота серця');
    const sl = H.slider(panel, { label: 'Пульс', min: 40, max: 190, step: 5, value: bpm, unit: 'уд./хв' }, v => { bpm = v; });
    H.slider(panel, { label: 'Ударний об’єм', min: 40, max: 120, step: 5, value: sv, unit: 'мл' }, v => { sv = v; });
    H.buttons(panel, [['😴 Сон', () => set(55)], ['🧍 Спокій', () => set(72)], ['🏃 Біг', () => set(150)]]);
    function set(v) { bpm = v; sl.set(v); }
    H.note(panel, H.rt('Серцевий цикл у спокої ≈ **0,8 с**: передсердя 0,1 с, шлуночки 0,3 с, пауза 0,4 с. Коли пульс зростає, найбільше скорочується **пауза**.'));
    const stop = H.loop(dt => {
      t += dt; const T = 60 / bpm, sA = .1 * Math.min(1, T / .8) , sV = Math.max(.2, .3 * Math.min(1, Math.sqrt(T / .8))), pause = Math.max(0, T - sA - sV), ph = (t % T);
      const phase = ph < sA ? 0 : ph < sA + sV ? 1 : 2;
      const { ctx } = st; st.clear('#fff');
      const k = phase === 1 ? .82 : 1, ka = phase === 0 ? .82 : 1;
      ctx.save(); ctx.translate(150, 170);
      ctx.fillStyle = phase === 0 ? '#FCA5A5' : '#FECACA'; ctx.beginPath(); ctx.ellipse(-40, -60, 42 * ka, 34 * ka, 0, 0, 7); ctx.ellipse(40, -60, 42 * ka, 34 * ka, 0, 0, 7); ctx.fill();
      ctx.fillStyle = phase === 1 ? '#DC2626' : '#EF4444'; ctx.beginPath(); ctx.moveTo(-85 * k, -25); ctx.quadraticCurveTo(-90 * k, 60 * k, 0, 120 * k); ctx.quadraticCurveTo(90 * k, 60 * k, 85 * k, -25); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(0, 100 * k); ctx.stroke();
      text(ctx, 'ПП', -40, -55, { align: 'center', bold: true, color: '#7F1D1D' }); text(ctx, 'ЛП', 40, -55, { align: 'center', bold: true, color: '#7F1D1D' });
      text(ctx, 'ПШ', -38, 40, { align: 'center', bold: true, color: '#fff' }); text(ctx, 'ЛШ', 38, 40, { align: 'center', bold: true, color: '#fff' });
      ctx.restore();
      const names = ['Скорочення передсердь', 'Скорочення шлуночків', 'Загальна пауза'];
      text(ctx, names[phase], 150, 330, { align: 'center', bold: true, size: 16, color: [C.orange, C.red, C.blue][phase] });
      const bx = 310, by = 60, bw = 250; let x = bx;
      [[sA, C.orange, 'П'], [sV, C.red, 'Ш'], [pause, C.blue, 'пауза']].forEach(([d, c, l]) => { const w = d / T * bw; ctx.fillStyle = c; ctx.fillRect(x, by, w, 34); if (w > 24) text(ctx, l, x + w / 2, by + 22, { align: 'center', color: '#fff', bold: true, size: 12 }); x += w; });
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx + ph / T * bw, by - 8); ctx.lineTo(bx + ph / T * bw, by + 42); ctx.stroke();
      text(ctx, 'Цикл: ' + fmt(T, 2) + ' с', bx, by - 14, { bold: true });
      ctx.strokeStyle = C.green; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 250; i++) { const tt = t - (250 - i) / 100, q = ((tt % T) + T) % T; const y = q < .04 ? -40 * Math.sin(q / .04 * Math.PI) : q < .12 ? 8 * Math.sin((q - .04) / .08 * Math.PI) : 0; i ? ctx.lineTo(bx + i, 220 + y) : ctx.moveTo(bx, 220 + y); } ctx.stroke();
      text(ctx, 'пульсова хвиля', bx, 290, { size: 11, color: C.mute });
      const mv = bpm * sv / 1000;
      rd.set([['Пульс', bpm + ' уд./хв'], ['Тривалість циклу', fmt(T, 2) + ' с'], ['Пауза', fmt(pause, 2) + ' с'], ['Хвилинний об’єм', fmt(mv, 1) + ' л/хв']]);
      api.state = { bpm, sv, T, mv };
    });
    return { destroy() { stop(); st.destroy(); } };
  });

  /* ============ 6. Групи крові: сумісність донора й реципієнта ============ */
  reg('bloodtype', (stage, panel, cfg, api) => {
    const G = ['0', 'A', 'B', 'AB'], NM = { '0': 'I (0)', A: 'II (A)', B: 'III (B)', AB: 'IV (AB)' };
    let don = '0', rec = 'A', dRh = '-', rRh = '+', rh = cfg.rh !== false;
    const box = document.createElement('div'); box.className = 'bt-box'; stage.appendChild(box);
    const rd = H.readout(panel, 'Результат');
    H.seg(panel, { label: 'Донор', options: G.map(g => [g, NM[g]]), value: don }, v => { don = v; draw(); });
    if (rh) H.seg(panel, { label: 'Резус донора', options: [['+', 'Rh⁺'], ['-', 'Rh⁻']], value: dRh }, v => { dRh = v; draw(); });
    H.seg(panel, { label: 'Реципієнт', options: G.map(g => [g, NM[g]]), value: rec }, v => { rec = v; draw(); });
    if (rh) H.seg(panel, { label: 'Резус реципієнта', options: [['+', 'Rh⁺'], ['-', 'Rh⁻']], value: rRh }, v => { rRh = v; draw(); });
    H.note(panel, H.rt('Еритроцити донора не повинні мати антигенів (**A**, **B**, **Rh**), яких немає в реципієнта. У сучасній медицині переливають кров **тієї самої групи**.'));
    const ok = (d, r) => [...(d === '0' ? '' : d)].every(a => r.includes(a));
    function cellsSVG(g, r, bad) { let s = ''; for (let i = 0; i < 9; i++) { const x = 20 + (i % 3) * 40 + (bad ? (i % 2) * 8 : 0), y = 20 + Math.floor(i / 3) * 34 + (bad ? 6 : 0); s += `<circle cx="${x}" cy="${y}" r="15" fill="#EF4444" stroke="#991B1B"/>`; s += `<text x="${x}" y="${y + 4}" font-size="9" text-anchor="middle" fill="#fff">${g === '0' ? '' : g}${r === '+' ? '·Rh' : ''}</text>`; } return `<svg viewBox="0 0 140 110" width="150">${s}</svg>`; }
    function draw() {
      const good = ok(don, rec) && (!rh || dRh === '-' || rRh === '+'), same = don === rec && (!rh || dRh === rRh);
      let grid = '<table class="bt-grid"><tr><th>донор ↓ / реципієнт →</th>' + G.map(g => `<th>${NM[g]}</th>`).join('') + '</tr>';
      G.forEach(d => { grid += `<tr><th>${NM[d]}</th>` + G.map(r => `<td class="${ok(d, r) ? 'y' : 'n'}${d === don && r === rec ? ' cur' : ''}">${ok(d, r) ? '✓' : '✗'}</td>`).join('') + '</tr>'; });
      grid += '</table>';
      box.innerHTML = `<div class="bt-row"><div><b>Донор</b><br>${cellsSVG(don, rh ? dRh : '', !good)}<br>${NM[don]}${rh ? (dRh === '+' ? ' Rh⁺' : ' Rh⁻') : ''}</div><div class="bt-arrow">${good ? '➡️' : '⛔'}</div><div><b>Реципієнт</b><br><div class="bt-res ${good ? 'y' : 'n'}">${good ? (same ? 'Ідеально: та сама група' : 'Сумісно (за таблицею)') : 'Аглютинація — склеювання еритроцитів!'}</div>${NM[rec]}${rh ? (rRh === '+' ? ' Rh⁺' : ' Rh⁻') : ''}</div></div>` + grid;
      rd.set([['Донор', NM[don] + (rh ? ' ' + (dRh === '+' ? 'Rh⁺' : 'Rh⁻') : '')], ['Реципієнт', NM[rec] + (rh ? ' ' + (rRh === '+' ? 'Rh⁺' : 'Rh⁻') : '')], ['Сумісність', good ? 'так' : 'ні']]);
      api.state = { don, rec, good };
    }
    draw(); return { destroy() { box.remove(); } };
  });
})();
