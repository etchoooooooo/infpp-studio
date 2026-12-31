const version='infpp-20a',shell=['./','index.html','style.css?v=20','app.js?v=20','config.js','studio.webmanifest',...['0.webp','1.webp','2.webp','3.webp','icons.js','firebase-web.js','mark.svg','qr.js','studio-192.png','studio-512.png','latin.woff2','arabic.woff2'].map(f=>'assets/'+f)]
const urls=new Set(shell.map(p=>new URL(p,self.registration.scope).href))
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(shell)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('infpp-')&&k!==version).map(k=>caches.delete(k)))).then(()=>clients.claim())))
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&urls.has(e.request.url))e.respondWith(fetch(e.request).then(r=>{if(r.ok){const clone=r.clone();caches.open(version).then(c=>c.put(e.request,clone))}return r}).catch(()=>caches.match(e.request)))})
