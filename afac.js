// JAPAN FREE Walking：機場設施導航（福岡機場國際線航廈 1F–4F）
// 第一次從 ☰ 選單打開時才載入。資料都在這支檔案裡，不用網路，飛航模式也能用。
// 航廈外框參考 OpenStreetMap（© OpenStreetMap contributors，ODbL）；設施位置是看官網樓層圖人工判讀、換算成公尺的約略位置，
// 只取「哪裡有什麼」的位置，圖示和畫法都是自己的，沒有使用官網的圖。
(function(){
'use strict';
if(window.JFW_AFAC)return;
const $=i=>document.getElementById(i);
const D={"origin":{"lon":130.444,"lat":33.585,"nx":-127.532,"ny":383.093,"ang":-60.44057,"lat0":33.585},"floors":[{"id":"1F","outline":[[97.8,-54.9],[523.4,-54.9],[523.4,-163.5],[337.3,-163.5],[337.3,-132.8],[173.0,-132.8],[173.0,-95.5],[138.4,-95.5],[138.4,-83.6],[97.8,-83.6]],"land":[[314.9,-94.7],[523.4,-94.7],[523.4,-163.5],[337.3,-163.5],[337.3,-132.8],[314.9,-132.8]],"staff":[[97.8,-54.9],[256.5,-54.9],[256.5,-132.8],[173.0,-132.8],[173.0,-95.5],[138.4,-95.5],[138.4,-83.6],[97.8,-83.6]],"boxes":[{"label":"巴士候機室（出發用，從 3F 下來・位置示意）","inset":1,"poly":[[66.2,-8.1],[192.1,-8.1],[192.1,-43.8],[66.2,-43.8]]}],"pts":[["gate",77.8,-10.4,"出發巴士505"],["gate",100.5,-10.4,"出發巴士504"],["gate",123.5,-10.4,"出發巴士503"],["gate",146.7,-10.4,"出發巴士502"],["gate",167.9,-10.4,"出發巴士501"],["toilet",100.8,-34.4],["toilet",266.9,-90.4],["toilet",383.1,-104.9],["toilet",490.9,-79.1],["toilet",495.0,-102.0],["smoking",91.3,-34.0],["escalator",174.8,-28.4],["escalator",272.9,-76.6],["escalator",364.5,-115.2],["escalator",416.4,-120.1],["escalator",467.2,-115.2],["elevator",181.6,-28.4],["elevator",272.9,-81.1],["elevator",420.7,-129.1],["elevator",439.1,-129.1],["shop",308.7,-88.1],["shop",387.8,-155.3],["shop",464.7,-102.0],["shop",456.7,-144.7],["shop",376.5,-110.2],["departure",427.3,-89.7,"海關・入境出口"],["info",432.0,-142.2],["luggage",392.1,-107.0],["luggage",506.4,-117.4],["luggage",394.5,-163.1],["luggage",456.5,-163.5],["money",414.0,-96.9],["money",406.0,-125.8],["money",415.0,-154.3],["money",413.2,-163.1],["money",448.5,-150.2],["restaurant",428.9,-157.4],["restaurant",465.7,-159.4],["transit",334.0,-147.5,"接駁巴士5（往國內線・地鐵）"],["transit",371.4,-173.8,"市區巴士6・7"],["transit",402.1,-173.8,"市區巴士8"],["transit",425.8,-173.8,"高速巴士9"],["transit",450.4,-173.8,"高速巴士10"],["transit",478.0,-173.8,"高速巴士11"],["transit",310.1,-188.1,"計程車"]]},{"id":"2F","outline":[[19.1,9.1],[677.6,9.1],[677.6,-7.7],[523.0,-7.7],[523.0,-120.9],[212.3,-120.9],[212.3,-69.2],[165.8,-69.2],[165.8,-7.7],[19.1,-7.7]],"land":[],"boxes":[{"label":"1F↔3F 手扶梯（2F 不能進出）","poly":[[359.1,-96.5],[416.9,-96.5],[416.9,-115.2],[359.1,-115.2]]}],"pts":[["escalator",29.2,9.1],["escalator",45.6,9.1],["escalator",74.9,9.1],["escalator",111.2,9.1],["escalator",137.2,9.1],["escalator",192.1,-0.6],["escalator",235.0,-11.2],["escalator",267.2,-0.6],["escalator",335.8,-0.6],["escalator",381.0,-0.6],["escalator",526.3,-0.8],["escalator",557.2,-0.8],["escalator",272.9,-65.1],["escalator",364.3,-103.7],["escalator",413.4,-103.7],["elevator",29.2,4.4],["elevator",45.6,4.4],["elevator",74.9,4.4],["elevator",111.2,4.4],["elevator",137.2,4.4],["elevator",207.9,-0.6],["elevator",300.0,-0.6],["elevator",357.3,-0.6],["elevator",542.0,-0.8],["elevator",272.9,-69.4],["toilet",133.6,-7.1],["toilet",225.4,-16.6],["toilet",390.0,-9.8],["toilet",463.9,-10.8],["departure",279.7,-48.9,"入境審查"],["departure",299.1,-12.9,"轉機通道"]]},{"id":"3F","outline":[[-1.2,-0.4],[407.8,-5.9],[410.9,16.9],[453.9,16.9],[456.9,-6.5],[558.2,-7.7],[558.2,-56.9],[524.4,-56.9],[524.4,-132.0],[195.6,-132.0],[141.9,-93.8],[141.9,-29.3],[-1.2,-29.3]],"land":[[334.0,-46.3],[527.1,-46.3],[527.1,-56.9],[524.4,-56.9],[524.4,-132.0],[334.0,-132.0]],"pts":[["toilet",34.4,-25.4],["toilet",82.7,-25.4],["toilet",149.5,-30.7],["toilet",299.4,-26.6],["toilet",323.0,-27.4],["toilet",397.8,-32.3],["toilet",392.1,-57.3],["toilet",464.5,-59.0],["toilet",510.3,-60.6],["elevator",29.6,-9.4],["elevator",45.3,-9.4],["elevator",75.2,-7.2],["elevator",110.9,-7.3],["elevator",137.2,-7.3],["elevator",208.2,-11.8],["elevator",220.7,-28.2],["elevator",329.2,-11.8],["elevator",356.9,-11.8],["elevator",438.6,-3.6],["elevator",541.8,-12.2],["elevator",420.7,-129.5],["elevator",439.1,-129.5],["escalator",29.2,-5.1],["escalator",45.7,-5.1],["escalator",110.9,-2.8],["escalator",137.2,-2.8],["escalator",192.1,-12.2],["escalator",235.0,-28.2],["escalator",297.0,-12.2],["escalator",335.6,-11.8],["escalator",380.6,-12.2],["escalator",526.3,-12.2],["escalator",557.2,-12.2],["escalator",437.5,-73.3],["escalator",442.0,-73.3],["escalator",413.4,-119.7],["escalator",413.4,-124.2],["escalator",447.7,-119.3],["restaurant",89.2,-2.8],["restaurant",165.8,-47.9],["restaurant",148.9,-53.5],["restaurant",158.4,-62.7],["restaurant",187.0,-66.0],["restaurant",147.7,-74.0],["restaurant",163.4,-75.6],["restaurant",175.1,-80.6],["restaurant",185.8,-81.5],["restaurant",371.5,-70.1],["restaurant",395.0,-68.8],["restaurant",519.7,-34.0],["shop",116.7,-24.1],["shop",37.0,-23.3],["shop",230.2,-36.4],["shop",263.4,-72.4],["shop",223.1,-106.1],["shop",429.7,9.1],["shop",401.9,-11.0],["shop",351.8,-32.3],["shop",361.4,-32.3],["shop",372.3,-32.3],["shop",415.7,-32.3],["shop",422.4,-32.3],["shop",428.9,-32.3],["shop",442.7,-32.3],["shop",457.5,-10.9],["shop",457.5,-32.3],["shop",463.3,-32.3],["shop",469.0,-32.3],["shop",474.7,-32.3],["shop",500.9,-32.3],["shop",469.0,-70.1],["shop",479.6,-70.1],["shop",491.9,-70.1],["smoking",138.4,-24.1],["smoking",523.0,-124.2],["info",395.4,-124.6],["luggage",424.7,-77.0],["money",217.1,-15.9],["money",472.9,-15.9],["money",511.1,-68.8],["money",518.1,-68.8],["departure",331.4,-87.7,"安檢・出境審查"],["checkin",355.7,-98.8,"A/B"],["checkin",377.8,-98.8,"C/D"],["checkin",399.5,-98.8,"E/F"],["checkin",458.0,-98.8,"G/H"],["checkin",477.2,-98.8,"J/K"],["checkin",499.3,-98.8,"L/M"],["checkin",430.4,-97.9,"自助托運"],["gate",22.1,-10.2,"50A"],["gate",52.5,-10.2,"50B"],["gate",66.8,-10.2,"51A"],["gate",116.9,-10.2,"51B"],["gate",130.0,-10.2,"52A"],["gate",199.8,-10.2,"52B"],["gate",314.9,-10.2,"53"],["gate",346.3,-10.2,"54"],["gate",367.5,-10.2,"55"],["gate",532.8,-10.2,"56"],["gate",549.8,-10.2,"57"],["via",227.8,-29.9,"往 1F 巴士候機室"]]},{"id":"4F","outline":[[313.7,-3.0],[402.2,-3.0],[399.7,23.4],[446.0,23.4],[442.9,-3.0],[520.6,-3.0],[520.6,-32.5],[436.5,-32.5],[430.2,-83.7],[415.3,-83.7],[406.4,-32.5],[313.7,-32.5]],"land":[[313.7,-3.0],[402.2,-3.0],[399.7,23.4],[446.0,23.4],[442.9,-3.0],[520.6,-3.0],[520.6,-32.5],[436.5,-32.5],[430.2,-83.7],[415.3,-83.7],[406.4,-32.5],[313.7,-32.5]],"all":1,"pts":[["toilet",330.4,-26.5],["toilet",356.6,-26.5],["toilet",484.1,-26.5],["toilet",502.8,-26.5],["elevator",431.1,2.4],["elevator",417.2,-71.3],["escalator",430.2,-71.3],["escalator",434.9,-71.3],["shop",376.6,-18.2],["shop",429.8,-27.4]]}]};
const CAT=[['toilet','廁所','#db2777'],['elevator','電梯','#2563eb'],['escalator','手扶梯','#0891b2'],['restaurant','餐廳','#ea580c'],['shop','商店','#9333ea'],['smoking','吸菸區','#64748b'],['info','詢問處','#16a34a'],['luggage','置物櫃／行李寄放','#a16207'],['money','ATM／換錢','#ca8a04'],['departure','出入境閘口','#dc2626'],['checkin','報到櫃台','#0f766e'],['gate','登機口','#1d4ed8'],['transit','大眾交通','#0369a1']];
const CC={};CAT.forEach(c=>CC[c[0]]={n:c[1],c:c[2]});
const FL=D.floors,LV={};FL.forEach((f,i)=>LV[f.id]=i);
const GAP=125;                       // 立體圖裡每層之間畫多高（公尺，故意拉開才看得清楚）
const O=D.origin,A=O.ang*Math.PI/180,UX=Math.cos(A),UY=Math.sin(A),KX=111320*Math.cos(O.lat0*Math.PI/180),KY=110540;
function ll2uv(lat,lon){const dx=(lon-O.lon)*KX-O.nx,dy=(lat-O.lat)*KY-O.ny;return [dx*UX+dy*UY,-dx*UY+dy*UX]}
// u,v 方向換成方位角（0=北，90=東）
function brg(du,dv){const e=du*UX-dv*UY,n=du*UY+dv*UX;return (Math.atan2(e,n)*180/Math.PI+360)%360}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const P=p=>[p[1],p[2]];
let BU0=1e9,BU1=-1e9,BV0=1e9,BV1=-1e9;
FL.forEach(f=>{f.outline.forEach(p=>{BU0=Math.min(BU0,p[0]);BU1=Math.max(BU1,p[0]);BV0=Math.min(BV0,p[1]);BV1=Math.max(BV1,p[1])});
 let su=0,sv=0;f.outline.forEach(p=>{su+=p[0];sv+=p[1]});f.c=[su/f.outline.length,sv/f.outline.length]});
const CU=(BU0+BU1)/2,CV=(BV0+BV1)/2;
// 紅線只畫在建築裡面（一般區和管制區之間），跟外牆重疊的邊不畫
function segD(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy||1;let t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
FL.forEach(f=>{f.inner=[];if(f.all||!f.land)return;const O=f.outline,n=f.land.length;
 for(let i=0;i<n;i++){const a=f.land[i],b=f.land[(i+1)%n],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  let on=false;for(let j=0;j<O.length;j++)if(segD(m,O[j],O[(j+1)%O.length])<0.8){on=true;break}
  if(!on&&Math.hypot(a[0]-b[0],a[1]-b[1])>0.5)f.inner.push([a,b])}});

const st={myF:null,me:null,cat:null,view:'3d',flatF:'3F',yaw:-.5,pitch:.95,zoom:1,fz:1,fpx:0,fpy:0,frot:0,open:false,head:null,watch:null,acc:null,far:null};

// ---------- 樣式 ----------
const css=document.createElement('style');
css.textContent=
'body[data-view=afac] #bdFab,body[data-view=afac] #chatFab{display:none!important}'+
':is(#afac,#afacMap) .aapt{margin:2px 0 10px}:is(#afac,#afacMap) .asoon{margin:14px 2px;padding:14px;border:1px dashed var(--line);border-radius:14px;color:var(--mute);line-height:1.7}:is(#afac,#afacMap) .ahd{display:flex;align-items:center;gap:8px;margin:2px 0 8px}:is(#afac,#afacMap) .ahd b{font-size:17px}:is(#afac,#afacMap) .atry{font-size:12px;padding:2px 8px;border-radius:999px;background:rgba(255,180,0,.18);border:1px solid rgba(255,180,0,.6)}'+
':is(#afac,#afacMap) .arow{display:flex;align-items:center;gap:8px;margin:6px 0}:is(#afac,#afacMap) .alab{font-size:14px;color:var(--mute);flex:none;width:3.2em}'+
':is(#afac,#afacMap) .seg{display:flex;gap:6px;flex-wrap:wrap}:is(#afac,#afacMap) .seg button{min-height:40px;min-width:52px;padding:0 10px;border-radius:10px;font-weight:700}'+
':is(#afac,#afacMap) .seg button[aria-pressed=true]{background:var(--blue);border-color:var(--blue);color:#fff}'+
':is(#afac,#afacMap) .acat{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}:is(#afac,#afacMap) .acat button{min-height:38px;padding:0 10px;border-radius:999px;font-size:14px;display:inline-flex;align-items:center;gap:6px}'+
':is(#afac,#afacMap) .acat button i{width:11px;height:11px;border-radius:50%;flex:none;display:inline-block}:is(#afac,#afacMap) .acat button[hidden]{display:none}:is(#afac,#afacMap) .acat button.dim{opacity:.38}:is(#afac,#afacMap) .acat button[aria-pressed=true]{border-color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--ink);font-weight:700}'+
':is(#afac,#afacMap) .acv{position:relative;border:1px solid var(--line);border-radius:14px;background:var(--map,var(--panel));overflow:hidden}:is(#afac,#afacMap) canvas{display:block;width:100%;touch-action:none}'+
':is(#afac,#afacMap) .ahint{position:absolute;left:8px;bottom:6px;font-size:12px;color:var(--mute);pointer-events:none}:is(#afac,#afacMap) .areset{position:absolute;right:6px;top:6px;min-height:34px;padding:0 10px;font-size:13px;border-radius:999px;opacity:.92}'+
':is(#afac,#afacMap) .aleg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--mute);margin:6px 2px 0}:is(#afac,#afacMap) .aleg i{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-2px;margin-right:4px}'+
':is(#afac,#afacMap) .amsg{font-size:15px;margin:8px 2px;min-height:1.5em;line-height:1.5}:is(#afac,#afacMap) .amsg b{font-weight:700}'+
':is(#afac,#afacMap) .anav{display:flex;align-items:center;gap:14px;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:10px 14px;margin:8px 0}:is(#afac,#afacMap) .anav[hidden]{display:none}'+
':is(#afac,#afacMap) .anav{position:relative;cursor:pointer}:is(#afac,#afacMap) .amap .anav{cursor:default}:is(#afac,#afacMap) .anavx{position:absolute;right:6px;top:6px;min-height:32px;min-width:32px;padding:0;border-radius:999px;font-size:15px;line-height:1;opacity:.85}:is(#afac,#afacMap) .anav svg{width:64px;height:64px;flex:none;transition:transform .25s}:is(#afac,#afacMap) .anav b{font-size:22px;display:block}:is(#afac,#afacMap) .anav span{font-size:13px;color:var(--mute)}'+
':is(#afac,#afacMap) .aact{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}:is(#afac,#afacMap) .aact button{flex:1;min-width:140px}:is(#afac,#afacMap) .aact button[aria-pressed=true]{border-color:var(--blue);color:var(--blue);font-weight:700}'+
':is(#afac,#afacMap) .amap{position:fixed;inset:0;z-index:2147483000;background:var(--bg,var(--panel));display:flex;flex-direction:column;padding:calc(env(safe-area-inset-top) + 6px) 8px calc(env(safe-area-inset-bottom) + 6px)}:is(#afac,#afacMap) .amap[hidden]{display:none}'+
':is(#afac,#afacMap) .amtop{display:flex;align-items:center;gap:6px}:is(#afac,#afacMap) .amtop .seg{flex:1;flex-wrap:nowrap}:is(#afac,#afacMap) .amtop .seg button{min-width:0;flex:1;padding:0 6px}:is(#afac,#afacMap) .amc{display:block;margin:6px 0}:is(#afac,#afacMap) .apg{margin:10px 0 6px}:is(#afac,#afacMap) .apk select{padding-left:36px}:is(#afac,#afacMap) .apk span{left:36px}:is(#afac,#afacMap) .apkdot{position:absolute;left:14px;top:50%;width:13px;height:13px;margin-top:-6px;border-radius:50%;z-index:1;pointer-events:none;box-shadow:0 0 0 2px rgba(255,255,255,.7)}:is(#afac,#afacMap) .apkdot[hidden]{display:none}:is(#afac,#afacMap) .amclose{min-height:40px;min-width:44px;border-radius:10px;font-size:18px;font-weight:700}'+
':is(#afac,#afacMap) .amap .acat{flex-wrap:nowrap;overflow-x:auto;margin:6px 0;padding-bottom:2px;scrollbar-width:none}:is(#afac,#afacMap) .amap .acat button{flex:none}'+
':is(#afac,#afacMap) .amap .acv{flex:1 1 0;min-height:0}:is(#afac,#afacMap) .amap canvas{position:absolute;left:0;top:0}'+
':is(#afac,#afacMap) .ambot{max-height:34vh;overflow-y:auto}:is(#afac,#afacMap) .amap .amsg{font-size:14px;margin:6px 2px 4px}:is(#afac,#afacMap) .amap .amsg span{display:none}:is(#afac,#afacMap) .amap .anav{margin:4px 0;padding:6px 12px}:is(#afac,#afacMap) .amap .anav svg{width:44px;height:44px}:is(#afac,#afacMap) .amap .anav b{font-size:18px}'+
':is(#afac,#afacMap) .amap .aact{margin:4px 0 0}:is(#afac,#afacMap) .amap .aact button{min-height:42px}'+
':is(#afac,#afacMap) .aopen{margin:10px 0 4px}:is(#afac,#afacMap) .aopen .seg{flex:1;flex-wrap:nowrap;gap:5px}:is(#afac,#afacMap) .aopen .seg button{min-height:46px;min-width:0;flex:1;padding:0 4px}:is(#afac,#afacMap) .ahow{margin:6px 2px 2px;font-size:13px;color:var(--mute)}:is(#afac,#afacMap) .ahow summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:6px;min-height:36px;font-weight:700;color:var(--ink,inherit)}:is(#afac,#afacMap) .ahow summary::-webkit-details-marker{display:none}:is(#afac,#afacMap) .ahow summary::after{content:"＋";display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:1px solid var(--line);border-radius:6px;font-weight:700}:is(#afac,#afacMap) .ahow[open] summary::after{content:"－"}:is(#afac,#afacMap) .ahow p{margin:2px 0 6px;line-height:1.6}'+
':is(#afac,#afacMap) .anote{font-size:12px;color:var(--mute);line-height:1.5;margin:10px 2px 0}';
document.head.appendChild(css);

// ---------- 畫面 ----------
let sec=$('afac');if(!sec){sec=document.createElement('section');sec.id='afac';(document.querySelector('main')||document.body).appendChild(sec)}
sec.classList.add('navsec');
// 四個都會區的機場；目前只有福岡做好，其他顯示建構中
const APTS=[['fuk','福岡・福岡機場 國際線航廈',1],['kix','大阪・關西機場',0],['nrt','東京・成田機場',0],['hnd','東京・羽田機場',0],['oka','沖繩・那霸機場',0]];
const fbtn=(attr,cur)=>FL.map(f=>'<button type="button" '+attr+'="'+f.id+'" aria-pressed="'+(cur===f.id)+'">'+f.id+'</button>').join('');
sec.innerHTML=
 '<label class="pk apg aapt"><span>機場</span><select id="aApt">'+APTS.map(a=>'<option value="'+a[0]+'">'+a[1]+(a[2]?'':'（建構中）')+'</option>').join('')+'</select></label>'+
 '<div class="asoon" id="aSoon" hidden></div><div id="aBody">'+
 '<div class="arow"><span class="alab">我在</span><div class="seg" id="aMy">'+fbtn('data-my',null)+'</div></div>'+
 '<label class="pk apk apg"><i class="apkdot" id="aDot0"></i><span>要找的設施</span><select id="aCSel0"></select></label>'+
 '<div id="aMsgHome"><div class="amsg" id="aMsg" aria-live="polite"></div>'+
 '<div class="anav" id="aNav" hidden role="button" tabindex="0" aria-label="打開地圖看路線"><button type="button" class="anavx" id="aNavX" aria-label="關掉距離提示">✕</button><svg viewBox="0 0 64 64" id="aArr" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="2"/><path d="M32 6 L48 44 L32 36 L16 44 Z" fill="#2563eb"/></svg><div><b id="aDist"></b><span id="aTo"></span></div></div></div>'+
 '<div class="arow aopen"><span class="alab">看地圖</span><div class="seg" id="aView"><button type="button" data-view3d aria-pressed="false">立體</button>'+fbtn('data-flat',null)+'</div></div>'+
 '<details class="ahow"><summary>用法</summary><p>先點「我在」幾樓，再從「要找的設施」滾動選單選一種，下面會寫最近的在哪。<br>要看圖就按「看地圖」的立體或某一層，地圖會放大打開；地圖上方可以換樓層，下面的「要找的設施」用滾動選單選，定位和指南針在地圖下方，按右上角 ✕ 關閉。<br>立體圖可以用手指轉、兩指放大，點某一層就換成那層的平面圖；平面圖上點一下，可以把自己放在那個位置。<br>按「開指南針」後，藍點會多一個扇形，表示你手機面對的方向（地圖不會自己跟著轉）。<br>平面圖可以用兩指轉動，左上角的指南針會一直指北，按「重設」轉回原來方向。</p></details>'+
 '<div class="aleg"><span><i style="background:rgba(148,163,184,.45)"></i>一般區（誰都能進）</span><span><i style="background:rgba(236,72,153,.35)"></i>出境管制區（3F 過了安檢和出境審查、1F 巴士候機室）</span><span><i style="background:rgba(236,72,153,.35)"></i>入境管制區（2F 到達通道、1F 海關前）</span><span><b style="color:#dc2626">- - -</b> 紅虛線：一般區和管制區的分界</span><span><b style="color:#dc2626">◆</b> 通過點（安檢・出境審查、入境審查、海關・入境出口、轉機通道）</span><span><b style="color:#2563eb">▢</b> 藍框：設施空間，這層不能進出</span><span><b style="color:#64748b">—</b> 灰線：外牆</span><span><b style="color:#2563eb">▼</b> 3F 往 1F 巴士候機室的下樓處</span><span><i style="background:repeating-linear-gradient(135deg,rgba(100,116,139,.55) 0 1.5px,rgba(148,163,184,.18) 1.5px 5px)"></i>淡灰斜線：旅客不能進（員工區）</span><span><b style="color:#2563eb">┅</b> 藍虛線框：1F 巴士候機室。官網只畫示意圖、沒標實際位置，這裡放在 3F 下樓處附近</span></div>'+
 '<div class="amap" id="aMap" hidden role="dialog" aria-label="機場樓層圖"><div class="amtop"><div class="seg" id="aView2"><button type="button" data-view3d aria-pressed="true">立體</button>'+fbtn('data-flat',null)+'</div><button type="button" class="amclose" id="aClose" aria-label="關閉地圖">✕</button></div>'+
 '<label class="pk amc apk"><i class="apkdot" id="aDot"></i><span>要找的設施</span><select id="aCSel"></select></label>'+
 '<div class="acv"><canvas id="aCv" aria-label="航廈樓層圖"></canvas><button type="button" class="areset" id="aReset">重設</button><span class="ahint" id="aHint"></span></div>'+
 '<div class="ambot"><div id="aMsgSlot"></div><div class="aact"><button type="button" id="aGps" aria-pressed="false">📍 用 GPS 定位</button><button type="button" id="aCmp" aria-pressed="false">🧭 開指南針</button></div></div></div>'+
 '<p class="anote">機場室內 GPS 常常偏差幾十公尺，位置和距離只供參考，請以現場指標為準。<br>設施位置是依福岡機場官網樓層圖判讀的約略位置（2026 年 12 月），店家會變動。<br>航廈外框參考 © OpenStreetMap contributors（ODbL）。</p></div>';

function onSel(e){if(e.target.id==='aApt'){const a=APTS.find(x=>x[0]===e.target.value);const ok=!!a[2];if(!ok&&st.open)mapOpen(false);$('aBody').hidden=!ok;const s=$('aSoon');s.hidden=ok;if(!ok)s.innerHTML='<b>'+a[1]+'</b>的設施導航還在建構中。<br>目前可以用的是福岡機場國際線航廈，做好之後會在這裡出現。';return}
 if(e.target.id==='aCSel'||e.target.id==='aCSel0'){st.cat=e.target.value||null;draw()}}
const mapWrap=document.createElement('div');mapWrap.id='afacMap';document.body.appendChild(mapWrap);mapWrap.appendChild($('aMap'));mapWrap.addEventListener('click',onClick);mapWrap.addEventListener('change',onSel);sec.addEventListener('change',onSel);
const cv=$('aCv'),cx=cv.getContext('2d');
let W=0,H=0,DPR=1;
// 網站的顏色變數用 light-dark()，canvas 看不懂，先讓瀏覽器算成實際顏色
const probe=document.createElement('span');probe.style.display='none';sec.appendChild(probe);
function col(n){probe.style.color='var('+n+')';return getComputedStyle(probe).color||'#888'}
function size(){
 const w=cv.parentElement.clientWidth;if(!w)return false;
 const h=cv.parentElement.clientHeight;if(!h)return false;
 DPR=Math.min(window.devicePixelRatio||1,3);
 if(W!==w||H!==h){W=w;H=h;cv.width=Math.round(w*DPR);cv.height=Math.round(h*DPR);cv.style.height=h+'px'}
 return true;
}

// ---------- 找最近的設施（同層直接去；不在這層就先找電梯或手扶梯） ----------
function catPts(f){return FL[LV[f]].pts.filter(p=>p[0]===st.cat)}
// 一般區（誰都能進）＝ land；其他是管制區（過了安檢／出境審查，或下飛機還沒入境）
function pip(x,y,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
const inInset=(f,u,v)=>(FL[LV[f]].boxes||[]).some(b=>b.inset&&pip(u,v,b.poly));
function isLand(f,u,v){const F=FL[LV[f]];if(!F.all&&inInset(f,u,v))return false;if(!F.all&&!(F.land&&F.land.length))return false;  // 2F 全部是管制區
 return !!F.all||!pip(u,v,F.outline)||pip(u,v,F.land)}  // 建築外面（路邊站牌）也算一般區
const ZN=(f,p)=>isLand(f,p[1],p[2])?'一般區':'管制區';
// 三個互相不通的區：g 一般區（1F 大廳、3F 安檢前、4F）、dep 出境管制區（3F 安檢後＋1F 巴士候機室）、arr 入境管制區（2F 到達通道＋1F 海關前）
function zoneOf(f,u,v){if(isLand(f,u,v))return 'g';if(f==='3F'||(f==='1F'&&inInset(f,u,v)))return 'dep';return 'arr'}
const ZOUT0={g:'要先過安檢和出境審查',arr:'要先過入境審查和海關',dep:'要先離開出境管制區，回來要重新安檢'},zout=z=>z==='arr'&&st.myF==='1F'?'要先過海關出去':ZOUT0[z];
const ZNAME={g:'一般區',arr:'入境管制區（下機還沒出海關）',dep:'出境管制區（已過安檢）'};
function zoneTxt(f){const F=FL[LV[f]];if(F.all)return '';const ps=catPts(f);const a=ps.filter(p=>isLand(f,p[1],p[2])).length;return a&&a<ps.length?'（一般區 '+a+'、管制區 '+(ps.length-a)+'）':(a?'（都在一般區）':'（都在管制區）')}
function nearest(arr,ref){let b=null,bd=1e9;arr.forEach(p=>{const d=dist(P(p),ref);if(d<bd){bd=d;b=p}});return b}
function plan(){
 if(!st.cat||!st.myF)return null;
 const me=st.me&&st.me.f===st.myF?[st.me.u,st.me.v]:null,ref=me||FL[LV[st.myF]].c;
 const meIn=me&&inInset(st.myF,me[0],me[1]),ok=(f,p)=>meIn&&f===st.myF?inInset(f,p[1],p[2]):!inInset(f,p[1],p[2]);
 const here=catPts(st.myF).filter(p=>ok(st.myF,p));
 if(here.length){
  if(!me)return {k:'same',f:st.myF,t:null,me:null,goal:null,list:here};  // 還沒有位置：不猜哪一個最近，改列兩區各有幾個
  // 有我的位置時，先找同一區（一般區／管制區）的，免得要穿過安檢或審查
  let pool=here;if(me){const z=isLand(st.myF,me[0],me[1]);const same=here.filter(p=>isLand(st.myF,p[1],p[2])===z);if(same.length)pool=same}
  const t=nearest(pool,ref);return {k:'same',f:st.myF,t,me,goal:P(t),cross:me?isLand(st.myF,me[0],me[1])!==isLand(st.myF,t[1],t[2]):false,zm:zoneOf(st.myF,me[0],me[1])}}
 const inBox=(f,p)=>(FL[LV[f]].boxes||[]).some(b=>pip(p[1],p[2],b.poly));
 // 有自己的位置時只走自己這一區的電梯／手扶梯；一般區的人可以上樓後再過安檢，管制區的人不會被叫去一般區
 const zm=me?zoneOf(st.myF,me[0],me[1]):null,zOK=(f,p)=>!zm||zoneOf(f,p[1],p[2])===zm,tOK=(f,p)=>!zm||(zm==='g'?zoneOf(f,p[1],p[2])!=='arr':zoneOf(f,p[1],p[2])===zm);
 const conns=FL[LV[st.myF]].pts.filter(p=>(p[0]==='elevator'||p[0]==='escalator')&&(!inBox(st.myF,p)||(meIn&&inInset(st.myF,p[1],p[2])))&&zOK(st.myF,p));   // 在巴士候機室裡就用候機室自己的電梯
 let best=null;
 FL.forEach(fl=>{if(fl.id===st.myF)return;let ts=fl.pts.filter(p=>p[0]===st.cat&&ok(fl.id,p)&&tOK(fl.id,p));if(zm==='g'&&ts.some(p=>zoneOf(fl.id,p[1],p[2])==='g'))ts=ts.filter(p=>zoneOf(fl.id,p[1],p[2])==='g');if(!ts.length)return;   // 一般區的人先找一般區的
  const dl=Math.abs(LV[fl.id]-LV[st.myF]);
  const up=fl.pts.filter(p=>(p[0]==='elevator'||p[0]==='escalator')&&zOK(fl.id,p));if(!up.length)return;
  conns.forEach(c=>{const cp=P(c),t=nearest(ts,cp);
   const m=up.length?Math.min(...up.map(q=>dist(P(q),cp))):999;   // 樓上／樓下同一個位置也要有電梯或手扶梯
   const cost=dist(ref,cp)+dist(cp,P(t))+dl*60+(m>35?250:0)+(c[0]==='escalator'&&dl>1?40:0);
   if(!best||cost<best.cost)best={k:'other',f:fl.id,t,c,cost,dl,me,goal:cp,zm,cross:zm&&zoneOf(fl.id,t[1],t[2])!==zm}});
 });
 if(best||!zm)return best||{k:'none'};
 // 自己這一區到不了：告訴他要先出去，有出口（海關、入境審查）的話箭頭指過去
 const any=FL.some(fl=>fl.pts.some(p=>p[0]===st.cat));if(!any)return {k:'none'};
 const where=FL.filter(fl=>fl.pts.some(p=>p[0]===st.cat&&zoneOf(fl.id,p[1],p[2])!==zm)).map(fl=>fl.id);
 let ex=null;if(zm==='arr'){const xs=FL[LV[st.myF]].pts.filter(p=>p[0]==='departure'&&p[3]&&/海關|入境審查/.test(p[3]));if(xs.length)ex=nearest(xs,ref)}
 return {k:'out',zm,me,where,x:ex,goal:ex?P(ex):null};
}

// ---------- 立體圖 ----------
function fit3d(){
 const cp=Math.cos(st.pitch),sp=Math.sin(st.pitch),cy=Math.cos(st.yaw),sy=Math.sin(st.yaw);
 let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
 FL.forEach((f,i)=>{const z=(i-1.5)*GAP;f.outline.forEach(p=>{const x=p[0]-CU,y=p[1]-CV,a=x*cy-y*sy,b=x*sy+y*cy,Y=-(b*cp+z*sp);x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,Y);y1=Math.max(y1,Y)})});
 if(typeof BLDV!=='undefined'&&BLDV===2){const z=(-.3-1.5)*GAP;[[40,-235],[400,-262],[620,-262],[678,12],[19,12],[40,-8]].forEach(p=>{const x=p[0]-CU,y=p[1]-CV,a=x*cy-y*sy,b=x*sy+y*cy,Y=-(b*cp+z*sp);x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,Y);y1=Math.max(y1,Y)})}   // 建築地面四角也要放得進畫面
 const s=Math.min((W-130)/(x1-x0),(H-46)/(y1-y0));
 return {s,ox:W/2+52-(x0+x1)/2*s,oy:H/2-(y0+y1)/2*s+4};
}
let T3=null,HULL=null;
// 航廈外殼：各層外框合起來的凸包（只拿來畫淡淡的背景）
function hull(){if(HULL)return HULL;const P=[];FL.forEach(f=>f.outline.forEach(p=>P.push([p[0],p[1]])));P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
 P.forEach(p=>{while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)});
 for(let k=P.length-1;k>=0;k--){const p=P[k];while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
 lo.pop();up.pop();return HULL=lo.concat(up)}
// 航廈建築外殼（線框）：主樓（波浪屋頂＋玻璃帷幕格線）、登機廊、空橋、柱子虛線往上連到各樓層。全部自己用線畫，淡淡的不擋樓層
const BLD={hall:{u0:97.8,u1:558.2,v0:-163.5,v1:-7.7,zb:-.35,zt:1.5,wave:.13},pier:{u0:19.1,u1:677.6,v0:-7.7,v1:9.1,zb:-.35,zt:1.15,wave:0}};
// 第二版建築線框（照 Melvin 給的參考圖：低的主樓＋波浪屋頂、正面玻璃格、雨遮和柱子、右前方矮的到達棟、後面登機廊和空橋、四根虛線柱；只畫看得到的面，用底色蓋住後面的線）
function shell2(mute){
 const L=(a,b)=>{cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1]);cx.stroke()};
 const P=(a,close)=>{cx.beginPath();a.forEach((q,k)=>k?cx.lineTo(q[0],q[1]):cx.moveTo(q[0],q[1]));if(close)cx.closePath()};
 probe.style.color='var(--map,var(--panel))';const bg=getComputedStyle(probe).color||'#fff';
 const R=(a,b,n)=>[...Array(n+1).keys()].map(k=>a+(b-a)*k/n);
 const face=(pts,tint)=>{P(pts,1);cx.globalAlpha=.94;cx.fillStyle=bg;cx.fill();cx.globalAlpha=tint;cx.fillStyle=mute;cx.fill()};
 const ln=(a,al,w)=>{cx.globalAlpha=al;cx.lineWidth=w||1;P(a);cx.stroke()};
 cx.save();cx.strokeStyle=mute;cx.lineJoin='round';cx.lineCap='round';const G=-.3;
 // 地面：正面道路兩條線
 cx.globalAlpha=.12;cx.lineWidth=1;[-292,-300].forEach(v=>L(pr3(-40,v,G),pr3(700,v,G)));
 // 登機廊（後面，先畫）
 const pu0=19,pu1=678,pv0=-8,pv1=12,pz=.5;
 FL[LV['3F']].pts.filter(p=>p[0]==='gate').forEach(p=>{const u=p[1],z=.32,a=pv1,b=pv1+22,w=2.6;
  cx.globalAlpha=.3;cx.lineWidth=1;L(pr3(u-w,a,z),pr3(u-w,b,z));L(pr3(u+w,a,z),pr3(u+w,b,z));
  cx.globalAlpha=.18;[.3,.5,.7].forEach(f=>{const v=a+(b-a)*f;L(pr3(u-w,v,z),pr3(u+w,v,z))});
  cx.globalAlpha=.3;P([pr3(u-4,b,z-.05),pr3(u+4,b,z-.05),pr3(u+4,b+6,z-.05),pr3(u-4,b+6,z-.05)],1);cx.stroke();
  L(pr3(u,b+3,z-.05),pr3(u,b+3,G))});
 face([pr3(pu0,pv0,pz),pr3(pu1,pv0,pz),pr3(pu1,pv1,pz),pr3(pu0,pv1,pz)],.05);
 face([pr3(pu0,pv0,G),pr3(pu1,pv0,G),pr3(pu1,pv0,pz),pr3(pu0,pv0,pz)],.03);
 face([pr3(pu1,pv0,G),pr3(pu1,pv1,G),pr3(pu1,pv1,pz),pr3(pu1,pv0,pz)],.05);
 cx.globalAlpha=.09;R(pu0,pu1,22).forEach(u=>L(pr3(u,pv0,G),pr3(u,pv0,pz)));
 ln([pr3(pu0,pv1,pz),pr3(pu0,pv0,pz),pr3(pu1,pv0,pz),pr3(pu1,pv1,pz),pr3(pu0,pv1,pz)],.38,1.1);
 ln([pr3(pu0,pv0,G),pr3(pu1,pv0,G),pr3(pu1,pv1,G)],.22);ln([pr3(pu1,pv0,G),pr3(pu1,pv0,pz)],.3);ln([pr3(pu0,pv0,G),pr3(pu0,pv0,pz)],.3);
 // 主樓：波浪屋頂（正面看到三個起伏）
 const hu0=40,hu1=560,hv0=-235,hv1=-8,zt=u=>.52+.13*Math.sin((u-hu0)/(hu1-hu0)*Math.PI*6-.6),US=R(hu0,hu1,90);
 const fTop=US.map(u=>pr3(u,hv0,zt(u))),bTop=US.map(u=>pr3(u,hv1,zt(u)));
 face(fTop.concat(bTop.slice().reverse()),.05);                                   // 屋頂
 face(fTop.concat([pr3(hu1,hv0,G),pr3(hu0,hv0,G)]),.03);                          // 正面玻璃
 face([pr3(hu1,hv0,G),pr3(hu1,hv1,G),pr3(hu1,hv1,zt(hu1)),pr3(hu1,hv0,zt(hu1))],.05); // 右側
 cx.globalAlpha=.09;cx.lineWidth=1;R(hu0,hu1,40).forEach(u=>L(pr3(u,hv0,G),pr3(u,hv0,zt(u))));R(hv0,hv1,10).forEach(v=>L(pr3(hu1,v,G),pr3(hu1,v,zt(hu1))));
 ln(US.map(u=>pr3(u,hv0,zt(u)-.12)),.12);                                            // 屋簷下一條橫帶
 // 屋頂的弧形分隔（波谷橫過屋頂、微彎）
 for(let k=0;k<3;k++){const u=hu0+(hu1-hu0)*(k+.6)/3,a=[];R(0,1,20).forEach(t=>{const uu=u+Math.sin(t*Math.PI)*40-t*18,v=hv0+(hv1-hv0)*t;a.push(pr3(uu,v,zt(uu)+.01))});ln(a,.2)}
 ln(fTop,.42,1.3);ln(bTop,.3,1.1);ln([pr3(hu0,hv0,zt(hu0)),pr3(hu0,hv1,zt(hu0))],.3);ln([pr3(hu1,hv0,zt(hu1)),pr3(hu1,hv1,zt(hu1))],.38,1.2);
 ln([pr3(hu0,hv0,G),pr3(hu0,hv0,zt(hu0))],.35);ln([pr3(hu1,hv0,G),pr3(hu1,hv0,zt(hu1))],.35);ln([pr3(hu0,hv0,G),pr3(hu1,hv0,G),pr3(hu1,hv1,G)],.28);
 // 正面雨遮＋柱子
 const au0=400,au1=620,av0=-262,av1=-120,az=.22;
 const cz=-.08,cv=hv0-14;
 ln([pr3(hu0,hv0,cz),pr3(hu0,cv,cz),pr3(hu1,cv,cz),pr3(hu1,hv0,cz)],.3);
 cx.globalAlpha=.22;R(hu0+12,au0-12,9).forEach(u=>L(pr3(u,cv,cz),pr3(u,cv,G)));
 // 右前方矮的到達棟（框住 1F 往前凸出的那塊）
 face([pr3(au0,av0,az),pr3(au1,av0,az),pr3(au1,av1,az),pr3(au0,av1,az)],.05);
 face([pr3(au0,av0,G),pr3(au1,av0,G),pr3(au1,av0,az),pr3(au0,av0,az)],.03);
 face([pr3(au1,av0,G),pr3(au1,av1,G),pr3(au1,av1,az),pr3(au1,av0,az)],.05);
 cx.globalAlpha=.09;R(au0,au1,18).forEach(u=>L(pr3(u,av0,G),pr3(u,av0,az)));R(av0,av1,5).forEach(v=>L(pr3(au1,v,G),pr3(au1,v,az)));
 ln([pr3(au0,av1,az),pr3(au0,av0,az),pr3(au1,av0,az),pr3(au1,av1,az)],.4,1.2);ln([pr3(au1,av0,az),pr3(au1,av1,az)],.4,1.2);
 ln([pr3(au0,av0,G),pr3(au1,av0,G),pr3(au1,av1,G)],.28);ln([pr3(au0,av0,G),pr3(au0,av0,az)],.35);ln([pr3(au1,av0,G),pr3(au1,av0,az)],.35);
 ln(R(au0,au1,1).map(u=>pr3(u,av0,az-.12)),.12);
 // 四根虛線柱往上到最上層，頂上一圈虛線
 const top=3.3,C=[[pu0,av0],[pu1,av0],[pu1,pv1+30],[pu0,pv1+30]];
 cx.setLineDash([5,6]);cx.globalAlpha=.2;cx.lineWidth=1;C.forEach(([u,v])=>L(pr3(u,v,G),pr3(u,v,top)));
 cx.globalAlpha=.13;P(C.map(([u,v])=>pr3(u,v,top)),1);cx.stroke();cx.setLineDash([]);
 cx.restore()}
const BLDV=/[?&]bld=1/.test(location.search)?1:2;   // 預設照參考圖的第二版；網址加 ?bld=1 看舊版
function shell(mute){const H0=hull();
 const L=(a,b)=>{cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1]);cx.stroke()};
 const poly=(a,close)=>{cx.beginPath();a.forEach((q,k)=>k?cx.lineTo(q[0],q[1]):cx.moveTo(q[0],q[1]));if(close)cx.closePath()};
 cx.save();cx.strokeStyle=mute;cx.fillStyle=mute;cx.lineWidth=1;cx.lineJoin='round';
 // 地面
 poly(H0.map(p=>pr3(p[0],p[1],-.35)),1);cx.globalAlpha=.06;cx.fill();cx.globalAlpha=.18;cx.stroke();
 // 一棟一棟畫：底框、角柱、屋頂（主樓是波浪）、帷幕格線
 [BLD.hall,BLD.pier].forEach(b=>{
  const N=36,zt=u=>b.zt+(b.wave?b.wave*Math.sin((u-b.u0)/(b.u1-b.u0)*Math.PI*3):0);
  const edge=(v,z)=>{const a=[];for(let k=0;k<=N;k++){const u=b.u0+(b.u1-b.u0)*k/N;a.push(pr3(u,v,z==null?zt(u):z))}return a};
  const top0=edge(b.v0),top1=edge(b.v1),bot0=edge(b.v0,b.zb),bot1=edge(b.v1,b.zb);
  // 牆面玻璃（很淡的填色）
  cx.globalAlpha=.03;[[top0,bot0],[top1,bot1]].forEach(([t,d])=>{poly(t.concat(d.slice().reverse()),1);cx.fill()});
  poly(top0.concat(top1.slice().reverse()),1);cx.globalAlpha=.05;cx.fill();   // 屋頂面
  cx.globalAlpha=.34;cx.lineWidth=1.1;[top0,top1].forEach(t=>{poly(t);cx.stroke()});   // 屋頂邊
  cx.globalAlpha=.22;cx.lineWidth=1;[bot0,bot1].forEach(t=>{poly(t);cx.stroke()});
  [[b.u0,b.v0],[b.u0,b.v1],[b.u1,b.v0],[b.u1,b.v1]].forEach(([u,v])=>L(pr3(u,v,b.zb),pr3(u,v,zt(u))));L(pr3(b.u0,b.v0,zt(b.u0)),pr3(b.u0,b.v1,zt(b.u0)));L(pr3(b.u1,b.v0,zt(b.u1)),pr3(b.u1,b.v1,zt(b.u1)));
  // 帷幕直格線（約 12 公尺一格）＋兩條橫帶
  cx.globalAlpha=.08;const st=24;for(let u=b.u0+st;u<b.u1;u+=st){[b.v0,b.v1].forEach(v=>L(pr3(u,v,b.zb),pr3(u,v,zt(u))))}
  [.33,.66].forEach(f=>[b.v0,b.v1].forEach(v=>{const a=[];for(let k=0;k<=N;k++){const u=b.u0+(b.u1-b.u0)*k/N;a.push(pr3(u,v,b.zb+(zt(u)-b.zb)*f))}poly(a);cx.stroke()}));
  // 主樓屋頂的橫向肋條
  if(b.wave){cx.globalAlpha=.16;for(let k=1;k<6;k++){const u=b.u0+(b.u1-b.u0)*k/6;L(pr3(u,b.v0,zt(u)),pr3(u,b.v1,zt(u)))}}
 });
 // 空橋：從登機廊停機坪那一側伸出去（照 3F 登機口的位置）
 cx.globalAlpha=.26;FL[LV['3F']].pts.filter(p=>p[0]==='gate').forEach(p=>{const u=p[1],z=.95,v0=BLD.pier.v1,v1=v0+18;
  L(pr3(u-1.6,v0,z),pr3(u-1.6,v1,z));L(pr3(u+1.6,v0,z),pr3(u+1.6,v1,z));
  poly([pr3(u-3,v1,z),pr3(u+3,v1,z),pr3(u+3,v1+5,z),pr3(u-3,v1+5,z)],1);cx.stroke();L(pr3(u,v1+2.5,z),pr3(u,v1+2.5,-.35))});
 // 柱子虛線：從地面一路往上，連到樓上各層；頂上一圈虛線
 cx.globalAlpha=.16;cx.setLineDash([4,5]);H0.forEach(p=>L(pr3(p[0],p[1],-.35),pr3(p[0],p[1],3.3)));poly(H0.map(p=>pr3(p[0],p[1],3.3)),1);cx.globalAlpha=.1;cx.stroke();cx.setLineDash([]);
 cx.restore()}
function pr3(u,v,i){const z=(i-1.5)*GAP,x=u-CU,y=v-CV,cy=Math.cos(st.yaw),sy=Math.sin(st.yaw),a=x*cy-y*sy,b=x*sy+y*cy;
 const s=T3.s,X=T3.ox+a*s,Y=T3.oy-(b*Math.cos(st.pitch)+z*Math.sin(st.pitch))*s;
 return [W/2+(X-W/2)*st.zoom,H/2+(Y-H/2)*st.zoom]}
function draw3d(){
 T3=fit3d();const ink=col('--ink'),mute=col('--mute'),pl=plan();
 cx.lineJoin='round';(BLDV===2?shell2:shell)(mute);
 FL.forEach((f,i)=>{
  const mine=f.id===st.myF,poly=f.outline.map(p=>pr3(p[0],p[1],i));
  zones(f,(u,v)=>pr3(u,v,i),mine);
  const tg=pl&&pl.f===f.id&&!mine;cx.lineWidth=mine||tg?2.4:1.2;cx.strokeStyle=mine?'#2563eb':(tg?'#ea580c':mute);cx.stroke();
  // 樓層名字放在最左邊的角
  let L=poly[0];poly.forEach(p=>{if(p[0]<L[0])L=p});
  const nC=st.cat?f.pts.filter(p=>p[0]===st.cat).length:0;
  cx.font='700 14px system-ui,sans-serif';cx.textAlign='right';cx.textBaseline='middle';const lab=f.id+(mine?' 我在這':'')+(nC?'・'+nC+' 個':'');
  if(nC&&!mine){const w=cx.measureText(lab).width;cx.fillStyle='rgba(234,88,12,.16)';cx.beginPath();cx.roundRect?cx.roundRect(L[0]-10-w,L[1]-11,w+12,22,6):cx.rect(L[0]-10-w,L[1]-11,w+12,22);cx.fill()}
  cx.fillStyle=mine?'#2563eb':(nC?'#ea580c':(st.cat?mute:ink));cx.fillText(lab,L[0]-4,L[1]);
  // 設施點
  f.pts.forEach(p=>{
   if(p[0]==='via')return;
   if(p[0]==='departure'){cross(pr3(p[1],p[2],i),st.cat==='departure'?5:3.5,'');return}
   if(st.cat&&p[0]!==st.cat)return;
   const q=pr3(p[1],p[2],i),on=!!st.cat;
   const bus=p[3]&&p[3].includes('巴士');cx.beginPath();cx.arc(q[0],q[1],on?4.5:1.8,0,7);cx.fillStyle=bus?'#fff':CC[p[0]].c;cx.globalAlpha=on?1:.55;cx.fill();cx.globalAlpha=1;
   if(on){cx.lineWidth=bus?2:1;cx.strokeStyle=bus?CC[p[0]].c:'#fff';cx.stroke()}
  });
  if(pl&&pl.t&&pl.f===f.id){const q=pr3(pl.t[1],pl.t[2],i);ring(q,10,'#ea580c')}
  if(pl&&pl.k==='other'&&mine){const q=pr3(pl.c[1],pl.c[2],i);ring(q,10,'#ea580c');cx.beginPath();cx.arc(q[0],q[1],4.5,0,7);cx.fillStyle=CC[pl.c[0]].c;cx.fill();
   const q2=pr3(pl.c[1],pl.c[2],LV[pl.f]);cx.setLineDash([5,4]);cx.beginPath();cx.moveTo(q[0],q[1]);cx.lineTo(q2[0],q2[1]);cx.strokeStyle='#ea580c';cx.lineWidth=2;cx.stroke();cx.setLineDash([])}
  if(st.me&&st.me.f===f.id){const a=pr3(st.me.u,st.me.v,i);let ang=null;
   if(st.head!=null){const h=st.head*Math.PI/180,e=Math.sin(h),n=Math.cos(h),b=pr3(st.me.u+(e*UX+n*UY)*20,st.me.v+(-e*UY+n*UX)*20,i);ang=Math.atan2(b[0]-a[0],-(b[1]-a[1]))}
   dot(a,ang)}
 });
 {const a=pr3(CU,CV,0),b=pr3(CU+UY*60,CV+UX*60,0);rose(Math.atan2(b[0]-a[0],-(b[1]-a[1])))}
 $('aHint').textContent='手指拖曳轉動・兩指放大・點一層看平面';
}
function zones(f,map,mine){
 const path=pts=>{cx.beginPath();pts.forEach((p,k)=>{const q=map(p[0],p[1]);k?cx.lineTo(q[0],q[1]):cx.moveTo(q[0],q[1])});cx.closePath()};
 path(f.outline);cx.fillStyle=f.all?'rgba(148,163,184,.20)':'rgba(236,72,153,.16)';cx.fill();
 if(!f.all&&f.land.length){path(f.land);cx.fillStyle=col('--panel');cx.fill();cx.fillStyle='rgba(148,163,184,.28)';cx.fill();
  cx.beginPath();f.inner.forEach(([a,b])=>{const p=map(a[0],a[1]),q=map(b[0],b[1]);cx.moveTo(p[0],p[1]);cx.lineTo(q[0],q[1])});
  cx.setLineDash([7,4]);cx.lineWidth=2;cx.strokeStyle='#dc2626';cx.stroke();cx.setLineDash([])}
 // 旅客不能進的區域（官網灰色）：淡灰斜線
 if(f.staff){path(f.staff);cx.fillStyle=col('--panel');cx.fill();cx.fillStyle='rgba(148,163,184,.22)';cx.fill();
  cx.save();path(f.staff);cx.clip();let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;f.staff.forEach(p=>{const q=map(p[0],p[1]);x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])});
  cx.beginPath();for(let t=x0-(y1-y0);t<x1;t+=9){cx.moveTo(t,y1);cx.lineTo(t+(y1-y0),y0)}cx.lineWidth=1;cx.strokeStyle='rgba(100,116,139,.45)';cx.stroke();cx.restore();
  path(f.staff);cx.lineWidth=1;cx.strokeStyle='rgba(100,116,139,.6)';cx.stroke()}
 // 藍框：是設施空間，這一層不能進出（例如 2F 中間 1F↔3F 的手扶梯）
 (f.boxes||[]).forEach(b=>{path(b.poly);if(b.inset){cx.fillStyle='rgba(236,72,153,.16)';cx.fill();cx.setLineDash([6,4])}else{cx.fillStyle='rgba(37,99,235,.10)';cx.fill()}cx.lineWidth=2;cx.strokeStyle='#2563eb';cx.stroke();cx.setLineDash([])});
 if(mine){path(f.outline);cx.fillStyle='rgba(37,99,235,.10)';cx.fill()}
 path(f.outline);
}
// 通過點（安檢・出境審查、入境審查、海關・入境出口、轉機通道）：紅色菱形
function cross(q,r,name){cx.save();cx.translate(q[0],q[1]);cx.rotate(Math.PI/4);cx.fillStyle='#dc2626';cx.fillRect(-r,-r,2*r,2*r);cx.lineWidth=1.5;cx.strokeStyle='#fff';cx.strokeRect(-r,-r,2*r,2*r);cx.restore();
 if(name){cx.font='700 12px system-ui,sans-serif';cx.lineWidth=3;cx.strokeStyle='rgba(255,255,255,.9)';cx.textAlign='left';cx.textBaseline='middle';cx.strokeText(name,q[0]+r+5,q[1]);cx.fillStyle='#b91c1c';cx.fillText(name,q[0]+r+5,q[1])}}
function ring(q,r,c){cx.beginPath();cx.arc(q[0],q[1],r,0,7);cx.lineWidth=2.5;cx.strokeStyle=c;cx.stroke()}
// 指南針：ang 是螢幕上「北」的方向（從正上方順時針，弧度）
function rose(ang){
 const X=40,Y=42,R=21,ink=col('--ink');
 cx.save();cx.translate(X,Y);
 cx.beginPath();cx.arc(0,0,R,0,7);cx.fillStyle='rgba(255,255,255,.82)';cx.fill();cx.lineWidth=1;cx.strokeStyle='rgba(100,110,125,.55)';cx.stroke();
 cx.rotate(ang);
 cx.beginPath();cx.moveTo(0,-R+4);cx.lineTo(6,0);cx.lineTo(-6,0);cx.closePath();cx.fillStyle='#dc2626';cx.fill();
 cx.beginPath();cx.moveTo(0,R-4);cx.lineTo(6,0);cx.lineTo(-6,0);cx.closePath();cx.fillStyle='#94a3b8';cx.fill();
 cx.restore();
 cx.font='800 12px system-ui,sans-serif';cx.fillStyle='#dc2626';cx.textAlign='center';cx.textBaseline='middle';
 cx.fillText('北',X+(R+9)*Math.sin(ang),Y-(R+9)*Math.cos(ang));
}
// 藍點；ang 有值時加一個扇形，表示手機（人）面對的方向（螢幕上從正上方順時針，弧度）
function dot(q,ang){
 if(ang!=null){const R=34,w=.45;cx.beginPath();cx.moveTo(q[0],q[1]);cx.arc(q[0],q[1],R,ang-Math.PI/2-w,ang-Math.PI/2+w);cx.closePath();
  const g=cx.createRadialGradient(q[0],q[1],4,q[0],q[1],R);g.addColorStop(0,'rgba(37,99,235,.55)');g.addColorStop(1,'rgba(37,99,235,0)');cx.fillStyle=g;cx.fill()}
 dot0(q)}
function dot0(q){cx.beginPath();cx.arc(q[0],q[1],11,0,7);cx.fillStyle='rgba(37,99,235,.22)';cx.fill();cx.beginPath();cx.arc(q[0],q[1],6,0,7);cx.fillStyle='#2563eb';cx.fill();cx.lineWidth=2;cx.strokeStyle='#fff';cx.stroke()}

// ---------- 平面圖 ----------
// 直的手機：航廈長邊直放（北在上面附近）；橫的：長邊橫放
function flatT(){
 const port=H>W*1.05,pad=20,f=FL[LV[st.flatF]];
 let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;f.outline.concat(f.pts.map(p=>[p[1],p[2]]),...(f.boxes||[]).map(b=>b.inset?b.poly.concat(b.poly.map(p=>port?[p[0]-12,p[1]]:[p[0],p[1]+10])):b.poly)).forEach(p=>{u0=Math.min(u0,p[0]);u1=Math.max(u1,p[0]);v0=Math.min(v0,p[1]);v1=Math.max(v1,p[1])});
 const su=u1-u0+16,sv=v1-v0+30;
 const s=(port?Math.min((W-2*pad)/sv,(H-2*pad)/su):Math.min((W-2*pad)/su,(H-2*pad)/sv))*st.fz;
 return {port,s,cu:(u0+u1)/2,cv:(v0+v1)/2+6,v1};
}
let TF=null;
function pf(u,v){const s=TF.s;let x,y;if(TF.port){x=(v-TF.cv)*s;y=(u-TF.cu)*s}else{x=(u-TF.cu)*s;y=-(v-TF.cv)*s}
 const c=Math.cos(st.frot),n=Math.sin(st.frot);return [W/2+x*c-y*n+st.fpx,H/2+x*n+y*c+st.fpy]}
function fp(X,Y){const s=TF.s,x0=X-W/2-st.fpx,y0=Y-H/2-st.fpy,c=Math.cos(st.frot),n=Math.sin(st.frot),x=x0*c+y0*n,y=-x0*n+y0*c;return TF.port?[y/s+TF.cu,x/s+TF.cv]:[x/s+TF.cu,-y/s+TF.cv]}
// 平面圖螢幕「上方」是哪個方位（沒開指南針時，箭頭照地圖方向）
function upBrg(){const c=Math.cos(st.frot),n=Math.sin(st.frot);return !TF||TF.port?brg(-c,-n):brg(-n,c)}
// 兩指轉動平面圖：以兩指中間為中心轉 da 弧度
function frot(da,m){const c=Math.cos(da),n=Math.sin(da),x=W/2+st.fpx-m[0],y=H/2+st.fpy-m[1];st.fpx=m[0]-W/2+x*c-y*n;st.fpy=m[1]-H/2+x*n+y*c;st.frot=(st.frot+da)%(2*Math.PI)}
function drawFlat(){
 TF=flatT();const f=FL[LV[st.flatF]],ink=col('--ink'),mute=col('--mute'),pl=plan();
 zones(f,pf,false);cx.lineWidth=f.id===st.myF?2.2:1.6;cx.strokeStyle=mute;cx.stroke();
 // 藍框名稱：橫寫，放在框的下方
 (f.boxes||[]).forEach(b=>{const qs=b.poly.map(p=>pf(p[0],p[1]));const x=qs.reduce((t,q)=>t+q[0],0)/qs.length,y=b.inset?Math.min(...qs.map(q=>q[1]))-32:Math.max(...qs.map(q=>q[1]))+4;
  cx.font='700 11px system-ui,sans-serif';cx.textAlign='center';cx.textBaseline='top';const L=b.label.split('（');
  [L[0],L[1]?'（'+L[1]:''].forEach((t,k)=>{if(!t)return;cx.lineWidth=3;cx.strokeStyle='rgba(255,255,255,.9)';cx.strokeText(t,x,y+k*14);cx.fillStyle='#1d4ed8';cx.fillText(t,x,y+k*14)})});
 if(!f.all&&f.land.length){let su=0,sv=0;f.land.forEach(p=>{su+=p[0];sv+=p[1]});const q=pf(su/f.land.length,sv/f.land.length);
  cx.font='700 12px system-ui,sans-serif';cx.fillStyle='rgba(71,85,105,.9)';cx.textAlign='center';cx.textBaseline='middle';cx.fillText('一般區',q[0],q[1])}
 rose(-upBrg()*Math.PI/180);
 // 航廈哪邊是停機坪
 const ap=pf(TF.cu,TF.v1+9);cx.font='12px system-ui,sans-serif';cx.fillStyle=mute;cx.textAlign='center';cx.textBaseline='middle';
 cx.save();cx.translate(ap[0],ap[1]);cx.rotate((TF.port?Math.PI/2:0)+st.frot);cx.fillText('停機坪這一側',0,0);cx.restore();
 if(pl&&pl.k==='out'&&pl.x){const a=pf(pl.x[1],pl.x[2]);ring(a,13,'#ea580c')}
 if(pl&&pl.k==='other'&&f.id===st.myF){const a=pf(pl.c[1],pl.c[2]);ring(a,13,'#ea580c');cx.beginPath();cx.arc(a[0],a[1],6.5,0,7);cx.fillStyle=CC[pl.c[0]].c;cx.fill();cx.font='700 12px system-ui,sans-serif';cx.fillStyle='#ea580c';cx.textAlign='left';cx.textBaseline='middle';cx.fillText((pl.c[0]==='elevator'?'電梯':'手扶梯')+'→'+pl.f,a[0]+16,a[1])}
 if(pl&&pl.t&&pl.f===f.id){const a=pf(pl.t[1],pl.t[2]);ring(a,13,'#ea580c')}
 f.pts.forEach(p=>{
  if(p[0]==='via'){if(st.cat&&st.cat!=='gate')return;const q=pf(p[1],p[2]);cx.beginPath();cx.moveTo(q[0]-6,q[1]-4);cx.lineTo(q[0]+6,q[1]-4);cx.lineTo(q[0],q[1]+6);cx.closePath();cx.fillStyle='#2563eb';cx.fill();
   cx.font='700 11px system-ui,sans-serif';cx.lineWidth=3;cx.strokeStyle='rgba(255,255,255,.9)';cx.textAlign='left';cx.textBaseline='middle';cx.strokeText(p[3],q[0]+9,q[1]);cx.fillStyle='#1d4ed8';cx.fillText(p[3],q[0]+9,q[1]);return}
  if(p[0]==='departure'){cross(pf(p[1],p[2]),st.cat==='departure'?7:5.5,p[3]);return}
  const on=!st.cat||p[0]===st.cat;if(!on&&st.cat)return;
  const q=pf(p[1],p[2]),r=st.cat?6.5:4;
  const bus=p[3]&&p[3].includes('巴士');cx.beginPath();cx.arc(q[0],q[1],r,0,7);cx.fillStyle=bus?'#fff':CC[p[0]].c;cx.fill();cx.lineWidth=bus?2:1.2;cx.strokeStyle=bus?CC[p[0]].c:'#fff';cx.stroke();
  if(p[3]&&(st.cat||p[0]==='gate'||p[0]==='checkin'||p[0]==='transit')){cx.font='600 11px system-ui,sans-serif';cx.fillStyle=ink;
   if(inInset(f.id,p[1],p[2])){if(TF.port){cx.textAlign='right';cx.textBaseline='middle';cx.fillText(p[3].replace('出發巴士',''),q[0]-r-3,q[1])}else{cx.textAlign='center';cx.textBaseline='top';cx.fillText(p[3].replace('出發巴士',''),q[0],q[1]+r+2)}}
   else{cx.textAlign='left';cx.textBaseline='middle';cx.fillText(p[3],q[0]+r+3,q[1])}}
 });
 if(st.me&&st.me.f===f.id){const q=pf(st.me.u,st.me.v);
  if(pl&&pl.me&&pl.goal&&(pl.f===f.id||pl.k==='other'||pl.k==='out')){const g=pf(pl.goal[0],pl.goal[1]);cx.setLineDash([6,5]);cx.beginPath();cx.moveTo(q[0],q[1]);cx.lineTo(g[0],g[1]);cx.strokeStyle='#2563eb';cx.lineWidth=2;cx.stroke();cx.setLineDash([])}
  if(st.me.src==='gps'&&st.acc){cx.beginPath();cx.arc(q[0],q[1],Math.max(12,st.acc*TF.s),0,7);cx.fillStyle='rgba(37,99,235,.10)';cx.fill()}
  dot(q,st.head!=null?(st.head-upBrg())*Math.PI/180:null)}
 $('aHint').textContent=f.id+' 平面・點一下放自己・兩指放大或轉動';
}

// ---------- 文字和箭頭 ----------
const GNOTE='<br><span style="font-size:13px;color:var(--mute)">登機口照官網：3F 出發層 11 個門（50A、50B、51A、51B、52A、52B、53～57，同號碼分 A、B 兩個空橋）；1F 是 5 個出發用的巴士登機口（501～505，空心圈）：過完出境審查後，從 3F 圖上藍色三角形那裡下樓到 1F 巴士候機室，再搭車到停在遠處的飛機旁。它跟 1F 入境大廳、行李轉盤不相通。2F 是到達通道，不算登機口。</span>';
const TNOTE='<br><span style="font-size:13px;color:var(--mute)">大眾交通都在 1F 入境大廳外面的路邊（照官網樓層圖）。國際線航廈沒有地鐵站：地鐵「福岡空港站」在國內線航廈，要先在 5 號站牌搭免費接駁巴士過去（官網時刻表：早上約 5～6 分鐘一班，首班 6:18、末班 23:21）。</span>';
function say(){sayM();if(st.cat==='gate')$('aMsg').innerHTML+=GNOTE;if(st.cat==='transit')$('aMsg').innerHTML+=TNOTE}
function sayM(){
 const m=$('aMsg'),pl=plan(),n=st.cat?CC[st.cat].n:'';
 if(!st.myF){m.innerHTML='先點上面「我在」幾樓。'+(st.cat?'<br>'+n+'：'+FL.filter(f=>catPts(f.id).length).map(f=>f.id+' '+catPts(f.id).length+' 個'+zoneTxt(f.id)).join('、')||'<br>這個航廈的圖上沒有找到「'+n+'」。':'');return}
 if(!st.cat){m.textContent='你在 '+st.myF+'。再點要找的設施。';return}
 if(pl.k==='none'){m.textContent='這個航廈的圖上沒有找到「'+n+'」。';return}
 const nm=pl.t&&pl.t[3]?'（'+pl.t[3]+'）':'';
 if(pl.k==='same'&&!pl.me){const g=pl.list.filter(p=>isLand(st.myF,p[1],p[2])).length,c=pl.list.length-g,F=FL[LV[st.myF]];
  const zg=st.myF==='3F'?'一般區（還沒過安檢）':st.myF==='1F'?'一般區（入境大廳和外面）':'一般區',zc=st.myF==='3F'?'管制區（過了安檢和出境審查）':st.myF==='1F'?'管制區（下機還沒出海關）':'管制區';
  const parts=F.all?[pl.list.length+' 個']:[g?zg+' '+g+' 個':'',c?zc+' '+c+' 個':''].filter(Boolean);
  m.innerHTML='你在 <b>'+st.myF+'</b>，這層有'+n+'：'+parts.join('、')+'。開 GPS 或在平面圖上點一下你在哪，就會找同一區最近的。';return}
 if(pl.k==='same'){m.innerHTML='你在 <b>'+st.myF+'</b>，最近的'+n+nm+'就在同一層，在<b>'+ZN(st.myF,pl.t)+'</b>'+(pl.cross?'（'+zout(pl.zm)+'）':'')+(pl.me?'，直線約 <b>'+Math.round(dist(pl.me,pl.goal))+' 公尺</b>。':'。還沒有你的位置：開 GPS，或在平面圖上點一下你在哪。');return}
 if(pl.k==='out'){const fl=pl.where.join('、');
  m.innerHTML='你在<b>'+ZNAME[pl.zm]+'</b>，這一區沒有'+n+'。'+(fl?n+'在 '+fl+' 的一般區，':'')+(pl.zm==='arr'?'要先'+(pl.x?'到圈起來的<b>'+pl.x[3]+'</b>'+(pl.me?'（直線約 '+Math.round(dist(pl.me,pl.goal))+' 公尺）':''):'過入境審查和海關')+(st.myF==='2F'?'，過了入境審查下到 1F 出海關':'')+'，到了 1F 入境大廳再找。':'離開出境管制區才去得到，回來要重新排安檢。');return}
 const way=LV[pl.f]>LV[st.myF]?'上':'下',cn=pl.c[0]==='elevator'?'電梯':'手扶梯';
 m.innerHTML=st.myF+' 沒有'+n+'，最近的在 <b>'+pl.f+'</b>'+nm+'（'+ZN(pl.f,pl.t)+'）。先到圈起來的<b>'+cn+'</b>'+(pl.me?'（直線約 '+Math.round(dist(pl.me,pl.goal))+' 公尺）':'')+'，'+way+' '+pl.dl+' 層'+(pl.cross?'，到了再'+zout(pl.zm).replace('要先','')+'':'')+'。到了 '+pl.f+' 之後，在「我在」點 '+pl.f+'。'+(pl.me?'':'<br>先在平面圖上點你在哪（或開 GPS），才會照你所在的區（一般區、入境、出境）帶路。');
}
function arrow(){
 const nav=$('aNav'),pl=plan();
 if(!pl||!pl.me||!pl.goal||(pl.k!=='same'&&pl.k!=='other'&&pl.k!=='out')){nav.hidden=true;return}
 // 按過 ✕：同一個目標就不再出現，換設施、換樓層或換目標才再出現
 const key=st.cat+'|'+st.myF+'|'+pl.f+'|'+(pl.k==='out'?'x'+pl.x[1]+','+pl.x[2]:pl.t?pl.t[1]+','+pl.t[2]:pl.c[1]+','+pl.c[2]);if(st.navOff===key){nav.hidden=true;return}nav.dataset.k=key;
 const b=brg(pl.goal[0]-pl.me[0],pl.goal[1]-pl.me[1]);
 let base,how;
 if(st.head!=null){base=st.head;how='箭頭跟著手機方向'}else{if(!TF)TF=flatT();base=upBrg();how='箭頭照平面圖方向（開指南針會跟著手機轉）'}
 $('aArr').style.transform='rotate('+Math.round(b-base)+'deg)';
 const d=Math.round(dist(pl.me,pl.goal));
 $('aDist').textContent='約 '+d+' 公尺';
 $('aTo').textContent=(pl.k==='out'?pl.x[3]+'（先出去）':pl.k==='same'?CC[st.cat].n+(pl.t[3]?' '+pl.t[3]:''):(pl.c[0]==='elevator'?'電梯':'手扶梯')+'（再到 '+pl.f+'）')+'・'+how;
 nav.hidden=false;
}
function draw(){
 if(st.open&&size()){cx.setTransform(DPR,0,0,DPR,0,0);cx.clearRect(0,0,W,H);if(st.view=='3d')draw3d();else drawFlat()}
 say();arrow();
 document.querySelectorAll('#aMy [data-my]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.my===st.myF));
 document.querySelectorAll('#aView [data-flat],#aView2 [data-flat]').forEach(b=>b.setAttribute('aria-pressed',st.open&&st.view==='flat'&&b.dataset.flat===st.flatF));
 document.querySelectorAll('#aView [data-view3d],#aView2 [data-view3d]').forEach(b=>b.setAttribute('aria-pressed',st.open&&st.view==='3d'));
 // 設施滾動選單（頁面上和地圖上各一個）；地圖開著看平面圖時只列這層有的；框裡左邊放選到那種設施的顏色點
 [['aCSel0','aDot0',null],['aCSel','aDot',st.open&&st.view==='flat'?st.flatF:null]].forEach(([id,dot,fl])=>{
  const fp1=fl?FL[LV[fl]].pts:null,cs=CAT.filter(c=>!fp1||c[0]===st.cat||fp1.some(p=>p[0]===c[0]));
  const html='<option value="">'+(fl?fl+' 全部設施':'全部設施（還沒選）')+'</option>'+cs.map(c=>'<option value="'+c[0]+'">'+c[1]+'</option>').join('');
  const s=$(id);if(s.dataset.h!==html){s.innerHTML=html;s.dataset.h=html}s.value=st.cat||'';
  const d=$(dot);d.hidden=!st.cat;if(st.cat)d.style.background=CC[st.cat].c});
 // 平面圖：只列這層有的設施；按了一個，其他反灰，再按一次回全部
 const fp0=st.open&&st.view==='flat'?FL[LV[st.flatF]].pts:null;
 document.querySelectorAll('#aCat [data-cat]').forEach(b=>{const c=b.dataset.cat;b.setAttribute('aria-pressed',c===st.cat);
  b.hidden=!!fp0&&c!==st.cat&&!fp0.some(p=>p[0]===c);b.classList.toggle('dim',!!fp0&&!!st.cat&&c!==st.cat)});
}

// ---------- 手指操作 ----------
const pts=new Map();let g0=null,ga=null,moved=false,t0=0,d0=null;
function inPoly(x,y,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function tap(x,y){
 if(st.view=='3d'){
  for(let i=FL.length-1;i>=0;i--){const poly=FL[i].outline.map(p=>pr3(p[0],p[1],i));if(inPoly(x,y,poly)){openFlat(FL[i].id);return}}
 }else{
  const [u,v]=fp(x,y);st.me={f:st.flatF,u,v,src:'tap'};st.navOff=null;   // 自己重新放位置＝要看導航，之前按過 ✕ 也要再出現
  st.myF=st.flatF;st.acc=null;
  if(st.watch!=null)stopGps();draw();
 }
}
function xy(e){const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
// iPhone 偶爾漏掉手指放開的事件，舊的手指一直留著，之後每次點都被當成兩指 → 點不到。新的一次觸控（第一根手指）就先清掉
cv.addEventListener('pointerdown',e=>{if(e.isPrimary||e.pointerType==='mouse')pts.clear();try{cv.setPointerCapture(e.pointerId)}catch(x){}const p=xy(e);pts.set(e.pointerId,p);if(pts.size===1){moved=false;t0=Date.now();d0=p}g0=null;ga=null});
cv.addEventListener('pointermove',e=>{
 if(!pts.has(e.pointerId))return;const o=pts.get(e.pointerId),p=xy(e),dx=p[0]-o[0],dy=p[1]-o[1];
 if(d0&&Math.hypot(p[0]-d0[0],p[1]-d0[1])>(e.pointerType==='mouse'?6:14))moved=true;   // 手指點一下常會晃幾點，觸控放寬
 pts.set(e.pointerId,p);
 if(pts.size===1){if(!moved)return;
  if(st.view=='3d'){st.yaw+=dx*.008;st.pitch=Math.max(.2,Math.min(1.4,st.pitch-dy*.006))}else{st.fpx+=dx;st.fpy+=dy}
  draw();return}
 const a=[...pts.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),ang=Math.atan2(a[1][1]-a[0][1],a[1][0]-a[0][0]);moved=true;
 if(g0){const k=d/g0;if(st.view=='3d')st.zoom=Math.max(.6,Math.min(5,st.zoom*k));else{const z=Math.max(.8,Math.min(8,st.fz*k)),r=z/st.fz;st.fpx*=r;st.fpy*=r;st.fz=z;
   if(ga!=null){let da=ang-ga;if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;frot(da,[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2])}}draw()}
 g0=d;ga=ang;
});
function up(e){
 if(!pts.has(e.pointerId))return;const p=pts.get(e.pointerId);pts.delete(e.pointerId);g0=null;ga=null;
 if(!moved&&Date.now()-t0<900&&pts.size===0)tap(p[0],p[1]);
}
cv.addEventListener('pointerup',up);cv.addEventListener('lostpointercapture',e=>{if(pts.has(e.pointerId))up(e)});cv.addEventListener('pointercancel',e=>{pts.delete(e.pointerId);g0=null;ga=null;moved=true});
cv.addEventListener('wheel',e=>{e.preventDefault();const k=e.deltaY<0?1.12:1/1.12;if(st.view=='3d')st.zoom=Math.max(.6,Math.min(5,st.zoom*k));else{const z=Math.max(.8,Math.min(8,st.fz*k)),r=z/st.fz;st.fpx*=r;st.fpy*=r;st.fz=z}draw()},{passive:false});

function mapOpen(on){if(st.open===on)return;st.open=on;const m=$('aMap');m.hidden=!on;document.documentElement.style.overflow=on?'hidden':'';
 if(on){$('aMsgSlot').appendChild($('aMsg'));$('aMsgSlot').appendChild($('aNav'))}
 else{const h=$('aMsgHome');h.appendChild($('aMsg'));h.appendChild($('aNav'))}
 W=0;H=0;requestAnimationFrame(draw)}
function openFlat(id){mapOpen(true);st.view='flat';st.flatF=id;st.fz=1;st.fpx=0;st.fpy=0;draw();if(st.me&&st.me.f===id)center()}
function center(){if(!st.me||st.view!=='flat')return;TF=flatT();const q=pf(st.me.u,st.me.v);st.fpx+=W/2-q[0];st.fpy+=H/2-q[1];
 // 拉回來別讓整層跑出畫面太多
 if(st.fz<=1.01){st.fpx=0;st.fpy=0}draw()}

function onClick(e){
 if(e.target.closest('#aNavX')){e.stopPropagation();st.navOff=$('aNav').dataset.k;arrow();return}
 if(e.target.closest('#aNav')&&!st.open){const f=(st.me&&st.me.f)||st.myF||st.flatF;openFlat(f);if(st.me)center();return}
 const my=e.target.closest('[data-my]');if(my){st.myF=st.myF===my.dataset.my?null:my.dataset.my;if(st.me&&st.myF)st.me.f=st.myF;if(st.view==='flat'&&st.myF)st.flatF=st.myF;draw();return}
 const fl=e.target.closest('[data-flat]');if(fl){openFlat(fl.dataset.flat);return}
 if(e.target.closest('[data-view3d]')){mapOpen(true);st.view='3d';draw();return}
 if(e.target.closest('#aClose')){mapOpen(false);return}
 const c=e.target.closest('[data-cat]');if(c){st.cat=st.cat===c.dataset.cat?null:c.dataset.cat;
  // 目標在別層時，平面圖先看「我在」的那層（要去搭的電梯在這層）
  draw();return}
 if(e.target.closest('#aReset')){st.yaw=-.5;st.pitch=.95;st.zoom=1;st.fz=1;st.fpx=0;st.fpy=0;st.frot=0;draw();return}
 if(e.target.closest('#aGps')){st.watch!=null?stopGps():startGps();return}
 if(e.target.closest('#aCmp')){compass();return}
}
sec.addEventListener('click',onClick);

// ---------- GPS ----------
function stopGps(){if(st.watch!=null)navigator.geolocation.clearWatch(st.watch);st.watch=null;$('aGps').setAttribute('aria-pressed','false');$('aGps').textContent='📍 用 GPS 定位'}
function startGps(){st.navOff=null;
 if(!navigator.geolocation){$('aMsg').textContent='這支手機的瀏覽器不能定位。可以在平面圖上點一下，把自己放上去。';return}
 $('aGps').setAttribute('aria-pressed','true');$('aGps').textContent='📍 定位中（再按停止）';
 st.watch=navigator.geolocation.watchPosition(p=>{
  if(document.body.dataset.view!=='afac'){stopGps();return}
  const [u,v]=ll2uv(p.coords.latitude,p.coords.longitude),far=dist([u,v],[CU,CV]);
  if(far>1500){stopGps();$('aMsg').textContent='你現在不在福岡機場附近（離航廈約 '+(far>=10000?Math.round(far/1000):(far/1000).toFixed(1))+' 公里）。要試用的話，在平面圖上點一下，把自己放上去。';return}
  st.acc=p.coords.accuracy;st.me={f:st.myF||st.flatF,u,v,src:'gps'};if(!st.myF)st.myF=st.me.f;draw();
 },err=>{stopGps();$('aMsg').textContent=err.code===1?'沒有拿到定位權限。可以在平面圖上點一下，把自己放上去。':'定位沒成功（室內常常收不到）。可以在平面圖上點一下，把自己放上去。'},{enableHighAccuracy:true,maximumAge:3000,timeout:20000});
}

// ---------- 指南針 ----------
function onOri(e){
 let h=null;
 if(typeof e.webkitCompassHeading==='number')h=e.webkitCompassHeading;
 else if(e.absolute&&typeof e.alpha==='number')h=360-e.alpha;
 if(h==null)return;
 const so=(screen.orientation&&typeof screen.orientation.angle==='number')?screen.orientation.angle:(window.orientation||0);
 st.head=((h+so)%360+360)%360;arrow();
 if(st.me&&!st.raf)st.raf=requestAnimationFrame(()=>{st.raf=0;if(document.body.dataset.view==='afac')draw()});
}
async function compass(){
 if(st.cmp){window.removeEventListener('deviceorientationabsolute',onOri);window.removeEventListener('deviceorientation',onOri);st.cmp=false;st.head=null;$('aCmp').setAttribute('aria-pressed','false');$('aCmp').textContent='🧭 開指南針';arrow();return}
 try{
  if(window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==='function'){
   const r=await DeviceOrientationEvent.requestPermission();if(r!=='granted'){$('aMsg').textContent='沒有拿到指南針權限，箭頭會照平面圖方向。';return}}
  if(!window.DeviceOrientationEvent){$('aMsg').textContent='這支手機的瀏覽器沒有指南針，箭頭會照平面圖方向。';return}
  window.addEventListener('deviceorientationabsolute',onOri);window.addEventListener('deviceorientation',onOri);
  st.cmp=true;$('aCmp').setAttribute('aria-pressed','true');$('aCmp').textContent='🧭 指南針開著（再按關掉）';
 }catch(e){$('aMsg').textContent='指南針沒打開，箭頭會照平面圖方向。'}
}

window.addEventListener('resize',()=>{if(document.body.dataset.view==='afac')draw()});
function open(){if(window.JFW_NAV)window.JFW_NAV.show('afac');setTimeout(draw,40)}
// 離開這一頁時把地圖關掉
new MutationObserver(()=>{if(document.body.dataset.view!=='afac'&&st.open)mapOpen(false)}).observe(document.body,{attributes:true,attributeFilter:['data-view']});
window.JFW_AFAC={open,draw};
open();
})();
