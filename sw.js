// 한 번 연 뒤에는 인터넷 없이도 열려요. 인터넷이 있으면 새 파일을 먼저 받아요.
const NAME='study-plan-1',FILES=['./','index.html','engine.js','plan.json','font.woff2','manifest.webmanifest','icon-180.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('study-plan-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(NAME),old=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'&&await c.match('./'));
    if(old&&r.url.endsWith('font.woff2'))return old;
    const net=fetch(r,{cache:'no-cache'}).then(async x=>{if(x.ok)await c.put(r.mode==='navigate'?'./':r,x.clone());return x});
    e.waitUntil(net.catch(()=>{}));
    if(!old)return net;
    // 계획은 새 것이 중요하니 끝까지 기다리고, 나머지는 2초만 기다려요
    if(r.url.includes('plan.json'))return net.then(x=>x.ok?x:old).catch(()=>old);
    return Promise.race([net.then(x=>x.ok?x:old),new Promise(y=>setTimeout(y,2000,old))]).catch(()=>old);
  })());
});
