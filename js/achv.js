/* Досягнення в іграх (1–4 класи).
   Зірки зберігаються як мапа { "курс~урок~№гри": зірки (1–3) }; типи ігор беруться з window.GAMES.
   Achv.compute(stars, courses) → підсумок і медалі; courses — масив { id, name, icon, sections:[{ n, title, lessons:[{ id, n, title }] }] }.
   Це не оцінки: досягнення показують, скільки учень грав і тренувався. */
(function () {
  const K = (c, l, i) => `${c}~${l}~${i}`;
  const BADGES = [
    { id: 'first', icon: '🎮', name: 'Перша гра', desc: 'Зіграй будь-яку гру', need: 1, of: a => a.played },
    { id: 's10', icon: '⭐', name: 'Зіркар', desc: 'Збери 10 зірок', need: 10, of: a => a.total },
    { id: 's50', icon: '🌟', name: 'Зірковий дощ', desc: 'Збери 50 зірок', need: 50, of: a => a.total },
    { id: 's100', icon: '💫', name: 'Сузір’я', desc: 'Збери 100 зірок', need: 100, of: a => a.total },
    { id: 's250', icon: '🌌', name: 'Галактика', desc: 'Збери 250 зірок', need: 250, of: a => a.total },
    { id: 'explorer', icon: '🧭', name: 'Дослідник', desc: 'Пограй в ігри 15 різних уроків', need: 15, of: a => a.lessonsPlayed },
    { id: 'all', icon: '🎨', name: 'Різнобічний', desc: 'Спробуй усі види ігор', need: 10, of: a => a.typesPlayed },
    { id: 'master', icon: '🏆', name: 'Майстер уроку', desc: 'Усі ігри одного уроку на 3 зірки', need: 1, of: a => a.masterLessons },
    { id: 'grand', icon: '👑', name: 'Великий майстер', desc: 'Стань майстром 10 уроків', need: 10, of: a => a.masterLessons },
    { id: 'section', icon: '📚', name: 'Розділ підкорено', desc: 'Пограй у всі ігри одного розділу', need: 1, of: a => a.sectionsDone },
    { id: 'robot', icon: '🤖', name: 'Друг роботів', desc: '5 разів пройди «Робота-помічника» на 3 зірки', need: 5, of: a => a.perfectBy.robot || 0 },
    { id: 'sort', icon: '🧺', name: 'Сортувальник', desc: '5 разів розклади кошики на 3 зірки', need: 5, of: a => a.perfectBy.sort || 0 },
    { id: 'order', icon: '🚂', name: 'Машиніст', desc: '5 разів збери потяг на 3 зірки', need: 5, of: a => a.perfectBy.order || 0 },
    { id: 'memory', icon: '🃏', name: 'Чудова пам’ять', desc: '5 разів знайди всі пари на 3 зірки', need: 5, of: a => a.perfectBy.memory || 0 },
    { id: 'race', icon: '🏎', name: 'Гонщик', desc: '5 разів виграй «Перегони знань» на 3 зірки', need: 5, of: a => a.perfectBy.race || 0 },
    { id: 'type', icon: '⌨️', name: 'Швидкі пальчики', desc: '5 разів пройди «Друкарика» на 3 зірки', need: 5, of: a => a.perfectBy.type || 0 }
  ];

  function compute(stars, courses) {
    stars = stars || {};
    const G = window.GAMES || {};
    const a = { total: 0, played: 0, possible: 0, lessonsPlayed: 0, masterLessons: 0, sectionsDone: 0, perfectBy: {}, typesPlayed: 0, courses: [] };
    const types = new Set();
    (courses || []).forEach(c => {
      const cg = G[c.id] || {};
      const cr = { id: c.id, name: c.name, icon: c.icon, total: 0, possible: 0, sections: [] };
      (c.sections || []).forEach(sec => {
        const sr = { n: sec.n, title: sec.title, lessons: [], done: true, any: false };
        (sec.lessons || []).forEach(l => {
          const games = cg[l.id] || []; if (!games.length) return;
          let ls = 0, all3 = true, any = false, allPlayed = true;
          games.forEach((g, i) => {
            const st = +stars[K(c.id, l.id, i)] || 0;
            ls += st; a.possible += 3; cr.possible += 3;
            if (st) { any = true; a.played++; types.add(g.type); } else allPlayed = false;
            if (st < 3) all3 = false; else a.perfectBy[g.type] = (a.perfectBy[g.type] || 0) + 1;
          });
          a.total += ls; cr.total += ls;
          if (any) a.lessonsPlayed++;
          if (all3) a.masterLessons++;
          if (!allPlayed) sr.done = false; if (any) sr.any = true;
          sr.lessons.push({ id: l.id, n: l.n, title: l.title, emoji: l.emoji, stars: ls, max: games.length * 3, games: games.length, master: all3 });
        });
        if (sr.lessons.length) { if (sr.done) a.sectionsDone++; cr.sections.push(sr); }
      });
      if (cr.possible) a.courses.push(cr);
    });
    a.typesPlayed = types.size;
    a.badges = BADGES.map(b => { const have = Math.min(b.need, b.of(a)); return Object.assign({}, b, { have, done: have >= b.need }); });
    a.medals = a.badges.filter(b => b.done).length;
    return a;
  }

  /* зірки, що лежать у браузері (ігри зберігають їх і локально) */
  function localStars(uid) {
    const out = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i); if (!k || !k.startsWith('games:' + uid + ':')) continue;
        const [, , c, l, g] = k.split(':'); const v = +localStorage.getItem(k) || 0;
        if (v) out[K(c, l, g)] = Math.max(out[K(c, l, g)] || 0, v);
      }
    } catch (e) { /* без локального сховища */ }
    return out;
  }

  window.Achv = { K, BADGES, compute, localStars };
})();
