/* ======================================================================
   Свідоцтва досягнень 5–9 класів (примірна форма — додаток 1 до Рекомендацій
   щодо оцінювання, наказ МОН від 14.08.2026 № 1427; форма від 02.12.2026).
   Дані класу за навчальний рік зберігаються в одному документі certs/{клас}_{рік}.
   Друк — буклет A5 (4 сторінки на аркуші A4 з двох боків) у стилі свідоцтв 1–2 класів
   або A4 по сторінці. Модуль підключається з app.js: window.CertsModule(ctx).
   ====================================================================== */
window.CertsModule = function (ctx) {
  const DEFAULT_SCHOOL = 'Андріївська філія Михайло-Коцюбинського ліцею';
  const { esc, modal, toast, Store, printHtml } = ctx;

  /* ---------- довідники ---------- */
  const FORMS = ['очна (денна)', 'дистанційна', 'змішана', 'сімейна (домашня)', 'екстернатна', 'педагогічний патронаж', 'індивідуальне навчання'];
  const DECISIONS = [
    ['next', 'Переведено на наступний рік навчання'],
    ['next_award', 'Переведено на наступний рік навчання; нагороджено Похвальним листом «За високі досягнення у навчанні»'],
    ['repeat', 'Залишено для повторного здобуття освіти у тому самому класі'],
    ['grad', 'Випущено із закладу освіти'],
    ['grad_award', 'Випущено із закладу освіти; нагороджено Похвальним листом «За високі досягнення у навчанні»']
  ];
  const GROWTH = ['Виявляє старанність та сумлінно доводить розпочату справу до завершення', 'Співпрацює з іншими для досягнення спільного результату',
    'Виявляє відповідальність за прийняті рішення', 'Робить висновки з власних успіхів та помилок', 'Дотримується правил та домовленостей',
    'Конструктивно і безпечно виявляє емоції', 'Виявляє ввічливість та повагу в спілкуванні з однолітками та дорослими', 'Дбайливо ставиться до власних та спільних речей і простору класу'];
  const GROWTH_COLS = ['у переважній більшості ситуацій', 'у більшості ситуацій', 'в окремих ситуаціях', 'не виявляється', 'не відстежувалося*'];
  /* типовий навчальний план (редагується в налаштуваннях класу) */
  const PLAN = {
    5: ['Українська мова', 'Українська література', 'Зарубіжна література', 'Англійська мова', 'Математика', 'Пізнаємо природу', 'Вступ до історії України та громадянської освіти', 'Здоров’я, безпека та добробут', 'Етика', 'Інформатика', 'Технології', 'Мистецтво', 'Фізична культура'],
    6: ['Українська мова', 'Українська література', 'Зарубіжна література', 'Англійська мова', 'Математика', 'Пізнаємо природу', 'Географія', 'Досліджуємо історію і суспільство', 'Здоров’я, безпека та добробут', 'Етика', 'Інформатика', 'Технології', 'Мистецтво', 'Фізична культура'],
    7: ['Українська мова', 'Українська література', 'Зарубіжна література', 'Англійська мова', 'Алгебра', 'Геометрія', 'Біологія', 'Географія', 'Фізика', 'Хімія', 'Історія України', 'Всесвітня історія', 'Громадянська освіта', 'Інформатика', 'Технології', 'Мистецтво', 'Фізична культура', 'Здоров’я, безпека та добробут'],
    8: ['Українська мова', 'Українська література', 'Зарубіжна література', 'Англійська мова', 'Алгебра', 'Геометрія', 'Біологія', 'Географія', 'Фізика', 'Хімія', 'Історія України', 'Всесвітня історія', 'Громадянська освіта', 'Інформатика', 'Технології', 'Мистецтво', 'Фізична культура', 'Здоров’я, безпека та добробут'],
    9: ['Українська мова', 'Українська література', 'Зарубіжна література', 'Англійська мова', 'Алгебра', 'Геометрія', 'Біологія', 'Географія', 'Фізика', 'Хімія', 'Історія України', 'Всесвітня історія', 'Громадянська освіта', 'Правознавство', 'Інформатика', 'Технології', 'Мистецтво', 'Фізична культура', 'Здоров’я, безпека та добробут']
  };
  const PERIODS = [['s1', 'I семестр'], ['s2', 'II семестр'], ['y', 'Річна']];
  const TEXT_GRADES = ['зарах.', 'незарах.', 'звільн.', 'н/а'];

  const curYear = () => { const d = new Date(); return d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; };
  const yearLabel = y => `${y}/${y + 1}`;
  const docId = (cls, y) => `${cls}_${y}`;
  const okGrade = v => v === '' || v == null || TEXT_GRADES.includes(v) || (/^\d{1,2}$/.test(v) && +v >= 1 && +v <= 12);
  const norm = s => String(s || '').toLowerCase().replace(/[’'`ʼ]/g, '').replace(/\s+/g, ' ').trim();
  const roundHalfUp = x => Math.floor(x + 0.5);

  /* ---------- стан ---------- */
  let S = null; /* { cls, year, doc, students, courses, results:{course:[...]} , tab } */

  async function load(cls, year) {
    const [doc, students] = await Promise.all([Store.getCert(docId(cls, year)).catch(() => null), Store.listStudents()]);
    const st = students.filter(s => s.cls === cls).sort((a, b) => a.name.localeCompare(b.name, 'uk'));
    const d = doc || {};
    if (!d.plan || !d.plan.length) d.plan = (PLAN[cls] || []).map(n => ({ name: n, opt: false, course: matchCourse(cls, n) }));
    d.students = d.students || {};
    S = { cls, year, doc: d, students: st, results: {}, tab: (S && S.cls === cls && S.tab) || 'grades', period: (S && S.period) || 's1', role: ctx.role(cls) };
    /* ім’я класного керівника підставляється автоматично (у форматі бланка: Власне ім’я ПРІЗВИЩЕ) */
  }
  /* спільні дані закладу (config/school): назва, засновник, керівник закладу, класні керівники.
     Значення в самому свідоцтві класу (якщо їх змінили вручну) мають перевагу. */
  async function loadSchool() { try { S.school = (await Store.getSchool()) || {}; } catch (e) { S.school = {}; } }
  const eff = k => {
    const d = S.doc, sc = S.school || {};
    if (d[k]) return d[k];
    if (k === 'school') return sc.name || DEFAULT_SCHOOL; /* назва закладу за замовчуванням, поки адміністратор не задасть свою */
    if (k === 'founder') return sc.founder || '';
    if (k === 'director') return sc.director ? shortName(sc.director) : '';
    if (k === 'teacher') { const h = (sc.homerooms || {})[S.cls]; return h ? shortName(h) : ''; }
    return '';
  };
  const shortName = n => { const a = String(n).trim().split(/\s+/); return a.length > 1 ? `${a[1]} ${a[0].toUpperCase()}` : String(n).trim(); };
  /* предметник змінює лише рядки своїх предметів; класний керівник і адміністратор — усе */
  const canRow = i => { const p = S.doc.plan[i]; return S.role.homeroom || !!(p && p.course && S.role.courses.has(p.course)); };
  function classSubjects(cls) { const k = ctx.classes().find(x => x.cls === cls); return k ? k.subjects.filter(s => s.ready && s.id) : []; }
  function matchCourse(cls, name) {
    const n = norm(name);
    const s = classSubjects(cls).find(x => norm(x.name) === n) || classSubjects(cls).find(x => n.startsWith(norm(x.name)) || norm(x.name).startsWith(n));
    return s ? s.id : '';
  }
  const stu = uid => (S.doc.students[uid] = S.doc.students[uid] || {});
  const gradeOf = (uid, i, p) => ((stu(uid).g || {})[i] || {})[p] ?? '';
  const isAuto = (uid, i, p) => !!(((stu(uid).auto || {})[i] || {})[p]);

  /* збереження: глибоке злиття (одночасна робота кількох учителів не затирає чужі поля) */
  let saveTimer = null, pending = {};
  function deepSet(obj, path, val) { const ks = path.split('.'); let o = obj; ks.slice(0, -1).forEach(k => { o = o[k] = (o[k] && typeof o[k] === 'object') ? o[k] : {}; }); o[ks[ks.length - 1]] = val; }
  function patch(path, val) {
    deepSet(S.doc, path, val); deepSet(pending, path, val);
    clearTimeout(saveTimer); saveTimer = setTimeout(flush, 700);
    const st = document.getElementById('cfSave'); if (st) { st.textContent = '● Збереження…'; st.className = 'cf-save busy'; }
  }
  async function flush() {
    clearTimeout(saveTimer); const p = pending; pending = {};
    if (!Object.keys(p).length) return;
    p.cls = S.cls; p.year = S.year;
    const st = document.getElementById('cfSave');
    try { await Store.saveCert(docId(S.cls, S.year), p); if (st) { st.textContent = '✓ Збережено'; st.className = 'cf-save ok'; } }
    catch (e) { if (st) { st.textContent = '⚠ Не збережено'; st.className = 'cf-save err'; } toast('Не збережено: ' + e.message); Object.assign(pending, p); }
  }

  /* ---------- підказки оцінок з порталу (наказ № 1427, розд. V) ----------
     Тематичні оцінки — підсумкові тести за розділами; якщо їх немає — поточні
     (тести параграфів та оцінки за урок). Семестрова — середнє тематичних (поточних).
     Річна — середнє семестрових. Округлення — до цілого (0,5 — вгору). */
  function semRange(p) {
    const y = S.year;
    return p === 's1' ? [Date.UTC(y, 8, 1), Date.UTC(y, 11, 31, 23, 59)] : [Date.UTC(y + 1, 0, 1), Date.UTC(y + 1, 5, 30, 23, 59)];
  }
  function suggest(uid, course, p) {
    const rs = (S.results[course] || []).filter(r => r.uid === uid && r.passed !== false && typeof r.score === 'number');
    if (p === 'y') return null;
    const [a, b] = semRange(p);
    const inR = rs.filter(r => (r.atMs || 0) >= a && (r.atMs || 0) <= b);
    const best = {};
    inR.forEach(r => { if (best[r.testId] == null || r.score > best[r.testId]) best[r.testId] = r.score; });
    const them = Object.keys(best).filter(k => k.startsWith('section-')).map(k => best[k]);
    const cur = Object.keys(best).filter(k => !k.startsWith('section-') && k !== 'final').map(k => best[k]);
    const src = them.length ? them : cur;
    if (!src.length) return null;
    return { v: roundHalfUp(src.reduce((x, y) => x + y, 0) / src.length), n: src.length, kind: them.length ? 'тематичних' : 'поточних' };
  }
  async function loadResults() {
    const cs = [...new Set(S.doc.plan.map(p => p.course).filter(Boolean))];
    await Promise.all(cs.map(async c => { if (!S.results[c]) { try { S.results[c] = await Store.courseResults(c); } catch (e) { S.results[c] = []; } } }));
  }
  const yearAvg = (uid, i) => { const a = gradeOf(uid, i, 's1'), b = gradeOf(uid, i, 's2'); return /^\d+$/.test(a) && /^\d+$/.test(b) ? String(roundHalfUp((+a + +b) / 2)) : ''; };

  /* ---------- екран ---------- */
  let C14 = null, lastCls = null;
  async function render(clsArg, yearArg, perArg) {
    const $app = ctx.$app;
    const classes = ctx.classes().filter(k => k.cls >= 1 && k.cls <= 9);
    if (!classes.length) { $app.innerHTML = `<div class="card empty"><span class="e">🎓</span>У вас немає класів, для яких формуються свідоцтва досягнень.</div>`; return; }
    let cls = +(clsArg || lastCls || (S && S.cls) || classes[0].cls); if (!classes.some(k => k.cls === cls)) cls = classes[0].cls;
    lastCls = cls;
    /* 1–4 класи — окремі бланки першого циклу (js/certs14.js) */
    if (cls <= 4) {
      if (!window.Certs14Module) await ctx.loadScript('js/certs14.js');
      if (!C14) C14 = window.Certs14Module(ctx);
      return C14.render(cls, yearArg, perArg, classes);
    }
    const year = +(yearArg || (S && S.cls === cls && S.year) || curYear());
    $app.innerHTML = `<div class="loader"><span></span></div>`;
    if (!S || S.cls !== cls || S.year !== year) await load(cls, year);
    await loadSchool();
    await loadResults();
    draw0(classes);
  }

  /* Перемальовування без стрибка сторінки: зберігаємо місце прокрутки. */
  function draw(classes) { const y = window.scrollY; draw0(classes); window.scrollTo(0, y); }
  function draw0(classes) {
    const $app = ctx.$app, d = S.doc, n = S.students.length;
    const ready = S.students.filter(s => stu(s.uid).ready).length;
    const tabs = [['grades', '📊 Оцінки'], ['students', '👥 Учні і рішення педради'], ['growth', '🌱 Особистісне зростання і коментарі'], ['setup', '⚙️ Дані класу і предмети'], ['print', '🖨 Друк']]
      .filter(([k]) => S.role.homeroom || k === 'grades' || k === 'growth');
    if (!tabs.some(([k]) => k === S.tab)) S.tab = 'grades';
    const mine = d.plan.map((p, i) => i).filter(canRow).map(i => d.plan[i].name);
    $app.innerHTML = `
      <div class="page-head"><div><h1>🎓 Свідоцтва досягнень</h1><p class="muted">Примірна форма для 5–9 класів · наказ МОН № 1427 · цього року обов’язкові розділи I (оцінки) і V (рішення педради)</p></div></div>
      <div class="toolbar cf-bar">
        <select class="input" id="cfCls">${classes.map(k => `<option value="${k.cls}" ${k.cls === S.cls ? 'selected' : ''}>${k.cls} клас</option>`).join('')}</select>
        <select class="input" id="cfYear">${[curYear() - 1, curYear(), curYear() + 1].map(y => `<option value="${y}" ${y === S.year ? 'selected' : ''}>${yearLabel(y)} н. р.</option>`).join('')}</select>
        <span class="cf-stat">Учнів: <b>${n}</b> · готово: <b>${ready}</b></span>
        <span class="cf-save ok" id="cfSave">✓ Збережено</span>
      </div>
      ${S.role.homeroom ? '' : `<div class="card pad cf-role">👩‍🏫 Ви — <b>вчитель-предметник</b> у ${S.cls} класі: вносите оцінки й коментарі ${mine.length ? 'з предметів <b>' + mine.map(esc).join(', ') + '</b>' : '— але жоден предмет переліку не прив’язано до ваших курсів'}. Дані класу, рішення педради, характеристику та друк заповнює <b>класний керівник</b> (його призначає адміністратор).</div>`}
      <div class="fchips cf-tabs">${tabs.map(([k, t]) => `<button class="fchip ${S.tab === k ? 'on' : ''}" data-tab="${k}">${t}</button>`).join('')}</div>
      <div id="cfBody"></div>`;
    $app.querySelector('#cfCls').onchange = e => { flush(); location.hash = '#/teacher/certs/' + e.target.value + '/' + S.year; };
    $app.querySelector('#cfYear').onchange = e => { flush(); location.hash = '#/teacher/certs/' + S.cls + '/' + e.target.value; };
    $app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; draw(classes); });
    const body = $app.querySelector('#cfBody');
    if (!n && S.tab !== 'setup') { body.innerHTML = `<div class="card empty"><span class="e">👥</span>У ${S.cls} класі ще немає учнів на порталі. Додайте їх у розділі «Учні».</div>`; return; }
    ({ grades: tabGrades, students: tabStudents, growth: tabGrowth, setup: tabSetup, print: tabPrint })[S.tab](body, classes);
  }

  /* ---- вкладка «Оцінки» ---- */
  function tabGrades(body, classes) {
    const d = S.doc, P = S.period;
    const cols = d.plan.map((p, i) => ({ p, i })).filter(o => S.role.homeroom || canRow(o.i)); /* предметник бачить лише свої предмети */
    const short = s => s.length > 12 ? s.replace(/Українська/, 'Укр.').replace(/література/, 'літ.').replace(/Зарубіжна/, 'Зар.').replace(/Англійська мова/, 'Англ. мова').replace(/Здоров’я, безпека та добробут/, 'ЗБД').replace(/Громадянська освіта/, 'Громад. осв.').replace(/Всесвітня історія/, 'Всесв. іст.').replace(/Історія України/, 'Іст. України').slice(0, 16) : s;
    body.innerHTML = `
      <div class="card pad cf-help"><b>Як заповнювати.</b> Оберіть період. Для предметів, які є на порталі, натисніть <b>«✨ Підставити з порталу»</b> — у порожні клітинки потраплять пропозиції (сині, курсивом) за правилами наказу № 1427: середнє тематичних оцінок (підсумкових тестів за розділами), а якщо їх немає — поточних. <b>Обов’язково перевірте їх за класним журналом</b>: офіційні оцінки — у журналі закладу. Допустимі значення: 1–12, ${TEXT_GRADES.map(x => '«' + x + '»').join(', ')}.</div>
      <div class="cf-row">
        <div class="fchips">${PERIODS.map(([k, t]) => `<button class="fchip ${P === k ? 'on' : ''}" data-per="${k}">${t}</button>`).join('')}</div>
        <div class="cf-act">${P === 'y' ? `<button class="btn light sm" id="cfYearCalc">🧮 Річна = середнє семестрових</button>` : `<button class="btn brand sm" id="cfSuggest">✨ Підставити з порталу</button>`}</div>
      </div>
      <div class="card table-wrap cf-gwrap"><table class="tbl cf-grid"><thead><tr><th class="cf-nm">Учень</th>${cols.map(({ p, i }) => `<th class="c" title="${esc(p.name)}${p.course ? ' · є на порталі' : ''}">${esc(short(p.name))}${p.course ? '<i class="cf-dot" title="Є на порталі"></i>' : ''}${p.opt ? '<small>вибірк.</small>' : ''}</th>`).join('')}</tr></thead>
      <tbody>${S.students.map(s => `<tr><td class="cf-nm">${esc(stu(s.uid).fio || s.name)}</td>${cols.map(({ p, i }) => { const v = gradeOf(s.uid, i, P), sg = p.course && P !== 'y' ? suggest(s.uid, p.course, P) : null;
        return `<td class="c"><input class="cf-g ${isAuto(s.uid, i, P) ? 'auto' : ''}" data-u="${s.uid}" data-i="${i}" value="${esc(v)}" list="cfGL" maxlength="8" ${canRow(i) ? '' : 'disabled title="Оцінку вносить учитель цього предмета або класний керівник"'} ${sg && canRow(i) ? `title="Пропозиція порталу: ${sg.v} (середнє ${sg.n} ${sg.kind})"` : ''}></td>`; }).join('')}</tr>`).join('')}</tbody></table>
      <datalist id="cfGL">${[...Array(12)].map((_, k) => `<option value="${12 - k}">`).join('')}${TEXT_GRADES.map(x => `<option value="${x}">`).join('')}</datalist></div>
      <p class="muted cf-note">🔵 — предмет є на порталі. Сині курсивні оцінки — пропозиції порталу, які ще ніхто не змінював. Будь-яка правка робить оцінку звичайною.</p>`;
    body.querySelectorAll('[data-per]').forEach(b => b.onclick = () => { S.period = b.dataset.per; draw(classes); });
    body.querySelectorAll('.cf-g').forEach(inp => {
      inp.onchange = () => {
        const v = inp.value.trim().toLowerCase().replace(/^зар(\.|ах)?$/, 'зарах.').replace(/^незар(\.|ах)?$/, 'незарах.');
        if (!okGrade(v)) { inp.classList.add('bad'); toast('Оцінка: 1–12 або ' + TEXT_GRADES.join(', ')); return; }
        inp.classList.remove('bad', 'auto'); inp.value = v;
        patch(`students.${inp.dataset.u}.g.${inp.dataset.i}.${S.period}`, v);
        patch(`students.${inp.dataset.u}.auto.${inp.dataset.i}.${S.period}`, false);
      };
      inp.onkeydown = e => { if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const all = [...body.querySelectorAll(`.cf-g[data-i="${inp.dataset.i}"]`)]; const k = all.indexOf(inp) + (e.key === 'ArrowUp' ? -1 : 1); if (all[k]) all[k].focus(); } };
      inp.onfocus = () => inp.select();
    });
    const sb = body.querySelector('#cfSuggest');
    if (sb) sb.onclick = () => {
      let n = 0;
      S.students.forEach(s => d.plan.forEach((p, i) => { if (!p.course || !canRow(i) || gradeOf(s.uid, i, P) !== '') return; const sg = suggest(s.uid, p.course, P); if (!sg) return;
        patch(`students.${s.uid}.g.${i}.${P}`, String(sg.v)); patch(`students.${s.uid}.auto.${i}.${P}`, true); n++; }));
      toast(n ? `✨ Підставлено пропозицій: ${n}. Перевірте їх за журналом.` : 'Немає нових пропозицій: клітинки заповнені або на порталі немає результатів за цей семестр'); draw(classes);
    };
    const yc = body.querySelector('#cfYearCalc');
    if (yc) yc.onclick = () => {
      let n = 0;
      S.students.forEach(s => d.plan.forEach((p, i) => { if (!canRow(i) || gradeOf(s.uid, i, 'y') !== '') return; const v = yearAvg(s.uid, i); if (!v) return; patch(`students.${s.uid}.g.${i}.y`, v); patch(`students.${s.uid}.auto.${i}.y`, true); n++; }));
      toast(n ? `🧮 Пораховано річних: ${n}` : 'Нічого рахувати: немає обох семестрових оцінок або річні вже заповнені'); draw(classes);
    };
  }

  /* ---- вкладка «Учні і рішення педради» ---- */
  function tabStudents(body, classes) {
    const d = S.doc, grad = S.cls === 9;
    const defDec = grad ? 'grad' : 'next';
    body.innerHTML = `
      <div class="card pad cf-help">Повне ім’я у свідоцтві пишеться <b>з по батькові (за наявності)</b> — допишіть його. Рішення педагогічної ради за замовчуванням — <b>«${esc(DECISIONS.find(x => x[0] === defDec)[1])}»</b>; змініть лише для окремих учнів. Позначте <b>«Готово»</b>, коли свідоцтво перевірено.</div>
      <div class="card pad"><div class="cf-council"><b>Протокол педагогічної ради:</b> від <input class="input" type="date" id="cfCDate" value="${esc((d.council || {}).date || '')}"> № <input class="input cf-sm" id="cfCNo" value="${esc((d.council || {}).no || '')}" maxlength="20"></div></div>
      <div class="card table-wrap"><table class="tbl cf-st"><thead><tr><th>#</th><th>Прізвище, власне ім’я, по батькові</th><th>Форма здобуття освіти</th><th>Рішення педради</th><th class="c">Готово</th></tr></thead><tbody>
      ${S.students.map((s, k) => { const x = stu(s.uid); return `<tr data-u="${s.uid}"><td>${k + 1}</td>
        <td><input class="input cf-fio" value="${esc(x.fio || s.name)}" maxlength="90" data-f="fio"></td>
        <td><select class="input" data-f="form">${FORMS.map(f => `<option ${f === (x.form || FORMS[0]) ? 'selected' : ''}>${f}</option>`).join('')}</select></td>
        <td><select class="input cf-dec" data-f="decision">${DECISIONS.filter(([key]) => grad ? key !== 'next' && key !== 'next_award' : !key.startsWith('grad')).map(([key, t]) => `<option value="${key}" ${key === (x.decision || defDec) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></td>
        <td class="c"><input type="checkbox" data-f="ready" ${x.ready ? 'checked' : ''}></td></tr>`; }).join('')}
      </tbody></table></div>
      ${grad ? '<p class="muted cf-note">Розділ IV «Державна підсумкова атестація» для 9 класу заповнюється на вкладці «Особистісне зростання і коментарі».</p>' : ''}`;
    body.querySelector('#cfCDate').onchange = e => patch('council.date', e.target.value);
    body.querySelector('#cfCNo').onchange = e => patch('council.no', e.target.value.trim());
    body.querySelectorAll('tr[data-u] [data-f]').forEach(el => el.onchange = () => {
      const uid = el.closest('tr').dataset.u, f = el.dataset.f;
      const v = el.type === 'checkbox' ? el.checked : el.value.trim();
      if (f === 'ready' && v) { const miss = missing(uid); if (miss.length && !confirm('Не заповнено: ' + miss.slice(0, 6).join(', ') + (miss.length > 6 ? '…' : '') + '\n\nВсе одно позначити «Готово»?')) { el.checked = false; return; } }
      patch(`students.${uid}.${f}`, v); if (f === 'ready') draw(classes);
    });
  }
  function missing(uid) {
    const per = S.doc.plan.map((p, i) => ({ p, i }));
    const want = ['s1'].concat(S.doc.plan.some((p, i) => gradeOf(uid, i, 's2') !== '') ? ['s2', 'y'] : []);
    const out = [];
    per.forEach(({ p, i }) => want.forEach(w => { if (!p.opt && gradeOf(uid, i, w) === '') out.push(`${p.name} (${PERIODS.find(x => x[0] === w)[1]})`); }));
    return out;
  }

  /* ---- вкладка «Особистісне зростання і коментарі» (розділи II–IV; цього року не обов’язкові) ---- */
  function tabGrowth(body, classes) {
    const d = S.doc;
    const sel = S.gUid && S.students.some(s => s.uid === S.gUid) ? S.gUid : S.students[0].uid; S.gUid = sel;
    const x = stu(sel); const gr = x.growth || {}; const nt = x.notes || {}; const dpa = x.dpa || [];
    const HR = S.role.homeroom, dis = HR ? '' : 'disabled';
    body.innerHTML = `
      <div class="card pad cf-help">Розділи II–IV цього року <b>не обов’язкові</b> (обов’язкові з наступного навчального року). Якщо їх не заповнити, у свідоцтві залишаться порожні поля для заповнення від руки.</div>
      <div class="cf-two">
        <div class="card cf-slist">${S.students.map(s => `<button class="cf-sbtn ${s.uid === sel ? 'on' : ''}" data-su="${s.uid}">${esc(stu(s.uid).fio || s.name)}${Object.keys(stu(s.uid).growth || {}).length ? ' <span>🌱</span>' : ''}</button>`).join('')}</div>
        <div>
          <div class="card pad"><h3 class="rs-h" style="margin-top:0">II. Характеристика особистісного зростання</h3>
            ${HR ? '' : '<p class="muted" style="margin-top:0">Розділ II заповнює класний керівник.</p>'}
            <div class="cf-gbar" ${HR ? '' : 'hidden'}><span class="muted">Усім пунктам:</span>${GROWTH_COLS.map((c, k) => `<button class="btn light sm" data-gall="${k}">${esc(c)}</button>`).join('')}</div>
            <div class="table-wrap"><table class="tbl cf-gtab"><thead><tr><th>Характеристика</th>${GROWTH_COLS.map(c => `<th class="c">${esc(c)}</th>`).join('')}</tr></thead><tbody>
            ${GROWTH.map((g, r) => `<tr><td>${esc(g)}</td>${GROWTH_COLS.map((c, k) => `<td class="c"><label title="${esc(c)}"><input type="radio" name="gr${r}" data-gr="${r}" value="${k}" ${gr[r] === k ? 'checked' : ''} ${dis}></label></td>`).join('')}</tr>`).join('')}</tbody></table></div>
            <div class="field"><label>Коментар класного керівника (за потреби)</label><textarea class="input" id="cfGc" rows="2" maxlength="600" ${dis}>${esc(x.gcomment || '')}</textarea></div></div>
          <div class="card pad"><h3 class="rs-h" style="margin-top:0">III. Інформація про навчальний поступ</h3>
            <p class="muted" style="margin-top:0">Коментар учителя до предмета: що вдається, над чим попрацювати.</p>
            ${d.plan.map((p, i) => !S.role.homeroom && !canRow(i) ? '' : `<div class="cf-nrow"><span>${esc(p.name)}</span><textarea class="input" data-nt="${i}" rows="1" maxlength="400" placeholder="${canRow(i) ? 'коментар учителя…' : '— пише вчитель предмета'}" ${canRow(i) ? '' : 'disabled'}>${esc(nt[i] || '')}</textarea></div>`).join('')}</div>
          ${S.cls === 9 ? `<div class="card pad"><h3 class="rs-h" style="margin-top:0">IV. Державна підсумкова атестація</h3>
            ${[0, 1, 2].map(k => `<div class="cf-nrow"><input class="input" data-dpa="${k}" data-k="subj" value="${esc((dpa[k] || {}).subj || '')}" placeholder="Навчальний предмет" ${dis}><input class="input cf-sm" data-dpa="${k}" data-k="res" value="${esc((dpa[k] || {}).res || '')}" placeholder="Результат" ${dis}></div>`).join('')}</div>` : ''}
        </div></div>`;
    body.querySelectorAll('[data-su]').forEach(b => b.onclick = () => { S.gUid = b.dataset.su; draw(classes); });
    body.querySelectorAll('[data-gr]').forEach(r => r.onchange = () => patch(`students.${sel}.growth.${r.dataset.gr}`, +r.value));
    body.querySelectorAll('[data-gall]').forEach(b => b.onclick = () => { GROWTH.forEach((_, r) => patch(`students.${sel}.growth.${r}`, +b.dataset.gall)); draw(classes); });
    body.querySelector('#cfGc').onchange = e => patch(`students.${sel}.gcomment`, e.target.value.trim());
    const fit = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
    body.querySelectorAll('[data-nt]').forEach(t => { fit(t); t.oninput = () => fit(t); t.onchange = () => patch(`students.${sel}.notes.${t.dataset.nt}`, t.value.trim()); });
    body.querySelectorAll('[data-dpa]').forEach(el => el.onchange = () => patch(`students.${sel}.dpa.${el.dataset.dpa}.${el.dataset.k}`, el.value.trim()));
  }

  /* ---- вкладка «Дані класу і предмети» ---- */
  function tabSetup(body, classes) {
    const d = S.doc, subs = classSubjects(S.cls);
    body.innerHTML = `
      <div class="card pad"><h3 class="rs-h" style="margin-top:0">Шапка свідоцтва</h3>
        <div class="cf-form">
          <div class="field"><label>Повне найменування закладу освіти ${S.role.admin ? '<small>· спільне для всіх класів</small>' : ''}</label><input class="input" data-h="school" value="${esc(eff('school'))}" maxlength="200" placeholder="Андріївська філія Михайло-Коцюбинського ліцею …"></div>
          <div class="field"><label>Найменування засновника; населений пункт ${S.role.admin ? '<small>· спільне для всіх класів</small>' : ''}</label><input class="input" data-h="founder" value="${esc(eff('founder'))}" maxlength="200" placeholder="… селищна рада; с. Андріївка"></div>
          <div class="field"><label>Класний керівник <small>· з позначки на сторінці «Вчителі»</small></label><input class="input" data-h="teacher" value="${esc(eff('teacher'))}" maxlength="80" placeholder="не призначено — оберіть на сторінці «Вчителі»"></div>
          <div class="field"><label>Керівник закладу освіти <small>· з позначки на сторінці «Вчителі»</small></label><input class="input" data-h="director" value="${esc(eff('director'))}" maxlength="80" placeholder="не призначено — оберіть на сторінці «Вчителі»"></div>
        </div>
        <p class="muted cf-note">Імена друкуються у форматі бланка: <b>Власне ім’я ПРІЗВИЩЕ</b>. Змінене тут значення діє лише для свідоцтв цього класу; щоб повернути автоматичне — очистіть поле.</p></div>
      <div class="card pad"><h3 class="rs-h" style="margin-top:0">Навчальні предмети ${S.cls} класу (порядок — як у свідоцтві)</h3>
        <p class="muted" style="margin-top:0">Це типовий перелік — звірте його з навчальним планом закладу. Колонка «Курс на порталі» дає змогу підставляти оцінки з тестів порталу.</p>
        <table class="tbl cf-plan"><thead><tr><th>#</th><th>Навчальний предмет / інтегрований курс</th><th>Компонент</th><th>Курс на порталі</th><th></th></tr></thead><tbody>
        ${d.plan.map((p, i) => `<tr data-i="${i}"><td>${i + 1}</td><td><input class="input" data-p="name" value="${esc(p.name)}" maxlength="80"></td>
          <td><select class="input" data-p="opt"><option value="0" ${!p.opt ? 'selected' : ''}>обов’язковий</option><option value="1" ${p.opt ? 'selected' : ''}>вибірковий</option></select></td>
          <td><select class="input" data-p="course"><option value="">— немає —</option>${subs.map(s => `<option value="${s.id}" ${p.course === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></td>
          <td class="cf-pact"><button class="icon-btn" data-mv="-1" title="Вище">↑</button><button class="icon-btn" data-mv="1" title="Нижче">↓</button><button class="icon-btn" data-del title="Видалити">✕</button></td></tr>`).join('')}
        </tbody></table>
        <div class="m-actions" style="justify-content:flex-start"><button class="btn light sm" id="cfAdd">＋ Додати предмет</button><button class="btn light sm" id="cfReset">↺ Типовий перелік</button></div>
        <p class="muted cf-note">⚠ Оцінки прив’язані до номера рядка. Змінюйте порядок і видаляйте предмети <b>до</b> заповнення оцінок.</p></div>`;
    body.querySelectorAll('[data-h]').forEach(el => el.onchange = async () => {
      const k = el.dataset.h, v = el.value.trim();
      /* адміністратор змінює назву закладу й засновника одразу для всіх класів */
      if (S.role.admin && (k === 'school' || k === 'founder')) {
        try { await Store.saveSchool({ [k === 'school' ? 'name' : 'founder']: v }); S.school[k === 'school' ? 'name' : 'founder'] = v; patch(k, ''); toast('Збережено для всіх класів'); }
        catch (e) { toast('Не збережено: ' + e.message); }
        return;
      }
      patch(k, v === eff(k) && !S.doc[k] ? '' : v); if (!v) draw(classes);
    });
    const savePlan = () => { patch('plan', d.plan.map(p => ({ name: p.name, opt: !!p.opt, course: p.course || '' }))); };
    body.querySelectorAll('.cf-plan tr[data-i]').forEach(tr => {
      const i = +tr.dataset.i;
      tr.querySelectorAll('[data-p]').forEach(el => el.onchange = () => { const k = el.dataset.p; d.plan[i][k] = k === 'opt' ? el.value === '1' : el.value.trim(); savePlan(); });
      tr.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { const j = i + +b.dataset.mv; if (j < 0 || j >= d.plan.length) return; [d.plan[i], d.plan[j]] = [d.plan[j], d.plan[i]]; savePlan(); draw(classes); });
      tr.querySelector('[data-del]').onclick = () => { if (!confirm(`Видалити «${d.plan[i].name}» з переліку?`)) return; d.plan.splice(i, 1); savePlan(); draw(classes); };
    });
    body.querySelector('#cfAdd').onclick = () => { d.plan.push({ name: 'Новий предмет', opt: true, course: '' }); savePlan(); draw(classes); };
    body.querySelector('#cfReset').onclick = () => { if (!confirm('Повернути типовий перелік предметів? Оцінки можуть опинитися не в тих рядках.')) return; d.plan = (PLAN[S.cls] || []).map(n => ({ name: n, opt: false, course: matchCourse(S.cls, n) })); savePlan(); draw(classes); };
  }

  /* ---- вкладка «Друк» ---- */
  function tabPrint(body, classes) {
    const all = S.students, ready = all.filter(s => stu(s.uid).ready);
    /* шапку бланка видно й можна виправити просто тут */
    const HEAD = [['school', 'Повне найменування закладу освіти'], ['founder', 'Найменування засновника; населений пункт']];
    const headCard = `<div class="card pad cf-headchk ${HEAD.some(([k]) => !eff(k)) ? 'warn' : ''}"><h3 class="rs-h" style="margin-top:0">${HEAD.some(([k]) => !eff(k)) ? '⚠ Заповніть шапку бланка' : 'Шапка бланка'}</h3>
      <div class="cf-form">${HEAD.map(([k, t]) => `<div class="field"><label>${t}${S.role.admin ? ' <small>· спільне для всіх класів</small>' : ''}</label><input class="input" data-hp="${k}" value="${esc(eff(k))}" maxlength="200" placeholder="${k === 'founder' ? 'наприклад: … селищна рада; с. Андріївка' : ''}"></div>`).join('')}</div></div>`;
    body.innerHTML = headCard + `
      <div class="card pad"><h3 class="rs-h" style="margin-top:0">Що друкувати</h3>
        <div class="cf-popt">
          <label><input type="radio" name="who" value="ready" ${ready.length ? 'checked' : ''}> Лише готові (${ready.length})</label>
          <label><input type="radio" name="who" value="all" ${ready.length ? '' : 'checked'}> Усіх учнів (${all.length})</label>
          <label><input type="radio" name="who" value="one"> Одного учня: <select class="input" id="cfOne">${all.map(s => `<option value="${s.uid}">${esc(stu(s.uid).fio || s.name)}</option>`).join('')}</select></label>
        </div>
        <h3 class="rs-h">Формат</h3>
        <div class="cf-popt">
          <label><input type="radio" name="fmt" value="booklet" checked> <b>Буклет A5</b> — як свідоцтва 1–2 класів: один аркуш A4 з двох боків, складається навпіл</label>
          <label><input type="radio" name="fmt" value="a4"> <b>A4 по сторінці</b> — 4 окремі сторінки A4 (книжкова)</label>
        </div></div>
      <div class="card pad cf-print">
        <div><h3 class="rs-h" style="margin-top:0">Друк буклета з двох боків</h3>
          <ol class="cf-steps"><li><b>Прохід 1:</b> надрукуйте лицьові сторони (обкладинка + остання сторінка).</li><li>Покладіть стос аркушів назад у лоток <b>чистою стороною</b> (зазвичай — друкованою вниз, верхом до принтера; перевірте на одному аркуші).</li><li><b>Прохід 2:</b> надрукуйте зворотні сторони (розворот усередині).</li></ol>
          <div class="cf-pbtns"><button class="btn brand" data-pr="front">🖨 Прохід 1 — лицьові</button><button class="btn brand" data-pr="back">🖨 Прохід 2 — зворотні</button></div>
          <p class="muted">Є автоматичний двосторонній друк? <button class="btn light sm" data-pr="duplex">🖨 Усе разом (автодуплекс)</button> — у вікні друку увімкніть «Двосторонній друк, переворот по короткому краю».</p>
          <p class="muted">Щоб отримати PDF, у вікні друку оберіть принтер <b>«Зберегти як PDF»</b>. Масштаб — 100 %, поля — «Немає».</p></div>
        <div class="cf-prev" id="cfPrev"></div></div>`;
    const who = () => { const w = body.querySelector('[name=who]:checked').value; return w === 'ready' ? ready : w === 'all' ? all : all.filter(s => s.uid === body.querySelector('#cfOne').value); };
    const fmt = () => body.querySelector('[name=fmt]:checked').value;
    const prev = () => { const s = who()[0] || all[0]; const box = body.querySelector('#cfPrev');
      box.innerHTML = `<div class="cf-mini"><iframe title="Попередній перегляд свідоцтва"></iframe></div><p class="muted c">Попередній перегляд: ${esc(stu(s.uid).fio || s.name)}</p>`;
      const fr = box.querySelector('iframe'); fr.srcdoc = printDoc([s], 'booklet', 'duplex').replace('<body>', '<body style="background:#E5E7EB;padding:4mm;display:grid;gap:4mm;justify-content:center">').replace('.sheet{', '.sheet{box-shadow:0 2px 10px rgba(0,0,0,.2);background:#fff;'); };
    body.querySelectorAll('[data-hp]').forEach(el => el.onchange = async () => {
      const k = el.dataset.hp, v = el.value.trim();
      if (S.role.admin) { try { await Store.saveSchool({ [k === 'school' ? 'name' : k]: v }); S.school[k === 'school' ? 'name' : k] = v; patch(k, ''); toast('Збережено для всіх класів'); } catch (e) { toast('Не збережено: ' + e.message); return; } }
      else patch(k, v);
      tabPrint(body, classes);
    });
    body.querySelectorAll('[name=who],[name=fmt],#cfOne').forEach(el => el.onchange = prev);
    body.querySelectorAll('[data-pr]').forEach(b => b.onclick = async () => {
      await flush(); const list = who(); if (!list.length) { toast('Немає учнів для друку'); return; }
      const f = fmt(), mode = b.dataset.pr;
      if (f === 'a4' && mode !== 'duplex') { toast('Для формату A4 використайте кнопку «Усе разом»'); }
      printHtml(printDoc(list, f, f === 'a4' ? 'duplex' : mode), 900);
    });
    prev();
  }

  /* ---------- верстка свідоцтва: 4 сторінки A5 ---------- */
  const line = (v, w) => v ? `<span class="v">${esc(v)}</span>` : `<span class="blank" style="width:${w || 40}mm"></span>`;
  function deco(seed) {
    const sym = ['%', '+', '×', '÷', '=', '○', '⊓'];
    let out = '';
    for (let k = 0; k < 7; k++) { const x = (seed * 37 + k * 53) % 135 + 4, y = (seed * 29 + k * 71) % 195 + 6; out += `<text x="${x}" y="${y}" class="ds">${sym[(seed + k) % sym.length]}</text>`; }
    return `<svg class="deco" viewBox="0 0 148 210" preserveAspectRatio="none">
      <ellipse cx="${seed % 2 ? 128 : 22}" cy="${seed % 2 ? 40 : 170}" rx="52" ry="34" transform="rotate(${seed % 2 ? -25 : 30} ${seed % 2 ? 128 : 22} ${seed % 2 ? 40 : 170})" class="dl"/>
      <ellipse cx="${seed % 2 ? 120 : 30}" cy="${seed % 2 ? 46 : 164}" rx="40" ry="24" transform="rotate(${seed % 2 ? -25 : 30} ${seed % 2 ? 120 : 30} ${seed % 2 ? 46 : 164})" class="dl"/>
      <path d="M${seed % 2 ? '10,200 L60,130 L120,170 L80,208' : '140,10 L90,70 L30,40 L70,4'}" class="dy"/>
      <ellipse cx="${seed % 2 ? 40 : 110}" cy="${seed % 2 ? 175 : 30}" rx="30" ry="44" transform="rotate(20 ${seed % 2 ? 40 : 110} ${seed % 2 ? 175 : 30})" class="dy"/>${out}</svg>`;
  }
  function pages(s) {
    const d = S.doc, x = stu(s.uid), fio = x.fio || s.name;
    const g = (i, p) => gradeOf(s.uid, i, p);
    const req = d.plan.map((p, i) => ({ p, i })).filter(o => !o.p.opt), opt = d.plan.map((p, i) => ({ p, i })).filter(o => o.p.opt);
    const rowsI = [...req, ...Array(Math.max(0, 14 - req.length)).fill(null)];
    const rowsO = [...opt, ...Array(Math.max(0, 2 - opt.length)).fill(null)];
    const gRow = (o, k) => `<tr><td class="n">${k}</td><td>${o ? esc(o.p.name) : ''}</td><td class="c">${o ? esc(g(o.i, 's1')) : ''}</td><td class="c">${o ? esc(g(o.i, 's2')) : ''}</td><td class="c b">${o ? esc(g(o.i, 'y')) : ''}</td></tr>`;
    const nRow = (o, k) => `<tr><td class="n">${k}</td><td class="sub">${o ? esc(o.p.name) : ''}</td><td class="cm">${o ? esc((x.notes || {})[o.i] || '') : ''}</td></tr>`;
    const dec = x.decision || (S.cls === 9 ? 'grad' : 'next');
    const decTxt = (DECISIONS.find(z => z[0] === dec) || DECISIONS[0])[1];
    const gr = x.growth || {};
    const council = d.council || {};
    const date = council.date ? council.date.split('-').reverse().join('.') : '';
    const P1 = `<div class="pg cover">${deco(1)}
      <div class="org"><div class="ln">${line(eff('school'), 62)}</div><div class="cap">повне найменування закладу освіти</div><div class="ln">${line(eff('founder'), 62)}</div><div class="cap">найменування засновника; населений пункт</div></div>
      <h1>СВІДОЦТВО<br>ДОСЯГНЕНЬ</h1>
      <div class="yr">за ${S.year} / ${S.year + 1} навчальний рік</div>
      <div class="who"><div class="lbl">Учня / учениці</div><div class="ln big">${line(fio, 120)}</div><div class="cap">прізвище, власне ім’я, по батькові (за наявності)</div></div>
      <div class="pair"><div><div class="ln">${line(S.cls + ' клас', 30)}</div><div class="cap">клас</div></div><div><div class="ln">${line(x.form || FORMS[0], 60)}</div><div class="cap">форма здобуття освіти</div></div></div>
      <div class="foot">Примірна форма · додаток 1 до Рекомендацій щодо оцінювання результатів навчання учнів 5–9 класів (наказ МОН від 14.08.2026 № 1427)</div></div>`;
    const P2 = `<div class="pg">${deco(2)}<h2><span>I</span> Результати навчання</h2>
      <table class="t"><thead><tr><th class="n">№</th><th>Навчальний предмет / інтегрований курс</th><th>I семестр</th><th>II семестр</th><th>Річна</th></tr></thead><tbody>
      <tr class="grp"><td colspan="5">Обов’язкові освітні компоненти</td></tr>${rowsI.map((o, k) => gRow(o, k + 1)).join('')}
      <tr class="grp"><td colspan="5">Вибіркові освітні компоненти (курси за вибором, факультативи)</td></tr>${rowsO.map((o, k) => gRow(o, rowsI.length + k + 1)).join('')}
      </tbody></table></div>`;
    const P3 = `<div class="pg">${deco(3)}<h2><span>II</span> Характеристика особистісного зростання</h2>
      <table class="t gt"><thead><tr><th>Характеристика</th>${GROWTH_COLS.map(c => `<th class="v">${esc(c)}</th>`).join('')}</tr></thead><tbody>
      ${GROWTH.map((t, r) => `<tr><td>${esc(t)}</td>${GROWTH_COLS.map((_, k) => `<td class="c box">${gr[r] === k ? '☒' : '☐'}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <div class="cbox"><b>Коментар класного керівника</b> <i>(за потреби)</i><div class="ctext">${esc(x.gcomment || '')}</div></div>
      <div class="fn">* Не відстежувалося — цю позначку ставлять у разі, якщо спостереження за цією характеристикою не здійснювалося (наприклад, в умовах дистанційного навчання або через тривалу відсутність учня / учениці).</div>
      <h2><span>IV</span> Державна підсумкова атестація</h2>
      <table class="t"><thead><tr><th class="n">№</th><th>Навчальний предмет</th><th>Результат ДПА</th></tr></thead><tbody>
      ${[0, 1, 2].map(k => `<tr class="h7"><td class="n">${k + 1}</td><td>${esc(((x.dpa || [])[k] || {}).subj || '')}</td><td class="c">${esc(((x.dpa || [])[k] || {}).res || '')}</td></tr>`).join('')}</tbody></table></div>`;
    const P4 = `<div class="pg">${deco(4)}<h2><span>III</span> Інформація про навчальний поступ</h2>
      <table class="t nt"><thead><tr><th class="n">№</th><th>Предмет / курс</th><th>Коментар учителя</th></tr></thead><tbody>
      ${rowsI.map((o, k) => nRow(o, k + 1)).join('')}${rowsO.map((o, k) => nRow(o, rowsI.length + k + 1)).join('')}</tbody></table>
      <h2><span>V</span> Рішення педагогічної ради</h2>
      <div class="dec">${esc(decTxt)}.</div>
      <div class="prot">Протокол засідання педагогічної ради від ${line(date, 24)} № ${line(council.no, 14)}</div>
      <div class="sig"><div><b>Класний керівник</b><div class="sl"><span class="blank" style="width:20mm"></span> ${line(eff('teacher'), 32)}</div><div class="cap2"><span>(підпис)</span><span>(власне ім’я, ПРІЗВИЩЕ)</span></div></div>
        <div><b>Керівник закладу освіти</b><div class="sl"><span class="blank" style="width:20mm"></span> ${line(eff('director'), 32)}</div><div class="cap2"><span>(підпис)</span><span>(власне ім’я, ПРІЗВИЩЕ)</span></div></div></div>
      <div class="par"><b>З результатами навчання ознайомлені</b> (батьки або інші законні представники):<div class="sl"><span class="blank" style="width:24mm"></span> <span class="blank" style="width:60mm"></span></div><div class="cap2"><span>(підпис)</span><span>(власне ім’я та ПРІЗВИЩЕ)</span></div></div></div>`;
    return [P1, P2, P3, P4];
  }

  function printDoc(list, fmt, mode) {
    let sheets = '';
    list.forEach(s => {
      const [p1, p2, p3, p4] = pages(s);
      if (fmt === 'a4') { sheets += [p1, p2, p3, p4].map(p => `<div class="sheet a4">${p}</div>`).join(''); return; }
      if (mode === 'front' || mode === 'duplex') sheets += `<div class="sheet">${p4}${p1}</div>`;
      if (mode === 'back' || mode === 'duplex') sheets += `<div class="sheet">${p2}${p3}</div>`;
    });
    return `<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8"><title>Свідоцтва досягнень · ${S.cls} клас · ${yearLabel(S.year)}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=Unbounded:wght@600;700;800&display=swap" rel="stylesheet">
      <style>${CERT_CSS}
      @page { size: ${fmt === 'a4' ? 'A4 portrait' : 'A4 landscape'}; margin: 0; }</style></head><body>${sheets}</body></html>`;
  }

  const flushAll = () => { flush(); if (C14) C14.flush(); };
  return { render, flush: flushAll, CERT_CSS: () => CERT_CSS, pages: s => pages(s) };
};

/* стилі друкованого свідоцтва (також для попереднього перегляду) */
const CERT_CSS = `
*{box-sizing:border-box} html,body{margin:0;padding:0}
body{font-family:Manrope,Arial,sans-serif;color:#1F2937;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.sheet{width:297mm;height:210mm;display:flex;page-break-after:always;break-after:page;overflow:hidden}
.sheet.a4{width:210mm;height:297mm;display:block}
.sheet.a4 .pg{zoom:1.414}
.pg{width:148.5mm;height:210mm;position:relative;overflow:hidden;padding:9mm 9mm 8mm;font-size:7.6pt;line-height:1.25}
.deco{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}
.deco .dl{fill:none;stroke:#C9CFEA;stroke-width:.35}
.deco .dy{fill:none;stroke:#F6C343;stroke-width:.35}
.deco .ds{font-size:4.2px;fill:#B9C0E4;font-family:Arial}
.pg>*:not(.deco){position:relative;z-index:1}
.cover .org{margin-left:40mm;text-align:right}
.ln{border-bottom:.3mm solid #374151;min-height:5mm;padding:0 1mm;display:flex;align-items:flex-end}
.who .ln,.pair .ln,.cover .org .ln{justify-content:center;text-align:center}.cover .org .cap{text-align:center!important}.who .lbl{text-align:center}
.ln.big{min-height:7mm;font-size:12pt;font-weight:800}
.ln .v{font-weight:700}
.cap{font-size:6.2pt;font-style:italic;color:#4B5563;text-align:center;margin:.6mm 0 2mm}
.cover .org .cap{text-align:right}
.cover h1{font-family:Unbounded,Manrope,Arial,sans-serif;font-weight:800;color:#2D4FB1;font-size:27pt;line-height:1.05;margin:16mm 0 5mm;letter-spacing:.3pt}
.yr{font-size:11pt;font-weight:700;color:#2D4FB1;margin-bottom:14mm}
.who .lbl{font-weight:800;font-size:9pt;margin-bottom:1mm}
.pair{display:flex;gap:8mm;margin-top:6mm}.pair>div:first-child{width:30mm}.pair>div:last-child{flex:1}
.pg>.foot{position:absolute;bottom:8mm;left:9mm;right:9mm;font-size:5.6pt;color:#6B7280;text-align:center}
.blank{display:inline-block;border-bottom:.3mm solid #374151;height:3.6mm;vertical-align:bottom}
h2{font-family:Unbounded,Manrope,Arial,sans-serif;font-size:9.2pt;color:#2D4FB1;margin:0 0 2.2mm;display:flex;align-items:center;gap:2mm}
h2 span{background:#F6B60F;color:#1F2937;border-radius:1.2mm;padding:.4mm 1.8mm;font-size:8pt}
h2:not(:first-of-type){margin-top:4mm}
.t{width:100%;border-collapse:collapse;background:#fff}
.t th{background:#F6B60F;color:#1F2937;font-weight:800;font-size:6.8pt;padding:1.4mm 1mm;border:.25mm solid #374151;text-align:center}
.t td{border:.25mm solid #374151;padding:.9mm 1.2mm;height:5.6mm;font-size:7.4pt}
.t td.n,.t th.n{width:6mm;text-align:center}
.t td.c{text-align:center;width:15mm;font-weight:800;font-size:8.4pt}
.t td.b{background:#FFF7DB}
.t tr.grp td{background:#EEF1FA;font-weight:800;text-align:center;font-size:7pt;height:auto}
.gt th.v{width:13.5mm;font-size:5.8pt;line-height:1.15}
.gt td{height:7.4mm;font-size:6.9pt}
.gt td.box{font-size:10pt;width:13.5mm;font-weight:400}
.cbox{border:.25mm solid #374151;margin-top:2mm;padding:1.2mm 1.6mm;min-height:14mm;font-size:7pt}
.cbox .ctext{margin-top:1mm;white-space:pre-wrap}
.fn{font-size:5.6pt;font-style:italic;color:#4B5563;margin-top:1.4mm}
.h7 td{height:6.4mm}
.nt td{height:5.5mm;font-size:6.6pt}
.nt td.sub{width:34mm;font-size:6.6pt}
.nt td.cm{font-size:6.3pt;line-height:1.15}
.dec{font-weight:800;font-size:8.2pt;color:#1F2937;border-left:1.2mm solid #F6B60F;padding:1mm 2mm;background:#FFF7DB}
.prot{margin-top:2.2mm;font-size:7.4pt}
.sig{display:flex;gap:6mm;margin-top:4.5mm}.sig>div{flex:1;font-size:7.4pt}
.sl{margin-top:4mm;white-space:nowrap}
.cap2{display:flex;justify-content:space-between;font-size:5.6pt;font-style:italic;color:#4B5563;margin-top:.5mm;padding-right:4mm}
.par{margin-top:4mm;font-size:7.2pt}
`;
