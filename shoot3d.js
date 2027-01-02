// JAPAN FREE Walking「機長出擊」的 3D 地面（three.js，MIT，放在 vendor/）。
// 攝影機從斜上方往下看（俯角 55°），地面跟著遊戲往前捲。10 關各有自己的地方（shoot.js 的 STAGES 給每一塊地是什麼：海、港、街、河、公園、田），
// 顏色和房子的樣子照那一關（京都黑瓦、北海道雪、沖繩藍綠海、東京晚上亮燈……），頭目出現時那一關的地標捲進來（大阪城、五重塔、東京鐵塔、富士山……）。
// 醜萌怪從地面冒出來時，碰到的房子大樓會垮掉變成瓦礫，還會噴碎片（destroyAt）。
// 有太陽的影子、雲和雲影。只有地面是 3D，飛機、萌怪、子彈、分數還是畫在上面那層 2D 畫布（shoot.js）。
// 手機沒有 WebGL2 或載入失敗時，shoot.js 自動用原本的 2D 地面。
import * as T from './vendor/three.module.min.js';

const ROOF=['#c8553d','#4a7bb7','#8a8f98','#5a9e6f','#e3934a','#3f9a9a','#b5651d','#7a64b0'];
const WALL=['#f3e6cf','#ece4d8','#e2d3b8','#f1dcc8','#d3dde2','#efe9dc'];
const APT=['#e7e1d6','#c9d4dc','#e0c9a6','#bfc7d0','#d8cfc2','#a9c4d6'];
const TOWER=['#9fb4c8','#c7ccd3','#8fa7bd','#b8c6b0','#d6c3a5'];
const TREES={green:['#4f9a45','#5aa84c','#468c3e'],sakura:['#f0a0bf','#f6b6cf','#ee93b5'],autumn:['#d9412b','#e8742a','#f0b43a','#c2331f','#5aa84c'],snow:['#eef3f7','#e2eaf0','#f7fafc'],palm:['#3f9a3c','#4cae47','#2f8a35']};

function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// 窗戶花紋（不用圖檔，直接算像素）：白底、藍灰色窗戶；晚上另外做一張「哪些窗戶亮著」的發光圖
function winTex(cols,rows,door,seed){const cw=8,ch=8,w=cols*cw,h=rows*ch,d=new Uint8Array(w*h*4),e=new Uint8Array(w*h*4),r=mulberry(seed||7);const lit=[];
 for(let i=0;i<cols*rows;i++)lit.push(r()<.62);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,cx=x%cw,cy=y%ch,row=Math.floor(y/ch),cl=Math.floor(x/cw);let c=[255,252,246],g=[0,0,0];
  const win=cx>=2&&cx<=5&&cy>=2&&cy<=5;if(win&&!(door&&row==0)){c=cy==2||cx==2?[190,220,240]:[88,120,150];if(lit[row*cols+cl])g=[255,214,120]}
  if(door&&row==0&&cl==Math.floor(cols/2)&&cx>=2&&cx<=5&&cy<=5){c=[110,74,46];g=[120,80,30]}
  if(cy==0)c=[c[0]*.86,c[1]*.86,c[2]*.86];d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255;e[i]=g[0];e[i+1]=g[1];e[i+2]=g[2];e[i+3]=255}
 const mk=a=>{const t=new T.DataTexture(a,w,h,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true;return t};
 return {map:mk(d),glow:mk(e)}}

export function createGround(canvas,o){
 o=o||{};const W=o.W||360,CH=o.CH||480;
 const renderer=o.renderer||new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const scene=new T.Scene();scene.fog=new T.Fog('#cfe8f5',1500,3200);
 const cam=new T.PerspectiveCamera(32,.5,20,5000);
 const hemi=new T.HemisphereLight('#f7faff','#a09a86',1.7);scene.add(hemi);
 const sun=new T.DirectionalLight('#fff4e0',2.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-420,right:420,top:560,bottom:-560,near:10,far:2000});sun.shadow.bias=-.0006;sun.shadow.normalBias=.6;
 scene.add(sun);scene.add(sun.target);

 // ---------- 這一關的資料（shoot.js 的 STAGES） ----------
 let ST={id:'osaka',regs:['sea','sea','shore','city','city','city','river','city','city','park'],look:{},mark:'osakajo'},LK={},night=false;
 const region=k=>ST.regs[Math.min(k,ST.regs.length-1)];

 // ---------- 共用的形狀和材質 ----------
 const G={box:new T.BoxGeometry(1,1,1).translate(0,.5,0),
  cyl:new T.CylinderGeometry(1,1,1,7).translate(0,.5,0),
  ball:new T.IcosahedronGeometry(1,1),
  cone:new T.ConeGeometry(1,1,6).translate(0,.5,0),
  roof:(()=>{const s=new T.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,1);s.lineTo(-.5,0);const g=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);g.rotateY(Math.PI/2);return g})(),
  frus:(a,b,n)=>new T.CylinderGeometry(a,b,1,n||4,1).rotateY(Math.PI/(n||4)).translate(0,.5,0),
  disc:new T.CircleGeometry(1,20).rotateX(-Math.PI/2)};
 const L=(c,x)=>new T.MeshLambertMaterial(Object.assign({color:c},x||{}));
 let M=null;const TX={h:winTex(3,1,true,3),a:winTex(3,4,false,5),t:winTex(4,12,false,9)};
 function mats(){
  if(M){['flat','tone','water','ground','cloud','glow','crater','top'].forEach(k=>M[k]&&M[k].dispose());}
  const top=L(LK.snow?'#eef2f5':'#8a8f98');
  const wm=(tx)=>{const m=L('#fff',{map:tx.map});if(night){m.emissiveMap=tx.glow;m.emissive=new T.Color('#ffffff');m.emissiveIntensity=1.1}return [m,m,top,top,m,m]};
  M={top,flat:L('#ffffff'),tone:L('#ffffff',{flatShading:true}),house:wm(TX.h),apt:wm(TX.a),tower:wm(TX.t),
   water:L(LK.water||'#3d9ad3',{transparent:true,opacity:.86}),ground:L('#ffffff',{vertexColors:true}),
   cloud:L(night?'#59608a':'#ffffff',{transparent:true,opacity:night?.5:.82,flatShading:true}),
   glow:new T.MeshBasicMaterial({color:'#ffffff'}),crater:new T.MeshBasicMaterial({color:'#3a2c20',transparent:true,opacity:.55,depthWrite:false})}}

 // 照這一關換天空、霧、燈光
 function lights(){const lt=LK.light||'day';
  const P={day:['#bfe3f5','#cfe8f5','#f7faff','#a09a86',1.7,'#fff4e0',2.6],snow:['#dfe9f1','#e8eef3','#eef3f8','#8f9aa6',1.35,'#fff4e6',1.9],
   dusk:['#f6c79b','#f3d3b5','#ffe6cf','#8a6a5a',1.4,'#ffb27a',2.3],night:['#0b1230','#141c3e','#6f7fb8','#20243a',.62,'#b8c6ff',.55]}[lt]||0;
  const p=P||[];renderer.setClearColor(LK.sky||p[0]);scene.fog.color.set(LK.fog||p[1]);hemi.color.set(p[2]);hemi.groundColor.set(p[3]);hemi.intensity=p[4];sun.color.set(p[5]);sun.intensity=p[6]}

 const m4=new T.Matrix4(),q=new T.Quaternion(),e3=new T.Euler(),v3=new T.Vector3(),s3=new T.Vector3(),col=new T.Color();
 function setInst(im,i,a,sx,sy,sz){e3.set(a.rx||0,a.ry||0,a.rz||0);q.setFromEuler(e3);m4.compose(v3.set(a.x,a.y||0,a.z),q,s3.set(sx,sy,sz));im.setMatrixAt(i,m4)}
 function inst(geo,mat,list,shadow,kind){if(!list.length)return null;const im=new T.InstancedMesh(geo,mat,list.length);
  list.forEach((a,i)=>{setInst(im,i,a,a.sx,a.sy,a.sz);im.setColorAt(i,col.set(a.c||'#ffffff'))});
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.castShadow=shadow!==false;im.receiveShadow=true;im.userData={list,kind};return im}

 // ---------- 被醜萌怪撞壞的地方（每關重來；地圖塊重蓋時也照這份再壞一次） ----------
 let dests=[];

 // ---------- 一塊地圖（360 寬 × 480 長，兩邊多蓋一些，斜看時畫面上方比較寬） ----------
 const chunks=new Map();let castleZ=null,castleRect=null;
 const wx=x2=>x2-W/2;
 function buildChunk(k){
  const r=mulberry(k*7919+13+(ST.seed||0)),R2=(a,b)=>a+r()*(b-a),pick=a=>a[Math.floor(r()*a.length)];
  const reg=region(k),grp=new T.Group(),zOf=y2=>-((k+1)*CH-y2);
  const roofs=LK.roofs||ROOF,walls=LK.walls||WALL,mix=LK.mix||[.13,.17,.66,.91],tH=LK.towerH||[48,95],snow=!!LK.snow,trop=!!LK.tropic;
  const treeC=()=>TREES[LK.trees=='autumn'?'autumn':LK.trees=='snow'?'snow':LK.trees=='palm'?'palm':'green'];
  const L_={wall:[],apt:[],tower:[],roof:[],flat:[],tone:[],trunk:[],leaf:[],glow:[],cone:[]};
  const inCastle=(x2,y2)=>{if(!castleRect)return false;const m=(k+1)*CH-y2;return Math.abs(x2-W/2)<castleRect.w/2+14&&Math.abs(m-castleRect.m)<castleRect.d/2+14};
  const gC=(c)=>snow?'#e6ecf1':c; // 下雪的地方地面變白
  // 地形高度：海和河往下凹，公園有小山丘
  const hills=[];if(reg=='park'||reg=='field'){for(let i=0;i<(reg=='park'?5:3);i++){const side=r()<.5?-1:1;hills.push({x:W/2+side*R2(70,230),y:R2(70,410),r:R2(60,110),a:R2(22,44)*(reg=='field'?.6:1)})}}
  const sh2=reg=='shore2';const shoreW=y2=>sh2?y2<184:y2>296;
  const hgt=(x2,y2)=>{
   if(reg=='sea')return -16;
   if(reg=='shore'||sh2)return shoreW(y2)?-16:0;
   if(reg=='river')return (y2>170&&y2<290)?-16:0;
   if(reg=='park'||reg=='field'){if(inCastle(x2,y2))return 0;let h=0;const fade=Math.sin(Math.PI*Math.min(1,Math.max(0,y2/CH))),away=Math.min(1,Math.max(0,(Math.abs(x2-W/2)-(reg=='field'?120:22))/60));
    for(const hl of hills){const d2=((x2-hl.x)**2+(y2-hl.y)**2)/(hl.r*hl.r);h+=hl.a*Math.exp(-d2*2.2)}return h*fade*away}
   return 0};
  const SEA=LK.sea||'#2a78ad',SAND=LK.sand||'#e7d6a6';
  const gcol=(x2,y2,h)=>{
   if(reg=='sea')return SEA;
   if(reg=='shore'||sh2){const d=sh2?184-y2:y2-296;return d>0?SEA:d>-14?(trop?SAND:'#c9cdd2'):d>-34?SAND:gC('#c4c7cc')}
   if(reg=='river')return (y2>170&&y2<290)?(y2<178||y2>282?'#9aa0a6':(LK.river||'#3b6f8c')):gC(LK.ground||'#d8d2c0');
   if(reg=='park'||reg=='field'){if(reg=='park'&&Math.abs(x2-W/2)<14)return snow?'#dfe3e8':'#e6d3a2';const n=Math.sin(x2*.21+y2*.17)*.5+Math.sin(x2*.07-y2*.11)*.5;
    if(snow)return n>0?'#f4f7fa':'#e8eef3';if(LK.trees=='autumn'&&h>6)return n>0?'#b7a24a':'#a8944a';return h>6?(n>0?'#86c765':'#7dbd5c'):(n>0?'#92d46f':'#8ccd69')}
   return gC(LK.ground||'#d8d2c0')};
  // 地面：細格子，每個點照上面的高度和顏色
  const pg=new T.PlaneGeometry(720,CH,90,60);pg.rotateX(-Math.PI/2);const pos=pg.attributes.position,cols=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){const x2=pos.getX(i)+W/2,y2=pos.getZ(i)+CH/2,h=hgt(x2,y2);pos.setY(i,h);col.set(gcol(x2,y2,h));cols[i*3]=col.r;cols[i*3+1]=col.g;cols[i*3+2]=col.b}
  pg.setAttribute('color',new T.BufferAttribute(cols,3));pg.computeVertexNormals();pg.translate(0,0,-((k+.5)*CH));
  const gm=new T.Mesh(pg,M.ground);gm.receiveShadow=true;grp.add(gm);
  const water=(x0,y0,x1,y1,yy)=>{const p=new T.Mesh(new T.PlaneGeometry(x1-x0,y1-y0).rotateX(-Math.PI/2),M.water);p.position.set(wx((x0+x1)/2),yy==null?-5:yy,zOf((y0+y1)/2));p.receiveShadow=true;grp.add(p)};
  // 小工具
  const flat=(x0,y0,x1,y1,c,h,y)=>L_.flat.push({x:wx((x0+x1)/2),y:y||0,z:zOf((y0+y1)/2),sx:x1-x0,sy:h||.6,sz:y1-y0,c});
  const box=(x2,y2,w,d,h,c,y,list)=>(list||L_.flat).push({x:wx(x2),y:y||0,z:zOf(y2),sx:w,sy:h,sz:d,c});
  const glow=(x2,y2,s,c,y)=>L_.glow.push({x:wx(x2),y,z:zOf(y2),sx:s,sy:s*1.15,sz:s,c});
  const tree=(x2,y2,s,c)=>{if(inCastle(x2,y2))return;const h=hgt(x2,y2);
   if(LK.trees=='snow'&&!c){L_.trunk.push({x:wx(x2),y:h,z:zOf(y2),sx:1.4*s,sy:4*s,sz:1.4*s,c:'#6a4a30'});L_.cone.push({x:wx(x2),y:h+3*s,z:zOf(y2),sx:5*s,sy:11*s,sz:5*s,c:r()<.5?'#e9eff3':'#3f6e52'});return}
   if(LK.trees=='palm'&&!c){L_.trunk.push({x:wx(x2),y:h,z:zOf(y2),sx:1.1*s,sy:12*s,sz:1.1*s,c:'#8a6a44'});L_.leaf.push({x:wx(x2),y:h+12*s,z:zOf(y2),sx:7*s,sy:2.2*s,sz:7*s,c:pick(TREES.palm)});return}
   L_.trunk.push({x:wx(x2),y:h,z:zOf(y2),sx:1.6*s,sy:6*s,sz:1.6*s,c:'#7a5230'});L_.leaf.push({x:wx(x2),y:h+8*s,z:zOf(y2),sx:6*s,sy:5.6*s,sz:6*s,c:c||pick(treeC())})};
  const car=(x2,y2)=>{const c=pick(ROOF);box(x2,y2,8,14,4.5,c,0);box(x2,y2+1,7,7,3,'#dfeefa',4.5);if(night){glow(x2-2.5,y2-7,1.2,'#fff6c8',2);glow(x2+2.5,y2-7,1.2,'#fff6c8',2)}};
  const road=(x0,y0,x1,y1,vert)=>{flat(x0,y0,x1,y1,'#62666f',.5);if(vert){for(let y=y0+4;y<y1;y+=16)box((x0+x1)/2,y+4,1.4,8,.7,'#f4f1e8')}else{for(let x=x0+4;x<x1;x+=16)box(x+4,(y0+y1)/2,8,1.4,.7,'#f4f1e8')}
   if(night){if(vert){for(let y=y0+20;y<y1;y+=60){box(x0-3,y,1,1,10,'#555');glow(x0-3,y,2.2,'#ffe7a8',10)}}else{for(let x=x0+20;x<x1;x+=70){box(x,y0-3,1,1,10,'#555');glow(x,y0-3,2.2,'#ffe7a8',10)}}}};
  const roofC=()=>snow&&r()<.75?'#f4f7fa':pick(roofs);
  // 一棟房子：矮的有斜屋頂，公寓平頂，大樓最高
  const bld=(x2,y2,w,d,kind)=>{if(inCastle(x2+w/2,y2+d/2))return;const cx=x2+w/2,cy=y2+d/2;
   if(kind=='house'){const h=R2(9,14);L_.wall.push({x:wx(cx),z:zOf(cy),sx:w,sy:h,sz:d,c:pick(walls)});L_.roof.push({x:wx(cx),y:h,z:zOf(cy),sx:w+2,sy:R2(6,9),sz:d+2,ry:w>=d?0:Math.PI/2,c:roofC(),...(w<d?{sx:d+2,sz:w+2}:{})})}
   else if(kind=='apt'){const h=R2(20,38);L_.apt.push({x:wx(cx),z:zOf(cy),sx:w,sy:h,sz:d,c:pick(LK.apts||APT)});box(cx,cy,w+1,d+1,1.6,snow?'#f4f7fa':pick(['#d8c3a0','#b8c8d8','#c9b6a3','#d9d2c4']),h);if(r()<.6)box(cx+R2(-w/4,w/4),cy+R2(-d/4,d/4),6,5,3.5,trop?'#5fb0c8':'#c9ccd1',h+1.6)}
   else{const h=R2(tH[0],tH[1]);L_.tower.push({x:wx(cx),z:zOf(cy),sx:w,sy:h,sz:d,c:pick(TOWER)});box(cx,cy,w-6,d-6,3,snow?'#f4f7fa':'#8c949c',h);if(r()<.5){box(cx,cy,1.2,1.2,14,'#d0d4d8',h+3);glow(cx,cy,2.4,'#ff4a3d',h+16)}}};
  const blocks=(y0,y1,x0,x1)=>{flat(x0,y0,x1,y1,gC(LK.block||'#efe7d4'),.4);
   for(let yy=y0+4;yy<y1-10;yy+=34)for(let xx=x0+4;xx<x1-10;xx+=34){const w=Math.min(30,x1-4-xx),d=Math.min(30,y1-4-yy);if(w<14||d<14)continue;const p=r();
    if(p<mix[0]){flat(xx,yy,xx+w,yy+d,snow?'#eef2f5':'#9fd67e',.9);tree(xx+w/2,yy+d/2,1.2)}else if(p<mix[1]){flat(xx,yy,xx+w,yy+d,'#bfc3ca',.7);car(xx+8,yy+d/2);if(w>22)car(xx+w-8,yy+d/2)}
    else if(p<mix[2])bld(xx,yy,w,d,'house');else if(p<mix[3])bld(xx,yy,w,d,'apt');else bld(xx,yy,w,d,'tower')}};
  const boatAt=(bx,by,c)=>{box(bx,by,9,22,4,'#ffffff',-5);box(bx,by+2,6,8,5,c||pick(['#e6261f','#0a5cff','#ffb400']),-1);flat(bx-3,by+12,bx+3,by+34,'#e8f6ff',.3,-4.7)};
  if(reg=='sea'){water(-120,0,480,CH);for(let i=0;i<60;i++){const x=R2(-110,470),y=R2(5,475);box(x,y,R2(8,16),1.2,.3,'#e8f6ff',-4.9)}
   for(let i=0;i<7;i++)boatAt(R2(0,360),R2(30,450));
   if(k==1&&ST.id=='osaka'){box(296,245,128,170,6,'#c3c7cd',-5);box(324,200,52,46,26,'#5fa8d3',1,L_.apt);tree(246,300,1);tree(350,310,1);fw={x:wx(276),z:zOf(250)}}}
  else if(reg=='shore'||sh2){const F=y=>sh2?CH-y:y; // shore2 = 上下顛倒（陸地在下、海在上）
   if(sh2)water(-120,0,480,184);else water(-120,296,480,CH);road(162,F(0),198,F(246),true);flat(150,F(246),210,F(280),'#62666f',.5);box(180,F(262),26,26,2,snow?'#eef2f5':'#86c86a',0);tree(180,F(262),1.4);
   [[20,30,120],[20,110,120],[20,190,120],[250,30,90],[250,110,90],[250,190,90],[-110,60,110],[-110,170,110],[380,60,90],[380,170,90]].forEach(([x,y,w])=>{L_.apt.push({x:wx(x+w/2),z:zOf(F(y+30)),sx:w,sy:R2(18,28),sz:60,c:pick(['#4a7bb7','#8a8f98','#3f9a9a','#5a9e6f','#c8553d'])})});
   for(let i=0;i<6;i++)for(let j=0;j<1+Math.floor(r()*3);j++)box(227,F(46+i*34),24,12,7,ROOF[(i+j)%ROOF.length],j*7);
   [[300,268],[80,272]].forEach(([x,y])=>{box(x-10,F(y),3,3,46,'#e6261f',0);box(x+10,F(y),3,3,46,'#e6261f',0);box(x,F(y),26,4,4,'#ffffff',46);box(x,F(y+18),4,40,4,'#e6261f',50)});
   for(let i=0;i<3;i++)car(i%2?188:172,F(R2(20,230)));boatAt(90,F(400));boatAt(280,F(430))}
  else if(reg=='city'){road(-120,0,480,11);road(-120,469,480,480);road(-120,229,480,251);blocks(11,229,-126,162);blocks(11,229,198,486);blocks(251,469,-126,162);blocks(251,469,198,486);road(162,0,198,CH,true);
   for(let yy=20;yy<CH;yy+=40){if(Math.abs(yy-240)<20||yy>460)continue;tree(157,yy,.8);tree(203,yy,.8)}
   for(let i=0;i<4;i++)car(i%2?189:171,R2(20,460));
   if(k==4&&ST.id=='osaka'){L_.tower.push({x:wx(92),z:zOf(360),sx:44,sy:140,sz:44,c:'#e9a23b'});box(92,360,30,30,6,'#8c949c',140);box(92,360,2,2,24,'#d0d4d8',146);glow(92,360,4,'#ff4a3d',170)}}
  else if(reg=='river'){road(-120,0,480,11);road(-120,469,480,480);blocks(11,146,-126,162);blocks(11,146,198,486);blocks(314,469,-126,162);blocks(314,469,198,486);
   flat(-120,146,480,170,gC('#cdbf9f'),.6);flat(-120,290,480,314,gC('#cdbf9f'),.6);water(-120,170,480,290,-5);
   for(let i=0;i<30;i++){const x=-110+i*20;box(x,152,1,1,7,'#5a4a3a');glow(x,152,2.4,i%2?'#ff5a3d':'#ffb400',8);box(x,308,1,1,7,'#5a4a3a');glow(x,308,2.4,i%2?'#ffb400':'#ff5a3d',8)}
   for(let i=0;i<9;i++){const x=-100+i*60;box(x,140,30,2,14,pick(ROOF),8);box(x,140,2,2,8,'#666')}
   boatAt(110,230,'#ffb400');boatAt(300,210,'#e6261f');
   road(162,0,198,146,true);road(162,314,198,CH,true);
   box(180,230,44,168,3,'#8a8f98',-1);box(180,230,36,168,.6,'#62666f',2);box(160,230,2,168,4,'#e8e8e8',2);box(200,230,2,168,4,'#e8e8e8',2);box(180,230,10,10,16,'#7d838a',-16);
   box(64,230,16,140,3,'#c8281e',-1);for(let i=0;i<5;i++)box(64,176+i*27,2,2,6,'#8a1a14',2)}
  else if(reg=='field'){ // 田：一格一格的稻田（有的有水），中間小路和幾間農家
   road(162,0,198,CH,true);
   for(let yy=6;yy<CH-20;yy+=44)for(let xx=-116;xx<476;xx+=52){if(xx>140&&xx<204)continue;if(inCastle(xx+24,yy+20))continue;const p=r(),h=hgt(xx+24,yy+20);
    if(h>3){if(r()<.35)tree(xx+24,yy+20,R2(1.3,2))}
    else if(p<.12){bld(xx+6,yy+4,30,26,'house');tree(xx+44,yy+30,1.1)}
    else flat(xx+2,yy+2,xx+50,yy+42,snow?(p<.5?'#f2f5f8':'#e6ecf1'):p<.35?'#86b9c9':p<.7?'#a6d46a':'#c2d96a',.5)}
   for(let i=0;i<3;i++)car(i%2?188:172,R2(20,460))}
  else{ // 公園
   if(k==9&&ST.id=='osaka'){for(let i=0;i<48;i++)L_.leaf.push({x:wx(-116+i*12.5),y:3,z:zOf(474),sx:7,sy:5,sz:5,c:'#4f8f3a'})}
   const ponds=[];if(r()<.6){const px=r()<.5?70:290,py=R2(140,340);if(!inCastle(px,py)){ponds.push([px,py]);const p=new T.Mesh(new T.CircleGeometry(1,28).rotateX(-Math.PI/2),M.water);p.scale.set(50,1,32);p.position.set(wx(px),hgt(px,py)+.8,zOf(py));grp.add(p);for(let i=0;i<3;i++)box(px-18+i*18,py+R2(-8,8),7,4,1.4,'#ffffff',hgt(px,py)+1)}}
   if(r()<.6){const ty=R2(80,400);if(!inCastle(180,ty)){box(167,ty,3,3,20,'#d9342b');box(193,ty,3,3,20,'#d9342b');box(180,ty,40,4,3,'#1b1b1b',20);box(180,ty,34,3,2.4,'#d9342b',15)}}
   const pc=LK.trees=='autumn'?TREES.autumn:LK.trees=='snow'||LK.trees=='palm'?null:TREES.sakura;
   for(let i=0;i<70;i++){const x=r()<.5?R2(-110,152):R2(208,470),y=R2(14,CH-14);if(ponds.some(([px,py])=>Math.abs(x-px)<56&&Math.abs(y-py)<38))continue;
    if(pc&&r()<.5)tree(x,y,R2(1.6,2.4),pick(pc));else tree(x,y,R2(1.5,2.3))}
   // 奈良：公園裡有小鹿
   if(LK.deer)for(let i=0;i<14;i++){const x=r()<.5?R2(100,150):R2(210,260),y=R2(20,460);if(inCastle(x,y))continue;const h=hgt(x,y),f=r()<.5?1:-1;box(x,y,3.2,7,3.2,'#a0714a',h+3.2);box(x,y-3.6*f,2.2,2.6,3,'#8a5e3a',h+5.4);for(let j=0;j<4;j++)box(x+(j%2?1.1:-1.1),y+(j<2?2.5:-2.5),.7,.7,3.2,'#6b4a30',h)}
   for(let i=0;i<6;i++){const y=R2(20,460);if(!inCastle(160,y)){box(158,y,2.4,2.4,5,'#b9bdc4',hgt(158,y));box(202,y,2.4,2.4,5,'#b9bdc4',hgt(202,y));if(night){glow(158,y,1.8,'#ffe7a8',hgt(158,y)+6);glow(202,y,1.8,'#ffe7a8',hgt(202,y)+6)}}}}
  const add=m=>{if(m)grp.add(m)};
  add(inst(G.box,M.house,L_.wall,true,'b'));add(inst(G.box,M.apt,L_.apt,true,'b'));add(inst(G.box,M.tower,L_.tower,true,'b'));add(inst(G.roof,M.tone,L_.roof,true,'p'));
  add(inst(G.box,M.flat,L_.flat,true,'f'));add(inst(G.cyl,M.flat,L_.trunk,true,'p'));add(inst(G.ball,M.tone,L_.leaf,true,'p'));add(inst(G.cone,M.tone,L_.cone,true,'p'));add(inst(G.ball,M.glow,L_.glow,false,'p'));
  grp.userData.k=k;scene.add(grp);
  for(const d of dests)if(d.m>k*CH-d.r-60&&d.m<(k+1)*CH+d.r+60)wreck(grp,d,false);
  return grp}
 function dropChunk(k){const g=chunks.get(k);if(!g)return;scene.remove(g);g.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isMesh&&o.geometry&&o.geometry!==G.disc&&o.geometry!==G.box)o.geometry.dispose()});chunks.delete(k)}

 // ---------- 撞壞房子：牆和大樓垮成矮矮的瓦礫堆，屋頂、樹、車子不見，地上留一個坑 ----------
 const DEB=90,deb=new T.InstancedMesh(G.box,L('#ffffff',{flatShading:true}),DEB);deb.castShadow=true;deb.frustumCulled=false;const dp=[];
 for(let i=0;i<DEB;i++){dp.push({life:0});deb.setMatrixAt(i,m4.makeScale(0,0,0));deb.setColorAt(i,col.set('#888'))}scene.add(deb);let di=0;
 function debris(x,y,z,c,n,pw){for(let j=0;j<n;j++){const d=dp[di];di=(di+1)%DEB;const a=Math.random()*6.28,s=(20+Math.random()*50)*(pw||1);
  Object.assign(d,{x,y,z,vx:Math.cos(a)*s,vz:Math.sin(a)*s,vy:40+Math.random()*70*(pw||1),rx:Math.random()*3,ry:Math.random()*3,w:1.5+Math.random()*3.5,life:1.4+Math.random()*.8});deb.setColorAt(di==0?DEB-1:di-1,col.set(c||'#8a7a6a'))}
  if(deb.instanceColor)deb.instanceColor.needsUpdate=true}
 function wreck(grp,d,fx){const X=wx(d.x2),Z=-d.m;let hit=0;
  grp.children.forEach(im=>{if(!im.isInstancedMesh||!im.userData.list)return;const{list,kind}=im.userData;let ch=false;
   list.forEach((a,i)=>{if(a.dead)return;const rr=d.r+Math.max(a.sx,a.sz)*.3;if((a.x-X)**2+(a.z-Z)**2>rr*rr)return;
    if(kind=='f'&&(a.sy<1.2||(a.y||0)< -2))return; // 路和斑馬線、船不算
    a.dead=true;ch=true;hit++;
    if(kind=='b'){setInst(im,i,a,a.sx*.96,Math.min(4,a.sy*.14+1.2),a.sz*.96);im.setColorAt(i,col.set(a.c||'#fff').multiplyScalar(.55));if(fx)debris(a.x,Math.min(a.sy,30)*.6,a.z,a.c,a.sy>40?7:4,a.sy>40?1.4:1)}
    else{setInst(im,i,a,0,0,0);if(fx&&kind=='f')debris(a.x,a.sy*.5,a.z,a.c,1)}});
   if(ch){im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true}});
  const cr=new T.Mesh(G.disc,M.crater);cr.scale.set(d.r*.9,1,d.r*.75);cr.position.set(X,.9,Z);cr.renderOrder=1;grp.add(cr);
  if(fx)debris(X,2,Z,'#6a5640',6,.8);return hit}
 function destroyAt(x2,m,r){if(castleRect&&Math.abs(x2-W/2)<castleRect.w/2&&Math.abs(m-castleRect.m)<castleRect.d/2)return 0;
  const d={x2,m,r};dests.push(d);if(dests.length>400)dests.shift();let hit=0;
  for(const [k,g] of chunks)if(m>k*CH-r-60&&m<(k+1)*CH+r+60)hit+=wreck(g,d,true);return hit}

 // ---------- 觀覽車（大阪第 2 塊海上的碼頭，會慢慢轉） ----------
 let fw=null;const wheel=new T.Group();
 {const rim=new T.Mesh(new T.TorusGeometry(34,1.3,6,40),L('#ffffff'));rim.castShadow=true;wheel.add(rim);
  for(let i=0;i<12;i++){const a=i*Math.PI/6,s=new T.Mesh(new T.BoxGeometry(.8,34,.8),L('#f0f0f0'));s.position.set(Math.cos(a)*17,Math.sin(a)*17,0);s.rotation.z=a-Math.PI/2;wheel.add(s);
   const gd=new T.Mesh(new T.BoxGeometry(5,5,5),L(ROOF[i%8]));gd.position.set(Math.cos(a)*34,Math.sin(a)*34,0);gd.castShadow=true;wheel.add(gd)}}
 const wheelBase=new T.Group();wheelBase.add(wheel);wheel.position.y=44;
 [[-1],[1]].forEach(([s])=>{const leg=new T.Mesh(new T.BoxGeometry(2.4,48,2.4).translate(0,24,0),L('#e6261f'));leg.rotation.z=s*.28;leg.position.x=s*12;leg.castShadow=true;wheelBase.add(leg)});
 wheelBase.scale.setScalar(1.6);wheelBase.visible=false;scene.add(wheelBase);

 // ---------- 每一關的地標（頭目出現時捲進來） ----------
 let mark=null,markSpin=null;
 function buildMark(id){const grp=new T.Group();let spin=null;
  const add=(geo,c,x,y,z,sx,sy,sz,sh,par,em)=>{const m=new T.Mesh(geo,em?new T.MeshBasicMaterial({color:c}):L(c,{flatShading:true}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=sh!==false;m.receiveShadow=true;(par||grp).add(m);return m};
  const B=G.box,snow=!!LK.snow;
  const garden=(w,d,c,wall)=>{add(B,LK.water||'#2f7fb5',0,-1,0,w,1.6,d,false);if(wall!==false)add(B,'#9aa0a6',0,0,0,w-74,12,d-70);add(B,c||(snow?'#eef2f5':'#86c86a'),0,wall===false?0:12,0,w-94,1.2,d-90,false);return wall===false?0:12};
  const trees=(pts,y,c)=>pts.forEach(([x,z],i)=>{add(G.cyl,'#7a5230',x,y,z,1.8,6,1.8);if(snow)add(G.cone,i%2?'#e9eff3':'#3f6e52',x,y+4,z,8,18,8);else add(G.ball,c?c[i%c.length]:(i%2?'#f0a0bf':'#4f9a45'),x,y+12,z,9,8,9)});
  const torii=(x,z,s,y,par)=>{const t=new T.Group();add(B,'#d9342b',-9,0,0,2.6,20,2.6,true,t);add(B,'#d9342b',9,0,0,2.6,20,2.6,true,t);add(B,'#1b1b1b',0,20,0,28,3,3.4,true,t);add(B,'#d9342b',0,15,0,24,2.2,2.4,true,t);t.position.set(x,y||0,z);t.scale.setScalar(s);(par||grp).add(t);return t};
  const rect={w:340,d:380};
  if(id=='osakajo'){
   add(B,'#2f7fb5',0,-1,0,320,1.6,360,false);add(B,'#8d939a',0,-1,0,334,2.2,374,false);add(B,'#2f7fb5',0,-.6,0,320,2.2,360,false);
   add(B,'#9aa0a6',0,0,0,246,16,290);add(B,'#86c86a',0,16,0,226,1.2,270,false);add(B,'#8a8f98',0,0,186,30,8,40);
   const keep=new T.Group();
   add(G.frus(36,50),'#8d939a',0,17,-10,1,24,1,true,keep);
   const tier=(w,h,d,y,rb,rt,rh)=>{add(B,'#fffaf0',0,y,-10,w,h,d,true,keep);for(let i=0;i<4;i++)add(B,'#2a1d16',-w/2+w*(i+.5)/4,y+h*.35,-10+d/2+.3,w/8,h*.35,.6,false,keep);add(G.frus(rt,rb),'#3f8f6e',0,y+h,-10,1,rh,1,true,keep)};
   tier(56,18,42,41,42,24,11);tier(40,15,30,70,31,16,10);tier(28,13,22,95,23,12,9);
   add(new T.ConeGeometry(18,14,4,1).rotateY(Math.PI/4).translate(0,7,0),'#3f8f6e',0,117,-10,1,1,1,true,keep);
   add(B,'#ffb400',-9,128,-10,2.4,4,2.4,true,keep);add(B,'#ffb400',9,128,-10,2.4,4,2.4,true,keep);
   keep.scale.setScalar(1.7);keep.position.set(0,16*(1-1.7),-10*(1-1.7)+20);grp.add(keep);
   trees([[-95,-120],[95,-118],[-95,110],[95,108],[-70,70],[70,66]],17)}
  else if(id=='pagoda'){ // 京都：五重塔＋寺＋紅葉
   const y0=garden(320,360,'#9fc27a');
   const p=new T.Group();for(let i=0;i<5;i++){const s=1-i*.13,y=y0+i*24;add(B,'#6a4030',-30,y,-30,30*s,14,30*s,true,p);add(G.frus(14*s,34*s),'#3b3b44',-30,y+14,-30,1,7,1,true,p)}
   add(G.cyl,'#c9a23a',-30,y0+120,-30,1.4,34,1.4,true,p);for(let i=0;i<5;i++)add(G.cyl,'#c9a23a',-30,y0+126+i*5,-30,3.2,1,3.2,false,p);p.scale.setScalar(1.35);p.position.set(10,-y0*.35,10);grp.add(p);
   add(B,'#7a4a34',48,y0,48,70,16,44);add(new T.ConeGeometry(56,20,4,1).rotateY(Math.PI/4).translate(0,10,0),'#3b3b44',48,y0+16,48,1,1,.66);
   torii(0,150,1.6,y0);torii(0,120,1.4,y0);torii(0,92,1.2,y0);
   trees([[-100,-120],[100,-118],[-100,110],[100,108],[-80,70],[90,-40],[-100,20],[110,20]],y0,TREES.autumn)}
  else if(id=='daibutsu'){ // 奈良：大佛殿
   const y0=garden(330,360,'#c9c1a8');
   add(B,'#b9b2a2',0,y0,-10,180,8,120);add(B,'#8a5034',0,y0+8,-10,164,34,104);for(let i=0;i<8;i++)add(B,'#f2ead8',-70+i*20,y0+18,-10+52.5,10,14,.6,false);
   add(G.frus(70,118),'#34343c',0,y0+42,-10,1,16,.74);add(B,'#8a5034',0,y0+58,-10,110,16,70);add(G.frus(40,90),'#34343c',0,y0+74,-10,1,20,.74);
   add(B,'#34343c',0,y0+92,-10,76,5,6);add(B,'#e0b43a',-38,y0+92,-10,5,10,5);add(B,'#e0b43a',38,y0+92,-10,5,10,5);
   add(B,'#e9dcc4',0,y0,110,10,1,120,false);for(let i=0;i<6;i++){add(B,'#9aa0a6',-14,y0,80+i*18,4,9,4);add(B,'#9aa0a6',14,y0,80+i*18,4,9,4)}
   for(let i=0;i<10;i++){const x=(Math.random()-.5)*200,z=60+Math.random()*100;if(Math.abs(x)<22)continue;add(B,'#a0714a',x,y0+3,z,3.2,3.2,7)}
   trees([[-110,-130],[110,-128],[-115,110],[115,108],[-120,0],[120,0]],y0,TREES.green)}
  else if(id=='tokyotower'){ // 東京鐵塔：紅白相間，兩層展望台
   add(B,'#c8ccd2',0,0,0,220,2,220,false);
   const bands=[[0,60,40,26],[60,120,26,16],[120,180,16,9],[180,240,9,4]];bands.forEach(([a,b,r0,r1],i)=>{add(G.frus(r1,r0),i%2?'#ffffff':'#e8501f',0,a,0,1,b-a,1)});
   for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;add(B,'#e8501f',Math.cos(a)*34,0,Math.sin(a)*34,10,24,10)}
   add(B,'#f4f4f4',0,96,0,34,10,34);add(B,'#8fc2e8',0,98,0,36,5,36);add(B,'#f4f4f4',0,180,0,16,8,16);add(B,'#8fc2e8',0,182,0,17,3,17);
   add(G.cyl,'#e8501f',0,240,0,1.6,60,1.6);add(G.cyl,'#ffffff',0,270,0,1.2,20,1.2);add(B,'#ff3b30',0,300,0,3,3,3,false,null,true);
   rect.w=240;rect.d=240}
  else if(id=='fuji'){ // 富士山：山頂積雪，前面有湖
   const g=new T.ConeGeometry(330,300,48,14,true);const p=g.attributes.position,c=new Float32Array(p.count*3);
   for(let i=0;i<p.count;i++){const y=p.getY(i)+150,n=Math.sin(Math.atan2(p.getZ(i),p.getX(i))*9)*14;col.set(y>232+n?'#f7f9fb':y>200+n*.6?'#c9d3de':y>80?'#5d7189':'#5f8a4f');c[i*3]=col.r;c[i*3+1]=col.g;c[i*3+2]=col.b}
   g.setAttribute('color',new T.BufferAttribute(c,3));g.translate(0,150,0);g.computeVertexNormals();
   const mt=new T.Mesh(g,L('#ffffff',{vertexColors:true,flatShading:true}));mt.castShadow=true;mt.receiveShadow=true;mt.position.set(0,-6,-200);grp.add(mt);
   add(B,LK.water||'#2f7fb5',0,-.4,170,380,1.4,130,false);trees([[-150,120],[150,118],[-160,230],[160,230],[-120,250],[120,250]],0,TREES.sakura);
   rect.w=700;rect.d=600}
  else if(id=='clock'){ // 札幌：時計台＋電視塔
   add(B,'#eef2f5',0,0,0,260,1.2,300,false);
   add(B,'#f7f4ec',-20,0,10,80,26,50);add(new T.ConeGeometry(50,20,4,1).rotateY(Math.PI/4).translate(0,10,0),'#c8281e',-20,26,10,1.1,1,.72);add(B,'#f4f7fa',-20,44,10,60,1.2,4,false);
   add(B,'#f7f4ec',-20,26,-14,22,30,22);add(new T.ConeGeometry(18,16,4,1).rotateY(Math.PI/4).translate(0,8,0),'#c8281e',-20,56,-14,1,1,1);
   const ck=add(new T.CylinderGeometry(7,7,1,20).rotateX(Math.PI/2),'#ffffff',-20,44,-2.5,1,1,1,false);add(B,'#2a1d16',-20,44,-1.8,.8,5,.4,false);
   add(G.frus(6,22),'#e8501f',70,0,-60,1,150,1);add(B,'#f4f4f4',70,90,-60,26,10,26);add(B,'#8fc2e8',70,92,-60,27,4,27);add(B,'#ffffff',70,150,-60,2,30,2);
   trees([[-110,-120],[110,-118],[-110,110],[110,108],[20,90],[-70,90],[100,20]],0);rect.w=280;rect.d=320}
  else if(id=='fukuokatower'){ // 福岡塔：三角形的玻璃高塔，旁邊是沙灘
   add(B,LK.sand||'#e7d6a6',0,0,60,320,1,180,false);add(B,'#c8ccd2',0,0,-60,160,2,120,false);
   add(new T.CylinderGeometry(12,26,230,3,1).translate(0,115,0),'#6aa9d8',0,0,-60,1,1,1);add(new T.CylinderGeometry(27,27,14,3,1).translate(0,7,0),'#e8eef3',0,120,-60,1,1,1);
   add(B,'#ffffff',0,230,-60,2,30,2);add(B,'#ff3b30',0,260,-60,3,3,3,false,null,true);
   add(B,'#e8eef3',-90,0,-40,50,22,40);trees([[-140,100],[140,100],[-100,130],[100,140],[60,110],[-50,120]],0,TREES.palm);rect.w=260;rect.d=260}
  else if(id=='otorii'){ // 廣島嚴島：海上的大鳥居＋紅色迴廊
   torii(0,40,4.2,-5);add(B,'#f4efe2',-130,-5,-60,60,9,160);for(let i=0;i<8;i++)add(B,'#d9342b',-130,-5,-130+i*20,62,13,2);add(new T.ConeGeometry(50,14,4,1).rotateY(Math.PI/4).translate(0,7,0),'#5a4a44',-130,8,-60,.9,1,2.4);
   rect.w=200;rect.d=300}
  else if(id=='shuri'){ // 沖繩首里城：紅色正殿、彎彎的石牆
   const y0=garden(320,360,'#e9dcc4');
   add(B,'#d8c8a8',0,y0,-20,140,8,90);add(B,'#c8281e',0,y0+8,-20,110,26,60);for(let i=0;i<6;i++)add(B,'#ffd24a',-45+i*18,y0+18,10.5,8,10,.6,false);
   add(G.frus(46,78),'#e3603a',0,y0+34,-20,1,14,.6);add(B,'#c8281e',0,y0+48,-20,70,14,40);add(G.frus(26,56),'#e3603a',0,y0+62,-20,1,16,.6);add(B,'#ffd24a',0,y0+78,-20,60,3,4);
   add(B,'#c8281e',0,y0,100,40,14,8);add(G.frus(14,30),'#e3603a',0,y0+14,100,1,8,.5);
   trees([[-110,-120],[110,-118],[-110,110],[110,108],[-70,60],[70,60]],y0,TREES.palm)}
  else if(id=='skytree'){ // 東京晴空塔：白色高塔，晚上發光
   add(B,'#5a607a',0,0,0,220,2,220,false);add(G.frus(10,30,3),'#e8eef5',0,0,0,1,220,1);add(G.cyl,'#eef2f7',0,220,0,9,120,9);
   add(G.cyl,'#dfe6ee',0,140,0,24,20,24);add(G.cyl,'#8fd0ff',0,146,0,25,6,25,false,null,true);add(G.cyl,'#dfe6ee',0,240,0,14,10,14);add(G.cyl,'#c79bff',0,243,0,15,4,15,false,null,true);
   add(G.cyl,'#ffffff',0,340,0,2,40,2);add(B,'#ff3b30',0,380,0,3,3,3,false,null,true);
   for(let i=0;i<10;i++)add(G.cyl,'#8fd0ff',0,20+i*20,0,30-i*2,1,30-i*2,false,null,true);
   rect.w=240;rect.d=240}
  grp.visible=false;scene.add(grp);return {grp,rect,spin}}

 // ---------- 雲（比地面高很多，有影子，慢慢飄） ----------
 const clouds=[];
 function makeClouds(){clouds.forEach(c=>scene.remove(c));clouds.length=0;
  for(let i=0;i<7;i++){const c=new T.Group();const n=4+Math.floor(Math.random()*3);for(let j=0;j<n;j++){const b=new T.Mesh(G.ball,M.cloud);b.position.set((j-n/2)*14+Math.random()*6,Math.random()*5,Math.random()*12-6);const s=10+Math.random()*9;b.scale.set(s,s*.62,s);b.castShadow=!night;c.add(b)}
   c.userData={x:(i%2?1:-1)*(140+Math.random()*150),off:i*420+Math.random()*200,y:230+Math.random()*80,v:4+Math.random()*5};scene.add(c);clouds.push(c)}}

 // ---------- 換關 ----------
 function setStage(s){ST=Object.assign({regs:['city'],look:{},mark:'osakajo'},s||{});LK=ST.look||{};night=LK.light=='night';
  for(const k of [...chunks.keys()])dropChunk(k);dests=[];castleZ=null;castleRect=null;fw=null;wheelBase.visible=false;
  if(mark){scene.remove(mark.grp);mark.grp.traverse(o=>{if(o.isMesh){if(o.geometry!==G.box&&o.geometry!==G.cyl&&o.geometry!==G.ball&&o.geometry!==G.cone)o.geometry.dispose();o.material.dispose()}})}
  mats();lights();makeClouds();mark=buildMark(ST.mark);
  for(let i=0;i<DEB;i++){dp[i].life=0;deb.setMatrixAt(i,m4.makeScale(0,0,0))}deb.instanceMatrix.needsUpdate=true}

 let VW=W,VH=640,aspect=.5,lastT=0;
 function resize(w,h,dpr){renderer.setPixelRatio(Math.min(dpr||1,2));renderer.setSize(w,h,false);aspect=w/h;cam.aspect=aspect;cam.updateProjectionMatrix()}
 function setView(w,h){VW=w;VH=h}
 function placeCam(scroll){const target=scroll+VH*.5,tz=-target,tilt=55*Math.PI/180,D=(VW*.56)/(Math.tan(cam.fov*Math.PI/360)*aspect);
  cam.position.set(0,D*Math.sin(tilt),tz+D*Math.cos(tilt));cam.lookAt(0,0,tz-VH*.04);cam.updateMatrixWorld();return {target,tz}}
 // 地面上一點（x 0–360、離起點 m、高 h）在畫面上的位置（跟 2D 畫布同一套座標），s 是那裡 1 單位等於幾個畫面單位
 const pv=new T.Vector3();
 function project(x2,m,h,scroll){placeCam(scroll);pv.set(x2-W/2,h||0,-m).project(cam);const x=(pv.x+1)/2*VW,y=(1-pv.y)/2*VH;
  pv.set(x2-W/2+10,h||0,-m).project(cam);const x1=(pv.x+1)/2*VW;return {x,y,s:Math.abs(x1-x)/10}}
 function setCastle(m){if(m==null){if(castleZ!=null){castleZ=null;castleRect=null;if(mark)mark.grp.visible=false}return}
  if(castleZ===m||!mark)return;castleZ=m;castleRect={m,w:mark.rect.w,d:mark.rect.d};mark.grp.position.set(0,0,-m);mark.grp.visible=true;
  // 地標下面那幾塊地重蓋：把房子、樹、池塘、山丘讓開
  const half=Math.max(220,mark.rect.d/2+40);for(const k of [...chunks.keys()]){const a=k*CH,b=(k+1)*CH;if(b>m-half&&a<m+half){dropChunk(k)}}}
 function render(scroll,castleMap,t){
  setCastle(castleMap);const dt=Math.min(.05,Math.max(0,t-lastT));lastT=t;
  const {target,tz}=placeCam(scroll);
  sun.position.set(-260,620,tz+260);sun.target.position.set(0,0,tz);
  // 需要的地圖塊：畫面下緣往後一塊到上緣（遠處看得比較多）
  const k0=Math.max(0,Math.floor((scroll-CH*.6)/CH)),k1=Math.floor((scroll+VH*1.9)/CH)+1;
  for(const k of [...chunks.keys()])if(k<k0-1||k>k1+1)dropChunk(k);
  for(let k=k0;k<=k1;k++)if(!chunks.has(k))chunks.set(k,buildChunk(k));
  // 觀覽車只在大阪第 2 塊
  if(fw&&chunks.has(1)){wheelBase.visible=true;wheelBase.position.set(fw.x,1,fw.z);wheel.rotation.z=t*.25}else wheelBase.visible=false;
  // 碎片：往外飛、掉下來、轉
  let any=false;for(let i=0;i<DEB;i++){const d=dp[i];if(d.life<=0)continue;any=true;d.life-=dt;d.vy-=190*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;if(d.y<.6){d.y=.6;d.vy*=-.3;d.vx*=.6;d.vz*=.6}d.rx+=dt*6;d.ry+=dt*5;
   const s=d.life>.3?d.w:d.w*d.life/.3;e3.set(d.rx,d.ry,0);q.setFromEuler(e3);m4.compose(v3.set(d.x,d.y,d.z),q,s3.set(s,s,s));deb.setMatrixAt(i,m4);if(d.life<=0)deb.setMatrixAt(i,m4.makeScale(0,0,0))}
  if(any||deb.userData.was){deb.instanceMatrix.needsUpdate=true}deb.userData.was=any;
  // 雲：跟著攝影機往前，一直循環
  const span=2600;clouds.forEach(c=>{const u=c.userData;let z=-(((target+u.off+t*u.v)%span))+tz+span*.55;c.position.set(u.x+Math.sin(t*.05+u.off)*20,u.y,z)});
  renderer.render(scene,cam)}
 function dispose(){for(const k of [...chunks.keys()])dropChunk(k);renderer.dispose();if(!o.renderer){try{renderer.forceContextLoss()}catch(e){}}}
 setStage(o.stage);
 return {resize,setView,render,dispose,setStage,project,destroyAt,_scene:scene,_cam:cam}
}
