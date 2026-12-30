/* Matskanner: appen fungerar offline. Sidan hämtas alltid från nätet först så att nya versioner syns direkt. */
const CACHE = 'matskanner-v10';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())); });
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('matskanner-') && k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', e=>{
  const req = e.request, url = new URL(req.url);
  if(req.method!=='GET') return;
  if(url.origin===location.origin){
    // Nätet först, sparad kopia om man är offline
    e.respondWith(fetch(req).then(r=>{ if(r.ok){ const cp = r.clone(); caches.open(CACHE).then(c=>c.put(req, cp)); } return r; })
      .catch(()=>caches.match(req, {ignoreSearch:true}).then(r=>r || (req.mode==='navigate' ? caches.match('./index.html') : Response.error()))));
    return;
  }
  // Typsnitt och bibliotek (skanner, textläsare) ändras aldrig: sparad kopia först
  if(/fonts\.(googleapis|gstatic)\.com$|cdn\.jsdelivr\.net$/.test(url.hostname)){
    e.respondWith(caches.match(req).then(hit=>hit || fetch(req).then(r=>{ const cp = r.clone(); caches.open(CACHE).then(c=>c.put(req, cp)); return r; })));
  }
});
