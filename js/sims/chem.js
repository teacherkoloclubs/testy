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


})();
