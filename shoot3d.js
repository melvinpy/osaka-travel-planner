// JAPAN FREE Walking「機長出擊」的 3D 地面（three.js，MIT，放在 vendor/）。
// 攝影機從斜上方往下看（俯角約 58°），地面跟著遊戲往前捲：大阪港（觀覽車會轉）→ 港邊倉庫和吊車 → 街道（高低不同的房子、公寓、大樓）
// → 河（河道往下凹、橋、燈籠、招牌）→ 街道 → 公園（小山丘、池塘、櫻花、鳥居）→ 頭目出現時大阪城（護城河、石垣、天守閣）捲進來。
// 有太陽的影子、雲和雲影。只有地面是 3D，飛機、萌怪、子彈、分數還是畫在上面那層 2D 畫布（shoot.js）。
// 手機沒有 WebGL2 或載入失敗時，shoot.js 自動用原本的 2D 地面。
import * as T from './vendor/three.module.min.js';

const ROOF=['#c8553d','#4a7bb7','#8a8f98','#5a9e6f','#e3934a','#3f9a9a','#b5651d','#7a64b0'];
const WALL=['#f3e6cf','#ece4d8','#e2d3b8','#f1dcc8','#d3dde2','#efe9dc'];
const APT=['#e7e1d6','#c9d4dc','#e0c9a6','#bfc7d0','#d8cfc2','#a9c4d6'];
const TOWER=['#9fb4c8','#c7ccd3','#8fa7bd','#b8c6b0','#d6c3a5'];

function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function region(k){return k<=1?'sea':k==2?'shore':k<=5?'city':k==6?'river':k<=8?'city':'park'}

// 窗戶花紋（不用圖檔，直接算像素）：白底、藍灰色窗戶，牆的顏色由每棟房子自己的顏色乘上去
function winTex(cols,rows,door){const cw=8,ch=8,w=cols*cw,h=rows*ch,d=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,cx=x%cw,cy=y%ch,row=Math.floor(y/ch);let c=[255,252,246];
  const win=cx>=2&&cx<=5&&cy>=2&&cy<=5;if(win&&!(door&&row==0))c=cy==2||cx==2?[190,220,240]:[88,120,150];
  if(door&&row==0&&Math.floor(x/cw)==Math.floor(cols/2)&&cx>=2&&cx<=5&&cy<=5)c=[110,74,46];
  if(cy==0)c=[c[0]*.86,c[1]*.86,c[2]*.86];d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255}
 const t=new T.DataTexture(d,w,h,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true;return t}

export function createGround(canvas,o){
 o=o||{};const W=o.W||360,CH=o.CH||480;
 const renderer=o.renderer||new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setClearColor('#bfe3f5');renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const scene=new T.Scene();scene.fog=new T.Fog('#cfe8f5',1500,3200);
 const cam=new T.PerspectiveCamera(32,.5,20,5000);
 const hemi=new T.HemisphereLight('#f7faff','#a09a86',1.7);scene.add(hemi);
 const sun=new T.DirectionalLight('#fff4e0',2.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-420,right:420,top:560,bottom:-560,near:10,far:2000});sun.shadow.bias=-.0006;sun.shadow.normalBias=.6;
 scene.add(sun);scene.add(sun.target);

 // ---------- 共用的形狀和材質 ----------
 const G={box:new T.BoxGeometry(1,1,1).translate(0,.5,0),
  cyl:new T.CylinderGeometry(1,1,1,7).translate(0,.5,0),
  ball:new T.IcosahedronGeometry(1,1),
  roof:(()=>{const s=new T.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,1);s.lineTo(-.5,0);const g=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);g.rotateY(Math.PI/2);return g})(),
  frus:(a,b)=>new T.CylinderGeometry(a,b,1,4,1).rotateY(Math.PI/4).translate(0,.5,0)};
 const L=(c,x)=>new T.MeshLambertMaterial(Object.assign({color:c},x||{}));
 const top=L('#8a8f98');
 const M={flat:L('#ffffff'),tone:L('#ffffff',{flatShading:true}),
  house:[L('#fff',{map:winTex(3,1,true)}),L('#fff',{map:winTex(3,1,true)}),top,top,L('#fff',{map:winTex(3,1,true)}),L('#fff',{map:winTex(3,1,true)})],
  apt:null,tower:null,
  water:L('#3d9ad3',{transparent:true,opacity:.86}),ground:L('#ffffff',{vertexColors:true}),
  cloud:L('#ffffff',{transparent:true,opacity:.82,flatShading:true})};
 const wt=(c,r)=>{const m=L('#fff',{map:winTex(c,r,false)});return [m,m,top,top,m,m]};M.apt=wt(3,4);M.tower=wt(4,12);

 const m4=new T.Matrix4(),q=new T.Quaternion(),e3=new T.Euler(),v3=new T.Vector3(),s3=new T.Vector3(),col=new T.Color();
 function inst(geo,mat,list,shadow){if(!list.length)return null;const im=new T.InstancedMesh(geo,mat,list.length);
  list.forEach((a,i)=>{e3.set(a.rx||0,a.ry||0,a.rz||0);q.setFromEuler(e3);m4.compose(v3.set(a.x,a.y||0,a.z),q,s3.set(a.sx,a.sy,a.sz));im.setMatrixAt(i,m4);im.setColorAt(i,col.set(a.c||'#ffffff'))});
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.castShadow=shadow!==false;im.receiveShadow=true;return im}

 // ---------- 一塊地圖（360 寬 × 480 長，兩邊多蓋一些，斜看時畫面上方比較寬） ----------
 const chunks=new Map();let castleZ=null,castleRect=null;
 const wx=x2=>x2-W/2;
 function buildChunk(k){
  const r=mulberry(k*7919+13),R2=(a,b)=>a+r()*(b-a),pick=a=>a[Math.floor(r()*a.length)];
  const reg=region(k),grp=new T.Group(),zOf=y2=>-((k+1)*CH-y2);
  const L_={wall:[],apt:[],tower:[],roof:[],flat:[],tone:[],trunk:[],leaf:[],water:[]};
  const inCastle=(x2,y2)=>{if(!castleRect)return false;const m=(k+1)*CH-y2;return Math.abs(x2-W/2)<castleRect.w/2+14&&Math.abs(m-castleRect.m)<castleRect.d/2+14};
  // 地形高度：海和河往下凹，公園有小山丘
  const hills=[];if(reg=='park'){for(let i=0;i<5;i++){const side=r()<.5?-1:1;hills.push({x:W/2+side*R2(70,230),y:R2(70,410),r:R2(60,110),a:R2(22,44)})}}
  const hgt=(x2,y2)=>{
   if(reg=='sea')return -16;
   if(reg=='shore')return y2>296?-16:0;
   if(reg=='river')return (y2>170&&y2<290)?-16:0;
   if(reg=='park'){if(inCastle(x2,y2))return 0;let h=0;const fade=Math.sin(Math.PI*Math.min(1,Math.max(0,y2/CH))),away=Math.min(1,Math.max(0,(Math.abs(x2-W/2)-22)/60));
    for(const hl of hills){const d2=((x2-hl.x)**2+(y2-hl.y)**2)/(hl.r*hl.r);h+=hl.a*Math.exp(-d2*2.2)}return h*fade*away}
   return 0};
  const gcol=(x2,y2,h)=>{
   if(reg=='sea')return '#2a78ad';
   if(reg=='shore')return y2>296?'#2a78ad':y2>282?'#c9cdd2':y2>262?'#e7d6a6':'#c4c7cc';
   if(reg=='river')return (y2>170&&y2<290)?(y2<178||y2>282?'#9aa0a6':'#3b6f8c'):'#d8d2c0';
   if(reg=='park'){if(Math.abs(x2-W/2)<14)return '#e6d3a2';const n=Math.sin(x2*.21+y2*.17)*.5+Math.sin(x2*.07-y2*.11)*.5;return h>6?(n>0?'#86c765':'#7dbd5c'):(n>0?'#92d46f':'#8ccd69')}
   return '#d8d2c0'};
  // 地面：細格子，每個點照上面的高度和顏色
  const pg=new T.PlaneGeometry(720,CH,90,60);pg.rotateX(-Math.PI/2);const pos=pg.attributes.position,cols=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){const x2=pos.getX(i)+W/2,y2=pos.getZ(i)+CH/2,h=hgt(x2,y2);pos.setY(i,h);col.set(gcol(x2,y2,h));cols[i*3]=col.r;cols[i*3+1]=col.g;cols[i*3+2]=col.b}
  pg.setAttribute('color',new T.BufferAttribute(cols,3));pg.computeVertexNormals();pg.translate(0,0,-((k+.5)*CH));
  const gm=new T.Mesh(pg,M.ground);gm.receiveShadow=true;grp.add(gm);
  const water=(x0,y0,x1,y1,yy)=>{const p=new T.Mesh(new T.PlaneGeometry(x1-x0,y1-y0).rotateX(-Math.PI/2),M.water);p.position.set(wx((x0+x1)/2),yy==null?-5:yy,zOf((y0+y1)/2));p.receiveShadow=true;grp.add(p)};
  // 小工具
  const flat=(x0,y0,x1,y1,c,h,y)=>L_.flat.push({x:wx((x0+x1)/2),y:y||0,z:zOf((y0+y1)/2),sx:x1-x0,sy:h||.6,sz:y1-y0,c});
  const box=(x2,y2,w,d,h,c,y,list)=>(list||L_.flat).push({x:wx(x2),y:y||0,z:zOf(y2),sx:w,sy:h,sz:d,c});
  const tree=(x2,y2,s,c)=>{if(inCastle(x2,y2))return;const h=hgt(x2,y2);L_.trunk.push({x:wx(x2),y:h,z:zOf(y2),sx:1.6*s,sy:6*s,sz:1.6*s,c:'#7a5230'});L_.leaf.push({x:wx(x2),y:h+8*s,z:zOf(y2),sx:6*s,sy:5.6*s,sz:6*s,c:c||pick(['#4f9a45','#5aa84c','#468c3e'])})};
  const car=(x2,y2)=>{const c=pick(ROOF);box(x2,y2,8,14,4.5,c,0);box(x2,y2+1,7,7,3,'#dfeefa',4.5)};
  const road=(x0,y0,x1,y1,vert)=>{flat(x0,y0,x1,y1,'#62666f',.5);if(vert){for(let y=y0+4;y<y1;y+=16)box((x0+x1)/2,y+4,1.4,8,.7,'#f4f1e8')}else{for(let x=x0+4;x<x1;x+=16)box(x+4,(y0+y1)/2,8,1.4,.7,'#f4f1e8')}};
  // 一棟房子：矮的有斜屋頂，公寓平頂，大樓最高
  const bld=(x2,y2,w,d,kind)=>{if(inCastle(x2+w/2,y2+d/2))return;const cx=x2+w/2,cy=y2+d/2;
   if(kind=='house'){const h=R2(9,14);L_.wall.push({x:wx(cx),z:zOf(cy),sx:w,sy:h,sz:d,c:pick(WALL)});L_.roof.push({x:wx(cx),y:h,z:zOf(cy),sx:w+2,sy:R2(6,9),sz:d+2,ry:w>=d?0:Math.PI/2,c:pick(ROOF),...(w<d?{sx:d+2,sz:w+2}:{})})}
   else if(kind=='apt'){const h=R2(20,38);L_.apt.push({x:wx(cx),z:zOf(cy),sx:w,sy:h,sz:d,c:pick(APT)});box(cx,cy,w+1,d+1,1.6,pick(['#d8c3a0','#b8c8d8','#c9b6a3','#d9d2c4']),h);if(r()<.6)box(cx+R2(-w/4,w/4),cy+R2(-d/4,d/4),6,5,3.5,'#c9ccd1',h+1.6)}
   else{const h=R2(48,95);L_.tower.push({x:wx(cx),z:zOf(cy),sx:w,sy:h,sz:d,c:pick(TOWER)});box(cx,cy,w-6,d-6,3,'#8c949c',h);if(r()<.5){box(cx,cy,1.2,1.2,14,'#d0d4d8',h+3);box(cx,cy,2.4,2.4,2,'#ff4a3d',h+16)}}};
  const blocks=(y0,y1,x0,x1)=>{flat(x0,y0,x1,y1,'#efe7d4',.4);
   for(let yy=y0+4;yy<y1-10;yy+=34)for(let xx=x0+4;xx<x1-10;xx+=34){const w=Math.min(30,x1-4-xx),d=Math.min(30,y1-4-yy);if(w<14||d<14)continue;const p=r();
    if(p<.13){flat(xx,yy,xx+w,yy+d,'#9fd67e',.9);tree(xx+w/2,yy+d/2,1.2)}else if(p<.17){flat(xx,yy,xx+w,yy+d,'#bfc3ca',.7);car(xx+8,yy+d/2);if(w>22)car(xx+w-8,yy+d/2)}
    else if(p<.66)bld(xx,yy,w,d,'house');else if(p<.91)bld(xx,yy,w,d,'apt');else bld(xx,yy,w,d,'tower')}};
  if(reg=='sea'){water(-120,0,480,CH);for(let i=0;i<60;i++){const x=R2(-110,470),y=R2(5,475);box(x,y,R2(8,16),1.2,.3,'#e8f6ff',-4.9)}
   for(let i=0;i<7;i++){const bx=R2(0,360),by=R2(30,450);box(bx,by,9,22,4,'#ffffff',-5);box(bx,by+2,6,8,5,pick(['#e6261f','#0a5cff','#ffb400']),-1);flat(bx-3,by+12,bx+3,by+34,'#e8f6ff',.3,-4.7)}
   if(k==1){box(296,245,128,170,6,'#c3c7cd',-5);box(324,200,52,46,26,'#5fa8d3',1,L_.apt);tree(246,300,1);tree(350,310,1);fw={x:wx(276),z:zOf(250)}}}
  else if(reg=='shore'){water(-120,296,480,CH);road(162,0,198,246,true);flat(150,246,210,280,'#62666f',.5);box(180,262,26,26,2,'#86c86a',0);tree(180,262,1.4);
   [[20,30,120],[20,110,120],[20,190,120],[250,30,90],[250,110,90],[250,190,90],[-110,60,110],[-110,170,110],[380,60,90],[380,170,90]].forEach(([x,y,w],i)=>{L_.apt.push({x:wx(x+w/2),z:zOf(y+30),sx:w,sy:R2(18,28),sz:60,c:pick(['#4a7bb7','#8a8f98','#3f9a9a','#5a9e6f','#c8553d'])})});
   for(let i=0;i<6;i++)for(let j=0;j<1+Math.floor(r()*3);j++)box(227,46+i*34,24,12,7,ROOF[(i+j)%ROOF.length],j*7);
   // 港邊吊車
   [[300,268],[80,272]].forEach(([x,y])=>{box(x-10,y,3,3,46,'#e6261f',0);box(x+10,y,3,3,46,'#e6261f',0);box(x,y,26,4,4,'#ffffff',46);box(x,y+18,4,40,4,'#e6261f',50)});
   for(let i=0;i<3;i++)car(i%2?188:172,R2(20,230));box(90,400,9,22,4,'#fff',-5);box(280,430,9,22,4,'#fff',-5)}
  else if(reg=='city'){road(-120,0,480,11);road(-120,469,480,480);road(-120,229,480,251);blocks(11,229,-126,162);blocks(11,229,198,486);blocks(251,469,-126,162);blocks(251,469,198,486);road(162,0,198,CH,true);
   for(let yy=20;yy<CH;yy+=40){if(Math.abs(yy-240)<20||yy>460)continue;tree(157,yy,.8);tree(203,yy,.8)}
   for(let i=0;i<4;i++)car(i%2?189:171,R2(20,460));
   if(k==4){L_.tower.push({x:wx(92),z:zOf(360),sx:44,sy:140,sz:44,c:'#e9a23b'});box(92,360,30,30,6,'#8c949c',140);box(92,360,2,2,24,'#d0d4d8',146);box(92,360,4,4,3,'#ff4a3d',170)}}
  else if(reg=='river'){road(-120,0,480,11);road(-120,469,480,480);blocks(11,146,-126,162);blocks(11,146,198,486);blocks(314,469,-126,162);blocks(314,469,198,486);
   flat(-120,146,480,170,'#cdbf9f',.6);flat(-120,290,480,314,'#cdbf9f',.6);water(-120,170,480,290,-5);
   for(let i=0;i<30;i++){const x=-110+i*20;box(x,152,1,1,7,'#5a4a3a');L_.leaf.push({x:wx(x),y:8,z:zOf(152),sx:2.4,sy:2.8,sz:2.4,c:i%2?'#ff5a3d':'#ffb400'});box(x,308,1,1,7,'#5a4a3a');L_.leaf.push({x:wx(x),y:8,z:zOf(308),sx:2.4,sy:2.8,sz:2.4,c:i%2?'#ffb400':'#ff5a3d'})}
   for(let i=0;i<9;i++){const x=-100+i*60;box(x,140,30,2,14,pick(ROOF),8);box(x,140,2,2,8,'#666')}
   box(110,230,9,22,4,'#fff',-5);box(110,232,6,8,5,'#ffb400',-1);box(300,210,9,22,4,'#fff',-5);box(300,212,6,8,5,'#e6261f',-1);
   road(162,0,198,146,true);road(162,314,198,CH,true);
   box(180,230,44,168,3,'#8a8f98',-1);box(180,230,36,168,.6,'#62666f',2);box(160,230,2,168,4,'#e8e8e8',2);box(200,230,2,168,4,'#e8e8e8',2);box(180,230,10,10,16,'#7d838a',-16);
   box(64,230,16,140,3,'#c8281e',-1);for(let i=0;i<5;i++)box(64,176+i*27,2,2,6,'#8a1a14',2)}
  else{ // 公園
   if(k==9){for(let i=0;i<48;i++)L_.leaf.push({x:wx(-116+i*12.5),y:3,z:zOf(474),sx:7,sy:5,sz:5,c:'#4f8f3a'})}
   const ponds=[];if(r()<.6){const px=r()<.5?70:290,py=R2(140,340);if(!inCastle(px,py)){ponds.push([px,py]);const p=new T.Mesh(new T.CircleGeometry(1,28).rotateX(-Math.PI/2),M.water);p.scale.set(50,1,32);p.position.set(wx(px),hgt(px,py)+.8,zOf(py));grp.add(p);for(let i=0;i<3;i++)box(px-18+i*18,py+R2(-8,8),7,4,1.4,'#ffffff',hgt(px,py)+1)}}
   if(r()<.6){const ty=R2(80,400);if(!inCastle(180,ty)){box(167,ty,3,3,20,'#d9342b');box(193,ty,3,3,20,'#d9342b');box(180,ty,40,4,3,'#1b1b1b',20);box(180,ty,34,3,2.4,'#d9342b',15)}}
   for(let i=0;i<70;i++){const x=r()<.5?R2(-110,152):R2(208,470),y=R2(14,CH-14);if(ponds.some(([px,py])=>Math.abs(x-px)<56&&Math.abs(y-py)<38))continue;
    if(r()<.5)tree(x,y,R2(1.6,2.4),pick(['#f0a0bf','#f6b6cf','#ee93b5']));else tree(x,y,R2(1.5,2.3))}
   for(let i=0;i<6;i++){const y=R2(20,460);if(!inCastle(160,y)){box(158,y,2.4,2.4,5,'#b9bdc4',hgt(158,y));box(202,y,2.4,2.4,5,'#b9bdc4',hgt(202,y))}}}
  const add=m=>{if(m)grp.add(m)};
  add(inst(G.box,M.house,L_.wall));add(inst(G.box,M.apt,L_.apt));add(inst(G.box,M.tower,L_.tower));add(inst(G.roof,M.tone,L_.roof));
  add(inst(G.box,M.flat,L_.flat));add(inst(G.cyl,M.flat,L_.trunk));add(inst(G.ball,M.tone,L_.leaf));
  scene.add(grp);return grp}
 function dropChunk(k){const g=chunks.get(k);if(!g)return;scene.remove(g);g.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isMesh&&o.geometry&&o.geometry!==G.box)o.geometry.dispose()});chunks.delete(k)}

 // ---------- 觀覽車（第 2 塊海上的碼頭，會慢慢轉） ----------
 let fw=null;const wheel=new T.Group();
 {const rim=new T.Mesh(new T.TorusGeometry(34,1.3,6,40),L('#ffffff'));rim.castShadow=true;wheel.add(rim);
  for(let i=0;i<12;i++){const a=i*Math.PI/6,s=new T.Mesh(new T.BoxGeometry(.8,34,.8),L('#f0f0f0'));s.position.set(Math.cos(a)*17,Math.sin(a)*17,0);s.rotation.z=a-Math.PI/2;wheel.add(s);
   const gd=new T.Mesh(new T.BoxGeometry(5,5,5),L(ROOF[i%8]));gd.position.set(Math.cos(a)*34,Math.sin(a)*34,0);gd.castShadow=true;wheel.add(gd)}}
 const wheelBase=new T.Group();wheelBase.add(wheel);wheel.position.y=44;
 [[-1],[1]].forEach(([s])=>{const leg=new T.Mesh(new T.BoxGeometry(2.4,48,2.4).translate(0,24,0),L('#e6261f'));leg.rotation.z=s*.28;leg.position.x=s*12;leg.castShadow=true;wheelBase.add(leg)});
 wheelBase.scale.setScalar(1.6);wheelBase.visible=false;scene.add(wheelBase);

 // ---------- 大阪城（頭目出現時捲進來） ----------
 const castle=new T.Group();
 {const add=(geo,c,x,y,z,sx,sy,sz,sh)=>{const m=new T.Mesh(geo,L(c,{flatShading:true}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=sh!==false;m.receiveShadow=true;castle.add(m);return m};
  add(G.box,'#2f7fb5',0,-1,0,320,1.6,360,false);add(G.box,'#8d939a',0,-1,0,334,2.2,374,false);add(G.box,'#2f7fb5',0,-.6,0,320,2.2,360,false);
  add(G.box,'#9aa0a6',0,0,0,246,16,290);add(G.box,'#86c86a',0,16,0,226,1.2,270,false);add(G.box,'#8a8f98',0,0,186,30,8,40);
  const keep0=castle.children.length;
  add(G.frus(36,50),'#8d939a',0,17,-10,1,24,1);
  const tier=(w,h,d,y,rb,rt,rh)=>{add(G.box,'#fffaf0',0,y,-10,w,h,d);for(let i=0;i<4;i++)add(G.box,'#2a1d16',-w/2+w*(i+.5)/4,y+h*.35,-10+d/2+.3,w/8,h*.35,.6,false);add(G.frus(rt,rb),'#3f8f6e',0,y+h,-10,1,rh,1)};
  tier(56,18,42,41,42,24,11);tier(40,15,30,70,31,16,10);tier(28,13,22,95,23,12,9);
  add(new T.ConeGeometry(18,14,4,1).rotateY(Math.PI/4).translate(0,7,0),'#3f8f6e',0,117,-10,1,1,1);
  add(G.box,'#ffb400',-9,128,-10,2.4,4,2.4);add(G.box,'#ffb400',9,128,-10,2.4,4,2.4);
  const keep=new T.Group();castle.children.slice(keep0).forEach(m=>keep.add(m));keep.scale.setScalar(1.7);keep.position.set(0,16*(1-1.7),-10*(1-1.7)+20);castle.add(keep);
  [[-95,-120],[95,-118],[-95,110],[95,108],[-70,70],[70,66]].forEach(([x,z],i)=>{add(G.cyl,'#7a5230',x,17,z,1.8,6,1.8);add(G.ball,i%2?'#f0a0bf':'#4f9a45',x,29,z,9,8,9)})}
 castle.visible=false;scene.add(castle);

 // ---------- 雲（比地面高很多，有影子，慢慢飄） ----------
 const clouds=[];
 for(let i=0;i<7;i++){const c=new T.Group();const n=4+Math.floor(Math.random()*3);for(let j=0;j<n;j++){const b=new T.Mesh(G.ball,M.cloud);b.position.set((j-n/2)*14+Math.random()*6,Math.random()*5,Math.random()*12-6);const s=10+Math.random()*9;b.scale.set(s,s*.62,s);b.castShadow=true;c.add(b)}
  c.userData={x:(i%2?1:-1)*(140+Math.random()*150),off:i*420+Math.random()*200,y:230+Math.random()*80,v:4+Math.random()*5};scene.add(c);clouds.push(c)}

 let VW=W,VH=640,aspect=.5,last=0;
 function resize(w,h,dpr){renderer.setPixelRatio(Math.min(dpr||1,2));renderer.setSize(w,h,false);aspect=w/h;cam.aspect=aspect;cam.updateProjectionMatrix()}
 function setView(w,h){VW=w;VH=h}
 function setCastle(m){if(m==null){if(castleZ!=null){castleZ=null;castleRect=null;castle.visible=false}return}
  if(castleZ===m)return;castleZ=m;castleRect={m,w:340,d:380};castle.position.set(0,0,-m);castle.visible=true;
  // 城下面那幾塊地重蓋：把樹、池塘、山丘讓開
  for(const k of [...chunks.keys()]){const a=k*CH,b=(k+1)*CH;if(b>m-220&&a<m+220){dropChunk(k)}}}
 function render(scroll,castleMap,t){
  setCastle(castleMap);
  const target=scroll+VH*.5,tz=-target,tilt=55*Math.PI/180,D=(VW*.56)/(Math.tan(cam.fov*Math.PI/360)*aspect);
  cam.position.set(0,D*Math.sin(tilt),tz+D*Math.cos(tilt));cam.lookAt(0,0,tz-VH*.04);
  sun.position.set(-260,620,tz+260);sun.target.position.set(0,0,tz);
  // 需要的地圖塊：畫面下緣往後一塊到上緣（遠處看得比較多）
  const k0=Math.max(0,Math.floor((scroll-CH*.6)/CH)),k1=Math.floor((scroll+VH*1.9)/CH)+1;
  for(const k of [...chunks.keys()])if(k<k0-1||k>k1+1)dropChunk(k);
  for(let k=k0;k<=k1;k++)if(!chunks.has(k))chunks.set(k,buildChunk(k));
  // 觀覽車只在第 2 塊
  if(fw&&chunks.has(1)){wheelBase.visible=true;wheelBase.position.set(fw.x,1,fw.z);wheel.rotation.z=t*.25}else wheelBase.visible=false;
  // 雲：跟著攝影機往前，一直循環
  const span=2600;clouds.forEach(c=>{const u=c.userData;let z=-(((target+u.off+t*u.v)%span))+tz+span*.55;c.position.set(u.x+Math.sin(t*.05+u.off)*20,u.y,z)});
  renderer.render(scene,cam)}
 function dispose(){for(const k of [...chunks.keys()])dropChunk(k);renderer.dispose();if(!o.renderer){try{renderer.forceContextLoss()}catch(e){}}}
 return {resize,setView,render,dispose,_scene:scene,_cam:cam}
}
