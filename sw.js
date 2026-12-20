const CACHE='wordcraft-offline-v21';
const FILES=['./','./index.html','./styles.css','./app.js','./dictionary.json','./logo.png','./icon.png','./manifest.webmanifest','./fonts/dm-sans-latin.woff2','./fonts/dm-sans-latin-ext.woff2','./fonts/dm-serif-display-latin.woff2','./fonts/dm-serif-display-latin-ext.woff2'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(Promise.all([self.clients.claim(),caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key))))]));
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
  event.respondWith(fetch(event.request).then(response=>{
    if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));}
    return response;
  }).catch(()=>caches.match(event.request).then(cached=>cached||caches.match('./index.html'))));
});
