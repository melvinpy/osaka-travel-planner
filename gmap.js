// JAPAN FREE Walking：「貼 Google 地圖連結」。
// 在 Google 地圖按「分享」→「複製連結」，貼到這裡，就變成網站地圖上的一個點，一次一個。
// 可以：加到我的行程（存在這支手機）、加自建點到群組（有群組時）、使用這個位置（例如飯店，或主畫面 App 不能定位時用自己的位置）。
// 短網址（maps.app.goo.gl）由 Supabase Edge Function jfw-gmap 解開，只接受 Google 地圖的網址，不存任何東西。
(function(){
'use strict';
const J=window.JFW,CFG=window.JFW_CONFIG||{};
if(!J||typeof CITIES=='undefined')return;
const $=i=>document.getElementById(i),esc=J.esc;
const URL_=String(CFG.supabaseUrl||'').replace(/\/+$/,''),KEY=String(CFG.supabaseKey||'');
const FN=URL_+'/functions/v1/jfw-gmap';
const css=document.createElement('style');
css.textContent=
'#gmDlg{border:0;border-radius:16px;padding:0;width:min(94vw,460px);max-height:90dvh;background:var(--bg);color:var(--ink);box-shadow:0 10px 40px #0005}'+
'#gmDlg::backdrop{background:rgba(0,0,0,.4)}#gmDlg .in{padding:16px}'+
'#gmDlg h2{display:flex;justify-content:space-between;align-items:center;margin:0 0 10px;font-size:19px}'+
'#gmDlg textarea{width:100%;box-sizing:border-box;min-height:86px;font-size:16px;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--panel);color:var(--ink);resize:vertical}'+
'#gmDlg input{width:100%;box-sizing:border-box;font-size:16px;padding:10px;border-radius:10px;border:1px solid var(--line);background:var(--panel);color:var(--ink)}'+
'#gmDlg .note{font-size:13px;color:var(--mute);margin:6px 0 0}#gmDlg .err{color:var(--red);margin:8px 0 0}#gmDlg .err:empty{display:none}'+
'#gmDlg .gpb{width:100%;min-height:50px;font-size:16px;margin-top:6px}#gmDlg textarea{margin-top:8px}#gmDlg textarea[hidden]{display:none}'+
'#gmDlg .row{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}#gmDlg .row button{flex:1 1 auto;min-height:44px}'+
'#gmDlg .col{display:flex;flex-direction:column;gap:8px;margin-top:12px}#gmDlg .col button{min-height:46px;font-size:16px}'+
'#gmDlg .got{margin-top:12px;padding:12px;border-radius:12px;background:var(--panel);border:1px solid var(--line)}#gmDlg .got label{font-size:13px;color:var(--mute)}';
document.head.appendChild(css);

const dlg=document.createElement('dialog');dlg.id='gmDlg';dlg.setAttribute('aria-label','貼 Google 地圖連結');
document.body.appendChild(dlg);
let hit=null,busy=false;
const hasLink=t=>/https?:\/\/|-?\d{1,2}\.\d{3,}\s*,\s*-?\d{2,3}\.\d{3,}/.test(t);

function shell(){
 const canPaste=!!(navigator.clipboard&&navigator.clipboard.readText);
 dlg.innerHTML='<div class="in"><h2><span>貼 Google 地圖連結</span><button type="button" data-gx>取消</button></h2>'+
  '<p class="note" style="margin-top:0">在 Google 地圖打開那個地點，按「分享」→「複製連結」，再按下面的按鈕。一次一個地點。<br>要用自己現在的位置：在 Google 地圖點自己的藍點 → 分享 → 拷貝，貼上後選「使用這個位置」。</p>'+
  '<button type="button" class="pri gpb" data-gpaste>📋 貼上 Google 地圖連結</button>'+
  '<textarea id="gmTxt"'+(canPaste?' hidden':'')+' placeholder="長按這格，選「貼上」" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>'+
  '<p class="err" id="gmErr" role="status"></p><div id="gmGot"></div></div>';
}
function open(){hit=null;shell();try{dlg.showModal()}catch(e){dlg.setAttribute('open','')}setTimeout(()=>{const t=$('gmTxt');(t&&!t.hidden?t:dlg.querySelector('[data-gpaste]')).focus()},50)}
function close(){try{dlg.close()}catch(e){dlg.removeAttribute('open')}}
const err=t=>{const e=$('gmErr');if(e)e.textContent=t||''};

// 分享的文字常常是「店名＼n地址＼n網址」：網址拿去找位置，第一行當名稱
function split(txt){
 const m=txt.match(/https?:\/\/[^\s<>"']+/i);
 const rest=txt.replace(/https?:\/\/[^\s<>"']+/ig,' ').split(/\n/).map(s=>s.trim().replace(/^["「『]|["」』]$/g,'')).filter(Boolean);
 const name=rest.length&&rest[0].length<=60&&!/^-?\d+\.\d+\s*,\s*-?\d+\.\d+$/.test(rest[0])?rest[0]:'';
 const c=txt.match(/(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{2,3}\.\d{3,})/);
 return {url:m?m[0]:'',name,coords:!m&&c?[+c[1],+c[2]]:null};
}
const ERR={not_google:'這不是 Google 地圖的連結。請在 Google 地圖按「分享」→「複製連結」再貼上。',bad_url:'看不懂這個連結，請重新複製一次。',no_location:'這個連結找不到位置。請在 Google 地圖打開地點本身（不是搜尋結果清單），按「分享」→「複製連結」再試。',server:'找位置時出了問題，請稍後再試。',network:'連不上網路，請稍後再試。'};

async function find(){
 const t=($('gmTxt')||{}).value||'';err('');$('gmGot').innerHTML='';
 const s=split(t.trim());
 if(!s.url&&!s.coords){err('先貼上 Google 地圖的分享連結。');return}
 if(busy)return;busy=true;const b=dlg.querySelector('[data-gpaste]');b.disabled=true;b.textContent='找位置中…';
 try{
  let d;
  if(s.coords)d={lat:s.coords[0],lng:s.coords[1],name:null,exact:true};
  else{
   let r;try{r=await fetch(FN,{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify({url:s.url})})}catch(e){throw new Error('network')}
   d=await r.json().catch(()=>({error:'server'}));
   if(d.error)throw new Error(d.error);
  }
  const ll=[+d.lat,+d.lng],ck=J.nearCity(ll);
  if(!ck){err('這個地點不在大阪、東京、福岡、沖繩附近。網站目前只有這四個城市。');return}
  hit={ll,ck,km:J.cityKm?J.cityKm(ll,ck):0,exact:d.exact!==false,name:(s.name||d.name||'').slice(0,60)};
  showGot();
 }catch(e){err(ERR[e.message]||ERR.server)}
 finally{busy=false;b.disabled=false;b.textContent='📋 貼上 Google 地圖連結'}
}
function showGot(){
 const g=J.canGroupPin&&J.canGroupPin();
 $('gmGot').innerHTML='<div class="got"><label for="gmName">名稱（可以改）</label><input id="gmName" maxlength="60" value="'+esc(hit.name)+'" placeholder="例如 飯店、朋友推的店">'+
  '<p class="note">'+(hit.km>10?'找到了，不過離網站裡'+esc(CITIES[hit.ck].n)+'最近的車站也有約 '+Math.round(hit.km)+' 公里，會放在'+esc(CITIES[hit.ck].n)+'的行程裡':'找到了，在'+esc(CITIES[hit.ck].n))+(hit.exact?'。':'，這是 Google 地圖畫面中心的大概位置，加進去後可以在地圖上確認。')+'</p></div>'+
  '<div class="col"><button type="button" class="pri" data-gadd>加到我的行程</button>'+
  (g?'<button type="button" data-ggroup>📍 加自建點到群組</button>':'')+
  '<button type="button" data-gfake>使用這個位置</button></div>';
}
const nm=()=>{const v=(($('gmName')||{}).value||'').trim();return v||hit.name||'Google 地圖的地點'};
// 先記下要看的位置再打開地圖（手機上地圖平常收起來，打開時才移過去）
function showOnMap(z){J.flyTo(hit.ll,z||17);if(window.JFW_MAP)window.JFW_MAP.open()}

dlg.addEventListener('click',async e=>{
 if(e.target===dlg){close();return}
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-gx'))close();
 else if(b.hasAttribute('data-gpaste')){
  const tx=$('gmTxt');if(tx&&!tx.hidden&&hasLink(tx.value)){find();return}
  const late=v=>{if(v&&hasLink(v)&&!tx.value.trim()){tx.value=v;find()}};
  let t='',p=null;try{if(navigator.clipboard&&navigator.clipboard.readText){p=navigator.clipboard.readText();p.then(late,()=>{})}}catch(x){}
  if(p)t=await Promise.race([p.catch(()=>''),new Promise(r=>setTimeout(()=>r(null),4000))]);
  if(t&&hasLink(t)){if(!tx.value.trim()){tx.value=t;tx.hidden=true;find()}}
  else{tx.hidden=false;tx.focus();err(t?'剪貼簿裡不是 Google 地圖連結。在 Google 地圖按「分享」→「複製連結」再按一次。':'沒辦法直接讀剪貼簿，請長按下面這格，選「貼上」。')}
 }
 else if(!hit)return;
 else if(b.hasAttribute('data-gadd')){
  if(hit.ck!=J.city)J.switchCity(hit.ck);
  const id=J.addMine({id:'g'+Date.now().toString(36),city:hit.ck,name:nm(),lat:hit.ll[0],lng:hit.ll[1],note:'從 Google 地圖貼上的地點'});
  if(!id){err('加不進去，請再試一次。');return}
  if(!J.S.items.includes(id))J.toggle(id);
  close();showOnMap(17);
 }
 else if(b.hasAttribute('data-ggroup')){
  const name=nm(),ll=hit.ll;close();showOnMap(17);
  setTimeout(()=>{if(!J.groupPin(ll,name))alert('群組現在不能加自建點。')},350);
 }
 else if(b.hasAttribute('data-gfake')){
  const ll=hit.ll,lab='使用「'+nm()+'」當作你的位置。';close();
  if(J.fakeHere(ll,lab)){if(window.JFW_MAP)window.JFW_MAP.open()}
 }
});
dlg.addEventListener('input',e=>{if(e.target&&e.target.id=='gmTxt'&&hasLink(e.target.value))setTimeout(find,50)});
dlg.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target&&e.target.id=='gmTxt'&&!e.shiftKey){e.preventDefault();find()}});
const btn=$('gmBtn');if(btn)btn.addEventListener('click',open);
J.openGmap=open;
// 給旅行日記用：貼上的文字 → {ll:[lat,lng],name}，失敗丟出含中文說明的 Error
J.gmResolve=async txt=>{const s=split(String(txt||'').trim());if(!s.url&&!s.coords)throw new Error('先貼上 Google 地圖的分享連結。');
 if(s.coords)return {ll:s.coords,name:s.name};let r;try{r=await fetch(FN,{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify({url:s.url})})}catch(e){throw new Error(ERR.network||ERR.server)}
 const d=await r.json().catch(()=>({error:'server'}));if(d.error)throw new Error(ERR[d.error]||ERR.server);return {ll:[+d.lat,+d.lng],name:(s.name||d.name||'').slice(0,60)}};
})();
