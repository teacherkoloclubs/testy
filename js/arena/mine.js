/* Ігри для 5–9 класів: добір матеріалу зі змісту уроку (питання, пари, терміни, послідовності).
   ArenaMine(course, lessonId) → { qs, multi, pairs, tf, orders, groups, words, … }; own — із самого уроку, решта — з того ж розділу. */
(function () {
  const plain = s => String(s == null ? '' : s).replace(/\*\*/g, '').replace(/[\^_]\{(.+?)\}/g, '$1').trim();
  const norm = s => plain(s).toLowerCase().replace(/[«»"“”.,!?;:()]/g, '').replace(/\s+/g, ' ').trim();
  const PIC = /малюн|рисун|на фото|зображен|на схемі|на карті|picture|photo/i;
  /* питання, зрозуміле без варіантів відповіді */
  const NEEDS = /(^|[^а-яіїєґ])(з|із) (цих|них|наведен|перелічен|поданих|запропонован)|наведен|перелічен|зайв|(^|\s)не(\s|$)|правильн|твердженн|котр|вибери|обери|познач|вкажи|усі |приклад|серед |найкращ|можна|варто|може бути|which of|choose|not /i;
  const single = w => /^[А-ЩЬЮЯЄІЇҐа-щьюяєіїґ]{3,13}$/.test(w) || /^[A-Za-z]{3,13}$/.test(w);
  const root = w => norm(w).slice(0, Math.max(4, Math.min(6, norm(w).length - 2)));
  const leaks = (clue, w) => norm(clue).split(/[\s-]+/).some(x => x.startsWith(root(w)));

  function lessonStuff(l, L) {
    const o = { qs: [], multi: [], pairs: [], tf: [], orders: [], groups: [], words: [], notes: [] };
    (l.questions || []).forEach(q => {
      if (!q.a || q.a.length < 3 || PIC.test(q.q) || q.img) return;
      const k = Object.keys(q); if (k.some(x => !['q', 'e', 'a', 'c', 'ex', 'why', 'k'].includes(x))) return;
      if (q.c.length === 1) o.qs.push({ q: q.q, e: q.e || '', a: q.a, c: q.c[0], ex: q.ex || q.why || '', l: L });
      else if (q.c.length > 1 && q.c.length < q.a.length) o.multi.push({ q: q.q, e: q.e || '', a: q.a, c: q.c, l: L });
    });
    (l.slides || []).forEach(s => {
      if (s.type === 'tf') (s.items || []).forEach(x => o.tf.push({ q: x[0], ok: !!x[1], ex: x[2] || '', l: L }));
      if (s.type === 'match' && s.pairs) { const P = s.pairs.filter(p => plain(p[0]) && plain(p[1]) && plain(p[0]).length <= 44 && plain(p[1]).length <= 100).map(p => ({ t: p[0], d: p[1], h: s.h || '', l: L }));
        P.forEach(p => { p.set = P; o.pairs.push(p); }); }
      if (s.type === 'flip' && s.cards) s.cards.forEach(p => o.pairs.push({ t: p[0], d: p[1], h: '', l: L }));
      if (s.type === 'def' && plain(s.h).length <= 34 && plain(s.p).length <= 220 && !/[?!:]/.test(s.h)) o.pairs.push({ t: s.h, d: s.p, h: 'Означення', def: 1, l: L });
      if (s.type === 'order' && (s.items || []).length >= 3) o.orders.push({ h: s.h || 'Послідовність', items: s.items.slice(0, 7), l: L });
      if (s.type === 'group' && (s.groups || []).length >= 2) o.groups.push({ h: s.h, groups: s.groups, l: L });
      if (s.type === 'words') (s.words || []).forEach(w => o.words.push(w));
      if (['def', 'fact'].includes(s.type) && s.p) o.notes.push((s.h ? '**' + s.h + '.** ' : '') + s.p);
      else if (!s.type && s.cards) o.notes.push((s.h ? '**' + s.h + ':** ' : '') + s.cards.map(c => c[1]).join('; '));
    });
    /* хронологія з пар «подія — рік» */
    const Y = o.pairs.filter(p => /^\D{0,3}\d{3,4}\s*(р\.|рік)?$/.test(plain(p.d))).map(p => [parseInt(plain(p.d).match(/\d+/)[0], 10), p]);
    if (Y.length >= 4 && new Set(Y.map(y => y[0])).size === Y.length && !/до н/i.test(Y.map(y => y[1].d).join())) o.orders.push({ h: 'Від найдавнішої події до найпізнішої', items: Y.sort((a, b) => a[0] - b[0]).slice(0, 6).map(y => y[1].t), l: L, yr: 1 });
    return o;
  }
  function merge(list) { const o = { qs: [], multi: [], pairs: [], tf: [], orders: [], groups: [], words: [], notes: [] }; list.forEach(x => { for (const k in o) o[k].push(...x[k]); }); return o; }
  const uniq = (a, f) => { const s = new Set(); return a.filter(x => { const k = f(x); if (s.has(k)) return false; s.add(k); return true; }); };

  /* слова для кросворда */
  function cross(o) {
    const W = [];
    o.pairs.forEach(p => { const t = plain(p.t), d = plain(p.d);
      if (single(t) && d.length > 3 && !/^\d+$/.test(d) && !leaks(d, t)) W.push({ w: t, c: (p.h && !p.def && d.length < 30 ? plain(p.h) + ': ' : '') + d, l: p.l });
      else if (single(d) && t.length > 6 && !leaks(t, d) && p.h && !p.def) W.push({ w: d, c: plain(p.h) + ': ' + t, l: p.l }); });
    o.qs.forEach(q => { const a = plain(q.a[q.c]); if (single(a) && !NEEDS.test(q.q) && !leaks(q.q, a) && !/^(так|ні|обидва|обидві|yes|no)$/i.test(a)) W.push({ w: a, c: plain(q.q), l: q.l }); });
    return uniq(W, x => norm(x.w)).map(x => Object.assign(x, { w: x.w.toUpperCase() })).filter(x => x.w.length >= 3);
  }
  /* набори пар, де кожному терміну відповідає лише одне значення */
  function sets(o, n) {
    const by = new Map(); o.pairs.forEach(p => { if (p.set) by.set(p.set, p); });
    return [...by.keys()].filter(S => S.length >= n && new Set(S.map(p => norm(p.t))).size === S.length && new Set(S.map(p => norm(p.d))).size === S.length);
  }

  window.ArenaMine = function (course, lid) {
    const sec = course.sections.find(s => s.lessons.some(l => l.id === lid)); if (!sec) return null;
    const lesson = sec.lessons.find(l => l.id === lid), i = sec.lessons.indexOf(lesson);
    const own = lessonStuff(lesson, lesson);
    /* спершу сусідні попередні уроки: їх уже вивчили */
    const near = sec.lessons.map((l, j) => [l, j]).filter(x => x[1] !== i).sort((a, b) => (a[1] > i) - (b[1] > i) || Math.abs(a[1] - i) - Math.abs(b[1] - i)).filter(x => x[1] < i || i < 2).map(x => lessonStuff(x[0], x[0]));
    const past = merge(near), all = merge([own, past]);
    const M = { course, sec, lesson, own, past, all, lessons: sec.lessons };
    M.cross = uniq(cross(own).concat(cross(past)), x => x.w);
    if (/^eng/.test(course.id || '')) { const lat = M.cross.filter(x => /^[A-Z]+$/.test(x.w)); if (lat.length >= 6) M.cross = lat; }
    M.sets4 = sets(own, 4).concat(sets(past, 4));
    M.orders = own.orders.concat(past.orders);
    M.terms = uniq(own.pairs.concat(past.pairs).filter(p => plain(p.t).length <= 34 && plain(p.d).length >= 3 && !leaks(p.d, p.t)), p => norm(p.t));
    M.terms = uniq(M.terms, p => norm(p.d));
    return M;
  };
  window.ArenaMine.stuff = l => lessonStuff(l, l);
  window.ArenaMine.plain = plain; window.ArenaMine.norm = norm; window.ArenaMine.self = q => !NEEDS.test(q);
  /* які ігри можливі: 5–6 та 7–9 класи */
  window.ArenaMine.kinds = function (M, cls, debate) {
    const k = [];
    if (M.all.qs.length + M.all.tf.length >= 8) k.push('parkour', 'robots', 'garden', 'hedge');
    if (cls <= 4) return k; /* у 1–4 класах ці ігри доповнюють 8 ігор уроку */
    if (cls <= 6) { k.push('quest'); if (M.terms.length >= 6) k.push('detective'); if (M.orders.length) k.push('chain'); if (M.all.qs.length >= 8) k.push('battle'); if (M.cross.length >= 5) k.push('cross'); }
    else { if (M.all.qs.length >= 9) k.push('expert'); if (M.all.qs.length + M.all.tf.length >= 8) k.push('blitz'); if (M.sets4.length) k.push('grid'); if (debate) k.push('debate'); if (M.all.qs.length >= 6) k.push('escape'); if (M.cross.length >= 6) k.push('crosst'); }
    if (cls <= 6 && k.filter(x => !['parkour', 'robots', 'garden', 'hedge'].includes(x)).length < 3 && M.all.qs.length + M.all.tf.length >= 8) k.push('blitz');
    return k;
  };
})();
