/* Симуляції для мов: конструктор речень, картки слів, вибір форми */
(function () {
  const { reg, H } = window.Sims;

  /* ============ 1. Конструктор речень: натискай слова в правильному порядку ============ */
  reg('builder', (stage, panel, cfg, api) => {
    const S = cfg.sents || [['I', 'like', 'English'], 'Мені подобається англійська'];
    let si = 0, pick = [], deck = [], score = 0;
    const words = () => S[si][0];
    const box = H.el('div', 'cl-box'); stage.appendChild(box);
    const rd = H.readout(panel, 'Речення');
    H.select(panel, { label: 'Речення', options: S.map((s, i) => [i, 'Речення ' + (i + 1) + ' · ' + s[1]]) }, v => { si = +v; reset(); });
    H.buttons(panel, [['↺ Спочатку', () => reset(), 'light'], ['Далі →', () => { si = (si + 1) % S.length; reset(); }, 'brand']]);
    H.note(panel, '👆 Натискай слова в правильному порядку, щоб скласти англійське речення. Натисни на слово в реченні, щоб прибрати його.');
    function reset() { pick = []; deck = H.shuffle(words().map((w, i) => i)); draw(); }
    function draw() {
      const w = words(), done = pick.length === w.length, ok = done && pick.map(i => w[i]).join(' ') === w.join(' ');
      box.innerHTML = `<div class="lb-uk">📌 Тема: ${api.esc(S[si][1])} · речення ${si + 1} з ${S.length}</div>
        <div class="fc-chain lb-line">${pick.map((i, k) => `<button type="button" class="cl-card ${done ? (ok ? 'ok' : 'bad') : 'on'}" data-r="${k}">${api.esc(w[i])}</button>`).join(' ') || '<span class="muted">Склади речення тут</span>'}${done ? (ok ? ' <b class="lb-res ok">✅</b>' : ' <b class="lb-res bad">❌</b>') : ''}</div>
        <div class="cl-deck">${deck.map(i => `<button type="button" class="cl-card ${pick.includes(i) ? 'used' : ''}" data-i="${i}" ${pick.includes(i) ? 'disabled' : ''}>${api.esc(w[i])}</button>`).join('')}</div>
        ${done && !ok ? `<div class="lb-hint">Правильно: <b>${api.esc(w.join(' '))}</b></div>` : ''}`;
      box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { pick.push(+b.dataset.i); if (pick.length === w.length && pick.map(i => w[i]).join(' ') === w.join(' ')) score++; draw(); });
      box.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { if (!done) { pick.splice(+b.dataset.r, 1); draw(); } });
      rd.set([['Слів', pick.length + ' з ' + w.length], ['Результат', ok ? '✅ Правильно!' : done ? '❌ Спробуй ще' : '—'], ['Складено правильно', String(score)]]);
      api.state = { ok, score };
    }
    reset();
    return { destroy() { box.remove(); } };
  });

  /* ============ 2. Картки слів: англійське слово ↔ переклад ============ */
  reg('cards', (stage, panel, cfg, api) => {
    const W = cfg.words || [['hello', 'привіт', '👋']];
    let order = H.shuffle(W.map((w, i) => i)), k = 0, flip = false, dir = 'en', know = 0, learn = 0;
    const box = H.el('div', 'cl-box'); stage.appendChild(box);
    const rd = H.readout(panel, 'Картки');
    H.seg(panel, { label: 'Показувати спершу', options: [['en', '🇬🇧 English'], ['uk', '🇺🇦 Українською']], value: dir }, v => { dir = v; flip = false; draw(); });
    H.buttons(panel, [['🔀 Перемішати', () => { order = H.shuffle(order); k = 0; know = learn = 0; flip = false; draw(); }, 'light']]);
    H.note(panel, '👆 Натисни на картку, щоб перевернути. Потім оціни себе: «Знаю» чи «Ще вчу».');
    function draw() {
      const w = W[order[k]], front = dir === 'en' ? w[0] : w[1], back = dir === 'en' ? w[1] : w[0];
      box.innerHTML = `<button type="button" class="lc-card ${flip ? 'flip' : ''}" id="lcCard"><span class="lc-e">${w[2] || '🔤'}</span><b>${api.esc(flip ? back : front)}</b><small>${flip ? (dir === 'en' ? 'переклад' : 'English') : 'натисни, щоб перевернути'}</small></button>
        <div class="lc-btns"><button type="button" class="btn light" id="lcNo">🔁 Ще вчу</button><button type="button" class="btn brand" id="lcYes">✅ Знаю</button></div>
        <div class="lc-prog">Картка ${k + 1} з ${W.length}</div>`;
      box.querySelector('#lcCard').onclick = () => { flip = !flip; draw(); };
      const next = ok => { ok ? know++ : learn++; if (!ok) order.push(order[k]); k++; flip = false; if (k >= order.length) { order = H.shuffle(W.map((x, i) => i)); k = 0; } draw(); };
      box.querySelector('#lcYes').onclick = () => next(true);
      box.querySelector('#lcNo').onclick = () => next(false);
      rd.set([['Слів у наборі', String(W.length)], ['Знаю', String(know)], ['Ще вчу', String(learn)]]);
      api.state = { know, learn };
    }
    draw();
    return { destroy() { box.remove(); } };
  });

  /* ============ 3. Обери форму: граматичний тренажер з поясненням ============ */
  reg('choose', (stage, panel, cfg, api) => {
    const Q = cfg.items || [['She ___ to school.', 'goes', ['go', 'going'], 'he/she/it + -s']];
    let order = H.shuffle(Q.map((q, i) => i)), k = 0, ans = null, right = 0, total = 0, opts = [];
    const box = H.el('div', 'cl-box'); stage.appendChild(box);
    const rd = H.readout(panel, 'Тренажер');
    H.buttons(panel, [['↺ Спочатку', () => { order = H.shuffle(order); k = 0; right = total = 0; ans = null; mk(); draw(); }, 'light']]);
    H.note(panel, H.rt(cfg.rule || 'Обери правильний варіант і прочитай пояснення.'));
    function mk() { const q = Q[order[k]]; opts = H.shuffle([q[1]].concat(q[2])); }
    function draw() {
      const q = Q[order[k]];
      box.innerHTML = `<div class="lq-s">${api.esc(q[0]).replace('___', `<span class="lq-gap ${ans == null ? '' : ans === q[1] ? 'ok' : 'bad'}">${ans == null ? '____' : api.esc(ans)}</span>`)}</div>
        <div class="cl-deck">${opts.map(o => `<button type="button" class="cl-card ${ans == null ? '' : o === q[1] ? 'ok' : o === ans ? 'bad' : ''}" data-o="${api.esc(o)}" ${ans != null ? 'disabled' : ''}>${api.esc(o)}</button>`).join('')}</div>
        ${ans != null ? `<div class="lb-hint">${ans === q[1] ? '✅ Правильно!' : '❌ Правильна відповідь: <b>' + api.esc(q[1]) + '</b>'}${q[3] ? ' · ' + api.esc(q[3]) : ''}</div><div class="lc-btns"><button type="button" class="btn brand" id="lqNext">Далі →</button></div>` : ''}`;
      box.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { ans = b.dataset.o; total++; if (ans === q[1]) right++; draw(); });
      const n = box.querySelector('#lqNext'); if (n) n.onclick = () => { k = (k + 1) % order.length; ans = null; mk(); draw(); };
      rd.set([['Завдання', (k + 1) + ' з ' + Q.length], ['Правильно', right + ' з ' + total]]);
      api.state = { right, total };
    }
    mk(); draw();
    return { destroy() { box.remove(); } };
  });
})();
