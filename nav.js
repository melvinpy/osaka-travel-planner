// JAPAN FREE Walking：左上角 ☰ 選單。
// 地圖和推薦景點常駐；「我的行程」以下的功能（群組、旅費記帳、機場交通…）收進選單，點哪個就只打開那一頁。
// 不搬動任何元素，只用 body[data-view] 切換顯示，所以各功能原本的程式不用改。
(function(){
'use strict';
const $=i=>document.getElementById(i);
const ICO={"home": "<path d='M3.5 11 12 4l8.5 7'/><path d='M5.5 9.5V20h13V9.5'/><path d='M10 20v-5.5h4V20'/>","afac": "<path d='M4 20.5V9l8-5 8 5v11.5'/><path d='M4 13h16M4 17h16'/><path d='M10 20.5v-3h4v3'/>","flight": "<path d='M21 15.5v-1.8l-8-5V4a1.5 1.5 0 0 0-3 0v4.7l-8 5v1.8l8-2.4v4.6l-2 1.5V21l3.5-1 3.5 1v-1.8l-2-1.5v-4.6z'/>","map": "<path d='M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z'/><path d='M9 4v13.5M15 6.5V20'/>", "plan": "<circle cx='6' cy='18' r='2'/><circle cx='18' cy='6' r='2'/><path d='M8 18h7.5a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6H16'/>", "group": "<circle cx='9' cy='8' r='3.2'/><path d='M3 19.5c.6-3.3 3-5.2 6-5.2s5.4 1.9 6 5.2'/><path d='M15.5 5.2a3 3 0 0 1 0 5.6'/><path d='M17.5 14.6c1.8.6 3 2.4 3.5 4.9'/>", "budget": "<path d='M4 8V7.5A2.5 2.5 0 0 1 6.5 5H17v2.5'/><rect x='4' y='7.5' width='16' height='12' rx='2.5'/><path d='M20 11.5h-3.5a2 2 0 0 0 0 4H20'/>", "diary": "<path d='M6 3.5h11.5A1.5 1.5 0 0 1 19 5v15.5H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 1-2z'/><path d='M5 18.5a2 2 0 0 1 2-2h12'/><path d='M9 8h6M9 11h4'/>", "airport": "<path d='M2.5 15.5l19-7.5c.8-.3 1.3.8.6 1.3L9 18H5.5z'/><path d='M8 11.5L5 7h2.5l5 3'/><path d='M3 21h18'/>", "chat": "<path d='M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17A2.5 2.5 0 0 1 4 14.5z'/><path d='M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01' stroke-width='2.6'/>", "vis": "<path d='M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z'/><path d='M9.3 10l1.9 1.9 3.6-3.6'/>", "order": "<circle cx='12' cy='12.5' r='5'/><path d='M3 4v4.5a1.5 1.5 0 0 0 3 0V4M4.5 9v11'/><path d='M21 4c-1.7 0-2.5 2-2.5 5v2.5H21M21 4v16'/>", "exp": "<path d='M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z'/><path d='M9.5 7.5l2.5 3 2.5-3M12 10.5v5.5M9.8 12h4.4M9.8 14h4.4'/>"};
// 線條圖示：自己畫的，24×24、線寬 1.8、圓角端點，顏色跟著文字（currentColor），深色模式也看得清楚
const svg=k=>'<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+ICO[k]+'</svg>';
const SECS=[['plan','plan','我的行程'],['group','group','群組'],['budget','budget','旅費記帳'],['diary','diary','旅行日記'],['flight','flight','飛行中'],['airport','airport','機場交通'],['afac','afac','機場設施導航']];
const CHAT=[['group','chat','群組聊天'],['vis','vis','去過的點'],['order','order','點餐'],['exp','exp','群組費用']];
const css=document.createElement('style');
css.textContent=
'#navBtn{position:fixed;left:10px;top:calc(var(--tmh,0px) + 10px + env(safe-area-inset-top));z-index:1060;width:46px;height:46px;min-height:46px;padding:0;border-radius:12px;font-size:22px;line-height:1;background:var(--bg);border:1px solid var(--line);box-shadow:0 2px 10px #0002;color:var(--ink)}'+
'header{padding-left:68px!important}'+
'.navsec{display:none!important}'+
'body[data-view] .navsec.navon{display:block!important;position:fixed;z-index:1050;top:calc(var(--tmh,0px) + 62px + env(safe-area-inset-top));left:0;right:0;bottom:0;margin:0!important;overflow-y:auto;-webkit-overflow-scrolling:touch;background:var(--bg);border-top:0!important;padding:14px 16px calc(96px + env(safe-area-inset-bottom))}'+
'#navTop{display:none;position:fixed;z-index:1055;left:0;right:0;top:var(--tmh,0px);height:calc(62px + env(safe-area-inset-top));box-sizing:border-box;align-items:center;gap:8px;padding:env(safe-area-inset-top) 12px 0 68px;background:var(--bg);border-bottom:1px solid var(--line)}'+
'body[data-view] #navTop{display:flex}#navTop b{flex:1;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#navTop button{min-height:40px;padding:0 12px}'+
'@media(min-width:900px){body[data-view] .navsec.navon,body[data-view] #navTop{left:auto;width:min(560px,50vw);border-left:1px solid var(--line);box-shadow:-6px 0 24px #0002}body[data-view] #navTop{padding-left:12px}}'+
'#navDrawer{position:fixed;inset:0;z-index:1250;background:rgba(0,0,0,.35)}#navDrawer[hidden]{display:none}'+
'#navDrawer .dw{position:absolute;left:0;top:0;bottom:0;width:min(300px,84vw);background:var(--bg);color:var(--ink);padding:calc(14px + env(safe-area-inset-top)) 12px calc(14px + env(safe-area-inset-bottom));overflow-y:auto;box-shadow:6px 0 24px #0003}'+
'#navDrawer .dh{display:flex;align-items:center;justify-content:space-between;margin:0 4px 10px}#navDrawer .dh b{font-size:18px}'+
'#navDrawer .it{display:flex;align-items:center;gap:12px;width:100%;text-align:left;min-height:52px;padding:0 12px;margin-bottom:6px;border-radius:12px;font-size:17px;background:var(--panel);border:1px solid var(--line);color:var(--ink)}'+
'#navDrawer .it.on{border-color:var(--blue);box-shadow:inset 0 0 0 1px var(--blue)}#navDrawer .it span{width:26px;height:26px;flex:none;display:grid;place-items:center;color:var(--ink)}#navDrawer .it span svg{width:24px;height:24px;display:block}#navDrawer .it.on span{color:var(--blue)}'+
'#navDrawer .sub{font-size:13px;color:var(--mute);margin:14px 6px 6px}';
document.head.appendChild(css);

const btn=document.createElement('button');btn.id='navBtn';btn.type='button';btn.setAttribute('aria-label','打開選單');btn.setAttribute('aria-haspopup','true');btn.textContent='☰';
document.body.appendChild(btn);
const top=document.createElement('div');top.id='navTop';top.innerHTML='<b></b><button type="button" data-navclose>回地圖</button>';document.body.appendChild(top);
const dr=document.createElement('div');dr.id='navDrawer';dr.hidden=true;document.body.appendChild(dr);

function mark(){
 SECS.forEach(([id])=>{const s=$(id);if(s)s.classList.add('navsec')});
}
function cur(){return document.body.dataset.view||''}
function show(id,push){
 mark();const s=$(id);if(!s)return;
 document.querySelectorAll('.navsec.navon').forEach(x=>x!==s&&x.classList.remove('navon'));
 s.classList.add('navon');document.body.dataset.view=id;s.scrollTop=0;
 const L=SECS.find(x=>x[0]==id);top.firstChild.textContent=L?L[2]:'';
 try{dispatchEvent(new Event('jfw-nav-show'))}catch(e){}
 if(push!==false){try{if(history.state&&history.state.jfwNav)history.replaceState({jfwNav:id},'');else history.pushState({jfwNav:id},'')}catch(e){}}
}
function hide(fromPop){
 if(!cur())return;
 document.querySelectorAll('.navsec.navon').forEach(x=>x.classList.remove('navon'));delete document.body.dataset.view;
 if(!fromPop){try{if(history.state&&history.state.jfwNav)history.back()}catch(e){}}
}
function openDrawer(){
 mark();const v=cur(),chat=window.JFW_CHAT&&window.JFW_CHAT.ready;
 dr.innerHTML='<div class="dw" role="dialog" aria-label="選單"><div class="dh"><b>選單</b><button type="button" data-navx aria-label="關閉選單">✕</button></div>'+
  (window.JFW_HOME?'<button type="button" class="it" data-hmhome><span>'+svg('home')+'</span>首頁</button>':'')+
  '<button type="button" class="it'+(v?'':' on')+'" data-navgo=""><span>'+svg('map')+'</span>地圖和推薦景點</button>'+
  SECS.filter(([id])=>$(id)).map(([id,ic,l])=>'<button type="button" class="it'+(v==id?' on':'')+'" data-navgo="'+id+'"><span>'+svg(ic)+'</span>'+l+'</button>').join('')+
  (chat?'<p class="sub">群組聊天裡的功能</p>'+CHAT.map(([k,ic,l])=>'<button type="button" class="it" data-navchat="'+k+'"><span>'+svg(ic)+'</span>'+l+'</button>').join(''):'<p class="sub">加入或建立群組後，這裡還會有群組聊天、去過的點、點餐和群組費用。</p>')+
  '</div>';
 dr.hidden=false;btn.setAttribute('aria-expanded','true');
 const f=dr.querySelector('.it.on')||dr.querySelector('.it');f&&f.focus();
}
function closeDrawer(){dr.hidden=true;btn.setAttribute('aria-expanded','false')}
btn.addEventListener('click',()=>dr.hidden?openDrawer():closeDrawer());
dr.addEventListener('click',e=>{
 if(e.target===dr||e.target.closest('[data-navx]')){closeDrawer();return}
 const g=e.target.closest('[data-navgo]');if(g){closeDrawer();const id=g.dataset.navgo;if(id)show(id);else hide();return}
 const c=e.target.closest('[data-navchat]');if(c){closeDrawer();hide();window.JFW_CHAT&&window.JFW_CHAT.open(c.dataset.navchat);return}
});
document.addEventListener('click',e=>{if(e.target.closest('[data-navclose]'))hide()});
document.addEventListener('keydown',e=>{if(e.key=='Escape'){if(!dr.hidden)closeDrawer();else if(cur()&&!document.querySelector('dialog[open]'))hide()}});
window.addEventListener('popstate',e=>{const id=e.state&&e.state.jfwNav;if(id)show(id,false);else hide(true)});

// 各功能原本「捲到某一段」的地方（例如區域的「機場交通」、邀請連結打開群組），改成打開那一頁
const orig=Element.prototype.scrollIntoView;
Element.prototype.scrollIntoView=function(o){
 try{const s=this.closest&&this.closest('.navsec');if(s&&!s.classList.contains('navon'))show(s.id)}catch(e){}
 return orig.apply(this,arguments);
};

// 集合倒數列在最上面時，選單按鈕和打開的頁面往下讓
let last=-1;
function tm(){const b=$('tmBar'),h=b&&!b.hidden?b.offsetHeight:0;if(h!==last){last=h;document.documentElement.style.setProperty('--tmh',h+'px')}}
setInterval(tm,500);tm();
mark();
window.JFW_NAV={show,hide};
})();
