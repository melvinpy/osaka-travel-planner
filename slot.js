// JAPAN FREE Walking：飛行中「遊戲」— 拉霸（單人）
// 遊戲選單按「拉霸」才載入。3 輪 × 3 排、5 條線（3 橫＋2 斜）。只是遊戲分數，沒有錢、不能買也不能換。
// 分數只存在這支手機（localStorage jfw_slot），跟大老二、十三支的分數分開；不上 Supabase、不用登入。
// 圖案：Melvin 的 11 隻醜萌怪（slot/m0–m10.webp，直接從他給的六視圖正面切下來，沒有重畫）、招財貓機長（首頁 .jp-pilot 原版 SVG）、百搭（遊戲裡的醜萌怪牌背）。
// 角色版權：招財貓機長、醜萌怪和牌背的設計 © 2026 melvinpy，保留所有權利。不在 LICENSE 的非商業授權範圍內，未經作者書面同意，任何人不得使用、複製、修改或改作。詳見 NOTICE.md。
(function(){
'use strict';
const $=id=>document.getElementById(id);
// ---------- 倍數表（要調難度只改這裡；tests/slot-rtp.test.cjs 會算長期回收率） ----------
// w：每一格出現的權重；pay：一條線三個一樣時，給這條線押注的幾倍（每次押注平均分給 5 條線）
// 百搭可以代替任何萌怪（不能代替機長）；三個百搭照百搭的倍數；三個機長是頭獎
const SYM=[
 {k:'m0',w:10,pay:31},{k:'m1',w:10,pay:31},{k:'m2',w:10,pay:31},{k:'m3',w:10,pay:31},
 {k:'m4',w:7,pay:56},{k:'m5',w:7,pay:56},{k:'m6',w:7,pay:56},{k:'m7',w:7,pay:56},
 {k:'m8',w:5,pay:105},{k:'m9',w:5,pay:105},{k:'m10',w:5,pay:105},
 {k:'wild',w:3,pay:100},{k:'cap',w:2,pay:500}];
const WILD=11,CAP=12,TOT=SYM.reduce((a,s)=>a+s.w,0);
const LINES=[[[0,0],[1,0],[2,0]],[[0,1],[1,1],[2,1]],[[0,2],[1,2],[2,2]],[[0,0],[1,1],[2,2]],[[0,2],[1,1],[2,0]]]; // [輪, 排]
const BETS=[10,20,50],START=1000,GIFT=500;
function draw(rnd){let r=(rnd||Math.random)()*TOT;for(let i=0;i<SYM.length;i++){r-=SYM[i].w;if(r<0)return i}return 0}
function spinGrid(rnd){return [0,1,2].map(()=>[0,1,2].map(()=>draw(rnd)))} // grid[輪][排]
function lineWin(a){ // 一條線的三格 → 中了哪個圖案（-1 沒中）
 if(a.every(x=>x===CAP))return CAP;if(a.some(x=>x===CAP))return -1;
 const m=a.filter(x=>x!==WILD);if(!m.length)return WILD;return m.every(x=>x===m[0])?m[0]:-1}
function score(g,bet){const per=bet/LINES.length;const wins=[];let tot=0;
 LINES.forEach((L,li)=>{const s=lineWin(L.map(([r,c])=>g[r][c]));if(s>=0){const p=Math.round(SYM[s].pay*per);wins.push({li,s,p});tot+=p}});return {wins,tot}}
const ENGINE={SYM,LINES,spinGrid,score,lineWin,TOT};
if(typeof module!=='undefined'&&module.exports){module.exports=ENGINE;return}

// ---------- 錢包（只在這支手機） ----------
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
function load(){try{const o=JSON.parse(localStorage.getItem('jfw_slot')||'null');if(o&&typeof o.p=='number')return o}catch(e){}return {p:START,gift:''}}
function save(){try{localStorage.setItem('jfw_slot',JSON.stringify(W))}catch(e){}}
let W=load();

// ---------- 畫面 ----------
const css=document.createElement('style');
css.textContent=
'#bdg .slw{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;padding:10px 10px calc(env(safe-area-inset-bottom,0px) + 12px);height:100%;box-sizing:border-box;overflow:auto}'+
'#bdg .slm{position:relative;width:min(calc(100vw - 76px),350px);margin-right:30px;background:#7a4fb0;border-radius:26px;padding:16px 14px 14px;box-shadow:0 10px 0 #5a3690,0 18px 30px rgba(0,0,0,.45),inset 0 0 0 4px #fff;'+
 'background-image:radial-gradient(#9b74d6 2.2px,transparent 2.6px);background-size:22px 22px}'+
'#bdg .slh{display:flex;align-items:center;justify-content:center;gap:10px;margin:-4px 0 10px}#bdg .slh b{font-size:22px;letter-spacing:2px;color:#fff;text-shadow:0 2px 0 #3a1a5a}'+
'#bdg .sle{width:40px;height:40px;border-radius:50%;background:#9be36a;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 0 #3a1a5a}#bdg .sle i{width:20px;height:20px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center}#bdg .sle i:after{content:"";width:9px;height:9px;border-radius:50%;background:#1b1b1b;transform:translate(1px,1px)}'+
'#bdg .slr{position:relative;display:flex;gap:6px;background:#2a1640;border-radius:16px;padding:6px}'+
'#bdg .slc{position:relative;flex:1;height:calc(var(--cell) * 3);overflow:hidden;border-radius:10px;background:#fffaf0;isolation:isolate;-webkit-mask-image:-webkit-radial-gradient(white,black)}'+
'#bdg .sls{position:absolute;left:0;right:0;top:0}'+
'#bdg .slx{height:var(--cell);display:flex;align-items:center;justify-content:center}#bdg .slx>*{width:86%;height:86%;object-fit:contain;display:block}'+
'#bdg .slx.win>*{animation:slHop .5s ease-in-out 3}@keyframes slHop{50%{transform:translateY(-10%) scale(1.08)}}'+
'#bdg .slx .wild{position:relative}#bdg .slx .wild b{position:absolute;left:50%;bottom:4%;transform:translateX(-50%);background:#fff;color:#7a4fb0;font-size:12px;padding:0 6px;border-radius:6px;white-space:nowrap}'+
'#bdg .sll{position:absolute;inset:6px;pointer-events:none}#bdg .sll line{stroke:#ffd24a;stroke-width:5;stroke-linecap:round;filter:drop-shadow(0 0 3px #ffb400)}'+
'#bdg .slk{position:absolute;right:-30px;top:46px;width:26px;height:150px;cursor:pointer;touch-action:none}#bdg .slk i{position:absolute;left:10px;top:24px;width:7px;height:110px;border-radius:4px;background:linear-gradient(90deg,#9aa4b2,#e8edf3,#9aa4b2);transform-origin:50% 100%;transition:transform .25s}'+
'#bdg .slk b{position:absolute;left:0;top:0;width:26px;height:26px;border-radius:50%;background:#e6261f;box-shadow:inset -3px -3px 0 rgba(0,0,0,.25);transition:transform .25s}#bdg .slk.pull i{transform:scaleY(-.35)}#bdg .slk.pull b{transform:translateY(122px)}'+
'#bdg .slb{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:12px;color:#fff}#bdg .slb .pt{font-size:15px;font-weight:800;color:#ffe9a6}#bdg .slb .wn{font-size:14px;font-weight:800;min-height:20px}'+
'#bdg .slbt{display:flex;gap:6px;margin-top:10px}#bdg .slbt button{flex:1;min-height:40px}#bdg .slbt .bet.on{background:#ffd24a;color:#3a2a05}'+
'#bdg .slgo{display:flex;gap:8px;margin-top:8px;width:min(calc(100vw - 24px),390px)}#bdg .slgo button{flex:1;min-height:48px;font-size:17px}#bdg .slgo button:disabled{opacity:.45}#bdg .slgo[hidden]{display:none}'+
'#bdg .slpay{width:min(calc(100vw - 24px),390px);margin-top:10px;font-size:12px;line-height:1.5;background:rgba(40,24,12,.72);border-radius:12px;padding:8px 10px}#bdg .slpay summary{cursor:pointer;font-weight:700;font-size:13px}'+
'#bdg .slpay .pr{display:flex;flex-wrap:wrap;gap:6px 10px;margin-top:6px}#bdg .slpay .pr span{display:flex;align-items:center;gap:3px}#bdg .slpay .pr img,#bdg .slpay .pr svg{width:26px;height:26px;object-fit:contain}#bdg .slpay .pr .wild{display:inline-block;width:19px;height:26px;position:relative}#bdg .slpay .pr .wild b{display:none}'+
'#bdg .slcoin{position:absolute;inset:0;z-index:6;pointer-events:none;overflow:hidden}#bdg .slcoin i{position:absolute;top:-30px;width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff6b0,#ffd24a 45%,#d9a400);box-shadow:inset 0 0 0 2px #b88a00;animation:slFall linear forwards}'+
'@keyframes slFall{to{transform:translateY(110vh) rotate(720deg)}}'+
'#bdg .sltop{align-self:stretch;display:flex;justify-content:space-between;margin-bottom:8px}#bdg .sltop .slback{margin:0}#bdg .sltop button{min-height:34px!important;font-size:13px;background:rgba(40,24,12,.72)!important;color:#fff}'+
'#bdg .sl3{position:relative;width:min(calc(100vw - 16px),400px);aspect-ratio:400/520;margin:-4px 0 0}#bdg .sl3t{min-height:20px;margin:2px 0 4px;color:#fff;font-size:14px;font-weight:800;text-shadow:0 1px 2px rgba(0,0,0,.6);text-align:center}#bdg .sl3 canvas{display:block;width:100%;height:100%}#bdg .sl3 .sll{inset:0;width:100%;height:100%}'+
'#bdg .slm.d3{display:none}'+
'#bdg .slback{min-height:34px!important;font-size:13px;background:rgba(40,24,12,.72)!important;color:#fff}';
document.head.appendChild(css);
let host=null,api=null,busy=false,auto=0,bet=BETS[0],grid=null,timers=[];
const S3V='slot3d.js?v=3';
const BKA='<rect width="22" height="31" rx="3" fill="#7a4fb0"/><g fill="#9b74d6"><circle cx="4" cy="4" r="1.1"/><circle cx="11" cy="4" r="1.1"/><circle cx="18" cy="4" r="1.1"/><circle cx="4" cy="27" r="1.1"/><circle cx="11" cy="27" r="1.1"/><circle cx="18" cy="27" r="1.1"/><circle cx="4" cy="15.5" r="1.1"/><circle cx="18" cy="15.5" r="1.1"/></g><circle cx="11" cy="15.5" r="6.6" fill="#9be36a"/><circle cx="11" cy="13.8" r="3.1" fill="#fff"/><circle cx="11.7" cy="14.4" r="1.4" fill="#1b1b1b"/><rect x="7.6" y="18" width="6.8" height="2.1" rx=".6" fill="#3a1a10"/><rect x="8.6" y="18" width="1.3" height="1" fill="#fff"/><rect x="12.1" y="18" width="1.3" height="1" fill="#fff"/>';
function symHTML(i){const s=SYM[i];
 if(i===CAP)return '<svg viewBox="8 -2 56 42" aria-label="招財貓機長">'+(api.PIL||'')+'</svg>';
 if(i===WILD)return '<span class="wild"><svg viewBox="0 0 22 31" aria-label="百搭" style="width:100%;height:100%">'+BKA+'</svg><b>百搭</b></span>';
 return '<img src="slot/'+s.k+'.webp" alt="" draggable="false">'}
function cellPx(){const m=host.querySelector('.slm');return Math.floor(((m?m.clientWidth:340)-28-12-12)/3)}
function render(){drop3d();
 host.innerHTML=api.bg()+'<div class="slw"><div class="sltop"><button type="button" class="slback sec" id="slBack">← 換遊戲</button><button type="button" class="sec" id="slSnd"></button></div>'+
  '<div class="sl3" id="sl3" hidden><svg class="sll" id="sl3L"></svg></div><div class="sl3t" id="sl3T" hidden></div><div class="slm" id="slM"><div class="slh"><span class="sle"><i></i></span><b>醜萌拉霸</b><span class="sle"><i></i></span></div>'+
  '<div class="slr" id="slR">'+[0,1,2].map(r=>'<div class="slc"><div class="sls" id="slS'+r+'"></div></div>').join('')+'<svg class="sll" id="slL"></svg></div>'+
  '<div class="slk" id="slK" role="button" aria-label="拉桿"><i></i><b></b></div>'+
  '<div class="slb"><span class="pt" id="slP"></span><span class="wn" id="slW"></span></div>'+
  '<div class="slbt">'+BETS.map(b=>'<button type="button" class="sec bet'+(b===bet?' on':'')+'" data-b="'+b+'">押 '+b+'</button>').join('')+'</div></div>'+
  '<div class="slgo"><button type="button" class="pri" id="slGo">轉</button><button type="button" class="sec" id="slAuto">自動轉 10 次</button></div>'+
  '<div class="slgo" id="slGiftRow" hidden><button type="button" class="pri" id="slGift">分數不夠了，領今天的 '+GIFT+' 分</button></div>'+
  '<details class="slpay"><summary>怎麼算分</summary>每次押注平均分給 5 條線（3 橫、2 斜）。一條線三個一樣就中，給這條線押注的倍數：<div class="pr">'+
  [0,4,8,WILD,CAP].map(i=>{const grp=i===0?'m0–m3':i===4?'m4–m7':i===8?'m8–m10':'';const imgs=i<WILD?[...Array(i===8?3:4).keys()].map(k=>symHTML(i+k)).join(''):symHTML(i);return '<span>'+imgs+(i===WILD?' 百搭':'')+' ×'+SYM[i].pay+'</span>'}).join('')+
  '</div>百搭可以代替任何萌怪，不能代替機長；三個機長是頭獎。只是遊戲分數，沒有錢，跟大老二、十三支的分數分開，只存在這支手機。分數不夠時每天可以領一次 '+GIFT+' 分。</div></details></div>';
 const c=cellPx();host.querySelector('.slr').style.setProperty('--cell',c+'px');
 if(!grid)grid=spinGrid();[0,1,2].forEach(r=>{$('slS'+r).innerHTML=grid[r].map(i=>'<div class="slx">'+symHTML(i)+'</div>').join('')});
 $('slBack').onclick=()=>{stop();api.back()};
 host.querySelectorAll('.bet').forEach(b=>b.onclick=()=>{if(busy)return;bet=+b.dataset.b;host.querySelectorAll('.bet').forEach(x=>x.classList.toggle('on',x===b));if(S3)S3.setBet(BETS.indexOf(bet));ui()});
 $('slSnd').onclick=()=>{SND.mute=!SND.mute;try{localStorage.setItem('jfw_slot_mute',SND.mute?'1':'')}catch(e){}sndBtn();if(!SND.mute)SND.tone(880,.08,'sine',.15)};sndBtn();
 $('slGo').onclick=()=>spin();$('slK').onclick=()=>spin();
 $('slAuto').onclick=()=>{if(auto){auto=0;ui();return}auto=10;ui();if(!busy)spin()};
 $('slGift').onclick=()=>{if(W.gift===today())return;W.p+=GIFT;W.gift=today();save();say('領到 '+GIFT+' 分');ui()};
 api.parade();ui();try3d()}
// ---------- 音效（Web Audio 自己合成，沒有音檔） ----------
const SND={mute:(()=>{try{return localStorage.getItem('jfw_slot_mute')==='1'}catch(e){return false}})(),ac:null,run:null,
 ctx(){if(this.mute)return null;try{if(!this.ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;this.ac=new A()}if(this.ac.state==='suspended')this.ac.resume()}catch(e){return null}return this.ac},
 tone(f,d,type,vol,at,slide){const a=this.ctx();if(!a)return;const t=a.currentTime+(at||0),o=a.createOscillator(),g=a.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+d);
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol||.12,t+.01);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.02)},
 noise(d,vol,at,hp){const a=this.ctx();if(!a)return;const t=a.currentTime+(at||0),n=Math.floor(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*(1-i/n);
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=b;f.type='highpass';f.frequency.value=hp||800;g.gain.value=vol||.2;s.connect(f).connect(g).connect(a.destination);s.start(t)},
 pull(){this.noise(.12,.25,0,1500);this.tone(180,.18,'square',.08,.02,90);this.hush();const a=this.ctx();if(!a)return;let k=0;this.live=[1,1,1];
  this.run=setInterval(()=>{const on=this.live.filter(Boolean).length;if(!on){this.hush();return}this.tone(520+(k++%3)*60,.03,'square',.03+.01*on)},70)},
 stop(r){if(this.live)this.live[r]=0;this.tone(140,.12,'triangle',.22);this.noise(.05,.15,0,2500)},
 hush(){if(this.run){clearInterval(this.run);this.run=null}},
 win(){[523,659,784,1047].forEach((f,i)=>this.tone(f,.16,'square',.09,i*.09))},
 jackpot(){const m=[523,659,784,1047,784,1047,1319,1568];m.forEach((f,i)=>this.tone(f,.2,'square',.1,i*.12));for(let i=0;i<14;i++)this.tone(1800+Math.random()*1400,.08,'sine',.05,1+i*.09)}};
// ---------- 3D 機台（slot3d.js；沒有 WebGL2 或載入失敗就用 2D） ----------
let S3=null,s3st=0,IMG=null;
const has3d=()=>{try{return !/[?&]slot2d=1/.test(location.search)&&!!document.createElement('canvas').getContext('webgl2')}catch(e){return false}};
function loadImgs(){if(IMG)return IMG;const ld=src=>new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);im.src=src});
 const svg=(vb,body,w,h)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+vb+'" width="'+w+'" height="'+h+'">'+body+'</svg>');
 IMG=Promise.all(SYM.map((s,i)=>i===WILD?ld(svg('0 0 22 31',BKA,220,310)):i===CAP?ld(svg('8 -2 56 42',api.PIL||'',560,420)):ld('slot/'+s.k+'.webp')));return IMG}
function try3d(){if(s3st<0||!has3d())return;const box=$('sl3');if(!box)return;
 Promise.all([import('./'+S3V),loadImgs()]).then(([m,ims])=>{if(!host||!host.isConnected||$('sl3')!==box)return;
  box.hidden=false;$('slM').classList.add('d3');
  S3=m.createSlot3D(box,{img:i=>ims[i],rand:()=>draw()});S3.setGrid(grid);S3.setBet(BETS.indexOf(bet));s3st=1;$('sl3T').hidden=false;ui();
  const cv=box.querySelector('canvas');if(cv){box.insertBefore(cv,box.firstChild);cv.addEventListener('click',e=>{const b=box.getBoundingClientRect();const h=S3&&S3.hit(e.clientX-b.left,e.clientY-b.top);if(!h)return;if(h.lever)spin();else if(h.bet!=null&&!busy){bet=BETS[h.bet];host.querySelectorAll('.bet').forEach(x=>x.classList.toggle('on',+x.dataset.b===bet));S3.setBet(h.bet);SND.tone(660,.06,'square',.08);ui()}})}
 }).catch(()=>{s3st=-1;S3=null;if(box){box.hidden=true}const m=$('slM');m&&m.classList.remove('d3')})}
function drop3d(){if(S3){try{S3.dispose()}catch(e){}S3=null}}
function sndBtn(){const b=$('slSnd');if(b)b.textContent=SND.mute?'聲音：關':'聲音：開'}
function say(t,short){const e=$('slW');if(e)e.textContent=t||'';if(S3){S3.setMsg(short!=null?short:(t&&t.length<=4?t:''));const x=$('sl3T');if(x)x.textContent=t||''}}
function ui(){if(!$('slP'))return;$('slP').textContent='分數 '+W.p.toLocaleString('en-US');if(S3)S3.setScore('分數 '+W.p.toLocaleString('en-US'));
 const poor=W.p<bet;$('slGo').disabled=busy||poor;$('slAuto').textContent=auto?'停止（剩 '+auto+' 次）':'自動轉 10 次';$('slAuto').disabled=!auto&&(busy||poor);
 const can=W.p<BETS[0]&&W.gift!==today();$('slGiftRow').hidden=!can;
 if(W.p<BETS[0]&&!can&&!busy)say('今天的分數領過了，明天再來');else if(poor&&!busy&&W.p>=BETS[0])say('分數不夠押 '+bet+'，改押小一點')}
function spin(){
 if(busy||!host)return;if(W.p<bet){auto=0;ui();return}
 busy=true;W.p-=bet;save();say('');clearLines();
 const k=$('slK');k.classList.add('pull');timers.push(setTimeout(()=>k&&k.classList.remove('pull'),300));
 const g=spinGrid(),c=cellPx(),grid0=grid||[];grid=g;SND.pull();
 [0,1,2].forEach(r=>{const S=$('slS'+r),n=14+r*6,strip=[];for(let i=0;i<n;i++)strip.push(draw());
  const cur=grid0[r]||[];const top=g[r].concat(strip).concat(cur);
  S.style.transition='none';S.innerHTML=top.map(i=>'<div class="slx">'+symHTML(i)+'</div>').join('');S.style.transform='translateY(-'+(n+3)*c+'px)';S.offsetHeight;
  const dur=900+r*350;S.style.transition='transform '+dur+'ms cubic-bezier(.25,.75,.3,1)';S.style.transform='translateY(0)';
  timers.push(setTimeout(()=>SND.stop(r),dur))});
 if(S3)S3.spin(g,[0,1,2].map(r=>900+r*350));
 ui();
 timers.push(setTimeout(()=>{[0,1,2].forEach(r=>{const S=$('slS'+r);if(!S)return;S.style.transition='none';S.style.transform='translateY(0)';while(S.children.length>3)S.lastChild.remove()});
  const res=score(g,bet);W.p+=res.tot;save();
  if(res.tot){showLines(res.wins);if(S3)S3.win();say(res.wins.some(w=>w.s===CAP)?'頭獎！三個機長 +'+res.tot:'中了 '+res.wins.length+' 條線 +'+res.tot,'+'+res.tot);if(res.wins.some(w=>w.s===CAP)){coins();SND.jackpot()}else SND.win()}else say('沒中');
  busy=false;if(auto){auto--;if(auto&&W.p>=bet){ui();timers.push(setTimeout(spin,res.tot?1500:700));return}auto=0}ui()},900+2*350+80))}
function clearLines(){const L=$('slL');if(L)L.innerHTML='';const L3=$('sl3L');if(L3)L3.innerHTML='';host&&host.querySelectorAll('.slx.win').forEach(e=>e.classList.remove('win'))}
function showLines(wins){if(S3){const L=$('sl3L'),B=$('sl3');if(!L||!B)return;L.setAttribute('viewBox','0 0 '+B.clientWidth+' '+B.clientHeight);
  L.innerHTML=wins.map(x=>{const P=LINES[x.li].map(([r,c])=>S3.screen(r,c));return '<line x1="'+P[0].x+'" y1="'+P[0].y+'" x2="'+P[2].x+'" y2="'+P[2].y+'"/>'}).join('');return}
 const L=$('slL'),R=$('slR');if(!L||!R)return;const w=R.clientWidth-12,h=R.clientHeight-12,cw=(w-12)/3;L.setAttribute('viewBox','0 0 '+w+' '+h);
 const pt=(r,c)=>[r*(cw+6)+cw/2,c*h/3+h/6];
 L.innerHTML=wins.map(x=>{const P=LINES[x.li].map(([r,c])=>pt(r,c));return '<line x1="'+P[0][0]+'" y1="'+P[0][1]+'" x2="'+P[2][0]+'" y2="'+P[2][1]+'"/>'}).join('');
 wins.forEach(x=>LINES[x.li].forEach(([r,c])=>{const e=$('slS'+r)&&$('slS'+r).children[c];if(e)e.classList.add('win')}))}
function coins(){const d=document.createElement('div');d.className='slcoin';for(let i=0;i<40;i++){const c=document.createElement('i');c.style.left=Math.random()*100+'%';c.style.animationDuration=(1.6+Math.random()*1.6)+'s';c.style.animationDelay=(Math.random()*.8)+'s';d.appendChild(c)}
 (document.getElementById('bdg')||document.body).appendChild(d);setTimeout(()=>d.remove(),4000)}
function stop(){auto=0;busy=false;timers.forEach(clearTimeout);timers=[];SND.hush();drop3d()}
addEventListener('resize',()=>{if(S3&&host&&host.isConnected)S3.fit();if(host&&host.isConnected&&$('slR')&&!busy){const c=cellPx();$('slR').style.setProperty('--cell',c+'px');clearLines()}});
window.JFW_SLOT=Object.assign({open(h,a){host=h;api=a;stop();render()},stop},ENGINE);
})();
