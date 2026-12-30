/* =====================================================================
   Ігри для 5–9 класів («Арена»). Зміст береться з уроку: js/arena/mine.js.
   5–6 класи: квест-карта, детектив, ланцюжок, битва знань, кросворд.
   7–9 класи: «Знавець», брейн-ринг, логічна сітка, дебати, ескейп-рум, кросворд на час.
   Arena.menu(box, o), Arena.play(box, o, kind); o = { uid, course, lid, cls, href(kind), menuHref, stars, onStars(kind, best) }
   ===================================================================== */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\^\{(.+?)\}/g, '<sup>$1</sup>').replace(/_\{(.+?)\}/g, '<sub>$1</sub>');
  const plain = s => ArenaMine.plain(s), norm = s => ArenaMine.norm(s);
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const uniq = (a, f) => { const s = new Set(); return a.filter(x => { const k = f(x); if (s.has(k)) return false; s.add(k); return true; }); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d >= 2 && d <= 4 && (h < 12 || h > 14) ? b : c; };
  const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const LS = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('arena:' + k)); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('arena:' + k, JSON.stringify(v)); } catch (e) { /* немає місця */ } } };

  const META = {
    parkour: { i: '🏝️', n: 'Паркур знань', a: '3D-пригода: біжи небесними островами, стрибай через пастки й відчиняй брами відповідями.' },
    robots: { i: '🤖', n: 'Арена роботів', a: 'Командний бій 3 на 3: збирай енергоядра, а відповідями збільшуй рахунок своєї команди.' },
    garden: { i: '🌻', n: 'Сад знань', a: 'Захисти сад від шкідників: відповідай, і рослини ростимуть, а між іграми покращуй їхні сорти.' },
    hedge: { i: '🦔', n: 'Летючі їжачки', a: 'Рогатка, фортеці й справжня фізика: відповідай, заряджай їжачків з уміннями та збивай Хмуриків.' },
    quest: { i: '🗺️', n: 'Квест-карта розділу', a: 'Пливи від острова до острова. Кожен острів — урок розділу з трьома випробуваннями.' },
    detective: { i: '🕵️', n: 'Детектив', a: 'Впізнай поняття за підказками. Що менше підказок відкриєш, то більше балів.' },
    chain: { i: '🔗', n: 'Ланцюжок', a: 'З’єднай ланки в правильній послідовності.' },
    battle: { i: '⚔️', n: 'Битва знань', a: 'Обирай силу удару: складніше питання б’є сильніше, але й ризик більший.' },
    cross: { i: '🧩', n: 'Кросворд', a: 'Терміни уроку в кросворді, щоразу новому.' },
    expert: { i: '🎓', n: 'Знавець', a: '12 питань, що складнішають, три підказки й дві незгоряльні позначки.' },
    blitz: { i: '⚡', n: 'Брейн-ринг на час', a: '60 секунд. Серія правильних відповідей множить бали.' },
    grid: { i: '🔢', n: 'Логічна сітка', a: 'Судоку з понять: у рядку, стовпці й квадраті поняття не повторюються.' },
    debate: { i: '⚖️', n: 'Дебати', a: 'Обери позицію, наведи найсильніші аргументи й розпізнай хибні.' },
    escape: { i: '🔐', n: 'Ескейп-рум', a: 'Чотири замки, чотири частини слова-ключа — і двері відчинено.' },
    crosst: { i: '⏱️', n: 'Кросворд на час', a: 'Більший кросворд із секундоміром і особистим рекордом.' }
  };
  const starsHtml = n => `<span class="ar-stars" aria-label="${n} з 3 зірок">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>`;

  /* ---------- питання з варіантами: спільне для ігор ---------- */
  function ask(box, q, o, cb) {
    const multi = Array.isArray(q.c), tf = q.ok != null, ord = tf ? [0, 1] : shuffle(q.a.map((_, i) => i));
    const opts = tf ? ['✔ Правда', '✘ Неправда'] : q.a, right = i => tf ? (i === 0) === q.ok : multi ? q.c.includes(i) : i === q.c;
    box.innerHTML = `<div class="ar-q"><div class="ar-qt">${q.e ? `<span class="ar-e">${esc(q.e)}</span>` : ''}<h3>${rt(q.q)}</h3></div>${multi ? `<p class="ar-sub">Познач усі правильні відповіді</p>` : ''}
      <div class="ar-opts ${tf ? 'two' : ''}">${ord.map((i, n) => `<button type="button" class="ar-opt" data-i="${i}">${tf ? '' : `<kbd>${n + 1}</kbd>`}<span>${rt(opts[i])}</span></button>`).join('')}</div>
      ${multi ? '<div class="ar-row"><button type="button" class="btn brand" data-ok>Готово</button></div>' : ''}<div class="ar-fb" aria-live="polite"></div></div>`;
    let over = false; const btn = [...box.querySelectorAll('.ar-opt')], fb = box.querySelector('.ar-fb');
    const end = good => { if (over) return; over = true;
      btn.forEach(b => { const i = +b.dataset.i; b.disabled = true; if (right(i)) b.classList.add('good'); else if (b.classList.contains('sel')) b.classList.add('bad'); });
      const go = () => cb(good);
      if (o.fast) { setTimeout(go, good ? 350 : 900); return; }
      fb.innerHTML = `<div class="ar-note ${good ? 'ok' : 'no'}"><b>${good ? 'Правильно' : 'Неправильно'}.</b> ${q.ex ? rt(q.ex) : good ? '' : 'Правильну відповідь виділено зеленим.'}</div><button type="button" class="btn brand" data-next>${o.next || 'Далі'}</button>`;
      const n = fb.querySelector('[data-next]'); n.onclick = go; n.focus({ preventScroll: true }); };
    btn.forEach(b => b.onclick = () => { if (over) return; if (multi) { b.classList.toggle('sel'); return; } b.classList.add('sel'); end(right(+b.dataset.i)); });
    const ok = box.querySelector('[data-ok]'); if (ok) ok.onclick = () => { const s = btn.filter(b => b.classList.contains('sel')).map(b => +b.dataset.i); if (!s.length) return; end(s.length === q.c.length && s.every(right)); };
    return { half() { const w = shuffle(btn.filter(b => !right(+b.dataset.i))).slice(0, Math.max(1, btn.length - 2)); w.forEach(b => { b.disabled = true; b.classList.add('off'); }); },
      key(n) { const b = btn[n - 1]; if (b && !b.disabled) b.click(); } };
  }
  /* питання «що відповідає терміну» з пар */
  const pairQ = (p, pool) => { const D = uniq(pool.filter(x => norm(x.d) !== norm(p.d) && norm(x.t) !== norm(p.t)), x => norm(x.d)).slice(0, 3); return D.length < 2 ? null : { q: `${p.h && !p.def ? plain(p.h) + ': ' : ''}«${plain(p.t)}» — це…`, a: [p.d].concat(D.map(x => x.d)), c: 0 }; };
  const keys = f => { const h = e => { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; f(e); }; document.addEventListener('keydown', h); return () => document.removeEventListener('keydown', h); };

  const PLAY = {};

  /* ================= 5–6: КВЕСТ-КАРТА ================= */
  PLAY.quest = (st, M, api) => {
    const me = M.lessons.indexOf(M.lesson), N = Math.min(8, M.lessons.length), a0 = clamp(me - 3, 0, M.lessons.length - N), L = M.lessons.slice(a0, a0 + N), key = ['quest', api.uid, M.course.id, M.sec.n].join(':');
    const S = LS.get(key, {}), PX = i => 90 + (i % 4) * 190, PY = i => { const r = Math.floor(i / 4); return 92 + r * 170 + (i % 2 ? 34 : 0); }, X = i => Math.floor(i / 4) % 2 ? 840 - PX(i) - 90 : PX(i);
    const open = i => a0 + i === 0 || a0 + i === me || S[L[i].id] > 0 || (i > 0 && S[L[i - 1].id] > 0);
    const map = msg => {
      const H2 = N > 4 ? 400 : 230; let last = 0; L.forEach((l, i) => { if (S[l.id] > 0) last = i; }); if (!S[L[last].id]) last = me - a0;
      const road = L.map((_, i) => `${i ? 'L' : 'M'}${X(i)} ${PY(i)}`).join(' ');
      st.innerHTML = `<div class="ar-map"><svg viewBox="0 0 750 ${H2}" role="group" aria-label="Карта розділу"><rect width="750" height="${H2}" rx="22" fill="#CDEBFA"/>
        ${Array.from({ length: 16 }, (_, k) => `<path d="M${(k * 137) % 700 + 10} ${(k * 83) % (H2 - 40) + 24}q8 -7 16 0t16 0" fill="none" stroke="#9FD3EC" stroke-width="3" stroke-linecap="round"/>`).join('')}
        <path d="${road}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="3 14" stroke-linecap="round"/>
        ${L.map((l, i) => { const o = open(i), s = S[l.id] || 0; return `<g class="ar-isl ${o ? 'open' : ''}" data-i="${i}" ${o ? `tabindex="0" role="button" aria-label="Урок ${l.n}: ${esc(l.title)}"` : ''} transform="translate(${X(i)} ${PY(i)})"><title>${esc(l.title)}</title>
          <ellipse cx="0" cy="22" rx="58" ry="24" fill="${o ? '#F6DFA4' : '#D9DEE8'}"/><ellipse cx="0" cy="12" rx="44" ry="20" fill="${s ? '#6CC27A' : o ? '#93D49C' : '#BEC6D4'}"/>
          <text y="12" text-anchor="middle" font-size="30">${o ? esc(l.emoji || '📘') : '🔒'}</text><text y="60" text-anchor="middle" font-size="14" font-weight="800" fill="#1B3A57">Урок ${l.n}</text><text y="78" text-anchor="middle" font-size="16" fill="#E79A0B" letter-spacing="2">${'★'.repeat(s)}<tspan fill="#fff">${'★'.repeat(3 - s)}</tspan></text></g>`; }).join('')}
        <g transform="translate(${X(last) - 54} ${PY(last) - 20})"><path d="M-16 8h32l-7 11h-18z" fill="#B4552D"/><path d="M0 6V-20l16 20z" fill="#fff" stroke="#B4552D" stroke-width="2"/></g></svg></div>
        <p class="ar-sub">${msg || 'Обери відкритий острів. Щоб відкрити наступний, пройди попередній.'}</p>`;
      st.querySelectorAll('.ar-isl.open').forEach(g => { g.onclick = () => isle(+g.dataset.i); g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); isle(+g.dataset.i); } }; });
    };
    const isle = i => {
      const l = L[i], o = ArenaMine.stuff(l), Q = shuffle(o.qs), P = shuffle(o.pairs), pq = P.length > 3 ? pairQ(P[0], P) : null;
      const T = [Q[0], pq || o.tf[0] && pick(o.tf) || Q[1], Q[2] || Q[1]].filter(Boolean); let k = 0, bad = 0;
      const step = () => { if (k >= T.length) { const s = clamp(3 - bad, 0, 3); if (s > (S[l.id] || 0)) { S[l.id] = s; LS.set(key, S); } if (l === M.lesson) api.save(s);
          const all = L.every(x => S[x.id] > 0); if (all && s) return api.done(Math.round(L.reduce((a, x) => a + S[x.id], 0) / L.length), 'Усі острови на карті пройдено.');
          return map(s ? `<b>Острів «${esc(l.title)}» пройдено.</b> ${starsHtml(s)}${i + 1 < N ? ' Наступний острів відкрито.' : ''}` : `<b>Острів не здався.</b> Повтори урок «${esc(l.title)}» і спробуй ще раз.`); }
        st.innerHTML = `<div class="ar-bar"><b>${esc(l.emoji || '')} ${esc(l.title)}</b><span>Випробування ${k + 1} з ${T.length}</span></div><div class="ar-in"></div>`;
        ask(st.querySelector('.ar-in'), T[k], {}, ok => { if (!ok) bad++; k++; step(); }); };
      step(); };
    map();
  };

  /* ================= 5–6: ДЕТЕКТИВ ================= */
  PLAY.detective = (st, M, api) => {
    const ownT = shuffle(M.terms.filter(p => p.l === M.lesson)), T = ownT.concat(shuffle(M.terms.filter(p => p.l !== M.lesson))).slice(0, 5); let k = 0, sum = 0; const max = T.length * 4;
    const next = () => { if (k >= T.length) return api.done(sum >= max * 0.7 ? 3 : sum >= max * 0.5 ? 2 : sum >= max * 0.25 ? 1 : 0, `Розкрито справ: ${T.length}. Балів: ${sum} з ${max}.`);
      const p = T[k], sus = shuffle([p].concat(shuffle(M.terms.filter(x => x !== p)).slice(0, 5))), t = plain(p.t), w = t.split(/\s+/).length, len = t.replace(/[^\p{L}\p{N}]/gu, '').length;
      const hasL = new Set(sus.map(x => x.l)).size > 1;
      const C = [`У назві ${w} ${plural(w, 'слово', 'слова', 'слів')}, разом ${len} ${plural(len, 'знак', 'знаки', 'знаків')} без пробілів.`, hasL ? `Слід веде до уроку «${esc(p.l.title)}».` : `Остання літера чи знак назви — «${esc(t.slice(-1))}».`, `Назва починається на «${esc(t[0].toUpperCase())}».`, `${p.h && !p.def ? esc(plain(p.h)) + ': ' : ''}<b>${rt(p.d)}</b>`];
      let n = 1; const out = new Set();
      const draw = () => { st.innerHTML = `<div class="ar-bar"><b>Справа ${k + 1} з ${T.length}</b><span>За розкриття зараз: ${5 - n} ${plural(5 - n, 'бал', 'бали', 'балів')} · усього ${sum}</span></div>
          <div class="ar-clues">${C.map((c, i) => i < n ? `<div class="ar-clue"><small>Доказ ${i + 1}</small>${c}</div>` : `<div class="ar-clue shut"><small>Доказ ${i + 1}</small>запечатано</div>`).join('')}</div>
          <div class="ar-row"><button type="button" class="btn light" data-more ${n >= 4 ? 'disabled' : ''}>🔎 Відкрити ще доказ (−1 бал)</button></div><h4 class="ar-h">Хто це або що це?</h4>
          <div class="ar-sus">${sus.map((x, i) => `<button type="button" class="ar-card" data-i="${i}" ${out.has(i) ? 'disabled' : ''}>${rt(x.t)}</button>`).join('')}</div><div class="ar-fb" aria-live="polite"></div>`;
        st.querySelector('[data-more]').onclick = () => { n++; draw(); };
        st.querySelectorAll('.ar-card').forEach(b => b.onclick = () => { const x = sus[+b.dataset.i];
          if (x === p) { sum += 5 - n; finish(true); } else { out.add(+b.dataset.i); if (n >= 4) finish(false); else { n++; draw(); st.querySelector('.ar-fb').innerHTML = `<div class="ar-note no">«${rt(x.t)}» — ні, алібі підтверджено. Відкрито ще один доказ.</div>`; } } }); };
      const finish = ok => { st.querySelectorAll('.ar-card,[data-more]').forEach(b => { b.disabled = true; if (b.dataset.i != null && sus[+b.dataset.i] === p) b.classList.add('good'); });
        st.querySelector('.ar-fb').innerHTML = `<div class="ar-note ${ok ? 'ok' : 'no'}"><b>${ok ? 'Справу розкрито' : 'Цього разу не вийшло'}.</b> ${rt(p.t)} — ${rt(p.d)}</div><button type="button" class="btn brand" data-n>${k + 1 < T.length ? 'Наступна справа' : 'Підсумок'}</button>`;
        const b = st.querySelector('[data-n]'); b.onclick = () => { k++; next(); }; b.focus({ preventScroll: true }); };
      draw(); };
    next();
  };

  /* ================= 5–6: ЛАНЦЮЖОК ================= */
  PLAY.chain = (st, M, api) => {
    const O = M.orders.filter(o => new Set(o.items.map(norm)).size === o.items.length).slice(0, 3); let k = 0, bad = 0, links = 0;
    const next = () => { if (k >= O.length) return api.done(bad === 0 ? 3 : bad <= Math.ceil(links * 0.25) ? 2 : bad <= Math.ceil(links * 0.6) ? 1 : 0, bad ? `Помилок: ${bad}.` : 'Жодної помилки.');
      const o = O[k], pool = shuffle(o.items.map((_, i) => i)), got = []; links += o.items.length;
      const draw = (msg, no) => { const full = got.length === o.items.length;
        st.innerHTML = `<div class="ar-bar"><b>${rt(o.h)}</b><span>Ланцюжок ${k + 1} з ${O.length}</span></div>
          <div class="ar-chain">${o.items.map((_, i) => got[i] != null ? `<div class="ar-link on"><i>${i + 1}</i>${rt(o.items[got[i]])}</div>` : `<div class="ar-link"><i>${i + 1}</i>${i === got.length ? 'обери ланку' : ''}</div>`).join('')}</div>
          <div class="ar-sus">${pool.filter(i => !got.includes(i)).map(i => `<button type="button" class="ar-card" data-i="${i}">${rt(o.items[i])}</button>`).join('')}</div>
          <div class="ar-fb" aria-live="polite">${msg ? `<div class="ar-note ${no ? 'no' : 'ok'}">${msg}</div>` : ''}${full ? `<button type="button" class="btn brand" data-n>${k + 1 < O.length ? 'Наступний ланцюжок' : 'Підсумок'}</button>` : ''}</div>`;
        st.querySelectorAll('.ar-card').forEach(b => b.onclick = () => { const i = +b.dataset.i; if (i === got.length) { got.push(i); draw(got.length === o.items.length ? '<b>Ланцюжок з’єднано.</b>' : ''); } else { bad++; draw(`«${rt(o.items[i])}» стоїть пізніше. Що має бути ${got.length ? 'після «' + rt(o.items[got[got.length - 1]]) + '»' : 'першим'}?`, 1); } });
        const n = st.querySelector('[data-n]'); if (n) { n.onclick = () => { k++; next(); }; n.focus({ preventScroll: true }); } };
      draw(); };
    next();
  };

  /* ================= 5–6: БИТВА ЗНАНЬ ================= */
  const HERO = '<svg viewBox="0 0 120 130" aria-hidden="true"><path d="M26 124c0-34 12-50 34-50s34 16 34 50z" fill="#3E63DD"/><circle cx="60" cy="46" r="27" fill="#FFD9B8"/><path d="M32 44c-3-28 16-36 30-36 18 0 30 14 26 34-8-12-20-16-34-15-10 0-16 6-22 17z" fill="#5B3A29"/><circle cx="50" cy="48" r="3.4" fill="#1B1640"/><circle cx="71" cy="48" r="3.4" fill="#1B1640"/><path d="M52 60q8 7 16 0" stroke="#1B1640" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M8 78l26-6v26q-8 14-20 18Q6 104 8 78z" fill="#FFC53D" stroke="#B97A00" stroke-width="3"/><path d="M14 90l14-3" stroke="#B97A00" stroke-width="3"/></svg>';
  const FOE = '<svg viewBox="0 0 120 130" aria-hidden="true"><rect x="28" y="72" width="64" height="46" rx="10" fill="#7A8399"/><rect x="42" y="84" width="36" height="18" rx="4" fill="#2A2F45"/><path d="M46 93h7l4-6 6 12 4-6h7" stroke="#52E5A3" stroke-width="2.5" fill="none"/><rect x="24" y="24" width="72" height="44" rx="14" fill="#98A2B8"/><rect x="34" y="34" width="52" height="24" rx="10" fill="#2A2F45"/><circle cx="50" cy="46" r="6" fill="#FF6B6B"/><circle cx="71" cy="46" r="6" fill="#FF6B6B"/><path d="M60 24V10" stroke="#7A8399" stroke-width="4"/><circle cx="60" cy="8" r="6" fill="#FFC53D"/><rect x="10" y="78" width="16" height="30" rx="8" fill="#98A2B8"/><rect x="94" y="78" width="16" height="30" rx="8" fill="#98A2B8"/></svg>';
  PLAY.battle = (st, M, api) => {
    const D = { a: shuffle(M.own.tf).concat(shuffle(M.past.tf)), b: shuffle(M.own.qs).concat(shuffle(M.past.qs)), c: shuffle(M.own.multi).concat(shuffle(M.past.multi)) }, n = { a: 0, b: 0, c: 0 };
    const K = { a: ['⚔️ Удар', 'правда чи неправда', 2, 1], b: ['🔥 Сильний удар', 'питання з варіантами', 3, 2], c: ['⚡ Суперудар', 'кілька правильних', 5, 3] }; let me = 10, foe = 14, row = 0, shield = false;
    const bar = (v, m, c) => `<div class="ar-hp"><i style="width:${v / m * 100}%;background:${c}"></i><b>${v}</b></div>`;
    const draw = (hit, msg) => { st.innerHTML = `<div class="ar-arena"><div class="ar-f ${hit === 'me' ? 'hit' : ''}">${HERO}<b>Ти${shield ? ' 🛡' : ''}</b>${bar(me, 10, '#2BB673')}</div><div class="ar-vs">${msg || 'Обери удар'}</div><div class="ar-f ${hit === 'foe' ? 'hit' : ''}">${FOE}<b>Залізний розумник</b>${bar(foe, 14, '#E5484D')}</div></div><div class="ar-in"></div>`;
      if (me <= 0 || foe <= 0) { api.wait(900, () => api.done(foe > 0 ? 0 : me >= 8 ? 3 : me >= 4 ? 2 : 1, foe > 0 ? 'Цього разу переміг робот. Повтори урок і кинь виклик знову.' : `Перемога! У тебе лишилося ${me} ${plural(me, 'життя', 'життя', 'життів')}.`)); return; }
      const box = st.querySelector('.ar-in'); box.innerHTML = `<div class="ar-moves">${['a', 'b', 'c'].filter(k => D[k].length).map(k => `<button type="button" class="ar-move" data-k="${k}"><b>${K[k][0]}</b><small>${K[k][1]}</small><span>−${K[k][2]} роботу · ризик −${K[k][3]}</span></button>`).join('')}</div><p class="ar-sub">Три правильні відповіді поспіль дають щит 🛡: він відіб’є один удар.</p>`;
      box.querySelectorAll('.ar-move').forEach(b => b.onclick = () => { const k = b.dataset.k, q = D[k][n[k]++ % D[k].length]; ask(box, q, { next: 'До бою' }, ok => {
        if (ok) { row++; foe = Math.max(0, foe - K[k][2]); let m = `Влучно! −${K[k][2]}`; if (row % 3 === 0 && !shield) { shield = true; m += '<br>Щит готовий'; } draw('foe', m); }
        else { row = 0; if (shield) { shield = false; draw('', 'Щит відбив удар'); } else { me = Math.max(0, me - K[k][3]); draw('me', `Робот відповів −${K[k][3]}`); } } }); }); };
    draw();
  };

  /* ================= КРОСВОРД ================= */
  function layout(words, n) {
    let best = null;
    for (let tr = 0; tr < 60; tr++) {
      const W = shuffle(words.slice(0, n + 8)).sort((a, b) => b.w.length - a.w.length + (Math.random() - 0.5) * 4), g = new Map(), P = [], k = (x, y) => x + ',' + y;
      const can = (w, x, y, dx, dy) => { let c = 0; if (g.has(k(x - dx, y - dy)) || g.has(k(x + dx * w.length, y + dy * w.length))) return -1;
        for (let i = 0; i < w.length; i++) { const X = x + dx * i, Y = y + dy * i, v = g.get(k(X, Y)); if (v) { if (v.ch !== w[i] || v[dx ? 'h' : 'v']) return -1; c++; } else if (g.has(k(X + dy, Y + dx)) || g.has(k(X - dy, Y - dx))) return -1; } return c; };
      const put = (o, x, y, dx, dy) => { for (let i = 0; i < o.w.length; i++) { const q = k(x + dx * i, y + dy * i), v = g.get(q) || { ch: o.w[i] }; v[dx ? 'h' : 'v'] = 1; g.set(q, v); } P.push({ o, x, y, dx, dy }); };
      const size = () => { const xs = [...g.keys()].map(q => +q.split(',')[0]), ys = [...g.keys()].map(q => +q.split(',')[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; };
      put(W[0], 0, 0, 1, 0);
      for (let pass = 0; pass < 2; pass++) for (const o of W) { if (P.length >= n) break; if (P.some(p => p.o === o)) continue; let bb = null;
        for (const [q, v] of g) for (let i = 0; i < o.w.length; i++) if (o.w[i] === v.ch) for (const [dx, dy] of [[1, 0], [0, 1]]) { const [X, Y] = q.split(',').map(Number), x = X - dx * i, y = Y - dy * i, c = can(o.w, x, y, dx, dy); if (c < 1) continue;
          const s = size(), w = Math.max(s[1], x + dx * (o.w.length - 1)) - Math.min(s[0], x) + 1, h = Math.max(s[3], y + dy * (o.w.length - 1)) - Math.min(s[2], y) + 1; if (w > 15 || h > 14) continue; const sc = c * 12 - w * h / 9 + Math.random(); if (!bb || sc > bb.sc) bb = { sc, x, y, dx, dy }; }
        if (bb) put(o, bb.x, bb.y, bb.dx, bb.dy); }
      const s = size(), area = (s[1] - s[0] + 1) * (s[3] - s[2] + 1), sc = P.length * 100 - area; if (!best || sc > best.sc) best = { sc, P: P.map(p => Object.assign(p, { x: p.x - s[0], y: p.y - s[2] })), W: s[1] - s[0] + 1, H: s[3] - s[2] + 1 };
    }
    best.P.sort((a, b) => a.y - b.y || a.x - b.x); let num = 0; const at = {}; best.P.forEach(p => { const k = p.x + ',' + p.y; p.n = at[k] = at[k] || ++num; }); return best;
  }
  const crossword = timed => (st, M, api) => {
    const own = M.cross.filter(x => x.l === M.lesson), pool = own.concat(M.cross.filter(x => x.l !== M.lesson)), n = Math.min(timed ? 11 : 8, pool.length), G = layout(pool, n), cell = {}, rec = api.rec; let hints = 0, cur = G.P[0], pos = 0, t = 0, end = false;
    G.P.forEach(p => { p.cells = [...p.o.w].map((ch, i) => { const k = (p.x + p.dx * i) + ',' + (p.y + p.dy * i); return cell[k] = cell[k] || { ch, v: '', x: p.x + p.dx * i, y: p.y + p.dy * i, k }; }); p.cells[0].n = p.n; });
    const list = dx => G.P.filter(p => p.dx === dx).map(p => `<button type="button" class="ar-cl" data-p="${G.P.indexOf(p)}"><b>${p.n}.</b> ${esc(p.o.c)} <small>(${p.o.w.length})</small></button>`).join('');
    st.innerHTML = `<div class="ar-bar"><b data-done></b><span data-t></span></div><div class="ar-cw"><div class="ar-gridw"><div class="ar-cwg" style="--c:${G.W}">${Object.values(cell).map(c => `<button type="button" tabindex="-1" class="ar-cc" data-k="${c.k}" style="grid-column:${c.x + 1};grid-row:${c.y + 1}">${c.n ? `<sup>${c.n}</sup>` : ''}<span></span></button>`).join('')}</div>
        <input class="ar-hid" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-label="Введення літер"><div class="ar-now" aria-live="polite"></div><div class="ar-row"><button type="button" class="btn light sm" data-h>💡 Відкрити літеру</button></div></div>
      <div class="ar-cls"><h4>По горизонталі</h4>${list(1) || '—'}<h4>По вертикалі</h4>${list(0) || '—'}</div></div>`;
    const inp = st.querySelector('.ar-hid'), el = k => st.querySelector(`.ar-cc[data-k="${k}"]`), won = p => p.cells.every(c => c.v === c.ch);
    const paint = () => { Object.values(cell).forEach(c => { const e = el(c.k); e.lastElementChild.textContent = c.v; e.className = 'ar-cc' + (c.lock ? ' lock' : '') + (cur.cells.includes(c) ? ' cur' : '') + (cur.cells[pos] === c ? ' pos' : ''); });
      st.querySelectorAll('.ar-cl').forEach(b => { const p = G.P[+b.dataset.p]; b.classList.toggle('on', p === cur); b.classList.toggle('ok', won(p)); });
      st.querySelector('.ar-now').innerHTML = `<b>${cur.n}. ${cur.dx ? 'горизонталь' : 'вертикаль'}</b> ${esc(cur.o.c)}`; st.querySelector('[data-done]').textContent = `Слів: ${G.P.filter(won).length} з ${G.P.length}`; };
    const sel = (p, i) => { cur = p; pos = i != null ? i : Math.max(0, p.cells.findIndex(c => !c.lock && !c.v)); paint(); inp.focus({ preventScroll: true }); };
    const check = () => { G.P.forEach(p => { if (won(p)) p.cells.forEach(c => c.lock = 1); }); if (cur.cells.every(c => c.v) && !won(cur)) { cur.cells.forEach(c => { if (!c.lock && c.v !== c.ch) el(c.k).animate([{ background: '#FFB4B4' }, { background: '#fff' }], 900); }); }
      if (!end && G.P.every(won)) { end = true; paint(); const N2 = G.P.length, lim = N2 * 22; let s = hints === 0 ? 3 : hints <= Math.ceil(N2 / 2) ? 2 : 1; if (timed && t > lim * 1.6) s = Math.min(s, 2); let m = `Підказок: ${hints}.`;
        if (timed) { const b = rec.get('t' + 0, null); if (!hints && (b == null || t < b)) { rec.set('t' + 0, Math.round(t)); m += ` Час ${mmss(t)} — твій новий рекорд.`; } else m += ` Час ${mmss(t)}${b != null ? ', рекорд ' + mmss(b) : ''}.`; } api.wait(900, () => api.done(s, m)); }
      else if (won(cur)) { const nx = G.P.find(p => !won(p)); if (nx) sel(nx); } };
    const type = ch => { const c = cur.cells[pos]; ch = ch.toUpperCase(); if (!c || !/[А-ЩЬЮЯЄІЇҐA-Z]/.test(ch)) return; if (!c.lock) c.v = ch; const nx = cur.cells.findIndex((q, i) => i > pos && !q.lock); if (nx > 0) pos = nx; paint(); check(); };
    inp.oninput = () => { [...inp.value].forEach(type); inp.value = ''; };
    inp.onkeydown = e => { const mv = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (e.key === 'Backspace') { e.preventDefault(); const c = cur.cells[pos]; if (c.v && !c.lock) c.v = ''; else { pos = Math.max(0, pos - 1); if (!cur.cells[pos].lock) cur.cells[pos].v = ''; } paint(); } else if (mv) { e.preventDefault(); pos = clamp(pos + mv, 0, cur.cells.length - 1); paint(); } else if (e.key === 'Enter') { e.preventDefault(); const L2 = G.P.filter(p => !won(p)); if (L2.length) sel(L2[(L2.indexOf(cur) + 1) % L2.length]); } };
    st.querySelectorAll('.ar-cc').forEach(b => b.onclick = () => { const c = cell[b.dataset.k], P = G.P.filter(p => p.cells.includes(c)), p = P.length > 1 && P.includes(cur) && cur.cells[pos] === c ? P.find(q => q !== cur) : P.includes(cur) ? cur : P[0]; sel(p, p.cells.indexOf(c)); });
    st.querySelectorAll('.ar-cl').forEach(b => b.onclick = () => sel(G.P[+b.dataset.p]));
    st.querySelector('[data-h]').onclick = () => { if (end) return; let c = cur.cells[pos]; if (!c || c.v === c.ch) c = cur.cells.find(q => q.v !== q.ch); if (!c) return; hints++; c.v = c.ch; c.lock = 1; const nx = cur.cells.findIndex(q => !q.lock && !q.v); if (nx >= 0) pos = nx; paint(); check(); if (!end) inp.focus({ preventScroll: true }); };
    if (timed) api.tick(250, () => { if (end) return; t += 0.25; const b = rec.get('t0', null); st.querySelector('[data-t]').textContent = `⏱ ${mmss(t)}${b != null ? ' · рекорд ' + mmss(b) : ''}`; });
    paint();
  };
  PLAY.cross = crossword(false); PLAY.crosst = crossword(true);

  /* ================= 7–9: ЗНАВЕЦЬ ================= */
  PLAY.expert = (st, M, api) => {
    const own = shuffle(M.own.qs), past = shuffle(M.past.qs), mul = shuffle(M.own.multi).concat(shuffle(M.past.multi)); const take = (...S) => { for (const a of S) if (a.length) return a.shift(); return null; };
    const Q = []; for (let i = 0; i < 12; i++) { const q = i < 5 ? take(own, past) : i < 9 ? take(past, own) : take(mul, past, own); if (q) Q.push(q); }
    const N = Q.length, S1 = Math.ceil(N / 3), S2 = Math.ceil(N * 2 / 3), use = { half: 1, swap: 1, note: 1 }; let k = 0, h = null; const spare = () => take(past, own);
    const stars = n => n >= N ? 3 : n >= S2 ? 2 : n >= S1 ? 1 : 0;
    const note = q => { const o = ArenaMine.stuff(q.l), key = norm(q.q + ' ' + (Array.isArray(q.c) ? '' : q.a[q.c])).split(' ').filter(w => w.length > 4).map(w => w.slice(0, 5)); const cand = o.notes.concat(o.pairs.map(p => `**${plain(p.t)}** — ${plain(p.d)}`), o.tf.map(x => x.ok ? x.q : x.ex)).filter(x => x && x.length > 12);
      const sc = cand.map(x => { const n = norm(x); return [key.filter(w => n.includes(w)).length, x]; }).sort((a, b) => b[0] - a[0]); return sc.length && sc[0][0] ? sc.filter(x => x[0] >= Math.max(1, sc[0][0] - 1)).slice(0, 2).map(x => x[1]) : null; };
    const draw = () => { const q = Q[k], multi = Array.isArray(q.c);
      st.innerHTML = `<div class="ar-exp"><ol class="ar-lad" reversed>${Q.map((_, i) => N - 1 - i).map(i => `<li class="${i === k ? 'cur' : i < k ? 'ok' : ''} ${i + 1 === S1 || i + 1 === S2 || i + 1 === N ? 'safe' : ''}">${i + 1}${i + 1 === S1 ? ' ★' : i + 1 === S2 ? ' ★★' : i + 1 === N ? ' ★★★' : ''}</li>`).join('')}</ol>
        <div class="ar-main"><div class="ar-bar"><b>Питання ${k + 1} з ${N}</b><span class="ar-help"><button type="button" class="btn light sm" data-u="half" ${use.half && !multi ? '' : 'disabled'} title="Прибрати дві неправильні відповіді">50 : 50</button><button type="button" class="btn light sm" data-u="swap" ${use.swap ? '' : 'disabled'} title="Замінити питання">🔄 Заміна</button><button type="button" class="btn light sm" data-u="note" ${use.note ? '' : 'disabled'} title="Уривок із матеріалів уроку">📒 Конспект</button></span></div><div class="ar-in"></div><div class="ar-hint"></div>
        ${stars(k) ? `<div class="ar-row"><button type="button" class="btn light sm" data-stop>Зупинитися й забрати ${starsHtml(stars(k))}</button></div>` : ''}</div></div>`;
      h = ask(st.querySelector('.ar-in'), q, { next: 'Далі' }, ok => { if (!ok) return api.done(stars(k), `Правильних відповідей поспіль: ${k}. ${stars(k) ? 'Позначку збережено.' : `Перша позначка — після ${S1} питань.`}`); k++; if (k >= N) return api.done(3, `Усі ${N} питань. Звання «Знавець» твоє.`); draw(); });
      st.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { const u = b.dataset.u; if (st.querySelector('.ar-fb').innerHTML) return; if (u === 'half') { h.half(); use.half = 0; b.disabled = true; }
        if (u === 'swap') { const r = spare(); if (!r) { b.disabled = true; return; } use.swap = 0; Q[k] = r; draw(); }
        if (u === 'note') { const x = note(q); st.querySelector('.ar-hint').innerHTML = `<div class="ar-note">${x ? x.map(rt).join('<br>') : 'Саме про це в коротких нотатках уроку не йдеться. Підказку не витрачено.'}</div>`; if (x) { use.note = 0; b.disabled = true; } } });
      const s = st.querySelector('[data-stop]'); if (s) s.onclick = () => api.done(stars(k), `Правильних відповідей: ${k}. Вчасна зупинка — теж стратегія.`); };
    api.keys(e => { if (h && /^[1-6]$/.test(e.key)) h.key(+e.key); }); draw();
  };

  /* ================= 7–9: БРЕЙН-РИНГ ================= */
  PLAY.blitz = (st, M, api) => {
    const short = q => q.q.length <= 120 && q.a.every(x => plain(x).length <= 60), own = shuffle(M.own.tf.concat(M.own.qs.filter(short))), past = shuffle(M.past.tf.concat(M.past.qs.filter(short))); let D = shuffle(own.concat(past.slice(0, own.length))).concat(past.slice(own.length)); if (!D.length) D = M.all.qs;
    let i = 0, sc = 0, row = 0, top = 0, good = 0, all = 0, left = 60, on = false, h = null; const miss = [], best = api.rec.get('score', 0);
    st.innerHTML = `<div class="ar-start"><div class="ar-big">60</div><p>Відповідай якомога швидше. Кожні дві правильні відповіді поспіль піднімають множник: ×2, ×3, ×4, ×5. Помилка скидає його.</p>${best ? `<p class="ar-sub">Твій рекорд: ${best}</p>` : ''}<button type="button" class="btn brand" data-go>Почати</button></div>`;
    const mult = () => clamp(1 + Math.floor(row / 2), 1, 5);
    const fin = () => { on = false; const rec = sc > best; if (rec) api.rec.set('score', sc); api.done(sc >= 400 ? 3 : sc >= 220 ? 2 : sc >= 90 ? 1 : 0, `${sc} ${plural(sc, 'бал', 'бали', 'балів')}: ${good} з ${all}, найдовша серія ${top}.${rec ? ' Новий рекорд!' : ` Рекорд ${best}.`}`,
      miss.length ? `<details class="ar-miss"><summary>Повторити помилки (${miss.length})</summary>${uniq(miss, q => q.q).map(q => `<p>${rt(q.q)}<br><b>${q.ok != null ? (q.ok ? 'Правда' : 'Неправда') + (q.ex ? '. ' + rt(q.ex) : '') : rt(q.a[q.c])}</b></p>`).join('')}</details>` : ''); };
    const next = () => { if (!on) return; const q = D[i++ % D.length]; h = ask(st.querySelector('.ar-in'), q, { fast: 1 }, ok => { all++; if (ok) { sc += 10 * mult(); row++; good++; top = Math.max(top, row); } else { row = 0; miss.push(q); } hud(); next(); }); };
    const hud = () => { const e = st.querySelector('.ar-hud'); if (!e) return; e.innerHTML = `<b class="ar-sc">${sc}</b><span class="ar-x x${mult()}">×${mult()}</span><b class="${left <= 10 ? 'low' : ''}">${Math.ceil(left)} с</b>`; st.querySelector('.ar-time i').style.width = left / 60 * 100 + '%'; };
    st.querySelector('[data-go]').onclick = () => { st.innerHTML = '<div class="ar-dark"><div class="ar-hud"></div><div class="ar-time"><i></i></div><div class="ar-in"></div></div>'; on = true; hud(); next(); };
    api.tick(200, () => { if (!on) return; left -= 0.2; if (left <= 0) { left = 0; hud(); fin(); } else hud(); }); api.keys(e => { if (on && h && /^[1-6]$/.test(e.key)) h.key(+e.key); });
  };

  /* ================= 7–9: ЛОГІЧНА СІТКА ================= */
  const peers = (a, b) => a !== b && (a >> 2 === b >> 2 || a % 4 === b % 4 || (a >> 3 === b >> 3 && (a % 4) >> 1 === (b % 4) >> 1));
  function solve(g, lim) { const i = g.indexOf(null); if (i < 0) return 1; let n = 0; for (let v = 0; v < 4; v++) if (!g.some((x, j) => x === v && peers(i, j))) { const h = g.slice(); h[i] = v; n += solve(h, lim); if (n >= lim) break; } return n; }
  function board(keep) { const mk = (g, i) => { if (i === 16) return g; for (const v of shuffle([0, 1, 2, 3])) if (!g.some((x, j) => x === v && peers(i, j))) { const h = g.slice(); h[i] = v; const r = mk(h, i + 1); if (r) return r; } return null; };
    const sol = mk(Array(16).fill(null), 0), g = sol.slice(); let n = 16; for (const i of shuffle([...Array(16).keys()])) { if (n <= keep) break; const v = g[i]; g[i] = null; if (solve(g, 2) !== 1) g[i] = v; else n--; } return { sol, g }; }
  PLAY.grid = (st, M, api) => {
    const R = shuffle(M.sets4.filter(S => S[0].l === M.lesson)).concat(shuffle(M.sets4.filter(S => S[0].l !== M.lesson))).slice(0, 2); let k = 0, bad = 0, help = 0;
    const next = () => { if (k >= R.length) return api.done(bad + help === 0 ? 3 : bad + help <= 3 ? 2 : bad + help <= 7 ? 1 : 0, `Помилок: ${bad}, підказок: ${help}.`);
      const P = shuffle(R[k]).slice(0, 4), { sol, g } = board(k ? 6 : 8), giv = g.map(x => x != null); let cur = g.indexOf(null), key = false; const tone = i => `t${i}`;
      const draw = (msg, no) => { const full = !g.includes(null);
        st.innerHTML = `<div class="ar-bar"><b>${esc(plain(P[0].h) || 'Поняття та значення')}</b><span>Сітка ${k + 1} з ${R.length}</span></div><p class="ar-sub">У заданих клітинках стоять <b>значення</b>. Здогадайся, якому поняттю вони відповідають, і впиши поняття в порожні клітинки.</p>
          <div class="ar-sud">${g.map((v, i) => `<button type="button" class="ar-sc4 ${giv[i] ? 'giv' : ''} ${v != null && (key || !giv[i]) ? tone(v) : ''} ${i === cur && !full ? 'pos' : ''} ${cur >= 0 && !full && peers(cur, i) ? 'peer' : ''}" data-i="${i}" ${giv[i] ? 'tabindex="-1"' : ''}>${v == null ? '' : rt(giv[i] ? P[v].d : P[v].t)}</button>`).join('')}</div>
          <div class="ar-sus">${P.map((p, v) => `<button type="button" class="ar-card ${key ? tone(v) : ''}" data-v="${v}" ${full ? 'disabled' : ''}>${rt(p.t)}</button>`).join('')}</div>
          <div class="ar-row"><button type="button" class="btn light sm" data-key ${key || full ? 'disabled' : ''}>💡 Показати відповідність кольором</button></div>
          <div class="ar-fb" aria-live="polite">${msg ? `<div class="ar-note ${no ? 'no' : 'ok'}">${msg}</div>` : ''}${full ? `<button type="button" class="btn brand" data-n>${k + 1 < R.length ? 'Наступна сітка' : 'Підсумок'}</button>` : ''}</div>`;
        st.querySelectorAll('.ar-sc4').forEach(b => b.onclick = () => { const i = +b.dataset.i; if (!giv[i] && g[i] == null) { cur = i; draw(); } });
        st.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const v = +b.dataset.v; if (cur < 0) return; if (sol[cur] === v) { g[cur] = v; cur = g.indexOf(null); draw(cur < 0 ? '<b>Сітку розв’язано.</b> ' + P.map(p => `${rt(p.t)} — ${rt(p.d)}`).join('; ') : ''); } else { bad++; const c = g.findIndex((x, j) => x === v && peers(cur, j)); draw(c >= 0 ? `«${rt(P[v].t)}» вже є в цьому рядку, стовпці чи квадраті${giv[c] ? `: клітинка «${rt(P[v].d)}» — це воно` : ''}.` : 'Тут має бути інше поняття: це місце потрібне для сусідніх клітинок.', 1); } });
        st.querySelector('[data-key]').onclick = () => { key = true; help += 2; draw(); }; const n = st.querySelector('[data-n]'); if (n) n.onclick = () => { k++; next(); }; };
      draw(); };
    next();
  };

  /* ================= 7–9: ДЕБАТИ ================= */
  PLAY.debate = (st, M, api) => {
    const T = api.debates; let d = T[0], side = 'pro', sc = 0, r = 0;
    const intro = () => { st.innerHTML = `<div class="ar-start">${T.length > 1 ? `<div class="ar-row">${T.map((x, i) => `<button type="button" class="btn ${x === d ? 'brand' : 'light'} sm" data-d="${i}">Тема ${i + 1}</button>`).join('')}</div>` : ''}<p class="ar-sub">Теза для обговорення</p><h3 class="ar-th">${rt(d.t)}</h3><p>Обери позицію. Потім спробуй і протилежну: сильний дебатер розуміє обидві.</p><div class="ar-row"><button type="button" class="btn brand" data-s="pro">Я — ЗА</button><button type="button" class="btn brand" data-s="con">Я — ПРОТИ</button></div></div>`;
      st.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { d = T[+b.dataset.d]; intro(); }); st.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { side = b.dataset.s; sc = r = 0; round(); }); };
    const round = () => { const mine = d[side], foe = d[side === 'pro' ? 'con' : 'pro'], N = 2 + Math.min(2, foe.length); if (r >= N) { const o = side === 'pro' ? 'ПРОТИ' : 'ЗА'; return api.done(sc >= N * 2 ? 3 : sc >= N * 1.4 ? 2 : sc >= N * 0.7 ? 1 : 0, `Переконливість: ${sc} з ${N * 2}. Спробуй тепер позицію «${o}».`, `<div class="ar-two"><div><h4>Аргументи «за»</h4>${d.pro.map(x => `<p>${rt(x.a)}</p>`).join('')}</div><div><h4>Аргументи «проти»</h4>${d.con.map(x => `<p>${rt(x.a)}</p>`).join('')}</div></div>`); }
      const reb = r >= 2, f = reb ? foe[r - 2] : null, W = d.weak[side].slice(0, 2), GEN = [['Усі мої друзі так думають, отже, це правда.', 'Посилання на більшість: кількість прихильників не доводить думку.'], ['Так було завжди, і нічого міняти не треба.', 'Посилання на традицію: давність не є доказом.'], ['Один мій знайомий розповідав, що так і є.', 'Окремий випадок не дає підстав для загального висновку.'], ['Якщо не погодитися зі мною, далі буде лише гірше й гірше.', '«Слизький схил»: наслідки названо без жодного доказу.']]; let O;
      if (!reb) O = [{ a: mine[r].a, s: 2, w: 'Сильний аргумент: спирається на факти чи логіку й стосується саме тези.' }].concat([W[r % W.length], GEN[(r + (side === 'pro' ? 0 : 2)) % 4]].map(x => ({ a: x[0], s: 0, w: x[1] })));
      else O = [{ a: f.r, s: 2, w: 'Влучно: це відповідь саме на аргумент опонента.' }, { a: mine[r - 1 < mine.length ? r - 1 : 0].a, s: 1, w: 'Думка слушна, але вона не відповідає на сказане опонентом.' }, { a: ['Мій опонент просто не готувався до уроку.', 'Ця думка смішна, її не варто обговорювати.'][r - 2], s: 0, w: 'Це перехід на особистість, а не спростування.' }];
      O = shuffle(O); st.innerHTML = `<div class="ar-bar"><b>${side === 'pro' ? 'ЗА' : 'ПРОТИ'}: ${rt(d.t)}</b><span>Раунд ${r + 1} з ${N} · ${sc} б.</span></div>${reb ? `<div class="ar-say"><small>Опонент каже</small>${rt(f.a)}</div><h4 class="ar-h">Що відповіси?</h4>` : '<h4 class="ar-h">Який аргумент найпереконливіший?</h4>'}<div class="ar-opts one">${O.map((x, i) => `<button type="button" class="ar-opt" data-i="${i}"><span>${rt(x.a)}</span></button>`).join('')}</div><div class="ar-fb" aria-live="polite"></div>`;
      const B = [...st.querySelectorAll('.ar-opt')]; B.forEach(b => b.onclick = () => { const x = O[+b.dataset.i]; sc += x.s; B.forEach((q, i) => { q.disabled = true; if (O[i].s === 2) q.classList.add('good'); else if (q === b) q.classList.add(x.s ? 'half' : 'bad'); q.insertAdjacentHTML('beforeend', `<small>${rt(O[i].w)}</small>`); });
        st.querySelector('.ar-fb').innerHTML = `<button type="button" class="btn brand" data-n>Далі</button>`; const n = st.querySelector('[data-n]'); n.onclick = () => { r++; round(); }; n.focus({ preventScroll: true }); }); };
    intro();
  };

  /* ================= 7–9: ЕСКЕЙП-РУМ ================= */
  PLAY.escape = (st, M, api) => {
    const word = pick(M.cross.filter(x => x.w.length >= 4 && x.w.length <= 10 && x.l === M.lesson).concat([])) || pick(M.cross.filter(x => x.w.length >= 4 && x.w.length <= 10)) || { w: 'ЗНАННЯ', c: 'Сила, що відмикає всі двері' };
    const Q = shuffle(M.own.qs).concat(shuffle(M.past.qs)), tf = shuffle(M.own.tf).concat(shuffle(M.past.tf)), S = shuffle(M.sets4.filter(s => s[0].l === M.lesson))[0] || M.sets4[0], O = M.orders[0]; let bad = 0, t = 0, end = false; const got = [false, false, false, false];
    const parts = [0, 1, 2, 3].map(i => word.w.slice(Math.round(i * word.w.length / 4), Math.round((i + 1) * word.w.length / 4)));
    const L = [{ i: '🗄️', n: 'Сейф із кодом', f: code }, { i: '🎛️', n: 'Щиток із перемикачами', f: tf.length >= 4 ? toggles : code }, { i: '🔌', n: 'Кабелі', f: S ? wires : code }, { i: '📚', n: 'Книжкова полиця', f: O ? shelf : code }];
    let qi = 0; const more = n => { const r = []; while (r.length < n) r.push(Q[qi++ % Q.length]); return r; };
    const room = msg => { st.innerHTML = `<div class="ar-room"><div class="ar-bar inv"><b>Кімната замкнена. Знайди слово-ключ</b><span data-t>⏱ ${mmss(t)}</span></div><div class="ar-locks">${L.map((x, i) => `<button type="button" class="ar-lock ${got[i] ? 'ok' : ''}" data-i="${i}" ${got[i] ? 'disabled' : ''}><span>${x.i}</span><b>${x.n}</b><small>${got[i] ? 'частина: ' + parts[i] : 'замкнено'}</small></button>`).join('')}</div>
        <button type="button" class="ar-door ${got.every(Boolean) ? 'ready' : ''}" ${got.every(Boolean) ? '' : 'disabled'} data-door><span>🚪</span><b>Двері</b><small>${got.every(Boolean) ? 'Усі частини зібрано. Відмикай' : `Зібрано частин: ${got.filter(Boolean).length} з 4`}</small></button>${msg ? `<div class="ar-note ok">${msg}</div>` : ''}</div>`;
      st.querySelectorAll('.ar-lock').forEach(b => b.onclick = () => { const i = +b.dataset.i; lock(i); }); st.querySelector('[data-door]').onclick = door; };
    const lock = i => { st.innerHTML = `<div class="ar-room"><div class="ar-bar inv"><b>${L[i].i} ${L[i].n}</b><span data-t>⏱ ${mmss(t)}</span></div><div class="ar-in lt"></div><div class="ar-fb" aria-live="polite"></div><div class="ar-row"><button type="button" class="btn light sm" data-b>← До кімнати</button></div></div>`; st.querySelector('[data-b]').onclick = () => room();
      L[i].f(st.querySelector('.ar-in'), ok => { if (ok === true) { got[i] = true; room(`<b>Відімкнено.</b> Частина слова-ключа: ${parts[i]}`); } else { bad++; st.querySelector('.ar-fb').innerHTML = `<div class="ar-note no">${ok}</div>`; } }); };
    /* код із номерів правильних відповідей */
    function code(b, cb) { const q = more(4).map(x => { const o = shuffle(x.a.map((_, i) => i)); return { q: x.q, a: o.map(i => x.a[i]), c: o.indexOf(x.c) + 1 }; }); b.innerHTML = `<p class="ar-sub">Код — чотири цифри: номери правильних відповідей по порядку.</p>${q.map((x, i) => `<div class="ar-mini"><b>${i + 1}. ${rt(x.q)}</b><ol>${x.a.map(y => `<li>${rt(y)}</li>`).join('')}</ol></div>`).join('')}<div class="ar-code">${q.map((x, i) => `<select aria-label="Цифра ${i + 1}">${['–'].concat(x.a.map((_, j) => j + 1)).map(v => `<option>${v}</option>`).join('')}</select>`).join('')}<button type="button" class="btn brand" data-go>Відімкнути</button></div>`;
      b.querySelector('[data-go]').onclick = () => { const v = [...b.querySelectorAll('select')].map(s => +s.value), n = v.filter((x, i) => x === q[i].c).length; cb(n === 4 ? true : `Замок клацнув ${n} ${plural(n, 'раз', 'рази', 'разів')}: стільки цифр на своєму місці.`); }; }
    function toggles(b, cb) { const q = tf.slice(0, 5); b.innerHTML = `<p class="ar-sub">Увімкни перемикачі лише біля правдивих тверджень.</p>${q.map((x, i) => `<label class="ar-tog"><input type="checkbox" data-i="${i}"><i></i><span>${rt(x.q)}</span></label>`).join('')}<div class="ar-row"><button type="button" class="btn brand" data-go>Подати струм</button></div>`;
      b.querySelector('[data-go]').onclick = () => { const n = [...b.querySelectorAll('input')].filter((x, i) => x.checked === q[i].ok).length; cb(n === q.length ? true : `Струму немає. Правильно стоять ${n} з ${q.length} перемикачів.`); }; }
    function wires(b, cb) { const P = shuffle(S).slice(0, 5), R = shuffle(P); b.innerHTML = `<p class="ar-sub">${esc(plain(P[0].h))}: під’єднай кожен кабель до свого гнізда.</p>${P.map((p, i) => `<div class="ar-wire"><b>${rt(p.t)}</b><select data-i="${i}" aria-label="Гніздо для «${esc(plain(p.t))}»"><option value="">обери…</option>${R.map((x, j) => `<option value="${j}">${esc(plain(x.d))}</option>`).join('')}</select></div>`).join('')}<div class="ar-row"><button type="button" class="btn brand" data-go>Перевірити</button></div>`;
      b.querySelector('[data-go]').onclick = () => { const n = [...b.querySelectorAll('select')].filter((s, i) => s.value !== '' && R[+s.value] === P[i]).length; cb(n === P.length ? true : `Іскрить. Правильно під’єднано ${n} з ${P.length}.`); }; }
    function shelf(b, cb) { const X = shuffle(O.items.map((_, i) => i)); if (X.every((x, i) => x === i)) X.reverse(); const dr = () => { b.innerHTML = `<p class="ar-sub">${rt(O.h)}: розстав книжки зверху вниз.</p>${X.map((x, i) => `<div class="ar-book"><span>${rt(O.items[x])}</span><button type="button" class="btn light sm" data-u="${i}" ${i ? '' : 'disabled'} aria-label="Вище">↑</button><button type="button" class="btn light sm" data-d="${i}" ${i < X.length - 1 ? '' : 'disabled'} aria-label="Нижче">↓</button></div>`).join('')}<div class="ar-row"><button type="button" class="btn brand" data-go>Готово</button></div>`;
        const sw = (i, j) => { [X[i], X[j]] = [X[j], X[i]]; dr(); }; b.querySelectorAll('[data-u]').forEach(q => q.onclick = () => sw(+q.dataset.u, +q.dataset.u - 1)); b.querySelectorAll('[data-d]').forEach(q => q.onclick = () => sw(+q.dataset.d, +q.dataset.d + 1));
        b.querySelector('[data-go]').onclick = () => { const n = X.filter((x, i) => x === i).length; cb(n === X.length ? true : `Полиця не рухається. На своєму місці ${n} з ${X.length} книжок.`); }; }; dr(); }
    const door = () => { st.innerHTML = `<div class="ar-room"><div class="ar-bar inv"><b>🚪 Слово-ключ</b><span data-t>⏱ ${mmss(t)}</span></div><p class="ar-key">${shuffle(parts.filter(Boolean)).map(x => `<span>${x}</span>`).join('')}</p><p>${esc(word.c)}</p><form class="ar-row"><input class="input" autocomplete="off" aria-label="Слово-ключ" placeholder="Склади слово з частин"><button class="btn brand">Відчинити</button></form><div class="ar-fb" aria-live="polite"></div></div>`; const f = st.querySelector('form'); f.querySelector('input').focus();
      f.onsubmit = e => { e.preventDefault(); if (norm(f.querySelector('input').value) === norm(word.w)) { end = true; api.done(bad === 0 ? 3 : bad <= 3 ? 2 : 1, `Вийшов${bad ? '' : ' без жодної помилки'} за ${mmss(t)}. Слово-ключ: ${word.w}.${bad ? ` Хибних спроб: ${bad}.` : ''}`.replace('Вийшов', 'Двері відчинено')); } else { bad++; st.querySelector('.ar-fb').innerHTML = '<div class="ar-note no">Не підходить. Спробуй інший порядок частин.</div>'; } }; };
    api.tick(1000, () => { if (end) return; t++; const e = st.querySelector('[data-t]'); if (e) e.textContent = '⏱ ' + mmss(t); }); room();
  };

  /* ================= 5–9: 3D-ІГРИ: «Паркур знань», «Арена роботів» ================= */
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src + '?v=' + (window.APP_VERSION || ''); s.onload = ok; s.onerror = () => { s.remove(); no(new Error(src)); }; document.head.appendChild(s); });
  /* запитання з варіантами для 3D-ігор: спершу з уроку, далі з пройдених уроків розділу */
  const bank = M => { const norm = o => shuffle(o.qs.filter(q => q.a.length <= 4).map(q => ({ q: q.q, e: q.e, a: q.a, c: q.c, ex: q.ex }))), tf = o => shuffle(o.tf).map(x => ({ q: x.q, a: ['Правда', 'Неправда'], c: x.ok ? 0 : 1, ex: x.ex, tf: 1 })), terms = shuffle(M.terms.map(p => pairQ(p, M.terms)).filter(Boolean)).slice(0, 4), own = norm(M.own), otf = tf(M.own), r = []; while (own.length || otf.length) { r.push(...own.splice(0, 3)); r.push(...otf.splice(0, 1)); } return r.concat(shuffle(norm(M.past).concat(tf(M.past).slice(0, 6), terms))); };
  /* 1–4 класи: кнопка «прочитай уголос», якщо на пристрої є український голос */
  const readAloud = (st, api) => {
    const S = window.speechSynthesis; if (!S || api.cls > 4) return; const voice = () => S.getVoices().find(v => /^uk/i.test(v.lang)); voice();
    const mo = new MutationObserver(() => { const q = st.querySelector('.pk-quiz:not([hidden]) .pk-qh'), v = voice(); if (!q || !v || q.querySelector('.pk-say')) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'pk-say'; b.textContent = '🔊 Прочитай'; b.onclick = () => { const box = q.parentNode, t = [box.querySelector('h3').textContent.replace(/[^\p{L}\p{N}\s.,!?:;()«»+−\-–—=<>’'\/·×]/gu, '')]; box.querySelectorAll('.pk-ans button').forEach((x, i) => t.push('АБВГ'[i] + ': ' + x.querySelector('span').textContent)); S.cancel(); const u = new SpeechSynthesisUtterance(t.join('. ')); u.lang = 'uk-UA'; u.voice = v; u.rate = 0.92; S.speak(u); }; q.appendChild(b); });
    mo.observe(st, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] }); api.off(() => { mo.disconnect(); S.cancel(); });
  };
  const play3d = (file, name, lib) => (st, M, api) => {
    st.innerHTML = '<div class="loader"><span></span></div>';
    (async () => { if (!window[lib ? 'Matter' : 'THREE3']) await script('js/arena/' + (lib || 'three.js')); if (!window[name]) await script('js/arena/' + file); })()
      .then(() => { if (!api.dead()) readAloud(st, api); window[name](st, M, api, { esc, rt, shuffle, pairQ, plain, bank }); })
      .catch(e => { console.warn(file, e); if (!api.dead()) st.innerHTML = '<div class="ar-note no"><b>Гра не завантажилася.</b> Перевір інтернет і онови сторінку.</div>'; });
  };
  PLAY.parkour = play3d('parkour.js', 'ParkourGame');
  PLAY.robots = play3d('robots.js', 'RobotsGame'); /* командна гра 3 на 3 */
  PLAY.garden = play3d('garden.js', 'GardenGame'); /* захист саду з розвитком рослин */
  PLAY.hedge = play3d('hedge.js', 'HedgeGame', 'matter.js'); /* рогатка й фізика */

  /* ---------- меню й запуск ---------- */
  const K = (o, k) => ['stars', o.uid, o.course.id, o.lid, k].join(':');
  const mineOf = o => ArenaMine(o.course, o.lid);
  const debatesOf = (o, M) => (window.ARENA_DEBATES || []).filter(d => d.c === o.course.id && (!d.s || d.s.includes(M.sec.n)));
  const kindsOf = (o, M) => ArenaMine.kinds(M, o.cls, debatesOf(o, M).length > 0);
  const best = (o, k) => Math.max(LS.get(K(o, k), 0), (o.stars && o.stars[k]) || 0);
  window.Arena = {
    META, kinds(o) { return kindsOf(o, mineOf(o)); },
    menu(box, o) { const M = mineOf(o), ks = kindsOf(o, M); box.innerHTML = `<div class="ar ar-menu ${o.cls <= 6 ? 'jr' : 'sr'}">${ks.map(k => `<a class="ar-tile k-${k}" href="${o.href(k)}"><span class="ar-ti">${META[k].i}</span><h3>${META[k].n}</h3><p>${META[k].a}</p>${starsHtml(best(o, k))}</a>`).join('')}</div><p class="ar-sub" style="margin-top:14px">Запитання — з матеріалів цього уроку та вже пройдених уроків розділу. Зірки — не оцінки.</p>`; },
    play(box, o, k) {
      const M = mineOf(o), ks = kindsOf(o, M); if (!PLAY[k] || !ks.includes(k)) throw new Error('Цієї гри немає для цього уроку');
      let off = [], dead = false; const stop = () => { off.forEach(f => f()); off = []; };
      const save = s => { if (s > best(o, k)) { LS.set(K(o, k), s); o.onStars && o.onStars(k, s); } };
      const start = () => { stop(); box.innerHTML = `<div class="card ar ar-play ${o.cls <= 6 ? 'jr' : 'sr'} k-${k}"><div class="ar-top"><span class="ar-ti">${META[k].i}</span><div><h2>${META[k].n}</h2><p>${META[k].a}</p></div></div><div class="ar-stage"></div></div>`;
        const st = box.querySelector('.ar-stage');
        PLAY[k](st, M, { uid: o.uid, cls: o.cls, best: () => best(o, k),
          /* зірки цієї гри в усіх параграфах: із браузера та з хмари, без повторів */
          total() { const m = Object.assign({}, o.sum), pre = 'arena:stars:' + o.uid + ':'; try { for (let i = 0; i < localStorage.length; i++) { const x = localStorage.key(i); if (x.startsWith(pre) && x.endsWith(':' + k)) { const [c, l] = x.slice(pre.length).split(':'), id = `${c}~${l}~${k}`; m[id] = Math.max(+m[id] || 0, +JSON.parse(localStorage.getItem(x)) || 0); } } } catch (e) { /* сховище недоступне */ } return Object.keys(m).reduce((t, x) => t + (x.endsWith('~' + k) ? clamp(+m[x] || 0, 0, 3) : 0), 0); },
          debates: debatesOf(o, M), save, rec: { get: (n, d) => LS.get(['rec', o.uid, o.course.id, o.lid, k, n].join(':'), d), set: (n, v) => LS.set(['rec', o.uid, o.course.id, o.lid, k, n].join(':'), v),
          /* рекорди з «привидом»: у браузері лишаються 12 останніх, щоб не забити сховище */
          ghost(v) { const key = ['rec', o.uid, o.course.id, o.lid, k, 'ghost'].join(':'), all = LS.get('pk:ghosts', []).filter(x => x !== key); all.push(key); while (all.length > 12) { try { localStorage.removeItem('arena:' + all.shift()); } catch (e) { break; } } LS.set('pk:ghosts', all); LS.set(key, v); } },
          tick(ms, f) { const id = setInterval(() => { if (!dead) f(); }, ms); off.push(() => clearInterval(id)); }, wait(ms, f) { const id = setTimeout(() => { if (!dead) f(); }, ms); off.push(() => clearTimeout(id)); }, keys(f) { off.push(keys(f)); }, off(f) { off.push(f); }, dead: () => dead || !document.body.contains(st), pref: { get: n => LS.get('pk:' + n, null), set: (n, v) => LS.set('pk:' + n, v) },
          done(s, text, extra) { if (dead) return; stop(); s = clamp(Math.round(s), 0, 3); save(s); const i = ks.indexOf(k), nx = ks[i + 1];
            st.innerHTML = `<div class="ar-end"><div class="ar-bigs">${starsHtml(s)}</div><h3>${['Спробуй ще раз', 'Непогано', 'Дуже добре', 'Відмінно'][s]}</h3><p>${text || ''}</p>${extra || ''}<div class="ar-row"><button type="button" class="btn light" data-again>Грати ще раз</button>${nx ? `<a class="btn brand" href="${o.href(nx)}">${META[nx].i} ${META[nx].n}</a>` : ''}<a class="btn light" href="${o.menuHref}">Усі ігри</a></div></div>`; st.querySelector('[data-again]').onclick = start; } }); };
      start(); return { destroy() { dead = true; stop(); } };
    }
  };
})();
