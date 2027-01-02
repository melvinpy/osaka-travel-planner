// 機長出擊：不開瀏覽器，用假的畫布把整關跑完（node tests/shoot-sim.test.cjs）
// 1) 無敵＋自動瞄準：確認 10 波和頭目都會出現、能過關、畫面程式不出錯
// 2) 一般模式＋簡單的自動駕駛：看大概會被打掉多少血（只印出來參考難度）
const fs=require('fs'),vm=require('vm'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','shoot.js'),'utf8');
function ctx2d(){const grad={addColorStop(){}};return new Proxy({},{get(t,k){if(k in t)return t[k];if(k==='createLinearGradient'||k==='createRadialGradient')return()=>grad;if(k==='measureText')return()=>({width:10});return()=>{}},set(t,k,v){t[k]=v;return true}})}
function el(tag){const e={tagName:tag,style:{setProperty(){}},children:[],dataset:{},classList:{toggle(){},add(){},remove(){}},hidden:false,innerHTML:'',textContent:'',
 appendChild(c){this.children.push(c);return c},remove(){},addEventListener(){},removeEventListener(){},setPointerCapture(){},
 querySelector(s){if(!this._q)this._q={};return this._q[s]||(this._q[s]=el('x'))},querySelectorAll(){return[]},getContext(){return this._c||(this._c=ctx2d())},
 clientWidth:390,clientHeight:844,offsetHeight:47,width:0,height:0};return e}
async function run(god,seed,stage){
 let rafCb=null,now=0;const store={};
 const win={devicePixelRatio:3,innerWidth:390,innerHeight:844,addEventListener(){},removeEventListener(){},requestAnimationFrame(cb){rafCb=cb;return 1},cancelAnimationFrame(){}};
 const document={createElement:el,head:el('head'),body:el('body'),documentElement:el('html'),addEventListener(){},removeEventListener(){},hidden:false};
 class Image{set src(v){this._s=v;setTimeout(()=>this.onload&&this.onload(),0)}get src(){return this._s}}
 let r=seed;Math.random=()=>{r=(r*16807)%2147483647;return r/2147483647};
 const c=Object.assign(win,{window:win,document,Image,localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v},performance:{now:()=>now},setTimeout,Math,JSON,Promise,console,URLSearchParams,location:{search:""}});
 vm.createContext(c);vm.runInContext(src,c);
 const S=c.JFW_SHOOT;await S.open({back(){}});await new Promise(r=>setTimeout(r,5));
 const T=S._t;if(stage==null)T.start();else T.startStage(stage,null);T.god=god;
 let waveT={},minHp=100,t=0,lastW=-1;
 while(t<900){now+=1000/60;t+=1/60;rafCb(now);const G=T.G;if(!G)break;
  if(G.wave!==lastW){waveT[G.wave]=Math.round(t);lastW=G.wave}
  // 自動駕駛：對準最近的萌怪，躲開最近的子彈
  let tx=180,best=1e9;for(const e of G.en){if(!e.alive||e.y<0)continue;const d=Math.abs(e.x-G.x)+(e.y<0?999:0);if(d<best){best=d;tx=e.x}}
  let ax=0;for(const b of G.eb){const dy=G.y-b.y;if(dy>0&&dy<90&&Math.abs(b.x-G.x)<22)ax+=b.x<G.x?1:-1}
  G.x+=Math.max(-4,Math.min(4,(tx-G.x)*.1+ax*5));G.y+=(G.y<700?1:-1)*.5;
  if(G.skill>=100)T.useSkill();minHp=Math.min(minHp,G.hp);
  // 有地面怪就低飛，沒有就拉高
  const gnd=G.en.some(e=>e.k=='g'&&e.alive);if(gnd!==G.low)T.toggleLow();
  if(T.st==='clear'||T.st==='over')break}
 return {end:T.st,stage:T.G&&T.G.stage,gsp:T.G&&T.G.gsp||0,gk:T.G&&T.G.gk||0,t:Math.round(t),wave:T.G&&T.G.wave,score:T.G&&T.G.score,lv:T.G&&T.G.lv,minHp,waveT}}
(async()=>{
 const a=await run(true,12345);console.log('無敵：',JSON.stringify(a));
 if(a.end!=='clear'){console.error('FAIL：無敵模式沒有過關');process.exit(1)}
 // 10 關都用無敵跑一次：每關都要能過關、地面怪要出現也打得到
 for(let st=0;st<10;st++){const c=await run(true,777+st,st);console.log('第'+(st+1)+'關 無敵：',c.end,c.t+'秒','地面怪',c.gsp,'打倒',c.gk);if(c.end!=='clear'||c.gsp<5||c.gk<1){console.error('FAIL：第'+(st+1)+'關');process.exit(1)}}
 for(const s of [1,2,3]){const b=await run(false,s);console.log('一般 #'+s+'：',b.end,'到第',b.wave+1,'波',b.t+'秒','分數',b.score,'Lv',b.lv,'最低血',b.minHp)}
 console.log('OK')})();
