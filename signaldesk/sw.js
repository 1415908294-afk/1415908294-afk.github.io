const CACHE='signaldesk-v1.1.0';
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','./index.html','./app.js','./browser-api.js','./style.css','./workbench.css','./workbench.js','./demo-data.json'])))});
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('signaldesk-')&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',event=>{let u=new URL(event.request.url);if(event.request.method!=='GET'||u.origin!==self.location.origin||!u.pathname.startsWith(new URL('./',self.location.href).pathname))return;event.respondWith(fetch(event.request).catch(()=>caches.match(event.request)))});
