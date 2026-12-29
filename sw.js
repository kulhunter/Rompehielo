const CACHE='rompehielo-commercial-v5-dantagle';
const STATIC=['./index.html','./shop.css','./shop.js','./deck.mjs','./avatar.mjs','./back-art.mjs','./editor.mjs','./extra.mjs','./data/demo.json','./config.js','./pdf.js','./print-preview.mjs','./assets/mazo-dan-jacque.webp','./assets/qr-demo.png','./vendor/jspdf.umd.min.js','./juego-gratis.html','./styles.css','./app.js','./data/questions.json','./icons/icon.svg','./manifest.json'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(STATIC)));self.skipWaiting()});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rompehielo')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 // Do not cache payments, order status, API responses or cross-origin requests.
 if(req.method!=='GET'||url.origin!==self.location.origin)return;
 event.respondWith(fetch(req).then(resp=>{
  if(resp.ok&&!url.search)caches.open(CACHE).then(cache=>cache.put(req,resp.clone())).catch(()=>{});
  return resp;
 }).catch(async()=>{let saved=await caches.match(req);if(saved)return saved;if(req.mode==='navigate'&&!url.search)return caches.match('./index.html');return Response.error()}));
});
