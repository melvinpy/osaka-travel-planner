// JAPAN FREE Walking service worker：聊天推播通知＋離線備份。
// 離線備份：有網路時一律先抓最新的（網站更新照常），抓不到（例如飛航模式）才用手機裡存的那份。
// 只存這個網站自己的檔案和地圖程式庫、字型；不存地圖圖磚、不存 Supabase 的資料。
const CN='jfw-offline-v1';
function okUrl(u){try{const x=new URL(u);if(x.origin===self.location.origin)return !/\/sw\.js$/.test(x.pathname)&&!/[?&]t=/.test(x.search);return /(^|\.)cdnjs\.cloudflare\.com$|^fonts\.(googleapis|gstatic)\.com$/.test(x.hostname)}catch(e){return false}}
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{try{const ks=await caches.keys();await Promise.all(ks.filter(k=>k.startsWith('jfw-offline-')&&k!==CN).map(k=>caches.delete(k)))}catch(x){}await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||!okUrl(r.url))return;
 const nav=r.mode==='navigate',key=nav?self.registration.scope:r;
 e.respondWith((async()=>{
  // 打開網頁（navigate）時不吃手機的 HTTP 快取，一定跟 GitHub 問最新的 index.html，免得重開 App 還是舊版、一直跳「有新功能」
  try{const res=nav?await fetch(r.url,{cache:'no-cache',credentials:'same-origin'}):await fetch(r);if(res&&(res.ok||res.type==='opaque')){const c=await caches.open(CN);c.put(key,res.clone()).catch(()=>{})}return res}
  catch(err){const c=await caches.open(CN);const m=nav?await c.match(key):(await c.match(r)||await c.match(r,{ignoreSearch:true}));if(m)return m;throw err}
 })());
});
self.addEventListener('message',e=>{const d=e.data||{};if(d.type!=='jfw-cache')return;
 e.waitUntil((async()=>{const c=await caches.open(CN);let n=0;
  try{const res=await fetch(self.registration.scope,{cache:'no-cache'});if(res.ok){await c.put(self.registration.scope,res);n++}}catch(x){}
  for(const u of (d.urls||[]).slice(0,80)){if(!okUrl(u))continue;try{const x=new URL(u);if(x.origin===self.location.origin&&(x.pathname.endsWith('/')||x.pathname.endsWith('/index.html')))continue;
   const res=await fetch(u,x.origin===self.location.origin?{cache:'no-cache'}:{mode:'no-cors'});if(res&&(res.ok||res.type==='opaque')){await c.put(u,res);n++}}catch(x){}}
  if(e.source)e.source.postMessage({type:'jfw-cached',n});
 })());
});
self.addEventListener('push',e=>{
 let d={};try{d=e.data?e.data.json():{}}catch(x){d={title:'JAPAN FREE Walking',body:e.data?e.data.text():''}}
 const title=d.title||'JAPAN FREE Walking';
 e.waitUntil((async()=>{
  try{if(self.navigator.setAppBadge&&d.badge)await self.navigator.setAppBadge(d.badge)}catch(x){}
  const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  cs.forEach(c=>c.postMessage({type:'jfw-push'}));
  await self.registration.showNotification(title,{body:d.body||'有新訊息',tag:d.tag||'jfw',renotify:true,
   icon:'icon-192.png',badge:'icon-192.png',data:{url:d.url||'./',group:d.group,peer:d.peer}});
 })());
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();const d=e.notification.data||{};
 e.waitUntil((async()=>{
  const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const c of cs){if(c.url.startsWith(self.registration.scope)){try{await c.focus()}catch(x){}c.postMessage({type:'jfw-open',group:d.group,peer:d.peer});return}}
  await self.clients.openWindow(d.url||'./');
 })());
});
