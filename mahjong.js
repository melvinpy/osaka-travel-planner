// JAPAN FREE Walking：飛行中「遊戲」— 台灣麻將 16 張（自己跟 3 個電腦打）
// 遊戲選單按「麻將」才載入。144 張（萬筒條各 1–9、東南西北中發白各 4 張、春夏秋冬梅蘭竹菊 8 張花）。
// 每人 16 張、莊家 17 張開始；摸到花就補花；可以吃（只能吃上家）、碰、明槓、暗槓、加槓；胡牌要 5 組＋1 對。
// 剩 16 張（8 墩）沒人胡就流局。台數照常見台灣 16 張算法，見下面 TAI。只是遊戲分數，沒有錢，只存在這支手機。
// 角色版權：招財貓機長、醜萌怪和牌桌房間的設計 © 2026 melvinpy，保留所有權利。不在 LICENSE 的非商業授權範圍內，未經作者書面同意，任何人不得使用、複製、修改或改作。詳見 NOTICE.md。
(function(){
'use strict';
// ====================== 規則（也給 tests/mahjong-rules.test.cjs 用） ======================
// 牌號：0–8 萬、9–17 筒、18–26 條、27–30 東南西北、31–33 中發白、34–37 春夏秋冬、38–41 梅蘭竹菊
const SUIT=t=>t<27?Math.floor(t/9):3, NUM=t=>t%9, HONOR=t=>t>=27&&t<34, FLOWER=t=>t>=34;
const NAMES=(()=>{const n='一二三四五六七八九',a=[];for(let s=0;s<3;s++)for(let i=0;i<9;i++)a.push(n[i]+'萬筒條'[s]);return a.concat(['東','南','西','北','紅中','青發','白板','春','夏','秋','冬','梅','蘭','竹','菊'])})();
const BASE=20, PER=10;                        // 底 20 分、每台 10 分（遊戲分數）
const SETS=5, DEAD=16;                        // 胡牌要 5 組；剩 16 張流局
function newWall(rnd){rnd=rnd||Math.random;const w=[];for(let t=0;t<34;t++)for(let k=0;k<4;k++)w.push(t);for(let t=34;t<42;t++)w.push(t);
 for(let i=w.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[w[i],w[j]]=[w[j],w[i]]}return w}
function cnt(tiles){const c=new Array(34).fill(0);for(const t of tiles)if(t<34)c[t]++;return c}
// 全部拆法：回傳 [{pair, sets:[{k:'seq'|'tri', t}]}]
function decomps(c,need){const out=[];const sets=[];let pair=-1;
 (function rec(){let i=0;while(i<34&&!c[i])i++;if(i===34){if(sets.length===need&&pair>=0)out.push({pair,sets:sets.slice()});return}
  if(out.length>64)return;
  if(c[i]>=3&&sets.length<need){c[i]-=3;sets.push({k:'tri',t:i});rec();sets.pop();c[i]+=3}
  if(i<27&&NUM(i)<=6&&c[i+1]&&c[i+2]&&sets.length<need){c[i]--;c[i+1]--;c[i+2]--;sets.push({k:'seq',t:i});rec();sets.pop();c[i]++;c[i+1]++;c[i+2]++}
  if(c[i]>=2&&pair<0){c[i]-=2;pair=i;rec();pair=-1;c[i]+=2}})();
 return out}
function sum(c){let s=0;for(const x of c)s+=x;return s}
function isLigu(c){let p=0,tr=0;for(const x of c){if(x===2)p++;else if(x===3)tr++;else if(x===4)p+=2;else if(x)return false}return p===7&&tr===1} // 嚦咕嚦咕：7 對＋1 刻
function canWin(c,nMelds){const need=SETS-nMelds;if(sum(c)!==need*3+2)return false;if(nMelds===0&&isLigu(c))return true;return decomps(c.slice(),need).length>0}
function waits(hand,nMelds){const c=cnt(hand),w=[];for(let t=0;t<34;t++){if(c[t]>=4)continue;c[t]++;if(canWin(c,nMelds))w.push(t);c[t]--}return w}
// 向聽數（-1 ＝ 已胡）：2×(要的組數) − 2×組 − 搭子 − 有沒有對子
function shanten(c,need){c=c.slice();let best=99;
 (function rec(i,m,t,p){while(i<34&&!c[i])i++;
  if(i===34){const tt=Math.min(t,need-m);const s=2*(need-m)-tt-(p?1:0);if(s<best)best=s;return}
  if(c[i]>=3){c[i]-=3;rec(i,m+1,t,p);c[i]+=3}
  if(i<27&&NUM(i)<=6&&c[i+1]&&c[i+2]){c[i]--;c[i+1]--;c[i+2]--;rec(i,m+1,t,p);c[i]++;c[i+1]++;c[i+2]++}
  if(c[i]>=2){c[i]-=2;if(!p)rec(i,m,t,true);rec(i,m,t+1,p);c[i]+=2}
  if(i<27&&NUM(i)<=7&&c[i+1]){c[i]--;c[i+1]--;rec(i,m,t+1,p);c[i]++;c[i+1]++}
  if(i<27&&NUM(i)<=6&&c[i+2]){c[i]--;c[i+2]--;rec(i,m,t+1,p);c[i]++;c[i+2]++}
  const k=c[i];c[i]=0;rec(i+1,m,t,p);c[i]=k})(0,0,0,false);
 return best}
// 台數。x：{hand(門前牌，含胡的那張), melds:[{k:'chi'|'pong'|'kong'|'ankong', t}], flowers, win, self, seatWind, roundWind,
//           last(海底/河底), kongDraw(槓上開花), robKong(搶槓), tian, di}
function tai(x){
 const nM=x.melds.length,c=cnt(x.hand),items=[];const add=(n,v)=>items.push([n,v]);
 const menq=x.melds.every(m=>m.k==='ankong');
 const all=x.hand.concat(...x.melds.map(m=>m.k==='chi'?[m.t,m.t+1,m.t+2]:[m.t,m.t,m.t]));
 const suits=new Set(all.filter(t=>t<27).map(SUIT)),hasH=all.some(HONOR);
 // 特殊：天胡、地胡、八仙過海（單獨算）
 if(x.flowers.length===8){add('八仙過海',8);return {tai:8,items}}
 let best=null;
 const ligu=nM===0&&isLigu(c.slice());
 const ds=decomps(c.slice(),SETS-nM);
 const cand=ds.map(d=>({d})).concat(ligu?[{ligu:true}]:[]);
 const w1=waits(x.hand.filter((t,i)=>i!==x.hand.lastIndexOf(x.win)),nM);
 for(const cd of cand){const it=[];const a=(n,v)=>it.push([n,v]);
  if(cd.ligu){a('嚦咕嚦咕',8)}
  else{const d=cd.d;
   const sets=d.sets.map(s=>({k:s.k,t:s.t,open:false})).concat(x.melds.map(m=>({k:m.k==='chi'?'seq':'tri',t:m.t,open:m.k!=='ankong',kong:m.k==='kong'||m.k==='ankong'})));
   // 胡別人的牌時，如果胡的那張是拿來組成刻子的，那個刻子不算暗刻
   let an=sets.filter(s=>s.k==='tri'&&!s.open).length;
   if(!x.self&&d.sets.some(s=>s.k==='tri'&&s.t===x.win)&&!d.sets.some(s=>s.k==='seq'&&x.win>=s.t&&x.win<=s.t+2)&&d.pair!==x.win)an--;
   const tri=sets.filter(s=>s.k==='tri'),seqAll=sets.every(s=>s.k==='seq');
   const dragons=[31,32,33].filter(t=>tri.some(s=>s.t===t)).length,dragonPair=d.pair>=31;
   const winds=[27,28,29,30].filter(t=>tri.some(s=>s.t===t)).length,windPair=d.pair>=27&&d.pair<=30;
   if(dragons===3)a('大三元',8);else if(dragons===2&&dragonPair)a('小三元',4);else for(const t of [31,32,33])if(tri.some(s=>s.t===t))a(NAMES[t],1);
   if(winds===4)a('大四喜',16);else if(winds===3&&windPair)a('小四喜',8);
   else{if(tri.some(s=>s.t===27+x.roundWind))a('圈風 '+NAMES[27+x.roundWind],1);if(tri.some(s=>s.t===27+x.seatWind))a('門風 '+NAMES[27+x.seatWind],1)}
   if(tri.length===SETS)a('碰碰胡',4);
   if(an>=5)a('五暗刻',8);else if(an===4)a('四暗刻',5);else if(an===3)a('三暗刻',2);
   if(seqAll&&!hasH&&!x.flowers.length&&!x.self&&w1.length>1&&d.pair<27)a('平胡',2);
   if(nM===SETS&&x.melds.every(m=>m.k!=='ankong')&&!x.self)a('全求人',2);
  }
  if(!hasH&&suits.size===1)a('清一色',8);else if(hasH&&suits.size===1)a('混一色',4);else if(suits.size===0)a('字一色',16);
  if(menq&&x.self)a('門清自摸',3);else{if(menq)a('門清',1);if(x.self)a('自摸',1)}
  if(w1.length===1&&!cd.ligu)a('獨聽',1);
  const tot=it.reduce((s,v)=>s+v[1],0);if(!best||tot>best.tot)best={tot,it}}
 if(!best)return {tai:0,items:[]};best.it.forEach(v=>add(v[0],v[1]));
 // 花
 for(const g of [[34,35,36,37],[38,39,40,41]]){const have=g.filter(f=>x.flowers.includes(f));if(have.length===4)add(g[0]===34?'春夏秋冬':'梅蘭竹菊',2);else if(have.includes(g[x.seatWind]))add('正花 '+NAMES[g[x.seatWind]],1)}
 if(x.last)add(x.self?'海底撈月':'河底撈魚',1);if(x.kongDraw)add('槓上開花',1);if(x.robKong)add('搶槓',1);
 if(x.tian)add('天胡',24);else if(x.di)add('地胡',16);
 return {tai:items.reduce((s,v)=>s+v[1],0),items}}
// 付分：莊家那一方（莊家胡、或付錢的是莊家）多 1 台，連莊每次再多 2 台（連一拉一）
function pay(t,winner,payers,dealer,lian){return payers.map(p=>{const extra=(winner===dealer||p===dealer)?1+2*lian:0;return {p,tai:t+extra,pts:BASE+(t+extra)*PER}})}
// 電腦：出哪張（向聽數最小；一樣時先丟孤張字牌、么九）
function botDiscard(hand,nMelds){const need=SETS-nMelds,c=cnt(hand);let best=null;
 for(const t of [...new Set(hand)]){c[t]--;const s=shanten(c,need);c[t]++;
  const iso=HONOR(t)?(c[t]===1?3:0):((NUM(t)===0||NUM(t)===8)?1:0)+(c[t]===1&&!(t<27&&((NUM(t)>0&&c[t-1])||(NUM(t)<8&&c[t+1])||(NUM(t)>1&&c[t-2])||(NUM(t)<7&&c[t+2])))?2:0);
  const sc=s*10-iso;if(!best||sc<best.sc)best={t,sc}}
 return best.t}
const CN='一二三四五六七八九';
const DOT=[[[15,20]],[[15,12],[15,28]],[[9,10],[15,20],[21,30]],[[9,12],[21,12],[9,28],[21,28]],[[9,11],[21,11],[15,20],[9,29],[21,29]],[[10,9],[20,9],[10,20],[20,20],[10,31],[20,31]],[[8,8],[15,11],[22,14],[10,24],[20,24],[10,32],[20,32]],[[10,7],[20,7],[10,16],[20,16],[10,25],[20,25],[10,33],[20,33]],[[8,9],[15,9],[22,9],[8,20],[15,20],[22,20],[8,31],[15,31],[22,31]]];
const DOTC=['#1f6fb0','#1a8a4a','#c8281e'];
const FACE={};
function face(t){if(FACE[t])return FACE[t];let g='';
 if(t<9){g='<text x="15" y="17" font-size="13" font-weight="800" text-anchor="middle" fill="#1b2a5a">'+CN[t]+'</text><text x="15" y="34" font-size="13" font-weight="800" text-anchor="middle" fill="#c8281e">萬</text>'}
 else if(t<18){const n=t-9,r=n===0?8:n<4?4.6:n<6?4:3.4;g=DOT[n].map((p,i)=>{const col=n===0?'#c8281e':DOTC[(i+n)%3];return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" fill="none" stroke="'+col+'" stroke-width="'+(n===0?2.4:1.6)+'"/><circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(r*.38)+'" fill="'+col+'"/>'}).join('')}
 else if(t<27){const n=t-18;if(n===0)g='<path d="M15 8 C9 12 9 20 15 24 C21 20 21 12 15 8Z" fill="#1a8a4a"/><circle cx="15" cy="13" r="1.6" fill="#c8281e"/><path d="M12 24 L10 33 M15 24 L15 34 M18 24 L20 33" stroke="#1a8a4a" stroke-width="1.6"/>';
  else{const pos=DOT[n];g=pos.map((p,i)=>'<rect x="'+(p[0]-1.6)+'" y="'+(p[1]-(n<3?7:4.6))+'" width="3.2" height="'+(n<3?14:9.2)+'" rx="1.4" fill="'+(n===8||(n===4&&i===2)||(n===6&&i===0)?'#c8281e':'#1a8a4a')+'"/>').join('')}}
 else if(t<31)g='<text x="15" y="27" font-size="19" font-weight="800" text-anchor="middle" fill="#1b2a5a">'+'東南西北'[t-27]+'</text>';
 else if(t===31)g='<text x="15" y="27" font-size="19" font-weight="800" text-anchor="middle" fill="#c8281e">中</text>';
 else if(t===32)g='<text x="15" y="27" font-size="19" font-weight="800" text-anchor="middle" fill="#1a8a4a">發</text>';
 else if(t===33)g='<rect x="7" y="8" width="16" height="24" rx="2" fill="none" stroke="#1f6fb0" stroke-width="2"/>';
 else{const k=t-34,ch='春夏秋冬梅蘭竹菊'[k];g='<text x="15" y="25" font-size="16" font-weight="800" text-anchor="middle" fill="'+(k<4?'#c8281e':'#1a8a4a')+'">'+ch+'</text><text x="25" y="36" font-size="7" font-weight="800" text-anchor="middle" fill="#1b2a5a">'+(k%4+1)+'</text>'}
 return FACE[t]=g}
// 3D 牌桌用的牌面圖集：7 欄 × 6 列，一格 64×86，牌號 t 在第 t%7 欄、第 floor(t/7) 列
function atlasSVG(){let g='';for(let t=0;t<42;t++){const c=t%7,r=Math.floor(t/7);const f=face(t).replace(/<text([^>]*?)fill="(#[0-9a-f]+)"/g,'<text$1fill="$2" stroke="$2" stroke-width=".9"').replace(/stroke-width="1\.6"/g,'stroke-width="2.3"');
 g+='<g transform="translate('+(c*64)+','+(r*86)+') scale(2.1333,2.15)"><rect x=".3" y=".3" width="29.4" height="39.4" rx="3" fill="#fffdf6"/>'+f+'</g>'}
 return '<svg xmlns="http://www.w3.org/2000/svg" width="448" height="516" viewBox="0 0 448 516" font-family="PingFang TC,Heiti TC,Noto Sans CJK TC,Noto Sans TC,Microsoft JhengHei,sans-serif">'+g+'</svg>'}
const ENGINE={face,atlasSVG,NAMES,SUIT,NUM,HONOR,FLOWER,newWall,cnt,decomps,canWin,waits,shanten,tai,pay,botDiscard,BASE,PER,SETS,DEAD};
if(typeof module!=='undefined'&&module.exports){module.exports=ENGINE;return}

// ====================== 牌面圖（SVG，自己畫的） ======================
const $=id=>document.getElementById(id);
// w：寬度 px；flat：平放（牌河、吃碰）
function tileH(t,w,cls){const h=Math.round(w*1.36);return '<span class="mjt'+(cls?' '+cls:'')+'" style="width:'+w+'px;height:'+h+'px"><svg viewBox="0 0 30 40" width="'+w+'" height="'+h+'"><rect x=".6" y=".6" width="28.8" height="38.8" rx="4" fill="#fbf6e9" stroke="#c9bfa6" stroke-width="1"/>'+face(t)+'</svg></span>'}
function backH(w,cls){const h=Math.round(w*1.36);return '<span class="mjt bk'+(cls?' '+cls:'')+'" style="width:'+w+'px;height:'+h+'px"><svg viewBox="0 0 30 40" width="'+w+'" height="'+h+'"><rect x=".6" y=".6" width="28.8" height="38.8" rx="4" fill="#7a4fb0" stroke="#5a3690"/><circle cx="15" cy="20" r="7" fill="#9be36a"/><circle cx="15" cy="18.4" r="3.2" fill="#fff"/><circle cx="15.6" cy="19" r="1.4" fill="#1b1b1b"/></svg></span>'}

// ====================== 音效（Web Audio 自己合成，沒有音檔）＋語音（手機內建的中文語音） ======================
const SND={mute:(()=>{try{return localStorage.getItem('jfw_mj_mute')==='1'}catch(e){return false}})(),ac:null,
 ctx(){if(this.mute)return null;try{if(!this.ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;this.ac=new A()}if(this.ac.state==='suspended')this.ac.resume()}catch(e){return null}return this.ac},
 click(f,vol,at,dur){const a=this.ctx();if(!a)return;const t=a.currentTime+(at||0),d=dur||.06,n=Math.floor(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),x=b.getChannelData(0);
  for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/n,6);const s=a.createBufferSource(),bp=a.createBiquadFilter(),g=a.createGain();s.buffer=b;bp.type='bandpass';bp.frequency.value=f;bp.Q.value=2.2;g.gain.value=vol;s.connect(bp).connect(g).connect(a.destination);s.start(t);
  const o=a.createOscillator(),og=a.createGain();o.type='triangle';o.frequency.setValueAtTime(f*.18,t);o.frequency.exponentialRampToValueAtTime(f*.09,t+.05);og.gain.setValueAtTime(vol*.35,t);og.gain.exponentialRampToValueAtTime(.0001,t+.07);o.connect(og).connect(a.destination);o.start(t);o.stop(t+.08)},
 tone(f,d,vol,at){const a=this.ctx();if(!a)return;const t=a.currentTime+(at||0),o=a.createOscillator(),g=a.createGain();o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.02)},
 draw(){this.click(2600,.18,0,.04)},                                 // 摸牌：輕輕一聲
 discard(){this.click(1900,.5,0,.07);this.click(1400,.25,.03,.05)},  // 出牌：牌敲桌子
 call(word){this.click(1700,.45);this.click(1700,.45,.09);this.say(word)}, // 吃碰槓：兩聲＋喊出來
 flower(){this.click(3000,.2);this.tone(1568,.08,.05,.04)},
 win(big){[523,659,784,1047,1319].forEach((f,i)=>this.tone(f,.16,.07,i*.1));if(big)[1047,1319,1568,2093].forEach((f,i)=>this.tone(f,.2,.06,.6+i*.12))},
 say(w){if(this.mute||!w)return;try{const s=window.speechSynthesis;if(!s)return;const u=new SpeechSynthesisUtterance(w);u.lang='zh-TW';u.rate=1.15;u.pitch=1.2;u.volume=.9;s.cancel();s.speak(u)}catch(e){}}};

// ====================== 畫面和流程 ======================
const css=document.createElement('style');
css.textContent=
'#bdg .mjw{position:relative;z-index:2;height:100%;overflow:hidden;user-select:none;-webkit-user-select:none;color:#fff}'+
'#bdg .mjt{display:inline-block;vertical-align:bottom;border-radius:3px;box-shadow:0 1px 0 #b9ae93,0 2px 0 #1f7a5a,0 3px 3px rgba(0,0,0,.3);line-height:0;flex:none}#bdg .mjt svg{display:block}'+
'#bdg .mjt.bk{box-shadow:0 1px 0 #5a3690,0 2px 3px rgba(0,0,0,.3)}#bdg .mjt.nw{outline:2px solid #ffd24a;outline-offset:1px}'+
'#bdg .mjtop{position:absolute;left:8px;right:8px;top:6px;display:flex;justify-content:space-between;gap:6px;z-index:5}#bdg .mjtop button{min-height:32px!important;font-size:13px;background:rgba(40,24,12,.72)!important;color:#fff;padding:0 10px}'+
'#bdg .mjo{position:absolute;z-index:4;transform:translateX(-50%);background:rgba(30,18,40,.78);border-radius:10px;padding:4px 7px;font-size:11px;line-height:1.35;text-align:center;min-width:76px;max-width:46vw}'+
'#bdg .mjo.s3{min-width:0;padding:3px 7px}#bdg .mjo b{font-size:12px}#bdg .mjo.on{box-shadow:0 0 0 2px #ffd24a}#bdg .mjo .ml{display:flex;flex-wrap:wrap;gap:1px;justify-content:center;margin-top:2px}#bdg .mjo .dl{color:#ffd24a;font-weight:800}'+
'#bdg .mjc{position:absolute;z-index:3;transform:translate(-50%,-50%);width:var(--rv);height:var(--rv)}'+
'#bdg .mjc .cc{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(20,12,30,.72);border-radius:10px;padding:4px 8px;font-size:11px;text-align:center;white-space:nowrap;line-height:1.4}'+
'#bdg .mjc .cc b{font-size:13px;color:#ffd24a}#bdg .mjc.h3{display:none}'+
'#bdg .mjr{position:absolute;display:flex;flex-wrap:wrap;gap:1px;width:calc(var(--rt) * 6 + 5px);align-content:flex-start}'+
'#bdg .mjr.s0{left:50%;top:calc(50% + 34px);transform:translateX(-50%)}#bdg .mjr.s2{left:50%;bottom:calc(50% + 34px);transform:translateX(-50%) rotate(180deg)}'+
'#bdg .mjr.s1{left:calc(50% + 34px);top:50%;transform:translate(0,-50%) rotate(-90deg) translate(0,calc(var(--rt) * -1.5))}#bdg .mjr.s3{right:calc(50% + 34px);top:50%;transform:translate(0,-50%) rotate(90deg) translate(0,calc(var(--rt) * -1.5))}'+
'#bdg .mjr .mjt.last{outline:2px solid #ff6b57;outline-offset:1px}'+
'#bdg .mjme{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 6px);z-index:5;display:flex;flex-direction:column;align-items:center;gap:6px}'+
'#bdg .mjmm{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:flex-end;min-height:20px}#bdg .mjmm .g{display:flex;gap:1px}'+
'#bdg .mjh{display:flex;gap:1px;align-items:flex-end;justify-content:center;padding:0 2px}#bdg .mjh .mjt{cursor:pointer;transition:transform .12s}#bdg .mjh .mjt.sel{transform:translateY(-10px)}#bdg .mjh .gap{width:8px;flex:none}'+
'#bdg .mjh.off .mjt{cursor:default}'+
'#bdg .mja{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;min-height:42px;align-items:center}#bdg .mja button{min-height:40px!important;min-width:64px;font-size:16px;font-weight:800;border-radius:12px}'+
'#bdg .mja .hu{background:#e6261f!important;color:#fff}#bdg .mja .pg{background:#ffd24a!important;color:#3a2a05}#bdg .mja .ch{display:flex;align-items:center;gap:2px;padding:2px 6px}'+
'#bdg .mjbar{display:flex;gap:10px;align-items:center;font-size:12px;background:rgba(30,18,40,.72);border-radius:10px;padding:3px 10px}#bdg .mjbar b{color:#ffd24a}'+
'#bdg .mjmsg .lb{display:inline-flex;align-items:center;gap:6px;background:rgba(30,18,40,.72);border-radius:10px;padding:3px 8px}#bdg .mjmsg{min-height:18px;font-size:13px;font-weight:800;text-shadow:0 1px 2px rgba(0,0,0,.7)}'+
'#bdg .mjend{position:absolute;inset:0;z-index:9;background:rgba(10,6,18,.72);display:flex;align-items:center;justify-content:center;padding:14px}'+
'#bdg .mjend .bx{background:#fffaf0;color:#2a1a10;border-radius:16px;padding:14px;max-width:420px;width:100%;max-height:100%;overflow:auto;text-align:center}'+
'#bdg .mjend h3{margin:0 0 6px;font-size:20px}#bdg .mjend .hd{display:flex;flex-wrap:wrap;gap:1px;justify-content:center;margin:8px 0}#bdg .mjend table{margin:6px auto;border-collapse:collapse;font-size:14px}#bdg .mjend td{padding:2px 8px;text-align:left}#bdg .mjend td+td{text-align:right}'+
'#bdg .mjend .pts{display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:13px;margin:8px 0}#bdg .mjend .pts span.up{color:#1a8a4a;font-weight:800}#bdg .mjend .pts span.dn{color:#c8281e;font-weight:800}'+
'#bdg .mjend .bb{display:flex;gap:8px;justify-content:center;margin-top:10px}#bdg .mjend .bb button{min-height:42px;flex:1}'+
'#bdg .mjhelp{font-size:12px;line-height:1.55;text-align:left}#bdg .mjhelp td{padding:1px 6px}';
document.head.appendChild(css);

let host=null,api=null,G=null,timers=[],sel=-1,busy=false,mons=null;
const SEATN=['你','電腦 1','電腦 2','電腦 3'];
function load(){try{const o=JSON.parse(localStorage.getItem('jfw_mj')||'null');if(o&&typeof o.p=='number')return o}catch(e){}return {p:1000}}
function save(){try{localStorage.setItem('jfw_mj',JSON.stringify(W))}catch(e){}}
let W=load();
const later=(f,ms)=>{const t=setTimeout(()=>{timers=timers.filter(x=>x!==t);f()},ms);timers.push(t);return t};
function stop(){zoom=false;timers.forEach(clearTimeout);timers=[];G=null;busy=false;if(G3used){try{G3used.setMahjong(false);G3used.setLayout('b2')}catch(e){}G3used=null}place.key='';try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}}
const sortH=h=>h.sort((a,b)=>a-b);

// ---- 一局 ----
function newHand(keep){
 const prev=G;const dealer=keep?keep.dealer:Math.floor(Math.random()*4),lian=keep?keep.lian:0,round=keep?keep.round:0,dealt=keep?keep.dealt:0;
 const wall=newWall();G={wall,head:0,tail:wall.length,hands:[[],[],[],[]],melds:[[],[],[],[]],flowers:[[],[],[],[]],rivers:[[],[],[],[]],dealer,lian,round,dealt,
  turn:dealer,phase:'deal',last:null,brk:Math.floor(Math.random()*72),lastTaken:false,drawn:null,claims:0,firstGo:[true,true,true,true],anyClaim:false,kongDraw:false,msg:''};
 for(let r=0;r<4;r++)for(let k=0;k<4;k++){const p=(dealer+k)%4;for(let i=0;i<4;i++)G.hands[p].push(G.wall[G.head++])}
 G.hands[dealer].push(G.wall[G.head++]);
 for(let k=0;k<4;k++){const p=(dealer+k)%4;buhua(p,true)}
 G.hands.forEach(sortH);G.phase='discard';G.turn=dealer;G.drawn=null;
 if(!prev&&!mons)pickMons();
 render();
 if(G.flowers.some(f=>f.length===8))return flowerWin(G.flowers.findIndex(f=>f.length===8));
 afterDraw(dealer,true)}
function left(){return G.tail-G.head}
function drawOne(p,fromTail){if(left()<=DEAD)return null;const t=fromTail?G.wall[--G.tail]:G.wall[G.head++];return t}
function buhua(p,silent){let got=false;for(;;){const f=G.hands[p].filter(FLOWER);if(!f.length)break;G.hands[p]=G.hands[p].filter(t=>!FLOWER(t));
  for(const x of f){G.flowers[p].push(x);got=true;const n=drawOne(p,true);if(n==null){G.deadEnd=true;return got}G.hands[p].push(n);if(p===0)G.drawn=n}}
 if(got&&!silent)SND.flower();return got}
function seatWind(p){return (p-G.dealer+4)%4}

function nextDraw(p){if(!G)return;if(p===0)G.msg='';G.turn=p;G.kongDraw=false;G.claimed=false;
 const t=drawOne(p,false);if(t==null)return drawGame();
 G.hands[p].push(t);G.drawn=t;if(p===0)SND.draw();
 if(FLOWER(t)){buhua(p);if(G.flowers[p].length===8)return flowerWin(p);if(G.deadEnd)return drawGame()}
 afterDraw(p)}
function afterDraw(p,opening){if(!G)return;G.phase='discard';G.turn=p;sel=-1;
 if(p===0){render();return}
 render();later(()=>botTurn(p,opening),520+Math.random()*300)}

// ---- 可以做的動作 ----
function selfOptions(p){const h=G.hands[p],c=cnt(h),o={hu:false,ankong:[],addkong:[]};
 o.hu=!G.claimed&&canWin(c,G.melds[p].length);
 if(left()>DEAD)for(let t=0;t<34;t++){if(c[t]===4)o.ankong.push(t);if(c[t]>=1&&G.melds[p].some(m=>m.k==='pong'&&m.t===t))o.addkong.push(t)}
 return o}
function claimOptions(p,t,from){const h=G.hands[p],c=cnt(h),o={hu:false,pong:false,kong:false,chi:[]};
 c[t]++;o.hu=canWin(c,G.melds[p].length);c[t]--;
 if(left()<=DEAD)return o;if(c[t]>=2)o.pong=true;if(c[t]>=3&&left()>DEAD)o.kong=true;
 if((from+1)%4===p&&t<27){const n=NUM(t);for(const s of [t-2,t-1,t]){if(s<0||SUIT(s)!==SUIT(t)||NUM(s)>6||NUM(s)<0)continue;if(SUIT(s+2)!==SUIT(t))continue;const need=[s,s+1,s+2].filter(x=>x!==t);if(need.every(x=>c[x]>0)&&(need[0]!==need[1]||c[need[0]]>=2))o.chi.push(s)}void n}
 return o}

// ---- 電腦 ----
function botTurn(p,opening){if(!G||G.turn!==p||G.phase!=='discard')return;const o=selfOptions(p);
 if(o.hu)return win(p,null,{self:true});
 const need=SETS-G.melds[p].length,c=cnt(G.hands[p]),s0=shanten(c,need);
 for(const t of o.ankong){c[t]-=4;const s=shanten(c,need-1);c[t]+=4;if(s<=s0)return doKong(p,t,'ankong')}
 for(const t of o.addkong){c[t]--;const s=shanten(c,need);c[t]++;if(s<=s0+0)return doKong(p,t,'addkong')}
 discard(p,botDiscard(G.hands[p],G.melds[p].length));void opening}
function botClaim(p,t,from){const o=claimOptions(p,t,from);if(o.hu)return {k:'hu'};
 const need=SETS-G.melds[p].length,c=cnt(G.hands[p]),s0=shanten(c,need);
 if(o.kong){c[t]-=3;const s=shanten(c,need-1);c[t]+=3;if(s<=s0-0&&Math.random()<.7)return {k:'kong'}}
 if(o.pong){c[t]-=2;let bs=99;for(let x=0;x<34;x++)if(c[x]){c[x]--;bs=Math.min(bs,shanten(c,need-1));c[x]++}c[t]+=2;if(bs<s0)return {k:'pong'}}
 for(const s of o.chi){const need2=[s,s+1,s+2].filter(x=>x!==t);need2.forEach(x=>c[x]--);let bs=99;for(let x=0;x<34;x++)if(c[x]){c[x]--;bs=Math.min(bs,shanten(c,need-1));c[x]++}need2.forEach(x=>c[x]++);if(bs<s0&&Math.random()<.8)return {k:'chi',s}}
 return null}

// ---- 出牌、吃碰槓 ----
function discard(p,t){if(!G)return;const h=G.hands[p],i=h.indexOf(t);if(i<0)return;h.splice(i,1);sortH(h);G.rivers[p].push(t);G.last={t,from:p};G.lastTaken=false;G.drawn=null;G.firstGo[p]=false;sel=-1;
 SND.discard();G.phase='claim';render();if(p&&G3used&&G3used.mjReach)G3used.mjReach(p);later(()=>claims(t,p),260)}
function claims(t,from){if(!G)return;const order=[1,2,3].map(k=>(from+k)%4);const lastTile=left()<=DEAD;
 // 先看誰能胡（從下家開始，最近的先）
 const intents={};for(const p of order){if(p===0)continue;const b=botClaim(p,t,from);if(b)intents[p]=b}
 const me=order.includes(0)?claimOptions(0,t,from):null;
 const meAny=me&&(me.hu||me.pong||me.kong||me.chi.length);
 const rank=k=>k==='hu'?3:(k==='pong'||k==='kong')?2:k==='chi'?1:0;
 const botBest=()=>{let b=null;for(const p of order){const it=intents[p];if(!it)continue;if(!b||rank(it.k)>rank(b.it.k))b={p,it}}return b};
 const resolve=meIt=>{if(!G)return;if(meIt)intents[0]=meIt;let best=null;for(const p of order){const it=intents[p];if(!it)continue;if(!best||rank(it.k)>rank(best.it.k))best={p,it}}
  if(!best){if(lastTile)return drawGame();return nextDraw((from+1)%4)}
  G.msg='';const {p,it}=best;G.anyClaim=true;if(it.k!=='hu')G.claimed=true;G.rivers[from].pop();G.lastTaken=true;
  if(it.k==='hu')return win(p,from,{self:false,last:lastTile});
  if(p)G.msg=SEATN[p]+' '+({pong:'碰',kong:'槓',chi:'吃'}[it.k]||'')+' '+NAMES[t];
  if(it.k==='pong'){take(p,t,[t,t],'pong');SND.call('碰')}
  else if(it.k==='kong'){take(p,t,[t,t,t],'kong');SND.call('槓');return kongDraw(p)}
  else{const need=[it.s,it.s+1,it.s+2].filter(x=>x!==t);take(p,t,need,'chi',it.s);SND.call('吃')}
  G.turn=p;G.phase='discard';G.drawn=null;sel=-1;if(p===0){render();return}render();later(()=>botTurn(p),650)};
 if(meAny){const bb=botBest();const mine=me.hu?3:(me.pong||me.kong)?2:1;
  // 電腦的動作比我能做的還優先（或一樣但比較近）就不用問我
  if(bb&&(rank(bb.it.k)>mine||(rank(bb.it.k)===mine&&order.indexOf(bb.p)<order.indexOf(0)))){later(()=>resolve(null),350);return}
  G.phase='ask';G.ask={t,from,o:me,done:resolve};G.msg=SEATN[from]+'打出 '+NAMES[t];render();return}
 later(()=>resolve(null),intents&&Object.keys(intents).length?380:160)}
function take(p,t,need,k,s){const h=G.hands[p];for(const x of need)h.splice(h.indexOf(x),1);G.melds[p].push({k,t:k==='chi'?s:t,from:G.last.from,got:t});G.firstGo.fill(false)}
function doKong(p,t,k){const h=G.hands[p];
 if(k==='ankong'){for(let i=0;i<4;i++)h.splice(h.indexOf(t),1);G.melds[p].push({k:'ankong',t});SND.call('槓');return kongDraw(p)}
 // 加槓：別人可以搶槓胡
 h.splice(h.indexOf(t),1);const m=G.melds[p].find(m=>m.k==='pong'&&m.t===t);m.k='kong';SND.call('槓');
 for(const k2 of [1,2,3]){const q=(p+k2)%4;const c=cnt(G.hands[q]);c[t]++;if(canWin(c,G.melds[q].length)){if(q===0){G.phase='rob';G.ask={t,from:p,o:{hu:true},rob:true,done:it=>{if(it&&it.k==='hu'){m.k='pong';return win(0,p,{self:false,robKong:true,robTile:t})}kongDraw(p)}};render();return}
   m.k='pong';return win(q,p,{self:false,robKong:true,robTile:t})}}
 kongDraw(p)}
function kongDraw(p){if(!G)return;G.claimed=false;const t=drawOne(p,true);if(t==null)return drawGame();G.hands[p].push(t);G.drawn=t;G.kongDraw=true;if(p===0)SND.draw();
 if(FLOWER(t)){buhua(p);if(G.flowers[p].length===8)return flowerWin(p);if(G.deadEnd)return drawGame()}
 G.turn=p;G.phase='discard';sel=-1;const kd=true;
 if(p===0){render();return}render();later(()=>{const o=selfOptions(p);if(o.hu)return win(p,null,{self:true,kongDraw:kd});botTurn(p)},600)}

// ---- 胡、流局、算分 ----
function win(p,from,x){if(!G)return;G.phase='end';
 const hand=G.hands[p].slice();let wt;
 if(x.self){wt=G.drawn!=null&&hand.includes(G.drawn)?G.drawn:hand[hand.length-1]}else{wt=x.robKong?x.robTile:G.last.t;hand.push(wt)}
 const first=G.firstGo[p]&&!G.anyClaim;
 const r=tai({hand,melds:G.melds[p],flowers:G.flowers[p],win:wt,self:!!x.self,seatWind:seatWind(p),roundWind:G.round,last:x.last||(x.self&&left()<=DEAD),kongDraw:!!(x.kongDraw||G.kongDraw&&x.self),robKong:!!x.robKong,
  tian:x.self&&first&&p===G.dealer&&G.rivers.every(rv=>!rv.length),di:x.self&&first&&p!==G.dealer});
 const payers=x.self?[0,1,2,3].filter(q=>q!==p):[from];
 const P=pay(r.tai,p,payers,G.dealer,G.lian);settle(p,P);
 SND.win(r.tai>=8);SND.say(x.self?'自摸':'胡');
 showEnd({p,from,self:!!x.self,hand:sortH(hand.filter(t=>t!==wt)),wt,melds:G.melds[p],flowers:G.flowers[p],r,P})}
function flowerWin(p){G.phase='end';const r={tai:8,items:[['八仙過海',8]]};const P=pay(8,p,[0,1,2,3].filter(q=>q!==p),G.dealer,G.lian);settle(p,P);SND.win(true);
 showEnd({p,self:true,hand:sortH(G.hands[p].slice()),wt:null,melds:G.melds[p],flowers:G.flowers[p],r,P})}
function settle(p,P){const d=[0,0,0,0];for(const x of P){d[x.p]-=x.pts;d[p]+=x.pts}G.delta=d;W.p+=d[0];save();
 G.nextKeep=nextKeep(p)}
function nextKeep(winner){let {dealer,lian,round,dealt}=G;if(winner===dealer||winner==null){lian++}else{dealer=(dealer+1)%4;lian=0;dealt++;if(dealt%4===0)round=(round+1)%4}return {dealer,lian,round,dealt}}
function drawGame(){if(!G)return;G.phase='end';G.delta=[0,0,0,0];G.nextKeep=nextKeep(null);SND.tone(330,.25,.06);showEnd({draw:true})}

// ---- 畫面 ----
function pickMons(){const all=[...Array(11).keys()];for(let i=10;i>0;i--){const j=Math.floor(Math.random()*(i+1));[all[i],all[j]]=[all[j],all[i]]}mons=[0,1,2,3].map(i=>({seed:(Math.random()*1e9)|0,type:all[i]}))}
function tw(){const w=host.clientWidth||360;return Math.max(18,Math.min(36,Math.floor((w-10)/17.35)))}
function meldH(m,w){const L=m.k==='chi'?[m.t,m.t+1,m.t+2]:m.k==='ankong'?[m.t,m.t,m.t,m.t]:m.k==='kong'?[m.t,m.t,m.t,m.t]:[m.t,m.t,m.t];
 return '<span class="g">'+L.map((t,i)=>m.k==='ankong'&&(i===0||i===3)?backH(w):tileH(t,w)).join('')+'</span>'}
const WIND='東南西北';
let ATL=null,ATLbusy=false,G3used=null;
function atlas(g3){if(ATL){if(g3.__mjAtl!==ATL){g3.__mjAtl=ATL;g3.mjFaces(ATL)}return}if(ATLbusy)return;ATLbusy=true;
 const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=896;c.height=1032;try{c.getContext('2d').drawImage(img,0,0,896,1032)}catch(e){ATLbusy=false;return}ATL=c;const g=api&&api.g3&&api.g3();if(g&&g.mjFaces){g.__mjAtl=ATL;g.mjFaces(ATL)}};
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(atlasSVG())}
function st3(){return {head:G.head,tail:G.tail,brk:G.brk,hands:G.hands.map(h=>h.length),drawn:G.phase==='discard'&&G.drawn!=null?G.turn:-1,
 rivers:G.rivers,melds:G.melds.map(ms=>ms.map(m=>({k:m.k,t:m.t}))),flowers:G.flowers,last:G.last&&!G.lastTaken?{k:G.last.from}:null,reveal:G.phase==='end'?G.hands:null}}
function render(){if(!host||!G)return;let g3=api.g3&&api.g3();if(g3&&!g3.setMahjong)g3=null;
 const w=tw(),rt=Math.max(15,Math.min(24,Math.floor(w*.9)));
 let h='<div class="mjw" id="mjW">'+(g3?'':api.bg())+'<div class="mjtop"><button type="button" class="sec" id="mjBack">← 換遊戲</button><button type="button" class="sec" id="mjHelp">怎麼算台</button><button type="button" class="sec" id="mjSnd">'+(SND.mute?'聲音：關':'聲音：開')+'</button></div>';
 for(let k=1;k<4;k++){const ms=G.melds[k];h+='<div class="mjo o'+k+(G.turn===k&&G.phase!=='end'?' on':'')+(g3?' s3':'')+'" id="mjO'+k+'"><b>'+SEATN[k]+'</b> '+(G.dealer===k?'<span class="dl">莊'+(G.lian?'連'+G.lian:'')+'</span> ':'')+WIND[seatWind(k)]+
  (g3?'':'<br>'+G.hands[k].length+' 張'+(G.flowers[k].length?' · 花 '+G.flowers[k].length:'')+(ms.length?'<div class="ml">'+ms.map(m=>meldH(m,11)).join('')+'</div>':''))+'</div>'}
 h+='<div class="mjc'+(g3?' h3':'')+'" id="mjC" style="--rv:'+(rt*6+80)*1.0+'px;--rt:'+rt+'px"><div class="cc">'+WIND[G.round]+'風 '+WIND[G.dealt%4]+'局<br><b>剩 '+Math.max(0,left()-DEAD)+'</b> 張</div>';
 if(!g3)for(let k=0;k<4;k++){const rv=G.rivers[k];h+='<div class="mjr s'+k+'" id="mjR'+k+'">'+rv.map((t,i)=>tileH(t,rt,G.last&&G.last.from===k&&i===rv.length-1&&G.phase!=='discard'?'last':'')).join('')+'</div>'}
 h+='</div>';
 // 我
 const me=G.hands[0],myTurn=G.turn===0&&G.phase==='discard';const opts=myTurn?selfOptions(0):null;
 const lastBig=G.last&&!G.lastTaken&&G.phase!=='end'&&G.last.from!==0?'<span class="lb">'+SEATN[G.last.from]+'打出 '+tileH(G.last.t,34)+'</span>':'';
 h+='<div class="mjme"><div class="mjmsg" id="mjMsg">'+(lastBig||G.msg||(g3?'<small style="opacity:.75;font-weight:600">點桌面可以'+(zoom?'縮小':'放大看牌')+'</small>':''))+'</div><div class="mja" id="mjA">'+actions(opts)+'</div>';
 if(!g3)h+='<div class="mjmm">'+(G.flowers[0].length?'<span class="g">'+G.flowers[0].map(t=>tileH(t,Math.round(w*.62))).join('')+'</span>':'')+G.melds[0].map(m=>meldH(m,Math.round(w*.72))).join('')+'</div>';
 const dr=myTurn&&G.drawn!=null&&me.includes(G.drawn)?G.drawn:null;let shown=me.slice(),tail=null;if(dr!=null){shown.splice(shown.lastIndexOf(dr),1);tail=dr}
 h+='<div class="mjh'+(myTurn?'':' off')+'" id="mjH">'+shown.map((t,i)=>tileH(t,w,i===sel?'sel':'').replace('<span class="mjt','<span data-i="'+i+'" class="mjt')).join('')+(tail!=null?'<span class="gap"></span>'+tileH(tail,w,'nw'+(sel===shown.length?' sel':'')).replace('<span class="mjt','<span data-i="'+shown.length+'" class="mjt'):'')+'</div>';
 h+='<div class="mjbar">'+(g3?'<span>'+WIND[G.round]+'風'+WIND[G.dealt%4]+'局 剩 <b>'+Math.max(0,left()-DEAD)+'</b></span>':'')+'<span>'+(G.dealer===0?'<b>莊'+(G.lian?'連'+G.lian:'')+'</b> ':'')+'門風 '+WIND[seatWind(0)]+'</span><span>分數 <b>'+W.p.toLocaleString('en-US')+'</b></span></div></div></div>';
 host.innerHTML=h;wire(shown,tail);place(g3)}
function actions(opts){if(G.phase==='ask'||G.phase==='rob'){const o=G.ask.o;let b='';if(o.hu)b+='<button type="button" class="hu" data-a="hu">胡</button>';
  if(o.kong)b+='<button type="button" class="pg" data-a="kong">槓</button>';if(o.pong)b+='<button type="button" class="pg" data-a="pong">碰</button>';
  for(const s of o.chi||[])b+='<button type="button" class="pg ch" data-a="chi" data-s="'+s+'">吃 '+[s,s+1,s+2].map(t=>tileH(t,14)).join('')+'</button>';
  return b+'<button type="button" class="sec" data-a="pass">過</button>'}
 if(!opts)return '';let b='';if(opts.hu)b+='<button type="button" class="hu" data-a="tsumo">自摸</button>';
 for(const t of opts.ankong.concat(opts.addkong))b+='<button type="button" class="pg ch" data-a="k" data-t="'+t+'">槓 '+tileH(t,14)+'</button>';
 if(!b)return '<span class="mjmsg">輪到你：點一張牌選起來，再點一次打出去</span>';return b}
function wire(shown,tail){const all=tail!=null?shown.concat([tail]):shown;
 $('mjBack').onclick=()=>{stop();api.back()};
 $('mjSnd').onclick=()=>{SND.mute=!SND.mute;try{localStorage.setItem('jfw_mj_mute',SND.mute?'1':'')}catch(e){}$('mjSnd').textContent=SND.mute?'聲音：關':'聲音：開';if(!SND.mute)SND.discard()};
 $('mjHelp').onclick=help;
 const W3=$('mjW');if(W3)W3.onclick=e=>{if(!(api.g3&&api.g3()))return;if(e.target.closest('button,.mjh,.mjme,.mjend,.mjtop'))return;zoom=!zoom;render()};
 host.querySelectorAll('#mjH .mjt').forEach(el=>el.onclick=()=>{if(!G||G.turn!==0||G.phase!=='discard')return;const i=+el.dataset.i;if(sel===i){discard(0,all[i])}else{sel=i;host.querySelectorAll('#mjH .mjt').forEach(e=>e.classList.toggle('sel',+e.dataset.i===i));SND.click(3200,.12,0,.03)}});
 host.querySelectorAll('#mjA button').forEach(b=>b.onclick=()=>{const a=b.dataset.a;if(!G)return;
  if(G.phase==='ask'||G.phase==='rob'){const d=G.ask.done;G.ask=null;G.phase='claim';
   if(a==='pass')return d(null);if(a==='hu')return d({k:'hu'});if(a==='pong')return d({k:'pong'});if(a==='kong')return d({k:'kong'});if(a==='chi')return d({k:'chi',s:+b.dataset.s})}
  if(a==='tsumo')return win(0,null,{self:true,kongDraw:G.kongDraw});
  if(a==='k'){const t=+b.dataset.t;return doKong(0,t,cnt(G.hands[0])[t]===4?'ankong':'addkong')}})}
let zoom=false;
function place(g3){const W0=host.clientWidth,H0=host.clientHeight,c=$('mjC');if(!c)return;
 const meTop=host.querySelector('.mjme').offsetTop;
 if(g3){try{G3used=g3;g3.setMode('table');g3.setMahjong(true);atlas(g3);g3.setLayout(zoom?'mjz':'mj');g3.mjState(st3());if(g3.setLook)g3.setLook(-1);const key=JSON.stringify(mons);if(place.key!==key){place.key=key;if(g3.setRoom)g3.setRoom(mons[0].seed%3);g3.setChars(mons)}g3.setActive(G&&G.phase!=='end'?G.turn:-1)}catch(e){}}
 let cx=W0/2,cy=Math.min(H0*0.45,meTop-((parseFloat(c.style.getPropertyValue('--rv'))||200)/2)-6);
 if(g3){try{const p=g3.screen(0,'fc');if(p&&p.y>60)cy=Math.min(cy,p.y);cx=p&&p.x?p.x:cx}catch(e){}}
 c.style.left=cx+'px';c.style.top=(g3?cy:Math.max(150,cy))+'px';
 // 三家的名牌：有 3D 就放在萌怪頭上，沒有就放左、上、右
 for(let k=1;k<4;k++){const el=$('mjO'+k);if(!el)continue;let x,y;
  if(g3){try{const p=g3.screen(k,'head');x=p.x;y=p.y-el.offsetHeight-2}catch(e){}}
  if(x==null){x=[0,W0-60,W0/2,60][k];y=[0,Math.max(120,cy-40),52,Math.max(120,cy-40)][k]}
  el.style.left=Math.max(50,Math.min(W0-50,x))+'px';el.style.top=Math.max(44,y)+'px'}
 if(g3)return;
 // 牌河朝向每家：用名牌位置決定上下左右
 const side=k=>{if(k===0)return 0;const el=$('mjO'+k);const r=el.getBoundingClientRect(),hr=host.getBoundingClientRect();const dx=r.left+r.width/2-hr.left-cx,dy=r.top+r.height/2-hr.top-cy;return Math.abs(dx)>Math.abs(dy)*1.1?(dx>0?1:3):2};
 const used={};for(let k=1;k<4;k++){let s=side(k);if(used[s])s=[1,2,3].find(v=>!used[v]);used[s]=1;const r=$('mjR'+k);if(r)r.className='mjr s'+s}}
function help(){const rows=[['莊家','1（連莊每次 +2）'],['門清／自摸／門清自摸','1／1／3'],['圈風刻、門風刻、中發白刻','各 1'],['正花','各 1（一整套 2）'],['獨聽（只聽一張）','1'],['海底撈月、河底撈魚、槓上開花、搶槓','各 1'],['平胡、全求人、三暗刻','各 2'],['碰碰胡、混一色、小三元','各 4'],['四暗刻','5'],['清一色、大三元、小四喜、五暗刻、嚦咕嚦咕、八仙過海','各 8'],['大四喜、字一色、地胡','各 16'],['天胡','24']];
 const d=document.createElement('div');d.className='mjend';d.innerHTML='<div class="bx"><h3>台灣麻將 16 張</h3><div class="mjhelp">每人 16 張，胡牌要 5 組＋1 對（嚦咕嚦咕是 7 對＋1 刻）。只能吃上家打的牌，碰、槓誰打的都可以；同時有人胡，離打牌的人最近的先胡。剩 16 張沒人胡就流局，莊家連莊。<br>一局分數：底 '+BASE+' 分＋每台 '+PER+' 分。自摸三家都付，胡別人的只有放槍的付。只是遊戲分數，跟大老二、十三支、拉霸分開，只存在這支手機。<table>'+rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>').join('')+'</table></div><div class="bb"><button type="button" class="pri">知道了</button></div></div>';
 d.querySelector('button').onclick=()=>d.remove();host.appendChild(d)}
function showEnd(e){render();const d=document.createElement('div');d.className='mjend';let b='<div class="bx">';
 if(e.draw)b+='<h3>流局</h3><p>剩 16 張沒人胡，'+(G.dealer===0?'你':SEATN[G.dealer])+'連莊。</p>';
 else{b+='<h3>'+(e.p===0?(e.self?'你自摸！':'你胡了！'):SEATN[e.p]+(e.self?' 自摸':' 胡了'))+'</h3>'+(!e.self&&e.from!=null?'<p>'+(e.from===0?'你':SEATN[e.from])+'放槍</p>':'');
  b+='<div class="hd">'+e.melds.map(m=>meldH(m,18)).join('<span style="width:4px"></span>')+'<span style="width:4px"></span>'+e.hand.map(t=>tileH(t,20)).join('')+(e.wt!=null?'<span style="width:6px"></span>'+tileH(e.wt,22,'nw'):'')+'</div>';
  if(e.flowers.length)b+='<div class="hd">'+e.flowers.map(t=>tileH(t,14)).join('')+'</div>';
  b+='<table>'+e.r.items.map(v=>'<tr><td>'+v[0]+'</td><td>'+v[1]+' 台</td></tr>').join('')+'<tr><td><b>合計</b></td><td><b>'+e.r.tai+' 台</b></td></tr></table>';
  const ex=e.P.filter(x=>x.tai!==e.r.tai);if(ex.length)b+='<p style="font-size:12px">莊家那邊多 '+(1+2*G.lian)+' 台</p>'}
 b+='<div class="pts">'+[0,1,2,3].map(k=>{const v=G.delta[k];return '<div>'+SEATN[k]+'：<span class="'+(v>0?'up':v<0?'dn':'')+'">'+(v>0?'+':'')+v+'</span></div>'}).join('')+'</div><p style="font-size:13px">你的分數 '+W.p.toLocaleString('en-US')+'</p>';
 b+='<div class="bb"><button type="button" class="sec" id="mjQ">離開</button><button type="button" class="pri" id="mjN">下一局</button></div></div>';
 d.innerHTML=b;host.appendChild(d);d.querySelector('#mjN').onclick=()=>{const k=G.nextKeep;d.remove();newHand(k)};d.querySelector('#mjQ').onclick=()=>{stop();api.back()}}
addEventListener('resize',()=>{if(host&&host.isConnected&&G)render()});
window.JFW_MJ=Object.assign({open(h,a){host=h;api=a;stop();mons=null;newHand(null)},stop,g3ready(){if(G&&host&&host.isConnected)render()}},ENGINE);
})();
