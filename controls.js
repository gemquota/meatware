(()=>{"use strict";
const $=id=>document.getElementById(id),canvas=$("world"),root=$("primitive-controls");
if(!root||!canvas)return;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),fmt=n=>Number(n).toLocaleString(undefined,{maximumFractionDigits:5});
function fitZoom(){return 1}
const Z=[1,4,16],boundsKey="meatware-slider-bounds-v1",settingsKey="meatware-view-settings-v1";
let savedBounds={};try{savedBounds=JSON.parse(localStorage.getItem(boundsKey)||"{}")}catch{}
let savedView={};try{savedView=JSON.parse(localStorage.getItem(settingsKey)||"{}")}catch{}
const view=window.MeatwareViewSettings=Object.assign({fractal:.95,field:1,chroma:1,organicScale:1.25,lineage:.8,resourceGlow:.9,trail:.7},savedView);
const mod=window.MeatwareModular?.cfg||{};try{Object.assign(mod,JSON.parse(localStorage.getItem("meatware-modular-settings-v1")||"{}"))}catch{}
const aspect=Math.max(.25,Math.min(4,(window.innerWidth||900)/(window.innerHeight||540))),area=2846*1708*2,worldW=Math.round(Math.sqrt(area*aspect)),worldH=Math.round(Math.sqrt(area/aspect));window.MeatwareWorldWidth=worldW;window.MeatwareWorldHeight=worldH;const camera=window.MeatwareCamera={state:{x:0,y:0,zoom:fitZoom(),rotation:0,follow:false},reset(){Object.assign(this.state,{x:0,y:0,zoom:fitZoom(),rotation:0,follow:false});syncCamera()}};
function syncCamera(){clampCamera();const z=rows.get("camera.zoom"),r=rows.get("camera.rotation");if(z)z.setValue(camera.state.zoom,{emit:false});if(r)r.setValue(camera.state.rotation,{emit:false});document.querySelector("#mw-camera [data-follow]")?.classList.toggle("active",camera.state.follow);window.MeatwareDiscrete?.render?.()}
const rows=new Map(),groups=[];
function row(def){
const bounds=savedBounds[def.key]||{},baseMin=Number(bounds.min??def.min),baseMax=Number(bounds.max??def.max);
const st={baseMin,baseMax,min:baseMin,max:baseMax,value:clamp(Number(def.value),baseMin,baseMax),step:def.step,mode:baseMin>0&&baseMax/baseMin>=50?"log":"lin",level:0};
const el=document.createElement("div");el.className="mw-slider";el.dataset.key=def.key;
el.innerHTML='<div class="mw-slider-head"><button class="mw-param" type="button"></button><button class="mw-reset" type="button" title="Reset parameter">↺</button><output></output></div><div class="mw-slider-track"><button class="mw-bound mw-min" type="button"></button><input type="range" min="0" max="1000" step="1"><button class="mw-bound mw-max" type="button"></button></div><div class="mw-slider-foot"><span class="mw-zoom-label">1× precision</span><button class="mw-mode" type="button"></button><button class="mw-zoom" type="button" title="Reset precision zoom">1×</button></div>';
const label=el.querySelector(".mw-param"),out=el.querySelector("output"),input=el.querySelector("input"),minBtn=el.querySelector(".mw-min"),maxBtn=el.querySelector(".mw-max"),mode=el.querySelector(".mw-mode"),zoom=el.querySelector(".mw-zoom"),zoomLabel=el.querySelector(".mw-zoom-label");
label.textContent=def.label;label.title=def.help||def.label;out.textContent=fmt(st.value)+(def.unit||"");
function position(v){return st.mode==="log"?Math.log(v/st.min)/Math.log(st.max/st.min):(v-st.min)/(st.max-st.min)}
function fromPosition(p){return st.mode==="log"?st.min*Math.pow(st.max/st.min,p):st.min+(st.max-st.min)*p}
function snap(v){const step=st.step/Z[st.level];return clamp(st.min+Math.round((v-st.min)/step)*step,st.min,st.max)}
function paint(){const p=clamp(position(st.value),0,1);input.value=String(Math.round(p*1000));out.textContent=fmt(st.value)+(def.unit||"");minBtn.textContent=fmt(st.min);maxBtn.textContent=fmt(st.max);mode.textContent=st.mode.toUpperCase();mode.disabled=st.min<=0;zoom.textContent=Z[st.level]+"×";zoomLabel.textContent=st.level?"precision ×"+Z[st.level]:"full range";el.classList.toggle("is-zoomed",st.level>0)}
function emit(commit=false){if(def.target){const target=$(def.target);if(target){target.value=String(st.value);target.dispatchEvent(new Event("input",{bubbles:true}));if(commit)target.dispatchEvent(new Event("change",{bubbles:true}))}}else if(def.key.startsWith("view.")){view[def.key.slice(5)]=st.value;localStorage.setItem(settingsKey,JSON.stringify(view));if(window.MeatwareInvalidateVisualCache)window.MeatwareInvalidateVisualCache()}else if(def.key.startsWith("modular.")){mod[def.key.slice(8)]=st.value;localStorage.setItem("meatware-modular-settings-v1",JSON.stringify(mod))}else if(def.key==="camera.zoom"){camera.state.zoom=st.value;camera.state.follow=false;syncCamera()}else if(def.key==="camera.rotation"){camera.state.rotation=st.value;syncCamera()}}
function set(v,opts={}){st.value=clamp(opts.snap===false?v:snap(v),st.min,st.max);paint();if(opts.emit!==false)emit(!!opts.commit);return st.value}
function zoomLevel(level){const old=st.value;st.level=level;const factor=Z[level],span=(st.baseMax-st.baseMin)/factor,center=clamp(old,st.baseMin,st.baseMax),lo=clamp(center-span/2,st.baseMin,st.baseMax-span);st.min=lo;st.max=lo+span;set(old,{emit:false});paint()}
function restoreRange(){st.min=st.baseMin;st.max=st.baseMax;st.level=0;set(def.value,{emit:false});paint()}
function editBound(which){const current=which==="min"?st.min:st.max,raw=prompt("New "+which+" bound for "+def.label,current);if(raw===null)return;const n=Number(raw);if(!Number.isFinite(n)||(which==="min"?n>=st.max:n<=st.min))return;st[which]=n;st[which==="min"?"baseMin":"baseMax"]=n;st.level=0;st.value=clamp(st.value,st.min,st.max);if(st.baseMin<=0)st.mode="lin";savedBounds[def.key]={min:st.baseMin,max:st.baseMax};localStorage.setItem(boundsKey,JSON.stringify(savedBounds));paint();emit(true)}
function longPress(btn,which){let timer=null,x=0,y=0;btn.addEventListener("pointerdown",e=>{x=e.clientX;y=e.clientY;timer=setTimeout(()=>{timer=null;editBound(which)},500)});btn.addEventListener("pointermove",e=>{if(timer&&Math.hypot(e.clientX-x,e.clientY-y)>7){clearTimeout(timer);timer=null}});["pointerup","pointercancel","pointerleave"].forEach(t=>btn.addEventListener(t,()=>{clearTimeout(timer);timer=null}))}
let holdTimer=null,downPoint=null,moved=false;
input.addEventListener("pointerdown",e=>{downPoint={x:e.clientX,y:e.clientY};moved=false;holdTimer=setTimeout(()=>{if(!moved)zoomLevel(st.level===0?1:2)},650)});
input.addEventListener("pointermove",e=>{if(!downPoint)return;if(Math.hypot(e.clientX-downPoint.x,e.clientY-downPoint.y)>6){moved=true;clearTimeout(holdTimer)}});
["pointerup","pointercancel"].forEach(t=>input.addEventListener(t,()=>{clearTimeout(holdTimer);downPoint=null}));
input.addEventListener("input",()=>set(fromPosition(Number(input.value)/1000)));input.addEventListener("pointerup",()=>emit(true));input.addEventListener("change",()=>emit(true));
minBtn.textContent=fmt(st.min);maxBtn.textContent=fmt(st.max);longPress(minBtn,"min");longPress(maxBtn,"max");
mode.addEventListener("click",()=>{if(st.min>0){st.mode=st.mode==="lin"?"log":"lin";paint()}});
zoom.addEventListener("click",restoreRange);el.querySelector(".mw-reset").addEventListener("click",()=>{st.min=st.baseMin;st.max=st.baseMax;st.level=0;set(def.value,{emit:false});paint();emit(true)});
paint();
const api={el,setValue:(v,o={})=>set(v,o),getValue:()=>st.value,commit:()=>emit(true),reset:()=>{st.min=st.baseMin;st.max=st.baseMax;st.level=0;set(def.value,{emit:false});paint();emit(true)},resetBounds:()=>{st.baseMin=def.min;st.baseMax=def.max;st.min=def.min;st.max=def.max;st.level=0;delete savedBounds[def.key];set(def.value,{emit:false});paint();emit(true)}};
rows.set(def.key,api);return el;
}
function group(name,defs,open=false){const d=document.createElement("details");d.className="mw-group";d.open=open;const s=document.createElement("summary");s.textContent=name;const reset=document.createElement("button");reset.className="mw-group-reset";reset.type="button";reset.textContent="RESET GROUP";reset.onclick=e=>{e.preventDefault();defs.forEach(x=>rows.get(x.key)?.reset())};const head=document.createElement("div");head.className="mw-group-head";head.append(s,reset);d.append(head);const body=document.createElement("div");body.className="mw-group-body";defs.forEach(x=>body.append(row(x)));d.append(body);root.append(d);groups.push({name,defs});}
const ecology=[
{key:"eco.population",label:"Population",help:"Initial population. Applies on release and resets the seeded world.",min:80,max:17600,step:1,value:640,target:"population"},
{key:"eco.radius",label:"Neighbour radius",help:"Distance over which nearby entities influence local motion.",min:20,max:150,step:1,value:64,target:"radius"},
{key:"eco.repro",label:"Reproduction threshold",help:"Energy threshold for reproduction.",min:.7,max:1.4,step:.02,value:1.12,target:"repro"},
{key:"eco.speed",label:"Simulation steps / frame",help:"Simulation work per rendered frame.",min:1,max:8,step:1,value:2,target:"speed"},
{key:"eco.food",label:"Resource abundance",help:"Initial and replenishment resource target.",min:20,max:180,step:1,value:90,target:"food"},
{key:"eco.mutation",label:"Mutation amplitude",help:"Magnitude of inherited trait variation.",min:0,max:.5,step:.01,value:.12,target:"mutation"}
];
const appearance=[
{key:"view.fractal",label:"Fractal complexity",help:"Cached recursive branch depth and motif density.",min:0,max:1,step:.01,value:view.fractal},
{key:"view.field",label:"Field interference",help:"Intensity of abstract environmental flow lines.",min:0,max:1,step:.01,value:view.field},
{key:"view.chroma",label:"Spectral range",help:"Hue separation and saturation of organic structures.",min:0,max:1,step:.01,value:view.chroma},
{key:"view.organicScale",label:"Morphology scale",help:"Scale of fractal structures and entity silhouettes.",min:.4,max:2.4,step:.02,value:view.organicScale},
{key:"view.lineage",label:"Lineage visibility",help:"Opacity of parent-child relation edges.",min:0,max:1,step:.01,value:view.lineage},
{key:"view.resourceGlow",label:"Resource intensity",help:"Brightness and apparent size of resource nodes.",min:0,max:1,step:.01,value:view.resourceGlow},
{key:"view.trail",label:"Motion traces",help:"Opacity of short-lived movement traces.",min:0,max:1,step:.01,value:view.trail}
];
const modularDefs=[
{key:"modular.joinRadius",label:"Conjoin radius",help:"Capture distance for compatible organisms to form modular assemblies.",min:12,max:72,step:1,value:mod.joinRadius??34,unit:" px"},
{key:"modular.joinDrive",label:"Conjoin drive",help:"Rate at which nearby compatible organisms recruit into super-organisms.",min:0,max:2.5,step:.01,value:mod.joinDrive??.72},
{key:"modular.groupCohesion",label:"Assembly elasticity",help:"Strength of internal spring links and group shape retention.",min:0,max:2,step:.01,value:mod.groupCohesion??.72},
{key:"modular.collision",label:"Collision fidelity",help:"Positional correction, impulse response and contact friction.",min:.1,max:1.5,step:.01,value:mod.collision??.92},
{key:"modular.fieldStrength",label:"Field influence",help:"Strength of diffuse environmental fields on motion and phenotype.",min:0,max:2.2,step:.01,value:mod.fieldStrength??.85},
{key:"modular.fieldDiffusion",label:"Field diffusion",help:"Spatial reach and softness of morphogenetic field gradients.",min:.3,max:2.2,step:.01,value:mod.fieldDiffusion??.8},
{key:"modular.morphRate",label:"Continuous morphogenesis",help:"Rate of gradual change in size, speed, sociality, avoidance and body form.",min:.05,max:2,step:.01,value:mod.morphRate??.55},
{key:"modular.veinPulse",label:"Vein signalling",help:"Pulse intensity and thickness of colour-coded inter-organism connections.",min:0,max:2,step:.01,value:mod.veinPulse??.82},
{key:"modular.psychedelia",label:"Psychedelic intensity",help:"Spectral field bloom, chromatic interference and luminous organic overlays.",min:0,max:2.5,step:.01,value:mod.psychedelia??1}
];
const cameraDefs=[
{key:"camera.zoom",label:"Camera zoom",help:"Magnification. Pinch, wheel or drag the view to navigate.",min:1,max:8,step:.01,value:fitZoom()},
{key:"camera.rotation",label:"Camera rotation",help:"Rotate the 2D world plane.",min:-3.14,max:3.14,step:.01,value:0,unit:" rad"}
];
group("ECOLOGY · 06 PARAMETERS",ecology,true);group("VISUAL FIELD · 07 PARAMETERS",appearance,false);group("MORPHOGENESIS · 09 PARAMETERS",modularDefs,true);group("CAMERA · 02 PARAMETERS",cameraDefs,false);
const old=document.querySelector(".controls");if(old){old.hidden=true;old.style.display="none"}
const actions=document.createElement("div");actions.className="mw-global-actions";actions.innerHTML='<button type="button" id="mw-reset-all">RESET ALL PARAMETERS</button><span>Bounds and view settings persist locally</span>';root.append(actions);
$("mw-reset-all").onclick=()=>{groups.forEach(g=>g.defs.forEach(x=>rows.get(x.key)?.resetBounds()));savedBounds={};localStorage.removeItem(boundsKey);Object.assign(mod,{joinRadius:34,joinDrive:.72,groupCohesion:.72,collision:.92,fieldStrength:.85,fieldDiffusion:.8,morphRate:.55,veinPulse:.82,psychedelia:1});localStorage.removeItem("meatware-modular-settings-v1")};
function cameraButton(label,fn,title){const b=document.createElement("button");b.type="button";b.textContent=label;b.title=title||label;b.addEventListener("click",fn);return b}
const camPanel=document.createElement("div");camPanel.id="mw-camera";camPanel.setAttribute("aria-label","Camera controls");
camPanel.append(cameraButton("−",()=>{camera.state.zoom=clamp(camera.state.zoom/1.25,1,8);camera.state.follow=false;syncCamera()},"Zoom out"),cameraButton("+",()=>{camera.state.zoom=clamp(camera.state.zoom*1.25,1,8);camera.state.follow=false;syncCamera()},"Zoom in"),cameraButton("FIT",()=>{Object.assign(camera.state,{x:0,y:0,zoom:fitZoom(),rotation:0,follow:false});syncCamera()},"Fit world"),cameraButton("MACRO",()=>{camera.state.zoom=3.2;camera.state.follow=false;syncCamera()},"Macro inspection view"),cameraButton("FOLLOW",()=>{const p=window.MeatwareDiscrete?.cameraTarget?.();if(p){camera.state.follow=!camera.state.follow;if(!camera.state.follow){camera.state.x=p.x-1423;camera.state.y=p.y-854}}else camera.state.follow=false;camPanel.querySelector('[data-follow]')?.classList.toggle("active",camera.state.follow);syncCamera()},"Follow selected entity"),cameraButton("RESET",()=>camera.reset(),"Reset camera"));
camPanel.querySelectorAll("button")[4].dataset.follow="";document.querySelector(".top").append(camPanel);
const pointers=new Map();let lastPinch=0,lastAngle=0,lastCenter=null;
function point(e){return{x:e.clientX,y:e.clientY}}
function scale(){const r=canvas.getBoundingClientRect();return Math.max(.001,Math.min(r.width/worldW,r.height/worldH)*camera.state.zoom)}function clampCamera(){const k=scale();camera.state.x=clamp(camera.state.x,0,Math.max(0,worldW-canvas.clientWidth/k));camera.state.y=clamp(camera.state.y,0,Math.max(0,worldH-canvas.clientHeight/k))}
function pan(dx,dy){const k=scale();camera.state.x=clamp(camera.state.x-dx/k,0,Math.max(0,worldW-canvas.clientWidth/k));camera.state.y=clamp(camera.state.y-dy/k,0,Math.max(0,worldH-canvas.clientHeight/k));camera.state.follow=false}
function pinchBase(){const p=[...pointers.values()];if(p.length>=2){const dx=p[1].x-p[0].x,dy=p[1].y-p[0].y;lastPinch=Math.hypot(dx,dy);lastAngle=Math.atan2(dy,dx);lastCenter={x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2}}}
canvas.style.touchAction="none";
canvas.addEventListener("pointerdown",e=>{pointers.set(e.pointerId,point(e));if(pointers.size===2)pinchBase();else if(pointers.size===1)lastCenter=point(e);try{canvas.setPointerCapture(e.pointerId)}catch{}});
canvas.addEventListener("pointermove",e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),now=point(e);pointers.set(e.pointerId,now);if(pointers.size===1){pan(now.x-old.x,now.y-old.y)}else if(pointers.size>=2){const p=[...pointers.values()],dx=p[1].x-p[0].x,dy=p[1].y-p[0].y,dist=Math.hypot(dx,dy),angle=Math.atan2(dy,dx),center={x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2};if(lastPinch>0)camera.state.zoom=clamp(camera.state.zoom*dist/lastPinch,1,8);let da=angle-lastAngle;if(da>Math.PI)da-=Math.PI*2;if(da< -Math.PI)da+=Math.PI*2;camera.state.rotation=0;if(lastCenter)pan(center.x-lastCenter.x,center.y-lastCenter.y);lastPinch=dist;lastAngle=angle;lastCenter=center}syncCamera()});
function release(e){pointers.delete(e.pointerId);if(pointers.size<2){lastPinch=0;lastCenter=pointers.size?[...pointers.values()][0]:null}}
canvas.addEventListener("pointerup",release);canvas.addEventListener("pointercancel",release);
canvas.addEventListener("wheel",e=>{e.preventDefault();camera.state.zoom=clamp(camera.state.zoom*Math.exp(-e.deltaY*.001),1,8);camera.state.follow=false;syncCamera()},{passive:false});
const style=document.createElement("style");style.textContent="\
#primitive-controls{display:grid;gap:9px;min-width:0;margin-top:12px;max-height:min(55vh,520px);overflow:auto;overscroll-behavior:contain;padding-right:2px}\
.mw-group{border-top:1px solid #8effdc25;padding-top:7px}.mw-group-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.mw-group summary{flex:1;cursor:pointer;list-style:none;font:600 10px/1.4 ui-monospace,monospace;letter-spacing:.13em;color:#a8ffe1}.mw-group summary::-webkit-details-marker{display:none}.mw-group summary:after{content:'＋';float:right;opacity:.65}.mw-group[open] summary:after{content:'−'}\
.mw-group-reset,.mw-reset,.mw-mode,.mw-zoom,.mw-bound{border:0;background:transparent;color:#a6c7c4;padding:3px 5px;font:9px ui-monospace,monospace}.mw-group-reset{font-size:8px;letter-spacing:.1em}.mw-group-body{display:grid;gap:8px;padding:8px 0 2px}\
.mw-slider{min-width:0;padding:4px 0}.mw-slider-head{display:flex;align-items:center;gap:6px}.mw-param{flex:1;text-align:left;border:0;background:transparent;padding:0;color:#e5eee7;font:10px ui-monospace,monospace;min-width:0}.mw-slider output{font:10px ui-monospace,monospace;color:#9effd7;min-width:48px;text-align:right}.mw-reset{font-size:13px}.mw-slider-track{display:grid;grid-template-columns:36px minmax(60px,1fr) 36px;align-items:center;gap:5px;margin-top:3px}.mw-bound{padding:1px 2px;font-size:8px;color:#91aaa9}.mw-slider input{width:100%;height:16px;padding:0;margin:0;border:0;background:transparent;accent-color:#8effdc;touch-action:pan-y}.mw-slider-foot{display:flex;align-items:center;justify-content:flex-end;gap:8px;height:16px}.mw-zoom-label{margin-right:auto;color:#668b87;font-size:8px}.mw-mode,.mw-zoom{border:1px solid #8effdc2d;border-radius:5px;min-width:28px}.mw-slider.is-zoomed .mw-zoom{color:#caa8ff;border-color:#caa8ff88}.mw-mode:disabled{opacity:.3}\
.mw-global-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;border-top:1px solid #8effdc25;padding-top:8px}.mw-global-actions button{font-size:8px;padding:6px 8px}.mw-global-actions span{font-size:8px;color:#7e9996}\
#mw-camera{position:absolute;z-index:4;right:14px;top:82px;display:flex;gap:4px;padding:5px;border:1px solid #8effdc35;border-radius:9px;background:#061519d9}#mw-camera button{min-width:30px;padding:6px 8px;font:9px ui-monospace,monospace;border:1px solid #8effdc32;background:#0b2424;color:#b8fbe6}#mw-camera button.active{background:#285448;color:#fff}\
@media(max-width:600px){#mw-camera{top:70px;right:8px;gap:3px;padding:4px}#mw-camera button{min-width:27px;padding:6px 5px;font-size:8px}#primitive-controls{max-height:45vh}.mw-slider-track{grid-template-columns:30px minmax(50px,1fr) 30px}}";
style.textContent += "\\n:root{--accent:#f38cff;--hot:#9dff71}\\n.mw-group summary{color:#f0a5ff!important}.mw-slider input[type=range]{accent-color:#f38cff}.mw-slider output{color:#a7ffef!important}.mw-slider .mw-param{color:#f3b8ff!important}#mw-camera{border-color:#f38cff80!important;background:#170d28ed!important}#mw-camera button{border-color:#e17cff60!important;background:#21113b!important;color:#e8caff!important}";document.head.append(style);
window.MeatwareInvalidateVisualCache=()=>{window.dispatchEvent(new Event("meatware:visual-change"))};
})();
