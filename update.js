// JAPAN FREE Walking：有新版本時在上方提醒。
// 打開網站、從背景切回來、或畫面開著每 3 分鐘，抓 changelog.json（不走快取），第一筆的版本比這頁的 VERSION 新，就顯示「有新功能，點這裡更新」，
// 並列出這版之後改了什麼。點了就用新的網址重新載入（換掉 ?v=），確保主畫面的 App 不會卡在舊版。
// 每次推新版：index.html 的 VERSION 和 changelog.json 最上面一筆要一起改。
// 2027-01-02：更新後重開 App 還一直跳提醒——原因是手機把首頁 index.html 快取約 10 分鐘，重開時拿到舊的那份（舊版本號）。
//   修法：按更新時先強制重抓首頁蓋掉快取；按過更新的版本記在 localStorage 10 分鐘內不再跳（重開 App 也算）。sw.js 打開網頁時也改成不吃手機快取。
// 12/27：提醒條原本 z-index 1290，被聊天／點餐面板（1300）蓋住，在面板裡看不到；改成 1350（聊天的跳出通知 1400 還在上面）。
(function(){
'use strict';
const CUR=(typeof VERSION!='undefined'?VERSION:(document.getElementById('ver')||{}).textContent)||'';
const num=v=>{const m=/^v(\d{4})\.(\d{2})\.(\d{2})-(\d+)$/.exec(String(v||'').trim());return m?[+m[1],+m[2],+m[3],+m[4]]:null};
const newer=(a,b)=>{const x=num(a),y=num(b);if(!x||!y)return false;for(let i=0;i<4;i++){if(x[i]!==y[i])return x[i]>y[i]}return false};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TKEY='jfw-upd-tried';

const st=document.createElement('style');
st.textContent='#updBar{position:fixed;left:8px;right:8px;top:calc(8px + env(safe-area-inset-top));z-index:1350;max-width:560px;margin:0 auto;display:flex;gap:10px;align-items:flex-start;padding:12px 12px 12px 14px;border-radius:14px;background:var(--blue,#0a5cff);color:#fff;box-shadow:0 6px 24px rgba(0,0,0,.25)}'+
 '#updBar[hidden]{display:none}#updBar .go{flex:1;min-width:0;text-align:left;background:none;border:0;color:inherit;padding:0;min-height:0;font:inherit}'+
 '#updBar b{display:block;font-size:16px}#updBar ul{margin:4px 0 0;padding-left:18px;font-size:13px;opacity:.95}#updBar li{margin:1px 0}'+
 '#updBar .x{flex:none;min-width:36px;min-height:36px;padding:0;border-radius:10px;background:rgba(255,255,255,.18);border:0;color:#fff;font-size:16px}';
document.head.appendChild(st);
const bar=document.createElement('div');bar.id='updBar';bar.hidden=true;bar.setAttribute('role','status');
document.body.appendChild(bar);

let latest='',checking=false,last=0;
async function check(force){
 if(checking||(!force&&Date.now()-last<60000))return;
 checking=true;last=Date.now();
 try{
  const r=await fetch('changelog.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;
  const list=await r.json();if(!Array.isArray(list)||!list.length)return;
  const top=list[0]&&list[0].v;if(!newer(top,CUR))return;
  // 剛按過更新但網站還沒換好（GitHub 還在發布），這次就先不再跳
  let tried='';try{tried=sessionStorage.getItem(TKEY)||''}catch(e){}
  if(tried===top)return;
  try{const t=JSON.parse(localStorage.getItem(TKEY)||'null');if(t&&t.v===top&&Date.now()-t.t<600000)return}catch(e){}
  latest=top;
  const notes=list.filter(x=>x&&newer(x.v,CUR)).slice(0,3).flatMap(x=>Array.isArray(x.notes)?x.notes:[]).slice(0,5);
  bar.innerHTML='<button type="button" class="go" data-upd><b>有新功能，點這裡更新</b>'+(notes.length?'<ul>'+notes.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul>':'')+'</button>'+
   '<button type="button" class="x" data-updx aria-label="先不要更新">✕</button>';
  bar.hidden=false;
 }catch(e){}finally{checking=false}
}
async function go(){
 try{sessionStorage.setItem(TKEY,latest)}catch(e){}
 try{localStorage.setItem(TKEY,JSON.stringify({v:latest,t:Date.now()}))}catch(e){}
 // 先強制重抓首頁，蓋掉手機裡的舊快取，下次直接打開（不帶 ?v=）也會是新版
 try{await Promise.all([fetch('./',{cache:'reload'}),fetch('index.html',{cache:'reload'})])}catch(e){}
 try{const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();if(reg)await reg.update()}catch(e){}
 const u=new URL(location.href);u.searchParams.set('v',latest.replace(/^v/,''));u.hash=location.hash;
 location.replace(u.toString());
}
bar.addEventListener('click',e=>{
 if(e.target.closest('[data-updx]')){bar.hidden=true;return}
 if(e.target.closest('[data-upd]'))go();
});
setTimeout(()=>check(true),1500);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check(false)});
window.addEventListener('pageshow',e=>{if(e.persisted)check(true)});
setInterval(()=>{if(document.visibilityState==='visible'&&bar.hidden)check(true)},180000);
window.JFW_UPDATE={check};
})();
