// Keeps a copy of the trainer on the device so the Home Screen icon opens with no internet.
// Online: always asks the site for the newest page, past the browser's own saved copy, so links need no ?v= tag. Offline or slow: uses the copy.
const CACHE='chair-flying-v1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./','./kb.js'])).catch(()=>{}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||!/^https?:/.test(req.url)||/\.mp4$/.test(new URL(req.url).pathname))return;   // video streams in pieces, straight from the site
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),4000);
    try{
      const res=await fetch(req,Object.assign({signal:ctl.signal},new URL(req.url).origin===self.location.origin?{cache:'no-cache'}:{}));
      clearTimeout(timer);
      if(res&&(res.ok||res.type==='opaque'))cache.put(req,res.clone()).catch(()=>{});
      return res;
    }catch(err){
      clearTimeout(timer);
      const hit=await cache.match(req,{ignoreSearch:true})||(req.mode==='navigate'?await cache.match('./'):null);
      if(hit)return hit;
      throw err;
    }
  })());
});
