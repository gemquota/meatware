(()=>{"use strict";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function create({canvas,getSize,getWorld,onTap,controls=true,maxZoom=8}){
 const state={x:0,y:0,zoom:1,minZoom:1,maxZoom:1};
 const size=()=>{const v=getSize(),w=getWorld();return{vw:Math.max(1,v.width),vh:Math.max(1,v.height),ww:Math.max(1,w.width),wh:Math.max(1,w.height)}};
 const coverZoom=()=>{const{vw,vh,ww,wh}=size();return Math.max(vw/ww,vh/wh)};
 const fitZoom=coverZoom;
 const zoomLimit=()=>coverZoom()*Math.max(1,Number(maxZoom)||8);
 const clampView=()=>{const{vw,vh,ww,wh}=size();state.minZoom=coverZoom();state.maxZoom=zoomLimit();state.zoom=clamp(state.zoom,state.minZoom,state.maxZoom);const maxX=Math.max(0,(ww-vw/state.zoom)/2),maxY=Math.max(0,(wh-vh/state.zoom)/2);state.x=clamp(state.x,-maxX,maxX);state.y=clamp(state.y,-maxY,maxY)};
 let _rect=null;const refreshRect=()=>{_rect=canvas.getBoundingClientRect()};
 const local=e=>{if(!_rect)refreshRect();return{x:e.clientX-_rect.left,y:e.clientY-_rect.top}};
 const screenToWorld=(sx,sy)=>{const{vw,vh,ww,wh}=size();return{x:ww/2+state.x+(sx-vw/2)/state.zoom,y:wh/2+state.y+(sy-vh/2)/state.zoom}};
 const worldToScreen=(x,y)=>{const{vw,vh,ww,wh}=size();return{x:vw/2+(x-ww/2-state.x)*state.zoom,y:vh/2+(y-wh/2-state.y)*state.zoom}};
 const keepAnchor=(world,sx,sy)=>{const{vw,vh,ww,wh}=size();state.x=world.x-ww/2-(sx-vw/2)/state.zoom;state.y=world.y-wh/2-(sy-vh/2)/state.zoom;clampView()};
 const zoomAt=(z,sx,sy)=>{const p=screenToWorld(sx,sy);state.minZoom=coverZoom();state.maxZoom=zoomLimit();state.zoom=clamp(z,state.minZoom,state.maxZoom);keepAnchor(p,sx,sy)};
 const pan=(dx,dy)=>{state.x-=dx/state.zoom;state.y-=dy/state.zoom;clampView()};
 const fit=()=>{state.minZoom=coverZoom();state.maxZoom=zoomLimit();state.zoom=state.minZoom;state.x=state.y=0;clampView()};
 const reset=()=>{fit()};
 const apply=(ctx,dpr,vw,vh)=>{clampView();const{ww,wh}=size();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.translate(vw/2,vh/2);ctx.scale(state.zoom,state.zoom);ctx.translate(-ww/2-state.x,-wh/2-state.y)};
 const pointers=new Map();let gesture=null;
 const midpoint=()=>{const p=[...pointers.values()];return p.length<2?{x:p[0]?.x||0,y:p[0]?.y||0}:{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2}};
 const distance=()=>{const p=[...pointers.values()];return p.length<2?0:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)};
 const startGesture=()=>{if(pointers.size===1){const p=[...pointers.values()][0];gesture={count:1,camX:state.x,camY:state.y,startX:p.x,startY:p.y,moved:false}}else if(pointers.size>=2){const m=midpoint();gesture={count:2,mid:m,dist:Math.max(1,distance()),zoom:state.zoom,anchor:screenToWorld(m.x,m.y),moved:false}}};
 addEventListener("resize",refreshRect,{passive:true});
 canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.button!==0)return;if(e.target!==canvas)return;refreshRect();try{canvas.setPointerCapture(e.pointerId)}catch{}const p=local(e);pointers.set(e.pointerId,p);startGesture()});
 canvas.addEventListener("pointermove",e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,local(e));if(pointers.size>=2){if(!gesture||gesture.count!==2)startGesture();const m=midpoint(),d=distance();state.minZoom=coverZoom();state.maxZoom=zoomLimit();state.zoom=clamp(gesture.zoom*d/gesture.dist,state.minZoom,state.maxZoom);keepAnchor(gesture.anchor,m.x,m.y);if(Math.hypot(m.x-gesture.mid.x,m.y-gesture.mid.y)>3||Math.abs(d-gesture.dist)>3)gesture.moved=true}else if(gesture){const p=[...pointers.values()][0],dx=p.x-gesture.startX,dy=p.y-gesture.startY;if(Math.hypot(dx,dy)>5)gesture.moved=true;if(gesture.moved){state.x=gesture.camX;state.y=gesture.camY;pan(dx,dy)}}});
 const end=e=>{if(!pointers.has(e.pointerId))return;const p=pointers.get(e.pointerId),wasTap=gesture&&!gesture.moved&&pointers.size===1;pointers.delete(e.pointerId);if(pointers.size===0){if(wasTap&&Math.hypot(p.x-(gesture.startX||p.x),p.y-(gesture.startY||p.y))<7&&onTap){const{ww,wh}=size(),q=screenToWorld(p.x,p.y);onTap(clamp(q.x,0,ww),clamp(q.y,0,wh))}gesture=null}else{startGesture();if(gesture)gesture.moved=true}};
 canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end);
 canvas.addEventListener("wheel",e=>{e.preventDefault();if(e.ctrlKey||e.metaKey){const p=local(e);zoomAt(state.zoom*Math.exp(-e.deltaY*.001),p.x,p.y)}else pan(-e.deltaX,-e.deltaY)},{passive:false});
 let panel=null;
 if(controls){panel=document.createElement("div");panel.id="meatware-camera-controls";panel.setAttribute("aria-label","Camera controls");panel.innerHTML='<button type="button" aria-label="Zoom out">−</button><button type="button" aria-label="Zoom in">+</button><button type="button" aria-label="Fit world">FIT</button><button type="button" aria-label="Reset camera">RESET</button>';const buttons=panel.querySelectorAll("button");buttons[0].onclick=()=>zoomAt(state.zoom/1.25,size().vw/2,size().vh/2);buttons[1].onclick=()=>zoomAt(state.zoom*1.25,size().vw/2,size().vh/2);buttons[2].onclick=fit;buttons[3].onclick=reset;document.body.append(panel)}
 const style=document.createElement("style");style.textContent='#meatware-camera-controls{position:fixed;z-index:5;right:14px;top:100px;display:flex;gap:4px;padding:5px;border:1px solid #8effd655;border-radius:10px;background:#07151be8;backdrop-filter:blur(12px)}#meatware-camera-controls button{min-width:31px;padding:7px 8px;border:1px solid #8effd644;border-radius:7px;background:#0b2427;color:#c9ffe9;font:10px ui-monospace,monospace}#meatware-camera-controls button:active{background:#245447}@media(max-width:620px){#meatware-camera-controls{top:76px;right:8px;gap:3px;padding:4px}#meatware-camera-controls button{min-width:27px;padding:6px 5px;font-size:9px}}';document.head.append(style);
 const api={state,screenToWorld,worldToScreen,zoomAt,pan,fit,reset,clamp:clampView,apply};Object.assign(state,api);window.MeatwareCamera={state,api,module:"Simulation Workbench / Camera & Interaction"};return state
}
window.MeatwareCameraModule={create};
})();