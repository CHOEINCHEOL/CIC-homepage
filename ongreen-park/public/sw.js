const version='ongreen-v1';
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(['/','/icon192.png','/icon512.png','/manifest.webmanifest'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||url.origin!==location.origin||!['/','/manifest.webmanifest','/icon192.png','/icon512.png'].includes(url.pathname))return;
 e.respondWith(fetch(e.request).then(async response=>{
 if(response.ok&&!response.redirected){const c=await caches.open(version);await c.put(url.pathname,response.clone())}
 return response
 }).catch(()=>caches.match(url.pathname)))
});
