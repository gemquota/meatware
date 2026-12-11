(()=>{"use strict";
const W=900,H=540,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=(v,m)=>(v%m+m)%m;
const cfg=window.MeatwareModularSettings=Object.assign({joinRadius:34,joinDrive:1.15,groupCohesion:.72,collision:.92,fieldStrength:.85,fieldDiffusion:.8,morphRate:.55,veinPulse:.82,psychedelia:1},window.MeatwareModularSettings||{});
let groups=new Map(),fields=[],nextGroup=1,worldAgents=new Map(),modBuckets=[],modPairs=[],lastStats={groups:0,conjoined:0,fields:0,collisions:0};
function init(seed=42){groups.clear();nextGroup=1;fields=[];for(let i=0;i<8;i++){const a=i*2.399963+seed*.0007;fields.push({id:i,type:["attract","repel","morph","scale","chromatic","vortex","social","flow"][i],x:wrap(W*(.12+((i*37+seed)%73)/100),W),y:wrap(H*(.13+((i*61+seed)%71)/100),H),vx:Math.cos(a)*(.07+i%3*.025),vy:Math.sin(a)*(.06+i%2*.03),radius:86+(i%4)*25,baseRadius:86+(i%4)*25,strength:.65+(i%3)*.18,baseStrength:.65+(i%3)*.18,phase:a})}}
function idHash(a,b,t){let x=(a*73856093^b*19349663^t*83492791)>>>0;return x%10000}
function makeGroup(a,b,t){let ga=a.superId&&groups.get(a.superId),gb=b.superId&&groups.get(b.superId);if(ga&&gb&&ga.id===gb.id)return ga;if(ga&&gb){if(ga.members.size+gb.members.size>14)return null;for(const id of gb.members)ga.members.add(id);for(const e of gb.edges)ga.edges.push(e);groups.delete(gb.id);for(const id of ga.members){const m=worldAgents?.get(id);if(m)m.superId=ga.id}ga.edges.push({a:a.id,b:b.id,rest:Math.hypot(a.x-b.x,a.y-b.y)});return ga}
let g=ga||gb;if(!g){g={id:nextGroup++,members:new Set([a.id,b.id]),edges:[],phase:(a.id*1.71+b.id*.83)%6.28,hue:(a.id*47+b.id*29)%360,age:0};groups.set(g.id,g);a.superId=g.id;b.superId=g.id}
else{if(g.members.size>=14)return null;const newcomer=ga?b:a;g.members.add(newcomer.id);newcomer.superId=g.id}
if(!g.edges.some(e=>(e.a===a.id&&e.b===b.id)||(e.a===b.id&&e.b===a.id)))g.edges.push({a:a.id,b:b.id,rest:Math.max(9,Math.hypot(a.x-b.x,a.y-b.y)*.92)});
return g}
function update({agents,tick}){worldAgents.clear();for(const a of agents)worldAgents.set(a.id,a);let collisions=0;
for(const a of agents){if(!a.form)a.form={lobes:3+(a.id%5),elongation:1,asym:.12,hue:(a.id*47)%360,pulse:a.id*.7};if(!a.baseTrait)a.baseTrait={...a.trait};if(a.superId&&!groups.has(a.superId))delete a.superId}
for(const f of fields){f.x=wrap(f.x+f.vx,W);f.y=wrap(f.y+f.vy,H);f.phase+=.003;f.radius=f.baseRadius*(.84+.16*Math.sin(tick*.006+f.phase));f.strength=f.baseStrength*(.78+.22*Math.sin(tick*.009+f.phase*1.7))}
const cell=34,cols=Math.ceil(W/cell),rows=Math.ceil(H/cell),bucketCount=cols*rows,key=(x,y)=>wrap(Math.floor(y/cell),rows)*cols+wrap(Math.floor(x/cell),cols);if(modBuckets.length!==bucketCount)modBuckets=Array.from({length:bucketCount},()=>[]);else for(const bucket of modBuckets)bucket.length=0;const buckets=modBuckets;
for(let i=0;i<agents.length;i++)buckets[key(agents[i].x,agents[i].y)].push(i);
const pairs=modPairs;pairs.length=0;
for(let i=0;i<agents.length;i++){const a=agents[i],cx=Math.floor(a.x/cell),cy=Math.floor(a.y/cell);
for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++)for(const j of buckets[wrap(cy+oy,rows)*cols+wrap(cx+ox,cols)])if(j>i){const b=agents[j];let dx=b.x-a.x,dy=b.y-a.y;dx-=Math.round(dx/W)*W;dy-=Math.round(dy/H)*H;const d2=dx*dx+dy*dy;pairs.push([a,b,dx,dy,d2])}}
for(let pass=0;pass<3;pass++)for(const [a,b] of pairs){let dx=b.x-a.x,dy=b.y-a.y;dx-=Math.round(dx/W)*W;dy-=Math.round(dy/H)*H;const d2=dx*dx+dy*dy,d=Math.sqrt(d2)+.001,ra=(3+a.energy*2)*a.trait.size,rb=(3+b.energy*2)*b.trait.size,reach=ra+rb;
if(d<reach*1.06){const nx=dx/d,ny=dy/d,overlap=reach-d,ma=Math.max(.25,a.trait.size*a.trait.size),mb=Math.max(.25,b.trait.size*b.trait.size),sum=ma+mb,correction=Math.max(0,overlap-.12)*(.78*cfg.collision);a.x=wrap(a.x-nx*correction*mb/sum,W);a.y=wrap(a.y-ny*correction*mb/sum,H);b.x=wrap(b.x+nx*correction*ma/sum,W);b.y=wrap(b.y+ny*correction*ma/sum,H);const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rv<0){const impulse=-(1+.32)*rv/(1/ma+1/mb)*cfg.collision;a.vx-=impulse*nx/ma;a.vy-=impulse*ny/ma;b.vx+=impulse*nx/mb;b.vy+=impulse*ny/mb}const friction=(a.superId&&a.superId===b.superId)?.13:.045,tx=-ny,ty=nx,tv=(b.vx-a.vx)*tx+(b.vy-a.vy)*ty,fi=clamp(-tv*friction,-.08,.08);a.vx-=fi*tx/ma;a.vy-=fi*ty/ma;b.vx+=fi*tx/mb;b.vy+=fi*ty/mb;if(pass===0)collisions++}
if(pass===0&&d<cfg.joinRadius&&(!a.superId||!b.superId||a.superId!==b.superId)&&a.trait.social+b.trait.social>1.05&&idHash(a.id,b.id,tick)<Math.floor(cfg.joinDrive*850)){makeGroup(a,b,tick)}}
for(const g of groups.values()){g.age++;for(const id of g.members)if(!worldAgents.has(id))g.members.delete(id);if(g.members.size<2){for(const id of g.members){const a=worldAgents.get(id);if(a)delete a.superId}groups.delete(g.id);continue}
for(const e of g.edges){const a=worldAgents.get(e.a),b=worldAgents.get(e.b);if(!a||!b)continue;let dx=b.x-a.x,dy=b.y-a.y;dx-=Math.round(dx/W)*W;dy-=Math.round(dy/H)*H;const d=Math.hypot(dx,dy)+.001,nx=dx/d,ny=dy/d,err=d-e.rest,force=clamp(err*.006*cfg.groupCohesion,-.11,.11);a.vx+=nx*force;a.vy+=ny*force;b.vx-=nx*force;b.vy-=ny*force;a.x=wrap(a.x+nx*err*.018*cfg.groupCohesion,W);a.y=wrap(a.y+ny*err*.018*cfg.groupCohesion,H);b.x=wrap(b.x-nx*err*.018*cfg.groupCohesion,W);b.y=wrap(b.y-ny*err*.018*cfg.groupCohesion,H)}
}
for(const a of agents){let vx=0,vy=0,weight=0,target={size:a.baseTrait.size,speed:a.baseTrait.speed,social:a.baseTrait.social,avoid:a.baseTrait.avoid},shape=0,hue=0;
for(const f of fields){let dx=f.x-a.x,dy=f.y-a.y;dx-=Math.round(dx/W)*W;dy-=Math.round(dy/H)*H;const r=f.radius*(.75+cfg.fieldDiffusion*.7),q=(dx*dx+dy*dy)/(r*r),w=Math.exp(-q*1.55)*f.strength*cfg.fieldStrength;if(w<.008)continue;weight+=w;const dist=Math.sqrt(dx*dx+dy*dy)+.001,nx=dx/dist,ny=dy/dist,pulse=.72+.28*Math.sin(tick*.025+f.phase);
if(f.type==="attract"){vx+=nx*w*.035;vy+=ny*w*.035;target.social+=w*.12}
if(f.type==="repel"){vx-=nx*w*.045;vy-=ny*w*.045;target.avoid+=w*.15}
if(f.type==="vortex"){vx+=-ny*w*.055;vy+=nx*w*.055;shape+=w*.6}
if(f.type==="flow"){vx+=Math.cos(f.phase+dy*.014)*w*.045;vy+=Math.sin(f.phase+dx*.014)*w*.045}
if(f.type==="morph"){shape+=w*pulse;target.speed+=w*.12;target.avoid+=w*.08}
if(f.type==="scale")target.size+=w*(.3+.22*Math.sin(f.phase+tick*.008));
if(f.type==="chromatic")hue+=w*42*Math.sin(f.phase+tick*.012);
if(f.type==="social")target.social+=w*.25}
a.vx+=vx*.16;a.vy+=vy*.16;
const rate=.00065*cfg.morphRate*(.3+Math.min(1,weight));for(const k of ["size","speed","social","avoid"]){const lo=k==="social"||k==="avoid"?0:.35,hi=k==="size"||k==="speed"?2.2:1.8;a.trait[k]+=clamp(target[k]-a.trait[k],-rate,rate);a.trait[k]=clamp(a.trait[k],lo,hi)}
a.form.lobes=clamp(a.form.lobes+Math.sin(tick*.006+a.form.pulse)*.0007*cfg.morphRate+shape*.00015,2,11);a.form.elongation+=(clamp(1+shape*.2+Math.sin(tick*.009+a.id)*.24,.55,1.8)-a.form.elongation)*.0018*cfg.morphRate;a.form.asym+=(clamp(.12+shape*.16+Math.sin(tick*.014+a.id*.7)*.15,0,.48)-a.form.asym)*.0012*cfg.morphRate;a.form.hue=wrap(a.form.hue+hue*.0008,360)}
lastStats={groups:groups.size,conjoined:[...groups.values()].reduce((n,g)=>n+g.members.size,0),fields:fields.length,collisions};}
let fieldCanvas=null,fieldCtx=null;
function render({ctx,agents,tick,selected}){worldAgents.clear();for(const a of agents)worldAgents.set(a.id,a);const byId=worldAgents,psy=cfg.psychedelia;
if(!fieldCanvas){fieldCanvas=document.createElement("canvas");fieldCanvas.width=450;fieldCanvas.height=270;fieldCtx=fieldCanvas.getContext("2d")}
fieldCtx.clearRect(0,0,450,270);fieldCtx.save();fieldCtx.globalCompositeOperation="screen";
for(const f of fields){const x=f.x*.5,y=f.y*.5,r=f.radius*(.82+cfg.fieldDiffusion*.75)*.5,pulse=.85+.15*Math.sin(tick*.021+f.phase),h=f.id*47+tick*.08,grad=fieldCtx.createRadialGradient(x,y,1,x,y,r);grad.addColorStop(0,"hsla("+h+",100%,65%,"+(.15*psy*cfg.fieldStrength)+")");grad.addColorStop(.48,"hsla("+(h+95)+",100%,58%,"+(.075*psy*cfg.fieldStrength)+")");grad.addColorStop(1,"hsla("+(h+190)+",100%,55%,0)");fieldCtx.fillStyle=grad;fieldCtx.beginPath();fieldCtx.arc(x,y,r,0,Math.PI*2);fieldCtx.fill();fieldCtx.strokeStyle="hsla("+(h+65)+",100%,76%,"+(.28*psy*pulse)+")";fieldCtx.lineWidth=.8;fieldCtx.beginPath();fieldCtx.ellipse(x,y,r*.76,r*.31,f.phase,0,Math.PI*2);fieldCtx.stroke()}
fieldCtx.restore();ctx.save();ctx.globalCompositeOperation="screen";ctx.drawImage(fieldCanvas,0,0,W,H);
for(const g of groups.values()){const members=[];for(const id of g.members){const a=byId.get(id);if(a)members.push(a)}if(members.length<2)continue;const pulse=.5+.5*Math.sin(tick*.12+g.phase),h=(g.hue+tick*.24)%360;
ctx.beginPath();for(const e of g.edges){const a=byId.get(e.a),b=byId.get(e.b);if(!a||!b)continue;let dx=b.x-a.x,dy=b.y-a.y;dx-=Math.round(dx/W)*W;dy-=Math.round(dy/H)*H;const d=Math.hypot(dx,dy),nx=-dy/(d||1),ny=dx/(d||1),mx=a.x+dx*.5+nx*Math.sin(tick*.035+g.phase)*4,my=a.y+dy*.5+ny*Math.sin(tick*.035+g.phase)*4;ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo(mx,my,b.x,b.y)}
ctx.strokeStyle="hsla("+h+",100%,72%,"+(.78*psy*cfg.veinPulse)+")";ctx.lineWidth=1.3+pulse*2.2*cfg.veinPulse;ctx.setLineDash([5,4]);ctx.lineDashOffset=-tick*.8;ctx.stroke();ctx.setLineDash([]);
const ox=members[0].x,oy=members[0].y,pts=[];let cx=0,cy=0;for(const a of members){let x=a.x-ox,y=a.y-oy;x-=Math.round(x/W)*W;y-=Math.round(y/H)*H;const p={x:ox+x,y:oy+y};pts.push(p);cx+=p.x;cy+=p.y}cx/=pts.length;cy/=pts.length;pts.sort((a,b)=>Math.atan2(a.y-cy,a.x-cx)-Math.atan2(b.y-cy,b.x-cx));ctx.beginPath();for(let i=0;i<pts.length;i++){const p=pts[i],n=pts[(i+1)%pts.length],prev=pts[(i+pts.length-1)%pts.length],sx=(prev.x+p.x)*.5,sy=(prev.y+p.y)*.5,mx=(p.x+n.x)*.5,my=(p.y+n.y)*.5;if(i===0)ctx.moveTo(sx,sy);ctx.quadraticCurveTo(p.x+(p.x-cx)*.12,p.y+(p.y-cy)*.12,mx,my)}ctx.closePath();ctx.strokeStyle="hsla("+(h+105)+",100%,78%,"+(.72*pulse*psy*cfg.veinPulse)+")";ctx.lineWidth=2+pulse*2.4*cfg.veinPulse;ctx.stroke();
ctx.beginPath();for(const a of members){const r=(3+a.energy*2)*a.trait.size*.62;ctx.moveTo(a.x+r,a.y);ctx.arc(a.x,a.y,r,0,Math.PI*2)}ctx.fillStyle="hsla("+(h+185)+",100%,76%,"+(.34*pulse*psy)+")";ctx.fill()}
ctx.restore();lastStats={...lastStats,groups:groups.size,conjoined:[...groups.values()].reduce((n,g)=>n+g.members.size,0)}}
function snapshot(){return{nextGroup,groups:[...groups.values()].map(g=>({id:g.id,members:[...g.members],edges:g.edges,phase:g.phase,hue:g.hue,age:g.age})),fields}}
function restore(s){if(!s)return;nextGroup=Number(s.nextGroup)||1;groups=new Map((s.groups||[]).map(g=>[g.id,{...g,members:new Set(g.members||[]),edges:g.edges||[]} ]));fields=Array.isArray(s.fields)?s.fields:fields}
function inspect(){return{...lastStats,fieldTypes:fields.map(f=>f.type)}}
window.MeatwareModular={init,update,render,snapshot,restore,inspect,cfg};
})();