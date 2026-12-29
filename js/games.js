/* Інтерактивні ігри до уроків (для молодших класів).
   Дані: window.GAMES[курс][урок] = [гра, гра, гра] — файли data/courses/<курс>/gN.js (поле games курсу).
   Типи ігор:
     memory — «Знайди пару»:     { type:'memory', h, pairs:[[a, b], …] }
     word   — «Склади слово»:    { type:'word', h, words:[[СЛОВО, підказка], …] }
     catch  — «Лови правильне»:  { type:'catch', h, q, good:[…], bad:[…], goal } (три рівні, goal — скільки зловити на кожному, від 3 до 5)
     odd    — «Знайди зайве»:    { type:'odd', h, rounds:[[[4 варіанти], індекс зайвого, пояснення], …] }
     speed  — «Так чи ні»:       { type:'speed', h, items:[[твердження, true|false], …], seconds }
   Анімовані ігри й симуляція (складність — за класом курсу, рівень 1–4):
     sort   — «Розклади по кошиках»: { type:'sort', h, bins:[[емодзі, назва], …], items:[[текст, № кошика], …] }
     order  — «Що спочатку?»:        { type:'order', h, q, steps:[крок1, крок2, …] } (кроки — у правильному порядку)
     robot  — «Робот-помічник» (симуляція): { type:'robot', h, task, hero, item, bad, goal }
       1–2 кл. — керування стрілками напряму; 3–4 кл. — спершу складають програму, потім запускають;
       4 кл. — ще й команда «повтори ×2». Поле генерується так, що завдання завжди можна виконати.
     race   — «Перегони знань»: { type:'race', h, qs:[[питання, [варіанти], № правильного], …] }
       1–2 кл. — без суперника (1 кл. — 2 варіанти), 3–4 кл. — суперник їде за таймером, доки відкрите питання.
     type   — «Друкарик» (клавіатурний тренажер): { type:'type', h, words:[СЛОВО, …] }
       1 кл. — перша літера слова, 2 кл. — коротке слово з підсвіченою клавішею,
       3–4 кл. — слова падають згори, 4 кл. — швидше. Екранна клавіатура для планшетів. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pl = (n, a, b, c) => { const m = n % 100, k = n % 10; return n + ' ' + (m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c); };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const META = {
    memory: { icon: '🃏', name: 'Знайди пару', about: 'Відкривай картки й шукай пари, що пасують одна до одної.' },
    word: { icon: '🔤', name: 'Склади слово', about: 'Прочитай підказку й склади слово з літер.' },
    catch: { icon: '🎈', name: 'Лови правильне', about: 'Лови кулі з правильними словами у трьох світах!' },
    odd: { icon: '🔍', name: 'Знайди зайве', about: 'У кожному рядку одне слово зайве. Знайди його!' },
    speed: { icon: '⚡', name: 'Так чи ні?', about: 'Встигни відповісти на якомога більше тверджень.' },
    sort: { icon: '🧺', name: 'Розклади по кошиках', about: 'Кожну картку поклади в правильний кошик.' },
    order: { icon: '🚂', name: 'Що спочатку?', about: 'Збери потяг: вибирай кроки по черзі — від першого до останнього.' },
    robot: { icon: '🤖', name: 'Робот-помічник', about: 'Проведи робота через кілька світів, збери все потрібне й обійди перешкоди!' },
    race: { icon: '🏎', name: 'Перегони знань', about: 'Обирай ворота з правильною відповіддю, мчи до фінішу й збирай зірочки!' },
    type: { icon: '⌨️', name: 'Друкарик', about: 'Набирай слова з уроку на клавіатурі — швидко й без помилок.' }
  };
  const ANIM = ['sort', 'order', 'robot', 'race', 'type'];
  const LVL_TXT = { 1: 'легкий рівень · 1 клас', 2: 'рівень 2 класу', 3: 'рівень 3 класу', 4: 'складний рівень · 4 клас' };
  /* конфеті без бібліотек */
  function confetti(host) {
    const box = document.createElement('div'); box.className = 'g-confetti';
    const col = ['#FF7A59', '#2BB673', '#3B82F6', '#A855F7', '#FFB020', '#EC4899'];
    for (let i = 0; i < 36; i++) { const e = document.createElement('i'); e.style.left = Math.random() * 100 + '%'; e.style.background = col[i % col.length]; e.style.animationDelay = (Math.random() * .4) + 's'; e.style.transform = `rotate(${Math.random() * 360}deg)`; box.appendChild(e); }
    host.appendChild(box); setTimeout(() => box.remove(), 2200);
  }
  /* летить картка з точки A в точку B (анімація) */
  function fly(el, target, cb) {
    const a = el.getBoundingClientRect(), b = target.getBoundingClientRect();
    const c = el.cloneNode(true); c.classList.add('g-fly');
    Object.assign(c.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
    document.body.appendChild(c);
    requestAnimationFrame(() => { c.style.transform = `translate(${b.left + b.width / 2 - a.left - a.width / 2}px, ${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.25)`; c.style.opacity = '.2'; });
    setTimeout(() => { c.remove(); cb && cb(); }, 480);
  }

  /* короткі звуки без файлів */
  let actx = null;
  function beep(ok) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = ok ? 660 : 200;
      g.gain.setValueAtTime(0.08, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + (ok ? 0.18 : 0.3));
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.3);
      if (ok) { const o2 = actx.createOscillator(), g2 = actx.createGain(); o2.frequency.value = 880; g2.gain.setValueAtTime(0.06, actx.currentTime + 0.1); g2.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.3); o2.connect(g2); g2.connect(actx.destination); o2.start(actx.currentTime + 0.1); o2.stop(actx.currentTime + 0.32); }
    } catch (e) { /* без звуку */ }
  }

  const starsHtml = n => '<span class="g-stars">' + [1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('') + '</span>';

  /* ---------- окремі ігри: кожна отримує stage і done(stars, text) ---------- */
  const PLAY = {
    memory(stage, g, done) {
      const pairs = g.pairs.slice(0, 6);
      const cards = shuffle(pairs.flatMap((p, i) => [{ i, t: p[0], side: 'a' }, { i, t: p[1], side: 'b' }]));
      let open = [], found = 0, moves = 0, lock = false;
      stage.innerHTML = `<div class="g-bar"><span>Ходів: <b id="gMv">0</b></span><span>Знайдено: <b id="gFd">0</b> / ${pairs.length}</span></div>
        <div class="mem-grid c${cards.length > 8 ? 4 : cards.length > 6 ? 4 : 3}">${cards.map((c, k) => `<button class="mem-card ${c.side}" data-k="${k}"><span class="mc-back">?</span><span class="mc-face">${esc(c.t)}</span></button>`).join('')}</div>`;
      stage.querySelectorAll('.mem-card').forEach(b => b.onclick = () => {
        if (lock || b.classList.contains('open')) return;
        b.classList.add('open'); open.push(b);
        if (open.length < 2) return;
        moves++; stage.querySelector('#gMv').textContent = moves;
        const [x, y] = open.map(e => cards[+e.dataset.k]);
        if (x.i === y.i) {
          beep(true); open.forEach(e => e.classList.add('found')); open = []; found++;
          stage.querySelector('#gFd').textContent = found;
          if (found === pairs.length) setTimeout(() => done(moves <= pairs.length + 2 ? 3 : moves <= pairs.length * 2 ? 2 : 1, `Усі пари знайдено за ${pl(moves, 'хід', 'ходи', 'ходів')}!`), 500);
        } else {
          beep(false); lock = true;
          open.forEach(e => e.classList.add('miss'));
          setTimeout(() => { open.forEach(e => e.classList.remove('open', 'miss')); open = []; lock = false; }, 950);
        }
      });
    },

    word(stage, g, done) {
      const words = g.words.slice(0, 4);
      let wi = 0, mistakes = 0, hints = 0;
      const isLetter = ch => /[\p{L}\p{N}]/u.test(ch);
      function show() {
        const W = words[wi][0].toUpperCase(), hint = words[wi][1];
        const letters = shuffle([...W].map((ch, i) => ({ ch, i })).filter(o => isLetter(o.ch)));
        const filled = {};   // позиція → індекс плитки
        stage.innerHTML = `<div class="g-bar"><span>Слово <b>${wi + 1}</b> з ${words.length}</span><button class="btn light sm" id="wHint">💡 Підказка</button></div>
          <div class="w-hint">${esc(hint)}</div>
          <div class="w-slots">${[...W].map((ch, i) => isLetter(ch) ? `<button class="w-slot" data-p="${i}"></button>` : `<span class="w-gap">${ch === ' ' ? '&nbsp;' : esc(ch)}</span>`).join('')}</div>
          <div class="w-tiles">${letters.map((o, k) => `<button class="w-tile" data-t="${k}">${esc(o.ch)}</button>`).join('')}</div>`;
        const slots = [...stage.querySelectorAll('.w-slot')];
        const tiles = [...stage.querySelectorAll('.w-tile')];
        const nextFree = () => slots.find(s => !(s.dataset.p in filled));
        function check() {
          if (slots.some(s => !(s.dataset.p in filled))) return;
          const got = slots.map(s => letters[filled[s.dataset.p]].ch).join('');
          const need = slots.map(s => W[+s.dataset.p]).join('');
          if (got === need) {
            beep(true); slots.forEach(s => s.classList.add('ok'));
            setTimeout(() => { wi++; if (wi < words.length) show(); else done(mistakes + hints === 0 ? 3 : mistakes + hints <= 2 ? 2 : 1, `Складено ${pl(words.length, 'слово', 'слова', 'слів')}${hints ? ', підказок: ' + hints : ''}!`); }, 800);
          } else {
            beep(false); mistakes++;
            stage.querySelector('.w-slots').classList.add('shake');
            setTimeout(() => {
              const box = stage.querySelector('.w-slots'); if (box) box.classList.remove('shake');
              slots.forEach(s => { if (s.classList.contains('locked')) return; const t = filled[s.dataset.p]; if (t != null) { tiles[t].disabled = false; delete filled[s.dataset.p]; s.textContent = ''; } });
            }, 600);
          }
        }
        tiles.forEach(t => t.onclick = () => {
          const s = nextFree(); if (!s) return;
          filled[s.dataset.p] = +t.dataset.t; s.textContent = letters[+t.dataset.t].ch; t.disabled = true; check();
        });
        slots.forEach(s => s.onclick = () => {
          if (s.classList.contains('locked') || !(s.dataset.p in filled)) return;
          tiles[filled[s.dataset.p]].disabled = false; delete filled[s.dataset.p]; s.textContent = '';
        });
        stage.querySelector('#wHint').onclick = () => {
          const s = slots.find(x => !x.classList.contains('locked')); if (!s) return;
          const need = W[+s.dataset.p];
          if (s.dataset.p in filled) { tiles[filled[s.dataset.p]].disabled = false; delete filled[s.dataset.p]; }
          /* звільнити плитку з потрібною літерою, якщо її поставили не туди */
          let k = tiles.findIndex((t, j) => !t.disabled && letters[j].ch === need);
          if (k < 0) {
            const wrong = slots.find(x => !x.classList.contains('locked') && x.dataset.p in filled && letters[filled[x.dataset.p]].ch === need);
            if (wrong) { k = filled[wrong.dataset.p]; delete filled[wrong.dataset.p]; wrong.textContent = ''; }
          }
          if (k < 0) return;
          hints++; filled[s.dataset.p] = k; tiles[k].disabled = true; s.textContent = need; s.classList.add('locked'); check();
        };
      }
      show();
    },

    odd(stage, g, done) {
      const rounds = g.rounds;
      let ri = 0, mistakes = 0;
      function show() {
        const [items, odd, why] = rounds[ri];
        const order = shuffle(items.map((t, i) => ({ t, i })));
        stage.innerHTML = `<div class="g-bar"><span>Завдання <b>${ri + 1}</b> з ${rounds.length}</span><span>Помилок: <b>${mistakes}</b></span></div>
          <div class="o-q">Що тут зайве?</div>
          <div class="o-grid">${order.map(o => `<button class="o-item" data-i="${o.i}">${esc(o.t)}</button>`).join('')}</div>
          <div class="o-why" id="oWhy"></div>`;
        stage.querySelectorAll('.o-item').forEach(b => b.onclick = () => {
          if (stage.querySelector('.o-item.ok')) return;
          if (+b.dataset.i === odd) {
            beep(true); b.classList.add('ok');
            stage.querySelector('#oWhy').innerHTML = `✅ ${esc(why)} <button class="btn brand sm" id="oNext">${ri + 1 < rounds.length ? 'Далі →' : 'Готово'}</button>`;
            stage.querySelector('#oNext').onclick = () => { ri++; if (ri < rounds.length) show(); else done(mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1, `Розв’язано ${pl(rounds.length, 'завдання', 'завдання', 'завдань')}, помилок: ${mistakes}.`); };
          } else if (!b.classList.contains('no')) { beep(false); mistakes++; b.classList.add('no'); stage.querySelector('.g-bar span:last-child b').textContent = mistakes; }
        });
      }
      show();
    },

    speed(stage, g, done) {
      const total = g.seconds || 45;
      const items = shuffle(g.items);
      let i = 0, right = 0, left = total, over = false;
      stage.innerHTML = `<div class="g-bar"><span>Правильно: <b id="sR">0</b></span><span class="s-time">⏱ <b id="sT">${total}</b> с</span></div>
        <div class="s-bar"><i id="sBar"></i></div>
        <div class="s-card" id="sCard"></div>
        <div class="s-btns"><button class="s-yes" data-v="1">✅ Так</button><button class="s-no" data-v="0">❌ Ні</button></div>`;
      const card = stage.querySelector('#sCard');
      const showItem = () => { card.className = 's-card'; card.textContent = items[i][0]; };
      showItem();
      stage.querySelectorAll('.s-btns button').forEach(b => b.onclick = () => {
        if (over) return;
        const ok = (b.dataset.v === '1') === !!items[i][1];
        beep(ok); if (ok) { right++; stage.querySelector('#sR').textContent = right; }
        card.classList.add(ok ? 'ok' : 'no');
        over = true;
        setTimeout(() => { if (over === 'end') return; over = false; i++; if (i >= items.length) return finish(); showItem(); }, 550);
      });
      const timer = setInterval(() => {
        left--; const t = stage.querySelector('#sT'); if (!t) return clearInterval(timer);
        t.textContent = left; stage.querySelector('#sBar').style.width = (left / total * 100) + '%';
        if (left <= 0) finish();
      }, 1000);
      function finish() {
        if (over === 'end') return; over = 'end'; clearInterval(timer);
        const r = right / items.length;
        done(r >= 0.9 ? 3 : r >= 0.65 ? 2 : right ? 1 : 0, `Правильно: ${right} з ${items.length}${i < items.length ? ' (час вийшов)' : ''}.`);
      }
      return () => clearInterval(timer);
    },

    /* ---------- «Розклади по кошиках» ---------- */
    sort(stage, g, done, ctx) {
      const L = ctx.lvl, n = [0, 5, 6, 8, 10][L] || 8;
      const bins = g.bins.slice(0, L <= 2 ? 2 : 3).map((b, i) => ({ e: b[0], t: b[1], i }));
      const pool = shuffle(g.items.filter(x => x[1] < bins.length)).slice(0, n);
      let k = 0, mistakes = 0, over = false, left = L >= 4 ? 75 : 0, timer = null;
      stage.innerHTML = `<div class="g-bar"><span>Картка <b id="sK">1</b> з ${pool.length}</span>${left ? `<span>⏱ <b id="sTm">${left}</b> с</span>` : ''}<span>Помилок: <b id="sMs">0</b></span></div>
        <div class="srt-stage"><div class="srt-drop" id="sDrop"></div></div>
        <div class="srt-bins c${bins.length}">${bins.map(b => `<button class="srt-bin" data-b="${b.i}"><span class="sb-e">${esc(b.e)}</span><span class="sb-t">${esc(b.t)}</span><span class="sb-n">0</span></button>`).join('')}</div>
        <p class="g-hint">${L <= 2 ? 'Натисни на кошик, куди треба покласти картку.' : 'Натисни на потрібний кошик або перетягни картку.'}</p>`;
      const drop = stage.querySelector('#sDrop');
      const binEls = [...stage.querySelectorAll('.srt-bin')];
      const counts = bins.map(() => 0);
      function show() {
        if (k >= pool.length) return finish();
        stage.querySelector('#sK').textContent = k + 1;
        drop.innerHTML = `<div class="srt-card">${esc(pool[k][0])}</div>`;
        const card = drop.firstChild;
        /* перетягування пальцем або мишею */
        card.onpointerdown = e => {
          if (over) return; card.setPointerCapture(e.pointerId);
          const x0 = e.clientX, y0 = e.clientY; card.classList.add('drag');
          card.onpointermove = ev => { card.style.transform = `translate(${ev.clientX - x0}px, ${ev.clientY - y0}px) rotate(${(ev.clientX - x0) / 30}deg)`; };
          card.onpointerup = ev => {
            card.onpointermove = card.onpointerup = null; card.classList.remove('drag');
            const hit = binEls.find(b => { const r = b.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; });
            card.style.transform = '';
            if (hit) choose(+hit.dataset.b);
          };
        };
      }
      function choose(bi) {
        if (over || k >= pool.length) return;
        const card = drop.querySelector('.srt-card'); if (!card) return;
        const right = pool[k][1], bin = binEls[bi];
        if (bi === right) {
          beep(true); counts[bi]++; bin.querySelector('.sb-n').textContent = counts[bi];
          bin.classList.remove('pop'); void bin.offsetWidth; bin.classList.add('pop');
          card.style.visibility = 'hidden';
          fly(card, bin, () => { k++; show(); });
        } else {
          beep(false); mistakes++; stage.querySelector('#sMs').textContent = mistakes;
          card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
          bin.classList.add('no'); setTimeout(() => bin.classList.remove('no'), 500);
          if (L <= 2) { binEls[right].classList.add('hint'); setTimeout(() => binEls[right].classList.remove('hint'), 1400); }
        }
      }
      binEls.forEach(b => b.onclick = () => choose(+b.dataset.b));
      if (left) timer = setInterval(() => { left--; const t = stage.querySelector('#sTm'); if (!t) return clearInterval(timer); t.textContent = left; if (left <= 0) finish(true); }, 1000);
      function finish(late) {
        if (over) return; over = true; clearInterval(timer);
        confetti(stage);
        const st = late ? (k >= pool.length * .6 ? 1 : 0) : mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
        setTimeout(() => done(st, late ? `Час вийшов: розкладено ${k} з ${pool.length}.` : `Усі картки розкладено! Помилок: ${mistakes}.`), 700);
      }
      show();
      return () => { over = true; clearInterval(timer); };
    },

    /* ---------- «Що спочатку?» — збираємо потяг з кроків ---------- */
    order(stage, g, done, ctx) {
      const L = ctx.lvl, n = Math.min(g.steps.length, [0, 3, 4, 5, 6][L] || 5);
      /* для менших — перші кроки; послідовність лишається правильною */
      const steps = g.steps.slice(0, n);
      const hero = L <= 2 ? '🚂' : '🚀';
      let next = 0, mistakes = 0;
      stage.innerHTML = `<div class="g-bar"><span>${esc(g.q || 'Розстав по порядку')}</span><span>Помилок: <b id="oMs">0</b></span></div>
        <div class="ord-track"><div class="ord-rail"></div><span class="ord-hero" id="oHero">${hero}</span>
          ${steps.map((_, i) => `<div class="ord-slot" data-s="${i}"><b>${i + 1}</b><span></span></div>`).join('')}<span class="ord-flag">🏁</span></div>
        <div class="ord-cards">${shuffle(steps.map((t, i) => ({ t, i }))).map(o => `<button class="ord-card" data-i="${o.i}">${esc(o.t)}</button>`).join('')}</div>
        <p class="g-hint">Натискай картки по черзі: що робимо першим, що другим…</p>`;
      const slots = [...stage.querySelectorAll('.ord-slot')], heroEl = stage.querySelector('#oHero');
      const moveHero = i => { const t = stage.querySelector('.ord-track').getBoundingClientRect(), r = (i < slots.length ? slots[i] : stage.querySelector('.ord-flag')).getBoundingClientRect(); heroEl.style.transform = `translate(${r.left - t.left + r.width / 2 - 18}px, ${r.top - t.top - 44}px)`; };
      requestAnimationFrame(() => moveHero(0));
      stage.querySelectorAll('.ord-card').forEach(b => b.onclick = () => {
        if (b.disabled) return;
        if (+b.dataset.i === next) {
          beep(true); b.disabled = true;
          const slot = slots[next];
          fly(b, slot, () => { slot.classList.add('on'); slot.querySelector('span').textContent = steps[+b.dataset.i]; b.classList.add('gone'); });
          next++; setTimeout(() => moveHero(next), 260);
          if (next === steps.length) setTimeout(() => { heroEl.classList.add('go'); confetti(stage); setTimeout(() => done(mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1, `Потяг дійшов до фінішу! Помилок: ${mistakes}.`), 1100); }, 700);
        } else {
          beep(false); mistakes++; stage.querySelector('#oMs').textContent = mistakes;
          b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
          if (L <= 2 && mistakes % 2 === 0) { const h = stage.querySelector(`.ord-card[data-i="${next}"]`); h && h.classList.add('hint'); setTimeout(() => h && h.classList.remove('hint'), 1300); }
        }
      });
      const onR = () => moveHero(next); window.addEventListener('resize', onR);
      return () => window.removeEventListener('resize', onR);
    },

    /* ---------- «Друкарик» — клавіатурний тренажер на словах уроку ---------- */
    type(stage, g, done, ctx) {
      const L = ctx.lvl;
      const norm = w => String(w).toUpperCase().replace(/[^А-ЯҐЄІЇ]/g, '');
      let words = [...new Set(g.words.map(norm).filter(w => w.length >= 2))];
      words = words.filter(w => w.length <= [0, 12, 6, 9, 12][L]);
      if (words.length < 4) words = [...new Set(g.words.map(norm).filter(Boolean))];
      const n = Math.min(words.length, [0, 5, 5, 6, 7][L]);
      const list = shuffle(words).slice(0, n).map(w => L <= 1 ? w[0] : w);
      const FALL = L >= 3, fallMs = L >= 4 ? 9000 : 13000, HL = L <= 2;
      const ROWS = ['ЙЦУКЕНГШЩЗХЇ', 'ФІВАПРОЛДЖЄ', 'ҐЯЧСМИТЬБЮ'];
      let wi = 0, pos = 0, mistakes = 0, lives = 3, over = false, raf = null, t0 = 0;
      stage.innerHTML = `<div class="g-bar"><span>${L <= 1 ? 'Буква' : 'Слово'} <b id="tyI">1</b> з ${n}</span>${FALL ? `<span id="tyL">${'❤️'.repeat(3)}</span>` : ''}<span>Помилок: <b id="tyM">0</b></span></div>
        <div class="ty-sky ${FALL ? 'fall' : ''}"><div class="ty-word" id="tyW"></div>${FALL ? '<div class="ty-ground"></div>' : ''}</div>
        ${L <= 1 ? `<p class="g-hint" id="tyFull"></p>` : ''}
        <div class="ty-kb">${ROWS.map(r => `<div class="ty-row">${[...r].map(k => `<button class="ty-key" data-k="${k}">${k}</button>`).join('')}</div>`).join('')}</div>
        <p class="g-hint">${L <= 2 ? 'Натискай клавіші — підсвічена кнопка підкаже, що далі.' : 'Набери слово, поки воно не впало на землю! Можна з клавіатури комп’ютера (українська розкладка).'}</p>`;
      const wEl = stage.querySelector('#tyW');
      function show() {
        if (wi >= n) return finish();
        pos = 0; stage.querySelector('#tyI').textContent = wi + 1;
        if (L <= 1) { const full = g.words.map(norm).find(w => w[0] === list[wi]) || ''; stage.querySelector('#tyFull').innerHTML = full ? `Перша літера слова <b>${esc(full)}</b>` : ''; }
        paint(); wEl.classList.remove('pop'); wEl.style.top = '';
        if (FALL) { t0 = performance.now(); cancelAnimationFrame(raf); const sky = stage.querySelector('.ty-sky');
          const step = now => { if (over) return; const k = (now - t0) / fallMs; wEl.style.top = (k * (sky.clientHeight - 50)) + 'px'; if (k >= 1) return miss(); raf = requestAnimationFrame(step); };
          raf = requestAnimationFrame(step); }
      }
      function paint() {
        const w = list[wi];
        wEl.innerHTML = [...w].map((c, i) => `<span class="${i < pos ? 'done' : i === pos ? 'cur' : ''}">${c}</span>`).join('');
        stage.querySelectorAll('.ty-key').forEach(k => k.classList.toggle('next', HL && k.dataset.k === w[pos]));
      }
      function miss() {
        lives--; mistakes++; beep(false); stage.querySelector('#tyM').textContent = mistakes;
        const lv = stage.querySelector('#tyL'); if (lv) lv.textContent = '❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(3 - Math.max(0, lives));
        wEl.classList.remove('shake'); void wEl.offsetWidth; wEl.classList.add('shake');
        if (lives <= 0) return finish(true);
        wi++; setTimeout(show, 500);
      }
      function press(k) {
        if (over || wi >= n) return;
        const key = stage.querySelector(`.ty-key[data-k="${k}"]`);
        const w = list[wi];
        if (k === w[pos]) {
          pos++; key && (key.classList.remove('hit'), void key.offsetWidth, key.classList.add('hit'));
          if (pos >= w.length) { beep(true); cancelAnimationFrame(raf); paint(); wEl.classList.add('pop'); wi++; setTimeout(show, 550); }
          else paint();
        } else {
          mistakes++; stage.querySelector('#tyM').textContent = mistakes; beep(false);
          key && (key.classList.remove('bad'), void key.offsetWidth, key.classList.add('bad'));
        }
      }
      stage.querySelectorAll('.ty-key').forEach(b => b.onclick = () => press(b.dataset.k));
      const onKey = e => { if (e.ctrlKey || e.altKey || e.metaKey) return; let k = (e.key || '').toUpperCase(); if (k === '\'' || k === '’') return; if (/^[А-ЯҐЄІЇ]$/.test(k)) { e.preventDefault(); press(k); } };
      document.addEventListener('keydown', onKey);
      function finish(lost) {
        if (over) return; over = true; cancelAnimationFrame(raf);
        if (!lost) confetti(stage);
        setTimeout(() => done(lost ? (wi >= n / 2 ? 1 : 0) : mistakes <= 1 ? 3 : mistakes <= 4 ? 2 : 1,
          lost ? `Закінчилися сердечка. Набрано ${wi} з ${n}.` : `Набрано всі ${pl(n, 'слово', 'слова', 'слів')}! Помилок: ${mistakes}.`), 700);
      }
      show();
      return () => { over = true; cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); };
    }
  };

  /* =====================================================================
     РУХЛИВІ ІГРИ 2.0 — «Лови правильне», «Перегони знань», «Робот-помічник»
     Малюються на canvas без бібліотек і картинок. Формат даних уроків, зірки
     й виклик done(зірки, текст) — ті самі, що й у решти ігор.
       fx…    — рушій: сцена, частинки, текст, звуки
       PALS   — власні герої-звірята (вони ж наліпки в альбомі)
       Album  — альбом наліпок: перша перемога в кожній грі дає наступну наліпку
     Альбом, вибір героя та звук зберігаються лише в цьому браузері.
     Якщо в системі вимкнено анімацію (prefers-reduced-motion) — спокійний варіант.
     ===================================================================== */
  const FUN = ['catch', 'race', 'robot'];
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const easeOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
  const easeIO = k => { k = clamp(k, 0, 1); return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; };
  const hash = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const calmMode = () => { try { return !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const mem = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* без збереження */ } }
  };

  /* ---------- звуки (синтез, без файлів) ---------- */
  const snd = {
    on: mem.get('gfun:sound', true) !== false,
    toggle() { this.on = !this.on; mem.set('gfun:sound', this.on); if (this.on) this.play('good', 1); return this.on; },
    note(f, at, dur, type, vol, to) {
      if (!this.on) return;
      try {
        actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        if (actx.state === 'suspended' && actx.resume) actx.resume();
        const t = actx.currentTime + (at || 0), o = actx.createOscillator(), g = actx.createGain();
        o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
        if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || .07, t + .012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + .03);
      } catch (e) { /* без звуку */ }
    },
    /* k — номер у серії: кожен наступний успіх звучить вище */
    play(name, k) {
      const N = [523, 587, 659, 784, 880, 1047, 1175, 1319], n = (a, ...r) => this.note(a, ...r);
      if (name === 'pop') { n(420, 0, .09, 'triangle', .08, 900); }
      else if (name === 'good') { const i = clamp(k || 0, 0, 5); n(N[i], 0, .16, 'triangle', .08); n(N[i + 2], .08, .22, 'sine', .07); }
      else if (name === 'bad') { n(300, 0, .16, 'sine', .07, 210); n(230, .14, .22, 'sine', .06, 170); }
      else if (name === 'coin') { n(988, 0, .07, 'square', .025); n(1319, .06, .16, 'square', .025); }
      else if (name === 'boost') { n(160, 0, .55, 'sawtooth', .035, 720); n(320, .05, .5, 'triangle', .05, 1100); }
      else if (name === 'step') { n(N[(k || 0) % 8] / 2, 0, .09, 'triangle', .07); }
      else if (name === 'bump') { n(170, 0, .12, 'square', .04, 90); n(420, .1, .2, 'sine', .05, 260); }
      else if (name === 'tick') { n(660, 0, .1, 'triangle', .07); }
      else if (name === 'start') { n(990, 0, .35, 'triangle', .09); }
      else if (name === 'slide') { n(900, 0, .4, 'sine', .05, 300); }
      else if (name === 'level') { [0, 2, 3, 5].forEach((i, j) => n(N[i], j * .1, .2, 'triangle', .07)); }
      else if (name === 'win') { [0, 2, 3, 5, 3, 5, 7].forEach((i, j) => n(N[i], j * .12, .26, 'triangle', .08)); [262, 330, 392].forEach(f => n(f, .72, .7, 'sine', .05)); }
      else if (name === 'sticker') { [3, 5, 7].forEach((i, j) => n(N[i], j * .09, .3, 'sine', .07)); }
    }
  };

  /* ---------- малювання: основи ---------- */
  const FONT = 'Manrope, "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
  const EMO = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", ' + FONT;
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function dot(c, x, y, r, f) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); if (f) { c.fillStyle = f; c.fill(); } }
  function oval(c, x, y, a, b, f, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), rot || 0, 0, TAU); if (f) { c.fillStyle = f; c.fill(); } }
  function starPath(c, x, y, r, rot, inner) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * (inner || .5) : r, a = (rot || 0) - Math.PI / 2 + i * Math.PI / 5; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
  function star(c, x, y, r, rot) { c.lineJoin = 'round'; starPath(c, x, y, r, rot, .55); c.fillStyle = '#FFC93C'; c.strokeStyle = '#E8930C'; c.lineWidth = r * .22; c.stroke(); c.fill(); starPath(c, x - r * .08, y - r * .1, r * .52, rot, .55); c.fillStyle = '#FFE795'; c.fill(); }
  function grad(c, x0, y0, x1, y1, ...st) { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach((s, i) => g.addColorStop(st.length < 2 ? 0 : i / (st.length - 1), s)); return g; }
  /* емодзі з даних уроку: кольоровий вигляд і однаковий розмір, навіть якщо це звичайний символ */
  const emoCache = {}, emoTxt = e => emoCache[e] || (emoCache[e] = emoFix(String(e)));
  const emoFix = e => { try { if (/^\p{Emoji}$/u.test(e) && !/^\p{Emoji_Presentation}$/u.test(e)) return e + '\uFE0F'; } catch (x) { /* старий браузер */ } return e; };
  function emo(c, e, x, y, size) {
    e = emoTxt(e); c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1E293B'; c.font = `${size}px ${EMO}`;
    const w = c.measureText(e).width, k = w > size * 1.35 ? size * 1.35 / w : 1;
    c.translate(x, y); c.scale(k, k); c.fillText(e, 0, size * .06); c.restore();
  }
  /* підбір розміру та перенос рядків: слова не рвуться */
  const fitCache = new Map();
  function fitText(c, text, maxW, maxL, size, min) {
    const key = [text, Math.round(maxW), maxL, size, min].join('|'); const hit = fitCache.get(key); if (hit) return hit;
    const words = String(text).split(/\s+/).filter(Boolean); let res = null;
    for (let s = size; ; s -= 1) {
      c.font = `800 ${s}px ${FONT}`; const lines = []; let cur = '';
      for (const w of words) { const t = cur ? cur + ' ' + w : w; if (cur && c.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t; }
      if (cur) lines.push(cur);
      const w = Math.max(0, ...lines.map(l => c.measureText(l).width));
      res = { lines, size: s, w, h: lines.length * s * 1.2 };
      if ((w <= maxW && lines.length <= maxL) || s <= (min || 9)) break;
    }
    if (fitCache.size > 400) fitCache.clear(); fitCache.set(key, res); return res;
  }
  function putText(c, f, x, y, col) { c.font = `800 ${f.size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; const lh = f.size * 1.2; f.lines.forEach((l, i) => c.fillText(l, x, y + (i - (f.lines.length - 1) / 2) * lh)); }
  /* великий напис з обводкою («Рівень 2!», «Супер!») */
  function shout(c, t, x, y, size, col, maxW) { c.save(); c.font = `800 ${size}px Unbounded, ${FONT}`; const w = c.measureText(t).width; if (maxW && w > maxW) { size *= maxW / w; c.font = `800 ${size}px Unbounded, ${FONT}`; } c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = size * .28; c.strokeStyle = '#fff'; c.strokeText(t, x, y); c.fillStyle = col || '#4338CA'; c.fillText(t, x, y); c.restore(); }
  function bubble(c, t, x, y, W, o) {
    o = o || {}; const f = fitText(c, t, Math.min(W - 48, o.max || 460), 3, o.size || 16, 11), w = f.w + 28, h = f.h + 16; x = clamp(x, w / 2 + 6, W - w / 2 - 6);
    c.save(); c.globalAlpha = o.a == null ? 1 : o.a; rr(c, x - w / 2, y - h / 2 + 3, w, h, 14); c.fillStyle = 'rgba(15,23,42,.18)'; c.fill(); rr(c, x - w / 2, y - h / 2, w, h, 14); c.fillStyle = o.bg || '#fff'; c.fill(); putText(c, f, x, y, o.col || '#1E293B'); c.restore();
  }

  /* ---------- сцена: полотно, цикл, таймери, частинки ---------- */
  function fxScene(host, o) {
    const cv = document.createElement('canvas'); cv.className = 'gx-cv'; if (o.label) { cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', o.label); }
    host.insertBefore(cv, host.firstChild);
    const c = cv.getContext('2d');
    const S = { cv, c, W: 0, H: 0, t: 0, calm: calmMode(), parts: [], q: [], shake: 0, dead: false };
    let raf = 0, last = 0, dirty = true;
    S.fit = () => {
      const w = Math.max(260, Math.round(host.clientWidth || 640)); dirty = false;
      if (w === S.W) return;
      const h = Math.round(o.height(w)), d = clamp(window.devicePixelRatio || 1, 1, 2), pw = S.W, ph = S.H;
      cv.width = w * d; cv.height = h * d; cv.style.height = h + 'px'; c.setTransform(d, 0, 0, d, 0, 0); S.W = w; S.H = h;
      if (o.resize) o.resize(pw, ph);
    };
    S.after = (sec, fn) => { S.q.push({ at: S.t + sec, fn }); };
    S.at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * S.W / (r.width || S.W), (e.clientY - r.top) * S.H / (r.height || S.H)]; };
    S.burst = (x, y, n, kind, col) => {
      if (S.calm) return;
      for (let i = 0; i < n && S.parts.length < 170; i++) { const a = rnd(0, TAU), v = rnd(60, 260); S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: kind === 'puff' ? -30 : 420, life: rnd(.5, 1.05), t: 0, kind, r: rnd(4, 9), rot: rnd(0, 6), vr: rnd(-8, 8), col: col || pick(['#FF7A59', '#2BB673', '#3B82F6', '#A855F7', '#FFB020', '#EC4899']) }); }
    };
    S.rain = n => { if (S.calm) return; for (let i = 0; i < n; i++) S.parts.push({ x: rnd(0, S.W), y: rnd(-S.H * .7, -10), vx: rnd(-30, 30), vy: rnd(90, 200), g: 60, life: rnd(2, 3.2), t: 0, kind: 'conf', r: rnd(5, 9), rot: rnd(0, 6), vr: rnd(-7, 7), col: pick(['#FF7A59', '#2BB673', '#3B82F6', '#A855F7', '#FFB020', '#EC4899']) }); };
    S.floats = []; S.float = (t, x, y, col, size) => S.floats.push({ t, x, y, col, size: size || 24, k: 0 });
    function drawParts(dt) {
      S.parts = S.parts.filter(p => (p.t += dt) < p.life);
      for (const p of S.parts) {
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; const a = 1 - p.t / p.life;
        c.save(); c.globalAlpha = Math.min(1, a * 2);
        if (p.kind === 'star') star(c, p.x, p.y, p.r * (.5 + a * .6), p.rot);
        else if (p.kind === 'puff') dot(c, p.x, p.y, p.r * (1.8 - a), p.col);
        else { c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, Math.cos(p.rot * 1.7)); c.fillStyle = p.col; c.fillRect(-p.r / 2, -p.r * .7, p.r, p.r * 1.4); }
        c.restore();
      }
      S.floats = S.floats.filter(f => (f.k += dt / 1.1) < 1);
      for (const f of S.floats) { c.save(); c.globalAlpha = Math.min(1, (1 - f.k) * 2.5); const s = f.size * (S.calm ? 1 : .6 + .4 * easeOut(f.k * 5)); c.font = `800 ${f.size}px Unbounded, ${FONT}`; const hw = Math.min(S.W - 40, c.measureText(f.t).width) / 2 + 14; shout(c, f.t, clamp(f.x, hw, S.W - hw), Math.max(26, f.y - f.k * 46), s, f.col, S.W - 40); c.restore(); }
    }
    S.frame = now => {
      if (S.dead) return;
      if (!cv.isConnected) return S.stop();
      raf = requestAnimationFrame(S.frame);
      const dt = Math.min(.05, Math.max(0, (now - (last || now)) / 1000)); last = now;
      if (dirty) S.fit();
      S.t += dt;
      if (S.q.length) { const due = S.q.filter(x => x.at <= S.t); if (due.length) { S.q = S.q.filter(x => x.at > S.t); for (const x of due) { if (S.dead) return; x.fn(); } } }
      if (S.dead) return;
      c.save();
      if (S.shake > 0) { S.shake -= dt; if (!S.calm) c.translate(Math.sin(S.t * 70) * 5 * S.shake * 3, 0); }
      o.draw(c, S.W, S.H, dt, S.t); drawParts(dt); c.restore();
    };
    const mark = () => { dirty = true; };
    let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(mark); ro.observe(host); } else window.addEventListener('resize', mark);
    S.stop = () => { if (S.dead) return; S.dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); else window.removeEventListener('resize', mark); };
    S.go = () => { S.fit(); raf = requestAnimationFrame(S.frame); };
    return S;
  }

  /* ---------- герої-звірята (власні) ----------
     b — тіло, l — животик, k — темний тон, sh — форма, top — що на голові, pat — візерунок */
  const PALS = [
    { n: 'Буль', d: 'пускає бульбашки', b: '#2EC4B6', l: '#C9F7F0', k: '#14877E', sh: 'round', top: 'antenna' },
    { n: 'Морквик', d: 'хрумтить на перервах', b: '#FF8A3D', l: '#FFD9B8', k: '#C9560F', sh: 'egg', top: 'leaves' },
    { n: 'Хмарко', d: 'спить на льоту', b: '#A9D6FF', l: '#F1F9FF', k: '#5C9AD6', sh: 'cloud', top: 'none' },
    { n: 'Колючко', d: 'любить обійми', b: '#5DBB63', l: '#CDEFC9', k: '#2F7F3B', sh: 'square', top: 'flower', pat: 'spikes' },
    { n: 'Вушко', d: 'чує всі підказки', b: '#B79CF2', l: '#EDE4FF', k: '#7C5BC9', sh: 'egg', top: 'bunny' },
    { n: 'Іскрик', d: 'світить у темряві', b: '#FF5D47', l: '#FFD27A', k: '#B92C1B', sh: 'drop', top: 'none' },
    { n: 'Грибок', d: 'ховається від дощу', b: '#F5E3C8', l: '#FFF8EA', k: '#A27B4C', sh: 'bell', top: 'cap', cap: '#6A5ACD' },
    { n: 'Плавник', d: 'пірнає найглибше', b: '#3E8EF7', l: '#D5E8FF', k: '#1C5BB5', sh: 'round', top: 'fin' },
    { n: 'Нічко', d: 'рахує зорі', b: '#46509E', l: '#C6CCF7', k: '#262D66', sh: 'egg', top: 'tufts', pat: 'stars' },
    { n: 'Медик', d: 'приносить солодке', b: '#D99A4E', l: '#FBE3BE', k: '#8F5A1C', sh: 'round', top: 'bear' },
    { n: 'Листик', d: 'росте щодня', b: '#8CCB3F', l: '#EAF8CF', k: '#4F8A16', sh: 'drop', top: 'none', pat: 'vein' },
    { n: 'Дзижко', d: 'збирає нектар', b: '#FFCB3D', l: '#FFF1BF', k: '#6B4414', sh: 'egg', top: 'antenna', pat: 'bands', wings: 1 },
    { n: 'Сніжко', d: 'ліпить сніжки', b: '#EAF4FF', l: '#FFFFFF', k: '#7FA6CF', sh: 'round', top: 'bear', scarf: '#EF4444' },
    { n: 'Космик', d: 'літав на Місяць', b: '#8B5CF6', l: '#E6DBFF', k: '#5328B8', sh: 'square', top: 'antenna', helmet: 1 },
    { n: 'Динько', d: 'дуже добрий динозавр', b: '#3DBE8B', l: '#D3F7E6', k: '#167752', sh: 'egg', top: 'crest' },
    { n: 'Мурко', d: 'муркоче, як радіє', b: '#8E9AAF', l: '#E9EDF5', k: '#525D73', sh: 'round', top: 'cat', pat: 'bands' },
    { n: 'Пломбірко', d: 'не тане навіть улітку', b: '#FFB3C7', l: '#FFF0F4', k: '#C95A7E', sh: 'cloud', top: 'cherry' },
    { n: 'Зорко', d: 'найяскравіший друг', b: '#FFC93C', l: '#FFF0B8', k: '#C98A06', sh: 'star', top: 'crown' }
  ];
  function palBody(c, sh, s) {
    c.beginPath();
    if (sh === 'egg') { c.moveTo(0, -s * 1.06); c.bezierCurveTo(s * .72, -s * 1.06, s * .98, -s * .1, s * .94, s * .34); c.bezierCurveTo(s * .9, s * .86, s * .5, s, 0, s); c.bezierCurveTo(-s * .5, s, -s * .9, s * .86, -s * .94, s * .34); c.bezierCurveTo(-s * .98, -s * .1, -s * .72, -s * 1.06, 0, -s * 1.06); }
    else if (sh === 'drop') { c.moveTo(s * .1, -s * 1.42); c.bezierCurveTo(s * .3, -s * .8, s * .98, -s * .4, s * .96, s * .24); c.bezierCurveTo(s * .94, s * .8, s * .5, s, 0, s); c.bezierCurveTo(-s * .5, s, -s * .94, s * .8, -s * .96, s * .24); c.bezierCurveTo(-s * .98, -s * .4, -s * .2, -s * .6, s * .1, -s * 1.42); }
    else if (sh === 'square') { const r = s * .44, a = s * .86; c.moveTo(-a + r, -s); c.arcTo(a, -s, a, s, r); c.arcTo(a, s, -a, s, r); c.arcTo(-a, s, -a, -s, r); c.arcTo(-a, -s, a, -s, r); }
    else if (sh === 'bell') { c.moveTo(0, -s * .9); c.bezierCurveTo(s * .7, -s * .9, s * .6, -s * .1, s * .84, s * .5); c.bezierCurveTo(s * .98, s * .94, s * .5, s, 0, s); c.bezierCurveTo(-s * .5, s, -s * .98, s * .94, -s * .84, s * .5); c.bezierCurveTo(-s * .6, -s * .1, -s * .7, -s * .9, 0, -s * .9); }
    else if (sh === 'cloud') { [[-.52, .36, .5], [.52, .36, .5], [-.6, -.18, .44], [.6, -.18, .44], [-.24, -.58, .46], [.28, -.56, .44], [0, .1, .84]].forEach(([x, y, r]) => { c.moveTo(x * s + r * s, y * s); c.arc(x * s, y * s, r * s, 0, TAU); }); }
    else if (sh === 'star') { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5, b = a + TAU / 10, d = a + TAU / 5, R = s * 1.22, q = s * .8; if (!i) c.moveTo(Math.cos(a - .13) * R, Math.sin(a - .13) * R); c.quadraticCurveTo(Math.cos(a) * R * 1.06, Math.sin(a) * R * 1.06, Math.cos(a + .13) * R, Math.sin(a + .13) * R); c.quadraticCurveTo(Math.cos(b) * q * .9, Math.sin(b) * q * .9, Math.cos(d - .13) * R, Math.sin(d - .13) * R); } }
    else c.arc(0, 0, s, 0, TAU);
    c.closePath();
  }
  /* o: t — час, look — погляд −1…1, mood: happy | wow | sad, back — вигляд ззаду, sq — стискання, tilt, arms: up */
  function drawPal(c, i, x, y, s, o) {
    o = o || {}; const p = PALS[((i % PALS.length) + PALS.length) % PALS.length], t = (o.t || 0) + i * 1.7, sq = o.sq || 0;
    c.save(); c.translate(x, y); c.rotate(o.tilt || 0); c.scale(1 + sq * .5, 1 - sq * .5); c.lineJoin = c.lineCap = 'round';
    const top = p.sh === 'drop' ? -s * 1.1 : p.sh === 'square' ? -s : p.sh === 'star' ? -s * .9 : -s * .96;
    if (p.wings) [-1, 1].forEach(d => { c.save(); c.translate(d * s * .72, -s * .25); c.rotate(d * (.55 + Math.sin(t * 22) * .18)); oval(c, d * s * .42, 0, s * .56, s * .3, 'rgba(210,236,255,.92)'); c.restore(); });
    /* те, що за головою */
    const ear = (dx, dy, a, b, rot, inner) => { [-1, 1].forEach(d => { oval(c, d * dx, dy, a, b, p.b, d * rot); oval(c, d * dx, dy + b * .12, a * .52, b * .62, inner || p.l, d * rot); }); };
    if (p.top === 'bunny') ear(s * .36, -s * 1.42, s * .2, s * .6, .16 + Math.sin(t * 2) * .05);
    if (p.top === 'bear') ear(s * .7, -s * .74, s * .32, s * .32, 0);
    if (p.top === 'cat' || p.top === 'tufts') [-1, 1].forEach(d => { const h = p.top === 'cat' ? 1.42 : 1.36; c.beginPath(); c.moveTo(d * s * .88, -s * .4); c.quadraticCurveTo(d * s * .9, -s * h, d * s * .72, -s * h); c.quadraticCurveTo(d * s * .4, -s * 1.2, d * s * .2, -s * .82); c.closePath(); c.fillStyle = p.b; c.fill(); c.beginPath(); c.moveTo(d * s * .76, -s * .62); c.lineTo(d * s * .7, -s * (h - .22)); c.lineTo(d * s * .42, -s * .86); c.closePath(); c.fillStyle = p.k; c.globalAlpha = .45; c.fill(); c.globalAlpha = 1; });
    if (p.top === 'antenna') [-1, 1].forEach(d => { const wx = d * s * .52 + Math.sin(t * 3 + d) * s * .06; c.strokeStyle = p.k; c.lineWidth = s * .1; c.beginPath(); c.moveTo(d * s * .26, -s * .84); c.quadraticCurveTo(d * s * .3, -s * 1.2, wx, -s * 1.36); c.stroke(); dot(c, wx, -s * 1.4, s * .16, p.sh === 'round' ? '#FFC93C' : p.k); });
    if (p.top === 'leaves') [-.55, 0, .55].forEach((a, j) => { c.save(); c.translate(0, -s * .96); c.rotate(a + Math.sin(t * 2.4 + j) * .06); oval(c, 0, -s * .34, s * .15, s * .42, j === 1 ? '#43A047' : '#66BB6A'); c.restore(); });
    if (p.top === 'crest') for (let j = 0; j < 4; j++) { const a = -1.15 + j * .52; c.save(); c.rotate(a); c.beginPath(); c.moveTo(-s * .2, -s * .92); c.lineTo(0, -s * 1.3); c.lineTo(s * .2, -s * .92); c.closePath(); c.fillStyle = '#FFB020'; c.fill(); c.restore(); }
    if (p.top === 'fin') { c.beginPath(); c.moveTo(-s * .34, -s * .86); c.quadraticCurveTo(-s * .1, -s * 1.5, s * .42, -s * 1.42); c.quadraticCurveTo(s * .2, -s * 1.1, s * .36, -s * .84); c.closePath(); c.fillStyle = p.k; c.fill(); [-1, 1].forEach(d => oval(c, d * s * 1.04, s * .1, s * .32, s * .18, p.k, d * (.5 + Math.sin(t * 4) * .2))); }
    /* ніжки й ручки */
    if (!o.noFeet) [-1, 1].forEach(d => oval(c, d * s * .4, s * .98, s * .28, s * .17, p.k));
    [-1, 1].forEach(d => { const up = o.arms === 'up' ? -1.15 + Math.sin(t * 14 + d) * .25 : .5 + Math.sin(t * 2.2 + d) * .12; c.save(); c.translate(d * s * .84, s * .2); c.rotate(d * up); oval(c, d * s * .26, 0, s * .3, s * .15, p.b); c.restore(); });
    /* тіло з тінню */
    palBody(c, p.sh, s); c.fillStyle = p.b; c.fill(); c.save(); palBody(c, p.sh, s); c.clip();
    if (!o.back) oval(c, 0, s * .62, s * .62, s * .56, p.l);
    if (p.pat === 'bands') { c.fillStyle = p.k; c.globalAlpha = p.wings ? .85 : .4; if (o.back || p.wings) [.36, .74].forEach(k => c.fillRect(-s * 1.2, s * k, s * 2.4, s * .17)); if (!p.wings) [-.2, 0, .2].forEach(k => c.fillRect(s * k - s * .04, -s, s * .08, s * .3)); c.globalAlpha = 1; }
    if (p.pat === 'stars') [[-.62, -.1], [.66, .06], [-.5, .74], [.52, .72], [.1, -.8]].forEach(([a, b]) => { starPath(c, a * s, b * s, s * .11, 0, .5); c.fillStyle = '#FFE795'; c.fill(); });
    if (p.pat === 'vein') { c.strokeStyle = p.k; c.globalAlpha = .4; c.lineWidth = s * .06; c.beginPath(); c.moveTo(s * .08, -s * 1.3); c.lineTo(0, -s * .55); c.stroke(); c.globalAlpha = 1; }
    if (p.pat === 'spikes') { c.strokeStyle = '#EAFBE6'; c.lineWidth = s * .06; [[-.62, -.5], [.6, -.56], [-.66, .3], [.66, .36], [0, -.78], [-.4, .82], [.42, .84]].forEach(([a, b]) => { c.beginPath(); c.moveTo(a * s, b * s); c.lineTo(a * s + s * .08, b * s - s * .14); c.stroke(); }); }
    c.globalAlpha = .16; c.fillStyle = '#0B1440'; c.beginPath(); c.arc(0, 0, s * 2, 0, TAU); c.arc(-s * .24, -s * .22, s * 1.13, 0, TAU, true); c.fill(); c.globalAlpha = .4; oval(c, -s * .42, -s * .6, s * .2, s * .11, '#fff', -.6); c.globalAlpha = 1; c.restore();
    /* обличчя */
    if (!o.back) {
      const lk = clamp(o.look || 0, -1, 1) * s * .07, blink = !o.mood && (t % 3.4) < .12, ey = -s * .16, happy = o.mood === 'happy';
      [-1, 1].forEach(d => {
        const ex = d * s * .34;
        if (happy || blink) { c.strokeStyle = '#1B1640'; c.lineWidth = s * .1; c.beginPath(); if (happy) c.arc(ex, ey + s * .06, s * .16, Math.PI * 1.1, Math.PI * 1.9); else { c.moveTo(ex - s * .15, ey); c.lineTo(ex + s * .15, ey); } c.stroke(); }
        else { oval(c, ex, ey, s * .235, s * .27, '#fff'); dot(c, ex + lk, ey + s * .03, s * (o.mood === 'wow' ? .13 : .155), '#1B1640'); dot(c, ex + lk - s * .05, ey - s * .05, s * .055, '#fff'); if (o.mood === 'sad') { c.strokeStyle = p.k; c.lineWidth = s * .07; c.beginPath(); c.moveTo(ex - d * s * .16, ey - s * .3); c.lineTo(ex + d * s * .18, ey - s * .2); c.stroke(); } }
        c.globalAlpha = .5; oval(c, d * s * .6, s * .16, s * .13, s * .085, '#FF6F91'); c.globalAlpha = 1;
      });
      if (happy) { c.beginPath(); c.arc(0, s * .16, s * .25, 0, Math.PI); c.closePath(); c.fillStyle = '#7A1F3D'; c.fill(); oval(c, 0, s * .33, s * .13, s * .07, '#FF7E9D'); }
      else if (o.mood === 'wow') oval(c, 0, s * .26, s * .11, s * .15, '#7A1F3D');
      else { c.strokeStyle = '#1B1640'; c.lineWidth = s * .07; c.beginPath(); if (o.mood === 'sad') c.arc(0, s * .36, s * .13, Math.PI * 1.15, Math.PI * 1.85); else c.arc(0, s * .14, s * .15, .25, Math.PI - .25); c.stroke(); }
    }
    /* прикраси спереду */
    if (p.top === 'cap') { c.beginPath(); c.moveTo(-s * 1.24, -s * .42); c.bezierCurveTo(-s * 1.2, -s * 1.7, s * 1.2, -s * 1.7, s * 1.24, -s * .42); c.quadraticCurveTo(0, -s * .66, -s * 1.24, -s * .42); c.fillStyle = p.cap; c.fill(); [[-.62, -.86, .15], [.06, -1.12, .19], [.7, -.8, .13]].forEach(([a, b, r]) => oval(c, a * s, b * s, r * s, r * s * .8, '#FFF3D6')); }
    if (p.top === 'flower') { const fx = s * .3, fy = top - s * .1; for (let j = 0; j < 5; j++) { const a = j * TAU / 5 + Math.sin(t) * .1; dot(c, fx + Math.cos(a) * s * .19, fy + Math.sin(a) * s * .19, s * .15, '#FF6FA5'); } dot(c, fx, fy, s * .13, '#FFD84D'); }
    if (p.top === 'cherry') { c.strokeStyle = '#4F8A16'; c.lineWidth = s * .07; c.beginPath(); c.moveTo(0, -s * 1.1); c.quadraticCurveTo(s * .1, -s * 1.4, s * .32, -s * 1.46); c.stroke(); dot(c, 0, -s * 1.08, s * .2, '#E11D48'); dot(c, -s * .06, -s * 1.14, s * .05, '#fff'); }
    if (p.top === 'crown') { c.beginPath(); c.moveTo(-s * .4, -s * .92); c.lineTo(-s * .46, -s * 1.4); c.lineTo(-s * .2, -s * 1.16); c.lineTo(0, -s * 1.5); c.lineTo(s * .2, -s * 1.16); c.lineTo(s * .46, -s * 1.4); c.lineTo(s * .4, -s * .92); c.closePath(); c.fillStyle = '#F2556E'; c.fill(); [-.46, 0, .46].forEach((a, j) => dot(c, a * s, (j === 1 ? -1.5 : -1.4) * s, s * .08, '#fff')); }
    if (p.scarf) { c.fillStyle = p.scarf; rr(c, -s * .82, s * .46, s * 1.64, s * .24, s * .12); c.fill(); rr(c, s * .3, s * .5, s * .26, s * .56, s * .1); c.fill(); }
    if (p.helmet) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = s * .08; c.beginPath(); c.arc(0, -s * .06, s * 1.12, Math.PI * .92, Math.PI * 2.08); c.stroke(); c.globalAlpha = .16; dot(c, 0, -s * .06, s * 1.1, '#BDE3FF'); c.globalAlpha = 1; }
    c.restore();
  }

  /* ---------- альбом наліпок ----------
     Наліпку дає перша перемога в кожній окремій грі: порядок сталий, без випадковості й без щоденних завдань. */
  const Album = {
    key: uid => 'gfun:album:' + (uid || 'guest'),
    wins(uid) { return mem.get(this.key(uid), {}) || {}; },
    count(uid) { return Object.keys(this.wins(uid)).length; },
    have(uid) { return Math.min(PALS.length, this.count(uid)); },
    gold(uid) { return clamp(this.count(uid) - PALS.length, 0, PALS.length); },
    /* повертає { i, gold } для нової наліпки або null */
    win(uid, id) { const w = this.wins(uid); if (w[id]) return null; w[id] = 1; mem.set(this.key(uid), w); const n = Object.keys(w).length; return n <= PALS.length ? { i: n - 1, gold: false } : n <= PALS.length * 2 ? { i: n - 1 - PALS.length, gold: true } : null; },
    hero(uid) { const h = +mem.get('gfun:hero:' + (uid || 'guest'), 0) || 0; return h < Math.max(1, this.have(uid)) ? h : 0; },
    setHero(uid, i) { mem.set('gfun:hero:' + (uid || 'guest'), i); },
    /* друзі, які вболівають на трасі та полі: спершу зібрані, потім решта */
    fan(uid, k) { const n = Math.max(3, this.have(uid)); return k % n; }
  };
  /* одна нерухома картинка героя */
  function palPic(i, px, o) {
    const cv = document.createElement('canvas'), d = clamp(window.devicePixelRatio || 1, 1, 2); cv.width = cv.height = px * d; cv.style.width = cv.style.height = px + 'px';
    const c = cv.getContext('2d'); if (!c) return cv; c.setTransform(d, 0, 0, d, 0, 0); o = o || {};
    if (o.off) { c.globalAlpha = .2; drawPal(c, i, px / 2, px * .58, px * .27, { t: 1, back: true }); c.globalAlpha = 1; c.font = `800 ${px * .34}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#64748B'; c.fillText('?', px / 2, px * .58); }
    else drawPal(c, i, px / 2, px * .58, px * .27, { t: 1, mood: o.mood, arms: o.arms });
    return cv;
  }
  function albumHtml(uid, fresh) {
    const have = Album.have(uid), gold = Album.gold(uid);
    return `<div class="gx-alb-h"><b>📔 Мій альбом друзів: ${have} з ${PALS.length}</b><span>${have >= PALS.length ? (gold >= PALS.length ? 'Весь альбом золотий!' : 'Альбом зібрано! Тепер друзі стають золотими.') : 'Виграй нову гру з ловлею, перегонами чи роботом — і в альбомі з’явиться новий друг.'}</span></div>
      <div class="gx-alb">${PALS.map((p, i) => `<button type="button" class="gx-st ${i < have ? 'on' : ''} ${i < gold ? 'gold' : ''} ${fresh === i ? 'fresh' : ''}" data-i="${i}" ${i < have || i === 0 ? '' : 'disabled'} aria-label="${i < have || i === 0 ? esc(p.n) + ' — грати за цього героя' : 'Ще не зібрано'}"><span class="gx-pic"></span><b>${i < have || i === 0 ? esc(p.n) : '…'}</b><small></small></button>`).join('')}</div>`;
  }
  function mountAlbum(el, uid, fresh) {
    el.innerHTML = albumHtml(uid, fresh);
    const have = Album.have(uid), btns = [...el.querySelectorAll('.gx-st')];
    btns.forEach((b, i) => b.querySelector('.gx-pic').appendChild(palPic(i, 72, { off: !(i < have || i === 0), mood: i === fresh ? 'happy' : null })));
    const mark = () => { const h = Album.hero(uid); btns.forEach((b, i) => { b.classList.toggle('me', i === h); b.querySelector('small').textContent = i === h ? 'твій герой' : i < have ? PALS[i].d : ''; }); };
    btns.forEach((b, i) => b.onclick = () => { Album.setHero(uid, i); snd.play('coin'); mark(); });
    mark();
  }

  /* початкова заставка: дитина читає завдання й сама натискає «Грати» */
  function fxIntro(host, o, go) {
    const el = document.createElement('div'), low = o.h < 340; el.className = 'gx-intro' + (low ? ' low' : '');
    el.innerHTML = `<div class="gx-card"><span class="gx-hero"></span><h3>${esc(o.title)}</h3><p>${esc(o.text)}</p><button type="button" class="btn brand gx-play">${esc(o.btn || 'Грати ▶')}</button></div>`;
    if (!low) el.querySelector('.gx-hero').appendChild(palPic(o.hero, 96, { mood: 'happy', arms: 'up' }));
    el.querySelector('button').onclick = () => { snd.play('start'); el.remove(); go(); };
    host.appendChild(el);
  }

  /* стилі цих ігор — тут, щоб не змінювати спільні css-файли */
  function fxCss() {
    if (document.getElementById('gxCss')) return;
    const s = document.createElement('style'); s.id = 'gxCss';
    s.textContent = `
.gx{position:relative;border-radius:22px;overflow:hidden;background:#BFE8FF;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;outline:none}
.gx:focus-visible{box-shadow:0 0 0 4px #F59E0B}
.gx-cv{display:block;width:100%}
.gx-intro{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(15,23,60,.32);touch-action:manipulation;overflow:auto}
.gx-card{margin:auto;max-width:440px;background:#fff;border-radius:24px;padding:14px 22px 20px;text-align:center;color:#1E293B;box-shadow:0 10px 0 rgba(15,23,60,.18)}
.gx-card h3{font-size:21px;line-height:1.25;margin:4px 0 6px;overflow-wrap:anywhere}.gx-card p{margin:0 0 14px;font-weight:600;font-size:16px;line-height:1.4;color:#475569}
.gx-hero canvas{display:inline-block;vertical-align:top}

.gx .gx-intro.low{padding:6px}.gx .low .gx-card{padding:8px 14px 12px}.gx .low h3{font-size:17px}.gx .low p{font-size:14px;margin-bottom:8px}.gx .low .gx-play{min-height:48px;font-size:18px}
.gx-play{font-size:20px;min-height:56px;padding:0 34px;justify-content:center}
.gx-lv{display:inline-flex;gap:5px;vertical-align:middle;margin-left:6px}.gx-lv i{width:22px;height:12px;border-radius:9px;background:#DCE1F0}.gx-lv i.on{background:#2BB673}.gx-lv i.now{background:#FFB020}
.gx-snd{margin-left:auto;flex:0 0 auto;width:48px;height:48px;border-radius:50%;border:2px solid #C7D2FE;background:#fff;font-size:21px;cursor:pointer;line-height:1}
.gx-ask{font-weight:800;font-size:21px;line-height:1.35;text-align:center;color:#1E293B;margin:14px 0 12px;min-height:1.35em;overflow-wrap:anywhere}
.gx-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px}
.gx-opts.short{grid-template-columns:repeat(2,minmax(0,1fr))}
.gx-opt{display:flex;align-items:center;gap:12px;min-height:60px;border:0;border-radius:18px;padding:8px 14px 8px 8px;background:#fff;box-shadow:inset 0 0 0 3px var(--g),0 5px 0 var(--g);font:700 17px/1.25 inherit;font-family:inherit;color:#1E293B;text-align:left;cursor:pointer;min-width:0;transition:transform .12s}
.gx-opt b{flex:0 0 40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--g);color:#fff;font-size:20px}
.gx-opt span{min-width:0;overflow-wrap:anywhere}
.gx-opt:active:not(:disabled){transform:translateY(4px);box-shadow:inset 0 0 0 3px var(--g),0 1px 0 var(--g)}
.gx-opt.no{opacity:.45;text-decoration:line-through}.gx-opt.ok{background:#DCFCE7}.gx-opt.tip{animation:gxTip .7s 4}
.gx-drive{display:flex;gap:14px;justify-content:center;align-items:center}
.gx-drive button{flex:1 1 0;max-width:220px;height:72px;border-radius:22px;border:0;background:#4F46E5;color:#fff;font-size:30px;box-shadow:0 6px 0 #3730A3;cursor:pointer;touch-action:none}
.gx-drive button:active{transform:translateY(4px);box-shadow:0 2px 0 #3730A3}
.gx-box{display:flex;flex-direction:column;justify-content:flex-start}
.gx-rb{display:flex;gap:18px;align-items:flex-start;justify-content:center;flex-wrap:wrap}.gx-rb .gx{flex:1 1 300px;max-width:520px;min-width:0}.gx-rb .rb-ctl{flex:0 1 280px}
.gx-rb .rb-pad button{color:#4338CA;font-weight:800;touch-action:manipulation}.gx-rb .rb-pad button.tip{animation:gxTip .7s 3;background:#FEF3C7;border-color:#F59E0B}
.gx-rb .rb-cmd{border:0;font-family:inherit;cursor:pointer;color:#4338CA;font-weight:800;min-width:36px;min-height:36px}.gx-rb .rb-cmd.bug{background:#FECACA;color:#B91C1C;box-shadow:inset 0 0 0 2px #EF4444}
.gx-rb .rb-prog{min-height:64px;align-content:flex-start}
.gx-alb-h{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline;justify-content:center;text-align:center;color:#1E293B;margin-bottom:12px}.gx-alb-h b{font-size:19px}.gx-alb-h span{font-size:15px;font-weight:600;color:#475569}
.gx-alb{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px}
.gx-st{border:0;border-radius:18px;background:#EEF1FF;padding:8px 4px 10px;font-family:inherit;color:#475569;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0}
.gx-st:disabled{cursor:default;opacity:.75}.gx-st b{font-size:14px;color:#1E293B}.gx-st small{font-size:12px;line-height:1.25;min-height:30px;font-weight:600}
.gx-st.on{background:#E0F2FE}.gx-st.gold{background:#FDE68A;box-shadow:inset 0 0 0 3px #F59E0B}.gx-st.me{outline:4px solid #4F46E5;outline-offset:-1px}
.gx-st.fresh{animation:gxPop .7s}
.gx-new{display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap;margin:16px auto 0;padding:12px 18px;border-radius:22px;background:#FFF4D6;color:#1E293B;max-width:460px}.gx-new div{text-align:left;min-width:0}.gx-new b{display:block;font-size:19px}.gx-new small{font-size:15px;font-weight:600;color:#7A4B05}
.gx-new canvas{animation:gxPop .8s}
.gx-albbox{margin-top:18px;padding:16px;border-radius:22px;background:#fff;box-shadow:inset 0 0 0 2px #E3E8F1}
@keyframes gxTip{50%{transform:scale(1.06);filter:brightness(1.08)}}
@keyframes gxPop{0%{transform:scale(0) rotate(-20deg)}60%{transform:scale(1.18) rotate(6deg)}100%{transform:none}}
@media (max-width:640px){.gx-ask{font-size:18px;margin:10px 0}.gx-opt{font-size:15px;min-height:54px;gap:8px;padding:6px 10px 6px 6px}.gx-opt b{flex-basis:34px;height:34px;font-size:17px}.gx-drive button{height:64px}.gx-card{padding:8px 14px 14px}.gx-card h3{font-size:18px}.gx-card p{font-size:15px;margin-bottom:10px}}
@media (prefers-reduced-motion:reduce){.gx-opt,.gx-st,.gx-new canvas,.gx-rb .rb-pad button{animation:none!important;transition:none!important}}`;
    document.head.appendChild(s);
  }

  /* ---------- «Лови правильне»: герой ловить повітряні кулі у трьох світах ----------
     goal — скільки зловити на одному рівні; рівнів три, за кожен повертається одне серце.
     Зірки, як і раніше, — скільки сердець лишилося. */
  function catchSky(c, W, H, t, lv, calm) {
    const drift = calm ? 0 : t;
    const cloud = (x, y, s, f) => { c.fillStyle = f; c.beginPath(); [[0, 0, 1], [-.9, .25, .7], [.9, .25, .75], [.35, -.35, .75]].forEach(([a, b, r]) => { c.moveTo(x + a * s + r * s, y + b * s); c.arc(x + a * s, y + b * s, r * s, 0, TAU); }); c.fill(); };
    const hills = (y, a, f, k) => { c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, y + Math.sin(x / a + k) * H * .045 + Math.sin(x / a * 2.3 + k * 2) * H * .015); c.lineTo(W + 20, H); c.closePath(); c.fillStyle = f; c.fill(); };
    if (lv === 0) {
      c.fillStyle = grad(c, 0, 0, 0, H, '#4DB8FF', '#A8E1FF', '#E8F9FF'); c.fillRect(-10, -10, W + 20, H + 20);
      const sx = W * .86, sy = H * .15; c.save(); c.translate(sx, sy); c.rotate(drift * .12); c.fillStyle = 'rgba(255,221,110,.45)'; for (let i = 0; i < 10; i++) { c.rotate(TAU / 10); c.beginPath(); c.moveTo(-9, 40); c.lineTo(9, 40); c.lineTo(0, 66); c.closePath(); c.fill(); } c.restore(); dot(c, sx, sy, 34, '#FFD84D'); dot(c, sx - 7, sy - 7, 24, '#FFE88A');
      for (let i = 0; i < 4; i++) cloud(((hash(i) * W * 1.4 + drift * (7 + i * 3)) % (W + 200)) - 100, H * (.1 + hash(i + 9) * .32), 20 + hash(i + 5) * 16, 'rgba(255,255,255,.88)');
      hills(H * .82, W * .16, '#A6DE7A', 1); hills(H * .88, W * .11, '#6CC35B', 4);
      for (let i = 0; i < 12; i++) { const x = hash(i + 30) * W, y = H * (.93 + hash(i + 50) * .06); dot(c, x, y, 4, ['#FF6FA5', '#FFD84D', '#fff'][i % 3]); dot(c, x, y, 1.6, '#F59E0B'); }
    } else if (lv === 1) {
      c.fillStyle = grad(c, 0, 0, 0, H, '#FF7E7A', '#FFB36B', '#FFE3A3'); c.fillRect(-10, -10, W + 20, H + 20);
      dot(c, W * .3, H * .74, Math.min(W, H) * .17, '#FFF1B8');
      for (let i = 0; i < 4; i++) cloud(((hash(i + 3) * W * 1.4 + drift * (6 + i * 3)) % (W + 200)) - 100, H * (.1 + hash(i + 19) * .36), 18 + hash(i + 7) * 16, 'rgba(255,238,220,.7)');
      ['#3FA7D6', '#2C8CC2', '#1E6FA8'].forEach((f, i) => { const y = H * (.78 + i * .07); c.beginPath(); c.moveTo(0, H + 10); for (let x = 0; x <= W + 16; x += 16) c.lineTo(x, y + Math.sin(x / 34 + drift * (1 + i * .3) + i * 2) * 5); c.lineTo(W + 16, H + 10); c.closePath(); c.fillStyle = f; c.fill(); });
      const bx = W * .72 + Math.sin(drift * .3) * 12, by = H * .795 + Math.sin(drift * 1.4) * 3; c.beginPath(); c.moveTo(bx - 26, by); c.lineTo(bx + 26, by); c.lineTo(bx + 16, by + 14); c.lineTo(bx - 16, by + 14); c.closePath(); c.fillStyle = '#8B3A2B'; c.fill(); c.beginPath(); c.moveTo(bx - 2, by - 4); c.lineTo(bx - 2, by - 46); c.lineTo(bx - 28, by - 4); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.moveTo(bx + 3, by - 4); c.lineTo(bx + 3, by - 38); c.lineTo(bx + 24, by - 4); c.closePath(); c.fillStyle = '#FFD84D'; c.fill();
    } else {
      c.fillStyle = grad(c, 0, 0, 0, H, '#1B1F5E', '#3E3A97', '#8A5CC2'); c.fillRect(-10, -10, W + 20, H + 20);
      for (let i = 0; i < 46; i++) { c.globalAlpha = calm ? .8 : .45 + .5 * Math.abs(Math.sin(t * 1.4 + i)); dot(c, hash(i) * W, hash(i + 77) * H * .8, .8 + hash(i + 33) * 1.7, '#FFF6D0'); } c.globalAlpha = 1;
      dot(c, W * .84, H * .17, 34, '#FFF3C4'); dot(c, W * .84 - 10, H * .17 - 8, 7, '#EBD98F'); dot(c, W * .84 + 12, H * .17 + 9, 5, '#EBD98F');
      const px = W * .15, py = H * .24; dot(c, px, py, 22, '#F59EB4'); c.strokeStyle = '#FFE0A8'; c.lineWidth = 5; c.beginPath(); c.ellipse(px, py, 37, 10, -.35, 0, TAU); c.stroke(); c.beginPath(); c.arc(px, py, 22, Math.PI * .92, Math.PI * 1.85); c.closePath(); c.fillStyle = '#F59EB4'; c.fill();
      if (!calm) { const k = (t % 5) / 1; if (k < 1) { c.strokeStyle = 'rgba(255,255,255,' + (1 - k) + ')'; c.lineWidth = 3; const x = W * (.2 + k * .5), y = H * (.08 + k * .22); c.beginPath(); c.moveTo(x, y); c.lineTo(x - 44, y - 17); c.stroke(); } }
      hills(H * .88, W * .14, '#2B2A6B', 2); hills(H * .93, W * .09, '#1D1C50', 5);
    }
  }
  function playCatch(stage, g, done, ctx) {
    const L = ctx.lvl, uid = ctx.uid, need = clamp(g.goal || Math.min(8, g.good.length + 3), 3, 5), LV = 3, hero = Album.hero(uid);
    const WORLD = ['Лука', 'Море', 'Зоряне небо'], COL = [['#FF8A65', '#E4572E'], ['#4CC38A', '#1F9D63'], ['#5AA9FF', '#2467D6'], ['#C38BFF', '#8B45E0'], ['#FF86B6', '#DB3A7D'], ['#FFC64A', '#E8930C'], ['#3FD0C9', '#148F8A']];
    let lv = 0, got = 0, total = 0, hearts = 3, combo = 0, best = 0, on = false, over = false, balls = [], fly = [], n = 0, wait = 0, badRun = 0, tip = null, slow = 0, gift = 0, fade = 0, sel = -1;
    stage.innerHTML = `<div class="c-q">${esc(g.q)}</div>
      <div class="g-bar"><span>Рівень <b id="cL">1</b> з ${LV}<span class="gx-lv" id="cP"></span></span><span class="c-hearts" id="cH"></span><button type="button" class="gx-snd" aria-label="Звук"></button></div>
      <div class="gx" tabindex="0"></div><p class="g-hint">Торкайся куль із правильними словами. З клавіатури: стрілки й пробіл.</p>`;
    const host = stage.querySelector('.gx');
    const hud = () => { stage.querySelector('#cL').textContent = Math.min(LV, lv + 1); stage.querySelector('#cH').textContent = '❤️'.repeat(hearts) + '🤍'.repeat(3 - hearts); stage.querySelector('#cH').setAttribute('aria-label', 'Сердечок: ' + hearts); stage.querySelector('#cP').innerHTML = Array.from({ length: need }, (_, i) => `<i class="${i < got ? 'on' : i === got ? 'now' : ''}"></i>`).join(''); };
    soundBtn(stage);
    const H0 = { x: 0, y: 0, tilt: 0, jobs: [], from: null, k: 1, mood: null, md: 0 };
    const bags = { g: [], b: [] }, take = (k, src) => { if (!bags[k].length) bags[k] = shuffle(src); return bags[k].pop(); };
    const S = fxScene(host, { label: 'Повітряні кулі зі словами', height: w => clamp(Math.min(w * (w < 520 ? 1.25 : .95), (window.innerHeight || 800) - 260), 320, 540), draw, resize(pw, ph) { home(true); if (pw) balls.forEach(b => { b.x *= S.W / pw; b.y *= S.H / ph; b.f = null; }); } });
    const base = () => [S.W / 2, S.H - 44];
    function home(now) { const [x, y] = base(); if (now) { H0.x = x; H0.y = y; } }
    const speed = () => (S.H + 150) / ([0, 11, 9.5, 8.2, 7.2][L] || 9) * (1 + lv * .1) * (tip ? .3 : 1) * (slow > 0 ? .45 : 1);
    function measure(b) { const mw = Math.min(S.W * .42, 200); b.f = b.gift ? { lines: [''], w: 40, h: 40, size: 20 } : fitText(S.c, b.text, mw, 4, S.W < 480 ? 16 : 19, 11); b.w = Math.max(84, b.f.w + 40); b.h = Math.max(78, b.f.h + 48); }
    function spawn() {
      const live = balls.filter(b => !b.st), goodLive = live.some(b => b.good), b = { st: 0, t: 0, ph: rnd(0, 6), col: COL[n++ % COL.length], good: false };
      if (lv > 0 && gift < lv && got >= 1) { gift = lv; b.gift = true; }
      else { b.good = !goodLive || badRun >= 2 || Math.random() < .5; badRun = b.good ? 0 : badRun + 1; b.text = b.good ? take('g', g.good) : take('b', g.bad.length ? g.bad : g.good); if (!g.bad.length) b.good = true; }
      measure(b);
      /* місце, де куля не перекриє сусідніх */
      const lim = [b.w / 2 + 8, S.W - b.w / 2 - 8]; let bx = null, gap = -1e9;
      for (let i = 0; i < 9; i++) { const x = lim[1] > lim[0] ? rnd(lim[0], lim[1]) : S.W / 2; const d = Math.min(1e4, ...live.filter(o => S.calm || o.y > S.H - 40 - b.h).map(o => Math.abs(o.x - x) - (o.w + b.w) / 2)); if (d > gap) { gap = d; bx = x; } }
      if (S.calm) { /* спокійний варіант: кулі стоять на місці й міняються */
        const spots = []; const cols = S.W < 480 ? 2 : 3, rows = 2; for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) spots.push([S.W * (q + .5) / cols, 20 + b.h / 2 + r * Math.max(120, (S.H - 170) / rows)]);
        const free = spots.filter(p => !live.some(o => Math.abs(o.x - p[0]) < 20 && Math.abs(o.y - p[1]) < 60)); if (!free.length) return; const p = pick(free); b.x = p[0]; b.y = p[1];
      } else { if (gap < 6 && live.length) { if (b.gift) gift = lv - 1; wait = .25; return; } b.x = bx; b.y = S.H + b.h / 2 + 10; }
      balls.push(b);
    }
    function hit(b) {
      if (!on || over || b.st) return;
      sel = -1;
      if (b.gift) { b.st = 1; b.t = 0; slow = 5; snd.play('slide'); S.burst(b.x, b.y, 22, 'star'); S.float('Усе сповільнилось!', b.x, b.y, '#0E7490', 24); return; }
      if (b.good) {
        b.st = 1; b.t = 0; got++; total++; combo++; best = Math.max(best, combo); H0.jobs.push(b); snd.play('pop'); snd.play('good', combo - 1); tip = null;
        S.float(combo >= 7 ? 'Неймовірно!' : combo >= 5 ? 'Супер!' : combo >= 3 ? 'Клас!' : '+1', b.x, b.y - 20, combo >= 3 ? '#DB2777' : '#15803D', combo >= 3 ? 30 : 26);
        hud(); if (got >= need) levelUp();
      } else {
        b.st = 2; b.t = 0; hearts--; combo = 0; snd.play('bad'); S.shake = .3; H0.mood = 'sad'; H0.md = 1.4; hud();
        tip = { bad: b.text, good: pick(g.good), till: S.t + (L <= 2 ? 4 : 3.2) };
        if (hearts <= 0) finish(false);
      }
    }
    function levelUp() {
      on = false; balls.forEach(b => { if (!b.st) { b.st = 3; b.t = 0; } });
      if (lv + 1 >= LV) return finish(true);
      S.after(.9, () => { snd.play('level'); H0.mood = 'happy'; H0.md = 2; });
      S.after(1.1, () => { fade = 1; lv++; got = 0; if (hearts < 3) { hearts++; S.float('+❤️', S.W / 2, S.H * .62, '#E11D48', 30); } hud(); });
      S.after(3, () => { balls = []; on = true; wait = 0; });
    }
    function finish(win) {
      if (over) return; over = true; on = false; balls.forEach(b => { if (!b.st) { b.st = 3; b.t = 0; } });
      if (win) { S.after(.5, () => { snd.play('win'); S.rain(90); H0.mood = 'happy'; H0.md = 9; }); }
      S.after(win ? 3 : 2.8, () => { S.stop(); done(win ? hearts : 0, win ? `Усі ${LV} рівні пройдено! Спіймано ${pl(total, 'правильну кулю', 'правильні кулі', 'правильних куль')}, найдовша серія без помилок: ${best}.` : `Сердечка закінчилися, але ${total ? `${pl(total, 'правильну кулю', 'правильні кулі', 'правильних куль')} уже спіймано` : 'це була розминка'}. Підказка: сюди підходить, наприклад, «${pick(g.good)}».`); });
    }
    function drawBall(c, b, t, dt) {
      if (!b.f) measure(b); b.t += dt;
      let s = 1, a = 1; const sw = S.calm ? 0 : Math.sin(t * 1.3 + b.ph) * 9, x = b.x + sw, y = b.y;
      if (S.calm && !b.st) s = Math.min(1, b.t * 4);
      if (b.st === 1) { s = 1 + b.t * 1.6; a = 1 - b.t * 5; } else if (b.st === 2) { a = 1 - Math.max(0, b.t - 1) * 2; } else if (b.st === 3) { s = 1 - b.t * 3; a = s; }
      if (a <= 0 || s <= 0) { b.gone = true; return; }
      c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(b.st === 2 ? Math.sin(b.t * 40) * .08 * Math.max(0, 1 - b.t * 2) : sw * .006); c.scale(s, s);
      const w = b.w, h = b.h, grey = b.st === 2, c1 = grey ? '#CBD5E1' : b.gift ? '#FFE27A' : b.col[0], c2 = grey ? '#94A3B8' : b.gift ? '#F59E0B' : b.col[1];
      c.strokeStyle = 'rgba(40,40,90,.45)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, h / 2 + 6); c.quadraticCurveTo(8 + sw * .5, h / 2 + 20, -2, h / 2 + 34); c.stroke();
      c.beginPath(); c.moveTo(-7, h / 2 + 9); c.lineTo(7, h / 2 + 9); c.lineTo(0, h / 2 - 3); c.closePath(); c.fillStyle = c2; c.fill();
      if (tip && b.good && !b.st && L <= 2) { c.strokeStyle = 'rgba(255,255,255,' + (.6 + Math.sin(t * 8) * .3) + ')'; c.lineWidth = 9; rr(c, -w / 2, -h / 2, w, h, Math.min(w, h) * .5); c.stroke(); }
      rr(c, -w / 2, -h / 2, w, h, Math.min(w, h) * .5); c.fillStyle = grad(c, 0, -h / 2, 0, h / 2, c1, c2); c.fill();
      c.globalAlpha = a * .5; oval(c, -w * .26, -h / 2 + 11, w * .13, 5, '#fff', -.12); c.globalAlpha = a;
      if (b.gift) { star(c, 0, 0, 24, Math.sin(t * 2) * .2); }
      else { const lw = b.f.w + 22, lh = b.f.h + 12; rr(c, -lw / 2, -lh / 2, lw, lh, 14); c.fillStyle = '#FFFDF5'; c.fill(); putText(c, b.f, 0, 1, grey ? '#64748B' : '#1E293B'); }
      if (grey) { c.strokeStyle = '#DC2626'; c.lineWidth = 7; c.lineCap = 'round'; const q = 13; c.beginPath(); c.moveTo(w / 2 - q * 2, -h / 2 - 2); c.lineTo(w / 2, -h / 2 + q * 2 - 2); c.moveTo(w / 2, -h / 2 - 2); c.lineTo(w / 2 - q * 2, -h / 2 + q * 2 - 2); c.stroke(); }
      if (sel >= 0 && balls[sel] === b) { c.strokeStyle = '#1B1640'; c.lineWidth = 5; rr(c, -w / 2 - 6, -h / 2 - 6, w + 12, h + 12, Math.min(w, h) * .5); c.stroke(); }
      c.restore();
    }
    function drawHero(c, W, H, dt, t) {
      /* герой літає до спійманої кулі й повертається */
      const [hx, hy] = base(), job = H0.jobs[0];
      let tx = hx + (S.calm ? 0 : Math.sin(t * .9) * W * .06), ty = hy + (S.calm ? 0 : Math.sin(t * 2.6) * 5);
      if (job) { tx = job.x; ty = Math.max(50, job.y); }
      const k = 1 - Math.exp(-dt * (job ? 15 : 5)), ox = H0.x; if (S.calm) { H0.x = hx; H0.y = hy; H0.jobs.length = 0; } else { H0.x += (tx - H0.x) * k; H0.y += (ty - H0.y) * k; }
      if (job && !S.calm && Math.hypot(tx - H0.x, ty - H0.y) < 26) { H0.jobs.shift(); S.burst(job.x, job.y, 16, 'star'); S.burst(job.x, job.y, 8, 'conf', job.col[0]); snd.play('coin'); if (!H0.md) { H0.mood = 'happy'; H0.md = .7; } }
      if (H0.md > 0 && (H0.md -= dt) <= 0) { H0.md = 0; H0.mood = null; }
      H0.tilt = lerp(H0.tilt, clamp((H0.x - ox) * .04, -.5, .5), .2);
      if (!S.calm && combo >= 3 && Math.random() < .5) S.parts.push({ x: H0.x + rnd(-10, 10), y: H0.y + 24, vx: rnd(-20, 20), vy: 60, g: 60, life: .7, t: 0, kind: 'star', r: 7, rot: 0, vr: 3 });
      /* рюкзак-пропелер */
      c.save(); c.translate(H0.x, H0.y); c.rotate(H0.tilt); c.fillStyle = '#334155'; c.fillRect(-2.5, -58, 5, 16); const pr = S.calm ? 26 : 26 * Math.abs(Math.cos(t * 26)) + 6; oval(c, 0, -59, pr, 4.5, 'rgba(71,85,105,.85)'); rr(c, -23, -12, 46, 34, 10); c.fillStyle = '#F97316'; c.fill(); c.restore();
      drawPal(c, hero, H0.x, H0.y, 27, { t, tilt: H0.tilt, look: clamp((tx - H0.x) / 60, -1, 1), mood: H0.mood, arms: H0.mood === 'happy' || job ? 'up' : '' });
    }
    function draw(c, W, H, dt, t) {
      catchSky(c, W, H, t, lv, S.calm);
      if (tip && S.t > tip.till) tip = null; if (slow > 0) slow -= dt;
      if (on) { wait -= dt * (tip ? .3 : slow > 0 ? .5 : 1); const max = S.calm ? (W < 480 ? 3 : 5) : 9; if (wait <= 0 && balls.filter(b => !b.st).length < max) { wait = S.calm ? .5 : [0, 1.7, 1.45, 1.2, 1.05][L] || 1.3; spawn(); } }
      const v = speed();
      balls.forEach(b => { if (b.st === 0) { if (S.calm) { if (b.t > 9 && !tip) { b.st = 3; b.t = 0; } } else b.y -= v * dt; if (b.y < -b.h) b.gone = true; } else if (b.st === 2) b.y += 26 * dt; });
      /* герой летить по кулю поверх інших, а коли просто чекає — позаду, щоб не затуляти слова */
      const busy = H0.jobs.length > 0; if (!busy) drawHero(c, W, H, dt, t);
      balls.forEach(b => { if (b.st !== 1) drawBall(c, b, t, dt); }); balls.forEach(b => { if (b.st === 1) drawBall(c, b, t, dt); });
      if (busy) drawHero(c, W, H, dt, t);
      const was = sel >= 0 ? balls[sel] : null; balls = balls.filter(b => !b.gone); sel = was ? balls.indexOf(was) : -1; if (sel >= 0 && balls[sel].st) sel = -1;
      if (tip) { bubble(c, `«${tip.bad}» сюди не підходить. А ось так правильно: «${tip.good}»`, W / 2, 44, W, { bg: '#FFF7D6', size: W < 480 ? 15 : 17, col: '#5B3B00' }); }
      if (slow > 0 && !S.calm) { c.fillStyle = 'rgba(190,240,255,.16)'; c.fillRect(-10, -10, W + 20, H + 20); }
      if (fade > 0) { fade = Math.max(0, fade - dt * .52); const a = Math.min(1, fade * 3); c.save(); c.globalAlpha = a; shout(c, `Рівень ${lv + 1}`, W / 2, H * .36, 46, '#4338CA', W - 40); shout(c, WORLD[lv], W / 2, H * .36 + 48, 28, '#DB2777', W - 40); c.restore(); }
    }
    host.addEventListener('pointerdown', e => {
      if (!e.target || e.target !== S.cv) return; const [x, y] = S.at(e);
      for (let i = balls.length - 1; i >= 0; i--) { const b = balls[i]; if (!b.st && Math.abs(b.x - x) < b.w / 2 + 14 && Math.abs(b.y - y) < b.h / 2 + 14) { e.preventDefault(); hit(b); return; } }
    });
    const key = e => {
      if (!on || e.ctrlKey || e.altKey || e.metaKey) return; const live = balls.filter(b => !b.st).sort((a, b) => a.x - b.x); if (!live.length) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); let i = live.indexOf(balls[sel]); i = i < 0 ? 0 : (i + (e.key === 'ArrowRight' ? 1 : live.length - 1)) % live.length; sel = balls.indexOf(live[i]); }
      else if ((e.key === ' ' || e.key === 'Enter') && sel >= 0 && !(e.target && e.target.tagName === 'BUTTON')) { e.preventDefault(); hit(balls[sel]); }
    };
    document.addEventListener('keydown', key);
    hud(); S.go();
    fxIntro(host, { hero, h: S.H, title: g.q, text: 'Торкайся лише правильних куль. На тебе чекають три світи!' }, () => { on = true; });
    return () => { over = true; S.stop(); document.removeEventListener('keydown', key); };
  }
  function soundBtn(stage) { const b = stage.querySelector('.gx-snd'); if (!b) return; const p = () => { b.textContent = snd.on ? '🔊' : '🔇'; b.setAttribute('aria-label', snd.on ? 'Вимкнути звук' : 'Увімкнути звук'); }; p(); b.onclick = () => { snd.toggle(); p(); }; }

  /* ---------- «Робот-помічник»: об’ємне поле, робот везе героя уроку ----------
     1–2 кл. — робот іде одразу за стрілками; 3–4 кл. — програма; 4 кл. — ще й «×2». Поле завжди прохідне. */
  function playRobot(stage, g, done, ctx) {
    const L = ctx.lvl, uid = ctx.uid;
    const N = [0, 4, 5, 6, 6][L], ROUNDS = L <= 1 ? 2 : 3, nItems = [0, 1, 2, 2, 3][L], nBad = [0, 1, 3, 5, 7][L], PROG = L >= 3, REP = L >= 4;
    const D = { u: [0, -1, '↑', 'вгору'], d: [0, 1, '↓', 'вниз'], l: [-1, 0, '←', 'ліворуч'], r: [1, 0, '→', 'праворуч'] };
    const WORLD = [{ n: 'Галявина', bg: ['#BDEBFF', '#8FD46B'], a: '#A8E07C', b: '#93D368', side: '#5C9E3C', ink: '#2F6B1E' }, { n: 'Острів', bg: ['#6FD3F2', '#2C9FD0'], a: '#FFE3A6', b: '#FAD48A', side: '#CF9A45', ink: '#7A4B05' }, { n: 'Місяць', bg: ['#1B1F5E', '#5A3E9E'], a: '#CFCBEA', b: '#BDB7E2', side: '#7F78B8', ink: '#2B2A6B' }];
    const E = { hero: g.hero || '🤖', item: g.item || '⭐', bad: g.bad || '🪨', goal: g.goal || '🏁' };
    let round = 0, mistakes = 0, over = false, busy = false, F, pos, got, prog = [], fails = 0, bug = -1, R, lit, path = null, pathT = 0, tip = null, winT = -1, taken = {}, bump = null, steps = 0, ban = 0, idle = 0;
    const free = (x, y) => x >= 0 && y >= 0 && x < N && y < N && !F.bad.some(c => c[0] === x && c[1] === y);
    /* найкоротший шлях між клітинками */
    function way(a, b) {
      const prev = { [a + '']: null }, q = [a];
      while (q.length) { const p = q.shift(); if (p[0] === b[0] && p[1] === b[1]) { const out = []; let k = p + ''; while (prev[k]) { out.unshift(prev[k][1]); k = prev[k][0]; } return out; } for (const d in D) { const n = [p[0] + D[d][0], p[1] + D[d][1]], k = n + ''; if (free(n[0], n[1]) && !(k in prev)) { prev[k] = [p + '', d]; q.push(n); } } }
      return null;
    }
    /* найкоротший маршрут через усі незібрані предмети до мети */
    function route(from, have) {
      const left = F.items.filter((_, i) => !have.has(i)); let best = null;
      (function go(at, rest, acc) { if (best && acc.length >= best.length) return; if (!rest.length) { const w = way(at, F.goal); if (w && (!best || acc.length + w.length < best.length)) best = acc.concat(w); return; } rest.forEach((it, i) => { const w = way(at, it); if (w) go(it, rest.filter((_, j) => j !== i), acc.concat(w)); }); })(from, left, []);
      return best;
    }
    function makeField() {
      const cells = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) cells.push([x, y]);
      for (let tries = 0; tries < 400; tries++) {
        const sh = shuffle(cells); F = { start: sh[0], goal: sh[1], items: sh.slice(2, 2 + nItems), bad: sh.slice(2 + nItems, 2 + nItems + nBad) };
        if (Math.abs(F.start[0] - F.goal[0]) + Math.abs(F.start[1] - F.goal[1]) < N - 1) continue;
        const r = route(F.start, new Set()); if (r && r.length <= [0, 9, 14, 15, 18][L]) return;
      }
      F = { start: [0, 0], goal: [N - 1, N - 1], items: [], bad: [] };
    }
    const arrow = d => `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" style="transform:rotate(${{ u: 0, r: 90, d: 180, l: 270 }[d]}deg)"><path d="M12 3 L21 13 H15.5 V21 H8.5 V13 H3 Z" fill="currentColor"/></svg>`;
    stage.innerHTML = `<div class="g-bar"><span>Рівень <b id="rL">1</b> з ${ROUNDS}<span class="gx-lv" id="rP"></span></span><span>Помилок: <b id="rMs">0</b></span><button type="button" class="gx-snd"></button></div>
      <p class="rb-task">${esc(g.task || 'Збери все й дійди до мети')}: ${nItems ? `збери ${esc(E.item)} ×${nItems} і ` : ''}дійди до ${esc(E.goal)}${nBad ? `, обходь ${esc(E.bad)}` : ''}.</p>
      <div class="gx-rb"><div class="gx" tabindex="0"></div>
        <div class="rb-ctl">${PROG ? '<div class="rb-prog" id="rProg" aria-label="Програма робота"></div>' : ''}
          <div class="rb-pad"><span></span><button type="button" data-d="u" aria-label="Вгору">${arrow('u')}</button><span></span>${['l', 'd', 'r'].map(d => `<button type="button" data-d="${d}" aria-label="${D[d][3]}">${arrow(d)}</button>`).join('')}</div>
          ${PROG ? `<div class="rb-run">${REP ? '<button type="button" class="btn light sm" id="rRep" title="Повторити останню команду ще раз">🔁 ×2</button>' : ''}<button type="button" class="btn light sm" id="rDel">⌫ Стерти</button><button type="button" class="btn light sm" id="rTip" hidden>💡 Шлях</button><button type="button" class="btn brand" id="rGo">▶ Запустити</button></div>` : ''}</div></div>
      <p class="g-hint" id="rH" aria-live="polite"></p>`;
    const host = stage.querySelector('.gx'), hintEl = stage.querySelector('#rH');
    soundBtn(stage);
    const HINT = PROG ? 'Склади програму зі стрілок і натисни «Запустити». Зайву команду можна прибрати дотиком.' : 'Натискай стрілки або проведи пальцем по полю — робот одразу поїде.';
    const S = fxScene(host, { label: 'Поле робота', height: w => Math.round(Math.min(w * .98, Math.max(300, (window.innerHeight || 900) - 190))), draw });
    const T = () => { const m = 16, cs = Math.min((S.W - m * 2) / N, (S.H - 74) / (N * .86)), ch = cs * .86; return { cs, ch, x: (S.W - cs * N) / 2, y: 54 + (S.H - 74 - ch * N) / 2 }; };
    const xy = (q, x, y) => [q.x + (x + .5) * q.cs, q.y + (y + .5) * q.ch];
    function hud() { stage.querySelector('#rL').textContent = Math.min(ROUNDS, round + 1); stage.querySelector('#rMs').textContent = mistakes; stage.querySelector('#rP').innerHTML = Array.from({ length: ROUNDS }, (_, i) => `<i class="${i < round ? 'on' : i === round ? 'now' : ''}"></i>`).join(''); }
    function start() {
      makeField(); prog = []; fails = 0; bug = -1; path = null; winT = -1; idle = 0; reset(); hud(); showProg(); lock(false); hintEl.textContent = HINT; ban = 1; const tb = stage.querySelector('#rTip'); if (tb) tb.hidden = true;
    }
    function reset() { pos = F.start.slice(); got = new Set(); taken = {}; lit = { [pos + '']: S.t }; R = { x: pos[0], y: pos[1], fx: pos[0], fy: pos[1], k: 1, dir: 1, mood: null, md: 0 }; steps = 0; }
    const lock = v => { busy = v; stage.querySelectorAll('.rb-ctl button').forEach(b => { b.disabled = v; }); };
    function showProg() {
      const el = stage.querySelector('#rProg'); if (!el) return;
      el.innerHTML = prog.length ? prog.map((c, i) => `<button type="button" class="rb-cmd ${i === bug ? 'bug' : ''}" data-i="${i}" aria-label="${D[c.d][3]}${c.n > 1 ? ' ' + c.n + ' рази' : ''}, прибрати">${D[c.d][2]}${c.n > 1 ? `<sub>×${c.n}</sub>` : ''}</button>`).join('') : '<span class="muted">Тут буде програма. Додай першу стрілку.</span>';
      el.querySelectorAll('.rb-cmd').forEach(b => b.onclick = () => { if (busy || over) return; prog.splice(+b.dataset.i, 1); bug = -1; snd.play('tick'); showProg(); });
    }
    function add(d) { if (busy || over || prog.length >= 20) return; prog.push({ d, n: 1 }); bug = -1; snd.play('step', prog.length); showProg(); }
    function oops() { mistakes++; hud(); snd.play('bump'); S.shake = .25; R.mood = 'wow'; R.md = 1.1; }
    /* один крок; повертає 'ok' | 'bad' | 'win' */
    function step(d) {
      if (over || winT >= 0) return 'stop'; idle = 0; path = null;
      const nx = pos[0] + D[d][0], ny = pos[1] + D[d][1]; if (D[d][0]) R.dir = D[d][0];
      if (!free(nx, ny)) {
        oops(); bump = { x: nx, y: ny, dx: D[d][0], dy: D[d][1], t: S.t }; const out = nx < 0 || ny < 0 || nx >= N || ny >= N;
        if (!PROG) { hintEl.textContent = out ? 'Там край поля. Глянь на стрілку, що світиться.' : 'Ой, перешкода! Об’їдь її: глянь на стрілку, що світиться.'; const w = route(pos, got); if (w && w.length) glow(w[0]); }
        return 'bad';
      }
      R.fx = pos[0]; R.fy = pos[1]; R.k = S.calm ? 1 : 0; pos = [nx, ny]; lit[pos + ''] = S.t; snd.play('step', steps++);
      const q = T(), [px, py] = xy(q, nx, ny); S.burst(px, py + q.ch * .3, 4, 'puff', 'rgba(255,255,255,.8)');
      const it = F.items.findIndex(c => c[0] === nx && c[1] === ny);
      if (it >= 0 && !got.has(it)) { got.add(it); taken[it] = S.t; snd.play('good', got.size); S.after(.18, () => { S.burst(px, py - 10, 16, 'star'); S.float(got.size === F.items.length ? 'Усе зібрано!' : 'Є!', px, py - q.cs * .5, '#15803D', 26); }); R.mood = 'happy'; R.md = .9; }
      if (nx === F.goal[0] && ny === F.goal[1]) {
        if (got.size === F.items.length) { win(); return 'win'; }
        if (!PROG) { hintEl.textContent = 'Спершу збери ще: ' + E.item + ' ×' + (F.items.length - got.size); snd.play('tick'); }
      } else if (!PROG) hintEl.textContent = HINT;
      return 'ok';
    }
    function glow(d) { const b = stage.querySelector(`.rb-pad button[data-d="${d}"]`); if (!b) return; b.classList.remove('tip'); void b.offsetWidth; b.classList.add('tip'); S.after(2.2, () => b.classList.remove('tip')); }
    function showPath() { path = route(F.start, new Set()); pathT = S.t; snd.play('coin'); }
    function run() {
      if (!prog.length || busy || over) return;
      const seq = prog.flatMap((c, i) => Array(c.n || 1).fill([c.d, i])); lock(true); bug = -1; path = null; reset(); showProg();
      let i = 0;
      const tick = () => {
        if (over) return; const [d, ci] = seq[i];
        stage.querySelectorAll('.rb-cmd').forEach(e => e.classList.toggle('now', +e.dataset.i === ci));
        const r = step(d); i++; if (r === 'win') return;
        if (r === 'bad' || i >= seq.length) {
          S.after(.7, () => {
            fails++; if (r === 'bad') { bug = ci; hintEl.textContent = 'Робот наткнувся на перешкоду. Червона команда завела не туди: виправ її та запусти знову.'; } else { oops(); hintEl.textContent = got.size < F.items.length ? 'Програма закінчилась, а зібрано ще не все. Додай команди.' : 'Усе зібрано! Тепер додай команди, щоб доїхати до мети.'; }
            lock(false); showProg(); if (fails >= 2) { stage.querySelector('#rTip').hidden = false; showPath(); hintEl.textContent += ' Підказка вже на полі.'; }
          });
          return;
        }
        S.after(.44, tick);
      };
      S.after(.25, tick);
    }
    function win() {
      winT = S.t; lock(true); S.after(.35, () => { snd.play(round + 1 < ROUNDS ? 'level' : 'win'); S.rain(round + 1 < ROUNDS ? 40 : 90); R.mood = 'happy'; R.md = 9; hintEl.textContent = 'Завдання виконано!'; });
      S.after(round + 1 < ROUNDS ? 2.1 : 3, () => { round++; if (round < ROUNDS) start(); else { over = true; S.stop(); done(mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1, `Робот пройшов усі ${pl(ROUNDS, 'рівень', 'рівні', 'рівнів')}! Помилок: ${mistakes}.`); } });
    }
    /* робот: кабіна зі склом, усередині їде герой уроку */
    function drawBot(c, x, y, s, t) {
      const hop = S.calm ? 0 : winT >= 0 ? Math.abs(Math.sin(t * 7)) * s * .3 : R.k < 1 ? Math.sin(R.k * Math.PI) * s * .16 : Math.sin(t * 3) * s * .02;
      oval(c, x, y + s * .36, s * .34 * (1 - hop / s), s * .11, 'rgba(15,23,60,.28)'); c.save(); c.translate(x, y - hop);
      let tilt = S.calm ? 0 : R.k < 1 ? R.dir * .1 : 0; if (bump && S.t - bump.t < .4) { const k = Math.sin((S.t - bump.t) / .4 * Math.PI) * s * .28; c.translate(bump.dx * k, bump.dy * k); tilt = Math.sin(S.t * 50) * .12; }
      if (winT >= 0 && !S.calm) tilt = Math.sin(t * 9) * .16; c.rotate(tilt);
      c.fillStyle = '#334155'; rr(c, -s * .34, s * .2, s * .2, s * .19, s * .07); c.fill(); rr(c, s * .14, s * .2, s * .2, s * .19, s * .07); c.fill(); dot(c, -s * .24, s * .3, s * .045, '#94A3B8'); dot(c, s * .24, s * .3, s * .045, '#94A3B8');
      /* руки */ const up = R.mood === 'happy'; [-1, 1].forEach(d => { c.save(); c.translate(d * s * .33, s * .04); c.rotate(d * (up ? -1.2 + Math.sin(t * 16) * .3 : .5)); c.fillStyle = '#E2592B'; rr(c, d > 0 ? 0 : -s * .2, -s * .04, s * .2, s * .08, s * .04); c.fill(); dot(c, d * s * .21, 0, s * .06, '#FFC93C'); c.restore(); });
      rr(c, -s * .33, -s * .1, s * .66, s * .36, s * .12); c.fillStyle = grad(c, 0, -s * .1, 0, s * .26, '#FF9A56', '#EF6530'); c.fill(); rr(c, -s * .23, -s * .02, s * .46, s * .2, s * .08); c.fillStyle = '#16213F'; c.fill();
      const blink = (t % 3) < .12; c.fillStyle = c.strokeStyle = '#6FF7E3'; c.lineWidth = s * .03; c.lineCap = 'round';
      [-1, 1].forEach(d => { if (up) { c.beginPath(); c.arc(d * s * .11, s * .07, s * .04, Math.PI, TAU); c.stroke(); } else if (R.mood === 'wow') { c.beginPath(); c.moveTo(d * s * .11 - s * .03, s * .02); c.lineTo(d * s * .11 + s * .03, s * .08); c.moveTo(d * s * .11 + s * .03, s * .02); c.lineTo(d * s * .11 - s * .03, s * .08); c.stroke(); } else oval(c, d * s * .11 + R.dir * s * .015, s * .055, s * .032, blink ? s * .006 : s * .042); if (!up && R.mood !== 'wow') c.fill(); });
      c.beginPath(); if (R.mood === 'wow') c.arc(0, s * .14, s * .022, 0, TAU); else c.arc(0, s * .09, s * .055, .3, Math.PI - .3); c.stroke();
      emo(c, E.hero, 0, -s * .31, s * .38); c.globalAlpha = .28; c.beginPath(); c.arc(0, -s * .3, s * .29, Math.PI * .85, Math.PI * 2.15); c.closePath(); c.fillStyle = '#BFF3FF'; c.fill(); c.globalAlpha = .9; c.strokeStyle = '#E8FBFF'; c.lineWidth = s * .035; c.beginPath(); c.arc(0, -s * .3, s * .29, Math.PI * .85, Math.PI * 2.15); c.stroke(); c.beginPath(); c.arc(0, -s * .3, s * .22, Math.PI * 1.1, Math.PI * 1.35); c.stroke(); c.globalAlpha = 1;
      rr(c, -s * .29, -s * .15, s * .58, s * .07, s * .035); c.fillStyle = '#FFC93C'; c.fill(); c.restore();
    }
    function draw(c, W, H, dt, t) {
      const w = WORLD[round % 3], q = T(), wob = S.calm ? 0 : t; c.fillStyle = grad(c, 0, 0, 0, H, w.bg[0], w.bg[1]); c.fillRect(-10, -10, W + 20, H + 20);
      if (round % 3 === 0) { dot(c, W * .9, 26, 20, '#FFD84D'); for (let i = 0; i < 9; i++) { const x = hash(i + 4) * W, y = H * (.12 + hash(i + 8) * .85); dot(c, x, y, 9, '#6DBB4B'); dot(c, x + 9, y + 3, 7, '#7FCB5C'); } }
      if (round % 3 === 1) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 16; i++) { const x = (hash(i + 2) * W + wob * 6) % W, y = hash(i + 6) * H; c.beginPath(); c.arc(x, y, 9, Math.PI * 1.15, Math.PI * 1.85); c.arc(x + 15, y, 9, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); } }
      if (round % 3 === 2) { for (let i = 0; i < 40; i++) { c.globalAlpha = S.calm ? .8 : .4 + .5 * Math.abs(Math.sin(t + i)); dot(c, hash(i) * W, hash(i + 60) * H, 1 + hash(i + 20) * 1.6, '#FFF6D0'); } c.globalAlpha = 1; dot(c, W * .1, 30, 20, '#5AA9FF'); oval(c, W * .1 - 4, 24, 9, 6, '#7ED08A', .4); oval(c, W * .1 + 7, 36, 7, 5, '#7ED08A'); }
      /* вболівальники над полем */
      const fanN = S.W > 380 ? 3 : 2; for (let i = 0; i < fanN; i++) { const fx = W * (i + 1) / (fanN + 1), j = winT >= 0 && !S.calm ? Math.abs(Math.sin(t * 7 + i)) * 9 : 0; drawPal(c, Album.fan(uid, i + round), fx, q.y - 17 - j, 13, { t: wob, look: (xy(q, R.x, R.y)[0] - fx) / W, mood: winT >= 0 ? 'happy' : null, arms: winT >= 0 ? 'up' : '' }); }
      /* поле */
      const fw = q.cs * N, fh = q.ch * N, th = Math.max(10, q.cs * .18);
      rr(c, q.x - 7, q.y + th, fw + 14, fh + 8, 16); c.fillStyle = 'rgba(15,23,60,.25)'; c.fill(); rr(c, q.x - 7, q.y - 7, fw + 14, fh + 14 + th * .6, 16); c.fillStyle = w.side; c.fill();
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const px = q.x + x * q.cs, py = q.y + y * q.ch, on = lit[[x, y] + ''], fresh = on != null ? clamp(1 - (S.t - on) * 1.5, 0, 1) : 0; rr(c, px + 1.5, py + 1.5, q.cs - 3, q.ch - 3, 9); c.fillStyle = (x + y) % 2 ? w.a : w.b; c.fill(); if (on != null) { c.globalAlpha = .4 + fresh * .5; c.fillStyle = '#FFF3A8'; c.fill(); c.globalAlpha = 1; } }
      /* слід програми (3 клас після першої невдачі) і підказка-шлях */
      const trail = (seq, col, dash) => { let p = F.start.slice(); c.strokeStyle = col; c.lineWidth = q.cs * .1; c.lineCap = c.lineJoin = 'round'; c.setLineDash(dash ? [1, q.cs * .22] : []); c.beginPath(); let [a, b] = xy(q, p[0], p[1]); c.moveTo(a, b); for (const d of seq) { const n = [p[0] + D[d][0], p[1] + D[d][1]]; [a, b] = xy(q, n[0], n[1]); c.lineTo(a, b); if (!free(n[0], n[1])) break; p = n; } c.stroke(); c.setLineDash([]); };
      if (L === 3 && fails && !busy && winT < 0 && prog.length) trail(prog.flatMap(p => Array(p.n || 1).fill(p.d)), 'rgba(79,70,229,.75)', true);
      if (path) { if (S.t - pathT > 5) path = null; else trail(path.slice(0, Math.ceil((S.t - pathT) * 9)), 'rgba(16,150,90,.8)', false); }
      /* старт */ { const [a, b] = xy(q, F.start[0], F.start[1]); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.beginPath(); c.ellipse(a, b + q.ch * .1, q.cs * .34, q.ch * .3, 0, 0, TAU); c.stroke(); }
      if (R.k < 1) { R.k = Math.min(1, R.k + dt / (PROG ? .36 : .24)); const k = easeIO(R.k); R.x = lerp(R.fx, pos[0], k); R.y = lerp(R.fy, pos[1], k); } else { R.x = pos[0]; R.y = pos[1]; }
      if (R.md > 0 && (R.md -= dt) <= 0) R.mood = null;
      if (!PROG && winT < 0 && !over && host.querySelector('.gx-intro') == null) { idle += dt; if (idle > 9) { idle = 0; const r = route(pos, got); if (r && r.length) glow(r[0]); } }
      const all = got.size === F.items.length, size = q.cs * .56;
      for (let y = 0; y < N; y++) {
        F.bad.forEach((b, i) => { if (b[1] !== y) return; const [px, py] = xy(q, b[0], b[1]); let j = 0; if (bump && bump.x === b[0] && bump.y === b[1] && S.t - bump.t < .5 && !S.calm) j = Math.sin((S.t - bump.t) / .5 * Math.PI) * 14; oval(c, px, py + q.ch * .24, q.cs * .34, q.ch * .15, 'rgba(15,23,60,.22)'); c.save(); c.translate(px, py + q.ch * .2); c.rotate(S.calm ? 0 : Math.sin(t * 2 + i) * .05); emo(c, E.bad, 0, -q.ch * .22 - j, size); c.restore(); });
        if (F.goal[1] === y) { const [px, py] = xy(q, F.goal[0], F.goal[1]); if (all) { c.globalAlpha = .55; const bw = q.cs * .4; c.fillStyle = grad(c, 0, py - q.cs * 1.5, 0, py + 6, 'rgba(255,240,150,0)', '#FFF3A8'); c.beginPath(); c.moveTo(px - bw * 1.3, py - q.cs * 1.5); c.lineTo(px + bw * 1.3, py - q.cs * 1.5); c.lineTo(px + bw, py + q.ch * .2); c.lineTo(px - bw, py + q.ch * .2); c.closePath(); c.fill(); c.globalAlpha = 1; } oval(c, px, py + q.ch * .22, q.cs * .4, q.ch * .2, all ? '#FFC93C' : '#fff'); oval(c, px, py + q.ch * .18, q.cs * .34, q.ch * .15, all ? '#FFE795' : '#E2E8F0'); const b = all && !S.calm ? Math.abs(Math.sin(t * 4)) * 6 : 0; c.globalAlpha = all ? 1 : .75; emo(c, E.goal, px, py - q.ch * .08 - b, size * 1.1); c.globalAlpha = 1; }
        F.items.forEach((it, i) => { if (it[1] !== y && taken[i] == null) return; const [px, py] = xy(q, it[0], it[1]); if (taken[i] != null) { if (it[1] !== y) return; const k = (S.t - taken[i]) / .5; if (k < 1 && !S.calm) { c.globalAlpha = 1 - k; emo(c, E.item, px, py - k * q.cs, size * (1 + k * .6)); c.globalAlpha = 1; } return; } const b = S.calm ? 0 : Math.sin(t * 3 + i * 2) * 4; oval(c, px, py + q.ch * .25, q.cs * .22, q.ch * .1, 'rgba(15,23,60,.22)'); dot(c, px, py - 4 + b, q.cs * .36, 'rgba(255,255,255,.55)'); emo(c, E.item, px, py - 4 + b, size * .92); });
        if (Math.round(R.y) === y) { const [px, py] = xy(q, R.x, R.y); drawBot(c, px, py - q.ch * .06, q.cs * 1.02, t); }
      }
      if (bump && S.t - bump.t < .7) { const [px, py] = xy(q, R.x, R.y); for (let i = 0; i < 3; i++) { const a = S.t * 7 + i * TAU / 3; star(c, px + Math.cos(a) * q.cs * .4, py - q.cs * .62 + Math.sin(a) * 7, 7, a); } }
      if (ban > 0) { ban = Math.max(0, ban - dt * .6); c.save(); c.globalAlpha = Math.min(1, ban * 3); shout(c, `Рівень ${round + 1}`, W / 2, H * .44, 42, '#4338CA', W - 40); shout(c, w.n, W / 2, H * .44 + 44, 26, '#DB2777', W - 40); c.restore(); }
    }
    const press = d => { if (host.querySelector('.gx-intro')) return; PROG ? add(d) : step(d); };
    stage.querySelectorAll('.rb-pad button').forEach(b => b.onclick = () => press(b.dataset.d));
    if (PROG) { stage.querySelector('#rDel').onclick = () => { if (busy) return; prog.pop(); bug = -1; showProg(); }; stage.querySelector('#rGo').onclick = run; stage.querySelector('#rTip').onclick = () => { if (!busy) showPath(); }; const rp = stage.querySelector('#rRep'); if (rp) rp.onclick = () => { if (prog.length && !busy) { const p = prog[prog.length - 1]; p.n = Math.min(4, (p.n || 1) * 2); snd.play('tick'); showProg(); } }; }
    /* свайп по полю */
    let sw = null; host.addEventListener('pointerdown', e => { if (e.target === S.cv) sw = [e.clientX, e.clientY]; });
    const swUp = e => { if (!sw) return; const dx = e.clientX - sw[0], dy = e.clientY - sw[1]; sw = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u')); };
    window.addEventListener('pointerup', swUp);
    const key = e => { if (over || e.ctrlKey || e.altKey || e.metaKey) return; const d = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r' }[e.key]; if (!d) return; e.preventDefault(); press(d); };
    document.addEventListener('keydown', key);
    S.fit(); start(); ban = 0; S.go();
    fxIntro(host, { hero: Album.hero(uid), h: S.H, title: g.task || 'Допоможи роботу', text: PROG ? 'Склади програму зі стрілок: робот виконає її крок за кроком.' : 'Керуй стрілками: збери все потрібне й довези до мети.' }, () => { ban = 1; });
    return () => { over = true; S.stop(); document.removeEventListener('keydown', key); window.removeEventListener('pointerup', swUp); };
  }

  /* ---------- «Перегони знань»: траса з воротами-відповідями ----------
     Машинка чекає перед воротами, доки дитина читає. Правильні ворота дають прискорення
     та відрізок вільної їзди із зірочками; зачинені ворота м’яко відпружинюють.
     1–2 кл. — без суперника (1 кл. — 2 варіанти), 3–4 кл. — суперник їде, лише поки відкрите питання. */
  const GATE = ['#E5484D', '#2467D6', '#1F9D63', '#8B45E0', '#D97706', '#0E7490'], LET = 'АБВГДЕ';
  function drawKart(c, i, x, y, s, o) {
    c.save(); c.translate(x, y); c.rotate(o.tilt || 0); if (o.spin) c.scale(Math.cos(o.spin) || .05, 1);
    oval(c, 0, s * .5, s * .92, s * .14, 'rgba(10,16,50,.32)');
    if (o.fire) [-1, 1].forEach(d => { const l = s * (.5 + Math.random() * .3); c.beginPath(); c.moveTo(d * s * .34 - s * .13, s * .3); c.quadraticCurveTo(d * s * .34, s * .3 + l * 1.6, d * s * .34 + s * .13, s * .3); c.closePath(); c.fillStyle = '#FF8A00'; c.fill(); c.beginPath(); c.moveTo(d * s * .34 - s * .07, s * .3); c.quadraticCurveTo(d * s * .34, s * .3 + l, d * s * .34 + s * .07, s * .3); c.closePath(); c.fillStyle = '#FFE66B'; c.fill(); });
    drawPal(c, i, 0, -s * .5, s * .46, { t: o.t, back: !o.face, mood: o.face ? 'happy' : null, arms: o.face ? 'up' : '', noFeet: true, look: o.look });
    [-1, 1].forEach(d => { rr(c, d * s * .8 - s * .19, -s * .06, s * .38, s * .58, s * .13); c.fillStyle = '#1E2338'; c.fill(); rr(c, d * s * .8 - s * .1, s * .06, s * .2, s * .34, s * .07); c.fillStyle = '#4B5475'; c.fill(); });
    const p = PALS[i % PALS.length]; rr(c, -s * .7, -s * .12, s * 1.4, s * .46, s * .2); c.fillStyle = o.col || p.k; c.fill(); rr(c, -s * .62, -s * .12, s * 1.24, s * .2, s * .1); c.fillStyle = 'rgba(255,255,255,.28)'; c.fill();
    rr(c, -s * .86, -s * .3, s * 1.72, s * .13, s * .06); c.fillStyle = '#FFC93C'; c.fill(); c.fillRect(-s * .62, -s * .2, s * .08, s * .14); c.fillRect(s * .54, -s * .2, s * .08, s * .14);
    [-1, 1].forEach(d => { dot(c, d * s * .52, s * .12, s * .08, '#FF5D47'); dot(c, d * s * .34, s * .32, s * .1, '#94A3B8'); dot(c, d * s * .34, s * .32, s * .055, '#1E2338'); });
    rr(c, -s * .2, s * .04, s * .4, s * .22, s * .05); c.fillStyle = '#fff'; c.fill(); starPath(c, 0, s * .15, s * .085, 0, .5); c.fillStyle = '#F59E0B'; c.fill();
    c.restore();
  }
  function playRace(stage, g, done, ctx) {
    const L = ctx.lvl, uid = ctx.uid, hero = Album.hero(uid), foe = hero === 7 ? 15 : 7, n = Math.min(g.qs.length, [0, 3, 4, 5, 6][L] || 5);
    const qs = shuffle(g.qs).slice(0, n).map(([q, opts, ok]) => { let o = opts.map((t, i) => ({ t, ok: i === ok })); if (L <= 1) o = [o.find(x => x.ok), shuffle(o.filter(x => !x.ok))[0]].filter(Boolean); return { q, o: shuffle(o) }; });
    const rival = L >= 3, TICK = L >= 4 ? 5.2 : 7, CZ = 1.5, GZ = 2.75, VM = 11, DRIVE = [0, 3.6, 4, 4.4, 4.4][L] || 4;
    /* на довге питання суперник чекає довше: приблизно стільки, скільки треба, щоб його прочитати */
    const tickOf = i => { const Q = qs[Math.min(i, n - 1)]; return Math.max(TICK, (Q.q.length + Q.o.reduce((a, x) => a + String(x.t).length, 0)) * .09); };
    let qi = 0, me = 0, bot = 0, botT = 0, botV = 0, mistakes = 0, qMiss = 0, over = false, st = 'wait', pos = 0, stop = 0, gates = [], stars = [], mud = [], coins = 0, u = 0, tu = 0, hold = 0, kT = 0, lane = 0, spin = 0, face = 0, flash = 0, endZ = null, biome = 0, ban = 0, v = 0;
    stage.innerHTML = `<div class="g-bar"><span>Питання <b id="rcQ">1</b> з ${n}</span><span>Помилок: <b id="rcM">0</b></span><span>⭐ <b id="rcS">0</b></span><button type="button" class="gx-snd"></button></div>
      <div class="gx" tabindex="0"></div><div class="gx-ask" id="rcText" aria-live="polite"></div><div class="gx-box" id="rcOpts"></div>`;
    const host = stage.querySelector('.gx'), ask = stage.querySelector('#rcText'), box = stage.querySelector('#rcOpts'); soundBtn(stage);
    const S = fxScene(host, { label: 'Траса з воротами', height: w => clamp(Math.min(w * .72, (window.innerHeight || 800) * .42), 220, 400), draw });
    const BIO = [{ n: 'Лука', sky: ['#5CC2FF', '#D9F4FF'], g1: '#8BD45F', g2: '#7DC952', road: '#5B6178', road2: '#646B84', far: '#7FBF8E' }, { n: 'Снігові гори', sky: ['#7FB2F0', '#F3E3F5'], g1: '#F5FAFF', g2: '#E3EFFB', road: '#6A7A99', road2: '#7486A6', far: '#A9C1E3' }, { n: 'Зоряна дорога', sky: ['#15174D', '#7A4FC0'], g1: '#33307F', g2: '#2B2870', road: '#4A3F9A', road2: '#5548AB', far: '#241F63' }];
    /* проєкція: z = 1 — нижній край екрана */
    let hor = 0, HW = 0, curve = 0;
    const Y = z => hor + (S.H - hor) / z, X = (a, z) => S.W / 2 + (a - u * .5) * HW / z + curve * (1 - 1 / z) * (1 - 1 / z) * S.W * .32;
    const gu = (i, k) => -1 + (2 * i + 1) / k;
    function show() {
      const Q = qs[qi]; st = 'ask'; qMiss = 0; kT = 0; stage.querySelector('#rcQ').textContent = qi + 1; ask.textContent = Q.q;
      const short = Q.o.every(o => String(o.t).length <= 16) && Q.o.length > 1; box.style.minHeight = '';
      box.innerHTML = `<div class="gx-opts ${short ? 'short' : ''}">${Q.o.map((o, i) => `<button type="button" class="gx-opt" data-i="${i}" style="--g:${GATE[i]}"><b>${LET[i]}</b><span>${esc(o.t)}</span></button>`).join('')}</div>`;
      box.querySelectorAll('.gx-opt').forEach(b => b.onclick = () => choose(+b.dataset.i));
    }
    const optBtn = i => box.querySelector(`.gx-opt[data-i="${i}"]`);
    function choose(i) {
      if (over || st !== 'ask' || !gates[i] || gates[i].shut) return; const Q = qs[qi], b = optBtn(i); lane = i; kT = 0;
      if (Q.o[i].ok) {
        st = 'go'; me++; b.classList.add('ok'); box.querySelectorAll('.gx-opt').forEach(x => { x.disabled = true; }); snd.play('good', me); snd.play('boost'); face = 1.1;
      } else {
        st = 'no'; mistakes++; qMiss++; stage.querySelector('#rcM').textContent = mistakes; b.classList.add('no'); b.disabled = true;
        ask.textContent = Q.q; if (qMiss >= 2 || Q.o.filter((x, j) => !x.ok && !gates[j].shut).length <= 1) S.after(1.1, () => { const k = Q.o.findIndex(x => x.ok), h = optBtn(k); if (h && st !== 'go') { h.classList.add('tip'); gates[k].tip = true; } });
      }
    }
    function afterGate() {
      const x = X(u, CZ), y = Y(CZ); S.burst(x, y - 60, 26, 'star'); S.burst(x, y - 40, 20, 'conf'); S.float(['Так!', 'Молодець!', 'Клас!', 'Оце швидкість!', 'Супер!'][me % 5], S.W / 2, S.H * .42, '#15803D', 32); flash = .5; qi++;
      const last = qi >= n;
      if (S.calm) { S.after(1, () => { if (last) finish(true); else { biome = Math.min(2, Math.floor(qi * 3 / n)); u = tu = 0; setGates(); show(); } }); st = 'pause'; return; }
      st = 'drive'; const dist = VM * DRIVE; stop = pos + dist; stars = []; mud = [];
      const wave = rnd(0, 6); for (let i = 0; i < 9 + L; i++) stars.push({ z: pos + CZ + 5 + i * (dist - 11) / (8 + L), u: Math.sin(wave + i * .75) * .68 });
      if (L > 1) mud.push({ z: pos + CZ + dist * rnd(.4, .65), u: Math.sin(wave + 3) > 0 ? -.6 : .6 });
      if (last) endZ = stop + 1.2; else setGates(true);
      const h = box.offsetHeight; if (h) box.style.minHeight = h + 'px'; ask.textContent = last ? 'Попереду фініш! Збирай зірочки!' : 'Кермуй і збирай зірочки!';
      box.innerHTML = '<div class="gx-drive"><button type="button" data-h="-1" aria-label="Ліворуч">◀</button><button type="button" data-h="1" aria-label="Праворуч">▶</button></div>';
      box.querySelectorAll('.gx-drive button').forEach(b => { const d = +b.dataset.h, off = () => { if (hold === d) hold = 0; }; b.onpointerdown = e => { e.preventDefault(); hold = d; }; b.onpointerup = b.onpointerleave = b.onpointercancel = off; b.onclick = e => { if (e.detail === 0) tu = clamp(tu + d * .45, -.8, .8); }; });
    }
    function setGates(ahead) { const Q = qs[qi]; gates = Q.o.map(() => ({ shut: false })); gates.z = (ahead ? stop : pos) + GZ; }
    function finish(win) {
      if (over) return; over = true; st = 'end'; hold = 0; if (win) { snd.play('win'); S.rain(100); face = 9; } else { ask.textContent = 'Суперник уже на фініші!'; box.innerHTML = ''; }
      S.after(win ? 2.8 : 1.8, () => { S.stop(); done(!win ? (me >= n / 2 ? 1 : 0) : mistakes === 0 ? 3 : mistakes <= 1 ? 2 : 1, win ? `Фініш! Правильних відповідей: ${n}, помилок: ${mistakes}.${coins ? ` Зірочок на трасі: ${coins}.` : ''}` : `Цього разу суперник фінішував першим. Правильних відповідей: ${me} з ${n}. Наступний заїзд буде кращим!`); });
    }
    function update(dt) {
      kT += dt; if (face > 0) face -= dt; if (flash > 0) flash -= dt; if (spin > 0) spin = Math.max(0, spin - dt * 9); v = 0;
      if (st === 'ask') {
        tu = 0; if (rival) { botT += dt; if (botT >= tickOf(bot)) { botT = 0; bot++; if (bot >= n) return finish(me >= n); } }
      } else if (st === 'no') {
        const k = kT / 1.05, tz = gu(lane, gates.length); tu = k < .6 ? tz : 0; pos = stop + (S.calm ? 0 : (k < .45 ? easeIO(k / .45) : 1 - easeOut((k - .45) / .55)) * .85);
        if (k >= .45 && !gates[lane].shut) { gates[lane].shut = true; snd.play('bump'); S.shake = .25; S.burst(X(tz, CZ + .3), Y(CZ + .3) - 30, 12, 'puff', '#fff'); S.float('Тут зачинено', S.W / 2, S.H * .3, '#B45309', 26); }
        if (k >= 1) { pos = stop; st = 'ask'; }
      } else if (st === 'go') {
        tu = gu(lane, gates.length); if (S.calm) { if (kT > .3) afterGate(); } else { if (kT > .22) { v = 9 * Math.min(1, (kT - .22) * 4); pos += v * dt; } if (gates.z - pos < CZ + .05) { gates.gone = true; afterGate(); } }
      } else if (st === 'drive') {
        const left = stop - pos; v = Math.min(VM, Math.max(1.2, left * 2.6)); pos += v * dt; if (hold) tu = clamp(tu + hold * dt * 2.3, -.8, .8); if (left < VM * .35 && !hold) tu = lerp(tu, 0, dt * 4);
        stars.forEach(s => { if (!s.got && Math.abs(s.z - pos - CZ) < .45 && Math.abs(s.u - u) < .34) { s.got = true; coins++; stage.querySelector('#rcS').textContent = coins; snd.play('coin'); S.burst(X(s.u, CZ), Y(CZ) - 36, 5, 'star'); } });
        mud.forEach(s => { if (!s.got && Math.abs(s.z - pos - CZ) < .4 && Math.abs(s.u - u) < .34) { s.got = true; spin = TAU; snd.play('slide'); S.float('Юхууу!', X(u, CZ), Y(CZ) - 90, '#0E7490', 26); } });
        if (left <= .06) { pos = stop; hold = 0; if (endZ != null) { finish(true); } else { const nb = Math.min(2, Math.floor(qi * 3 / n)); stars = []; mud = []; show(); if (nb !== biome) { biome = nb; ban = 1; } } }
      }
      u = lerp(u, tu, 1 - Math.exp(-dt * 9)); botV = lerp(botV, bot + (rival ? Math.min(1, botT / tickOf(bot)) : 0), 1 - Math.exp(-dt * 3));
    }
    function sideObj(c, x, y, s, k, t) {
      const r = hash(k * 3.3);
      if (k % 6 === 0) { drawPal(c, Album.fan(uid, Math.abs(k / 6)), x, y - s * .5, s * .42, { t, mood: st === 'ask' ? null : 'happy', arms: st === 'ask' ? '' : 'up', look: x < S.W / 2 ? 1 : -1 }); return; }
      oval(c, x, y, s * .5, s * .1, 'rgba(10,16,50,.2)');
      if (biome === 0) { if (r < .7) { c.fillStyle = '#8B5A33'; c.fillRect(x - s * .08, y - s * .6, s * .16, s * .6); dot(c, x, y - s * 1.05, s * .52, '#3FA04E'); dot(c, x - s * .14, y - s * 1.18, s * .34, '#5DBB63'); if (r < .35) [[-.2, -.9], [.24, -1.1], [.05, -1.32]].forEach(([a, b]) => dot(c, x + a * s, y + b * s, s * .08, '#FF5D47')); } else { dot(c, x - s * .2, y - s * .2, s * .26, '#4CAF50'); dot(c, x + s * .18, y - s * .24, s * .3, '#66BB6A'); dot(c, x, y - s * .36, s * .07, '#FFD84D'); } }
      else if (biome === 1) { if (r < .72) { [0, 1, 2].forEach(j => { const w = s * (.56 - j * .13), b = y - s * (.14 + j * .42); c.beginPath(); c.moveTo(x - w, b); c.lineTo(x + w, b); c.lineTo(x, b - s * .66); c.closePath(); c.fillStyle = '#2F7F6B'; c.fill(); c.beginPath(); c.moveTo(x - w * .45, b - s * .36); c.lineTo(x + w * .45, b - s * .36); c.lineTo(x, b - s * .66); c.closePath(); c.fillStyle = '#fff'; c.fill(); }); } else { dot(c, x, y - s * .26, s * .3, '#fff'); dot(c, x, y - s * .7, s * .22, '#fff'); dot(c, x - s * .07, y - s * .74, s * .03, '#1E293B'); dot(c, x + s * .07, y - s * .74, s * .03, '#1E293B'); c.beginPath(); c.moveTo(x, y - s * .7); c.lineTo(x + s * .22, y - s * .64); c.lineTo(x, y - s * .62); c.fillStyle = '#FF8A3D'; c.fill(); } }
      else { const f = ['#6FF7E3', '#FF8FD0', '#FFD84D'][Math.floor(r * 3)]; [[0, 1], [-.28, .62], [.28, .7]].forEach(([a, h]) => { c.beginPath(); c.moveTo(x + a * s - s * .15, y); c.lineTo(x + a * s - s * .18, y - s * h * .7); c.lineTo(x + a * s, y - s * h); c.lineTo(x + a * s + s * .18, y - s * h * .7); c.lineTo(x + a * s + s * .15, y); c.closePath(); c.fillStyle = f; c.fill(); c.beginPath(); c.moveTo(x + a * s, y); c.lineTo(x + a * s, y - s * h); c.lineTo(x + a * s + s * .18, y - s * h * .7); c.lineTo(x + a * s + s * .15, y); c.closePath(); c.fillStyle = 'rgba(30,20,90,.22)'; c.fill(); }); }
    }
    function arch(c, x, y, w, col, txt, o) {
      const h = w * 1.05, p = w * .12; c.fillStyle = 'rgba(10,16,50,.2)'; c.fillRect(x - w / 2, y - 2, w, 4);
      if (o.shut) { c.globalAlpha = .92; rr(c, x - w / 2 + p, y - h * .74, w - p * 2, h * .74, w * .06); c.fillStyle = '#94A3B8'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = w * .1; c.lineCap = 'round'; const q = w * .17, cy = y - h * .36; c.beginPath(); c.moveTo(x - q, cy - q); c.lineTo(x + q, cy + q); c.moveTo(x + q, cy - q); c.lineTo(x - q, cy + q); c.stroke(); c.globalAlpha = 1; col = '#94A3B8'; }
      else if (o.tip) { c.globalAlpha = .45 + Math.sin(S.t * 8) * .25; c.fillStyle = '#FFF3A8'; c.fillRect(x - w / 2 + p, y - h * .8, w - p * 2, h * .8); c.globalAlpha = 1; }
      c.fillStyle = col; rr(c, x - w / 2, y - h, p, h, p * .4); c.fill(); rr(c, x + w / 2 - p, y - h, p, h, p * .4); c.fill(); rr(c, x - w / 2 - p * .3, y - h * 1.34, w + p * .6, h * .46, w * .1); c.fill(); rr(c, x - w / 2 + p * .4, y - h * 1.28, w - p * .8, h * .34, w * .07); c.fillStyle = '#fff'; c.fill();
      c.font = `800 ${Math.max(10, h * .3)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(txt, x, y - h * 1.1);
    }
    function draw(c, W, H, dt, t) {
      update(dt); hor = H * .36; HW = Math.min(W * .62, H * 1.08); curve = S.calm ? 0 : Math.sin(pos * .05) * (st === 'drive' ? 1 : .55) || 0; const B = BIO[biome];
      c.fillStyle = grad(c, 0, 0, 0, hor + 6, B.sky[0], B.sky[1]); c.fillRect(-10, -10, W + 20, hor + 20);
      if (biome === 2) { for (let i = 0; i < 40; i++) { c.globalAlpha = S.calm ? .8 : .4 + .5 * Math.abs(Math.sin(t * 1.3 + i)); dot(c, hash(i) * W, hash(i + 60) * hor, .8 + hash(i + 20) * 1.6, '#FFF6D0'); } c.globalAlpha = 1; dot(c, W * .8, hor * .4, hor * .2, '#FFB3C7'); c.strokeStyle = '#FFE0A8'; c.lineWidth = 4; c.beginPath(); c.ellipse(W * .8, hor * .4, hor * .34, hor * .08, -.3, 0, TAU); c.stroke(); }
      else { dot(c, W * .82, hor * .36, hor * .17, '#FFE27A'); c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 3; i++) { const x = ((hash(i + 2) * W + t * (S.calm ? 0 : 5)) % (W + 120)) - 60, y = hor * (.22 + i * .14); [[0, 0, 15], [-16, 5, 10], [17, 5, 11]].forEach(([a, b, r]) => dot(c, x + a, y + b, r)); } }
      { const sh = -curve * W * .12; for (let j = -1; j < 6; j++) { const x = sh + j * W / 4 + hash(j + 9) * 40, h = hor * (.34 + hash(j + 3) * .3), w = W * .2; c.beginPath(); if (biome === 0) { c.ellipse(x, hor + 4, w, h * .7, 0, Math.PI, TAU); } else { c.moveTo(x - w, hor + 4); c.lineTo(x, hor - h * 1.15); c.lineTo(x + w, hor + 4); } c.closePath(); c.fillStyle = B.far; c.fill(); if (biome === 1) { c.beginPath(); c.moveTo(x - w * .3, hor - h * .8); c.lineTo(x, hor - h * 1.15); c.lineTo(x + w * .3, hor - h * .8); c.lineTo(x + w * .1, hor - h * .72); c.lineTo(x - w * .08, hor - h * .84); c.closePath(); c.fillStyle = '#fff'; c.fill(); } } }
      /* дорога смугами від горизонту до нас */
      c.fillStyle = B.g1; c.fillRect(-10, hor, W + 20, H - hor + 10);
      const SL = .95, k0 = Math.floor((pos + 1) / SL), quad = (a, b, z1, z2, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(X(a, z2), Y(z2)); c.lineTo(X(b, z2), Y(z2)); c.lineTo(X(b, z1), Y(z1) + .8); c.lineTo(X(a, z1), Y(z1) + .8); c.closePath(); c.fill(); };
      for (let k = k0 + 42; k >= k0; k--) { const z1 = Math.max(.96, k * SL - pos), z2 = (k + 1) * SL - pos; if (z2 <= .97) continue; const e = k % 2; if (e) { c.fillStyle = B.g2; c.fillRect(-10, Y(z2), W + 20, Y(z1) - Y(z2) + 1); } quad(-1.12, 1.12, z1, z2, biome === 2 ? (e ? '#6FF7E3' : '#FF8FD0') : e ? '#F04E4E' : '#fff'); quad(-1, 1, z1, z2, e ? B.road : B.road2); if (e) [-.33, .33].forEach(a => quad(a - .018, a + .018, z1, z2, 'rgba(255,255,255,.75)')); }
      /* предмети від далеких до близьких */
      const it = [], add = (z, f) => { if (z > 1.02 && z < 34) it.push([z, f]); };
      const s0 = Math.floor(pos / 1.7); for (let k = s0; k < s0 + 20; k++) { const z = k * 1.7 - pos, sd = k % 2 ? 1 : -1, a = sd * (1.42 + hash(k * 1.7) * .9); add(z, () => sideObj(c, X(a, z), Y(z), HW / z * .5, k, t)); }
      if (!gates.gone || st === 'drive') { const z = gates.z - pos; if (gates.length && !(gates.gone && z < CZ)) add(z, () => gates.forEach((q, i) => { const w = 2 / gates.length * HW / z * .94; arch(c, X(gu(i, gates.length), z), Y(z), w, GATE[i], LET[i], q); })); }
      stars.forEach(s => { const z = s.z - pos; if (!s.got) add(z, () => { const r = HW / z * .11; oval(c, X(s.u, z), Y(z), r, r * .3, 'rgba(10,16,50,.25)'); star(c, X(s.u, z), Y(z) - r * 1.7 - Math.sin(t * 4 + s.z) * r * .2, r, Math.sin(t * 3 + s.z) * .3); }); });
      mud.forEach(s => { const z = s.z - pos; add(z, () => { const r = HW / z * .26; oval(c, X(s.u, z), Y(z), r, r * .28, '#3FA7D6'); oval(c, X(s.u, z) - r * .2, Y(z) - r * .04, r * .5, r * .1, '#9BE1FF'); }); });
      if (endZ != null) { const z = endZ - pos; add(z, () => { const x = X(0, z), y = Y(z), w = HW / z * 2.2, h = w * .42; c.fillStyle = '#4F46E5'; c.fillRect(x - w / 2, y - h, w * .035, h); c.fillRect(x + w / 2 - w * .035, y - h, w * .035, h); const q = w / 16; for (let a = 0; a < 16; a++) for (let b = 0; b < 2; b++) { c.fillStyle = (a + b) % 2 ? '#1B1640' : '#fff'; c.fillRect(x - w / 2 + a * q, y - h - q * 2 + b * q, q + .5, q + .5); } rr(c, x - w * .17, y - h - q * 1.9, w * .34, q * 1.8, q * .4); c.fillStyle = '#FFC93C'; c.fill(); c.font = `800 ${q * 1.2}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1B1640'; c.fillText('ФІНІШ', x, y - h - q * .95); }); }
      const df = botV - me; if (rival && df > .06 && df < 2.2) { const z = GZ + .5 + df * 2.4; add(z, () => drawKart(c, foe, X(.62, z), Y(z) - HW / z * .1, HW / z * .2, { t, col: '#475569', look: -1 })); }
      const ks = clamp(HW / CZ * .24, 26, 58); add(CZ, () => { const bob = S.calm ? 0 : Math.sin(t * (st === 'ask' ? 16 : 30)) * 1.2; drawKart(c, hero, X(u, CZ), Y(CZ) - ks * .5 + bob, ks, { t, tilt: clamp((tu - u) * .35, -.25, .25), fire: !S.calm && (st === 'go' || (st === 'drive' && v > VM * .7)), face: face > 0, spin, look: 0 }); });
      it.sort((a, b) => b[0] - a[0]).forEach(x => x[1]());
      if (!S.calm && v > VM * .8) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = hash(i + Math.floor(t * 14)) * TAU, r1 = Math.max(W, H) * .42, r2 = r1 + 50; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r1, H * .5 + Math.sin(a) * r1 * .7); c.lineTo(W / 2 + Math.cos(a) * r2, H * .5 + Math.sin(a) * r2 * .7); c.stroke(); } }
      /* мапа заїзду */
      const mx = 30, mw = W - 60, my = 20; rr(c, mx - 12, my - 6, mw + 24, 12, 6); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill(); const pr = clamp((me - (st === 'drive' ? clamp((stop - pos) / (VM * DRIVE), 0, 1) : st === 'go' ? 1 : 0)) / n, 0, 1); rr(c, mx - 12, my - 6, 12 + mw * pr, 12, 6); c.fillStyle = '#2BB673'; c.fill(); for (let i = 1; i < n; i++) dot(c, mx + mw * i / n, my, 3.5, '#94A3B8'); emo(c, '🏁', mx + mw, my, 24);
      if (rival) drawPal(c, foe, mx + mw * clamp(botV / n, 0, 1), my + 3, 9, { t, noFeet: true }); drawPal(c, hero, mx + mw * pr, my + 3, 11, { t, noFeet: true, mood: face > 0 ? 'happy' : null });
      if (ban > 0) { ban = Math.max(0, ban - dt * .55); c.save(); c.globalAlpha = Math.min(1, ban * 3); shout(c, B.n, W / 2, H * .24, 30, '#4338CA', W - 40); c.restore(); }
    }
    /* керування: палець або мишка, стрілки, цифри */
    let drag = false; const steer = e => { const [x] = S.at(e); tu = clamp((x - S.W / 2) / (HW / CZ) / .62, -.8, .8); };
    host.addEventListener('pointerdown', e => { if (e.target !== S.cv) return; if (st === 'drive') { drag = true; steer(e); } else if (st === 'ask') { const [x, y] = S.at(e), z = gates.z - pos, w = 2 / gates.length * HW / z; if (y < Y(z) + 14 && y > Y(z) - w * 1.6) { const i = gates.findIndex((_, j) => Math.abs(X(gu(j, gates.length), z) - x) < w / 2); if (i >= 0) choose(i); } } });
    host.addEventListener('pointermove', e => { if (st === 'drive' && (drag || e.pointerType === 'mouse')) steer(e); });
    const up = () => { drag = false; }; window.addEventListener('pointerup', up);
    const key = e => { if (over || e.ctrlKey || e.altKey || e.metaKey) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && st === 'drive') { e.preventDefault(); hold = e.type === 'keydown' ? d : (hold === d ? 0 : hold); } else if (e.type === 'keyup' && d && hold === d) hold = 0; else if (e.type === 'keydown' && st === 'ask' && /^[1-6]$/.test(e.key)) choose(+e.key - 1); };
    document.addEventListener('keydown', key); document.addEventListener('keyup', key);
    setGates(); stop = pos; S.go();
    fxIntro(host, { hero, h: S.H, title: 'Перегони знань', text: rival ? 'Прочитай питання й обери ворота з правильною відповіддю. Випередь суперника!' : 'Прочитай питання й обери ворота з правильною відповіддю. Поспішати не треба!', btn: 'На старт ▶' }, () => { ban = 1; show(); });
    return () => { over = true; S.stop(); window.removeEventListener('pointerup', up); document.removeEventListener('keydown', key); document.removeEventListener('keyup', key); };
  }

  Object.assign(PLAY, { catch: playCatch, race: playRace, robot: playRobot });

  /* ---------- зберігання зірок (на цьому пристрої) ---------- */
  const key = (o, gi) => ['games', o.uid || 'guest', o.course, o.lesson, gi].join(':');
  const getStars = (o, gi) => { try { return +localStorage.getItem(key(o, gi)) || 0; } catch (e) { return 0; } };
  const setStars = (o, gi, n) => { try { if (n > getStars(o, gi)) localStorage.setItem(key(o, gi), n); } catch (e) { /* ignore */ } };

  window.Games = {
    META,
    has(course, lid) { const G = window.GAMES && window.GAMES[course]; return !!(G && G[lid] && G[lid].length); },
    list(course, lid) { return (window.GAMES && window.GAMES[course] && window.GAMES[course][lid]) || []; },
    stars: getStars,
    TYPES: Object.keys(META),
    /* альбом наліпок і картинка героя — для інших сторінок порталу */
    album(box, uid) { fxCss(); mountAlbum(box, uid); },
    pal: palPic,
    /* меню ігор уроку */
    menu(box, o) {
      const games = this.list(o.course, o.lesson);
      box.innerHTML = `<div class="games-menu">${games.map((g, i) => {
        const m = META[g.type] || { icon: '🎮', name: 'Гра', about: '' };
        return `<a class="card game-card ${ANIM.includes(g.type) ? 'anim' : ''}" href="${o.href(i)}" style="--gc:${['#FF7A59', '#2BB673', '#3B82F6', '#A855F7', '#FFB020', '#EC4899'][i % 6]}">
          <span class="gc-ico">${m.icon}</span><h3>${esc(g.h || m.name)}</h3><p>${esc(m.about)}</p>${starsHtml(getStars(o, i))}<span class="btn brand sm">Грати ▶</span></a>`;
      }).join('')}</div>${games.some(g => FUN.includes(g.type)) ? '<div class="gx-albbox" id="gxAlbum"></div>' : ''}`;
      const alb = box.querySelector('#gxAlbum'); if (alb) { fxCss(); mountAlbum(alb, o.uid); }
    },
    /* одна гра */
    play(box, o, gi) {
      const games = this.list(o.course, o.lesson);
      const g = games[gi]; if (!g || !PLAY[g.type]) throw new Error('Гру не знайдено');
      const m = META[g.type], fun = FUN.includes(g.type);
      if (fun) fxCss();
      let stop = null;
      const start = () => {
        if (stop) stop();
        box.innerHTML = `<div class="card game-play"><div class="gp-head"><span class="gc-ico">${m.icon}</span><div><h2>${esc(g.h || m.name)}</h2><p class="muted">${esc(m.about)}${ANIM.includes(g.type) && o.lvl ? ` <span class="g-lvl">${LVL_TXT[o.lvl] || ''}</span>` : ''}</p></div></div><div class="gp-stage" id="gpStage"></div></div>`;
        const stage = box.querySelector('#gpStage');
        stop = PLAY[g.type](stage, g, (stars, text) => {
          stop = null;
          const best = Math.max(stars, getStars(o, gi));
          setStars(o, gi, stars);
          if (o.onStars) try { o.onStars(gi, best, g.type); } catch (e) { /* зірки збережено локально */ }
          const next = gi + 1 < games.length;
          stage.innerHTML = `<div class="g-result"><div class="gr-emoji">${stars >= 3 ? '🏆' : stars === 2 ? '🎉' : stars === 1 ? '👍' : '💪'}</div>
            ${starsHtml(stars)}<h3>${stars >= 3 ? 'Чудово!' : stars === 2 ? 'Молодець!' : stars === 1 ? 'Непогано!' : 'Спробуй ще!'}</h3><p>${esc(text)}</p>
            <div class="gr-btns"><button class="btn light" id="grAgain">🔁 Ще раз</button>${next ? `<a class="btn brand" href="${o.href(gi + 1)}">Наступна гра ▶</a>` : `<a class="btn brand" href="${o.menuHref}">🎮 Усі ігри</a>`}</div></div>`;
          stage.querySelector('#grAgain').onclick = start;
          if (fun) {
            const nw = stars > 0 ? Album.win(o.uid, [o.course, o.lesson, gi].join(':')) : null, res = stage.querySelector('.g-result'), em = stage.querySelector('.gr-emoji');
            em.textContent = ''; em.appendChild(palPic(Album.hero(o.uid), 130, { mood: stars ? 'happy' : null, arms: stars ? 'up' : '' }));
            if (nw) { snd.play('sticker'); res.insertAdjacentHTML('beforeend', `<div class="gx-new"><span></span><div><b>${nw.gold ? 'Золота наліпка' : 'Новий друг'}: ${esc(PALS[nw.i].n)}!</b><small>${esc(PALS[nw.i].n)} ${esc(PALS[nw.i].d)}. Тепер можна грати за цього героя.</small></div></div>`); res.querySelector('.gx-new span').appendChild(palPic(nw.i, 96, { mood: 'happy', arms: 'up' })); }
            const ab = document.createElement('div'); ab.className = 'gx-albbox'; res.appendChild(ab); mountAlbum(ab, o.uid, nw ? nw.i : null);
          }
        }, { lvl: clamp(o.lvl || 2, 1, 4), uid: o.uid || 'guest' }) || null;
      };
      start();
      return { destroy() { if (stop) stop(); } };
    }
  };
})();
