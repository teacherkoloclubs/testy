/* ======================================================================
   Свідоцтва досягнень 1–4 класів за Методичними рекомендаціями щодо оцінювання
   результатів навчання учнів 1–4 класів (наказ МОН від 13.07.2021 № 813
   у редакції наказу МОН від 30.11.2026 № 1985):
     • примірний зразок № 1 (додаток 2) — 1–2 класи;
     • примірний зразок № 2 (додаток 3) — 3–4 класи.
   Частини: «Характеристика навчальної діяльності» (V — сформовано / без позначки — формується),
   «Характеристика результатів навчання» за освітніми галузями з колонками І семестр / ІІ семестр / Річна
   (1–2 кл.: V або без позначки; 3–4 кл.: рівень В/Д/С/П), рішення педради про переведення,
   рекомендації вчителя, побажання батьків, підписи.
   Одне свідоцтво на навчальний рік: документ certs/{клас}_{рік}.
   ====================================================================== */
window.Certs14Module = function (ctx) {
  const DEFAULT_SCHOOL = 'Андріївська філія Михайло-Коцюбинського ліцею';
  const { esc, toast, Store, printHtml } = ctx;
  const PERIODS = [['s1', 'І семестр'], ['s2', 'ІІ семестр'], ['y', 'Річна']];
  const LEVELS = ['В', 'Д', 'С', 'П'];
  const LEVEL_NAME = { В: 'високий', Д: 'достатній', С: 'середній', П: 'початковий' };

  /* ---------- примірні зразки (тексти — з додатків 2 і 3 до Методичних рекомендацій) ---------- */
  const A = (items) => ({ kind: 'act', field: '', name: 'Характеристика навчальної діяльності', course: '', items: items.map(t => ({ text: t })) });
  const R = (field, name, items) => ({ kind: 'res', field, name, course: '', items: items.map(t => ({ text: t })) });
  const FIELD = { lang: 'з мовно-літературної освітньої галузі', math: 'з математичної освітньої галузі', nat: 'з природничої освітньої галузі', soc: 'із соціальної і здоров’язбережувальної, громадянської та історичної освітніх галузей', tech: 'із технологічної освітньої галузі', inf: 'з інформатичної освітньої галузі', art: 'з мистецької освітньої галузі', pe: 'із фізкультурної освітньої галузі' };
  const FORM12 = () => [
    A(['виявляє інтерес до навчання, старанно і зосереджено виконує навчальні завдання', 'активно працює на уроках, виявляє ініціативу', 'співпрацює з іншими дітьми, керує емоціями, пояснює, у чому цінність спільної роботи', 'проявляє самостійність у роботі, пояснює свої дії', 'контролює хід виконання навчальних завдань, оцінює результат своєї роботи', 'бере відповідальність за свої дії, обирає шляхи розв’язання проблем', 'визначає істотні ознаки об’єктів, порівнює, об’єднує, розподіляє об’єкти за поданою ознакою', 'спостерігає за об’єктом, досліджує об’єкт за поданою інструкцією, доходить висновків відповідно до мети спостереження', 'працює з поданим джерелом інформації, добирає за умовою тексти й ілюстрації до них', 'працює з інформацією з допомогою цифрових пристроїв за інструкцією']),
    R(FIELD.lang, 'Українська мова, мова відповідного корінного народу / національної меншини (мова навчання)', ['виявляє розуміння фактичного змісту сприйнятого на слух висловлення, запитує про незрозуміле', 'читає вголос цілими словами, усвідомлено, правильно, виразно', 'виявляє розуміння змісту прочитаного тексту, пояснює вчинки персонажів у творі, висловлює власне ставлення щодо прочитаного', 'переказує усно прочитаний / прослуханий твір з дотриманням послідовності змісту', 'зрозуміло висловлює свої думки, розповідає про події за спостереженнями; будує діалоги на доступні теми, дотримується правил мовленнєвого етикету', 'пише розбірливо, перевіряє написане, виправляє помилки', 'визначає й аналізує мовні одиниці і мовні явища, використовує їх для вдосконалення мовлення']),
    Object.assign(R(FIELD.lang, 'Українська мова як державна, мова відповідного корінного народу / національної меншини (мова вивчення)', ['виявляє розуміння фактичного змісту сприйнятого на слух висловлення, запитує про незрозуміле', 'читає вголос цілими словами, усвідомлено', 'відповідає на запитання за змістом прочитаного, усно передає свої враження, вподобання', 'будує речення, переказує, бере участь у короткому діалозі', 'пише розбірливо, перевіряє написане, виправляє помилки']), { optional: true }),
    R(FIELD.lang, 'Іноземна мова', ['сприймає з розумінням іноземну мову на слух', 'читає з розумінням іноземною мовою', 'висловлюється іноземною мовою', 'записує слова, речення, короткі повідомлення про себе, на повсякденні теми іноземною мовою']),
    R(FIELD.math, '', ['читає, записує, утворює, порівнює числа в межах 100, визначає склад числа', 'володіє навичками додавання і віднімання чисел', 'читає і записує математичні вирази, у тому числі зі змінною, знаходить їх значення', 'аналізує текст задачі, створює за потреби модель, обґрунтовує спосіб розв’язування, розв’язує задачу, перевіряє розв’язок', 'розпізнає, конструює з підручного матеріалу і зображує геометричні фігури', 'використовує для вимірювання величин доцільні одиниці вимірювання, оперує величинами']),
    R(FIELD.nat, '', ['розпізнає природні й рукотворні об’єкти, об’єкти неживої і живої природи, встановлює взаємозв’язки між ними', 'називає і описує явища, які відбуваються в природі', 'досліджує за інструкцією пропоновані об’єкти природи з використанням запропонованих приладів, описує з допомогою вчителя отриманий результат', 'орієнтується на місцевості за об’єктами природи', 'знаходить об’єкти на карті України (столицю України, Карпати, Крим, річку Дніпро, Чорне й Азовське моря)', 'називає умови, необхідні для життя організмів; наводить приклади природоохоронних заходів']),
    R(FIELD.soc, '', ['називає свою адресу, країну, її столицю; розповідає / розпізнає символи держави (прапор, герб, гімн, державна мова)', 'називає відомих українців; культурні і природні пам’ятки свого краю', 'розповідає свої права і обов’язки в сім’ї, в школі, громадських місцях, наводить приклади; діє з повагою до прав інших', 'розпізнає першочергові і другорядні потреби людини; визначає способи їх задоволення з урахуванням культури споживання', 'визначає, як діяти у повсякденних ситуаціях без загрози для життя і здоров’я', 'наводить приклади діяльності служб допомоги в небезпечних ситуаціях, називає номери телефонів цих служб']),
    R(FIELD.tech, '', ['організовує робоче місце за визначеною умовою, дотримується безпечних прийомів праці', 'виготовляє поетапно виріб за визначеною послідовністю операцій / дій', 'виконує трудові дії щодо самообслуговування, у тому числі ремонтує іграшки, книжки, доглядає за рослинами']),
    R(FIELD.inf, '', ['називає та добирає цифровий пристрій відповідно до мети завдання', 'створює зображення за допомогою інструментів графічного редактора', 'реалізує дії виконавця відповідно до лінійного алгоритму', 'знаходить інформацію у вебджерелах за поданою умовою, дотримується безпечної поведінки під час онлайн-взаємодії']),
    R(FIELD.art, '', ['описує враження від сприймання творів мистецтва, словесно характеризує їх', 'відтворює художні образи засобами образотворчого мистецтва за зразком, користується різними художніми матеріалами', 'виявляє старанність у співі, відтворює за зразком запропоновані ритми', 'презентує створені художні образи, описує, чи вдалося втілити творчий задум']),
    R(FIELD.pe, '', ['виконує фізичні вправи за зразком', 'пояснює значення фізичних вправ для здоров’я людини', 'дотримується правил безпеки особисто та під час спільної рухової діяльності', 'виконує різні ролі під час рухливих та командних ігор; вболіває за результат команди'])
  ];
  const FORM34 = () => [
    A(['виявляє цілеспрямованість та інтерес до навчання, відповідально ставиться до виконання завдань', 'активно працює на уроках, виявляє ініціативу і творчий підхід', 'співпрацює з іншими дітьми, домовляється, керує емоціями', 'проявляє самостійність у роботі, логічно обґрунтовує свою думку', 'планує і контролює хід виконання навчальних завдань, оцінює результат своєї роботи', 'бере відповідальність за свої дії, пропонує шляхи розв’язання проблем, критично оцінює свої дії та дії інших', 'визначає істотні ознаки об’єктів, порівнює, об’єднує, розподіляє об’єкти за обраною ознакою / ознаками', 'спостерігає за об’єктом / об’єктами, формулює припущення, досліджує, доходить висновків про взаємозв’язки між об’єктами, пояснює їх', 'добирає для виконання завдань джерела інформації, презентує отриману інформацію у вигляді таблиць, схем, переказів', 'безпечно використовує цифрові пристрої для доступу до інформації, спілкування, співпраці']),
    R(FIELD.lang, 'Українська мова, мова відповідного корінного народу / національної меншини (мова навчання)', ['визначає фактичний зміст, тему, основну думку, пояснює причиново-наслідкові зв’язки сприйнятого на слух висловлення, уточнює інформацію, ставить доцільні запитання', 'володіє повноцінною навичкою читання вголос і мовчки', 'аналізує прочитаний текст, висловлює й обґрунтовує власне ставлення щодо прочитаного, формулює висновки', 'переказує усно і письмово прочитаний / прослуханий твір з дотриманням логіки викладу та з творчим доповненням', 'будує зв’язні висловлювання (розповідь, опис, міркування, есе, діалог) в усній і письмовій формах, володіє монологічною та діалогічною формами мовлення, дотримується правил культури спілкування', 'пише розбірливо, дотримується граматичних і орфографічних норм, перевіряє і редагує написане', 'досліджує мовні одиниці та явища, використовує їх для вдосконалення мовлення']),
    Object.assign(R(FIELD.lang, 'Українська мова як державна, мова відповідного корінного народу / національної меншини (мова вивчення)', ['аналізує сприйняте на слух висловлення, ставить доцільні запитання', 'читає усвідомлено, правильно, виразно, в належному темпі вголос і мовчки', 'зв’язно висловлює власні думки щодо прочитаного, усно передає свої враження, вподобання', 'переказує та створює тексти, бере участь у діалозі', 'пише розбірливо, дотримується граматичних і орфографічних норм, перевіряє і редагує написане']), { optional: true }),
    R(FIELD.lang, 'Іноземна мова', ['сприймає з розумінням іноземну мову на слух', 'читає з розумінням іноземною мовою', 'висловлюється іноземною мовою', 'записує слова, речення, короткі повідомлення про себе, на повсякденні теми іноземною мовою']),
    R(FIELD.math, '', ['читає, записує, утворює, порівнює числа, визначає розрядний склад числа', 'володіє навичками додавання і віднімання, множення і ділення чисел', 'читає і записує математичні вирази, у тому числі зі змінною, знаходить їх значення; розв’язує рівняння, добирає розв’язок нерівності зі змінною', 'аналізує текст задачі, створює за потреби модель, обґрунтовує спосіб розв’язування, розв’язує задачу, прогнозує і перевіряє розв’язок', 'розпізнає, будує геометричні фігури, конструює об’єкти з геометричних фігур', 'використовує для вимірювання величин доцільні одиниці вимірювання, оперує величинами, користується приладами для вимірювання']),
    R(FIELD.nat, '', ['установлює взаємозв’язки між об’єктами неживої і живої природи, розрізняє рукотворні об’єкти, виготовлені з природних і штучних матеріалів', 'описує зміни, які відбуваються в природі, установлює причиново-наслідкові зв’язки між ними', 'обирає обладнання та досліджує об’єкт природи за власно складеним планом, робить висновки і презентує їх', 'орієнтується на місцевості за об’єктами природи і з допомогою компасу', 'знаходить і показує на карті Україну, материки, океани та інші об’єкти відповідно до навчального завдання', 'пояснює залежність життя організмів від умов існування, правила природоохоронної поведінки, дотримується цих правил']),
    R(FIELD.soc, '', ['пояснює на прикладах, що означає бути громадянином України; досліджує історію свого роду, села / міста, рідного краю і презентує результати', 'розповідає про відомі історичні події, пам’ятки природи і культури, видатних людей, у тому числі винахідників, пояснює вплив їх діяльності на життя людей / збереження довкілля', 'пояснює свої права і обов’язки в сім’ї, в школі, громадських місцях; аргументовано визначає перевагу добрих взаємин над конфліктами', 'розрізняє першочергові і другорядні потреби, пояснює важливість помірності у споживанні товарів і послуг, планує конкретні дії для задоволення власних потреб', 'пояснює, від чого залежить безпека в довкіллі; описує можливі ризики поведінки на прикладах', 'моделює звернення по допомогу в різні служби у разі небезпечних ситуацій, пояснює можливі наслідки та свої дії']),
    R(FIELD.tech, '', ['організовує робоче місце відповідно до власних потреб і визначених завдань, дотримується безпечних прийомів праці', 'планує послідовність виготовлення виробу за власно обраними технологіями обробки матеріалів та виготовляє його', 'планує та виконує трудові дії щодо самообслуговування, у тому числі ремонтує книжки, пришиває ґудзики, сервірує стіл']),
    R(FIELD.inf, '', ['використовує цифрові пристрої для виконання навчальних завдань', 'створює інформаційні продукти (текст, графічне зображення, презентацію) в програмних середовищах', 'складає лінійні, розгалужені та циклічні алгоритми на основі їх опису, отримує очікуваний результат дій виконавця за складеним алгоритмом', 'збирає інформацію за допомогою цифрових пристроїв відповідно до навчальної мети, використовує онлайн-середовища для спільної діяльності й обміну думками, дотримується безпечної поведінки під час онлайн-взаємодії']),
    R(FIELD.art, '', ['описує враження від сприймання творів мистецтва, словесно характеризує твір з використанням мистецької термінології', 'створює варіанти запропонованих художніх образів засобами образотворчого мистецтва, користується різними художніми матеріалами', 'співає виразно, відтворює запропоновані ритми (соло та в групі), імпровізує з ритмами', 'презентує власні художні образи, оцінює власну творчість, пояснює, що вдалося']),
    R(FIELD.pe, '', ['добирає і виконує фізичні вправи з різних видів спорту, дотримуючись правил безпеки, здійснює самоконтроль самопочуття у процесі виконання фізичних вправ', 'пояснює значення фізичного навантаження і загартовування для організму людини та виховання сили волі', 'дотримується правил проведення рухливих ігор та естафет; співпереживає за результат команди'])
  ];
  const formOf = cls => cls <= 2 ? FORM12() : FORM34();
  const isV = () => S.cls <= 2; /* 1–2: V / без позначки; 3–4: рівні */
  const FOOT = () => isV()
    ? '* У 1–2 класах підсумкове оцінювання здійснюють вербально: очікуваний результат сформовано (позначаємо у графі V) або очікуваний результат ще формується (нічого не позначаємо).'
    : '* У 3–4 класах підсумкове оцінювання здійснюють рівнево: рівень результату навчання позначають буквою В (високий) / Д (достатній) / С (середній) / П (початковий).';
  const ACT_FOOT = '* Показники характеристики навчальної діяльності оцінюють лише вербально: V — показник виявляється, без позначки — потребує розвитку (формується).';

  const curYear = () => { const d = new Date(); return d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1; };
  const norm = s => String(s || '').toLowerCase().replace(/[’'`ʼ«»"]/g, '').replace(/\s+/g, ' ').trim();
  const shortName = n => { const a = String(n).trim().split(/\s+/); return a.length > 1 ? `${a[1]} ${a[0].toUpperCase()}` : String(n).trim(); };
  const FIELD_NOM = { 'з математичної освітньої галузі': 'Математична освітня галузь', 'з природничої освітньої галузі': 'Природнича освітня галузь', 'із соціальної і здоров’язбережувальної, громадянської та історичної освітніх галузей': 'Соціальна і здоров’язбережувальна, громадянська та історична галузі', 'із технологічної освітньої галузі': 'Технологічна освітня галузь', 'з інформатичної освітньої галузі': 'Інформатична освітня галузь', 'з мистецької освітньої галузі': 'Мистецька освітня галузь', 'із фізкультурної освітньої галузі': 'Фізкультурна освітня галузь' };
  const secTitle = s => s.name || FIELD_NOM[s.field] || s.field || 'Блок';

  let S = null;
  const docId = () => `${S.cls}_${S.year}`;
  const stu = uid => (S.doc.students[uid] = S.doc.students[uid] || {});
  const canSec = i => { const s = S.doc.sections[i]; return S.role.homeroom || !!(s && s.kind === 'res' && s.course && S.role.courses.has(s.course)); };
  const defDecision = () => `Переведено до ${S.cls + 1} класу`;

  /* курс порталу для розділу (щоб учитель цього предмета міг його заповнювати) */
  function matchCourse(cls, sec) {
    const k = ctx.classes().find(x => x.cls === cls); if (!k || sec.kind !== 'res') return '';
    const n = norm(sec.name + ' ' + sec.field), subs = k.subjects.filter(s => s.id);
    const alias = [[/іноземна мова/, /англ|німец|іноземн/], [/інформатичн/, /інформатик/], [/математичн/, /математик/], [/природнич|соціальн/, /досліджую світ/], [/мистецьк/, /мистецтв|музи|образотв/], [/фізкультурн/, /фізичн/], [/технологічн/, /технолог|дизайн/], [/мова навчання/, /українськ.*мов|читанн|буквар|навчання грамот/]];
    for (const [a, b] of alias) if (a.test(n)) { const s = subs.find(x => b.test(norm(x.name))); if (s) return s.id; }
    return '';
  }

  async function load(cls, year) {
    S = { cls, year, tab: (S && S.cls === cls && S.tab) || 'eval', role: ctx.role(cls), sel: null, per: (S && S.per) || (new Date().getMonth() >= 7 ? 's1' : 's2') };
    const [doc, students] = await Promise.all([Store.getCert(docId()).catch(() => null), Store.listStudents()]);
    S.students = students.filter(s => s.cls === cls).sort((a, b) => a.name.localeCompare(b.name, 'uk'));
    const d = doc || {};
    if (!d.sections || !d.sections.length || d.form !== 'mon1985') { d.sections = formOf(cls).map(s => Object.assign(s, { course: matchCourse(cls, s) })); d.form = 'mon1985'; }
    d.students = d.students || {};
    S.doc = d;
    try { S.school = (await Store.getSchool()) || {}; } catch (e) { S.school = {}; }
  }
  const eff = k => {
    const d = S.doc, sc = S.school || {};
    if (d[k]) return d[k];
    if (k === 'school') return sc.name || DEFAULT_SCHOOL; /* назва закладу за замовчуванням, поки адміністратор не задасть свою */
    if (k === 'director') return sc.director ? shortName(sc.director) : '';
    if (k === 'teacher') { const h = (sc.homerooms || {})[S.cls]; return h ? shortName(h) : ''; }
    return '';
  };

  /* ---------- збереження: глибоке злиття, як у 5–9 ---------- */
  let saveTimer = null, pending = {};
  function deepSet(obj, path, val) { const ks = path.split('.'); let o = obj; ks.slice(0, -1).forEach(k => { o = o[k] = (o[k] && typeof o[k] === 'object') ? o[k] : {}; }); o[ks[ks.length - 1]] = val; }
  function patch(path, val) {
    deepSet(S.doc, path, val); deepSet(pending, path, val);
    clearTimeout(saveTimer); saveTimer = setTimeout(flush, 700);
    const st = document.getElementById('cfSave'); if (st) { st.textContent = '● Збереження…'; st.className = 'cf-save busy'; }
  }
  async function flush() {
    clearTimeout(saveTimer); const p = pending; pending = {};
    if (!S || !Object.keys(p).length) return;
    p.cls = S.cls; p.year = S.year;
    const st = document.getElementById('cfSave');
    try { await Store.saveCert(docId(), p); if (st) { st.textContent = '✓ Збережено'; st.className = 'cf-save ok'; } }
    catch (e) { if (st) { st.textContent = '⚠ Не збережено'; st.className = 'cf-save err'; } toast('Не збережено: ' + e.message); Object.assign(pending, p); }
  }
  /* позначки: m.{розділ}.{пункт} = true (діяльність) або {s1,s2,y} = 'V' | 'В'/'Д'/'С'/'П' (результати) */
  const val = (uid, si, ii, p) => { const v = ((stu(uid).m || {})[si] || {})[ii]; return p ? (v && typeof v === 'object' ? v[p] || '' : '') : v === true; };
  const counts = uid => { let n = 0, t = 0; S.doc.sections.forEach((s, si) => s.items.forEach((_, ii) => { t++; if (s.kind === 'act' ? val(uid, si, ii) : val(uid, si, ii, S.per)) n++; })); return [n, t]; };

  /* ---------- екран ---------- */
  async function render(cls, yearArg, _per, classes) {
    const $app = ctx.$app;
    const year = +(yearArg || (S && S.cls === cls && S.year) || curYear());
    $app.innerHTML = `<div class="loader"><span></span></div>`;
    if (!S || S.cls !== cls || S.year !== year) await load(cls, year);
    else { try { S.school = (await Store.getSchool()) || {}; } catch (e) { /* */ } }
    draw0(classes);
  }

  /* Перемальовування без стрибка сторінки: зберігаємо місце прокрутки. */
  function draw(classes) { const y = window.scrollY; draw0(classes); window.scrollTo(0, y); }
  function draw0(classes) {
    const $app = ctx.$app, d = S.doc, n = S.students.length, HR = S.role.homeroom;
    const ready = S.students.filter(s => stu(s.uid).ready).length;
    const tabs = [['eval', '📋 Оцінювання'], ['students', '👥 Учні, рішення, рекомендації'], ['setup', '⚙️ Дані класу і показники'], ['print', '🖨 Друк']].filter(([k]) => HR || k === 'eval');
    if (!tabs.some(([k]) => k === S.tab)) S.tab = 'eval';
    const mine = d.sections.map((s, i) => i).filter(canSec).map(i => secTitle(d.sections[i]));
    $app.innerHTML = `
      <div class="page-head"><div><h1>🎓 Свідоцтва досягнень</h1><p class="muted">Примірний зразок № ${S.cls <= 2 ? '1 (1–2 класи)' : '2 (3–4 класи)'} · Методичні рекомендації щодо оцінювання учнів 1–4 класів (наказ МОН № 813 у редакції наказу від 30.11.2026 № 1985)</p></div></div>
      <div class="toolbar cf-bar">
        <select class="input" id="cfCls">${classes.map(k => `<option value="${k.cls}" ${k.cls === S.cls ? 'selected' : ''}>${k.cls} клас</option>`).join('')}</select>
        <select class="input" id="cfYear">${[curYear() - 1, curYear(), curYear() + 1].map(y => `<option value="${y}" ${y === S.year ? 'selected' : ''}>${y}/${y + 1} н. р.</option>`).join('')}</select>
        <span class="cf-stat">Учнів: <b>${n}</b> · готово: <b>${ready}</b></span>
        <span class="cf-save ok" id="cfSave">✓ Збережено</span>
      </div>
      ${HR ? '' : `<div class="card pad cf-role">👩‍🏫 Ви — <b>вчитель-предметник</b> у ${S.cls} класі: заповнюєте ${mine.length ? 'показники <b>' + mine.map(esc).join(', ') + '</b>' : '— але жоден блок не прив’язано до ваших курсів'}. Решту свідоцтва заповнює та друкує <b>класний керівник</b>.</div>`}
      <div class="fchips cf-tabs">${tabs.map(([k, t]) => `<button class="fchip ${S.tab === k ? 'on' : ''}" data-tab="${k}">${t}</button>`).join('')}</div>
      <div id="cfBody"></div>`;
    const go = (c, y) => { flush(); location.hash = `#/teacher/certs/${c}/${y}`; };
    $app.querySelector('#cfCls').onchange = e => go(e.target.value, S.year);
    $app.querySelector('#cfYear').onchange = e => go(S.cls, e.target.value);
    $app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; draw(classes); });
    const body = $app.querySelector('#cfBody');
    if (!n && S.tab !== 'setup') { body.innerHTML = `<div class="card empty"><span class="e">👥</span>У ${S.cls} класі ще немає учнів на порталі. Додайте їх у розділі «Учні».</div>`; return; }
    ({ eval: tabEval, students: tabStudents, setup: tabSetup, print: tabPrint })[S.tab](body, classes);
  }

  /* ---- «Оцінювання»: учень зліва, свідоцтво справа ---- */
  function tabEval(body, classes) {
    const d = S.doc, V = isV(), P = S.per;
    const sel = S.sel && S.students.some(s => s.uid === S.sel) ? S.sel : S.students[0].uid; S.sel = sel;
    const secs = d.sections.map((s, i) => ({ s, i })).filter(o => canSec(o.i));
    const cell = (si, ii, p) => {
      const v = val(sel, si, ii, p);
      return V ? `<td class="c"><label class="cf-v ${p === P ? 'cur' : ''}"><input type="checkbox" data-s="${si}" data-i="${ii}" data-p="${p}" ${v ? 'checked' : ''}><span>V</span></label></td>`
        : `<td class="c"><select class="cf-lv ${p === P ? 'cur' : ''} ${v ? 'lv-' + v : ''}" data-s="${si}" data-i="${ii}" data-p="${p}"><option value=""></option>${LEVELS.map(l => `<option value="${l}" ${v === l ? 'selected' : ''}>${l}</option>`).join('')}</select></td>`;
    };
    body.innerHTML = `
      <div class="card pad cf-help">${V ? 'У 1–2 класах оцінювання лише <b>вербальне</b>: <b>V</b> — очікуваний результат сформовано, без позначки — ще формується.' : 'У 3–4 класах результати навчання за семестр і рік позначають <b>рівнем</b>: В — високий, Д — достатній, С — середній, П — початковий.'} Характеристику навчальної діяльності позначають лише <b>V</b> (сформовано) або залишають без позначки. Річну оцінку визначають на основі семестрових <b>з урахуванням динаміки</b> — це рішення вчителя, а не середнє арифметичне.</div>
      <div class="cf-row"><div class="fchips"><span class="muted" style="align-self:center">Швидке заповнення для колонки:</span>${PERIODS.map(([k, t]) => `<button class="fchip ${P === k ? 'on' : ''}" data-per="${k}">${t}</button>`).join('')}</div>
        <button class="btn light sm" id="cfY">🧮 Річна = ІІ семестр (лише порожні)</button></div>
      <div class="cf-two">
        <div class="card cf-slist">${S.students.map(s => { const [a, t] = counts(s.uid); return `<button class="cf-sbtn ${s.uid === sel ? 'on' : ''}" data-su="${s.uid}">${esc(stu(s.uid).name || s.name)}<small>${a ? `${a}/${t}` : ''}${stu(s.uid).ready ? ' ✓' : ''}</small></button>`; }).join('')}</div>
        <div>
          <div class="cf-evnav"><button class="btn light sm" data-mv="-1">← Попередній</button><b>${esc(stu(sel).name || S.students.find(s => s.uid === sel).name)}</b><button class="btn light sm" data-mv="1">Наступний →</button></div>
          ${secs.map(({ s, i }) => `<div class="card pad cf-sec">
            <div class="cf-sech">${s.field ? `<div class="cf-field">${esc(s.field)}</div>` : ''}<h3 class="rs-h">${esc(s.name || secTitle(s))}</h3>
              <div class="cf-gbar"><span class="muted">${s.kind === 'act' ? 'Усім показникам:' : `Усім показникам (${PERIODS.find(x => x[0] === P)[1]}):`}</span>
              ${s.kind === 'act' || V ? `<button class="btn light sm" data-all="${i}" data-v="1">V</button>` : LEVELS.map(l => `<button class="btn light sm" data-all="${i}" data-v="${l}" title="${LEVEL_NAME[l]}">${l}</button>`).join('')}
              <button class="btn light sm" data-all="${i}" data-v="" title="Зняти позначки">✕</button></div></div>
            <div class="table-wrap"><table class="tbl cf-gtab cf-14"><thead><tr><th>Показник</th>${s.kind === 'act' ? '<th class="c">Сформовано (V)</th>' : PERIODS.map(([k, t]) => `<th class="c ${k === P ? 'cur' : ''}">${t}</th>`).join('')}</tr></thead><tbody>
            ${s.items.map((it, ii) => `<tr><td>${esc(it.text)}</td>${s.kind === 'act' ? `<td class="c"><label class="cf-v"><input type="checkbox" data-s="${i}" data-i="${ii}" ${val(sel, i, ii) ? 'checked' : ''}><span>V</span></label></td>` : PERIODS.map(([p]) => cell(i, ii, p)).join('')}</tr>`).join('')}
            </tbody></table></div></div>`).join('') || '<div class="card empty">Немає блоків, які ви можете заповнювати.</div>'}
        </div></div>`;
    body.querySelectorAll('[data-per]').forEach(b => b.onclick = () => { S.per = b.dataset.per; draw(classes); });
    body.querySelectorAll('[data-su]').forEach(b => b.onclick = () => { S.sel = b.dataset.su; draw(classes); });
    body.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { const k = S.students.findIndex(s => s.uid === sel) + +b.dataset.mv; if (S.students[k]) { S.sel = S.students[k].uid; draw(classes); } });
    body.querySelectorAll('input[data-s]').forEach(c => c.onchange = () => {
      const p = c.dataset.p; patch(`students.${sel}.m.${c.dataset.s}.${c.dataset.i}${p ? '.' + p : ''}`, p ? (c.checked ? 'V' : '') : c.checked);
    });
    body.querySelectorAll('select[data-s]').forEach(c => c.onchange = () => { c.className = `cf-lv ${c.dataset.p === P ? 'cur' : ''} ${c.value ? 'lv-' + c.value : ''}`; patch(`students.${sel}.m.${c.dataset.s}.${c.dataset.i}.${c.dataset.p}`, c.value); });
    body.querySelectorAll('[data-all]').forEach(b => b.onclick = () => {
      const i = +b.dataset.all, v = b.dataset.v, s = d.sections[i];
      s.items.forEach((_, ii) => s.kind === 'act' ? patch(`students.${sel}.m.${i}.${ii}`, !!v) : patch(`students.${sel}.m.${i}.${ii}.${P}`, v === '1' ? 'V' : v));
      draw(classes);
    });
    body.querySelector('#cfY').onclick = () => {
      let n = 0;
      S.students.forEach(st => d.sections.forEach((s, si) => { if (s.kind !== 'res' || !canSec(si)) return; s.items.forEach((_, ii) => { const b2 = val(st.uid, si, ii, 's2'); if (b2 && !val(st.uid, si, ii, 'y')) { patch(`students.${st.uid}.m.${si}.${ii}.y`, b2); n++; } }); }));
      toast(n ? `Заповнено річних: ${n}. Перегляньте їх з урахуванням динаміки.` : 'Нічого заповнювати: немає оцінок за ІІ семестр або річні вже стоять'); draw(classes);
    };
  }

  /* ---- «Учні, рішення, рекомендації» (класний керівник) ---- */
  function tabStudents(body, classes) {
    body.innerHTML = `
      <div class="card pad cf-help">У свідоцтві пишуться <b>прізвище та ім’я</b> учня. «Рекомендації вчителя» окреслюють орієнтири індивідуальної траєкторії навчання. «Побажання батьків» і підписи заповнюються від руки. Позначте <b>«Готово»</b>, коли свідоцтво перевірено.</div>
      <div class="card table-wrap"><table class="tbl cf-st"><thead><tr><th>#</th><th>Прізвище та ім’я</th><th>Рішення педради про переведення</th><th>Рекомендації вчителя</th><th class="c">Готово</th></tr></thead><tbody>
      ${S.students.map((s, k) => { const x = stu(s.uid);
        return `<tr data-u="${s.uid}"><td>${k + 1}</td><td><input class="input cf-fio" data-f="name" value="${esc(x.name || s.name)}" maxlength="80"></td>
        <td><input class="input cf-dec14" data-f="decision" value="${esc(x.decision != null ? x.decision : defDecision())}" maxlength="160"></td>
        <td><textarea class="input cf-rec" data-f="rec" rows="2" maxlength="700" placeholder="орієнтири індивідуальної траєкторії навчання…">${esc(x.rec || '')}</textarea></td>
        <td class="c"><input type="checkbox" data-f="ready" ${x.ready ? 'checked' : ''}></td></tr>`; }).join('')}
      </tbody></table></div>
      <p class="muted cf-note">Рішення педради можна залишити порожнім до засідання — тоді в бланку буде рядок для заповнення від руки. Наприклад: «Переведено до ${S.cls + 1} класу (протокол від 30.05.2027 № 8)».</p>`;
    const fit = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
    body.querySelectorAll('.cf-rec').forEach(t => { fit(t); t.oninput = () => fit(t); });
    body.querySelectorAll('tr[data-u] [data-f]').forEach(el => el.onchange = () => {
      const uid = el.closest('tr').dataset.u, f = el.dataset.f, v = el.type === 'checkbox' ? el.checked : el.value.trim();
      patch(`students.${uid}.${f}`, v); if (f === 'ready') draw(classes);
    });
  }

  /* ---- «Дані класу і показники» ---- */
  function tabSetup(body, classes) {
    const d = S.doc, k = ctx.classes().find(x => x.cls === S.cls), subs = k ? k.subjects.filter(s => s.id) : [];
    body.innerHTML = `
      <div class="card pad"><h3 class="rs-h" style="margin-top:0">Шапка і підписи</h3>
        <div class="cf-form">
          <div class="field"><label>Назва закладу загальної середньої освіти <small>· спільна для всіх класів</small></label><input class="input" data-h="school" value="${esc(eff('school'))}" maxlength="200"></div>
          <div class="field"><label>Учитель (Власне ім’я ПРІЗВИЩЕ) <small>· з позначки класного керівника</small></label><input class="input" data-h="teacher" value="${esc(eff('teacher'))}" maxlength="80" placeholder="не призначено — позначка на сторінці «Вчителі»"></div>
          <div class="field"><label>Керівник закладу освіти <small>· друкується, лише якщо увімкнено на вкладці «Друк»</small></label><input class="input" data-h="director" value="${esc(eff('director'))}" maxlength="80"></div>
        </div>
        <p class="muted cf-note">Змінене тут значення діє лише для цього класу; очистіть поле, щоб повернути автоматичне.</p></div>
      <div class="card pad"><h3 class="rs-h" style="margin-top:0">Блоки і показники свідоцтва</h3>
        <p class="muted" style="margin-top:0">Показники взято з примірного зразка № ${S.cls <= 2 ? 1 : 2}. За Методичними рекомендаціями зразок <b>можна доповнювати</b> з урахуванням освітньої програми закладу. Вилучіть блок «…мова вивчення», якщо в закладі немає навчання мовою меншини. «Курс порталу» дає змогу вчителю цього предмета заповнювати блок.</p>
        ${d.sections.map((s, i) => `<div class="cf-secedit" data-i="${i}">
          <div class="cf-secrow"><b>${i + 1}.</b><input class="input" data-p="name" value="${esc(s.name)}" maxlength="160" placeholder="${esc(secTitle(s))}">
            ${s.kind === 'res' ? `<select class="input" data-p="course"><option value="">— курс порталу —</option>${subs.map(x => `<option value="${x.id}" ${s.course === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : '<span class="muted">заповнює класний керівник</span>'}
            <button class="icon-btn" data-mv="-1" title="Вище">↑</button><button class="icon-btn" data-mv="1" title="Нижче">↓</button><button class="icon-btn" data-del title="Вилучити блок">✕</button></div>
          ${s.field ? `<div class="muted cf-note">${esc(s.field)}</div>` : ''}
          <details><summary>Показники (${s.items.length})</summary>
            <textarea class="input cf-items" data-p="items" rows="${Math.min(12, s.items.length + 1)}">${esc(s.items.map(it => it.text).join('\n'))}</textarea>
            <p class="muted cf-note">Один показник — один рядок.</p></details></div>`).join('')}
        <div class="m-actions" style="justify-content:flex-start"><button class="btn light sm" id="cfAddSec">＋ Додати блок (курс за вибором тощо)</button><button class="btn light sm" id="cfReset">↺ Повернути примірний зразок МОН</button></div>
        <p class="muted cf-note">⚠ Позначки прив’язані до номера блоку і показника — змінюйте перелік <b>до</b> заповнення.</p></div>`;
    body.querySelectorAll('[data-h]').forEach(el => el.onchange = async () => {
      const k2 = el.dataset.h, v = el.value.trim();
      if (S.role.admin && k2 === 'school') { try { await Store.saveSchool({ name: v }); S.school.name = v; patch('school', ''); toast('Збережено для всіх класів'); } catch (e) { toast('Не збережено: ' + e.message); } return; }
      patch(k2, v === eff(k2) && !S.doc[k2] ? '' : v); if (!v) draw(classes);
    });
    const save = () => patch('sections', d.sections);
    body.querySelectorAll('.cf-secedit').forEach(box => {
      const i = +box.dataset.i;
      box.querySelectorAll('[data-p]').forEach(el => el.onchange = () => {
        const p = el.dataset.p;
        if (p === 'items') d.sections[i].items = el.value.split('\n').map(l => l.trim()).filter(Boolean).map(t => ({ text: t }));
        else d.sections[i][p] = el.value.trim();
        save(); if (p === 'items') draw(classes);
      });
      box.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { const j = i + +b.dataset.mv; if (j < 0 || j >= d.sections.length) return; [d.sections[i], d.sections[j]] = [d.sections[j], d.sections[i]]; save(); draw(classes); });
      box.querySelector('[data-del]').onclick = () => { if (!confirm(`Вилучити блок «${secTitle(d.sections[i])}»?`)) return; d.sections.splice(i, 1); save(); draw(classes); };
    });
    body.querySelector('#cfAddSec').onclick = () => { d.sections.push(R('', 'Новий блок', ['показник'])); save(); draw(classes); };
    body.querySelector('#cfReset').onclick = () => { if (!confirm('Повернути показники з примірного зразка МОН? Уже зроблені позначки можуть опинитися не в тих рядках.')) return; d.sections = formOf(S.cls).map(s => Object.assign(s, { course: matchCourse(S.cls, s) })); save(); draw(classes); };
  }

  /* ---- «Друк» ---- */
  function tabPrint(body, classes) {
    const all = S.students, ready = all.filter(s => stu(s.uid).ready);
    /* шапку бланка видно й можна виправити просто тут */
    const HEAD = [['school', 'Повне найменування закладу освіти']];
    const headCard = `<div class="card pad cf-headchk ${HEAD.some(([k]) => !eff(k)) ? 'warn' : ''}"><h3 class="rs-h" style="margin-top:0">${HEAD.some(([k]) => !eff(k)) ? '⚠ Заповніть шапку бланка' : 'Шапка бланка'}</h3>
      <div class="cf-form">${HEAD.map(([k, t]) => `<div class="field"><label>${t}${S.role.admin ? ' <small>· спільне для всіх класів</small>' : ''}</label><input class="input" data-hp="${k}" value="${esc(eff(k))}" maxlength="200" placeholder="${k === 'founder' ? 'наприклад: … селищна рада; с. Андріївка' : ''}"></div>`).join('')}</div></div>`;
    body.innerHTML = headCard + `
      <div class="card pad"><h3 class="rs-h" style="margin-top:0">Що друкувати</h3>
        <div class="cf-popt">
          <label><input type="radio" name="who" value="ready" ${ready.length ? 'checked' : ''}> Лише готові (${ready.length})</label>
          <label><input type="radio" name="who" value="all" ${ready.length ? '' : 'checked'}> Усіх учнів (${all.length})</label>
          <label><input type="radio" name="who" value="one"> Одного учня: <select class="input" id="cfOne">${all.map(s => `<option value="${s.uid}">${esc(stu(s.uid).name || s.name)}</option>`).join('')}</select></label>
        </div>
        <h3 class="rs-h">Формат і вміст</h3>
        <div class="cf-popt">
          <label><input type="radio" name="fmt" value="booklet" checked> <b>Буклет A5</b> — аркуші A4 з двох боків, складаються навпіл і вкладаються один в один</label>
          <label><input type="radio" name="fmt" value="a4"> <b>A4 по сторінці</b> (книжкова)</label>
          <label><input type="checkbox" id="cfDir"> Додати рядок підпису <b>керівника закладу освіти</b> (за рекомендаціями свідоцтво «можуть підписувати» учитель, батьки, керівник закладу)</label>
        </div></div>
      <div class="card pad cf-print">
        <div><h3 class="rs-h" style="margin-top:0">Друк буклета з двох боків</h3>
          <ol class="cf-steps"><li><b>Прохід 1:</b> лицьові сторони.</li><li>Покладіть стос назад у лоток <b>чистою стороною</b> (перевірте на одному аркуші).</li><li><b>Прохід 2:</b> зворотні сторони.</li></ol>
          <div class="cf-pbtns"><button class="btn brand" data-pr="front">🖨 Прохід 1 — лицьові</button><button class="btn brand" data-pr="back">🖨 Прохід 2 — зворотні</button></div>
          <p class="muted">Автоматичний двосторонній друк: <button class="btn light sm" data-pr="duplex">🖨 Усе разом</button> — увімкніть «Двосторонній друк, переворот по короткому краю».</p>
          <p class="muted">PDF: у вікні друку оберіть «Зберегти як PDF», масштаб 100 %, поля — «Немає». Оригінал отримують батьки, засвідчена копія — в особову справу учня.</p></div>
        <div class="cf-prev" id="cfPrev"></div></div>`;
    const who = () => { const w = body.querySelector('[name=who]:checked').value; return w === 'ready' ? ready : w === 'all' ? all : all.filter(s => s.uid === body.querySelector('#cfOne').value); };
    const fmt = () => body.querySelector('[name=fmt]:checked').value;
    const opt = () => ({ dir: body.querySelector('#cfDir').checked });
    const prev = async () => {
      const s = who()[0] || all[0], box = body.querySelector('#cfPrev');
      box.innerHTML = `<div class="cf-mini"><iframe title="Попередній перегляд свідоцтва"></iframe></div><p class="muted c">Попередній перегляд: ${esc(stu(s.uid).name || s.name)} · сторінки в порядку читання</p>`;
      const html = await build([s], 'a4list', opt());
      box.querySelector('iframe').srcdoc = html.replace('<body>', '<body style="background:#E5E7EB;padding:4mm;display:grid;gap:4mm;justify-content:center">').replace('.sheet{', '.sheet{box-shadow:0 2px 10px rgba(0,0,0,.2);background:#fff;');
    };
    body.querySelectorAll('[data-hp]').forEach(el => el.onchange = async () => {
      const k = el.dataset.hp, v = el.value.trim();
      if (S.role.admin) { try { await Store.saveSchool({ [k === 'school' ? 'name' : k]: v }); S.school[k === 'school' ? 'name' : k] = v; patch(k, ''); toast('Збережено для всіх класів'); } catch (e) { toast('Не збережено: ' + e.message); return; } }
      else patch(k, v);
      tabPrint(body, classes);
    });
    body.querySelectorAll('[name=who],[name=fmt],#cfOne,#cfDir').forEach(el => el.onchange = prev);
    body.querySelectorAll('[data-pr]').forEach(b => b.onclick = async () => {
      await flush(); const list = who(); if (!list.length) { toast('Немає учнів для друку'); return; }
      b.disabled = true; try { printHtml(await build(list, fmt() === 'a4' ? 'a4' : b.dataset.pr, opt()), 900); } finally { b.disabled = false; }
    });
    prev();
  }

  /* ---------- верстка: блоки розкладаються на сторінки A5 за фактичною висотою ---------- */
  function deco(seed) {
    const sym = ['%', '+', '×', '÷', '=', '○'];
    let out = '';
    for (let k = 0; k < 6; k++) { const x = (seed * 37 + k * 53) % 135 + 4, y = (seed * 29 + k * 71) % 195 + 6; out += `<text x="${x}" y="${y}" class="ds">${sym[(seed + k) % sym.length]}</text>`; }
    const o = seed % 2;
    return `<svg class="deco" viewBox="0 0 148 210" preserveAspectRatio="none">
      <ellipse cx="${o ? 128 : 22}" cy="${o ? 40 : 170}" rx="52" ry="34" transform="rotate(${o ? -25 : 30} ${o ? 128 : 22} ${o ? 40 : 170})" class="dl"/>
      <path d="M${o ? '10,200 L60,130 L120,170 L80,208' : '140,10 L90,70 L30,40 L70,4'}" class="dy"/>
      <ellipse cx="${o ? 40 : 110}" cy="${o ? 175 : 30}" rx="30" ry="44" transform="rotate(20 ${o ? 40 : 110} ${o ? 175 : 30})" class="dy"/>${out}</svg>`;
  }
  const line = (v, w) => v ? `<span class="v">${esc(v)}</span>` : `<span class="blank" style="width:${w || 40}mm"></span>`;
  const thead = key => key === 'act'
    ? `<tr><th class="tx">Характеристика навчальної діяльності</th><th class="lv1">Сформовано (V) / формується*</th></tr>`
    : `<tr><th class="tx" rowspan="2">Характеристика результатів навчання</th>${PERIODS.map(([, t]) => `<th class="lv">${t}${isV() ? '*' : ''}</th>`).join('')}</tr><tr><th colspan="3" class="sub">${isV() ? 'Сформовано (V) / формується*' : 'Рівень результату навчання* П / С / Д / В'}</th></tr>`;

  function blocks(s, opt) {
    const d = S.doc, x = stu(s.uid), name = x.name || s.name;
    const out = [{ t: 'box', h: `<div class="cov">
        <div class="org"><div class="ln">${line(eff('school'), 110)}</div><div class="cap">(назва закладу загальної середньої освіти)</div></div>
        <h1>СВІДОЦТВО ДОСЯГНЕНЬ</h1>
        <div class="who">учня / учениці <span class="ln in">${line(S.cls + '', 10)}</span> класу</div>
        <div class="ln big">${line(name, 110)}</div><div class="cap">(прізвище та ім’я учня / учениці)</div>
        <div class="yr"><span class="ln in">${line(`${S.year}/${S.year + 1}`, 26)}</span> навчальний рік</div></div>` }];
    let field = null;
    d.sections.forEach((sec, si) => {
      const key = sec.kind === 'act' ? 'act' : 'res';
      if (sec.kind === 'res' && sec.field && sec.field !== field) { out.push({ t: 'row', key, keep: true, h: `<tr class="fld"><td colspan="4">${esc(sec.field)}</td></tr>` }); }
      field = sec.kind === 'res' ? sec.field : null;
      if (sec.kind === 'res' && sec.name) out.push({ t: 'row', key, keep: true, h: `<tr class="grp"><td colspan="4">${esc(sec.name)}</td></tr>` });
      sec.items.forEach((it, ii) => {
        const cells = sec.kind === 'act' ? `<td class="mk">${val(s.uid, si, ii) ? 'V' : ''}</td>` : PERIODS.map(([p]) => `<td class="mk">${esc(val(s.uid, si, ii, p))}</td>`).join('');
        out.push({ t: 'row', key, h: `<tr><td class="tx">${esc(it.text)}</td>${cells}</tr>` });
      });
      const next = d.sections[si + 1];
      if (sec.kind === 'act' && (!next || next.kind !== 'act')) out.push({ t: 'box', h: `<div class="fn">${esc(ACT_FOOT)}</div>` });
      if (sec.kind === 'res' && (!next || next.kind !== 'res')) out.push({ t: 'box', h: `<div class="fn">${esc(FOOT())}</div>` });
    });
    const dec = x.decision != null ? x.decision : defDecision();
    out.push({ t: 'box', h: `<div class="fin">
      <div class="fl"><b>Рішення педагогічної ради про переведення до наступного класу</b></div>${dec ? `<div class="rec">${esc(dec)}</div>` : '<div class="rl"></div>'}
      <div class="fl"><b>Рекомендації вчителя</b></div>${x.rec ? `<div class="rec">${esc(x.rec)}</div>` : '<div class="rl"></div><div class="rl"></div><div class="rl"></div>'}
      <div class="sg"><span>Учитель</span><span class="blank" style="width:26mm"></span><span class="nm">${eff('teacher') ? esc(eff('teacher')) : '<span class="blank" style="width:40mm"></span>'}</span></div>
      <div class="cap2"><span>(підпис)</span><span>(Власне ім’я ПРІЗВИЩЕ)</span></div>
      <div class="fl"><b>Побажання батьків / осіб, що їх замінюють</b></div><div class="rl"></div><div class="rl"></div><div class="rl"></div>
      <div class="sg"><span>Батьки / особи, що їх замінюють</span><span class="blank" style="width:26mm"></span><span class="nm"><span class="blank" style="width:40mm"></span></span></div>
      <div class="cap2"><span>(підпис)</span><span>(Власне ім’я ПРІЗВИЩЕ)</span></div>
      ${opt && opt.dir ? `<div class="sg"><span>Керівник закладу освіти</span><span class="blank" style="width:26mm"></span><span class="nm">${eff('director') ? esc(eff('director')) : '<span class="blank" style="width:40mm"></span>'}</span></div><div class="cap2"><span>(підпис)</span><span>(Власне ім’я ПРІЗВИЩЕ)</span></div>` : ''}
      </div>` });
    return out;
  }

  /* розкладання у прихованому iframe з тими самими стилями й шрифтами, що й друк */
  async function paginate(list, opt) {
    const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;left:-3000px;top:0;width:700px;height:1000px;border:0;visibility:hidden';
    document.body.appendChild(fr);
    const doc = fr.contentWindow.document; doc.open(); doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8">${FONTS}<style>${CSS14}</style></head><body></body></html>`); doc.close();
    try { await new Promise(r => setTimeout(r, 60)); if (doc.fonts && doc.fonts.ready) await Promise.race([doc.fonts.ready, new Promise(r => setTimeout(r, 2500))]); } catch (e) { /* */ }
    const result = list.map(s => {
      const bl = blocks(s, opt), pages = [];
      let flow, tbl, curKey;
      const newPage = () => { const pg = doc.createElement('div'); pg.className = 'pg'; pg.innerHTML = '<div class="flow"></div>'; doc.body.appendChild(pg); flow = pg.firstChild; tbl = null; curKey = null; pages.push(pg); };
      const over = () => flow.scrollHeight > flow.clientHeight + 1;
      const ensureTable = key => { if (tbl && curKey === key) return; tbl = doc.createElement('table'); tbl.className = 't ' + key; tbl.innerHTML = `<thead>${thead(key)}</thead><tbody></tbody>`; flow.appendChild(tbl); curKey = key; };
      newPage();
      for (let k = 0; k < bl.length; k++) {
        const b = bl[k];
        if (b.t === 'box') {
          const el = doc.createElement('div'); el.innerHTML = b.h; const node = el.firstElementChild;
          flow.appendChild(node); tbl = null; curKey = null;
          if (over()) { node.remove(); newPage(); flow.appendChild(node); }
          continue;
        }
        /* рядок таблиці; заголовки галузі/предмета не лишаються самотніми внизу сторінки */
        let take = 1; while (bl[k + take - 1].keep && bl[k + take] && bl[k + take].t === 'row') take++;
        const put = () => { ensureTable(b.key); const tb = tbl.tBodies[0]; for (let j = 0; j < take; j++) tb.insertAdjacentHTML('beforeend', bl[k + j].h); };
        put();
        if (over()) {
          const tb = tbl.tBodies[0]; for (let j = 0; j < take; j++) tb.lastElementChild.remove();
          if (!tb.rows.length) tbl.remove();
          newPage(); put();
        }
        k += take - 1;
      }
      return pages.map(p => p.innerHTML);
    });
    fr.remove();
    return result;
  }

  /* буклет з N сторінок (N кратне 4): аркуш i — лицьова [N−2i | 2i+1], зворотна [2i+2 | N−2i−1] */
  async function build(list, mode, opt) {
    const paged = await paginate(list, opt);
    let sheets = '';
    paged.forEach(pp => {
      const pages = pp.map((h, i) => `<div class="pg">${deco(i + 1)}${h}</div>`);
      if (mode === 'a4' || mode === 'a4list') { sheets += pages.map(p => `<div class="sheet a4">${p}</div>`).join(''); return; }
      const blank = i => `<div class="pg">${deco(i)}<div class="flow"><div class="notes"><b>Для нотаток</b>${'<div class="rl"></div>'.repeat(24)}</div></div></div>`;
      while (pages.length % 4) pages.push(blank(pages.length + 1));
      const N = pages.length;
      for (let i = 0; i < N / 4; i++) {
        if (mode !== 'back') sheets += `<div class="sheet">${pages[N - 2 * i - 1]}${pages[2 * i]}</div>`;
        if (mode !== 'front') sheets += `<div class="sheet">${pages[2 * i + 1]}${pages[N - 2 * i - 2]}</div>`;
      }
    });
    const a4 = mode === 'a4' || mode === 'a4list';
    return `<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8"><title>Свідоцтва досягнень · ${S.cls} клас · ${S.year}/${S.year + 1}</title>${FONTS}
      <style>${CSS14}@page { size: ${a4 ? 'A4 portrait' : 'A4 landscape'}; margin: 0; }</style></head><body>${sheets}</body></html>`;
  }

  return { render, flush };
};

const FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=Unbounded:wght@600;700;800&display=swap" rel="stylesheet">';
const CSS14 = `
*{box-sizing:border-box} html,body{margin:0;padding:0}
body{font-family:Manrope,Arial,sans-serif;color:#1F2937;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.sheet{width:297mm;height:210mm;display:flex;page-break-after:always;break-after:page;overflow:hidden}
.sheet.a4{width:210mm;height:297mm;display:block}
.sheet.a4 .pg{zoom:1.414}
.pg{width:148.5mm;height:210mm;position:relative;overflow:hidden;font-size:7.2pt;line-height:1.22}
.flow{position:absolute;left:8mm;right:8mm;top:8mm;bottom:8mm;overflow:hidden;z-index:1}
.deco{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}
.deco .dl{fill:none;stroke:#C9CFEA;stroke-width:.35}.deco .dy{fill:none;stroke:#F6C343;stroke-width:.35}
.deco .ds{font-size:4.2px;fill:#B9C0E4;font-family:Arial}
.cov{margin-bottom:4mm;text-align:center}
.ln{border-bottom:.3mm solid #374151;min-height:5mm;padding:0 1mm;display:flex;align-items:flex-end;justify-content:center}
.ln.in{display:inline-flex;min-width:12mm;min-height:4.4mm;vertical-align:bottom}
.ln.big{min-height:7mm;font-size:11.5pt;font-weight:800}
.ln .v{font-weight:700}
.cap{font-size:6pt;font-style:italic;color:#4B5563;text-align:center;margin:.6mm 0 2mm}
.cov h1{font-family:Unbounded,Manrope,Arial,sans-serif;font-weight:800;color:#2D4FB1;font-size:19pt;line-height:1.05;margin:4mm 0 3mm}
.who,.yr{font-size:8.4pt;margin:1mm 0 2mm}
.blank{display:inline-block;border-bottom:.3mm solid #374151;height:3.4mm;vertical-align:bottom}
.t{width:100%;border-collapse:collapse;background:#fff;margin-bottom:1.4mm}
.t th{background:#F6B60F;color:#1F2937;font-weight:800;font-size:5.8pt;line-height:1.15;padding:1mm .6mm;border:.25mm solid #374151;text-align:center;vertical-align:middle}
.t th.tx{font-size:6.6pt}.t th.lv{width:13mm}.t th.lv1{width:24mm}.t th.sub{font-size:5.4pt;font-weight:700}
.t td{border:.25mm solid #374151;padding:.8mm 1.1mm;height:5.2mm;font-size:6.6pt}
.t td.mk{text-align:center;font-size:8.6pt;font-weight:800;color:#1E3A8A}
.t tr.fld td{background:#FFF7DB;font-weight:800;font-style:italic;text-align:center;font-size:7pt;height:auto;padding:1.1mm 1mm}
.t tr.grp td{font-weight:800;text-align:center;font-size:7pt;height:auto;padding:1.1mm 1mm}
.fn{font-size:5.4pt;font-style:italic;color:#4B5563;margin:0 0 2.5mm}
.fin{font-size:7.2pt}
.fl{margin-top:2.6mm}
.rl{border-bottom:.25mm solid #6B7280;height:5.2mm}
.rec{border-bottom:.25mm solid #6B7280;padding:1mm 0 1.4mm;white-space:pre-wrap;font-size:7pt;line-height:1.45}
.sg{display:flex;align-items:flex-end;gap:3mm;margin-top:4.5mm;white-space:nowrap}
.sg .nm{flex:1;border-bottom:.3mm solid #374151;text-align:center;font-weight:700;min-height:3.6mm}
.sg .nm .blank{border:0}
.cap2{display:flex;justify-content:flex-end;gap:22mm;font-size:5.6pt;font-style:italic;color:#4B5563;padding-right:10mm}
.notes b{font-family:Unbounded,Manrope,Arial,sans-serif;color:#2D4FB1;font-size:9pt}
`;
