/* «Кубохутір» — гра з блоків для 3 класу: зв'язок гри з порталом.
   Цей маленький файл підключено в index.html; саму гру (world.js, levels.js, game.js, css/blocks.css)
   завантажує лише сторінка #/blocks, тож інші сторінки не сповільнюються.
   Зірки зберігаються як у решти ігор: курс blocks3, «уроки» r1–r3, гра = номер рівня. */
(function () {
  'use strict';
  const LEVELS = { r1: 3, r2: 4, r3: 6 };   /* скільки рівнів у кожному розділі (js/blocks/levels.js) */
  window.GAMES = window.GAMES || {};
  window.GAMES.blocks3 = {};
  for (const k in LEVELS) window.GAMES.blocks3[k] = Array.from({ length: LEVELS[k] }, () => ({ type: 'blocks' }));

  const once = {};
  const add = (tag, attrs) => once[attrs.src || attrs.href] || (once[attrs.src || attrs.href] = new Promise((ok, no) => {
    const e = document.createElement(tag), v = window.APP_VERSION ? '?v=' + window.APP_VERSION : '';
    Object.assign(e, attrs); if (attrs.src) { e.async = false; e.src = attrs.src + v; } else e.href = attrs.href + v;
    e.onload = ok; e.onerror = () => { delete once[attrs.src || attrs.href]; e.remove(); no(new Error('Не вдалося завантажити гру. Перевір зв’язок і спробуй ще раз.')); };
    document.head.appendChild(e);
  }));
  const key = (uid, ch, i) => ['games', uid || 'guest', 'blocks3', ch, i].join(':');

  window.BlocksPortal = {
    CLS: 3, SUBJECTS: ['math3', 'informatics3'],
    COURSE: { id: 'blocks3', name: 'Кубохутір (гра з блоків)', icon: '🧱', sections: [{ n: 1, title: 'Математика й алгоритми', lessons: [
      { id: 'r1', n: 1, title: 'Лічимо блоки', emoji: '🧱' }, { id: 'r2', n: 2, title: 'Загони для тварин', emoji: '🐑' }, { id: 'r3', n: 3, title: 'Команди для Будька', emoji: '🤖' }] }] },
    /* картка на сторінці предмета */
    card(id) {
      return this.SUBJECTS.includes(id) ? `<a class="card lesson-row summary-row units-row sims-card" href="#/blocks">
        <span class="ln">🧱</span><div><h3>Гра «Кубохутір»</h3><div class="meta">Будуємо з блоків: множення, периметр, площа й команди для робота Будька · 13 рівнів і вільне будівництво</div></div>
        <div class="lesson-actions"><span class="btn brand sm">Грати</span></div></a>` : '';
    },
    /* o: { uid, level, staff, saveStars(map) } */
    async open(root, o) {
      await Promise.all([add('link', { rel: 'stylesheet', href: 'css/blocks.css?v=' + (window.APP_VERSION || '') }), add('script', { src: 'js/blocks/world.js?v=' + (window.APP_VERSION || '') }), add('script', { src: 'js/blocks/levels.js?v=' + (window.APP_VERSION || '') }).then(() => add('script', { src: 'js/blocks/game.js?v=' + (window.APP_VERSION || '') }))]);
      const stars = (ch, i) => { try { return +localStorage.getItem(key(o.uid, ch, i)) || 0; } catch (e) { return 0; } };
      return window.Kubohutir.open(root, {
        level: o.level, uid: o.uid, staff: o.staff, stars,
        go: id => { const h = '#/blocks' + (id ? '/' + id : ''); if (location.hash !== h) location.hash = h; },
        save(ch, i, n) { const best = Math.max(n, stars(ch, i)); try { localStorage.setItem(key(o.uid, ch, i), best); } catch (e) { /* без сховища */ } if (o.saveStars) o.saveStars({ [`blocks3~${ch}~${i}`]: best }); }
      });
    }
  };
})();
