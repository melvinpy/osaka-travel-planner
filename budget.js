// JAPAN FREE Walking：旅費記帳（預算計算機）
// 資料存在這支手機的瀏覽器（localStorage 的 jfw-budget）。
// 記一筆時「群組」選了某個群組，那筆也會傳到 Supabase（supabase/004_voice_expenses.sql 的 jfw_exp_* 函式），
// 同群組成員可以在聊天的「群組費用」看到；沒選群組的只存在手機，不上傳。
// 匯率：open.er-api.com（每天更新），失敗改用 jsDelivr 上的 fawazahmed0 currency-api，再失敗用上次存的匯率。
// 每筆記錄存下「當時用的匯率」，之後匯率變了舊帳也不會跟著變。
(function(){
'use strict';
const CFG=window.JFW_CONFIG||{};
const ON=CFG.budget||/[?&]budget=1\b/.test(location.search);
if(!ON)return;
const $=i=>document.getElementById(i);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const CUR={JPY:['日圓','¥',0],TWD:['台幣','NT$',0],USD:['美元','US$',2],KRW:['韓元','₩',0],HKD:['港幣','HK$',2],CNY:['人民幣','CN¥',2],EUR:['歐元','€',2],THB:['泰銖','฿',2],SGD:['新幣','S$',2]};
const MAIN=['JPY','TWD'];
const CAT={food:['餐食','#f08300'],trans:['交通','#0a5cff'],shop:['購物','#e6261f'],fun:['娛樂','#7a3cff'],ticket:['門票','#00a05a'],topup:['儲值','#5b6470']};
const PAY={card:'信用卡',cash:'現金'};
const KEY='jfw-budget',RKEY='jfw-rates';

// ---------- 資料 ----------
let D={v:1,items:[],budget:0,last:{cur:'JPY',pay:'cash'},sum:{from:'',to:'',n:''}};
try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(d&&Array.isArray(d.items))D=Object.assign(D,d)}catch(e){}
if(!D.sum)D.sum={from:'',to:'',n:''};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D));return true}catch(e){alert('存不進手機（可能是無痕模式或空間不足），這筆沒有存到。');return false}};
let R=null;// {at:毫秒, day:'YYYY-MM-DD', src:'...', r:{JPY:每1台幣換多少}}
try{R=JSON.parse(localStorage.getItem(RKEY)||'null')}catch(e){}
const twdPer=c=>c=='TWD'?1:(R&&R.r&&R.r[c]>0?1/R.r[c]:0);

async function getJSON(u){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),8000);try{const r=await fetch(u,{signal:ctl.signal,cache:'no-store'});if(!r.ok)throw 0;return await r.json()}finally{clearTimeout(t)}}
let rateBusy=false;
async function loadRates(force){
 if(rateBusy)return;
 if(!force&&R&&Date.now()-R.at<6*3600e3)return;
 rateBusy=true;paint();
 const want=Object.keys(CUR);
 try{
  const j=await getJSON('https://open.er-api.com/v6/latest/TWD');
  if(j.result!='success'||!j.rates||!(j.rates.JPY>0))throw 0;
  const r={};want.forEach(c=>{if(j.rates[c]>0)r[c]=j.rates[c]});
  R={at:Date.now(),day:new Date(j.time_last_update_unix*1000).toISOString().slice(0,10),src:'ExchangeRate-API',r};
 }catch(e){
  try{
   const j=await getJSON('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/twd.json');
   if(!j.twd||!(j.twd.jpy>0))throw 0;
   const r={};want.forEach(c=>{const v=j.twd[c.toLowerCase()];if(v>0)r[c]=v});
   R={at:Date.now(),day:j.date||'',src:'currency-api',r};
  }catch(e2){rateBusy=false;rateErr=true;paint();return}
 }
 rateErr=false;rateBusy=false;
 try{localStorage.setItem(RKEY,JSON.stringify(R))}catch(e){}
 paint();
}
let rateErr=false;

// ---------- 格式 ----------
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const WK='日一二三四五六';
const dayLbl=s=>{const [y,m,d]=s.split('-').map(Number),dt=new Date(y,m-1,d);return m+'/'+d+'（'+WK[dt.getDay()]+'）'+(s==today()?' 今天':'')};
const ntd=n=>'NT$ '+Math.round(n).toLocaleString('en-US');
const money=(c,a)=>{const u=CUR[c]||[c,c+' ',2];return u[1]+(+a).toLocaleString('en-US',{maximumFractionDigits:u[2],minimumFractionDigits:0})};
const rateTxt=(c,rt)=>{if(c=='TWD')return '';const n=rt>=1?rt.toFixed(3):rt.toPrecision(4);return '1 '+CUR[c][0]+' ≈ '+(+n)+' 台幣'};
const shortDay=s=>{if(!s)return '';const p=s.split('-');return (+p[1])+'/'+(+p[2])};
const sp=x=>Math.max(1,Math.min(99,Math.floor(+x.n)||1));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

// ---------- 群組共用 ----------
const SB=CFG.groups&&CFG.supabaseUrl&&CFG.supabaseKey&&!/^sb_secret_/.test(String(CFG.supabaseKey))?{u:String(CFG.supabaseUrl).replace(/\/+$/,''),k:String(CFG.supabaseKey)}:null;
const myGroups=()=>{try{const g=JSON.parse(localStorage.getItem('jfw-groups')||'null');return g&&g.list?g.list:{}}catch(e){return {}}};
const gName=id=>{const g=myGroups()[id];return g?g.name:''};
async function grpc(fn,args){
 const h={'Content-Type':'application/json',apikey:SB.k};if(/^eyJ/.test(SB.k))h.Authorization='Bearer '+SB.k;
 const r=await fetch(SB.u+'/rest/v1/rpc/'+fn,{method:'POST',headers:h,body:JSON.stringify(args)});
 const t=await r.text();let d=null;try{d=t?JSON.parse(t):null}catch(e){}
 if(!r.ok){const er=new Error(d&&d.message||'network');er.code=d&&d.message;throw er}
 return d;
}
const okId=id=>/^[a-z0-9]{6,24}$/.test(id);
async function gPut(x){const g=myGroups()[x.g];if(!SB||!g)throw new Error('not_member');
 await grpc('jfw_exp_put',{p_group_id:x.g,p_member_token:g.token,p_client_id:x.id,p_date:x.date,p_cur:x.cur,p_amt:x.amt,p_rate:x.rate,p_pay:x.pay,p_cat:x.cat,p_note:x.note||'',p_n:sp(x),p_payer:x.p||null,p_share:x.sh&&x.sh.length?x.sh:null})}
async function gDel(gid,id){const g=myGroups()[gid];if(!SB||!g)return;await grpc('jfw_exp_del',{p_group_id:gid,p_member_token:g.token,p_client_id:id})}
// 傳不上去的先記著，下次開網站或下次記帳再傳
let syncing=false,again=false;
async function gSync(){
 if(!SB||!navigator.onLine)return;if(syncing){again=true;return}syncing=true;let changed=false;
 try{
  for(const d of (D.gdel||[]).slice()){try{await gDel(d.g,d.id);D.gdel=D.gdel.filter(x=>!(x.g==d.g&&x.id==d.id));changed=true}catch(e){if(e.message=='not_member'||e.message=='group_readonly'||e.message=='group_expired'){D.gdel=D.gdel.filter(x=>!(x.g==d.g&&x.id==d.id));changed=true}}}
  for(const x of D.items.filter(x=>x.g&&x.gs!='ok'&&okId(x.id))){
   try{await gPut(x);x.gs='ok';changed=true}
   catch(e){if(e.message=='not_member'||e.message=='group_deleted'||e.message=='group_readonly'||e.message=='group_expired'){x.gs='gone';changed=true}else if(e.message=='bad_expense'||e.message=='bad_payer'||e.message=='bad_share'){x.gs='bad';changed=true}}
  }
 }finally{syncing=false;if(changed){save();paint()}}
 if(again){again=false;return gSync()}
}
async function gAfterSave(rec,old){
 if(!SB)return;
 if(old&&old.g&&old.g!==rec.g){(D.gdel=D.gdel||[]).push({g:old.g,id:old.id});save()}
 if(rec.g){rec.gs='wait';save()}
 await gSync();
 for(let i=0;i<50&&(syncing||again);i++)await new Promise(r=>setTimeout(r,200));
 const now=D.items.find(x=>x.id==rec.id);
 if(rec.g&&now&&now.gs!='ok')toast(now.gs=='gone'?'你已經不在「'+(gName(rec.g)||'這個群組')+'」，這筆只存在手機':'群組那邊還沒收到，有網路時會自動補傳');
}

// ---------- 樣式 ----------
const css=document.createElement('style');
css.textContent=`
#budget .sum{background:var(--panel);border-radius:14px;padding:14px;margin-bottom:12px}
#budget .big{font-size:30px;font-weight:800;line-height:1.1}
#budget .bar{height:10px;border-radius:99px;background:var(--line);overflow:hidden;margin:10px 0 4px}
#budget .bar i{display:block;height:100%;background:var(--green)}
#budget .bar i.over{background:var(--red)}
#budget .brk{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:10px;font-size:14px}
#budget .brk span{white-space:nowrap}
#budget .dk{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:0}
#budget .day{display:flex;justify-content:space-between;align-items:baseline;margin:16px 0 2px;padding-bottom:4px;border-bottom:2px solid var(--ink);font-weight:800}
#budget .day span{font-size:15px}
#budget .ent{display:flex;gap:10px;align-items:center;width:100%;text-align:left;border:0;border-bottom:1px solid var(--line);border-radius:0;padding:10px 2px;min-height:56px;background:none}
#budget .ent .t{flex:1}
#budget .ent b{display:block;font-weight:600}
#budget .ent small{display:block;color:var(--mute);font-size:13px}
#budget .ent .a{text-align:right;flex:none}
#budget .ent .a b{font-size:16px}
#budget .sf{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-bottom:8px}
#budget .sf input{min-height:42px;font-size:16px;padding:0 8px}
#budget input[type=date],#bdDlg input[type=date]{-webkit-appearance:none;appearance:none;display:block;width:100%;max-width:100%;min-width:0;text-align:left;line-height:42px}
#budget .sn{display:flex;gap:8px;align-items:end;flex-wrap:wrap;margin-bottom:10px}#budget .sn>div{width:110px;flex:none}#budget .sn .qk{margin:0;width:auto}
#budget td small{display:block;color:var(--mute);font-size:12px;font-weight:400}
#budget .qk{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}#budget .qk button{min-height:34px;font-size:13px;border-radius:999px;padding:0 12px}
#budget table{width:100%;border-collapse:collapse;font-size:15px;margin-top:10px}
#budget th,#budget td{padding:6px 4px;border-top:1px solid var(--line);text-align:right;font-variant-numeric:tabular-nums}
#budget th:first-child,#budget td:first-child{text-align:left}
#budget th{font-size:13px;color:var(--mute);font-weight:600}
#budget tr.g td{border-top:2px solid var(--ink);font-weight:800}
#budget .more{margin-top:14px}#budget .more summary{color:var(--mute);font-size:14px;min-height:36px;cursor:pointer}
#bdFab{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));z-index:1100;border-radius:999px;background:var(--red);border-color:var(--red);color:#fff;font-weight:800;font-size:17px;min-height:52px;padding:0 22px;box-shadow:0 4px 14px #0004;white-space:nowrap}
#bdFab small{font-weight:600;opacity:.85;font-size:13px;margin-left:6px}
body.bd-pad{padding-bottom:84px}
#bdDlg{border:0;padding:0;margin:auto auto 0;width:100%;max-width:560px;max-height:94vh;max-height:94dvh;border-radius:18px 18px 0 0;background:var(--bg);color:var(--ink);overflow:auto}
#bdDlg::backdrop{background:#0008}
#bdDlg form{padding:16px 16px calc(16px + env(safe-area-inset-bottom))}
#bdDlg h2{display:flex;justify-content:space-between;align-items:center}
#bdDlg h2 button{min-height:40px;border:0;font-size:15px;color:var(--mute);background:none}
#bdDlg .f{margin-bottom:12px}
#bdDlg .seg{margin-bottom:0}
#bdDlg .seg button{min-height:42px;font-size:15px}
#bdDlg .shl{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}#bdDlg .shl label{display:flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:6px 12px;font-size:15px;min-height:40px;margin:0;font-weight:600}#bdDlg .shl input{width:18px;height:18px;margin:0}
#bdDlg .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
#bdDlg .grid button{min-height:46px;border-radius:12px;font-weight:600}
#bdDlg .grid button[aria-pressed=true]{color:#fff}
#bdAmt{font-size:28px;font-weight:800;min-height:58px}
#bdConv{font-size:15px;margin-top:6px;min-height:22px}
#bdConv b{font-size:20px}
#bdDlg .acts{margin-top:14px;position:sticky;bottom:0;background:var(--bg);padding:10px 0;z-index:2;box-shadow:0 -8px 12px -10px #0004}
#bdDlg .acts .pri{flex:1;min-height:50px;font-size:17px}
.danger{color:var(--red);border-color:var(--red)}
#budget .bl{margin-top:10px}#budget .bl .bh{display:flex;justify-content:space-between;align-items:baseline;font-size:14px;font-weight:700}#budget .bl .bh span{font-weight:400;color:var(--mute);font-size:13px}#budget .bl .bar{margin:5px 0 3px;height:8px}#budget .bl.cash .bar i{background:#00a05a}#budget .bl.card .bar i{background:#0a5cff}#budget .bl .bar i.over{background:var(--red)}
#bdBud{border:0;padding:0;margin:auto;width:calc(100% - 32px);max-width:420px;border-radius:16px;background:var(--bg);color:var(--ink)}#bdBud::backdrop{background:#0008}#bdBud form{padding:16px}#bdBud .f{margin-bottom:12px}#bdBud input{font-size:20px;font-weight:700;min-height:50px}#bdBud .tot{font-size:16px;margin:4px 0 12px}#bdBud .tot b{font-size:22px}
#bdToast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(78px + env(safe-area-inset-bottom));z-index:1101;background:var(--ink);color:var(--bg);border-radius:12px;padding:10px 14px;font-size:15px;display:flex;gap:12px;align-items:center;box-shadow:0 4px 14px #0004}
#bdToast button{min-height:36px;background:none;color:var(--bg);border-color:var(--bg)}
`;
document.head.appendChild(css);

// ---------- 區塊 ----------
const sec=document.createElement('section');
sec.id='budget';sec.style.marginTop='22px';
sec.innerHTML='<h2>旅費記帳</h2><div class="sum" id="bdSum"></div>'+
 '<button class="pri" id="bdAdd" style="width:100%;min-height:50px;font-size:17px">＋ 記一筆花費</button>'+
 '<div class="sum" style="margin-top:12px"><h3 style="font-size:17px;margin-bottom:8px">總結</h3><div class="sf"><div><label for="bdFrom">從</label><input type="date" id="bdFrom"></div><div><label for="bdTo">到</label><input type="date" id="bdTo"></div></div>'+
 '<div class="sn"><div><label for="bdN">總額均分人數</label><input id="bdN" inputmode="numeric" placeholder="1" autocomplete="off"></div><div class="qk"><button type="button" data-bq="all">全部日期</button><button type="button" data-bq="today">只看今天</button></div></div><div id="bdRep"></div></div><div id="bdList"></div>'+
 '<details class="more"><summary>匯率、預算和備份</summary><p class="note" id="bdRate"></p><div class="acts"><button id="bdRefresh">重新抓匯率</button><button id="bdSetB">設定預算</button></div>'+
 '<div class="acts"><button id="bdCsv">匯出 CSV（Excel 可開）</button><button id="bdBak">下載備份檔</button><button id="bdRes">從備份檔還原</button><input type="file" id="bdFile" accept=".json,application/json" hidden></div>'+
 '<p class="note">沒選群組的記錄只存在這支手機的這個瀏覽器裡，不會上傳；選了群組的那筆也會傳到群組，群組成員看得到。換手機、清除瀏覽紀錄或用無痕模式會不見，建議旅途中偶爾下載備份檔。iPhone 從主畫面圖示打開和從 Safari 打開是分開存的，請固定用同一個。</p></details>';
const anchor=$('airport');anchor.parentNode.insertBefore(sec,anchor);

const fab=document.createElement('button');
fab.id='bdFab';fab.type='button';
document.body.appendChild(fab);document.body.classList.add('bd-pad');

const dlg=document.createElement('dialog');
dlg.id='bdDlg';
dlg.innerHTML='<form method="dialog" id="bdForm" novalidate>'+
 '<h2><span id="bdTitle">記一筆花費</span><button type="button" id="bdX" aria-label="關閉">取消</button></h2>'+
 '<div class="f"><label>1. 貨幣</label><div class="seg" id="bdCur"></div></div>'+
 '<div class="f"><label for="bdAmt">2. 金額</label><input id="bdAmt" inputmode="decimal" autocomplete="off" placeholder="0"><div id="bdConv" class="note"></div>'+
 '<div id="bdRateRow" hidden style="margin-top:6px"><label for="bdRateIn">匯率：1 單位等於多少台幣（可照刷卡帳單改）</label><input id="bdRateIn" inputmode="decimal" autocomplete="off"></div></div>'+
 '<div class="f"><label>3. 支付</label><div class="seg" id="bdPay"></div></div>'+
 '<div class="f"><label>4. 項目</label><div class="grid" id="bdCat"></div></div>'+
 '<div class="f"><label for="bdNote">5. 備註</label><input id="bdNote" maxlength="80" autocomplete="off" placeholder="例如：一蘭拉麵、Suica 加值"></div>'+
 '<div class="f" id="bdSpRow"><label for="bdSplit">6. 均分人數（這筆幾個人分）</label><input id="bdSplit" inputmode="numeric" autocomplete="off" placeholder="1"><div id="bdSplitTxt" class="note" style="margin-top:4px"></div></div>'+
 '<div class="f"><label for="bdDate">日期</label><input id="bdDate" type="date"></div>'+
 '<div class="f"><label for="bdGrp">7. 群組（可不選）</label><select id="bdGrp"></select><div id="bdGrpTxt" class="note" style="margin-top:4px"></div></div>'+
 '<div class="f" id="bdPyRow" hidden><label for="bdPayer">8. 誰付的（群組結算用）</label><select id="bdPayer"></select><div id="bdPyTxt" class="note" style="margin-top:4px"></div></div>'+
 '<div class="f" id="bdShRow" hidden><label>9. 誰分這筆</label><div class="seg" id="bdShMode"><button type="button" data-bs="all">全員均分</button><button type="button" data-bs="pick">選擇成員</button></div><div id="bdShList" class="shl"></div><div id="bdShTxt" class="note" style="margin-top:4px"></div></div>'+
 '<p class="msg" id="bdErr" role="alert" style="color:var(--red)"></p>'+
 '<div class="acts"><button type="button" class="danger" id="bdDel" hidden>刪除</button><button type="submit" class="pri" id="bdSave">儲存</button></div>'+
 '</form>';
document.body.appendChild(dlg);
const bud=document.createElement('dialog');bud.id='bdBud';
bud.innerHTML='<form method="dialog" id="bdBudF" novalidate><h2 style="margin-top:0">設定預算（台幣）</h2>'+
 '<div class="f"><label for="bdBc">現金預算</label><input id="bdBc" inputmode="numeric" autocomplete="off" placeholder="0"></div>'+
 '<div class="f"><label for="bdBk">信用卡預算</label><input id="bdBk" inputmode="numeric" autocomplete="off" placeholder="0"></div>'+
 '<div class="tot">總預算 <b id="bdBt">NT$ 0</b></div><p class="note" id="bdBn"></p><p class="msg" id="bdBe" role="alert" style="color:var(--red)"></p>'+
 '<div class="acts"><button type="button" id="bdBx">取消</button><button type="button" class="danger" id="bdB0">不設預算</button><button type="submit" class="pri">儲存</button></div></form>';
document.body.appendChild(bud);

// ---------- 表單 ----------
let F=null;// 編輯中的資料
const num=s=>{const v=parseFloat(String(s).replace(/[,，\s]/g,'').replace(/[０-９．]/g,c=>c=='．'?'.':String.fromCharCode(c.charCodeAt(0)-65248)));return isFinite(v)?v:NaN};
function curBtns(){
 const list=MAIN.slice();if(!list.includes(F.cur))list.push(F.cur);
 $('bdCur').innerHTML=list.map(c=>'<button type="button" data-bc="'+c+'" aria-pressed="'+(c==F.cur)+'">'+CUR[c][0]+' '+c+'</button>').join('')+
  '<select id="bdCurMore" aria-label="其他貨幣" style="width:auto;min-height:42px;border-radius:999px"><option value="">其他貨幣</option>'+Object.keys(CUR).filter(c=>!list.includes(c)).map(c=>'<option value="'+c+'">'+CUR[c][0]+' '+c+'</option>').join('')+'</select>';
 $('bdCurMore').onchange=e=>{if(e.target.value)setCur(e.target.value)};
}
function setCur(c){
 F.cur=c;
 // 換貨幣就改用目前匯率；沒換就保留這筆原本的匯率
 F.rate=(F.orig&&F.orig.cur==c)?F.orig.rate:twdPer(c);
 F.manual=false;
 curBtns();conv();
}
function segs(){
 $('bdPay').innerHTML=Object.entries(PAY).map(([k,n])=>'<button type="button" data-bp="'+k+'" aria-pressed="'+(k==F.pay)+'">'+n+'</button>').join('');
 $('bdCat').innerHTML=Object.entries(CAT).map(([k,c])=>'<button type="button" data-bk="'+k+'" aria-pressed="'+(k==F.cat)+'"'+(k==F.cat?' style="background:'+c[1]+';border-color:'+c[1]+'"':'')+'>'+c[0]+'</button>').join('');
}
function conv(){
 const a=num($('bdAmt').value),rr=$('bdRateRow');splitTxt();
 if(F.cur=='TWD'){rr.hidden=true;$('bdConv').innerHTML=isFinite(a)&&a>0?'台幣，不用換算':'';return}
 if(!(F.rate>0)){rr.hidden=false;$('bdConv').innerHTML=rateBusy?'正在抓匯率…':'抓不到匯率，請在下面自己填匯率。';return}
 if(!F.manual)$('bdRateIn').value=+(F.rate>=1?F.rate.toFixed(4):F.rate.toPrecision(5));
 const src=F.manual?'自訂匯率':(F.orig&&F.orig.cur==F.cur?'記帳當時匯率':'匯率 '+shortDay(R&&R.day));
 $('bdConv').innerHTML=(isFinite(a)&&a>0?'≈ <b>'+ntd(a*F.rate)+'</b>　':'')+esc(rateTxt(F.cur,F.rate))+'（'+src+'） <a href="#" id="bdRateEd">改匯率</a>';
 const ed=$('bdRateEd');if(ed)ed.onclick=e=>{e.preventDefault();rr.hidden=false;$('bdRateIn').focus()};
}
function splitTxt(){
 const a=num($('bdAmt').value),n=Math.floor(num($('bdSplit').value))||1,t=$('bdSplitTxt');
 if(!t)return;
 const tw=F&&F.cur=='TWD'?a:a*(F&&F.rate||0);
 t.textContent=n>1&&a>0&&tw>0?n+' 人分，每人 ≈ '+ntd(tw/n):'';
}
$('bdAmt').addEventListener('input',conv);
$('bdSplit').addEventListener('input',splitTxt);
$('bdRateIn').addEventListener('input',()=>{const v=num($('bdRateIn').value);if(v>0){F.rate=v;F.manual=true}conv()});
dlg.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.bc){setCur(b.dataset.bc);return}
 if(b.dataset.bp){F.pay=b.dataset.bp;segs();return}
 if(b.dataset.bk){F.cat=b.dataset.bk;segs();$('bdErr').textContent='';return}
 if(b.dataset.bs){F.sm=b.dataset.bs;if(F.sm=='pick'&&!(F.sh&&F.sh.length)){const d=memCache($('bdGrp').value);F.sh=d?d.members.map(m=>m.id):[]}shareOpts();return}
});
$('bdX').onclick=()=>close();
function close(){try{dlg.close()}catch(e){dlg.removeAttribute('open')}}
function grpSel(cur){
 const gs=myGroups(),ids=Object.keys(gs),sel=$('bdGrp'),txt=$('bdGrpTxt');
 const opts=['<option value="">'+(ids.length?'不選（只存這支手機）':'')+'</option>'].concat(ids.map(i=>'<option value="'+esc(i)+'">'+esc(gs[i].name)+'</option>'));
 if(cur&&!gs[cur])opts.push('<option value="'+esc(cur)+'">（已離開的群組）</option>');
 sel.innerHTML=opts.join('');sel.value=cur&&(gs[cur]||cur)?cur:'';sel.disabled=!ids.length&&!cur;
 const upd=()=>{txt.textContent=!ids.length?'還沒有加入群組。加入或建立群組後，這裡就可以選。':sel.value&&gs[sel.value]?'這筆會分享給「'+gs[sel.value].name+'」的成員，在群組聊天的「群組費用」看得到。':''};
 sel.onchange=()=>{upd();payerSel()};upd();payerSel();
}
// ---------- 誰付的 ----------
// 選了群組才出現，選項是群組成員（先用手機裡記著的名單，再從群組更新），預設是自己
const memKey=g=>'jfw-gmem-'+g;
const memCache=g=>{try{const d=JSON.parse(localStorage.getItem(memKey(g))||'null');return d&&Array.isArray(d.members)?d:null}catch(e){return null}};
async function memLoad(g){const gr=myGroups()[g];if(!SB||!gr)return null;
 try{const d=await grpc('jfw_members',{p_group_id:g,p_member_token:gr.token});try{localStorage.setItem(memKey(g),JSON.stringify(d))}catch(e){}return d}catch(e){return null}}
function payerOpts(g,d){
 const sel=$('bdPayer'),txt=$('bdPyTxt'),keep=sel.value||F.p||'';
 const mem=d?d.members:[],me=d?d.me:'';
 let opts=mem.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.nickname)+(m.id==me?'（我）':'')+'</option>');
 if(!mem.length)opts=['<option value="">我</option>'];
 if(keep&&!mem.some(m=>m.id==keep)&&mem.length)opts.push('<option value="'+esc(keep)+'">'+esc(F.pn||'已離開的成員')+'</option>');
 sel.innerHTML=opts.join('');
 sel.value=keep&&[...sel.options].some(o=>o.value==keep)?keep:(me||'');
 txt.textContent=mem.length?'群組費用會照「誰付的」算每個人多付或少付。':'還沒拿到群組名單，先記成你付的，有網路時再改。';
}
function payerSel(){
 const g=$('bdGrp').value,row=$('bdPyRow');
 if(!g||!myGroups()[g]){row.hidden=true;shareOpts();return}
 row.hidden=false;
 if(F._pg!==g){F._pg=g;if(F.g!==g){F.p='';F.pn='';F.sh=[];F.sm='all'}$('bdPayer').value=''}
 payerOpts(g,memCache(g));shareOpts();
 memLoad(g).then(d=>{if(d&&F&&$('bdGrp').value==g){payerOpts(g,d);shareOpts()}});
}
// 誰分這筆：全員均分，或勾選成員（至少一位）
function shareOpts(){
 const g=$('bdGrp').value,row=$('bdShRow'),sp6=$('bdSpRow');
 const on=!!(g&&myGroups()[g]);row.hidden=!on;sp6.hidden=on;if(!on)return;
 const d=memCache(g),mem=d?d.members:[];
 if(!F.sm)F.sm=F.sh&&F.sh.length?'pick':'all';
 if(!mem.length)F.sm='all';
 $('bdShMode').querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.bs==F.sm));b.disabled=b.dataset.bs=='pick'&&!mem.length});
 const sel=new Set(F.sh||[]),list=$('bdShList');
 list.hidden=F.sm!='pick';
 list.innerHTML=F.sm=='pick'?mem.map(m=>'<label><input type="checkbox" data-sh="'+esc(m.id)+'"'+(sel.has(m.id)?' checked':'')+'>'+esc(m.nickname)+(m.id==d.me?'（我）':'')+'</label>').join(''):'';
 shareTxt();
}
function shareTxt(){
 const d=memCache($('bdGrp').value),mem=d?d.members:[],t=$('bdShTxt');if(!t)return;
 const a=num($('bdAmt').value),tw=F.cur=='TWD'?a:a*(F.rate||0);
 const k=F.sm=='pick'?(F.sh||[]).filter(id=>mem.some(m=>m.id==id)).length:mem.length;
 t.textContent=!mem.length?'還沒拿到群組名單，先記成全員均分。':F.sm=='pick'&&!k?'請至少勾一位。':(F.sm=='pick'?'勾到的 '+k+' 人':'群組 '+k+' 人')+'分'+(a>0&&tw>0&&k?'，每人 ≈ '+ntd(tw/k):'');
}
dlg.addEventListener('change',e=>{const c=e.target.closest('[data-sh]');if(!c)return;const id=c.dataset.sh;F.sh=(F.sh||[]).filter(x=>x!=id);if(c.checked)F.sh.push(id);shareTxt()});
$('bdAmt').addEventListener('input',()=>{if(F&&!$('bdShRow').hidden)shareTxt()});

function open(id,opt){
 const it=id?D.items.find(x=>x.id==id):null;
 if(id&&!it)return;
 F=it?{id:it.id,cur:it.cur,rate:it.rate,pay:it.pay,cat:it.cat,orig:{cur:it.cur,rate:it.rate},manual:false,g:it.g||'',p:it.p||'',pn:it.pn||'',sh:it.sh||[],sm:it.sh&&it.sh.length?'pick':'all'}
     :{id:null,cur:D.last.cur||'JPY',rate:0,pay:D.last.pay||'cash',cat:null,orig:null,manual:false,g:(opt&&opt.g)||(D.last.g&&myGroups()[D.last.g]?D.last.g:'')};
 if(!CUR[F.cur])F.cur='JPY';
 if(!it)F.rate=twdPer(F.cur);
 $('bdTitle').textContent=it?'修改這筆':'記一筆花費';
 $('bdAmt').value=it?String(it.amt):'';
 $('bdNote').value=it?it.note||'':'';
 $('bdSplit').value=it&&sp(it)>1?String(sp(it)):'';
 $('bdDate').value=it?it.date:today();
 $('bdRateIn').value='';$('bdRateRow').hidden=true;
 $('bdDel').hidden=!it;$('bdErr').textContent='';
 curBtns();segs();conv();grpSel(F.g);
 if(!F.rate&&F.cur!='TWD')loadRates(true).then(()=>{if(F&&!F.manual&&!(F.rate>0)){F.rate=twdPer(F.cur);conv()}});
 try{dlg.showModal()}catch(e){dlg.setAttribute('open','')}
 if(!it)setTimeout(()=>$('bdAmt').focus(),60);
}
$('bdForm').addEventListener('submit',e=>{
 e.preventDefault();
 const a=num($('bdAmt').value),err=$('bdErr');
 if(!(a>0)){err.textContent='請輸入金額。';$('bdAmt').focus();return}
 if(a>1e9){err.textContent='金額太大了，請再確認。';return}
 if(F.cur!='TWD'&&!(F.rate>0)){err.textContent='還沒有匯率，請在「匯率」欄填 1 '+CUR[F.cur][0]+' 等於多少台幣。';$('bdRateRow').hidden=false;$('bdRateIn').focus();return}
 if(!F.cat){err.textContent='請選一個項目（餐食、交通…）。';return}
 const gsel0=$('bdGrp').value||'',nRaw=gsel0?'':$('bdSplit').value.trim();let nn=nRaw?Math.floor(num(nRaw)):1;
 if(!(nn>=1&&nn<=99)){err.textContent='均分人數請填 1 到 99。';$('bdSplit').focus();return}
 const date=/^\d{4}-\d{2}-\d{2}$/.test($('bdDate').value)?$('bdDate').value:today();
 const rate=F.cur=='TWD'?1:F.rate;
 const gsel=$('bdGrp').value||'';
 const rec={id:F.id||uid(),date,cur:F.cur,amt:a,rate,twd:Math.round(a*rate),pay:F.pay,cat:F.cat,note:$('bdNote').value.trim().slice(0,80),n:nn,city:(window.JFW&&window.JFW.city)||'',at:Date.now()};
 if(gsel){rec.g=gsel;const ps=$('bdPayer'),pv=ps.value||'',d=memCache(gsel);
  if(d&&d.members.length&&!pv){err.textContent='請選這筆是群組裡誰付的。';ps.focus();return}
  if(pv){rec.p=pv;rec.pn=(ps.selectedOptions[0]?ps.selectedOptions[0].textContent:'').replace(/（我）$/,'')}
  const mem=d?d.members:[];
  if(F.sm=='pick'&&mem.length){const ids=mem.filter(m=>(F.sh||[]).includes(m.id));if(!ids.length){err.textContent='「誰分這筆」請至少勾一位。';return}
   rec.sh=ids.map(m=>m.id);rec.shn=ids.map(m=>m.nickname);rec.n=ids.length}
  else rec.n=Math.max(1,Math.min(99,mem.length||1))}
 const old=D.items.slice(),prev=F.id?D.items.find(x=>x.id==F.id):null;
 if(F.id){const i=D.items.findIndex(x=>x.id==F.id);if(i>=0){rec.created=D.items[i].created||D.items[i].at;D.items[i]=rec}}
 else{rec.created=rec.at;D.items.push(rec)}
 D.last={cur:F.cur,pay:F.pay,g:gsel};
 if(!save()){D.items=old;return}
 const was=F.id;close();paint();toast((was?'已修改':'已記下 '+ntd(rec.twd))+(rec.g&&gName(rec.g)?'，也分享到「'+gName(rec.g)+'」':''));
 gAfterSave(rec,prev);
});
$('bdDel').onclick=()=>{
 const it=D.items.find(x=>x.id==F.id);if(!it)return;
 if(!confirm('刪除這筆？\n'+dayLbl(it.date)+' '+CAT[it.cat][0]+' '+money(it.cur,it.amt)))return;
 const old=D.items.slice();
 D.items=D.items.filter(x=>x.id!=it.id);
 if(it.g)(D.gdel=D.gdel||[]).push({g:it.g,id:it.id});
 if(!save()){D.items=old;return}
 close();paint();gSync();
 toast('已刪除 '+CAT[it.cat][0]+' '+money(it.cur,it.amt)+(it.g?'（群組那邊也會刪掉）':''),()=>{D.items=old;if(it.g){D.gdel=(D.gdel||[]).filter(x=>!(x.g==it.g&&x.id==it.id));it.gs='wait'}save();paint();gSync()});
};

// ---------- 提示 ----------
let tt=null;
function toast(msg,undo){
 let t=$('bdToast');if(t)t.remove();clearTimeout(tt);
 t=document.createElement('div');t.id='bdToast';t.setAttribute('role','status');
 t.innerHTML='<span>'+esc(msg)+'</span>'+(undo?'<button type="button">復原</button>':'');
 document.body.appendChild(t);
 if(undo)t.querySelector('button').onclick=()=>{undo();t.remove();toast('已復原')};
 tt=setTimeout(()=>t.remove(),undo?10000:2500);
}

// ---------- 畫面 ----------
function report(){
 const f=D.sum.from,t=D.sum.to,n=Math.max(1,Math.floor(num(D.sum.n))||1);
 if($('bdFrom').value!==f)$('bdFrom').value=f;if($('bdTo').value!==t)$('bdTo').value=t;
 if(document.activeElement!==$('bdN'))$('bdN').value=D.sum.n||'';
 const lo=f&&t&&f>t?t:f,hi=f&&t&&f>t?f:t;
 const it=D.items.filter(x=>(!lo||x.date>=lo)&&(!hi||x.date<=hi));
 const tot=it.reduce((s,x)=>s+x.twd,0),per=v=>ntd(v/n);
 const range=(lo||hi)?((lo?shortDay(lo):'最早')+' 到 '+(hi?shortDay(hi):'最新')):'全部日期';
 if(!it.length){$('bdRep').innerHTML='<p class="note">'+range+'沒有記錄。</p>';return}
 const days=new Set(it.map(x=>x.date)).size;
 const bc={},bp={};it.forEach(x=>{bc[x.cat]=(bc[x.cat]||0)+x.twd;bp[x.pay]=(bp[x.pay]||0)+x.twd});
 const col=n>1;
 const row=(name,v,dot)=>'<tr><td>'+(dot?'<i class="dk" style="background:'+dot+'"></i>':'')+name+'</td><td>'+ntd(v)+'</td>'+(col?'<td>'+per(v)+'</td>':'')+'</tr>';
 const head=(name)=>'<tr><th>'+name+'</th><th>合計</th>'+(col?'<th>每人</th>':'')+'</tr>';
 let h='<div class="note">'+range+'，'+days+' 天、'+it.length+' 筆'+(col?'，'+n+' 人均分':'')+'</div>';
 h+='<div class="big">'+ntd(tot)+'</div>'+(col?'<div style="font-size:18px;font-weight:800;margin-top:4px">每人 '+per(tot)+'</div>':'');
 h+='<table>'+head('支付')+Object.keys(PAY).filter(k=>bp[k]).map(k=>row(PAY[k],bp[k])).join('')+'</table>';
 h+='<table>'+head('項目')+Object.keys(CAT).filter(k=>bc[k]).map(k=>row(CAT[k][0],bc[k],CAT[k][1])).join('')+'<tr class="g"><td>總計</td><td>'+ntd(tot)+'</td>'+(col?'<td>'+per(tot)+'</td>':'')+'</tr></table>';
 const sl=it.filter(x=>sp(x)>1).sort((a,b)=>a.date.localeCompare(b.date)||(a.created||a.at)-(b.created||b.at));
 if(sl.length){
  const st=sl.reduce((s,x)=>s+x.twd,0),sper=sl.reduce((s,x)=>s+x.twd/sp(x),0);
  h+='<h3 style="font-size:15px;margin:16px 0 0">單筆均分（'+sl.length+' 筆）</h3><table><tr><th>項目</th><th>金額</th><th>每人</th></tr>'+
   sl.map(x=>{const c=CAT[x.cat]||['其他','#888'];return '<tr><td><i class="dk" style="background:'+c[1]+'"></i>'+esc(x.note||c[0])+'<small>'+shortDay(x.date)+' · '+c[0]+' · '+sp(x)+' 人分</small></td><td>'+ntd(x.twd)+'</td><td>'+ntd(x.twd/sp(x))+'</td></tr>'}).join('')+
   '<tr class="g"><td>合計</td><td>'+ntd(st)+'</td><td>'+ntd(sper)+'</td></tr></table>';
 }
 const cashJ=it.filter(x=>x.pay=='cash'&&x.cur=='JPY').reduce((s,x)=>s+x.amt,0);
 // 有現金預算：整趟現金預算減掉所有現金花費（台幣），用目前匯率換回日圓，約略剩多少
 let yl='';const jr=twdPer('JPY');
 if(splitOn()&&D.bc>0&&jr>0){const lt=D.bc-D.items.filter(x=>x.pay=='cash').reduce((s,x)=>s+x.twd,0),y=Math.round(Math.abs(lt)/jr/100)*100;yl=lt>=0?'，約剩 <b style="color:var(--green)">'+money('JPY',y)+'</b>':'，<b style="color:var(--red)">約超過 '+money('JPY',y)+'</b>'}
 if(cashJ||yl)h+='<p class="note" style="margin:8px 0 0">日圓現金用掉 '+money('JPY',cashJ)+yl+'</p>';
 if(yl)h+='<p class="note" style="margin:2px 0 0">剩多少是整趟現金預算減掉所有現金花費，用目前匯率換成日圓，實際以換匯為準。</p>';
 if(col||sl.length)h+='<p class="note" style="margin:4px 0 0">'+(col?'上面的每人是總額除以 '+n+' 人。':'')+(sl.length?'單筆均分用每筆自己的人數。':'')+'每人金額四捨五入到元，加起來可能差 1–2 元。</p>';
 $('bdRep').innerHTML=h;
}
function paint(){
 const it=D.items,tot=it.reduce((s,x)=>s+x.twd,0);
 fab.textContent='＋ 記帳';
 fab.setAttribute('aria-label','記一筆花費，目前共 '+ntd(tot));
 let h='<div class="note">目前總花費（'+it.length+' 筆）</div><div class="big">'+ntd(tot)+'</div>';
 if(D.budget>0){
  const left=D.budget-tot,p=Math.min(100,tot/D.budget*100);
  const lt=(l)=>l>=0?'還剩 <b style="color:var(--green)">'+ntd(l)+'</b>':'<b style="color:var(--red)">超過 '+ntd(-l)+'</b>';
  if(splitOn()&&left>=0){
   // 總條也分兩色：綠＝現金用掉、藍＝信用卡用掉
   const uc=it.filter(x=>x.pay=='cash').reduce((s,x)=>s+x.twd,0),uk=it.filter(x=>x.pay=='card').reduce((s,x)=>s+x.twd,0);
   h+='<div class="bar" style="display:flex"><i style="width:'+(uc/D.budget*100).toFixed(1)+'%;background:#00a05a"></i><i style="width:'+(uk/D.budget*100).toFixed(1)+'%;background:#0a5cff"></i></div>';
  }else h+='<div class="bar"><i class="'+(left<0?'over':'')+'" style="width:'+p.toFixed(1)+'%"></i></div>';
  h+='<div class="note">總預算 '+ntd(D.budget)+'，'+lt(left)+(splitOn()&&left>=0?'（綠是現金、藍是信用卡）':'')+'</div>';
  if(splitOn()){
   // 現金、信用卡各一條：用了多少／預算／還剩
   [['cash','現金',D.bc],['card','信用卡',D.bk]].forEach(([k,n,b])=>{
    const used=it.filter(x=>x.pay==k).reduce((s,x)=>s+x.twd,0),l=b-used,pp=b>0?Math.min(100,used/b*100):(used>0?100:0);
    h+='<div class="bl '+k+'"><div class="bh">'+n+'<span>用了 '+ntd(used)+' / 預算 '+ntd(b)+'</span></div><div class="bar"><i class="'+(l<0?'over':'')+'" style="width:'+pp.toFixed(1)+'%"></i></div><div class="note">'+lt(l)+'</div></div>';
   });
  }else h+='<p class="note" style="margin:6px 0 0">想分開看現金和信用卡，到下面「匯率、預算和備份」按「設定預算」。</p>';
 }
 $('bdSum').innerHTML=h;
 report();
 // 依日期（新到舊），同一天內依記錄時間（新到舊）
 const days={};it.forEach(x=>(days[x.date]=days[x.date]||[]).push(x));
 const ks=Object.keys(days).sort().reverse();
 $('bdList').innerHTML=(ks.length?'<p class="note" style="margin:14px 0 0">點任一筆可以修改或刪除。</p>':'')+(ks.length?ks.map(k=>{
  const l=days[k].sort((a,b)=>(b.created||b.at)-(a.created||a.at)),st=l.reduce((s,x)=>s+x.twd,0);
  return '<div class="day"><span>'+dayLbl(k)+'</span><span>'+ntd(st)+'</span></div>'+l.map(x=>{const c=CAT[x.cat]||['其他','#888'];
   return '<button type="button" class="ent" data-be="'+x.id+'" aria-label="修改 '+esc(c[0]+' '+money(x.cur,x.amt))+'"><span class="dot" style="background:'+c[1]+'"></span><span class="t"><b>'+esc(x.note||c[0])+'</b><small>'+c[0]+' · '+(PAY[x.pay]||'')+(sp(x)>1?' · '+sp(x)+' 人分，每人 '+ntd(x.twd/sp(x)):'')+(x.g?' · 群組：'+esc(gName(x.g)||'已離開')+(x.p&&x.pn&&!(memCache(x.g)&&memCache(x.g).me==x.p)?'，'+esc(x.pn)+' 付':'')+(x.shn&&x.shn.length?'，'+esc(x.shn.join('、'))+' 分':'')+(x.gs=='ok'?'':x.gs=='gone'?'（沒分享）':'（等待上傳）'):'')+'</small></span><span class="a"><b>'+money(x.cur,x.amt)+'</b>'+(x.cur!='TWD'?'<small>≈ '+ntd(x.twd)+'</small>':'')+'</span></button>'}).join('');
 }).join(''):'<p class="empty" style="margin-top:12px">還沒有記錄。按「＋ 記一筆花費」或畫面下方的「＋ 記帳」，選貨幣、打金額，會自動換算台幣。</p>');
 const r=$('bdRate');
 if(r)r.textContent=rateBusy?'正在抓匯率…':R?'匯率來源 '+R.src+'，資料日期 '+R.day+'（'+Object.keys(R.r).filter(c=>c!='TWD').slice(0,3).map(c=>rateTxt(c,1/R.r[c])).join('；')+'）。刷卡實際金額以銀行帳單為準，通常還有約 1.5% 海外手續費。'+(rateErr?' 剛剛更新失敗，用的是上次存的匯率。':''):(rateErr?'抓不到匯率（可能沒網路）。外幣要自己在記帳時填匯率。':'還沒抓到匯率。');
}
sec.addEventListener('click',e=>{const b=e.target.closest('[data-be]');if(b)open(b.dataset.be)});
$('bdAdd').onclick=()=>open(null);
const setSum=()=>{D.sum={from:$('bdFrom').value,to:$('bdTo').value,n:$('bdN').value.replace(/[^0-9０-９]/g,'').slice(0,3)};save();report()};
$('bdFrom').addEventListener('change',setSum);$('bdTo').addEventListener('change',setSum);$('bdN').addEventListener('input',setSum);
sec.addEventListener('click',e=>{const b=e.target.closest('[data-bq]');if(!b)return;
 if(b.dataset.bq=='all'){$('bdFrom').value='';$('bdTo').value=''}else{$('bdFrom').value=today();$('bdTo').value=today()}setSum()});
fab.onclick=()=>open(null);
$('bdRefresh').onclick=()=>loadRates(true);
// 預算分現金、信用卡；總預算 = 兩個相加。舊版只有一個總預算的，打開時先放在現金，自己再分
function splitOn(){return typeof D.bc=='number'&&typeof D.bk=='number'}
function budTot(){const c=num($('bdBc').value||0),k=num($('bdBk').value||0);$('bdBt').textContent=ntd((c>0?c:0)+(k>0?k:0))}
$('bdBc').addEventListener('input',budTot);$('bdBk').addEventListener('input',budTot);
$('bdSetB').onclick=()=>{
 const sp=splitOn();
 $('bdBc').value=sp?(D.bc||''):(D.budget||'');$('bdBk').value=sp?(D.bk||''):'';
 $('bdBn').textContent=!sp&&D.budget>0?'原本的總預算 '+ntd(D.budget)+' 先放在現金，請改成實際的分配。':'';
 $('bdBe').textContent='';budTot();
 try{bud.showModal()}catch(e){bud.setAttribute('open','')}
};
const budClose=()=>{try{bud.close()}catch(e){bud.removeAttribute('open')}};
$('bdBx').onclick=budClose;
$('bdB0').onclick=()=>{D.budget=0;delete D.bc;delete D.bk;save();paint();budClose()};
$('bdBudF').addEventListener('submit',e=>{
 e.preventDefault();
 const c=$('bdBc').value.trim()?num($('bdBc').value):0,k=$('bdBk').value.trim()?num($('bdBk').value):0;
 if(!(c>=0)||!(k>=0)){$('bdBe').textContent='請填數字（沒有就留空）。';return}
 D.bc=Math.round(c);D.bk=Math.round(k);D.budget=D.bc+D.bk;
 if(!D.budget){delete D.bc;delete D.bk}
 save();paint();budClose();
});

// ---------- 匯出與備份 ----------
function dl(name,text,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();
 setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);
}
$('bdCsv').onclick=()=>{
 if(!D.items.length){alert('還沒有記錄可以匯出。');return}
 const q=s=>'"'+String(s==null?'':s).replace(/"/g,'""')+'"';
 const rows=[['日期','項目','支付','貨幣','金額','匯率(台幣)','台幣','均分人數','每人台幣','備註']].concat(D.items.slice().sort((a,b)=>a.date.localeCompare(b.date)||(a.created||a.at)-(b.created||b.at)).map(x=>[x.date,CAT[x.cat]?CAT[x.cat][0]:x.cat,PAY[x.pay]||x.pay,x.cur,x.amt,x.rate,x.twd,sp(x),Math.round(x.twd/sp(x)),x.note]));
 dl('旅費記帳-'+today()+'.csv','\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n'),'text/csv;charset=utf-8');
};
$('bdBak').onclick=()=>dl('旅費記帳備份-'+today()+'.json',JSON.stringify({app:'jfw-budget',v:1,saved:new Date().toISOString(),data:D}),'application/json');
$('bdRes').onclick=()=>$('bdFile').click();
$('bdFile').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  const j=JSON.parse(await f.text()),d=j&&j.app=='jfw-budget'?j.data:null;
  if(!d||!Array.isArray(d.items))throw 0;
  const ok=d.items.filter(x=>x&&x.id&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&CUR[x.cur]&&x.amt>0&&x.rate>0&&CAT[x.cat]&&PAY[x.pay]).map(x=>({id:String(x.id),date:x.date,cur:x.cur,amt:+x.amt,rate:+x.rate,twd:Math.round(x.amt*x.rate),pay:x.pay,cat:x.cat,note:String(x.note||'').slice(0,80),n:sp(x),city:String(x.city||''),at:+x.at||Date.now(),created:+x.created||+x.at||Date.now()}));
  const have=new Set(D.items.map(x=>x.id)),add=ok.filter(x=>!have.has(x.id));
  if(!confirm('備份檔裡有 '+ok.length+' 筆，其中 '+add.length+' 筆是這支手機沒有的。要加進來嗎？（不會刪掉現有的記錄）'))return;
  const old=D.items.slice();D.items=D.items.concat(add);if(!D.budget&&d.budget>0){D.budget=Math.round(d.budget);if(typeof d.bc=='number'&&typeof d.bk=='number'){D.bc=Math.round(d.bc);D.bk=Math.round(d.bk)}}
  if(!save()){D.items=old;return}
  paint();toast('已還原 '+add.length+' 筆');
 }catch(err){alert('這個檔案不是旅費記帳的備份檔。')}
};

paint();
loadRates(false);
setTimeout(gSync,1500);window.addEventListener('online',gSync);
// 群組費用裡自己記的那筆，手機沒有存（例如換過手機）時，用群組那份補回手機，才能修改或刪除
function adopt(x,gid){
 if(!x||!okId(String(x.client_id||''))||!CUR[x.cur]||!CAT[x.cat]||!PAY[x.pay])return null;
 let it=D.items.find(y=>y.id==x.client_id);if(it)return it.id;
 const now=Date.now();
 it={id:x.client_id,date:x.date,cur:x.cur,amt:+x.amt,rate:+x.rate,twd:Math.round(+x.amt*+x.rate),pay:x.pay,cat:x.cat,note:String(x.note||'').slice(0,80),n:Math.max(1,+x.n||1),city:'',at:now,created:x.created_at?new Date(x.created_at).getTime():now,g:gid,gs:'ok'};
 if(x.payer){it.p=x.payer;it.pn=x.payer_name||''}
 if(Array.isArray(x.share)&&x.share.length){it.sh=x.share.slice();it.shn=(x.share_names||[]).slice()}
 D.items.push(it);if(!save()){D.items=D.items.filter(y=>y!==it);return null}paint();return it.id;
}
window.JFW_BUDGET={get data(){return D},get rates(){return R},open,adopt,cats:CAT,pays:PAY,dialog:dlg};
})();
