/* Шар даних: Firebase (Auth + Firestore) або демо-режим у localStorage */
(function () {
  const C = window.APP_CONFIG;

  /* ---------- спільні допоміжні ---------- */
  const TR = { а:'a',б:'b',в:'v',г:'h',ґ:'g',д:'d',е:'e',є:'ie',ж:'zh',з:'z',и:'y',і:'i',ї:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ь:'',ю:'iu',я:'ia','’':'',"'":'' };
  function translit(s) {
    return String(s).toLowerCase().split('').map(ch => (ch in TR ? TR[ch] : ch)).join('').replace(/[^a-z0-9]/g, '');
  }
  function makeLogin(name, cls) {
    const surname = translit(String(name).trim().split(/\s+/)[0] || 'uchen').slice(0, 10) || 'uchen';
    return cls + surname + Math.floor(10 + Math.random() * 90);
  }
  const WORDS = ['kit', 'sonce', 'lis', 'zirka', 'mak', 'dub', 'rybka', 'sova', 'kvit', 'hora', 'yizhak', 'bdzhola'];
  function makePassword() {
    return WORDS[Math.floor(Math.random() * WORDS.length)] + Math.floor(1000 + Math.random() * 9000);
  }
  function loginToEmail(login) {
    login = String(login).trim().toLowerCase();
    return login.includes('@') ? login : login + '@' + C.studentEmailDomain;
  }
  /* Адміністратор — пошта з config.adminEmails (або давнього teacherEmails) */
  function isAdminEmail(email) {
    return (C.adminEmails || C.teacherEmails || []).map(e => e.toLowerCase()).includes(String(email || '').toLowerCase());
  }
  function makeTeacherPassword() {
    const a = 'abcdefghjkmnpqrstuvwxyz', d = '23456789';
    let p = ''; for (let i = 0; i < 6; i++) p += a[Math.floor(Math.random() * a.length)];
    for (let i = 0; i < 4; i++) p += d[Math.floor(Math.random() * d.length)];
    return p;
  }
  const authError = e => {
    const m = { 'auth/email-already-in-use': 'Ця пошта вже зареєстрована на сайті.', 'auth/invalid-email': 'Неправильна адреса пошти.',
      'auth/weak-password': 'Пароль занадто простий (мінімум 6 символів).', 'auth/wrong-password': 'Неправильний поточний пароль.',
      'auth/invalid-credential': 'Неправильний поточний пароль.', 'auth/invalid-login-credentials': 'Неправильний поточний пароль.',
      'auth/too-many-requests': 'Забагато спроб. Зачекайте кілька хвилин.', 'auth/user-not-found': 'Користувача з такою поштою не знайдено.' };
    return new Error(m[e.code] || e.message);
  };

  const hasFirebase = !!(C.firebase && C.firebase.apiKey && window.firebase);

  /* =====================================================================
     FIREBASE
     ===================================================================== */
  function FirebaseStore() {
    const app = firebase.initializeApp(C.firebase);
    const auth = firebase.auth();
    const db = firebase.firestore();
    /* id повідомлень вчитель ↔ вчитель (колекція tchat) — щоб позначки «прочитано», редагування й видалення йшли в потрібну колекцію */
    const TT = new Set(); const chatDoc = id => db.collection(TT.has(id) ? 'tchat' : 'messages').doc(id);
    let secondary = null;
    let me = null;            // профіль користувача, що увійшов
    let registering = false;  // під час самореєстрації вчителя профіль ще не створено
    let authCb = null;
    const sec = () => (secondary = secondary || firebase.initializeApp(C.firebase, 'secondary'));

    async function resolve(u) {
      if (!u) { me = null; return authCb(null); }
      if (isAdminEmail(u.email)) {
        me = { uid: u.uid, role: 'admin', name: u.displayName || 'Адміністратор', email: u.email };
        return authCb(me);
      }
      try {
        const snap = await db.collection('users').doc(u.uid).get();
        if (!snap.exists) { await auth.signOut(); return authCb(null, 'Обліковий запис не знайдено або вимкнено. Зверніться до вчителя.'); }
        const d = snap.data();
        if (d.role === 'teacher') {
          if (d.disabled) { await auth.signOut(); return authCb(null, 'Доступ вчителя вимкнено. Зверніться до адміністратора.'); }
          me = d.pending
            ? { uid: u.uid, role: 'pending', name: d.name, email: d.email }
            : { uid: u.uid, role: 'teacher', name: d.name, email: d.email, subjects: d.subjects || [], classes: (d.classes || []).map(Number), schedName: d.schedName || '', homeroom: d.homeroom ? Number(d.homeroom) : null, director: !!d.director };
          return authCb(me);
        }
        me = { uid: u.uid, role: 'student', name: d.name, cls: d.cls, login: d.login };
        authCb(me);
      } catch (e) { authCb(null, 'Не вдалося завантажити профіль: ' + e.message); }
    }

    return {
      mode: 'firebase',
      onAuth(cb) {
        authCb = cb;
        auth.onAuthStateChanged(u => { if (!registering) resolve(u); });
      },
      /* Самостійна реєстрація вчителя: заявка, яку підтверджує адміністратор */
      async registerTeacher(f) {
        registering = true;
        try {
          const cred = await auth.createUserWithEmailAndPassword(String(f.email).trim(), f.password);
          await db.collection('users').doc(cred.user.uid).set({
            role: 'teacher', pending: true, name: String(f.name).trim(), email: cred.user.email,
            subjects: [], classes: [], requested: f.requested || [], note: String(f.note || '').slice(0, 300),
            createdAt: firebase.firestore.FieldValue.serverTimestamp() });
          registering = false;
          await resolve(cred.user);
        } catch (e) {
          registering = false;
          /* обліковий запис створено, а профіль — ні: прибираємо, щоб можна було спробувати ще раз */
          if (auth.currentUser) { try { await auth.currentUser.delete(); } catch (x) { await auth.signOut(); } }
          throw e.code ? authError(e) : e;
        }
      },
      async sendReset(email) {
        try { await auth.sendPasswordResetEmail(String(email).trim()); } catch (e) { throw authError(e); }
      },
      async changePassword(oldPw, newPw) {
        const u = auth.currentUser;
        try {
          await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, oldPw));
          await u.updatePassword(newPw);
        } catch (e) { throw authError(e); }
      },
      async signIn(login, password) {
        try { await auth.signInWithEmailAndPassword(loginToEmail(login), password); }
        catch (e) {
          if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email', 'auth/invalid-login-credentials'].includes(e.code))
            throw new Error('Неправильний логін або пароль');
          if (e.code === 'auth/too-many-requests') throw new Error('Забагато спроб. Зачекайте кілька хвилин.');
          throw new Error(e.message);
        }
      },
      signOut() { return auth.signOut(); },

      async listStudents() {
        let docs;
        if (me && me.role === 'teacher') {
          /* вчитель бачить лише учнів своїх класів */
          docs = [];
          const cl = [...new Set(me.classes.concat(me.homeroom ? [me.homeroom] : []))]; /* + клас, де вчитель — класний керівник */
          for (let i = 0; i < cl.length; i += 30) {
            const qs = await db.collection('users').where('cls', 'in', cl.slice(i, i + 30)).get();
            docs = docs.concat(qs.docs);
          }
        } else docs = (await db.collection('users').get()).docs;
        return docs.map(d => Object.assign({ uid: d.id }, d.data())).filter(s => s.role === 'student');
      },
      async listTeachers() {
        const qs = await db.collection('users').where('role', '==', 'teacher').get();
        return qs.docs.map(d => Object.assign({ uid: d.id }, d.data()));
      },
      async createTeacher(f) {
        const password = f.password || makeTeacherPassword();
        let cred;
        try { cred = await sec().auth().createUserWithEmailAndPassword(String(f.email).trim(), password); }
        catch (e) {
          if (e.code === 'auth/email-already-in-use') throw new Error('Ця пошта вже зареєстрована. Якщо вчитель подав заявку сам — підтвердіть її в списку нижче; якщо доступ було вимкнено — увімкніть його.');
          throw authError(e);
        }
        await sec().auth().signOut();
        const data = { role: 'teacher', pending: false, disabled: false, name: String(f.name).trim(), email: cred.user.email,
          subjects: f.subjects || [], classes: f.classes || [], createdAt: firebase.firestore.FieldValue.serverTimestamp() };
        await db.collection('users').doc(cred.user.uid).set(data);
        return Object.assign({ uid: cred.user.uid, password }, data);
      },
      async updateTeacher(uid, data) { await db.collection('users').doc(uid).update(data); },
      async deleteTeacher(uid) { await db.collection('users').doc(uid).delete(); },
      async createStudent(name, cls) {
        for (let attempt = 0; attempt < 5; attempt++) {
          const login = makeLogin(name, cls), password = makePassword();
          try {
            const cred = await sec().auth().createUserWithEmailAndPassword(loginToEmail(login), password);
            const uid = cred.user.uid;
            await sec().auth().signOut();
            await db.collection('users').doc(uid).set({ role: 'student', name: name.trim(), cls: Number(cls), login, password, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
            return { uid, login, password };
          } catch (e) {
            if (e.code === 'auth/email-already-in-use') continue;
            throw e;
          }
        }
        throw new Error('Не вдалося підібрати вільний логін');
      },
      async updateStudent(uid, data) { await db.collection('users').doc(uid).update(data); },
      async deleteStudent(uid) {
        const rs = await db.collection('results').where('uid', '==', uid).get();
        const batch = db.batch();
        rs.docs.forEach(d => batch.delete(d.ref));
        batch.delete(db.collection('users').doc(uid));
        await batch.commit();
      },
      /* ручне зарахування вчителем тесту, який учень виконав раніше (наприклад, на папері) */
      async saveManualResult(r) {
        const u = auth.currentUser; if (!u) throw new Error('Немає входу');
        r.manual = true; r.by = u.uid; r.passed = true;
        r.at = firebase.firestore.FieldValue.serverTimestamp();
        r.atMs = r.atMs || Date.now();
        const id = [r.uid, r.course, r.testId].join('__');
        const ref = db.collection('results').doc(id);
        const ex = await ref.get().catch(() => null);
        if (ex && ex.exists) throw new Error('Цей тест учню вже зараховано. Щоб змінити оцінку, спершу видаліть спробу.');
        await ref.set(r);
        return id;
      },
      /* зірки в іграх: один документ на користувача, мапа «курс~урок~гра» → зірки */
      async saveGameStars(map) {
        const u = auth.currentUser; if (!u || !me) return;
        await db.collection('gstars').doc(u.uid).set({ uid: u.uid, role: me.role, cls: me.cls != null ? +me.cls : null, name: me.name || '', s: map, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), atMs: Date.now() }, { merge: true });
      },
      async myGameStars() { const u = auth.currentUser; if (!u) return {}; const d = await db.collection('gstars').doc(u.uid).get(); return d.exists ? (d.data().s || {}) : {}; },
      async classGameStars(cls) { const q = await db.collection('gstars').where('cls', '==', +cls).get(); return q.docs.map(d => d.data()).filter(x => x.role === 'student'); },
      async saveResult(r) {
        const u = auth.currentUser; if (!u) throw new Error('Немає входу');
        r.uid = u.uid;
        r.at = firebase.firestore.FieldValue.serverTimestamp();
        r.atMs = Date.now();
        if (r.passed) {
          /* Зарахований результат має фіксований id: повторно його створити не можна
             (правила бази забороняють перезапис) — так тест блокується назавжди,
             доки вчитель не видалить цю спробу. */
          const id = [u.uid, r.course, r.testId].join('__');
          try { await db.collection('results').doc(id).set(r); }
          catch (e) {
            if (e.code === 'permission-denied') throw new Error('Цей тест уже зараховано раніше');
            throw e;
          }
        } else {
          await db.collection('results').add(r);
        }
      },
      async myResults() {
        const u = auth.currentUser;
        const qs = await db.collection('results').where('uid', '==', u.uid).get();
        return qs.docs.map(d => d.data());
      },
      async courseResults(course) {
        const qs = await db.collection('results').where('course', '==', course).get();
        return qs.docs.map(d => Object.assign({ id: d.id }, d.data()));
      },
      async deleteResult(id) { await db.collection('results').doc(id).delete(); },
      /* спільні дані закладу для свідоцтв: назва, засновник, керівник закладу, класні керівники {клас: ПІБ} */
      async getSchool() { const d = await db.collection('config').doc('school').get(); return d.exists ? d.data() : null; },
      async saveSchool(data) { await db.collection('config').doc('school').set(data, { merge: true }); },
      async getCatalog() {
        const d = await db.collection('config').doc('catalog').get();
        return d.exists ? d.data().classes : null;
      },
      async saveCatalog(classes) {
        await db.collection('config').doc('catalog').set({ classes, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
      },
      /* ---- чат учня з вчителем: колекція messages ----
         {uid (учень), cls, course, studentName, from, role 's'|'t', name, text, atMs, read} */
      /* Чат. Особисті повідомлення (uid — учень) і групові (grp: true, gcls — клас). */
      chatSubscribe(me, cb) {
        const map = d => Object.assign({ id: d.id }, d.data());
        const err = e => { console.warn('chat', e); cb(null); };
        if (me.role === 'student') {
          let a = null, b = null;
          const push = () => { if (a && b) cb(a.concat(b)); };
          const u1 = db.collection('messages').where('uid', '==', me.uid).onSnapshot(qs => { a = qs.docs.map(map); push(); }, err);
          const u2 = me.cls != null
            ? db.collection('messages').where('gcls', '==', +me.cls).where('grp', '==', true).onSnapshot(qs => { b = qs.docs.map(map); push(); }, e => { console.warn('chat-group', e); b = []; push(); })
            : (b = [], () => {});
          return () => { u1(); u2(); };
        }
        /* листування вчитель ↔ вчитель: окрема колекція tchat, читають лише двоє учасників */
        let T = null;
        const mapT = d => { TT.add(d.id); return Object.assign({ id: d.id, tt: true }, d.data()); };
        const uT = cb2 => db.collection('tchat').where('parts', 'array-contains', me.uid).onSnapshot(qs => { T = qs.docs.map(mapT); cb2(); }, e => { console.warn('chat-tt', e); T = []; cb2(); });
        if (me.admin) {
          let M = null; const pushA = () => { if (M && T) cb(M.concat(T)); };
          const a1 = db.collection('messages').orderBy('atMs', 'desc').limit(1500).onSnapshot(qs => { M = qs.docs.map(map); pushA(); }, err);
          const a2 = uT(pushA);
          return () => { a1(); a2(); };
        }
        /* вчитель: розмови своїх предметів + листування з адміністратором */
        const subs = (me.subjects || []).slice(0, 30);
        let A = subs.length ? null : [], B = null;
        const push = () => { if (A && B && T) cb(A.concat(B, T)); };
        const u3 = uT(push);
        const u1 = subs.length ? db.collection('messages').where('course', 'in', subs).onSnapshot(qs => { A = qs.docs.map(map); push(); }, err) : () => {};
        const u2 = db.collection('messages').where('adm', '==', true).where('tuid', '==', me.uid).onSnapshot(qs => { B = qs.docs.map(map); push(); }, e => { console.warn('chat-adm', e); B = []; push(); });
        return () => { u1(); u2(); u3(); };
      },
      async chatSend(m) {
        const u = auth.currentUser; if (!u) throw new Error('Немає входу');
        m.from = u.uid; m.atMs = Date.now();
        if (m.grp) m.readBy = [u.uid]; else m.read = false;
        m.at = firebase.firestore.FieldValue.serverTimestamp();
        /* для автоматичного видалення через місяць (політика TTL у Firestore) */
        m.expireAt = firebase.firestore.Timestamp.fromMillis(m.atMs + 31 * 864e5);
        if (m.tt) { m.read = false; const r = await db.collection('tchat').add(m); TT.add(r.id); return; }
        await db.collection('messages').add(m);
      },
      async chatMarkRead(ids) {
        const batch = db.batch(); ids.slice(0, 400).forEach(id => batch.update(chatDoc(id), { read: true }));
        await batch.commit();
      },
      async chatMarkReadGroup(ids, uid) {
        const batch = db.batch(); ids.slice(0, 400).forEach(id => batch.update(db.collection('messages').doc(id), { readBy: firebase.firestore.FieldValue.arrayUnion(uid) }));
        await batch.commit();
      },
      async chatEdit(id, text) { await chatDoc(id).update({ text, edited: true, editedMs: Date.now() }); },
      async chatDelete(id) { await chatDoc(id).delete(); },
      /* колеги-вчителі для листування вчитель ↔ вчитель */
      async listColleagues() {
        const u = auth.currentUser; const qs = await db.collection('users').where('role', '==', 'teacher').get();
        return qs.docs.map(d => Object.assign({ uid: d.id }, d.data())).filter(t => !t.pending && !t.disabled && (!u || t.uid !== u.uid))
          .map(t => ({ uid: t.uid, name: t.name || t.email || 'Вчитель', subjects: t.subjects || [] }));
      },
      /* видалення застарілих повідомлень (старіших за місяць) — виконує вчитель або адміністратор */
      async chatCleanup(ids) {
        for (let i = 0; i < ids.length; i += 400) { const batch = db.batch(); ids.slice(i, i + 400).forEach(id => batch.delete(chatDoc(id))); await batch.commit(); }
      },
      /* розклад уроків, імпортований зі «Шкільного розкладу» (без ПІБ учнів) */
      /* свідоцтва досягнень: certs/{клас}_{рік}; запис — глибоке злиття, щоб кілька вчителів не затирали одне одного */
      async getCert(id) { const d = await db.collection('certs').doc(id).get(); return d.exists ? d.data() : null; },
      async saveCert(id, data) {
        const u = auth.currentUser; if (!u) throw new Error('Потрібно увійти');
        await db.collection('certs').doc(id).set(Object.assign({}, data, { updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedBy: u.uid }), { merge: true });
      },
      /* власні коментарі вчителя до параграфів у журналі: jnotes/{uid}_{cls}_{course} → { notes: {lid: текст} } */
      async getJNotes(cls, course) {
        const u = auth.currentUser; if (!u) return {};
        const d = await db.collection('jnotes').doc(u.uid + '_' + cls + '_' + course).get();
        return d.exists ? (d.data().notes || {}) : {};
      },
      async saveJNote(cls, course, lid, text) {
        const u = auth.currentUser; if (!u) throw new Error('Потрібно увійти');
        await db.collection('jnotes').doc(u.uid + '_' + cls + '_' + course).set({ uid: u.uid, cls: +cls, course, notes: { [lid]: text }, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
      },
      async getSchedule() {
        const d = await db.collection('config').doc('schedule').get();
        return d.exists ? d.data() : null;
      },
      async saveSchedule(data) {
        if (data) await db.collection('config').doc('schedule').set(Object.assign({}, data, { updatedAt: firebase.firestore.FieldValue.serverTimestamp() }));
        else await db.collection('config').doc('schedule').delete();
      }
    };
  }

  /* Firebase налаштовано, але бібліотека не завантажилась (немає інтернету / блокування) */
  function BrokenStore() {
    const msg = 'Не вдалося підключитися до сервера. Перевірте інтернет і оновіть сторінку.';
    return {
      mode: 'broken',
      onAuth(cb) { setTimeout(() => cb(null, msg), 0); },
      async signIn() { throw new Error(msg); },
      async signOut() {}
    };
  }

  /* Firebase ще не налаштовано в js/config.js */
  function SetupStore() {
    return {
      mode: 'setup',
      onAuth(cb) { setTimeout(() => cb(null), 0); },
      async signIn() { throw new Error('Сайт ще не підключено до бази даних (див. README.md).'); },
      async signOut() {}
    };
  }

  /* Офлайн-копія (флешка / шкільний комп’ютер без інтернету): без входу й без сервера.
     Користувач обирає клас; результати тестів зберігаються лише в цьому браузері. */
  function OfflineStore() {
    const K = 'offline_v1', listeners = [];
    const get = () => { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { return {}; } };
    const put = o => { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) { /* приватний режим */ } };
    const me = () => { const o = get(); return o.cls ? { uid: 'offline', role: 'student', offline: true, cls: +o.cls, name: o.cls + ' клас · офлайн', login: 'offline' } : null; };
    const emit = () => listeners.forEach(cb => cb(me()));
    return {
      mode: 'offline',
      onAuth(cb) { listeners.push(cb); setTimeout(() => cb(me()), 0); },
      async pickClass(cls) { const o = get(); o.cls = +cls; put(o); emit(); },
      async signIn() { throw new Error('В офлайн-версії вхід не потрібен — оберіть клас.'); },
      async signOut() { const o = get(); delete o.cls; put(o); emit(); },
      async saveResult(r) { const o = get(); o.res = (o.res || []).concat(Object.assign({ id: 'o' + Date.now(), uid: 'offline', atMs: Date.now() }, r)).slice(-500); put(o); },
      async myResults() { const o = get(); return (o.res || []).filter(r => +r.cls === +o.cls || r.cls == null); },
      async clearResults() { const o = get(); o.res = []; put(o); },
      async saveGameStars(map) { const o = get(); o.gs = o.gs || {}; for (const k in map) o.gs[k] = Math.max(o.gs[k] || 0, +map[k] || 0); put(o); },
      async myGameStars() { return get().gs || {}; }
    };
  }

  const configured = !!(C.firebase && C.firebase.apiKey);
  window.StoreUtils = { makeTeacherPassword, isAdminEmail };
  window.Store = window.OFFLINE_MODE ? OfflineStore() : hasFirebase ? FirebaseStore() : configured ? BrokenStore() : SetupStore();
})();
