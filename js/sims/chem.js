/* Симуляції з хімії (7–9 кл.): будова атома, Періодична таблиця, формули, рівняння, розчини, ознаки реакцій, pH.
   Усе малюється власним кодом, без зовнішніх ресурсів. Дані — у data/sims/chem*.js (cfg). */
(function () {
  const { reg, H } = window.Sims;
  const { fmt, text, rrect } = H;
  const C = { ink: '#1F2340', mute: '#6B6F8E', brand: '#4F46E5', red: '#E5484D', green: '#16A34A', orange: '#F59E0B', blue: '#2563EB', violet: '#8B5CF6', gray: '#CBD5E1', water: '#BFDBFE' };
  /* Z: [символ, назва, Ar, тип (m — металічний, n — неметалічний, s — напівметалічний), група, період] */
  const EL = [null,
    ['H', 'Гідроген', 1, 'n', 1, 1], ['He', 'Гелій', 4, 'n', 18, 1],
    ['Li', 'Літій', 7, 'm', 1, 2], ['Be', 'Берилій', 9, 'm', 2, 2], ['B', 'Бор', 11, 's', 13, 2], ['C', 'Карбон', 12, 'n', 14, 2], ['N', 'Нітроген', 14, 'n', 15, 2], ['O', 'Оксиген', 16, 'n', 16, 2], ['F', 'Флуор', 19, 'n', 17, 2], ['Ne', 'Неон', 20, 'n', 18, 2],
    ['Na', 'Натрій', 23, 'm', 1, 3], ['Mg', 'Магній', 24, 'm', 2, 3], ['Al', 'Алюміній', 27, 'm', 13, 3], ['Si', 'Силіцій', 28, 's', 14, 3], ['P', 'Фосфор', 31, 'n', 15, 3], ['S', 'Сульфур', 32, 'n', 16, 3], ['Cl', 'Хлор', 35.5, 'n', 17, 3], ['Ar', 'Аргон', 40, 'n', 18, 3],
    ['K', 'Калій', 39, 'm', 1, 4], ['Ca', 'Кальцій', 40, 'm', 2, 4], ['Sc', 'Скандій', 45, 'm', 3, 4], ['Ti', 'Титан', 48, 'm', 4, 4], ['V', 'Ванадій', 51, 'm', 5, 4], ['Cr', 'Хром', 52, 'm', 6, 4], ['Mn', 'Манган', 55, 'm', 7, 4], ['Fe', 'Ферум', 56, 'm', 8, 4], ['Co', 'Кобальт', 59, 'm', 9, 4], ['Ni', 'Нікол', 59, 'm', 10, 4], ['Cu', 'Купрум', 64, 'm', 11, 4], ['Zn', 'Цинк', 65, 'm', 12, 4],
    ['Ga', 'Галій', 70, 'm', 13, 4], ['Ge', 'Германій', 73, 's', 14, 4], ['As', 'Арсен', 75, 's', 15, 4], ['Se', 'Селен', 79, 'n', 16, 4], ['Br', 'Бром', 80, 'n', 17, 4], ['Kr', 'Криптон', 84, 'n', 18, 4]];
  const BYSYM = {}; EL.forEach((e, z) => { if (e) BYSYM[e[0]] = z; });
  const TYPE_NAME = { m: 'металічний', n: 'неметалічний', s: 'напівметалічний' };
  const TYPE_COL = { m: '#E2E8F0', n: '#FEF3C7', s: '#DBEAFE' };
  const ATOM_COL = { H: '#F8FAFC', C: '#334155', N: '#3B82F6', O: '#EF4444', S: '#FACC15', Cl: '#22C55E', Na: '#A78BFA', K: '#C084FC', Ca: '#94A3B8', Mg: '#A3E635', Fe: '#B45309', Cu: '#F97316', Zn: '#94A3B8', Al: '#CBD5E1', P: '#FB923C', Si: '#A8A29E', Ba: '#4ADE80', Ag: '#E5E7EB', Br: '#991B1B', I: '#7C3AED', F: '#86EFAC', Li: '#C4B5FD', Mn: '#F472B6', Cr: '#2DD4BF', B: '#FDA4AF', Pb: '#64748B' };
  const shells = n => { const cap = [2, 8, 8, 18], out = []; for (const c of cap) { if (n <= 0) break; out.push(Math.min(n, c)); n -= c; } return out; };
  const sub = s => String(s).replace(/([A-Za-z)\]])(\d+)/g, (m, a, d) => a + d.replace(/\d/g, x => '₀₁₂₃₄₅₆₇₈₉'[x]));
  const unsub = s => s.replace(/[₀-₉]/g, d => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(d)));
  /* розбір формули: «Ca(OH)2», «CuSO4·5H2O» → {Ca:1,O:2,H:2} */
  function parse(f) {
    f = unsub(f).replace(/\s/g, '');
    const parts = f.split(/[·*]/); const tot = {};
    for (let p of parts) {
      let k = 1; const m0 = p.match(/^(\d+)(.*)$/); if (m0) { k = +m0[1]; p = m0[2]; }
      const st = [{}]; let i = 0;
      while (i < p.length) {
        const ch = p[i];
        if (ch === '(' || ch === '[') { st.push({}); i++; continue; }
        if (ch === ')' || ch === ']') { i++; let n = ''; while (/\d/.test(p[i] || '')) n += p[i++]; const g = st.pop(), top = st[st.length - 1]; for (const e in g) top[e] = (top[e] || 0) + g[e] * (+n || 1); continue; }
        const m = p.slice(i).match(/^([A-Z][a-z]?)(\d*)/); if (!m) { i++; continue; }
        const top = st[st.length - 1]; top[m[1]] = (top[m[1]] || 0) + (+m[2] || 1); i += m[0].length;
      }
      for (const e in st[0]) tot[e] = (tot[e] || 0) + st[0][e] * k;
    }
    return tot;
  }
  const add = (a, b, k = 1) => { for (const e in b) a[e] = (a[e] || 0) + b[e] * k; return a; };
  const ar = s => { const z = BYSYM[s]; if (z) return EL[z][2]; return { Ba: 137, Ag: 108, I: 127, Pb: 207, Hg: 201, Au: 197, Sn: 119 }[s] || 0; };
  const mr = f => { const c = parse(f); let m = 0; for (const e in c) m += ar(e) * c[e]; return m; };
  function ball(ctx, x, y, r, sym) {
    const col = ATOM_COL[sym] || '#E0E7FF';
    const g = ctx.createRadialGradient(x - r * .35, y - r * .35, r * .2, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(1, col);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; ctx.stroke();
    text(ctx, sym, x, y + 4, { align: 'center', bold: true, size: Math.max(10, r * .8), color: ['C', 'Fe', 'Br', 'I', 'Pb'].includes(sym) ? '#fff' : C.ink });
  }
  window.ChemData = { EL, BYSYM, parse, mr, sub };

  /* ============ 1. Конструктор атома: протони й електрони → елемент, йон ============ */
  reg('atom', (stage, panel, cfg, api) => {
    const st = H.canvas(stage, 560, 400); let Z = cfg.Z || 6, e = cfg.e != null ? cfg.e : Z, t = 0;
    const rd = H.readout(panel, 'Що вийшло');
    const sz = H.slider(panel, { label: 'Протони (заряд ядра)', min: 1, max: cfg.max || 20, step: 1, value: Z }, v => { Z = v; if (lock.get()) { e = Z; se.set(e); } });
    const se = H.slider(panel, { label: 'Електрони', min: 0, max: (cfg.max || 20) + 2, step: 1, value: e }, v => { e = v; lock.set(false); });
    const lock = H.check(panel, { label: 'Нейтральний атом (електронів = протонів)', value: e === Z }, v => { if (v) { e = Z; se.set(e); } });
    H.note(panel, H.rt('💡 Хімічний елемент визначає **заряд ядра**. Якщо електронів менше — це **катіон**, більше — **аніон**.'));
    const stop = H.loop(dt => {
      t += dt; const { ctx } = st; st.clear('#fff'); const cx = 280, cy = 200;
      const sh = shells(e); sh.forEach((n, i) => {
        const R = 60 + i * 42; ctx.strokeStyle = '#C7D2FE'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        for (let k = 0; k < n; k++) { const a = t * (0.9 - i * .18) + k * 2 * Math.PI / n; const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
          ctx.fillStyle = C.blue; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); text(ctx, '−', x, y + 4, { align: 'center', bold: true, color: '#fff', size: 12 }); }
      });
      const g = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, 34); g.addColorStop(0, '#FCA5A5'); g.addColorStop(1, C.red);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 32, 0, 7); ctx.fill(); text(ctx, '+' + Z, cx, cy + 7, { align: 'center', bold: true, color: '#fff', size: 20 });
      const el = EL[Z]; const q = Z - e;
      text(ctx, el ? `${el[0]} — ${el[1]}` : '?', 20, 34, { bold: true, size: 20 });
      const qs = q === 0 ? 'атом (заряд 0)' : (q > 0 ? `катіон ${el ? el[0] : ''}${q > 1 ? q : ''}+` : `аніон ${el ? el[0] : ''}${-q > 1 ? -q : ''}−`);
      text(ctx, qs, 20, 60, { size: 15, color: q === 0 ? C.green : q > 0 ? C.red : C.blue, bold: true });
      text(ctx, 'шари: ' + (sh.join(', ') || '—'), 20, 385, { size: 12, color: C.mute });
      rd.set([['Елемент', el ? `${el[1]} (${el[0]}), № ${Z}` : '—'], ['Протонів / електронів', `${Z} / ${e}`], ['Заряд частинки', q === 0 ? '0' : (q > 0 ? '+' : '−') + Math.abs(q)], ['Частинка', q === 0 ? 'атом' : q > 0 ? 'катіон' : 'аніон']]);
      api.state = { Z, e, q, sym: el && el[0] };
    });
    return { destroy() { stop(); st.destroy(); } };
  });

  /* ============ 2. Періодична таблиця (1–4 періоди): вивчення і пошук ============ */
  reg('ptable', (stage, panel, cfg, api) => {
    let sel = cfg.Z || 0, mode = 'learn', quiz = null, score = 0, tries = 0;
    const box = H.el('div', 'pt-box'); stage.appendChild(box);
    const rd = H.readout(panel, 'Елемент');
    H.seg(panel, { label: 'Режим', options: [['learn', '📖 Вивчаю'], ['find', '🎯 Знайди елемент']], value: mode }, v => { mode = v; if (mode === 'find') newQ(); else quiz = null; draw(); });
    const qn = H.note(panel, ''); qn.hidden = true;
    const clues = cfg.clues || ['sym', 'name', 'num', 'pg'];
    function newQ() {
      const z = H.rnd(1, cfg.max || 20); const e = EL[z]; const k = H.pick(clues);
      const t = k === 'sym' ? `Знайди елемент із символом **${e[0]}**` : k === 'name' ? `Знайди **${e[1]}**` : k === 'num' ? `Знайди елемент із зарядом ядра **+${z}**` : `Знайди елемент: **${e[5]}-й період, ${e[4]}-а група**`;
      quiz = { z, t };
    }
    function draw() {
      const max = cfg.max || 36;
      let h = '<div class="pt-grid">';
      for (let z = 1; z <= max; z++) { const e = EL[z]; h += `<button type="button" class="pt-cell ${sel === z ? 'on' : ''}" style="grid-column:${e[4]};grid-row:${e[5]};background:${TYPE_COL[e[3]]}" data-z="${z}"><small>${z}</small><b>${e[0]}</b><i>${e[1]}</i></button>`; }
      for (let g = 1; g <= 18; g++) h += `<span class="pt-g" style="grid-column:${g};grid-row:5">${g}</span>`;
      h += '</div><div class="pt-leg"><span style="background:#E2E8F0"></span>металічні <span style="background:#FEF3C7"></span>неметалічні <span style="background:#DBEAFE"></span>напівметалічні</div>';
      box.innerHTML = h;
      box.querySelectorAll('.pt-cell').forEach(b => b.onclick = () => {
        const z = +b.dataset.z; sel = z;
        if (mode === 'find' && quiz) { tries++; if (z === quiz.z) { score++; b.classList.add('ok'); qn.innerHTML = `✅ Так! ${EL[z][1]} (${EL[z][0]}). Рахунок: ${score} з ${tries}`; setTimeout(() => { newQ(); paintQ(); draw(); }, 700); }
          else { qn.innerHTML = `❌ Це ${EL[z][1]} (${EL[z][0]}). ${api.rt(quiz.t)}. Рахунок: ${score} з ${tries}`; } }
        draw();
      });
      const e = EL[sel];
      rd.set(e ? [['Назва, символ', `${e[1]}, ${e[0]}`], ['Порядковий номер', sel], ['Заряд ядра / електронів', `+${sel} / ${sel}`], ['Ar', fmt(e[2], 1)], ['Період, група', `${e[5]}, ${e[4]}`], ['Тип', TYPE_NAME[e[3]]]] : [['Обери елемент', '👆']]);
      api.state = { Z: sel, score, tries };
      paintQ();
    }
    function paintQ() { qn.hidden = mode !== 'find'; if (mode === 'find' && quiz && !/Рахунок/.test(qn.innerHTML)) qn.innerHTML = '🎯 ' + api.rt(quiz.t); else if (mode === 'find' && quiz) qn.innerHTML = '🎯 ' + api.rt(quiz.t) + ` · рахунок ${score} з ${tries}`; }
    draw();
    return { destroy() {} };
  });

  /* ============ 3. Формули: склад молекули, індекси й коефіцієнти, Mr і масові частки ============ */
  reg('formula', (stage, panel, cfg, api) => {
    const st = H.canvas(stage, 580, 360); const items = cfg.items || [['H2O', 'вода'], ['CO2', 'вуглекислий газ'], ['O2', 'кисень']];
    let fi = 0, k = 1;
    const rd = H.readout(panel, 'Склад');
    H.select(panel, { label: 'Речовина', options: items.map(([f, n], i) => [i, `${sub(f)} — ${n}`]) }, v => { fi = +v; draw(); });
    H.slider(panel, { label: 'Коефіцієнт (кількість молекул)', min: 1, max: cfg.maxK || 4, step: 1, value: 1 }, v => { k = v; draw(); });
    H.note(panel, H.rt(cfg.mass ? '💡 Mr = сума Ar усіх атомів у молекулі; w(E) = n·Ar(E) / Mr · 100 %.' : '💡 **Індекс** — кількість атомів у молекулі, **коефіцієнт** — кількість молекул.'));
    function draw() {
      const [f, name] = items[fi]; const c = parse(f); const { ctx } = st; st.clear('#fff');
      const atoms = []; for (const e in c) for (let i = 0; i < c[e]; i++) atoms.push(e);
      const per = Math.ceil(Math.sqrt(atoms.length)), r = Math.max(9, Math.min(22, 70 / per));
      const cols = Math.min(k, 4), cw = 560 / cols;
      for (let m = 0; m < k; m++) {
        const ox = 10 + (m % cols) * cw + cw / 2, oy = 150 + Math.floor(m / cols) * 0;
        ctx.fillStyle = '#F5F3FF'; rrect(ctx, ox - cw / 2 + 6, 40, cw - 12, 240, 16); ctx.fill();
        atoms.forEach((e, i) => { const a = i / atoms.length * 2 * Math.PI; const R = atoms.length > 1 ? Math.min(cw / 2 - 30, 18 + atoms.length * 5) : 0; ball(ctx, ox + R * Math.cos(a), oy + R * Math.sin(a), r, e); });
      }
      text(ctx, (k > 1 ? k : '') + sub(f) + ' — ' + name, 290, 28, { align: 'center', bold: true, size: 18 });
      const tot = add({}, c, k); const M = mr(f);
      text(ctx, 'Усього атомів: ' + Object.values(tot).reduce((a, b) => a + b, 0), 290, 320, { align: 'center', size: 14, color: C.mute });
      const rows = Object.keys(c).map(e => [`${e} (${(EL[BYSYM[e]] || [, e])[1]})`, `${c[e]} у молекулі · ${tot[e]} усього` + (cfg.mass ? ` · w = ${fmt(c[e] * ar(e) / M * 100, 1)} %` : '')]);
      if (cfg.mass) rows.push(['Mr', `${Object.keys(c).map(e => (c[e] > 1 ? c[e] + '·' : '') + ar(e)).join(' + ')} = ${fmt(M, 1)}`]);
      rd.set(rows);
      api.state = { f, k, c, tot, Mr: M, n: Object.values(tot).reduce((a, b) => a + b, 0) };
    }
    st.onfit = draw; draw();
    return { destroy() { st.destroy(); } };
  });

  /* ============ 4. Урівнювання рівнянь: терези атомів ============ */
  reg('balance', (stage, panel, cfg, api) => {
    const eqs = cfg.eqs || [{ l: ['H2', 'O2'], r: ['H2O'] }]; let ei = 0, k = [], solved = 0;
    const box = H.el('div', 'bal-box'); stage.appendChild(box); const st = H.canvas(stage, 560, 170);
    const rd = H.readout(panel, 'Атоми');
    H.select(panel, { label: 'Рівняння', options: eqs.map((q, i) => [i, `${i + 1}. ${q.l.map(sub).join(' + ')} → ${q.r.map(sub).join(' + ')}`]) }, v => { ei = +v; reset(); });
    H.buttons(panel, [['↺ Скинути коефіцієнти', () => reset(), 'light'], ['💡 Підказка', () => hint(), 'light']]);
    const hn = H.note(panel, H.rt('➕➖ Змінюй коефіцієнти, доки атомів кожного елемента зліва і справа не стане порівну. Індекси змінювати не можна!'));
    function reset() { k = eqs[ei].l.concat(eqs[ei].r).map(() => 1); draw(); }
    function tally() { const q = eqs[ei], L = {}, R = {}; q.l.forEach((f, i) => add(L, parse(f), k[i])); q.r.forEach((f, i) => add(R, parse(f), k[q.l.length + i])); return { L, R }; }
    function hint() { const { L, R } = tally(); const e = Object.keys(Object.assign({}, L, R)).find(x => (L[x] || 0) !== (R[x] || 0)); hn.innerHTML = e ? `💡 Не збігається **${e}**: зліва ${L[e] || 0}, справа ${R[e] || 0}. Почни з елемента, що трапляється лише у двох формулах.` : '✅ Уже урівняно!'; hn.innerHTML = api.rt(hn.innerHTML); }
    function draw() {
      const q = eqs[ei], all = q.l.concat(q.r);
      box.innerHTML = `<div class="bal-eq">${all.map((f, i) => `${i === q.l.length ? '<span class="bal-arr">→</span>' : i ? '<span class="bal-plus">+</span>' : ''}<span class="bal-term"><span class="bal-k"><button type="button" data-i="${i}" data-d="1">▲</button><b>${k[i] > 1 ? k[i] : '·'}</b><button type="button" data-i="${i}" data-d="-1">▼</button></span><span class="bal-f">${sub(f)}</span></span>`).join('')}</div>${q.name ? `<p class="muted c">${api.rt(q.name)}</p>` : ''}`;
      box.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const i = +b.dataset.i; k[i] = Math.max(1, Math.min(9, k[i] + +b.dataset.d)); draw(); });
      const { L, R } = tally(); const els = Object.keys(Object.assign({}, L, R)); const ok = els.every(e => L[e] === R[e]);
      const mL = Object.keys(L).reduce((s, e) => s + L[e] * ar(e), 0), mR = Object.keys(R).reduce((s, e) => s + R[e] * ar(e), 0);
      const { ctx } = st; st.clear('#fff'); const tilt = Math.max(-0.25, Math.min(0.25, (mR - mL) / Math.max(mL, mR, 1) * 0.8));
      ctx.save(); ctx.translate(280, 70); ctx.rotate(tilt); ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-200, 0); ctx.lineTo(200, 0); ctx.stroke();
      [[-200, L, 'Реагенти'], [200, R, 'Продукти']].forEach(([x, S, t]) => { ctx.fillStyle = ok ? '#DCFCE7' : '#EEF2FF'; rrect(ctx, x - 80, 8, 160, 54, 10); ctx.fill(); text(ctx, t, x, 26, { align: 'center', size: 11, color: C.mute }); text(ctx, Object.keys(S).map(e => e + ':' + S[e]).join('  '), x, 50, { align: 'center', bold: true, size: 15 }); });
      ctx.restore(); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(280, 70); ctx.lineTo(260, 160); ctx.lineTo(300, 160); ctx.closePath(); ctx.fill();
      text(ctx, ok ? '✅ Урівняно! Маси рівні' : '⚖️ Ще не урівняно', 280, 166, { align: 'center', bold: true, color: ok ? C.green : C.orange, size: 14 });
      rd.set(els.map(e => [e, `${L[e] || 0} → ${R[e] || 0}`, (L[e] || 0) === (R[e] || 0) ? 'ok' : 'bad']).concat([['Маса (у.о.)', `${fmt(mL, 1)} → ${fmt(mR, 1)}`]]));
      if (ok && !q._done) { q._done = 1; solved++; }
      api.state = { ok, k: k.slice(), solved, eq: ei };
    }
    st.onfit = () => draw(); reset();
    return { destroy() { st.destroy(); } };
  });

  /* ============ 5. Готуємо розчин: масова частка ============ */
  reg('solution', (stage, panel, cfg, api) => {
    const st = H.canvas(stage, 560, 380); let ms = cfg.ms || 20, mw = cfg.mw || 180;
    const solute = cfg.solute || 'цукор', col = cfg.color || '#FDE68A';
    const rd = H.readout(panel, 'Розчин');
    H.slider(panel, { label: `Маса речовини (${solute})`, min: 0, max: cfg.maxS || 100, step: cfg.stepS || 1, value: ms, unit: 'г' }, v => { ms = v; draw(); });
    H.slider(panel, { label: 'Маса води', min: 0, max: cfg.maxW || 500, step: cfg.stepW || 5, value: mw, unit: 'г' }, v => { mw = v; draw(); });
    H.note(panel, H.rt('💡 w = m(речовини) / m(розчину) · 100 %, де m(розчину) = m(речовини) + m(води).'));
    function draw() {
      const { ctx } = st; st.clear('#fff'); const m = ms + mw, w = m ? ms / m * 100 : 0;
      const bx = 170, by = 340, bw = 220, bh = 260; const lvl = Math.min(1, m / ((cfg.maxW || 500) + (cfg.maxS || 100)));
      const a = Math.min(.95, .15 + w / 40); ctx.fillStyle = col; ctx.globalAlpha = a; ctx.fillRect(bx + 3, by - lvl * bh, bw - 6, lvl * bh - 3); ctx.globalAlpha = 1;
      ctx.fillStyle = C.water; ctx.globalAlpha = .45; ctx.fillRect(bx + 3, by - lvl * bh, bw - 6, lvl * bh - 3); ctx.globalAlpha = 1;
      for (let i = 0; i < Math.min(60, ms); i++) { const x = bx + 12 + ((i * 53) % (bw - 24)), y = by - 8 - ((i * 37) % Math.max(8, lvl * bh - 16)); ctx.fillStyle = 'rgba(180,83,9,.35)'; ctx.fillRect(x, y, 3, 3); }
      ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx, by - bh - 10); ctx.lineTo(bx, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by - bh - 10); ctx.stroke();
      text(ctx, `w = ${fmt(w, 1)} %`, 280, 40, { align: 'center', bold: true, size: 24, color: C.brand });
      text(ctx, `${fmt(ms, 0)} г ${solute} + ${fmt(mw, 0)} г води = ${fmt(m, 0)} г розчину`, 280, 368, { align: 'center', size: 13, color: C.mute });
      rd.set([['m(речовини)', fmt(ms, 1) + ' г'], ['m(води)', fmt(mw, 1) + ' г'], ['m(розчину)', fmt(m, 1) + ' г'], ['w(речовини)', fmt(w, 2) + ' %'], ['w(води)', fmt(m ? 100 - w : 0, 2) + ' %']]);
      api.state = { ms, mw, m, w };
    }
    st.onfit = draw; draw();
    return { destroy() { st.destroy(); } };
  });

  /* ============ 6. Лабораторія реакцій: ознаки (газ, осад, колір, світло, тепло) ============ */
  reg('react', (stage, panel, cfg, api) => {
    const st = H.canvas(stage, 560, 380); const P = cfg.pairs || [];
    let pi = 0, t = -1, parts = [], seen = {};
    const rd = H.readout(panel, 'Спостереження');
    H.select(panel, { label: 'Дослід', options: P.map((p, i) => [i, p.name]) }, v => { pi = +v; t = -1; parts = []; draw0(); });
    H.buttons(panel, [['🧪 Злити / почати реакцію', () => { t = 0; parts = []; seen[pi] = 1; }, 'brand'], ['↺ Знову', () => { t = -1; parts = []; }, 'light']]);
    H.note(panel, H.rt('👀 Спостерігай: чи виділяється газ, утворюється осад, змінюється колір, виділяється світло чи теплота?'));
    const lerp = (a, b, k) => { const pa = a.match(/\w\w/g).map(x => parseInt(x, 16)), pb = b.match(/\w\w/g).map(x => parseInt(x, 16)); return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
    function draw0() { const p = P[pi]; rd.set([['Реагенти', api.rt(p.a)], ['Ознака', '—'], ['Пояснення', '—']]); }
    const stop = H.loop(dt => {
      const p = P[pi]; if (!p) return; const { ctx } = st; st.clear('#fff');
      const bx = 200, by = 330, bw = 160, bh = 200; const k = t < 0 ? 0 : Math.min(1, t / 2.5);
      let c0 = p.c0 || '#DBEAFE', c1 = p.c1 || c0; const col = lerp(c0.slice(1), c1.slice(1), k);
      if (t >= 0) t += dt;
      /* ємність із доливанням */
      if (t < 0) { ctx.fillStyle = p.cb || '#FEF9C3'; ctx.save(); ctx.translate(420, 90); ctx.rotate(-0.5); ctx.fillRect(-20, -40, 40, 70); ctx.restore(); text(ctx, api.esc(p.b || ''), 430, 40, { align: 'center', size: 12, color: C.mute }); }
      ctx.fillStyle = col; ctx.fillRect(bx + 3, by - bh * .6, bw - 6, bh * .6 - 3);
      if (p.sign === 'gas' && t >= 0 && t < 6) { if (Math.random() < .5) parts.push({ x: bx + 15 + Math.random() * (bw - 30), y: by - 6, r: 2 + Math.random() * 4 }); }
      if (p.sign === 'ppt' && t >= 0 && t < 4) { if (Math.random() < .6) parts.push({ x: bx + 10 + Math.random() * (bw - 20), y: by - bh * .6 + 4, r: 2 + Math.random() * 2, s: 1 }); }
      parts.forEach(q => { if (q.s) { q.y = Math.min(by - 5 - Math.random() * 3, q.y + 40 * dt); ctx.fillStyle = p.pc || '#F8FAFC'; ctx.strokeStyle = 'rgba(0,0,0,.25)'; } else { q.y -= 60 * dt; ctx.strokeStyle = '#64748B'; ctx.fillStyle = 'rgba(255,255,255,.7)'; } ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 7); ctx.fill(); ctx.stroke(); });
      parts = parts.filter(q => q.s || q.y > by - bh * .6);
      if (p.sign === 'light' && t >= 0 && t < 5) { const g = ctx.createRadialGradient(280, by - 140, 5, 280, by - 140, 120); g.addColorStop(0, 'rgba(255,240,150,' + (0.9 - t / 6) + ')'); g.addColorStop(1, 'rgba(255,240,150,0)'); ctx.fillStyle = g; ctx.fillRect(140, 60, 280, 260); }
      ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx, by - bh); ctx.lineTo(bx, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by - bh); ctx.stroke();
      const temp = (p.dT || 0) * k + 20; ctx.fillStyle = '#F1F5F9'; rrect(ctx, 80, 130, 16, 190, 8); ctx.fill(); ctx.fillStyle = C.red; const hh = 20 + (temp - 0) * 1.6; rrect(ctx, 84, 316 - hh, 8, hh, 4); ctx.fill(); text(ctx, fmt(temp, 0) + ' °C', 88, 120, { align: 'center', bold: true, size: 12 });
      text(ctx, api.esc(p.a || ''), 280, 360, { align: 'center', size: 13, color: C.mute });
      if (t > 2.5) { const SN = { gas: 'виділяється газ', ppt: 'утворюється осад', color: 'змінюється колір', light: 'виділяється світло', heat: 'виділяється теплота', cold: 'поглинається теплота', none: 'видимих змін немає' }; rd.set([['Реагенти', api.rt(p.a)], ['Ознака', SN[p.sign] || p.sign], ['Пояснення', api.rt(p.ex || '')]]); api.state = { sign: p.sign, seen: Object.keys(seen).length, i: pi }; }
    });
    draw0();
    return { destroy() { stop(); st.destroy(); } };
  });

  /* ============ 7. Шкала pH та індикатори ============ */
  reg('ph', (stage, panel, cfg, api) => {
    const st = H.canvas(stage, 560, 340); const S = cfg.items || [['Лимонний сік', 2.2], ['Оцет', 2.9], ['Чиста вода', 7], ['Мильний розчин', 10], ['Розчин соди', 8.5], ['Нашатир', 11.5]];
    let si = 0, ind = 'univ';
    const IND = { univ: ['Універсальний', ph => ['#DC2626', '#EA580C', '#F59E0B', '#FACC15', '#A3E635', '#22C55E', '#16A34A', '#14B8A6', '#0EA5E9', '#2563EB', '#4F46E5', '#7C3AED', '#6D28D9', '#581C87'][Math.max(0, Math.min(13, Math.round(ph) - 1))]], litmus: ['Лакмус', ph => ph < 5 ? '#DC2626' : ph > 8 ? '#2563EB' : '#8B5CF6'], phen: ['Фенолфталеїн', ph => ph < 8.2 ? '#F8FAFC' : '#EC4899'], mo: ['Метиловий оранжевий', ph => ph < 3.1 ? '#DC2626' : ph < 4.4 ? '#F97316' : '#FACC15'] };
    const rd = H.readout(panel, 'Результат');
    H.select(panel, { label: 'Розчин', options: S.map((s, i) => [i, s[0]]) }, v => { si = +v; draw(); });
    H.seg(panel, { label: 'Індикатор', options: Object.keys(IND).filter(k => !cfg.only || cfg.only.includes(k)).map(k => [k, IND[k][0]]), value: ind }, v => { ind = v; draw(); });
    function draw() {
      const [n, ph] = S[si]; const { ctx } = st; st.clear('#fff'); const c = IND[ind][1](ph);
      ctx.fillStyle = c; ctx.fillRect(223, 150, 114, 140); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(220, 60); ctx.lineTo(220, 292); ctx.lineTo(340, 292); ctx.lineTo(340, 60); ctx.stroke();
      for (let i = 0; i < 14; i++) { ctx.fillStyle = IND.univ[1](i + 1); ctx.fillRect(30 + i * 36, 20, 36, 20); text(ctx, i + 1, 48 + i * 36, 54, { align: 'center', size: 11 }); }
      const x = 30 + (ph - 0.5) * 36; ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x - 7, 6); ctx.lineTo(x + 7, 6); ctx.fill();
      text(ctx, n, 280, 318, { align: 'center', bold: true, size: 15 });
      const env = ph < 6.5 ? 'кисле' : ph > 7.5 ? 'лужне' : 'нейтральне';
      rd.set([['pH', fmt(ph, 1)], ['Середовище', env], ['Забарвлення', IND[ind][0] + ': <span style="display:inline-block;width:18px;height:12px;background:' + c + ';border:1px solid #999"></span>']]);
      api.state = { ph, env, ind };
    }
    st.onfit = draw; draw();
    return { destroy() { st.destroy(); } };
  });

  /* ============ 8. Задачник за рівнянням: маса продукту (кількість речовини) ============ */
  reg('stoich', (stage, panel, cfg, api) => {
    const st = H.canvas(stage, 560, 300); const R = cfg.r || { eq: '2Mg + O2 = 2MgO', a: 'Mg', ka: 2, b: 'MgO', kb: 2 };
    let m = cfg.m || 12;
    const rd = H.readout(panel, 'Розрахунок');
    H.slider(panel, { label: `Маса ${sub(R.a)}`, min: cfg.min || 1, max: cfg.max || 100, step: cfg.step || 1, value: m, unit: 'г' }, v => { m = v; draw(); });
    H.note(panel, H.rt('💡 n = m / M; за рівнянням n(продукту) = n(реагенту) · k(продукту) / k(реагенту); m = n · M.'));
    function draw() {
      const Ma = mr(R.a), Mb = mr(R.b), n = m / Ma, nb = n * R.kb / R.ka, mb = nb * Mb; const { ctx } = st; st.clear('#fff');
      text(ctx, sub(R.eq), 280, 40, { align: 'center', bold: true, size: 20 });
      const box = (x, t1, t2, c) => { ctx.fillStyle = c; rrect(ctx, x, 80, 150, 120, 14); ctx.fill(); text(ctx, t1, x + 75, 120, { align: 'center', bold: true, size: 16 }); text(ctx, t2, x + 75, 150, { align: 'center', size: 13 }); };
      box(30, sub(R.a), `${fmt(m, 1)} г · ${fmt(n, 3)} моль`, '#EEF2FF'); box(380, sub(R.b), `${fmt(mb, 1)} г · ${fmt(nb, 3)} моль`, '#DCFCE7');
      H.arrow(ctx, 190, 140, 370, 140, C.brand, 4); text(ctx, `× ${R.kb}/${R.ka}`, 280, 130, { align: 'center', bold: true, color: C.brand });
      text(ctx, `M(${sub(R.a)}) = ${fmt(Ma, 1)} г/моль   M(${sub(R.b)}) = ${fmt(Mb, 1)} г/моль`, 280, 250, { align: 'center', size: 13, color: C.mute });
      rd.set([['n(' + sub(R.a) + ')', fmt(n, 3) + ' моль'], ['n(' + sub(R.b) + ')', fmt(nb, 3) + ' моль'], ['m(' + sub(R.b) + ')', fmt(mb, 2) + ' г']]);
      api.state = { m, n, nb, mb };
    }
    st.onfit = draw; draw();
    return { destroy() { st.destroy(); } };
  });
})();
