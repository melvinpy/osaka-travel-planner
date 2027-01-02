// JAPAN FREE Walking：遊戲「機長出擊」（直向捲動的飛機射擊，單人）
// 遊戲選單按「機長出擊」才載入。手指按住拖曳移動飛機，飛機會自動射擊；一共 10 關（大阪、京都、奈良、東京、富士山、北海道、福岡、廣島、沖繩、東京夜晚），
// 每關 10 波加頭目（Melvin 的 10 隻醜萌怪 m0–m9 各當一關的頭目），過關開放下一關（記在 jfw_shoot.stage）。
// 地面怪：醜萌怪會從地上冒出來（碰到的房子大樓垮掉），有的還會邊走邊撞；右下角「低飛」鈕按了機長飛低一點，子彈才打得到地面怪，
// 低飛時打不到空中的萌怪和頭目（Melvin 1/2 要的），要按「拉高」才打得到；地面怪都沒了會自己拉高。
// 打倒萌怪會掉星星，吃滿升級子彈（Lv.1–5）；大隻的會掉愛心補血。左下角招財手充滿後按一下：招財貓舉手，畫面上的敵人子彈全部變成金幣。
// 分數只存在這支手機（localStorage jfw_shoot），跟其他遊戲分開；不上 Supabase、不用登入。聲音開關存 jfw_shoot_mute。
// 玩家飛機：招財貓機長的俯視圖（機頭朝上），跟 flight.js「飛行中」航線地圖上那架機長飛機同一份 SVG，螺旋槳在畫布上轉。
// 敵人：Melvin 的 11 隻醜萌怪（slot/m0–m10.webp，跟拉霸同一批，從他的六視圖正面切下來，沒有重畫）；頭目是放大的同一批萌怪。測試網址：?shoots=3 從第 3 關開始、?shootw=10 直接打頭目。
// 地面是真的 3D（shoot3d.js，three.js）：斜上方往下看，房子大樓高低不同、河和港口往下凹、公園有小山、頭目時大阪城捲進來，有影子和雲。手機不支援時用 2D 地面（房子畫成屋頂＋正面牆＋影子）。
// 遊戲類型參考一般的直向射擊遊戲，名字、畫面、角色和介面都是這個網站自己的。
// 角色版權：招財貓機長、醜萌怪的設計 © 2026 melvinpy，保留所有權利。不在 LICENSE 的非商業授權範圍內，未經作者書面同意，任何人不得使用、複製、修改或改作。詳見 NOTICE.md。
(function(){
'use strict';
const W=360,CH=480; // 邏輯寬度（畫面一律當 360 寬來算）、地圖一塊的高度
const LV_NEED=[6,10,14,18]; // 升到 Lv.2、3、4、5 各要吃幾顆星星
const HPMAX=100;
const SW=76,SH=76; // 機長飛機在畫面上的大小（俯視圖是正方形）
// 招財貓機長俯視圖：跟 flight.js「飛行中」航線地圖上那架從上往下看的機長飛機同一份（機頭朝上）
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
 '</g></svg>';
// ---------- 關卡：10 波＋頭目（要調難度改這裡） ----------
// 每一波是 [秒數, 產生敵人] 的清單；k：s 小隻／m 中隻／b 大隻；img：第幾隻萌怪；mv：怎麼移動；fire：怎麼射
const sm=(img,mv,fire)=>({k:'s',img,mv,fire});
const md=(img,mv,fire)=>({k:'m',img,mv,fire});
const bg=(img,mv,fire)=>({k:'b',img,mv,fire});
const fall=(x,vy,A,w)=>({t:'fall',x,vy,A:A||0,w:w||1.6});
const hover=(x,y,stay,from)=>({t:'hover',x,y,stay,from:from||x});
const sweep=(side,y0,y1)=>({t:'sweep',side,y0,y1});
const dive=(x,y)=>({t:'dive',x,y});
const orbit=(cx,ph,R)=>({t:'orbit',cx,ph,R:R||70});
const aim=(every,first)=>({t:'aim',every,first:first||1});
const rep=(n,dt,f)=>[...Array(n).keys()].map(i=>[i*dt,f(i)]);
const shift=(t0,arr)=>arr.map(([t,e])=>[t+t0,e]);
const WAVES=[
 [...rep(5,.35,i=>sm(0,fall(60+i*60,70))),...shift(3,rep(5,.45,i=>sm(1,fall(i%2?110:250,62,60,1.8))))],
 [...[[180,90],[135,115],[225,115],[90,140],[270,140],[45,165],[315,165]].map(([x,y],i)=>[i*.15,sm(2,hover(x,y,2.6),aim(2.4,.8+i*.2))]),...shift(5,rep(4,.4,()=>sm(3,sweep(0,70,260))))],
 [...rep(6,.4,()=>sm(4,sweep(0,60,240),aim(3.2,1))),...shift(2.6,rep(6,.4,()=>sm(4,sweep(1,80,260),aim(3.2,1.2)))),[1.5,md(5,hover(180,120,5),{t:'aim3',every:2.2,first:1})]],
 [[0,md(5,hover(100,125,6,60),{t:'ring',n:8,every:2.6,first:1})],[.3,md(5,hover(260,125,6,300),{t:'ring',n:8,every:2.6,first:2.2})],...shift(1,rep(8,.5,i=>sm(1,fall(40+(i*97)%280,75,40,2))))],
 [[0,bg(7,hover(180,135,99),{t:'boss5',every:1.9,first:1.2})],...shift(2,rep(6,.9,i=>sm(8,dive(50+i*52,90))))],
 [...rep(10,.45,i=>sm(8,dive(36+(i*71)%288,70+(i%3)*25))),[2,md(9,sweep(0,90,200),aim(1.8,.6))],[4,md(9,sweep(1,90,200),aim(1.8,.6))]],
 [...rep(8,.12,i=>sm(9,orbit(180,i*Math.PI/4),{t:'down',every:3,first:1+i*.3})),[5,md(2,hover(90,130,4),{t:'aim3',every:2,first:.8})],[5.2,md(2,hover(270,130,4),{t:'aim3',every:2,first:1.6})]],
 [...[0,1,2].flatMap(r=>rep(5,.15,i=>[r*2.2,sm(10,fall(50+i*65,85),r==1&&i%2?aim(2.5,.8):null)]).map(([t,[t2,e]])=>[t+t2,e])),[3,md(3,hover(180,110,5),{t:'ring',n:10,every:2.2,first:1})]],
 [[0,bg(3,hover(95,140,99,30),{t:'ring',n:12,every:2.8,first:1.5})],[.5,bg(4,hover(265,140,99,330),{t:'aim3',every:1.6,first:1})],...shift(3,rep(8,.5,i=>sm(i%2?0:1,sweep(i%2,80,220))))],
 [...rep(7,.35,()=>sm(6,sweep(0,60,200),aim(3,1))),...shift(1.2,rep(7,.35,()=>sm(6,sweep(1,70,220),aim(3,1.2)))),...shift(4,rep(6,.4,i=>sm(5,dive(60+i*48,85)))),[6,md(10,hover(120,120,5),{t:'aim3',every:1.8,first:.8})],[6.2,md(10,hover(240,120,5),{t:'ring',n:9,every:2.4,first:1.4})]]
];
const KIND={s:{size:44,hp:4,hpw:.35,score:100,stars:1,heal:0},m:{size:60,hp:16,hpw:1.2,score:300,stars:3,heal:.15},b:{size:88,hp:70,hpw:6,score:800,stars:6,heal:1},
 g:{size:78,hp:9,hpw:.7,score:250,stars:2,heal:.12}}; // g：從地面冒出來的醜萌怪（要按「低飛」才打得到）
const BOSS={img:6,size:150,hp:800,score:5000};
// ---------- 10 關：每關一個地方（每塊地圖是什麼、顏色、地標）和一隻頭目（Melvin 的 10 隻醜萌怪 m0–m9 各當一次） ----------
// regs：第 k 塊地圖（每塊 480 長）是 sea 海／shore 海→陸／shore2 陸→海／city 街／river 河／park 公園／field 田，用完就重複最後一個
// look：3D 地面的顏色和房子（shoot3d.js 讀），mark：頭目出現時捲進來的地標
const STAGES=[
 {id:'osaka',name:'大阪',intro:'大阪上空出現一大群醜萌怪！',mname:'大阪城',boss:6,regs:['sea','sea','shore','city','city','city','river','city','city','park'],look:{},mark:'osakajo'},
 {id:'kyoto',name:'京都',intro:'醜萌怪跑到京都的老街和寺廟了',mname:'五重塔',boss:0,regs:['city','city','river','city','park','city','field','city','river','city','park','city','field','park','park','park'],look:{roofs:['#4a4a52','#5b5048','#3e3e46','#6b5a4a','#7a5a3a'],walls:['#e9dcc4','#d9c4a0','#c9a882','#efe4cf'],mix:[.1,.13,.86,.98],towerH:[30,48],trees:'autumn'},mark:'pagoda'},
 {id:'nara',name:'奈良',intro:'小鹿的公園裡也冒出醜萌怪',mname:'大佛殿',boss:1,regs:['field','field','city','park','river','park','city','park','field','city','park','river','park','park','park','park'],look:{mix:[.16,.19,.84,.97],towerH:[30,50],deer:1},mark:'daibutsu'},
 {id:'tokyo',name:'東京',intro:'東京的高樓之間都是醜萌怪',mname:'東京鐵塔',boss:2,regs:['sea','shore','city','city','river','city','city','city','park','city','river','city','city','park','city','city'],look:{mix:[.05,.09,.3,.6],towerH:[60,150]},mark:'tokyotower'},
 {id:'fuji',name:'富士山',intro:'飛過田野，往富士山前進',mname:'富士山',boss:3,regs:['city','field','field','city','field','river','field','park','field','city','field','park','field','field','park','park'],look:{mix:[.14,.17,.86,.98],towerH:[30,45]},mark:'fuji'},
 {id:'hokkaido',name:'北海道',intro:'下雪的北海道，醜萌怪也不怕冷',mname:'札幌時計台',boss:4,regs:['field','city','city','park','city','river','city','park','field','city','city','river','park','city','park','park'],look:{snow:1,trees:'snow',light:'snow',mix:[.12,.15,.6,.9],towerH:[40,80]},mark:'clock'},
 {id:'fukuoka',name:'福岡',intro:'從博多灣飛進福岡市區',mname:'福岡塔',boss:5,regs:['sea','shore','city','city','river','city','city','park','city','river','city','city','park','city','park','park'],look:{mix:[.1,.14,.55,.85]},mark:'fukuokatower'},
 {id:'hiroshima',name:'廣島',intro:'穿過廣島市區，飛向海上的大鳥居',mname:'嚴島大鳥居',boss:7,regs:['city','city','river','city','park','city','river','city','city','park','city','river','city','shore2','sea','sea'],look:{mix:[.12,.16,.62,.9],towerH:[40,70]},mark:'otorii'},
 {id:'okinawa',name:'沖繩',intro:'藍綠色的沖繩海，醜萌怪在度假',mname:'首里城',boss:8,regs:['sea','sea','shore','city','park','city','field','city','park','city','river','city','field','park','park','park'],look:{tropic:1,trees:'palm',roofs:['#e06a3a','#d9d2c4','#ffffff','#5fb0c8','#e3934a'],walls:['#ffffff','#f3efe6','#efe4cf'],apts:['#ffffff','#f1ede4','#e9e4da'],mix:[.14,.18,.5,.92],towerH:[30,50],water:'#2fc1c9',sea:'#1a9cb0',sand:'#f3e2b0',river:'#2a8fa0'},mark:'shuri'},
 {id:'night',name:'東京夜晚',intro:'最後一關！晚上的東京，醜萌怪大集合',mname:'晴空塔',boss:9,regs:['city','city','river','city','city','park','city','river','city','city','city','river','city','park','city','city'],look:{light:'night',mix:[.05,.09,.3,.6],towerH:[60,140]},mark:'skytree'}
];
// 難度：關卡越後面，萌怪越耐打、射得越快；地面怪越來越多
const DIFF=s=>({hp:1+.13*s,fire:Math.max(.68,1-.035*s),sp:1+.03*s});
function stageWaves(s){const off=(s*3)%11;
 return WAVES.map((w,wi)=>{const a=w.map(([t,e])=>[t,Object.assign({},e,{img:s?(e.img+off)%11:e.img})]);
  let ng=Math.min(4,Math.floor((s+2)*(wi+1)/10));if(wi==1&&ng<1)ng=1;
  for(let i=0;i<ng;i++)a.push([1.2+i*2.4,{k:'g',img:(off+wi*3+i*5)%11,walk:s>=2&&(i%2==1)}]);return a})}
const ENGINE={WAVES,KIND,BOSS,LV_NEED,STAGES,stageWaves};
if(typeof module!=='undefined'&&module.exports&&typeof window==='undefined'){module.exports=ENGINE;return}

// ---------- 存檔（只在這支手機） ----------
function load(){try{const o=JSON.parse(localStorage.getItem('jfw_shoot')||'null');if(o&&typeof o.best=='number'){if(typeof o.stage!='number')o.stage=0;return o}}catch(e){}return {best:0,plays:0,clears:0,stage:0}}
function save(){try{localStorage.setItem('jfw_shoot',JSON.stringify(REC))}catch(e){}}
let REC=load();

// ---------- 樣式 ----------
const css=document.createElement('style');
css.textContent=
'#shg{position:fixed;inset:0;z-index:2600;background:#0d1a2b;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overscroll-behavior:none}'+
'#shg .shw{position:absolute;top:0;bottom:0;left:50%;transform:translateX(-50%);overflow:hidden}'+
'#shg canvas{position:absolute;inset:0;display:block;width:100%;height:100%;touch-action:none}'+
'#shg .shtop{position:absolute;top:0;right:0;display:flex;gap:6px;padding:calc(env(safe-area-inset-top,0px) + 8px) 8px 0 0}'+
'#shg .shtop button,#shg .shov button{font:700 13px/1 -apple-system,"PingFang TC","Noto Sans TC",sans-serif;border:0;border-radius:999px;cursor:pointer}'+
'#shg .shtop button{min-height:32px;padding:0 12px;background:rgba(20,14,8,.6);color:#fff}'+
'#shg .shsk{position:absolute;left:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 16px);width:70px;height:70px;border-radius:50%;border:3px solid #fff;padding:0;cursor:pointer;background:conic-gradient(#ffb400 var(--p,0%),rgba(20,14,8,.55) 0);box-shadow:0 2px 8px rgba(0,0,0,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff}'+
'#shg .shsk svg{width:34px;height:34px;margin-top:2px;display:block}#shg .shsk b{font:800 12px/1 -apple-system,sans-serif;text-shadow:0 1px 2px #000}'+
'#shg .shsk.rdy{animation:shPulse .9s ease-in-out infinite}@keyframes shPulse{50%{box-shadow:0 0 0 6px rgba(255,180,0,.45),0 0 18px #ffb400}}'+
'#shg .shlo{position:absolute;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 16px);width:70px;height:70px;border-radius:50%;border:3px solid #fff;padding:0;cursor:pointer;background:rgba(20,14,8,.55);box-shadow:0 2px 8px rgba(0,0,0,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;gap:1px}'+
'#shg .shlo[hidden]{display:none}#shg .shlo svg{width:28px;height:28px;display:block}#shg .shlo b{font:800 12px/1 -apple-system,"PingFang TC",sans-serif;text-shadow:0 1px 2px #000}'+
'#shg .shlo.on{background:#0a8f5a}#shg .shlo.call{animation:shPulse2 .8s ease-in-out infinite}@keyframes shPulse2{50%{box-shadow:0 0 0 6px rgba(80,220,140,.5),0 0 16px #3fd08a}}'+
'#shg .stg{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:8px}#shg .stg button{min-height:46px;font-size:12px;line-height:1.2;padding:2px;background:#efe4cf;color:#2a1d16;border-radius:12px}'+
'#shg .stg button b{display:block;font-size:15px}#shg .stg button.cur{background:#e6261f;color:#fff}#shg .stg button:disabled{opacity:.38;cursor:default}'+
'#shg .shov{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(8,14,26,.45);padding:20px}'+
'#shg .shov[hidden],#shg canvas[hidden]{display:none}'+
'#shg .shp{width:min(100%,320px);background:#fffaf0;border-radius:20px;padding:18px 18px 14px;text-align:center;color:#2a1d16;box-shadow:0 8px 30px rgba(0,0,0,.35);font-family:-apple-system,"PingFang TC","Noto Sans TC",sans-serif}'+
'#shg .shp h2{margin:2px 0 6px;font-size:24px}#shg .shp p{margin:6px 0;font-size:14px;line-height:1.55}#shg .shp .big{font-size:30px;font-weight:800;color:#e6261f;margin:4px 0}'+
'#shg .shp ul{text-align:left;margin:6px 0 8px;padding-left:20px;list-style:disc;font-size:13.5px;line-height:1.6}'+
'#shg .shp .bts{display:flex;flex-direction:column;gap:8px;margin-top:12px}#shg .shp .bts button{min-height:44px;font-size:16px}'+
'#shg .shp .pri{background:#e6261f;color:#fff}#shg .shp .sec{background:#efe4cf;color:#2a1d16}'+
'#shg .shp .cr{margin-top:10px;font-size:10.5px;color:#8a7a66}'+
'#shg .shp .pil{width:96px;height:96px;margin:-2px auto 0;display:block;filter:drop-shadow(6px 8px 3px rgba(0,0,0,.22))}';
document.head.appendChild(css);

// ---------- 音效（Web Audio 自己合成，沒有音檔） ----------
const SND={mute:(()=>{try{return localStorage.getItem('jfw_shoot_mute')==='1'}catch(e){return false}})(),ac:null,last:{},
 ctx(){if(this.mute)return null;try{if(!this.ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;this.ac=new A()}if(this.ac.state==='suspended')this.ac.resume()}catch(e){return null}return this.ac},
 ok(k,gap){const n=performance.now();if(this.last[k]&&n-this.last[k]<gap)return false;this.last[k]=n;return true},
 tone(f,d,type,vol,at,slide){const a=this.ctx();if(!a)return;const t=a.currentTime+(at||0),o=a.createOscillator(),g=a.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+d);
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol||.1,t+.01);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.02)},
 noise(d,vol,at,hp){const a=this.ctx();if(!a)return;const t=a.currentTime+(at||0),n=Math.floor(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*(1-i/n);
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=hp||1800;g.gain.value=vol||.2;s.connect(f).connect(g).connect(a.destination);s.start(t)},
 shot(){if(this.ok('s',150))this.tone(1500,.04,'triangle',.025,0,1100)},
 hit(){if(this.ok('h',60))this.tone(520,.04,'square',.03)},
 pop(big){if(!this.ok('p',big?0:45))return;this.noise(big?.5:.18,big?.32:.16,0,big?900:2200);this.tone(big?110:300,big?.4:.12,'triangle',big?.2:.1,0,big?40:120)},
 star(){if(this.ok('st',55))this.tone(1320,.07,'sine',.07,0,1980)},
 lvup(){[660,880,1100,1320].forEach((f,i)=>this.tone(f,.12,'square',.06,i*.07))},
 hurt(){this.tone(180,.22,'sawtooth',.12,0,90);this.noise(.15,.12)},
 heal(){[700,1000,1400].forEach((f,i)=>this.tone(f,.12,'sine',.08,i*.06))},
 skill(){[523,659,784,1047,1319].forEach((f,i)=>this.tone(f,.2,'triangle',.09,i*.06));this.tone(2600,.6,'sine',.03,.2,3400)},
 coin(){if(this.ok('c',70))this.tone(1900,.05,'square',.03,0,2500)},
 warn(){for(let i=0;i<4;i++){this.tone(660,.32,'sawtooth',.07,i*.7,440);this.tone(440,.32,'sawtooth',.07,i*.7+.35,660)}},
 win(){[523,659,784,1047,784,1047,1319].forEach((f,i)=>this.tone(f,.18,'square',.07,i*.13))},
 lose(){[392,330,262,196].forEach((f,i)=>this.tone(f,.25,'triangle',.1,i*.2))},
 rumble(){if(this.ok('r',300)){this.noise(.7,.14,0,260);this.tone(60,.6,'sawtooth',.05,0,40)}},
 crash(){if(this.ok('cr',120)){this.noise(.45,.3,0,700);this.tone(140,.3,'square',.06,0,50)}},
 dive(up){this.tone(up?300:700,.35,'sine',.07,0,up?700:300)}
};

// ---------- 小工具 ----------
const rnd=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function mk(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c}
function svgImg(svg,w,h){return new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);
 im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace(' xmlns="http://www.w3.org/2000/svg"','').replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="'+Math.round(w)+'" height="'+Math.round(h)+'" '))})}
function loadImg(src){return new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);im.src=src})}

// ---------- 狀態 ----------
let GR=null,cv3=null,gr3=0,S3V='shoot3d.js?v=2',root=null,cv=null,g=null,api=null,raf=0,lastT=0,running=false;
let gw=360,gh=640,S=1,H=640,R=2,topPad=10;
let IMG=[],WHITE=[],SHIP=null,SPR={},CASTLE=null;
let st='title',paused=false,curStage=0,WV=WAVES;
const DEST2=[]; // 2D 地面被撞壞的地方（沒有 3D 時用）
let G=null; // 一局的資料
let GOD=false; // 測試用：不會被打到
const chunks=new Map();
let scroll=0,castleY=null;
let drag=null,keys={};

function newGame(stage,fromWave,snap){later.length=0;curStage=stage||0;WV=stageWaves(curStage);
 G={stage:curStage,alt:0,low:false,lowIdle:0,wave:fromWave||0,phase:'banner',pt:0,script:null,si:0,spawned:0,killed:0,total:0,
  x:W/2,y:H-120,hp:HPMAX,inv:0,lv:snap?snap.lv:1,stars:snap?snap.stars:0,skill:snap?snap.skill:0,score:snap?snap.score:0,
  fireT:0,en:[],pb:[],eb:[],it:[],fx:[],txt:[],boss:null,paw:0,shake:0,time:0,snap:null,bossIntro:0,intro:fromWave?0:2.2};
 G.snap={lv:G.lv,stars:G.stars,skill:G.skill,score:G.score};
 if(fromWave>=WV.length){G.phase='warn';G.pt=0}
}
// 換到第 s 關的地圖（2D 和 3D 都重來）
function setMap(s){curStage=s;chunks.clear();DEST2.length=0;MARK2=null;scroll=0;castleY=null;if(GR){try{GR.setStage(STAGES[s])}catch(e){drop3d()}}}

// ---------- 畫面大小 ----------
function layout(){if(!root)return;
 const vw=root.clientWidth||innerWidth,vh=root.clientHeight||innerHeight;
 gw=Math.min(vw,Math.round(vh*.68));gh=vh;
 const w=root.querySelector('.shw');w.style.width=gw+'px';
 S=gw/W;H=gh/S;const dpr=Math.min(window.devicePixelRatio||1,2.5);const nR=S*dpr;
 cv.width=Math.round(gw*dpr);cv.height=Math.round(gh*dpr);
 const pr=document.createElement('div');pr.style.cssText='position:absolute;top:0;height:0;padding-top:env(safe-area-inset-top,0px);visibility:hidden';root.appendChild(pr);topPad=(pr.offsetHeight||0)/S+8;pr.remove();
 if(Math.abs(nR-R)>.01||!SPR.coin){R=nR;chunks.clear();buildSprites()}
 if(GR){GR.resize(gw,gh,dpr);GR.setView(W,H);gr3=0}
 if(G){G.x=clamp(G.x,20,W-20);G.y=clamp(G.y,topPad+60,H-40)}
}

// ---------- 預先畫好的小圖 ----------
function buildSprites(){
 const s=(w,h,f)=>{const c=mk(w*R,h*R),x=c.getContext('2d');x.scale(R,R);f(x);return c};
 SPR.coin=s(12,16,x=>{x.fillStyle='#b8860b';x.beginPath();x.ellipse(6,8,5.6,7.6,0,0,7);x.fill();const gr=x.createLinearGradient(0,0,12,16);gr.addColorStop(0,'#fff3a0');gr.addColorStop(.5,'#ffc61a');gr.addColorStop(1,'#e59a00');x.fillStyle=gr;x.beginPath();x.ellipse(6,8,4.6,6.6,0,0,7);x.fill();x.strokeStyle='#b8860b';x.lineWidth=.8;x.beginPath();x.ellipse(6,8,2.8,4.4,0,0,7);x.stroke();x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.ellipse(4.2,5.2,1.1,2,-.4,0,7);x.fill()});
 SPR.coinB=s(16,20,x=>{x.fillStyle='rgba(255,220,80,.35)';x.beginPath();x.ellipse(8,10,8,10,0,0,7);x.fill();x.drawImage(SPR.coin,2,2,12,16)});
 const orb=(r,c1,c2)=>s(r*2+4,r*2+4,x=>{const m=r+2;const gr=x.createRadialGradient(m-r*.3,m-r*.3,r*.1,m,m,r);gr.addColorStop(0,'#fff');gr.addColorStop(.35,c1);gr.addColorStop(1,c2);x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.arc(m,m,r+1.6,0,7);x.fill();x.fillStyle=gr;x.beginPath();x.arc(m,m,r,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=1.2;x.beginPath();x.arc(m,m,r,0,7);x.stroke()});
 SPR.eb=orb(5,'#ff6fc8','#b0128a');SPR.ebB=orb(8,'#ffa13d','#d03a00');
 SPR.star=s(20,20,x=>{x.translate(10,10);x.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?4.2:9;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.closePath();x.fillStyle='#ffd21f';x.strokeStyle='#c77a00';x.lineWidth=1.4;x.lineJoin='round';x.fill();x.stroke();x.fillStyle='rgba(255,255,255,.8)';x.beginPath();x.arc(-2.5,-3,1.6,0,7);x.fill()});
 SPR.heart=s(24,22,x=>{x.translate(12,11);x.beginPath();x.moveTo(0,8);x.bezierCurveTo(-13,-1,-7,-12,0,-5);x.bezierCurveTo(7,-12,13,-1,0,8);x.fillStyle='#ff5c8a';x.strokeStyle='#fff';x.lineWidth=2;x.fill();x.stroke();x.fillStyle='#fff';x.fillRect(-1.2,-4.5,2.4,7);x.fillRect(-3.5,-2.2,7,2.4)});
 SPR.puff=s(40,40,x=>{const gr=x.createRadialGradient(20,20,2,20,20,20);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.6,'rgba(255,255,255,.8)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.beginPath();x.arc(20,20,20,0,7);x.fill()});
 SPR.dust=s(40,40,x=>{const gr=x.createRadialGradient(20,20,2,20,20,20);gr.addColorStop(0,'rgba(196,170,130,1)');gr.addColorStop(.6,'rgba(170,140,100,.75)');gr.addColorStop(1,'rgba(150,120,90,0)');x.fillStyle=gr;x.beginPath();x.arc(20,20,20,0,7);x.fill()});
 SPR.spark=s(16,16,x=>{const gr=x.createRadialGradient(8,8,0,8,8,8);gr.addColorStop(0,'#fff');gr.addColorStop(.4,'#ffd24a');gr.addColorStop(1,'rgba(255,120,0,0)');x.fillStyle=gr;x.fillRect(0,0,16,16)});
 // 萌怪的白色剪影（被打到時閃一下）
 WHITE=IMG.map(im=>{if(!im)return null;const c=mk(96,96),x=c.getContext('2d');x.drawImage(im,0,0,96,96);x.globalCompositeOperation='source-in';x.fillStyle='#fff';x.fillRect(0,0,96,96);return c});
 CASTLE=buildCastle();MARK2=null;
 buildShip();
}
async function buildShip(){const w=SW*R,h=SH*R;const a=await svgImg(PLANE,w,h);if(a){SHIP=mk(w,h);SHIP.getContext('2d').drawImage(a,0,0,w,h)}}

// ---------- 地圖（大阪：海港 → 街道 → 河邊 → 街道 → 公園；每塊 360×480，用到才畫） ----------
const ROOF=['#c8553d','#4a7bb7','#8a8f98','#5a9e6f','#e3934a','#3f9a9a','#b5651d','#7a64b0'];
function region(k){const r=STAGES[curStage].regs;return r[Math.max(0,Math.min(k,r.length-1))]}
// 這個位置是不是陸地（地面怪不會從水裡冒出來）；m 是離起點多遠、x 是 0–360
function isLand(x2,m){const k=Math.floor(m/CH),y2=(k+1)*CH-m,rg=region(k);if(rg=='sea')return false;if(rg=='shore')return y2<262;if(rg=='shore2')return y2>220;if(rg=='river')return y2<140||y2>320;return true}
function getChunk(k){let c=chunks.get(k);if(c)return c;c=drawChunk(k);chunks.set(k,c);if(chunks.size>5){const ks=[...chunks.keys()].sort((a,b)=>a-b);for(const kk of ks){if(chunks.size<=5)break;if(Math.abs(kk-k)>2)chunks.delete(kk)}}return c}
function drawChunk(k){const c=mk(W*R,CH*R),x=c.getContext('2d');x.scale(R,R);const r=mulberry(k*7919+13),R2=(a,b)=>a+r()*(b-a);
 const reg=region(k);
 const shade=(hex,f)=>{const n=parseInt(hex.slice(1),16),c=v=>Math.max(0,Math.min(255,Math.round(f<1?v*f:v+(255-v)*(f-1))));return 'rgb('+c(n>>16)+','+c(n>>8&255)+','+c(n&255)+')'};
 const tree=(tx,ty,tr,col)=>{col=col||'#4f9a45';x.fillStyle='rgba(0,0,0,.22)';x.beginPath();x.ellipse(tx+tr*.45,ty+tr*.35,tr*.95,tr*.6,0,0,7);x.fill();x.fillStyle='#7a5230';x.fillRect(tx-1.6,ty-tr*.1,3.2,tr*.55);
  const cy=ty-tr*.45,gr=x.createRadialGradient(tx-tr*.35,cy-tr*.4,tr*.15,tx,cy,tr);gr.addColorStop(0,shade(col,1.35));gr.addColorStop(.7,col);gr.addColorStop(1,shade(col,.72));x.fillStyle=gr;x.beginPath();x.arc(tx,cy,tr,0,7);x.fill()};
 const sakura=(tx,ty,tr)=>{tree(tx,ty,tr,'#f0a0bf');x.fillStyle='#fde0ea';for(let i=0;i<4;i++){x.beginPath();x.arc(tx+R2(-tr*.5,tr*.4),ty-tr*.45+R2(-tr*.6,tr*.3),tr*.24,0,7);x.fill()}};
 // 立體的房子：從南邊斜斜往下看，上面是屋頂，下面看得到正面的牆（有窗戶），右邊有影子
 const house=(hx,hy,w,h,col,z,flat)=>{z=Math.min(z==null?Math.round(R2(9,14)):z,h-9);const rh=h-z;
  x.fillStyle='rgba(0,0,0,.3)';x.beginPath();x.moveTo(hx+w,hy+2);x.lineTo(hx+w+z*.55,hy+2+z*.35);x.lineTo(hx+w+z*.55,hy+h+z*.2);x.lineTo(hx+z*.55,hy+h+z*.2);x.lineTo(hx,hy+h);x.closePath();x.fill();
  x.fillStyle=shade(col,.62);x.fillRect(hx,hy+rh,w,z);
  x.fillStyle='rgba(255,236,170,.85)';const fl=Math.max(1,Math.floor((z-3)/6));for(let f=0;f<fl;f++)for(let wx=hx+3;wx<hx+w-4;wx+=7)x.fillRect(wx,hy+rh+3+f*6,3.4,3);
  if(!flat&&z>=7){x.fillStyle='#5a3a22';x.fillRect(hx+w/2-2.5,hy+h-5,5,5)}
  if(flat){x.fillStyle=col;x.fillRect(hx,hy,w,rh);x.strokeStyle=shade(col,.75);x.lineWidth=1.6;x.strokeRect(hx+2.5,hy+2.5,w-5,rh-5);x.fillStyle=shade(col,1.25);if(w>26&&rh>14){x.fillRect(hx+6,hy+5,7,5);x.fillRect(hx+w-14,hy+rh-11,8,6)}}
  else{x.fillStyle=shade(col,1.18);x.fillRect(hx,hy,w,rh/2);x.fillStyle=col;x.fillRect(hx,hy+rh/2,w,rh/2);x.strokeStyle=shade(col,.7);x.lineWidth=1;x.beginPath();x.moveTo(hx+2,hy+rh/2);x.lineTo(hx+w-2,hy+rh/2);x.stroke();
   x.fillStyle=shade(col,.82);x.beginPath();x.moveTo(hx,hy);x.lineTo(hx+4,hy+rh/2);x.lineTo(hx,hy+rh);x.fill();x.beginPath();x.moveTo(hx+w,hy);x.lineTo(hx+w-4,hy+rh/2);x.lineTo(hx+w,hy+rh);x.fill()}
  x.strokeStyle='rgba(50,28,18,.6)';x.lineWidth=1;x.strokeRect(hx+.5,hy+.5,w-1,h-1);x.beginPath();x.moveTo(hx,hy+rh+.5);x.lineTo(hx+w,hy+rh+.5);x.stroke()};
 const road=(rx,ry,w,h,vert)=>{x.fillStyle='#6b6f78';x.fillRect(rx,ry,w,h);x.strokeStyle='#f4f1e8';x.lineWidth=1.6;x.setLineDash([8,8]);x.beginPath();if(vert){x.moveTo(rx+w/2,ry);x.lineTo(rx+w/2,ry+h)}else{x.moveTo(rx,ry+h/2);x.lineTo(rx+w,ry+h/2)}x.stroke();x.setLineDash([])};
 const car=(cx,cy,vert)=>{const col=ROOF[Math.floor(r()*ROOF.length)],W2=vert?10:16,H2=vert?16:10;x.fillStyle='rgba(0,0,0,.28)';x.fillRect(cx-W2/2+2,cy-H2/2+2,W2,H2);x.fillStyle=shade(col,.7);x.fillRect(cx-W2/2,cy-H2/2,W2,H2);x.fillStyle=col;vert?x.fillRect(cx-W2/2,cy-H2/2,W2,H2-3):x.fillRect(cx-W2/2,cy-H2/2,W2,H2-3);x.fillStyle=shade(col,1.3);vert?x.fillRect(cx-3.5,cy-3,7,6):x.fillRect(cx-5,cy-3.5,8,4.5);x.fillStyle='#cfe8ff';vert?x.fillRect(cx-3.5,cy-6.5,7,3):x.fillRect(cx+3.5,cy-3.5,3,4.5)};
 const water=(y0,y1,c1,c2)=>{const gr=x.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,c1);gr.addColorStop(1,c2);x.fillStyle=gr;x.fillRect(0,y0,W,y1-y0);x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=1.4;for(let i=0;i<(y1-y0)/9;i++){const wx=R2(0,W),wy=R2(y0+4,y1-4);x.beginPath();x.arc(wx,wy,5,Math.PI*1.15,Math.PI*1.85);x.stroke()}};
 const boat=(bx,by,col)=>{x.strokeStyle='rgba(255,255,255,.6)';x.lineWidth=1.5;x.beginPath();x.moveTo(bx-9,by+22);x.lineTo(bx,by+8);x.lineTo(bx+9,by+22);x.stroke();x.fillStyle='#fff';x.beginPath();x.moveTo(bx,by-12);x.quadraticCurveTo(bx+8,by-4,bx+7,by+10);x.lineTo(bx-7,by+10);x.quadraticCurveTo(bx-8,by-4,bx,by-12);x.fill();x.fillStyle=col;x.fillRect(bx-5,by-2,10,7)};
 const blocks=(y0,y1,left,right)=>{[[left[0],left[1]],[right[0],right[1]]].forEach(([x0,x1])=>{x.fillStyle='#f3ecdb';x.fillRect(x0,y0,x1-x0,y1-y0);
   for(let yy=y0+4;yy<y1-10;yy+=34){for(let xx=x0+4;xx<x1-10;xx+=34){const p=r();const w=Math.min(30,x1-4-xx),h=Math.min(30,y1-4-yy);if(w<14||h<14)continue;
    if(p<.12){x.fillStyle='#9fd67e';x.fillRect(xx,yy,w,h);tree(xx+w/2,yy+h/2,Math.min(w,h)*.36)}else if(p<.18){x.fillStyle='#c9ccd3';x.fillRect(xx,yy,w,h);car(xx+8,yy+h/2,true);if(w>22)car(xx+w-8,yy+h/2,true)}else if(p<.3)house(xx,yy,w,h,['#b9bdc4','#d9c7a8','#a9c4d6','#e0b98a'][Math.floor(r()*4)],Math.round(R2(12,16)),true);else house(xx,yy,w,h,ROOF[Math.floor(r()*ROOF.length)])}}})};
 if(reg=='sea'){water(0,CH,'#46aee4','#46aee4');for(let i=0;i<3;i++)boat(R2(30,330),R2(40,440),['#e6261f','#0a5cff','#ffb400'][i]);
  if(k==1){x.fillStyle='rgba(0,0,0,.18)';x.fillRect(236,164,124,170);x.fillStyle='#c9ccd3';x.fillRect(232,160,128,170);x.fillStyle='#b9bdc4';for(let i=0;i<8;i++)x.fillRect(232,166+i*21,128,2);
   house(298,176,52,50,'#5fa8d3',16,true);tree(250,300,8);tree(344,308,8);
   // 觀覽車
   const fx=276,fy=250;x.strokeStyle='#e6261f';x.lineWidth=3;x.beginPath();x.moveTo(fx-14,fy+46);x.lineTo(fx,fy);x.lineTo(fx+14,fy+46);x.stroke();x.strokeStyle='#ffffff';x.lineWidth=2.4;x.beginPath();x.arc(fx,fy,34,0,7);x.stroke();x.lineWidth=1;for(let i=0;i<12;i++){const a=i*Math.PI/6;x.beginPath();x.moveTo(fx,fy);x.lineTo(fx+Math.cos(a)*34,fy+Math.sin(a)*34);x.stroke();x.fillStyle=ROOF[i%ROOF.length];x.beginPath();x.arc(fx+Math.cos(a)*34,fy+Math.sin(a)*34,3.6,0,7);x.fill()}x.fillStyle='#ffb400';x.beginPath();x.arc(fx,fy,4,0,7);x.fill()}}
 else if(reg=='shore'||reg=='shore2'){if(reg=='shore2'){x.save();x.translate(0,CH);x.scale(1,-1)}water(300,CH,'#46aee4','#46aee4');x.fillStyle='#e9d7a8';x.beginPath();x.moveTo(0,310);for(let i=0;i<=12;i++)x.lineTo(i*30,300+Math.sin(i*1.3)*6);x.lineTo(W,0);x.lineTo(0,0);x.fill();
  x.fillStyle='#b9bdc4';x.fillRect(0,0,W,292);x.fillStyle='#d7dade';x.fillRect(0,286,W,8);
  road(162,0,36,250,true);x.fillStyle='#6b6f78';x.beginPath();x.arc(180,262,30,0,7);x.fill();x.fillStyle='#9fd67e';x.beginPath();x.arc(180,262,16,0,7);x.fill();tree(180,262,9);
  [[20,30],[20,110],[20,190],[250,30],[250,110],[250,190]].forEach(([wx,wy],i)=>{house(wx,wy,i<3?120:90,62,['#4a7bb7','#8a8f98','#3f9a9a','#5a9e6f','#c8553d','#4a7bb7'][i],18,true);});
  for(let i=0;i<6;i++){x.fillStyle=ROOF[i];x.fillRect(214,40+i*34,26,12)}
  x.strokeStyle='#e6261f';x.lineWidth=3;x.beginPath();x.moveTo(300,292);x.lineTo(300,250);x.lineTo(340,250);x.stroke();x.strokeStyle='#fff';x.beginPath();x.moveTo(340,250);x.lineTo(340,276);x.stroke();
  car(174,60,true);car(186,170,true);boat(90,400,'#e6261f');boat(280,430,'#0a5cff');if(reg=='shore2')x.restore()}
 else if(reg=='field'){x.fillStyle='#b7d68a';x.fillRect(0,0,W,CH);road(162,0,36,CH,true);for(let yy=6;yy<CH-20;yy+=44)for(let xx=4;xx<W;xx+=52){if(xx>140&&xx<200)continue;const p=r();if(p<.12)house(xx+8,yy+6,32,30,ROOF[Math.floor(r()*ROOF.length)]);else{x.fillStyle=p<.35?'#8cc3d4':p<.7?'#a6d46a':'#c2d96a';x.fillRect(xx+2,yy+2,48,40)}}}
 else if(reg=='city'||reg=='river'){x.fillStyle='#d9d4c4';x.fillRect(0,0,W,CH);
  road(0,0,W,11,false);road(0,469,W,11,false);
  if(reg=='city'){road(0,229,W,22,false);blocks(11,229,[0,162],[198,W]);blocks(251,469,[0,162],[198,W]);road(162,0,36,CH,true);
   for(let yy=20;yy<CH;yy+=40){if(Math.abs(yy-240)<20||yy>460)continue;tree(157,yy,5);tree(203,yy,5)}
   for(let i=0;i<3;i++)car(i%2?188:172,R2(20,460),true);
   if(k==4){x.fillStyle='#f3ecdb';x.fillRect(56,290,100,140);house(62,296,62,126,'#e9a23b',44,true);tree(140,320,7);tree(140,380,7)}
   if(k==7){x.fillStyle='#f3ecdb';x.fillRect(206,20,150,60);x.fillStyle='#9fd67e';x.fillRect(210,24,142,52);x.fillStyle='#8fc7ef';x.beginPath();x.ellipse(280,50,40,16,0,0,7);x.fill();tree(222,36,7,'#f6a9c4');tree(340,64,7,'#f6a9c4')}}
  else{blocks(11,146,[0,162],[198,W]);blocks(314,469,[0,162],[198,W]);
   x.fillStyle='#cdbf9f';x.fillRect(0,146,W,22);x.fillRect(0,292,W,22);water(168,292,'#3e9bd1','#338cc2');
   for(let i=0;i<18;i++){x.fillStyle=i%2?'#ff5a3d':'#ffb400';x.beginPath();x.arc(10+i*20,152,3,0,7);x.fill();x.beginPath();x.arc(10+i*20,308,3,0,7);x.fill()}
   for(let i=0;i<7;i++){x.fillStyle=ROOF[(i*3)%ROOF.length];x.fillRect(8+i*50,130,34,12);x.fillStyle='#fff';x.fillRect(12+i*50,133,26,2)}
   boat(110,230,'#ffb400');boat(300,210,'#e6261f');
   road(162,0,36,146,true);road(162,314,36,166,true);x.fillStyle='#8a8f98';x.fillRect(158,146,44,168);x.fillStyle='#6b6f78';x.fillRect(162,146,36,168);x.fillStyle='#e8e8e8';x.fillRect(158,146,4,168);x.fillRect(198,146,4,168);
   x.fillStyle='#c8281e';x.fillRect(56,160,16,140);x.fillStyle='#e85a4f';x.fillRect(58,160,12,140);for(let i=0;i<8;i++){x.fillStyle='#8a1a14';x.fillRect(56,164+i*18,16,2)}}}
 else{ // 公園
  x.fillStyle='#8fd16a';x.fillRect(0,0,W,CH);x.fillStyle='rgba(60,130,40,.25)';for(let i=0;i<90;i++){x.beginPath();x.arc(R2(0,W),R2(0,CH),R2(1,2.5),0,7);x.fill()}
  x.fillStyle='#e9d7a8';x.fillRect(166,0,28,CH);x.fillStyle='rgba(0,0,0,.06)';x.fillRect(166,0,3,CH);
  if(k==9){x.fillStyle='#4f8f3a';x.fillRect(0,468,W,12);x.fillStyle='#6fb24f';for(let i=0;i<24;i++){x.beginPath();x.arc(8+i*15,470,7,0,7);x.fill()}x.fillStyle='#e9d7a8';x.fillRect(166,462,28,18)}
  if(r()<.55){const px=r()<.5?80:280,py=R2(120,360);x.fillStyle='#6fb6e0';x.beginPath();x.ellipse(px,py,52,34,0,0,7);x.fill();x.strokeStyle='#d7dade';x.lineWidth=3;x.stroke();x.fillStyle='#fff';for(let i=0;i<3;i++){x.beginPath();x.ellipse(px-20+i*18,py+R2(-10,10),6,3,0,0,7);x.fill()}}
  if(r()<.5){const ty=R2(60,400);x.fillStyle='#d9342b';x.fillRect(162,ty,36,5);x.fillRect(165,ty+9,30,3);x.fillStyle='#1b1b1b';x.fillRect(160,ty-1,40,2)}
  for(let i=0;i<16;i++){const tx=r()<.5?R2(14,150):R2(210,346),ty=R2(14,CH-14);if(r()<.55)sakura(tx,ty,R2(9,14));else tree(tx,ty,R2(8,13))}
  for(let i=0;i<30;i++){x.fillStyle=['#fff','#ffe14d','#ff9ec4'][i%3];x.beginPath();x.arc(R2(0,W),R2(0,CH),1.6,0,7);x.fill()}}
 const lk=STAGES[curStage].look||{};
 if(lk.snow){x.fillStyle='rgba(255,255,255,.5)';x.fillRect(0,0,W,CH)}
 if(lk.light=='night'){x.fillStyle='rgba(8,14,44,.55)';x.fillRect(0,0,W,CH);x.fillStyle='rgba(255,214,120,.9)';for(let i=0;i<70;i++)x.fillRect(R2(0,W),R2(0,CH),2,2)}
 for(const d of DEST2){const y2=(k+1)*CH-d.m;if(y2<-d.r||y2>CH+d.r)continue;wreck2(x,d.gx,y2,d.r)}
 return c}
// 2D 地面被撞壞：坑＋瓦礫
function wreck2(x,cx,cy,r){x.fillStyle='rgba(70,52,36,.75)';x.beginPath();x.ellipse(cx,cy,r,r*.8,0,0,7);x.fill();const rr=mulberry(Math.round(cx*7+cy*13));for(let i=0;i<14;i++){const a=rr()*6.28,d=rr()*r;x.fillStyle=['#8a7a6a','#a89a88','#6b5b4b','#c9bca8'][i%4];x.fillRect(cx+Math.cos(a)*d-3,cy+Math.sin(a)*d-2,4+rr()*5,3+rr()*4)}}
// 2D 地面的地標（沒有 3D 時用）：大阪是原本的大阪城，其他關畫簡單的俯視圖
let MARK2=null;const MARKH=380;
function mark2d(){if(MARK2)return MARK2;const id=STAGES[curStage].mark;if(id=='osakajo')return MARK2=CASTLE;
 const w=320,h=MARKH,c=mk(w*R,h*R),x=c.getContext('2d');x.scale(R,R);const cx=w/2,cy=h/2;
 const sea=id=='otorii';x.fillStyle=sea?'#46aee4':id=='fuji'?'#7fa86a':'#9fd67e';x.beginPath();x.ellipse(cx,cy,150,180,0,0,7);x.fill();
 if(id=='fuji'){const gr=x.createRadialGradient(cx,cy-20,10,cx,cy,170);gr.addColorStop(0,'#ffffff');gr.addColorStop(.3,'#f2f5f8');gr.addColorStop(.35,'#6b7f95');gr.addColorStop(1,'#5f8a4f');x.fillStyle=gr;x.beginPath();x.arc(cx,cy-20,160,0,7);x.fill()}
 else if(id=='otorii'){x.fillStyle='#d9342b';x.fillRect(cx-60,cy-8,120,14);x.fillStyle='#1b1b1b';x.fillRect(cx-70,cy-14,140,6);x.fillStyle='#d9342b';x.fillRect(cx-44,cy-20,14,40);x.fillRect(cx+30,cy-20,14,40)}
 else{const C={pagoda:['#3b3b44','#6a4030'],daibutsu:['#34343c','#8a5034'],tokyotower:['#e8501f','#ffffff'],clock:['#c8281e','#f7f4ec'],fukuokatower:['#6aa9d8','#e8eef3'],shuri:['#e3603a','#c8281e'],skytree:['#e8eef5','#8fd0ff']}[id]||['#888','#ccc'];
  for(let i=0;i<5;i++){const s2=100-i*18;x.fillStyle=i%2?C[1]:C[0];x.fillRect(cx-s2/2,cy-s2/2,s2,s2);x.strokeStyle='#2a1d16';x.lineWidth=1.4;x.strokeRect(cx-s2/2,cy-s2/2,s2,s2)}}
 return MARK2={c,w,h}}
function buildCastle(){const w=320,h=380,c=mk(w*R,h*R),x=c.getContext('2d');x.scale(R,R);
 const rr=(X,Y,w2,h2,r2)=>{x.beginPath();x.moveTo(X+r2,Y);x.arcTo(X+w2,Y,X+w2,Y+h2,r2);x.arcTo(X+w2,Y+h2,X,Y+h2,r2);x.arcTo(X,Y+h2,X,Y,r2);x.arcTo(X,Y,X+w2,Y,r2);x.closePath()};
 rr(8,8,304,350,34);x.fillStyle='#4aa6d8';x.fill();x.strokeStyle='#d7dade';x.lineWidth=4;x.stroke();
 x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=1.4;for(let i=0;i<26;i++){const a=i/26*Math.PI*2,px=160+Math.cos(a)*140,py=183+Math.sin(a)*160;x.beginPath();x.arc(px,py,4,Math.PI*1.15,Math.PI*1.85);x.stroke()}
 rr(34,34,252,298,22);x.fillStyle='#9aa0a6';x.fill();x.strokeStyle='#6f757c';x.lineWidth=2;x.stroke();
 x.strokeStyle='rgba(70,70,70,.35)';x.lineWidth=1;for(let yy=40;yy<330;yy+=9){x.beginPath();x.moveTo(36,yy);x.lineTo(284,yy);x.stroke()}
 rr(50,50,220,266,14);x.fillStyle='#86c86a';x.fill();
 x.fillStyle='#e9d7a8';x.fillRect(148,258,24,60);x.fillStyle='#8a8f98';x.fillRect(146,330,28,48);x.fillStyle='#6b6f78';x.fillRect(150,330,20,48);
 [[70,70],[250,74],[70,292],[252,290],[92,250],[230,246]].forEach(([tx,ty],i)=>{x.fillStyle='rgba(0,0,0,.18)';x.beginPath();x.arc(tx+3,ty+3,12,0,7);x.fill();x.fillStyle=i%2?'#f6a9c4':'#4f9a45';x.beginPath();x.arc(tx,ty,12,0,7);x.fill()});
 x.fillStyle='rgba(0,0,0,.2)';x.beginPath();x.ellipse(164,252,78,14,0,0,7);x.fill();
 const trap=(bx0,bx1,by,tx0,tx1,ty,col,line)=>{x.beginPath();x.moveTo(bx0,by);x.lineTo(bx1,by);x.lineTo(tx1,ty);x.lineTo(tx0,ty);x.closePath();x.fillStyle=col;x.fill();x.strokeStyle=line||'#2a1d16';x.lineWidth=1.2;x.stroke()};
 trap(92,228,250,108,212,204,'#8d939a');x.strokeStyle='rgba(50,50,50,.35)';for(let yy=212;yy<250;yy+=8){x.beginPath();x.moveTo(104-(yy-204)*.3,yy);x.lineTo(216+(yy-204)*.3,yy);x.stroke()}
 const wall=(X,Y,w2,h2,n)=>{x.fillStyle='#fffaf0';x.fillRect(X,Y,w2,h2);x.strokeStyle='#2a1d16';x.lineWidth=1.2;x.strokeRect(X,Y,w2,h2);x.fillStyle='#2a1d16';for(let i=0;i<n;i++)x.fillRect(X+(i+.5)*w2/n-3,Y+h2*.35,6,h2*.35)};
 const roof=(bx0,bx1,by,tx0,tx1,ty)=>{trap(bx0,bx1,by,tx0,tx1,ty,'#3f8f6e');x.strokeStyle='#fff';x.lineWidth=1.4;x.beginPath();x.moveTo(bx0+2,by-1.5);x.lineTo(bx1-2,by-1.5);x.stroke();x.fillStyle='#ffb400';x.beginPath();x.arc(bx0,by,2.6,0,7);x.arc(bx1,by,2.6,0,7);x.fill()};
 wall(112,176,96,28,5);roof(98,222,180,118,202,160);
 wall(126,138,68,24,4);roof(114,206,142,132,188,124);
 wall(138,104,44,22,3);roof(126,194,108,144,176,88);
 x.beginPath();x.moveTo(146,90);x.lineTo(160,74);x.lineTo(174,90);x.closePath();x.fillStyle='#3f8f6e';x.fill();x.strokeStyle='#2a1d16';x.stroke();x.fillStyle='#fffaf0';x.beginPath();x.moveTo(153,88);x.lineTo(160,80);x.lineTo(167,88);x.fill();
 x.fillStyle='#ffb400';x.strokeStyle='#8a5a00';x.lineWidth=.8;[[144,86,-1],[176,86,1]].forEach(([sx,sy,d])=>{x.beginPath();x.moveTo(sx,sy);x.quadraticCurveTo(sx+d*-2,sy-10,sx+d*4,sy-12);x.quadraticCurveTo(sx+d*2,sy-6,sx+d*5,sy-2);x.closePath();x.fill();x.stroke()});
 return {c,w,h}}
function mapDraw(){const first=Math.floor(scroll/CH),last=Math.floor((scroll+H)/CH);
 for(let k=first;k<=last+1;k++){const top=H-((k+1)*CH-scroll);if(top>H||top+CH<-1)continue;g.drawImage(getChunk(k),0,Math.floor(top*R)/R,W,CH)}
 if(castleY!=null&&CASTLE){const M2=mark2d(),cy=H-(castleY-scroll);g.drawImage(M2.c,W/2-M2.w/2,cy-M2.h/2,M2.w,M2.h)}}

// ---------- 敵人 ----------
function spawn(d){if(d.k=='g')return spawnGround(d);const K=KIND[d.k],wv=G.wave,D=DIFF(G.stage);const e={k:d.k,img:d.img,size:K.size,r:K.size*.36,hp:Math.round((K.hp+K.hpw*wv)*D.hp),x:0,y:-40,t:0,mv:d.mv,fire:d.fire?Object.assign({},d.fire):null,next:0,score:K.score,stars:K.stars,heal:K.heal,flash:0,ph:Math.random()*6,alive:true,counted:true};
 e.maxhp=e.hp;const m=d.mv;
 if(m.t=='fall'){e.x=m.x;e.y=-e.size/2}
 else if(m.t=='hover'){e.x=m.from;e.y=-e.size/2;e.sx=e.x;e.sy=e.y;e.st=0}
 else if(m.t=='sweep'){const L=m.side==0;e.p=[[L?-30:W+30,m.y0-40],[L?W*.55:W*.45,m.y0],[L?W*.25:W*.75,m.y1+80],[L?W+40:-40,m.y1]];e.x=e.p[0][0];e.y=e.p[0][1];e.dur=4.2}
 else if(m.t=='dive'){e.x=m.x;e.y=-e.size/2;e.st=0}
 else if(m.t=='orbit'){e.cx=m.cx;e.cy=-60;e.x=e.cx;e.y=-40}
 if(e.fire){e.next=e.fire.first||1;e.fire.every*=D.fire;e.fire.sp=(e.fire.sp||(d.k=='b'?125:135))*D.sp}
 G.en.push(e);G.spawned++}
// ---------- 地面怪：從地面冒出來，碰到的房子大樓會被撞壞；機長要按右下角「低飛」飛低一點才打得到 ----------
function groundPos(e){if(GR){try{const p=GR.project(e.gx,e.gm,0,scroll);e.bx=p.x;e.by=p.y;e.gs=p.s}catch(x){drop3d()}}
 if(!GR){e.bx=e.gx;e.by=H-(e.gm-scroll);e.gs=1}const s=e.size*e.gs;e.x=e.bx;e.y=e.by-s*.45*e.up;e.r=s*.34}
function mAtY(y){if(!GR)return scroll+H-y;let a=scroll-H,b=scroll+H*3;try{for(let i=0;i<22;i++){const m=(a+b)/2,p=GR.project(180,m,0,scroll);if(p.y>y)a=m;else b=m}}catch(x){return scroll+H-y}return (a+b)/2}
function spawnGround(d){const K=KIND.g,D=DIFF(G.stage);
 for(let tries=0;tries<12;tries++){const y=H*rnd(.2,.38),m=mAtY(y),gx=rnd(40,320);
  if(!isLand(gx,m))continue;if(castleY!=null&&Math.abs(m-castleY)<MARKH/2+40)continue;
  const e={k:'g',img:d.img,size:K.size,hp:Math.round((K.hp+K.hpw*G.wave)*D.hp),gx,gm:m,st:'warn',t:0,up:0,walk:!!d.walk,vx:(gx<180?1:-1)*rnd(18,28),wT:0,
   fire:{every:2.6*D.fire,sp:130*D.sp},next:1.1,score:K.score,stars:K.stars,heal:K.heal,flash:0,ph:Math.random()*6,alive:true,counted:false,x:0,y:0,r:10,gs:1};
  e.maxhp=e.hp;groundPos(e);G.en.push(e);G.gsp=(G.gsp||0)+1;SND.rumble();
  if(!G.hinted&&(REC.lowHint||0)<3){G.hinted=true;REC.lowHint=(REC.lowHint||0)+1;save();floatTxt(W/2,H*.5,'地面怪！按右下角「低飛」才打得到','#7dffb0',2.6);floatTxt(W/2,H*.5+20,'低飛時打不到天上的','#ffffff',2.6)}return true}return false}
function wreckAt(gx,m,r){if(GR){try{GR.destroyAt(gx,m,r)}catch(x){}}DEST2.push({gx,m,r});if(DEST2.length>300)DEST2.shift();const k=Math.floor(m/CH);for(const kk of [k-1,k,k+1])chunks.delete(kk)}
function groundUpdate(e,dt){e.t+=dt;
 if(e.st=='warn'){if(e.t>.75){e.st='rise';e.t=0;wreckAt(e.gx,e.gm,36);SND.crash();G.shake=Math.max(G.shake,.18);groundPos(e);burstDirt(e)}}
 else if(e.st=='rise'){e.up=Math.min(1,e.t/.6);if(e.t>=.6){e.st='stand';e.t=0;e.up=1}}
 else{if(e.walk){e.gx+=e.vx*dt;e.wT-=dt;if(e.wT<=0){e.wT=.3;wreckAt(e.gx,e.gm,24);SND.crash()}if(e.gx<-30||e.gx>390)e.gone=true}
  if(e.by<H*.8){e.next-=dt;if(e.next<=0){e.next=e.fire.every;const a=Math.atan2(G.y-e.y,G.x-e.x);G.eb.push({x:e.x,y:e.y-e.size*e.gs*.15,vx:Math.cos(a)*e.fire.sp,vy:Math.sin(a)*e.fire.sp,r:5,big:false})}}}
 groundPos(e);if(e.by>H+e.size*e.gs)e.gone=true}
function burstDirt(e){for(let i=0;i<5;i++)G.fx.push({t:'puff',x:e.bx+rnd(-14,14),y:e.by+rnd(-6,6),vx:rnd(-40,40),vy:rnd(-50,-10),life:.7,max:.7,s:rnd(.9,1.5),dirt:1});
 for(let i=0;i<16;i++){const a=rnd(Math.PI,Math.PI*2),sp=rnd(60,180);G.fx.push({t:'spark',x:e.bx,y:e.by,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:rnd(.4,.7),max:.7,dirt:1})}}
function moveEnemy(e,dt){const m=e.mv;e.t+=dt;
 if(m.t=='fall'){e.y+=m.vy*dt;e.x=m.x+m.A*Math.sin(e.t*m.w)}
 else if(m.t=='hover'){const T=1.3;if(e.t<T){const u=e.t/T,s=1-(1-u)*(1-u);e.x=e.sx+(m.x-e.sx)*s;e.y=e.sy+(m.y-e.sy)*s}else if(e.t<T+m.stay){e.x=m.x+Math.sin((e.t-T)*1.2+e.ph)*10;e.y=m.y+Math.sin((e.t-T)*1.7)*5}else{e.vy=(e.vy||0)+120*dt;e.y+=e.vy*dt}}
 else if(m.t=='sweep'){const u=Math.min(1,e.t/e.dur),p=e.p,a=(1-u)**3,b=3*u*(1-u)**2,c=3*u*u*(1-u),d=u**3;e.x=a*p[0][0]+b*p[1][0]+c*p[2][0]+d*p[3][0];e.y=a*p[0][1]+b*p[1][1]+c*p[2][1]+d*p[3][1];if(u>=1)e.gone=true}
 else if(m.t=='dive'){if(e.st==0){e.y+=(m.y-e.y)*Math.min(1,dt*3);if(e.t>1.1){e.st=1;e.t2=0}}else if(e.st==1){e.t2+=dt;e.x+=Math.sin(e.t2*40)*.6;if(e.t2>.55){e.st=2;const dx=G.x-e.x,dy=G.y-e.y,L=Math.hypot(dx,dy)||1;e.vx=dx/L*230;e.vy=dy/L*230;if(e.vy<60)e.vy=60}}else{e.x+=e.vx*dt;e.y+=e.vy*dt}}
 else if(m.t=='orbit'){e.cy+=42*dt;const a=m.ph+e.t*1.5;e.x=e.cx+Math.cos(a)*m.R;e.y=e.cy+Math.sin(a)*m.R*.75}
 if(e.y>H+e.size||e.x<-80||e.x>W+80&&e.t>1)e.gone=true}
function fireEnemy(e,dt){const f=e.fire;if(!f||e.y<16||e.y>H*.72||!e.alive)return;e.next-=dt;if(e.next>0)return;e.next=f.every;
 const ang=Math.atan2(G.y-e.y,G.x-e.x),sp=f.sp||(e.k=='b'?125:135),oy=e.size*.3;
 const shoot=(a,s,big)=>G.eb.push({x:e.x,y:e.y+oy,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:big?8:5,big:!!big});
 if(f.t=='aim')shoot(ang,sp);
 else if(f.t=='aim3')[-.22,0,.22].forEach(d=>shoot(ang+d,sp));
 else if(f.t=='down')shoot(Math.PI/2,sp*.9);
 else if(f.t=='ring'){const o=Math.random();for(let i=0;i<f.n;i++)shoot(o+i*Math.PI*2/f.n,sp*.85)}
 else if(f.t=='boss5'){e.alt=!e.alt;if(e.alt)[-.5,-.25,0,.25,.5].forEach(d=>shoot(ang+d,sp,d==0));else{const o=Math.random();for(let i=0;i<10;i++)shoot(o+i*Math.PI/5,sp*.8)}}}

// ---------- 頭目 ----------
function spawnBoss(){const sg=STAGES[G.stage],hp=BOSS.hp+220*G.stage;const b={k:'boss',img:sg.boss,size:BOSS.size,r:BOSS.size*.34,hp,maxhp:hp,x:W/2,y:-BOSS.size,t:0,flash:0,alive:true,score:BOSS.score+1000*G.stage,xT:2.5,cyc:0,stars:10,heal:0,ph:0,enter:true,aT:1.5,rT:3.5,sT:0,spin:0,sumT:6,counted:false};
 G.boss=b;G.en.push(b)}
function bossUpdate(b,dt){b.t+=dt;const ty=topPad+150;
 if(b.enter){b.y+=(ty-b.y)*Math.min(1,dt*1.4);if(Math.abs(b.y-ty)<2){b.enter=false;b.t=0}return}
 b.x=W/2+Math.sin(b.t*.55)*(W/2-90);b.y=ty+Math.sin(b.t*1.1)*14;
 const p2=b.hp<b.maxhp*.5,ang=()=>Math.atan2(G.y-b.y,G.x-b.x);
 const shoot=(a,s,big)=>G.eb.push({x:b.x,y:b.y+40,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:big?8:5,big:!!big});
 b.aT-=dt;if(b.aT<=0){b.aT=p2?1:1.25;const a=ang();(p2?[-.36,-.18,0,.18,.36]:[-.2,0,.2]).forEach(d=>shoot(a+d,155,d==0))}
 b.rT-=dt;if(b.rT<=0){b.rT=p2?3.2:4;const n=p2?16:13,o=Math.random();for(let i=0;i<n;i++)shoot(o+i*Math.PI*2/n,115)}
 if(p2){b.sT-=dt;if(b.sT<=0){b.spin+=.32;for(let i=0;i<3;i++)shoot(b.spin+i*Math.PI*2/3,120);b.sT=.16}
  b.sumT-=dt;if(b.sumT<=0){b.sumT=7;[-1,1].forEach(s=>spawnExtra({k:'s',img:(Math.random()*6)|0,mv:sweep(s<0?0:1,topPad+60,200),fire:aim(2.5,1)}))}}
 // 每一關頭目自己的招式
 b.xT-=dt;if(b.xT<=0)special(b,G.stage==9?[1,2,3,4,6,7][b.cyc++%6]:G.stage,p2,shoot,ang)}
function special(b,sid,p2,shoot,ang){
 if(sid==1){b.xT=p2?2:3;const o=Math.random();for(let i=0;i<8;i++){shoot(o+i*Math.PI/4,95);shoot(o+i*Math.PI/4+.2,140)}} // 京都：兩圈花瓣
 else if(sid==2){b.xT=p2?.28:.55;G.eb.push({x:rnd(10,W-10),y:topPad+10,vx:rnd(-10,10),vy:rnd(105,145),r:5})} // 奈良：子彈像雨一樣從上面掉
 else if(sid==3){b.xT=p2?1.6:2.4;const a=ang();for(let i=0;i<6;i++)setTimeoutG(i*.09,()=>{if(b.alive)shoot(a,205)})} // 東京：連射一排
 else if(sid==4||sid==8){b.xT=p2?5:7;for(let i=0;i<(p2?3:2);i++)spawnGround({img:(Math.random()*11)|0,walk:sid==8})} // 富士山、沖繩：叫地面怪出來
 else if(sid==5){b.xT=p2?1.5:2.2;const a=ang();shoot(a,85,true);shoot(a-.5,85,true);shoot(a+.5,85,true)} // 北海道：大雪球
 else if(sid==6){b.xT=p2?.16:.28;shoot(Math.PI/2+rnd(-.12,.12),170)} // 福岡：一邊移動一邊往下灑
 else if(sid==7){b.xT=p2?2.6:3.6;const gap=clamp(G.x+rnd(-60,60),50,W-50);for(let x=12;x<W;x+=20)if(Math.abs(x-gap)>36)G.eb.push({x,y:b.y+30,vx:0,vy:115,r:5})} // 廣島：一整排子彈留一個缺口
 else b.xT=99}
function spawnExtra(d){spawn(d);G.spawned--;G.en[G.en.length-1].counted=false}

// ---------- 玩家 ----------
function playerFire(dt){G.fireT-=dt;if(G.fireT>0)return;G.fireT=.11;const x=G.x,y=G.y-SH*.42*(1-.22*G.alt),lv=G.lv;
 const gnd=G.alt>.6,b=(dx,ang,big)=>G.pb.push({x:x+dx,y,vx:Math.sin(ang)*560,vy:-Math.cos(ang)*560,big:!!big,dmg:big?1.6:1,gnd});
 if(lv==1)b(0,0);else if(lv==2){b(-7,0);b(7,0)}else if(lv==3){b(0,0);b(-9,-.12);b(9,.12)}
 else if(lv==4){b(-6,0);b(6,0);b(-14,-.16);b(14,.16)}else{b(0,0,true);b(-10,0);b(10,0);b(-16,-.18);b(16,.18);b(-18,-.34);b(18,.34)}
 SND.shot()}
function hurt(d){if(GOD||G.inv>0||G.paw>0)return;G.hp-=d;G.inv=1.3;G.shake=.25;SND.hurt();burst(G.x,G.y,8,'#ff5c8a');if(G.hp<=0){G.hp=0;gameOver()}}
function addStar(n){G.stars+=n;G.score+=10*n;SND.star();while(G.lv<5&&G.stars>=LV_NEED[G.lv-1]){G.stars-=LV_NEED[G.lv-1];G.lv++;SND.lvup();floatTxt(G.x,G.y-50,'子彈升級 Lv.'+G.lv,'#ffd21f',1.4)}if(G.lv>=5)G.stars=Math.min(G.stars,1)}
function useSkill(){if(st!='play'||paused||!G||G.skill<100||G.paw>0)return;G.skill=0;G.paw=1.6;SND.skill();
 G.eb.forEach(b=>G.it.push({t:'coin',x:b.x,y:b.y,vx:0,vy:-40,life:6}));G.eb=[];
 G.en.forEach(e=>{if(e.alive&&e.y>-20)damage(e,e.k=='boss'?60:18)})}
function damage(e,d){if(e.k=='g'&&(e.st=='warn'||e.up<.5))return;e.hp-=d;e.flash=.08;if(e.hp<=0&&e.alive)kill(e);else SND.hit()}
function kill(e){e.alive=false;G.score+=e.score;if(e.k=='g')G.gk=(G.gk||0)+1;if(e.counted){G.killed++}G.skill=Math.min(100,G.skill+(e.k=='s'?3:e.k=='g'?5:e.k=='m'?6:e.k=='b'?12:0));
 const n=e.stars;for(let i=0;i<n;i++)G.it.push({t:'star',x:e.x+rnd(-10,10),y:e.y+rnd(-10,10),vx:rnd(-60,60),vy:rnd(-90,-20),life:9});
 if(e.heal&&Math.random()<e.heal)G.it.push({t:'heart',x:e.x,y:e.y,vx:0,vy:-30,life:12});
 floatTxt(e.x,e.y-10,'+'+e.score,'#fff',.8);
 if(e.k=='boss'){SND.pop(true);G.bossDie=2.2;for(let i=0;i<6;i++)setTimeoutG(i*.3,()=>{burst(e.x+rnd(-50,50),e.y+rnd(-50,50),26,'#ffb400');SND.pop(true)})}
 else{SND.pop(e.k=='b');burst(e.x,e.y,e.k=='s'?10:e.k=='m'?16:28,'#ffd24a')}}
const later=[];function setTimeoutG(t,f){later.push({t,f})}
function burst(x,y,n,col){for(let i=0;i<Math.min(n,6);i++)G.fx.push({t:'puff',x:x+rnd(-8,8),y:y+rnd(-8,8),vx:rnd(-30,30),vy:rnd(-30,30),life:.55,max:.55,s:rnd(.6,1.2)*(n>20?1.8:1)});
 for(let i=0;i<n;i++){const a=rnd(0,6.28),s=rnd(60,220);G.fx.push({t:'spark',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rnd(.3,.6),max:.6,col})}
 if(G.fx.length>360)G.fx.splice(0,G.fx.length-360)}
function floatTxt(x,y,s,col,life){G.txt.push({x,y,s,col,life,max:life})}

// ---------- 一步 ----------
function step(dt){if(!G)return;G.time+=dt;
 // 捲動地圖：頭目出現後大阪城捲進來停在畫面上方
 if(castleY==null)scroll+=36*dt;else{const target=castleY-(H-H*.42);if(scroll<target)scroll=Math.min(target,scroll+46*dt)}
 if(st!='play'){G.x+=(W/2-G.x)*dt*2;G.y+=((H*.62)-G.y)*dt*2;return}
 for(let i=later.length-1;i>=0;i--){later[i].t-=dt;if(later[i].t<=0){const f=later[i].f;later.splice(i,1);f()}}
 // 移動
 if(keys.l||keys.r||keys.u||keys.d){const v=260*dt;G.x+=((keys.r?1:0)-(keys.l?1:0))*v;G.y+=((keys.d?1:0)-(keys.u?1:0))*v}
 G.x=clamp(G.x,18,W-18);G.y=clamp(G.y,topPad+70,H-34);
 if(G.inv>0)G.inv-=dt;if(G.shake>0)G.shake-=dt;if(G.paw>0)G.paw-=dt;
 // 低飛：按鈕切換，地面怪都沒了 2.5 秒後自己拉高
 const gAlive=G.en.some(e=>e.k=='g'&&e.alive);if(G.low){if(!gAlive){G.lowIdle+=dt;if(G.lowIdle>2.5){G.low=false;SND.dive(true)}}else G.lowIdle=0}
 G.alt=clamp(G.alt+(G.low?1:-1)*dt*2.6,0,1);
 G.skill=Math.min(100,G.skill+1.2*dt);
 // 波次
 G.pt+=dt;
 if(G.phase=='banner'){if(G.pt>(G.wave==0&&G.intro?2.6:1.4)){G.phase='wave';G.pt=0;G.script=WV[G.wave].slice().sort((a,b)=>a[0]-b[0]);G.si=0;G.spawned=0;G.killed=0;G.total=G.script.filter(a=>a[1].k!='g').length}}
 else if(G.phase=='wave'){while(G.si<G.script.length&&G.script[G.si][0]<=G.pt){spawn(G.script[G.si][1]);G.si++}
  if(G.si>=G.script.length&&!G.en.some(e=>e.alive&&e.counted)){G.phase='gap';G.pt=0}}
 else if(G.phase=='gap'){if(G.pt>1.2){G.wave++;G.pt=0;G.snap={lv:G.lv,stars:G.stars,skill:G.skill,score:G.score};if(G.wave>=WV.length){G.phase='warn';SND.warn()}else G.phase='banner'}}
 else if(G.phase=='warn'){if(castleY==null)castleY=scroll+H+MARKH/2+10;if(G.pt>2.8){G.phase='boss';G.pt=0;spawnBoss()}}
 else if(G.phase=='boss'){if(G.bossDie!=null){G.bossDie-=dt;if(G.bossDie<=0){G.bossDie=null;stageClear()}}}
 if(st!='play')return;
 playerFire(dt);
 // 敵人
 for(const e of G.en){if(!e.alive)continue;if(e.flash>0)e.flash-=dt;if(e.k=='g'){groundUpdate(e,dt);continue}if(e.k=='boss')bossUpdate(e,dt);else{moveEnemy(e,dt);fireEnemy(e,dt)}
  if(Math.hypot(e.x-G.x,e.y-(G.y+2))<e.r+10){hurt(e.k=='boss'?25:20);if(e.k!='boss')damage(e,10)}}
 G.en=G.en.filter(e=>e.alive&&!e.gone);
 // 玩家子彈
 for(const b of G.pb){b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.y<-20||b.x<-20||b.x>W+20){b.dead=true;continue}
  for(const e of G.en){if(!e.alive||e.y<-e.size*.3)continue;if(e.k=='g'?(!b.gnd||e.up<.5):b.gnd)continue;if(Math.abs(b.x-e.x)<e.r+4&&Math.abs(b.y-e.y)<e.r+6){if(e.k=='boss'&&e.enter)continue;damage(e,b.dmg);b.dead=true;if(Math.random()<.35)G.fx.push({t:'spark',x:b.x,y:b.y,vx:rnd(-40,40),vy:rnd(-60,0),life:.2,max:.3,col:'#fff'});break}}}
 G.pb=G.pb.filter(b=>!b.dead);
 // 敵人子彈
 const hx=G.x,hy=G.y+2;
 for(const b of G.eb){b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.y>H+20||b.y<-30||b.x<-20||b.x>W+20){b.dead=true;continue}
  if(Math.hypot(b.x-hx,b.y-hy)<b.r+6){b.dead=true;hurt(b.big?15:10)}}
 G.eb=G.eb.filter(b=>!b.dead);if(G.eb.length>260)G.eb.splice(0,G.eb.length-260);
 // 掉落物：星星、愛心、金幣（靠近會被吸過來）
 for(const it of G.it){it.life-=dt;const dx=G.x-it.x,dy=G.y-it.y,L=Math.hypot(dx,dy);
  if(it.t=='coin'||L<90||it.mag){it.mag=true;const s=it.t=='coin'&&L>60?520:420;it.vx+=(dx/(L||1)*s-it.vx)*Math.min(1,dt*6);it.vy+=(dy/(L||1)*s-it.vy)*Math.min(1,dt*6)}else{it.vy+=(55-it.vy)*Math.min(1,dt*2);it.vx*=1-Math.min(1,dt*2)}
  it.x+=it.vx*dt;it.y+=it.vy*dt;
  if(L<24){it.dead=true;if(it.t=='star')addStar(1);else if(it.t=='heart'){G.hp=Math.min(HPMAX,G.hp+25);SND.heal();floatTxt(G.x,G.y-46,'+25 血','#ff7aa8',1)}else{G.score+=20;SND.coin()}}
  else if(it.y>H+30||it.life<=0)it.dead=true}
 G.it=G.it.filter(i=>!i.dead);
 for(const f of G.fx){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=1-dt*2.5;f.vy*=1-dt*2.5}G.fx=G.fx.filter(f=>f.life>0);
 for(const t of G.txt){t.life-=dt;t.y-=28*dt}G.txt=G.txt.filter(t=>t.life>0);
}

// ---------- 畫 ----------
function drawEnemy(e){const im=IMG[e.img];const s=e.size,bob=Math.sin(G.time*4+e.ph)*2.2,x=e.x,y=e.y+bob;
 // 花盆底下的小火焰
 const fl=.8+Math.sin(G.time*30+e.ph)*.2;g.fillStyle='rgba(255,140,0,.85)';g.beginPath();g.ellipse(x,y+s*.5+4*fl,s*.11,s*.16*fl,0,0,7);g.fill();g.fillStyle='rgba(255,240,140,.95)';g.beginPath();g.ellipse(x,y+s*.48+3*fl,s*.055,s*.1*fl,0,0,7);g.fill();
 if(im)g.drawImage(im,x-s/2,y-s/2,s,s);else{g.fillStyle='#9be36a';g.beginPath();g.arc(x,y,s*.4,0,7);g.fill()}
 if(e.flash>0&&WHITE[e.img]){g.globalAlpha=.38;g.drawImage(WHITE[e.img],x-s/2,y-s/2,s,s);g.globalAlpha=1}
 if(e.k!='s'&&e.k!='boss'&&e.hp<e.maxhp){g.fillStyle='rgba(0,0,0,.45)';g.fillRect(x-s*.35,y-s*.56,s*.7,4);g.fillStyle='#7be36a';g.fillRect(x-s*.35,y-s*.56,s*.7*Math.max(0,e.hp/e.maxhp),4)}}
// 地面怪：先地上裂開（有驚嘆號），再從洞裡慢慢冒出來；圈圈是瞄準框：綠色＝現在低飛打得到
function drawGround(e){const im=IMG[e.img],s=e.size*e.gs,bx=e.bx,by=e.by;
 if(e.st=='warn'){const u=Math.min(1,e.t/.75);g.fillStyle='rgba(60,40,20,'+(.25+.35*u)+')';g.beginPath();g.ellipse(bx,by,s*.5*u+4,s*.2*u+2,0,0,7);g.fill();
  g.strokeStyle='rgba(50,30,15,.85)';g.lineWidth=1.6;g.beginPath();for(let i=0;i<6;i++){const a=i*1.05+e.ph;g.moveTo(bx,by);g.lineTo(bx+Math.cos(a)*s*.6*u,by+Math.sin(a)*s*.24*u)}g.stroke();
  if(Math.floor(e.t*6)%2==0){g.font='900 18px '+FONT;g.textAlign='center';g.lineWidth=4;g.strokeStyle='#2a1d16';g.strokeText('!',bx,by-s*.28);g.fillStyle='#ff4d4d';g.fillText('!',bx,by-s*.28);g.textAlign='left'}return}
 g.fillStyle='rgba(45,30,18,.65)';g.beginPath();g.ellipse(bx,by,s*.44,s*.16,0,0,7);g.fill();
 const y0=by-s*e.up*.95;g.save();g.beginPath();g.rect(bx-s,y0-s,s*2,by+s*.05-(y0-s));g.clip();
 if(im)g.drawImage(im,bx-s/2,y0,s,s);else{g.fillStyle='#9be36a';g.beginPath();g.arc(bx,y0+s/2,s*.4,0,7);g.fill()}
 if(e.flash>0&&WHITE[e.img]){g.globalAlpha=.38;g.drawImage(WHITE[e.img],bx-s/2,y0,s,s);g.globalAlpha=1}g.restore();
 if(e.up>.5){const ok=G.alt>.6,rr=s*.46,sp=G.time*2;g.strokeStyle=ok?'rgba(90,255,150,.95)':'rgba(255,255,255,.75)';g.lineWidth=2;g.setLineDash(ok?[]:[5,5]);g.beginPath();g.arc(e.x,e.y,rr,sp,sp+6.28);g.stroke();g.setLineDash([]);
  if(!ok){g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.moveTo(e.x-5,e.y-rr-10);g.lineTo(e.x+5,e.y-rr-10);g.lineTo(e.x,e.y-rr-3);g.fill()}}
 if(e.hp<e.maxhp&&e.up>=1){g.fillStyle='rgba(0,0,0,.45)';g.fillRect(bx-s*.3,y0-6,s*.6,4);g.fillStyle='#7be36a';g.fillRect(bx-s*.3,y0-6,s*.6*Math.max(0,e.hp/e.maxhp),4)}}
function drawShip(){const x=G.x,y=G.y;if(G.inv>0&&Math.floor(G.inv*12)%2==0&&G.paw<=0)return;
 const lo=1-.22*G.alt,w=SW*lo,h=SH*lo,k=w/64,so=1-.72*G.alt;
 // 影子（飛機在天上，影子落在地面右下方）
 if(SHIP){g.globalAlpha=.22+.2*G.alt;g.save();g.translate(x+16*so,y+22*so);g.scale(.8*lo+.1*G.alt,.8*lo+.1*G.alt);g.fillStyle='#000';g.beginPath();g.ellipse(0,4*k,30*k,5*k,0,0,7);g.ellipse(0,0,6*k,26*k,0,0,7);g.fill();g.restore();g.globalAlpha=1}
 // 尾焰
 const fl=.8+Math.sin(G.time*40)*.2;g.fillStyle='rgba(120,200,255,.55)';g.beginPath();g.ellipse(x,y+h*.47+5*fl,4,8*fl,0,0,7);g.fill();
 if(SHIP)g.drawImage(SHIP,x-w/2,y-h/2,w,h);else{g.fillStyle='#e6261f';g.beginPath();g.moveTo(x,y-20);g.lineTo(x+14,y+14);g.lineTo(x,y+8);g.lineTo(x-14,y+14);g.closePath();g.fill()}
 // 螺旋槳：機頭前面一片橫的在轉（跟飛行中頁的機長飛機同一種畫法）
 const py=y-h/2+3.5*k,sp=G.time*45;g.fillStyle='rgba(200,200,200,.3)';g.beginPath();g.ellipse(x,py,13*k,2.6*k,0,0,7);g.fill();
 const L=13*k*Math.cos(sp),L2=13*k*Math.sin(sp);g.strokeStyle='#3a3a3a';g.lineWidth=3*k;g.lineCap='round';g.beginPath();g.moveTo(x-L,py);g.lineTo(x+L,py);g.stroke();g.globalAlpha=.45;g.beginPath();g.moveTo(x-L2,py);g.lineTo(x+L2,py);g.stroke();g.globalAlpha=1;
 g.fillStyle='#2a1d16';g.beginPath();g.arc(x,py,2.4*k,0,7);g.fill();
 // 血條
 const bw=60;g.fillStyle='rgba(0,0,0,.5)';g.fillRect(x-bw/2,y+h/2+4,bw,6);g.fillStyle=G.hp>50?'#5ee36a':G.hp>25?'#ffc21a':'#ff4d4d';g.fillRect(x-bw/2+1,y+h/2+5,(bw-2)*G.hp/HPMAX,4)}
function panel(x,y,w,h){g.fillStyle='rgba(20,14,8,.58)';g.beginPath();g.moveTo(x+8,y);g.arcTo(x+w,y,x+w,y+h,8);g.arcTo(x+w,y+h,x,y+h,8);g.arcTo(x,y+h,x,y,8);g.arcTo(x,y,x+w,y,8);g.fill()}
const FONT='-apple-system,"PingFang TC","Noto Sans TC",sans-serif';
function hud(){const y0=topPad;g.textBaseline='middle';
 panel(8,y0,118,76);g.fillStyle='#ffd21f';g.font='800 12px '+FONT;g.textAlign='left';g.fillText('第 '+(G.stage+1)+' 關 '+STAGES[G.stage].name,16,y0+12);g.fillStyle='#fff';g.font='800 14px '+FONT;
 const wl=G.phase=='boss'||G.phase=='warn'||G.wave>=WV.length?'頭目':'第 '+(G.wave+1)+'/'+WV.length+' 波';g.fillText(wl,16,y0+30);
 g.font='700 12px '+FONT;if(G.phase=='wave'||G.phase=='gap')g.fillText('擊倒 '+G.killed+'/'+G.total,16,y0+47);else if(G.boss)g.fillText('打倒頭目',16,y0+47);else g.fillText('準備',16,y0+47);
 g.drawImage(SPR.star,14,y0+57,13,13);g.fillText(String(G.score),31,y0+64);
 // 子彈等級
 const bx=W/2-52,by=y0+4;g.textAlign='center';g.font='800 13px '+FONT;g.fillStyle='#fff';g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=3;g.strokeText('Lv.'+G.lv,W/2,by+6);g.fillText('Lv.'+G.lv,W/2,by+6);
 g.fillStyle='rgba(0,0,0,.45)';g.fillRect(bx,by+15,104,6);g.fillStyle='#ffd21f';g.fillRect(bx+1,by+16,102*(G.lv>=5?1:G.stars/LV_NEED[G.lv-1]),4);
 if(G.boss&&G.boss.alive&&!G.boss.enter){const b=G.boss;g.fillStyle='rgba(0,0,0,.5)';g.fillRect(W/2-90,by+28,180,9);g.fillStyle='#ff4d6d';g.fillRect(W/2-89,by+29,178*b.hp/b.maxhp,7);g.font='700 11px '+FONT;g.fillStyle='#fff';g.fillText('頭目',W/2,by+46)}
 // 波次標題、頭目警告
 if(G.phase=='banner'){const a=Math.min(1,G.pt*3,(1.4-G.pt)*3);g.globalAlpha=Math.max(0,a);g.font='900 34px '+FONT;g.lineWidth=6;g.strokeStyle='#2a1d16';g.fillStyle='#ffd21f';const t='第 '+(G.wave+1)+' 波';g.strokeText(t,W/2,H*.38);g.fillText(t,W/2,H*.38);
  if(G.wave==0&&G.intro){const sg=STAGES[G.stage];g.font='900 26px '+FONT;g.fillStyle='#fff';const t2='第 '+(G.stage+1)+' 關・'+sg.name;g.strokeText(t2,W/2,H*.3);g.fillText(t2,W/2,H*.3);g.font='800 14px '+FONT;g.lineWidth=4;g.strokeText(sg.intro,W/2,H*.44);g.fillText(sg.intro,W/2,H*.44)}g.globalAlpha=1}
 if(G.phase=='warn'){const on=Math.floor(G.pt*4)%2==0;g.fillStyle='rgba(230,38,31,'+(on?.32:.16)+')';g.fillRect(0,H*.3,W,80);g.font='900 28px '+FONT;g.lineWidth=6;g.strokeStyle='#2a1d16';g.fillStyle='#fff';g.strokeText('注意！頭目來了',W/2,H*.3+40);g.fillText('注意！頭目來了',W/2,H*.3+40)}
 g.textAlign='left'}
function drawPaw(){if(G.paw<=0)return;const u=1-G.paw/1.6;const a=u<.15?u/.15:u>.8?(1-u)/.2:1;
 g.globalAlpha=Math.max(0,a)*.35;g.fillStyle='#fff3a0';g.fillRect(0,0,W,H);g.globalAlpha=Math.max(0,a);
 const cx=W/2,cy=H*.55-Math.sin(Math.min(1,u*4)*Math.PI/2)*40,wave=Math.sin(u*Math.PI*6)*.25,sc=1.6;
 g.save();g.translate(cx,cy+90);g.rotate(wave);g.scale(sc,sc);
 g.lineCap='round';g.strokeStyle='#2a1d16';g.lineWidth=30;g.beginPath();g.moveTo(0,70);g.lineTo(0,-10);g.stroke();g.strokeStyle='#fff';g.lineWidth=26;g.stroke();
 g.fillStyle='#fff';g.strokeStyle='#2a1d16';g.lineWidth=3;g.beginPath();g.arc(0,-28,30,0,7);g.fill();g.stroke();
 g.fillStyle='#f7a8b8';g.beginPath();g.ellipse(0,-20,12,10,0,0,7);g.fill();[[-17,-42],[-6,-50],[6,-50],[17,-42]].forEach(([px,py])=>{g.beginPath();g.ellipse(px,py,5,6,0,0,7);g.fill()});
 g.restore();g.font='900 24px '+FONT;g.textAlign='center';g.lineWidth=6;g.strokeStyle='#2a1d16';g.fillStyle='#ffd21f';g.strokeText('招財！',W/2,H*.3);g.fillText('招財！',W/2,H*.3);g.textAlign='left';g.globalAlpha=1}
function draw(){
 if(GR){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);if(!(paused&&gr3)){try{GR.render(scroll,castleY,performance.now()/1000);gr3=1}catch(e){drop3d()}}}
 g.setTransform(R,0,0,R,0,0);
 let sx=0,sy=0;if(G&&G.shake>0){sx=rnd(-3,3);sy=rnd(-3,3)}g.translate(sx,sy);
 if(!GR)mapDraw();
 if(!G){return}
 for(const it of G.it){const sp=it.t=='star'?SPR.star:it.t=='heart'?SPR.heart:SPR.coin;const s=it.t=='star'?18+Math.sin(G.time*8+it.x)*2:it.t=='heart'?22:12;g.drawImage(sp,it.x-s/2,it.y-s/2*(it.t=='coin'?16/12:1),s,it.t=='coin'?16:s*(it.t=='heart'?22/24:1))}
 for(const e of G.en)if(e.alive&&e.k=='g')drawGround(e);
 for(const e of G.en)if(e.alive&&e.k!='g')drawEnemy(e);
 for(const b of G.pb){const sp=b.big?SPR.coinB:SPR.coin,k=b.gnd?.75:1;if(b.gnd)g.globalAlpha=.85;b.big?g.drawImage(sp,b.x-8*k,b.y-10*k,16*k,20*k):g.drawImage(sp,b.x-6*k,b.y-8*k,12*k,16*k);g.globalAlpha=1}
 if(st!='over')drawShip();
 for(const b of G.eb){b.big?g.drawImage(SPR.ebB,b.x-10,b.y-10,20,20):g.drawImage(SPR.eb,b.x-7,b.y-7,14,14)}
 for(const f of G.fx){const a=Math.max(0,f.life/f.max);g.globalAlpha=a;if(f.t=='puff'){const s=40*f.s*(1.4-a*.6);g.drawImage(f.dirt?SPR.dust:SPR.puff,f.x-s/2,f.y-s/2,s,s)}else if(f.dirt){g.fillStyle='#7a5a3c';g.fillRect(f.x-2,f.y-2,4,4)}else g.drawImage(SPR.spark,f.x-6,f.y-6,12,12)}g.globalAlpha=1;
 g.font='800 12px '+FONT;g.textAlign='center';for(const t of G.txt){g.globalAlpha=Math.min(1,t.life/t.max*2);g.lineWidth=3;g.strokeStyle='rgba(0,0,0,.6)';g.strokeText(t.s,t.x,t.y);g.fillStyle=t.col;g.fillText(t.s,t.x,t.y)}g.globalAlpha=1;g.textAlign='left';
 drawPaw();
 g.setTransform(R,0,0,R,0,0);if(st=='play'||st=='pause')hud();
 skUI();loUI()}
// 右下角「低飛」鈕：有地面怪才出現（或正在低飛）
let loLast='';function loUI(){const b=root&&root.querySelector('#shLo');if(!b||!G)return;const need=st=='play'&&(G.low||G.en.some(e=>e.k=='g'&&e.alive));const k=need+'|'+G.low;if(k===loLast)return;loLast=k;b.hidden=!need;b.classList.toggle('on',G.low);b.classList.toggle('call',need&&!G.low);b.querySelector('b').textContent=G.low?'拉高':'低飛';b.querySelector('svg').style.transform=G.low?'rotate(180deg)':''}
function toggleLow(){if(st!='play'||paused||!G)return;G.low=!G.low;G.lowIdle=0;SND.dive(!G.low)}
let skLast=-1;function skUI(){const b=root&&root.querySelector('#shSk');if(!b||!G)return;const p=Math.floor(G.skill);if(p===skLast)return;skLast=p;b.style.setProperty('--p',p+'%');b.querySelector('b').textContent=p>=100?'按我':p+'%';b.classList.toggle('rdy',p>=100)}

// ---------- 迴圈 ----------
function frame(t){if(!running)return;raf=requestAnimationFrame(frame);let dt=(t-lastT)/1000;lastT=t;if(!(dt>0))dt=0;dt=Math.min(dt,.05);
 if(!paused){let n=dt>1/45?2:1;for(let i=0;i<n;i++)step(dt/n)}draw()}

// ---------- 畫面和按鈕 ----------
const PAW='<svg viewBox="-30 -30 60 60" aria-hidden="true"><g fill="#fff" stroke="#2a1d16" stroke-width="2.4"><ellipse cx="0" cy="8" rx="17" ry="15"/><circle cx="-17" cy="-10" r="7.5"/><circle cx="-6" cy="-19" r="7.5"/><circle cx="6" cy="-19" r="7.5"/><circle cx="17" cy="-10" r="7.5"/></g><g fill="#f7a8b8"><ellipse cx="0" cy="10" rx="9" ry="7.5"/><circle cx="-17" cy="-10" r="3.6"/><circle cx="-6" cy="-19" r="3.6"/><circle cx="6" cy="-19" r="3.6"/><circle cx="17" cy="-10" r="3.6"/></g></svg>';
const LOW='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4v18M8 15l8 9 8-9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 29h22" stroke="#ffd21f" stroke-width="3" stroke-linecap="round"/></svg>';
const CR='招財貓機長、醜萌怪等角色 © JP Walking（melvinpy），未經同意請勿使用';
function ov(html){const o=root.querySelector('#shOv');if(!html){o.hidden=true;o.innerHTML='';return}o.innerHTML='<div class="shp">'+html+'</div>';o.hidden=false;
 o.querySelectorAll('[data-a]').forEach(b=>b.onclick=ev=>{ev.stopPropagation();act(b.dataset.a)})}
function stageGrid(){let h='<div class="stg">';for(let i=0;i<STAGES.length;i++){const ok=i<=REC.stage;h+='<button type="button" data-a="st'+i+'"'+(ok?'':' disabled')+(i==Math.min(REC.stage,9)?' class="cur"':'')+'><b>'+(i+1)+'</b>'+(ok?STAGES[i].name:'未開放')+'</button>'}return h+'</div>'}
function title(){st='title';paused=false;if(!G){newGame(0);G.intro=0}
 const nx=Math.min(REC.stage,STAGES.length-1);
 ov(PLANE.replace('<svg ','<svg class="pil" ')+'<h2>機長出擊</h2><p>醜萌怪佔領了日本 10 個地方！</p><ul><li>手指按住畫面拖曳移動機長的飛機，會自動射出金幣</li><li>打倒萌怪會掉星星，吃滿升級子彈（最高 Lv.5）；愛心補血</li><li>左下角招財手充滿了按一下，畫面上的子彈全部變金幣</li><li>地面怪會從地上冒出來，撞壞房子。按右下角「低飛」飛低一點才打得到它；低飛時打不到天上的，要按「拉高」</li><li>一關 10 波加頭目，過關打下一個地方，一共 10 關</li></ul>'+
  (REC.best?'<p>最高分 <b>'+REC.best+'</b></p>':'')+'<div class="bts"><button class="pri" data-a="st'+nx+'">'+(nx?'從第 '+(nx+1)+' 關 '+STAGES[nx].name+' 開始':'開始')+'</button></div>'+(REC.stage>0?'<p style="margin-top:10px">選關（過關才會開放下一關）</p>'+stageGrid():'')+'<div class="bts"><button class="sec" data-a="exit">← 換遊戲</button></div><p class="cr">只是遊戲分數，只存在這支手機，跟其他遊戲分開。<br>'+CR+'</p>')}
// 開始第 s 關：snap 是帶過來的子彈等級、分數（過關接下一關時用）
function startStage(s,snap,fromWave){setMap(s);newGame(s,fromWave||0,snap);G.stSnap=snap||null;if(fromWave)scroll=CH*9;st='play';paused=false;ov('')}
function act(a){SND.ctx();
 if(/^st\d+$/.test(a)){const q=new URLSearchParams(location.search),dw=+(q.get('shootw')||0);let n=+a.slice(2);if(q.get('shoots'))n=clamp(+q.get('shoots')-1,0,9);else if(n>REC.stage)return;REC.plays++;save();startStage(n,null,Math.min(dw,WAVES.length))}
 else if(a=='start'){const q=new URLSearchParams(location.search),ds=clamp((+(q.get('shoots')||1))-1,0,9),dw=+(q.get('shootw')||0);REC.plays++;save();startStage(ds,null,Math.min(dw,WAVES.length))}
 else if(a=='resume'){paused=false;ov('')}
 else if(a=='retry'){const w=G.wave,sn=G.snap,ss=G.stSnap,s0=G.stage;const keepCastle=w>=WV.length;newGame(s0,w,sn);G.stSnap=ss;G.intro=0;if(!keepCastle)castleY=null;st='play';paused=false;ov('')}
 else if(a=='restage'){startStage(G.stage,G.stSnap)}
 else if(a=='next'){const sn={lv:G.lv,stars:G.stars,skill:G.skill,score:G.score},n=G.stage+1;startStage(n,sn)}
 else if(a=='menu'){G=null;setMap(0);title()}
 else if(a=='again'){act('start')}
 else if(a=='exit'){const b=api;stop();if(b&&b.back)b.back()}
 else if(a=='pause'){if(st!='play')return;paused=true;ov('<h2>暫停</h2><p>第 '+(G.stage+1)+' 關 '+STAGES[G.stage].name+'・'+(G.wave>=WV.length?'頭目':'第 '+(G.wave+1)+' 波')+'・分數 '+G.score+'</p><div class="bts"><button class="pri" data-a="resume">繼續</button><button class="sec" data-a="menu">回選關</button><button class="sec" data-a="exit">← 換遊戲</button></div>')}}
function record(){let nb=false;if(G.score>REC.best){REC.best=G.score;nb=true}save();return nb}
function gameOver(){st='over';SND.lose();const nb=record();const w=G.wave>=WV.length?'頭目':'第 '+(G.wave+1)+' 波',sn=STAGES[G.stage].name;
 setTimeout(()=>{if(st!='over')return;ov('<h2>飛機被打下來了</h2><p>第 '+(G.stage+1)+' 關 '+sn+'・打到'+w+'</p><div class="big">'+G.score+'</div><p>'+(nb?'新的最高分！':'最高分 '+REC.best)+'</p><div class="bts"><button class="pri" data-a="retry">從'+w+'再來</button><button class="sec" data-a="restage">從第 '+(G.stage+1)+' 關第 1 波開始</button><button class="sec" data-a="menu">回選關</button><button class="sec" data-a="exit">← 換遊戲</button></div>')},700)}
function stageClear(){const bonus=1000+G.hp*30;G.score+=bonus;st='clear';REC.clears=(REC.clears||0)+1;const last=G.stage>=STAGES.length-1;if(!last)REC.stage=Math.max(REC.stage,G.stage+1);else REC.allClear=(REC.allClear||0)+1;const nb=record();SND.win();
 const sg=STAGES[G.stage],nx=last?null:STAGES[G.stage+1];
 ov('<h2>'+(last?'10 關全部過關！':'第 '+(G.stage+1)+' 關過關！')+'</h2><p>'+(last?'日本的醜萌怪都回家了，機長辛苦了！':sg.mname+'守住了，醜萌怪都回家了。')+'</p><div class="big">'+G.score+'</div><p>剩下的血加分 '+bonus+'</p><p>'+(nb?'新的最高分！':'最高分 '+REC.best)+'</p><div class="bts">'+(nx?'<button class="pri" data-a="next">下一關：'+nx.name+'</button>':'<button class="pri" data-a="menu">回選關</button>')+(nx?'<button class="sec" data-a="menu">回選關</button>':'')+'<button class="sec" data-a="exit">← 換遊戲</button></div><p class="cr">'+CR+'</p>')}
function sndBtn(){const b=root&&root.querySelector('#shSnd');if(b)b.textContent=SND.mute?'聲音：關':'聲音：開'}
function onVis(){if(document.hidden&&st=='play'&&!paused)act('pause')}
function onKey(e){const k=e.key,dn=e.type=='keydown';const m={ArrowLeft:'l',a:'l',ArrowRight:'r',d:'r',ArrowUp:'u',w:'u',ArrowDown:'d',s:'d'}[k];if(m){keys[m]=dn;e.preventDefault()}
 if(dn&&k==' '){useSkill();e.preventDefault()}if(dn&&(k=='g'||k=='Shift'))toggleLow();if(dn&&(k=='p'||k=='Escape'))act(paused?'resume':'pause')}
function pdown(e){if(st!='play'||paused)return;e.preventDefault();SND.ctx();drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,gx:G.x,gy:G.y};try{cv.setPointerCapture(e.pointerId)}catch(x){}}
function pmove(e){if(!drag||e.pointerId!==drag.id)return;e.preventDefault();const k=1.25/S;G.x=clamp(drag.gx+(e.clientX-drag.sx)*k,18,W-18);G.y=clamp(drag.gy+(e.clientY-drag.sy)*k,topPad+70,H-34);
 if(G.x<=18||G.x>=W-18||G.y<=topPad+70||G.y>=H-34){drag.sx=e.clientX;drag.sy=e.clientY;drag.gx=G.x;drag.gy=G.y}}
function pup(e){if(drag&&e.pointerId===drag.id)drag=null}
function noTouch(e){if(e.target.closest&&e.target.closest('button'))return;e.preventDefault()}

// ---------- 3D 地面（shoot3d.js，three.js）：手機不支援或載入失敗就用 2D 地面；網址加 ?shoot2d=1 強制 2D ----------
function try3d(){if(GR||/[?&]shoot2d=1/.test(location.search)||!root)return;const box=root;
 let pr;try{pr=import('./'+S3V)}catch(e){return}pr.then(m=>{if(root!==box||GR)return;let gr;try{gr=m.createGround(cv3,{W,CH,stage:STAGES[curStage]})}catch(e){return}
  GR=gr;cv3.hidden=false;cv3.addEventListener('webglcontextlost',drop3d,{once:true});layout()}).catch(()=>{})}
function drop3d(){if(GR){try{GR.dispose()}catch(e){}}GR=null;gr3=0;if(cv3)cv3.hidden=true}
async function open(a){api=a||{};stop();
 root=document.createElement('div');root.id='shg';
 root.innerHTML='<div class="shw"><canvas id="shg3" hidden></canvas><canvas id="shc" aria-label="機長出擊遊戲畫面，用手指拖曳移動飛機"></canvas><div class="shtop"><button type="button" id="shSnd"></button><button type="button" id="shPause">暫停</button></div><button type="button" class="shsk" id="shSk" aria-label="招財技能"><span>'+PAW+'</span><b>0%</b></button><button type="button" class="shlo" id="shLo" hidden aria-label="低飛打地面怪">'+LOW+'<b>低飛</b></button><div class="shov" id="shOv" hidden></div></div>';
 document.body.appendChild(root);document.documentElement.style.overflow='hidden';
 cv=root.querySelector('#shc');g=cv.getContext('2d');cv3=root.querySelector('#shg3');
 root.querySelector('#shSnd').onclick=()=>{SND.mute=!SND.mute;try{localStorage.setItem('jfw_shoot_mute',SND.mute?'1':'')}catch(e){}sndBtn();if(!SND.mute)SND.tone(880,.08,'sine',.1)};sndBtn();
 root.querySelector('#shPause').onclick=()=>act(paused?'resume':'pause');
 root.querySelector('#shSk').onclick=e=>{e.stopPropagation();useSkill()};
 root.querySelector('#shLo').onclick=e=>{e.stopPropagation();toggleLow()};
 cv.addEventListener('pointerdown',pdown);cv.addEventListener('pointermove',pmove);cv.addEventListener('pointerup',pup);cv.addEventListener('pointercancel',pup);
 root.addEventListener('touchmove',noTouch,{passive:false});root.addEventListener('gesturestart',noTouch);
 document.addEventListener('visibilitychange',onVis);addEventListener('resize',layout);addEventListener('keydown',onKey);addEventListener('keyup',onKey);
 if(!IMG.length)IMG=await Promise.all([...Array(11).keys()].map(i=>loadImg('slot/m'+i+'.webp')));
 if(!root)return;SPR.coin=null;curStage=0;setMap(0);layout();G=null;skLast=-1;loLast='';title();
 running=true;lastT=performance.now();raf=requestAnimationFrame(frame);try3d()}
function stop(){running=false;cancelAnimationFrame(raf);drop3d();cv3=null;drag=null;keys={};later.length=0;
 document.removeEventListener('visibilitychange',onVis);removeEventListener('resize',layout);removeEventListener('keydown',onKey);removeEventListener('keyup',onKey);
 if(root){root.remove();root=null;document.documentElement.style.overflow=''}G=null;st='title'}
// 測試用（tests/shoot-sim.test.cjs）：不畫畫面直接跑
const _t={start(){act('start')},startStage(n,snap){startStage(n,snap)},toggleLow,get REC(){return REC},step,get G(){return G},get st(){return st},set god(v){GOD=!!v},useSkill,state:()=>({st,stage:G&&G.stage,wave:G&&G.wave,phase:G&&G.phase,hp:G&&G.hp,score:G&&G.score,lv:G&&G.lv})};
window.JFW_SHOOT=Object.assign({open,stop,_t},ENGINE);
})();
