const core=vueltaEngine.create({content:vueltaContent,curriculum,tenses:vueltaTenses,fsrs:FSRS,words,catalog,packNames,uuid:()=>crypto.randomUUID()});
const localCards=[],localHistory=[],OKK=new Set(['good','hard','accent','typo']);
let ui={key:null},lastInput=null,speechVoice=null,remoteProfile=null;
const tzOffset=()=>new Date().getTimezoneOffset();
const emptyProfile={skills:{},weak:[],pace:{ms:0,label:'unknown'},accuracy:null,streak:0,today:0,week:[],mistakes:[],level:1,total:0};
function learner(){return cloud.user?(remoteProfile||emptyProfile):core.profile(localHistory,new Date(),tzOffset())}
function localDue(){const now=Date.now();return localCards.filter(c=>Date.parse(c.card.due)<=now).length}
function localCtx(){const pool=[...words,...allPacks,...mine];const byId=new Map(pool.map(w=>[String(w.id),w]));return {cards:localCards,history:localHistory,mine,pool,tz:tzOffset(),lookup:id=>byId.get(String(id))}}

// ---- dispatch: guests run the engine locally, signed-in users go through the API ----
function act(action){
  const q=currentRun?.q?.[currentRun.pos];
  if(action.op==='answer'&&ui.shownAt)action={...action,ms:Math.round(performance.now()-ui.shownAt)};
  if(cloud.user)return onlineStep(action);
  try{
    const tx=core.advance(action,currentRun,localCtx(),new Date());
    currentRun=tx.run;localHistory.push(...tx.events);
    for(const c of tx.cards){const i=localCards.findIndex(x=>x.target===c.target);if(i>=0)localCards[i]=c;else localCards.push(c)}
    afterStep(action,q);
  }catch(e){networkNote(e.message==='EMPTY'?'Для этой темы пока нет заданий.':'Ответ не принят. Заполните поле или выберите вариант.')}
}
function afterStep(action){
  if(currentRun?.done&&currentRun.daily)dailyDone=true;
  if(action.op==='start'){go('round');return}
  renderRound();
  const s=currentRun?.step;
  if(currentRun?.done)$('result-title')?.focus();
  else if(s?.checked)main.querySelector('[data-act="next"]')?.focus({preventScroll:true});
  else if(action.op==='next'){window.scrollTo(0,0);focusQuestion()}
  else if(action.op==='pair')main.querySelector(`[data-pair="${ui.pairLeft?'r':'l'}"]:not(:disabled)`)?.focus({preventScroll:true});
  else if(action.op==='hint')main.querySelector('[data-field]')?.focus();
}
function focusQuestion(){const f=main.querySelector('[data-field]:not([readonly])');if(f&&matchMedia('(pointer:fine)').matches)f.focus({preventScroll:true});else $('question')?.focus({preventScroll:true})}
function start(mode,extra={}){act({op:'start',mode,...extra})}

// ---- speech ----
function pickVoice(){const v=speechSynthesis.getVoices();speechVoice=v.find(x=>x.lang==='es-ES')||v.find(x=>x.lang?.startsWith('es'))||null}
if('speechSynthesis' in window){pickVoice();speechSynthesis.addEventListener?.('voiceschanged',pickVoice)}
function browserSpeak(text,rate){if(!('speechSynthesis' in window))return false;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='es-ES';if(speechVoice)u.voice=speechVoice;u.rate=rate*.95;speechSynthesis.speak(u);return true}
// Recorded voice for signed-in users; the browser voice is the fallback (often missing on Android/Linux).
const voiceClips=new Map(),player=new Audio();player.preload='auto';
function voiceClip(text){if(!voiceClips.has(text))voiceClips.set(text,fetch('/api/say?t='+encodeURIComponent(text),{credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error(r.status);return r.blob()}).then(b=>URL.createObjectURL(b)).catch(e=>{voiceClips.delete(text);throw e}));return voiceClips.get(text)}
function speak(text,rate=1){
  if(!text)return false;
  if(!cloud.user)return browserSpeak(text,rate);
  speechSynthesis?.cancel?.();player.pause();
  voiceClip(text).then(src=>{player.src=src;player.playbackRate=rate;player.preservesPitch=true;return player.play()}).catch(()=>browserSpeak(text,rate));
  return true;
}
const canSpeak=()=>!!cloud.user||'speechSynthesis' in window;

// ---- rendering ----
// The cue goes right after the gap in brackets, the way Spanish exercise books print it: «Ayer ___ (comer) paella».
const sentence=(q,fill)=>esc(q.prompt).replace('___',(fill?`<span class="gap filled">${esc(fill)}</span>`:'<span class="gap" aria-label="пропуск">____</span>')+(q.cue&&!fill?` <span class="cue">(${esc(q.cue)})</span>`:''));
const whyLabel={weak:'Слабое место',mistake:'Прошлая ошибка',retry:'Та же ошибка, другая фраза'};
const askByFamily={verb:'Поставьте глагол в нужную форму',tense:'Какое время нужно? Смотрите на начало фразы',ser:'Ser или estar?',hay:'Hay или está?',prep:'Какой предлог?',gender:'Какой артикль?',poss:'Чьё это? Выберите форму',gustar:'Gusta, gustan или кому?',tener:'Поставьте tener в нужную форму'};
function instruction(q){
  const m=q.mechanic,sitDir={'ВЫБЕРИТЕ РЕПЛИКУ':'Что ответить?','СЛУШАЙТЕ · ВЫБЕРИТЕ':'Послушайте и выберите ответ','СОБЕРИТЕ ФРАЗУ':'Соберите реплику','RU → ES · НАПИШИТЕ':'Скажите это по-испански'};
  if(q.family==='sit')return sitDir[q.dir]||'';
  if(q.type==='multi')return 'Проспрягайте глагол';
  if(q.type==='pair')return '';
  if(q.type==='spot'||m==='dictation')return '';
  if(q.type==='tiles')return 'Соберите фразу по-испански';
  if(m==='translate')return 'Переведите на испанский';
  if(q.wordId!=null)return m==='listen'?'':q.type==='flash'?'Вспомните перевод':q.type==='write'?(/^(el|la|los|las) /.test(q.answers[0])?'Как это по-испански? С артиклем':'Как это по-испански?'):'Как это по-русски?';
  return askByFamily[q.family]||q.label||'';
}
function cellsHtml(r){return r.q.map((x,i)=>{const miss=r.log.some(e=>e.step===i&&!e.correction&&!OKK.has(e.kind));return `<i class="${i<r.pos?(miss?'miss':'done'):i===r.pos?'now':''}"></i>`}).join('')}
function renderRound(){
  const r=currentRun;if(!r){go('home');return}
  document.body.classList.add('inround');
  if(r.done){summary();return}
  const q=r.q[r.pos],s=r.step,f=s.checked;
  if(ui.key!==q.episode){ui={key:q.episode,values:[],selected:null,tiles:[],pairLeft:s.pairLeft,shownAt:performance.now(),fresh:true};if(q.say)setTimeout(()=>speak(q.say),250);const upcoming=r.q[r.pos+1]?.say;if(cloud.user&&upcoming)voiceClip(upcoming).catch(()=>{})}
  if(q.type==='pair'&&s.match.includes(ui.pairLeft))ui.pairLeft=null;
  const gapItem=q.prompt?.includes('___')&&q.type!=='tiles';
  const said=q.say&&(!q.prompt||q.type==='write'||q.wordId!=null);
  let head='';
  if(q.context)head+=`<div class="context"><span class="who">${esc(q.context.who)}, ${esc(q.context.place)}. Реплика ${q.context.step} из ${q.context.of}</span>${q.context.es?`<span class="line" lang="es">${q.context.es&&q.say===q.context.es&&!f?'<span class="sr">Реплика скрыта — послушайте</span>…':esc(q.context.es)}</span>`:''}${q.context.ru&&(f||!q.say)?`<span class="ru">${esc(q.context.ru)}</span>`:''}</div>`;
  if(said)head+=`<div class="listen"><button type="button" class="play" data-say-q="1">${ic('speaker')}Слушать</button><button type="button" class="play slow" data-say-q="0.65">Медленно</button>${canSpeak()?'':`<p class="small muted">Озвучка недоступна в этом браузере. Текст: <span lang="es">${esc(q.say)}</span></p>`}</div>`;
  let promptHtml='';
  if(q.type==='multi')promptHtml=`<p class="prompt" id="question" tabindex="-1" lang="es">${esc(q.prompt)}</p>`;
  else if(q.type==='pair')promptHtml=`<p class="prompt" id="question" tabindex="-1">${esc(q.prompt)}</p>`;
  else if(q.type==='spot')promptHtml=`<p class="prompt" id="question" tabindex="-1">Нажмите на слово с ошибкой</p>`;
  else if(said&&q.wordId!=null)promptHtml=`<p class="prompt" id="question" tabindex="-1" lang="es">${f?esc(q.prompt):'Что вы услышали?'}</p>`;
  else if(said)promptHtml=`<p class="prompt" id="question" tabindex="-1">${f?`<span lang="es">${esc(q.say)}</span>`:'Запишите, что услышали'}</p>`;
  else if(gapItem)promptHtml=`<p class="prompt" id="question" tabindex="-1" lang="es">${sentence(q,f?q.answers[0]:'')}</p>`;
  else promptHtml=`<p class="prompt" id="question" tabindex="-1" ${q.type==='choice'&&q.wordId!=null?'lang="es"':''}>${esc(q.prompt)}</p>`;
  const gloss=q.gloss&&!said?`<p class="gloss">${esc(q.gloss)}</p>`:q.ru&&gapItem?`<p class="gloss">${esc(q.ru)}</p>`:'';
  const ask=instruction(q),why=q.correction?whyLabel.retry:whyLabel[q.why]?whyLabel[q.why]+(q.why==='weak'&&q.skills?.[0]?': '+core.skillName(q.skills[0]).toLowerCase():''):'';
  main.innerHTML=`<div class="round"><div class="roundbar"><button class="iconbtn" data-act="leave" aria-label="Выйти из раунда">${ic('close')}</button><div class="cells" role="progressbar" aria-label="Прогресс раунда" aria-valuemin="0" aria-valuemax="${r.q.length}" aria-valuenow="${r.pos}">${cellsHtml(r)}</div><span class="counter">${r.pos+1} из ${r.q.length}</span></div>
  <div class="stage ${ui.fresh?'enter':''}">${ask||why?`<div class="task">${ask?`<h2>${esc(ask)}</h2>`:''}${why?`<span class="why">${esc(why)}</span>`:''}</div>`:''}
  <div class="sheet">${head}${promptHtml}${gloss}
  <form id="response" autocomplete="off">${exercise(q,s,f)}</form>
  ${s.hint&&!f?`<p class="hintbox" role="status">${esc(core.hint(q,s.hint))}</p>`:''}
  ${f?feedbackHtml(q,s):''}</div>
  </div>${dock(q,s,f)}</div>`;
  ui.fresh=false;
}
function field(i,label,f,value,struck){return `<label class="sr" for="f${i}">${esc(label)}</label><input class="input answer${struck?' struck':''}" id="f${i}" data-field="${i}" lang="es" spellcheck="false" autocomplete="off" autocapitalize="none" enterkeyhint="done" value="${esc(value??'')}" ${f?'readonly':''}>`}
const accentKeys=f=>f?'':`<div class="accents" aria-label="Испанские буквы">${['á','é','í','ó','ú','ñ','ü','¿','¡'].map(c=>`<button type="button" data-ch="${c}" tabindex="-1" aria-label="Вставить ${c}">${c}</button>`).join('')}</div>`;
function exercise(q,s,f){
  if(q.type==='write'){const v=f?s.values[0]:ui.values[0];return `${field(0,'Ваш ответ',f,v,f&&s.feedback?.[0]&&!s.feedback[0].ok)}${accentKeys(f)}`}
  if(q.type==='multi')return `<div class="persons">${q.parts.map((p,i)=>`<label>${esc(p.person)}<input class="input" data-field="${i}" lang="es" spellcheck="false" autocomplete="off" autocapitalize="none" value="${esc((f?s.values:ui.values)[i]??'')}" ${f?'readonly':''}></label>`).join('')}</div>${accentKeys(f)}`;
  if(q.type==='choice'){const picked=f?s.selected:ui.selected;return `<div class="options ${q.choices.every(c=>c.length<18)?'two':''}" role="group" aria-label="Варианты ответа">${q.choices.map((v,i)=>{const cls=f?(v===q.answers[0]?'right':i===picked?'wrong':''):'';return `<button type="button" class="option ${cls}" data-select="${i}" aria-pressed="${picked===i}" ${f?'disabled':''} ${q.wordId!=null||q.family==='sit'?'':'lang="es"'}><kbd>${i+1}</kbd><span>${esc(v)}</span></button>`}).join('')}</div>`}
  if(q.type==='tiles'){const used=f?[]:ui.tiles,chosen=f?String(s.values[0]||'').split(' ').filter(Boolean):used.map(i=>q.tokens[i]);return `<div class="tiles-out" aria-live="polite" aria-label="Собранная фраза">${chosen.length?chosen.map((t,k)=>`<button type="button" class="tok" data-untile="${k}" lang="es" ${f?'disabled':''}>${esc(t)}</button>`).join(''):'<span class="muted small">Нажимайте на слова по порядку</span>'}</div>${f?'':`<div class="tiles-in">${q.tokens.map((t,i)=>`<button type="button" class="tok" data-tile="${i}" lang="es" ${used.includes(i)?'disabled':''}>${esc(t)}</button>`).join('')}</div>`}`}
  if(q.type==='spot')return `<div class="spot" lang="es">${q.tokens.map((t,i)=>`<button type="button" data-spot="${i}" class="${f&&String(i)===q.answers[0]?'wrong':''}" ${f?'disabled':''}>${esc(t)}</button>`).join('')}</div>`;
  if(q.type==='flash')return s.revealed||f?`<div class="flashcard"><span lang="es">${esc(q.prompt)}</span><p class="muted" style="font-size:20px;font-weight:500;margin-top:8px">${esc(q.answers[0])}</p></div>`:`<div class="flashcard" lang="es">${esc(q.prompt)}</div>`;
  if(q.type==='pair'){const btn=(w,side)=>{const done=s.match.includes(String(w.id)),pressed=(side==='l'?ui.pairLeft:null)===String(w.id);return `<button type="button" class="pairbtn ${done?'matched':''}" data-pair="${side}" data-id="${esc(w.id)}" aria-pressed="${pressed}" ${done||f?'disabled':''} ${side==='l'?'lang="es"':''}>${esc(side==='l'?w.es:w.ru)}</button>`};return `<div class="pairs"><div>${q.pairs.map(w=>btn(w,'l')).join('')}</div><div>${q.right.map(w=>btn(w,'r')).join('')}</div></div><p class="small muted" role="status">${esc(s.message)}</p>`}
  return '';
}
function feedbackHtml(q,s){
  const fb=s.feedback,good=fb.every(x=>x.ok),multi=q.type==='multi';
  const full=q.type==='spot'?q.fix:q.full&&q.prompt?.includes('___')?q.prompt.replace('___',q.answers[0]):q.say&&q.type==='write'?null:null;
  const body=multi?fb.map((x,i)=>`<p class="part"><strong>${esc(q.parts[i].person)}</strong>${x.ok?'':`<span class="given">${esc(x.given||'—')}</span>`}<span class="correct">${esc(x.answer)}</span>${x.note?`<span class="muted">${esc(x.note)}</span>`:''}</p>`).join(''):fb.map(x=>`${!x.ok&&x.given&&!['pair','write','choice'].includes(q.type)?`<p>Вы ответили: <span class="given" lang="es">${esc(x.given)}</span></p>`:''}${q.type==='pair'?`<p>${esc(x.answer)}</p>`:`<p class="correct" lang="es">${esc(full||x.answer)}</p>`}${x.note?`<p>${esc(x.note)}</p>`:''}`).join('');
  const extra=q.ru&&(q.mechanic==='dictation'||q.type==='spot')?`<p class="muted">${esc(q.ru)}</p>`:'';
  const why=!good&&q.explanation&&!fb.some(x=>x.note&&x.note.includes(q.explanation))&&q.type!=='pair'?`<p>${esc(q.explanation)}</p>`:'';
  const title=multi?(good?'Все формы верны':`Верно ${fb.filter(x=>x.ok).length} из ${fb.length}`):fb[0]?.title||'';
  const retry=fb.some(x=>x.retry)?'<p class="small muted">Это правило вернётся через пару заданий в другой фразе.</p>':'';
  return `<section class="feedback ${good?'good':'bad'}" role="status" aria-live="polite"><h2>${ic(good?'check':'refresh')}${esc(title)}</h2>${body}${extra}${why}${retry}${q.type!=='pair'?`<div><button class="link" type="button" data-act="explain">${ic('book')}Почему так</button>${q.say?` <button class="link" type="button" data-say-q="1">${ic('speaker')}Ещё раз</button>`:''}</div>`:''}</section>`;
}
function dock(q,s,f){
  if(f)return `<div class="dock"><div class="dock-in"><button class="go" type="button" data-act="next">${currentRun.pos+1>=currentRun.q.length?'Итоги':'Дальше'} ${ic('arrow')}</button></div></div>`;
  const helpLabel=['Подсказка','Правило','Показать ответ'][s.hint||0];
  const help=q.type==='pair'?'<button class="ghost" type="button" data-act="reveal">Показать ответ</button>':q.type==='flash'?'':`<button class="ghost" type="button" data-act="help">${helpLabel}</button>`;
  if(q.type==='flash')return `<div class="dock"><div class="dock-in">${s.revealed?'<button class="soft" type="button" data-act="forgot">Не вспомнил</button><button class="go" type="button" data-act="know">Помню</button>':'<button class="go" type="button" data-act="flip">Показать перевод</button>'}</div></div>`;
  const check=['write','multi','tiles'].includes(q.type)?`<button class="go" type="submit" form="response">Проверить</button>`:'';
  return `<div class="dock"><div class="dock-in">${help}${check}</div></div>`;
}

// ---- answering ----
function collect(){const q=currentRun.q[currentRun.pos];if(q.type==='choice')return ui.selected==null?null:[q.choices[ui.selected]];if(q.type==='tiles')return ui.tiles.length?[ui.tiles.map(i=>q.tokens[i]).join(' ')]:null;const n=q.type==='multi'?q.parts.length:1,v=[...Array(n)].map((_,i)=>String(ui.values[i]??''));return v.every(x=>x.trim())?v:null}
function submitAnswer(){const r=currentRun;if(!r||r.done||r.step.checked)return;const v=collect();if(!v){const q=r.q[r.pos];announce(q.type==='choice'?'Выберите вариант.':q.type==='tiles'?'Соберите фразу из слов.':'Заполните поле или откройте подсказку.');const live=$('response');live.querySelector('.err')?.remove();live.insertAdjacentHTML('afterbegin',`<p class="err small" role="status">${q.type==='choice'?'Выберите вариант.':q.type==='tiles'?'Соберите фразу из слов.':'Заполните поле — или нажмите «Подсказка».'}</p>`);return}act({op:'answer',values:v})}
function helpStep(){const s=currentRun.step;if((s.hint||0)>=2)act({op:'answer',values:[],reveal:true});else act({op:'hint'})}
function insertChar(ch){const el=lastInput&&lastInput.isConnected&&!lastInput.readOnly?lastInput:main.querySelector('[data-field]:not([readonly])');if(!el)return;const a=el.selectionStart??el.value.length,b=el.selectionEnd??a;el.value=el.value.slice(0,a)+ch+el.value.slice(b);el.focus();el.setSelectionRange(a+ch.length,a+ch.length);ui.values[+el.dataset.field]=el.value}

function explainCurrent(step){
  const r=currentRun,q=step!=null?r.q[step]:r.q[r.pos];if(!q)return;
  if(q.wordId!=null||q.type==='multi'||q.type==='pair')return showExplanation(q,step??r.pos);
  const lessonId={place:'prep:place',transport:'prep:metro',contraction:'prep:al',purpose:'prep:por',contento:'prep:con',possessive:'poss:mi'}[q.lesson]||(q.unit?.startsWith('g:ten')?'phrase:sed':q.unit?.startsWith('verb:')||q.unit?.startsWith('t:')?q.unit:'');
  const answers=r.log.filter(e=>e.step===(step??r.pos)&&e.answer&&!OKK.has(e.kind));
  const right=q.type==='spot'?q.fix:q.prompt?.includes('___')?q.prompt.replace('___',q.answers[0]):q.answers[0];
  popup('Почему так',`<div class="answer-guide">${answers.map(e=>`<p class="guide-contrast">Ваш ответ: <strong>${esc(e.answer)}</strong>. Нужно: <strong>${esc(e.expected)}</strong>.</p>`).join('')}<section class="guide-item"><h3 lang="es">${esc(right)}</h3>${q.explanation?`<p>${esc(q.explanation)}</p>`:''}${q.rule&&q.rule!==q.explanation?`<p>${esc(q.rule)}</p>`:''}${q.ru?`<div class="guide-example"><span lang="es">${esc(q.full||right)}</span><span>${esc(q.ru)}</span></div>`:''}</section>${lessonId?topicRuleMarkup({id:lessonId}):''}</div><div class="format-actions"><button class="primary" data-act="close">${r.done?'К итогам':'К заданию'} ${ic('arrow')}</button></div>`);
  modal.scrollTop=0;
}

// ---- summary ----
function summary(){
  const r=currentRun,first=r.log.filter(e=>!e.correction),good=first.filter(e=>OKK.has(e.kind)&&!e.hint),helped=first.filter(e=>OKK.has(e.kind)&&e.hint),miss=first.filter(e=>!OKK.has(e.kind));
  const grow=Object.entries(core.growth(r)).filter(([k])=>!['vocab'].includes(k)).sort((a,b)=>(b[1].after-(b[1].before??40))-(a[1].after-(a[1].before??40))).slice(0,6);
  const problems=[...new Map(miss.map(e=>[e.unit||e.target,e])).values()];
  const p=learner();
  const tally=[good.length&&`<b>${good.length}</b> сразу верно`,helped.length&&`<b>${helped.length}</b> с подсказкой`,miss.length&&`<b>${pluralRu(miss.length,['ошибка','ошибки','ошибок'])}</b>`].filter(Boolean).join(', ');
  main.innerHTML=`<div class="round"><div class="roundbar"><button class="iconbtn" data-act="leave" aria-label="Закрыть итоги">${ic('close')}</button><div class="cells" aria-hidden="true">${cellsHtml({...r,pos:r.q.length})}</div><span class="counter">Готово</span></div>
  <div class="stage result"><p class="muted">${esc(r.title)}</p><h1 id="result-title" tabindex="-1">${miss.length?'Раунд пройден':'Без единой ошибки'}</h1>
  <p class="result-line">${tally||'Ответов нет'}.</p>
  ${grow.length?`<section class="block"><h2>Навыки после раунда</h2>${grow.map(([k,g])=>{const d=g.after-(g.before??40);return `<div class="skillrow"><strong>${esc(g.name)}</strong><span class="delta ${d>0?'up':d<0?'down':''}">${g.before==null?`${g.after}, первый замер`:`${g.before} → ${g.after}`}</span>${scoreBar(g.after)}</div>`}).join('')}</section>`:''}
  ${problems.length?`<section class="block"><h2>Что разобрать</h2>${problems.map(e=>`<div class="mistake"><span class="small muted" lang="es">${esc(e.prompt)}</span><span>${e.answer?`<span class="was">${esc(e.answer)}</span> → `:''}<span class="right" lang="es">${esc(e.expected)}</span></span>${e.note?`<p>${esc(e.note)}</p>`:''}<div><button class="link" data-explain-step="${e.step}">${ic('book')}Почему так</button></div></div>`).join('')}</section>`:''}
  <p class="muted">${cloud.user?`Серия: ${pluralRu(p.streak||1,['день','дня','дней'])}. `:'Без входа результаты не сохраняются. '}${r.daily&&problems.length?'Ошибки вернутся в следующем раунде в других фразах.':''}</p>
  <div class="actions"><button class="go" data-act="daily">Ещё раунд ${ic('arrow')}</button>${r.backlog.length?'<button class="soft" data-act="retry">Повторить трудное</button>':''}<button class="outline" data-act="leave">На главную</button></div></div></div>`;
}
