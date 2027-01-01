// JAPAN FREE Walking：像 App 的首頁和進站畫面。
// 進站畫面：招財貓機長（首頁 .jp-pilot 原版 SVG）＋「出發！」，按下播孩童可愛的合成音效（iPhone 規定要先按一下才能出聲）。
// 首頁：9 個圓角圖示，後面是原版的白天雲層／UFO、晚上月亮／星星／流星（照手機時間，晚上 6 點到早上 6 點是晚上版）。
// 點圖示就打開 ☰ 選單裡同一頁；遊戲直接開遊戲清單；群組聊天等四格要加入群組後才能按。
// 邀請連結（?join= 或 #join=）和 LINE 內建瀏覽器不出現進站畫面和首頁，直接到原本的畫面。
// 招財貓機長是 Melvin 設計的角色，未經他同意其他人不可以使用（見 NOTICE.md）。
(function(){
'use strict';
const $=i=>document.getElementById(i);
const qs=new URLSearchParams(location.search);
const skip=window.JFW_JOINLINK||/(^|[?&#])join=/.test(location.search+location.hash)||window.JFW_INAPP||qs.get('nohome')==='1';
const I={
map:'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
plan:'<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H16a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h7.5"/>',
group:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2A6.5 6.5 0 0 1 21.5 20"/>',
budget:'<rect x="3" y="6" width="18" height="14" rx="2.5"/><path d="M3 10h18M16 15h2"/><path d="M6 6V4.5h11V6"/>',
diary:'<path d="M5 3.5h11.5A2.5 2.5 0 0 1 19 6v14.5H7.5A2.5 2.5 0 0 1 5 18z"/><path d="M5 18a2.5 2.5 0 0 1 2.5-2.5H19M9 8h6"/>',
flight:'<path d="M21 12.5 14 9V4.5a2 2 0 0 0-4 0V9l-7 3.5V15l7-2v4l-2 1.5V20l4-1 4 1v-1.5L14 17v-4l7 2z"/>',
airport:'<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 21l1.5-4M15 21l-1.5-4"/><circle cx="9" cy="14" r=".6"/><circle cx="15" cy="14" r=".6"/>',
afac:'<path d="M3 20V9l9-5 9 5v11"/><path d="M3 20h18M8 20v-6h8v6M12 14v6"/>',
game:'<rect x="3.5" y="6" width="10" height="14" rx="2" transform="rotate(-10 8.5 13)"/><rect x="10.5" y="4" width="10" height="14" rx="2"/><path d="M15.5 8.5v5M13 11h5"/>',
menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
chat:'<path d="M4 5h16v11H9l-5 4z"/>',
order:'<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 1.5-3 4-3 7h3v11"/>',
vis:'<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
exp:'<ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5M5 11.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>',
lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'};
const ic=(k,s,w)=>'<svg viewBox="0 0 24 24" width="'+s+'" height="'+s+'" fill="none" stroke="currentColor" stroke-width="'+(w||2)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+I[k]+'</svg>';
const APPS=[['','map','地圖和推薦景點','#e6261f'],['plan','plan','我的行程','#f08300'],['group','group','群組','#00a040'],['budget','budget','旅費記帳','#0a5cff'],
 ['diary','diary','旅行日記','#e6261f'],['flight','flight','飛行中','#f08300'],['airport','airport','機場交通','#00a040'],['afac','afac','機場設施導航','#0a5cff'],['@game','game','遊戲','#7a4fb0']];
const GRP=[['group','chat','群組聊天'],['order','order','拍菜單點餐'],['vis','vis','去過的點'],['exp','exp','群組費用']];

const css=document.createElement('style');
css.textContent=
'#hmHome,#hmSplash{position:fixed;inset:0;z-index:1210;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;font-family:inherit}'+
'#hmHome[hidden],#hmSplash[hidden]{display:none}'+
'#hmHome{background:var(--bg);color:var(--ink)}'+
'#hmHome.night{background:linear-gradient(180deg,#0b1533 0%,#14244f 55%,#1e3566 100%);color:#f3f5fb;--mute:#b8c3dc}'+
'.hm-w{max-width:760px;margin:0 auto;min-height:100%;box-sizing:border-box;display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}'+
'.hm-rail{display:flex;height:6px}.hm-rail i{flex:1}'+
'.hm-top{display:flex;align-items:center;gap:10px;padding:12px 16px 6px}'+
'.hm-ib{width:44px;height:44px;min-height:44px;padding:0;border-radius:14px;border:0;background:var(--panel);color:inherit;display:flex;align-items:center;justify-content:center;cursor:pointer}'+
'#hmHome.night .hm-ib{background:rgba(255,255,255,.12)}'+
'.hm-city{position:relative;margin-left:auto}.hm-city select{-webkit-appearance:none;appearance:none;min-height:40px;padding:0 30px 0 16px;border-radius:999px;border:0;background:#e6261f;color:#fff;font:inherit;font-size:15px;font-weight:700;cursor:pointer}'+
'.hm-city::after{content:"";position:absolute;right:13px;top:50%;width:7px;height:7px;margin-top:-6px;border-right:2px solid #fff;border-bottom:2px solid #fff;transform:rotate(45deg);pointer-events:none}'+
'.hm-t{padding:6px 20px 0}.hm-t b{display:block;font-size:26px;font-weight:900;line-height:1.15;letter-spacing:-.4px}.hm-t span{display:block;font-size:13px;color:var(--mute);margin-top:4px}'+
'.hm-area{position:relative;margin-top:8px}'+
'#hmBg{position:fixed;inset:0;height:auto;margin:0;font-size:34px;z-index:0;overflow:hidden;pointer-events:none;-webkit-mask-image:none;mask-image:none}'+
'.hm-w{position:relative;z-index:1}'+
'#hmBg .hm-c{position:absolute;left:0;top:0;aspect-ratio:2/1;height:auto;animation:none;will-change:transform}'+
'#hmBg .hm-fp{position:absolute;left:0;top:0;width:3.2em;height:2em;will-change:transform}#hmBg .hm-fp svg{display:block;width:100%;height:100%;overflow:visible}'+
'#hmBg .jp-ufo{top:58%}#hmBg .jp-moon{top:calc(64px + env(safe-area-inset-top));right:7%}'+
'#hmBg .hm-st{position:absolute;display:none;width:4px;height:4px;border-radius:50%;background:#f7c948;box-shadow:0 0 4px 1px rgba(247,201,72,.75);animation:jpTwinkle 2.4s ease-in-out infinite}#hmBg.night .hm-st{display:block}'+
'#hmBg .hm-met{position:absolute;height:2px;border-radius:2px;background:linear-gradient(90deg,rgba(247,201,72,0),#f7c948 70%,#fff);transform:rotate(164deg);transform-origin:right center;opacity:0}'+
'.hm-app b{text-shadow:0 0 3px var(--bg),0 0 3px var(--bg),0 0 6px var(--bg)}#hmHome.night .hm-app b{text-shadow:0 0 3px #12204a,0 0 3px #12204a,0 0 6px #12204a}'+
'.hm-t b,.hm-t span{text-shadow:0 0 3px var(--bg),0 0 6px var(--bg)}#hmHome.night .hm-t b,#hmHome.night .hm-t span{text-shadow:0 0 3px #0b1533,0 0 6px #0b1533}'+
'.hm-grid{position:relative;z-index:1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));row-gap:22px;column-gap:10px;padding:14px 18px 8px}'+
'@media(min-width:620px){.hm-grid{grid-template-columns:repeat(5,minmax(0,1fr))}}'+
'.hm-app{all:unset;display:flex;flex-direction:column;align-items:center;gap:7px;cursor:pointer;-webkit-tap-highlight-color:transparent}'+
'.hm-app span{width:76px;height:76px;border-radius:22px;color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 10px rgba(20,30,60,.14)}'+
'.hm-app:active span{transform:scale(.94)}.hm-app:focus-visible span{outline:3px solid #0a5cff;outline-offset:3px}'+
'.hm-app b{font-size:13px;font-weight:700;text-align:center;line-height:1.3}'+
'.hm-grp{margin:26px 16px 0;background:var(--panel);border-radius:20px;padding:14px 14px 16px}#hmHome.night .hm-grp{background:rgba(255,255,255,.08)}'+
'.hm-grp h2{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700;margin:0}'+
'.hm-grp div{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:12px}'+
'.hm-g{all:unset;display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer}'+
'.hm-g span{width:56px;height:56px;border-radius:18px;display:flex;align-items:center;justify-content:center;border:1.5px dashed var(--line);color:var(--mute)}'+
'.hm-g b{font-size:12px;font-weight:400;color:var(--mute);text-align:center}'+
'.hm-grp.on .hm-g span{border:0;background:#7a4fb0;color:#fff}.hm-grp.on .hm-g b{color:inherit;font-weight:700}'+
'.hm-foot{margin-top:auto;padding:16px 16px 14px;font-size:11px;color:var(--mute);text-align:center}'+
'#hmSplash{background:#e6f1ff;color:#10264a;display:flex;flex-direction:column;align-items:center}'+
'#hmSplash .hm-rail{align-self:stretch}'+
'.hm-cl{position:absolute;border-radius:16px;background:#fff}'+
'.hm-pl{margin-top:max(120px,22vh);width:250px;height:156px;position:relative;animation:hmFly 3.2s ease-in-out infinite}.hm-pl svg{display:block;width:100%;height:100%;overflow:visible}'+
'@keyframes hmFly{0%,100%{transform:translate(-6px,2px)}50%{transform:translate(6px,-3px)}}'+
'#hmSplash h1{margin:26px 0 0;font-size:32px;font-weight:900;letter-spacing:-.5px;text-align:center;line-height:1.15;white-space:normal}'+
'#hmSplash p{margin:10px 0 0;font-size:14px;color:#35507a}'+
'#hmGo{margin-top:44px;background:#e6261f;color:#fff;font:inherit;font-size:20px;font-weight:900;padding:16px 56px;min-height:0;border:0;border-radius:999px;box-shadow:0 6px 0 #b51d17;cursor:pointer}'+
'#hmGo:active{transform:translateY(4px);box-shadow:0 2px 0 #b51d17}'+
'#hmSplash small{margin-top:auto;padding:22px 0 calc(22px + env(safe-area-inset-bottom));font-size:11px;color:#5b6f8f}'+
'#hmSplash.out{opacity:0;transition:opacity .35s}'+
'#navTop [data-hmhome]{min-height:40px;padding:0 12px}'+
'@media(prefers-reduced-motion:reduce){.hm-pl{animation:none}#hmSplash.out{transition:none}}';
document.head.appendChild(css);

const rail='<div class="hm-rail" aria-hidden="true"><i style="background:#e6261f"></i><i style="background:#f08300"></i><i style="background:#00a040"></i><i style="background:#0a5cff"></i></div>';
const pilotSrc=document.querySelector('header .jp-pilot svg');
const pilot=pilotSrc?pilotSrc.outerHTML:'';
const skySrc=document.querySelector('header .jp-sky');

// ---- 首頁 ----
const home=document.createElement('div');home.id='hmHome';home.hidden=true;home.setAttribute('role','region');home.setAttribute('aria-label','首頁');
home.innerHTML='<div class="hm-w">'+rail+
 '<div class="hm-top"><button type="button" class="hm-ib" id="hmMenu" aria-label="打開選單">'+ic('menu',22)+'</button>'+
 '<label class="hm-city"><span class="vh" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">都市</span><select id="hmCity"></select></label></div>'+
 '<div class="hm-t"><b>JAPAN FREE Walking</b><span id="hmSub">機長今天帶你逛日本</span></div>'+
 '<div class="hm-area"><div class="hm-grid">'+APPS.map(([id,k,n,c])=>'<button type="button" class="hm-app" data-hm="'+id+'"><span style="background:'+c+'">'+ic(k,34)+'</span><b>'+n+'</b></button>').join('')+'</div></div>'+
 '<div class="hm-grp" id="hmGrp"><h2>'+ic('lock',16)+'<em id="hmGrpT" style="font-style:normal">加入群組後會出現</em></h2><div>'+GRP.map(([k,i,n])=>'<button type="button" class="hm-g" data-hmchat="'+k+'"><span>'+ic(i,26,1.9)+'</span><b>'+n+'</b></button>').join('')+'</div></div>'+
 '<div class="hm-foot">醜萌怪、招財貓機長等角色 © JP Walking，未經同意請勿使用</div>'+
 '</div>';
document.body.appendChild(home);
// 背景：原版的雲、UFO、月亮、星星和招財貓機長（原版 SVG），蓋在圖示後面，不會擋到圖示
const CLOUD='<path d="M9 19h23a6 6 0 0 0 .6-12A8.5 8.5 0 0 0 16.4 5 6 6 0 0 0 7.2 11 4 4 0 0 0 9 19z"/>';
const bgEl=document.createElement('div');bgEl.id='hmBg';bgEl.className='jp-sky';bgEl.setAttribute('aria-hidden','true');
(function(){let h='';
 const moon=skySrc&&skySrc.querySelector('.jp-moon'),ufo=skySrc&&skySrc.querySelector('.jp-ufo');
 for(let k=0;k<8;k++)h+='<svg class="jp-cloud hm-c" viewBox="0 0 40 20" focusable="false">'+CLOUD+'</svg>';
 for(let k=0;k<16;k++){const sz=k%3?3:4;h+='<i class="hm-st" style="left:'+(4+Math.random()*92).toFixed(1)+'%;top:'+(3+Math.random()*92).toFixed(1)+'%;width:'+sz+'px;height:'+sz+'px;animation-delay:-'+(Math.random()*2.4).toFixed(2)+'s"></i>'}
 h+=(moon?moon.outerHTML:'')+(ufo?ufo.outerHTML:'')+'<div class="hm-fp">'+pilot+'</div>';
 bgEl.innerHTML=h})();
home.insertBefore(bgEl,home.firstChild);
const sky=bgEl;
const RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const fp=bgEl.querySelector('.hm-fp'),clouds=[...bgEl.querySelectorAll('.hm-c')];
let W=0,H=0;function size(){W=bgEl.clientWidth||innerWidth;H=bgEl.clientHeight||innerHeight}
const R=(a,b)=>a+Math.random()*(b-a);
// 雲：大小、高度、速度都隨機，從右飄到左，飄出去再從右邊進來
const CS=clouds.map((el,k)=>{const c={el,w:0,x:0,y:0,v:0};return c});
function newCloud(c,first){c.w=R(60,130);c.x=first?R(-c.w,W):W+R(0,W*.4);c.y=R(.02,.92)*H;c.v=R(8,22);c.el.style.width=c.w+'px';c.el.style.opacity=R(.7,1).toFixed(2)}
// 機長：一律從左邊飛進來、右邊飛出去，每一趟高度、速度不一樣，途中慢慢上下起伏，不會折返
const P={x:0,y:0,y0:0,v:60,amp:20,per:6,ph:0,t:0,wait:0};
function newPass(first){const pw=fp.offsetWidth||110,ph=fp.offsetHeight||70;const top=Math.min(70,H*.08),bot=Math.max(top+20,H-ph-20);
 P.y0=R(top+30,bot-30);P.amp=R(12,40);P.per=R(5,9);P.ph=R(0,6.28);P.v=R(45,75);P.t=0;P.x=first?R(-pw,W*.6):-pw-10;P.wait=first?0:R(.5,3)}
let last=0,raf=0,started=false;
function step(t){
 raf=0;if(home.hidden||document.hidden)return;
 const dt=Math.min(.05,last?(t-last)/1000:0);last=t;
 if(!bgEl.classList.contains('night'))for(const c of CS){c.x-=c.v*dt;if(c.x<-c.w-10)newCloud(c,false);c.el.style.transform='translate('+c.x.toFixed(1)+'px,'+c.y.toFixed(1)+'px)'}
 if(P.wait>0)P.wait-=dt;else{P.x+=P.v*dt;P.t+=dt;if(P.x>W+20)newPass(false)}
 P.y=P.y0+P.amp*Math.sin(P.t*6.283/P.per+P.ph);
 fp.style.transform='translate('+P.x.toFixed(1)+'px,'+P.y.toFixed(1)+'px) rotate('+(Math.atan2(P.amp*6.283/P.per*Math.cos(P.t*6.283/P.per+P.ph),P.v)*57.3*.6).toFixed(1)+'deg)';
 raf=requestAnimationFrame(step);
}
function startBg(){
 size();
 if(!started){started=true;CS.forEach(c=>newCloud(c,true));newPass(true);P.y=P.y0}
 if(RM){CS.forEach(c=>c.el.style.transform='translate('+c.x+'px,'+c.y+'px)');fp.style.transform='translate('+P.x+'px,'+P.y+'px)';return}
 last=0;if(!raf)raf=requestAnimationFrame(step);metTimer();
}
addEventListener('resize',()=>{if(!home.hidden)size()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!home.hidden)startBg()});
// 流星：晚上隨機出現，一次一到兩顆，長短、位置、速度都不一樣
let mt=0;
function meteor(){
 const m=document.createElement('i');m.className='hm-met';const len=R(60,150);
 m.style.width=len+'px';m.style.left=R(W*.25,W*1.05)+'px';m.style.top=R(0,H*.6)+'px';bgEl.appendChild(m);
 const dist=R(160,320),dur=R(600,1100);
 try{const a=m.animate([{opacity:0,translate:'0 0'},{opacity:1,offset:.12},{opacity:0,translate:(-dist)+'px '+(dist*.286).toFixed(0)+'px'}],{duration:dur,easing:'ease-in'});a.onfinish=()=>m.remove()}catch(e){m.remove()}
}
function metTimer(){
 clearTimeout(mt);if(RM)return;
 mt=setTimeout(()=>{if(home.hidden||document.hidden)return;if(bgEl.classList.contains('night')){meteor();if(Math.random()<.35)setTimeout(meteor,R(150,500))}metTimer()},R(900,3200));
}
function night(){const f=qs.get('night'),h=new Date().getHours(),n=f==='1'?true:f==='0'?false:(h>=18||h<6);home.classList.toggle('night',n);if(sky)sky.classList.toggle('night',n)}
function cities(){
 const cs=$('citySel'),hc=$('hmCity');if(!cs||!hc)return;
 hc.innerHTML=[...cs.options].map(o=>'<option value="'+o.value+'"'+(o.value==cs.value?' selected':'')+'>'+o.textContent.split(' ')[0]+'</option>').join('');
 const o=cs.options[cs.selectedIndex];$('hmSub').textContent='機長今天帶你逛'+(o?o.textContent.split(' ')[0]:'日本');
}
function grp(){const on=!!(window.JFW_CHAT&&window.JFW_CHAT.ready);$('hmGrp').classList.toggle('on',on);$('hmGrpT').textContent=on?'群組裡的功能':'加入群組後會出現'}
function refresh(){night();cities();grp()}

let fromHome=false,skipPop=false;
function showHome(){
 if(document.body.dataset.view&&window.JFW_NAV)window.JFW_NAV.hide(true);
 try{window.JFW_MAP&&window.JFW_MAP.close(true)}catch(e){}
 refresh();home.hidden=false;home.scrollTop=0;fromHome=true;startBg();
}
function hideHome(){home.hidden=true}
function toMain(){hideHome();try{history.pushState({jfwMain:1},'')}catch(e){}}
function goHome(){
 const d=$('navDrawer');if(d)d.hidden=true;
 if(history.state&&(history.state.jfwNav||history.state.jfwMain||history.state.jfwMap)){skipPop=true;showHome();try{history.go(-1)}catch(e){}}
 else showHome();
}
function games(){
 const b=$('fGame');if(b){b.click();return}
 if(window.JFW_BIGTWO)window.JFW_BIGTWO.open();
}
home.addEventListener('click',e=>{
 const a=e.target.closest('[data-hm]');
 if(a){const id=a.dataset.hm;
  if(id==='@game'){games();return}
  if(!id){toMain();return}
  hideHome();window.JFW_NAV&&window.JFW_NAV.show(id);return}
 const g=e.target.closest('[data-hmchat]');
 if(g){if(window.JFW_CHAT&&window.JFW_CHAT.ready){window.JFW_CHAT.open(g.dataset.hmchat)}else{hideHome();window.JFW_NAV&&window.JFW_NAV.show('group')}return}
});
$('hmMenu').onclick=()=>{const b=$('navBtn');if(b)b.click()};
$('hmCity').addEventListener('change',e=>{const cs=$('citySel');if(!cs)return;cs.value=e.target.value;cs.dispatchEvent(new Event('change',{bubbles:true}));cities()});
// ☰ 選單：在首頁上點了某一頁就把首頁收起來
document.addEventListener('click',e=>{
 if(e.target.closest('[data-hmhome]')){e.preventDefault();goHome();return}
 if(home.hidden)return;
 const g=e.target.closest('#navDrawer [data-navgo]');
 if(g){if(g.dataset.navgo)hideHome();else setTimeout(toMain,0)}
},true);
// 各頁上方「回地圖」：回到地圖那頁，不是回首頁
document.addEventListener('click',e=>{if(e.target.closest('[data-navclose]')&&history.state&&history.state.jfwNav&&fromHome)skipPop='main'},true);
addEventListener('jfw-nav-show',hideHome);
addEventListener('popstate',e=>{
 const st=e.state;
 if(skipPop){const m=skipPop;skipPop=false;if(m==='main'&&!st){try{history.pushState({jfwMain:1},'')}catch(x){}}return}
 if(!st&&fromHome&&!document.body.dataset.view)showHome();
});
// 推播通知點開聊天時，首頁和進站畫面收起來
if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='jfw-open'){hideHome();splash.hidden=true}});
// 各頁上方加「首頁」鈕，在「回地圖」旁邊
(function(){const t=$('navTop'),c=t&&t.querySelector('[data-navclose]');if(!c)return;const b=document.createElement('button');b.type='button';b.setAttribute('data-hmhome','');b.textContent='首頁';t.insertBefore(b,c)})();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!home.hidden)refresh()});
setInterval(()=>{if(!home.hidden){night();grp()}},60000);

// ---- 進站畫面 ----
const splash=document.createElement('div');splash.id='hmSplash';splash.hidden=true;
splash.innerHTML=rail+'<div class="hm-cl" style="left:36px;top:150px;width:88px;height:28px"></div><div class="hm-cl" style="right:34px;top:230px;width:96px;height:30px"></div><div class="hm-cl" style="right:34px;bottom:140px;width:70px;height:22px;border-radius:12px"></div>'+
 '<div class="hm-pl" aria-hidden="true">'+pilot+'</div><h1>JAPAN FREE<br>Walking</h1><p>日本自由行小幫手</p>'+
 '<button type="button" id="hmGo">出發！</button><small>醜萌怪、招財貓機長等角色 © JP Walking</small>';
document.body.appendChild(splash);

// 孩童可愛的合成音：往上滑的「咻」＋四聲高音叮＋亮晶晶（語音目前關掉，見下面 VOICE）
function jingle(){
 try{
  const A=window.AudioContext||window.webkitAudioContext;const a=new A();const out=a.createGain();out.gain.value=.9;out.connect(a.destination);
  const note=(f,t,d,type,v)=>{const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.05)};
  // iPhone 剛開的聲音一開始會被吃掉一小段，所以先 resume、整段晚 0.15 秒開始
  try{a.resume&&a.resume()}catch(e){}
  const t0=a.currentTime+.15;
  // 「咻～」：手機喇叭聽得清楚的頻段（約 700→2600Hz）往上滑 0.45 秒，再加一段往上掃的風聲
  const up=a.createOscillator(),ug=a.createGain();up.type='triangle';up.frequency.setValueAtTime(700,t0);up.frequency.exponentialRampToValueAtTime(2600,t0+.42);
  ug.gain.setValueAtTime(.0001,t0);ug.gain.exponentialRampToValueAtTime(.35,t0+.05);ug.gain.setValueAtTime(.35,t0+.3);ug.gain.exponentialRampToValueAtTime(.0001,t0+.46);up.connect(ug).connect(out);up.start(t0);up.stop(t0+.5);
  try{const n=a.createBuffer(1,Math.floor(a.sampleRate*.5),a.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
   const ns=a.createBufferSource(),bp=a.createBiquadFilter(),ng=a.createGain();ns.buffer=n;bp.type='bandpass';bp.Q.value=4;bp.frequency.setValueAtTime(900,t0);bp.frequency.exponentialRampToValueAtTime(4000,t0+.42);
   ng.gain.setValueAtTime(.0001,t0);ng.gain.exponentialRampToValueAtTime(.5,t0+.08);ng.gain.exponentialRampToValueAtTime(.0001,t0+.46);ns.connect(bp).connect(ng).connect(out);ns.start(t0);ns.stop(t0+.5)}catch(e){}
  const t1=t0+.42;
  [1047,1319,1568,2093].forEach((f,i)=>{const t=t1+i*.09;note(f,t,.35,'sine',.2);note(f*2,t,.18,'triangle',.05)});
  [2637,3136,3520].forEach((f,i)=>note(f,t1+.42+i*.05,.25,'sine',.06));
  setTimeout(()=>{try{a.close()}catch(e){}},3000);
 }catch(e){}
 // 語音「Japan Free Walking」2027-01-02 照 Melvin 的話先關掉（不夠自然）；要加回來把 VOICE 改成 true
 const VOICE=false;
 if(VOICE)try{
  const ss=window.speechSynthesis;if(!ss)return;
  ss.cancel();const w=new SpeechSynthesisUtterance(' ');w.volume=0;ss.speak(w); // iPhone：在按下的當下先開通語音
  // 語音：照 Melvin 示範的念法（2027-01-02 錄音只拿來量音調，不放進網站）：
  // 「Ja-PAN」重音在 pan、頓一下；「Free」拉長、音高持平；「Wal」高，「king」往下收。整句用孩童般的高音。
  setTimeout(()=>{try{
   const vs=ss.getVoices().filter(v=>/^en/i.test(v.lang)),p=vs.find(v=>/junior|child|kid|samantha|karen|female|zira/i.test(v.name));
   const say=(t,pi,ra)=>{const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.pitch=pi;u.rate=ra;u.volume=1;if(p)u.voice=p;ss.speak(u)};
   say('Japan',1.7,.95);say('Free',1.8,.6);say('Walking.',1.7,.8);
  }catch(e){}},900);
 }catch(e){}
}
$('hmGo').onclick=()=>{jingle();showHome();splash.classList.add('out');setTimeout(()=>{splash.hidden=true;splash.classList.remove('out')},380)};

window.JFW_HOME={show:goHome,hide:hideHome};
if(!skip){refresh();splash.hidden=false;setTimeout(()=>{try{$('hmGo').focus({preventScroll:true})}catch(e){}},50)}
})();
