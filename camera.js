(()=>{"use strict";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const angleDelta=(a,b)=>{let d=a-b;while(d>Math.PI)d-=Math.PI*2;while(d< -Math.PI)d+=Math.PI*2;return d};
function create({canvas,getSize,getWorld,onTap,maxZoom=8,controls=true}){
 const state={x:0,y:0,zoom:1,minZoom:.7,maxZoom,rotation:0};
 const size=()=>{const v=getSize(),w=getWorld();return{vw:v.width,vh:v.height,ww:w.width,wh:w.height}};
 const clampView=()=>{const{vw,vh,ww,wh}=size(),c=Math.abs(Math.cos(state.rotation)),s=Math.abs(Math.sin(state.rotation)),halfX=(c*vw+s*vh)/(2*state.zoom),halfY=(s*vw+c*vh)/(2*state.zoom),maxX=Math.max(0,ww/2-halfX),maxY=Math.max(0,wh/2-halfY);state.x=clamp(state.x,-maxX,maxX);state.y=clamp(state.y,-maxY,maxY)};
 const local=e=>{const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
 const screenToWorld=(sx,sy)=>{const{vw,vh}=size(),dx=(sx-vw/2)/state.zoom,dy=(sy-vh/2)/state.zoom,c=Math.cos(state.rotation),s=Math.sin(state.rotation);return{x:vw/2+state.x+dx*c+dy*s,y:vh/2+state.y-dx*s+dy*c}};
 const worldToScreen=(x,y)=>{const{vw,vh}=size(),dx=(x-vw/2-state.x)*state.zoom,dy=(y-vh/2-state.y)*state.zoom,c=Math.cos(state.rotation),s=Math.sin(state.rotation);return{x:vw/2+dx*c-dy*s,y:vh/2+dx*s+dy*c}};
 const keepAnchor=(world,sx,sy)=>{const{vw,vh}=size(),dx=(sx-vw/2)/state.zoom,dy=(sy-vh/2)/state.zoom,c=Math.cos(state.rotation),s=Math.sin(state.rotation);state.x=world.x-vw/2-(dx*c+dy*s);state.y=world.y-vh/2-(-dx*s+dy*c);clampView()};
 const zoomAt=(z,sx,sy)=>{const p=screenToWorld(sx,sy);state.zoom=clamp(z,state.minZoom,state.maxZoom);keepAnchor(p,sx,sy)};
 const rotateAt=(r,sx,sy)=>{const p=screenToWorld(sx,sy);state.rotation=r;keepAnchor(p,sx,sy)};
 const pan=(dx,dy)=>{const c=Math.cos(state.rotation),s=Math.sin(state.rotation),x=dx/state.zoom,y=dy/state.zoom;state.x-=x*c+y*s;state.y+=x*s-y*c;clampView()};
 const fit=()=>{const{vw,vh,ww,wh}=size();state.zoom=clamp(Math.min(vw/ww,vh/wh),state.minZoom,state.maxZoom);state.x=state.y=state.rotation=0;clampView()};
 const reset=()=>{fit()};
 const apply=(ctx,dpr,w,h)=>{ctx.setTransform(dpr,0,0,dpr,0,0);ctx.translate(w/2,h/2);ctx.rotate(state.rotation);ctx.scale(state.zoom,state.zoom);ctx.translate(-w/2-state.x,-h/2-state.y)};
 const pointers=new Map();let gesture=null;
 const midpoint=()=>{const p=[...pointers.values()];return p.length<2?{x:p[0]?.x||0,y:p[0]?.y||0}:{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2}};
 const distance=()=>{const p=[...pointers.values()];return p.length<2?0:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)};
 const angle=()=>{const p=[...pointers.values()];return p.length<2?0:Math.atan2(p[1].y-p[0].y,p[1].x-p[0].x)};
 const startGesture=()=>{if(pointers.size===1){const p=[...pointers.values()][0];gesture={count:1,camX:state.x,camY:state.y,startX:p.x,startY:p.y,moved:false}}else if(pointers.size>=2){const m=midpoint();gesture={count:2,mid:m,dist:Math.max(1,distance()),angle:angle(),zoom:state.zoom,rotation:state.rotation,anchor:screenToWorld(m.x,m.y),moved:false}}};
 canvas.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.button!==0)return;if(e.target!==canvas)return;canvas.setPointerCapture(e.pointerId);const p=local(e);pointers.set(e.pointerId,p);startGesture()});
 canvas.addEventListener("pointermove",e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,local(e));if(pointers.size>=2){if(!gesture||gesture.count!==2)startGesture();const m=midpoint(),d=distance();state.zoom=clamp(gesture.zoom*d/gesture.dist,state.minZoom,state.maxZoom);state.rotation=gesture.rotation+angleDelta(angle(),gesture.angle);keepAnchor(gesture.anchor,m.x,m.y);if(Math.hypot(m.x-gesture.mid.x,m.y-gesture.mid.y)>3||Math.abs(d-gesture.dist)>3||Math.abs(angleDelta(angle(),gesture.angle))>.025)gesture.moved=true}else if(gesture){const p=[...pointers.values()][0],dx=p.x-gesture.startX,dy=p.y-gesture.startY;if(Math.hypot(dx,dy)>5)gesture.moved=true;if(gesture.moved){state.x=gesture.camX;state.y=gesture.camY;pan(dx,dy)}}});
 const end=e=>{if(!pointers.has(e.pointerId))return;const p=pointers.get(e.pointerId),wasTap=gesture&&!gesture.moved&&pointers.size===1;pointers.delete(e.pointerId);if(pointers.size===0){if(wasTap&&Math.hypot(p.x-(gesture.startX||p.x),p.y-(gesture.startY||p.y))<7&&onTap){const q=screenToWorld(p.x,p.y);onTap(q.x,q.y)}gesture=null}else{startGesture();if(gesture)gesture.moved=true}};
 canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end);
 canvas.addEventListener("wheel",e=>{e.preventDefault();const p=local(e);zoomAt(state.zoom*Math.exp(-e.deltaY*.001),p.x,p.y)},{passive:false});
 let panel=null;
 if(controls){panel=document.createElement("div");panel.id="meatware-camera-controls";panel.setAttribute("aria-label","Camera controls");panel.innerHTML='<button type="button" aria-label="Zoom out">−</button><button type="button" aria-label="Zoom in">+</button><button type="button" aria-label="Fit world">FIT</button><button type="button" aria-label="Rotate counterclockwise">↶</button><button type="button" aria-label="Rotate clockwise">↷</button><button type="button" aria-label="Reset camera">RESET</button>';const buttons=panel.querySelectorAll("button");buttons[0].onclick=()=>zoomAt(state.zoom/1.25,size().vw/2,size().vh/2);buttons[1].onclick=()=>zoomAt(state.zoom*1.25,size().vw/2,size().vh/2);buttons[2].onclick=fit;buttons[3].onclick=()=>rotateAt(state.rotation-Math.PI/12,size().vw/2,size().vh/2);buttons[4].onclick=()=>rotateAt(state.rotation+Math.PI/12,size().vw/2,size().vh/2);buttons[5].onclick=reset;document.body.append(panel)}
 const style=document.createElement("style");style.textContent='#meatware-camera-controls{position:fixed;z-index:5;right:14px;top:100px;display:flex;gap:4px;padding:5px;border:1px solid #8effd655;border-radius:10px;background:#07151be8;backdrop-filter:blur(12px)}#meatware-camera-controls button{min-width:31px;padding:7px 8px;border:1px solid #8effd644;border-radius:7px;background:#0b2427;color:#c9ffe9;font:10px ui-monospace,monospace}#meatware-camera-controls button:active{background:#245447}@media(max-width:620px){#meatware-camera-controls{top:76px;right:8px;gap:3px;padding:4px}#meatware-camera-controls button{min-width:27px;padding:6px 5px;font-size:9px}}';document.head.append(style);
 const api={state,screenToWorld,worldToScreen,zoomAt,rotateAt,pan,fit,reset,clamp:clampView,apply};Object.assign(state,api);window.MeatwareCamera={state,api,module:"Simulation Workbench / Camera & Interaction"};return state
}
window.MeatwareCameraModule={create};
})();