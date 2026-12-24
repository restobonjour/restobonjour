const C='bonjour-v8',A=['./','index.html','app.js','config.js','menu.js','manifest.json','icon-192.png','hero.jpg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>skipWaiting())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 e.respondWith(fetch(r).then(s=>{const c=s.clone();caches.open(C).then(x=>x.put(r,c));return s}).catch(()=>caches.match(r,{ignoreSearch:true})))});
