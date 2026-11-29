const test = require('node:test');
const assert = require('node:assert/strict');
const {advance, classify, profile} = require('./learning.cjs');
const {words} = require('./material.json');
const now = new Date('2026-11-29T12:00:00Z');
const word = es => String(words.find(w => w.es === es).id);
const merge = (cards, changes) => { const m = new Map(cards.map(c => [c.target, c])); for (const c of changes) m.set(c.target, c); return [...m.values()] };

test('daily rounds are generated, not fixed: two fresh rounds share few prompts', () => {
  const a = advance({op: 'start', mode: 'daily', minutes: 5}, null, [], [], now).run.q.map(q => q.prompt);
  const b = advance({op: 'start', mode: 'daily', minutes: 5}, null, [], [], now).run.q.map(q => q.prompt);
  const shared = a.filter(p => b.includes(p)).length;
  assert.ok(a.length >= 8);
  assert.ok(shared <= a.length / 2, `too many repeats: ${shared}`);
});

test('a wrong verb form is diagnosed and retried later in a different sentence', () => {
  let run = advance({op: 'start', mode: 'skill', key: 'pres-go'}, null, [], [], now).run;
  run.q[0] = {...run.q[0], type: 'write', mechanic: 'write'};
  const q = run.q[0];
  const res = advance({op: 'answer', values: ['xyz'], ms: 3000}, run, [], [], now);
  assert.equal(res.events[0].kind, 'wrong');
  const retry = res.run.q.find((x, i) => i > 0 && x.correction);
  assert.ok(retry, 'retry inserted');
  assert.equal(retry.unit, q.unit);
  assert.ok(res.run.q.indexOf(retry) >= 3, 'retry is spaced out');
});

test('a regularized irregular verb gets a specific explanation', () => {
  const run = advance({op: 'start', mode: 'skill', key: 'pres-go'}, null, [], [], now).run;
  const q = run.q.find(x => x.verb === 'salir' && x.person === 0) || {...run.q[0], verb: 'salir', person: 0, answers: ['salgo'], type: 'write', mechanic: 'write', family: 'verb', unit: 'verb:salir:0', id: 'verb:salir:0'};
  run.q[0] = q; run.step.checked = false;
  const res = advance({op: 'answer', values: ['salo']}, run, [], [], now);
  assert.equal(res.events[0].diag, 'regularized');
  assert.match(res.run.step.feedback[0].note, /-go/);
});

test('missing accent counts as correct but marked; slow correct answer is rated Hard', () => {
  assert.equal(classify('trabajais', ['trabajáis']), 'accent');
  assert.equal(classify('tu', ['tú']), 'wrong');
  const run = advance({op: 'start', mode: 'skill', key: 'pres-reg'}, null, [], [], now).run;
  run.q[0] = {...run.q[0], type: 'write', mechanic: 'write'};
  const slow = advance({op: 'answer', values: [run.q[0].answers[0]], ms: 30000}, run, [], [], now);
  assert.equal(slow.events[0].slow, true);
  assert.equal(slow.events[0].rating, 3 - 1);
});

test('dormir conjugation table grades each person separately', () => {
  const run = advance({op: 'start', mode: 'word', key: word('dormir'), format: 'all'}, null, [], [], now).run;
  assert.deepEqual(run.q[0].parts.map(p => p.answers[0]), ['duermo', 'duermes', 'duerme', 'dormimos', 'dormís', 'duermen']);
  const r = advance({op: 'answer', values: ['duermo', 'duermes', 'duerme', 'dormimos', 'dormis', 'dormen']}, run, [], [], now);
  assert.deepEqual(r.events.map(e => e.kind), ['good', 'good', 'good', 'good', 'accent', 'wrong']);
});

test('pairs keep the left word selected after a miss and do not grade twice', () => {
  const run = advance({op: 'start', mode: 'deck', key: 'platform', format: 'pair'}, null, [], [], now).run;
  const q = run.q[0], [a, b] = q.pairs.map(w => String(w.id));
  const wrong = advance({op: 'pair', left: a, right: b}, run, [], [], now);
  assert.equal(wrong.run.step.pairLeft, a);
  const fixed = advance({op: 'pair', left: a, right: a}, wrong.run, [], [], now);
  assert.equal(fixed.events.length, 0);
  assert.deepEqual(fixed.run.step.match, [a]);
});

test('profile finds weak skills and the next daily round targets them', () => {
  let cards = [], history = [];
  for (let k = 0; k < 6; k++) {
    let run = advance({op: 'start', mode: 'skill', key: 'por-para'}, null, [], cards, now, history).run;
    const q = {...run.q[0], type: 'write', mechanic: 'write'}; run.q[0] = q;
    const r = advance({op: 'answer', values: [q.answers[0] === 'por' ? 'para' : 'por']}, run, [], cards, now, history);
    history.push(...r.events); cards = merge(cards, r.cards);
  }
  const p = profile(history, now, 0);
  assert.equal(p.weak[0].id, 'por-para');
  assert.ok(p.mistakes.length >= 1);
  const daily = advance({op: 'start', mode: 'daily', minutes: 5}, null, [], cards, now, history).run;
  assert.ok(daily.q.some(q => q.skills?.includes('por-para')), 'weak skill appears in the daily round');
  assert.match(daily.focus, /Por или para/);
});

test('situations run their steps in order with context', () => {
  const run = advance({op: 'start', mode: 'situation', key: 'bar'}, null, [], [], now).run;
  assert.equal(run.q.length, 4);
  assert.deepEqual(run.q.map(q => q.context.step), [1, 2, 3, 4]);
});

test('streak counts consecutive days', () => {
  const day = d => ({target: 'g:hay:0', kind: 'good', at: new Date(now - d * 864e5).toISOString(), skills: ['hay-estar']});
  assert.equal(profile([day(2), day(1), day(0)], now, 0).streak, 3);
  assert.equal(profile([day(3), day(1)], now, 0).streak, 1);
});

test('past tenses conjugate irregular and spelling-change verbs correctly', () => {
  const {forms} = require('../public/study/tenses.js');
  assert.deepEqual(forms.indef('hacer'), ['hice', 'hiciste', 'hizo', 'hicimos', 'hicisteis', 'hicieron']);
  assert.equal(forms.indef('buscar')[0], 'busqué');
  assert.equal(forms.indef('empezar')[0], 'empecé');
  assert.equal(forms.indef('dormir')[2], 'durmió');
  assert.equal(forms.indef('leer')[5], 'leyeron');
  assert.equal(forms.perf('volver')[3], 'hemos vuelto');
  assert.equal(forms.perf('leer')[0], 'he leído');
  assert.deepEqual(forms.imperf('ir'), ['iba', 'ibas', 'iba', 'íbamos', 'ibais', 'iban']);
  assert.equal(forms.imperf('trabajar')[3], 'trabajábamos');
});

test('a form from the wrong tense is explained through the time marker', () => {
  const run = advance({op: 'start', mode: 'skill', key: 'indef'}, null, [], [], now).run;
  run.q[0] = {...run.q[0], type: 'write', mechanic: 'write'};
  const q = run.q[0], person = +q.unit.split(':')[3], perfect = require('../public/study/tenses.js').forms.perf(q.lemma)[person];
  const res = advance({op: 'answer', values: [perfect]}, run, [], [], now);
  assert.equal(res.events[0].kind, 'wrong');
  assert.equal(res.events[0].diag, 'indef');
  assert.match(res.run.step.feedback[0].note, /pretérito perfecto/);
  assert.match(q.explanation, /indefinido/);
});
