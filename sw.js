// JAPAN FREE Walking service worker：只處理聊天推播通知，不快取任何檔案（網站更新照常）。
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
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
