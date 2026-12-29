const cache='little-wins-v2',assets=['./','./index.html','./app.js','./style.css','./manifest.webmanifest','./small.png','./icon.png'];
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(assets)).then(()=>self.skipWaiting()));
self.onactivate=e=>e.waitUntil(self.clients.claim());
self.onfetch=e=>{
 if(!e.request.url.startsWith(self.registration.scope)||e.request.method!=='GET')return;
 e.respondWith(fetch(e.request).catch(async()=> (await caches.open(cache)).match(e.request.mode==='navigate'?'./index.html':e.request)));
};
