/* Інтерактивні ігри до уроків (для молодших класів).
   Дані: window.GAMES[курс][урок] = [гра, гра, гра] — файли data/courses/<курс>/gN.js (поле games курсу).
   Типи ігор:
     memory — «Знайди пару»:     { type:'memory', h, pairs:[[a, b], …] }
     word   — «Склади слово»:    { type:'word', h, words:[[СЛОВО, підказка], …] }
     catch  — «Лови правильне»:  { type:'catch', h, q, good:[…], bad:[…], goal }
     odd    — «Знайди зайве»:    { type:'odd', h, rounds:[[[4 варіанти], індекс зайвого, пояснення], …] }
     speed  — «Так чи ні»:       { type:'speed', h, items:[[твердження, true|false], …], seconds }
   Анімовані ігри й симуляція (складність — за класом курсу, рівень 1–4):
     sort   — «Розклади по кошиках»: { type:'sort', h, bins:[[емодзі, назва], …], items:[[текст, № кошика], …] }
     order  — «Що спочатку?»:        { type:'order', h, q, steps:[крок1, крок2, …] } (кроки — у правильному порядку)
     robot  — «Робот-помічник» (симуляція): { type:'robot', h, task, hero, item, bad, goal }
       1–2 кл. — керування стрілками напряму; 3–4 кл. — спершу складають програму, потім запускають;
       4 кл. — ще й команда «повтори ×2». Поле генерується так, що завдання завжди можна виконати.
     race   — «Перегони знань»: { type:'race', h, qs:[[питання, [варіанти], № правильного], …] }
       1–2 кл. — без суперника (1 кл. — 2 варіанти), 3–4 кл. — суперник їде за таймером.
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
    catch: { icon: '🎈', name: 'Лови правильне', about: 'Натискай лише на кульки з правильними словами.' },
    odd: { icon: '🔍', name: 'Знайди зайве', about: 'У кожному рядку одне слово зайве. Знайди його!' },
    speed: { icon: '⚡', name: 'Так чи ні?', about: 'Встигни відповісти на якомога більше тверджень.' },
    sort: { icon: '🧺', name: 'Розклади по кошиках', about: 'Кожну картку поклади в правильний кошик.' },
    order: { icon: '🚂', name: 'Що спочатку?', about: 'Збери потяг: вибирай кроки по черзі — від першого до останнього.' },
    robot: { icon: '🤖', name: 'Робот-помічник', about: 'Проведи робота до мети й збери все потрібне. Обходь перешкоди!' },
    race: { icon: '🏎', name: 'Перегони знань', about: 'Відповідай правильно — і твоя машинка мчить до фінішу!' },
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

    catch(stage, g, done) {
      const goal = g.goal || Math.min(8, g.good.length + 3);
      let caught = 0, hearts = 3, over = false, n = 0;
      stage.innerHTML = `<div class="c-q">${esc(g.q)}</div>
        <div class="g-bar"><span>Спіймано: <b id="cC">0</b> / ${goal}</span><span id="cH" class="c-hearts">❤️❤️❤️</span></div>
        <div class="c-sky" id="cSky"></div>`;
      const sky = stage.querySelector('#cSky');
      const colors = ['#FF7A59', '#FFB020', '#2BB673', '#14B8C4', '#3B82F6', '#A855F7', '#EC4899'];
      let goodBag = [], badBag = [];
      const take = (bag, src) => { if (!bag.length) bag.push(...shuffle(src)); return bag.pop(); };
      function spawn() {
        if (over) return;
        const good = Math.random() < 0.55;
        const text = good ? take(goodBag, g.good) : take(badBag, g.bad);
        const b = document.createElement('button');
        b.className = 'c-ball'; b.textContent = text;
        b.style.left = (5 + Math.random() * 62) + '%';
        b.style.background = colors[n++ % colors.length];
        b.style.animationDuration = (6.5 + Math.random() * 2) + 's';
        b.onclick = () => {
          if (over || b.classList.contains('hit')) return;
          b.classList.add('hit', good ? 'good' : 'bad');
          if (good) { beep(true); caught++; stage.querySelector('#cC').textContent = caught; }
          else { beep(false); hearts--; stage.querySelector('#cH').textContent = '❤️'.repeat(hearts) + '🤍'.repeat(3 - hearts); }
          setTimeout(() => b.remove(), 450);
          if (caught >= goal) finish(true); else if (hearts <= 0) finish(false);
        };
        b.addEventListener('animationend', () => b.remove());
        sky.appendChild(b);
      }
      function finish(win) {
        over = true; clearInterval(timer);
        setTimeout(() => done(win ? hearts : 0, win ? `Спіймано ${pl(caught, 'правильну кульку', 'правильні кульки', 'правильних кульок')}!` : 'Ой, закінчилися сердечка. Спробуй ще раз!'), 500);
      }
      spawn();
      const timer = setInterval(spawn, 1150);
      return () => { over = true; clearInterval(timer); };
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

    /* ---------- «Робот-помічник» — симуляція виконавця на клітчастому полі ---------- */
    robot(stage, g, done, ctx) {
      const L = ctx.lvl;
      const N = [0, 4, 5, 6, 6][L], ROUNDS = L <= 1 ? 2 : 3;
      const nItems = [0, 1, 2, 2, 3][L], nBad = [0, 1, 3, 5, 7][L];
      const PROG = L >= 3, REP = L >= 4;
      const D = { u: [0, -1, '⬆️'], d: [0, 1, '⬇️'], l: [-1, 0, '⬅️'], r: [1, 0, '➡️'] };
      let round = 0, mistakes = 0, over = false, timers = [];
      const later = (f, ms) => timers.push(setTimeout(f, ms));
      /* поле, де мету й усі предмети завжди можна досягти */
      function makeField() {
        for (let tries = 0; tries < 300; tries++) {
          const cells = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) cells.push([x, y]);
          const sh = shuffle(cells), start = sh[0], goal = sh[1];
          if (Math.abs(start[0] - goal[0]) + Math.abs(start[1] - goal[1]) < N - 1) continue;
          const items = sh.slice(2, 2 + nItems), bad = sh.slice(2 + nItems, 2 + nItems + nBad);
          const block = new Set(bad.map(c => c + ''));
          const seen = new Set([start + '']), q = [start];
          while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of Object.values(D)) { const nx = x + dx, ny = y + dy, k = [nx, ny] + ''; if (nx < 0 || ny < 0 || nx >= N || ny >= N || block.has(k) || seen.has(k)) continue; seen.add(k); q.push([nx, ny]); } }
          if (seen.has(goal + '') && items.every(c => seen.has(c + ''))) return { start, goal, items, bad };
        }
        return { start: [0, 0], goal: [N - 1, N - 1], items: [], bad: [] };
      }
      let F, pos, got, prog;
      function draw() {
        F = makeField(); pos = F.start.slice(); got = new Set(); prog = [];
        stage.innerHTML = `<div class="g-bar"><span>Завдання <b>${round + 1}</b> з ${ROUNDS}</span><span>Помилок: <b id="rMs">${mistakes}</b></span></div>
          <p class="rb-task">${esc(g.task || 'Збери все й дійди до мети')}: ${nItems ? `збери ${esc(g.item || '⭐')} ×${nItems} і ` : ''}дійди до ${esc(g.goal || '🏁')}${nBad ? `, обходь ${esc(g.bad || '🪨')}` : ''}.</p>
          <div class="rb-wrap"><div class="rb-grid" style="--n:${N}">${Array.from({ length: N * N }, (_, i) => `<div class="rb-cell ${(i % N + Math.floor(i / N)) % 2 ? 'alt' : ''}" data-c="${i % N},${Math.floor(i / N)}"></div>`).join('')}
            <span class="rb-hero" id="rHero">${esc(g.hero || '🤖')}</span></div>
            <div class="rb-ctl">${PROG ? `<div class="rb-prog" id="rProg"><span class="muted">Програма порожня — додай команди</span></div>` : ''}
              <div class="rb-pad"><span></span><button data-d="u">⬆️</button><span></span><button data-d="l">⬅️</button><button data-d="d">⬇️</button><button data-d="r">➡️</button></div>
              ${PROG ? `<div class="rb-run">${REP ? '<button class="btn light sm" id="rRep" title="Повторити останню команду ще раз">🔁 ×2</button>' : ''}<button class="btn light sm" id="rDel">⌫ Стерти</button><button class="btn brand" id="rGo">▶ Запустити</button></div>` : ''}</div></div>
          <p class="g-hint">${PROG ? 'Склади програму з команд, потім натисни «Запустити». Робот виконає команди по черзі.' : 'Натискай стрілки — робот одразу зробить крок.'}</p>`;
        const gridEl = stage.querySelector('.rb-grid'); const fitCs = () => { if (gridEl.isConnected) gridEl.style.setProperty('--cs', (gridEl.clientWidth / N) + 'px'); };
        fitCs(); if (window.ResizeObserver) new ResizeObserver(fitCs).observe(gridEl);
        F.items.forEach(c => cellAt(c).innerHTML = `<span class="rb-item">${esc(g.item || '⭐')}</span>`);
        F.bad.forEach(c => cellAt(c).innerHTML = `<span class="rb-bad">${esc(g.bad || '🪨')}</span>`);
        cellAt(F.goal).innerHTML = `<span class="rb-goal">${esc(g.goal || '🏁')}</span>`;
        place(false);
        stage.querySelectorAll('.rb-pad button').forEach(b => b.onclick = () => PROG ? add(b.dataset.d) : step(b.dataset.d));
        if (PROG) {
          stage.querySelector('#rDel').onclick = () => { prog.pop(); showProg(); };
          stage.querySelector('#rGo').onclick = run;
          const rp = stage.querySelector('#rRep'); if (rp) rp.onclick = () => { if (prog.length) { prog[prog.length - 1].n = Math.min(4, (prog[prog.length - 1].n || 1) * 2); showProg(); } };
        }
      }
      const cellAt = c => stage.querySelector(`.rb-cell[data-c="${c[0]},${c[1]}"]`);
      function place(anim) { const h = stage.querySelector('#rHero'); if (!h) return; h.style.transition = anim ? '' : 'none'; h.style.transform = `translate(${pos[0] * 100}%, ${pos[1] * 100}%)`; }
      function add(d) { if (prog.length >= 20) return; prog.push({ d, n: 1 }); showProg(); }
      function showProg() {
        const el = stage.querySelector('#rProg'); if (!el) return;
        el.innerHTML = prog.length ? prog.map((c, i) => `<span class="rb-cmd" data-i="${i}">${D[c.d][2]}${c.n > 1 ? `<sub>×${c.n}</sub>` : ''}</span>`).join('') : '<span class="muted">Програма порожня — додай команди</span>';
      }
      /* один крок; повертає 'ok' | 'bad' | 'win' */
      function step(d) {
        if (over) return 'stop';
        const nx = pos[0] + D[d][0], ny = pos[1] + D[d][1];
        const hero = stage.querySelector('#rHero');
        if (nx < 0 || ny < 0 || nx >= N || ny >= N || F.bad.some(c => c[0] === nx && c[1] === ny)) {
          beep(false); mistakes++; stage.querySelector('#rMs').textContent = mistakes;
          hero.classList.remove('bump'); void hero.offsetWidth; hero.classList.add('bump');
          return 'bad';
        }
        pos = [nx, ny]; place(true);
        const it = F.items.findIndex(c => c[0] === nx && c[1] === ny);
        if (it >= 0 && !got.has(it)) { got.add(it); beep(true); const e = cellAt(F.items[it]).querySelector('.rb-item'); e && e.classList.add('taken'); }
        if (nx === F.goal[0] && ny === F.goal[1]) {
          if (got.size === F.items.length) { win(); return 'win'; }
          if (!PROG) { const g2 = cellAt(F.goal).querySelector('.rb-goal'); g2.classList.remove('wait'); void g2.offsetWidth; g2.classList.add('wait'); }
        }
        return 'ok';
      }
      function run() {
        if (!prog.length) return;
        const seq = prog.flatMap(c => Array(c.n || 1).fill(c.d));
        stage.querySelectorAll('.rb-ctl button').forEach(b => b.disabled = true);
        pos = F.start.slice(); got = new Set(); place(false);
        F.items.forEach(c => { const e = cellAt(c).querySelector('.rb-item'); e && e.classList.remove('taken'); });
        let i = 0;
        const tick = () => {
          if (over) return;
          stage.querySelectorAll('.rb-cmd').forEach(e => e.classList.remove('now'));
          let acc = 0; const ci = prog.findIndex(c => (acc += (c.n || 1)) > i); const ce = stage.querySelector(`.rb-cmd[data-i="${ci}"]`); ce && ce.classList.add('now');
          const r = step(seq[i]); i++;
          if (r === 'win') return;
          if (r === 'bad' || i >= seq.length) {
            later(() => {
              stage.querySelectorAll('.rb-ctl button').forEach(b => b.disabled = false);
              const msg = stage.querySelector('.g-hint'); if (msg) msg.innerHTML = r === 'bad' ? '🛠 Робот наткнувся на перешкоду. Виправ програму й запусти знову.' : '🤔 Робот зупинився, але завдання ще не виконано. Додай команди або виправ програму.';
              if (r !== 'bad') { mistakes++; stage.querySelector('#rMs').textContent = mistakes; }
            }, 450);
            return;
          }
          later(tick, 430);
        };
        tick();
      }
      function win() {
        over = true; beep(true); confetti(stage);
        stage.querySelector('#rHero').classList.add('happy');
        later(() => { round++; if (round < ROUNDS) { over = false; draw(); } else done(mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1, `Робот виконав усі ${pl(ROUNDS, 'завдання', 'завдання', 'завдань')}! Помилок: ${mistakes}.`); }, 1300);
      }
      const key = e => { if (over) return; const d = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r' }[e.key]; if (!d) return; e.preventDefault(); PROG ? add(d) : step(d); };
      document.addEventListener('keydown', key);
      draw();
      return () => { over = true; timers.forEach(clearTimeout); document.removeEventListener('keydown', key); };
    },

    /* ---------- «Перегони знань» ---------- */
    race(stage, g, done, ctx) {
      const L = ctx.lvl, n = Math.min(g.qs.length, [0, 3, 4, 5, 6][L] || 5);
      const qs = shuffle(g.qs).slice(0, n).map(([q, opts, ok]) => {
        let o = opts.map((t, i) => ({ t, ok: i === ok }));
        if (L <= 1) o = [o.find(x => x.ok), shuffle(o.filter(x => !x.ok))[0]];
        return { q, o: shuffle(o) };
      });
      const rival = L >= 3, tick = L >= 4 ? 5200 : 7000;
      let qi = 0, me = 0, bot = 0, mistakes = 0, over = false, timer = null;
      stage.innerHTML = `<div class="g-bar"><span>Питання <b id="rcQ">1</b> з ${n}</span><span>Помилок: <b id="rcM">0</b></span></div>
        <div class="rc-road">${[['me', '🏎\uFE0F', 'Ти'], ...(rival ? [['bot', '🚙', 'Суперник']] : [])].map(([k, e, t]) => `<div class="rc-lane"><span class="rc-name">${t}</span><div class="rc-track">${Array.from({ length: n }, () => '<i></i>').join('')}<span class="rc-car" id="rc_${k}">${e}</span><span class="rc-fin">🏁</span></div></div>`).join('')}</div>
        <div class="rc-q" id="rcText"></div><div class="rc-opts" id="rcOpts"></div>`;
      const put = (id, v) => { const c = stage.querySelector('#rc_' + id); if (c) c.style.left = `calc(${v / n * 100}% * .88)`; };
      function show() {
        if (over) return;
        if (qi >= n) return finish(true);
        stage.querySelector('#rcQ').textContent = qi + 1;
        const Q = qs[qi];
        const qt = stage.querySelector('#rcText'); qt.textContent = Q.q; qt.classList.remove('in'); void qt.offsetWidth; qt.classList.add('in');
        stage.querySelector('#rcOpts').innerHTML = Q.o.map((o, i) => `<button class="rc-opt" data-i="${i}">${esc(o.t)}</button>`).join('');
        stage.querySelectorAll('.rc-opt').forEach(b => b.onclick = () => {
          if (over || b.disabled) return;
          if (Q.o[+b.dataset.i].ok) {
            beep(true); b.classList.add('ok'); stage.querySelectorAll('.rc-opt').forEach(x => x.disabled = true);
            me++; put('me', me); const car = stage.querySelector('#rc_me'); car.classList.remove('boost'); void car.offsetWidth; car.classList.add('boost');
            qi++; setTimeout(show, 650);
          } else {
            beep(false); mistakes++; stage.querySelector('#rcM').textContent = mistakes; b.classList.add('no'); b.disabled = true;
            const car = stage.querySelector('#rc_me'); car.classList.remove('skid'); void car.offsetWidth; car.classList.add('skid');
          }
        });
      }
      function finish(win) {
        if (over) return; over = true; clearInterval(timer);
        if (win) confetti(stage);
        setTimeout(() => done(!win ? (me >= n / 2 ? 1 : 0) : mistakes === 0 ? 3 : mistakes <= 1 ? 2 : 1,
          win ? `Фініш! Правильних відповідей: ${n}, помилок: ${mistakes}.` : `Суперник фінішував першим. Ти відповів(-ла) на ${me} з ${n}. Спробуй ще!`), 900);
      }
      if (rival) timer = setInterval(() => { if (over) return; bot++; put('bot', bot); if (bot >= n) finish(me >= n); }, tick);
      requestAnimationFrame(() => { put('me', 0); put('bot', 0); });
      show();
      return () => { over = true; clearInterval(timer); };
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
    /* меню ігор уроку */
    menu(box, o) {
      const games = this.list(o.course, o.lesson);
      box.innerHTML = `<div class="games-menu">${games.map((g, i) => {
        const m = META[g.type] || { icon: '🎮', name: 'Гра', about: '' };
        return `<a class="card game-card ${ANIM.includes(g.type) ? 'anim' : ''}" href="${o.href(i)}" style="--gc:${['#FF7A59', '#2BB673', '#3B82F6', '#A855F7', '#FFB020', '#EC4899'][i % 6]}">
          <span class="gc-ico">${m.icon}</span><h3>${esc(g.h || m.name)}</h3><p>${esc(m.about)}</p>${starsHtml(getStars(o, i))}<span class="btn brand sm">Грати ▶</span></a>`;
      }).join('')}</div>`;
    },
    /* одна гра */
    play(box, o, gi) {
      const games = this.list(o.course, o.lesson);
      const g = games[gi]; if (!g || !PLAY[g.type]) throw new Error('Гру не знайдено');
      const m = META[g.type];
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
        }, { lvl: o.lvl || 2 }) || null;
      };
      start();
      return { destroy() { if (stop) stop(); } };
    }
  };
})();
