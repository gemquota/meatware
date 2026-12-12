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
function init(w,h,seed=42){W=w;H=h;solids=geometries.map((g,i)=>({g,x:W*(.14+i*.18),y:H*(.48+Math.sin(i*2.2)*.13),vx:Math.cos(seed*.01+i*2)*(.22+i*.025),vy:Math.sin(seed*.013+i*1.7)*.12,phase:i*.83,face:(seed+i*3)%g.faces.length,scale:Math.min(W,H)*(.045+i*.003),hue:[190,42,270,145,12][i]}))}
function update(){for(const s of solids){s.x+=s.vx*.18;s.y+=s.vy*.18;if(s.x<s.scale*2||s.x>W-s.scale*2)s.vx*=-1;if(s.y<s.scale*2||s.y>H-s.scale*2)s.vy*=-1}}
function render({ctx,tick}){if(!solids.length)init(W,H);for(const s of solids){
 const g=s.g,cycle=(tick*.009+s.phase)%(Math.PI*2);let f;if(cycle<Math.PI*.72)f=.5+.5*Math.cos(cycle/(Math.PI*.72)*Math.PI);else if(cycle<Math.PI*1.18)f=0;else f=.5-.5*Math.cos((cycle-Math.PI*1.18)/(Math.PI*.82)*Math.PI);f=clamp(f,0,1);
 const faceIndex=(s.face+Math.floor((tick*.009+s.phase)/(Math.PI*2)))%g.faces.length;
 const spin=tick*.002+s.phase,rot=orientToBottom(g.normals[faceIndex],spin),scale=s.scale,netScale=scale*1.48,faceOrder=g.faces.map((face,i)=>({i,z:face.reduce((n,id)=>n+rot(g.v[id])[2]/face.length,0)})).sort((a,b)=>a.z-b.z);
 const points=g.v.map(p=>rot(p)),project=p=>[s.x+p[0]*scale,s.y+p[1]*scale-p[2]*scale*.32];
 for(const {i} of faceOrder){const face=g.faces[i],solidPts=face.map(id=>project(points[id])),net=g.nets[faceIndex][i],netPts=face.map(id=>[s.x+net[id][0]*netScale,s.y+net[id][1]*netScale]);const pts=solidPts.map((p,k)=>[p[0]+(netPts[k][0]-p[0])*(1-f),p[1]+(netPts[k][1]-p[1])*(1-f)]);ctx.beginPath();pts.forEach((p,k)=>k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();const light=42+Math.max(0,points[face[0]][2])*12;ctx.fillStyle="hsla("+s.hue+",54%,"+light+"%,"+(.28+.24*f)+")";ctx.strokeStyle="hsla("+s.hue+",72%,"+(68+14*(1-f))+"%,"+(.72+.22*(1-f))+")";ctx.lineWidth=f<.12?1.55:1.05;ctx.lineJoin="round";ctx.fill();ctx.stroke()}
 // A restrained vertex marker makes the changing face orientation legible.
 if(f>.78){const p=project(points[g.faces[faceIndex][0]]);ctx.beginPath();ctx.arc(p[0],p[1],2.1,0,TAU);ctx.fillStyle="rgba(255,255,255,.8)";ctx.fill()}
 }}
function snapshot(){return solids.map(s=>({x:s.x,y:s.y,vx:s.vx,vy:s.vy,phase:s.phase,face:s.face}))}
function restore(a){if(!Array.isArray(a)||a.length!==geometries.length)return;solids.forEach((s,i)=>Object.assign(s,a[i]))}
window.MeatwarePlatonic={init,update,render,snapshot,restore,inspect:()=>geometries.map(g=>({name:g.type,faces:g.faces.length,net:g.nets.length}))};
})();