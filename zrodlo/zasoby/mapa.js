// Mapa miejsc. Dane (MAPA) i podkład (BM) dokleja zbuduj.py na początku pliku.
(function(){
const MIEJSCA=MAPA.miejsca, REGIONY=MAPA.regiony;
const CN=[["Polska",18.4,52.75],["Niemcy",10.6,51.1],["Czechy",15.3,49.8],["Francja",5.6,48.6]];
const ORIENTACJA=[["Warszawa",52.230,21.011],["Radom",51.403,21.147],["Łódź",51.759,19.456],["Wrocław",51.108,17.039],["Poznań",52.406,16.925],["Kraków",50.062,19.937],["Berlin",52.520,13.405],["Lipsk",51.340,12.375]];
const GORD=["1","2","3","4","5","6","7","8","9","10","11","12","r"];
const nazwa=r=>r==="all"?{n:MAPA.okolica,k:MAPA.okolica}:REGIONY[r];
const gen_=g=>g==="r"?"Rodzeństwo":"Pokolenie "+g;
const NS="http://www.w3.org/2000/svg";
const ASP=440/641.9; // stały kształt okna mapy
const P=(lon,lat)=>[(lon-BM.LON0)*BM.C*BM.K,(BM.LAT1-lat)*BM.K];
const svg=document.getElementById("map");
// prostokąt obejmujący podane miejsca, w proporcjach okna mapy
function box(ms,min){
  const pts=ms.map(m=>P(m.lon,m.lat)),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
  const w=Math.max((Math.max(...xs)-Math.min(...xs))*1.3,(Math.max(...ys)-Math.min(...ys))*1.4/ASP,min);
  return [cx-w/2,cy-w*ASP/2,w,w*ASP]}
// HOME: okolica rodziny (miejsca z regionem); CALOSC: wszystkie pinezki, także dalekie
const BLISKIE=MIEJSCA.filter(m=>m.reg&&!REGIONY[m.reg].daleko);
const HOME=box(BLISKIE,MAPA.min||100), CALOSC=box(MIEJSCA,200);
let view=HOME.slice(), linia="all", gen="all", sel=MAPA.wybrane;

function el(t,a,p){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function esc(s){return s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
const ok=e=>(linia==="all"||e[2]===linia)&&(gen==="all"||e[3]===gen);
const visible=m=>m.e.filter(ok);

// tło
const gBase=el("g",{},svg), gTown=el("g",{},svg), gPins=el("g",{},svg);
for(const c of BM.countries) el("path",{d:c.d,class:"country"+(c.id==="616"?" pl":"")},gBase);

const minW=()=>8, maxW=()=>Math.min(BM.W,BM.H/ASP);
let preset="near", anim=0;
function clampView(){
  const w=Math.min(maxW(),Math.max(minW(),view[2])),h=w*ASP;
  view=[Math.min(Math.max(view[0],0),BM.W-w),Math.min(Math.max(view[1],0),BM.H-h),w,h];
}
function inView(lo,la,m){const [x,y]=P(lo,la);m=(m||0)*view[2];return x>view[0]-m&&x<view[0]+view[2]+m&&y>view[1]-m&&y<view[1]+view[3]+m}
function fillFor(es){const h=es.some(e=>e[2]==="her"),m=es.some(e=>e[2]==="his");return h&&m?"both":h?"her":"his"}
function dot(g,x,y,r,kind){
  if(kind==="both"){
    el("path",{d:`M${x},${y-r}A${r},${r} 0 0 0 ${x},${y+r}Z`,fill:"var(--her)"},g);
    el("path",{d:`M${x},${y-r}A${r},${r} 0 0 1 ${x},${y+r}Z`,fill:"var(--his)"},g);
  } else el("circle",{cx:x,cy:y,r,fill:`var(--${kind})`},g);
}
const hit=(a,b)=>a[0]<b[0]+b[2]&&b[0]<a[0]+a[2]&&a[1]<b[1]+b[3]&&b[1]<a[1]+a[3];

function draw(){
  clampView();
  svg.setAttribute("viewBox",view.map(v=>+v.toFixed(3)).join(" "));
  const f=view[2]/(svg.clientWidth||600);
  gTown.innerHTML="";gPins.innerHTML="";
  // z daleka jedno skupisko dla całej okolicy, bliżej skupiska regionów, z bliska pojedyncze miejsca
  const far=view[2]>300, clus=far||1/f<3.5;
  if(far) for(const [n,lo,la] of CN){const [x,y]=P(lo,la);const t=el("text",{x,y,class:"cname","font-size":10*f,"text-anchor":"middle"},gTown);t.textContent=n}
  // elementy do narysowania: skupiska (przy widoku całości) albo pojedyncze miejsca
  const shown=MIEJSCA.filter(m=>visible(m).length);
  const items=[];
  if(clus){
    const byReg={};
    for(const m of shown){ const k=m.reg&&(far&&!REGIONY[m.reg].daleko?"all":m.reg); if(k){(byReg[k]=byReg[k]||[]).push(m)} else if(inView(m.lon,m.lat)) items.push({m,es:visible(m)}) }
    for(const r in byReg){const ms=byReg[r];
      if(ms.length===1){items.push({m:ms[0],es:visible(ms[0])});continue}
      let lo=0,la=0;ms.forEach(m=>{lo+=m.lon;la+=m.lat});
      items.push({r,ms,lon:lo/ms.length,lat:la/ms.length,es:ms.flatMap(visible)})}
  } else for(const m of shown) if(inView(m.lon,m.lat)) items.push({m,es:visible(m)});
  const rects=[];
  for(const it of items){
    const m=it.m,[x,y]=P(m?m.lon:it.lon,m?m.lat:it.lat);it.x=x;it.y=y;
    const isSel=m?sel===m.id:it.ms.some(q=>q.id===sel);
    const R=it.r?15:9;it.R=R;
    const g=el("g",{class:"pin"+(it.r?" cl":"")+(isSel?" sel":""),tabindex:0,role:"button","aria-label":m?`${m.n}: ${it.es.length} wpisów`:`${nazwa(it.r).n}: ${it.ms.length} miejsc, przybliż`},gPins);
    el("title",{},g).textContent=m?m.n:nazwa(it.r).n;
    el("circle",{cx:x,cy:y,r:R*f,class:"halo"},g);dot(g,x,y,(it.r?12:6)*f,fillFor(it.es));
    if(it.r){const c=el("text",{x,y:y+4.5*f,"font-size":13*f,"text-anchor":"middle",class:"cnt"},g);c.textContent=it.ms.length}
    const go=m?()=>{sel=m.id;renderPanel();draw()}:()=>{if(!it.ms.some(q=>q.id===sel)){sel=it.ms[0].id;renderPanel()}animateTo(box(it.ms,20),it.r)};
    g.__go=go;g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();go()}});
    it.g=g;it.sel=isSel;
    rects.push([x-R*f,y-R*f,2*R*f,2*R*f]);
  }
  for(const [n,la,lo] of ORIENTACJA){ if(!inView(lo,la)) continue;
    const [x,y]=P(lo,la); if(items.some(it=>Math.hypot(it.x-x,it.y-y)<34*f)) continue;const g=el("g",{class:"town"},gTown);el("circle",{cx:x,cy:y,r:2.2*f},g);
    const t=el("text",{x:x+5*f,y:y+3.5*f,"font-size":10.5*f},g);t.textContent=n}
  // przyciski +/−/⤢ w rogu mapy: podpisy ich nie zasłaniają
  const zb=document.querySelector(".zbtns");
  if(zb){const sr=svg.getBoundingClientRect(),br=zb.getBoundingClientRect();
    if(sr.width&&br.width)rects.push([view[0]+(br.left-sr.left-4)*f,view[1]+(br.top-sr.top-4)*f,(br.width+8)*f,(br.height+8)*f])}
  // podpisy: najpierw wybrane i większe; podpis, który się nie mieści, pomijamy (nazwa w dymku i w panelu)
  items.sort((a,b)=>(b.sel-a.sel)||(b.es.length-a.es.length));
  const fs=15*f;
  for(const it of items){
    const txt=it.m?it.m.n:nazwa(it.r).k, w=txt.length*fs*0.5, h=fs*1.05, gap=(it.R+4)*f;
    const order=it.m&&it.m.ls==="l"?["l","r","t","b"]:["r","l","t","b"];
    let pick=null;
    for(const o of order){
      const r=o==="r"?[it.x+gap,it.y-h*0.7,w,h]:o==="l"?[it.x-gap-w,it.y-h*0.7,w,h]:o==="t"?[it.x-w/2,it.y-gap-h,w,h]:[it.x-w/2,it.y+gap,w,h];
      const inside=r[0]>=view[0]&&r[0]+r[2]<=view[0]+view[2]&&r[1]>=view[1]&&r[1]+r[3]<=view[1]+view[3];
      if(inside&&!rects.some(q=>hit(r,q))){pick={o,r};break}
    }
    if(!pick&&it.sel){const o=order[0];pick={o,r:o==="r"?[it.x+gap,it.y-h*0.7,w,h]:[it.x-gap-w,it.y-h*0.7,w,h]}}
    if(!pick) continue;
    rects.push(pick.r);
    const o=pick.o,anchor=o==="r"?"start":o==="l"?"end":"middle";
    const tx=o==="r"?it.x+gap:o==="l"?it.x-gap:it.x, ty=o==="t"?it.y-gap-h*0.2:o==="b"?it.y+gap+h*0.7:it.y+fs*0.33;
    const t=el("text",{x:tx,y:ty,"font-size":fs,"stroke-width":3*f,"text-anchor":anchor},it.g);t.textContent=txt;
  }
  for(const b of document.querySelectorAll("#zooms .chip[data-z]")) b.setAttribute("aria-pressed",b.dataset.z===preset);
}
function cancelAnim(){anim++}
function animateTo(to,name){
  cancelAnim();const id=anim;preset=name||"";const from=view.slice();
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){view=to.slice();draw();return}
  const t0=performance.now(),D=450;
  (function step(t){if(id!==anim)return;const k=Math.max(0,Math.min(1,(t-t0)/D)),e=1-Math.pow(1-k,3);
    view=from.map((v,i)=>v+(to[i]-v)*e);draw();if(k<1)requestAnimationFrame(step)})(t0);
}
function zoomAt(factor,cx,cy){ // cx, cy: punkt w jednostkach mapy, który zostaje w miejscu
  const nw=Math.min(maxW(),Math.max(minW(),view[2]/factor)),k=nw/view[2];
  view=[cx-(cx-view[0])*k,cy-(cy-view[1])*k,nw,nw*ASP];preset="";draw();
}
const toMap=(px,py)=>{const r=svg.getBoundingClientRect(),k=view[2]/r.width;return [view[0]+(px-r.left)*k,view[1]+(py-r.top)*k]};
const centre=()=>[view[0]+view[2]/2,view[1]+view[3]/2];
// gesty: przeciąganie, szczypanie dwoma palcami, kółko myszy
const ptrs=new Map();let drag=null,pinch=null,moved=false,downPin=null;
svg.addEventListener("pointerdown",e=>{
  try{svg.setPointerCapture(e.pointerId)}catch(_){}
  ptrs.set(e.pointerId,[e.clientX,e.clientY]);cancelAnim();
  if(ptrs.size===1){moved=false;downPin=e.target.closest&&e.target.closest(".pin");drag={x:e.clientX,y:e.clientY,v:view.slice()}}
  else if(ptrs.size===2){const [a,b]=[...ptrs.values()];moved=true;downPin=null;drag=null;
    pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,v:view.slice(),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]}}
});
svg.addEventListener("pointermove",e=>{
  if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,[e.clientX,e.clientY]);
  const cw=svg.getBoundingClientRect().width;
  if(pinch&&ptrs.size>=2){const [a,b]=[...ptrs.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1])||1,m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const nw=Math.min(maxW(),Math.max(minW(),pinch.v[2]*pinch.d/d)),r=svg.getBoundingClientRect();
    const cx=pinch.v[0]+(pinch.m[0]-r.left)*pinch.v[2]/cw,cy=pinch.v[1]+(pinch.m[1]-r.top)*pinch.v[2]/cw;
    view=[cx-(m[0]-r.left)*nw/cw,cy-(m[1]-r.top)*nw/cw,nw,nw*ASP];preset="";draw();return}
  if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!moved&&Math.hypot(dx,dy)<6)return;moved=true;
    const sc=drag.v[2]/cw;view=[drag.v[0]-dx*sc,drag.v[1]-dy*sc,drag.v[2],drag.v[3]];preset="";draw()}
});
function up(e){
  if(!ptrs.has(e.pointerId))return;ptrs.delete(e.pointerId);
  if(ptrs.size<2)pinch=null;
  if(ptrs.size===1){const [p]=[...ptrs.values()];drag={x:p[0],y:p[1],v:view.slice()}}
  if(ptrs.size===0){drag=null;if(!moved&&downPin&&e.type==="pointerup"&&downPin.__go)downPin.__go();downPin=null}
}
svg.addEventListener("pointerup",up);svg.addEventListener("pointercancel",up);
svg.addEventListener("wheel",e=>{e.preventDefault();cancelAnim();const [cx,cy]=toMap(e.clientX,e.clientY);zoomAt(Math.exp(-e.deltaY*(e.deltaMode===1?0.05:0.0015)),cx,cy)},{passive:false});
document.getElementById("zin").addEventListener("click",()=>{cancelAnim();zoomAt(1.6,...centre())});
document.getElementById("zout").addEventListener("click",()=>{cancelAnim();zoomAt(1/1.6,...centre())});
document.getElementById("zreset").addEventListener("click",()=>animateTo(CALOSC,"all"));
function renderPanel(){
  const p=document.getElementById("panel");const m=MIEJSCA.find(x=>x.id===sel);
  if(!m){p.innerHTML='<p class="empty">Wybierz pinezkę na mapie.</p>';return}
  const es=visible(m).sort((a,b)=>GORD.indexOf(a[3])-GORD.indexOf(b[3]));
  p.innerHTML=`<span class="label">Miejsce</span><h2>${esc(m.n)}</h2>`+
   (m.s?`<p class="where">${esc(m.s)}</p>`:"")+
   (es.length?`<ul class="people">${es.map(e=>`<li><span class="dot d-${e[2]}"></span><div><span class="pg">${gen_(e[3])} · ${MAPA.linie[e[2]]||""}</span><a class="nm" href="${e[1]}">${esc(e[0])}</a></div><span class="tx">${esc(e[4])}</span></li>`).join("")}</ul>`
     :`<p class="empty">Przy wybranych filtrach nikt z tego miejsca.</p>`);
}
function bindFilter(id,set){for(const b of document.querySelectorAll(`#${id} .chip`)) b.addEventListener("click",()=>{
  set(b.dataset.v);for(const o of document.querySelectorAll(`#${id} .chip`)) o.setAttribute("aria-pressed",o===b);
  renderPanel();draw()})}
bindFilter("f-linia",v=>linia=v);bindFilter("f-gen",v=>gen=v);
const z=document.getElementById("zooms");
z.innerHTML=`<div class="zrow" role="group" aria-label="Przybliż"><button class="chip" data-z="near">${MAPA.okolica}</button>`+
  Object.keys(REGIONY).map(r=>`<button class="chip" data-z="${r}">${REGIONY[r].n}</button>`).join("")+`<button class="chip" data-z="all">Cała mapa</button></div>`;
for(const b of z.querySelectorAll("[data-z]")) b.addEventListener("click",()=>{const r=b.dataset.z;animateTo(r==="all"?CALOSC:r==="near"?HOME:box(MIEJSCA.filter(m=>m.reg===r),REGIONY[r].min||20),r)});
addEventListener("resize",draw);
renderPanel();draw();
})();
