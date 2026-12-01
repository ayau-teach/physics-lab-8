/*
 * Платформа баптауы.
 * apiBase — backend сервердің мекенжайы (AI чат пен қолжазбаны тану үшін).
 *   ''  — сайт пен backend бір серверде (мысалы, `npm start` → http://localhost:3000). Ұсынылады.
 *   'https://my-physics-api.example.com' — backend бөлек серверде болса.
 * API кілттері ЕШҚАШАН осы файлға жазылмайды — олар тек backend/.env ішінде сақталады.
 */
window.PHYS_CONFIG = {
  apiBase: '',
  // Басты беттегі «Байланыс» бөлімі: бос қалдырылған жолдар көрсетілмейді.
  contacts: { email: '', phone: '', telegram: '', instagram: '' },
  // ── Орталық дерекқор (Supabase). Бос болса — платформа бұрынғыдай ТЕК осы құрылғыда жұмыс істейді (профиль/мұғалім панелі өшірулі).
  // anon (publishable) кілт ашық болуы мүмкін: қорғаныс RLS пен серверлік функцияларда. service_role кілтін бұл жерге ЕШҚАШАН жазбаңыз.
  supabaseUrl: 'https://mpdrkmqtyjfrpghlmhcw.supabase.co',        // https://<жоба>.supabase.co
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1wZHJrbXF0eWpmcnBnaGxtaGN3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NjU2OTUsImV4cCI6MjExMTU0MTY5NX0.eXMaupBC4lF3cO9fO4-Ru--nBEhv2GPFeFGH-6YuN3g',    // Project Settings → API → anon / publishable key
  syncDelayMs: 1200,      // өзгерістен кейін серверге жіберуге дейінгі кідіріс (автосақтау)
  pullMs: 20000,          // серверден жаңалықтарды (мұғалім бағасы, басқа құрылғы) тексеру аралығы
  // Мұғалім режимінің PIN-коды (дескриптор бойынша балды қолмен қою). Бұл — қарапайым құлып: код браузерде
  // ашық тұрады, сондықтан толық қорғаныс емес. Мектепте өзгертіңіз. '' — PIN сұралмайды.
  teacherPin: '1234',
  // Бақылау режимі (guard.js). Мұғалім үшін: сайт мекенжайына ?teacher=1 қосыңыз — екі шектеу де өшеді.
  tabLock: true,          // басқа қойындыға/терезеге өткенде сайт құлыпталады
  tabLockNeedsPin: true,  // true — құлыпты тек мұғалімнің PIN-кодымен ашуға болады (false — «Жалғастыру» түймесі)
  refSeconds: 180,        // «Есте сақта» блогы сабақ басталғаннан кейін қанша секунд ашық (180 = 3 минут). Уақыт сервер уақытымен есептеледі
  startGate: true         // true — сабақ бастапқыда жабық, «Сабақты бастау» түймесінен кейін ашылады (false — бірден ашық)
};
