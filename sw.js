"use strict";
const CACHE="kanan-v33-production-cache-9";
const ASSETS=["./index.html","./about-ar.html","./about-en.html","./style-v33.css","./calculator-v33.js","./app-v33.js","./manifest.json","./privacy.html","./icon-192.png","./icon-512.png","./apple-touch-icon.png","./cover-v33.png","./project-backup-v33.js","./Kanan-Solar-Pro-V3.3-User-Guide-AR.pdf","./Kanan-Solar-Pro-V3.3-User-Guide-EN.pdf"];
if(new URL(self.registration.scope).pathname!=="/solar-energy-calculator/")throw Error("Wrong production app scope");
const urls=ASSETS.map(path=>new URL(path,self.registration.scope).href);
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);await cache.addAll(urls.map(url=>new Request(url,{cache:"reload"})));await self.skipWaiting()
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith("kanan-v33-production-cache-")&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()
})()));
self.addEventListener("fetch",event=>{
 const req=event.request,url=new URL(req.url),scope=new URL(self.registration.scope);
 if(req.method!=="GET"||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
 // Serve a consistent version of the app shell; unlisted paths use the network.
 if(req.mode==="navigate"){
  const target=url.pathname===scope.pathname?new URL("index.html",scope).href:url.origin+url.pathname;
  if(!urls.includes(target))return;
  event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(target)||fetch(req)})());return
 }
 const target=url.origin+url.pathname;
 if(urls.includes(target)){event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(target)||fetch(req)})())}
});
