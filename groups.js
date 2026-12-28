// JAPAN FREE Walking：群組（朋友一起丟想去的點）
// 只有 config.js 裡 groups:true 而且填了 Supabase 網址和金鑰時才會出現。
(function(){
'use strict';
const CFG=window.JFW_CONFIG||{};
const J=window.JFW;
if(!J||!CFG.groups||!CFG.supabaseUrl||!CFG.supabaseKey)return;
const URL_=String(CFG.supabaseUrl).replace(/\/+$/,''),KEY=String(CFG.supabaseKey);
// 保險：管理用的金鑰絕對不能放進網頁，偵測到就整個功能停用
(function(){
 if(/^sb_secret_/.test(KEY))throw new Error('JFW groups: secret key in config.js, refusing to run');
 if(/^eyJ/.test(KEY)){try{const p=JSON.parse(atob(KEY.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(p.role&&p.role!=='anon')throw 0}catch(e){throw new Error('JFW groups: config.js key is not an anon key, refusing to run')}}
})();

const $=i=>document.getElementById(i),esc=J.esc;
const SKEY='jfw-groups';
let ST={cur:null,list:{}};
try{const s=JSON.parse(localStorage.getItem(SKEY)||'null');if(s&&s.list)ST=s}catch(e){}
const saveST=()=>{try{localStorage.setItem(SKEY,JSON.stringify(ST))}catch(e){}try{window.dispatchEvent(new Event('jfw-group'))}catch(e){}};
let VOTES={},VIS=null,TIMERS=[],SKEW=0,DATA=null,busy=false,lastAt=0,mapLayer=null,newInfo=null;

const ERR={
 bad_code:'加入碼不對，或這個群組已經刪除。請跟朋友再確認一次。',
 too_many_attempts:'加入碼錯太多次，請 15 分鐘後再試。',
 too_many_groups:'這支手機（或這個網路）1 小時內建了太多群組，請晚點再試。',
 bad_create_code:'開群組碼不對，請跟網站主人確認。',too_many_create_code:'開群組碼錯太多次，請 15 分鐘後再試。',
 need_create_code:'開新群組要開群組碼，請重新整理網頁再試。',need_dates:'開新群組要填出發日和回程日，請重新整理網頁再試。',
 bad_dates:'請填出發日和回程日，回程日不能早於出發日。',trip_too_long:'一趟最多 30 天，請確認回程日。',trip_over:'回程日已經過了，不能再開這趟的群組。',
 trip_over_join:'這趟旅程已經結束，群組不能再加入。',group_readonly:'旅程已經結束，群組只能看、不能改。可以按「下載這趟的資料」存到手機。',
 group_expired:'旅程結束超過 5 天，群組資料已經自動刪除。',
 bad_name:'名稱要 1 到 40 個字。',bad_nickname:'暱稱要 1 到 20 個字。',
 group_full:'這個群組已經 50 人，滿了。',not_member:'你已經不在這個群組裡（可能已離開，或群組已永久刪除）。',
 group_deleted:'這個群組已刪除，不能再加地點。',too_many_spots:'這個群組已經有 300 個點，先刪掉一些。',
 already_added:'這個地方已經在群組裡了。',no_spot:'這個點已經被移除了。',
 bad_admin:'管理碼不對。',admin_locked:'管理碼錯太多次，請 15 分鐘後再試。',no_group:'找不到這個群組。',
 bad_choice:'投票選項不對。',bad_date:'手機日期不對，請檢查手機時間。',bad_place:'這個點沒有位置，不能打卡。',no_checkin:'這個打卡已經取消了。',bad_minutes:'倒數要 5 分鐘到 10 小時。',too_many_timers:'這個群組已經有 5 個倒數在跑，先取消一些。',no_timer:'這個倒數已經結束或取消了。',too_fast:'按太快了，等一下再試。',network:'連不上群組資料庫。可能是網路不穩，或資料庫閒置太久被暫停了（建立群組的人到 Supabase 後台按 Resume 就會恢復）。'
};
const errMsg=e=>{const m=e&&e.message||'';if(m.startsWith('too_early_'))return '出發日前 5 天才能建立，'+md(m.slice(10))+' 起就可以建。';return ERR[m]||ERR.network};
// 日期都照台灣時間
const tpDay=()=>new Date(Date.now()+8*36e5).toISOString().slice(0,10);
const addDays=(d,n)=>{const t=new Date(d+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
const md=d=>{const p=String(d||'').split('-');return p.length==3?(+p[1])+'/'+(+p[2]):''};

async function rpc(fn,args){
 const h={'Content-Type':'application/json',apikey:KEY};
 if(/^eyJ/.test(KEY))h.Authorization='Bearer '+KEY;
 let r;
 try{r=await fetch(URL_+'/rest/v1/rpc/'+fn,{method:'POST',headers:h,body:JSON.stringify(args)})}catch(e){throw new Error('network')}
 const t=await r.text();let d=null;try{d=t?JSON.parse(t):null}catch(e){}
 if(!r.ok)throw new Error(d&&ERR[d.message]?d.message:'network');
 if(d&&typeof d=='object'&&d.error)throw new Error(d.error);
 return d;
}

const cur=()=>ST.cur&&ST.list[ST.cur]?ST.list[ST.cur]:null;
const fmtCode=c=>c?String(c).replace(/(.{4})(?=.)/g,'$1-'):'';
// 加入碼放在 ?join=；openExternalBrowser=1 讓 LINE 用手機預設瀏覽器打開（LINE 內建瀏覽器常常按了沒反應）
const inviteUrl=c=>location.origin+location.pathname+'?join='+String(c).replace(/[^A-Z0-9]/gi,'')+'&openExternalBrowser=1';
// 手機：用 LINE 官方網址 line.me/R/share?text=（文字要 UTF-8 百分比編碼），會直接打開手機 LINE。
// 電腦：LINE 只會顯示 QR 碼，掃完中文會變「????」、# 後面也會掉，所以電腦只分享網址（純英數，不會亂碼）。
const MOBILE=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
const lineShareUrl=(text,url,mobile)=>mobile?'https://line.me/R/share?text='+encodeURIComponent(text+'\n'+url):'https://social-plugins.line.me/lineit/share?url='+encodeURIComponent(url);
window.JFW_lineShareUrl=lineShareUrl;
const cityName=k=>CITIES[k]?CITIES[k].n:k;
const when=t=>{const d=new Date(t);return (d.getMonth()+1)+'/'+d.getDate()+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};

// ---------- section skeleton ----------
const sec=document.createElement('section');
sec.id='group';sec.style.marginTop='22px';
const air=$('airport');air.parentNode.insertBefore(sec,air);
const msg=(t,bad)=>{const m=$('gMsg');if(m){m.textContent=t||'';m.style.color=bad?'var(--red)':''}};

function shell(){
 const g=cur(),ids=Object.keys(ST.list);
 let h='<h2 id="gH">'+(g?'群組：'+esc(g.name):'群組')+'</h2>';
 if(ids.length>1||(!g&&ids.length))h+='<div class="row"><div style="grid-column:1/-1"><label for="gSel">我的群組</label><select id="gSel">'+(g?'':'<option value="">選一個群組</option>')+ids.map(i=>'<option value="'+i+'"'+(i==ST.cur?' selected':'')+'>'+esc(ST.list[i].name)+'</option>').join('')+'<option value="__new">＋ 建立或加入其他群組</option></select></div></div>';
 h+='<p class="msg" id="gMsg" role="status"></p>';
 if(newInfo)h+=newBox();
 h+=g?groupView():joinView();
 sec.innerHTML=h;
}
function newBox(){
 return '<div class="air" id="gNew"><h3>群組建好了</h3><ul>'+
 '<li><b>加入碼：'+esc(fmtCode(newInfo.join))+'</b><br><span class="note">給朋友的。用下面的「分享到 LINE」最方便。</span></li>'+
 '<li><b>管理碼：'+esc(fmtCode(newInfo.admin))+'</b><br><span class="note">只有你有。刪除群組、刪別人加的點、換加入碼都要用。已經記在這支手機，換手機就看不到，請另外截圖或抄下來，不要傳給別人。</span></li>'+
 '</ul><div class="acts"><button id="gNewOk">我記好了</button></div></div>';
}
function joinView(){
 const nick=Object.values(ST.list)[0]?.nick||'';
 return '<p class="note">跟朋友一起丟想去的點。群組是私密的，只有拿到邀請連結或加入碼的人看得到。不用註冊，只要打一個暱稱。</p>'+
 '<div class="air"><h3>加入朋友的群組</h3>'+
 '<label for="gCode">加入碼</label><input id="gCode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="例如 AB12-CD34" maxlength="12">'+
 '<label for="gNick1" style="margin-top:8px">你的暱稱</label><input id="gNick1" maxlength="20" value="'+esc(nick)+'">'+
 '<div class="acts"><button class="pri" id="gJoinBtn">加入</button></div></div>'+
 '<div class="air"><h3>建立新群組</h3>'+
 '<label for="gName">群組名稱</label><input id="gName" maxlength="40" placeholder="例如 大阪五人行">'+
 '<label for="gNick2" style="margin-top:8px">你的暱稱</label><input id="gNick2" maxlength="20" value="'+esc(nick)+'">'+
 '<div class="row" style="margin-top:8px"><div><label for="gStart">出發日</label><input type="date" id="gStart"></div><div><label for="gEnd">回程日</label><input type="date" id="gEnd"></div></div>'+
 '<p class="note" style="margin:6px 0 0">出發日前 5 天才能建立。回程後 5 天群組只能看、可以下載這趟的資料，之後自動刪除。</p>'+
 '<label for="gCC" style="margin-top:8px">開群組碼</label><input id="gCC" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24" placeholder="網站主人給的碼" value="'+esc(ST.cc||'')+'">'+
 '<p class="note" style="margin:6px 0 0">開新群組要有開群組碼，一組碼最多開 2 團。只是要加入朋友的群組，用上面的加入碼就好。</p>'+
 '<div class="acts"><button id="gCreateBtn">建立</button></div></div>';
}
function groupView(){
 const g=cur();
 return '<div id="gBody"><p class="empty">讀取中…</p></div>'+
 '<div class="air"><h3>邀請朋友</h3>'+
 (g.join?'<p class="note" style="margin:0 0 6px">加入碼 <b>'+esc(fmtCode(g.join))+'</b>。如果管理者換過加入碼，這組就不能用了。</p>':'<p class="note" style="margin:0 0 6px">這支手機沒有記到加入碼，請管理者分享。</p>')+
 (g.join?'<div class="acts"><button class="pri" id="gLine" style="background:#06c755;border-color:#06c755">分享到 LINE</button>'+(navigator.share?'<button id="gShare">用其他 App 分享</button>':'')+'<button id="gCopy">複製邀請連結</button></div>'+(MOBILE?'':'<p class="note" style="margin:6px 0 0">在電腦上按「分享到 LINE」，LINE 會顯示 QR 碼，用手機 LINE 掃描再選朋友。用 LINE 電腦版的話，按「複製邀請連結」貼上最簡單。</p>'):'')+
 '</div>'+
 '<div class="air"><h3>加一個自訂地點</h3><p class="note" style="margin:0">網站清單裡沒有的店也可以加：手機先按左下角「地圖」打開，在地圖上<b>長按</b>那個位置（電腦按<b>右鍵</b>），選「加自建點到群組」，會出現 📍；也可以按地圖下方「貼 Google 地圖連結」，貼上 Google 地圖分享的連結，填名稱按「加到群組」。📍 可以拖動調整位置。網站清單裡的地方，直接在上面清單按「群組」就好。</p></div>'+
 '<details class="air"><summary style="cursor:pointer;font-weight:600">管理和離開</summary>'+
 '<label for="gAdmin" style="margin-top:8px">管理碼（只有建立的人有）</label><input id="gAdmin" autocomplete="off" autocapitalize="characters" spellcheck="false" value="'+esc(fmtCode(g.admin||''))+'">'+
 '<div class="acts"><button id="gRotate">換一組加入碼</button><button id="gDel" style="color:var(--red)">刪除群組</button></div>'+
 '<p class="note">刪除後 7 天內可以用管理碼救回，之後才永久清除。換加入碼後，舊的邀請連結就失效，已加入的人不受影響。</p>'+
 '<div class="acts"><button id="gLeave">離開這個群組</button></div>'+
 '<p class="note">離開會刪掉你的暱稱，你加過的點會留著。</p></details>';
}

// ---------- 旅程起訖：唯讀和下載 ----------
function tripBox(){
 if(!DATA||!DATA.trip_end)return '<div class="acts" style="margin-top:0"><button id="gExport">下載這趟的資料</button></div>';
 const rng=md(DATA.trip_start)+' 到 '+md(DATA.trip_end),del=md(DATA.delete_on);
 if(DATA.state=='readonly')return '<div class="air" style="border-color:var(--red)"><b style="color:var(--red)">旅程已經結束，群組只能看、不能改</b><p class="note" style="margin:4px 0 8px">旅程 '+rng+'。'+del+' 群組資料會自動刪除，請先下載這趟的資料存到手機。</p><div class="acts" style="margin-top:0"><button class="pri" id="gExport">下載這趟的資料</button></div></div>';
 return '<p class="note" style="margin-top:0">旅程 '+rng+'。回程後 5 天只能看，'+del+' 自動刪除。</p><div class="acts" style="margin-top:0"><button id="gExport">下載這趟的資料</button></div>';
}
const ECAT={food:'餐食',trans:'交通',shop:'購物',fun:'娛樂',ticket:'門票',topup:'儲值'},EPAY={card:'信用卡',cash:'現金'};
function exportHtml(d){
 const e=t=>esc(t==null?'':String(t)),tm=t=>{const x=new Date(t);return (x.getMonth()+1)+'/'+x.getDate()+' '+String(x.getHours()).padStart(2,'0')+':'+String(x.getMinutes()).padStart(2,'0')};
 const ntd=n=>'NT$ '+Math.round(+n||0).toLocaleString('en-US');
 const kn={};(d.checkins||[]).forEach(c=>{kn[c.key]=c.name});
 let h='<h1>'+e(d.name)+'</h1><p>旅程 '+e(d.trip_start||'')+(d.trip_end?' 到 '+e(d.trip_end):'')+'。下載的人：'+e(d.my_name)+'，下載時間 '+e(tm(d.exported_at))+'。</p>';
 h+='<p>成員：'+(d.members||[]).map(m=>e(m.nickname)).join('、')+'</p>';
 h+='<h2>想去的點和投票（'+(d.spots||[]).length+'）</h2>'+((d.spots||[]).length?'<ul>'+d.spots.map(s=>'<li><b>'+e(s.name)+'</b>（'+e(cityName(s.city))+'，'+e(s.nickname)+' 加的）'+(s.note?'：'+e(s.note):'')+'<br>👍 同意 '+(s.yes||[]).length+(s.yes&&s.yes.length?'（'+s.yes.map(e).join('、')+'）':'')+'　🤔 沒想法 '+(s.meh||[]).length+'　😴 想休息 '+(s.rest||[]).length+'</li>').join('')+'</ul>':'<p>沒有。</p>');
 const byDay={};(d.checkins||[]).forEach(c=>{(byDay[c.date]=byDay[c.date]||[]).push(c)});
 h+='<h2>去過的點和留言</h2>';
 const days=Object.keys(byDay).sort();
 if(!days.length)h+='<p>沒有打卡。</p>';
 days.forEach(k=>{h+='<h3>'+e(k)+'</h3><ul>';const seen={};byDay[k].forEach(c=>{(seen[c.key]=seen[c.key]||{name:c.name,who:[]}).who.push(c.nickname+' '+tm(c.at).split(' ')[1])});
  Object.keys(seen).forEach(key=>{const notes=(d.notes||[]).filter(n=>n.key==key&&n.date==k);h+='<li><b>'+e(seen[key].name)+'</b>：'+seen[key].who.map(e).join('、')+' 打卡'+(notes.length?'<ul>'+notes.map(n=>'<li><small>'+e(tm(n.at).split(' ')[1])+'</small> '+e(n.nickname)+'：'+e(n.body)+'</li>').join('')+'</ul>':'')+'</li>'});h+='</ul>'});
 const ex=d.expenses||[],tot=ex.reduce((s,x)=>s+(+x.twd||0),0);
 h+='<h2>群組費用（'+ex.length+' 筆，共 '+ntd(tot)+'）</h2>'+(ex.length?'<table><tr><th>日期</th><th>項目</th><th>誰付</th><th>誰分</th><th>金額</th><th>台幣</th></tr>'+ex.map(x=>'<tr><td>'+e(x.date)+'</td><td>'+e(x.note||ECAT[x.cat]||x.cat)+'<br><small>'+e(ECAT[x.cat]||x.cat)+' · '+e(EPAY[x.pay]||x.pay)+'</small></td><td>'+e(x.payer_name)+'</td><td>'+(x.share_names&&x.share_names.length?x.share_names.map(e).join('、'):'全員')+'</td><td>'+e(x.cur)+' '+e((+x.amt).toLocaleString('en-US'))+'</td><td>'+ntd(x.twd)+'</td></tr>').join('')+'</table>':'<p>沒有。</p>');
 const ms=d.messages||[];
 h+='<h2>聊天（'+ms.length+' 則）</h2>'+(ms.length?'<div class="chat">'+ms.map(m=>'<p><small>'+e(tm(m.at))+'</small> <b>'+e(m.nickname)+'</b>'+(m.to?' → '+e(m.to_name||'已離開的成員')+'（私訊）':'')+'：'+(m.kind=='voice'?'（語音 '+Math.round((+m.dur||0)/1000)+' 秒，聲音沒有存進檔案）':e(m.body))+'</p>').join('')+'</div>':'<p>沒有。</p>');
 const css='body{font-family:-apple-system,"PingFang TC","Noto Sans TC",sans-serif;max-width:760px;margin:0 auto;padding:16px;line-height:1.6;color:#111}h1{font-size:24px}h2{font-size:19px;margin-top:28px;border-bottom:2px solid #111}h3{font-size:16px;margin-bottom:4px}table{border-collapse:collapse;width:100%;font-size:14px}td,th{border-top:1px solid #ccc;padding:6px 4px;text-align:left;vertical-align:top}small{color:#666}.chat p{margin:4px 0}';
 return '<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+e(d.name)+' 旅程資料</title><style>'+css+'</style></head><body>'+h+'<p><small>JAPAN FREE Walking 群組「'+e(d.name)+'」的資料備份。原始資料放在這個檔案最後面。</small></p><script type="application/json" id="jfw-export">'+JSON.stringify(d).replace(/</g,'\\u003c')+'</script></body></html>';
}
async function exportTrip(b){const g=cur();if(!g)return;
 act(b,async()=>{msg('整理中…');const d=await rpc('jfw_export',{p_group_id:ST.cur,p_member_token:g.token});
  const html=exportHtml(d),name=(d.name||'群組').replace(/[\\/:*?"<>|]/g,'')+'-旅程資料-'+tpDay()+'.html';
  const blob=new Blob([html],{type:'text/html;charset=utf-8'}),file=typeof File=='function'?new File([blob],name,{type:'text/html'}):null;
  if(MOBILE&&file&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:name});msg('已整理好「'+name+'」。');return}catch(e){if(e&&e.name=='AbortError'){msg('');return}}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
  msg('已下載「'+name+'」，用瀏覽器打開就能看。')})}

// ---------- dynamic body ----------
// ---------- 投票：同意／沒想法／想休息，投完才看得到結果 ----------
const VOPT=[['yes','👍','同意'],['meh','🤔','沒想法'],['rest','😴','想休息']];
function voteRow(s){
 const v=VOTES[s.id]||{},mine=v.mine,r=v.result;
 let h='<div class="vote" role="group" aria-label="投票：'+esc(s.name)+'">'+VOPT.map(o=>'<button data-vote="'+esc(s.id)+'" data-v="'+o[0]+'" class="'+(mine==o[0]?'on':'')+'" aria-pressed="'+(mine==o[0])+'">'+o[1]+' '+o[2]+'</button>').join('')+'</div>';
 if(r)h+='<small class="vres">'+VOPT.map(o=>{const n=r[o[0]]||[];return o[1]+' '+o[2]+' <b>'+n.length+'</b>'+(n.length?'（'+n.map(esc).join('、')+'）':'')}).join(' · ')+'</small>';
 else h+='<small class="vres">投票後就看得到大家的結果。</small>';
 return h;
}
// ---------- 打卡：行程裡打勾的點，按「打卡」表示今天去過，會傳到群組 ----------
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const pkey=p=>p.mine?'c:'+String(p.n).trim().toLowerCase():p.id;
async function loadVis(){const g=cur();if(!g)return;try{VIS=await rpc('jfw_visits',{p_group_id:ST.cur,p_member_token:g.token})}catch(e){}}
function myCheck(p){if(!VIS||!p)return null;const k=pkey(p),t=today();return (VIS.checkins||[]).find(c=>c.member==VIS.me&&c.key==k&&c.date==t)||null}
function ckBtn(id){const p=J.P[id];if(!p)return '';const c=myCheck(p);
 return '<button class="ckb'+(c?' on':'')+'" data-gck="'+esc(id)+'" aria-label="'+(c?'取消今天在 '+esc(p.n)+' 的打卡':'在 '+esc(p.n)+' 打卡，傳到群組')+'">'+(c?'✓ 已打卡 '+hhmm(c.at):'📍 打卡')+'</button>'}
function decoratePlan(){
 const ok=cur()&&DATA&&!DATA.deleted_at&&VIS;
 document.querySelectorAll('#itin .stop').forEach(st=>{
  const rm=st.querySelector('button[data-rm]'),old=st.querySelector('.gx');
  if(!rm||!ok){old&&old.remove();return}
  const id=J.S.items[+rm.dataset.rm],p=id&&J.P[id];if(!p){old&&old.remove();return}
  const w=document.createElement('span');w.className='gx';w.innerHTML=ckBtn(id)+tmBtn(p.n);
  if(old)old.replaceWith(w);else st.querySelector('.t').appendChild(w);
 });
}
async function checkIn(b,id){
 const g=cur(),p=J.P[id];if(!g||!p)return;
 const c=myCheck(p);
 if(c){if(!confirm('取消今天在「'+p.n+'」的打卡？'))return;
  return act(b,async()=>{await rpc('jfw_uncheckin',{p_group_id:ST.cur,p_member_token:g.token,p_checkin_id:c.id});await loadVis();body();decoratePlan();msg('已取消「'+p.n+'」的打卡。')})}
 act(b,async()=>{const ll=p.ll||[];
  await rpc('jfw_checkin',{p_group_id:ST.cur,p_member_token:g.token,p_city:p.city,p_place_id:p.mine?null:p.id,p_name:p.n,p_lat:p.mine?ll[0]:null,p_lng:p.mine?ll[1]:null,p_date:today()});
  await loadVis();body();decoratePlan();msg('已在「'+p.n+'」打卡，群組聊天看得到。');try{window.dispatchEvent(new Event('jfw-visits'))}catch(e){}});
}
// ---------- 集合倒數：在某個點設 N 分鐘，群組每個人都看到；剩 10 分鐘和到點提醒 ----------
const tmBtn=label=>'<button class="ckb tmb" data-gtm="'+esc(label)+'" aria-label="在 '+esc(label)+' 設集合倒數">⏱ 集合</button>';
const nowS=()=>Date.now()+SKEW;
const hhmm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const left=ms=>{const s=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
async function loadTimers(){const g=cur();if(!g)return;try{const d=await rpc('jfw_timers',{p_group_id:ST.cur,p_member_token:g.token});SKEW=new Date(d.now).getTime()-Date.now();TIMERS=d.timers||[]}catch(e){}paintTimers()}
const FKEY='jfw-tm-fired';
const KEEP=600000;// 時間到之後，提醒框和上方倒數列再留 10 分鐘就自動收起
const fired=()=>{try{return JSON.parse(localStorage.getItem(FKEY)||'{}')}catch(e){return {}}};
const setFired=f=>{try{const k=Object.keys(f);if(k.length>50)k.slice(0,k.length-50).forEach(i=>delete f[i]);localStorage.setItem(FKEY,JSON.stringify(f))}catch(e){}};
const bar=document.createElement('div');bar.id='tmBar';bar.hidden=true;document.body.appendChild(bar);
function paintTimers(){
 const g=cur(),ts=g?TIMERS.filter(t=>new Date(t.ends_at).getTime()-nowS()>-KEEP):[];
 if(!ts.length){bar.hidden=true;bar.innerHTML='';document.body.style.paddingTop='';return}
 bar.hidden=false;
 bar.innerHTML=ts.map(t=>{const ms=new Date(t.ends_at).getTime()-nowS(),done=ms<=0;
  return '<div class="tm'+(done?' done':ms<=600000?' soon':'')+'"><span class="t"><b>'+(done?'⏰ ':'⏱ ')+esc(t.label)+'</b><small>'+(done?'集合時間到了（'+hhmm(t.ends_at)+'）':hhmm(t.ends_at)+' 集合 · '+esc(t.nickname)+' 設的')+'</small></span><span class="n" data-tmn="'+esc(t.id)+'">'+(done?'到了':left(ms))+'</span>'+
  (done?'':'<button type="button" data-tmx="'+esc(t.id)+'" aria-label="取消 '+esc(t.label)+' 的集合倒數">×</button>')+'</div>'}).join('');
 document.body.style.paddingTop=bar.offsetHeight+'px';
}
function tmAlert(text,until){
 $('tmAlert')?.remove();
 const d=document.createElement('div');d.id='tmAlert';d.setAttribute('role','alertdialog');if(until)d.dataset.until=until;
 d.innerHTML='<div class="box"><b>'+esc(text)+'</b><button type="button" class="pri" data-tmok>知道了</button></div>';
 document.body.appendChild(d);
 try{navigator.vibrate&&navigator.vibrate([300,150,300,150,600])}catch(e){}
 try{const A=window.AudioContext||window.webkitAudioContext;if(A){const a=new A(),o=a.createOscillator(),v=a.createGain();o.frequency.value=880;o.connect(v);v.connect(a.destination);v.gain.value=.15;o.start();o.stop(a.currentTime+.6)}}catch(e){}
}
setInterval(()=>{
 const al=$('tmAlert');if(al&&al.dataset.until&&nowS()>=+al.dataset.until)al.remove();
 if(!cur()||!TIMERS.length)return;
 const f=fired();let ch=false,redo=false;
 TIMERS.forEach(t=>{
  const ms=new Date(t.ends_at).getTime()-nowS(),r=f[t.id]=f[t.id]||{};
  const el=bar.querySelector('[data-tmn="'+t.id+'"]');if(el)el.textContent=ms<=0?'到了':left(ms);
  if(ms<=600000&&!r.w){r.w=1;ch=true;redo=true;if(ms>540000&&t.minutes>10)tmAlert('再 10 分鐘集合：'+t.label)}
  if(ms<=0&&!r.e){r.e=1;ch=true;redo=true;if(ms>-120000)tmAlert('集合時間到了：'+t.label,new Date(t.ends_at).getTime()+KEEP)}
  if(ms<=-KEEP&&!r.x){r.x=1;ch=true;redo=true}
 });
 if(ch)setFired(f);if(redo)paintTimers();
},1000);
let sheetLabel='';
function openTimerSheet(label){
 if(!cur()){msg('先加入或建立群組，才能設集合倒數。',1);return}
 closeTimerSheet();sheetLabel=label;
 const d=document.createElement('div');d.id='tmSheet';d.setAttribute('role','dialog');d.setAttribute('aria-label','集合倒數');
 d.innerHTML='<div class="box"><b>在「'+esc(label)+'」集合</b><p class="note" style="margin:4px 0 10px">大家各走各的，時間到在這裡碰面。群組每個人都看得到倒數，剩 10 分鐘和時間到會提醒。</p>'+
  '<div class="tmp">'+[[30,'30 分'],[60,'1 小時'],[90,'1.5 小時'],[120,'2 小時'],[180,'3 小時']].map(x=>'<button type="button" data-tmgo="'+x[0]+'">'+x[1]+'</button>').join('')+'</div>'+
  '<label for="tmMin" style="margin-top:10px">或自己填分鐘</label><div class="tmc"><input id="tmMin" type="number" inputmode="numeric" min="5" max="600" placeholder="例如 45"><button type="button" class="pri" data-tmgo="custom">開始</button></div>'+
  '<p class="note" style="margin:10px 0 0">網站沒開著也想收到提醒：先到聊天按「開啟通知」（iPhone 要先把網站加到主畫面）。</p>'+
  '<div class="acts"><button type="button" data-tmclose>取消</button></div></div>';
 document.body.appendChild(d);
}
function closeTimerSheet(){$('tmSheet')?.remove()}
async function startTimer(b){
 const g=cur();if(!g)return;let m=b.dataset.tmgo=='custom'?parseInt($('tmMin').value,10):+b.dataset.tmgo;
 if(!(m>=5&&m<=600)){alert(ERR.bad_minutes);return}
 b.disabled=true;
 try{await rpc('jfw_timer_start',{p_group_id:ST.cur,p_member_token:g.token,p_label:sheetLabel,p_minutes:m});closeTimerSheet();await loadTimers();msg('已開始「'+sheetLabel+'」集合倒數，群組聊天看得到。')}
 catch(e){alert(errMsg(e));b.disabled=false}
}
async function cancelTimer(b){
 const g=cur(),t=TIMERS.find(x=>x.id==b.dataset.tmx);if(!g||!t)return;
 if(!confirm('取消「'+t.label+'」的集合倒數？群組每個人的倒數都會一起取消。'))return;
 b.disabled=true;
 try{await rpc('jfw_timer_cancel',{p_group_id:ST.cur,p_member_token:g.token,p_timer_id:t.id});await loadTimers()}
 catch(e){alert(errMsg(e));b.disabled=false}
}
async function loadVotes(){const g=cur();if(!g)return;try{VOTES=await rpc('jfw_votes',{p_group_id:ST.cur,p_member_token:g.token})||{}}catch(e){VOTES={}}}
function body(){
 const b=$('gBody'),g=cur();if(!b||!g)return;
 if(!DATA){b.innerHTML='<p class="empty">讀取中…</p>';return}
 if(DATA.deleted_at){
  const until=new Date(new Date(DATA.deleted_at).getTime()+7*864e5);
  b.innerHTML='<p class="empty">這個群組已經刪除，會在 '+(until.getMonth()+1)+'/'+until.getDate()+' 永久清除。建立的人可以在下面「管理和離開」輸入管理碼救回。</p><div class="acts"><button id="gRestore">用管理碼救回</button><button id="gForget">從這支手機移除</button></div>';
  return;
 }
 const ck=J.city,mine=DATA.spots.filter(s=>s.city==ck),others={};
 DATA.spots.forEach(s=>{if(s.city!=ck)others[s.city]=(others[s.city]||0)+1});
 let h=tripBox();
 h+='<p class="note" style="margin-top:0">成員：'+DATA.members.map(m=>esc(m.nickname)+(m.id==DATA.me?'（你）':'')).join('、')+'</p>';
 h+='<h3 style="font-size:17px;margin:6px 0">'+esc(cityName(ck))+'想去的點（'+mine.length+'）</h3>';
 if(!mine.length)h+='<p class="empty">還沒有人加'+esc(cityName(ck))+'的點。在上面清單按「群組」，或在下面加自訂地點。</p>';
 else h+='<ul>'+mine.map(s=>{
  const p=s.place_id&&J.P[s.place_id]&&J.P[s.place_id].city==ck?J.P[s.place_id]:null,uid='u-'+s.id,on=p?J.S.items.includes(p.id):J.S.items.includes(uid);
  const gm=p?J.gmPlace(p):'https://www.google.com/maps/search/?api=1&query='+s.lat+','+s.lng;
  const tid=p?p.id:uid;
  return '<li class="place gsp"><span class="dot" style="background:var(--purple)"></span><div class="t"><b>'+esc(s.name)+'</b>'+
  (s.note?'<small>'+esc(s.note)+'</small>':'')+
  '<small>'+esc(s.nickname)+' 加的 · '+when(s.created_at)+' · <a href="'+gm+'" target="_blank" rel="noopener">Google 地圖</a></small><span class="gx">'+(on&&VIS?ckBtn(tid):'')+tmBtn(s.name)+'</span></div>'+
  (p?'<button data-gtrip="'+esc(p.id)+'" class="'+(on?'on':'')+'" aria-label="'+(on?'從我的行程移除 ':'加入我的行程 ')+esc(s.name)+'">'+(on?'✓':'＋')+'</button>':
   (s.lat!=null&&J.addMine?'<button data-gmine="'+esc(s.id)+'" class="'+(on?'on':'')+'" aria-label="'+(on?'從我的行程移除 ':'加入我的行程 ')+esc(s.name)+'">'+(on?'✓':'＋')+'</button>':''))+
  '<button data-grm="'+esc(s.id)+'" aria-label="從群組移除 '+esc(s.name)+'">×</button><div class="vwrap">'+voteRow(s)+'</div></li>'}).join('')+'</ul>';
 const ok=Object.keys(others);
 if(ok.length)h+='<p class="note">其他都市：'+ok.map(k=>esc(cityName(k))+' '+others[k]+' 個').join('、')+'。上面切換都市就看得到。</p>';
 h+='<div class="acts"><button id="gRefresh">重新整理</button><span class="note" style="align-self:center">'+(lastAt?'更新於 '+when(lastAt):'')+'</span></div>';
 b.innerHTML=h;
}
function decorateList(){
 const g=cur(),ids=new Set(DATA&&!DATA.deleted_at?DATA.spots.filter(s=>s.city==J.city).map(s=>s.place_id):[]);
 document.querySelectorAll('#list li.place').forEach(li=>{
  const add=li.querySelector('button[data-add]');if(!add)return;
  let gb=li.querySelector('button[data-gadd]');
  if(!g||!DATA||DATA.deleted_at){gb&&gb.remove();return}
  if(!gb){gb=document.createElement('button');gb.className='gbtn';gb.dataset.gadd=add.dataset.add;li.insertBefore(gb,add)}
  const inG=ids.has(add.dataset.add),n=J.P[add.dataset.add]?.n||'';
  gb.textContent=inG?'群組 ✓':'群組';gb.classList.toggle('on',inG);gb.disabled=inG;
  gb.setAttribute('aria-label',inG?n+' 已在群組':'把 '+n+' 丟到群組');
 });
}
function drawMap(){
 const m=J.map;if(!m||typeof L=='undefined')return;
 try{
  if(!mapLayer)mapLayer=L.layerGroup().addTo(m);
  mapLayer.clearLayers();
  if(!cur()||!DATA||DATA.deleted_at)return;
  if(J.mapFilter&&J.mapFilter!='mine')return;
  DATA.spots.filter(s=>s.city==J.city).forEach(s=>{
   const p=s.place_id&&J.P[s.place_id];const ll=p?p.ll:(s.lat!=null?[s.lat,s.lng]:null);if(!ll)return;
   const mk=L.circleMarker(ll,{radius:p?11:9,color:'#7a3cff',weight:3,fillColor:'#7a3cff',fillOpacity:p?.15:.85,interactive:!p}).addTo(mapLayer);
   if(!p)mk.bindPopup('<b>'+esc(s.name)+'</b><br>'+esc(s.nickname)+' 加的（群組自訂地點）'+(s.note?'<br>'+esc(s.note):''));
  });
 }catch(e){}
}
function paint(){body();decorateList();decoratePlan();drawMap()}
document.addEventListener('jfw-mapfilter',()=>drawMap());
J.onRender.push(()=>{decorateList();decoratePlan();if(cur()){body();drawMap()}});

// ---------- 📍 大頭針：長按地圖（電腦按右鍵）放一個，填名稱加到群組 ----------
let pin=null;
const nearCity=ll=>Object.keys(CITIES).sort((a,b)=>Math.hypot(ll.lat-CITIES[a].center[0],ll.lng-CITIES[a].center[1])-Math.hypot(ll.lat-CITIES[b].center[0],ll.lng-CITIES[b].center[1]))[0];
function removePin(){if(pin){try{pin.remove()}catch(e){}pin=null}}
function pinForm(){
 const d=document.createElement('div');d.className='pinform';
 d.innerHTML='<b>📍 加到群組「'+esc(cur()?.name||'')+'」</b>'+
  '<input class="pfName" maxlength="60" placeholder="地點名稱，例如 朋友推的拉麵店" enterkeyhint="done">'+
  '<input class="pfNote" maxlength="200" placeholder="備註（可不填）">'+
  '<p class="pfErr"></p>'+
  '<div class="acts"><button class="pri pfAdd">加到群組</button><button class="pfCancel">取消</button></div>'+
  '<p class="note" style="margin:4px 0 0">可以拖動 📍 調整位置。</p>';
 const err=t=>{d.querySelector('.pfErr').textContent=t||''};
 d.querySelector('.pfCancel').onclick=()=>removePin();
 const add=d.querySelector('.pfAdd');
 add.onclick=async()=>{
  const g=cur(),name=d.querySelector('.pfName').value.trim(),note=d.querySelector('.pfNote').value.trim();
  if(!g||!pin)return;
  if(!name){err('請打地點名稱。');d.querySelector('.pfName').focus();return}
  const ll=pin.getLatLng();
  if(ll.lat<20||ll.lat>50||ll.lng<120||ll.lng>155){err('📍 要放在日本境內。');return}
  add.disabled=true;err('');
  try{
   await rpc('jfw_add_spot',{p_group_id:ST.cur,p_member_token:g.token,p_city:nearCity(ll),p_place_id:null,p_name:name,p_lat:ll.lat,p_lng:ll.lng,p_note:note||null});
   removePin();msg('已加入「'+name+'」，地圖上紫色實心的點就是。');await load(1);
  }catch(e){err(errMsg(e))}finally{add.disabled=false}
 };
 d.querySelector('.pfName').addEventListener('keydown',e=>{if(e.key=='Enter'){e.preventDefault();add.click()}});
 L.DomEvent.disableClickPropagation(d);L.DomEvent.disableScrollPropagation(d);
 return d;
}
function placePin(ll){
 const m=J.map;if(!m)return;
 if(!cur()||!DATA||DATA.deleted_at){removePin();L.popup({className:'pinhint'}).setLatLng(ll).setContent('先在下面「群組」建立或加入一個群組，就能長按地圖放 📍 加自訂地點。').openOn(m);return}
 if(navigator.vibrate)try{navigator.vibrate(15)}catch(e){}
 if(pin)pin.setLatLng(ll);
 else{
  pin=L.marker(ll,{icon:L.divIcon({className:'jfw-pin',html:'<span>📍</span>',iconSize:[40,40],iconAnchor:[20,38],popupAnchor:[0,-34]}),draggable:true,autoPan:true,zIndexOffset:3000,keyboard:false}).addTo(m);
  pin.on('dragend',()=>pin&&pin.openPopup());
 }
 const keep=pin.getPopup&&pin.getPopup()?.getElement()?.querySelector('.pfName')?.value||'';
 pin.unbindPopup();pin.bindPopup(pinForm(),{minWidth:230,maxWidth:280,autoPanPadding:[20,20],closeButton:true});
 pin.openPopup();
 const inp=pin.getPopup().getElement()?.querySelector('.pfName');if(inp&&keep)inp.value=keep;
}
// 長按地圖跳出選單：使用這個位置／加自建點到群組
function pressMenu(ll){
 const m=J.map;if(!m)return;
 if(navigator.vibrate)try{navigator.vibrate(15)}catch(e){}
 const canPin=!!(cur()&&DATA&&!DATA.deleted_at&&(DATA.state||'open')=='open');
 const d=document.createElement('div');d.className='pressmenu';
 d.innerHTML='<button type="button" class="pri pmFake">使用這個位置</button>'+
  (canPin?'<button type="button" class="pmPin">📍 加自建點到群組</button>':'<p class="note" style="margin:6px 0 0">加入或建立群組後，這裡還可以加自建點。</p>')+
  '<p class="pmErr" style="margin:6px 0 0;color:var(--red)"></p>';
 const pop=L.popup({className:'pinhint',minWidth:200,closeButton:true}).setLatLng(ll).setContent(d).openOn(m);
 d.querySelector('.pmFake').onclick=()=>{
  if(J.fakeHere&&J.fakeHere([ll.lat,ll.lng])){m.closePopup(pop);removePin()}
  else d.querySelector('.pmErr').textContent='這裡離大阪、東京、福岡、沖繩都太遠，選這四個城市裡的位置。';
 };
 const b=d.querySelector('.pmPin');if(b)b.onclick=()=>{m.closePopup(pop);placePin(ll)};
 L.DomEvent.disableClickPropagation(d);
}
// 給「貼 Google 地圖連結」用：在那個位置放 📍 並帶入名稱
J.canGroupPin=()=>!!(cur()&&DATA&&!DATA.deleted_at&&(DATA.state||'open')=='open');
J.groupPin=(ll,name)=>{if(!J.canGroupPin()||!J.map)return false;placePin(L.latLng(ll[0],ll[1]));const i=pin&&pin.getPopup()?.getElement()?.querySelector('.pfName');if(i&&name)i.value=String(name).slice(0,60);return true};
function installPin(){
 const m=J.map;if(!m||installPin.done||typeof L=='undefined')return;installPin.done=true;
 let last=0;const fire=ll=>{const t=Date.now();if(t-last<800)return;last=t;pressMenu(ll)};
 m.on('contextmenu',e=>fire(e.latlng)); // 電腦右鍵；Android 長按；iPhone 由 Leaflet 模擬
 const el=m.getContainer();let tm=null,sx=0,sy=0;
 const skip=t=>t&&t.closest&&t.closest('.leaflet-marker-icon,.leaflet-popup,.leaflet-control');
 // 自己再偵測一次手機長按（iPhone Safari 不會送 contextmenu）
 el.addEventListener('touchstart',e=>{clearTimeout(tm);if(e.touches.length!==1||skip(e.target))return;const t=e.touches[0];sx=t.clientX;sy=t.clientY;
  tm=setTimeout(()=>{const r=el.getBoundingClientRect();fire(m.containerPointToLatLng(L.point(sx-r.left,sy-r.top)))},550)},{passive:true});
 el.addEventListener('touchmove',e=>{const t=e.touches[0];if(e.touches.length!==1||!t||Math.hypot(t.clientX-sx,t.clientY-sy)>10)clearTimeout(tm)},{passive:true});
 ['touchend','touchcancel'].forEach(n=>el.addEventListener(n,()=>clearTimeout(tm),{passive:true}));
 el.addEventListener('contextmenu',e=>{if(!skip(e.target)||e.target.closest('.leaflet-marker-icon'))e.preventDefault()});
}

// ---------- data ----------
async function load(quiet){
 const g=cur();if(!g||busy)return;
 busy=true;if(!quiet)msg('');
 try{const d=await rpc('jfw_get_group',{p_group_id:ST.cur,p_member_token:g.token});
  if(ST.cur!==d.id)return;
  DATA=d;lastAt=Date.now();await loadVotes();await loadVis();await loadTimers();if(d.name&&d.name!==g.name){g.name=d.name;saveST();const h=$('gH');h&&(h.textContent='群組：'+d.name)}
 }catch(e){
  if(e.message=='not_member'||e.message=='group_expired'){const n=g.name,m=e.message;delete ST.list[ST.cur];ST.cur=null;saveST();DATA=null;shell();msg('「'+n+'」'+ERR[m],1);return}
  if(!quiet)msg(errMsg(e),1);
 }finally{busy=false}
 paint();
}
function select(id){removePin();VOTES={};VIS=null;TIMERS=[];paintTimers();ST.cur=id&&ST.list[id]?id:null;saveST();DATA=null;newInfo=null;shell();paint();if(ST.cur)load()}
window.JFW_groupSelect=select; // chat.js 從通知打開別的群組時用
const adminCode=()=>($('gAdmin')?.value||'').replace(/[^A-Za-z0-9]/g,'').toUpperCase();
const need=(v,t)=>{if(!v){msg(t,1);return false}return true};
async function act(btn,fn){if(btn)btn.disabled=true;try{await fn()}catch(e){msg(errMsg(e),1)}finally{if(btn&&document.body.contains(btn))btn.disabled=false}}

// ---------- events ----------
sec.addEventListener('change',e=>{if(e.target.id=='gSel'){const v=e.target.value;if(v=='__new'){ST.cur=null;saveST();DATA=null;shell();paint()}else select(v)}});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.gadd){const p=J.P[b.dataset.gadd],g=cur();if(!p||!g)return;
  act(b,async()=>{await rpc('jfw_add_spot',{p_group_id:ST.cur,p_member_token:g.token,p_city:p.city,p_place_id:p.id,p_name:p.n,p_lat:null,p_lng:null,p_note:null});msg('已把「'+p.n+'」丟到群組。');await load(1)});return}
 if(b.dataset.gck){checkIn(b,b.dataset.gck);return}
 if(b.dataset.gtm!=null){openTimerSheet(b.dataset.gtm);return}
 if(b.dataset.tmgo){startTimer(b);return}
 if(b.dataset.tmx){cancelTimer(b);return}
 if(b.dataset.tmclose!=null){closeTimerSheet();return}
 if(b.dataset.tmok!=null){$('tmAlert')?.remove();return}
 if(!sec.contains(b))return;
 const g=cur();
 if(b.dataset.vote){const g=cur();if(!g)return;const sid=b.dataset.vote,v=b.dataset.v,mine=(VOTES[sid]||{}).mine;
  act(b,async()=>{await rpc('jfw_vote',{p_group_id:ST.cur,p_member_token:g.token,p_spot_id:sid,p_choice:mine==v?null:v});await loadVotes();body()});return}
 if(b.dataset.gtrip){J.toggle(b.dataset.gtrip);return}
 if(b.dataset.gmine){const s=DATA&&DATA.spots.find(x=>x.id==b.dataset.gmine);if(!s)return;
  const id=J.S.items.includes('u-'+s.id)?'u-'+s.id:J.addMine({id:s.id,name:s.name,note:s.note,lat:s.lat,lng:s.lng,city:s.city});
  if(id)J.toggle(id);return}
 if(b.dataset.grm){const s=DATA&&DATA.spots.find(x=>x.id==b.dataset.grm);if(!s)return;
  const own=s.member_id==DATA.me,ac=adminCode();
  if(!own&&!ac){msg('「'+s.name+'」是 '+s.nickname+' 加的，要管理碼才能移除。請在下面「管理和離開」輸入管理碼。',1);sec.querySelector('details').open=true;return}
  if(!confirm('從群組移除「'+s.name+'」？'))return;
  act(b,async()=>{await rpc('jfw_remove_spot',{p_group_id:ST.cur,p_member_token:g.token,p_spot_id:s.id,p_admin_code:own?null:ac});msg('已移除「'+s.name+'」。');await load(1)});return}
 switch(b.id){
  case 'gJoinBtn':{const code=$('gCode').value.replace(/[^A-Za-z0-9]/g,'').toUpperCase(),nick=$('gNick1').value.trim();
   if(!need(code.length>=6,'請輸入朋友給你的加入碼。')||!need(nick,'請打一個暱稱，朋友才知道是誰加的。'))return;
   act(b,async()=>{msg('加入中…');const d=await rpc('jfw_join_group',{p_join_code:code,p_nickname:nick});
    ST.list[d.group_id]={name:d.name,token:d.member_token,nick,join:code};saveST();select(d.group_id);msg('已加入「'+d.name+'」。')});return}
  case 'gCreateBtn':{const name=$('gName').value.trim(),nick=$('gNick2').value.trim(),cc=$('gCC').value.replace(/[^A-Za-z0-9]/g,'').toUpperCase(),ds=$('gStart').value,de=$('gEnd').value;
   if(!need(name,'請取一個群組名稱。')||!need(nick,'請打一個暱稱。')||!need(ds&&de,'請填出發日和回程日。')||!need(de>=ds,'回程日不能早於出發日。')||!need(cc.length>=6,'請輸入開群組碼。'))return;
   const open=addDays(ds,-5);if(open>tpDay()){msg('出發日前 5 天才能建立，'+md(open)+' 起就可以建。',1);return}
   act(b,async()=>{msg('建立中…');let d;try{d=await rpc('jfw_create_group',{p_name:name,p_nickname:nick,p_create_code:cc,p_start:ds,p_end:de})}catch(e){if(e.message=='too_early')throw new Error('too_early_'+open);throw e}ST.cc='';
    ST.list[d.group_id]={name:d.name,token:d.member_token,nick,join:d.join_code,admin:d.admin_code};saveST();
    select(d.group_id);newInfo={join:d.join_code,admin:d.admin_code};shell();paint();$('gNew')?.scrollIntoView({behavior:'smooth',block:'center'})});return}
  case 'gNewOk':newInfo=null;$('gNew')?.remove();return;
  case 'gExport':exportTrip(b);return;
  case 'gRefresh':load();return;
  case 'gLine':case 'gShare':case 'gCopy':{
   const url=inviteUrl(g.join),text='一起來排「'+g.name+'」想去的地方！打開連結就能加入（加入碼 '+fmtCode(g.join)+'）：';
   if(b.id=='gLine'){const u=lineShareUrl(text,url,MOBILE);if(MOBILE)location.href=u;else window.open(u,'_blank','noopener');return}
   if(b.id=='gShare'){navigator.share({title:'JAPAN FREE Walking 群組',text:text,url}).catch(()=>{});return}
   (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(()=>msg('邀請連結已複製。'),()=>{prompt('複製這個連結：',url)});return}
  case 'gRotate':{const ac=adminCode();if(!need(ac,'請先輸入管理碼。'))return;
   if(!confirm('換一組新的加入碼？舊的邀請連結會失效。'))return;
   act(b,async()=>{const d=await rpc('jfw_new_join_code',{p_group_id:ST.cur,p_admin_code:ac});g.join=d.join_code;g.admin=ac;saveST();shell();paint();msg('新的加入碼是 '+fmtCode(d.join_code)+'，舊的已經失效。');load(1)});return}
  case 'gDel':{const ac=adminCode();if(!need(ac,'請先輸入管理碼。'))return;
   if(!confirm('刪除「'+g.name+'」？所有人都會看不到。7 天內可以用管理碼救回。'))return;
   act(b,async()=>{await rpc('jfw_delete_group',{p_group_id:ST.cur,p_admin_code:ac});g.admin=ac;saveST();msg('已刪除，7 天內可以救回。');await load(1)});return}
  case 'gRestore':{const ac=adminCode();if(!ac){msg('請在下面「管理和離開」輸入管理碼，再按一次救回。',1);sec.querySelector('details').open=true;return}
   act(b,async()=>{await rpc('jfw_restore_group',{p_group_id:ST.cur,p_admin_code:ac});g.admin=ac;saveST();msg('群組救回來了。');await load(1)});return}
  case 'gForget':{const n=g.name;delete ST.list[ST.cur];ST.cur=null;saveST();DATA=null;shell();paint();msg('已從這支手機移除「'+n+'」。');return}
  case 'gLeave':{if(!confirm('離開「'+g.name+'」？要再加入得重新輸入加入碼。'))return;
   act(b,async()=>{await rpc('jfw_leave_group',{p_group_id:ST.cur,p_member_token:g.token});const n=g.name;delete ST.list[ST.cur];ST.cur=null;saveST();DATA=null;shell();paint();msg('已離開「'+n+'」。')});return}
 }
});

// ---------- start ----------
installPin();
// 邀請連結：新的是 ?join=CODE，舊的是 #join=CODE，兩種都收
const QS=new URLSearchParams(location.search),qj=QS.get('join')||'';
const jm=/(?:^#|&)join=([A-Za-z0-9-]{6,20})/.exec(location.hash)||(/^[A-Za-z0-9-]{6,20}$/.test(qj)?[0,qj]:null);
if(!cur()&&ST.cur)ST.cur=null;
if(jm){const code=jm[1].replace(/-/g,'').toUpperCase();QS.delete('join');QS.delete('openExternalBrowser');const q=QS.toString();history.replaceState(null,'',location.pathname+(q?'?'+q:''));
 const have=Object.keys(ST.list).find(i=>ST.list[i].join==code);
 if(have){select(have)}else{ST.cur=null;shell();$('gCode').value=fmtCode(code);msg('朋友邀請你加入群組。打一個暱稱，按「加入」。');setTimeout(()=>sec.scrollIntoView({behavior:'smooth'}),400)}
}else{shell();paint();if(ST.cur)load()}
setInterval(()=>{if(cur()&&document.visibilityState=='visible')load(1)},30000);
document.addEventListener('visibilitychange',()=>{if(cur()&&document.visibilityState=='visible'&&Date.now()-lastAt>10000)load(1)});
})();
