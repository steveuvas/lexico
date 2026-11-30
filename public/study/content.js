// Phrase material for the generator. Each bank is combined with subjects and persons at runtime,
// so one entry yields many distinct sentences.
const vueltaContent = (() => {
  const skills = {
    'pres-reg': ['Правильные глаголы', 'Presente: -ar, -er, -ir'],
    'pres-go': ['Глаголы на -go', 'salgo, pongo, hago, tengo'],
    'pres-ie': ['Смена e → ie', 'quiero, pienso, empiezo'],
    'pres-ue': ['Смена o → ue', 'puedo, vuelvo, duermo'],
    'pres-i': ['Смена e → i', 'pido, repito, sigo'],
    'pres-zco': ['Формы на -zco', 'conozco, conduzco'],
    'pres-irr': ['Неправильные глаголы', 'soy, voy, doy, sé, veo'],
    vosotros: ['Форма vosotros', 'trabajáis, tenéis, vivís'],
    usted: ['Usted и ustedes', 'вежливое «вы» — 3-е лицо'],
    'ser-estar': ['Ser или estar', 'кто/какой против где/как'],
    'hay-estar': ['Hay или está', 'есть ли вообще против где именно'],
    gustar: ['Gustar', 'me gusta / me gustan, le / les'],
    'tener-exp': ['Tener + ощущение', 'tengo sed, hambre, prisa'],
    gender: ['Род существительных', 'el / la, un / una'],
    'gender-exc': ['Исключения рода', 'el problema, la mano, el día'],
    poss: ['Притяжательные', 'mi / mío, nuestro / vuestro'],
    'prep-place': ['Где, куда, откуда', 'en, a, de'],
    'prep-contr': ['al и del', 'a + el, de + el'],
    'por-para': ['Por или para', 'причина и маршрут против цели'],
    accents: ['Ударения', 'á é í ó ú'],
    vocab: ['Слова', 'ваш словарь'],
    listening: ['На слух', 'понимание речи'],
    'word-order': ['Порядок слов', 'сборка фразы'],
    situations: ['Ситуации', 'жизнь в Испании'],
  };

  // [label, gender m/f/x, number s/p, person index, ru]
  const subjects = [
    ['Yo', 'x', 's', 0, 'я'], ['Tú', 'x', 's', 1, 'ты'],
    ['Ana', 'f', 's', 2, 'Ана'], ['Pablo', 'm', 's', 2, 'Пабло'], ['Mi hermana', 'f', 's', 2, 'моя сестра'], ['El jefe', 'm', 's', 2, 'начальник'], ['Mi vecino', 'm', 's', 2, 'мой сосед'], ['Usted', 'x', 's', 2, 'вы (вежливо)'],
    ['Nosotros', 'm', 'p', 3, 'мы'], ['Ana y yo', 'f', 'p', 3, 'мы с Аной'], ['Mi pareja y yo', 'm', 'p', 3, 'мы с партнёром'],
    ['Vosotros', 'm', 'p', 4, 'вы'], ['Tú y Pablo', 'm', 'p', 4, 'вы с Пабло'], ['Vosotras', 'f', 'p', 4, 'вы (девушки)'],
    ['Ellos', 'm', 'p', 5, 'они'], ['Mis padres', 'm', 'p', 5, 'мои родители'], ['Los vecinos', 'm', 'p', 5, 'соседи'], ['Ana y Lucía', 'f', 'p', 5, 'Ана и Лусия'], ['Ustedes', 'x', 'p', 5, 'вы (вежливо, мн.)'],
  ];

  const tails = ['', '', '', ' hoy', ' todos los días', ' los lunes', ' por la mañana', ' ahora', ' a veces'];

  // verb: [[complement, Russian gloss], ...]; glosses are infinitive phrases shown under the sentence.
  const verbs = {
    trabajar: [['en una oficina', 'работать в офисе'], ['desde casa', 'работать из дома'], ['los sábados', 'работать по субботам']],
    hablar: [['por teléfono', 'говорить по телефону'], ['con la vecina', 'разговаривать с соседкой'], ['un poco de español', 'немного говорить по-испански']],
    estudiar: [['español', 'учить испанский'], ['por la noche', 'заниматься вечером']],
    comprar: [['fruta en el mercado', 'покупать фрукты на рынке'], ['el pan', 'покупать хлеб']],
    llegar: [['tarde', 'опаздывать'], ['a las nueve', 'приходить в девять']],
    llamar: [['a su madre', 'звонить маме'], ['al médico', 'звонить врачу']],
    tomar: [['un café', 'пить кофе'], ['el autobús', 'ездить на автобусе']],
    pagar: [['con tarjeta', 'платить картой'], ['el alquiler', 'платить за аренду']],
    escuchar: [['música', 'слушать музыку'], ['la radio', 'слушать радио']],
    cocinar: [['paella', 'готовить паэлью'], ['para todos', 'готовить на всех']],
    buscar: [['piso', 'искать квартиру'], ['trabajo', 'искать работу']],
    descansar: [['el domingo', 'отдыхать в воскресенье']],
    comer: [['en casa', 'есть дома'], ['a las dos', 'обедать в два']],
    beber: [['agua', 'пить воду'], ['vino tinto', 'пить красное вино']],
    leer: [['el periódico', 'читать газету'], ['en el metro', 'читать в метро']],
    aprender: [['español', 'учить испанский'], ['a conducir', 'учиться водить']],
    correr: [['por el parque', 'бегать в парке']],
    vender: [['el coche', 'продавать машину']],
    vivir: [['en Madrid', 'жить в Мадриде'], ['cerca del centro', 'жить рядом с центром'], ['con mi pareja', 'жить с партнёром']],
    escribir: [['un mensaje', 'писать сообщение'], ['correos', 'писать письма по почте']],
    abrir: [['la ventana', 'открывать окно'], ['la tienda a las nueve', 'открывать магазин в девять']],
    subir: [['en ascensor', 'подниматься на лифте']],
    tener: [['dos hermanos', 'иметь двух братьев'], ['mucho trabajo', 'иметь много работы'], ['clase a las diez', 'иметь занятие в десять']],
    hacer: [['la compra', 'закупаться продуктами'], ['la cena', 'готовить ужин'], ['deporte', 'заниматься спортом']],
    salir: [['de casa a las ocho', 'выходить из дома в восемь'], ['con amigos', 'гулять с друзьями'], ['del trabajo tarde', 'поздно уходить с работы']],
    poner: [['la mesa', 'накрывать на стол'], ['la radio', 'включать радио'], ['las llaves en la mesa', 'класть ключи на стол']],
    traer: [['el pan', 'приносить хлеб'], ['vino a la cena', 'приносить вино на ужин']],
    venir: [['en metro', 'приезжать на метро'], ['a clase', 'приходить на занятие']],
    decir: [['la verdad', 'говорить правду'], ['hola a los vecinos', 'здороваться с соседями']],
    ir: [['al mercado', 'ходить на рынок'], ['al gimnasio', 'ходить в спортзал'], ['en bici', 'ездить на велосипеде']],
    querer: [['un café', 'хотеть кофе'], ['descansar', 'хотеть отдохнуть'], ['vivir en Valencia', 'хотеть жить в Валенсии']],
    poder: [['venir mañana', 'мочь прийти завтра'], ['aparcar aquí', 'мочь парковаться здесь']],
    pensar: [['en el viaje', 'думать о поездке']],
    empezar: [['a trabajar a las nueve', 'начинать работать в девять'], ['el curso en octubre', 'начинать курс в октябре']],
    cerrar: [['la ventana', 'закрывать окно'], ['la tienda a las diez', 'закрывать магазин в десять']],
    entender: [['la pregunta', 'понимать вопрос'], ['el menú', 'понимать меню']],
    preferir: [['el tren', 'предпочитать поезд'], ['el té', 'предпочитать чай']],
    perder: [['el autobús', 'опаздывать на автобус'], ['las gafas', 'терять очки']],
    volver: [['a casa en tren', 'возвращаться домой на поезде'], ['tarde', 'поздно возвращаться']],
    dormir: [['ocho horas', 'спать восемь часов'], ['mal', 'плохо спать']],
    encontrar: [['piso', 'находить квартиру'], ['las llaves', 'находить ключи']],
    jugar: [['al fútbol', 'играть в футбол'], ['al pádel', 'играть в падел']],
    recordar: [['la dirección', 'помнить адрес']],
    almorzar: [['a las dos', 'обедать в два']],
    pedir: [['un café con leche', 'заказывать кофе с молоком'], ['la cuenta', 'просить счёт'], ['ayuda', 'просить помощи']],
    repetir: [['la pregunta', 'повторять вопрос']],
    seguir: [['las instrucciones', 'следовать инструкциям'], ['recto', 'идти прямо']],
    conocer: [['Madrid', 'знать Мадрид'], ['a la vecina', 'быть знакомым с соседкой']],
    conducir: [['con cuidado', 'водить осторожно'], ['al trabajo', 'ездить на работу на машине']],
    saber: [['nadar', 'уметь плавать'], ['la respuesta', 'знать ответ'], ['cocinar', 'уметь готовить']],
    ver: [['una serie', 'смотреть сериал'], ['el mar desde casa', 'видеть море из дома']],
    dar: [['un paseo', 'гулять'], ['las gracias', 'благодарить']],
  };

  // [template with {S}, verb, adjective/complement with @ for agreement, gloss, why]
  const serEstar = [
    ['{S} ___ en casa.', 'estar', '', 'находиться дома', 'Где кто-то находится — estar.'],
    ['{S} ___ en el trabajo.', 'estar', '', 'быть на работе', 'Местоположение человека — estar.'],
    ['{S} ___ cansad@.', 'estar', '', 'быть уставшим', 'Усталость — состояние сейчас, поэтому estar.'],
    ['{S} ___ de vacaciones.', 'estar', '', 'быть в отпуске', 'Estar de vacaciones — временное положение дел.'],
    ['{S} ___ list@ para salir.', 'estar', '', 'быть готовым выйти', 'Estar listo — «готов». С ser listo значит «умный».'],
    ['{S} ___ enfadad@ con el casero.', 'estar', '', 'сердиться на арендодателя', 'Эмоция в моменте — estar.'],
    ['{S} ___ de Valencia.', 'ser', '', 'быть из Валенсии', 'Происхождение — ser de.'],
    ['{S} ___ médic@.', 'ser', '', 'быть врачом', 'Профессия — ser, без артикля.'],
    ['{S} ___ muy simpátic@.', 'ser', '', 'быть очень приятным человеком', 'Черта характера — ser.'],
    ['{S} ___ muy list@.', 'ser', '', 'быть очень умным', 'Ser listo — «умный». С estar значит «готов».'],
    ['{S} ___ alt@.', 'ser', '', 'быть высоким', 'Внешность и постоянный признак — ser.'],
  ];

  // [sentence with ___, answers, ru, why, unit, lesson]
  const prepositions = [
    ['Vivo ___ Valencia.', ['en'], 'Я живу в Валенсии.', 'Место, где что-то происходит, — en.', 'en-place', 'place'],
    ['Trabajamos ___ una oficina pequeña.', ['en'], 'Мы работаем в маленьком офисе.', 'Где? — en.', 'en-place', 'place'],
    ['Las llaves están ___ la mesa.', ['en'], 'Ключи на столе.', 'En — и «в», и «на»: место без движения.', 'en-place', 'place'],
    ['Mañana voy ___ Sevilla.', ['a'], 'Завтра я еду в Севилью.', 'Куда? — a.', 'a-dir', 'place'],
    ['Los niños van ___ la escuela.', ['a'], 'Дети идут в школу.', 'Направление движения — a.', 'a-dir', 'place'],
    ['¿Vamos ___ la playa?', ['a'], 'Пойдём на пляж?', 'Ir a + место назначения.', 'a-dir', 'place'],
    ['Voy ___ médico a las cinco.', ['al'], 'Я иду к врачу в пять.', 'A + el сливаются в al.', 'al', 'contraction'],
    ['Llegamos ___ aeropuerto tarde.', ['al'], 'Мы приезжаем в аэропорт поздно.', 'Llegar a + el = llegar al.', 'al', 'contraction'],
    ['Vamos ___ cine el sábado.', ['al'], 'В субботу мы идём в кино.', 'A + el cine = al cine.', 'al', 'contraction'],
    ['Salgo ___ trabajo a las seis.', ['del'], 'Я ухожу с работы в шесть.', 'De + el сливаются в del.', 'del', 'contraction'],
    ['Vengo ___ supermercado.', ['del'], 'Я иду из супермаркета.', 'De + el supermercado = del supermercado.', 'del', 'contraction'],
    ['Somos ___ Rusia.', ['de'], 'Мы из России.', 'Откуда? — de.', 'de-origin', 'place'],
    ['El tren llega ___ Barcelona.', ['de'], 'Поезд прибывает из Барселоны.', 'Исходная точка — de.', 'de-origin', 'place'],
    ['Voy al trabajo ___ metro.', ['en'], 'Я езжу на работу на метро.', 'Транспорт — en, без артикля.', 'en-transport', 'transport'],
    ['Viajamos ___ tren.', ['en'], 'Мы путешествуем на поезде.', 'En tren, en coche, en metro.', 'en-transport', 'transport'],
    ['Voy ___ pie.', ['a'], 'Я иду пешком.', 'Устойчивое выражение — a pie.', 'a-pie', 'transport'],
    ['Este regalo es ___ Rita.', ['para'], 'Этот подарок для Риты.', 'Получатель — para.', 'para', 'purpose'],
    ['Estudio español ___ trabajar en Madrid.', ['para'], 'Я учу испанский, чтобы работать в Мадриде.', 'Цель — para + инфинитив.', 'para', 'purpose'],
    ['Necesito el informe ___ el lunes.', ['para'], 'Мне нужен отчёт к понедельнику.', 'Срок — para.', 'para', 'purpose'],
    ['Paseamos ___ el parque.', ['por'], 'Мы гуляем по парку.', 'Движение по пространству — por.', 'por', 'purpose'],
    ['Gracias ___ la ayuda.', ['por'], 'Спасибо за помощь.', 'Причина благодарности — por.', 'por', 'purpose'],
    ['Pago diez euros ___ la entrada.', ['por'], 'Я плачу десять евро за билет.', 'Обмен, цена — por.', 'por', 'purpose'],
    ['Hablo con mi madre ___ teléfono.', ['por'], 'Я говорю с мамой по телефону.', 'Способ связи — por.', 'por', 'purpose'],
    ['Llego tarde ___ el tráfico.', ['por'], 'Я опаздываю из-за пробок.', 'Причина — por.', 'por', 'purpose'],
    ['Estoy contento ___ el piso.', ['con'], 'Я доволен квартирой.', 'Estar contento con — быть довольным чем-то.', 'con', 'contento'],
    ['Un café ___ leche, por favor.', ['con'], 'Кофе с молоком, пожалуйста.', 'Café con leche — с чем? con.', 'con', 'contento'],
  ];

  // [es, plural, gender, ru, ru gender m/f/n, ru plural, exception]
  const nouns = [
    ['llave', 'llaves', 'f', 'ключ', 'm', 'ключи', 0], ['libro', 'libros', 'm', 'книга', 'f', 'книги', 0],
    ['casa', 'casas', 'f', 'дом', 'm', 'дома', 0], ['coche', 'coches', 'm', 'машина', 'f', 'машины', 0],
    ['bolso', 'bolsos', 'm', 'сумка', 'f', 'сумки', 0], ['mesa', 'mesas', 'f', 'стол', 'm', 'столы', 0],
    ['piso', 'pisos', 'm', 'квартира', 'f', 'квартиры', 0], ['maleta', 'maletas', 'f', 'чемодан', 'm', 'чемоданы', 0],
    ['móvil', 'móviles', 'm', 'телефон', 'm', 'телефоны', 0], ['bici', 'bicis', 'f', 'велосипед', 'm', 'велосипеды', 0],
    ['ciudad', 'ciudades', 'f', 'город', 'm', 'города', 0], ['canción', 'canciones', 'f', 'песня', 'f', 'песни', 0],
    ['calle', 'calles', 'f', 'улица', 'f', 'улицы', 0], ['viaje', 'viajes', 'm', 'поездка', 'f', 'поездки', 0],
    ['leche', 'leches', 'f', 'молоко', 'n', 'молоко', 0], ['noche', 'noches', 'f', 'ночь', 'f', 'ночи', 0],
    ['problema', 'problemas', 'm', 'проблема', 'f', 'проблемы', 1], ['tema', 'temas', 'm', 'тема', 'f', 'темы', 1],
    ['mapa', 'mapas', 'm', 'карта', 'f', 'карты', 1], ['día', 'días', 'm', 'день', 'm', 'дни', 1],
    ['idioma', 'idiomas', 'm', 'язык', 'm', 'языки', 1], ['programa', 'programas', 'm', 'программа', 'f', 'программы', 1],
    ['mano', 'manos', 'f', 'рука', 'f', 'руки', 1], ['foto', 'fotos', 'f', 'фото', 'n', 'фото', 1],
    ['moto', 'motos', 'f', 'мотоцикл', 'm', 'мотоциклы', 1], ['radio', 'radios', 'f', 'радио', 'n', 'радио', 1],
  ];
  const genderWhy = {
    problema: 'Слова на -ma греческого происхождения — мужского рода: el problema, el tema, el programa.',
    tema: 'Tema — мужской род, как problema и programa.', programa: 'Programa — мужской род, как problema.',
    mapa: 'Mapa — исключение: на -a, но мужского рода.', día: 'Día — исключение: на -a, но мужского рода.',
    idioma: 'Idioma — мужской род, как problema.', mano: 'Mano — исключение: на -o, но женского рода.',
    foto: 'Foto — сокращение от la fotografía, поэтому женский род.', moto: 'Moto — сокращение от la motocicleta.',
    radio: 'Radio — сокращение от la radiodifusión, женский род.', ciudad: 'Слова на -dad — женского рода.',
    canción: 'Слова на -ción — женского рода.', leche: 'Leche — женский род, хотя по-русски «молоко» среднего.',
    noche: 'Noche — женский род.', calle: 'Calle — женский род, как и «улица».', viaje: 'Viaje — мужской род: слова на -aje мужские.',
    llave: 'Llave — женский род, хотя «ключ» по-русски мужской.', coche: 'Coche — мужской род.', móvil: 'Móvil — мужской род.',
  };

  const possForms = {
    short: [['mi', 'mis'], ['tu', 'tus'], ['su', 'sus'], ['nuestro', 'nuestra', 'nuestros', 'nuestras'], ['vuestro', 'vuestra', 'vuestros', 'vuestras'], ['su', 'sus']],
    long: [['mío', 'mía', 'míos', 'mías'], ['tuyo', 'tuya', 'tuyos', 'tuyas'], null, ['nuestro', 'nuestra', 'nuestros', 'nuestras'], ['vuestro', 'vuestra', 'vuestros', 'vuestras'], null],
    ru: [['мой', 'моя', 'моё', 'мои'], ['твой', 'твоя', 'твоё', 'твои'], null, ['наш', 'наша', 'наше', 'наши'], ['ваш', 'ваша', 'ваше', 'ваши'], null],
  };
  const possOwners = [[0, 'я'], [1, 'ты'], [2, 'Пабло', 'de Pablo'], [2, 'Ана', 'de Ana'], [3, 'мы'], [4, 'вы'], [5, 'мои соседи', 'de mis vecinos']];
  const places = [['aquí', 'здесь'], ['allí', 'там'], ['en el salón', 'в гостиной'], ['en la entrada', 'в прихожей']];

  // [sentence, answers, ru, why]
  const hayEstar = [
    ['___ una farmacia cerca.', ['hay'], 'Рядом есть аптека.', 'Сообщаем, что что-то существует, — hay + un/una.'],
    ['La farmacia ___ cerca.', ['está'], 'Аптека рядом.', 'Известный предмет с la — где он? está.'],
    ['¿___ un cajero por aquí?', ['hay'], 'Здесь есть банкомат?', 'Есть ли вообще? — hay.'],
    ['¿Dónde ___ el baño?', ['está'], 'Где туалет?', 'Конкретный предмет с el — está.'],
    ['En mi calle ___ dos bares.', ['hay'], 'На моей улице два бара.', 'Количество + существительное — hay.'],
    ['Las llaves ___ en el bolso.', ['están'], 'Ключи в сумке.', 'Las llaves — конкретные, множественное число: están.'],
    ['___ mucha gente en el metro.', ['hay'], 'В метро много людей.', 'Mucha gente — неопределённое количество: hay.'],
    ['El supermercado ___ al lado del banco.', ['está'], 'Супермаркет рядом с банком.', 'El supermercado — конкретный: está.'],
    ['¿___ leche en la nevera?', ['hay'], 'В холодильнике есть молоко?', 'Есть ли вообще? — hay, без артикля.'],
    ['Mis padres ___ en Valencia.', ['están'], 'Мои родители в Валенсии.', 'Люди и их местоположение — estar.'],
  ];

  const gustarOwners = [['A mí me', 'Мне', 'me'], ['A ti te', 'Тебе', 'te'], ['A Ana le', 'Ане', 'le'], ['A nosotros nos', 'Нам', 'nos'], ['A vosotros os', 'Вам', 'os'], ['A mis padres les', 'Моим родителям', 'les']];
  const gustarThings = [['el café', 'кофе', 's'], ['el fútbol', 'футбол', 's'], ['la música clásica', 'классическая музыка', 's'], ['bailar', 'танцевать', 's'], ['viajar en tren', 'путешествовать на поезде', 's'], ['el queso manchego', 'манчего', 's'], ['los perros', 'собаки', 'p'], ['las series españolas', 'испанские сериалы', 'p'], ['los lunes', 'понедельники', 'p'], ['las fresas', 'клубника', 'p']];

  const tenerExp = {
    hambre: ['Я хочу есть.', 'Ты хочешь есть?', 'Он хочет есть.', 'Мы хотим есть.', 'Вы хотите есть?', 'Они хотят есть.'],
    sed: ['Я хочу пить.', 'Ты хочешь пить?', 'Он хочет пить.', 'Мы хотим пить.', 'Вы хотите пить?', 'Они хотят пить.'],
    frío: ['Мне холодно.', 'Тебе холодно?', 'Ему холодно.', 'Нам холодно.', 'Вам холодно?', 'Им холодно.'],
    calor: ['Мне жарко.', 'Тебе жарко?', 'Ему жарко.', 'Нам жарко.', 'Вам жарко?', 'Им жарко.'],
    prisa: ['Я спешу.', 'Ты спешишь?', 'Он спешит.', 'Мы спешим.', 'Вы спешите?', 'Они спешат.'],
    sueño: ['Я хочу спать.', 'Ты хочешь спать?', 'Он хочет спать.', 'Мы хотим спать.', 'Вы хотите спать?', 'Они хотят спать.'],
    razón: ['Я прав.', 'Ты прав.', 'Он прав.', 'Мы правы.', 'Вы правы.', 'Они правы.'],
    miedo: ['Мне страшно.', 'Тебе страшно?', 'Ему страшно.', 'Нам страшно.', 'Вам страшно?', 'Им страшно.'],
  };
  const pronouns = ['yo', 'tú', 'él', 'nosotros', 'vosotros', 'ellos'];

  // Situations: steps run in order. type choice | tiles | write; say = line read aloud.
  const situations = {
    bar: {title: 'В баре', place: 'Bar La Esquina', steps: [
      {who: 'Camarero', es: 'Hola, ¿qué te pongo?', ru: 'Привет, что тебе подать?', task: 'Выберите естественный заказ.', type: 'choice', choices: ['Un café con leche, por favor.', 'Soy un café con leche.', 'Tengo un café con leche.'], why: 'В баре заказ — просто название и por favor. Можно и «¿Me pones un café?».'},
      {who: 'Camarero', es: '¿Algo más?', ru: 'Что-нибудь ещё?', task: 'Соберите ответ: «Больше ничего, спасибо».', type: 'tiles', answer: 'Nada más, gracias', extra: ['también', 'algo'], why: 'Nada más — «больше ничего». Отрицание в испанском стоит в начале.'},
      {who: 'Вы', es: '', ru: 'Пора платить.', task: 'Как попросить счёт у стойки?', type: 'choice', choices: ['¿Me cobras, por favor?', '¿Me pagas, por favor?', '¿Cuánto eres?'], why: 'Cobrar — брать деньги (это делает официант). Pagar — платить самому.'},
      {who: 'Camarero', es: 'Son tres con cincuenta.', ru: '', task: 'Послушайте и выберите сумму.', type: 'choice', say: true, choices: ['3,50 €', '13,50 €', '3,15 €'], why: 'Tres con cincuenta — три евро пятьдесят. Con соединяет евро и центы.'},
    ]},
    renfe: {title: 'На вокзале', place: 'Madrid Puerta de Atocha', steps: [
      {who: 'Taquilla', es: 'Buenos días, ¿adónde va?', ru: 'Добрый день, куда едете?', task: 'Соберите: «Один билет до Толедо, пожалуйста».', type: 'tiles', answer: 'Un billete para Toledo, por favor', extra: ['a', 'en'], why: 'Билет куда-то — un billete para + город.'},
      {who: 'Taquilla', es: '¿Ida y vuelta?', ru: 'Туда и обратно?', task: 'Ответьте: «Только туда, спасибо».', type: 'choice', choices: ['Solo ida, gracias.', 'Solo vuelta, gracias.', 'Sí, ida.'], why: 'Ida — туда, vuelta — обратно.'},
      {who: 'Вы', es: '', ru: 'Нужно узнать путь.', task: 'Спросите, с какого пути отправляется поезд.', type: 'choice', choices: ['¿De qué vía sale el tren?', '¿Dónde es el tren?', '¿Qué vía está el tren?'], why: 'Vía — путь на вокзале. Поезд «выходит» с пути: salir de.'},
      {who: 'Megafonía', es: 'El tren con destino Toledo sale de la vía cuatro.', ru: '', task: 'Послушайте объявление. Какой путь?', type: 'choice', say: true, choices: ['4', '14', '2'], why: 'Vía cuatro — путь 4. Con destino — «следующий до».'},
    ]},
    farmacia: {title: 'В аптеке', place: 'Farmacia', steps: [
      {who: 'Farmacéutica', es: 'Hola, ¿qué necesita?', ru: 'Здравствуйте, что вам нужно?', task: 'Скажите: «У меня болит голова».', type: 'write', answers: ['Me duele la cabeza', 'Tengo dolor de cabeza'], why: 'Doler работает как gustar: me duele la cabeza — «мне болит голова».'},
      {who: 'Farmacéutica', es: '¿Desde cuándo?', ru: 'С какого времени?', task: 'Ответьте: «Со вчерашнего дня».', type: 'choice', choices: ['Desde ayer.', 'Para ayer.', 'Por ayer.'], why: 'Desde — начиная с какого-то момента.'},
      {who: 'Farmacéutica', es: '¿Tiene alergia a algún medicamento?', ru: 'У вас есть аллергия на лекарства?', task: 'Ответьте: «Нет, ни на какое».', type: 'choice', choices: ['No, a ninguno.', 'No, estoy alergia.', 'No tengo ningún.'], why: 'Ninguno без существительного; перед существительным — ningún.'},
      {who: 'Farmacéutica', es: 'Tómese una pastilla cada ocho horas.', ru: '', task: 'Послушайте. Как принимать?', type: 'choice', say: true, choices: ['Таблетка каждые 8 часов', '8 таблеток в день', 'Одна таблетка в 8 часов'], why: 'Cada ocho horas — каждые восемь часов.'},
    ]},
    piso: {title: 'Аренда квартиры', place: 'Звонок по объявлению на Idealista', steps: [
      {who: 'Casero', es: 'Hola, ¿llamas por el piso?', ru: 'Привет, ты звонишь по поводу квартиры?', task: 'Спросите, свободна ли она ещё.', type: 'choice', choices: ['Sí, ¿todavía está disponible?', 'Sí, ¿todavía es disponible?', 'Sí, ¿hay disponible el piso?'], why: 'Disponible — состояние сейчас: estar disponible.'},
      {who: 'Вы', es: '', ru: 'Важный вопрос.', task: 'Соберите: «Сколько стоит в месяц?»', type: 'tiles', answer: 'Cuánto cuesta al mes', extra: ['cuánta', 'el'], why: 'Al mes — в месяц. Costar меняет o → ue: cuesta.'},
      {who: 'Casero', es: 'Son novecientos euros, gastos incluidos.', ru: '', task: 'Послушайте. Что входит в цену?', type: 'choice', say: true, choices: ['900 €, коммунальные включены', '900 €, коммунальные отдельно', '190 €, всё включено'], why: 'Gastos incluidos — расходы (свет, вода) включены.'},
      {who: 'Вы', es: '', ru: 'Хотите посмотреть.', task: 'Спросите: «Могу я посмотреть её завтра?»', type: 'choice', choices: ['¿Puedo verlo mañana?', '¿Puedo lo ver mañana?', '¿Lo puedo ver ayer?'], why: 'Местоимение ставится перед спрягаемым глаголом или в конце инфинитива: lo puedo ver = puedo verlo.'},
    ]},
    medico: {title: 'У врача', place: 'Centro de salud', steps: [
      {who: 'Recepción', es: 'Buenos días, ¿tiene cita?', ru: 'Добрый день, вы записаны?', task: 'Ответьте: «Да, на половину одиннадцатого».', type: 'choice', choices: ['Sí, a las diez y media.', 'Sí, en las diez y media.', 'Sí, son diez y media.'], why: 'Во сколько? — a las + время.'},
      {who: 'Médica', es: '¿Qué le pasa?', ru: 'Что вас беспокоит?', task: 'Скажите: «У меня температура».', type: 'write', answers: ['Tengo fiebre'], why: 'Температура — tener fiebre.'},
      {who: 'Médica', es: '¿Le duele la garganta?', ru: 'Горло болит?', task: 'Ответьте: «Да, очень болит».', type: 'choice', choices: ['Sí, me duele mucho.', 'Sí, me duelo mucho.', 'Sí, le duele mucho.'], why: 'Me duele — болит у меня. Le duele — у вас/у него.'},
      {who: 'Médica', es: 'Tiene que descansar tres días.', ru: '', task: 'Послушайте рекомендацию.', type: 'choice', say: true, choices: ['Отдыхать три дня', 'Прийти через три дня', 'Пить три таблетки'], why: 'Tener que + инфинитив — «нужно что-то сделать».'},
    ]},
    super: {title: 'В супермаркете', place: 'Mercadona', steps: [
      {who: 'Вы', es: '', ru: 'Не можете найти молоко.', task: 'Соберите: «Где молоко?»', type: 'tiles', answer: 'Dónde está la leche', extra: ['hay', 'el'], why: 'Конкретный предмет — dónde está. Leche — женский род.'},
      {who: 'Cajera', es: '¿Quieres bolsa?', ru: 'Нужен пакет?', task: 'Ответьте: «Нет, спасибо, у меня есть».', type: 'choice', choices: ['No, gracias, tengo una.', 'No, gracias, tengo uno.', 'No, gracias, soy una.'], why: 'Bolsa — женский род, поэтому una.'},
      {who: 'Cajera', es: 'Son doce con veinte.', ru: '', task: 'Послушайте сумму.', type: 'choice', say: true, choices: ['12,20 €', '2,20 €', '12,02 €'], why: 'Doce con veinte — 12 евро 20 центов.'},
      {who: 'Вы', es: '', ru: 'Платите картой.', task: 'Скажите: «Плачу картой».', type: 'write', answers: ['Pago con tarjeta', 'Con tarjeta', 'Con tarjeta, por favor', 'Pago con tarjeta, por favor'], why: 'Pagar con tarjeta / en efectivo — картой / наличными.'},
    ]},
  };

  return {skills, subjects, tails, verbs, serEstar, prepositions, nouns, genderWhy, possForms, possOwners, places, hayEstar, gustarOwners, gustarThings, tenerExp, pronouns, situations};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = vueltaContent;
