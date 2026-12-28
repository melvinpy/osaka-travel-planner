// JAPAN FREE Walking：飛行中（用手機 GPS 看高度、速度、位置；飛航模式也能用）
// 地圖不用網路：台灣到日本的海岸線內建在這支檔案（Natural Earth 公共領域資料，簡化過）。
// 網頁開過一次就由 sw.js 存進手機，之後沒網路也打得開。
(function(){
'use strict';
const $=i=>document.getElementById(i);
const J=window.JFW||{};
const LAND=[[12110,1862,75,-32,19,3,11,16,7,1,5,-4,5,-14,-14,-26,-3,-40,9,-23,15,-12,2,-13,11,-6,-5,-12,-206,0,1,44,-6,20,24,87,21,9,29,2],[14491,4300,-28,-5,-43,2,-23,-9,-39,-28,-15,-18,-12,-34,-7,-8,-73,26,-66,32,-44,-3,-42,-21,-28,22,-23,0,-13,-12,-2,-15,20,-16,20,-1,42,-31,-15,-7,-34,8,-28,-30,-23,-10,-11,5,-4,11,11,33,-5,16,-16,12,-8,20,7,26,33,15,24,20,445,0],[14123,4137,23,3,-6,-30,3,-38,3,-11,34,-32,19,-50,-1,-36,-8,-32,-24,-14,-11,-21,-8,-36,-36,-6,-15,-19,-3,-20,11,-48,-4,-36,-3,-11,-24,-27,-16,-50,5,-17,25,-34,-23,-6,-18,-15,-4,-24,-7,-9,-29,-14,-14,-14,-8,1,-4,5,4,5,-1,29,27,29,-11,8,-16,-1,-6,-17,-12,-8,2,-9,7,-7,-6,-10,-21,15,-22,-2,-12,-13,-4,-31,-11,-14,-14,-8,-8,8,4,27,10,6,-18,9,-14,-3,-33,-36,-6,-13,-65,6,-48,-8,23,12,-1,7,-25,0,-7,6,-2,-11,-7,1,-2,25,5,6,-10,1,-11,-7,-16,-30,35,-25,-3,-11,-52,-14,-41,-62,-22,-7,-25,6,-32,46,-3,28,21,13,11,20,-6,3,-32,-2,-30,14,-49,-6,-28,-18,-52,-10,-31,-13,-12,3,-36,-8,-24,10,-11,-3,-7,-9,-9,-39,-41,21,-51,-10,-16,7,-15,-4,-3,28,11,13,35,2,91,61,44,40,22,9,35,5,11,-10,24,5,36,0,119,24,10,-3,-4,-13,10,-6,35,-3,22,11,20,16,-9,22,6,13,29,24,34,38,5,21,-3,25,12,18,48,14,2,-8,-44,-32,9,-9,3,-19,23,-9,9,2,17,18,81,27,31,25,26,37,47,26,16,40,28,38,11,35,13,18,2,21,-7,24,-25,6,17,10,10,24,-9,27,5,14,31,18,6,16,-2,15,7,7,24,-3,5,-31,7,-6,19,11,18,-6,11,11,1,22,-4,3,-40,-10,0,11,6,18,8,8,29,-14],[13436,3426,28,-3,3,-38,7,-3,-36,-21,-14,-17,-6,-19,-22,20,-33,6,-34,-15,-14,-28,-13,-10,-4,-14,-18,-9,-16,1,7,14,-21,2,-1,9,-6,5,8,23,-10,4,0,10,-38,-9,61,35,14,30,16,11,5,-1,14,-16,6,0,39,9,6,11,-4,11,11,0,24,11,13,1,28,-10],[13117,3360,20,-3,21,8,12,-5,1,-10,-17,-23,36,-2,-5,-13,10,-7,-4,-8,10,-5,-1,-4,-34,-41,-20,-59,0,-21,-12,-27,-27,4,-3,-6,6,-12,-41,-24,10,25,-9,31,10,4,-2,9,-12,1,-10,-16,-2,-16,10,-13,-5,-9,-39,11,-5,12,14,4,3,15,-13,17,0,32,20,13,25,40,-14,4,7,7,-2,10,-17,26,-14,9,-11,-8,5,-25,15,0,1,-15,-9,-2,-20,9,-28,-20,6,16,-14,15,-1,18,15,-17,16,-4,-9,17,-32,22,3,10,23,-2,-1,12,34,16,20,3,11,20,24,10,23,-6,11,-20,11,-7],[12101,2262,-11,-24,-6,-46,-10,4,-16,40,-26,19,-24,54,6,31,-1,25,50,83,41,55,33,13,8,9,14,3,26,-18,8,-13,-11,-15,1,-29,-22,-48,-21,-88,-10,-20,-29,-35],[14571,1876,-3,-3,-3,8,6,-5],[11423,2221,-10,8,12,-3,-2,-5],[12675,3434,2,-4,-8,1,-4,8,10,-5],[13435,3448,-10,-6,-7,10,15,1,4,-1,-2,-4],[14578,1808,-5,-2,8,11,3,-3,-6,-6],[12192,1889,-6,-7,-3,2,6,15,5,2,5,-5,-7,-7],[12125,1908,0,-6,-5,3,1,13,4,-10],[12152,1936,1,-9,-16,9,2,4,13,-4],[12196,2037,-5,-1,3,9,9,2,-7,-10],[12188,2078,-9,-8,6,14,3,-6],[14671,4374,-10,0,1,7,20,5,8,-6,-19,-6],[12429,2452,-6,-16,-9,-1,-6,9,13,2,9,13,-1,-7],[12389,2428,-21,4,7,3,2,6,16,-5,-4,-8],[12544,2474,-17,-1,1,14,16,-13],[12826,2665,-39,-21,3,-11,-11,-7,1,-11,-15,-6,8,34,22,16,-6,4,2,6,14,-5,5,3,15,21,8,-7,-7,-16],[12900,2772,-10,1,1,17,4,1,5,-19],[12945,2821,-8,-8,-21,12,53,27,2,-9,-25,-16,-1,-6],[12932,2810,-9,0,-4,9,13,-9],[13062,3026,-17,0,-6,13,11,8,14,-8,3,-2,-5,-11],[13096,3040,-9,-1,0,5,8,23,11,16,0,-19,-10,-24],[12867,3278,17,-2,5,-11,-14,-6,-6,1,-4,6,2,12],[13008,3223,-8,-4,-4,5,6,5,-4,6,3,17,16,2,3,-20,-12,-11],[13038,3242,-14,4,13,7,9,-1,-8,-10],[13337,3620,-13,-2,-5,5,2,6,9,5,7,-14],[13834,3782,-11,1,5,2,4,12,-7,2,0,9,25,24,-5,-24,13,-1,-8,-17,-16,-8],[13948,4208,-5,0,0,12,13,4,-8,-16],[13984,3306,-6,2,0,5,9,-4,-3,-3],[13946,3473,-1,-5,-6,1,-2,9,9,-5],[13493,3429,-11,-9,-9,1,-6,8,16,18,17,7,-9,-14,2,-11],[12908,3284,-8,11,11,18,7,-14,-10,-15],[12949,3322,-12,-4,9,15,11,3,-8,-14],[12980,3375,-7,-4,-6,3,5,12,6,-3,2,-8],[12928,3412,-7,-4,-2,7,2,17,13,-4,-6,-16],[12939,3435,-2,-4,-10,6,6,24,12,8,3,-15,-10,-12,1,-7],[13258,3412,-3,-4,-9,1,8,8,4,-5],[13227,3395,17,-4,-8,-6,-15,2,0,8,6,0],[11841,2452,2,-11,-13,3,-1,4,12,4],[11818,2450,-3,-6,-6,1,-1,5,2,5,8,-5],[12874,3480,-9,-6,-16,13,23,14,2,-21],[12807,3481,-2,-10,-7,-1,-4,7,-7,-4,-4,14,9,5,12,-4,3,-7],[12780,3462,-1,-4,-5,5,5,5,1,-6],[12633,3322,-9,-1,-7,10,17,15,36,9,20,-3,3,-8,-6,-10,-29,-10,-25,-2],[12623,3437,-6,-1,-6,4,1,4,13,12,9,-2,4,-4,-4,-7,-11,-6],[12652,3774,0,-14,-6,1,-9,16,4,5,11,-8],[12186,3149,-8,-3,-26,9,-18,9,-13,17,25,-5,12,-12,28,-15],[12230,2996,-28,5,-5,13,31,-7,4,-4,-2,-7],[12217,2968,-13,6,2,3,6,1,5,-10],[12240,2989,-3,-4,-4,8,7,2,0,-6],[11982,2546,-7,-5,-5,2,2,21,6,1,6,-6,-2,-13],[12972,3166,-3,-2,2,8,8,7,-7,-13],[12642,3649,-2,-6,-6,4,-2,14,10,-12],[12491,3954,-6,-3,0,5,8,5,-2,-7],[12125,2809,-12,-3,0,8,8,6,4,-11],[12617,3473,-5,-2,-11,16,7,4,9,-8,0,-10],[14219,2662,-8,10,5,-1,3,-9],[13092,3748,-5,-3,-6,6,9,4,2,-7],[11500,4300,1909,0,-38,-17,-55,-13,-10,2,-6,9,-14,-2,-15,9,-41,0,1,12,-79,0,-13,-18,-23,-19,-45,3,12,-14,-10,-19,-9,-6,-18,3,-22,-12,-6,-8,-17,-11,-32,-40,-1,-10,9,-19,-6,-18,3,-19,-3,-7,-37,-13,-23,-24,-41,-17,-19,-19,-21,-9,-33,-4,-10,-10,-30,-12,-4,-8,2,-24,-3,-8,-10,-1,-3,-16,40,-13,18,-18,36,-22,29,-50,72,-91,13,-53,-8,-42,1,-27,6,-4,11,4,-15,-55,-21,-32,-23,-8,-47,0,-9,-8,2,-15,-35,6,-5,9,-33,-7,-7,-6,10,-11,-2,-6,-9,-3,-11,15,-12,-2,-1,-8,9,-11,-16,-17,-15,9,9,11,-1,10,-22,-15,-13,-17,-15,7,-14,-11,-3,-8,-5,-1,-5,18,-22,18,4,5,22,-2,-5,6,12,6,-17,0,-13,33,20,35,12,7,-12,4,0,4,23,12,3,10,-10,5,4,9,-15,16,1,31,-6,21,-10,-4,-21,4,-2,8,6,10,27,14,29,-6,9,-13,11,12,-11,4,-12,21,4,10,-14,16,1,10,-10,17,7,6,-26,10,-17,-5,-8,-9,-7,13,-11,0,-17,12,-32,-26,-9,-1,-5,12,-32,9,26,13,-4,2,-52,5,18,10,1,11,19,22,24,11,24,2,-38,12,-1,6,25,42,-5,24,-26,6,-32,17,-5,-11,-9,-3,-8,17,-21,12,0,10,-24,-17,-35,-2,-11,6,-7,-9,-23,-3,-12,-7,-39,-9,-51,-23,-35,-32,-12,-5,-18,0,-5,-5,2,-8,-33,-6,-16,-8,-5,19,57,19,-5,11,19,17,-54,-1,-1,16,25,10,-5,11,5,9,28,11,39,41,7,14,2,4,-14,15,-28,15,-3,13,-10,-12,-56,5,-40,-31,-29,-36,-89,-33,-20,-15,-13,-19,-4,-15,-24,-23,-35,0,-33,-11,-26,16,-26,-10,-23,-44,11,-27,11,-11,24,-13,53,-9,26,4,14,-9,15,-34,-10,-6,-4,-31,16,-13,18,-6,47,2,13,9,-1,10,43,27,-5,6,49,15,30,-10,17,-13,17,-2,25,-12,32,-1,10,8,28,-12,33,-1,-10,-8,2,-14,-14,-11,7,-7,0,-5,-18,-12,-10,2,-8,11,-23,0,-88,-35,-24,2,9,-19,-12,2,-7,-5,-3,-24,-4,-4,-25,-8,-6,6,0,12,-15,-3,-9,-8,9,-10,10,-4,-23,-12,-7,-12,-26,-15,-29,-29,-8,-19,-13,-10,-5,-16,3,-10,15,0,23,-17,38,-13,31,-18,23,-63,37,-62,3,-18,-5,-18,49,-23,6,-6,0,-16,35,-22,11,-17,1,-12,-19,1,-33,15,-38,1,-18,16,-27,8,-48,-17,15,-3,31,11,22,-4,7,-16,27,-10,29,-23,31,-17,13,-16,9,-24,-46,-13,-42,-23,-10,-17,-8,-4,-37,4,-26,-15,30,6,14,-17,27,3,26,14,10,0,17,-7,25,-25,40,-11,-57,-39,18,3,20,12,5,-2,3,-12,-5,-35,-7,-1,-13,13,-19,-2,-8,-11,21,-12,2,-6,-4,-3,-10,1,12,-8,-3,-8,-15,-13,13,-35,-10,3,-24,-10,-5,13,-7,-2,-19,-29,-21,-3,8,-12,-24,-31,2,-17,-23,-25,-10,-6,-14,-21,-5,-22,-12,-8,-9,2,-6,24,-11,-12,-12,5,5,-16,14,-7,10,-22,-42,-28,-32,7,19,-17,29,5,3,-8,-11,-33,8,-20,-3,-2,-17,9,-24,-1,-1,-9,12,-13,-31,-2,-7,-8,5,-13,-5,-7,-27,-9,8,-9,-6,-13,-36,-5,-21,6,-8,-7,0,-8,-17,-1,4,-7,14,-2,4,-13,-22,-24,-10,0,-11,-17,-16,0,-4,-5,3,-5,-9,-15,-4,12,-4,0,-21,-13,-17,7,-5,-20,-23,-10,7,-7,-16,-10,-2,-17,-5,-6,-22,3,-9,-9,-31,-9,-21,5,-8,-3,-6,-10,-12,0,-18,10,-20,-11,0,2029],[12474,3798,-4,-6,-7,3,1,3,10,0]];
const ORG={TPE:['桃園',25.0797,121.2342],TSA:['松山',25.0697,121.5525],RMQ:['台中',24.2647,120.6206],KHH:['高雄',22.5771,120.35]};
const DST={KIX:['大阪 關西',34.4347,135.244],NRT:['東京 成田',35.772,140.3929],HND:['東京 羽田',35.5494,139.7798],FUK:['福岡',33.5859,130.451],OKA:['沖繩 那霸',26.1958,127.6459]};
const CITY2={osaka:'KIX',tokyo:'NRT',fukuoka:'FUK',okinawa:'OKA'};
const LS='jfw-flight';
let ST={};try{ST=JSON.parse(localStorage.getItem(LS)||'{}')||{}}catch(e){ST={}}
if(!ORG[ST.o])ST.o='TPE';if(!DST[ST.d])ST.d=CITY2[J.city]||'KIX';
const saveSt=()=>{try{localStorage.setItem(LS,JSON.stringify({o:ST.o,d:ST.d}))}catch(e){}};
const R=6371,rad=x=>x*Math.PI/180,deg=x=>x*180/Math.PI;
function hav(a,b){const dl=rad(b[0]-a[0]),dn=rad(b[1]-a[1]);const h=Math.sin(dl/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(h)))}
function brg(a,b){const y=Math.sin(rad(b[1]-a[1]))*Math.cos(rad(b[0])),x=Math.cos(rad(a[0]))*Math.sin(rad(b[0]))-Math.sin(rad(a[0]))*Math.cos(rad(b[0]))*Math.cos(rad(b[1]-a[1]));return (deg(Math.atan2(y,x))+360)%360}
function gc(a,b,f){const p1=rad(a[0]),l1=rad(a[1]),p2=rad(b[0]),l2=rad(b[1]);const d=hav(a,b)/R;if(d<1e-9)return a.slice();const A=Math.sin((1-f)*d)/Math.sin(d),B=Math.sin(f*d)/Math.sin(d);
 const x=A*Math.cos(p1)*Math.cos(l1)+B*Math.cos(p2)*Math.cos(l2),y=A*Math.cos(p1)*Math.sin(l1)+B*Math.cos(p2)*Math.sin(l2),z=A*Math.sin(p1)+B*Math.sin(p2);return [deg(Math.atan2(z,Math.hypot(x,y))),deg(Math.atan2(y,x))]}
const DIRS=['北','東北','東','東南','南','西南','西','西北'];const dirName=h=>DIRS[Math.round(h/45)%8];
// 海岸線解碼（經緯度×100，差分）
const RINGS=LAND.map(f=>{const r=[];let x=f[0],y=f[1];r.push([y/100,x/100]);for(let i=2;i<f.length;i+=2){x+=f[i];y+=f[i+1];r.push([y/100,x/100])}return r});

// ---------- 樣式 ----------
const css=document.createElement('style');
css.textContent=
'body[data-view=flight] #bdFab{display:none!important}'+
'#flight .fsel{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}#flight .fsel label{display:block;font-size:13px;color:var(--mute);margin-bottom:4px}#flight .fsel select{width:100%;min-height:44px}'+
'#flight .fbig{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}#flight .fbig div{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px}'+
'#flight .fbig small{display:block;font-size:13px;color:var(--mute)}#flight .fbig b{display:block;font-size:26px;line-height:1.2;font-variant-numeric:tabular-nums}#flight .fbig em{display:block;font-style:normal;font-size:13px;color:var(--mute);font-variant-numeric:tabular-nums}'+
'#flight canvas{display:block;width:100%;height:300px;border-radius:12px;border:1px solid var(--line);touch-action:manipulation}'+
'#flight .fact{display:flex;gap:8px;margin:10px 0}#flight .fact button{flex:1 1 0;min-width:0;min-height:48px;padding:0 6px;font-size:15px;font-weight:700}'+
'#flight .ftest{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:8px 0;font-size:14px}#flight .ftest[hidden]{display:none}#flight .ftest b{font-size:16px}#flight .ftest table{border-collapse:collapse;margin-top:6px;width:100%}#flight .ftest td{padding:3px 0;vertical-align:top}#flight .ftest td:first-child{color:var(--mute);width:6em}#flight .ftest .ok{color:#047857}#flight .ftest .ng{color:#c2410c}'+
'#flight .fmsg{font-size:14px;color:var(--mute);margin:6px 0;min-height:1.4em}#flight .fmsg.warn{color:#c2410c}'+
'#flight .fdemo{background:#fff4d6;color:#7a4b00;border-radius:10px;padding:8px 12px;font-size:14px;margin:8px 0}#flight .fdemo[hidden]{display:none}'+
'#flight .foff{font-size:13px;color:var(--mute);margin:8px 0 0}#flight .foff.ok{color:#047857}'+
'#flight details{margin-top:12px;font-size:14px}#flight details summary{cursor:pointer;font-weight:700}#flight details ul{padding-left:20px;margin:8px 0;line-height:1.6}';
document.head.appendChild(css);

// ---------- 區塊 ----------
const opt=(o,sel)=>Object.entries(o).map(([k,v])=>'<option value="'+k+'"'+(k==sel?' selected':'')+'>'+v[0]+'</option>').join('');
const sec=document.createElement('section');sec.id='flight';sec.style.marginTop='22px';
sec.innerHTML='<h2>飛行中</h2>'+
 '<div class="fsel"><div><label for="fO">出發</label><select id="fO">'+opt(ORG,ST.o)+'</select></div><div><label for="fD">目的地</label><select id="fD">'+opt(DST,ST.d)+'</select></div></div>'+
 '<div class="fdemo" id="fDemoTag" hidden>示範中：這是模擬的一段航線，不是你現在的位置。</div>'+
 '<div class="fbig"><div><small>高度</small><b id="fAlt">—</b><em id="fAltFt">&nbsp;</em></div><div><small>速度</small><b id="fSpd">—</b><em id="fDir">&nbsp;</em></div>'+
 '<div><small>離目的地</small><b id="fRem">—</b><em id="fEta">&nbsp;</em></div><div><small>已飛</small><b id="fPct">—</b><em id="fAcc">&nbsp;</em></div></div>'+
 '<canvas id="fMap" aria-label="航線地圖"></canvas>'+
 '<p class="fmsg" id="fMsg" role="status"></p>'+
 '<div class="fact"><button type="button" id="fGo">開始定位</button><button type="button" id="fDemo">示範</button><button type="button" id="fTestB">測試 GPS</button></div>'+
 '<div class="ftest" id="fTest" hidden></div>'+
 '<p class="foff" id="fOff"></p>'+
 '<details><summary>怎麼用</summary><ul>'+
 '<li>起飛前一天內，用 <b>Safari</b> 打開這頁一次，網頁就會存進手機。</li>'+
 '<li>上飛機開飛航模式後，再用 Safari 打開網站，按 ☰ 選「飛行中」，按「開始定位」。</li>'+
 '<li>手機放窗邊比較收得到衛星，第一次可能要等幾分鐘；走道座位可能收不到。</li>'+
 '<li>高度是 GPS 算的，大約會差幾十公尺。</li>'+
 '<li>定位時螢幕會保持亮著；螢幕關掉或切到別的 App，定位就會停。</li>'+
 '<li>主畫面圖示打開的網頁 App 目前 iPhone 不給定位，請用 Safari。</li></ul></details>';
const anchor=$('diary')||$('airport');if(anchor)anchor.parentNode.insertBefore(sec,anchor.nextSibling);else document.body.appendChild(sec);

// ---------- 狀態 ----------
let pos=null,alt=null,altAcc=null,spd=null,hdg=null,acc=null,lastT=0,trail=[],watch=null,startT=0,hintT=null,demo=null,wake=null;
const O=()=>{const a=ORG[ST.o];return [a[1],a[2]]},D=()=>{const a=DST[ST.d];return [a[1],a[2]]};
const fmt=n=>Math.round(n).toLocaleString('en-US');
function msg(t,warn){const m=$('fMsg');m.textContent=t||'';m.classList.toggle('warn',!!warn)}
function show(){
 $('fAlt').textContent=alt==null?'—':fmt(alt)+' 公尺';
 $('fAltFt').textContent=alt==null?(pos&&!demo?'這支手機沒給高度':'\u00a0'):fmt(alt*3.28084)+' 英尺'+(altAcc?' · ±'+fmt(altAcc)+' 公尺':'');
 $('fSpd').textContent=spd==null?'—':fmt(spd*3.6)+' km/h';
 $('fDir').textContent=hdg==null?'\u00a0':'往'+dirName(hdg)+' '+Math.round(hdg)+'°';
 if(pos){const rem=hav(pos,D()),tot=hav(O(),D());$('fRem').textContent=fmt(rem)+' km';
  $('fPct').textContent=Math.max(0,Math.min(100,Math.round((1-rem/tot)*100)))+'%';
  $('fEta').textContent=spd&&spd>40?'約 '+(m=>m>=60?Math.floor(m/60)+' 小時 '+(m%60)+' 分':m+' 分')(Math.round(rem/(spd*3.6)*60)):'\u00a0';
 }else{$('fRem').textContent=fmt(hav(O(),D()))+' km';$('fPct').textContent='—';$('fEta').textContent='全程直線距離'}
 $('fAcc').textContent=acc!=null&&!demo?'位置誤差 ±'+fmt(acc)+' 公尺':'\u00a0';
 draw();
}

// ---------- 招財貓機長的飛機（從上往下看，機頭朝上） ----------
const PLANE='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'+
 '<g stroke="#2a1d16" stroke-width="1.2" stroke-linejoin="round">'+
 '<path d="M3 37 32 27 61 37 61 42 32 36 3 42Z" fill="#e6261f"/>'+
 '<path d="M19 58 32 52 45 58 45 61.5 32 57.5 19 61.5Z" fill="#e6261f"/>'+
 '<path d="M32 6C38 6 39.5 14 39.5 30 39.5 46 37 58 32 60 27 58 24.5 46 24.5 30 24.5 14 26 6 32 6Z" fill="#ff4a3d"/>'+
 '<path d="M29 41Q24 46 26 52Q28 47 32 45Q30 50 33 54Q34 47 35 42Z" fill="#ffb400" stroke-width=".9"/>'+
 '<path d="M25.6 21 24 13.4 30 17.4ZM38.4 21 40 13.4 34 17.4Z" fill="#fff"/>'+
 '<path d="M38.6 19.6 39.4 15.2 35.6 17.8Z" fill="#f08300" stroke="none"/>'+
 '<circle cx="32" cy="25" r="8.4" fill="#fff"/>'+
 '<path d="M36.4 18.6Q40.4 21 40.2 25.6Q37.6 23 35.4 22.6Z" fill="#f08300" stroke="none"/>'+
 '<path d="M23.8 22.4Q32 18.6 40.2 22.4" fill="none" stroke="#0a5cff" stroke-width="2"/>'+
 '<circle cx="28.6" cy="20.8" r="2.2" fill="#bfe3ff" stroke="#0a5cff" stroke-width="1"/><circle cx="35.4" cy="20.8" r="2.2" fill="#bfe3ff" stroke="#0a5cff" stroke-width="1"/>'+
 '</g><rect x="22" y="3.6" width="20" height="2.4" rx="1.2" fill="#555"/><circle cx="32" cy="5" r="1.8" fill="#2a1d16"/></svg>';
const PIMG=new Image();PIMG.onload=()=>draw();PIMG.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(PLANE);

// ---------- 地圖（canvas，不用網路） ----------
const cv=$('fMap');
function draw(){
 const dpr=window.devicePixelRatio||1,w=cv.clientWidth||320,h=cv.clientHeight||300;if(!w)return;
 if(cv.width!=Math.round(w*dpr)||cv.height!=Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
 const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
 const dark=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches;
 const pts=[O(),D()].concat(pos?[pos]:[]);
 let la0=Math.min(...pts.map(p=>p[0]))-1.2,la1=Math.max(...pts.map(p=>p[0]))+1.2,lo0=Math.min(...pts.map(p=>p[1]))-1.5,lo1=Math.max(...pts.map(p=>p[1]))+1.5;
 const k=Math.cos(rad((la0+la1)/2));let sw=(lo1-lo0)*k,sh=la1-la0;
 if(sw/sh>w/h){const nh=sw*h/w,c=(la0+la1)/2;la0=c-nh/2;la1=c+nh/2;sh=nh}else{const nw=sh*w/h,c=(lo0+lo1)/2;lo0=c-nw/k/2;lo1=c+nw/k/2;sw=nw}
 const X=lo=>(lo-lo0)*k/sw*w,Y=la=>(la1-la)/sh*h;
 g.fillStyle=dark?'#0f2233':'#cfe3f5';g.fillRect(0,0,w,h);
 g.fillStyle=dark?'#26372b':'#f3eee2';g.strokeStyle=dark?'#4a5d4f':'#b8ab92';g.lineWidth=1;
 RINGS.forEach(r=>{g.beginPath();r.forEach((p,i)=>{const x=X(p[1]),y=Y(p[0]);i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath();g.fill();g.stroke()});
 // 航線
 g.setLineDash([6,6]);g.strokeStyle=dark?'#9ab':'#3a4a5a';g.lineWidth=2;g.beginPath();
 for(let i=0;i<=40;i++){const p=gc(O(),D(),i/40);i?g.lineTo(X(p[1]),Y(p[0])):g.moveTo(X(p[1]),Y(p[0]))}g.stroke();g.setLineDash([]);
 // 走過的路
 if(trail.length>1){g.strokeStyle='#e6261f';g.lineWidth=3;g.beginPath();trail.forEach((p,i)=>i?g.lineTo(X(p[1]),Y(p[0])):g.moveTo(X(p[1]),Y(p[0])));g.stroke()}
 // 機場
 const ap=(p,n)=>{const x=X(p[1]),y=Y(p[0]);g.fillStyle='#0a5cff';g.beginPath();g.arc(x,y,5,0,7);g.fill();g.font='600 13px system-ui,sans-serif';g.fillStyle=dark?'#eef1f5':'#14171c';
  const tw=g.measureText(n).width;g.fillText(n,Math.min(w-tw-4,Math.max(4,x+8)),y<18?y+16:y-8)};
 ap(O(),ORG[ST.o][0]);ap(D(),DST[ST.d][0]);
 // 飛機
 if(pos){const x=X(pos[1]),y=Y(pos[0]),a=rad(hdg==null?brg(pos,D()):hdg);g.save();g.translate(x,y);g.rotate(a);
  if(PIMG.complete&&PIMG.naturalWidth){g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=4;g.shadowOffsetY=2;g.drawImage(PIMG,-22,-22,44,44)}
  else{g.fillStyle='#e6261f';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(0,-12);g.lineTo(8,9);g.lineTo(0,5);g.lineTo(-8,9);g.closePath();g.stroke();g.fill()}
  g.restore()}
}
window.addEventListener('resize',()=>{if(document.body.dataset.view=='flight')draw()});

// ---------- GPS ----------
async function keepAwake(){try{if('wakeLock' in navigator&&!wake){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null})}}catch(e){}}
function dropAwake(){try{wake&&wake.release()}catch(e){}wake=null}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible'&&(watch!=null||demo))keepAwake()});
function onFix(p){
 const c=p.coords,np=[c.latitude,c.longitude],t=p.timestamp||Date.now();
 if(pos&&lastT&&t>lastT){const dt=(t-lastT)/1000,dd=hav(pos,np)*1000;
  if(c.speed==null||isNaN(c.speed))spd=dt>=2?dd/dt:spd;if((c.heading==null||isNaN(c.heading))&&dd>30)hdg=brg(pos,np)}
 if(c.speed!=null&&!isNaN(c.speed)&&c.speed>=0)spd=c.speed;
 if(c.heading!=null&&!isNaN(c.heading)&&(spd==null||spd>1))hdg=c.heading;
 alt=c.altitude==null||isNaN(c.altitude)?null:c.altitude;altAcc=c.altitudeAccuracy||null;acc=c.accuracy||null;
 pos=np;lastT=t;trail.push(np);if(trail.length>2000)trail.splice(0,trail.length-2000);
 clearTimeout(hintT);msg('收到衛星訊號，'+new Date(t).toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})+' 更新');show();
}
function onErr(e){
 if(e.code==1){stop();msg(navigator.standalone?'主畫面的網頁 App 目前 iPhone 不給定位，請改用 Safari 打開這個網站。':'沒有定位權限。到「設定 > 隱私權與安全性 > 定位服務 > Safari 網站」改成「使用 App 期間」，再按一次「開始定位」。',true);return}
 if(!pos)msg('還沒收到衛星訊號，繼續找中。手機放窗邊比較快。',true);
}
function start(){
 if(demo)stopDemo();
 if(!('geolocation' in navigator)){msg('這個瀏覽器沒辦法定位。',true);return}
 trail=[];pos=null;alt=spd=hdg=acc=null;lastT=0;startT=Date.now();show();
 msg('找衛星中…手機放窗邊比較快，第一次可能要幾分鐘。');
 try{watch=navigator.geolocation.watchPosition(onFix,onErr,{enableHighAccuracy:true,maximumAge:0,timeout:180000})}catch(e){msg('定位沒有啟動，再按一次試試。',true);return}
 clearTimeout(hintT);hintT=setTimeout(()=>{if(!pos)msg('還沒收到衛星訊號。手機貼近窗戶、不要放包包裡；走道座位可能收不到。',true)},30000);
 keepAwake();$('fGo').textContent='停止定位';
}
function stop(){if(watch!=null){try{navigator.geolocation.clearWatch(watch)}catch(e){}}watch=null;clearTimeout(hintT);dropAwake();$('fGo').textContent='開始定位'}
$('fGo').onclick=()=>{if(watch!=null){stop();msg('已停止定位。')}else start()};

// ---------- 測試 GPS（在地面先確認收不收得到訊號） ----------
let testing=null;
$('fTestB').onclick=()=>{
 const box=$('fTest');box.hidden=false;
 if(!('geolocation' in navigator)){box.innerHTML='<b class="ng">✕ 這個瀏覽器沒辦法定位</b>';return}
 if(testing)return;
 const t0=Date.now();box.innerHTML='<b>測試中…</b> <span id="fTsec">0</span> 秒（最多等 60 秒）';
 const tick=setInterval(()=>{const s=$('fTsec');if(s)s.textContent=Math.round((Date.now()-t0)/1000)},1000);
 testing=true;$('fTestB').disabled=true;
 const done=()=>{clearInterval(tick);testing=null;$('fTestB').disabled=false};
 navigator.geolocation.getCurrentPosition(p=>{done();const c=p.coords,sec=Math.round((Date.now()-t0)/1000);
  const good=c.accuracy<=50;
  box.innerHTML='<b class="'+(good?'ok':'ng')+'">'+(good?'✓ 收到衛星訊號':'△ 有收到位置，但不太準')+'</b>'+
   '<table><tr><td>花了</td><td>'+sec+' 秒</td></tr>'+
   '<tr><td>位置誤差</td><td>±'+fmt(c.accuracy)+' 公尺'+(good?'':'（可能是用 Wi-Fi 或基地台估的，到戶外再試）')+'</td></tr>'+
   '<tr><td>高度</td><td>'+(c.altitude==null||isNaN(c.altitude)?'這次沒給高度（室內常這樣，到戶外再試）':fmt(c.altitude)+' 公尺'+(c.altitudeAccuracy?' ±'+fmt(c.altitudeAccuracy)+' 公尺':''))+'</td></tr>'+
   '<tr><td>座標</td><td>'+c.latitude.toFixed(5)+', '+c.longitude.toFixed(5)+'</td></tr>'+
   '<tr><td>時間</td><td>'+new Date(p.timestamp||Date.now()).toLocaleTimeString('zh-TW',{hour12:false})+'</td></tr></table>';
 },e=>{done();
  box.innerHTML='<b class="ng">✕ '+(e.code==1?(navigator.standalone?'主畫面的網頁 App 目前 iPhone 不給定位，請改用 Safari。':'沒有定位權限。到「設定 > 隱私權與安全性 > 定位服務 > Safari 網站」改成「使用 App 期間」。'):e.code==3?'60 秒內沒收到衛星訊號。到戶外或窗邊再試一次。':'沒拿到位置，再試一次。')+'</b>';
 },{enableHighAccuracy:true,maximumAge:0,timeout:60000});
};

// ---------- 示範 ----------
function stopDemo(){if(demo){clearInterval(demo.iv);demo=null}$('fDemoTag').hidden=true;$('fDemo').textContent='示範';dropAwake()}
$('fDemo').onclick=()=>{
 if(demo){stopDemo();pos=null;trail=[];alt=spd=hdg=null;show();msg('示範結束。');return}
 stop();trail=[];const T=60,t0=Date.now();demo={};$('fDemoTag').hidden=false;$('fDemo').textContent='結束示範';msg('');
 const ease=x=>x<.5?2*x*x:1-2*(1-x)*(1-x);
 const step=()=>{const t=Math.min(1,(Date.now()-t0)/1000/T),f=ease(t);const np=gc(O(),D(),f);
  hdg=pos?brg(pos,np):brg(O(),D());pos=np;trail.push(np);
  alt=t<.2?11000*(t/.2):t>.8?11000*((1-t)/.2):11000+Math.sin(t*20)*60;
  spd=(t<.15?850*(t/.15):t>.85?250+600*((1-t)/.15):850)/3.6;altAcc=null;acc=null;show();
  if(t>=1){clearInterval(demo.iv);demo.iv=null;msg('示範到了目的地。按「結束示範」回到一般畫面。')}};
 demo.iv=setInterval(step,400);step();keepAwake();
};
$('fO').onchange=e=>{ST.o=e.target.value;saveSt();trail=[];show()};
$('fD').onchange=e=>{ST.d=e.target.value;saveSt();trail=[];show()};

// ---------- 存進手機（離線） ----------
async function offline(){
 const el=$('fOff');
 if(!('serviceWorker' in navigator)||!window.caches){el.textContent='這個瀏覽器不能把網頁存進手機，飛航模式下可能打不開。';return}
 try{
  const reg=await navigator.serviceWorker.register('sw.js',{scope:'./'});await navigator.serviceWorker.ready;
  const has=async()=>{try{const c=await caches.open('jfw-offline-v1');return !!(await c.match(reg.scope))}catch(e){return false}};
  if(await has()){el.textContent='這頁已經存進手機，飛航模式下也打得開。';el.classList.add('ok')}else el.textContent='正在把網頁存進手機…';
  const urls=[location.href.split('#')[0]].concat((performance.getEntriesByType?performance.getEntriesByType('resource'):[]).map(r=>r.name));
  const sw=reg.active||navigator.serviceWorker.controller;
  if(sw&&navigator.onLine!==false)sw.postMessage({type:'jfw-cache',urls});
 }catch(e){el.textContent='沒能把網頁存進手機，飛航模式下可能打不開。'}
}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{const d=e.data||{};if(d.type=='jfw-cached'&&d.n>0){const el=$('fOff');el.textContent='這頁已經存進手機，飛航模式下也打得開。';el.classList.add('ok')}});
setTimeout(offline,3000);

// 從選單打開時畫地圖（隱藏時量不到大小）
document.addEventListener('click',ev=>{if(ev.target.closest&&ev.target.closest('[data-navgo="flight"]'))setTimeout(show,60)},true);
show();
})();
