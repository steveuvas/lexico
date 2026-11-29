// Shared learning engine. Runs in the browser (guest practice) and on the server (signed-in practice),
// so both paths generate, grade and schedule exercises identically.
const vueltaEngine = (() => {
  const PEOPLE = ['yo', 'tú', 'él / ella', 'nosotros', 'vosotros', 'ellos / ellas'];
  const ENDINGS = {ar: ['o', 'as', 'a', 'amos', 'áis', 'an'], er: ['o', 'es', 'e', 'emos', 'éis', 'en'], ir: ['o', 'es', 'e', 'imos', 'ís', 'en']};
  const CLASS = {
    'pres-irr': ['ser', 'estar', 'ir', 'dar', 'ver', 'saber', 'haber'],
    'pres-go': ['tener', 'hacer', 'salir', 'poner', 'traer', 'venir', 'decir'],
    'pres-ie': ['querer', 'pensar', 'empezar', 'cerrar', 'entender', 'preferir', 'perder', 'sentir', 'recomendar', 'tener', 'venir'],
    'pres-ue': ['poder', 'volver', 'dormir', 'encontrar', 'jugar', 'recordar', 'almorzar', 'costar', 'soñar', 'aprobar', 'morir', 'doler'],
    'pres-i': ['pedir', 'repetir', 'servir', 'seguir', 'vestir', 'despedir', 'competir', 'decir'],
    'pres-zco': ['conocer', 'conducir', 'producir', 'parecer'],
  };
  const OK = new Set(['good', 'hard', 'accent', 'typo']);
  const CONTRAST = new Set(['mi', 'mí', 'tu', 'tú', 'el', 'él', 'si', 'sí', 'de', 'dé', 'se', 'sé', 'te', 'té']);
  const stable = s => String(s ?? '').normalize('NFC').toLocaleLowerCase('es').replace(/[¿¡?!.,;:«»"]/g, ' ').replace(/\s+/g, ' ').trim();
  const fold = s => stable(s).replace(/[áéíóúü]/g, c => ({á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u'})[c]);
  const cap = s => s ? s[0].toLocaleUpperCase('es') + s.slice(1) : s;
  const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const uniq = a => [...new Set(a)];
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 2;
    const d = Array.from({length: a.length + 1}, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }

  function classify(value, answers) {
    const v = stable(value), a = answers.map(stable);
    if (a.includes(v)) return 'good';
    if (!v) return 'miss';
    if (a.some(x => fold(x) === fold(v) && !(CONTRAST.has(x) && CONTRAST.has(v)))) return 'accent';
    if (a.some(x => /^(el|la|los|las) /.test(x) && x.slice(x.indexOf(' ') + 1) === v.replace(/^(el|la|los|las) /, ''))) return 'article';
    if (a.some(x => x.length >= 6 && lev(fold(x), fold(v)) === 1)) return 'typo';
    return 'wrong';
  }

  function create({content: C, curriculum: K, tenses: T = null, fsrs: F, words = [], catalog = {}, packNames = {}, uuid}) {
    if (T) C = {...C, skills: {...C.skills, ...T.skills}};
    const params = {request_retention: .9, enable_fuzz: false};
    const scheduler = F.fsrs(F.generatorParameters ? F.generatorParameters(params) : params);
    const nextCard = (card, now, rating) => scheduler.next ? scheduler.next(card, now, rating).card : scheduler.repeat(card, now)[rating].card;
    const recall = (card, now) => { try { return (scheduler.retrievability || scheduler.get_retrievability).call(scheduler, card, now, false) } catch { return 0 } };
    const common = Object.values(catalog).flat();
    const ready = w => w && w.cat !== 'check' && !String(w.es).includes('+');
    const regular = v => (ENDINGS[v.slice(-2)] || ENDINGS.ar).map(e => v.slice(0, -2) + e);
    const forms = v => (K.has(v) ? K.forms(v) : regular(v));
    const skillName = id => (C.skills[id] || [id])[0];

    function verbSkills(v, i) {
      const s = Object.entries(CLASS).filter(([, list]) => list.includes(v)).map(([k]) => k);
      if (!s.length) s.push('pres-reg');
      if (i === 4) s.push('vosotros');
      return s;
    }
    function verbLevel(v) { const s = verbSkills(v, 0); return s.includes('pres-zco') ? 3 : s.some(x => ['pres-ie', 'pres-ue', 'pres-i'].includes(x)) && !s.includes('pres-go') ? 2 : 1 }
    function verbNote(v, i) {
      const f = forms(v), s = verbSkills(v, i), p = PEOPLE[i];
      if (s.includes('pres-irr')) return `${v} — неправильный глагол, формы нужно запомнить: ${f.join(', ')}.`;
      if (s.includes('pres-go') && i === 0) return `У yo форма на -go: ${f[0]} (как tengo, salgo, pongo, hago).`;
      if (s.includes('pres-zco') && i === 0) return `У yo форма на -zco: ${f[0]}. Остальные формы правильные: ${f[1]}, ${f[2]}…`;
      if (s.includes('pres-ie')) return [3, 4].includes(i) ? `У nosotros и vosotros ударение на окончании, поэтому основа без смены: ${f[3]}, ${f[4]}.` : `Под ударением e → ie: ${f[1]}, ${f[2]}, ${f[5]}.${i === 0 && s.includes('pres-go') ? ` А у yo — форма на -go: ${f[0]}.` : ''}`;
      if (s.includes('pres-ue')) return [3, 4].includes(i) ? `У nosotros и vosotros смены нет: ${f[3]}, ${f[4]}.` : `Под ударением o → ue: ${f[0]}, ${f[1]}, ${f[5]}.`;
      if (s.includes('pres-i')) return [3, 4].includes(i) ? `У nosotros и vosotros основа без смены: ${f[3]}, ${f[4]}.` : `Под ударением e → i: ${f[0]}, ${f[1]}, ${f[5]}.`;
      return `Правильный глагол: основа ${v.slice(0, -2)}- и окончание для ${p} — ${f[i].slice(v.length - 2)}.`;
    }
    const subjectsFor = i => C.subjects.filter(s => s[3] === i);
    const agree = (t, g, n) => t.replace(/@/g, () => (g === 'f' ? 'a' : g === 'm' ? 'o' : pick(['o', 'a'])) + (n === 'p' ? 's' : ''));

    // ---- generators: each returns a base item with a ___ gap -------------------------------------------
    function makeVerb(v, i, o = {}) {
      const lesson = K.lesson?.(v), f = forms(v), bank = C.verbs[v] || (lesson ? [[lesson.base || '', ''], [lesson.other || '', '']].filter(x => x[0]) : []);
      if (!bank.length) bank.push(['', '']);
      const subj = pick(subjectsFor(i)), [comp, gloss] = pick(bank);
      const tail = /\d|las |los |mañana|hoy|tarde|noche|octubre|sábado|domingo|lunes|nueve|diez|ocho|dos/.test(comp) ? '' : pick(C.tails);
      const skills = verbSkills(v, i); if (subj[0].startsWith('Usted')) skills.push('usted');
      const wrongs = uniq([regular(v)[i], f[(i + 1) % 6], f[i === 0 ? 2 : 0], v].filter(x => x && x !== f[i]));
      const note = verbNote(v, i) + (subj[0].startsWith('Usted') ? ' Usted — вежливое «вы», но глагол в 3-м лице.' : '');
      const prompt = `${subj[0]} ___${comp ? ' ' + comp : ''}${tail}.`;
      return {family: 'verb', verb: v, person: i, skills, prompt, full: prompt.replace('___', f[i]), cue: v, gloss: gloss ? `${v} ${comp} — ${gloss}` : `${v}`, answers: [f[i]], wrongs, rule: verbNote(v, i).replace(new RegExp(`\\b${f[i]}\\b`, 'g'), '…'), explanation: note, label: 'Глагол', dirGap: 'ВСТАВЬТЕ ФОРМУ ГЛАГОЛА'};
    }
    function makeSerEstar(k) {
      const [tpl, verb, , gloss, why] = C.serEstar[k];
      const i = Math.floor(Math.random() * 6), subj = pick(subjectsFor(i).filter(s => !(tpl.includes('casero') && s[0] === 'El jefe')));
      const f = forms(verb), other = forms(verb === 'ser' ? 'estar' : 'ser');
      const text = agree(tpl.replace('{S}', subj[0]), subj[1], subj[2]);
      const skills = ['ser-estar']; if (i === 4) skills.push('vosotros'); if (subj[0].startsWith('Usted')) skills.push('usted');
      return {family: 'ser', skills, prompt: text, full: text.replace('___', f[i]), cue: 'ser / estar', gloss, answers: [f[i]], wrongs: [other[i], f[(i + 2) % 6]], rule: why, explanation: `${why} ${cap(PEOPLE[i].split(' / ')[0])} → ${f[i]}.`, label: 'Ser или estar', dirGap: 'SER ИЛИ ESTAR'};
    }
    function makeHay(k) {
      const [prompt, answers, ru, why] = C.hayEstar[k];
      return {family: 'hay', skills: ['hay-estar'], prompt, answers, wrongs: uniq(['hay', 'está', 'están', 'es'].filter(x => !answers.includes(x))).slice(0, 2), ru, full: prompt.replace('___', answers[0]), rule: why, explanation: why, label: 'Hay или está', dirGap: 'HAY ИЛИ ESTÁ'};
    }
    function makePrep(unit, o = {}) {
      const rows = C.prepositions.filter(r => r[4] === unit), row = pick(rows.filter(r => !o.exclude?.includes(r[0])).length ? rows.filter(r => !o.exclude?.includes(r[0])) : rows);
      const [prompt, answers, ru, why, , lesson] = row;
      const skills = ['al', 'del'].includes(unit) ? ['prep-contr'] : ['por', 'para'].includes(unit) ? ['por-para'] : ['prep-place'];
      const pool = ['por', 'para'].includes(unit) ? ['por', 'para', 'a', 'en'] : ['al', 'del'].includes(unit) ? ['a', 'de', 'al', 'del', 'a el'] : ['en', 'a', 'de', 'con', 'por'];
      return {family: 'prep', skills, prompt, answers, wrongs: shuffle(pool.filter(x => !answers.includes(x))).slice(0, 3), ru, full: prompt.replace('___', answers[0]), rule: why, explanation: why, lesson, label: 'Предлоги', dirGap: 'ВСТАВЬТЕ ПРЕДЛОГ'};
    }
    function makeGender(es) {
      const n = C.nouns.find(x => x[0] === es), [, pl, g, ru, , ruPl, exc] = n, plural = Math.random() < .3, indef = !plural && Math.random() < .4;
      const right = plural ? (g === 'm' ? 'los' : 'las') : indef ? (g === 'm' ? 'un' : 'una') : (g === 'm' ? 'el' : 'la');
      const wrong = {el: 'la', la: 'el', los: 'las', las: 'los', un: 'una', una: 'un'}[right];
      const word = plural ? pl : es, why = C.genderWhy[es] || `${cap(es)} — ${g === 'm' ? 'мужской' : 'женский'} род.`;
      const pred = plural ? pick([['están aquí', 'здесь'], ['son nuevos', 'новые']]) : pick([['está aquí', 'здесь'], ['es nuev@', 'новый']]);
      const predEs = agree(pred[0], g, plural ? 'p' : 's');
      return {family: 'gender', skills: [exc ? 'gender-exc' : 'gender'], prompt: `___ ${word} ${predEs}.`, gloss: `${word} — ${plural ? ruPl : ru}`, answers: [right], wrongs: [wrong], full: `${cap(right)} ${word} ${predEs}.`, rule: exc ? 'Это слово — исключение из правила о -o/-a.' : 'Род обычно виден по окончанию: -o мужской, -a женский.', explanation: why, label: 'Род', dirGap: 'ВЫБЕРИТЕ АРТИКЛЬ'};
    }
    const possNouns = () => C.nouns.filter(n => ['llave', 'libro', 'casa', 'coche', 'bolso', 'piso', 'maleta', 'móvil', 'bici', 'mapa', 'foto', 'moto'].includes(n[0]));
    function makePoss(kind, person, o = {}) {
      const [es, pl, g, ru, ruG, ruPl] = pick(possNouns()), plural = Math.random() < .45, num = plural ? 'p' : 's';
      const gi = (g === 'm' ? 0 : 1) + (plural ? 2 : 0), rg = plural ? 3 : {m: 0, f: 1, n: 2}[ruG], ruWord = plural ? ruPl : ru, word = plural ? pl : es;
      const set = C.possForms[kind][person], answer = set.length === 2 ? set[plural ? 1 : 0] : set[gi];
      const owners = C.possOwners.filter(x => x[0] === person), owner = pick(owners);
      let prompt, full, ruLine, note;
      const genderTxt = `${word} — ${g === 'm' ? 'мужской' : 'женский'} род, ${plural ? 'множественное' : 'единственное'} число`;
      const mismatch = (g === 'm' ? 0 : 1) !== (ruG === 'm' ? 0 : ruG === 'f' ? 1 : -1) && !plural ? ` По-русски «${ru}» другого рода, но форма зависит от испанского слова.` : '';
      if (kind === 'short') {
        const [place, placeRu] = pick(C.places), verb = plural ? 'están' : 'está';
        prompt = `___ ${word} ${verb} ${place}.`; full = `${cap(answer)} ${word} ${verb} ${place}.`;
        ruLine = owner[2] ? `${cap(ruWord)} ${owner[2] === 'de Pablo' ? 'Пабло' : owner[2] === 'de Ana' ? 'Аны' : 'моих соседей'} ${placeRu}.` : `${cap(C.possForms.ru[person][rg])} ${ruWord} ${placeRu}.`;
        note = set.length === 2 ? `Перед предметом ${set[0]}/${set[1]} меняется только по числу: ${genderTxt} → ${answer}.` : `Nuestro и vuestro согласуются с предметом по роду и числу: ${genderTxt} → ${answer}.`;
      } else {
        const este = [['Este', 'Esta'], ['Estos', 'Estas']][plural ? 1 : 0][g === 'm' ? 0 : 1], ser = plural ? 'son' : 'es';
        const ruThis = ['Этот', 'Эта', 'Это', 'Эти'][rg];
        prompt = `${este} ${word} ${ser} ___.`; full = `${este} ${word} ${ser} ${answer}.`;
        ruLine = `${ruThis} ${ruWord} — ${C.possForms.ru[person][rg]}.`;
        note = `После ser — полная форма, согласованная с предметом: ${genderTxt} → ${answer}.`;
      }
      const alt = kind === 'short' ? (set.length === 2 ? set[plural ? 0 : 1] : set[gi ^ 1]) : set[gi ^ 2];
      return {family: 'poss', skills: ['poss'], prompt, gloss: owner[2] ? `чьё? ${owner[2]}` : `чьё? ${owner[1]}`, cue: owner[2] ? owner[2] : '', answers: [answer], wrongs: uniq([alt, kind === 'short' ? (C.possForms.long[person] || [])[gi] : (C.possForms.short[person][0])].filter(x => x && x !== answer)), ru: ruLine, full, rule: kind === 'short' ? 'Перед предметом — короткая форма. Определите число (и род для nuestro/vuestro).' : 'После ser — полная форма: mío, tuyo, nuestro… Согласуйте с предметом.', explanation: note + mismatch, lesson: 'possessive', label: 'Притяжательные', dirGap: 'ЧЬЁ ЭТО?'};
    }
    function makeGustar(kind) {
      const owner = pick(C.gustarOwners), things = C.gustarThings.filter(t => kind === 'pron' ? true : t[2] === kind), [thing, thingRu, num] = pick(things);
      const verb = num === 'p' ? 'gustan' : 'gusta', ruVerb = num === 'p' ? 'нравятся' : 'нравится';
      const ru = `${owner[1]} ${ruVerb} ${thingRu}.`;
      if (kind === 'pron') {
        const [pre] = owner[0].split(/ (me|te|le|nos|os|les)$/);
        return {family: 'gustar', skills: ['gustar'], prompt: `${pre} ___ ${verb} ${thing}.`, answers: [owner[2]], wrongs: shuffle(['me', 'te', 'le', 'les', 'nos'].filter(x => x !== owner[2])).slice(0, 2), ru, full: `${owner[0]} ${verb} ${thing}.`, rule: 'С gustar нужно местоимение: me, te, le, nos, os, les — кому нравится.', explanation: `${pre} → ${owner[2]}. Кому нравится — местоимение перед gusta(n).`, label: 'Gustar', dirGap: 'КОМУ НРАВИТСЯ?'};
      }
      return {family: 'gustar', skills: ['gustar'], prompt: `${owner[0]} ___ ${thing}.`, answers: [verb], wrongs: [num === 'p' ? 'gusta' : 'gustan', 'gusto'], ru, full: `${owner[0]} ${verb} ${thing}.`, fullAlt: [`${cap(owner[2])} ${verb} ${thing}.`], rule: 'Gustar согласуется с тем, что нравится, а не с тем, кому.', explanation: `${cap(thing)} — ${num === 'p' ? 'множественное число, поэтому gustan' : thing.endsWith('r') || thing.includes('en tren') ? 'действие (инфинитив), поэтому gusta' : 'единственное число, поэтому gusta'}.`, label: 'Gustar', dirGap: 'GUSTA ИЛИ GUSTAN'};
    }
    function makeTener(noun) {
      const i = Math.floor(Math.random() * 6), f = forms('tener')[i], ru = C.tenerExp[noun][i], q = ru.endsWith('?');
      const body = `${f} ${noun}`, pron = C.pronouns[i];
      const skills = ['tener-exp', i === 0 ? 'pres-go' : [1, 2, 5].includes(i) ? 'pres-ie' : 'pres-go']; if (i === 4) skills.push('vosotros');
      const full = q ? `¿${cap(body)}?` : `${cap(body)}.`;
      return {family: 'tener', skills, prompt: `${cap(pron)} ___ ${noun}${q ? '?' : '.'}`, cue: 'tener', answers: [f], wrongs: uniq([regular('tener')[i], forms('tener')[(i + 1) % 6], 'estoy']).filter(x => x !== f), ru, full, fullAlt: [`${cap(pron)} ${body}`], rule: 'По-испански многие ощущения «имеют»: tener + существительное.', explanation: `«${ru}» → ${full} Tener + ${noun}, глагол по лицу: ${PEOPLE[i]} → ${f}.`, label: 'Tener + ощущение', dirGap: 'ВСТАВЬТЕ TENER'};
    }
    const afterMarker = (marker, subj) => `${marker} ${/^(Ana|Pablo)\b/.test(subj) ? subj : subj[0].toLocaleLowerCase('es') + subj.slice(1)}`;
    const extraSkills = (subj, i) => [...(i === 4 ? ['vosotros'] : []), ...(/^Usted/.test(subj) ? ['usted'] : [])];
    function rivalNotes(right) {
      const notes = {};
      return {notes, add(form, note) { const k = stable(form); if (form && k !== stable(right) && !notes[k]) notes[k] = note }};
    }
    function makeTense(t, v, i) {
      const [, comp, ru] = T.verbs.find(x => x[0] === v), spec = T.tenses[t], f = spec.forms(v), marker = pick(T.markers[t]), subj = pick(subjectsFor(i));
      const present = K.has(v) ? K.forms(v)[i] : null, why = spec.why(marker), r = rivalNotes(f[i]);
      if (t !== 'indef') r.add(T.forms.indef(v)[i], `«${T.forms.indef(v)[i]}» — indefinido, он для законченного момента вроде «ayer».`);
      if (t !== 'perf' && t !== 'fut') r.add(T.forms.perf(v)[i], `«${T.forms.perf(v)[i]}» — pretérito perfecto, он для периода, который ещё идёт: «hoy», «esta semana».`);
      if (t === 'indef') r.add(T.forms.imperf(v)[i], `«${T.forms.imperf(v)[i]}» — imperfecto, он для привычек и фона.`);
      if (t === 'fut') r.add(f[i].replace(/ a$/, ''), `После ${f[i].replace(/ a$/, '')} нужен предлог a: ${f[i]} ${v}.`);
      r.add(present, `«${present}» — настоящее время.`);
      f.forEach((x, j) => r.add(x, `«${x}» — форма для ${PEOPLE[j]}. Для ${PEOPLE[i]} нужна «${f[i]}».`));
      const prompt = `${afterMarker(marker, subj[0])} ___ ${t === 'fut' ? v + ' ' : ''}${comp}.`;
      return {family: 'tense', tense: t, lemma: v, skills: [t, ...extraSkills(subj[0], i)], prompt, full: prompt.replace('___', f[i]), cue: t === 'fut' ? 'ir a' : v, gloss: `${v} ${comp} — ${ru}`,
        answers: [f[i]], wrongs: Object.keys(r.notes).slice(0, 3), rivals: r.notes, rule: why, explanation: `${why} ${spec.note(v, i)}`, lesson: t, label: spec.label, dirGap: 'ВСТАВЬТЕ ФОРМУ'};
    }
    function makeReflex(v, i) {
      const x = T.reflexive.find(y => y.v === v), marker = pick(T.markers.reflex), subj = pick(subjectsFor(i)), right = x.forms[i], r = rivalNotes(right);
      const why = `${v} — возвратный глагол: местоимение ${T.pronouns[i]} стоит перед глаголом и меняется по лицу.`;
      r.add(x.bare[i], `Не хватает местоимения. ${why} Правильно: «${right}».`);
      r.add(`${i === 0 ? 'se' : [2, 5].includes(i) ? 'me' : 'se'} ${x.bare[i]}`, `Местоимение не того лица. Для ${PEOPLE[i]} — ${T.pronouns[i]}: «${right}».`);
      x.forms.forEach((y, j) => r.add(y, `«${y}» — форма для ${PEOPLE[j]}. Для ${PEOPLE[i]} нужна «${right}».`));
      const prompt = `${afterMarker(marker, subj[0])} ___ ${x.comp}.`;
      return {family: 'tense', tense: 'reflex', lemma: v, skills: ['reflex', ...extraSkills(subj[0], i)], prompt, full: prompt.replace('___', right), cue: v, gloss: `${v} ${x.comp} — ${x.ru}`,
        answers: [right], wrongs: Object.keys(r.notes).slice(0, 3), rivals: r.notes, rule: why, explanation: `${why}${x.note ? ' ' + x.note : ''}`, lesson: 'reflex', label: 'Возвратные глаголы', dirGap: 'ВСТАВЬТЕ ФОРМУ'};
    }
    function makeSituation(key, i) {
      const sit = C.situations[key], st = sit.steps[i];
      const base = {family: 'sit', skills: ['situations', ...(st.say ? ['listening'] : []), ...(st.type === 'tiles' ? ['word-order'] : [])], context: {title: sit.title, place: sit.place, who: st.who, es: st.es, ru: st.ru, step: i + 1, of: sit.steps.length}, label: sit.title, explanation: st.why, rule: st.why};
      if (st.type === 'choice') return {...base, type: 'choice', prompt: st.task, answers: [st.choices[0]], choices: shuffle(st.choices), say: st.say ? st.es : undefined, dir: st.say ? 'СЛУШАЙТЕ · ВЫБЕРИТЕ' : 'ВЫБЕРИТЕ РЕПЛИКУ'};
      if (st.type === 'tiles') { const toks = st.answer.replace(/[¿?,.]/g, '').split(' '); return {...base, type: 'tiles', prompt: st.task, answers: [st.answer], tokens: shuffle([...toks, ...st.extra]), dir: 'СОБЕРИТЕ ФРАЗУ'} }
      return {...base, type: 'write', prompt: st.task, answers: st.answers, dir: 'RU → ES · НАПИШИТЕ'};
    }

    // ---- unit registry --------------------------------------------------------------------------------
    const units = new Map();
    const reg = (id, skills, level, make, family) => units.set(id, {id, skills, level, make, family});
    const verbList = uniq([...Object.keys(C.verbs), ...['ser', 'estar'].filter(v => K.has(v))]).filter(v => C.verbs[v]);
    for (const v of verbList) for (let i = 0; i < 6; i++) reg(`verb:${v}:${i}`, verbSkills(v, i), verbLevel(v) + (i === 4 ? .5 : 0), o => makeVerb(v, i, o), 'verb');
    C.serEstar.forEach((_, k) => reg(`g:se:${k}`, ['ser-estar'], 1, () => makeSerEstar(k), 'ser'));
    C.hayEstar.forEach((_, k) => reg(`g:hay:${k}`, ['hay-estar'], 1, () => makeHay(k), 'hay'));
    uniq(C.prepositions.map(r => r[4])).forEach(u => reg(`g:prep:${u}`, ['por', 'para'].includes(u) ? ['por-para'] : ['al', 'del'].includes(u) ? ['prep-contr'] : ['prep-place'], ['por', 'para'].includes(u) ? 2 : 1, o => makePrep(u, o), 'prep'));
    C.nouns.forEach(n => reg(`g:gen:${n[0]}`, [n[6] ? 'gender-exc' : 'gender'], n[6] ? 2 : 1, () => makeGender(n[0]), 'gender'));
    [0, 1, 2, 3, 4, 5].forEach(p => reg(`g:poss:short:${p}`, ['poss'], p > 2 && p < 5 ? 2 : 1, o => makePoss('short', p, o), 'poss'));
    [0, 1, 3, 4].forEach(p => reg(`g:poss:long:${p}`, ['poss'], 2, o => makePoss('long', p, o), 'poss'));
    ['s', 'p', 'pron'].forEach(k => reg(`g:gus:${k}`, ['gustar'], 2, () => makeGustar(k), 'gustar'));
    Object.keys(C.tenerExp).forEach(n => reg(`g:ten:${n}`, ['tener-exp'], 1, () => makeTener(n), 'tener'));
    Object.entries(C.situations).forEach(([k, s]) => s.steps.forEach((_, i) => reg(`sit:${k}:${i}`, ['situations'], 2, () => makeSituation(k, i), 'sit')));
    if (T) {
      const tenseLevel = {perf: 2, fut: 2, indef: 2, imperf: 3};
      for (const t of Object.keys(T.tenses)) for (const [v] of T.verbs) for (let i = 0; i < 6; i++) reg(`t:${t}:${v}:${i}`, [t], tenseLevel[t] + (i === 4 ? .5 : 0), () => makeTense(t, v, i), 'tense');
      for (const {v} of T.reflexive) for (let i = 0; i < 6; i++) reg(`t:reflex:${v}:${i}`, ['reflex'], 2 + (i === 4 ? .5 : 0), () => makeReflex(v, i), 'tense');
    }

    const LEGACY = {'prep:place': 'g:prep:en-place', 'prep:direction': 'g:prep:a-dir', 'prep:origin': 'g:prep:de-origin', 'prep:metro': 'g:prep:en-transport', 'prep:foot': 'g:prep:a-pie', 'prep:al': 'g:prep:al', 'prep:del': 'g:prep:del', 'prep:por': 'g:prep:por', 'prep:para': 'g:prep:para', 'prep:con': 'g:prep:con', 'poss:mis': 'g:poss:short:0', 'poss:mi': 'g:poss:short:0', 'poss:mias': 'g:poss:long:0', 'poss:mio': 'g:poss:long:0', 'poss:mia': 'g:poss:long:0', 'poss:tu': 'g:poss:short:1', 'poss:tuyas': 'g:poss:long:1', 'poss:nuestra': 'g:poss:short:3', 'poss:vuestros': 'g:poss:short:4', 'poss:su': 'g:poss:short:2', 'phrase:sed': 'g:ten:sed'};
    function canon(t) {
      t = String(t).replace(/^recognize:/, '');
      if (LEGACY[t]) return LEGACY[t];
      if (t.startsWith('pair:')) return `lex:${t.slice(5)}:choice`;
      const m = t.match(/^lex:(.+):(flash|write|choice)$/); if (m) return `lex:${m[1]}:${m[2] === 'flash' ? 'choice' : m[2]}`;
      return t;
    }
    function skillsOf(t) {
      const c = canon(t);
      if (c.startsWith('lex:')) return ['vocab'];
      const u = units.get(c); if (u) return u.skills;
      const m = c.match(/^verb:([^:]+):(\d)$/); if (m) return verbSkills(m[1], +m[2]);
      return [];
    }

    // ---- shaping a base item into a concrete mechanic --------------------------------------------------
    function shape(base, mech, id) {
      const out = {...base, id, unit: id, mechanic: mech, episode: uuid()};
      const filled = base.prompt.replace('___', base.answers[0]);
      if (mech === 'choice') return {...out, type: 'choice', choices: shuffle(uniq([base.answers[0], ...base.wrongs]).slice(0, 4)), dir: `ES · ВЫБЕРИТЕ · ${base.dirGap.replace(/^ВСТАВЬТЕ |^ВЫБЕРИТЕ /, '')}`};
      if (mech === 'spot') {
        const words = base.prompt.split(' '), index = words.findIndex(t => t.includes('___'));
        const wrong = base.wrongs.find(w => !w.includes(' ')), shown = index === 0 ? cap(wrong) : wrong;
        const tokens = words.map((t, k) => k === index ? t.replace('___', shown) : t);
        return {...out, type: 'spot', tokens, answers: [String(index)], fix: cap(filled), given: shown, dir: 'НАЙДИТЕ ОШИБКУ'};
      }
      if (mech === 'tiles') {
        const sentence = base.full || filled, toks = sentence.replace(/[¿?¡!,.]/g, '').split(' ').filter(Boolean);
        const extra = uniq(base.wrongs.filter(w => !toks.map(stable).includes(stable(w)))).slice(0, 2);
        return {...out, type: 'tiles', prompt: base.ru || base.gloss || '', tokens: shuffle([...toks, ...extra]), answers: [sentence, ...(base.fullAlt || [])], dir: 'RU → ES · СОБЕРИТЕ ФРАЗУ', skills: uniq([...base.skills, 'word-order'])};
      }
      if (mech === 'translate') return {...out, type: 'write', prompt: base.ru, answers: [base.full, ...(base.fullAlt || [])], dir: 'RU → ES · ПЕРЕВЕДИТЕ', full: true};
      if (mech === 'dictation') return {...out, type: 'write', prompt: '', say: base.full || filled, answers: [base.full || filled, ...(base.fullAlt || [])], dir: 'СЛУШАЙТЕ · ЗАПИШИТЕ', full: true, skills: uniq([...base.skills, 'listening'])};
      return {...out, type: 'write', dir: `ES · ${base.dirGap}`};
    }
    function mechanicsFor(base) {
      const m = ['write'];
      if (base.wrongs?.length) m.push('choice');
      if (base.wrongs?.some(w => !w.includes(' ')) && base.family !== 'poss' && base.family !== 'tener') m.push('spot');
      if (base.ru) m.push('tiles', 'translate');
      if (base.full) m.push('dictation');
      return m;
    }
    function chooseMechanic(options, score) {
      const w = score < 45 ? {choice: 3, write: 4, tiles: 2.5, dictation: 1} : score < 70 ? {write: 5, choice: 1.5, tiles: 2, spot: 1.5, dictation: 1.5, translate: 1} : {write: 3, translate: 3, spot: 2, dictation: 2, tiles: 1.5};
      const list = options.filter(m => w[m]), total = list.reduce((s, m) => s + w[m], 0);
      let r = Math.random() * total; for (const m of list) { r -= w[m]; if (r <= 0) return m } return list[0] || 'write';
    }

    // ---- lexical items ---------------------------------------------------------------------------------
    function lexical(w, mode, others, o = {}) {
      const esAnswers = uniq([w.es, ...String(w.es).split(' / ')]);
      const id = `lex:${w.id}:${mode === 'write' ? 'write' : 'choice'}`;
      const base = {id, unit: id, wordId: w.id, skills: ['vocab'], episode: uuid(), label: 'Слово', explanation: `${w.es} — ${w.ru}.`, rule: w.cat ? `Часть речи: ${w.cat}.` : ''};
      if (mode === 'choice' || mode === 'listen') {
        const rivals = others.filter(x => x.es !== w.es && x.ru !== w.ru && x.ru.length < 40), same = rivals.filter(x => x.cat === w.cat);
        const choices = shuffle([w.ru, ...shuffle(uniq((same.length >= 3 ? same : rivals).map(x => x.ru))).slice(0, 3)]);
        if (choices.length < 2) return lexical(w, 'write', others, o);
        return {...base, type: 'choice', mechanic: mode, prompt: w.es, say: mode === 'listen' ? w.es.split(' / ')[0] : undefined, answers: [w.ru], choices, dir: mode === 'listen' ? 'СЛУШАЙТЕ · ВЫБЕРИТЕ ПЕРЕВОД' : 'ES → RU · ВЫБЕРИТЕ', skills: mode === 'listen' ? ['vocab', 'listening'] : ['vocab']};
      }
      if (mode === 'flash') return {...base, id: `lex:${w.id}:choice`, unit: `lex:${w.id}:choice`, type: 'flash', mechanic: 'flash', prompt: w.es, answers: [w.ru], dir: 'ES → RU · ВСПОМНИТЕ'};
      return {...base, type: 'write', mechanic: 'write', prompt: w.ru, answers: esAnswers, dir: /^(el|la|los|las) /.test(w.es) ? 'RU → ES · НАПИШИТЕ С АРТИКЛЕМ' : 'RU → ES · НАПИШИТЕ'};
    }
    function pairs(list) {
      const used = new Set(), p = [];
      for (const w of shuffle(list)) { const keys = [stable(w.es), ...w.ru.split(/[,;]/).map(stable)]; if (keys.some(k => used.has(k))) continue; p.push(w); keys.forEach(k => used.add(k)); if (p.length === 4) break }
      if (p.length < 2) return lexical(list[0], 'write', list);
      return {id: 'pairs:' + uuid(), unit: null, type: 'pair', mechanic: 'pair', label: 'Пары', dir: 'НАЙДИТЕ ПАРЫ', prompt: 'Соедините слово и перевод', pairs: p, right: shuffle(p), skills: ['vocab'], episode: uuid()};
    }

    // ---- build one exercise for a unit ----------------------------------------------------------------
    function build(unitId, ctx, o = {}) {
      const id = canon(unitId);
      const score = o.score ?? 50;
      if (id.startsWith('lex:')) {
        const [, wid, mode] = id.match(/^lex:(.+):(write|choice)$/) || [];
        const w = ctx.lookup(wid); if (!ready(w)) return null;
        const m = o.mechanic || (mode === 'choice' ? (Math.random() < .3 ? 'listen' : 'choice') : 'write');
        return lexical(w, m, ctx.pool);
      }
      const u = units.get(id);
      if (!u) {
        const m = id.match(/^verb:([^:]+):(\d)$/); if (m && K.has(m[1])) return shape(makeVerb(m[1], +m[2]), o.mechanic || 'write', id);
        return null;
      }
      let base, tries = 0;
      do { base = u.make(o) } while (tries++ < 8 && base.prompt && ctx.recent?.has(stable(base.prompt)));
      ctx.recent?.add(stable(base.prompt));
      if (base.type) return {...base, id, unit: id, mechanic: base.type, episode: uuid()};
      const mech = o.mechanic && mechanicsFor(base).includes(o.mechanic) ? o.mechanic : chooseMechanic(mechanicsFor(base), score);
      return shape(base, mech, id);
    }

    // ---- learner profile ------------------------------------------------------------------------------
    function dayKey(at, tz = 0) { return new Date(Date.parse(at) - tz * 60000).toISOString().slice(0, 10) }
    function profile(history = [], now = new Date(), tz = 0) {
      const first = history.filter(e => !e.correction);
      const skills = {};
      const bump = (id, ok, weight = 1) => { const s = skills[id] ||= {score: 40, n: 0}; s.score += .3 * weight * ((ok === true ? 100 : ok === 'half' ? 70 : 0) - s.score); s.n++ };
      for (const e of first) {
        const ok = OK.has(e.kind) && (e.hint || 0) < 2, half = ok && (e.kind !== 'good' || e.hint || e.slow);
        for (const sk of (e.skills?.length ? e.skills : skillsOf(e.target))) if (sk !== 'accents') bump(sk, half ? 'half' : ok);
        if (e.kind === 'accent') bump('accents', false); else if (ok && /[áéíóú]/.test(e.expected || '')) bump('accents', true, .5);
      }
      for (const s of Object.values(skills)) s.score = Math.round(s.score);
      const timed = first.filter(e => OK.has(e.kind) && e.ms > 0 && ['write', 'translate', 'dictation', 'multi'].includes(e.mechanic)).slice(-40).map(e => e.ms).sort((a, b) => a - b);
      const median = timed.length >= 5 ? timed[Math.floor(timed.length / 2)] : 0;
      const recentFirst = first.slice(-50), accuracy = recentFirst.length ? recentFirst.filter(e => OK.has(e.kind)).length / recentFirst.length : null;
      const days = new Set(first.map(e => dayKey(e.at, tz))), today = dayKey(now.toISOString(), tz);
      let streak = 0, d = new Date(Date.parse(today + 'T12:00:00Z'));
      if (!days.has(today)) d = new Date(d - 864e5);
      while (days.has(d.toISOString().slice(0, 10))) { streak++; d = new Date(d - 864e5) }
      const week = [...Array(7)].map((_, k) => { const key = new Date(Date.parse(today + 'T12:00:00Z') - (6 - k) * 864e5).toISOString().slice(0, 10); return {day: key, count: first.filter(e => dayKey(e.at, tz) === key).length} });
      const seen = new Set(), mistakes = [];
      for (const e of [...first].reverse()) {
        const u = canon(e.unit || e.target);
        if (seen.has(u)) continue; seen.add(u);
        if (!OK.has(e.kind) || (e.hint || 0) >= 2) mistakes.push({unit: u, prompt: e.prompt, answer: e.answer, expected: e.expected, note: e.note || '', diag: e.diag || '', at: e.at, skills: e.skills || skillsOf(e.target)});
        if (mistakes.length >= 40) break;
      }
      const weak = Object.entries(skills).filter(([k, s]) => s.n >= 3 && s.score < 65 && C.skills[k] && !['vocab', 'situations'].includes(k)).sort((a, b) => a[1].score - b[1].score).slice(0, 3).map(([id, s]) => ({id, name: skillName(id), score: s.score}));
      const level = first.length < 40 ? 1 : (accuracy ?? 0) > .72 && first.length > 150 ? 3 : (accuracy ?? 0) > .65 ? 2 : 1;
      return {skills, weak, pace: {ms: median, label: !median ? 'unknown' : median < 6000 ? 'fast' : median > 12000 ? 'slow' : 'normal'}, accuracy, streak, doneToday: days.has(today), today: week[6].count, week, mistakes, level, total: first.length, recent: [...first.slice(-150).map(e => stable(e.prompt))]};
    }
    function sizeFor(minutes, pace) { const perMin = {fast: 3, normal: 2.3, slow: 1.7, unknown: 2}[pace] || 2; return Math.max(5, Math.min(24, Math.round((minutes || 5) * perMin))) }

    // ---- session composer -----------------------------------------------------------------------------
    function compose(ctx, n, prof, now) {
      const cardOf = new Map(ctx.cards.map(c => [c.target, c]));
      const chosen = [], used = new Set(), why = new Map();
      const take = (id, reason) => { const c = canon(id); if (used.has(c) || chosen.length >= n) return false; used.add(c); chosen.push(c); why.set(c, reason); return true };
      // 1. reviews due by FSRS, weakest recall first
      const due = ctx.cards.filter(c => Date.parse(c.card.due) <= +now).sort((a, b) => recall(a.card, now) - recall(b.card, now)).map(c => c.target)
        .filter(t => { const c = canon(t); return c === t || !cardOf.has(c) });
      for (const t of due) { if (chosen.length >= Math.ceil(n * .45)) break; if (build(t, ctx)) take(t, 'review') }
      // 2. weak skills
      const weakIds = prof.weak.map(w => w.id);
      for (const sk of weakIds) {
        const pool = shuffle([...units.values()].filter(u => u.skills.includes(sk) && u.level <= prof.level + 1));
        let k = 0; for (const u of pool) { if (k >= Math.ceil(n * .15)) break; if (take(u.id, 'weak')) k++ }
      }
      // 3. new material: own words first, then a rotation of grammar families
      const fresh = (u) => !cardOf.has(u.id);
      const mineNew = ctx.mine.filter(ready).filter(w => !cardOf.has(`lex:${w.id}:choice`)).slice(-12).reverse().map(w => `lex:${w.id}:choice`);
      const lessonNew = shuffle(words.filter(ready).filter(w => !cardOf.has(`lex:${w.id}:choice`))).slice(0, 6).map(w => `lex:${w.id}:choice`);
      const promote = ctx.cards.filter(c => /^lex:.+:choice$/.test(c.target) && c.card.reps >= 2 && !cardOf.has(c.target.replace(/:choice$/, ':write'))).map(c => c.target.replace(/:choice$/, ':write'));
      const families = ['verb', 'ser', 'tense', 'prep', 'gender', 'tener', 'tense', 'poss', 'hay', 'gustar', 'verb'];
      const byFamily = Object.fromEntries(families.map(f => [f, shuffle([...units.values()].filter(u => u.family === f && fresh(u) && u.level <= prof.level)).sort((a, b) => a.level - b.level)]));
      const words3 = [...mineNew, ...promote.slice(0, 2), ...lessonNew];
      let fi = 0, wi = 0, guard = 0, wordTurn = 0;
      const anyLeft = () => wi < words3.length || families.some(f => byFamily[f].length);
      while (chosen.length < n && anyLeft() && guard++ < 400) {
        if (wordTurn++ % 3 === 1 && wi < words3.length) { const id = words3[wi++]; if (ctx.lookup(id.slice(4).replace(/:(choice|write)$/, ''))) take(id, 'new'); continue }
        const u = byFamily[families[fi++ % families.length]].shift();
        if (u) take(u.id, 'new');
      }
      // 4. fill from anything already seen
      for (const c of shuffle(ctx.cards)) { if (chosen.length >= n) break; take(c.target, 'review') }
      for (const u of shuffle([...units.values()].filter(u => u.family !== 'sit' && u.level <= prof.level))) { if (chosen.length >= n) break; take(u.id, 'new') }
      // 5. one situation step to keep things grounded
      if (n >= 8) { const s = pick([...units.values()].filter(u => u.family === 'sit')); if (s && !used.has(s.id)) { chosen.splice(Math.floor(n / 2), 0, s.id); why.set(s.id, 'situation'); used.add(s.id); chosen.length = Math.min(chosen.length, n) } }
      let items = chosen.map(id => { const sc = Math.min(...skillsOf(id).map(s => prof.skills[s]?.score ?? 40)); const it = build(id, ctx, {score: isFinite(sc) ? sc : 40}); return it && {...it, why: why.get(id)} }).filter(Boolean);
      // guarantee variety: at least one listening item and one tile-building item in longer rounds
      if (items.length >= 6 && !items.some(i => i.say)) { const k = items.findIndex(i => i.unit && !i.unit.startsWith('lex:') && i.mechanic === 'write'); if (k >= 0) items[k] = {...build(items[k].unit, ctx, {mechanic: 'dictation'}) || items[k], why: items[k].why} }
      if (items.length >= 6 && !items.some(i => i.type === 'tiles')) { const k = items.findIndex(i => i.unit && ['g:prep', 'g:gus', 'g:ten', 'g:hay'].some(p => i.unit.startsWith(p)) && i.mechanic !== 'dictation'); if (k >= 0) items[k] = {...build(items[k].unit, ctx, {mechanic: 'tiles'}) || items[k], why: items[k].why} }
      return spread(items);
    }
    function spread(items) {
      const out = [], rest = [...items];
      while (rest.length) {
        const last = out.at(-1), k = rest.findIndex(i => !last || (i.family !== last.family && i.type !== last.type)) ;
        out.push(rest.splice(k >= 0 ? k : 0, 1)[0]);
      }
      return out;
    }
    function focusTitle(items, prof) {
      if (prof.weak.length) return prof.weak.slice(0, 2).map(w => w.name).join(' и ');
      const names = uniq(items.flatMap(i => i.skills || []).filter(s => !['vocab', 'listening', 'word-order', 'situations', 'accents', 'vosotros', 'usted'].includes(s))).slice(0, 2).map(skillName);
      return names.length ? names.join(' и ') : 'Слова и формы';
    }

    // ---- run lifecycle --------------------------------------------------------------------------------
    const freshStep = () => ({hint: 0, revealed: false, selected: null, pairLeft: null, pairRight: null, match: [], pairMiss: [], values: [], checked: false, feedback: [], saved: [], message: ''});
    function multi(v, mode) {
      const f = forms(v), idx = mode === 'all' ? [0, 1, 2, 3, 4, 5] : shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3).sort();
      return {id: 'table:' + v, unit: null, type: 'multi', mechanic: 'multi', label: 'Спряжение', dir: 'ЗАПОЛНИТЕ ФОРМЫ · PRESENTE', prompt: v, episode: uuid(), skills: verbSkills(v, 0), parts: idx.map(i => ({id: `verb:${v}:${i}`, unit: `verb:${v}:${i}`, type: 'write', person: PEOPLE[i], answers: [f[i]], verb: v, prompt: `${PEOPLE[i]} ___`, label: 'Спряжение', skills: verbSkills(v, i), explanation: verbNote(v, i)}))};
    }
    function plan(a, ctx, old, now) {
      const prof = profile(ctx.history, now, ctx.tz);
      ctx.recent = new Set(prof.recent);
      const k = a.key; let q = [], title = 'Практика', focus = '';
      if (a.mode === 'daily') {
        const n = sizeFor(a.minutes, prof.pace.label);
        q = compose(ctx, n, prof, now); title = 'Сегодня'; focus = focusTitle(q, prof);
      } else if (a.mode === 'errors') {
        q = prof.mistakes.slice(0, 10).map(m => build(m.unit, ctx, {score: 40})).filter(Boolean).map(i => ({...i, why: 'mistake'}));
        title = 'Мои ошибки'; focus = 'Новые фразы на прошлые ошибки';
      } else if (a.mode === 'situation') {
        const sit = C.situations[k]; if (!sit) throw Error('EMPTY');
        q = sit.steps.map((_, i) => build(`sit:${k}:${i}`, ctx)); title = sit.title; focus = sit.place;
      } else if (a.mode === 'skill' || a.mode === 'topic') {
        const map = {verb: ['pres-reg', 'pres-go', 'pres-ie', 'pres-ue', 'pres-i', 'pres-irr', 'pres-zco'], prep: ['prep-place', 'prep-contr', 'por-para'], poss: ['poss'], past: ['perf', 'indef', 'imperf']};
        const sk = map[k] || [k];
        if (k === 'verb' && ['all', 'mixed'].includes(a.format)) { q = shuffle(verbList).slice(0, 3).map(v => multi(v, a.format)); title = 'Спряжение' }
        else {
          const pool = shuffle([...units.values()].filter(u => u.skills.some(s => sk.includes(s)) && u.family !== 'sit'));
          const score = Math.min(...sk.map(s => prof.skills[s]?.score ?? 40));
          const ids = pool.length ? [...Array(8)].map((_, i) => pool[i % pool.length].id) : [];
          q = spread(ids.map(id => build(id, ctx, {score})).filter(Boolean));
          title = sk.length > 1 ? {verb: 'Спряжение', prep: 'Предлоги', past: 'Три прошедших времени'}[k] || skillName(sk[0]) : skillName(sk[0]);
        }
        focus = sk.length === 1 ? (C.skills[sk[0]] || [, ''])[1] : '';
      } else if (a.mode === 'word') {
        const w = ctx.lookup(k); if (!ready(w)) throw Error('EMPTY');
        if (['all', 'mixed'].includes(a.format)) { const v = K.lemma(w); if (!v) throw Error('INVALID'); q = [multi(v, a.format)]; title = `Спряжение: ${v}` }
        else { q = [lexical(w, 'write', ctx.pool)]; title = 'Слово' }
      } else if (a.mode === 'retry') {
        q = (old?.backlog ?? []).map(x => (x.unit ? build(x.unit, ctx, {mechanic: x.mechanic}) : null) || {...x, episode: uuid()}).map(x => ({...x, correction: false, parent: undefined}));
        title = 'Повтор трудного';
      } else if (a.mode === 'deck') {
        const src = k === 'platform' ? words : k === 'mine' ? ctx.mine : k === 'popular' ? common.filter(w => w.cat !== 'ph') : Object.hasOwn(catalog, k) ? catalog[k] : [];
        const p = src.filter(ready);
        title = ({platform: 'С уроков', mine: 'Мои слова', popular: 'Популярные слова'})[k] || packNames[k] || 'Колода';
        q = shuffle(p).slice(0, 10).map((w, i) => { const m = a.format === 'mix' ? ['pair', 'write', 'choice', 'listen', 'flash'][i % 5] : a.format; return m === 'pair' ? pairs(p) : lexical(w, m, p) });
      }
      q = q.filter(Boolean);
      if (!q.length) throw Error('EMPTY');
      const before = {}; for (const s of uniq(q.flatMap(i => i.skills || []))) before[s] = prof.skills[s]?.score ?? null;
      return {id: uuid(), q, title, focus, mode: a.mode, daily: a.mode === 'daily', minutes: a.minutes || null, pace: prof.pace.ms, before, pos: 0, done: false, log: [], backlog: [], step: freshStep(), startedAt: now.toISOString()};
    }

    function diagnose(value, p) {
      const v = stable(value);
      if (!v) return null;
      if (p.type === 'spot') return {diag: 'spot', note: `Ошибка была в «${p.given}». Правильно: ${p.fix} ${p.explanation || ''}`.trim()};
      if (p.verb != null && p.person != null && p.type !== 'spot') {
        const f = forms(p.verb), r = regular(p.verb), j = f.findIndex(x => stable(x) === v);
        if (v === stable(p.verb)) return {diag: 'infinitive', note: `Нужна личная форма, а не инфинитив: ${PEOPLE[p.person]} → ${f[p.person]}.`, skills: verbSkills(p.verb, p.person)};
        if (j >= 0 && j !== p.person) return {diag: 'person', note: `«${f[j]}» — форма для ${PEOPLE[j]}. Для ${PEOPLE[p.person]} нужна ${f[p.person]}.`, skills: verbSkills(p.verb, p.person)};
        if (v === stable(r[p.person]) && r[p.person] !== f[p.person]) return {diag: 'regularized', note: `Вы поставили правильное окончание, но ${p.verb} меняется. ${verbNote(p.verb, p.person)}`, skills: verbSkills(p.verb, p.person)};
      }
      if (p.family === 'ser') { const isSer = forms('ser').includes(p.answers[0]), other = forms(isSer ? 'estar' : 'ser'); if (other.map(stable).includes(v)) return {diag: 'ser-estar', note: `Здесь нужен ${isSer ? 'ser' : 'estar'}. ${p.rule}`, skills: ['ser-estar']}; const j = forms(isSer ? 'ser' : 'estar').findIndex(x => stable(x) === v); if (j >= 0) return {diag: 'person', note: `«${v}» — форма для ${PEOPLE[j]}. Здесь нужна ${p.answers[0]}.`, skills: ['ser-estar']} }
      if (p.family === 'prep' && ['por', 'para'].includes(v) && ['por', 'para'].includes(stable(p.answers[0]))) return {diag: 'por-para', note: `Не ${v}, а ${p.answers[0]}: ${p.rule}`, skills: ['por-para']};
      if (p.family === 'gustar' && ['gusta', 'gustan'].includes(v)) return {diag: 'gustar', note: p.explanation, skills: ['gustar']};
      if (p.family === 'gender' && ['el', 'la', 'un', 'una', 'los', 'las'].includes(v)) return {diag: 'gender', note: p.explanation, skills: p.skills};
      if (p.family === 'hay') return {diag: 'hay-estar', note: p.rule, skills: ['hay-estar']};
      if (p.rivals?.[v]) return {diag: p.tense, note: p.rivals[v], skills: p.skills};
      return null;
    }

    function advance(action, previous, ctx, now = new Date()) {
      let run = previous ? JSON.parse(JSON.stringify(previous)) : null;
      const events = [], changes = [];
      if (action.op === 'start') { run = plan(action, ctx, run, now); return {run, events, cards: changes} }
      if (!run || run.done) throw Error('STALE');
      const s = run.step, q = run.q[run.pos];
      if (action.op === 'next') { if (!s.checked) throw Error('STALE'); run.pos++; run.done = run.pos >= run.q.length; if (run.done) run.finishedAt = now.toISOString(); run.step = freshStep(); return {run, events, cards: changes} }
      if (s.checked) throw Error('STALE');
      if (action.op === 'hint') { s.hint = Math.min(2, (s.hint || 0) + 1); return {run, events, cards: changes} }
      if (action.op === 'flip') { if (q.type !== 'flash') throw Error('INVALID'); s.revealed = true; return {run, events, cards: changes} }
      const slowAt = Math.max(9000, (run.pace || 0) * 2.2), ms = Math.max(0, Math.min(600000, Number(action.ms) || 0));
      function record(p, value, kind, extra = {}) {
        if (s.saved.includes(p.id)) return null;
        s.saved.push(p.id);
        const d = OK.has(kind) || kind === 'shown' || kind === 'miss' ? null : diagnose(value, p);
        const hint = s.hint || 0, typed = ['write', 'translate', 'dictation', 'multi', 'tiles'].includes(p.mechanic || q.mechanic);
        const slow = OK.has(kind) && typed && ms > slowAt && q.type !== 'multi';
        const ok = OK.has(kind) && hint < 2;
        const ev = {episode: q.episode, parent: q.parent ?? null, session: run.id, step: run.pos, target: p.id, unit: p.unit || p.id, skills: p.skills || [], label: p.label, prompt: p.type === 'spot' ? p.tokens.join(' ') : p.say && !p.prompt ? p.say : p.prompt, answer: value, expected: p.type === 'spot' ? p.fix : p.answers[0], kind, diag: d?.diag || (kind === 'accent' ? 'accent' : kind === 'typo' ? 'typo' : null), note: d?.note || '', hint, mechanic: p.mechanic || q.mechanic, correction: !!q.correction, at: now.toISOString(), ms: q.type === 'multi' ? 0 : ms, slow, rating: null, why: q.why || null, ...extra};
        if (!q.correction && p.id && !String(p.id).startsWith('pairs:') && !String(p.id).startsWith('table:')) {
          const rating = ok && hint === 0 && kind === 'good' && !slow ? F.Rating.Good : ok ? F.Rating.Hard : F.Rating.Again;
          ev.rating = rating;
          const last = ctx.cards.find(x => x.target === p.id)?.card || F.createEmptyCard(now);
          changes.push({target: p.id, question: {id: p.id, unit: p.unit || p.id, label: p.label, type: p.type, wordId: p.wordId ?? null}, card: nextCard(last, now, rating)});
          if (!ok && p.unit) {
            const mech = p.wordId != null ? (p.mechanic === 'write' ? 'write' : p.mechanic === 'listen' ? 'choice' : 'listen') : ['choice', 'spot'].includes(p.mechanic) ? 'write' : p.mechanic;
            const again = build(p.unit, {...ctx, recent: new Set([stable(p.prompt)])}, {mechanic: mech, score: 40});
            if (again) { const r = {...again, correction: true, parent: q.episode, why: 'retry'}; run.backlog.push(r); run.q.splice(Math.min(run.q.length, run.pos + 3 + Math.floor(Math.random() * 3)), 0, r) }
          }
        }
        events.push(ev); run.log.push(ev);
        const title = kind === 'good' ? (hint ? 'Верно с подсказкой' : slow ? 'Верно, но не сразу' : 'Верно') : kind === 'accent' ? 'Почти: ударение' : kind === 'typo' ? 'Почти: опечатка' : kind === 'shown' ? 'Ответ открыт' : kind === 'miss' ? 'Пропущено' : kind === 'article' ? 'Проверьте артикль' : 'Не совсем';
        return {ok, kind, title, given: value, answer: p.type === 'spot' ? p.fix : p.answers[0], note: d?.note || (kind === 'accent' ? `Засчитано. Обратите внимание на ударение: ${p.answers[0]}.` : kind === 'typo' ? `Засчитано, но проверьте написание: ${p.answers[0]}.` : slow ? 'Ответ верный, но потребовал времени — повторим чуть раньше.' : ''), retry: !ok && !q.correction && !!p.unit};
      }
      if (q.type === 'pair') {
        const key = w => String(w.id), target = w => ({...lexical(w, 'choice', q.pairs), label: 'Пары'});
        if (action.op === 'pair') {
          const w = q.pairs.find(w => key(w) === action.left), r = q.right.find(w => key(w) === action.right);
          if (!w || !r || s.match.includes(key(w)) || s.match.includes(key(r))) throw Error('INVALID');
          s.pairLeft = key(w) === key(r) ? null : key(w); s.pairRight = null;
          if (key(w) === key(r)) { if (!s.pairMiss.some(([id]) => id === key(w))) record(target(w), r.ru, 'good'); s.match.push(key(w)); s.message = `Верно: ${w.es} — ${w.ru}.` }
          else { if (!s.pairMiss.some(([id]) => id === key(w))) { s.pairMiss.push([key(w), true]); record(target(w), r.ru, 'wrong') } s.message = 'Не эта пара. Попробуйте другой перевод.' }
          if (s.match.length === q.pairs.length) { s.checked = true; s.feedback = [{ok: !s.pairMiss.length, kind: 'good', title: 'Все пары найдены', answer: `С первой попытки: ${q.pairs.length - s.pairMiss.length} из ${q.pairs.length}`, note: ''}] }
        } else if (action.op === 'answer' && (action.skip || action.reveal)) {
          for (const w of q.pairs) if (!s.match.includes(key(w))) record(target(w), '', action.reveal ? 'shown' : 'miss');
          s.checked = true; s.feedback = [{ok: false, kind: 'shown', title: 'Ответ открыт', answer: q.pairs.map(w => w.es + ' — ' + w.ru).join('; '), note: ''}];
        } else throw Error('INVALID');
        return {run, events, cards: changes};
      }
      if (action.op !== 'answer') throw Error('INVALID');
      const parts = q.type === 'multi' ? q.parts : [q];
      const vals = (action.values || []).map(String);
      if (!action.skip && !action.reveal) {
        if (q.type === 'choice' && !q.choices.includes(vals[0])) throw Error('INVALID');
        if (q.type === 'spot' && !(Number(vals[0]) >= 0 && Number(vals[0]) < q.tokens.length)) throw Error('INVALID');
        if (q.type === 'flash' && !['know', 'forgot'].includes(vals[0])) throw Error('INVALID');
        if (parts.some((_, i) => !String(vals[i] || '').trim())) throw Error('INVALID');
      }
      s.values = vals; s.selected = q.choices ? q.choices.indexOf(vals[0]) : null; s.revealed = s.revealed || !!action.reveal;
      for (const [i, p] of parts.entries()) {
        const value = action.skip || action.reveal ? '' : vals[i] || '';
        let kind = action.reveal ? 'shown' : action.skip ? 'miss' : q.type === 'flash' ? (value === 'know' ? 'good' : 'wrong') : q.type === 'spot' ? (value === p.answers[0] ? 'good' : 'wrong') : q.type === 'choice' ? (value === p.answers[0] ? 'good' : 'wrong') : classify(value, p.answers);
        const shown = q.type === 'spot' && !action.reveal && !action.skip ? q.tokens[Number(value)] : value;
        s.feedback.push(record({...p, mechanic: p.mechanic || q.mechanic, family: p.family || q.family}, shown, kind));
      }
      s.checked = true;
      return {run, events, cards: changes};
    }

    function growth(run) {
      const after = {}; const sk = {};
      for (const [k, v] of Object.entries(run.before || {})) sk[k] = {score: v ?? 40, n: v == null ? 0 : 3};
      for (const e of run.log.filter(e => !e.correction)) {
        const ok = OK.has(e.kind) && (e.hint || 0) < 2, half = ok && (e.kind !== 'good' || e.hint || e.slow);
        for (const s of e.skills || []) { const t = sk[s] ||= {score: 40, n: 0}; t.score += .3 * ((half ? 70 : ok ? 100 : 0) - t.score); t.n++ }
      }
      for (const [k, v] of Object.entries(sk)) if (C.skills[k] && v.n) after[k] = {name: skillName(k), before: run.before?.[k] ?? null, after: Math.round(v.score)};
      return after;
    }
    function hint(q, level) {
      if (level >= 2) return q.rule || q.explanation || '';
      if (q.type === 'multi') return 'Начните с окончаний: nosotros — -mos, vosotros — ударное окончание.';
      if (q.type === 'spot') return q.rule || 'Проверьте глагол и артикль.';
      if (q.type === 'tiles') return `Первое слово: ${q.answers[0].replace(/^[¿¡]/, '').split(' ')[0]}`;
      if (q.type === 'choice') return q.rule || '';
      const a = q.answers[0]; return `Начинается на «${a.slice(0, a.length > 5 ? 2 : 1)}…»`;
    }
    const sampleSituations = () => Object.entries(C.situations).map(([key, s]) => ({key, title: s.title, place: s.place, steps: s.steps.length}));
    return {advance, classify, profile, growth, hint, skillName, skills: C.skills, situations: sampleSituations, units, canon, lexical, people: PEOPLE, forms, sizeFor, stable};
  }
  return {create, classify, stable, fold};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = vueltaEngine;
