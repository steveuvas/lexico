const cloud={ready:false,user:null,w:null,spaces:[],version:0,due:0,working:false,pending:null,editing:null};
const activeSpace=()=>cloud.spaces.find(s=>s.id===cloud.w);
function networkNote(text,action,label){const el=$('cloudstatus');el.replaceChildren(document.createTextNode(text));if(action){const b=document.createElement('button');b.dataset.cloud=action;b.textContent=label;el.append(b)}}
async function send(body){const res=await fetch('/api/vuelta',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({space:cloud.w,tz:tzOffset(),...body})});const r=await res.json().catch(()=>({}));if(!res.ok)throw Object.assign(Error(r.error||'Не удалось сохранить. Попробуйте ещё раз.'),{status:res.status});return r}
const usableRun=run=>run&&run.mode&&Array.isArray(run.q)?run:null;
async function refreshCloud(redraw=true){
  const r=await fetch('/api/vuelta?tz='+tzOffset(),{cache:'no-store',credentials:'same-origin'});if(!r.ok)throw Error('Не удалось загрузить словарь и прогресс.');
  const b=await r.json(),was=cloud.user;
  Object.assign(cloud,{ready:true,user:b.user,w:b.w??null,spaces:b.spaces??[],due:b.due??0,version:b.version??0});
  remoteProfile=b.profile||null;
  if(b.user||was){mine.splice(0,mine.length,...(b.entries||[]));if(!(page==='round'&&currentRun?.done))currentRun=usableRun(b.run);dailyDone=!!(currentRun?.daily&&currentRun.done&&new Date(currentRun.finishedAt).toDateString()===new Date().toDateString())||!!remoteProfile?.doneToday}
  if(redraw){header();if(page==='home')home();else if(page==='dict')dictRows();else if(page==='progress')progress();else if(page==='practice')practice();else if(page==='round')renderRound()}
  networkNote('');updateBadge();
}
async function bootstrap(){try{await refreshCloud();if(!modal.open)resumeImport();else if($('confirmimport'))previewImport(imported)}catch{cloud.ready=false;networkNote('Не удалось загрузить аккаунт — можно заниматься без сохранения.','refresh','Повторить')}}
function updateBadge(){const n=cloud.user?cloud.due:localDue();try{if(n)navigator.setAppBadge?.(n);else navigator.clearAppBadge?.()}catch{}}

function accountPanel(){if(!cloud.user)return popup('Аккаунт Vuelta','<p>Войдите, чтобы сохранять слова, серию и карту навыков и продолжать занятие с другого устройства. Словарь можно разделить по приглашению, а история ответов останется личной.</p><div class="accountlinks"><a class="primary" href="/auth">Войти или зарегистрироваться</a></div>');const a=activeSpace();popup('Мой аккаунт',`<p>${esc(cloud.user.name)}</p><p class="modalnote">Активный словарь: ${esc(a?.name)}. История ответов доступна только вам.</p><div class="accountlinks">${cloud.spaces.length>1?`<label for="spaces">Переключить словарь</label><select id="spaces">${cloud.spaces.map(s=>`<option value="${esc(s.id)}" ${s.id===cloud.w?'selected':''}>${esc(s.name)}</option>`).join('')}</select><button class="soft" data-cloud="switch">Открыть выбранный словарь</button>`:''}${a?.owner?'<button class="primary" data-cloud="invite">Пригласить в словарь</button><p class="small muted">Ссылка на 48 часов для одного участника. Новая ссылка заменяет предыдущую.</p>':''}<button class="soft" data-cloud="logout">Выйти</button></div><p id="accountstatus" role="status"></p>`)}
async function changeAccount(op){if(cloud.working)return;cloud.working=true;try{const data=await send({op,to:$('spaces')?.value});if(op==='invite'){const url=new URL('/join',location.origin);url.hash=data.token;popup('Приглашение в словарь',`<p>Отправьте эту ссылку тому, с кем занимаетесь. Участник сможет добавлять и исправлять слова, но не увидит ваши ответы.</p><label for="inviteurl">Одноразовая ссылка</label><input id="inviteurl" class="input" readonly value="${esc(url.href)}"><div class="actions"><button class="primary" data-cloud="copyinvite">Скопировать ссылку</button></div><p id="accountstatus" role="status"></p>`)}else location.replace('/')}catch(e){const el=$('accountstatus');if(el)el.textContent=e.message}finally{cloud.working=false}}

async function onlineStep(action,replay=false){
  if(cloud.working||(!replay&&cloud.pending))return;
  const payload=replay?cloud.pending:{...action,space:cloud.w,version:cloud.version,cmd:crypto.randomUUID()};if(!payload)return;
  const q=currentRun?.q?.[currentRun.pos];
  cloud.working=true;cloud.pending=payload;main.inert=true;
  const slow=setTimeout(()=>networkNote('Сохраняем…'),400);
  try{
    const data=await send(payload);cloud.version=data.version;currentRun=usableRun(data.run);cloud.pending=null;main.inert=false;clearTimeout(slow);networkNote('');
    if(currentRun?.done&&currentRun.daily)dailyDone=true;
    if(currentRun?.done)refreshCloud(false).then(()=>{if(page==='round')renderRound()}).catch(()=>{});
    afterStep(payload,q);
  }catch(e){clearTimeout(slow);if(e.status===409)networkNote(e.message,'reload','Загрузить занятие');else if(e.status===400||e.status===401){cloud.pending=null;networkNote(e.message,e.status===401?'signin':null,'Войти')}else networkNote('Не удалось подтвердить сохранение. Ответ остался на экране.','retry','Повторить сохранение')}
  finally{cloud.working=false;main.inert=false}
}

async function persistImport(){if(cloud.working)return;annotate();const good=imported.filter(w=>w.state==='new');if(!good.length||totals()[2])return;const items=good.map(w=>({es:w.es.trim(),ru:w.ru.trim(),meta:{cat:Object.hasOwn(part,w.cat)?w.cat:'mine',status:w.status||'unverified',...Object.fromEntries(['raw','meaning','forms','example'].filter(k=>typeof w[k]==='string').map(k=>[k,w[k]]))}}));cloud.working=true;const b=$('confirmimport');b.disabled=true;try{const result=await send({op:'import',items});await refreshCloud(false);group='mine';query='';draft='';imported=[];go('dict');networkNote(`В словаре сохранено новых записей: ${result.added}. Они появятся в ближайших раундах.`)}catch(e){transferError('Не удалось подтвердить сохранение. Список оставлен для повторной отправки.');b.disabled=false}finally{cloud.working=false}}
function editWord(id){const w=mine.find(x=>String(x.id)===id);if(!w)return;cloud.editing={id,version:w.version};popup('Исправить запись',`<form id="editword"><label for="editEs">Испанское слово</label><input class="input" id="editEs" maxlength="250" required value="${esc(w.es)}"><label for="editRu">Русский перевод</label><input class="input" id="editRu" maxlength="500" required value="${esc(w.ru)}"><div class="actions"><button class="primary">Сохранить в словаре</button></div></form><p role="status" id="editstatus"></p>`)}
async function saveWord(){if(cloud.working)return;cloud.working=true;try{await send({op:'edit',...cloud.editing,es:$('editEs').value,ru:$('editRu').value});await refreshCloud(false);group='mine';go('dict');networkNote('Изменения сохранены.')}catch(e){$('editstatus').textContent=e.message;if(e.status===409){const b=document.createElement('button');b.textContent='Загрузить текущую версию';b.dataset.cloud='reload';$('editstatus').append(b)}}finally{cloud.working=false}}
