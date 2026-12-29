const root=self.registration.scope, home=root+'index.html', key='textbook:'+root+':1';
const assets=['manifest.webmanifest','icon192.png','icon512.png'].map(x=>root+x);
async function save(response){
 if(!response.ok||response.redirected||!response.headers.get('content-type')?.includes('text/html'))throw Error('Invalid page');
 const copy=response.clone();
 if(!(await copy.text()).includes('id="guideBtn"'))throw Error('Incomplete page');
 await (await caches.open(key)).put(home,response);
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(key);
 await cache.addAll(assets);
 await save(await fetch(home,{cache:'reload'}));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET')return;
 u.search='';u.hash='';
 if(assets.includes(u.href)){
 event.respondWith(caches.match(u.href,{cacheName:key}).then(r=>r||fetch(req)));return;
 }
 if(req.mode!=='navigate'||![home,root].includes(u.href))return;
 const network=fetch(req,{cache:'no-cache'});
 event.waitUntil(network.then(r=>save(r.clone())).catch(()=>{}));
 event.respondWith((async()=>{
 const local=await caches.match(home,{cacheName:key});
 if(!local)return network;
 return Promise.race([network.then(r=>r.ok?r:local,()=>local),new Promise(resolve=>setTimeout(()=>resolve(local),2400))]);
 })());
});
