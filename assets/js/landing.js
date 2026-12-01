/* Басты бет: тіл (kk/ru/en, 'pl8-lang' — қолданбамен ортақ), қойындылар, мұғалім кіруі (Supabase Auth, 'pl8-tauth' — мұғалім панелімен ортақ). */
(function () {
  const T = {
    kk: {
      eyebrow: '8-сынып · II тоқсан', lead: 'Термодинамика және электростатика бойынша деңгейлік тапсырмалар. Шешіміңізді жазыңыз, дескрипторлар бойынша балл жинаңыз және мұғалімнің бағасын жеке кабинеттен көріңіз.',
      p1t: 'A, B, C және ЕБҚБ деңгейлері', p1d: 'Әр оқу мақсатына арналған тапсырмалар: қарапайымнан күрделіге дейін.',
      p2t: 'Дескрипторлар бойынша бағалау', p2d: 'Әр қадамға балл қойылады; автоматты тексеру мен мұғалімнің бағасы бөлек көрсетіледі.',
      p3t: 'Интерактивті модельдер', p3d: 'Физикалық құбылыстарды сызбамен, графикпен және өз шешіміңізбен зерттеңіз.',
      p4t: 'Кез келген құрылғыда', p4d: 'Нәтижелеріңіз сақталады: телефонда немесе компьютерде жұмысты жалғастыра аласыз.',
      s1: 'сабақ', s2: 'тапсырма', s3: 'дескриптор', s4: 'тіл: қазақша, орысша, ағылшынша',
      tabT: 'Мұғалім', tabS: 'Оқушы', pw: 'Құпиясөз', signin: 'Кіру', tNote: 'Мұғалім аккаунтын платформа әкімшісі береді.',
      sText: 'Алғаш кіргенде тегіңізді, атыңызды және сыныбыңызды көрсетесіз. Сізге жеке код беріледі: басқа құрылғыдан сол кодпен кіре аласыз.', sGo: 'Сабақтарға өту', sReg: 'Алғаш келдіңіз бе?', sRegLink: 'Тіркелу →',
      eBad: 'Email немесе құпиясөз қате.', eOff: 'Интернет жоқ немесе сервер қолжетімсіз. Кейінірек қайталаңыз.', eCfg: 'Дерекқор қосылмаған (config.js). Мұғалім кіруі қолжетімсіз.', eEmpty: 'Email мен құпиясөзді енгізіңіз.', wait: 'Кіру…', contact: 'Байланыс'
    },
    ru: {
      eyebrow: '8 класс · II четверть', lead: 'Уровневые задания по термодинамике и электростатике. Записывайте решение, набирайте баллы по дескрипторам и смотрите оценку учителя в личном кабинете.',
      p1t: 'Уровни A, B, C и ЕБҚБ', p1d: 'Задания для каждой учебной цели: от простых до сложных.',
      p2t: 'Оценивание по дескрипторам', p2d: 'Баллы за каждый шаг; автоматическая проверка и оценка учителя показываются отдельно.',
      p3t: 'Интерактивные модели', p3d: 'Исследуйте явления с помощью схем, графиков и собственного решения.',
      p4t: 'На любом устройстве', p4d: 'Ваши результаты сохраняются: продолжайте работу на телефоне или компьютере.',
      s1: 'уроков', s2: 'заданий', s3: 'дескрипторов', s4: 'языка: казахский, русский, английский',
      tabT: 'Учитель', tabS: 'Ученик', pw: 'Пароль', signin: 'Войти', tNote: 'Аккаунт учителя выдаёт администратор платформы.',
      sText: 'При первом входе вы укажете фамилию, имя и класс. Вам выдадут личный код: по нему можно войти с другого устройства.', sGo: 'Перейти к урокам', sReg: 'Впервые здесь?', sRegLink: 'Зарегистрироваться →',
      eBad: 'Неверный email или пароль.', eOff: 'Нет интернета или сервер недоступен. Повторите позже.', eCfg: 'База данных не подключена (config.js). Вход учителя недоступен.', eEmpty: 'Введите email и пароль.', wait: 'Вход…', contact: 'Контакты'
    },
    en: {
      eyebrow: 'Grade 8 · Term II', lead: 'Levelled tasks on thermodynamics and electrostatics. Write your solution, earn points by descriptor and see your teacher’s grade in your personal account.',
      p1t: 'Levels A, B, C and ЕБҚБ', p1d: 'Tasks for every learning objective, from simple to challenging.',
      p2t: 'Grading by descriptors', p2d: 'Points for every step; the automatic check and the teacher’s grade are shown separately.',
      p3t: 'Interactive models', p3d: 'Explore phenomena with diagrams, graphs and your own solution.',
      p4t: 'On any device', p4d: 'Your results are saved: continue on your phone or computer.',
      s1: 'lessons', s2: 'tasks', s3: 'descriptors', s4: 'languages: Kazakh, Russian, English',
      tabT: 'Teacher', tabS: 'Student', pw: 'Password', signin: 'Sign in', tNote: 'Teacher accounts are issued by the platform administrator.',
      sText: 'On your first visit you enter your surname, first name and class. You receive a personal code to sign in from another device.', sGo: 'Go to lessons', sReg: 'First time here?', sRegLink: 'Register →',
      eBad: 'Wrong email or password.', eOff: 'No internet or the server is unavailable. Try again later.', eCfg: 'The database is not connected (config.js). Teacher sign-in is unavailable.', eEmpty: 'Enter your email and password.', wait: 'Signing in…', contact: 'Contact'
    }
  };
  const $ = (s) => document.querySelector(s);
  let lang = 'kk'; try { lang = localStorage.getItem('pl8-lang') || 'kk'; } catch (e) {}
  if (!T[lang]) lang = 'kk';
  const tr = (k) => T[lang][k] || T.kk[k] || '';
  function paint() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-t]').forEach(n => { n.textContent = tr(n.dataset.t); });
    document.querySelectorAll('.lp-lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    const C = (window.PHYS_CONFIG && window.PHYS_CONFIG.contacts) || {}, foot = $('#lpFoot'), parts = [];
    if (C.email) parts.push('<a href="mailto:' + esc(C.email) + '">' + esc(C.email) + '</a>');
    if (C.phone) parts.push('<a href="tel:' + esc(C.phone.replace(/[^+\d]/g, '')) + '">' + esc(C.phone) + '</a>');
    if (C.telegram) parts.push('<a href="https://t.me/' + esc(C.telegram.replace(/^@/, '')) + '" target="_blank" rel="noopener">Telegram</a>');
    if (C.instagram) parts.push('<a href="https://instagram.com/' + esc(C.instagram.replace(/^@/, '')) + '" target="_blank" rel="noopener">Instagram</a>');
    foot.innerHTML = '<span>© PHYSICS LAB 8</span>' + (parts.length ? '<span>' + esc(tr('contact')) + ': ' + parts.join(' · ') + '</span>' : '');
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  document.querySelectorAll('.lp-lang button').forEach(b => b.addEventListener('click', () => { lang = b.dataset.lang; try { localStorage.setItem('pl8-lang', lang); } catch (e) {} paint(); }));

  // қойындылар
  const tabs = { T: [$('#tabT'), $('#paneT')], S: [$('#tabS'), $('#paneS')] };
  function pick(k) { Object.keys(tabs).forEach(x => { tabs[x][0].setAttribute('aria-selected', String(x === k)); tabs[x][1].hidden = x !== k; }); }
  tabs.T[0].addEventListener('click', () => pick('T')); tabs.S[0].addEventListener('click', () => pick('S'));
  if (/^#(student|oqushy)$/i.test(location.hash)) pick('S');

  // мұғалім кіруі: мұғалім панелімен ортақ 'pl8-tauth' сессиясы
  $('#lpEye').addEventListener('click', () => { const i = $('#lpPw'); i.type = i.type === 'password' ? 'text' : 'password'; });
  const msg = (k) => { $('#lpMsg').textContent = k ? tr(k) : ''; };
  $('#paneT').addEventListener('submit', async (ev) => {
    ev.preventDefault(); msg('');
    const em = $('#lpEmail').value.trim(), pw = $('#lpPw').value;
    if (!em || !pw) return msg('eEmpty');
    if (!window.PL || !PL.cloud || !PL.cloud.enabled) return msg('eCfg');
    const btn = $('#lpGo'), old = btn.textContent; btn.disabled = true; btn.textContent = tr('wait');
    try {
      await PL.cloud.make('pl8-tauth').signInPassword(em, pw);
      location.href = 'teacher/index.html';
    } catch (e) {
      msg(e && e.offline ? 'eOff' : 'eBad'); btn.disabled = false; btn.textContent = old;
    }
  });
  paint();
})();
