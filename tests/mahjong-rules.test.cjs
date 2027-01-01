// 台灣麻將 16 張規則測試：node tests/mahjong-rules.test.cjs
const M=require('../mahjong.js');const assert=require('assert');
const T=s=>{const out=[];const re=/(\d+)([mpsz])/g;let m;while((m=re.exec(s))){for(const d of m[1]){const n=+d;out.push(m[2]==='m'?n-1:m[2]==='p'?8+n:m[2]==='s'?17+n:26+n)}}return out};
let ok=0;const t=(name,f)=>{f();ok++;};
// 一般胡牌：5 組 + 1 對
t('basic win',()=>{const h=T('123m456m789m123p45p 11z');assert.ok(!M.canWin(M.cnt(h),0));assert.ok(M.canWin(M.cnt(h.concat(T('6p'))),0))});
t('17 tiles needed',()=>{assert.ok(M.canWin(M.cnt(T('123m456m789m123p456p11z')),0))});
t('with melds',()=>{assert.ok(M.canWin(M.cnt(T('123m456m11z')),3))});
t('ligu',()=>{assert.ok(M.canWin(M.cnt(T('11m22m33m44p55p66s77s888s')),0))});
t('not ligu with 6 pairs',()=>{assert.ok(!M.canWin(M.cnt(T('11m22m33m44p55p66s78s888s')),0))});
t('waits',()=>{const w=M.waits(T('123m456m789m123p45p11z'),0);assert.deepStrictEqual(w.map(x=>M.NAMES[x]),['三筒','六筒'])});
t('shanten -1 when win',()=>{assert.strictEqual(M.shanten(M.cnt(T('123m456m789m123p456p11z')),5),-1)});
t('shanten 0 when tenpai',()=>{assert.strictEqual(M.shanten(M.cnt(T('123m456m789m123p45p11z')),5),0)});
const base={melds:[],flowers:[],self:false,seatWind:0,roundWind:0};
const tai=(hand,win,x)=>M.tai(Object.assign({},base,{hand:T(hand),win:T(win)[0]},x||{}));
const names=r=>r.items.map(v=>v[0]);
t('門清 平胡 from discard',()=>{const r=tai('123m456m789m456p234s99p','4s');
  assert.ok(names(r).includes('門清'),names(r));assert.ok(names(r).includes('平胡'),names(r))});
t('門清自摸 3',()=>{const r=tai('123m456m789m456p234s99p','4s',{self:true});const i=r.items.find(v=>v[0]==='門清自摸');assert.ok(i&&i[1]===3,names(r))});
t('清一色',()=>{const r=tai('111m234m456m678m999m55m','5m',{self:true});assert.ok(names(r).includes('清一色'),names(r))});
t('碰碰胡',()=>{const r=tai('111m222p333s444m999p55s','5s',{melds:[]});assert.ok(names(r).includes('碰碰胡'),names(r))});
t('五暗刻 self',()=>{const r=tai('111m222p333s444m999p55s','9p',{self:true});assert.ok(names(r).includes('五暗刻'),names(r))});
t('四暗刻 when ron on triplet',()=>{const r=tai('111m222p333s444m999p55s','9p');assert.ok(names(r).includes('四暗刻'),names(r))});
t('大三元',()=>{const r=tai('555z666z777z123m456m99p','9p',{self:true});assert.ok(names(r).includes('大三元'),names(r))});
t('小三元',()=>{const r=tai('555z666z77z123m456m789p','9p',{self:true});assert.ok(names(r).includes('小三元'),names(r))});
t('混一色',()=>{const r=tai('111z222z123m456m789m55m','5m',{self:true});assert.ok(names(r).includes('混一色'),names(r))});
t('字一色',()=>{const r=tai('111z222z333z555z666z77z','7z',{self:true});assert.ok(names(r).includes('字一色'),names(r))});
t('圈風門風',()=>{const r=tai('111z123m456m789m123p55s','5s',{seatWind:0,roundWind:0,self:true});assert.ok(names(r).some(n=>n.startsWith('圈風'))&&names(r).some(n=>n.startsWith('門風')),names(r))});
t('ligu tai',()=>{const r=tai('11m22m33m44p55p66s77s888s','8s',{self:true});assert.ok(names(r).includes('嚦咕嚦咕'),names(r))});
t('全求人',()=>{const melds=[{k:'chi',t:0},{k:'pong',t:9},{k:'chi',t:18},{k:'pong',t:30},{k:'chi',t:3}];const r=M.tai(Object.assign({},base,{hand:T('55z'),win:T('5z')[0],melds}));assert.ok(names(r).includes('全求人'),names(r))});
t('正花 and 花槓',()=>{let r=tai('123m456m789m456p234s99p','4s',{self:true,flowers:[34]});assert.ok(names(r).some(n=>n.startsWith('正花')),names(r));
  r=tai('123m456m789m456p234s99p','4s',{self:true,flowers:[34,35,36,37]});assert.ok(names(r).includes('春夏秋冬'),names(r))});
t('天胡',()=>{const r=tai('123m456m789m456p234s99p','4s',{self:true,tian:true});assert.ok(names(r).includes('天胡'))});
t('pay dealer extra',()=>{const P=M.pay(3,1,[0],0,2);assert.strictEqual(P[0].tai,3+1+4);assert.strictEqual(P[0].pts,M.BASE+8*M.PER);const Q=M.pay(3,1,[2],0,2);assert.strictEqual(Q[0].tai,3)});
t('wall 144',()=>{const w=M.newWall();assert.strictEqual(w.length,144)});
t('bot discards isolated honor',()=>{const h=T('123m456m789m123p45p11z3z');assert.strictEqual(M.botDiscard(h,0),T('3z')[0])});
// 隨機打很多局，確認不會卡住（只用引擎：每家一直摸打直到胡或流局）
t('random self-play',()=>{let wins=0;for(let g=0;g<200;g++){const w=M.newWall();let head=0,tail=w.length;const H=[[],[],[],[]];
  for(let p=0;p<4;p++)for(let i=0;i<16;i++)H[p].push(w[head++]);
  const clean=p=>{for(;;){const f=H[p].filter(M.FLOWER);if(!f.length)return;H[p]=H[p].filter(x=>!M.FLOWER(x));for(const _ of f)H[p].push(w[--tail])}};
  for(let p=0;p<4;p++)clean(p);let p=0,done=false;
  while(tail-head>M.DEAD&&!done){H[p].push(w[head++]);clean(p);if(M.canWin(M.cnt(H[p]),0)){M.tai(Object.assign({},base,{hand:H[p],win:H[p][H[p].length-1],self:true}));wins++;done=true;break}
   const d=M.botDiscard(H[p],0);H[p].splice(H[p].indexOf(d),1);p=(p+1)%4}}
  assert.ok(wins>20,'wins '+wins)});
console.log('mahjong rules: '+ok+' passed');
