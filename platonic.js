(()=>{"use strict";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2,PHI=(1+Math.sqrt(5))/2;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const d=Math.hypot(...a)||1;return a.map(x=>x/d)},sub=(a,b)=>a.map((x,i)=>x-b[i]);
function uniqueFaces(vertices){
 const map=new Map(),eps=1e-6;
 for(let i=0;i<vertices.length;i++)for(let j=i+1;j<vertices.length;j++)for(let k=j+1;k<vertices.length;k++){
  const n0=cross(sub(vertices[j],vertices[i]),sub(vertices[k],vertices[i]));if(Math.hypot(...n0)<eps)continue;
  let n=norm(n0),d=dot(n,vertices[i]),pos=false,neg=false;
  for(const v of vertices){const q=dot(n,v)-d;if(q>eps)pos=true;if(q< -eps)neg=true}
  if(pos&&neg)continue;if(pos){n=n.map(x=>-x);d=-d}
  const ids=[];for(let q=0;q<vertices.length;q++)if(Math.abs(dot(n,vertices[q])-d)<eps)ids.push(q);
  if(ids.length>=3)map.set(ids.join(","),ids);
 }
 return [...map.values()].map(ids=>{
  const center=ids.reduce((a,i)=>a.map((v,k)=>v+vertices[i][k]/ids.length),[0,0,0]),normal=norm(cross(sub(vertices[ids[1]],vertices[ids[0]]),sub(vertices[ids[2]],vertices[ids[0]]))),u=norm(sub(vertices[ids[0]],center)),v=cross(normal,u);
  ids.sort((a,b)=>Math.atan2(dot(sub(vertices[a],center),v),dot(sub(vertices[a],center),u))-Math.atan2(dot(sub(vertices[b],center),v),dot(sub(vertices[b],center),u)));
  if(dot(cross(sub(vertices[ids[1]],vertices[ids[0]]),sub(vertices[ids[2]],vertices[ids[1]])),normal)<0)ids.reverse();
  return ids;
 });
}
function makeGeometry(type){
 let v=[];
 if(type==="Tetrahedron")v=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]];
 if(type==="Cube")for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])v.push([x,y,z]);
 if(type==="Octahedron")v=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 if(type==="Dodecahedron"){for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])v.push([x,y,z]);for(const a of [-1,1])for(const b of [-1,1]){v.push([0,a/PHI,b*PHI],[a/PHI,b*PHI,0],[a*PHI,0,b/PHI])}}
 if(type==="Icosahedron"){for(const a of [-1,1])for(const b of [-1,1]){v.push([0,a,b*PHI],[a,b*PHI,0],[a*PHI,0,b])}}
 const faces=uniqueFaces(v),edges=new Map();
 for(let f=0;f<faces.length;f++)for(let k=0;k<faces[f].length;k++){const a=faces[f][k],b=faces[f][(k+1)%faces[f].length],key=Math.min(a,b)+":"+Math.max(a,b);if(!edges.has(key))edges.set(key,[]);edges.get(key).push({face:f,a,b})}
 const adj=faces.map(()=>[]);
 for(const pair of edges.values())if(pair.length===2){adj[pair[0].face].push({face:pair[1].face,a:pair[0].a,b:pair[0].b});adj[pair[1].face].push({face:pair[0].face,a:pair[0].a,b:pair[0].b})}
 const nets=faces.map((_,root)=>{
  const layout=faces.map(()=>null),placed=new Set([root]),base=faces[root],n=base.length;
  layout[root]={};
  const side=1,rad=side/(2*Math.sin(Math.PI/n)),apothem=side/(2*Math.tan(Math.PI/n)),start=-Math.PI/2;
  for(let i=0;i<n;i++){const ang=start+i*TAU/n;layout[root][base[i]]=[Math.cos(ang)*rad,Math.sin(ang)*rad]}
  const queue=[root];
  while(queue.length){const fi=queue.shift(),parent=faces[fi],coords=layout[fi],pc=parent.reduce((p,id)=>[p[0]+coords[id][0]/parent.length,p[1]+coords[id][1]/parent.length],[0,0]);
   for(const edge of adj[fi]){const ni=edge.face;if(placed.has(ni))continue;const child=faces[ni],ia=child.indexOf(edge.a),ib=child.indexOf(edge.b),A=coords[edge.a],B=coords[edge.b],dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy)||1,mid=[(A[0]+B[0])/2,(A[1]+B[1])/2],perp=[-dy/len,dx/len],sideSign=Math.sign(perp[0]*(pc[0]-mid[0])+perp[1]*(pc[1]-mid[1]))||1,center=[mid[0]-perp[0]*apothem*sideSign,mid[1]-perp[1]*apothem*sideSign],rr=len/(2*Math.sin(Math.PI/child.length)),angA=Math.atan2(A[1]-center[1],A[0]-center[0]);let best=null;
    for(const sign of [-1,1]){const pts=child.map((_,idx)=>{const ang=angA+sign*(idx-ia)*TAU/child.length;return[center[0]+rr*Math.cos(ang),center[1]+rr*Math.sin(ang)]});const err=Math.hypot(pts[ib][0]-B[0],pts[ib][1]-B[1]);if(!best||err<best.err)best={pts,err}}
    layout[ni]={};child.forEach((id,k)=>layout[ni][id]=best.pts[k]);placed.add(ni);queue.push(ni);
   }
  }
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const net of layout)for(const p of Object.values(net||{})){minX=Math.min(minX,p[0]);minY=Math.min(minY,p[1]);maxX=Math.max(maxX,p[0]);maxY=Math.max(maxY,p[1])}
  const scale=2/Math.max(maxX-minX,maxY-minY);
  for(const net of layout)for(const p of Object.values(net||{})){p[0]=(p[0]-(minX+maxX)/2)*scale;p[1]=(p[1]-(minY+maxY)/2)*scale}
  return layout;
 });
 const normals=faces.map(face=>norm(cross(sub(v[face[1]],v[face[0]]),sub(v[face[2]],v[face[0]]))));
 return{type,v,faces,nets,normals};
}
const names=["Tetrahedron","Cube","Octahedron","Dodecahedron","Icosahedron"],geometries=names.map(makeGeometry);
function orientToBottom(normal,spin){const target=[0,0,-1],axis=cross(normal,target),s=Math.hypot(...axis),c=clamp(dot(normal,target),-1,1);let R;if(s<1e-7)R=c>0?[[1,0,0],[0,1,0],[0,0,1]]:[[-1,0,0],[0,1,0],[0,0,-1]];else{const x=axis[0]/s,y=axis[1]/s,z=axis[2]/s,t=1-c,q=s;R=[[c+x*x*t,x*y*t-z*q,x*z*t+y*q],[y*x*t+z*q,c+y*y*t,y*z*t-x*q],[z*x*t-y*q,z*y*t+x*q,c+z*z*t]]}
 const cs=Math.cos(spin),sn=Math.sin(spin);return p=>{const x=R[0][0]*p[0]+R[0][1]*p[1]+R[0][2]*p[2],y=R[1][0]*p[0]+R[1][1]*p[1]+R[1][2]*p[2],z=R[2][0]*p[0]+R[2][1]*p[1]+R[2][2]*p[2];return[x*cs-y*sn,x*sn+y*cs,z]}}
let W=1,H=1,solids=[];
function init(w,h,seed=42){W=w;H=h;solids=geometries.map((g,i)=>({g,x:W*(.14+i*.18),y:H*(.48+Math.sin(i*2.2)*.13),vx:Math.cos(seed*.01+i*2)*(.22+i*.025),vy:Math.sin(seed*.013+i*1.7)*.12,phase:256,face:(seed+i*3)%g.faces.length,scale:Math.min(W,H)*(.045+i*.003),hue:[190,42,270,145,12][i],turn:0,glow:0,meals:[]}))}
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function cycleState(s,tick){const pulse=64,cycle=pulse*6,local=((tick+s.phase)%cycle+cycle)%cycle;let f=0,stage="folded",progress=0;if(local<pulse*2){progress=local/(pulse*2);f=smooth(progress);stage="unfolding"}else if(local<pulse*4){progress=(local-pulse*2)/(pulse*2);f=1-smooth(progress);stage="refolding"}const pulseWave=Math.sin((local/pulse)*TAU);return{f,stage,local,pulseWave,scale:1+.055*pulseWave}}
function update(tick,agents=[]){const eaten=[],eatenSet=new Set();for(const s of solids){s.turn++;if(s.turn%110===0){s.vx=clamp(s.vx+(Math.sin(tick*.071+s.phase)*.11),-.52,.52);s.vy=clamp(s.vy+(Math.cos(tick*.053+s.phase)*.09),-.38,.38)}s.x+=s.vx*.2;s.y+=s.vy*.2;const margin=s.scale*2.8;if(s.x<margin||s.x>W-margin)s.vx*=-1;if(s.y<margin||s.y>H-margin)s.vy*=-1;s.x=clamp(s.x,margin,W-margin);s.y=clamp(s.y,margin,H-margin);s.glow*=.965;for(const m of s.meals)m.age++;s.meals=s.meals.filter(m=>m.age<78);
 const state=cycleState(s,tick);if(state.stage==="unfolding"&&state.f>.22){const radius=s.scale*(.55+state.f*1.55),r2=radius*radius;for(const a of agents){if(eatenSet.has(a.id))continue;const dx=a.x-s.x,dy=a.y-s.y;if(dx*dx+dy*dy<r2){eatenSet.add(a.id);eaten.push(a.id);s.meals.push({angle:Math.atan2(dy,dx),hue:145+((a.id*37)%95),age:0});s.glow=1;}}}
 
 }return eaten}
function render({ctx,tick}){if(!solids.length)init(W,H);for(const s of solids){const g=s.g,state=cycleState(s,tick),f=state.f,pulseScale=state.scale,cycleIndex=Math.floor((tick+s.phase)/(64*6))-(state.local<64*4?1:0),faceIndex=(s.face+cycleIndex+g.faces.length)%g.faces.length,spin=tick*.0008+s.phase*.004,rot=orientToBottom(g.normals[faceIndex],spin),scale=s.scale*pulseScale,netScale=scale*1.48,faceOrder=g.faces.map((face,i)=>({i,z:face.reduce((n,id)=>n+rot(g.v[id])[2]/face.length,0)})).sort((a,b)=>a.z-b.z);
 // Contact shadow anchors the solid to the ground plane.
 ctx.save();ctx.translate(s.x,s.y+scale*.34);ctx.scale(1.65,.43);const sh=ctx.createRadialGradient(0,0,scale*.12,0,0,scale*1.15);sh.addColorStop(0,"rgba(0,0,0,.42)");sh.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=sh;ctx.beginPath();ctx.arc(0,0,scale*1.15,0,TAU);ctx.fill();ctx.restore();
 const points=g.v.map(v=>rot(v)),project=v=>[s.x+v[0]*scale,s.y+scale*.34+v[1]*scale-v[2]*scale*.32];
 for(const {i} of faceOrder){const face=g.faces[i],solidPts=face.map(id=>project(points[id])),net=g.nets[faceIndex][i],netPts=face.map(id=>[s.x+net[id][0]*netScale,s.y+scale*.34+net[id][1]*netScale]);const pts=solidPts.map((v,k)=>[v[0]+(netPts[k][0]-v[0])*f,v[1]+(netPts[k][1]-v[1])*f]);ctx.beginPath();pts.forEach((v,k)=>k?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.closePath();const light=42+Math.max(0,points[face[0]][2])*12;ctx.fillStyle="hsla("+s.hue+",58%,"+light+"%,"+(.38+.18*f)+")";ctx.strokeStyle="hsla("+s.hue+",82%,"+(70+12*(1-f))+"%,"+(.82+.16*(1-f))+")";ctx.lineWidth=f<.12?1.7:1.15;ctx.lineJoin="round";ctx.fill();ctx.stroke()}
 // Captured prey cling to the outer shell, then draw inward as the solid absorbs them.
 for(const m of s.meals){const t=m.age/78,r=scale*(1.15*(1-t)+.22),x=s.x+Math.cos(m.angle)*r,y=s.y+scale*.34+Math.sin(m.angle)*r*.48;ctx.globalAlpha=1-t;ctx.fillStyle="hsla("+m.hue+",75%,72%,.9)";ctx.beginPath();ctx.arc(x,y,Math.max(1.2,scale*.045*(1-t*.45)),0,TAU);ctx.fill();ctx.globalAlpha=1}
 if(s.glow>.025){const glow=ctx.createRadialGradient(s.x,s.y,scale*.3,s.x,s.y,scale*1.65);glow.addColorStop(0,"rgba(160,255,224,"+(.10*s.glow)+")");glow.addColorStop(1,"rgba(160,255,224,0)");ctx.fillStyle=glow;ctx.beginPath();ctx.arc(s.x,s.y,scale*1.65,0,TAU);ctx.fill()}
 }}
function snapshot(){return solids.map(s=>({x:s.x,y:s.y,vx:s.vx,vy:s.vy,phase:s.phase,face:s.face,turn:s.turn,glow:s.glow,meals:s.meals}))}
function restore(a){if(!Array.isArray(a)||a.length!==geometries.length)return;solids.forEach((s,i)=>{Object.assign(s,a[i]);if(!Number.isFinite(s.phase)||Math.abs(s.phase)<20)s.phase=256;s.meals=Array.isArray(s.meals)?s.meals:[];s.glow=Number(s.glow)||0;s.turn=Number(s.turn)||0})}
window.MeatwarePlatonic={init,update,render,snapshot,restore,inspect:()=>geometries.map(g=>({name:g.type,faces:g.faces.length,net:g.nets.length}))};
})();