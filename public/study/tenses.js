// Past and future tenses plus reflexive verbs. Shared by the browser and the server engine.
// Each exercise is anchored on a time marker, so the learner chooses the tense from context
// instead of guessing it from the instruction.
const vueltaTenses = (() => {
  const people = ['yo', 'tú', 'él / ella', 'nosotros', 'vosotros', 'ellos / ellas'];
  const stem = v => v.slice(0, -2), group = v => (v.endsWith('ar') ? 'ar' : 'er');

  // [infinitive, complement, Russian gloss of the phrase]
  const verbs = [
    ['trabajar', 'en casa', 'работать дома'], ['comer', 'paella', 'есть паэлью'], ['hablar', 'con el casero', 'говорить с хозяином квартиры'],
    ['comprar', 'pan', 'покупать хлеб'], ['llegar', 'tarde', 'опаздывать'], ['vivir', 'en Valencia', 'жить в Валенсии'],
    ['escribir', 'un correo', 'писать письмо'], ['ver', 'una película', 'смотреть фильм'], ['hacer', 'la compra', 'закупаться продуктами'],
    ['ir', 'al médico', 'ходить к врачу'], ['tener', 'una reunión', 'быть на совещании'], ['estar', 'en Madrid', 'быть в Мадриде'],
    ['leer', 'el periódico', 'читать газету'], ['dormir', 'poco', 'мало спать'], ['pedir', 'un café', 'заказывать кофе'],
    ['pagar', 'con tarjeta', 'платить картой'], ['volver', 'a casa', 'возвращаться домой'], ['abrir', 'la ventana', 'открывать окно'],
    ['poner', 'la mesa', 'накрывать на стол'], ['venir', 'en tren', 'приезжать на поезде'], ['empezar', 'a las nueve', 'начинать в девять'],
    ['buscar', 'piso', 'искать квартиру'], ['decir', 'la verdad', 'говорить правду'], ['salir', 'con amigos', 'гулять с друзьями'],
  ];

  // ---- pretérito perfecto: haber + participio ----
  const HABER = ['he', 'has', 'ha', 'hemos', 'habéis', 'han'];
  const PARTICIPLE = {hacer: 'hecho', ver: 'visto', escribir: 'escrito', poner: 'puesto', volver: 'vuelto', abrir: 'abierto', decir: 'dicho', leer: 'leído', romper: 'roto'};
  const participle = v => PARTICIPLE[v] || stem(v) + (group(v) === 'ar' ? 'ado' : 'ido');
  const perf = v => HABER.map(h => `${h} ${participle(v)}`);

  // ---- pretérito indefinido ----
  const INDEF_END = {ar: ['é', 'aste', 'ó', 'amos', 'asteis', 'aron'], er: ['í', 'iste', 'ió', 'imos', 'isteis', 'ieron']};
  const INDEF_IRR = {
    ir: 'fui fuiste fue fuimos fuisteis fueron', ser: 'fui fuiste fue fuimos fuisteis fueron',
    hacer: 'hice hiciste hizo hicimos hicisteis hicieron', tener: 'tuve tuviste tuvo tuvimos tuvisteis tuvieron',
    estar: 'estuve estuviste estuvo estuvimos estuvisteis estuvieron', poner: 'puse pusiste puso pusimos pusisteis pusieron',
    poder: 'pude pudiste pudo pudimos pudisteis pudieron', venir: 'vine viniste vino vinimos vinisteis vinieron',
    decir: 'dije dijiste dijo dijimos dijisteis dijeron', ver: 'vi viste vio vimos visteis vieron',
    leer: 'leí leíste leyó leímos leísteis leyeron', dar: 'di diste dio dimos disteis dieron',
  };
  const INDEF_THIRD = {dormir: 'durm', pedir: 'pid', sentir: 'sint', repetir: 'repit', seguir: 'sigu', preferir: 'prefir'};
  function indef(v) {
    if (INDEF_IRR[v]) return INDEF_IRR[v].split(' ');
    const f = INDEF_END[group(v)].map(e => stem(v) + e);
    if (v.endsWith('car')) f[0] = v.slice(0, -3) + 'qué';
    else if (v.endsWith('gar')) f[0] = v.slice(0, -3) + 'gué';
    else if (v.endsWith('zar')) f[0] = v.slice(0, -3) + 'cé';
    if (INDEF_THIRD[v]) { f[2] = INDEF_THIRD[v] + 'ió'; f[5] = INDEF_THIRD[v] + 'ieron' }
    return f;
  }
  const indefNote = (v, i) => INDEF_IRR[v] ? `${v} в indefinido неправильный, формы нужно запомнить: ${indef(v).join(', ')}.`
    : i === 0 && /[cgz]ar$/.test(v) ? `У yo меняется написание, чтобы сохранить звук: ${indef(v)[0]}.`
    : INDEF_THIRD[v] && [2, 5].includes(i) ? `У él и ellos основа меняется: ${indef(v)[2]}, ${indef(v)[5]}.`
    : `Правильный глагол: основа ${stem(v)}- и окончание ${indef(v)[i].slice(stem(v).length)}.`;

  // ---- pretérito imperfecto ----
  const IMPERF_END = {ar: ['aba', 'abas', 'aba', 'ábamos', 'abais', 'aban'], er: ['ía', 'ías', 'ía', 'íamos', 'íais', 'ían']};
  const IMPERF_IRR = {ser: 'era eras era éramos erais eran', ir: 'iba ibas iba íbamos ibais iban', ver: 'veía veías veía veíamos veíais veían'};
  const imperf = v => IMPERF_IRR[v] ? IMPERF_IRR[v].split(' ') : IMPERF_END[group(v)].map(e => stem(v) + e);
  const imperfNote = v => IMPERF_IRR[v] ? `${v} — один из трёх неправильных глаголов в imperfecto (ser, ir, ver): ${imperf(v).join(', ')}.` : `Основа ${stem(v)}- и окончание ${group(v) === 'ar' ? '-aba' : '-ía'} по лицам.`;

  // ---- ir a + infinitivo ----
  const IR = ['voy', 'vas', 'va', 'vamos', 'vais', 'van'];
  const future = () => IR.map(f => `${f} a`);

  // ---- reflexive verbs in the present ----
  const PRON = ['me', 'te', 'se', 'nos', 'os', 'se'];
  // [infinitive, six present forms of the verb without the pronoun, complement, gloss, stem note]
  const reflexive = [
    ['levantarse', 'levanto levantas levanta levantamos levantáis levantan', 'temprano', 'вставать рано', ''],
    ['ducharse', 'ducho duchas ducha duchamos ducháis duchan', 'por la mañana', 'принимать душ утром', ''],
    ['acostarse', 'acuesto acuestas acuesta acostamos acostáis acuestan', 'tarde', 'ложиться поздно', 'Под ударением o → ue: acuesto, acuestas, acuesta, acuestan.'],
    ['despertarse', 'despierto despiertas despierta despertamos despertáis despiertan', 'a las siete', 'просыпаться в семь', 'Под ударением e → ie: despierto, despiertas, despierta, despiertan.'],
    ['vestirse', 'visto vistes viste vestimos vestís visten', 'rápido', 'быстро одеваться', 'Под ударением e → i: visto, vistes, viste, visten.'],
    ['quedarse', 'quedo quedas queda quedamos quedáis quedan', 'en casa', 'оставаться дома', ''],
    ['sentarse', 'siento sientas sienta sentamos sentáis sientan', 'cerca de la ventana', 'садиться у окна', 'Под ударением e → ie: siento, sientas, sienta, sientan.'],
    ['irse', 'voy vas va vamos vais van', 'pronto', 'уходить пораньше', 'Irse спрягается как ir: me voy, te vas, se va…'],
    ['lavarse', 'lavo lavas lava lavamos laváis lavan', 'las manos', 'мыть руки', ''],
    ['preocuparse', 'preocupo preocupas preocupa preocupamos preocupáis preocupan', 'demasiado', 'слишком переживать', ''],
  ].map(([v, f, comp, ru, note]) => ({v, bare: f.split(' '), comp, ru, note, forms: f.split(' ').map((x, i) => `${PRON[i]} ${x}`)}));

  const markers = {
    perf: ['Hoy', 'Esta mañana', 'Esta semana', 'Este mes', 'Este año'],
    indef: ['Ayer', 'Anoche', 'El sábado pasado', 'La semana pasada', 'En 2019', 'Hace dos días'],
    imperf: ['Antes', 'En aquella época', 'Todos los veranos', 'Cada domingo', 'Hace años'],
    fut: ['Mañana', 'Esta noche', 'El lunes que viene', 'La semana que viene', 'Pronto'],
    reflex: ['Normalmente', 'Entre semana', 'Todos los días', 'Casi siempre'],
  };

  const tenses = {
    perf: {forms: perf, label: 'Pretérito perfecto', why: m => `«${m}» — отрезок времени, который ещё не закончился. Для действий внутри него в Испании говорят pretérito perfecto: haber + причастие.`,
      note: (v, i) => `Haber по лицу (${HABER[i]}) + причастие ${participle(v)}${PARTICIPLE[v] ? ' — у этого глагола оно неправильное' : ''}.`},
    indef: {forms: indef, label: 'Pretérito indefinido', why: m => `«${m}» — законченный момент в прошлом, который уже никак не связан с сейчас. Нужен pretérito indefinido.`, note: indefNote},
    imperf: {forms: imperf, label: 'Pretérito imperfecto', why: m => `«${m}» — речь о привычке или фоне в прошлом, а не о разовом событии. Нужен imperfecto.`, note: imperfNote},
    fut: {forms: future, label: 'Ir a + infinitivo', why: m => `«${m}» — план на будущее. Самый частый способ сказать об этом: ir a + инфинитив.`,
      note: (v, i) => `Ir спрягается по лицу (${IR[i]}), после него обязательно a, затем инфинитив ${v}.`},
  };

  // Theory shown before practice and in the «Почему так» sheet.
  const lessons = {
    perf: {title: 'Pretérito perfecto: he comido', intro: 'Прошедшее время для периода, который ещё длится: сегодня, на этой неделе, в этом году. В Испании это самое частое прошедшее время в разговоре.',
      table: {head: ['Кто', 'haber + причастие'], rows: HABER.map((h, i) => [people[i], `${h} ${['trabajado', 'comido', 'vivido', 'hablado', 'salido', 'visto'][i]}`])},
      rows: [['-ar → -ado', 'trabajar → trabajado, hablar → hablado', 'Hoy he trabajado en casa.', 'Сегодня я работал дома.'],
        ['-er / -ir → -ido', 'comer → comido, vivir → vivido', 'Esta semana hemos comido fuera.', 'На этой неделе мы ели не дома.'],
        ['Неправильные', 'hecho, visto, escrito, puesto, vuelto, abierto, dicho', '¿Has visto mis llaves?', 'Ты видел мои ключи?']],
      note: 'Haber и причастие не разделяются: «He ya comido» — ошибка, правильно «Ya he comido».'},
    indef: {title: 'Pretérito indefinido: comí', intro: 'Законченное действие в прошлом с конкретным моментом: вчера, в прошлую субботу, в 2019 году.',
      table: {head: ['Кто', '-ar', '-er / -ir'], rows: people.map((p, i) => [p, '-' + INDEF_END.ar[i], '-' + INDEF_END.er[i]])},
      rows: [['Маркеры', 'ayer, anoche, el sábado pasado, en 2019, hace dos días', 'Ayer comí paella.', 'Вчера я ел паэлью.'],
        ['Частые неправильные', 'fui, hice, tuve, estuve, pude, puse, vine, dije', 'El sábado fuimos a la playa.', 'В субботу мы ездили на пляж.'],
        ['Написание у yo', 'busqué, llegué, pagué, empecé', 'Llegué tarde al trabajo.', 'Я опоздал на работу.']],
      note: 'Ser и ir в indefinido совпадают: fui — и «я был», и «я ходил». Смысл понятен из контекста.'},
    imperf: {title: 'Pretérito imperfecto: comía', intro: 'Прошедшее время для привычек, повторов и фона: «раньше я жил…», «каждое лето мы ездили…».',
      table: {head: ['Кто', '-ar', '-er / -ir'], rows: people.map((p, i) => [p, '-' + IMPERF_END.ar[i], '-' + IMPERF_END.er[i]])},
      rows: [['Привычка', 'antes, siempre, todos los veranos, cada domingo', 'Antes vivía en Moscú.', 'Раньше я жил в Москве.'],
        ['Фон для события', 'imperfecto описывает обстановку, indefinido — что случилось', 'Leía cuando llamaste.', 'Я читал, когда ты позвонил.'],
        ['Всего три исключения', 'ser → era, ir → iba, ver → veía', 'De pequeño iba al colegio a pie.', 'В детстве я ходил в школу пешком.']],
      note: 'Сравните: Ayer comí paella — один раз. Antes comía paella cada domingo — привычка.'},
    fut: {title: 'Ir a + infinitivo: voy a comer', intro: 'Самый простой и частый способ говорить о планах. Спрягается только ir, второй глагол остаётся в инфинитиве.',
      table: {head: ['Кто', 'ir a + инфинитив'], rows: IR.map((f, i) => [people[i], `${f} a ${['trabajar', 'comer', 'salir', 'viajar', 'cenar', 'volver'][i]}`])},
      rows: [['План', 'mañana, esta noche, la semana que viene', 'Mañana voy a trabajar en casa.', 'Завтра я буду работать дома.'],
        ['Намерение', 'то, что решено сейчас', 'Vamos a buscar piso.', 'Мы собираемся искать квартиру.']],
      note: 'Предлог a обязателен: «Voy comer» — ошибка. С артиклем el он сливается только перед существительным: voy al médico.'},
    reflex: {title: 'Возвратные глаголы: me levanto', intro: 'Глаголы с -se в словаре: levantarse, ducharse, acostarse. Местоимение показывает, кто делает действие с самим собой, и стоит перед глаголом.',
      table: {head: ['Кто', 'Местоимение', 'levantarse'], rows: people.map((p, i) => [p, PRON[i], `${PRON[i]} ${reflexive[0].bare[i]}`])},
      rows: [['Порядок', 'местоимение + спрягаемый глагол', 'Me levanto a las siete.', 'Я встаю в семь.'],
        ['Смена основы сохраняется', 'acostarse → me acuesto, despertarse → me despierto', 'Los niños se acuestan tarde.', 'Дети ложатся поздно.'],
        ['С инфинитивом', '-se присоединяется к концу', 'Voy a ducharme.', 'Я пойду в душ.']],
      note: 'Без местоимения смысл меняется: levanto la mesa — «поднимаю стол», me levanto — «встаю».'},
  };

  const skills = {
    perf: ['Pretérito perfecto', 'hoy he comido, esta semana he trabajado'],
    indef: ['Pretérito indefinido', 'ayer comí, el sábado fui'],
    imperf: ['Pretérito imperfecto', 'antes vivía, siempre comía'],
    fut: ['Ir a + infinitivo', 'mañana voy a trabajar'],
    reflex: ['Возвратные глаголы', 'me levanto, te duchas, se acuesta'],
  };

  return {people, verbs, reflexive, markers, tenses, lessons, skills, forms: {perf, indef, imperf, fut: future}, pronouns: PRON};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = vueltaTenses;
