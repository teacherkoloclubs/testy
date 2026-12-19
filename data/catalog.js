/* Каталог класів і предметів.
   id предмета = назва файлу курсу в data/courses/<id>.js
   ready:true — курс уже наповнено; інакше учні бачать «Готуємо».
   НОВЕ ВИДАННЯ ПІДРУЧНИКА (див. README):
     course: 'informatics2_2026'               — id нового курсу (файл data/courses/informatics2_2026.js)
     archive: [{ course: 'informatics2', label: 'видання 2024' }] — старі видання; їхні результати
                                                  вчитель і далі бачить у «Результатах». */
window.CATALOG = [
  { cls: 1, color: '#E8505B', subjects: [
    { id: 'ukr1', name: 'Українська мова (навчання грамоти)', icon: '✍️' },
    { id: 'math1', name: 'Математика', icon: '➗' },
    { id: 'world1', name: 'Я досліджую світ', icon: '🔎' }
  ]},
  { cls: 2, color: '#FF7A59', subjects: [
    { id: 'informatics2', name: 'Інформатика', icon: '💻', ready: true }
  ]},
  { cls: 3, color: '#FFB020', subjects: [
    { id: 'informatics3', name: 'Інформатика', icon: '💻', ready: true },
    { id: 'eng3', name: 'Англійська мова', icon: '🇬🇧', ready: true },
    { id: 'art3', name: 'Мистецтво', icon: '🎨', ready: true },
    { id: 'yds3', name: 'Я досліджую світ', icon: '🔎', ready: true },
    { id: 'ukr3', name: 'Українська мова та читання', icon: '📖', ready: true },
    { id: 'math3', name: 'Математика', icon: '➗', ready: true }
  ]},
  { cls: 4, color: '#2BB673', subjects: [
    { id: 'informatics4', name: 'Інформатика', icon: '💻', ready: true }
  ]},
  { cls: 5, color: '#14B8C4', subjects: [
    { id: 'informatics5', name: 'Інформатика', icon: '💻', ready: true },
    { id: 'math5', name: 'Математика', icon: '➗', ready: true },
    { id: 'civic5', name: 'Вступ до історії України та громадянської освіти', icon: '📜', ready: true },
    { id: 'nature5', name: 'Пізнаємо природу', icon: '🌿', ready: true },
    { id: 'eng5', name: 'Англійська мова', icon: '🇬🇧', ready: true }
  ]},
  { cls: 6, color: '#3B82F6', subjects: [
    { id: 'informatics6', name: 'Інформатика', icon: '💻', ready: true },
    { id: 'math6', name: 'Математика', icon: '➗', ready: true },
    { id: 'histint6', name: 'Історія України. Всесвітня історія', icon: '🏛', ready: true },
    { id: 'geo6', name: 'Географія', icon: '🌍', ready: true },
    { id: 'nature6', name: 'Пізнаємо природу', icon: '🌿', ready: true },
    { id: 'eng6', name: 'Англійська мова', icon: '🇬🇧', ready: true },
    { id: 'civic6', name: 'Громадянська освіта', icon: '🤝', ready: true }
  ]},
  { cls: 7, color: '#6366F1', subjects: [
    { id: 'informatics7', name: 'Інформатика', icon: '💻', ready: true },
    { id: 'physics7', name: 'Фізика', icon: '🔭', ready: true },
    { id: 'histua7', name: 'Історія України', icon: '🇺🇦', ready: true },
    { id: 'histw7', name: 'Всесвітня історія', icon: '🏰', ready: true },
    { id: 'geo7', name: 'Географія', icon: '🗺', ready: true },
    { id: 'civic7', name: 'Громадянська освіта', icon: '🤝', ready: true },
    { id: 'chem7', name: 'Хімія', icon: '🧪', ready: true },
    { id: 'bio7', name: 'Біологія', icon: '🌿', ready: true },
    { id: 'eng7', name: 'Англійська мова', icon: '🇬🇧', ready: true }
  ]},
  { cls: 8, color: '#A855F7', subjects: [
    { id: 'informatics8', name: 'Інформатика', icon: '💻', ready: true },
    { id: 'physics8', name: 'Фізика', icon: '🔭', ready: true },
    { id: 'business8', name: 'Підприємництво', icon: '💼', ready: true },
    { id: 'histua8', name: 'Історія України', icon: '🇺🇦', ready: true },
    { id: 'histw8', name: 'Всесвітня історія', icon: '🧭', ready: true },
    { id: 'geo8', name: 'Географія', icon: '🇺🇦', ready: true },
    { id: 'civic8', name: 'Громадянська освіта', icon: '🤝', ready: true },
    { id: 'chem8', name: 'Хімія', icon: '🧪', ready: true },
    { id: 'bio8', name: 'Біологія', icon: '🫀', ready: true },
    { id: 'eng8', name: 'Англійська мова', icon: '🇬🇧', ready: true }
  ]},
  { cls: 9, color: '#EC4899', subjects: [
    { id: 'informatics9', name: 'Інформатика', icon: '💻', ready: true },
    { id: 'physics9', name: 'Фізика', icon: '🔭', ready: true },
    { id: 'business9', name: 'Підприємництво', icon: '💼', ready: true },
    { id: 'histua9', name: 'Історія України', icon: '🇺🇦', ready: true },
    { id: 'histw9', name: 'Всесвітня історія', icon: '🏭', ready: true },
    { id: 'geo9', name: 'Географія', icon: '🌐', ready: true },
    { id: 'civic9', name: 'Громадянська освіта', icon: '🤝', ready: true },
    { id: 'law9', name: 'Правознавство', icon: '⚖️', ready: true },
    { id: 'chem9', name: 'Хімія', icon: '⚗️', ready: true },
    { id: 'bio9', name: 'Біологія', icon: '🧬', ready: true },
    { id: 'eng9', name: 'Англійська мова', icon: '🇬🇧', ready: true }
  ]}
];

/* Курси, для яких уже підготовлено тести й презентації.
   Саме їх учитель може прив’язати до предмета в розділі «Предмети». */
window.AVAILABLE_COURSES = [
  { id: 'informatics2', subject: 'Інформатика', title: 'Інформатика, 2 клас — Морзе, Барна, «Я досліджую світ», ч. 2, 2024', notes: true },
  { id: 'informatics3', subject: 'Інформатика', title: 'Інформатика, 3 клас — Морзе, Барна, «Я досліджую світ», ч. 2, 2025', notes: true },
  { id: 'informatics4', subject: 'Інформатика', title: 'Інформатика, 4 клас — Морзе, Барна, «Інформатика», 2026', notes: true },
  { id: 'informatics5', subject: 'Інформатика', title: 'Інформатика, 5 клас — Морзе, Барна, «Інформатика», 2022', notes: true },
  { id: 'informatics6', subject: 'Інформатика', title: 'Інформатика, 6 клас — Морзе, Барна, «Інформатика», 2023', notes: true },
  { id: 'informatics7', subject: 'Інформатика', title: 'Інформатика, 7 клас — Морзе, Барна, «Інформатика», 2024', notes: true },
  { id: 'informatics8', subject: 'Інформатика', title: 'Інформатика, 8 клас — Морзе, Барна, «Інформатика», 2025', notes: true },
  { id: 'informatics9', subject: 'Інформатика', title: 'Інформатика, 9 клас — Бондаренко, Ластовецький та ін., «Ранок», 2026', notes: true },
  { id: 'physics7', subject: 'Фізика', title: 'Фізика, 7 клас — Бар’яхтар, Довгий та ін., «Ранок», 2024', notes: true },
  { id: 'physics8', subject: 'Фізика', title: 'Фізика, 8 клас — Бар’яхтар, Довгий та ін., «Ранок», 2021', notes: true },
  { id: 'physics9', subject: 'Фізика', title: 'Фізика, 9 клас — Бар’яхтар, Довгий та ін., «Ранок», 2026', notes: true },
  { id: 'math5', subject: 'Математика', title: 'Математика, 5 клас — Мерзляк, Полонський, Якір, «Гімназія», 2022', notes: true },
  { id: 'math6', subject: 'Математика', title: 'Математика, 6 клас — Мерзляк, Полонський, Якір, «Гімназія», 2023 (ч. 1–2)', notes: true },
  { id: 'business8', subject: 'Підприємництво', title: 'Підприємництво і фінансова грамотність, 8 клас — Гільберг, Суховій, «Генеза», 2025', notes: true },
  { id: 'business9', subject: 'Підприємництво', title: 'Підприємництво і фінансова грамотність, 9 клас — Гільберг, Суховій, «Генеза», 2026', notes: true },
  { id: 'histua7', subject: 'Історія України', title: 'Історія України, 7 клас — І. Щупак та ін., УОВЦ «Оріон», 2024', notes: true },
  { id: 'histua8', subject: 'Історія України', title: 'Історія України, 8 клас — І. Щупак та ін., УОВЦ «Оріон», 2025', notes: true },
  { id: 'histua9', subject: 'Історія України', title: 'Історія України, 9 клас — А. Галімов та ін., Видавництво «Ранок», 2026', notes: true },
  { id: 'histint6', subject: 'Історія України. Всесвітня історія', title: 'Історія України. Всесвітня історія, 6 клас — І. Щупак та ін., УОВЦ «Оріон», 2023', notes: true },
  { id: 'histw7', subject: 'Всесвітня історія', title: 'Всесвітня історія, 7 клас — І. Щупак та ін., УОВЦ «Оріон», 2024', notes: true },
  { id: 'histw8', subject: 'Всесвітня історія', title: 'Всесвітня історія, 8 клас — І. Щупак та ін., УОВЦ «Оріон», 2025', notes: true },
  { id: 'histw9', subject: 'Всесвітня історія', title: 'Всесвітня історія, 9 клас — О. Гісем та ін., Видавництво «Ранок», 2026', notes: true },
  { id: 'geo6', subject: 'Географія', title: 'Географія, 6 клас — С. Запотоцький та ін., Астон, 2023', notes: true },
  { id: 'geo7', subject: 'Географія', title: 'Географія, 7 клас — В. Бойко та ін., Перун, 2024', notes: true },
  { id: 'geo8', subject: 'Географія', title: 'Географія, 8 клас — В. Бойко та ін., Перун, 2025', notes: true },
  { id: 'geo9', subject: 'Географія', title: 'Географія, 9 клас — С. Запотоцький та ін., Астон, 2026', notes: true },
  { id: 'civic5', subject: 'Вступ до історії України та громадянської освіти', title: 'Вступ до історії України та громадянської освіти, 5 клас — О. Мокрогуз та ін., ВЦ «Академія», 2023', notes: true },
  { id: 'civic7', subject: 'Громадянська освіта', title: 'Громадянська освіта, 7 клас — О. Охредько та ін., Ранок, 2026', notes: true },
  { id: 'civic8', subject: 'Громадянська освіта', title: 'Громадянська освіта, 8 клас — О. Пометун та ін., Видавничий дім «Освіта», 2025', notes: true },
  { id: 'civic9', subject: 'Громадянська освіта', title: 'Громадянська освіта, 9 клас — О. Охредько та ін., Ранок, 2026', notes: true },
  { id: 'law9', subject: 'Правознавство', title: 'Правознавство, 9 клас — С. Берендєєв та ін., Ранок, 2026', notes: true },
  { id: 'nature5', subject: 'Пізнаємо природу', title: 'Пізнаємо природу, 5 клас — Д. Біда та ін., Генеза, 2023', notes: true },
  { id: 'nature6', subject: 'Пізнаємо природу', title: 'Пізнаємо природу, 6 клас — Т. Гільберг та ін., Генеза, 2023', notes: true },
  { id: 'chem7', subject: 'Хімія', title: 'Хімія, 7 клас — О. Григорович та ін., Вид-во «Ранок», 2024' },
  { id: 'bio7', subject: 'Біологія', title: 'Біологія, 7 клас — П. Балан та ін., Генеза, 2024' },
  { id: 'chem8', subject: 'Хімія', title: 'Хімія, 8 клас — О. Григорович та ін., Вид-во «Ранок», 2025' },
  { id: 'bio8', subject: 'Біологія', title: 'Біологія, 8 клас — П. Балан та ін., Генеза, 2025' },
  { id: 'chem9', subject: 'Хімія', title: 'Хімія, 9 клас — О. Ярошенко та ін., УОВЦ «Оріон», 2026' },
  { id: 'bio9', subject: 'Біологія', title: 'Біологія, 9 клас — Л. Остапченко та ін., Генеза, 2017' },
  { id: 'eng5', subject: 'Англійська мова', title: 'Англійська мова, 5 клас — О. Карпюк та ін., Видавництво Астон, 2022' },
  { id: 'eng6', subject: 'Англійська мова', title: 'Англійська мова, 6 клас — О. Карпюк та ін., Видавництво Астон, 2023' },
  { id: 'eng7', subject: 'Англійська мова', title: 'Англійська мова, 7 клас — О. Карпюк та ін., Видавництво Астон, 2024' },
  { id: 'eng8', subject: 'Англійська мова', title: 'Англійська мова, 8 клас — О. Карпюк та ін., Видавництво Астон, 2025' },
  { id: 'eng9', subject: 'Англійська мова', title: 'Англійська мова, 9 клас — О. Карпюк та ін., Видавництво Астон, 2017' },
  { id: 'civic6', subject: 'Громадянська освіта', title: 'Громадянська освіта, 6 клас — О. Охредько та ін., Ранок, 2026', notes: true },
  { id: 'eng3', subject: 'Англійська мова', title: 'Англійська мова, 3 клас — О. Карпюк та ін., Астон, 2025' },
  { id: 'art3', subject: 'Мистецтво', title: 'Мистецтво, 3 клас — Л. Масол та ін., Генеза, 2020' },
  { id: 'yds3', subject: 'Я досліджую світ', title: 'Я досліджую світ, 3 клас — І. Грущинська та ін., Освіта, 2020' },
  { id: 'ukr3', subject: 'Українська мова та читання', title: 'Українська мова та читання, 3 клас — А. Савчук та ін. та ін., Оріон, 2020' },
  { id: 'math3', subject: 'Математика', title: 'Математика, 3 клас — Н. Листопад та ін., Оріон, 2020' }
];
