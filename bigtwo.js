// JAPAN FREE Walking：飛行中「遊戲」— 大老二
// 飛行中頁按「遊戲」才載入。同群組的人按「大老二」就坐進同一桌（Supabase，要有網路）；
// 沒群組或沒網路時可以自己跟三個電腦玩。
// 分數（只是遊戲分數，沒有錢）：進牌桌 1000 分，每局每家扣 100，贏的人拿 300；離開就歸零，再進來重新 1000。
// 牌：0..51，點數 = 牌>>2（0 是 3 … 11 是 A、12 是 2），花色 = 牌&3（0 梅花、1 方塊、2 紅心、3 黑桃）。牌越大數字越大。
// 規則跟 supabase/020_bigtwo.sql 的 jfw.bd_eval、021 的 jfw.bd_beats 一模一樣：伺服器會再檢查一次。
// 鐵支、同花順是炸彈，什麼都能壓；其他要同張數才能壓。
(function(){
'use strict';
const F=window.JFW_FLIGHT||{};
const $=id=>document.getElementById(id);
const RN=['3','4','5','6','7','8','9','10','J','Q','K','A','2'],SU=['♣','♦','♥','♠'];
const KN={1:'單張',2:'對子',3:'三條',51:'順子',52:'同花',53:'葫蘆',54:'鐵支',55:'同花順'};
const ERR={not_bigger:'要比上一手大、張數一樣（鐵支、同花順什麼都能壓）',bad_combo:'這幾張不是合法的牌型',need_c3:'第一手要包含梅花 3',must_play:'現在是你開始，不能過',
 stale:'牌桌剛有變動，再按一次',not_turn:'還沒輪到你',not_playing:'這局已經結束',bad_cards:'牌不對，重新選一次',gone:'牌桌已經不在了',
 not_seated:'你不在這一桌',too_many:'這團開的牌桌太多了，等一下再試',group_readonly:'這團已經結束，只能看不能玩',network:'連不上網路'};

// ---------- 規則 ----------
function ev(c){
 const n=c.length;if(!n)return null;
 const s=c.slice().sort((a,b)=>a-b),rs=s.map(x=>x>>2),mx=s[n-1];
 if(n==1)return [1,mx];
 if(n==2)return rs[0]==rs[1]?[2,mx]:null;
 if(n==3)return rs[0]==rs[2]?[3,rs[0]]:null;
 if(n!=5)return null;
 const cnt={};rs.forEach(r=>cnt[r]=(cnt[r]||0)+1);
 const ks=Object.keys(cnt).map(Number).sort((a,b)=>a-b),vs=Object.values(cnt).sort((a,b)=>b-a);
 if(vs[0]==4)return [54,+Object.keys(cnt).find(r=>cnt[r]==4)];
 if(vs[0]==3&&vs[1]==2)return [53,+Object.keys(cnt).find(r=>cnt[r]==3)];
 const fl=new Set(s.map(x=>x&3)).size==1,j=ks.join(',');
 const st=ks.length==5&&((ks[4]-ks[0]==4&&ks[4]<=11)||j=='0,1,2,11,12'||j=='0,1,2,3,12');
 if(fl&&st)return [55,mx];if(fl)return [52,mx];if(st)return [51,mx];return null}
const BOMB=k=>k==54||k==55;
function beats(c,last){const e=ev(c);if(!e)return false;if(!last)return true;const l=ev(last);
 if(BOMB(e[0])&&!BOMB(l[0]))return true;if(BOMB(l[0])&&!BOMB(e[0]))return false;
 if(c.length!=last.length)return false;return e[0]>l[0]||(e[0]==l[0]&&e[1]>l[1])}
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
function bestMove(h,S,hint){ // 電腦和「提示」用：能壓就壓最小的；開始時先丟最小的
 if(S.last){const n=S.last.c.length;const ok=combos(h,n).filter(c=>beats(c,S.last.c)).sort(cmpE);if(ok.length&&!BOMB(ev(ok[0])[0]))return ok[0];
  // 壓不過：炸彈（提示一定給看；電腦等有人快出完或對方也是炸彈才用）
  const bs=(n==5?ok:combos(h,5).filter(c=>BOMB(ev(c)[0])&&beats(c,S.last.c)).sort(cmpE));
  const danger=(S.counts||[]).some((k,i)=>i!==S.turn&&k>0&&k<=4)||BOMB(ev(S.last.c)[0]);
  return bs.length&&(hint||danger)?bs[0]:[]}
 const low=S.first?0:Math.min.apply(null,h);
 for(const n of [5,3,2]){const cs=combos(h,n).filter(c=>c.indexOf(low)>=0).sort(cmpE);
  if(cs.length&&(n!=5||!cs[0].some(x=>(x>>2)>=11)))return cs[0]}
 return [low]}

// ---------- 樣式 ----------
const css=document.createElement('style');
css.textContent=
'#bdg{position:fixed;inset:0;z-index:1400;display:flex;flex-direction:column;background:radial-gradient(120% 80% at 50% 40%,#1f7a4d,#0d4a2c);color:#fff;font-family:inherit;overscroll-behavior:contain;user-select:none;-webkit-user-select:none}'+
'#bdg[hidden]{display:none}#bdg button{font:inherit;border-radius:12px;border:0;min-height:42px;padding:0 14px;font-weight:700;cursor:pointer}'+
'#bdg .bh{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 8px) 10px 8px;background:rgba(0,0,0,.25)}#bdg .bh b{font-size:17px}#bdg .bh small{opacity:.8;font-size:12px;flex:1}#bdg .bfl{display:flex;flex-direction:column;gap:2px;background:rgba(0,0,0,.28);border-radius:10px;padding:5px 8px;min-width:0;max-width:52%;font-size:11.5px;line-height:1.25}#bdg .bfl i{font-style:normal;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#bdg .bfl em{font-style:normal;opacity:.9;white-space:nowrap}#bdg .bfl u{display:block;height:3px;border-radius:2px;background:rgba(255,255,255,.25);text-decoration:none}#bdg .bfl u s{display:block;height:100%;border-radius:2px;background:#ffd24a;text-decoration:none}#bdg .op .pt,#bdg .myn .pt{font-size:12px;color:#ffe9a6;font-weight:700}#bdg .win .pts{font-size:14px;margin:-4px 0 12px;color:#5b4a2e}'+
'#bdg .bh button{background:rgba(255,255,255,.16);color:#fff;min-height:36px;padding:0 12px;font-size:14px}'+
'#bdg .bb{flex:1;position:relative;overflow:hidden}'+
'#bdg .lob{padding:16px;max-width:460px;margin:0 auto}#bdg .lob h3{margin:6px 0 10px;font-size:18px}#bdg .lob p{opacity:.9;font-size:14px;line-height:1.5}'+
'#bdg .sts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}#bdg .st{background:rgba(255,255,255,.12);border-radius:12px;padding:12px;text-align:center;font-weight:700}#bdg .st.e{opacity:.55;font-weight:400}'+
'#bdg .pri{background:#ffd24a;color:#3a2a05}#bdg .sec{background:rgba(255,255,255,.18);color:#fff}#bdg .lob .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}'+
'#bdg .op{position:absolute;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:13px;text-align:center;max-width:34%}'+
'#bdg .op .nm{font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(0,0,0,.25);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}#bdg .op.on .nm{background:#ffd24a;color:#3a2a05}'+
'#bdg .op .bk{display:flex;align-items:center;gap:4px}#bdg .op .bk i{display:block;width:22px;height:32px;border-radius:4px;background:repeating-linear-gradient(45deg,#c81e18 0 4px,#e6261f 4px 8px);border:2px solid #fff}#bdg .op .bk b{font-size:16px}'+
'#bdg .op .act{min-height:24px;display:flex;gap:2px}#bdg .op .act .bc{width:24px;height:34px;font-size:11px}#bdg .op .act .bc+.bc{margin-left:-9px}#bdg .op .ps{opacity:.8;font-size:13px}'+
'#bdg .o1{right:6px;top:34%}#bdg .o2{left:50%;top:8px;transform:translateX(-50%)}#bdg .o3{left:6px;top:34%}'+
'#bdg .ctr{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:6px;width:62%}'+
'#bdg .ctr .cs{display:flex;gap:3px;justify-content:center;min-height:68px}#bdg .ctr .who{font-size:13px;opacity:.9;text-align:center}'+
'.bc{position:relative;width:46px;height:66px;border-radius:6px;background:#fff;color:#1b1b1b;box-shadow:0 1px 3px rgba(0,0,0,.4);display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;line-height:1;font-size:17px;flex:none}'+
'.bc.r{color:#d0021b}.bc span{font-size:1.15em;margin-top:2px}'+
'#bdg .bme{position:absolute;left:0;right:0;bottom:0;padding:6px 8px calc(env(safe-area-inset-bottom,0px) + 8px);background:rgba(0,0,0,.2)}'+
'#bdg .bmsg{min-height:20px;font-size:14px;text-align:center;margin-bottom:4px}#bdg .bmsg.w{color:#ffd24a}'+
'#bdg .hand{position:relative;height:84px;margin:0 auto}#bdg .hand .bc{position:absolute;bottom:0;transition:transform .12s}#bdg .hand .bc.sel{transform:translateY(-16px);box-shadow:0 0 0 3px #ffd24a}'+
'#bdg .btns{display:flex;gap:8px;margin-top:6px}#bdg .btns button{flex:1}#bdg .btns button:disabled{opacity:.4}'+
'#bdg .myn{font-size:13px;text-align:center;margin-bottom:2px}#bdg .myn.on b{background:#ffd24a;color:#3a2a05;padding:1px 8px;border-radius:999px}'+
'#bdg .win{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45)}#bdg .win>div{background:#fffaf0;color:#2b2118;border-radius:18px;padding:18px 20px;text-align:center;max-width:300px}'+
'#bdg .win svg{width:120px;height:75px}#bdg .win b{display:block;font-size:20px;margin:6px 0 10px}#bdg .win .row{display:flex;gap:8px;justify-content:center}'+
'#bdg .pick{padding:16px;max-width:460px;margin:0 auto}#bdg .gm{display:flex;align-items:center;gap:12px;width:100%;background:rgba(255,255,255,.14);color:#fff;padding:14px;text-align:left;margin-bottom:10px;min-height:64px}#bdg .gm b{font-size:18px}#bdg .gm small{display:block;font-weight:400;opacity:.85;margin-top:2px}';
document.head.appendChild(css);

const root=document.createElement('div');root.id='bdg';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-label','遊戲');
root.innerHTML='<div class="bh"><div class="bfl" id="bdF"></div><b id="bdT">遊戲</b><small id="bdM"></small><button type="button" id="bdX">離開</button></div><div class="bb" id="bdB"></div>';
document.body.appendChild(root);

const card=(c,cls)=>'<div class="bc'+((c&3)==1||(c&3)==2?' r':'')+(cls?' '+cls:'')+'" data-c="'+c+'">'+RN[c>>2]+'<span>'+SU[c&3]+'</span></div>';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const nm=(S,i)=>{const s=S.seats[i];return s?(s.n||'玩家'):'空位'};
const pts=(S,i)=>{const s=S.seats[i];return s&&s.p!=null?s.p:1000};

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
function hide(){root.hidden=true;clearInterval(flT);document.documentElement.style.overflow='';stopPoll();clearTimeout(offT);clearTimeout(botT)}
function picker(){
 mode=null;S=null;show();$('bdT').textContent='遊戲';$('bdM').textContent='';
 const G=g(),on=navigator.onLine!==false;
 $('bdB').innerHTML='<div class="pick"><button type="button" class="gm" id="bdPick"><svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><rect x="4" y="6" width="20" height="28" rx="3" fill="#fff" transform="rotate(-12 14 20)"/><rect x="15" y="6" width="20" height="28" rx="3" fill="#fff" stroke="#999"/><text x="25" y="25" font-size="13" font-weight="800" text-anchor="middle" fill="#d0021b">2♥</text></svg><span><b>大老二</b><small>'+
  (G&&on?'同團的人按這個就坐進同一桌（4 人，空位由電腦補）':'自己跟三個電腦玩'+(G?'（現在沒網路）':'（加入群組後可以跟團員一起玩）'))+'</small></span></button>'+
  (G&&on?'<button type="button" class="gm" id="bdSolo"><span><b>自己跟電腦玩</b><small>不用網路，飛航模式也能玩</small></span></button>':'')+
  '<p style="opacity:.9;font-size:13px;line-height:1.55">分數：進牌桌每人 1000 分，每局每家扣 100，贏的人拿 300。只是遊戲分數，沒有錢；按「離開」分數就歸零，再進來重新從 1000 分開始。</p><p style="opacity:.75;font-size:13px">更多遊戲之後再加。</p></div>';
 $('bdPick').onclick=()=>{if(G&&on)joinOnline();else startSolo()};
 if($('bdSolo'))$('bdSolo').onclick=()=>startSolo();
}
function lobby(){
 $('bdT').textContent='大老二';$('bdM').textContent='同團牌桌';
 const hum=S.seats.filter(s=>s&&s.m).length;
 $('bdB').innerHTML='<div class="lob"><h3>等人中（'+hum+'/4）</h3><div class="sts">'+S.seats.map((s,i)=>'<div class="st'+(s?'':' e')+'">'+(s?esc(s.n)+(i==S.me?'（你）':'')+'<br><small style="opacity:.8;font-weight:400">'+(s.p!=null?s.p:1000)+' 分</small>':'空位')+'</div>').join('')+'</div>'+
  '<p>同團的人在飛行中頁按「遊戲」→「大老二」就會坐進來。人到齊或不想等了就按開始，空位由電腦補上。每人 1000 分起，每局扣 100，贏的拿 300。</p>'+
  '<div class="row"><button type="button" class="pri" id="bdGo">開始</button></div><p class="bmsg" id="bdMsg"></p></div>';
 $('bdGo').onclick=startOnline;
}
function table(){
 const me=S.me,mine=S.hand||[],myTurn=S.status=='play'&&S.turn==me;
 $('bdT').textContent='大老二';$('bdM').textContent=mode=='solo'?'跟電腦玩':'同團牌桌';
 const lastAct=i=>{const R=S.log.slice(-3);for(let k=R.length-1;k>=0;k--){if(R[k].s==i)return R[k]}return null};
 const op=(k,cls)=>{const i=(me+k)%4,L=lastAct(i),on=S.status=='play'&&S.turn==i;
  const act=!L||S.status!='play'?'':L.c.length?L.c.map(c=>card(c)).join(''):'<span class="ps">過</span>';
  return '<div class="op '+cls+(on?' on':'')+'"><div class="nm">'+esc(nm(S,i))+'</div><div class="pt">'+pts(S,i)+' 分</div><div class="bk"><i></i><b>'+S.counts[i]+'</b></div><div class="act">'+act+'</div></div>'};
 let ctr='';
 if(S.last){const e=ev(S.last.c);ctr='<div class="cs">'+S.last.c.map(c=>card(c)).join('')+'</div><div class="who">'+esc(nm(S,S.last.s))+(S.last.s==me?'（你）':'')+' 出的'+(e?KN[e[0]]:'')+'</div>'}
 else if(S.status=='play')ctr='<div class="cs"></div><div class="who">'+(S.first?esc(nm(S,S.turn))+(S.turn==me?'（你）':'')+' 有梅花 3，先出':esc(nm(S,S.turn))+(S.turn==me?'（你）':'')+' 重新開始，出什麼都可以')+'</div>';
 $('bdB').innerHTML=op(1,'o1')+op(2,'o2')+op(3,'o3')+'<div class="ctr">'+ctr+'</div>'+
  '<div class="bme"><div class="myn'+(myTurn?' on':'')+'"><b>'+(myTurn?'輪到你':esc(nm(S,me))+'（你）')+'</b> <span class="pt">'+pts(S,me)+' 分</span>'+(S.status=='play'&&!myTurn?' · 等 '+esc(nm(S,S.turn))+(S.turn!=null&&S.seats[S.turn]&&S.seats[S.turn].bot?'（電腦）':''):'')+'</div>'+
  '<div class="bmsg" id="bdMsg"></div><div class="hand" id="bdH"></div>'+
  '<div class="btns"><button type="button" class="sec" id="bdHint"'+(myTurn?'':' disabled')+'>提示</button><button type="button" class="sec" id="bdPass"'+(myTurn&&S.last?'':' disabled')+'>過</button><button type="button" class="pri" id="bdPlay"'+(myTurn?'':' disabled')+'>出牌</button></div></div>'+
  (S.status=='done'?winBox():'');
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
function render(){if(!S)return;if(S.status=='wait')lobby();else table()}

// ---------- 自己跟電腦玩 ----------
function deal(){const d=[...Array(52).keys()];for(let i=51;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]]}
 return [0,1,2,3].map(i=>d.slice(i*13,i*13+13).sort((a,b)=>a-b))}
function startSolo(keep){keep=keep===true&&mode=='solo';mode='solo';stopPoll();clearTimeout(offT);const hs=deal(),me=0;show();sel.clear();errMsg='';
 const P=keep&&S&&S.seats?S.seats.map(x=>x.p):[1000,1000,1000,1000];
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
async function joinOnline(){mode='online';show();$('bdB').innerHTML='<div class="lob"><p>找牌桌中…</p></div>';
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
 if(!mode||!S){hide();return}
 const q=mode=='solo'?'確定要離開嗎？這局和分數都不會留，下次從 1000 分重新開始。'
  :'確定要離開牌桌嗎？'+(S.status=='play'?'你的位子會由電腦接手。':'')+'再回來時分數從 1000 分重新算。';
 if(root.querySelector('.bask'))return;const box=document.createElement('div');box.className='win bask';box.style.zIndex='5';
 box.innerHTML='<div><b style="font-size:18px">要離開嗎？</b><p style="margin:0 0 14px;font-size:14px;line-height:1.5">'+esc(q.replace(/^確定要離開(牌桌)?嗎？/,''))+'</p>'+
  '<div class="row"><button type="button" class="sec" style="color:#2b2118;background:#eee" id="bdNo">繼續玩</button><button type="button" class="pri" id="bdYes">離開</button></div></div>';
 root.appendChild(box);$('bdNo').onclick=()=>box.remove();$('bdYes').onclick=()=>{box.remove();leave()}}
$('bdX').onclick=askLeave;
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&mode=='online'&&!root.hidden)tick()});
addEventListener('popstate',()=>{if(!root.hidden)hide()});

window.JFW_BIGTWO={open(){if(mode&&S){show();if(mode=='online'){startPoll();tick()}else{render();soloBot()}return}picker()},_ev:ev,_best:bestMove};
})();
