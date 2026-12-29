// JAPAN FREE Walking：群組聊天、一對一私訊、新訊息提醒、推播通知
// 跟著 groups.js 目前選的群組走。資料都透過 supabase/003_chat.sql 的函式存取（要帶成員憑證）。
(function(){
'use strict';
const CFG=window.JFW_CONFIG||{},J=window.JFW;
if(!J||!CFG.groups||!CFG.supabaseUrl||!CFG.supabaseKey)return;
// 測試用：config.js 還沒開 chat 時，網址加 ?chatbeta=1 可以先試（記在這支手機）
try{if(/[?&]chatbeta=1/.test(location.search))localStorage.setItem('jfw-chatbeta','1');if(/[?&]chatbeta=0/.test(location.search))localStorage.removeItem('jfw-chatbeta')}catch(e){}
if(CFG.chat!==true&&(()=>{try{return localStorage.getItem('jfw-chatbeta')!=='1'}catch(e){return true}})())return;
const URL_=String(CFG.supabaseUrl).replace(/\/+$/,''),KEY=String(CFG.supabaseKey);
if(/^sb_secret_/.test(KEY))return;
const esc=J.esc,$=i=>document.getElementById(i);
const PUSH_FN=URL_+'/functions/v1/jfw-push';

const ERR={too_fast:'傳太快了，等一下再傳。',bad_body:'訊息要 1 到 1000 個字。',no_peer:'對方已經離開群組。',
 group_deleted:'這個群組已經刪除，不能再傳訊息。',not_member:'你已經不在這個群組裡。',group_readonly:'旅程已經結束，群組只能看、不能改。可以到「群組」下載這趟的資料。',group_expired:'旅程結束超過 5 天，群組資料已經刪除。',no_message:'這則訊息已經收回了。',
 bad_push:'這個瀏覽器的通知服務沒辦法用。',no_checkin:'這個點的打卡已經取消了。',no_note:'這則留言已經刪掉了。',network:'連不上，可能是網路不穩。訊息沒送出，請再試一次。'};
const errMsg=e=>ERR[e&&e.message]||ERR.network;
async function rpc(fn,args){
 const h={'Content-Type':'application/json',apikey:KEY};if(/^eyJ/.test(KEY))h.Authorization='Bearer '+KEY;
 let r;try{r=await fetch(URL_+'/rest/v1/rpc/'+fn,{method:'POST',headers:h,body:JSON.stringify(args)})}catch(e){throw new Error('network')}
 const t=await r.text();let d=null;try{d=t?JSON.parse(t):null}catch(e){}
 if(!r.ok)throw new Error(d&&ERR[d.message]?d.message:'network');
 return d;
}
const groups=()=>{try{const s=JSON.parse(localStorage.getItem('jfw-groups')||'null');return s&&s.list?s:{cur:null,list:{}}}catch(e){return {cur:null,list:{}}}};
const curG=()=>{const s=groups();return s.cur&&s.list[s.cur]?{id:s.cur,...s.list[s.cur]}:null};

// ---------- 樣式 ----------
const css=document.createElement('style');
css.textContent=`
#chatFab{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:1200;height:52px;padding:0 18px;border-radius:999px;border:0;background:var(--purple);color:#fff;font-weight:700;font-size:16px;box-shadow:0 4px 14px #0004;display:flex;align-items:center;gap:8px}
#chatFab[hidden],#chatPanel[hidden],#chatToast[hidden],.cbadge[hidden]{display:none}
@media(max-width:359px){#chatFab{bottom:calc(76px + env(safe-area-inset-bottom))}}
.cbadge{min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:var(--red);color:#fff;font-size:13px;font-weight:800;display:inline-grid;place-items:center;line-height:1}
#chatFab .cbadge{background:#fff;color:var(--red)}
#chatPanel{position:fixed;left:0;right:0;top:0;height:100dvh;z-index:1300;background:var(--bg);color:var(--ink);display:flex;flex-direction:column;padding-top:env(safe-area-inset-top)}
@media(min-width:700px){#chatPanel{left:auto;width:420px;border-left:1px solid var(--line);box-shadow:-6px 0 24px #0003}}
.ch-head{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid var(--line);flex:none}
.ch-head b{flex:1;font-size:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ch-head button{min-width:44px;min-height:44px;padding:0 10px}
.ch-body{flex:1;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;padding:10px 12px}
.ch-row{display:flex;align-items:center;gap:10px;width:100%;text-align:left;min-height:56px;padding:8px 12px;margin-bottom:6px;border-radius:12px;background:var(--panel);border:1px solid var(--line);color:var(--ink)}
.ch-row .t{flex:1;min-width:0}.ch-row .t b{display:block}.ch-row .t small{display:block;color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ch-sub{font-size:14px;color:var(--mute);margin:14px 2px 6px}
.ch-msgs{display:flex;flex-direction:column;gap:6px}
.ch-m{display:flex;flex-direction:column;align-items:flex-start;width:100%}.ch-m.ch-mine{align-items:flex-end}
.ch-m .who{font-size:12px;color:var(--mute);margin:0 4px 2px}
.ch-m .bub{display:block;max-width:80%;text-align:left;padding:8px 12px;border-radius:16px;background:var(--panel);border:1px solid var(--line);white-space:pre-wrap;word-break:break-word;font-size:16px;line-height:1.4}
.ch-m.ch-mine .bub{background:var(--purple);border-color:var(--purple);color:#fff;cursor:pointer}
.ch-m.gone .bub{background:none;color:var(--mute);font-style:italic;cursor:default}
.ch-m .tm{font-size:11px;color:var(--mute);margin:2px 6px 0}
.ch-m.pending .bub{opacity:.55}
.ch-foot{flex:none;display:flex;gap:8px;align-items:flex-end;padding:8px 10px calc(8px + env(safe-area-inset-bottom));border-top:1px solid var(--line);background:var(--bg)}
.ch-foot textarea{flex:1;resize:none;min-height:44px;max-height:120px;font:inherit;font-size:16px;padding:10px 12px;border-radius:22px;border:1px solid var(--line);background:var(--panel);color:var(--ink)}
.ch-foot button{min-height:44px;border-radius:22px;padding:0 16px}
.ch-foot .ch-mic{padding:0;width:46px;flex:none;font-size:20px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.ch-foot .ch-mic.on{background:var(--red);border-color:var(--red);color:#fff}
#chRec{flex:1;min-height:44px;display:flex;align-items:center;padding:0 14px;border-radius:22px;background:var(--panel);border:1px solid var(--red);color:var(--red);font-weight:700;font-size:15px;user-select:none;-webkit-user-select:none}
#chRec.away{border-color:var(--mute);color:var(--mute)}
.ch-m .bub .vplay{min-height:36px;border-radius:999px;padding:0 14px;font-size:15px;font-weight:700;background:var(--bg);color:var(--ink);border:1px solid var(--line);white-space:nowrap}
.ch-m.ch-mine .bub .vplay{background:#fff;color:var(--purple);border-color:#fff}
.ch-head .ch-exp{font-size:14px;padding:0 10px}
.ch-ex .big{font-size:30px;font-weight:800;line-height:1.1}
.ch-ex table{width:100%;border-collapse:collapse;font-size:15px;margin-top:8px}
.ch-ex th,.ch-ex td{padding:6px 4px;border-top:1px solid var(--line);text-align:right;font-variant-numeric:tabular-nums}
.ch-ex th:first-child,.ch-ex td:first-child{text-align:left}
.ch-ex th{font-size:13px;color:var(--mute);font-weight:600}
.ch-ex .day{display:flex;justify-content:space-between;margin:14px 0 2px;padding-bottom:4px;border-bottom:2px solid var(--ink);font-weight:800}
.ch-ex .it{display:flex;gap:10px;padding:8px 2px;border-bottom:1px solid var(--line)}.ch-ex .ex-it{cursor:pointer}.ch-ex .ex-it:active{background:var(--line)}
.ch-ex .vis{padding:10px 2px;border-bottom:1px solid var(--line)}.ch-ex .vis>b{display:block}.ch-ex .vis>small{display:block;color:var(--mute);font-size:13px;margin-bottom:4px}.ch-ex .vn{display:flex;gap:6px;align-items:flex-start;padding:4px 0 4px 10px;border-left:3px solid var(--line);margin:4px 0}.ch-ex .vn .t{flex:1;min-width:0;font-size:15px;overflow-wrap:anywhere}.ch-ex .vn small{display:block;color:var(--mute);font-size:12px}.ch-ex .vn button{min-width:36px;min-height:36px;padding:0}.ch-ex .vin{display:flex;gap:6px;margin-top:6px}.ch-ex .vin textarea{flex:1;min-width:0;font:inherit;font-size:16px;border:1px solid var(--line);border-radius:10px;padding:8px;resize:none;background:var(--bg);color:var(--ink)}.ch-od .od-cam{display:flex;gap:8px;margin:8px 0}.ch-od .od-cam label{flex:1;display:flex;align-items:center;justify-content:center;min-height:52px;border-radius:12px;border:1px solid var(--line);font-weight:700;cursor:pointer;background:var(--panel)}.ch-od .od-cam label.dis{opacity:.5;pointer-events:none}.ch-foot button[disabled]{opacity:.45}.od-voice{display:flex;align-items:center;gap:8px;margin-top:18px;font-size:14px;color:#666}.od-voice select{flex:1;min-height:40px;font:inherit;font-size:15px}.od-list{margin:8px 0}.od-it{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)}.od-it input[type=checkbox]{width:24px;height:24px;flex:none}.od-it .od-t{flex:1;min-width:0;font:inherit;font-size:16px;border:1px solid transparent;border-radius:8px;padding:6px;background:transparent;color:var(--mute)}.od-it.on .od-t{color:var(--ink);border-color:var(--line);background:var(--panel)}.od-q{display:flex;align-items:center;gap:4px;flex:none}.od-q button{min-width:36px;min-height:36px;padding:0;border-radius:999px}.od-q b{min-width:20px;text-align:center}.od-it:not(.on) .od-q{opacity:.4}
.od-w{flex:1;min-width:0;display:flex;flex-direction:column}.od-w .od-t{flex:none;width:100%;box-sizing:border-box}
.od-zh{font-size:13px;line-height:1.3;color:var(--mute);padding:2px 7px 0}.od-it.on .od-zh{color:var(--blue)}.od-zh.tmp{opacity:.55;font-style:italic}.od-staff{background:#fff6e6;color:#2b1d0e;color-scheme:light}.od-hero{display:flex;align-items:center;gap:10px;background:linear-gradient(135deg,#ffb23f,#ff6f4e);color:#fff;border-radius:16px;padding:10px 14px;margin:2px 0 10px;box-shadow:0 4px 14px rgba(255,111,78,.3)}.od-hero p{flex:1;margin:0;font-size:22px;font-weight:800;line-height:1.3}.od-hero p small{display:block;font-size:18px;font-weight:700;opacity:.95}.od-hero svg{flex:none;width:72px;height:72px}.od-staff ul{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:7px}.od-staff li{display:flex;justify-content:space-between;gap:10px;align-items:center;font-size:22px;font-weight:800;line-height:1.3;padding:9px 10px 9px 12px;background:#fff;border-radius:12px;border-left:6px solid var(--k,#ff6f4e);box-shadow:0 2px 8px rgba(120,70,20,.1)}.od-staff li span{min-width:0;overflow-wrap:anywhere}.od-staff li b{flex:none;white-space:nowrap;background:var(--k,#ff6f4e);color:#fff;border-radius:999px;padding:1px 11px;font-size:20px}.od-tot{text-align:right;font-size:16px;font-weight:700;color:#9a6a2f;margin:8px 4px 0}.od-end{margin:12px 0 4px;padding:0;text-align:center;font-size:20px;font-weight:800;color:#c2410c;}.od-staff .ch-note{color:#8a6a45}.od-staff{display:flex;flex-direction:column}.od-staff>*{flex-shrink:0}.od-by{display:flex;align-items:center;justify-content:flex-end;align-self:flex-end;gap:6px;margin:auto 0 4px;padding-top:18px;font-size:13px;font-weight:600;color:#9a6a2f;letter-spacing:.02em}.od-by svg{width:58px;height:43px;flex:none}.od-staff{padding-top:8px}.od-sh{gap:5px;padding:8px}.od-sh .sp{flex:1}.od-sh button{min-width:36px;padding:0 8px;font-size:14px;white-space:nowrap}@media(max-width:385px){.od-sh{gap:4px;padding:8px 6px}.od-sh button{padding:0 6px;font-size:13px}.od-sh .od-vs{font-size:13px;width:62px}}.od-sh .od-hb{border-radius:22px;white-space:nowrap}.od-sh .od-vs{flex:none;width:70px;min-height:40px;font:inherit;font-size:14px;border:1px solid var(--line);border-radius:20px;padding:0 6px;background:var(--panel);color:var(--ink);text-overflow:ellipsis}.ch-ex .it .t{flex:1;min-width:0}.ch-ex .it small{display:block;color:var(--mute);font-size:13px}.ch-ex .it .a{text-align:right}
.ch-ex .dk{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px}
.ch-ex .card{background:var(--panel);border-radius:14px;padding:14px;margin-bottom:12px}
.ch-msg{font-size:14px;color:var(--red);margin:6px 12px}
.ch-note{font-size:14px;color:var(--mute);margin:6px 2px;line-height:1.5}
#chatToast{position:fixed;left:50%;transform:translateX(-50%);top:calc(10px + env(safe-area-inset-top));z-index:1400;width:min(92vw,420px);text-align:left;padding:12px 14px;border-radius:14px;border:1px solid var(--line);background:var(--bg);color:var(--ink);box-shadow:0 6px 24px #0005;display:flex;gap:10px;align-items:flex-start}
#chatToast .t{flex:1;min-width:0}#chatToast small{display:block;color:var(--mute);font-size:12px}#chatToast span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`;
document.head.appendChild(css);

const fab=document.createElement('button');fab.id='chatFab';fab.hidden=true;fab.type='button';
fab.innerHTML='聊天<span class="cbadge" id="chatFabN" hidden></span>';
const panel=document.createElement('div');panel.id='chatPanel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','群組聊天');
const toast=document.createElement('button');toast.id='chatToast';toast.type='button';toast.hidden=true;
document.body.append(fab,panel,toast);

// ---------- 狀態 ----------
let G=null,ME=null,MEMBERS=[],UNREAD={},DELETED=false,since=null,view=null; // view: null=清單, {peer:null|id}
let TH={};           // thread key → {msgs:[], ids:Set, more:bool, loaded:bool, last}
let seen=new Set(),started=Date.now(),timer=null,polling=false,toastT=null,readT=null,sig='';
const tkey=p=>p||'g';
const thr=k=>TH[k]||(TH[k]={msgs:[],ids:new Set(),more:false,loaded:false,last:null});
const nick=id=>{const m=MEMBERS.find(x=>x.id==id);return m?m.nickname:''};
const total=()=>Object.values(UNREAD).reduce((a,b)=>a+b,0);
const unreadOf=p=>UNREAD[p||(G&&G.id)]||0;
const fmt=t=>{const d=new Date(t),n=new Date(),hm=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
 return d.toDateString()==n.toDateString()?hm:(d.getMonth()+1)+'/'+d.getDate()+' '+hm};
const threadOf=m=>m.to?(m.from==ME?m.to:m.from):null;

function reset(){G=curG();ME=null;MEMBERS=[];UNREAD={};DELETED=false;since=null;TH={};seen=new Set();started=Date.now();
 if(!panel.hidden)closePanel();paintFab();if(G)poll()}

function add(k,m){const t=thr(k);if(t.ids.has(m.id)){const i=t.msgs.findIndex(x=>x.id==m.id);if(i>=0)t.msgs[i]=m}else{t.ids.add(m.id);t.msgs.push(m)}
 t.msgs.sort((a,b)=>a.created_at<b.created_at?-1:1);const l=t.msgs[t.msgs.length-1];t.last=l}

// ---------- 畫面 ----------
function paintFab(){
 const show=!!G&&!!ME&&panel.hidden;fab.hidden=!show;
 const n=total(),b=$('chatFabN');b.hidden=!n;b.textContent=n>99?'99+':n;
 fab.setAttribute('aria-label','打開群組聊天'+(n?'，'+n+' 則未讀':''));
 try{if(navigator.setAppBadge){n?navigator.setAppBadge(n):navigator.clearAppBadge()}}catch(e){}
}
const badge=n=>n?'<span class="cbadge">'+(n>99?'99+':n)+'</span>':'';
const preview=k=>{const l=TH[k]&&TH[k].last;if(!l)return '';return esc((l.from==ME?'你：':(k=='g'?l.nickname+'：':''))+(l.deleted?'訊息已收回':l.body))};

function paintList(){
 let h='<div class="ch-head"><b>'+esc(G.name)+' 聊天</b><button type="button" data-c="close" aria-label="關閉聊天">✕</button></div><div class="ch-body">';
 if(DELETED)h+='<p class="ch-msg">這個群組已經刪除，不能再傳訊息。</p>';
 h+='<button type="button" class="ch-row" data-c="open" data-p=""><span class="t"><b>群組聊天（'+MEMBERS.length+' 人）</b><small>'+(preview('g')||'大家都看得到')+'</small></span>'+badge(unreadOf(null))+'</button>';
 h+='<button type="button" class="ch-row" data-c="exp"><span class="t"><b>群組費用</b><small>大家記帳時選了這個群組的花費、誰付的、怎麼結清</small></span></button>';
 h+='<button type="button" class="ch-row" data-c="order"><span class="t"><b>點餐</b><small>拍菜單轉成文字，勾要點的，出一張日文點餐畫面給店員看</small></span></button>';
 h+='<button type="button" class="ch-row" data-c="vis"><span class="t"><b>去過的點</b><small>大家打卡的地方，依日期排，每個點都可以留言</small></span></button>';
 const others=MEMBERS.filter(m=>m.id!=ME);
 h+='<p class="ch-sub">一對一私訊（只有你和對方看得到）</p>';
 if(!others.length)h+='<p class="ch-note">群組裡還沒有其他人。邀請朋友加入後就可以私訊。</p>';
 h+=others.map(m=>'<button type="button" class="ch-row" data-c="open" data-p="'+esc(m.id)+'"><span class="t"><b>'+esc(m.nickname)+'</b><small>'+(preview(m.id)||'私訊')+'</small></span>'+badge(unreadOf(m.id))+'</button>').join('');
 h+='<p class="ch-sub">新訊息通知</p><div id="chPush">'+pushHtml()+'</div>';
 h+='<p class="ch-note">訊息保留 90 天。點自己的訊息可以收回。</p></div>';
 panel.innerHTML=h;
}
function paintThread(keepScroll){
 const p=view.peer,k=tkey(p),t=thr(k),body=panel.querySelector('.ch-msgs');
 if(!body){
  const title=p?esc(nick(p)||'已離開的成員')+'（私訊）':esc(G.name)+'（群組）';
  panel.innerHTML='<div class="ch-head"><button type="button" data-c="back" aria-label="回聊天清單">‹ 返回</button><b>'+title+'</b>'+(p?'':'<button type="button" class="ch-exp" data-c="exp">費用</button><button type="button" class="ch-exp" data-c="vis">打卡</button><button type="button" class="ch-exp" data-c="order">點餐</button>')+'<button type="button" data-c="close" aria-label="關閉聊天">✕</button></div>'+
  '<div class="ch-body" id="chBody"><div id="chMore"></div><div class="ch-msgs"></div></div><p class="ch-msg" id="chErr" role="status"></p>'+
  '<div class="ch-foot">'+(CAN_REC&&!DELETED&&!(p&&!nick(p))?'<button type="button" class="ch-mic" id="chMic" aria-label="按住錄語音，放開送出">🎤</button>':'')+'<textarea id="chIn" rows="1" maxlength="1000" placeholder="'+(DELETED?'群組已刪除':'輸入訊息')+'" aria-label="輸入訊息"'+(DELETED||(p&&!nick(p))?' disabled':'')+'></textarea><button type="button" class="pri" data-c="send"'+(DELETED?' disabled':'')+'>傳送</button></div>';
  setTimeout(()=>{const i=$('chIn');if(i&&!MOBILE)i.focus()},50);
 }
 const sc=$('chBody'),atBottom=sc.scrollHeight-sc.scrollTop-sc.clientHeight<80,oldH=sc.scrollHeight;
 $('chMore').innerHTML=t.more?'<div style="text-align:center;margin-bottom:8px"><button type="button" data-c="more">載入更早的訊息</button></div>':'';
 const list=panel.querySelector('.ch-msgs');
 if(!t.loaded)list.innerHTML='<p class="ch-note">讀取中…</p>';
 else if(!t.msgs.length)list.innerHTML='<p class="ch-note">'+(p?'還沒有私訊。只有你和 '+esc(nick(p))+' 看得到。':'還沒有訊息。群組裡每個人都看得到。')+'</p>';
 else list.innerHTML=t.msgs.map(m=>{const me=m.from==ME;
  return '<div class="ch-m'+(me?' ch-mine':'')+(m.deleted?' gone':'')+(m.pending?' pending':'')+'">'+(!me&&!p?'<div class="who">'+esc(m.nickname)+'</div>':'')+
  '<div class="bub"'+(me&&!m.deleted&&!m.pending?' data-c="del" data-id="'+esc(m.id)+'" role="button" tabindex="0" aria-label="收回這則訊息"':'')+'>'+(m.deleted?'訊息已收回':m.kind=='voice'?voiceBtn(m):esc(m.body))+'</div>'+
  '<div class="tm">'+(m.pending?'傳送中…':fmt(m.created_at))+'</div></div>'}).join('');
 prefetchVoices(t.msgs);
 if(keepScroll==='top')sc.scrollTop=sc.scrollHeight-oldH;
 else if(keepScroll!=='stay'||atBottom)sc.scrollTop=sc.scrollHeight;
}
function paint(keep){if(panel.hidden||(view&&(view.exp||view.vis||view.order)))return;if(view)paintThread(keep);else paintList()}

const MOBILE=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
function fitViewport(){if(panel.hidden||!window.visualViewport||window.innerWidth>=700)return;const v=visualViewport;panel.style.height=v.height+'px';panel.style.top=v.offsetTop+'px'}
window.visualViewport&&visualViewport.addEventListener('resize',fitViewport);
window.visualViewport&&visualViewport.addEventListener('scroll',fitViewport);

function openPanel(peer){
 if(!G||!ME)return;
 panel.hidden=false;fab.hidden=true;toast.hidden=true;document.documentElement.style.overflow='hidden';fitViewport();
 if(peer===undefined){view=null;paintList();return}
 openThread(peer);
}
function closePanel(){sayStop();view=null;panel.hidden=true;panel.innerHTML='';document.documentElement.style.overflow='';paintFab();schedule()}
async function openThread(peer){
 view={peer:peer||null};panel.innerHTML='';paintThread();
 const k=tkey(peer),t=thr(k);
 if(!t.loaded){try{const d=await rpc('jfw_chat_history',{p_group_id:G.id,p_member_token:G.token,p_peer:peer||null,p_before:null});
  d.messages.forEach(m=>add(k,m));t.more=d.more;t.loaded=true}catch(e){err(errMsg(e))}
  if(view&&view.peer==(peer||null))paintThread()}
 markRead();schedule();
}
function err(t,soft){const e=$('chErr');if(e){e.textContent=t||'';e.style.color=soft?'var(--mute)':''}}
const hint=t=>err(t,1);
function markRead(){clearTimeout(readT);readT=setTimeout(async()=>{
 if(!view||view.exp||document.visibilityState!='visible'||!G)return;
 const p=view.peer,th=p||G.id;if(!UNREAD[th])return;
 try{UNREAD=await rpc('jfw_chat_read',{p_group_id:G.id,p_member_token:G.token,p_peer:p})||{};paintFab()}catch(e){}
},400)}

function showToast(m){
 const p=threadOf(m),title=p?m.nickname+'（私訊）':G.name;
 toast.innerHTML='<span class="t"><small>'+esc(title)+'</small><span><b>'+esc(m.nickname)+'</b>：'+esc(m.body)+'</span></span><span class="cbadge" aria-hidden="true">新</span>';
 toast.dataset.p=p||'';toast.hidden=false;toast.setAttribute('aria-label','新訊息：'+m.nickname+'：'+m.body+'。點一下打開');
 clearTimeout(toastT);toastT=setTimeout(()=>{toast.hidden=true},6000);
 try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}
}
toast.addEventListener('click',()=>{toast.hidden=true;openPanel(toast.dataset.p||null)});

// ---------- 輪詢 ----------
function schedule(ms){clearTimeout(timer);if(!G||document.visibilityState!='visible')return;timer=setTimeout(poll,ms!=null?ms:(view?3000:8000))}
async function poll(){
 if(!G||polling)return;polling=true;const g=G;
 try{
  const s=since?new Date(new Date(since).getTime()-5000).toISOString():null;
  const d=await rpc('jfw_chat_poll',{p_group_id:g.id,p_member_token:g.token,p_since:s});
  if(G!==g)return;
  const nsig=JSON.stringify([d.unread,(d.members||[]).map(m=>m.id+m.nickname),d.deleted]),changed=nsig!==sig||(d.messages||[]).some(m=>!seen.has(m.id)||m.deleted);sig=nsig;
  const first=!ME;ME=d.me;MEMBERS=d.members||[];UNREAD=d.unread||{};DELETED=!!d.deleted;since=d.now;
  let fresh=null;
  (d.messages||[]).forEach(m=>{const k=tkey(threadOf(m)),t=thr(k);
   if(t.loaded||!t.ids.has(m.id))add(k,m);
   if(!seen.has(m.id)){seen.add(m.id);
    if(m.from!=ME&&!m.deleted&&new Date(m.created_at).getTime()>started-60000){
     const open=view&&!view.exp&&tkey(view.peer)==k&&!panel.hidden;
     if(!open)fresh=m}}});
  if(first&&!view)paintFab();
  if(fresh&&document.visibilityState=='visible')showToast(fresh);
  if(view&&(d.messages||[]).length)markRead();
  paintFab();if(changed)paint('stay');
  if(first)pushSync();
 }catch(e){if(e.message=='not_member'){G=null;fab.hidden=true;if(!panel.hidden)closePanel()}}
 finally{polling=false;if(G===g)schedule()}
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible'){schedule(0);if(view)markRead()}else clearTimeout(timer)});
window.addEventListener('jfw-group',()=>{const g=curG();if((g&&g.id)!==(G&&G.id)||(g&&G&&g.token!==G.token))reset()});

// ---------- 動作 ----------
async function sendMsg(){
 const i=$('chIn');if(!i||!view||view.exp)return;const text=i.value.trim();if(!text)return;
 if(text.length>1000){err(ERR.bad_body);return}
 const p=view.peer,k=tkey(p),tmp={id:'tmp'+Date.now(),from:ME,nickname:G.nick||'',to:p,body:text,created_at:new Date().toISOString(),pending:1};
 add(k,tmp);i.value='';autoGrow(i);err('');paintThread();
 try{const m=await rpc('jfw_chat_send',{p_group_id:G.id,p_member_token:G.token,p_to:p,p_body:text});
  const t=thr(k);t.msgs=t.msgs.filter(x=>x.id!=tmp.id);t.ids.delete(tmp.id);seen.add(m.id);add(k,m)}
 catch(e){const t=thr(k);t.msgs=t.msgs.filter(x=>x.id!=tmp.id);t.ids.delete(tmp.id);if(!i.value)i.value=text;err(errMsg(e))}
 if(view&&tkey(view.peer)==k)paintThread();schedule(1500);
}
function autoGrow(i){i.style.height='auto';i.style.height=Math.min(i.scrollHeight,120)+'px'}
panel.addEventListener('input',e=>{if(e.target.id=='chIn')autoGrow(e.target)});
panel.addEventListener('keydown',e=>{if(e.target.id=='chIn'&&e.key=='Enter'&&!e.shiftKey&&!e.isComposing&&!MOBILE){e.preventDefault();sendMsg()}});
panel.addEventListener('click',async e=>{
 const b=e.target.closest('[data-c]');if(!b)return;const c=b.dataset.c;
 if(c=='close')closePanel();
 else if(c=='back'){if(view&&view.order&&view.staff){sayStop();view.staff=false;paintOrder();return}if(view&&(view.exp||view.vis||view.order)&&view.from){openThread(null);return}view=null;paintList();schedule()}
 else if(c=='exp')openExp();
 else if(c=='vis')openVis();
 else if(c=='order')openOrder();
 else if(c.slice(0,2)=='o:')orderAct(c.slice(2),b);
 else if(c=='vnote')sendVisNote(b);
 else if(c=='vdel')delVisNote(b);
 else if(c=='expedit'){
  const er=$('chErr');if(er)er.textContent='';
  if(b.dataset.own!='1'){if(er)er.textContent='這筆是 '+b.dataset.who+' 記的，只有記的人能修改或刪除。';return}
  const B=window.JFW_BUDGET;if(!B||!B.open)return;
  let id=b.dataset.cid;if(!(B.data.items||[]).some(y=>y.id==id)){const x=EXD&&EXD.items.find(y=>y.id==b.dataset.id);id=B.adopt?B.adopt(x,G.id):null}
  if(!id){if(er)er.textContent='這筆沒辦法在這支手機修改。';return}
  const gid=G.id;B.open(id);
  if(B.dialog)B.dialog.addEventListener('close',()=>{setTimeout(async()=>{if(view&&view.exp&&G&&G.id==gid){try{const d=await rpc('jfw_exp_list',{p_group_id:G.id,p_member_token:G.token});if(view&&view.exp)paintExp(d)}catch(x){}}},1500)},{once:true});
 }
 else if(c=='expadd'){const gid=G.id;closePanel();if(window.JFW_BUDGET&&window.JFW_BUDGET.open)window.JFW_BUDGET.open(null,{g:gid});else{const s=document.getElementById('budget');s&&s.scrollIntoView({behavior:'smooth'})}}
 else if(c=='play')playVoice(b);
 else if(c=='open')openThread(b.dataset.p||null);
 else if(c=='send')sendMsg();
 else if(c=='more'){const k=tkey(view.peer),t=thr(k),old=t.msgs.find(m=>!m.pending);if(!old)return;b.disabled=true;
  try{const d=await rpc('jfw_chat_history',{p_group_id:G.id,p_member_token:G.token,p_peer:view.peer,p_before:old.created_at});d.messages.forEach(m=>add(k,m));t.more=d.more}catch(x){err(errMsg(x))}
  paintThread('top')}
 else if(c=='del'){if(!confirm('收回這則訊息？大家都會看到「訊息已收回」。'))return;
  try{await rpc('jfw_chat_delete',{p_group_id:G.id,p_member_token:G.token,p_message_id:b.dataset.id});const k=tkey(view.peer),m=thr(k).msgs.find(x=>x.id==b.dataset.id);if(m){m.deleted=true;m.body=''}paintThread('stay')}catch(x){err(errMsg(x))}}
 else if(c=='push')pushOn(b);
 else if(c=='pushoff')pushOff(b);
});
fab.addEventListener('click',()=>openPanel());
// 給左上角選單用：打開聊天或其中一頁（vis 去過的點、order 點餐、exp 群組費用）
window.JFW_CHAT={get ready(){return !!G&&!!ME},open(v){if(!G||!ME)return false;openPanel();if(v=='vis')openVis();else if(v=='order')openOrder();else if(v=='exp')openExp();else if(v=='group')openThread(null);return true}};

// ---------- 語音訊息 ----------
const CAN_REC=!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
const REC_TYPES=['audio/mp4;codecs=mp4a.40.2','audio/mp4','audio/aac','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'];
const SILENT='data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YaAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const durTxt=ms=>{const s=Math.max(1,Math.round((ms||0)/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const VC={};let player=null,playing=null,R0=null;
function voiceBtn(m){
 if(m.pending)return '🎤 語音 '+durTxt(m.dur);
 const on=playing==m.id,ld=VC[m.id]&&VC[m.id].p&&on;
 return '<button type="button" class="vplay" data-c="play" data-id="'+esc(m.id)+'" aria-label="'+(on?'暫停語音':'播放語音 '+durTxt(m.dur))+'">'+(ld?'… 讀取中':on?'❚❚ 暫停':'▶ 語音 '+durTxt(m.dur))+'</button>';
}
function getVoice(id){
 const c=VC[id];if(c&&c.url)return Promise.resolve(c.url);if(c&&c.p)return c.p;
 const g=G,p=rpc('jfw_chat_voice',{p_group_id:g.id,p_member_token:g.token,p_message_id:id}).then(d=>{
  const bin=atob(String(d.data).replace(/\s+/g,'')),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
  const url=URL.createObjectURL(new Blob([u8],{type:d.mime||'audio/mp4'}));VC[id]={url};return url}).catch(e=>{delete VC[id];throw e});
 VC[id]={p};return p;
}
function prefetchVoices(msgs){msgs.filter(m=>m.kind=='voice'&&!m.deleted&&!m.pending&&!VC[m.id]).slice(-6).forEach(m=>getVoice(m.id).catch(()=>{}))}
function repaintVoice(){if(view&&!view.exp&&!panel.hidden)paintThread('stay')}
const BADFMT='這支手機播不了這則語音（格式不支援或檔案壞了）。';
function playFail(e){if(!playing)return;playing=null;repaintVoice();err(e&&e.name=='NotAllowedError'?'播放被手機擋下來了，再按一次▶試試。':BADFMT)}
function playVoice(b){
 const id=b.dataset.id;
 if(!player){player=new Audio();player.preload='auto';
  player.addEventListener('ended',()=>{playing=null;repaintVoice()});
  player.addEventListener('error',()=>{if(playing&&player.src!==SILENT){playing=null;repaintVoice();err(BADFMT)}});}
 if(playing==id){player.pause();playing=null;repaintVoice();return}
 err('');playing=id;
 const c=VC[id];
 if(c&&c.url){player.src=c.url;player.play().catch(playFail);repaintVoice();return}
 // iPhone 要在按下去的當下先播一次，之後讀到檔案才能自動播放
 try{player.src=SILENT;player.play().catch(()=>{})}catch(x){}
 getVoice(id).then(url=>{repaintVoice();if(playing!==id)return;player.src=url;return player.play().catch(playFail)}).catch(e=>{if(playing==id){playing=null;err(e&&e.message=='no_message'?'這則語音已經收回了。':'語音讀不到，可能是網路不穩，再按一次試試。')}repaintVoice()});
 repaintVoice();
}
function showRec(st){
 const f=panel.querySelector('.ch-foot'),i=$('chIn'),mic=$('chMic');if(!f||!i)return;
 let r=$('chRec');if(!r){r=document.createElement('div');r.id='chRec';r.setAttribute('role','status');f.insertBefore(r,i)}
 i.hidden=true;mic&&mic.classList.add('on');
 r.className=st.away?'away':'';
 r.textContent=st.t0?(st.away?'放開就取消':'● '+durTxt(Date.now()-st.t0)+'　放開送出，手指滑開取消'):'準備麥克風…';
}
function hideRec(){const r=$('chRec');r&&r.remove();const i=$('chIn');i&&(i.hidden=false);const m=$('chMic');m&&m.classList.remove('on')}
async function recStart(ev){
 if(R0||!view||view.exp)return;
 const st={down:true,away:false,cancel:false,t0:0,chunks:[],mr:null,stream:null,timer:null,peer:view.peer,x:ev.clientX,y:ev.clientY};
 R0=st;err('');showRec(st);
 const t=Date.now();let stream;
 try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}
 catch(e){R0=null;hideRec();err(e&&(e.name=='NotAllowedError'||e.name=='SecurityError')?'麥克風被拒絕了。'+(IOS?'到 iPhone「設定」→ Safari →「麥克風」改成允許，':'點網址列左邊的圖示把麥克風改成允許，')+'再按住🎤試一次。':'這支手機沒辦法錄音。');return}
 if(!st.down||Date.now()-t>900){stream.getTracks().forEach(x=>x.stop());R0=null;hideRec();hint(st.down?'麥克風可以用了，請再按住🎤說話。':'麥克風可以用了，請按住🎤說話，講完再放開。');return}
 const type=window.MediaRecorder.isTypeSupported?REC_TYPES.find(x=>MediaRecorder.isTypeSupported(x)):null;
 let mr;
 try{mr=new MediaRecorder(stream,type?{mimeType:type,audioBitsPerSecond:32000}:{audioBitsPerSecond:32000})}
 catch(e){try{mr=new MediaRecorder(stream)}catch(e2){stream.getTracks().forEach(x=>x.stop());R0=null;hideRec();err('這支手機沒辦法錄音。');return}}
 st.mr=mr;st.stream=stream;st.type=type;
 mr.ondataavailable=e=>{if(e.data&&e.data.size)st.chunks.push(e.data)};
 mr.onstop=()=>recDone(st);
 try{mr.start(250)}catch(e){stream.getTracks().forEach(x=>x.stop());R0=null;hideRec();err('這支手機沒辦法錄音。');return}
 st.t0=Date.now();showRec(st);
 st.timer=setInterval(()=>{showRec(st);if(Date.now()-st.t0>=60000){hint('最長 60 秒，已自動送出。');recStop(false)}},250);
}
function recStop(cancel){
 const st=R0;if(!st)return;st.down=false;if(cancel)st.cancel=true;
 if(!st.mr)return;
 clearInterval(st.timer);st.dur=Date.now()-st.t0;
 try{if(st.mr.state!='inactive')st.mr.stop();else recDone(st)}catch(e){recDone(st)}
}
function recDone(st){
 if(st.done)return;st.done=true;clearInterval(st.timer);
 st.stream&&st.stream.getTracks().forEach(x=>x.stop());
 if(R0===st)R0=null;hideRec();
 const dur=Math.min(st.dur||Date.now()-st.t0,60000);
 if(st.cancel){hint('已取消，沒有送出。');return}
 if(dur<700||!st.chunks.length){hint('按住🎤久一點再放開，才錄得到。');return}
 let mime=String((st.mr&&st.mr.mimeType)||st.type||st.chunks[0].type||'audio/mp4').toLowerCase().replace(/\s+/g,'');
 if(!/^audio\/(mp4|webm|ogg|mpeg|aac|x-m4a)(;[a-z0-9=.,"-]*)?$/.test(mime)||mime.length>60)mime=/webm/.test(mime)?'audio/webm':'audio/mp4';
 const blob=new Blob(st.chunks,{type:mime});
 if(blob.size>1500000){err('語音太大了，請講短一點再試。');return}
 sendVoice(st.peer,blob,mime,dur);
}
async function sendVoice(peer,blob,mime,dur){
 const g=G,k=tkey(peer),tmp={id:'tmp'+Date.now(),from:ME,nickname:g.nick||'',to:peer,body:'',kind:'voice',dur,created_at:new Date().toISOString(),pending:1};
 add(k,tmp);if(view&&!view.exp&&tkey(view.peer)==k)paintThread();
 const drop=()=>{const t=thr(k);t.msgs=t.msgs.filter(x=>x.id!=tmp.id);t.ids.delete(tmp.id)};
 try{
  const b64=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=no;r.readAsDataURL(blob)});
  const m=await rpc('jfw_chat_send_voice',{p_group_id:g.id,p_member_token:g.token,p_to:peer,p_mime:mime,p_data:b64,p_dur_ms:Math.round(dur)});
  drop();seen.add(m.id);VC[m.id]={url:URL.createObjectURL(blob)};add(k,m);
 }catch(e){drop();err(e&&e.message=='bad_voice'?'這段語音的格式傳不上去，請再錄一次。':errMsg(e))}
 if(view&&!view.exp&&tkey(view.peer)==k)paintThread();schedule(1500);
}
panel.addEventListener('pointerdown',e=>{const b=e.target.closest('#chMic');if(!b||e.button>0)return;e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(x){}recStart(e)});
panel.addEventListener('pointermove',e=>{if(!R0)return;const away=Math.hypot(e.clientX-R0.x,e.clientY-R0.y)>80;if(away!==R0.away){R0.away=away;showRec(R0)}});
panel.addEventListener('pointerup',()=>{if(R0)recStop(R0.away)});
panel.addEventListener('pointercancel',()=>{if(R0)recStop(true)});
panel.addEventListener('contextmenu',e=>{if(e.target.closest('#chMic'))e.preventDefault()});
// 鍵盤：按一下開始、再按一下送出
panel.addEventListener('click',e=>{const b=e.target.closest('#chMic');if(!b||e.detail!==0)return;if(R0){R0.down=false;recStop(false)}else recStart({clientX:0,clientY:0}).then(()=>{if(R0)R0.down=true})});

// ---------- 群組費用 ----------
const ECAT={food:['餐食','#f08300'],trans:['交通','#0a5cff'],shop:['購物','#e6261f'],fun:['娛樂','#7a3cff'],ticket:['門票','#00a05a'],topup:['儲值','#5b6470']};
const EPAY={card:'信用卡',cash:'現金'};
const ECUR={JPY:'¥',TWD:'NT$',USD:'US$',KRW:'₩',HKD:'HK$',CNY:'CN¥',EUR:'€',THB:'฿',SGD:'S$'};
const ntd=n=>'NT$ '+Math.round(n).toLocaleString('en-US');
const emoney=(c,a)=>(ECUR[c]||c+' ')+(+a).toLocaleString('en-US',{maximumFractionDigits:2});
const WK='日一二三四五六';
const edays=s=>{const [y,m,d]=s.split('-').map(Number),dt=new Date(y,m-1,d);return m+'/'+d+'（'+WK[dt.getDay()]+'）'};
async function openExp(){
 const from=view&&!view.exp&&view.peer===null?'thread':null;
 view={exp:true,from};
 panel.innerHTML='<div class="ch-head"><button type="button" data-c="back" aria-label="返回">‹ 返回</button><b>'+esc(G.name)+' 費用</b><button type="button" data-c="close" aria-label="關閉聊天">✕</button></div><div class="ch-body ch-ex" id="chEx"><p class="ch-note">讀取中…</p></div><p class="ch-msg" id="chErr" role="status"></p>';
 try{const d=await rpc('jfw_exp_list',{p_group_id:G.id,p_member_token:G.token});if(view&&view.exp)paintExp(d)}
 catch(e){const b=$('chEx');if(b)b.innerHTML='<p class="ch-msg">'+esc(errMsg(e))+'</p>'}
}
let EXD=null;
function paintExp(d){
 EXD=d;const b=$('chEx');if(!b)return;
 const items=d.items||[],mem=d.members||[],n=Math.max(1,mem.length);
 const addBtn='<div class="acts" style="margin-top:12px"><button type="button" class="pri" data-c="expadd">＋ 記一筆到這個群組</button></div>';
 if(!items.length){b.innerHTML='<p class="ch-note">還沒有人把花費記到這個群組。在「旅費記帳」記一筆時，「群組」選「'+esc(G.name)+'」，就會出現在這裡，群組每個人都看得到。</p>'+addBtn;return}
const tot=items.reduce((s,x)=>s+(+x.twd),0);
 // 誰付的：舊資料沒記付款人的，算記的人付的
 const pid=x=>x.payer!==undefined?x.payer:x.member,pnm=x=>x.payer_name||x.nickname,ids=new Set(mem.map(m=>m.id));
 const paid={};items.forEach(x=>{const id=pid(x),k=id&&ids.has(id)?id:('left:'+pnm(x));paid[k]=paid[k]||{name:pnm(x),left:!ids.has(id),v:0};paid[k].v+=(+x.twd)});
 mem.forEach(m=>{if(!paid[m.id])paid[m.id]={name:m.nickname,left:false,v:0};paid[m.id].name=m.nickname;paid[m.id].me=m.id==d.me});
 // 每筆的應分：勾了成員就那幾個人平分；沒勾（全員均分、舊資料）就群組現在全部成員平分。
 // 勾到的人後來離開了，那份還是算他的（記在「已離開」那列）。多付的收錢、少付的付錢，配對出最少幾筆轉帳
 Object.values(paid).forEach(p=>p.owe=0);
 const shr=x=>Array.isArray(x.share)&&x.share.length?x.share.map((id,i)=>({id,name:(x.share_names||[])[i]||'已離開的成員'})):null;
 items.forEach(x=>{const sh=shr(x),v=+x.twd;
  if(!sh){mem.forEach(m=>paid[m.id].owe+=v/n);return}
  sh.forEach(o=>{const k=ids.has(o.id)?o.id:('left:'+o.name);paid[k]=paid[k]||{name:o.name,left:!ids.has(o.id),v:0,owe:0};paid[k].owe+=v/sh.length})});
 Object.values(paid).forEach(p=>p.bal=p.v-p.owe);
 const cr=Object.values(paid).filter(p=>p.bal>=1).map(p=>({p,v:p.bal})).sort((a,b2)=>b2.v-a.v),db=Object.values(paid).filter(p=>p.bal<=-1).map(p=>({p,v:-p.bal})).sort((a,b2)=>b2.v-a.v),tr=[];
 for(let i=0,j=0;i<db.length&&j<cr.length;){const v=Math.min(db[i].v,cr[j].v);if(v>=1)tr.push([db[i].p,cr[j].p,v]);db[i].v-=v;cr[j].v-=v;if(db[i].v<1)i++;if(cr[j].v<1)j++}
 const bc={};items.forEach(x=>bc[x.cat]=(bc[x.cat]||0)+(+x.twd));
 let h='<div class="card"><div class="ch-note" style="margin:0">'+items.length+' 筆，群組 '+n+' 人</div><div class="big">'+ntd(tot)+'</div>'+(paid[d.me]?'<div style="font-size:18px;font-weight:800;margin-top:4px">你應分 '+ntd(paid[d.me].owe)+'</div>':'')+'</div>';
 h+='<div class="card"><b>誰付了多少</b><table><tr><th>成員</th><th>付了</th><th>應分</th><th>差額</th></tr>'+Object.values(paid).map(p=>{
  const diff=p.bal,dt=p.left&&Math.abs(diff)<1?'<span style="color:var(--mute)">已離開</span>':Math.abs(diff)<1?'剛好':diff>0?'<span style="color:var(--green)">多付 '+ntd(diff)+'</span>':'<span style="color:var(--red)">少付 '+ntd(-diff)+'</span>';
  return '<tr><td>'+esc(p.name)+(p.me?'（你）':p.left?'（已離開）':'')+'</td><td>'+ntd(p.v)+'</td><td>'+ntd(p.owe)+'</td><td>'+dt+'</td></tr>'}).join('')+'</table></div>';
 const who=p=>esc(p.name)+(p.me?'（你）':'');
 h+='<div class="card"><b>怎麼結清</b>'+(tr.length?tr.map(t=>'<div class="it"><span class="t"><b>'+who(t[0])+' 給 '+who(t[1])+'</b></span><span class="a"><b>'+ntd(t[2])+'</b></span></div>').join(''):'<p class="ch-note" style="margin:6px 0 0">大家付的跟應分的差不多，不用轉帳。</p>')+'</div>';
 h+='<div class="card"><b>依項目</b><table><tr><th>項目</th><th>合計</th></tr>'+Object.keys(bc).sort((a,b2)=>bc[b2]-bc[a]).map(k=>{const c=ECAT[k]||[k,'#888'];return '<tr><td><i class="dk" style="background:'+c[1]+'"></i>'+c[0]+'</td><td>'+ntd(bc[k])+'</td></tr>'}).join('')+'</table></div>';
 const days={};items.forEach(x=>(days[x.date]=days[x.date]||[]).push(x));
 h+=Object.keys(days).sort().reverse().map(k=>{const l=days[k];return '<div class="day"><span>'+edays(k)+'</span><span>'+ntd(l.reduce((s,x)=>s+(+x.twd),0))+'</span></div>'+l.map(x=>{const c=ECAT[x.cat]||[x.cat,'#888'];
  const own=x.member==d.me&&x.client_id;
  return '<div class="it ex-it" role="button" tabindex="0" data-c="expedit" data-own="'+(own?1:0)+'" data-cid="'+esc(x.client_id||'')+'" data-id="'+esc(x.id)+'" data-who="'+esc(x.nickname)+'"><span class="t"><b>'+esc(x.note||c[0])+'</b><small>'+esc(pnm(x))+(pid(x)==d.me?'（你）':'')+' 付'+(pid(x)!=x.member?'（'+esc(x.nickname)+(x.member==d.me?'（你）':'')+' 記）':'')+' · '+(shr(x)?esc(shr(x).map(o=>o.name).join('、'))+' 分':'全員分')+' · '+c[0]+' · '+(EPAY[x.pay]||'')+'</small></span><span class="a"><b>'+emoney(x.cur,x.amt)+'</b>'+(x.cur!='TWD'?'<small>≈ '+ntd(x.twd)+'</small>':'')+'</span></div>'}).join('')}).join('');
 h+='<p class="ch-note">每筆由記帳時勾的人平分；選「全員均分」或以前記的，就由群組現在的 '+n+' 人平分。再照每筆「誰付的」算多付少付，外幣用記帳當時的匯率換成台幣，四捨五入到元。點自己記的那筆可以修改或刪除；別人記的只有記的人能改。</p>'+addBtn;
 b.innerHTML=h;
}

// ---------- 去過的點（打卡）和留言 ----------
const VERR={bad_body:'留言要 1 到 500 個字。',no_checkin:'這個點的打卡已經取消了。',no_note:'這則留言已經刪掉了。',too_fast:'留太快了，等一下再試。'};
const vErr=e=>VERR[e&&e.message]||errMsg(e);
let VD=null;
async function openVis(){
 const from=view&&!view.exp&&!view.vis&&view.peer===null?'thread':null;
 view={vis:true,from};
 panel.innerHTML='<div class="ch-head"><button type="button" data-c="back" aria-label="返回">‹ 返回</button><b>'+esc(G.name)+' 去過的點</b><button type="button" data-c="close" aria-label="關閉聊天">✕</button></div><div class="ch-body ch-ex" id="chVis"><p class="ch-note">讀取中…</p></div><p class="ch-msg" id="chErr" role="status"></p>';
 await loadVisView();
}
async function loadVisView(keep){
 try{VD=await rpc('jfw_visits',{p_group_id:G.id,p_member_token:G.token});if(view&&view.vis)paintVis(keep)}
 catch(e){const b=$('chVis');if(b)b.innerHTML='<p class="ch-msg">'+esc(vErr(e))+'</p>'}
}
const hm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
function paintVis(keep){
 const b=$('chVis');if(!b||!VD)return;
 const st=b.scrollTop,drafts={};b.querySelectorAll('textarea[data-k]').forEach(t=>{if(t.value)drafts[t.dataset.k]=t.value});
 const cs=VD.checkins||[],ns=VD.notes||[];
 if(!cs.length){b.innerHTML='<p class="ch-note">還沒有人打卡。到了行程裡的點，在「我的行程」或群組清單按「📍 打卡」，就會出現在這裡，大家都看得到，也可以在每個點留言。</p>';return}
 const days={};cs.forEach(c=>{const d=days[c.date]=days[c.date]||{};const p=d[c.key]=d[c.key]||{key:c.key,name:c.name,city:c.city,place_id:c.place_id,lat:c.lat,lng:c.lng,who:[],first:c.at};p.who.push(c)});
 let h='';
 Object.keys(days).sort().reverse().forEach(k=>{
  const pl=Object.values(days[k]).sort((a,b2)=>a.first<b2.first?-1:1);
  h+='<div class="day"><span>'+edays(k)+'</span><span>'+pl.length+' 個點</span></div>';
  pl.forEach(p=>{
   const P=J.P[p.place_id],gm=P&&J.gmPlace?J.gmPlace(P):(p.lat!=null?'https://www.google.com/maps/search/?api=1&query='+p.lat+','+p.lng:'');
   const nl=ns.filter(n=>n.key==p.key&&n.date==k),dk=k+'|'+p.key;
   h+='<div class="vis"><b>📍 '+esc(p.name)+'</b><small>'+p.who.slice().sort((x,y)=>x.at<y.at?-1:1).map(c=>'🕒 '+hm(c.at)+' '+esc(c.nickname)+(c.member==VD.me?'（你）':'')).join('、')+' 打卡'+(gm?' · <a href="'+gm+'" target="_blank" rel="noopener">Google 地圖</a>':'')+'</small>'+
   nl.map(n=>'<div class="vn"><span class="t"><b>'+esc(n.nickname)+(n.member==VD.me?'（你）':'')+'</b> '+esc(n.body)+'<small>'+hm(n.at)+'</small></span>'+(n.member==VD.me?'<button type="button" data-c="vdel" data-id="'+esc(n.id)+'" aria-label="刪除這則留言">×</button>':'')+'</div>').join('')+
   '<div class="vin"><textarea rows="1" maxlength="500" placeholder="留下想法…" aria-label="在 '+esc(p.name)+' 留言" data-k="'+esc(dk)+'">'+esc(drafts[dk]||'')+'</textarea><button type="button" data-c="vnote" data-k="'+esc(p.key)+'" data-d="'+esc(k)+'">留言</button></div></div>';
  });
 });
 h+='<p class="ch-note">打卡和留言群組每個人都看得到。只能取消自己的打卡（在行程裡再按一次「✓ 已打卡」）、刪自己的留言。</p>';
 b.innerHTML=h;if(keep)b.scrollTop=st;
}
async function sendVisNote(btn){
 const box=btn.parentNode.querySelector('textarea'),t=(box.value||'').trim();if(!t){box.focus();return}
 btn.disabled=true;err('');
 try{await rpc('jfw_visit_note',{p_group_id:G.id,p_member_token:G.token,p_place_key:btn.dataset.k,p_date:btn.dataset.d,p_body:t});box.value='';await loadVisView(1)}
 catch(e){err(vErr(e))}finally{if(document.body.contains(btn))btn.disabled=false}
}
async function delVisNote(btn){
 if(!confirm('刪除這則留言？'))return;btn.disabled=true;
 try{await rpc('jfw_visit_note_delete',{p_group_id:G.id,p_member_token:G.token,p_note_id:btn.dataset.id});await loadVisView(1)}catch(e){err(vErr(e));btn.disabled=false}
}

// ---------- 點餐：拍菜單轉文字，勾選後出日文點餐畫面 ----------
const OCR_FN=URL_+'/functions/v1/jfw-ocr';
const OERR={not_member:'你已經不在這個群組裡。',group_deleted:'這個群組已經刪除。',group_readonly:'旅程已經結束，群組只能看、不能改。',group_expired:'旅程結束超過 5 天，群組資料已經刪除。',too_fast:'拍太快了，等一下再試。',
 group_not_allowed:'這個群組不能用拍照轉文字，可以直接手打要點的餐。',ocr_group_limit:'這個群組今天已經轉了 30 張，明天再試，或直接手打要點的餐。',ocr_month_limit:'這個月的免費轉文字次數用完了，可以先手打要點的餐。',
 bad_image:'照片讀不出來，換一張試試。',ocr_failed:'轉文字失敗，換一張清楚一點的照片再試。',no_key:'轉文字的服務還沒設定好。'};
const TRERR={tr_not_enabled:'中文翻譯還沒開好，這次只有日文。',tr_group_limit:'這個群組今天的翻譯字數用完了，這次只有日文。',tr_month_limit:'這個月的免費翻譯字數用完了，這次只有日文。',group_not_allowed:'這個群組不能用翻譯，這次只有日文。'};
// 菜名去掉 OCR 帶進來的雜訊：圈圈數字、@◎★※ 之類的符號、價格、（税込…円）、開頭的 1. 或 No.3。
// 〆（〆サバ）是菜名的一部分，不拿掉。整行只剩價格或符號就回空字串（不加進清單）。
function dishClean(t){
 let s=String(t||'');
 s=s.replace(/[（(\[［【]\s*(税込|税抜|税別|込|tax)[^）)\]］】]*[）)\]］】]/gi,' ');
 s=s.replace(/[¥￥]\s*\d[\d,，.]*|\d[\d,，.]*\s*(円|えん|yen)(\s*[~〜～]|\s*[（(]?\s*(税込|税抜|税別)\s*[）)]?)?/gi,' ');
 s=s.replace(/[\u2460-\u24ff\u2776-\u2793\u3251-\u325f\u32b1-\u32bf@＠◎○●◯◉◆◇■□▲△▼▽★☆※♪♫♬✿❀✓✔→⇒▶►＊*#＃|｜]/g,' ');
 s=s.replace(/^\s*(No\.?\s*\d+|\d{1,2}[.．、)）])\s*/i,'');
 s=s.replace(/^[\s・･•·\-－_~〜～:：]+|[\s・･•·\-－_~〜～:：/]+$/g,'').replace(/\s{2,}/g,' ').trim();
 return /[\u3040-\u30ff\u3400-\u9fffA-Za-z\uff21-\uff5a\uff66-\uff9f]/.test(s)?s.slice(0,80):'';
}
const okey=()=>'jfw-order-'+(G&&G.id);
let OD=null;
function oload(){try{OD=JSON.parse(localStorage.getItem(okey())||'null')}catch(e){OD=null}if(!OD||!Array.isArray(OD.items))OD={items:[]};if(!GM)OD.items.forEach(x=>delete x.wait)}
function osave(){try{localStorage.setItem(okey(),JSON.stringify(OD))}catch(e){}}
function openOrder(){const from=view&&!view.exp&&!view.vis&&!view.order&&view.peer===null?'thread':null;view={order:true,from,staff:false};oload();paintOrder()}
const picked=()=>OD.items.filter(x=>x.on&&x.t.trim());
function paintOrder(){
 if(view.staff)return paintStaff();
 const n=picked().length,busyOcr=!!view.busy;
 let h='<div class="ch-head"><button type="button" data-c="back" aria-label="返回">‹ 返回</button><b>點餐</b><button type="button" data-c="close" aria-label="關閉聊天">✕</button></div>'+
  '<div class="ch-body ch-ex ch-od" id="chOd">'+
  '<p class="ch-note">拍菜單（可以拍好幾張），轉出來的每一行下面有中文翻譯，勾選要點的，字不對可以直接改，再設數量。最後按「點餐」，給店員看的畫面只有日文。</p>'+
  '<div class="od-cam"><label class="'+(busyOcr?' dis':'')+'">拍菜單<input type="file" accept="image/*" capture="environment" data-ocr hidden'+(busyOcr?' disabled':'')+'></label>'+
  '<label class="'+(busyOcr?' dis':'')+'">從相簿選<input type="file" accept="image/*" data-ocr hidden'+(busyOcr?' disabled':'')+'></label></div>'+
  (busyOcr?'<p class="ch-note">轉文字中…</p>':'')+'<p class="ch-note" id="odGm"'+(GM?'':' hidden')+'>'+gmNote()+'</p>'+
  (OD.items.length?'<div class="od-list">'+OD.items.map((x,i)=>'<div class="od-it'+(x.on?' on':'')+'"><input type="checkbox" aria-label="點這道" data-oi="'+i+'"'+(x.on?' checked':'')+'><span class="od-w"><input type="text" class="od-t" maxlength="80" value="'+esc(x.t)+'" data-ot="'+i+'" aria-label="餐點名稱">'+zhHtml(x)+'</span>'+
   '<span class="od-q"><button type="button" data-c="o:dec" data-i="'+i+'" aria-label="減少">−</button><b>'+x.q+'</b><button type="button" data-c="o:inc" data-i="'+i+'" aria-label="增加">＋</button></span></div>').join('')+'</div>':
   '<p class="ch-note">還沒有餐點。拍一張菜單，或從相簿選一張。</p>')+
  (OD.items.length?'<div class="acts"><button type="button" data-c="o:none">取消全選</button><button type="button" data-c="o:clean">刪掉沒勾的</button><button type="button" data-c="o:clear">全部清空</button></div>':'')+
  '</div><p class="ch-msg" id="chErr" role="status"></p>'+
  '<div class="ch-foot"><button type="button" class="pri" style="flex:1" data-c="o:go"'+(n?'':' disabled')+'>點餐（'+n+' 道）</button></div>';
 const st=$('chOd')?$('chOd').scrollTop:0;panel.innerHTML=h;const b=$('chOd');if(b)b.scrollTop=st;
}
// 第二段：拍完先出暫譯（淡色），再一批一批（每批 10 道，同時最多 3 批）請 Gemini 翻，翻好的換成正常顏色。
// Gemini 失敗的那幾道留著暫譯；次數用完就停，剩下的也留著暫譯。
const GMERR={gm_group_limit:'這個群組今天的 AI 翻譯次數用完了，',gm_day_limit:'今天全站的 AI 翻譯次數用完了，'};
let GM=null;
function zhHtml(x){if(x.wait&&!x.zh)return '<small class="od-zh tmp">AI 翻譯中…</small>';return x.zh?'<small class="od-zh'+(x.tmp?' tmp':'')+'">'+(x.tmp?'暫譯：':'')+esc(x.zh)+'</small>':''}
function gmNote(){return GM?'AI 翻譯中（'+GM.done+'/'+GM.total+' 批），淡色的是暫譯，好了會自動換掉。':''}
function gmPaint(texts){
 if(!view||!view.order||view.staff||!panel)return;
 const n=$('odGm');if(n){n.textContent=gmNote();n.hidden=!GM}
 OD.items.forEach((x,i)=>{if(!texts.has(x.t))return;const inp=panel.querySelector('[data-ot="'+i+'"]');if(!inp)return;const w=inp.parentNode,old=w.querySelector('.od-zh');
  const t=document.createElement('span');t.innerHTML=zhHtml(x);const nw=t.firstChild;if(old&&nw)old.replaceWith(nw);else if(old)old.remove();else if(nw)w.appendChild(nw)});
}
function gmQueue(lines,ask){
 const gid=G.id,tok=G.token,parts=[];for(let i=0;i<ask.length;i+=10)parts.push(ask.slice(i,i+10));
 const job={done:0,total:parts.length,stop:'',left:0};if(GM){GM.total+=job.total}else GM={done:0,total:job.total};
 let next=0;
 const apply=(fn)=>{if(!G||G.id!==gid)return;const texts=new Set();fn(texts);osave();gmPaint(texts)};
 const run=async()=>{
  while(next<parts.length){const p=parts[next++];let d={},ok=false;
   if(!job.stop){try{const r=await fetch(OCR_FN,{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify({group_id:gid,token:tok,action:'dish',lines:lines.slice(0,150),ask:p})});d=await r.json().catch(()=>({}));ok=r.ok&&d.ok;
     if(!ok&&(r.status==403))job.stop=d.error||'stop'}catch(e){}}
   GM&&GM.done++;
   apply(texts=>p.forEach(k=>{const t=dishClean(lines[k]),x=OD.items.find(y=>y.t===t&&(y.wait||y.tmp));if(!x)return;texts.add(t);
    const v=ok&&d.zh&&d.zh[k];if(v){x.zh=String(v).slice(0,120);delete x.tmp}else if(x.zh&&x.wait)x.tmp=1;delete x.wait}));
  }
 };
 Promise.all([run(),run(),run()]).then(()=>{
  if(GM&&GM.done>=GM.total)GM=null;
  apply(()=>{});
  if(!G||G.id!==gid)return;
  const left=OD.items.filter(x=>x.tmp).length;
  if(!GM&&job.stop&&GMERR[job.stop])err(GMERR[job.stop]+'淡色的先看暫譯。',true);
  else if(!GM&&left)err('有 '+left+' 道 AI 這次沒翻成，留著淡色的暫譯。',true);
  else if(!GM)err('AI 翻譯好了。',true);
 });
}
// 用手機內建的日文語音唸出整張點餐單（價格不唸）
const spokenName=t=>t.replace(/[（(]\s*税[^）)]*[）)]/g,'').replace(/\s*[¥￥]?\s*\d[\d,，]*\s*(円|えん|yen)?\s*[~〜～]?\s*$/i,'').trim()||t;
const count=q=>q<10?q+'つ':q+'個';
// 日文聲音由自然到生硬排序：高品質(Premium)、加強(Enhanced)、Google、一般；iPhone 的搞笑聲音排最後
function vscore(v){const n=v.name;if(/Eddy|Flo|Grand|Reed|Rocko|Sandy|Shelley|Bells|Bubbles|Jester|Organ|Whisper|Zarvox|Trinoids|Bahh|Boing|Cellos|Wobble|Superstar|Albert|Bad News|Good News/i.test(n))return -1;
 return /Premium|プレミアム|高品質/i.test(n)?5:/Enhanced|拡張|強化/i.test(n)?4:/Siri/i.test(n)?3.5:/Google/i.test(n)?3:/O-ren|Hattori/i.test(n)?2:1}
function jaVoices(){try{return speechSynthesis.getVoices().filter(v=>/^ja/i.test(v.lang)).sort((a,b)=>vscore(b)-vscore(a))}catch(e){return []}}
// 聲音選單放在上方列「唸出來」旁邊，小小的，不拉長
function voicePick(){if(!ttsDown){const cur=localStorage.getItem('jfw-gvoice')||GVOICES[0][0];return '<select class="od-vs" data-ogvoice aria-label="聲音">'+GVOICES.map(([k,l])=>'<option value="'+k+'"'+(k==cur?' selected':'')+'>'+l+'</option>').join('')+'</select>'}const v=jaVoices();if(v.length<2)return '';const cur=localStorage.getItem('jfw-voice');
 return '<select class="od-vs" data-ovoice aria-label="聲音">'+v.map(x=>'<option value="'+esc(x.voiceURI)+'"'+(x.voiceURI==cur?' selected':'')+'>'+esc(x.name.replace(/\s*\(?日本語.*?\)?$/,''))+'</option>').join('')+'</select>'}
// 先用 Google 的日文語音（Edge Function jfw-tts，自然很多）；Google 還沒開好或失敗時，改用手機內建語音。
const TTS_FN=URL_+'/functions/v1/jfw-tts';
const GVOICES=[['ja-JP-Neural2-B','女聲'],['ja-JP-Neural2-C','男聲'],['ja-JP-Neural2-D','男聲（低）']];
let oAud=null,ttsDown=false,sayTok=0;const AUDC=new Map();
function sayLabel(t){const b=$('odSay');if(b)b.textContent=t}
function sayStop(){sayTok++;try{if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}if(oAud){try{oAud.pause()}catch(e){}}sayLabel('唸出來')}
function orderText(){return 'すみません、注文をお願いします。'+picked().map(x=>spokenName(x.t)+'を'+count(x.q)).join('、')+'。以上でお願いします。'}
function sayLocal(txt){
 const ss=window.speechSynthesis;if(!ss){sayLabel('唸出來');return}
 const u=new SpeechSynthesisUtterance(txt);u.lang='ja-JP';u.rate=.95;
 const v=jaVoices();if(v.length)u.voice=v.find(x=>x.voiceURI==localStorage.getItem('jfw-voice'))||v[0];
 u.onend=u.onerror=()=>sayLabel('唸出來');ss.cancel();ss.speak(u);sayLabel('停止');
}
async function sayOrder(force){
 const playing=(oAud&&!oAud.paused&&oAud.src!==SILENT)||(window.speechSynthesis&&(speechSynthesis.speaking||speechSynthesis.pending));
 if(!force&&(playing||$('odSay')&&$('odSay').textContent!='唸出來')){sayStop();return}
 sayStop();const tok=++sayTok,txt=orderText();
 if(ttsDown){sayLocal(txt);return}
 // iPhone 只准在按下的那一刻開始放聲音：先用同一個 audio 放一段無聲，等語音回來再換成真的
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
 if(!oAud){oAud=new Audio();oAud.onended=()=>{if(oAud.src!==SILENT)sayLabel('唸出來')}}
 oAud.src=SILENT;oAud.play().catch(()=>{});sayLabel('準備中…');
 const gv=localStorage.getItem('jfw-gvoice')||GVOICES[0][0],ck=gv+'|'+txt;
 try{
  let b64=AUDC.get(ck);
  if(!b64){
   let r;try{r=await fetch(TTS_FN,{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify({group_id:G.id,token:G.token,text:txt,voice:gv})})}catch(e){throw new Error('network')}
   const d=await r.json().catch(()=>({}));if(!r.ok||!d.ok)throw new Error(d.error||'network');
   b64=d.audio;AUDC.set(ck,b64);
  }
  if(tok!==sayTok)return;
  oAud.src='data:audio/mpeg;base64,'+b64;await oAud.play();sayLabel('停止');
 }catch(e){
  if(tok!==sayTok)return;
  const m=e&&(e.name=='NotAllowedError'?'NotAllowedError':e.message);
  if(m=='tts_not_enabled'||m=='no_key'){ttsDown=true;paintStaff();err('Google 語音還沒開好，先用手機內建的聲音。')}
  else if(m=='group_not_allowed'){ttsDown=true;paintStaff();err('這個群組不能用 Google 語音，先用手機內建的聲音。')}
  else if(m=='tts_group_limit')err('這個群組今天已經唸了 100 次，先用手機內建的聲音。');
  else if(m=='tts_month_limit')err('這個月的 Google 語音額度用完了，先用手機內建的聲音。');
  else if(m=='too_fast')err('按太快了，等一下再試。');
  else if(m=='NotAllowedError')err('手機擋住了自動播放，請再按一次 🔊。');
  if(m=='too_fast'||m=='NotAllowedError'){sayLabel('唸出來');return}
  sayLocal(txt);
 }
}
if(window.speechSynthesis){try{speechSynthesis.getVoices();speechSynthesis.onvoiceschanged=()=>{if(ttsDown&&view&&view.order&&view.staff&&!panel.querySelector('[data-ovoice]')&&jaVoices().length>1)paintStaff()}}catch(e){}}
// 給店員看的畫面：暖色、圓角卡片、數量圓標
// 給店員看最下面的小署名：招財貓機長（跟標題動畫同一隻，靜止版）
// 角色版權：招財貓機長、10 隻醜萌怪（大老二）和牌桌房間的設計 © 2026 melvinpy，保留所有權利。不在 LICENSE 的非商業授權範圍內，未經作者書面同意，任何人不得使用、複製、修改或改作。詳見 NOTICE.md。
const CAPTAIN='<svg viewBox="10 0 54 40" aria-hidden="true"><g><path d="M14 24 11 13Q11 11 13 12L22 22Z" fill="#e6261f" stroke="#2a1d16" stroke-width=".6" stroke-linejoin="round"/><path d="M30.5 18Q25 15.5 21 17.8Q24 19.4 21.4 21.2Q26 21.4 30.8 19.6Z" fill="#ffb400" stroke="#2a1d16" stroke-width=".5" stroke-linejoin="round"/><path d="M29.4 8.4 29.8 1.6 35.2 5.6ZM36.8 5.6 42.2 1.6 42.6 8.4Z" fill="#fff" stroke="#2a1d16" stroke-width=".7" stroke-linejoin="round"/><path d="M30.6 6.6 30.8 3.6 33.2 5.4Z" fill="#f7a8b8"/><path d="M38.2 5.2 41.6 2.6 41.8 6.4Z" fill="#f08300"/><ellipse cx="36" cy="21" rx="7" ry="5" fill="#fff" stroke="#2a1d16" stroke-width=".7"/><ellipse cx="36" cy="12" rx="8" ry="7" fill="#fff" stroke="#2a1d16" stroke-width=".7"/><path d="M39.6 5.8Q42.8 6.4 43.4 9.4Q41.2 8.4 39.4 8.6Z" fill="#f08300"/><path d="M28.4 8.6Q36 5.2 43.6 8.6" stroke="#0a5cff" stroke-width="1.6" fill="none"/><circle cx="33.4" cy="7.1" r="1.7" fill="#bfe3ff" stroke="#0a5cff" stroke-width=".8"/><circle cx="38.6" cy="7.1" r="1.7" fill="#bfe3ff" stroke="#0a5cff" stroke-width=".8"/><g fill="none" stroke="#2a1d16" stroke-linecap="round"><path d="M32 11.6q1.3-1.4 2.6 0M37.4 11.6q1.3-1.4 2.6 0" stroke-width=".9"/><path d="M34.6 14.4q.7.9 1.4 0q.7.9 1.4 0" stroke-width=".6"/><path d="M30.2 13.4 26.6 12.8M30.2 14.6 26.8 15.2M41.8 13.4 45.4 12.8M41.8 14.6 45.2 15.2" stroke-width=".45"/></g><path d="M35.2 12.9h1.6l-.8.9z" fill="#f7a8b8"/><circle cx="31.6" cy="14.2" r="1" fill="#f7a8b8" opacity=".7"/><circle cx="40.4" cy="14.2" r="1" fill="#f7a8b8" opacity=".7"/><path d="M30.4 17.6Q36 19.8 41.6 17.6" stroke="#e6261f" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="36" cy="19" r="1.4" fill="#ffb400" stroke="#2a1d16" stroke-width=".5"/><path d="M13 23Q14 20 22 20H48Q57 20 58 25Q57 31 48 31H22Q15 31 13 27Z" fill="#e6261f" stroke="#2a1d16" stroke-width=".6"/><path d="M16 25.6H55" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><path d="M44 20 41.6 14.6H45.4L48.4 20Z" fill="#bfe3ff" opacity=".85" stroke="#2a1d16" stroke-width=".5" stroke-linejoin="round"/><path d="M25 27.5H40L35 36.4Q34 37.8 31.8 37.2Z" fill="#b51d17" stroke="#2a1d16" stroke-width=".6" stroke-linejoin="round"/><circle cx="58.2" cy="25" r="2" fill="#ffb400" stroke="#2a1d16" stroke-width=".5"/><ellipse cx="60.4" cy="25" rx="1.3" ry="8" fill="#5b6470" opacity=".65"/><g><path d="M40.6 18.8Q43 15 43.8 10.6" stroke="#2a1d16" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M40.6 18.8Q43 15 43.8 10.6" stroke="#fff" stroke-width="3.6" stroke-linecap="round" fill="none"/><circle cx="44" cy="9.4" r="2.4" fill="#fff" stroke="#2a1d16" stroke-width=".7"/><circle cx="44" cy="9.6" r=".95" fill="#f7a8b8"/></g></g></svg>';
const OKC=['#ff6f4e','#f59e0b','#16a34a','#0ea5e9','#e0559b'];
function paintStaff(){
 const it=picked();
 panel.innerHTML='<div class="ch-head od-sh"><button type="button" data-c="back" aria-label="回去修改">‹ 修改</button><span class="sp"></span>'+voicePick()+'<button type="button" class="od-hb" data-c="o:say" id="odSay">唸出來</button><button type="button" class="od-hb" data-c="o:share">傳到群組聊天</button><button type="button" data-c="close" aria-label="關閉聊天">✕</button></div>'+
  '<div class="ch-body od-staff"><div class="od-hero"><p>すみません！<small>注文をお願いします。</small></p></div>'+
  '<ul>'+it.map((x,i)=>'<li style="--k:'+OKC[i%OKC.length]+'"><span>'+esc(dishClean(x.t)||x.t)+'</span><b>×'+x.q+'</b></li>').join('')+'</ul>'+
  '<p class="od-tot">全 '+it.length+' 品・'+it.reduce((n,x)=>n+x.q,0)+' 点</p>'+
  '<p class="od-end">以上でお願いします。</p>'+
  '<p class="od-by">'+CAPTAIN+'<span>produced by JP Walking</span></p>'+
  '</div>'+
  '<p class="ch-msg" id="chErr" role="status"></p>';
}
panel.addEventListener('change',async e=>{
 const t=e.target;if(!view||!view.order)return;
 if(t.dataset.oi!=null){const x=OD.items[+t.dataset.oi];if(x){x.on=t.checked;osave();paintOrder()}return}
 if(t.dataset.ot!=null){const x=OD.items[+t.dataset.ot];if(x){const nt=t.value.slice(0,80);if(nt!==x.t){delete x.zh;delete x.tmp;delete x.wait}x.t=nt;if(x.t.trim())x.on=true;osave();paintOrder()}return}
 if(t.dataset.ogvoice!=null){try{localStorage.setItem('jfw-gvoice',t.value)}catch(e){}sayOrder(true);return}
 if(t.dataset.ovoice!=null){try{localStorage.setItem('jfw-voice',t.value)}catch(e){}sayOrder(true);return}
 if(t.dataset.ocr!=null&&t.files&&t.files[0]){const f=t.files[0];t.value='';ocrFile(f)}
});
async function shrink(file){
 const url=URL.createObjectURL(file);
 try{const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=url});
  const k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');
  c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return c.toDataURL('image/jpeg',.85).split(',')[1];
 }finally{URL.revokeObjectURL(url)}
}
async function ocrFile(f){
 view.busy=true;paintOrder();let msg='',ok=false;
 try{
  const b64=await shrink(f).catch(()=>{throw new Error('bad_image')});
  let r;try{r=await fetch(OCR_FN,{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY},body:JSON.stringify({group_id:G.id,token:G.token,image:b64})})}catch(e){throw new Error('network')}
  const d=await r.json().catch(()=>({}));
  if(!r.ok||!d.ok)throw new Error(d.error||'network');
  const have=new Set(OD.items.map(x=>x.t));
  const zh=Array.isArray(d.zh)?d.zh:[];
  const lines=d.lines||[],ask=new Set(Array.isArray(d.ask)?d.ask:[]);
  const add=lines.map((t,k)=>({t:dishClean(t),q:1,on:false,zh:String(zh[k]||'').slice(0,120),k})).filter(x=>x.t&&!have.has(x.t)&&have.add(x.t));
  const mine=[];
  add.forEach(x=>{if(!x.zh||x.zh==x.t)delete x.zh;if(ask.has(x.k)){x.wait=1;if(x.zh)x.tmp=1;mine.push(x.k)}delete x.k});
  OD.items=OD.items.concat(add);osave();
  msg=add.length?'轉出 '+add.length+' 行，勾選要點的。':'這張照片沒轉出新的文字，換個角度再拍一次。';ok=true;
  if(add.length&&d.tr_error&&!mine.length)msg+=TRERR[d.tr_error]||'這次沒翻成中文。';
  if(mine.length)gmQueue(lines,mine);
 }catch(e){msg=OERR[e.message]||'連不上，可能是網路不穩，再試一次。'}
 view.busy=false;paintOrder();err(msg,ok);
}
async function orderAct(a,b){
 const i=+b.dataset.i,x=OD.items[i];
 if(a=='inc'&&x){x.q=Math.min(20,x.q+1);x.on=true}
 else if(a=='dec'&&x){x.q=Math.max(1,x.q-1)}
 else if(a=='add'){OD.items.push({t:'',q:1,on:true});osave();paintOrder();const ins=panel.querySelectorAll('.od-t');ins.length&&ins[ins.length-1].focus();return}
 else if(a=='none'){OD.items.forEach(y=>y.on=false)}
 else if(a=='clean'){OD.items=OD.items.filter(y=>y.on&&y.t.trim())}
 else if(a=='clear'){if(!confirm('清空這次點餐的所有餐點？'))return;OD.items=[]}
 else if(a=='go'){view.staff=true;paintOrder();return}
 else if(a=='say'){sayOrder();return}
 else if(a=='share'){const it=picked();if(!it.length)return;b.disabled=true;
  const text='🍽 我要點：\n'+it.map(y=>'・'+(dishClean(y.t)||y.t)+' ×'+y.q+(y.zh?'（'+y.zh+'）':'')).join('\n');
  try{await rpc('jfw_chat_send',{p_group_id:G.id,p_member_token:G.token,p_to:null,p_body:text.slice(0,1000)});err('已傳到群組聊天。',1)}catch(e){err(errMsg(e));b.disabled=false}
  return}
 osave();paintOrder();
}

// ---------- 推播通知 ----------
const IOS=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
const STANDALONE=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
const CAN_PUSH='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&window.isSecureContext;
const PKEY='jfw-push';
const pst=()=>{try{return JSON.parse(localStorage.getItem(PKEY)||'null')||{}}catch(e){return {}}};
const savePst=s=>{try{localStorage.setItem(PKEY,JSON.stringify(s))}catch(e){}};
let swReg=null;
if(CAN_PUSH)navigator.serviceWorker.register('sw.js',{scope:'./'}).then(r=>{swReg=r}).catch(()=>{});
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{const d=e.data||{};
 if(d.type=='jfw-push')schedule(0);
 if(d.type=='jfw-open')openFromLink(d.group,d.peer)});

function pushHtml(){
 const s=pst();
 if(window.JFW_INAPP)return '<p class="ch-note">LINE 內建的瀏覽器收不到通知。請按最上面黃色框，改用 Safari／Chrome 打開。</p>';
 if(IOS&&!STANDALONE)return '<p class="ch-note">網站開著時，有新訊息會在畫面上方跳出提醒。<br>想在<b>網站沒開時</b>也收到通知（像 LINE 那樣）：iPhone 要先把網站加到主畫面。Safari 按下方「分享」→「加入主畫面」，再從主畫面的 JP Walking 圖示打開，回到這裡按「開啟通知」。需要 iOS 16.4 以上。</p>';
 if(!CAN_PUSH)return '<p class="ch-note">這個瀏覽器不支援通知。網站開著時，有新訊息還是會在畫面上方跳出提醒。</p>';
 if(Notification.permission=='denied')return '<p class="ch-note">通知被關掉了。'+(IOS?'到 iPhone「設定」→「通知」→「JAPAN FREE Walking」打開「允許通知」。':'點網址列左邊的圖示 →「通知」改成允許，再重新整理。')+'</p>';
 if(Notification.permission=='granted'&&s.endpoint&&s.groups&&G&&s.groups.includes(G.id))return '<p class="ch-note">這支'+(MOBILE?'手機':'電腦')+'已經開通知，網站沒開也收得到新訊息。</p><div class="acts"><button type="button" data-c="pushoff">關閉通知</button></div>';
 return '<p class="ch-note">開啟後，網站沒開也會收到新訊息通知。</p><div class="acts"><button type="button" class="pri" data-c="push">開啟通知</button></div>';
}
function repaintPush(){const p=$('chPush');if(p)p.innerHTML=pushHtml()}
const toU8=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const r=atob(s),o=new Uint8Array(r.length);for(let i=0;i<r.length;i++)o[i]=r.charCodeAt(i);return o};
let vapidP=null;
const vapid=()=>CFG.pushKey?Promise.resolve(CFG.pushKey):vapidP||(vapidP=fetch(PUSH_FN+'?vapid=1',{headers:{apikey:KEY}}).then(r=>r.ok?r.json():Promise.reject()).then(d=>d.publicKey).catch(e=>{vapidP=null;throw e}));
if(CAN_PUSH&&Notification.permission!='denied'&&!(IOS&&!STANDALONE))setTimeout(()=>{if(curG())vapid().catch(()=>{})},3000);
const subJson=s=>{const j=s.toJSON();return {endpoint:j.endpoint,p256dh:j.keys&&j.keys.p256dh,auth:j.keys&&j.keys.auth}};

async function subscribeAll(sub){
 const j=subJson(sub),all=groups().list,ok=[];
 for(const id of Object.keys(all)){try{await rpc('jfw_push_sub',{p_group_id:id,p_member_token:all[id].token,p_endpoint:j.endpoint,p_p256dh:j.p256dh,p_auth:j.auth});ok.push(id)}catch(e){if(e.message=='bad_push')throw e}}
 savePst({endpoint:j.endpoint,groups:ok});return ok;
}
async function pushOn(b){
 b.disabled=true;const box=$('chPush');
 let perm;try{perm=await Notification.requestPermission()}catch(e){perm=Notification.permission}
 if(perm!='granted'){repaintPush();return}
 try{
  const reg=swReg||await navigator.serviceWorker.register('sw.js',{scope:'./'});await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription();
  const key=await vapid();
  if(sub&&sub.options&&sub.options.applicationServerKey){const a=new Uint8Array(sub.options.applicationServerKey),k=toU8(key);if(a.length!=k.length||a.some((x,i)=>x!=k[i])){await sub.unsubscribe();sub=null}}
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:toU8(key)});
  const ok=await subscribeAll(sub);if(!ok.length)throw new Error('network');
  repaintPush();
 }catch(e){repaintPush();const p=$('chPush');if(p)p.insertAdjacentHTML('afterbegin','<p class="ch-msg">通知沒開成功：'+esc(errMsg(e))+'</p>')}
}
async function pushOff(b){
 b.disabled=true;const s=pst(),all=groups().list;
 for(const id of Object.keys(all)){try{await rpc('jfw_push_unsub',{p_group_id:id,p_member_token:all[id].token,p_endpoint:s.endpoint})}catch(e){}}
 try{const reg=await navigator.serviceWorker.getRegistration();const sub=reg&&await reg.pushManager.getSubscription();sub&&await sub.unsubscribe()}catch(e){}
 savePst({});repaintPush();
}
// 已開通知的手機：新加入的群組也自動訂閱；推播網址換了也自動更新
async function pushSync(){
 if(!CAN_PUSH||Notification.permission!='granted')return;
 try{const reg=await navigator.serviceWorker.getRegistration();const sub=reg&&await reg.pushManager.getSubscription();
  const s=pst();if(!sub){if(s.endpoint)savePst({});return}
  const ids=Object.keys(groups().list);
  if(s.endpoint!==sub.endpoint||ids.some(i=>!(s.groups||[]).includes(i)))await subscribeAll(sub);
 }catch(e){}
}

// ---------- 從通知打開 ----------
function openFromLink(gid,peer){
 const s=groups();if(!gid||!s.list[gid])return;
 const go=()=>{if(!ME){setTimeout(go,300);return}openPanel(peer||null)};
 if(!G||G.id!==gid){if(window.JFW_groupSelect)window.JFW_groupSelect(gid);setTimeout(go,300)}else go();
}
const QS=new URLSearchParams(location.search),qc=QS.get('chat');
if(qc&&/^[0-9a-f-]{36}$/.test(qc)){const qp=QS.get('peer');QS.delete('chat');QS.delete('peer');const q=QS.toString();history.replaceState(null,'',location.pathname+(q?'?'+q:'')+location.hash);
 setTimeout(()=>openFromLink(qc,qp&&/^[0-9a-f-]{36}$/.test(qp)?qp:null),200)}

reset();
})();
