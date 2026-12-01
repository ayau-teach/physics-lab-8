/*
 * Сайт құрылымы — 8-сынып КТЖ (2026–2027), ІІ тоқсан, №17–№32 сабақтар.
 * Реттілік пен сабақ тақырыптары «final» кестесі (4 орындаушыға бөлу кестесі) бойынша: ТЖБ, БЖБ және практикалық сабақтар есепке алынбаған.
 * Навигация САБАҚ ТАҚЫРЫПТАРЫ бойынша құрылады. Оқу мақсаттары — тек ақпараттық блок.
 * no — сабақтың бірінші нөмірі (бірегей кілт, #L17 сияқты сілтеме); label — экранда көрсетілетін нөмір (мысалы «17–18»).
 * groups — осы сабаққа жататын тапсырмалар тобы: Word құжатындағы оқу мақсатының идентификаторы
 *   (t1o1 = 1-файл «Термодинамика негіздері», 1-оқу мақсаты; t4o3 = 4-файл, қосымша тапсырмалар тобы және т.б.).
 * №31 сабағы кестеде жоқ (ТЖБ/БЖБ немесе практикалық сабақ) — сайтта көрсетілмейді.
 */
window.PHYS_OBJECTIVES = {
  '8.3.2.17': { kk: 'Термодинамиканың бірінші заңының мағынасын түсіндіру', ru: 'объяснять смысл первого закона термодинамики', en: 'explain the meaning of the first law of thermodynamics' },
  '8.3.2.18': { kk: 'Термодинамиканың екінші заңының мағынасын түсіндіру', ru: 'объяснять смысл второго закона термодинамики', en: 'explain the meaning of the second law of thermodynamics' },
  '8.3.2.22': { kk: 'Жылу қозғалтқыштарындағы энергияның түрленуін сипаттау', ru: 'описывать преобразование энергии в тепловых двигателях', en: 'describe the energy transformations in heat engines' },
  '8.3.2.20': { kk: 'Іштен жану қозғалтқышының, бу турбинасының жұмыс істеу принципін сипаттау', ru: 'описывать принцип работы двигателя внутреннего сгорания и паровой турбины', en: 'describe the working principle of an internal combustion engine and a steam turbine' },
  '8.3.2.19': { kk: 'Жылу қозғалтқышының пайдалы әрекет коэффициентін анықтау', ru: 'определять коэффициент полезного действия теплового двигателя', en: 'determine the efficiency of a heat engine' },
  '8.3.2.21': { kk: 'Жылу қозғалтқыштарын жетілдіру жолдарын ұсыну', ru: 'предлагать пути совершенствования тепловых двигателей', en: 'propose ways of improving heat engines' },
  '8.3.2.23': { kk: 'Жылу машиналарының қоршаған ортаның экологиясына әсерін бағалау', ru: 'оценивать влияние тепловых машин на экологию окружающей среды', en: 'assess the impact of heat engines on the environment' },
  '8.4.1.1': { kk: 'Электр зарядын сипаттау', ru: 'описывать электрический заряд', en: 'describe electric charge' },
  '8.4.1.2': { kk: 'Үйкеліс және индукция арқылы электрлену құбылысын түсіндіру', ru: 'объяснять явление электризации трением и индукцией', en: 'explain electrification by friction and by induction' },
  '8.4.1.3': { kk: 'Электрленудің оң және теріс әсеріне мысалдар келтіру', ru: 'приводить примеры положительного и отрицательного влияния электризации', en: 'give examples of the positive and negative effects of electrification' },
  '8.4.1.4': { kk: 'Электр зарядының сақталу заңын түсіндіру', ru: 'объяснять закон сохранения электрического заряда', en: 'explain the law of conservation of electric charge' },
  '8.4.1.5': { kk: 'Кулон заңын есептер шығаруда қолдану', ru: 'применять закон Кулона при решении задач', en: "apply Coulomb's law when solving problems" },
  '8.4.1.6': { kk: 'Электр өрісі ұғымының физикалық мағынасын түсіндіру және оның күштік сипаттамасын анықтау', ru: 'объяснять физический смысл понятия электрического поля и определять его силовую характеристику', en: 'explain the physical meaning of the electric field and determine its force characteristic' },
  '8.4.1.7': { kk: 'Біртекті электростатикалық өрістегі зарядқа әсер етуші күшті есептеу', ru: 'рассчитывать силу, действующую на заряд в однородном электростатическом поле', en: 'calculate the force acting on a charge in a uniform electrostatic field' },
  '8.4.1.8': { kk: 'Электр өрісін күш сызықтары арқылы графиктік кескіндеу', ru: 'графически изображать электрическое поле с помощью силовых линий', en: 'represent an electric field graphically using field lines' },
  '8.4.1.9': { kk: 'Потенциалдар айырымының және потенциалдың физикалық мағынасын түсіндіру', ru: 'объяснять физический смысл потенциала и разности потенциалов', en: 'explain the physical meaning of potential and potential difference' },
  '8.4.1.10': { kk: 'Конденсаторлардың құрылысын және қолданылуын сипаттау', ru: 'описывать устройство и применение конденсаторов', en: 'describe the structure and applications of capacitors' }
};

window.PHYS_SECTIONS = [
  {
    id: 's1', icon: 'box',
    title: { kk: '8.2 А Термодинамика негіздері', ru: '8.2 А Основы термодинамики', en: '8.2 A Fundamentals of thermodynamics' },
    lessons: [
      { no: 17, label: '17–18', title: { kk: 'Термодинамиканың бірінші заңы, газдың және будың жұмысы', ru: 'Первый закон термодинамики, работа газа и пара', en: 'The first law of thermodynamics, work of gas and steam' },
        objectives: ['8.3.2.17'], groups: ['t1o1'] },
      { no: 19, label: '19–20', title: { kk: 'Жылу үдерістерінің қайтымсыздығы, термодинамиканың екінші заңы', ru: 'Необратимость тепловых процессов, второй закон термодинамики', en: 'Irreversibility of thermal processes, the second law of thermodynamics' },
        objectives: ['8.3.2.18'], groups: ['t1o2'] },
      { no: 21, label: '21', title: { kk: 'Жылу қозғалтқыштары', ru: 'Тепловые двигатели', en: 'Heat engines' },
        objectives: ['8.3.2.22', '8.3.2.20'], groups: ['t1o3', 't1o4'] },
      { no: 22, label: '22–23', title: { kk: 'Жылу қозғалтқыштарының пайдалы әрекет коэффициенті', ru: 'Коэффициент полезного действия тепловых двигателей', en: 'Efficiency of heat engines' },
        objectives: ['8.3.2.19', '8.3.2.21'], groups: ['t1o5', 't1o6'] },
      { no: 24, label: '24', title: { kk: 'Жылу машиналарын пайдаланудағы экологиялық мәселелер', ru: 'Экологические проблемы использования тепловых машин', en: 'Environmental problems of using heat engines' },
        objectives: ['8.3.2.23'], groups: ['t2o1'] }
    ]
  },
  {
    id: 's2', icon: 'atom',
    title: { kk: '8.2 В Электростатика негіздері', ru: '8.2 В Основы электростатики', en: '8.2 B Fundamentals of electrostatics' },
    lessons: [
      { no: 25, label: '25', title: { kk: 'Денелердің электрленуі, электр заряды, өткізгіштер мен диэлектриктер', ru: 'Электризация тел, электрический заряд, проводники и диэлектрики', en: 'Electrification of bodies, electric charge, conductors and dielectrics' },
        objectives: ['8.4.1.1', '8.4.1.2', '8.4.1.3'], groups: ['t2o2', 't2o3', 't2o4'] },
      { no: 26, label: '26', title: { kk: 'Электр зарядының сақталу заңы, қозғалмайтын зарядтардың өзара әрекеттесуі, Кулон заңы, элементар электр заряды', ru: 'Закон сохранения электрического заряда, взаимодействие неподвижных зарядов, закон Кулона, элементарный электрический заряд', en: "Law of conservation of electric charge, interaction of stationary charges, Coulomb's law, elementary charge" },
        objectives: ['8.4.1.4'], groups: ['t2o5'] },
      { no: 27, label: '27', title: { kk: 'Электр зарядының сақталу заңы, Кулон заңы, элементар электр заряды', ru: 'Закон сохранения электрического заряда, закон Кулона, элементарный электрический заряд', en: "Law of conservation of electric charge, Coulomb's law, elementary charge" },
        objectives: ['8.4.1.5'], groups: ['t2o6'] },
      { no: 28, label: '28', title: { kk: 'Электр өрісі, электр өрісінің кернеулігі', ru: 'Электрическое поле, напряжённость электрического поля', en: 'The electric field, electric field strength' },
        objectives: ['8.4.1.6'], groups: ['t3o1'] },
      { no: 29, label: '29', title: { kk: 'Электр өрісі, электр өрісінің кернеулігі', ru: 'Электрическое поле, напряжённость электрического поля', en: 'The electric field, electric field strength' },
        objectives: ['8.4.1.7', '8.4.1.8'], groups: ['t3o2', 't3o3'] },
      { no: 30, label: '30', title: { kk: 'Электр өрісінің потенциалы және потенциалдар айырымы, конденсатор', ru: 'Потенциал электрического поля и разность потенциалов, конденсатор', en: 'Electric potential and potential difference, capacitor' },
        detail: { kk: 'Оқулық §30', ru: 'Учебник, §30', en: 'Textbook §30' },
        objectives: ['8.4.1.9'], groups: ['t4o1'], extra: ['t4o3'] },
      { no: 32, label: '32', title: { kk: 'Электр өрісінің потенциалы және потенциалдар айырымы, конденсатор', ru: 'Потенциал электрического поля и разность потенциалов, конденсатор', en: 'Electric potential and potential difference, capacitor' },
        detail: { kk: 'Оқулық §32', ru: 'Учебник, §32', en: 'Textbook §32' },
        objectives: ['8.4.1.10'], groups: ['t4o2'], extra: ['t4o3'] }
    ]
  }
];
