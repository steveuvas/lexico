function cloudClick(d){
  const c=d.cloud;
  if(c==='retry'){onlineStep(null,true);return true}
  if(c==='refresh'){bootstrap();return true}
  if(c==='reload'){location.reload();return true}
  if(c==='signin'){location.assign('/auth');return true}
  if(!c||cloud.working||cloud.pending)return !!c;
  if(c==='edit'){editWord(d.id);return true}
  if(c==='copyinvite'){const field=$('inviteurl');navigator.clipboard?.writeText(field.value).then(()=>{$('accountstatus').textContent='Ссылка скопирована.'}).catch(()=>field.select());field.select();return true}
  if(['switch','invite','logout'].includes(c)){changeAccount(c);return true}
  return false;
}
function startDaily(){if(currentRun&&!currentRun.done&&currentRun.mode)return go('round');start('daily',{minutes})}

document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  const d=b.dataset,a=d.act;
  if(cloudClick(d))return;
  if(cloud.working&&page==='round')return;
  if(d.page)return go(d.page);
  if(d.min){minutes=+d.min;document.cookie=`vuelta-goal=${minutes}; Path=/; Max-Age=31536000; SameSite=Lax`;return home()}
  if(d.sit)return start('situation',{key:d.sit});
  if(d.skill)return vueltaTenses.lessons[d.skill]&&!d.go?grammarSheet(d.skill):start('skill',{key:d.skill});
  if(d.say)return speak(d.say);
  if(d.sayQ){const q=currentRun?.q[currentRun.pos];return speak(q?.say,+d.sayQ)}
  if(d.ch)return insertChar(d.ch);
  if(d.select!==undefined){ui.selected=+d.select;return submitAnswer()}
  if(d.tile!==undefined){ui.tiles.push(+d.tile);renderRound();main.querySelector('.tiles-in .tok:not(:disabled)')?.focus({preventScroll:true});return}
  if(d.untile!==undefined){ui.tiles.splice(+d.untile,1);renderRound();return}
  if(d.spot!==undefined)return act({op:'answer',values:[d.spot]});
  if(d.pair){if(d.pair==='l'){ui.pairLeft=d.id;renderRound();main.querySelector('[data-pair="r"]:not(:disabled)')?.focus({preventScroll:true})}else if(ui.pairLeft){const left=ui.pairLeft;act({op:'pair',left,right:d.id});ui.pairLeft=currentRun.step.pairLeft;if(!cloud.user)renderRound()}return}
  if(d.explainStep!==undefined)return explainCurrent(Number(d.explainStep));
  if(d.import)return openImport(d.import);
  if(d.topic)return openTopic(d.topic);
  if(d.deck)return openDeck(d.deck);
  if(d.browse){group=d.browse;query='';return go('dict')}
  if(d.word!==undefined)return wordDetail(d.word);
  if(d.conjugate!==undefined)return conjugationPicker(d.conjugate);
  if(d.wordtrain!==undefined)return start('word',{key:String(d.wordtrain),format:d.conjugation?chosenMode:'write'});
  if(d.starttopic)return start('topic',{key:d.starttopic,format:chosenMode});
  if(d.importpack)return previewImport(catalog[d.importpack].map((w,i)=>({es:w.es,ru:w.ru,cat:w.cat,row:i+1})));
  switch(a){
    case 'close':return closePop();
    case 'account':return accountPanel();
    case 'daily':return startDaily();
    case 'errors':return start('errors');
    case 'startdeck':return start('deck',{key:chosenGroup,format:chosenFormat});
    case 'retry':return start('retry');
    case 'leave':document.body.classList.remove('inround');speechSynthesis?.cancel?.();player.pause();return go('home');
    case 'next':return act({op:'next'});
    case 'help':return helpStep();
    case 'reveal':return act({op:'answer',values:[],reveal:true});
    case 'flip':return act({op:'flip'});
    case 'know':case 'forgot':return act({op:'answer',values:[a]});
    case 'explain':return explainCurrent();
    case 'full-rule':return explainCurrent();
    case 'install':return promptInstall();
    case 'more':limit+=50;return dictRows();
    case 'about':return about();
    case 'confirmimport':if(!cloud.ready){networkNote('Сначала загрузите состояние аккаунта.','refresh','Повторить');return}return cloud.user?persistImport():signInForImport();
    case 'parse':try{previewImport(parseText($('paste').value))}catch(err){transferError(err.message)}return;
    case 'sheetpreview':return sheetPreview();
    case 'sample':return sample();
    case 'export':return exportModal();
    case 'download':return doExport(false);
    case 'copy':return doExport(true);
  }
});
document.addEventListener('focusin',e=>{if(e.target.matches?.('[data-field]'))lastInput=e.target});
document.addEventListener('input',e=>{const b=e.target;if(b.id==='search'){query=b.value;limit=50;dictRows()}if(b.id==='paste')draft=b.value;if(b.hasAttribute('data-field'))ui.values[+b.dataset.field]=b.value;if(b.hasAttribute('data-importrow')){imported[+b.dataset.importrow][b.dataset.col]=b.value;refreshCounts()}});
document.addEventListener('change',e=>{const b=e.target;if(b.id==='group'){group=b.value;limit=50;dictRows()}if(b.name==='format'&&b.checked)chosenFormat=b.value;if(b.name==='verbmode'&&b.checked)chosenMode=b.value;if(b.id==='file')fileLoad(b.files[0]);if(b.id==='sheet')sheetCols()});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&(e.isComposing||e.keyCode===229)){e.preventDefault();return}
  if(page!=='round'||modal.open||!currentRun||currentRun.done)return;
  const s=currentRun.step,q=currentRun.q[currentRun.pos],typing=e.target.matches?.('input,textarea');
  if(e.key==='Enter'&&s.checked){e.preventDefault();act({op:'next'});return}
  if(!s.checked&&!typing&&q.type==='choice'&&/^[1-4]$/.test(e.key)&&q.choices[+e.key-1]){ui.selected=+e.key-1;submitAnswer();return}
  if(!s.checked&&!typing&&e.key==='Enter'&&['choice','tiles'].includes(q.type)){e.preventDefault();submitAnswer()}
});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='response')submitAnswer();if(e.target.id==='editword')saveWord();if(e.target.id==='single')previewImport([{row:1,es:$('singleEs').value.trim(),ru:$('singleRu').value.trim(),cat:'mine'}])});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&cloud.ready&&!cloud.working&&!cloud.pending&&!modal.open&&page!=='round')bootstrap()});
document.querySelectorAll('[data-icon]').forEach(n=>n.outerHTML=ic(n.dataset.icon));
header();
const startPage=new URLSearchParams(location.search).get('start');
go(['practice','dict','progress'].includes(location.hash.slice(1))?location.hash.slice(1):'home');
bootstrap().then(()=>{if(startPage==='quick'){minutes=3;startDaily()}else if(startPage==='errors')start('errors')});
