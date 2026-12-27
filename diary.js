// JAPAN FREE Walking：個人旅行日記 📔
// 每篇：時間（預設現在，可改）、地點、文字、照片（壓縮過）。只存在這支手機這個瀏覽器的 IndexedDB，不上傳、不用登入。
// 「下載日記」存成一個 HTML 檔（照片放在檔案裡），換手機後可以用「從檔案還原」放回來。
(function(){
'use strict';
const $=i=>document.getElementById(i);
const J=window.JFW||{};
const esc=J.esc||(s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
const MAXPH=6,MAXTXT=2000,LS='jfw-diary-backup';
const MOBILE=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);

// ---------- 儲存（IndexedDB） ----------
let dbp=null;
function db(){
 if(!dbp)dbp=new Promise((ok,no)=>{
  if(!window.indexedDB){no(new Error('no_idb'));return}
  const r=indexedDB.open('jfw-diary',1);
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('entries'))d.createObjectStore('entries',{keyPath:'id'})};
  r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);
 });
 return dbp;
}
function tx(mode,fn){return db().then(d=>new Promise((ok,no)=>{const t=d.transaction('entries',mode),s=t.objectStore('entries');let out;const r=fn(s);if(r)r.onsuccess=()=>{out=r.result};t.oncomplete=()=>ok(out);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error)}))}
const getAll=()=>tx('readonly',s=>s.getAll()).then(a=>a||[]);
const put=e=>tx('readwrite',s=>s.put(e));
const del=id=>tx('readwrite',s=>s.delete(id));
function askKeep(){try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}}

// ---------- 時間 ----------
const p2=n=>String(n).padStart(2,'0');
const localStr=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+'T'+p2(d.getHours())+':'+p2(d.getMinutes());
const WK='日一二三四五六';
function dayLabel(k){const d=new Date(k+'T00:00');return (d.getMonth()+1)+'/'+d.getDate()+'（'+WK[d.getDay()]+'）'}
const fmtShort=t=>{const d=new Date(t);return (d.getMonth()+1)+'/'+d.getDate()+' '+p2(d.getHours())+':'+p2(d.getMinutes())};

// ---------- 照片壓縮 ----------
function loadImg(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{ok(im);setTimeout(()=>URL.revokeObjectURL(u),1000)};im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('bad_image'))};im.src=u})}
async function shrink(file){
 const im=await loadImg(file),M=1280,sc=Math.min(1,M/Math.max(im.naturalWidth,im.naturalHeight));
 const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*sc);c.height=Math.round(im.naturalHeight*sc);
 c.getContext('2d').drawImage(im,0,0,c.width,c.height);
 return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('bad_image')),'image/jpeg',.78));
}
const blobToData=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(b)});
async function dataToBlob(u){const r=await fetch(u);return await r.blob()}

// ---------- 樣式 ----------
const css=document.createElement('style');
css.textContent=
'#diary .dwarn{background:rgba(255,180,0,.14);border:1px solid rgba(255,180,0,.55);border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.55;margin:4px 0 10px}#diary .dwarn b{display:block;margin-bottom:2px}'+
'#diary .dwarn.due{border-color:var(--red);background:rgba(230,38,31,.10)}'+
'#diary .dact{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 4px}#diary .dact button{flex:1 1 auto;min-height:44px}'+
'#diary .dphr{display:flex;align-items:center;gap:10px;margin:2px 0 6px}#diary .dphr button{flex:none;min-height:44px;padding:0 16px}#diary .dphr span{font-size:13px;color:var(--mute);line-height:1.35}'+'#diary .dsv{margin-top:12px}#diary .dsv button{flex:1 1 0;min-height:48px;font-size:16px;font-weight:700}'+'#diary .dnew{width:100%;min-height:50px;font-size:17px;font-weight:700;background:var(--blue);color:#fff;border-color:var(--blue)}'+
'#diary .dday{display:flex;justify-content:space-between;font-size:14px;color:var(--mute);margin:18px 2px 6px;border-bottom:1px solid var(--line);padding-bottom:4px}'+
'#diary .dent{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:8px}'+
'#diary .dent .dh{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}#diary .dent .dh b{font-size:16px}#diary .dent .dh small{color:var(--mute);font-size:13px}'+
'#diary .dent .dt{white-space:pre-wrap;word-break:break-word;margin:6px 0 0;line-height:1.55}'+
'#diary .dph{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}#diary .dph img{width:84px;height:84px;object-fit:cover;border-radius:8px;cursor:zoom-in;display:block}'+
'#diary .dent .dbtn{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}#diary .dent .dbtn button{min-height:36px;padding:0 12px;font-size:14px}'+
'#diary form{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:12px;margin:8px 0}#diary form label{display:block;font-size:13px;color:var(--mute);margin:10px 0 4px}#diary form label:first-child{margin-top:0}'+
'#diary form input,#diary form select,#diary form textarea{width:100%;box-sizing:border-box;font-size:16px}#diary form textarea{min-height:110px;resize:vertical}'+
'#diary .dloc{display:flex;gap:6px}#diary .dloc input{flex:1;min-width:0}#diary .dloc button{flex:none;min-height:44px;padding:0 10px;font-size:14px}'+
'#diary .dpe{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}#diary .dpe span{position:relative}#diary .dpe img{width:72px;height:72px;object-fit:cover;border-radius:8px;display:block}'+
'#diary .dpe button{position:absolute;top:-6px;right:-6px;width:26px;height:26px;min-height:26px;padding:0;border-radius:50%;font-size:13px;line-height:1}'+
'#diary .dmsg{font-size:14px;color:var(--mute);min-height:1.2em;margin:6px 0 0}#diary .dmsg.bad{color:var(--red)}'+
'#diary form input[type=datetime-local]{-webkit-appearance:none;appearance:none;display:block;min-width:0;max-width:100%;text-align:left;min-height:44px}'+'#diary .dlock{display:flex;align-items:center;gap:8px;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:8px 8px 8px 12px}#diary .dlock[hidden]{display:none}#diary .dlock b{flex:1;font-size:16px}#diary .dlock button{min-height:36px;padding:0 10px;font-size:13px}'+'.dgx{display:flex;gap:6px}.ckb.dyb{color:var(--orange);border-color:var(--orange)}'+'#diary .dshelf{margin:10px 0 6px}#diary .dlab{display:flex;justify-content:space-between;align-items:baseline;margin:16px 2px 6px;font-size:14px}#diary .dlab span{color:var(--mute);font-size:13px}'+'#diary .drow{position:relative;display:flex;gap:16px;align-items:flex-end;overflow-x:auto;-webkit-overflow-scrolling:touch;padding:16px 18px 18px 14px;min-height:150px;box-sizing:border-box;background:linear-gradient(180deg,#4a2f1b 0%,#6b4428 22%,#7d5132 100%);border-radius:8px 8px 4px 4px;box-shadow:inset 0 12px 16px -6px rgba(0,0,0,.6),inset 8px 0 10px -8px rgba(0,0,0,.5),inset -8px 0 10px -8px rgba(0,0,0,.5),0 10px 14px -6px rgba(0,0,0,.5);border-left:6px solid #5a3820;border-right:6px solid #5a3820;border-top:6px solid #5a3820}'+'#diary .drow:after{content:"";position:absolute;left:0;right:0;bottom:0;height:18px;background:linear-gradient(180deg,#d29a63 0%,#b07a4c 22%,#8a5a35 60%,#5e3b20 100%);box-shadow:0 -2px 3px rgba(0,0,0,.35);pointer-events:none}'+'#diary .drow.dempty{align-items:center;justify-content:center;color:#f3e3cc;font-size:14px;text-shadow:0 1px 2px rgba(0,0,0,.6)}'+'#diary .dbook{position:relative;z-index:1;flex:none;width:78px;height:118px;min-height:0;padding:0;border:0;border-radius:3px 7px 7px 3px;background:linear-gradient(100deg,var(--c1) 0%,var(--c2) 70%,var(--c1) 100%);color:#fff;box-shadow:inset 3px 0 0 rgba(255,255,255,.18),inset -2px 0 0 rgba(0,0,0,.25),inset 0 2px 0 rgba(255,255,255,.2),7px 5px 8px rgba(0,0,0,.45);cursor:pointer;transform-origin:bottom;transition:transform .15s}'+'#diary .dbook:nth-child(3n+2){height:110px}#diary .dbook:nth-child(3n){height:124px}'+'#diary .dbook:after{content:"";position:absolute;right:-7px;top:5px;bottom:3px;width:7px;border-radius:0 3px 3px 0;background:repeating-linear-gradient(180deg,#f7f1e3 0 2px,#d8ccb2 2px 3px);box-shadow:inset 2px 0 2px rgba(0,0,0,.25),2px 2px 3px rgba(0,0,0,.3)}'+'#diary .dbook:before{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(90deg,rgba(255,255,255,0) 60%,rgba(255,255,255,.12) 80%,rgba(0,0,0,.15) 100%);pointer-events:none}'+'#diary .dbook:active{transform:translateY(-6px)}#diary .dbook.ph{background:linear-gradient(rgba(0,0,0,.15),rgba(0,0,0,.55)),var(--img) center/cover}'+'#diary .dbook .dsp{position:absolute;left:0;top:0;bottom:0;width:11px;border-radius:3px 0 0 3px;background:linear-gradient(90deg,rgba(0,0,0,.45),rgba(0,0,0,.15) 70%,rgba(255,255,255,.25));box-shadow:inset 0 14px 0 -11px rgba(255,215,140,.7),inset 0 -14px 0 -11px rgba(255,215,140,.7)}'+'#diary .dbook .dtt{position:absolute;left:14px;right:6px;top:8px;bottom:24px;font-size:14px;font-weight:800;line-height:1.25;text-align:left;overflow:hidden;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;text-shadow:0 1px 2px rgba(0,0,0,.5);word-break:break-all}'+'#diary .dbook .dtm{position:absolute;left:14px;bottom:6px;font-size:12px;font-weight:700;opacity:.92}'+'#diary .dbook .dct{position:absolute;right:5px;bottom:5px;min-width:18px;height:18px;border-radius:9px;background:#fff;color:#222;font-size:11px;font-weight:800;line-height:18px;text-align:center;padding:0 4px}'+'#diary .dback{min-height:40px;padding:0 12px;margin:6px 0 8px}#diary .dcov{background:linear-gradient(135deg,var(--c1),var(--c2));color:#fff;border-radius:6px 14px 14px 6px;padding:14px 14px 14px 22px;margin-bottom:10px;position:relative;box-shadow:3px 3px 8px rgba(0,0,0,.3)}'+'#diary .dcov:before{content:"";position:absolute;left:0;top:0;bottom:0;width:10px;background:rgba(0,0,0,.25);border-radius:6px 0 0 6px}#diary .dcov b{display:block;font-size:19px}#diary .dcov small{font-size:13px;opacity:.95}#diary .dcov a{color:#fff}'+'#diary .dcov+.dnew{margin-bottom:10px}'+'#diary .dlock b.none{color:var(--mute);font-weight:600}'+'#dPk{position:fixed;inset:0;z-index:1340;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}#dPk[hidden]{display:none}'+'#dPk .pb{background:var(--bg);color:var(--ink);width:100%;max-width:560px;max-height:94dvh;overflow-y:auto;border-radius:16px 16px 0 0;padding:12px 14px calc(14px + env(safe-area-inset-bottom));box-sizing:border-box}'+'#dPk .ph{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}#dPk .ph b{font-size:18px}#dPk .ph button{min-height:40px;padding:0 12px}'+'#dPkMap{height:min(46dvh,380px);border-radius:12px;overflow:hidden;border:1px solid var(--line)}#dPk .pn{font-size:13px;color:var(--mute);margin:6px 2px 4px}'+'#dPk label{display:block;font-size:13px;color:var(--mute);margin:10px 0 4px}#dPk input{width:100%;box-sizing:border-box;font-size:16px;min-height:44px}'+'#dPk .pgm{width:100%;min-height:46px;margin-top:10px;font-size:15px;font-weight:600}#dPk #dPkG{margin-top:6px}#dPk #dPkG[hidden]{display:none}#dPk .pr{display:flex;gap:6px}#dPk .pr input{flex:1;min-width:0}#dPk .pr button{flex:none;min-height:44px;padding:0 12px}'+'#dPk .pe{color:var(--red);font-size:14px;min-height:1.2em;margin:6px 0}#dPk .dnew{width:100%;min-height:50px;font-size:17px;font-weight:700;background:var(--blue);color:#fff;border-color:var(--blue)}'+'#diary .dhead{display:flex;align-items:center;justify-content:space-between;gap:10px}#diary .dhead h2{margin:0}'+'#diary .dadd{flex:none;min-height:40px;padding:0 14px;border-radius:999px;font-size:15px;font-weight:700;background:var(--blue);color:#fff;border-color:var(--blue)}#diary .dadd[hidden]{display:none}'+'#diary .dnote{margin:8px 0 6px;font-size:14px}#diary .dnote summary{cursor:pointer;color:var(--mute);font-weight:600;list-style:none;display:inline-block;padding:4px 0}#diary .dnote summary::-webkit-details-marker{display:none}#diary .dnote summary::before{content:"＋";display:inline-block;width:1.3em;font-weight:800}#diary .dnote[open] summary::before{content:"－"}'+'#diary .dnote.due summary{color:var(--red)}#diary .dnote>div{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:10px 12px;line-height:1.55;margin-top:4px}#diary .dnote.due>div{border-color:var(--red)}#diary .dnote b{display:block;margin-bottom:2px}'+'#dTopActs{display:none;gap:6px}body[data-view=diary] #dTopActs{display:flex}#dTopActs button{min-height:36px!important;padding:0 10px!important;font-size:13px;white-space:nowrap}'+'body[data-view=diary] #navTop b{font-size:0}body[data-view=diary] #bdFab{display:none!important}'+'@media(max-width:400px){#dTopActs button{padding:0 7px!important;font-size:12px}}'+'#dPhoto{position:fixed;inset:0;z-index:1360;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;padding:12px}#dPhoto[hidden]{display:none}#dPhoto img{max-width:100%;max-height:100%;border-radius:6px}'+
'#dPhoto button{position:absolute;top:calc(12px + env(safe-area-inset-top));right:12px;min-width:44px;min-height:44px;border-radius:12px;font-size:18px}';
document.head.appendChild(css);

// ---------- 區塊 ----------
const sec=document.createElement('section');sec.id='diary';sec.style.marginTop='22px';
sec.innerHTML='<div class="dhead"><h2>旅行日記 📔</h2><button type="button" class="dadd" id="dNew">＋ 寫一篇</button></div><div id="dWarn"></div>'+
 '<div id="dForm"></div><input type="file" id="dFile" accept=".html,text/html" hidden>'+
 '<p class="dmsg" id="dMsg" role="status"></p><div id="dList"><p class="note">讀取中…</p></div>';
const anchor=$('airport');if(anchor)anchor.parentNode.insertBefore(sec,anchor.nextSibling);else document.body.appendChild(sec);
const top=document.createElement('span');top.id='dTopActs';top.innerHTML='<button type="button" id="dDown">下載日記</button><button type="button" id="dRes">從檔案還原</button>';
function ensureTop(){const t=$('navTop');if(t&&!t.contains(top)){const c=t.querySelector('[data-navclose]');t.insertBefore(top,c||null)}}
setTimeout(ensureTop,0);window.addEventListener('load',ensureTop);
top.addEventListener('click',ev=>{const t=ev.target;if(t.closest('#dDown'))download(t.closest('#dDown'));else if(t.closest('#dRes'))$('dFile').click()});
const ph=document.createElement('div');ph.id='dPhoto';ph.hidden=true;ph.innerHTML='<img alt=""><button type="button" aria-label="關閉照片">✕</button>';document.body.appendChild(ph);
ph.addEventListener('click',()=>{ph.hidden=true;ph.querySelector('img').src=''});

let ENT=[],URLS=[],EDIT=null,VIEW=null;
function msg(t,bad){const m=$('dMsg');if(m){m.textContent=t||'';m.classList.toggle('bad',!!bad)}}
function lastBak(){try{return JSON.parse(localStorage.getItem(LS)||'null')}catch(e){return null}}
function paintWarn(){
 const b=lastBak(),newer=ENT.filter(e=>!b||(e.updated||e.created||0)>b.at).length;
 const due=ENT.length&&newer>0;
 const op=$('dWarn').querySelector('details');const wasOpen=op?op.open:false;
 $('dWarn').innerHTML='<details class="dnote'+(due?' due':'')+'"'+(wasOpen?' open':'')+'><summary>注意事項'+(due?'：有 '+newer+' 篇還沒下載':'')+'</summary><div><b>日記只存在這支手機</b>沒有上傳到網路。換手機、清除網站資料、用無痕模式，或刪掉主畫面圖示之前，請先按「下載日記」存到手機（例如存到「檔案」或傳給自己）。'+
  '<br>'+(b?'上次下載：'+fmtShort(b.at)+(newer?'，之後有 '+newer+' 篇新的或改過，還沒下載。':'，之後沒有新的。'):(ENT.length?'還沒下載過。':''))+'<br>下載和還原的按鈕在最上面。</div></details>';
}
async function load(){
 try{ENT=await getAll()}catch(e){$('dList').innerHTML='<p class="dmsg bad">這個瀏覽器不能存日記（可能是無痕模式）。</p>';return}
 ENT.sort((a,b)=>a.at<b.at?1:-1);paint();
}
const PAL=[['#c0392b','#e74c3c'],['#1f5fa8','#3a86d6'],['#1e8449','#2ecc71'],['#8e44ad','#b26ad6'],['#d35400','#f39c12'],['#117a8b','#1fb5c9'],['#7b4b2a','#a8714a'],['#b03a78','#df6aa6']];
const hsh=t=>{let h=0;for(const c of String(t))h=(h*31+c.charCodeAt(0))>>>0;return h};
const bkKey=e=>e.at.slice(0,10)+'|'+(e.place&&e.place.n?e.place.n:'');
function books(){
 const m={};ENT.forEach(e=>{const k=bkKey(e);(m[k]=m[k]||{key:k,day:e.at.slice(0,10),n:e.place&&e.place.n?e.place.n:'',ll:e.place&&e.place.ll,es:[]}).es.push(e)});
 Object.values(m).forEach(b=>{b.es.sort((x,y)=>x.at<y.at?-1:1);b.first=b.es[0].at;if(!b.ll){const w=b.es.find(x=>x.place&&x.place.ll);if(w)b.ll=w.place.ll}b.cover=(b.es.find(x=>x.photos&&x.photos.length)||{}).photos});
 return m;
}
const burl=b=>{const u=URL.createObjectURL(b);URLS.push(u);return u};
function paint(){
 URLS.forEach(u=>URL.revokeObjectURL(u));URLS=[];paintWarn();
 const bk=books();
 if(VIEW&&!bk[VIEW])VIEW=null;
 $('dNew').hidden=!!EDIT;
 if(VIEW){paintBook(bk[VIEW]);return}
 if(!ENT.length){$('dList').innerHTML='<div class="dshelf"><div class="drow dempty"><span>書架還是空的</span></div></div><p class="note">在「我的行程」每一站按「📔 日記」，就會直接用那個點寫一篇；每個去過的點會變成書架上的一本書。不在行程裡的地方，按上面的「＋ 寫一篇」。</p>';return}
 const days={};Object.values(bk).forEach(b=>{(days[b.day]=days[b.day]||[]).push(b)});
 let h='<div class="dshelf">';
 Object.keys(days).sort().reverse().forEach(k=>{
  const a=days[k].sort((x,y)=>x.first<y.first?-1:1);
  h+='<div class="dlab"><b>'+dayLabel(k)+'</b><span>'+a.length+' 本 · '+a.reduce((n,b)=>n+b.es.length,0)+' 篇</span></div><div class="drow">';
  a.forEach(b=>{
   const c=PAL[hsh(b.n||'?')%PAL.length],cv=b.cover&&b.cover[0]?burl(b.cover[0]):'';
   h+='<button type="button" class="dbook'+(cv?' ph':'')+'" data-dbook="'+esc(b.key)+'" style="--c1:'+c[0]+';--c2:'+c[1]+(cv?';--img:url('+cv+')':'')+'" aria-label="打開 '+esc(b.n||'沒寫地點')+' 這本，'+b.es.length+' 篇">'+
    '<i class="dsp"></i><span class="dtt">'+esc(b.n||'沒寫地點')+'</span><span class="dtm">'+b.first.slice(11,16)+'</span>'+(b.es.length>1?'<span class="dct">'+b.es.length+'</span>':'')+'</button>';
  });
  h+='</div>';
 });
 $('dList').innerHTML=h+'</div><p class="note">一個點一本書，點書打開看那天在那裡寫的日記。</p>';
}
function paintBook(b){
 const c=PAL[hsh(b.n||'?')%PAL.length],gm=b.ll?'https://www.google.com/maps/search/?api=1&query='+b.ll.join(','):'';
 let h='<button type="button" class="dback" data-dshelf>‹ 回書架</button>'+
  '<div class="dcov" style="--c1:'+c[0]+';--c2:'+c[1]+'"><b>📍 '+esc(b.n||'沒寫地點')+'</b><small>'+dayLabel(b.day)+' · '+b.es.length+' 篇'+(gm?' · <a href="'+gm+'" target="_blank" rel="noopener">地圖</a>':'')+'</small></div>';
 b.es.forEach(e=>{
  const imgs=(e.photos||[]).map(x=>'<img src="'+burl(x)+'" alt="照片" data-dz>').join('');
  h+='<div class="dent"><div class="dh"><b>🕒 '+e.at.slice(11,16)+'</b></div>'+(e.text?'<p class="dt">'+esc(e.text)+'</p>':'')+(imgs?'<div class="dph">'+imgs+'</div>':'')+
   '<div class="dbtn"><button type="button" data-dedit="'+esc(e.id)+'">修改</button><button type="button" data-ddel="'+esc(e.id)+'">刪除</button></div></div>';
 });
 $('dList').innerHTML=h;
}

// ---------- 地點選項 ----------
function locOpts(){
 const o=[],S=J.S,P=J.P||{},here=J.here;
 if(here)o.push({k:'here',n:here.fake?'選的位置':'我目前的位置',ll:here.ll});
 if(S&&S.st&&P[S.st])o.push({k:'st',n:P[S.st].n,ll:P[S.st].ll});
 ((S&&S.items)||[]).forEach(id=>{const p=P[id];if(p)o.push({k:'p:'+id,n:p.n,ll:p.ll})});
 const seen={};return o.filter(x=>!seen[x.n]&&(seen[x.n]=1));
}

// ---------- 編輯 ----------
function openForm(e,preset){
 msg('');const isNew=!e;
 EDIT={id:e?e.id:'d'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),created:e?e.created:Date.now(),photos:e?(e.photos||[]).slice():[],place:e&&e.place?Object.assign({},e.place):null};
 const opts=locOpts();if(isNew&&preset)EDIT.place={n:preset.n,ll:preset.ll};else if(isNew&&opts.length)EDIT.place={n:opts[0].n,ll:opts[0].ll};
 $('dForm').innerHTML='<form id="dF" novalidate><label for="dAt">時間</label><input type="datetime-local" id="dAt" value="'+(e?e.at:localStr(new Date()))+'">'+
  '<label>地點</label><div class="dlock"><b id="dPlN"></b><button type="button" id="dUnlock"></button></div>'+
  '<label for="dTx">寫點什麼</label><textarea id="dTx" maxlength="'+MAXTXT+'" placeholder="今天去了哪、吃了什麼、看到什麼…">'+esc(e?e.text:'')+'</textarea>'+
  '<label>照片</label><div class="dphr"><button type="button" id="dPick">＋ 加照片</button><span>最多 '+MAXPH+' 張，會自動縮小</span><input type="file" id="dImg" accept="image/*" multiple hidden></div><div class="dpe" id="dPe"></div>'+
  '<div class="dact dsv"><button type="submit">儲存</button><button type="button" id="dCancel">取消</button></div></form>';
 $('dNew').hidden=true;paintPe();paintPl();
 $('dUnlock').onclick=()=>openPicker();
 $('dPick').onclick=()=>$('dImg').click();
 $('dImg').onchange=async ev=>{const fs=[...ev.target.files];ev.target.value='';if(!fs.length)return;
  const room=MAXPH-EDIT.photos.length;if(room<=0){msg('每篇最多 '+MAXPH+' 張照片。',1);return}
  msg('照片處理中…');let bad=0;
  for(const f of fs.slice(0,room)){try{EDIT.photos.push(await shrink(f))}catch(x){bad++}}
  paintPe();msg((fs.length>room?'每篇最多 '+MAXPH+' 張，多的沒有加。':'')+(bad?bad+' 張讀不出來。':''),fs.length>room||bad)};
 $('dCancel').onclick=closeForm;
 $('dF').onsubmit=async ev=>{ev.preventDefault();
  const at=$('dAt').value,tx=$('dTx').value.trim();
  if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(at)){msg('請填時間。',1);return}
  if(!tx&&!EDIT.photos.length){msg('寫點字或加張照片再存。',1);$('dTx').focus();return}
  const en={id:EDIT.id,at:at.slice(0,16),place:EDIT.place,text:tx,photos:EDIT.photos,created:EDIT.created,updated:Date.now()};
  try{await put(en);askKeep();VIEW=bkKey(en);closeForm();await load();msg('已存在這支手機。');sec.scrollIntoView&&$('dList').scrollIntoView({block:'start'})}catch(x){msg('存不進去，手機空間可能不夠，或這個瀏覽器不能存（無痕模式）。',1)}};
 $('dForm').scrollIntoView({block:'nearest'});$('dTx').focus();
}
function paintPl(){const n=$('dPlN'),b=$('dUnlock');if(!n)return;n.textContent=EDIT.place&&EDIT.place.n?'📍 '+EDIT.place.n:'還沒選地點';n.classList.toggle('none',!(EDIT.place&&EDIT.place.n));b.textContent=EDIT.place&&EDIT.place.n?'換地點':'選地點'}

// ---------- 換地點：直接出地圖，點一下放大頭針；也可以貼 Google 地圖連結或自己打名稱 ----------
const pk=document.createElement('div');pk.id='dPk';pk.hidden=true;pk.setAttribute('role','dialog');pk.setAttribute('aria-modal','true');pk.setAttribute('aria-label','選地點');
pk.innerHTML='<div class="pb"><div class="ph"><b>選地點</b><button type="button" data-pkx>取消</button></div>'+
 '<div id="dPkMap"></div><p class="pn">在地圖上點一下，放大頭針。</p>'+
 '<button type="button" class="pgm" data-pkpaste>📋 貼上 Google 地圖連結</button>'+
 '<input id="dPkG" hidden placeholder="長按這格，選「貼上」" aria-label="Google 地圖連結" autocomplete="off" autocapitalize="off" spellcheck="false">'+
 '<label for="dPkN">地點名稱（可以自己打）</label><input id="dPkN" maxlength="80" placeholder="例如：太宰府天滿宮" autocomplete="off">'+
 '<p class="pe" id="dPkE" role="status"></p><button type="button" class="dnew" data-pkok>用這個地點</button></div>';
document.body.appendChild(pk);
let PM=null,PMK=null,PLL=null,PN0='';
const nameAuto=t=>{const v=$('dPkN').value.trim();if(!v||v==PN0){$('dPkN').value=t;PN0=t}};
const pkErr=t=>{$('dPkE').textContent=t||''};
function setPin(ll,fly){PLL=ll;if(!PM)return;if(PMK)PMK.setLatLng(ll);else PMK=L.marker(ll).addTo(PM);if(fly)PM.setView(ll,Math.max(PM.getZoom(),16))}
function openPicker(){
 if(!EDIT)return;pkErr('');PLL=EDIT.place&&EDIT.place.ll?EDIT.place.ll.slice():null;
 $('dPkN').value=EDIT.place&&EDIT.place.n||'';PN0=$('dPkN').value.trim();$('dPkG').value='';$('dPkG').hidden=!(navigator.clipboard&&navigator.clipboard.readText);pk.hidden=false;
 const S=J.S,P=J.P||{},h=J.here,c=PLL||(h&&h.ll)||(S&&P[S.st]&&P[S.st].ll)||[35.68,139.76];
 if(window.L){
  if(!PM){PM=L.map('dPkMap',{zoomControl:true,maxZoom:19}).setView(c,15);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'}).addTo(PM);
   PM.on('click',e=>{setPin([+e.latlng.lat.toFixed(6),+e.latlng.lng.toFixed(6)]);nameAuto('地圖上選的位置');pkErr('')})}
  setTimeout(()=>{PM.invalidateSize();PM.setView(c,PLL?17:15);if(PMK){PMK.remove();PMK=null}if(PLL)setPin(PLL)},60);
 }else $('dPkMap').innerHTML='<p class="pn" style="padding:20px">地圖還沒載入，可以貼連結或自己打名稱。</p>';
}
function closePicker(){pk.hidden=true}
let pkBusy=false;
const hasLink=t=>/https?:\/\/|-?\d{1,2}\.\d{3,}\s*,\s*-?\d{2,3}\.\d{3,}/.test(t);
async function pkFind(){
 const t=$('dPkG').value.trim();if(!t){pkErr('先在 Google 地圖按「分享」→「複製連結」。');return}
 if(pkBusy)return;pkBusy=true;
 if(!J.gmResolve){pkErr('現在沒辦法讀連結，請重新整理頁面再試。');return}
 const b=pk.querySelector('[data-pkpaste]');b.disabled=true;b.textContent='找位置中…';pkErr('');
 try{const r=await J.gmResolve(t);setPin(r.ll,1);if(r.name){$('dPkN').value=r.name;PN0=r.name}else nameAuto('Google 地圖的地點')}
 catch(x){pkErr(x&&x.message||'找不到這個地點。')}finally{pkBusy=false;b.disabled=false;b.textContent='📋 貼上 Google 地圖連結'}
}
pk.addEventListener('click',async ev=>{
 const t=ev.target;
 if(t===pk||t.closest('[data-pkx]')){closePicker();return}
 if(t.closest('[data-pkpaste]')){
  const g=$('dPkG'),late=v=>{if(v&&hasLink(v)&&!g.value.trim()){g.value=v;pkFind()}};
  let x='',p=null;try{if(navigator.clipboard&&navigator.clipboard.readText){p=navigator.clipboard.readText();p.then(late,()=>{})}}catch(e){}
  if(p)x=await Promise.race([p.catch(()=>''),new Promise(r=>setTimeout(()=>r(null),4000))]);
  if(x&&hasLink(x)){if(!g.value.trim()){g.value=x;g.hidden=true;pkFind()}}
  else{g.hidden=false;g.focus();pkErr(x?'剪貼簿裡不是 Google 地圖連結。在 Google 地圖按「分享」→「複製連結」再按一次。':'沒辦法直接讀剪貼簿，請長按下面這格，選「貼上」。')}
  return}
 if(t.closest('[data-pkok]')){
  const n=$('dPkN').value.trim();
  if(!n&&!PLL){pkErr('在地圖上點一下、貼連結，或打個名稱。');return}
  EDIT.place={n:n||'地圖上選的位置'};if(PLL)EDIT.place.ll=PLL;
  closePicker();paintPl();$('dTx')&&$('dTx').focus();
 }
});
$('dPkG').addEventListener('keydown',e=>{if(e.key=='Enter'){e.preventDefault();pkFind()}});
$('dPkG').addEventListener('input',()=>{const v=$('dPkG').value;if(hasLink(v))setTimeout(pkFind,50)});
document.addEventListener('keydown',e=>{if(e.key=='Escape'&&!pk.hidden)closePicker()});

let peUrls=[];
function paintPe(){peUrls.forEach(u=>URL.revokeObjectURL(u));peUrls=[];
 $('dPe').innerHTML=EDIT.photos.map((b,i)=>{const u=URL.createObjectURL(b);peUrls.push(u);return '<span><img src="'+u+'" alt="照片 '+(i+1)+'"><button type="button" data-dpx="'+i+'" aria-label="移除照片 '+(i+1)+'">✕</button></span>'}).join('');
 $('dPick').disabled=EDIT.photos.length>=MAXPH}
function closeForm(){closePicker();EDIT=null;peUrls.forEach(u=>URL.revokeObjectURL(u));peUrls=[];$('dForm').innerHTML='';$('dNew').hidden=false}

// ---------- 下載和還原 ----------
async function download(btn){
 if(!ENT.length){msg('還沒有日記可以下載。');return}
 btn.disabled=true;msg('整理中…');
 try{
  let body='',data=[],pid=0;
  const days={};ENT.forEach(e=>{(days[e.at.slice(0,10)]=days[e.at.slice(0,10)]||[]).push(e)});
  for(const k of Object.keys(days).sort()){
   body+='<h2>'+dayLabel(k)+'</h2>';
   for(const e of days[k].sort((x,y)=>x.at<y.at?-1:1)){
    const ids=[];let im='';
    for(const b of e.photos||[]){const id='p'+(pid++);ids.push(id);im+='<img data-pid="'+id+'" src="'+await blobToData(b)+'" alt="照片">'}
    data.push({id:e.id,at:e.at,place:e.place||null,text:e.text||'',photos:ids,created:e.created||null,updated:e.updated||null});
    body+='<div class="e"><p class="h"><b>'+e.at.slice(11,16)+'</b>'+(e.place&&e.place.n?' · 📍 '+esc(e.place.n):'')+'</p>'+(e.text?'<p class="t">'+esc(e.text)+'</p>':'')+(im?'<div class="ph">'+im+'</div>':'')+'</div>';
   }
  }
  const now=new Date(),name='旅行日記-'+now.getFullYear()+p2(now.getMonth()+1)+p2(now.getDate())+'.html';
  const st='body{font-family:-apple-system,"PingFang TC","Noto Sans TC",sans-serif;max-width:760px;margin:0 auto;padding:16px;line-height:1.6;color:#111}h1{font-size:24px}h2{font-size:18px;margin-top:26px;border-bottom:2px solid #111}.e{margin:12px 0;padding-bottom:10px;border-bottom:1px solid #ddd}.h{margin:0;color:#444}.t{white-space:pre-wrap;margin:4px 0}.ph{display:flex;flex-wrap:wrap;gap:6px}.ph img{width:calc(50% - 3px);border-radius:6px}small{color:#666}';
  const html='<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>旅行日記</title><style>'+st+'</style></head><body><h1>旅行日記 📔</h1><p><small>JAPAN FREE Walking 的日記備份，'+ENT.length+' 篇，下載時間 '+fmtShort(now)+'。換手機後在 JAPAN FREE Walking 的「旅行日記」按「從檔案還原」選這個檔，就能放回來。</small></p>'+body+
   '<script type="application/json" id="jfw-diary">'+JSON.stringify({v:1,entries:data}).replace(/</g,'\\u003c')+'</script></body></html>';
  const blob=new Blob([html],{type:'text/html;charset=utf-8'}),file=typeof File=='function'?new File([blob],name,{type:'text/html'}):null;
  const done=()=>{try{localStorage.setItem(LS,JSON.stringify({at:Date.now()}))}catch(x){}paintWarn()};
  if(MOBILE&&file&&navigator.canShare&&navigator.canShare({files:[file]})){
   try{await navigator.share({files:[file],title:name});done();msg('已整理好「'+name+'」。存到「檔案」或傳給自己，換手機時就能還原。');return}
   catch(x){if(x&&x.name=='AbortError'){msg('沒有存。');return}}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},3000);
  done();msg('已下載「'+name+'」，用瀏覽器打開就能看。');
 }catch(x){msg('整理失敗，再試一次。',1)}
 finally{btn.disabled=false}
}
async function restore(file){
 msg('讀取中…');
 try{
  const txt=await file.text(),doc=new DOMParser().parseFromString(txt,'text/html'),s=doc.getElementById('jfw-diary');
  if(!s)throw new Error('not_diary');
  const d=JSON.parse(s.textContent),src={};doc.querySelectorAll('img[data-pid]').forEach(i=>{src[i.dataset.pid]=i.getAttribute('src')});
  const have={};ENT.forEach(e=>{have[e.id]=1});let add=0,skip=0;
  for(const e of d.entries||[]){
   if(!e||!e.id||!/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(e.at||'')){continue}
   if(have[e.id]){skip++;continue}
   const photos=[];for(const id of e.photos||[]){const u=src[id];if(u&&/^data:image\//.test(u))photos.push(await dataToBlob(u))}
   await put({id:String(e.id),at:String(e.at).slice(0,16),place:e.place&&e.place.n?{n:String(e.place.n).slice(0,80),ll:Array.isArray(e.place.ll)&&e.place.ll.length==2?e.place.ll.map(Number):undefined}:null,text:String(e.text||'').slice(0,MAXTXT),photos:photos.slice(0,MAXPH),created:e.created||Date.now(),updated:e.updated||Date.now()});add++;
  }
  askKeep();await load();msg('還原了 '+add+' 篇'+(skip?'，'+skip+' 篇手機裡已經有了，沒有重複加':'')+'。');
 }catch(x){msg(x&&x.message=='not_diary'?'這個檔不是「下載日記」存的檔。':'讀不出這個檔，確認選的是「旅行日記-日期.html」。',1)}
}

// ---------- 事件 ----------
sec.addEventListener('click',async ev=>{
 const t=ev.target;
 if(t.closest('#dNew')){if(EDIT)return;const b=VIEW&&books()[VIEW];openForm(null,b?{n:b.n,ll:b.ll}:null);return}
 const bo=t.closest('[data-dbook]');if(bo){if(EDIT)closeForm();VIEW=bo.dataset.dbook;paint();sec.parentNode&&sec.closest('.navsec')&&(sec.closest('.navsec').scrollTop=0);return}
 if(t.closest('[data-dshelf]')){if(EDIT)closeForm();VIEW=null;paint();return}
 if(t.closest('[data-dhere]')){const b=books()[VIEW];if(b&&!EDIT)openForm(null,{n:b.n,ll:b.ll});return}
 const z=t.closest('[data-dz]');if(z){ph.querySelector('img').src=z.src;ph.hidden=false;return}
 const px=t.closest('[data-dpx]');if(px&&EDIT){EDIT.photos.splice(+px.dataset.dpx,1);paintPe();return}
 const ed=t.closest('[data-dedit]');if(ed){const e=ENT.find(x=>x.id==ed.dataset.dedit);if(e){if(EDIT)closeForm();openForm(e)}return}
 const dl=t.closest('[data-ddel]');if(dl){const e=ENT.find(x=>x.id==dl.dataset.ddel);if(!e)return;
  if(!confirm('刪除 '+fmtShort(e.at)+(e.place&&e.place.n?'「'+e.place.n+'」':'')+' 這篇日記？刪了就沒辦法復原。'))return;
  try{await del(e.id);if(EDIT&&EDIT.id==e.id)closeForm();await load();msg('已刪除。')}catch(x){msg('刪不掉，再試一次。',1)}return}
});
$('dFile').addEventListener('change',ev=>{const f=ev.target.files[0];ev.target.value='';if(f)restore(f)});
document.addEventListener('keydown',ev=>{if(ev.key=='Escape'&&!ph.hidden){ph.hidden=true}});
// 從 ☰ 選單打開旅行日記：一律回到書架，沒存的那篇不保留
document.addEventListener('click',ev=>{if(ev.target.closest&&ev.target.closest('[data-navgo="diary"]')){if(EDIT)closeForm();VIEW=null;msg('');paint()}},true);

// ---------- 「我的行程」每一站的「📔 日記」：點了直接用那個點寫 ----------
function countAt(n){return ENT.filter(e=>e.place&&e.place.n==n).length}
function decorate(){
 const S=J.S,P=J.P||{};if(!S)return;
 document.querySelectorAll('#itin .stop').forEach(st=>{
  const rm=st.querySelector('button[data-rm]'),t=st.querySelector('.t'),old=st.querySelector('.dgx');
  const id=rm&&S.items[+rm.dataset.rm],p=id&&P[id];
  if(!p||!t){old&&old.remove();return}
  const n=countAt(p.n),html='<button type="button" class="ckb dyb" data-ditin="'+esc(id)+'" aria-label="在 '+esc(p.n)+' 寫旅行日記">📔 日記'+(n?' '+n:'')+'</button>';
  if(old){if(old.innerHTML!==html)old.innerHTML=html}else{const w=document.createElement('span');w.className='dgx';w.innerHTML=html;t.appendChild(w)}
 });
}
(J.onRender||[]).push(decorate);
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-ditin]');if(!b)return;
 const p=(J.P||{})[b.dataset.ditin];if(!p)return;
 if(window.JFW_NAV)window.JFW_NAV.show('diary');
 if(EDIT)closeForm();VIEW=null;paint();openForm(null,{n:p.n,ll:p.ll});
});
const _load=load;load=async function(){await _load();decorate()};
load();setTimeout(decorate,0);
})();
