'use strict';
const q=s=>document.querySelector(s), form=q('#login'), section=q('#private'), gate=q('#gate'), pane=q('iframe'), status=q('#error'), submit=form.querySelector('button');
let active=null, data=null;
form.addEventListener('submit',async e=>{
  e.preventDefault(); if(submit.disabled)return;
  if(!globalThis.crypto?.subtle){status.textContent='Открой эту страницу по HTTPS.';return;}
  submit.disabled=true; status.textContent='Открываю…';
  const fields=new FormData(form), secret=new TextEncoder().encode(String(fields.get('user')).trim()+'\x00'+String(fields.get('secret')));
  try{
    if(!data){const r=await fetch('design.enc',{cache:'no-store',credentials:'omit'}); if(!r.ok)throw new Error('load'); data=new Uint8Array(await r.arrayBuffer());}
    const seed=await crypto.subtle.importKey('raw',secret,'PBKDF2',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:data.subarray(0,16),iterations:600000},seed,{name:'AES-GCM',length:256},false,['decrypt']);
    const plaintext=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(16,28)},key,data.subarray(28));
    active=URL.createObjectURL(new Blob([plaintext],{type:'text/html;charset=utf-8'}));
    pane.src=active; form.reset(); status.textContent=''; gate.hidden=true; section.hidden=false; q('#lock').focus();
  }catch(err){status.textContent=err.message==='load'||!data?'Не удалось загрузить просмотр. Попробуй ещё раз.':'Неверный логин или пароль.';}
  finally{secret.fill(0);submit.disabled=false;}
});
q('#lock').addEventListener('click',()=>{pane.removeAttribute('src');if(active){URL.revokeObjectURL(active);active=null;}section.hidden=true;gate.hidden=false;form.elements.user.focus();});
