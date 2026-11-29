let deferredInstall=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;if(page==='home')home()});
window.addEventListener('appinstalled',()=>{deferredInstall=null;if(page==='home')home()});
async function promptInstall(){if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice.catch(()=>null);deferredInstall=null;if(page==='home')home()}
if('serviceWorker' in navigator&&location.protocol==='https:'&&window.top===window.self)navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
