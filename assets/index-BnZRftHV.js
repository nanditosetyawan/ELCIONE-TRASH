const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/MobileApp-pCB6IE2A.js","assets/vue-CHNBWL53.js","assets/gsap-DdEiTQuA.js","assets/letters-BWIFo39p.js","assets/ScrollTrigger-DaF8cvux.js","assets/MobileApp-BdJiJYbp.css","assets/App-DG69HOnh.js","assets/cat-cursor-DzrWdoar.js","assets/App-O9oFqQh-.css"])))=>i.map(i=>d[i]);
import{r as z,c as Y,n as G}from"./vue-CHNBWL53.js";(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const r of document.querySelectorAll('link[rel="modulepreload"]'))i(r);new MutationObserver(r=>{for(const o of r)if(o.type==="childList")for(const l of o.addedNodes)l.tagName==="LINK"&&l.rel==="modulepreload"&&i(l)}).observe(document,{childList:!0,subtree:!0});function n(r){const o={};return r.integrity&&(o.integrity=r.integrity),r.referrerPolicy&&(o.referrerPolicy=r.referrerPolicy),r.crossOrigin==="use-credentials"?o.credentials="include":r.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function i(r){if(r.ep)return;r.ep=!0;const o=n(r);fetch(r.href,o)}})();const K="modulepreload",X=function(e){return"/ELCIONE-TRASH/"+e},j={},S=function(t,n,i){let r=Promise.resolve();if(n&&n.length>0){let l=function(a){return Promise.all(a.map(d=>Promise.resolve(d).then(s=>({status:"fulfilled",value:s}),s=>({status:"rejected",reason:s}))))};document.getElementsByTagName("link");const c=document.querySelector("meta[property=csp-nonce]"),m=c?.nonce||c?.getAttribute("nonce");r=l(n.map(a=>{if(a=X(a),a in j)return;j[a]=!0;const d=a.endsWith(".css"),s=d?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${a}"]${s}`))return;const f=document.createElement("link");if(f.rel=d?"stylesheet":K,d||(f.as="script"),f.crossOrigin="",f.href=a,m&&f.setAttribute("nonce",m),document.head.appendChild(f),d)return new Promise((v,g)=>{f.addEventListener("load",v),f.addEventListener("error",()=>g(new Error(`Unable to preload CSS for ${a}`)))})}))}function o(l){const c=new Event("vite:preloadError",{cancelable:!0});if(c.payload=l,window.dispatchEvent(c),!c.defaultPrevented)throw l}return r.then(l=>{for(const c of l||[])c.status==="rejected"&&o(c.reason);return t().catch(o)})},H="(max-width: 767px), ((pointer: coarse) and (max-width: 1024px)), ((max-width: 960px) and (max-height: 520px))",Q=()=>typeof window<"u"&&window.matchMedia(H).matches,J=()=>{const e=document.activeElement;return e instanceof HTMLElement?!!e.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]'):!1},$=(e,t)=>{const n=document.body??document.documentElement;if(!n)return t;const i=document.createElement("div");if(i.setAttribute("aria-hidden","true"),i.style.cssText="position:fixed;top:0;left:-9999px;width:0;padding:0;margin:0;border:0;visibility:hidden;pointer-events:none;",i.style.height=e,!i.style.height)return t;n.appendChild(i);const r=i.getBoundingClientRect().height;return i.remove(),Number.isFinite(r)&&r>0?Math.round(r):t},N=(e,t)=>{const n=window.screen?.orientation?.type;return typeof n=="string"&&n.length>0?n.startsWith("landscape"):J()?e>t:window.matchMedia("(orientation: landscape)").matches},Ae=(e,t)=>{let n=390,i=667,r=844,o=1,l=1,c=!1,m=null,a=null;const d=()=>{const g=Math.max(1,Math.round(document.documentElement.clientWidth||window.innerWidth)),b=Math.max(1,Math.round(window.innerHeight)),w=$("100svh",b),u=Math.max(w,$("100lvh",Math.max(b,w))),p=Math.max(.82,Math.min(g/390,1.13)),k=Math.max(.45,Math.min(p,w/700)),T=N(g,u);n=g,i=w,r=u,o=p,l=k,c=T;const h=e.style;h.setProperty("--mob-vw",`${g}px`),h.setProperty("--mob-svh",`${w}px`),h.setProperty("--mob-lvh",`${u}px`),h.setProperty("--mu",`${p.toFixed(4)}px`),h.setProperty("--mu-y",`${k.toFixed(4)}px`),h.setProperty("--paper-backprint-url",'url("/ELCIONE-TRASH/photo-paper-backprint.svg")'),h.getPropertyValue("--lamp-fx")||h.setProperty("--lamp-fx","82%"),h.getPropertyValue("--lamp-fy")||h.setProperty("--lamp-fy","74%"),h.getPropertyValue("--lamp-fr")||h.setProperty("--lamp-fr","clamp(155px, calc(185 * var(--mu)), 220px)")},s=(g=!1)=>{const b=Math.max(1,Math.round(document.documentElement.clientWidth||window.innerWidth)),w=Math.max(i,$("100lvh",Math.max(window.innerHeight,i))),u=N(b,w),p=Math.abs(b-n)>2;if(!g&&!p&&!(u!==c)){const T=Math.max(1,Math.round(window.innerHeight)),h=Math.max(r,w,T);h>r&&(r=h,e.style.setProperty("--mob-lvh",`${h}px`));return}d(),t?.()},f=()=>{m===null&&(m=window.requestAnimationFrame(()=>{m=null,s(!1)}))},v=()=>{f(),a!==null&&window.clearTimeout(a),a=window.setTimeout(()=>{a=null,s(!1)},140)};return d(),window.addEventListener("resize",f,{passive:!0}),window.addEventListener("orientationchange",v,{passive:!0}),{getVw:()=>n,getSvh:()=>i,getLvh:()=>r,getMu:()=>o,getMuY:()=>l,isLandscape:()=>c,remeasure:(g=!1)=>{d(),g&&t?.()},cleanup:()=>{window.removeEventListener("resize",f),window.removeEventListener("orientationchange",v),m!==null&&(window.cancelAnimationFrame(m),m=null),a!==null&&(window.clearTimeout(a),a=null)}}},Z="/ELCIONE-TRASH/assets/sodara-sodara-CWs-W3kI.mp3",ee=Object.assign({"./sodara-sodara.mp3":Z}),te=Object.values(ee),ne="/ELCIONE-TRASH/assets/Ariana%20Grande%20-%20Past%20Life-DSW4Pq-Y.mp3",oe="/ELCIONE-TRASH/assets/Reality%20Club%20-%20Am%20I%20Bothering%20You-BqyK2IFt.mp3",re="/ELCIONE-TRASH/assets/SIENNA%20SPIRO%20-%20The%20End%20Of%20The%20World-CXVNnzl2.mp3",ie=Object.assign({"./Ariana Grande - Past Life.mp3":ne,"./Reality Club - Am I Bothering You.mp3":oe,"./SIENNA SPIRO - The End Of The World.mp3":re}),_=(e,t)=>(e[t]&127)<<21|(e[t+1]&127)<<14|(e[t+2]&127)<<7|e[t+3]&127,F=(e,t)=>(e[t]<<24|e[t+1]<<16|e[t+2]<<8|e[t+3])>>>0,ae=e=>{const t=new Uint8Array(e);if(t.length<10||t[0]!==73||t[1]!==68||t[2]!==51)return null;const n=t[3];if(n!==3&&n!==4)return null;const i=_(t,6),r=Math.min(t.length,10+i);let o=10;if((t[5]&64)!==0&&o+4<=r){const l=n===4?_(t,o):F(t,o);o+=n===4?l:l+4}for(;o+10<=r;){const l=String.fromCharCode(t[o],t[o+1],t[o+2],t[o+3]);if(l==="\0\0\0\0")break;const c=n===4?_(t,o+4):F(t,o+4),m=o+10;if(c<=0||m+c>t.length)break;const a=Math.min(r,m+c);if(l==="APIC"&&c>4){const d=t[m];let s=m+1,f="";for(;s<a&&t[s]!==0;)f+=String.fromCharCode(t[s]),s++;if(s++,s++,d===1||d===2){for(;s+1<a&&!(t[s]===0&&t[s+1]===0);)s+=2;s+=2}else{for(;s<a&&t[s]!==0;)s++;s++}if(s<a){const v=t.slice(s,a),g=new Blob([v],{type:f||"image/jpeg"});return URL.createObjectURL(g)}}o=a}return null},se=Object.entries(ie).map(([e,t],n)=>{const i=e.split("/").pop()?.replace(/\.[^/.]+$/,"")??`Track ${n+1}`,r=i.split(" - "),o=r.length>1?r[0].trim():"Unknown Artist",l=(r.length>1?r.slice(1).join(" - "):i).replace(/[-_]+/g," ").trim();return{id:n+1,title:l,artist:o,cover:"",src:t}}),D=z(se),le=async e=>{try{const t=await fetch(e,{headers:{Range:"bytes=0-524287"}});if(!t.ok)return null;let n=await t.arrayBuffer();const i=new Uint8Array(n);if(i.length<10||i[0]!==73||i[1]!==68||i[2]!==51)return null;const r=i[3];if(r===3||r===4){const o=_(i,6);if(10+o>i.length){const l=Math.min(10+o-1,8388608),c=await fetch(e,{headers:{Range:`bytes=0-${l}`}});if(!c.ok)return null;n=await c.arrayBuffer()}}return ae(n)}catch{return null}};let B=!1;const ce=()=>{B||(B=!0,D.forEach(e=>{le(e.src).then(t=>{t&&(e.cover=t)})}))},de="elcione-assets-v1",C=/\.(mp4|webm|mov|m4v)(\?.*)?$/i,ue=e=>{try{return new URL(e,window.location.origin).href}catch{return e}},me=()=>{const e="/ELCIONE-TRASH/",t=[{url:`${e}BagelFatOne-Regular.ttf`,kind:"font"},{url:`${e}fonts/kalam-400-latin.woff2`,kind:"font"},{url:`${e}fonts/kalam-400-latin-ext.woff2`,kind:"font"},{url:`${e}kincir-merah.svg`,kind:"image"},{url:`${e}kincir-biru.svg`,kind:"image"},{url:`${e}photo-paper-backprint.svg`,kind:"image"},{url:`${e}favicon.png`,kind:"image"},{url:`${e}photos/01-hero/hero-01.jpg`,kind:"image"},{url:`${e}photos/01-hero/hero-02.jpg`,kind:"image"},{url:`${e}photos/01-hero/hero-03.jpg`,kind:"image"},{url:`${e}photos/01-hero/hero-04.jpg`,kind:"image"},{url:`${e}photos/02-intro/intro-01.jpg`,kind:"image"},{url:`${e}photos/02-intro/intro-02.jpg`,kind:"image"},{url:`${e}photos/02-intro/intro-03.jpg`,kind:"image"},{url:`${e}photos/02-intro/intro-04.jpg`,kind:"image"},{url:`${e}photos/03-see-all/see-all-01.jpg`,kind:"image"},{url:`${e}photos/03-see-all/see-all-02.jpg`,kind:"image"},{url:`${e}photos/03-see-all/see-all-03.jpg`,kind:"image"},{url:`${e}photos/03-see-all/see-all-04.jpg`,kind:"image"},{url:`${e}photos/03-see-all/see-all-05.jpg`,kind:"image"},{url:`${e}photos/03-see-all/see-all-06.jpg`,kind:"image"},{url:`${e}photos/03-see-all/see-all-07.jpg`,kind:"image"},{url:`${e}photos/04-gallery-cards/card-01.jpg`,kind:"image"},{url:`${e}photos/04-gallery-cards/card-02.jpg`,kind:"image"},{url:`${e}photos/04-gallery-cards/card-03.jpg`,kind:"image"},{url:`${e}photos/04-gallery-cards/card-04.jpg`,kind:"image"},{url:`${e}photos/04-gallery-cards/card-05.jpg`,kind:"image"},{url:`${e}photos/04-gallery-cards/card-06.jpg`,kind:"image"}];for(const n of te)n&&!C.test(n)&&t.push({url:n,kind:"audio"});for(const n of D)n.src&&!C.test(n.src)&&t.push({url:n.src,kind:"audio"});return t},pe=()=>{if(typeof window>"u"||!("serviceWorker"in navigator))return;const e="/ELCIONE-TRASH/";navigator.serviceWorker.register(`${e}sw.js`,{scope:e}).catch(()=>{})},fe=async(e,t)=>{const n=new AbortController,i=window.setTimeout(()=>n.abort(),t);try{return await fetch(e,{cache:"default",credentials:"same-origin",signal:n.signal})}finally{window.clearTimeout(i)}},I=(e,t=6e3)=>new Promise(n=>{const i=new Image;let r=!1;const o=()=>{r||(r=!0,window.clearTimeout(l),n())},l=window.setTimeout(o,t);i.decoding="async",i.onload=()=>{typeof i.decode=="function"?i.decode().then(o).catch(o):o()},i.onerror=o,i.src=e,i.complete&&i.naturalWidth>0&&(typeof i.decode=="function"?i.decode().then(o).catch(o):o())}),he=async e=>{try{const t=await e.clone().blob(),n=URL.createObjectURL(t);try{await I(n,2500)}finally{URL.revokeObjectURL(n)}}catch{}},ge=async(e=4500)=>{if(!(typeof document>"u"||!document.fonts))try{await Promise.race([Promise.allSettled([document.fonts.load('400 32px "Bagel Fat One"'),document.fonts.load('400 16px "Space Mono"'),document.fonts.load('400 20px "Kalam"'),document.fonts.ready]),new Promise(t=>window.setTimeout(t,e))])}catch{}},we=async()=>{if(typeof window>"u"||!("caches"in window))return null;try{return await window.caches.open(de)}catch{return null}},ye=async e=>{const t=performance.now();pe();const n=me();if(!e.isMobile)try{const u=await S(()=>import("./cat-cursor-DzrWdoar.js"),[]);for(const p of u.getCatCursorAssetUrls())!p||C.test(p)||n.push({url:p,kind:p.toLowerCase().endsWith(".js")?"script":"audio"})}catch{}const i=new Set,r=[];for(const u of n){const p=ue(u.url);i.has(p)||C.test(p)||(i.add(p),r.push({url:p,kind:u.kind}))}const o=await we(),l=o!==null,c=!!(typeof navigator<"u"&&navigator.serviceWorker&&navigator.serviceWorker.controller),m=r.length+1;let a=0,d=0,s=0;const f=()=>{const u=Math.min(100,Math.round(a/Math.max(1,m)*100));e.onProgress?.({loaded:a,total:m,percent:u,fromCache:d,fromNetwork:s,allFromCache:s===0&&d>0})};f();const v=async u=>{try{const p=o?await o.match(u.url):void 0;if(p&&p.ok&&p.status===200){d++,u.kind==="image"&&(c?await I(u.url,3e3):await he(p));return}s++;const k=await fe(u.url,8e3);if(k.ok&&k.status===200){if(o)try{await o.put(u.url,k.clone())}catch{}u.kind==="image"&&await I(u.url,4e3)}}catch{}finally{a++,f()}},g=6;let b=0;const w=Array.from({length:Math.min(g,r.length)},async()=>{for(;b<r.length;){const u=b++;await v(r[u])}});return await Promise.race([Promise.all(w),new Promise(u=>window.setTimeout(u,12e3))]),await ge(),a=m,f(),ce(),{loaded:a,total:m,percent:100,fromCache:d,fromNetwork:s,allFromCache:s===0&&d>0,durationMs:Math.round(performance.now()-t),cacheApiAvailable:l}},y="elcione-preloader",V="elcione-preloader-style",ve=()=>{document.documentElement.classList.add("elcione-preloading");let e=document.getElementById(V);e||(e=document.createElement("style"),e.id=V,e.setAttribute("data-elcione-preloader","true"),e.textContent=`
html.elcione-preloading,
html.elcione-preloading body {
  overflow: hidden !important;
}
@keyframes elcLoadingRingSpin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
#${y} {
  position: fixed;
  inset: 0;
  z-index: 9500;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24px;
  padding: 24px;
  background: var(--surface-dark, #17140f);
  color: #f5f0e6;
  opacity: 1;
  transition: opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: opacity;
  -webkit-user-select: none;
  user-select: none;
}
#${y}.is-leaving {
  opacity: 0;
  pointer-events: none;
}
#${y} .elc-ring-wrap {
  position: relative;
  width: 84px;
  height: 84px;
  display: flex;
  align-items: center;
  justify-content: center;
}
#${y} .elc-ring-svg {
  width: 100%;
  height: 100%;
  display: block;
  transform-origin: 50% 50%;
  will-change: transform;
  animation: elcLoadingRingSpin 1s linear infinite;
}
#${y} .elc-ring-track {
  fill: none;
  stroke: rgba(245, 240, 230, 0.14);
  stroke-width: 2;
}
#${y} .elc-ring-arc {
  fill: none;
  stroke: #35d461;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-dasharray: 66 173;
}
#${y} .elc-load-pct {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Space Mono', ui-monospace, monospace;
  font-size: 14px;
  font-weight: 400;
  line-height: 1;
  letter-spacing: 0.04em;
  font-variant-numeric: tabular-nums;
  color: #f5f0e6;
}
#${y} .elc-load-label {
  font-family: 'Space Mono', ui-monospace, monospace;
  font-size: 11px;
  font-weight: 400;
  line-height: 1;
  letter-spacing: 0.34em;
  padding-left: 0.34em;
  text-transform: uppercase;
  color: rgba(245, 240, 230, 0.52);
}
`,document.head.appendChild(e));let t=document.getElementById(y);t||(t=document.createElement("div"),t.id=y,t.setAttribute("role","status"),t.setAttribute("aria-live","polite"),t.setAttribute("aria-label","Loading"),t.innerHTML=`
      <div class="elc-ring-wrap">
        <svg class="elc-ring-svg" viewBox="0 0 84 84" aria-hidden="true">
          <circle class="elc-ring-track" cx="42" cy="42" r="38" />
          <circle class="elc-ring-arc" cx="42" cy="42" r="38" />
        </svg>
        <span class="elc-load-pct">0%</span>
      </div>
      <span class="elc-load-label">LOADING</span>
    `,document.body.appendChild(t));const n=t.querySelector(".elc-load-pct");let i=!1;return{update:l=>{i||n&&(n.textContent=`${l.percent}%`)},finish:async l=>{i||(i=!0,n&&(n.textContent="100%"),await new Promise(c=>window.setTimeout(c,l.fastFromCache?160:240)),document.documentElement.classList.remove("elcione-preloading"),t.classList.add("is-leaving"),await new Promise(c=>window.setTimeout(c,440)),t.remove(),e.remove())}}},be='style, link[rel="stylesheet"]',ke=["--ref-w","--ref-h","--vw","--vh","--u","--stage-w","--stage-h","--surface-light","--surface-dark","--lamp-fx","--lamp-fy","--lamp-fr","--mob-vw","--mob-svh","--mob-lvh","--mu","--mu-y","--paper-backprint-url"];let E=null,M=null,P=null,L=0,A=null,R=!1,U=!1,x=null;const O=()=>Array.from(document.head.querySelectorAll(be)),Ee=e=>{let t=document.querySelector('meta[name="viewport"]');t||(t=document.createElement("meta"),t.name="viewport",document.head.appendChild(t)),t.content=e==="mobile"?"width=device-width,initial-scale=1,viewport-fit=cover":"width=device-width,initial-scale=1"},W=e=>{for(const t of O()){const n=t.getAttribute("data-elcione-mode");n&&(t.disabled=n!==e)}},Le=()=>{document.body.removeAttribute("style");const e=document.documentElement.style;e.overflow="",e.overscrollBehavior="";for(const t of ke)e.removeProperty(t)},Se=async()=>{try{const{ScrollTrigger:e}=await S(async()=>{const{ScrollTrigger:t}=await import("./ScrollTrigger-DaF8cvux.js");return{ScrollTrigger:t}},[]);e.getAll().forEach(t=>t.kill())}catch{}},xe=async e=>{const t=e?"mobile":"desktop";if(M===t&&E)return;const n=++L,i=E===null&&M===null;if(E&&(P?.(),E.unmount(),E=null),M=null,!i){if(await Se(),n!==L)return;Le(),window.scrollTo(0,0)}Ee(t),W(t);const r=new Set(O()),o=e?()=>S(()=>import("./MobileApp-pCB6IE2A.js"),__vite__mapDeps([0,1,2,3,4,5])):()=>S(()=>import("./App-DG69HOnh.js"),__vite__mapDeps([6,1,2,4,3,7,8]));let l=!1,c;if(U)c=await o();else{U=!0;const[a,d]=await Promise.all([o(),ye({isMobile:e,onProgress:s=>x?.update(s)})]);c=a,l=d.allFromCache}if(n!==L)return;const m=Y(c.default);if(m.mount("#app"),await G(),n!==L){m.unmount();return}E=m,M=t;for(const a of O())!r.has(a)&&!a.hasAttribute("data-elcione-preloader")&&a.setAttribute("data-elcione-mode",t);if(W(t),x){const a=x;if(x=null,await new Promise(d=>window.requestAnimationFrame(()=>d())),await a.finish({fastFromCache:l}),n!==L)return;try{const{ScrollTrigger:d}=await S(async()=>{const{ScrollTrigger:s}=await import("./ScrollTrigger-DaF8cvux.js");return{ScrollTrigger:s}},[]);d.refresh()}catch{}}if(t==="desktop"){const a=await S(()=>import("./cat-cursor-DzrWdoar.js"),[]);if(n!==L)return;P=a.unmountCatCursor,a.mountCatCursor()}else P?.()},Me=async()=>{R=!0;try{for(;A!==null;){const e=A;A=null,await xe(e)}}finally{R=!1}},q=e=>{A=e,!R&&Me()};if(typeof window<"u"){x=ve();const e=window.matchMedia(H),t=n=>{q(n.matches)};typeof e.addEventListener=="function"?e.addEventListener("change",t):e.addListener?.(t),q(Q())}export{te as a,Ae as c,ce as l,D as t};
