// JAPAN FREE Walking：左上角 ☰ 選單。
// 地圖和推薦景點常駐；「我的行程」以下的功能（群組、旅費記帳、機場交通…）收進選單，點哪個就只打開那一頁。
// 不搬動任何元素，只用 body[data-view] 切換顯示，所以各功能原本的程式不用改。
(function(){
'use strict';
const $=i=>document.getElementById(i);
const SECS=[['plan','🗺️','我的行程'],['group','👥','群組'],['budget','💰','旅費記帳'],['airport','✈️','機場交通']];
const CHAT=[['group','💬','群組聊天'],['vis','📍','去過的點'],['order','🍽️','點餐'],['exp','💴','群組費用']];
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
'#navDrawer .it.on{border-color:var(--blue);box-shadow:inset 0 0 0 1px var(--blue)}#navDrawer .it span{font-size:20px;width:26px;text-align:center}'+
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
  '<button type="button" class="it'+(v?'':' on')+'" data-navgo=""><span>🗾</span>地圖和推薦景點</button>'+
  SECS.filter(([id])=>$(id)).map(([id,ic,l])=>'<button type="button" class="it'+(v==id?' on':'')+'" data-navgo="'+id+'"><span>'+ic+'</span>'+l+'</button>').join('')+
  (chat?'<p class="sub">群組聊天裡的功能</p>'+CHAT.map(([k,ic,l])=>'<button type="button" class="it" data-navchat="'+k+'"><span>'+ic+'</span>'+l+'</button>').join(''):'<p class="sub">加入或建立群組後，這裡還會有群組聊天、去過的點、點餐和群組費用。</p>')+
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
