// JAPAN FREE Walking：飛行中「遊戲」— 大老二、十三支（十三支的規則和電腦排牌在 shisan.js、伺服器在 supabase/025_shisan.sql）
// 飛行中頁按「遊戲」才載入。同群組的人按「大老二」就坐進同一桌（Supabase，要有網路）；
// 沒群組或沒網路時可以自己跟三個電腦玩。
// 分數（只是遊戲分數，沒有錢）：進牌桌 1000 分，每局每家扣 100，贏的人拿 300；離開就歸零，再進來重新 1000。
// 牌：0..51，點數 = 牌>>2（0 是 3 … 11 是 A、12 是 2），花色 = 牌&3（0 梅花、1 方塊、2 紅心、3 黑桃）。牌越大數字越大。
// 規則跟 supabase/020_bigtwo.sql 的 jfw.bd_eval、021 的 jfw.bd_beats 一模一樣：伺服器會再檢查一次。
// 不能出三條（三張一樣只能放在葫蘆、鐵支裡），也不能出單純的同花（同花順可以）。鐵支、同花順是炸彈，什麼都能壓；其他要同牌型才能壓（葫蘆不能壓順子）。
(function(){
'use strict';
const F=window.JFW_FLIGHT||{};
const $=id=>document.getElementById(id);
const RN=['3','4','5','6','7','8','9','10','J','Q','K','A','2'],SU=['♣','♦','♥','♠'];
const KN={1:'單張',2:'對子',51:'順子',53:'葫蘆',54:'鐵支',55:'同花順'};
const ERR={not_bigger:'要比上一手大、張數一樣（鐵支、同花順什麼都能壓）',bad_combo:'這幾張不是合法的牌型（不能出三條、同花）',need_c3:'第一手要包含梅花 3',must_play:'現在是你開始，不能過',
 stale:'牌桌剛有變動，再按一次',not_turn:'還沒輪到你',not_playing:'這局已經結束',bad_cards:'牌不對，重新選一次',gone:'牌桌已經不在了',
 not_seated:'你不在這一桌',too_many:'這團開的牌桌太多了，等一下再試',group_readonly:'這團已經結束，只能看不能玩',network:'連不上網路'};

// ---------- 規則 ----------
function ev(c){
 const n=c.length;if(!n)return null;
 const s=c.slice().sort((a,b)=>a-b),rs=s.map(x=>x>>2),mx=s[n-1];
 if(n==1)return [1,mx];
 if(n==2)return rs[0]==rs[1]?[2,mx]:null;
 if(n==3)return null; // 這裡的規則不能出三條（三張一樣只能放在葫蘆、鐵支裡）
 if(n!=5)return null;
 const cnt={};rs.forEach(r=>cnt[r]=(cnt[r]||0)+1);
 const ks=Object.keys(cnt).map(Number).sort((a,b)=>a-b),vs=Object.values(cnt).sort((a,b)=>b-a);
 if(vs[0]==4)return [54,+Object.keys(cnt).find(r=>cnt[r]==4)];
 if(vs[0]==3&&vs[1]==2)return [53,+Object.keys(cnt).find(r=>cnt[r]==3)];
 const fl=new Set(s.map(x=>x&3)).size==1,j=ks.join(',');
 const st=ks.length==5&&((ks[4]-ks[0]==4&&ks[4]<=11)||j=='0,1,2,11,12'||j=='0,1,2,3,12');
 if(fl&&st)return [55,mx];if(st)return [51,mx];return null} // 不能出單純的同花（同花順照樣是炸彈）
const BOMB=k=>k==54||k==55;
function beats(c,last){const e=ev(c);if(!e)return false;if(!last)return true;const l=ev(last);
 if(BOMB(e[0])&&!BOMB(l[0]))return true;if(BOMB(l[0])&&!BOMB(e[0]))return false;
 if(BOMB(e[0])&&BOMB(l[0]))return e[0]>l[0]||(e[0]==l[0]&&e[1]>l[1]); // 炸彈之間：同花順 > 鐵支，同種比大小
 if(c.length!=last.length||e[0]!=l[0])return false;return e[1]>l[1]} // 其他一定要同牌型：順子只能被順子壓、葫蘆只能被葫蘆壓
function check(c,S){ // 回傳錯誤代碼或 ''
 if(!c.length)return S.last?'':'must_play';
 if(!ev(c))return 'bad_combo';
 if(S.first&&c.indexOf(0)<0)return 'need_c3';
 if(S.last&&!beats(c,S.last.c))return 'not_bigger';
 return ''}
function combos(h,n){
 const out=[],a=h.slice().sort((x,y)=>x-y);
 if(n==1)return a.map(x=>[x]);
 const rec=(st,cur)=>{if(cur.length==n){if(ev(cur))out.push(cur.slice());return}
  for(let i=st;i<a.length;i++){cur.push(a[i]);if(n<5&&cur.length>1&&(cur[cur.length-1]>>2)!=(cur[0]>>2)){cur.pop();continue}rec(i+1,cur);cur.pop()}};
 rec(0,[]);return out}
const cmpE=(x,y)=>{const a=ev(x),b=ev(y);return a[0]-b[0]||a[1]-b[1]};
function plan(h,memo){ // 把整手牌分成順子、葫蘆、鐵支、同花順、對子、單張，找「出最少手」的分法
 const key=h.slice().sort((a,b)=>a-b).join(',');if(memo&&memo.has(key))return memo.get(key);
 const left=hh=>{const c={};hh.forEach(x=>c[x>>2]=(c[x>>2]||0)+1);let g=0,pen=0;
  for(const r in c){const k=c[r];const p=k>>1,s=k&1;g+=p+s;if(s)pen+=Math.max(0,9-r)*0.35}return {g,pen}};
 let best=null;const seen=new Set();
 const rec=(hh,used,n5,depth)=>{const L=left(hh);const cost=10*(n5+L.g)+L.pen-used*0;
  if(!best||cost<best.cost)best={cost,g:n5+L.g};if(depth>=2||hh.length<5)return;
  const cs=combos(hh,5);const sig=new Set();
  for(const c of cs){const e=ev(c);const s=(e[0]==55?'f':'')+c.map(x=>x>>2).sort((a,b)=>a-b).join('.');if(sig.has(s))continue;sig.add(s);
   rec(hh.filter(x=>!c.includes(x)),used,n5+1,depth+1)}};
 rec(h,0,0,0);if(memo)memo.set(key,best);return best}
function bestMove(h,S,hint){ // 電腦和「提示」用：先把整手牌分好組合，出了之後剩下的牌最好收、2 和炸彈留著控場；有人快出完就出大的擋
 const memo=new Map();
 const opp=(S.counts||[]).filter((k,i)=>i!==S.turn&&k>0),minOpp=opp.length?Math.min.apply(null,opp):13;
 const top=c=>Math.max.apply(null,c)>>2;
 const cur=plan(h,memo);
 const after=c=>{const r=h.filter(x=>!c.includes(x));return r.length?plan(r,memo):{cost:-30,g:0}};
 if(S.last){const n=S.last.c.length;const ok=combos(h,n).filter(c=>beats(c,S.last.c));
  const nb=ok.filter(c=>!BOMB(ev(c)[0]));
  if(nb.length){
   if(minOpp<=2)return nb.slice().sort((a,b)=>cmpE(b,a))[0]; // 有人快出完：出最大的擋
   let m=null,v=1e9;
   for(const c of nb){const a=after(c);const s=a.cost+top(c)*0.6+(top(c)>=11&&minOpp>=6?4:0);if(s<v){v=s;m=c}}
   const a=after(m);
   if(!hint){
    if(a.g>=cur.g&&a.cost>cur.cost-4&&minOpp>=4)return []; // 要拆好組合才壓得過：先過
    if(minOpp>=7&&top(m)>=11&&h.length>5&&a.g>=cur.g-0)return []; // 大家牌還多：先不拿 A、2 去壓
   }
   return m}
  const bs=ok.filter(c=>BOMB(ev(c)[0])).sort(cmpE);
  const danger=minOpp<=4||BOMB(ev(S.last.c)[0]);
  return bs.length&&(hint||danger)?bs[0]:[]}
 // 自己開頭：從分好的組合裡挑，先出張數多、點數小的，2 和炸彈留到後面
 let cs=[1,2,5].flatMap(n=>combos(h,n));
 if(S.first)cs=cs.filter(c=>c.indexOf(0)>=0);
 let m=null,v=1e9;
 for(const c of cs){if(c.length==h.length)return c;
  const a=after(c),e=ev(c);let s=a.cost+top(c)*0.5-c.length*6;
  if(BOMB(e[0]))s+=12;
  if(top(c)==12&&a.g>1)s+=6;
  if(minOpp==1&&c.length==1&&c[0]!=Math.max.apply(null,h))s+=25;
  if(minOpp==2&&c.length==2)s+=8;
  if(s<v){v=s;m=c}}
 return m}

// ---------- 樣式 ----------
const css=document.createElement('style');
css.textContent=
'#bdg{position:fixed;inset:0;z-index:1400;display:flex;flex-direction:column;background:#3a281b;color:#fff;font-family:inherit;overscroll-behavior:contain;user-select:none;-webkit-user-select:none}'+
'#bdg[hidden]{display:none}#bdg button{font:inherit;border-radius:12px;border:0;min-height:42px;padding:0 14px;font-weight:700;cursor:pointer}'+
'#bdg .bh{position:relative;z-index:3;display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 8px) 10px 8px;background:rgba(28,16,8,.55)}#bdg .bh b{font-size:17px}#bdg .bh small{opacity:.8;font-size:12px;flex:1}#bdg .bfl{display:flex;flex-direction:column;gap:2px;background:rgba(0,0,0,.28);border-radius:10px;padding:5px 8px;min-width:0;max-width:52%;font-size:11.5px;line-height:1.25}#bdg .bfl i{font-style:normal;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#bdg .bfl em{font-style:normal;opacity:.9;white-space:nowrap}#bdg .bfl u{display:block;height:3px;border-radius:2px;background:rgba(255,255,255,.25);text-decoration:none}#bdg .bfl u s{display:block;height:100%;border-radius:2px;background:#ffd24a;text-decoration:none}#bdg .op .pt,#bdg .myn .pt{font-size:12px;color:#ffe9a6;font-weight:700}#bdg .win .pts{font-size:14px;margin:-4px 0 12px;color:#5b4a2e}'+
'#bdg .bh button{background:rgba(255,255,255,.16);color:#fff;min-height:36px;padding:0 12px;font-size:14px}'+
'#bdg .bb{flex:1;position:relative;z-index:1;overflow:hidden}#bdg .g3{position:absolute;left:0;right:0;bottom:0;top:var(--bh,56px);z-index:0}#bdg .g3[hidden]{display:none}#bdg .op.p3{right:auto;transform:translateX(-50%);max-width:42%}#bdg .op.p3 .pt,#bdg .op.p3 .bk b,#bdg .op.p3 .ps{text-shadow:0 1px 3px #000}#bdg .ctr.p3 .who{text-shadow:0 1px 3px #000}#bdg .bb>*{position:relative;z-index:1}#bdg .bb>.rm{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}'+
'#bdg .rm .fl{position:absolute;inset:0;background:repeating-linear-gradient(90deg,#9c6d47 0 46px,#6f4a2e 46px 48px,#8e623e 48px 94px,#6f4a2e 94px 96px)}'+
'#bdg .rm .wl{position:absolute;left:0;right:0;top:0;height:13%;background:linear-gradient(#5b4330,#6d5039);box-shadow:0 3px 0 #4a3424,0 8px 14px rgba(0,0,0,.35)}'+
'#bdg .rm .rug{position:absolute;left:50%;top:46%;width:106%;aspect-ratio:1.45;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(closest-side,#d9c3a0 0 80%,#b8935f 81% 85%,#d9c3a0 86% 93%,rgba(217,195,160,0) 94%);opacity:.6}'+
'#bdg .rm .lt{position:absolute;inset:0;background:radial-gradient(70% 45% at 50% 36%,rgba(255,214,150,.38),rgba(255,214,150,0) 70%),radial-gradient(130% 95% at 50% 45%,rgba(0,0,0,0) 55%,rgba(25,12,4,.6))}'+
'#bdg .rm .pl{position:absolute;left:-6px;top:4%;width:74px;height:104px}#bdg .rm .lp{position:absolute;right:2px;top:5%;width:52px;height:96px}'+
'#bdg .tb3{position:absolute;left:50%;top:47%;width:min(84%,430px);aspect-ratio:1.18;transform:translate(-50%,-50%) perspective(640px) rotateX(36deg);border-radius:34%/40%;background:linear-gradient(160deg,#b27c4c,#8a5a33 55%,#6f4527);box-shadow:0 16px 0 #4c2f1b,0 30px 36px rgba(0,0,0,.55),inset 0 2px 0 rgba(255,230,190,.45)}'+
'#bdg .tb3:before{content:"";position:absolute;inset:7.5%;border-radius:34%/40%;background:radial-gradient(90% 80% at 50% 40%,#2f9562,#1b6b42 70%,#14563a);box-shadow:inset 0 4px 10px rgba(0,0,0,.45),0 0 0 2px #c9975f}'+
'#bdg .av{display:block;width:72px;height:77px;margin-bottom:-4px;filter:drop-shadow(0 3px 2px rgba(0,0,0,.35))}#bdg .op.on .av{animation:bdBob 1.1s ease-in-out infinite;filter:drop-shadow(0 0 7px #ffd24a)}@keyframes bdBob{50%{transform:translateY(-3px)}}'+
'#bdg .myn .av{display:inline-block;width:30px;height:32px;vertical-align:middle;margin:-6px 2px -4px 0}#bdg .st .av{margin:0 auto 4px;width:50px;height:54px}'+
'#bdg .lob{padding:16px;max-width:460px;margin:0 auto}#bdg .lob h3{margin:6px 0 10px;font-size:18px}#bdg .lob p{opacity:.9;font-size:14px;line-height:1.5}'+
'#bdg .sts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}#bdg .st{background:rgba(40,24,12,.55);border-radius:12px;padding:12px;text-align:center;font-weight:700}#bdg .st.e{opacity:.55;font-weight:400}'+
'#bdg .pri{background:#ffd24a;color:#3a2a05}#bdg .sec{background:rgba(255,255,255,.18);color:#fff}#bdg .lob .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}'+
'#bdg .op{position:absolute;z-index:2;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:13px;text-align:center;max-width:34%}'+
'#bdg .op .nm{font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(0,0,0,.25);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}#bdg .op.on .nm{background:#ffd24a;color:#3a2a05}'+
'#bdg .op .bk{display:flex;align-items:center;gap:2px}#bdg .op .bk .fan{position:relative;display:block;width:40px;height:34px}#bdg .op .bk i{position:absolute;left:9px;top:1px;width:20px;height:29px;border-radius:4px;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.45);background:#7a4fb0 url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 22 31%27%3E%3Crect width=%2722%27 height=%2731%27 fill=%27%237a4fb0%27/%3E%3Cg fill=%27%239b74d6%27%3E%3Ccircle cx=%273%27 cy=%273%27 r=%271.1%27/%3E%3Ccircle cx=%2711%27 cy=%273%27 r=%271.1%27/%3E%3Ccircle cx=%2719%27 cy=%273%27 r=%271.1%27/%3E%3Ccircle cx=%273%27 cy=%2728%27 r=%271.1%27/%3E%3Ccircle cx=%2711%27 cy=%2728%27 r=%271.1%27/%3E%3Ccircle cx=%2719%27 cy=%2728%27 r=%271.1%27/%3E%3Ccircle cx=%273%27 cy=%2715.5%27 r=%271.1%27/%3E%3Ccircle cx=%2719%27 cy=%2715.5%27 r=%271.1%27/%3E%3C/g%3E%3Ccircle cx=%2711%27 cy=%2715.5%27 r=%276.6%27 fill=%27%239be36a%27/%3E%3Ccircle cx=%2711%27 cy=%2713.8%27 r=%273.1%27 fill=%27%23fff%27/%3E%3Ccircle cx=%2711.7%27 cy=%2714.4%27 r=%271.4%27 fill=%27%231b1b1b%27/%3E%3Crect x=%277.6%27 y=%2718%27 width=%276.8%27 height=%272.1%27 rx=%27.6%27 fill=%27%233a1a10%27/%3E%3Crect x=%278.6%27 y=%2718%27 width=%271.3%27 height=%271%27 fill=%27%23fff%27/%3E%3Crect x=%2712.1%27 y=%2718%27 width=%271.3%27 height=%271%27 fill=%27%23fff%27/%3E%3C/svg%3E") center/cover;transform-origin:50% 100%}#bdg .op .bk i:nth-child(1){transform:translateX(-7px) rotate(-18deg)}#bdg .op .bk i:nth-child(3){transform:translateX(7px) rotate(18deg)}#bdg .op .bk b{font-size:16px}'+
'#bdg .op .act{min-height:24px;display:flex;gap:2px}#bdg .op .act .bc{width:24px;height:34px;font-size:11px}#bdg .op .act .bc+.bc{margin-left:-9px}#bdg .op .ps{opacity:.8;font-size:13px}'+
'#bdg .o1{right:6px;top:34%}#bdg .o2{left:50%;top:8px;transform:translateX(-50%)}#bdg .o3{left:6px;top:34%}'+
'#bdg .ctr{position:absolute;z-index:2;left:50%;top:44%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:6px;width:62%}'+
'#bdg .ctr .cs{display:flex;gap:3px;justify-content:center;min-height:68px}#bdg .ctr .who{font-size:13px;opacity:.9;text-align:center}'+
// 3D 斜角牌桌：出的牌縮小、平放在綠色桌面上，不擋到萌怪（Melvin 12/30）
'#bdg .ctr.p3{gap:0;width:auto;pointer-events:none}#bdg .ctr.p3 .cs{min-height:0;transform:perspective(420px) rotateX(50deg) scale(.5);transform-origin:50% 50%;margin:-24px 0 -20px}#bdg .ctr.p3 .who{font-size:11px;opacity:.9}'+
'.bc{position:relative;width:46px;height:66px;border-radius:6px;background:#fff;color:#1b1b1b;box-shadow:0 1px 3px rgba(0,0,0,.4);display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;line-height:1;font-size:17px;flex:none}'+
'.bc.r{color:#d0021b}.bc span{font-size:1.15em;margin-top:2px}'+
'#bdg .bme{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:6px 8px calc(env(safe-area-inset-bottom,0px) + 8px);background:linear-gradient(rgba(40,24,12,.35),rgba(40,24,12,.8))}'+
'#bdg .bmsg{min-height:20px;font-size:14px;text-align:center;margin-bottom:4px}#bdg .bmsg.w{color:#ffd24a}'+
'#bdg .hand{position:relative;height:84px;margin:0 auto}#bdg .hand .bc{position:absolute;bottom:0;transition:transform .12s}#bdg .hand .bc.sel{transform:translateY(-16px);box-shadow:0 0 0 3px #ffd24a}'+
'#bdg .btns{display:flex;gap:8px;margin-top:6px}#bdg .btns button{flex:1}#bdg .btns button:disabled{opacity:.4}'+
'#bdg .myn{font-size:13px;text-align:center;margin-bottom:2px}#bdg .myn.on b{background:#ffd24a;color:#3a2a05;padding:1px 8px;border-radius:999px}'+
'#bdg .win{position:absolute;z-index:4;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45)}#bdg .win>div{background:#fffaf0;color:#2b2118;border-radius:18px;padding:18px 20px;text-align:center;max-width:300px}'+
'#bdg .win svg{width:120px;height:75px}#bdg .win b{display:block;font-size:20px;margin:6px 0 10px}#bdg .win .row{display:flex;gap:8px;justify-content:center}'+
'#bdg .pick{padding:16px;max-width:460px;margin:0 auto}#bdg .gms{display:flex;flex-wrap:wrap;gap:14px}#bdg .gt{width:112px;height:112px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:0;background:rgba(40,24,12,.72);color:#fff;border-radius:22px!important;box-shadow:0 4px 14px rgba(0,0,0,.35),inset 0 0 0 2px rgba(255,210,74,.55)}#bdg .gt b{font-size:17px}#bdg .pmore{opacity:.85;font-size:13px;text-shadow:0 1px 3px #000}#bdg .pcr{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 10px);text-align:center;opacity:.7;font-size:11px;text-shadow:0 1px 3px #000;margin:0;padding:0 10px}'+
'#bdg .pm{position:absolute;inset:0;z-index:5;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}#bdg .pmb{width:100%;max-width:460px;background:#3a281b;border-radius:18px 18px 0 0;padding:16px 16px calc(env(safe-area-inset-bottom,0px) + 16px)}#bdg .pmb h3{margin:2px 0 12px;font-size:18px}#bdg .pmb p{opacity:.85;font-size:13px;line-height:1.55}#bdg .pmb .sec{width:100%}#bdg .gm[disabled]{opacity:.5}#bdg .gm{display:flex;align-items:center;gap:12px;width:100%;background:rgba(40,24,12,.62);color:#fff;padding:14px;text-align:left;margin-bottom:10px;min-height:64px}#bdg .gm b{font-size:18px}#bdg .gm small{display:block;font-weight:400;opacity:.85;margin-top:2px}';
document.head.appendChild(css);

const root=document.createElement('div');root.id='bdg';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-label','遊戲');
root.innerHTML='<div class="bh"><div class="bfl" id="bdF"></div><b id="bdT">遊戲</b><small id="bdM"></small><button type="button" id="b2S" hidden>聲音：開</button><button type="button" id="b2X">離開</button></div><div class="g3" id="bd3" hidden></div><div class="bb" id="bdB"></div>';
document.body.appendChild(root);

const card=(c,cls)=>'<div class="bc'+((c&3)==1||(c&3)==2?' r':'')+(cls?' '+cls:'')+'" data-c="'+c+'">'+RN[c>>2]+'<span>'+SU[c&3]+'</span></div>';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const nm=(S,i)=>{const s=S.seats[i];return s?(s.n||'玩家'):'空位'};
const pts=(S,i)=>{const s=S.seats[i];return s&&s.p!=null?s.p:1000};

// ---------- 房間和絨毛角色（每個座位隨機一隻） ----------
const ROOM='<div class="rm" aria-hidden="true"><i class="fl"></i><i class="wl"></i><i class="rug"></i>'+
 '<svg class="pl" viewBox="0 0 74 104"><path d="M37 70C30 50 14 44 6 30M37 70C36 46 28 26 30 8M37 70C44 50 58 40 70 22M37 70C42 54 50 46 52 30" stroke="#3f6b3a" stroke-width="2" fill="none"/><g fill="#4f8a45"><ellipse cx="10" cy="32" rx="9" ry="5" transform="rotate(35 10 32)"/><ellipse cx="30" cy="12" rx="5" ry="10"/><ellipse cx="66" cy="25" rx="10" ry="5" transform="rotate(-35 66 25)"/><ellipse cx="52" cy="32" rx="5" ry="9" transform="rotate(15 52 32)"/><ellipse cx="20" cy="48" rx="9" ry="4.5" transform="rotate(25 20 48)"/></g><g fill="#6aa65c"><ellipse cx="44" cy="46" rx="8" ry="4" transform="rotate(-30 44 46)"/><ellipse cx="26" cy="30" rx="4" ry="8" transform="rotate(-20 26 30)"/></g><path d="M22 70H52L48 100H26Z" fill="#c9b49a"/><path d="M20 68H54V74H20Z" fill="#b39c80"/></svg>'+
 '<svg class="lp" viewBox="0 0 52 96"><ellipse cx="26" cy="30" rx="24" ry="20" fill="rgba(255,206,120,.28)"/><path d="M12 30H40L34 10H18Z" fill="#f4e2bf" stroke="#c9a97c"/><path d="M26 30V88" stroke="#5a4130" stroke-width="2.4"/><ellipse cx="26" cy="90" rx="11" ry="3.6" fill="#5a4130"/></svg>'+
 '<i class="lt"></i></div>';
const TBL='<div class="tb3" aria-hidden="true"></div>';
let avN=0;
const AVC=['#f3e6d0','#e2cba8','#c99a6b','#9c7457','#bdb5ad','#fbf8f2','#f2c6a7','#8a817a','#e8c9a0','#d8b48c'];
const SPN=['貓','狗','熊','兔','貓熊','狐狸','倉鼠','綿羊'];
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hsh(t){let h=2166136261;for(const ch of String(t)){h^=ch.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0}
function mix(c,k){const n=parseInt(c.slice(1),16),f=x=>Math.max(0,Math.min(255,Math.round(k<0?x*(1+k):x+(255-x)*k)));return'rgb('+f(n>>16)+','+f(n>>8&255)+','+f(n&255)+')'}
function ava(seed,sp){
 const R=rng(seed),pk=a=>a[Math.floor(R()*a.length)],id='bav'+(++avN);
 let c=pk(AVC);if(sp==1||sp==2)c=pk(['#c99a6b','#9c7457','#e2cba8','#d8b48c']);if(sp==4)c='#fbf8f2';if(sp==5)c=pk(['#e9925a','#d9824c']);if(sp==6)c=pk(['#f2c6a7','#e8c9a0','#c99a6b']);if(sp==7)c=pk(['#f2c6a7','#e8d7c2']);
 const dk=mix(c,-.28),lt=mix(c,.45),ol='rgba(70,45,25,.45)',ink='#3b2a20',acc=pk(['#e6261f','#ffb400','#3b82c4','#2f9562','#e57aa0','#7a5cc4']),eye=Math.floor(R()*3),ac=Math.floor(R()*4);
 const blk='#2f2a28',ear=sp==4?blk:c;let o='<svg class="av" viewBox="0 0 60 64" aria-hidden="true"><defs><radialGradient id="'+id+'" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="'+lt+'"/><stop offset=".6" stop-color="'+c+'"/><stop offset="1" stop-color="'+dk+'"/></radialGradient></defs>';
 const F='url(#'+id+')',st=' stroke="'+ol+'" stroke-width=".7"';
 o+='<ellipse cx="30" cy="60.5" rx="17" ry="3.2" fill="rgba(0,0,0,.28)"/>';
 // 耳朵（頭後面）
 if(sp==0||sp==5)o+='<path d="M15 20 16 4 27 12ZM45 20 44 4 33 12Z" fill="'+F+'"'+st+'/><path d="M17.5 15.5 18 8 23.5 12ZM42.5 15.5 42 8 36.5 12Z" fill="'+(sp==5?'#fff3e6':'#f7b6c2')+'"/>';
 if(sp==2||sp==4)o+='<circle cx="17" cy="13" r="6" fill="'+(sp==4?blk:F)+'"'+st+'/><circle cx="43" cy="13" r="6" fill="'+(sp==4?blk:F)+'"'+st+'/>'+(sp==2?'<circle cx="17" cy="13" r="3" fill="'+lt+'"/><circle cx="43" cy="13" r="3" fill="'+lt+'"/>':'');
 if(sp==3)o+='<ellipse cx="22" cy="7" rx="4.6" ry="11" fill="'+F+'"'+st+' transform="rotate(-10 22 12)"/><ellipse cx="38" cy="7" rx="4.6" ry="11" fill="'+F+'"'+st+' transform="rotate(10 38 12)"/><ellipse cx="22" cy="7" rx="2.2" ry="8" fill="#f7b6c2" transform="rotate(-10 22 12)"/><ellipse cx="38" cy="7" rx="2.2" ry="8" fill="#f7b6c2" transform="rotate(10 38 12)"/>';
 if(sp==6)o+='<circle cx="18" cy="14" r="4" fill="'+F+'"'+st+'/><circle cx="42" cy="14" r="4" fill="'+F+'"'+st+'/><circle cx="18" cy="14" r="2" fill="#f7b6c2"/><circle cx="42" cy="14" r="2" fill="#f7b6c2"/>';
 // 身體、腳
 o+='<ellipse cx="22.5" cy="57.5" rx="5.4" ry="3.6" fill="'+(sp==4?blk:F)+'"'+st+'/><ellipse cx="37.5" cy="57.5" rx="5.4" ry="3.6" fill="'+(sp==4?blk:F)+'"'+st+'/>';
 o+='<ellipse cx="30" cy="47" rx="15.5" ry="12.5" fill="'+F+'"'+st+'/>'+(sp==6||sp==5?'<ellipse cx="30" cy="49" rx="9" ry="8" fill="#fff6ea" opacity=".9"/>':'');
 if(sp==7)o+='<g fill="#fbf6ec"'+st+'><circle cx="17" cy="44" r="6"/><circle cx="43" cy="44" r="6"/><circle cx="22" cy="52" r="6"/><circle cx="38" cy="52" r="6"/><circle cx="30" cy="54" r="6"/><circle cx="30" cy="42" r="8"/></g>';
 if(ac==1)o+='<path d="M15.5 37.5Q30 44 44.5 37.5L44 41.5Q30 48 16 41.5Z" fill="'+acc+'"/><path d="M38 40 41 49 36 48Z" fill="'+acc+'"/>';
 // 頭
 if(sp==7)o+='<g fill="#fbf6ec"'+st+'><circle cx="16" cy="20" r="6.5"/><circle cx="44" cy="20" r="6.5"/><circle cx="21" cy="11" r="7"/><circle cx="39" cy="11" r="7"/><circle cx="30" cy="8" r="7.5"/></g>';
 o+='<circle cx="30" cy="25" r="16" fill="'+F+'"'+st+'/>';
 if(sp==7)o+='<g fill="#fbf6ec"><circle cx="22" cy="13" r="5.5"/><circle cx="30" cy="11" r="6"/><circle cx="38" cy="13" r="5.5"/></g><ellipse cx="13" cy="24" rx="5" ry="2.6" fill="'+dk+'" transform="rotate(-25 13 24)"/><ellipse cx="47" cy="24" rx="5" ry="2.6" fill="'+dk+'" transform="rotate(25 47 24)"/>';
 if(sp==1)o+='<ellipse cx="14.5" cy="25" rx="5" ry="10" fill="'+dk+'"'+st+' transform="rotate(14 14.5 25)"/><ellipse cx="45.5" cy="25" rx="5" ry="10" fill="'+dk+'"'+st+' transform="rotate(-14 45.5 25)"/>';
 if(sp==5)o+='<path d="M17 28Q22 38 30 37Q38 38 43 28Q38 33 30 32Q22 33 17 28Z" fill="#fff6ea"/>';
 if(sp==6)o+='<ellipse cx="20" cy="31" rx="5.5" ry="4.4" fill="#fff6ea"/><ellipse cx="40" cy="31" rx="5.5" ry="4.4" fill="#fff6ea"/>';
 if(sp==4)o+='<ellipse cx="23.5" cy="26" rx="4" ry="5" fill="'+blk+'" transform="rotate(25 23.5 26)"/><ellipse cx="36.5" cy="26" rx="4" ry="5" fill="'+blk+'" transform="rotate(-25 36.5 26)"/>';
 if(sp==1||sp==2)o+='<ellipse cx="30" cy="31" rx="6" ry="4.4" fill="'+lt+'"/>';
 // 臉
 const ec=sp==4?'#fff':ink;
 o+=eye==0?'<circle cx="24" cy="26.5" r="1.8" fill="'+ec+'"/><circle cx="36" cy="26.5" r="1.8" fill="'+ec+'"/>'+(sp==4?'':'<circle cx="24.6" cy="25.9" r=".6" fill="#fff"/><circle cx="36.6" cy="25.9" r=".6" fill="#fff"/>')
  :'<path d="'+(eye==1?'M22 26.4q2 2 4 0M34 26.4q2 2 4 0':'M22 27.4q2-2.2 4 0M34 27.4q2-2.2 4 0')+'" stroke="'+ec+'" stroke-width="1.2" fill="none" stroke-linecap="round"/>';
 o+='<circle cx="20.5" cy="31" r="2.6" fill="#f08a9c" opacity=".45"/><circle cx="39.5" cy="31" r="2.6" fill="#f08a9c" opacity=".45"/>';
 o+='<ellipse cx="30" cy="29.4" rx="'+(sp==1||sp==2||sp==5?1.7:1.1)+'" ry="'+(sp==1||sp==2||sp==5?1.2:.8)+'" fill="'+(sp==0||sp==3||sp==6||sp==7?'#e98a9a':ink)+'"/><path d="M28.4 31.2q1.6 1.4 3.2 0" stroke="'+ink+'" stroke-width=".8" fill="none" stroke-linecap="round"/>';
 if(ac==2)o+='<path d="M14.5 19Q16 7 30 7Q44 7 45.5 19Q30 14 14.5 19Z" fill="'+acc+'"/><path d="M14.5 19Q30 14 45.5 19" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/><circle cx="30" cy="6" r="3" fill="#fff"/>';
 if(ac==3)o+='<path d="M38 12 44 9 43.5 15ZM38 12 33 8 33.5 14Z" fill="'+acc+'"/><circle cx="38" cy="12" r="1.6" fill="'+acc+'"/>';
 // 手上拿牌
 o+='<g transform="translate(30 42)"><rect x="-3.4" y="-7" width="6.8" height="9.6" rx="1" fill="#e6261f" stroke="#fff" stroke-width=".8" transform="rotate(-22)"/><rect x="-3.4" y="-7.6" width="6.8" height="9.6" rx="1" fill="#e6261f" stroke="#fff" stroke-width=".8"/><rect x="-3.4" y="-7" width="6.8" height="9.6" rx="1" fill="#e6261f" stroke="#fff" stroke-width=".8" transform="rotate(22)"/></g>';
 o+='<circle cx="24.5" cy="44" r="3.4" fill="'+(sp==4?blk:F)+'"'+st+'/><circle cx="35.5" cy="44" r="3.4" fill="'+(sp==4?blk:F)+'"'+st+'/>';
 return o+'</svg>'}
let soloSeed=null;
// ---------- 3D 牌桌（醜萌怪）：有 WebGL2 才用，第一次進牌桌才載入；載不到就用平面版 ----------
const BV3='bigtwo3d.js?v=26';let G3=null,g3st=0,g3key='';
// 12/30 起正式版是照 Melvin 六視圖建的 3D 萌怪（bigtwo3d.js 的 vh 模式，四家平均圍圓桌）。
// 舊版 3D（makeMel 手捏的那版）留著可以切回：網址加 ?old3d=1 或遊戲選單按「改用舊版」，?old3d=0 或再按一次換回新版
// 12/30 Melvin：遊戲選單的「改用舊版」按鈕拿掉；之前切到舊版的手機也一律回新版，只剩網址加 ?old3d=1 能暫時看舊版
let T2D=true;try{localStorage.removeItem('jfw_old3d');localStorage.removeItem('jfw_t2d');T2D=!/[?&]old3d=1/.test(location.search)}catch(e){}
function setT2D(on){T2D=on;try{on?localStorage.removeItem('jfw_old3d'):localStorage.setItem('jfw_old3d','1')}catch(e){}if(G3&&G3.dispose)G3.dispose();G3=null;g3st=0;g3key='';$('bd3').innerHTML=''}
function want3(){if(g3st)return;try{if(!document.createElement('canvas').getContext('webgl2')){g3st=-1;return}}catch(e){g3st=-1;return}
 g3st=1;import('./'+BV3).then(m=>{G3=m.createTable($('bd3'),T2D?{vh:1}:{});g3st=2;g3key='';if(root.hidden)return;if(scr=='mj'&&window.JFW_MJ){root.style.setProperty('--bh',root.querySelector('.bh').offsetHeight+'px');G3.setMode('table');$('bd3').hidden=false;window.JFW_MJ.g3ready()}else if(scr=='pick'||scr=='lobby'||scr=='slot')parade();else if(game=='ss'&&SS)ssRender();else if(S&&S.status!='wait'&&mode)render()}).catch(()=>{g3st=-1;$('bd3').hidden=true;if(root.hidden)return;if(scr=='pick')picker();else if(scr=='mj'&&window.JFW_MJ)window.JFW_MJ.g3ready();else if(game=='ss'&&SS)ssRender();else if(S&&mode)render()})}
function roomOf(S){return (mode=='solo'&&soloSeed?soloSeed[0]>>>5:hsh((S.id||'')+'|room'))%3} // 每桌隨機一間房間（遊戲間／車庫／夜市），同一桌大家一樣
function seatMon(S){ // 每個座位一隻怪：種子同 seatAva，同一桌種類不重複，大家手機看到的一樣
 const used=new Set();return [0,1,2,3].map(i=>{const s=S.seats[i];if(!s)return null;
  const sd=mode=='solo'&&soloSeed?soloSeed[i]:hsh((S.id||'')+'|'+i+'|'+(s.bot?'bot':s.n));let t=sd%11;while(used.has(t))t=(t+1)%11;used.add(t);return {seed:sd,type:t}})}
function place3(){if(g3st!=2||!S||S.status=='wait')return;root.style.setProperty('--bh',root.querySelector('.bh').offsetHeight+'px');
 const W=root.clientWidth;for(let k=1;k<4;k++){const el=root.querySelector('.op.o'+k);if(!el)continue;const p=G3.screen(k,'head');
  el.style.left=Math.max(52,Math.min(W-52,p.x))+'px';el.style.top=Math.max(4,p.y-el.offsetHeight+6)+'px'}
 const c=root.querySelector('.ctr');if(c){const p=G3.screen(0,'center');c.style.top=p.y+'px'}}
addEventListener('resize',()=>{if(!root.hidden&&g3st==2&&S&&S.status!='wait')requestAnimationFrame(place3)});
function seatAva(S){ // 回傳四個座位的角色 SVG；同一桌盡量不同種
 const used=new Set();return [0,1,2,3].map(i=>{const s=S.seats[i];if(!s)return'';
  const sd=mode=='solo'&&soloSeed?soloSeed[i]:hsh((S.id||'')+'|'+i+'|'+(s.bot?'bot':s.n));let sp=sd%8;while(used.has(sp))sp=(sp+1)%8;used.add(sp);return ava(sd,sp)})}

// ---------- 狀態 ----------
let stF=0,mode=null,S=null,sel=new Set(),poll=null,busy=0,lastVer=0,lastChange=0,botT=null,offT=null,errMsg='';
function g(){return F.grp?F.grp():null}
async function rpc(fn,a){const G=g();if(!G)throw new Error('network');return F.frpc(fn,Object.assign({p_group_id:G.id,p_member_token:G.token},a))}
function say(t,w){errMsg=t||'';const m=$('bdMsg');if(m){m.textContent=errMsg;m.classList.toggle('w',!!w)}}
function errText(e){const k=String(e&&e.message||e||'');for(const x in ERR)if(k.indexOf(x)>=0)return ERR[x];return navigator.onLine===false?ERR.network:'出了點問題，再試一次'}

// ---------- 左上角：目前航程 ----------
let flT=null;
function flight(){const el=$('bdF');const st=F.stat&&F.stat();if(!st){el.hidden=true;return}el.hidden=false;
 const f=n=>Math.round(n).toLocaleString('en-US'),hm=m=>m>=60?Math.floor(m/60)+' 小時 '+(m%60)+' 分':m+' 分';
 el.innerHTML='<i>✈ '+esc(st.o)+' → '+esc(st.d)+(st.on?' '+Math.round(st.pct*100)+'%':'')+'</i>'+
  (st.on?'<u><s style="width:'+Math.round(st.pct*100)+'%"></s></u><em>剩 '+f(st.rem)+' km'+(st.eta!=null?' · 約 '+hm(st.eta):'')+'</em>':'<em>還沒起飛 · 全程 '+f(st.tot)+' km</em>')}

// ---------- 畫面 ----------
function show(){root.hidden=false;document.documentElement.style.overflow='hidden';flight();clearInterval(flT);flT=setInterval(flight,2000)}
function hide(){if(window.JFW_SLOT)window.JFW_SLOT.stop();if(window.JFW_SHOOT)window.JFW_SHOOT.stop();if(window.JFW_MJ)window.JFW_MJ.stop();root.hidden=true;$('bd3').hidden=true;if(typeof ssStop=='function')ssStop();clearInterval(flT);document.documentElement.style.overflow='';stopPoll();clearTimeout(offT);clearTimeout(botT)}
let scr='';
function parade(){ // 大廳背景：隨機一間醜萌怪的亂亂房間（有 3D 才有，沒有就是平面房間）
 if(g3st==2){root.style.setProperty('--bh',root.querySelector('.bh').offsetHeight+'px');G3.setMode('parade');$('bd3').hidden=false;const r=root.querySelector('#bdB>.rm');if(r)r.remove()}else{$('bd3').hidden=true;if(!g3st)want3()}}
const BKA='<rect width="22" height="31" rx="3" fill="#7a4fb0"/><g fill="#9b74d6"><circle cx="4" cy="4" r="1.1"/><circle cx="11" cy="4" r="1.1"/><circle cx="18" cy="4" r="1.1"/><circle cx="4" cy="27" r="1.1"/><circle cx="11" cy="27" r="1.1"/><circle cx="18" cy="27" r="1.1"/><circle cx="4" cy="15.5" r="1.1"/><circle cx="18" cy="15.5" r="1.1"/></g><circle cx="11" cy="15.5" r="6.6" fill="#9be36a"/><circle cx="11" cy="13.8" r="3.1" fill="#fff"/><circle cx="11.7" cy="14.4" r="1.4" fill="#1b1b1b"/><rect x="7.6" y="18" width="6.8" height="2.1" rx=".6" fill="#3a1a10"/><rect x="8.6" y="18" width="1.3" height="1" fill="#fff"/><rect x="12.1" y="18" width="1.3" height="1" fill="#fff"/><rect x=".6" y=".6" width="20.8" height="29.8" rx="2.6" fill="none" stroke="#fff" stroke-width="1.2"/>';
// 遊戲選單圖示的牌全部用醜萌怪牌背（跟遊戲裡的牌背同一款；Melvin 12/30）
const bkIc=(x,y,w,h,t)=>'<g transform="'+t+'"><svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="0 0 22 31" preserveAspectRatio="none">'+BKA+'</svg></g>';
function picker(){CSND.btn(0);CSND.k='';if(window.JFW_SLOT)window.JFW_SLOT.stop();if(window.JFW_SHOOT)window.JFW_SHOOT.stop();if(window.JFW_MJ)window.JFW_MJ.stop();
 mode=null;S=null;game=null;ssMode=null;SS=null;scr='pick';show();if(!g3st)want3();$('bdT').textContent='遊戲';$('bdM').textContent='';
 $('bdB').innerHTML=(g3st==-1?ROOM:'')+'<div class="pick"><div class="gms"><button type="button" class="gt" id="bdPick"><svg viewBox="0 0 40 40" width="54" height="54" aria-hidden="true">'+bkIc(4,6,20,28,'rotate(-12 14 20)')+bkIc(15,6,20,28,'')+'<rect x="16.6" y="7.6" width="11" height="7.4" rx="2" fill="#fff"/><text x="22.1" y="13.4" font-size="6.2" font-weight="800" text-anchor="middle" fill="#d0021b">2♥</text></svg><b>大老二</b></button><button type="button" class="gt" id="bdPick2"><svg viewBox="0 0 40 40" width="54" height="54" aria-hidden="true">'+bkIc(3,9,14,21,'rotate(-16 10 20)')+bkIc(23,9,14,21,'rotate(16 30 20)')+bkIc(13,7,14,21,'')+'<rect x="14.2" y="8.2" width="8" height="6.2" rx="1.6" fill="#fff"/><text x="18.2" y="13" font-size="5.4" font-weight="800" text-anchor="middle" fill="#1b1b1b">13</text></svg><b>十三支</b></button><button type="button" class="gt" id="bdPick3"><svg viewBox="0 0 40 40" width="54" height="54" aria-hidden="true"><rect x="5" y="6" width="27" height="30" rx="6" fill="#7a4fb0" stroke="#fff" stroke-width="1.6"/><rect x="8" y="14" width="21" height="11" rx="2.5" fill="#2a1640"/>'+[0,1,2].map(i=>'<rect x="'+(9.4+i*6.6)+'" y="15.4" width="5.6" height="8.2" rx="1.2" fill="#fffaf0"/><circle cx="'+(12.2+i*6.6)+'" cy="19.5" r="2.2" fill="#9be36a"/><circle cx="'+(12.2+i*6.6)+'" cy="19.1" r="1" fill="#fff"/><circle cx="'+(12.4+i*6.6)+'" cy="19.3" r=".45" fill="#1b1b1b"/>').join('')+'<rect x="34" y="13" width="2.4" height="15" rx="1.2" fill="#c9d1db"/><circle cx="35.2" cy="11" r="3" fill="#e6261f"/><circle cx="18.5" cy="10" r="2.4" fill="#9be36a"/></svg><b>拉霸</b></button><button type="button" class="gt" id="bdPick4"><svg viewBox="0 0 40 40" width="54" height="54" aria-hidden="true"><g transform="rotate(-10 12 22)"><rect x="4" y="9" width="15" height="21" rx="2.6" fill="#fbf6e9" stroke="#c9bfa6"/><rect x="4" y="27" width="15" height="4" rx="1.6" fill="#1f7a5a"/><text x="11.5" y="24" font-size="11" font-weight="800" text-anchor="middle" fill="#c8281e">中</text></g><g transform="rotate(8 28 22)"><rect x="20" y="8" width="15" height="21" rx="2.6" fill="#fbf6e9" stroke="#c9bfa6"/><rect x="20" y="26" width="15" height="4" rx="1.6" fill="#1f7a5a"/><text x="27.5" y="23" font-size="11" font-weight="800" text-anchor="middle" fill="#1a8a4a">發</text></g></svg><b>麻將</b></button><button type="button" class="gt" id="bdPick5"><svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true"><ellipse cx="14" cy="9" rx="3.4" ry="4.4" fill="#ffc61a" stroke="#b8860b" stroke-width="1"/><ellipse cx="50" cy="9" rx="3.4" ry="4.4" fill="#ffc61a" stroke="#b8860b" stroke-width="1"/><g transform="translate(6 6) scale(.82)" stroke="#2a1d16" stroke-width="1.2" stroke-linejoin="round"><path d="M3 37 32 27 61 37 61 42 32 36 3 42Z" fill="#e6261f"/><path d="M19 58 32 52 45 58 45 61.5 32 57.5 19 61.5Z" fill="#e6261f"/><path d="M32 6C38 6 39.5 14 39.5 30 39.5 46 37 58 32 60 27 58 24.5 46 24.5 30 24.5 14 26 6 32 6Z" fill="#ff4a3d"/><path d="M29 41Q24 46 26 52Q28 47 32 45Q30 50 33 54Q34 47 35 42Z" fill="#ffb400" stroke-width=".9"/><path d="M25.6 21 24 13.4 30 17.4ZM38.4 21 40 13.4 34 17.4Z" fill="#fff"/><path d="M38.6 19.6 39.4 15.2 35.6 17.8Z" fill="#f08300" stroke="none"/><circle cx="32" cy="25" r="8.4" fill="#fff"/><path d="M36.4 18.6Q40.4 21 40.2 25.6Q37.6 23 35.4 22.6Z" fill="#f08300" stroke="none"/><path d="M23.8 22.4Q32 18.6 40.2 22.4" fill="none" stroke="#0a5cff" stroke-width="2"/><circle cx="28.6" cy="20.8" r="2.2" fill="#bfe3ff" stroke="#0a5cff" stroke-width="1"/><circle cx="35.4" cy="20.8" r="2.2" fill="#bfe3ff" stroke="#0a5cff" stroke-width="1"/><path d="M22 4H42" stroke="#3a3a3a" stroke-width="2.4" stroke-linecap="round"/></g></svg><b>機長出擊</b></button></div>'+
  '<p class="pmore">更多遊戲之後再加。</p></div><p class="pcr">醜萌怪、招財貓機長等角色 © JP Walking（melvinpy），未經同意請勿使用</p>';
 $('bdPick').onclick=()=>pickMode('b2');$('bdPick2').onclick=ssPick;$('bdPick3').onclick=slotOpen;$('bdPick4').onclick=mjOpen;$('bdPick5').onclick=shootOpen;parade();
}
// ---------- 拉霸（slot.js，第一次按才載入；單人、分數只存手機、跟大老二十三支分開） ----------
const SLV='slot.js?v=7';
function slotOpen(){CSND.btn(0);const go=()=>{game='slot';mode=null;S=null;ssMode=null;SS=null;scr='slot';show();$('bdT').textContent='拉霸';$('bdM').textContent='自己玩';
  window.JFW_SLOT.open($('bdB'),{PIL:F.PIL||'',bg:()=>g3st==-1?ROOM:'',parade:()=>{if(!g3st)want3();parade()},back:()=>picker()})};
 if(window.JFW_SLOT)return go();const s=document.createElement('script');s.src=SLV;s.onload=go;
 s.onerror=()=>{$('bdB').insertAdjacentHTML('beforeend','<div class="pm" id="bdPm"><div class="pmb"><p>拉霸沒有載入成功，請連上網路再試一次。</p><button type="button" class="sec" onclick="this.closest(\'.pm\').remove()">好</button></div></div>')};document.body.appendChild(s)}
// ---------- 台灣麻將 16 張（mahjong.js，第一次按才載入；自己跟 3 個電腦打，分數只存手機、跟其他遊戲分開） ----------
const MJV='mahjong.js?v=4';
function mjOpen(){CSND.btn(0);const go=()=>{game='mj';mode=null;S=null;ssMode=null;SS=null;scr='mj';show();$('bdT').textContent='麻將';$('bdM').textContent='台灣 16 張 · 自己跟電腦打';
  if(!g3st)want3();if(g3st==2){root.style.setProperty('--bh',root.querySelector('.bh').offsetHeight+'px');G3.setMode('table');$('bd3').hidden=false;g3key=''}
  window.JFW_MJ.open($('bdB'),{g3:()=>g3st==2?G3:null,bg:()=>ROOM,back:()=>picker()})};
 if(window.JFW_MJ)return go();const s=document.createElement('script');s.src=MJV;s.onload=go;
 s.onerror=()=>{$('bdB').insertAdjacentHTML('beforeend','<div class="pm" id="bdPm"><div class="pmb"><p>麻將沒有載入成功，請連上網路再試一次。</p><button type="button" class="sec" onclick="this.closest(\'.pm\').remove()">好</button></div></div>')};document.body.appendChild(s)}
// ---------- 機長出擊（shoot.js，第一次按才載入；直向捲動的飛機射擊，單人，分數只存手機、跟其他遊戲分開） ----------
const SHV='shoot.js?v=7';
function shootOpen(){CSND.btn(0);const go=()=>window.JFW_SHOOT.open({back:()=>picker()});
 if(window.JFW_SHOOT)return go();const s=document.createElement('script');s.src=SHV;s.onload=go;
 s.onerror=()=>{$('bdB').insertAdjacentHTML('beforeend','<div class="pm" id="bdPm"><div class="pmb"><p>機長出擊沒有載入成功，請連上網路再試一次。</p><button type="button" class="sec" onclick="this.closest(\'.pm\').remove()">好</button></div></div>')};document.body.appendChild(s)}
function pickMode(kind){ // 點大老二或十三支：選團員對戰或自己跟電腦玩
 const ss=kind=='ss';
 const G=g(),on=navigator.onLine!==false,ok=G&&on,old=$('bdPm');if(old)old.remove();
 const d=document.createElement('div');d.className='pm';d.id='bdPm';
 d.innerHTML='<div class="pmb"><h3>'+(ss?'十三支':'大老二')+'</h3>'+
  '<button type="button" class="gm" id="bdOn"'+(ok?'':' disabled')+'><span><b>團員對戰</b><small>'+(ok?'同團的人按這個就坐進同一桌（4 人，空位由電腦補）':G?'現在沒網路，有網路才能跟團員玩':'加入群組後才能跟團員一起玩')+'</small></span></button>'+
  '<button type="button" class="gm" id="bdSolo"><span><b>自己跟電腦玩</b><small>不用網路，飛航模式也能玩</small></span></button>'+
  (ss?'<p>每人 13 張排成頭墩 3 張、中墩 5 張、尾墩 5 張（頭 ≤ 中 ≤ 尾），跟每家比三墩。進牌桌 1000 分，每墩 10 分；打槍 ×2、全壘打再 ×2。只是遊戲分數，沒有錢；按「離開」分數就歸零。</p>':'<p>分數：進牌桌每人 1000 分，每局每家扣 100，贏的人拿 300。只是遊戲分數，沒有錢；按「離開」分數就歸零，再進來重新從 1000 分開始。</p>')+
  '<button type="button" class="sec" id="bdPx">取消</button></div>';
 $('bdB').appendChild(d);
 d.onclick=e=>{if(e.target===d)d.remove()};$('bdPx').onclick=()=>d.remove();
 if(ok)$('bdOn').onclick=()=>ss?ssJoin():joinOnline();$('bdSolo').onclick=()=>ss?ssSolo():startSolo();
}
function lobby(){
 scr='lobby';$('bdT').textContent='大老二';$('bdM').textContent='同團牌桌';
 if(!g3st)want3();const hum=S.seats.filter(s=>s&&s.m).length,AV=g3st==-1?seatAva(S):['','','',''];
 $('bdB').innerHTML=(g3st==-1?ROOM:'')+'<div class="lob"><h3>等人中（'+hum+'/4）</h3><div class="sts">'+S.seats.map((s,i)=>'<div class="st'+(s?'':' e')+'">'+(s?AV[i]+esc(s.n)+(i==S.me?'（你）':'')+'<br><small style="opacity:.8;font-weight:400">'+(s.p!=null?s.p:1000)+' 分</small>':'空位')+'</div>').join('')+'</div>'+
  '<p>同團的人在飛行中頁按「遊戲」→「大老二」就會坐進來。人到齊或不想等了就按開始，空位由電腦補上。每人 1000 分起，每局扣 100，贏的拿 300。</p>'+
  '<div class="row"><button type="button" class="pri" id="bdGo">開始</button></div><p class="bmsg" id="bdMsg"></p></div>';
 $('bdGo').onclick=startOnline;parade();
}
function table(){
 const me=S.me,mine=S.hand||[],myTurn=S.status=='play'&&S.turn==me;if(!g3st)want3();const on3=g3st==2,AV=on3?['','','','']:seatAva(S);scr='table';if(on3)G3.setMode('table');
 if(g3st==1){$('bd3').hidden=true;$('bdB').innerHTML='<div class="lob"><p>牌桌準備中…</p></div>';return}
 $('bd3').hidden=!on3;
 $('bdT').textContent='大老二';$('bdM').textContent=mode=='solo'?'跟電腦玩':'同團牌桌';
 const lastAct=i=>{const R=S.log.slice(-3);for(let k=R.length-1;k>=0;k--){if(R[k].s==i)return R[k]}return null};
 const op=(k,cls)=>{const i=(me+k)%4,L=lastAct(i),on=S.status=='play'&&S.turn==i;
  const act=!L||S.status!='play'?'':L.c.length?L.c.map(c=>card(c)).join(''):'<span class="ps">過</span>';
  return '<div class="op '+cls+(on3?' p3':'')+(on?' on':'')+'">'+AV[i]+'<div class="nm">'+esc(nm(S,i))+'</div><div class="pt">'+pts(S,i)+' 分</div><div class="bk"><span class="fan"><i></i><i></i><i></i></span><b>'+S.counts[i]+'</b></div><div class="act">'+act+'</div></div>'};
 let ctr='';
 if(S.last){const e=ev(S.last.c);ctr='<div class="cs">'+S.last.c.map(c=>card(c)).join('')+'</div><div class="who">'+esc(nm(S,S.last.s))+(S.last.s==me?'（你）':'')+' 出的'+(e?KN[e[0]]:'')+'</div>'}
 else if(S.status=='play')ctr='<div class="cs"></div><div class="who">'+(S.first?esc(nm(S,S.turn))+(S.turn==me?'（你）':'')+' 有梅花 3，先出':esc(nm(S,S.turn))+(S.turn==me?'（你）':'')+' 重新開始，出什麼都可以')+'</div>';
 $('bdB').innerHTML=(on3?'':ROOM+TBL)+op(1,'o1')+op(2,'o2')+op(3,'o3')+'<div class="ctr'+(on3?' p3':'')+'">'+ctr+'</div>'+
  '<div class="bme"><div class="myn'+(myTurn?' on':'')+'">'+AV[me]+'<b>'+(myTurn?'輪到你':esc(nm(S,me))+'（你）')+'</b> <span class="pt">'+pts(S,me)+' 分</span>'+(S.status=='play'&&!myTurn?' · 等 '+esc(nm(S,S.turn))+(S.turn!=null&&S.seats[S.turn]&&S.seats[S.turn].bot?'（電腦）':''):'')+'</div>'+
  '<div class="bmsg" id="bdMsg"></div><div class="hand" id="bdH"></div>'+
  '<div class="btns"><button type="button" class="sec" id="bdHint"'+(myTurn?'':' disabled')+'>提示</button><button type="button" class="sec" id="bdPass"'+(myTurn&&S.last?'':' disabled')+'>過</button><button type="button" class="pri" id="bdPlay"'+(myTurn?'':' disabled')+'>出牌</button></div></div>'+
  (S.status=='done'?winBox():'');
 if(on3){if(G3.setLayout)G3.setLayout('b2');if(G3.setLook)G3.setLook(-1);const M=seatMon(S),L=[0,1,2,3].map(k=>M[(me+k)%4]),key=JSON.stringify(L);if(key!==g3key){g3key=key;if(G3.setRoom)G3.setRoom(roomOf(S));G3.setChars(L)}
  G3.setActive(S.status=='play'&&S.turn!=null?(S.turn-me+4)%4:-1);place3()}
 sel=new Set([...sel].filter(c=>mine.indexOf(c)>=0));
 const H=$('bdH'),W=Math.min(root.clientWidth-16,520),n=mine.length,cw=46,step=n>1?Math.min(cw+4,(W-cw)/(n-1)):0,tot=n?cw+step*(n-1):0;
 H.style.width=tot+'px';H.innerHTML=mine.map((c,i)=>card(c,sel.has(c)?'sel':'').replace('class="bc','style="left:'+(i*step)+'px" class="bc')).join('');
 H.onclick=e=>{const b=e.target.closest('.bc');if(!b)return;const c=+b.dataset.c;sel.has(c)?sel.delete(c):sel.add(c);b.classList.toggle('sel');say('')};
 $('bdHint').onclick=()=>{const m=bestMove(mine,S,true);sel=new Set(m);table();say(m.length?'提示：'+KN[ev(m)[0]]:'沒有壓得過的牌，可以按「過」')};
 $('bdPass').onclick=()=>act([]);
 $('bdPlay').onclick=()=>{const c=[...sel].sort((a,b)=>a-b);if(!c.length){say('先點選要出的牌',1);return}act(c)};
 if(S.status=='done'){$('bdAgain').onclick=()=>mode=='solo'?startSolo(true):startOnline();$('bdLeave2').onclick=askLeave}
 if(errMsg)say(errMsg,1);
}
function winBox(){const w=S.winner,you=w==S.me;
 return '<div class="win"><div><svg viewBox="0 0 64 40" aria-hidden="true">'+(F.PIL||'')+'</svg><b>'+(you?'你贏了！':esc(nm(S,w))+' 贏了')+'</b><div class="pts">'+(you?'拿到 300 分，':'')+'你現在 '+pts(S,S.me)+' 分</div>'+
  '<div class="row"><button type="button" class="pri" id="bdAgain">再來一局</button><button type="button" class="sec" id="bdLeave2" style="color:#2b2118;background:#eee">離開</button></div></div></div>'}
// ---------- 大老二／十三支的打牌音效（Web Audio 自己合成，沒有音檔；Melvin 2027-01-01 要的）----------
const CSND={mute:(()=>{try{return localStorage.getItem('jfw_card_mute')==='1'}catch(e){return false}})(),ac:null,k:'',
 ctx(){if(this.mute)return null;try{if(!this.ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;this.ac=new A()}if(this.ac.state==='suspended')this.ac.resume()}catch(e){return null}return this.ac},
 nz(f,q,vol,at,d){const a=this.ctx();if(!a)return;const t=a.currentTime+(at||0),n=Math.floor(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/n,4);
  const s=a.createBufferSource(),bp=a.createBiquadFilter(),g=a.createGain();s.buffer=b;bp.type='bandpass';bp.frequency.value=f;bp.Q.value=q;g.gain.value=vol;s.connect(bp).connect(g).connect(a.destination);s.start(t)},
 tone(f,d,vol,at){const a=this.ctx();if(!a)return;const t=a.currentTime+(at||0),o=a.createOscillator(),g=a.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.02)},
 play(n){for(let i=0;i<Math.min(n||1,5);i++)this.nz(1500,1.2,.55,i*.035,.09)},             // 出牌：牌甩到桌上
 pass(){this.nz(700,2,.35,0,.05);this.nz(700,2,.3,.12,.05)},                                  // 過：敲兩下桌子
 deal(){for(let i=0;i<14;i++)this.nz(2400+Math.random()*600,1.5,.22,i*.045,.03)},              // 洗牌發牌
 place(){this.nz(1900,1.4,.3,0,.05)},                                                          // 十三支擺一張牌
 win(){[523,659,784,1047].forEach((f,i)=>this.tone(f,.18,.08,i*.1))},
 lose(){[392,330,262].forEach((f,i)=>this.tone(f,.2,.06,i*.14))},
 // 大老二：比對上一次畫面，有人出牌、過、結束就出聲
 b2(S){if(!S||S.status=='wait')return;const k=S.id+'|'+(S.status||'')+'|'+JSON.stringify(S.last||null)+'|'+(S.passes||0)+'|'+(S.turn);if(k===this.k)return;const o=this.k;this.k=k;if(!o||o.split('|')[0]!==String(S.id)){this.deal();return}
  const op=o.split('|');if(op[1]=='done'&&S.status!='done'){this.deal();return}if(S.status=='done'&&op[1]!='done'){S.winner==S.me?this.win():this.lose();return}
  const lst=JSON.stringify(S.last||null);if(lst!==op[2]&&S.last&&S.last.c&&S.last.c.length)this.play(S.last.c.length);else if((S.passes||0)>+op[3])this.pass()},
 ss(SS){if(!SS)return;const k=(SS.id||'solo')+'|'+SS.status+'|'+(SS.hand||[]).join(',');if(k===this.k)return;const o=this.k.split('|');this.k=k;
  if(SS.status=='arrange'&&(o[1]!='arrange'||o[2]!==(SS.hand||[]).join(',')))this.deal();else if(SS.status=='done'&&o[1]=='arrange')this.play(3)},
 btn(on){const b=$('b2S');if(!b)return;b.hidden=!on;b.textContent=this.mute?'聲音：關':'聲音：開'}};
function render(){if(!S)return;if(S.status=='wait'){CSND.btn(0);lobby()}else{CSND.btn(1);CSND.b2(S);table()}}

// ---------- 自己跟電腦玩 ----------
function deal(){const d=[...Array(52).keys()];for(let i=51;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]]}
 return [0,1,2,3].map(i=>d.slice(i*13,i*13+13).sort((a,b)=>a-b))}
function startSolo(keep){keep=keep===true&&mode=='solo';mode='solo';game='b2';stopPoll();clearTimeout(offT);const hs=deal(),me=0;show();sel.clear();errMsg='';
 const P=keep&&S&&S.seats?S.seats.map(x=>x.p):[1000,1000,1000,1000];if(!keep||!soloSeed)soloSeed=[0,1,2,3].map(()=>Math.floor(Math.random()*4294967296));
 S={status:'play',me,seats:[{n:(g()&&g().nick)||'我'},{bot:true,n:'電腦1'},{bot:true,n:'電腦2'},{bot:true,n:'電腦3'}].map((x,i)=>(x.p=P[i]-100,x)),H:hs,hand:hs[me],
  counts:hs.map(h=>h.length),turn:hs.findIndex(h=>h.indexOf(0)>=0),last:null,passes:0,first:true,winner:null,log:[]};
 render();soloBot()}
function soloApply(seat,c){
 const e=check(c,S);if(e)return e;
 if(!c.length){S.passes++;S.log.push({s:seat,c:[]});if(S.passes>=3){S.last=null;S.passes=0}S.turn=(seat+1)%4}
 else{S.H[seat]=S.H[seat].filter(x=>c.indexOf(x)<0);S.last={s:seat,c:c.slice()};S.passes=0;S.first=false;S.log.push({s:seat,c:c.slice()});
  if(!S.H[seat].length){S.status='done';S.winner=seat;S.turn=null;S.seats[seat].p+=300}else S.turn=(seat+1)%4}
 S.log=S.log.slice(-8);S.counts=S.H.map(h=>h.length);S.hand=S.H[S.me];return ''}
function soloBot(){clearTimeout(offT);if(mode!='solo'||S.status!='play'||S.turn==S.me)return;
 offT=setTimeout(()=>{if(mode!='solo'||S.status!='play')return;const s=S.turn;soloApply(s,bestMove(S.H[s],S));render();soloBot()},900)}

// ---------- 同團牌桌 ----------
async function joinOnline(){mode='online';game='b2';show();$('bdB').innerHTML='<div class="lob"><p>找牌桌中…</p></div>';
 try{const v=await rpc('jfw_bd_join',{});S=null;got(v);startPoll()}catch(e){$('bdB').innerHTML='<div class="lob"><p>'+esc(errText(e))+'</p><div class="row"><button type="button" class="sec" id="bdSolo2">改成自己跟電腦玩</button></div></div>';$('bdSolo2').onclick=startSolo}}
async function startOnline(){if(busy)return;busy=1;try{got(await rpc('jfw_bd_start',{p_table:S.id}))}catch(e){say(errText(e),1)}busy=0}
function got(v){if(!v)return;if(v.gone){S=null;stopPoll();say('');$('bdB').innerHTML='<div class="lob"><p>這一桌已經散了。</p><div class="row"><button type="button" class="pri" id="bdRe">再找一桌</button></div></div>';$('bdRe').onclick=joinOnline;return}
 if(v.same){ // 有人 45 秒沒動：伺服器才會給他的牌，要整份重抓一次才拿得到
  if(v.age>45&&S&&S.status=='play'&&S.turn!==S.me&&!(S.bots&&S.bots[String(S.turn)])&&!stF){stF=1;
   rpc('jfw_bd_state',{p_table:S.id,p_ver:null}).then(x=>{stF=0;if(x&&!x.same&&!x.gone&&S&&x.ver===S.ver){S=x;render();botDuty()}}).catch(()=>{stF=0})}
  return}
 const ch=!S||v.ver!==S.ver;S=v;if(ch){lastChange=Date.now();if(S.turn!==S.me||S.status!='play')sel.clear();errMsg=''}render();botDuty()}
async function tick(){if(mode!='online'||!S||root.hidden||document.hidden)return;try{got(await rpc('jfw_bd_state',{p_table:S.id,p_ver:S.ver}))}catch(e){}botDuty()}
function startPoll(){stopPoll();poll=setInterval(tick,1500)}
function stopPoll(){if(poll){clearInterval(poll);poll=null}}
function botDuty(){ // 輪到電腦（或有人 45 秒沒動）時，由座位最前面的真人代打；他不在就由別人等 6 秒後代打
 clearTimeout(botT);if(mode!='online'||!S||S.status!='play'||S.turn==S.me||!S.bots)return;
 const h=S.bots[String(S.turn)];if(!h)return;
 const humans=S.seats.map((s,i)=>s&&s.m&&i!==S.turn?i:-1).filter(i=>i>=0),lead=humans[0]==S.me;
 const wait=lead?900:Math.max(0,6000-(Date.now()-lastChange));if(!lead&&Date.now()-lastChange<6000){botT=setTimeout(botDuty,wait+50);return}
 const ver=S.ver,seat=S.turn;
 botT=setTimeout(async()=>{if(!S||S.ver!==ver||busy)return;busy=1;try{got(await F.frpc('jfw_bd_play',{p_group_id:g().id,p_member_token:g().token,p_table:S.id,p_seat:seat,p_cards:bestMove(h,S),p_ver:ver}))}catch(e){}busy=0},lead?900:50)}
async function act(c){
 const e=check(c,S);if(e){say(ERR[e],1);return}
 if(mode=='solo'){soloApply(S.me,c);sel.clear();errMsg='';render();soloBot();return}
 if(busy)return;busy=1;try{got(await rpc('jfw_bd_play',{p_table:S.id,p_seat:S.me,p_cards:c,p_ver:S.ver}));sel.clear();errMsg='';render()}catch(err){say(errText(err),1);tick()}busy=0}
async function leave(){
 if(mode=='solo'){hide();mode=null;S=null;return}
 if(S&&S.id){try{await rpc('jfw_bd_leave',{p_table:S.id})}catch(e){}}
 hide();mode=null;S=null}

function askLeave(){
 if(game=='ss'){if(!ssMode||!SS){hide();return}}else if(!mode||!S){hide();return}
 const q=game=='ss'?(ssMode=='solo'?'確定要離開嗎？分數不會留，下次從 1000 分重新開始。':'確定要離開牌桌嗎？'+(SS.status=='arrange'?'你的位子會由電腦接手。':'')+'再回來時分數從 1000 分重新算。'):mode=='solo'?'確定要離開嗎？這局和分數都不會留，下次從 1000 分重新開始。'
  :'確定要離開牌桌嗎？'+(S.status=='play'?'你的位子會由電腦接手。':'')+'再回來時分數從 1000 分重新算。';
 if(root.querySelector('.bask'))return;const box=document.createElement('div');box.className='win bask';box.style.zIndex='5';
 box.innerHTML='<div><b style="font-size:18px">要離開嗎？</b><p style="margin:0 0 14px;font-size:14px;line-height:1.5">'+esc(q.replace(/^確定要離開(牌桌)?嗎？/,''))+'</p>'+
  '<div class="row"><button type="button" class="sec" style="color:#2b2118;background:#eee" id="bdNo">繼續玩</button><button type="button" class="pri" id="bdYes">離開</button></div></div>';
 root.appendChild(box);$('bdNo').onclick=()=>box.remove();$('bdYes').onclick=()=>{box.remove();game=='ss'?ssLeave():leave()}}
$('b2X').onclick=askLeave;
$('b2S').onclick=()=>{CSND.mute=!CSND.mute;try{localStorage.setItem('jfw_card_mute',CSND.mute?'1':'')}catch(e){}CSND.btn(1);if(!CSND.mute)CSND.play(1)};
document.addEventListener('visibilitychange',()=>{if(document.hidden||root.hidden)return;if(game=='ss'&&ssMode=='online')ssTick();else if(mode=='online')tick()});
addEventListener('popstate',()=>{if(!root.hidden)hide()});


// ---------- 十三支（規則和電腦排牌在 shisan.js）----------
let game=null;const SSV='shisan.js?v=1';
let SS=null,ssMode=null,ssPoll=null,ssClk=null,ssBotT=null,ssBusy=0,ssRows=[[],[],[]],ssSel=new Set(),ssDl=0,ssSeed=null,ssRound='',ssLast=0,ssG3='',ssShowRes=false,ssResKey='';
const ssCss=document.createElement('style');
ssCss.textContent='#bdg .ssb{padding-top:4px}#bdg .ssr{display:flex;align-items:center;gap:6px;margin:3px auto;max-width:420px;min-height:62px;border-radius:10px;background:rgba(0,0,0,.22);padding:3px 6px}#bdg .ssr.tg{box-shadow:inset 0 0 0 2px #ffd24a}'+
 '#bdg .ssr .lb{width:52px;flex:none;font-size:12px;font-weight:700;line-height:1.25}#bdg .ssr .lb small{display:block;font-weight:400;opacity:.9;font-size:11px}#bdg .ssr .cs{display:flex;gap:3px;flex:1}'+
 '#bdg .ssr .bc,#bdg .ssx .bc{width:38px;height:54px;font-size:14px}#bdg .ssr .sl{width:38px;height:54px;border-radius:6px;border:1.5px dashed rgba(255,255,255,.35);flex:none}#bdg .ssr.bad .lb small{color:#ffd24a}'+
 '#bdg .ssw{position:absolute;z-index:4;left:0;right:0;bottom:0;top:0;overflow:auto;background:rgba(20,12,6,.5);padding:10px 10px calc(env(safe-area-inset-bottom,0px) + 12px)}#bdg .ssw h3{margin:4px 0 8px;font-size:18px;text-align:center}'+
 '#bdg .ssp{background:rgba(255,250,240,.96);color:#2b2118;border-radius:14px;padding:8px 10px;margin:0 auto 8px;max-width:460px}#bdg .ssp .hd{display:flex;align-items:center;gap:8px;font-weight:800}#bdg .ssp .hd .d{margin-left:auto;font-size:17px}#bdg .ssp .hd .d.p{color:#1a7f37}#bdg .ssp .hd .d.n{color:#c0392b}'+
 '#bdg .ssp .tg{font-size:12px;color:#7a4b00;margin:2px 0 4px}#bdg .ssx{display:flex;align-items:center;gap:6px;margin:2px 0}#bdg .ssx .bc{width:30px;height:43px;font-size:12px}#bdg .ssx .cs{display:flex;gap:2px}#bdg .ssx .lb{width:84px;font-size:12px;flex:none}'+
 '#bdg .ssp.ssme{box-shadow:0 0 0 3px #ffd24a}#bdg .ssp.cur{box-shadow:0 0 0 3px #7fd3ff}#bdg .ssp.ssme.cur{box-shadow:0 0 0 3px #ffd24a,0 0 0 6px #7fd3ff}#bdg .op .rd{font-size:12px;padding:1px 8px;border-radius:999px;background:rgba(0,0,0,.3)}#bdg .op .rd.ok{background:#1a7f37}'+
 '#bdg .sst{position:absolute;z-index:2;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;pointer-events:none;filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))}#bdg .sst .cs{display:flex}#bdg .sst .bc{width:18px;height:26px;font-size:9px;border-radius:3px;align-items:flex-start;justify-content:flex-start;padding:2px 0 0 2px;box-sizing:border-box}#bdg .sst .bc span{margin-top:1px}#bdg .sst .bc+.bc{margin-left:-7px}#bdg .sst .cs+.cs{margin-top:-4px}'+
 '#bdg .sst.f.s0{left:50%;top:62%}#bdg .sst.f.s1{left:72%;top:46%}#bdg .sst.f.s2{left:50%;top:28%}#bdg .sst.f.s3{left:28%;top:46%}#bdg .ssp .me2{display:flex;gap:8px;margin-top:8px}#bdg .ssp .me2 button{flex:1}';
document.head.appendChild(ssCss);
function needSS(cb){if(window.JFW_SSS)return cb();const s=document.createElement('script');s.src=SSV;s.onload=cb;
 s.onerror=()=>{$('bdB').insertAdjacentHTML('beforeend','<div class="pm" id="bdPm"><div class="pmb"><p>十三支沒有載入成功，請連上網路再試一次。</p><button type="button" class="sec" onclick="this.closest(\'.pm\').remove()">好</button></div></div>')};document.body.appendChild(s)}
const ssSort=a=>a.slice().sort((x,y)=>{const R=window.JFW_SSS;return R.SV(x)-R.SV(y)||(x&3)-(y&3)});
function ssMon(T){const used=new Set();return [0,1,2,3].map(i=>{const s=T.seats[i];if(!s)return null;
 const sd=ssMode=='solo'&&ssSeed?ssSeed[i]:hsh((T.id||'')+'|ss|'+i+'|'+(s.bot?'bot':s.n));let t=sd%11;while(used.has(t))t=(t+1)%11;used.add(t);return {seed:sd,type:t}})}
function ssAva(T){const used=new Set();return [0,1,2,3].map(i=>{const s=T.seats[i];if(!s)return'';
 const sd=ssMode=='solo'&&ssSeed?ssSeed[i]:hsh((T.id||'')+'|ss|'+i+'|'+(s.bot?'bot':s.n));let sp=sd%8;while(used.has(sp))sp=(sp+1)%8;used.add(sp);return ava(sd,sp)})}
const ssNm=i=>{const s=SS.seats[i];return s?(s.n||'玩家'):'空位'},ssPts=i=>{const s=SS.seats[i];return s&&s.p!=null?s.p:1000};
function ssPlace(){if(g3st!=2||!SS||SS.status=='wait')return;root.style.setProperty('--bh',root.querySelector('.bh').offsetHeight+'px');
 const W=root.clientWidth;for(let k=1;k<4;k++){const el=root.querySelector('.op.o'+k);if(!el)continue;const p=G3.screen(k,'head');
  el.style.left=Math.max(52,Math.min(W-52,p.x))+'px';el.style.top=Math.max(4,p.y-el.offsetHeight+6)+'px'}
 // 比牌：四家的三墩擺在各自座位前面的桌面上（Melvin 12/30）
 // 照綠色桌面大小縮放：四家全部放在桌面裡、彼此不重疊、不擋到自己的萌怪（Melvin 12/30：縮小沒關係）
 const els=[0,1,2,3].map(k=>root.querySelector('.sst.s'+k));if(!els.some(e=>e)||!G3.screen)return;
 const C=G3.screen(0,'fc'),E=[0,1,2,3].map(k=>G3.screen(k,'fe')),Rx=Math.abs(E[1].x-E[3].x)/2,Rt=C.y-E[2].y,Rb=E[0].y-C.y,hd=G3.screen(0,'head'),bm=root.querySelector('.bme');
 let yb=Math.min(E[0].y,hd.y+8);if(bm)yb=Math.min(yb,bm.offsetTop-4);
 const gw=Math.max(...els.map(e=>e?e.offsetWidth:0)),gh=Math.max(...els.map(e=>e?e.offsetHeight:0));
 const inE=(x,y)=>{const ry=y<C.y?Rt:Rb;return ((x-C.x)/Rx)**2+((y-C.y)/ry)**2<=.86};
 let best=null;
 for(let s=1;s>=.3&&!best;s-=.04)for(let f=.72;f>=.3&&!best;f-=.04){const w=gw*s,h=gh*s,P=E.map(e=>({x:C.x+(e.x-C.x)*f,y:C.y+(e.y-C.y)*f})),Rr=P.map(p=>[p.x-w/2,p.y-h/2,p.x+w/2,p.y+h/2]);
  if(!Rr.every(r=>inE(r[0],r[1])&&inE(r[2],r[1])&&inE(r[0],r[3])&&inE(r[2],r[3])))continue;if(Rr[0][3]>yb)continue;
  let ok=true;for(let i=0;i<4&&ok;i++)for(let j=i+1;j<4;j++){const a=Rr[i],c=Rr[j];if(a[0]<c[2]+3&&c[0]<a[2]+3&&a[1]<c[3]+3&&c[1]<a[3]+3){ok=false;break}}
  if(ok)best={s,P}}
 if(!best)best={s:.3,P:E.map(e=>({x:C.x+(e.x-C.x)*.5,y:C.y+(e.y-C.y)*.5}))};
 els.forEach((el,k)=>{if(!el)return;el.style.left=best.P[k].x+'px';el.style.top=best.P[k].y+'px';el.style.transform='translate(-50%,-50%) scale('+best.s.toFixed(2)+')'})}
addEventListener('resize',()=>{if(!root.hidden&&game=='ss'&&g3st==2&&SS&&SS.status!='wait')requestAnimationFrame(ssPlace)});
function ssPick(){needSS(()=>pickMode('ss'))}
function ssRender(){if(!SS)return;if(SS.status=='wait'){CSND.btn(0);return ssLobby()}CSND.btn(1);CSND.ss(SS);ssTable()}
function ssLobby(){
 scr='lobby';$('bdT').textContent='十三支';$('bdM').textContent='同團牌桌';if(!g3st)want3();
 const hum=SS.seats.filter(s=>s&&s.m).length,AV=g3st==-1?ssAva(SS):['','','',''];
 $('bdB').innerHTML=(g3st==-1?ROOM:'')+'<div class="lob"><h3>等人中（'+hum+'/4）</h3><div class="sts">'+SS.seats.map((s,i)=>'<div class="st'+(s?'':' e')+'">'+(s?AV[i]+esc(s.n)+(i==SS.me?'（你）':'')+'<br><small style="opacity:.8;font-weight:400">'+(s.p!=null?s.p:1000)+' 分</small>':'空位')+'</div>').join('')+'</div>'+
  '<p>同團的人在飛行中頁按「遊戲」→「十三支」就會坐進來。人到齊或不想等了就按開始，空位由電腦補上。每人 1000 分起，每墩 10 分。</p>'+
  '<div class="row"><button type="button" class="pri" id="bdGo">開始</button></div><p class="bmsg" id="bdMsg"></p></div>';
 $('bdGo').onclick=ssStartOnline;parade()}
function ssNewRound(){const k=(SS.hand||[]).join(',');if(k!==ssRound){ssRound=k;ssRows=[[],[],[]];ssSel.clear();errMsg=''}}
function ssPool(){const used=new Set(ssRows.flat());return ssSort((SS.hand||[]).filter(c=>!used.has(c)))}
const CAP=[3,5,5],RNM=['頭墩','中墩','尾墩'];
function ssAutoLast(){ // 兩墩排滿了，剩下的自動放進最後一墩
 const pool=ssPool(),open=[0,1,2].filter(r=>ssRows[r].length<CAP[r]);
 if(open.length==1&&pool.length==CAP[open[0]]-ssRows[open[0]].length)ssRows[open[0]]=ssRows[open[0]].concat(pool)}
function ssFull(){return ssRows.every((r,i)=>r.length==CAP[i])}
function ssTable(){
 const R=window.JFW_SSS,me=SS.me,on3=g3st==2;if(!g3st)want3();scr='table';
 if(g3st==1){$('bd3').hidden=true;$('bdB').innerHTML='<div class="lob"><p>牌桌準備中…</p></div>';return}
 $('bd3').hidden=!on3;if(on3){G3.setMode('table');if(G3.setLayout)G3.setLayout('ss');const M=ssMon(SS),L=[0,1,2,3].map(k=>M[(me+k)%4]),key=JSON.stringify(L)+'|'+SS.id;
  if(key!==ssG3){ssG3=key;if(G3.setRoom)G3.setRoom((ssMode=='solo'&&ssSeed?ssSeed[0]>>>5:hsh((SS.id||'')+'|ssroom'))%3);G3.setChars(L)}G3.setActive(-1)}
 $('bdT').textContent='十三支';$('bdM').textContent=ssMode=='solo'?'跟電腦玩':'同團牌桌';
 const AV=on3?['','','','']:ssAva(SS),rd=SS.ready||[];
 const op=(k)=>{const i=(me+k)%4;return '<div class="op o'+k+(on3?' p3':'')+'">'+AV[i]+'<div class="nm">'+esc(ssNm(i))+'</div><div class="pt">'+(SS.status=='done'&&!ssShowRes&&SS.result?ssPts(i)-SS.result.delta[i]:ssPts(i))+' 分</div>'+
  (SS.status=='arrange'?'<div class="rd'+(rd[i]?' ok':'')+'">'+(rd[i]?'排好了':'排牌中…')+'</div>':'')+'</div>'};
 let low='';
 const mineDone=SS.status=='arrange'&&SS.mine;
 if(SS.status=='arrange'&&!mineDone){ssNewRound();
  const full=ssFull(),fo=full&&R.foul(ssRows),row=r=>{const cs=ssSort(ssRows[r]),nm=ssRows[r].length==CAP[r]?R.name(ssRows[r]):'';
   return '<div class="ssr'+(fo?' bad':'')+'" data-r="'+r+'"><span class="lb">'+RNM[r]+'<small>'+(nm||CAP[r]+' 張')+'</small></span><div class="cs">'+cs.map(c=>card(c)).join('')+'<i class="sl"></i>'.repeat(CAP[r]-cs.length)+'</div></div>'};
  const pool=ssPool(),W=Math.min(root.clientWidth-16,520),n=pool.length,cw=46,step=n>1?Math.min(cw+4,(W-cw)/(n-1)):0,tot=n?cw+step*(n-1):0;
  low='<div class="bme ssb"><div class="myn"><b>把牌排成三墩</b> · <span id="ssClk"></span> · <span class="pt">'+ssPts(me)+' 分</span></div>'+
   '<div class="bmsg'+(fo?' w':'')+'" id="bdMsg">'+(fo?'這樣排會倒水（頭墩要 ≤ 中墩 ≤ 尾墩），每墩都算輸':n?'點選下面的牌，再點要放的那一墩；點墩裡的牌可以拿回來':'排好了就按確定')+'</div>'+
   row(0)+row(1)+row(2)+
   '<div class="hand" id="bdH" style="width:'+tot+'px;height:'+(n?84:0)+'px">'+pool.map((c,i)=>card(c,ssSel.has(c)?'sel':'').replace('class="bc','style="left:'+(i*step)+'px" class="bc')).join('')+'</div>'+
   '<div class="btns"><button type="button" class="sec" id="ssClr">清空</button><button type="button" class="pri" id="ssGo"'+(full?'':' disabled')+'>確定</button></div></div>';
 }else if(SS.status=='arrange'){
  const m=SS.mine;low='<div class="bme ssb"><div class="myn"><b>你排好了</b> · 等其他人 <span id="ssClk"></span></div>'+
   [['f',0],['m',1],['b',2]].map(([k,r])=>'<div class="ssr"><span class="lb">'+RNM[r]+'<small>'+R.name(m[k])+'</small></span><div class="cs">'+ssSort(m[k]).map(c=>card(c)).join('')+'</div></div>').join('')+'<div class="bmsg" id="bdMsg"></div></div>';
 }
 let lay='';
 if(SS.status=='done'){const rk=(SS.id||'solo')+'|'+JSON.stringify(SS.arr);if(rk!==ssResKey){ssResKey=rk;ssShowRes=false}
  lay=[0,1,2,3].map(k=>{const a=SS.arr[(me+k)%4];return a?'<div class="sst s'+k+(on3?'':' f')+'">'+['f','m','b'].map(x=>'<div class="cs">'+ssSort(a[x]).map(c=>card(c)).join('')+'</div>').join('')+'</div>':''}).join('');
  if(!ssShowRes)low='<div class="bme ssb"><div class="myn"><b>比牌</b> · 大家的牌都擺在桌上了</div><div class="btns"><button type="button" class="pri" id="ssRes">結果</button></div></div>'}
 $('bdB').innerHTML=(on3?'':ROOM+TBL)+op(1)+op(2)+op(3)+lay+low+(SS.status=='done'&&ssShowRes?ssResult():'');
 if(on3){ssPlace();ssAnim()}
 const H=$('bdH');if(H)H.onclick=e=>{const b=e.target.closest('.bc');if(!b)return;const c=+b.dataset.c;ssSel.has(c)?ssSel.delete(c):ssSel.add(c);b.classList.toggle('sel')};
 root.querySelectorAll('.ssr[data-r]').forEach(el=>el.onclick=e=>{const r=+el.dataset.r,b=e.target.closest('.bc');
  if(b){ssRows[r]=ssRows[r].filter(c=>c!=+b.dataset.c);ssTable();return}
  const pick=ssSort([...ssSel]);if(!pick.length){say('先點選下面要放進'+RNM[r]+'的牌',1);return}
  const room=CAP[r]-ssRows[r].length;if(pick.length>room){say(RNM[r]+'只能放 '+CAP[r]+' 張，還有 '+room+' 個空位',1);return}
  ssRows[r]=ssRows[r].concat(pick);ssSel.clear();errMsg='';ssAutoLast();ssTable()});
 if($('ssClr'))$('ssClr').onclick=()=>{ssRows=[[],[],[]];ssSel.clear();ssTable()};
 if($('ssGo'))$('ssGo').onclick=()=>{if(!ssFull())return;if(R.foul(ssRows)&&!$('ssAsk'))return ssAskFoul();ssSubmit(ssRows)};
 if($('ssRes'))$('ssRes').onclick=()=>{ssShowRes=true;ssTable()};
 if($('bdAgain')){$('bdAgain').onclick=()=>ssMode=='solo'?ssSolo(true):ssStartOnline();$('bdLeave2').onclick=askLeave}
 ssClock()}
function ssReady(){const rd=SS.ready||[];for(let k=1;k<4;k++){const el=root.querySelector('.op.o'+k+' .rd');if(!el)continue;const i=(SS.me+k)%4;el.classList.toggle('ok',!!rd[i]);el.textContent=rd[i]?'排好了':'排牌中…'}ssAnim()}
// 3D 萌怪動作（Melvin 12/30）：誰排好了就在位子上跳一下；比牌結果出來時，其他三隻輪流轉頭看正在比的那一家
let ssRdKey='',ssRdPrev=[],ssLookT=null;
function ssAnim(){if(g3st!=2||!G3||!G3.bump||!SS)return;const rd=SS.ready||[],key=(SS.id||'solo')+'|'+(SS.hand||[]).join();
 if(key!==ssRdKey){ssRdKey=key;ssRdPrev=[false,false,false,false]}
 for(let i=0;i<4;i++)if(rd[i]&&!ssRdPrev[i])G3.bump((i-SS.me+4)%4);ssRdPrev=rd.map(x=>!!x);
 if(SS.status=='done'){if(!ssLookT){let k=0;const step=()=>{if(!SS||SS.status!='done'||game!='ss'){ssLookOff();return}G3.setLook(k);
   root.querySelectorAll('.ssw .ssp').forEach((el,j)=>el.classList.toggle('cur',j==k));k=(k+1)%4};step();ssLookT=setInterval(step,1800)}}
 else ssLookOff()}
function ssLookOff(){clearInterval(ssLookT);ssLookT=null;if(G3&&G3.setLook)G3.setLook(-1)}
function ssAskFoul(){const box=document.createElement('div');box.className='win bask';box.id='ssAsk';box.style.zIndex='5';
 box.innerHTML='<div><b style="font-size:18px">會倒水喔</b><p style="margin:0 0 14px;font-size:14px;line-height:1.5">頭墩要 ≤ 中墩 ≤ 尾墩。倒水的話三墩都算輸，而且當作被每家打槍。</p><div class="row"><button type="button" class="sec" style="color:#2b2118;background:#eee" id="ssNo">重排</button><button type="button" class="pri" id="ssYes">照這樣交</button></div></div>';
 root.appendChild(box);$('ssNo').onclick=()=>box.remove();$('ssYes').onclick=()=>{box.remove();ssSubmit(ssRows)}}
function ssResult(){const R=window.JFW_SSS,res=SS.result,me=SS.me,A=SS.arr,order=[0,1,2,3].map(k=>(me+k)%4);
 const tag=i=>{const t=[];if(res.special[i])t.push('特殊牌型「'+res.special[i]+'」');if(res.foul[i])t.push('倒水');if(res.homerun[i])t.push('全壘打！');
  const sh=[0,1,2,3].filter(j=>res.shot[i][j]&&!res.homerun[i]).map(j=>ssNm(j));if(sh.length)t.push('打槍 '+sh.map(esc).join('、'));return t.join(' · ')};
 const rows=i=>[['f',0],['m',1],['b',2]].map(([k,r])=>'<div class="ssx"><span class="lb">'+RNM[r]+' '+R.name(A[i][k])+'</span><div class="cs">'+ssSort(A[i][k]).map(c=>card(c)).join('')+'</div></div>').join('');
 return '<div class="ssw"><h3>比牌結果</h3>'+order.map(i=>{const d=res.delta[i];return '<div class="ssp'+(i==me?' ssme':'')+'"><div class="hd">'+esc(ssNm(i))+(i==me?'（你）':'')+
  '<span class="d '+(d>0?'p':d<0?'n':'')+'">'+(d>0?'+':'')+d+'</span></div><div class="tg">'+[tag(i),'現在 '+ssPts(i)+' 分'].filter(x=>x).join(' · ')+'</div>'+rows(i)+(i==me?'<div class="me2"><button type="button" class="pri" id="bdAgain">再來一局</button><button type="button" class="sec" id="bdLeave2" style="color:#2b2118;background:#e8e1d6">離開</button></div>':'')+'</div>'}).join('')+'</div>'}
function ssClock(){clearInterval(ssClk);const el=()=>$('ssClk');if(!SS||SS.status!='arrange'||!el())return;
 const t=()=>{const s=Math.max(0,Math.ceil((ssDl-Date.now())/1000)),e=el();if(e)e.textContent='剩 '+s+' 秒';
  if(s<=0&&!SS.mine&&!ssBusy){clearInterval(ssClk);const R=window.JFW_SSS;ssSubmit(ssRand(SS.hand,ssRows))}};
 t();ssClk=setInterval(t,1000)}
// 時間到還沒排好：已經放進墩裡的牌不動，剩下的完全隨機放，倒水也照算（Melvin 12/30：超時隨機排，輸了自己承擔；不避倒水，那是玩家的技巧）
function ssRand(hand,rows){rows=rows||[[],[],[]];const used=new Set(rows.flat()),p=hand.filter(c=>!used.has(c));
 for(let i=p.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[p[i],p[j]]=[p[j],p[i]]}
 return rows.map((r,i)=>r.concat(p.splice(0,CAP[i]-r.length)))}
const ssObj=a=>({f:ssSort(a[0]),m:ssSort(a[1]),b:ssSort(a[2])});
async function ssSubmit(a){a=[a[0].slice(),a[1].slice(),a[2].slice()];
 if(ssMode=='solo'){SS.arr[SS.me]=ssObj(a);SS.mine=SS.arr[SS.me];SS.ready[SS.me]=true;ssSoloFinish();return}
 if(ssBusy)return;ssBusy=1;try{ssGot(await rpc('jfw_ss_set',{p_table:SS.id,p_seat:SS.me,p_front:a[0],p_mid:a[1],p_back:a[2]}))}catch(e){say(errText(e),1)}ssBusy=0}
// 自己跟電腦玩
function ssSolo(keep){keep=keep===true&&ssMode=='solo'&&SS;game='ss';ssMode='solo';ssStop();show();errMsg='';const R=window.JFW_SSS,hs=deal();
 const P=keep?SS.seats.map(x=>x.p):[1000,1000,1000,1000];if(!keep||!ssSeed)ssSeed=[0,1,2,3].map(()=>Math.floor(Math.random()*4294967296));
 SS={status:'arrange',me:0,seats:[{n:(g()&&g().nick)||'我'},{bot:true,n:'電腦1'},{bot:true,n:'電腦2'},{bot:true,n:'電腦3'}].map((x,i)=>(x.p=P[i],x)),
  hands:hs,hand:hs[0],arr:[null,null,null,null],ready:[false,false,false,false],mine:null,result:null};
 ssDl=Date.now()+120000;ssRender();
 [1,2,3].forEach((i,n)=>setTimeout(()=>{if(!SS||ssMode!='solo'||SS.hands!==hs)return;SS.arr[i]=ssObj(R.arrange(hs[i]));SS.ready[i]=true;if(!SS.mine)ssReady();else ssSoloFinish()},1500+n*1200+Math.random()*2500))}
function ssSoloFinish(){if(!SS.arr.every(x=>x)){ssTable();return}const R=window.JFW_SSS;
 const sc=R.score(SS.arr.map(a=>[a.f,a.m,a.b]),SS.hands);SS.result=sc;SS.status='done';SS.seats.forEach((s,i)=>s.p+=sc.delta[i]);clearInterval(ssClk);ssTable()}
// 同團牌桌
async function ssJoin(){game='ss';ssMode='online';show();$('bdB').innerHTML='<div class="lob"><p>找牌桌中…</p></div>';
 try{const v=await rpc('jfw_ss_join',{});SS=null;ssGot(v);ssStartPoll()}catch(e){$('bdB').innerHTML='<div class="lob"><p>'+esc(errText(e))+'</p><div class="row"><button type="button" class="sec" id="bdSolo2">改成自己跟電腦玩</button></div></div>';$('bdSolo2').onclick=()=>ssSolo()}}
async function ssStartOnline(){if(ssBusy)return;ssBusy=1;try{ssGot(await rpc('jfw_ss_start',{p_table:SS.id}))}catch(e){say(errText(e),1)}ssBusy=0}
function ssGot(v){if(!v)return;if(v.gone){SS=null;ssStop();$('bdB').innerHTML='<div class="lob"><p>這一桌已經散了。</p><div class="row"><button type="button" class="pri" id="bdRe">再找一桌</button></div></div>';$('bdRe').onclick=ssJoin;return}
 if(v.same)return;const ch=!SS||v.ver!==SS.ver,P=SS;SS=v;if(SS.left!=null)ssDl=Date.now()+SS.left*1000;if(ch){ssLast=Date.now()}
 const light=P&&P.status=='arrange'&&v.status=='arrange'&&!P.mine&&!v.mine&&(P.hand||[]).join()==(v.hand||[]).join()&&root.querySelector('.ssr[data-r]');
 if(light)ssReady();else if(!$('ssAsk'))ssRender();ssBotDuty()}
async function ssTick(){if(ssMode!='online'||!SS||root.hidden||document.hidden)return;try{ssGot(await rpc('jfw_ss_state',{p_table:SS.id,p_ver:SS.ver}))}catch(e){}}
function ssStartPoll(){clearInterval(ssPoll);ssPoll=setInterval(ssTick,1500)}
function ssStop(){clearInterval(ssPoll);ssPoll=null;clearInterval(ssClk);clearTimeout(ssBotT);if(typeof ssLookOff=='function')ssLookOff()}
function ssBotDuty(){ // 電腦的牌、還有時間到還沒排的人：由座位最前面的真人代排；他不在就由別人等 6 秒後代排
 clearTimeout(ssBotT);if(ssMode!='online'||!SS||SS.status!='arrange'||!SS.bots)return;const ks=Object.keys(SS.bots);if(!ks.length)return;
 const humans=SS.seats.map((s,i)=>s&&s.m?i:-1).filter(i=>i>=0),lead=humans[0]==SS.me,wait=lead?700:Math.max(0,6000-(Date.now()-ssLast));
 ssBotT=setTimeout(async()=>{if(!SS||SS.status!='arrange'||ssBusy)return;const R=window.JFW_SSS;ssBusy=1;
  for(const k of ks){const h=SS.bots[k];if(!h)continue;const st=SS.seats[+k],a=st&&st.bot?R.arrange(h):ssRand(h);try{ssGot(await F.frpc('jfw_ss_set',{p_group_id:g().id,p_member_token:g().token,p_table:SS.id,p_seat:+k,p_front:a[0],p_mid:a[1],p_back:a[2]}))}catch(e){}}
  ssBusy=0},wait+50)}
async function ssLeave(){ssStop();if(ssMode=='online'&&SS&&SS.id){try{await rpc('jfw_ss_leave',{p_table:SS.id})}catch(e){}}hide();ssMode=null;SS=null;game=null}

window.JFW_BIGTWO={open(){if(game=='ss'&&ssMode&&SS){show();if(ssMode=='online'){ssStartPoll();ssTick()}else ssRender();return}if(game=='b2'&&mode&&S){show();if(mode=='online'){startPoll();tick()}else{render();soloBot()}return}picker()},_ev:ev,_best:bestMove};
})();
