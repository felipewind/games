// Offline cache: network-first, cache fallback offline. 'no-cache' revalida com o servidor (o Pages manda guardar por 10 min).
importScripts('assets/version.js');
const C='games-v'+VERSION,F=['./','index.html','assets/i18n.js','assets/version.js','assets/cards.js','assets/cards.css','paciencia/','freecell/','campo-minado/','sudoku/','encanador/','quem-matou/','quem-matou/caso.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r})
  .catch(()=>caches.match(e.request,{ignoreSearch:true})))});
