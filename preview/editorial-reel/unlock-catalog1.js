'use strict';
const q=s=>document.querySelector(s), form=q('#login'), section=q('#private'), gate=q('#gate'), pane=q('iframe'), status=q('#error'), submit=form.querySelector('button');
const docName='design-catalog1.enc', movies=Object.freeze({yard:'yard-catalog1.enc',book:'book-catalog1.enc',catalog:'mackler-catalog1.enc'});
const studioSections=new Map([['#works','избранные работы'],['#services','услуги'],['#contact','обсудить проект'],['#mackler','Mackler'],['#nordid','Nordid'],['#zhek','ЖЭК'],['#take','Один дубль на двоих'],['#perplet','Переплёт']]);
const originalPrompt=gate.querySelector('h1 + p').textContent, enc=new TextEncoder();
let active=null, data=null;
function studioTarget(){return studioSections.has(location.hash)?location.hash:'';}
function showDestination(){const target=studioTarget();gate.querySelector('h1 + p').textContent=target?originalPrompt+' · После входа: '+studioSections.get(target):originalPrompt;}
async function ciphertext(file,signal){const r=await fetch(file,{credentials:'omit',signal});if(!r.ok)throw new Error('load');return new Uint8Array(await r.arrayBuffer());}
function openAsset(b,key,kind,skip){return crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(skip,skip+12),additionalData:enc.encode(kind)},key,b.subarray(skip+12));}
window.editorialMovie=(caller,kind)=>{
 const visit=active;if(!visit||caller!==pane.contentWindow||!Object.hasOwn(movies,kind))return Promise.reject(new Error('Closed'));
 if(!visit.pending.has(kind)){
  const item=(async()=>{const cipher=await ciphertext(movies[kind],visit.stop.signal);let raw=await openAsset(cipher,visit.key,kind,0);
   if(kind==='catalog')raw=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   if(active!==visit)throw new Error('Closed');const url=URL.createObjectURL(new Blob([raw],{type:kind==='catalog'?'text/html;charset=utf-8':'video/mp4'}));visit.urls.add(url);return url;
  })().catch(error=>{visit.pending.delete(kind);throw error;});visit.pending.set(kind,item);
 }
 return visit.pending.get(kind);
};
showDestination();
addEventListener('hashchange',()=>{showDestination();if(active)pane.src=active.url+studioTarget();});
form.addEventListener('submit',async e=>{
 e.preventDefault();if(submit.disabled)return;
 if(!globalThis.crypto?.subtle||!globalThis.DecompressionStream){status.textContent='Открой страницу по HTTPS в современном браузере.';return;}
 submit.disabled=true;status.textContent='Открываю…';
 const f=new FormData(form), secret=enc.encode(String(f.get('user')).trim()+'\x00'+String(f.get('secret')));
 let verified=false;
 try{
  if(!data)data=await ciphertext(docName);
  const seed=await crypto.subtle.importKey('raw',secret,'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:data.subarray(0,16),iterations:600000},seed,{name:'AES-GCM',length:256},false,['decrypt']);
  const plain=await openAsset(data,key,'html',16);verified=true;
  const html=await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
  active={url,key,urls:new Set([url]),pending:new Map(),stop:new AbortController()};
  form.reset();status.textContent='';gate.hidden=true;section.hidden=false;pane.src=url+studioTarget();q('#lock').focus({preventScroll:true});
 }catch(err){status.textContent=err.message==='load'||!data||verified?'Не удалось загрузить просмотр. Попробуй ещё раз.':'Неверный логин или пароль.';}
 finally{secret.fill(0);submit.disabled=false;}
});
q('#lock').addEventListener('click',()=>{
 const visit=active;active=null;pane.removeAttribute('src');
 if(visit){visit.stop.abort();for(const url of visit.urls)URL.revokeObjectURL(url);}
 section.hidden=true;gate.hidden=false;form.elements.user.focus();
});
