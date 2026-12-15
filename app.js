(()=>{"use strict";
const $=id=>document.getElementById(id),canvas=$("world"),ctx=canvas.getContext("2d"),logEl=$("events");
let seed=Number($("seed").value)||42,rngState=42,agents=[],food=[],links=[],tick=0,running=true,selected=null,last=0,raf=0,nextId=1,births=0,predations=0,agentBuckets=[],foodBuckets=[],nextAgents=[],deadIds=new Set();
const rand=()=>{rngState=(rngState+0x6D2B79F5)>>>0;let t=rngState;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
const randSeed=s=>{rngState=(Number(s)>>>0)||0x6D2B79F5};
const aspect=Math.max(.25,Math.min(4,(window.innerWidth||900)/(window.innerHeight||540))),area=2846*1708*2,W=Math.round(Math.sqrt(area*aspect)),H=Math.round(Math.sqrt(area/aspect)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function note(s){let d=document.createElement("div");d.textContent="T"+tick+" · "+s;logEl.prepend(d);while(logEl.children.length>40)logEl.lastChild.remove()}
function makeAgent(x,y,parent){return{id:nextId++,x,y,vx:(rand()-.5)*2,vy:(rand()-.5)*2,energy:.38+rand()*.72,age:0,trait:{speed:.38+rand()*1.45,social:rand(),avoid:.25+rand()*1.45,size:.48+rand()*1.45},diet:"grazer",parent:parent||null}}
let worldWrap=false;window.MeatwareBoundary={get wrap(){return worldWrap}};const boundaryDelta=(d,size)=>worldWrap?d-Math.round(d/size)*size:d;
function reset(){seed=Number($("seed").value)||42;randSeed(seed);window.MeatwareModular?.init(seed);window.MeatwarePlatonic?.init(W,H,seed);agents=[];food=[];links=[];tick=0;nextId=1;births=0;predations=0;selected=null;for(let i=0;i<Number($("population").value);i++){const p={x:rand()*W,y:rand()*H};const a=makeAgent(p.x,p.y);agents.push(a)}const resourceTarget=Math.max(Number($("food").value||90),Math.ceil(agents.length*.62));for(let i=0;i<resourceTarget;i++){food.push({x:rand()*W,y:rand()*H,value:.6+rand()*.8})}note("World seeded "+seed+" · "+agents.length+" entities");render()}
function wrap(v,m){return(v%m+m)%m}
function update(){
const radius=Number($("radius").value),radius2=radius*radius,repro=Number($("repro").value),mutation=Number($("mutation").value||.12),next=nextAgents,dead=deadIds;next.length=0;dead.clear();
const cellSize=Math.max(24,radius),cols=Math.max(1,Math.ceil(W/cellSize)),rows=Math.max(1,Math.ceil(H/cellSize)),bucketCount=cols*rows,foodCellSize=140,foodCols=Math.ceil(W/foodCellSize),foodRows=Math.ceil(H/foodCellSize),foodBucketCount=foodCols*foodRows;
const cell=(x,y)=>clamp(Math.floor(y/cellSize),0,rows-1)*cols+clamp(Math.floor(x/cellSize),0,cols-1);
if(agentBuckets.length!==bucketCount)agentBuckets=Array.from({length:bucketCount},()=>[]);else for(let k=0;k<bucketCount;k++)agentBuckets[k].length=0;
if(foodBuckets.length!==foodBucketCount)foodBuckets=Array.from({length:foodBucketCount},()=>[]);else for(let k=0;k<foodBucketCount;k++)foodBuckets[k].length=0;
const buckets=agentBuckets,resources=foodBuckets,foodCell=(x,y)=>clamp(Math.floor(y/foodCellSize),0,foodRows-1)*foodCols+clamp(Math.floor(x/foodCellSize),0,foodCols-1);
for(let i=0;i<agents.length;i++)buckets[cell(agents[i].x,agents[i].y)].push(i);
for(let i=0;i<food.length;i++)resources[foodCell(food[i].x,food[i].y)].push(i);
for(let i=0;i<agents.length;i++){
let a=agents[i];if(dead.has(a.id))continue;
let cdx=0,cdy=0,avx=0,avy=0,repX=0,repY=0,n=0,prey=null,preyDx=0,preyDy=0,pd=Infinity;
const cx=Math.floor(a.x/cellSize),cy=Math.floor(a.y/cellSize);
for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
const nx=cx+ox,ny=cy+oy;if(nx<0||ny<0||nx>=cols||ny>=rows){if(!worldWrap)continue}const key=((ny+rows)%rows)*cols+((nx+cols)%cols);
for(const j of buckets[key]){
if(i===j)continue;let b=agents[j];if(dead.has(b.id))continue;
let dx=b.x-a.x,dy=b.y-a.y;dx=boundaryDelta(dx,W);dy=boundaryDelta(dy,H);let d2=dx*dx+dy*dy;
if(d2<radius2){let d=Math.sqrt(d2)+.001;cdx+=dx;cdy+=dy;avx+=b.vx;avy+=b.vy;n++;if(d<radius*.42){repX-=dx/d;repY-=dy/d}}
if(a.diet==="predator"&&b.diet==="grazer"&&b.age>20&&d2<pd&&d2<radius2*9){pd=d2;prey=b;preyDx=dx;preyDy=dy}
}
}
let nearest=-1,nd=19000,foodDx=0,foodDy=0;const fcx=Math.floor(a.x/foodCellSize),fcy=Math.floor(a.y/foodCellSize);
for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){const nx=fcx+ox,ny=fcy+oy;if(nx<0||ny<0||nx>=foodCols||ny>=foodRows){if(!worldWrap)continue}const key=((ny+foodRows)%foodRows)*foodCols+((nx+foodCols)%foodCols);for(const fi of resources[key]){const f=food[fi];let dx=f.x-a.x,dy=f.y-a.y;dx=boundaryDelta(dx,W);dy=boundaryDelta(dy,H);let d=dx*dx+dy*dy;if(d<nd){nd=d;nearest=fi;foodDx=dx;foodDy=dy}}}
let fx=0,fy=0;
if(n){fx+=(cdx/n)*.0012*a.trait.social;fy+=(cdy/n)*.0012*a.trait.social;fx+=(avx/n-a.vx)*.035;fy+=(avy/n-a.vy)*.035;fx+=repX*.035*a.trait.avoid;fy+=repY*.035*a.trait.avoid}
if(a.diet==="predator"&&prey){let d=Math.sqrt(pd)+.01;fx+=preyDx/d*.045;fy+=preyDy/d*.045;if(pd<100&&rand()<.075&&!dead.has(prey.id)){dead.add(prey.id);a.energy=Math.min(1.8,a.energy+.34);predations++;note("Predation · #"+a.id+" consumed #"+prey.id)}}
else if(nearest>=0){let d=Math.sqrt(nd)+.01;fx+=foodDx/d*.018;fy+=foodDy/d*.018;if(nd<110){a.energy=Math.min(1.5,a.energy+.012);food[nearest].value-=.025}}
a.vx=(a.vx+fx)*.985;a.vy=(a.vy+fy)*.985;let sp=Math.hypot(a.vx,a.vy),max=a.trait.speed*1.8;if(sp>max){a.vx=a.vx/sp*max;a.vy=a.vy/sp*max}
a.x+=a.vx;a.y+=a.vy;a.energy-=a.diet==="predator"?.00125+sp*.0001:.0009+sp*.00008;a.age++;
if(a.energy>repro&&a.age>220&&agents.length+next.length<20800&&rand()<(a.diet==="predator"?.0018:.003)){a.energy*=.53;let child=makeAgent(worldWrap?wrap(a.x+(rand()-.5)*24,W):clamp(a.x+(rand()-.5)*24,2,W-2),worldWrap?wrap(a.y+(rand()-.5)*24,H):clamp(a.y+(rand()-.5)*24,2,H-2),a.id);child.trait.speed=clamp(a.trait.speed+(rand()-.5)*mutation,.4,1.8);child.trait.social=clamp(a.trait.social+(rand()-.5)*mutation,0,1);child.trait.size=clamp(a.trait.size+(rand()-.5)*mutation,.4,1.8);child.diet=a.diet;next.push(child);births++;links.push({a:a.id,b:child.id,type:"parent"})}
if(a.energy>.02)next.push(a)
}
let write=0;for(let i=0;i<next.length;i++){const a=next[i];if(!dead.has(a.id))next[write++]=a}next.length=write;const previousAgents=agents;agents=next;nextAgents=previousAgents;
write=0;for(let i=0;i<food.length;i++)if(food[i].value>0)food[write++]=food[i];food.length=write;
const season=.5+.5*Math.sin(tick/1800*Math.PI*2);if(food.length<Math.max(Number($("food").value||90),Math.ceil(agents.length*.62))*1.35&&rand()<(.12+.42*season)){food.push({x:rand()*W,y:rand()*H,value:.8})}
window.MeatwareModular?.update({agents,tick});for(let i=agents.length-1;i>=0;i--)if(agents[i].energy<=.02||agents[i].y>H+160||agents[i].x<-160||agents[i].x>W+160)agents.splice(i,1);tick++;const consumed=window.MeatwarePlatonic?.update?.(tick,agents)||[];if(consumed.length){const eaten=new Set(consumed);agents=agents.filter(a=>!eaten.has(a.id));predations+=consumed.length;note("Platonic predation · "+consumed.length+" prey absorbed")}if(tick%60===0){const m=window.MeatwareModular?.inspect?.()||{};note("Population "+agents.length+" · super-organisms "+(m.groups||0)+" · resources "+food.length)}
}
function resize(){let r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.35);canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);render()}
let myceliumLayer=null,myceliumCacheKey="";
function drawMycelium(){
const v=window.MeatwareViewSettings||{},detail=Number(v.fractal??.72),chroma=Number(v.chroma??.75),scale=Number(v.organicScale??1),key=[detail,chroma,scale].join(":");
if(!myceliumLayer||key!==myceliumCacheKey){
myceliumLayer=document.createElement("canvas");myceliumLayer.width=W;myceliumLayer.height=H;myceliumCacheKey=key;
const mctx=myceliumLayer.getContext("2d"),depth=6+Math.round(detail*3),origins=10+Math.round(detail*18),sat=55+chroma*35;
mctx.save();mctx.globalCompositeOperation="screen";mctx.lineCap="round";mctx.lineJoin="round";
function branch(x,y,len,ang,level,seed,width){
if(level<=0)return;
const bend=Math.sin(seed*12.71+tick*.00003)*.12,ex=x+Math.cos(ang+bend)*len,ey=y+Math.sin(ang+bend)*len;
mctx.beginPath();mctx.moveTo(x,y);mctx.quadraticCurveTo((x+ex)*.5-Math.sin(ang)*len*.15,(y+ey)*.5+Math.cos(ang)*len*.15,ex,ey);
const hue=(260+Math.sin(seed*2.3)*165+360)%360;mctx.strokeStyle="hsla("+hue+","+sat+"%,68%,"+(.045+level*.012)+")";mctx.lineWidth=Math.max(.28,width*level/depth);mctx.stroke();
if(level<=2){mctx.fillStyle="hsla("+(hue+35)+","+sat+"%,78%,.32)";mctx.beginPath();mctx.arc(ex,ey,.7+level*.32,0,Math.PI*2);mctx.fill()}
const spread=.32+((Math.abs(Math.sin(seed*17.1))*100)%19)/100;
branch(ex,ey,len*.73,ang-spread,level-1,seed*1.71+.31,width);
branch(ex,ey,len*.73,ang+spread,level-1,seed*2.13+.73,width);
if(level>3&&Math.sin(seed*9.7)>.1)branch(ex,ey,len*.56,ang+Math.sin(seed)*.18,level-2,seed*3.7+.2,width*.8);
}
for(let i=0;i<origins;i++){
const t=i/origins*Math.PI*2,rad=26+((i*73)%110),x=W*.5+Math.cos(t)*rad*2.6,y=H*.5+Math.sin(t)*rad*1.42;
branch(x,y,(38+(i%5)*9)*scale,t+Math.PI+(Math.sin(i*4.7)*.42),depth,i+1,.9);
}
for(let i=0;i<9+Math.round(detail*12);i++){
const t=i*2.399963,x=W*(.12+((i*37)%77)/100),y=H*(.1+((i*61)%79)/100),rx=(20+(i%7)*13)*scale,ry=(8+(i%5)*7)*scale;
mctx.beginPath();mctx.ellipse(x,y,rx,ry,t*.31,0,Math.PI*2);mctx.strokeStyle=i%2?"rgba(132,255,223,.13)":"rgba(203,142,255,.13)";mctx.lineWidth=.55+(i%3)*.22;mctx.stroke();
}
for(let i=0;i<46;i++){
const t=i*2.399963,x=(i*197.3+Math.sin(i*8.1)*53)%W,y=(i*113.7+Math.cos(i*4.7)*31)%H,r=.7+(i%5)*.42;
mctx.fillStyle=i%3?"rgba(137,255,222,.55)":"rgba(215,154,255,.58)";mctx.beginPath();mctx.arc(x,y,r,0,Math.PI*2);mctx.fill();
}
mctx.restore();
}
ctx.drawImage(myceliumLayer,0,0);
}
function render(){let d=Math.min(canvas.width/W,canvas.height/H),ox=(canvas.width-W*d)/2,oy=(canvas.height-H*d)/2;ctx.setTransform(d,0,0,d,ox,oy);ctx.clearRect(0,0,W,H);const camera=window.MeatwareCamera?.state;ctx.save();ctx.translate(W/2,H/2);ctx.scale(camera?.zoom||1,camera?.zoom||1);ctx.translate(-W/2-(camera?.x||0),-H/2-(camera?.y||0));const iso=Math.min(.92*W/(.70710678*(W+H)),.9*H/(.35355339*(W+H)));ctx.translate(W/2,H/2);ctx.scale(iso,iso);ctx.transform(.70710678,.35355339,-.70710678,.35355339,0,0);ctx.translate(-W/2,-H/2);const ground=ctx.createLinearGradient(0,0,W,H);ground.addColorStop(0,"#1b2929");ground.addColorStop(.52,"#263333");ground.addColorStop(1,"#172322");ctx.fillStyle=ground;ctx.fillRect(0,0,W,H);ctx.strokeStyle="rgba(184,226,205,.075)";ctx.lineWidth=1;for(let gx=0;gx<=W;gx+=180){ctx.beginPath();ctx.moveTo(gx,0);ctx.lineTo(gx,H);ctx.stroke()}for(let gy=0;gy<=H;gy+=180){ctx.beginPath();ctx.moveTo(0,gy);ctx.lineTo(W,gy);ctx.stroke()}if(!worldWrap){ctx.save();ctx.strokeStyle="rgba(194,239,218,.28)";ctx.lineWidth=2;ctx.strokeRect(1,1,W-2,H-2);ctx.restore()}const visual=window.MeatwareViewSettings||{};ctx.save();ctx.globalAlpha=0;for(let i=0;i<19;i++){let y=24+i*29,phase=i*.73;let g=ctx.createLinearGradient(0,y,W,y+90);g.addColorStop(0,"rgba(166,232,199,0)");g.addColorStop(.38,"rgba(166,232,199,.22)");g.addColorStop(.72,"rgba(197,167,238,.17)");g.addColorStop(1,"rgba(241,162,142,0)");ctx.strokeStyle=g;ctx.lineWidth=i%4===0?1.25:.65;ctx.beginPath();ctx.moveTo(-20,y+Math.sin(phase)*26);ctx.bezierCurveTo(W*.22,y-72+Math.sin(phase+1)*50,W*.64,y+110+Math.cos(phase)*54,W+20,y-24+Math.sin(phase+2)*36);ctx.stroke()}ctx.restore();
for(const f of food){let r=(2+f.value*2)*(.72+(visual.resourceGlow??.62)*.55);ctx.fillStyle="rgba(214,223,131,"+(clamp(f.value,0,1)*(.35+(visual.resourceGlow??.62)*.65))+")";ctx.beginPath();ctx.ellipse(f.x,f.y,r*1.35,r*.72,Math.sin(f.x*.03+f.y*.02),0,Math.PI*2);ctx.fill()}
const byId=new Map(agents.map(a=>[a.id,a]));ctx.lineWidth=.8;ctx.strokeStyle="rgba(128,227,193,"+(.12*(visual.lineage??.58))+")";for(const edge of links.slice(-180)){let a=byId.get(edge.a),b=byId.get(edge.b);if(a&&b){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}}for(const a of agents){let s=(3+a.energy*2)*a.trait.size*(.72+(visual.organicScale??1)*.28)*(a.fallScale??1);ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(a.vy,a.vx));const form=a.form||{elongation:1,asym:.12,lobes:6,hue:0};ctx.scale(form.elongation||1,2-(form.elongation||1));let hue=(a.diet==="predator"?18+a.trait.speed*20:145+a.trait.social*75)+(visual.chroma??.78)*38+(form.hue||0);let sat=56+(visual.chroma??.78)*38;let col=a.id===selected?"#fff":"hsl("+hue+","+sat+"%,"+(45+a.energy*17)+"%)";ctx.strokeStyle=a.diet==="predator"?"rgba(241,162,142,"+(.08+(visual.trail??.35)*.36)+")":"rgba(166,232,199,"+(.08+(visual.trail??.35)*.32)+")";ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(-s*.8,0);ctx.quadraticCurveTo(-s*2,-s*.9,-s*3.1,-s*(.4+Math.sin(tick*.025+a.id)*.2));ctx.stroke();ctx.fillStyle=col;ctx.shadowColor=col;ctx.shadowBlur=0;const species=form.species??(a.id%6),vein=form.veinSignal||0,phase=a.age*.012+a.id*.73;ctx.beginPath();
if(species===0){ctx.arc(0,0,s*.72,0,Math.PI*2)}
else if(species===1){for(let k=0;k<8;k++){let ang=k*Math.PI/4,rr=s*(.72+.12*Math.cos(k*Math.PI/2+phase));let x=Math.cos(ang)*rr,y=Math.sin(ang)*rr;if(!k)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.closePath()}
else if(species===2){for(let k=0;k<36;k++){let ang=k*Math.PI/18,rr=s*(.72+.16*Math.sin(ang*3+phase)+.1*Math.sin(ang*5-phase*.7));let x=Math.cos(ang)*rr,y=Math.sin(ang)*rr;if(!k)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.closePath()}
else if(species===3){ctx.arc(0,0,s*(.7+.06*Math.sin(phase)),0,Math.PI*2)}
else if(species===4){for(let k=0;k<12;k++){let ang=k*Math.PI/6,rr=s*(.66+.1*Math.sin(k*2.4+phase));let x=Math.cos(ang)*rr,y=Math.sin(ang)*rr;if(!k)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.closePath()}
else{ctx.ellipse(0,0,s*.78,s*(.58+.1*Math.sin(phase)),Math.sin(phase*.3),0,Math.PI*2)}
ctx.fill();ctx.shadowBlur=0;ctx.fillStyle="rgba(255,255,255,.48)";ctx.beginPath();ctx.ellipse(-s*.1,-s*.12,s*(.28+vein*.08),s*(.16+vein*.05),-.3+vein*.18,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.11;ctx.fillStyle="hsla("+((hue+42)%360)+","+sat+"%,76%,.34)";ctx.beginPath();ctx.ellipse(-s*.16,s*.08,s*(.9+.22*Math.sin(a.age*.013+a.id)+vein*.24),s*(.52+.18*Math.cos(a.age*.017+a.id*1.7)+vein*.12),Math.sin(a.id*.37)+vein*.22,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.075;ctx.fillStyle="hsla("+((hue+155)%360)+","+sat+"%,70%,.3)";ctx.beginPath();ctx.ellipse(s*.22,-s*.12,s*(.68+.2*Math.sin(a.age*.009+a.id*2)+vein*.18),s*(.38+.16*Math.cos(a.age*.014+a.id)+vein*.1),Math.cos(a.id*.29)-vein*.2,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.16;ctx.strokeStyle="hsla("+hue+","+sat+"%,82%,.3)";ctx.lineWidth=.45;ctx.beginPath();ctx.moveTo(-s*.75,s*.12);ctx.bezierCurveTo(-s*.2,-s*.62,s*.45,s*.55,s*1.05,-s*.08);ctx.stroke();ctx.restore();if(a.id===selected){ctx.strokeStyle="#f4ead6";ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(a.x,a.y,s+8,s+5,0,0,Math.PI*2);ctx.stroke()}}
window.MeatwareModular?.render({ctx,agents,tick,selected});window.MeatwarePlatonic?.render({ctx,tick});ctx.restore();$("count").textContent=agents.length;$("resources").textContent=food.length;$("grazerCount").textContent=agents.filter(a=>a.diet==="grazer").length;$("meanEnergy").textContent=agents.length?(agents.reduce((sum,a)=>sum+a.energy,0)/agents.length).toFixed(2):"0.00";$("generation").textContent=tick;$("relations").textContent=links.length;$("runstate").textContent=running?"RUNNING":"PAUSED";$("predators").textContent=window.MeatwarePlatonic?.inspect?.().length||0;const modular=window.MeatwareModular?.inspect?.()||{};const ms=$("modularStats");if(ms)ms.textContent=(modular.groups||0)+" super · "+(modular.conjoined||0)+" joined · "+(modular.fields||0)+" fields";if(selected){let a=agents.find(x=>x.id===selected);$("inspect").textContent=a?"#"+a.id+" · "+(a.form?.name||"Unclassified")+" · "+(window.MeatwareModular?.taxonomy?.[a.form?.family]?.name||"Unknown family")+" · "+a.diet+" · age "+a.age+" · energy "+a.energy.toFixed(2)+" · size "+a.trait.size.toFixed(2)+" · speed "+a.trait.speed.toFixed(2):"Selected entity no longer exists"}else $("inspect").textContent="Tap an entity to inspect its state."}
function frame(t){if(running&&t-last>32){let steps=Number($("speed").value);for(let i=0;i<steps;i++)update();render();last=t;window.MeatwareStateTimelineInstance?.markDirty()}raf=requestAnimationFrame(frame)}
$("toggle").onclick=()=>{running=!running;$("toggle").textContent=running?"Pause":"Resume";render();if(!running)window.MeatwareStateTimelineInstance?.save()};
$("step").onclick=()=>{running=false;$("toggle").textContent="Resume";update();render();window.MeatwareStateTimelineInstance?.markDirty();window.MeatwareStateTimelineInstance?.save()};
$("reset").onclick=()=>{window.MeatwareStateTimelineInstance?.allowOverwrite();reset();running=true;$("toggle").textContent="Pause";window.MeatwareStateTimelineInstance?.markDirty();window.MeatwareStateTimelineInstance?.save()};$("seed").onchange=()=>{};$("population").onchange=reset;
$("speed").oninput=()=> $("speedOut").textContent=$("speed").value;
$("radius").oninput=()=> $("radiusOut").textContent=$("radius").value;
$("repro").oninput=()=> $("reproOut").textContent=Number($("repro").value).toFixed(2);
for(const id of ["food","mutation"])$(id).oninput=()=>$(id+"Out").textContent=Number($(id).value).toFixed(2);
$("boundary").onclick=()=>{worldWrap=!worldWrap;window.MeatwareBoundary={get wrap(){return worldWrap}};$("boundary").textContent=worldWrap?"World wrap: ON":"World borders: ON";note(worldWrap?"World wraps at edges":"World has solid borders");render()};
$("spawn").onclick=()=>{if(agents.length<20800){let a=makeAgent(rand()*W,rand()*H);agents.push(a);note("Manually created entity #"+a.id);render()}};
$("save").onclick=()=>{localStorage.setItem("meatware-world",JSON.stringify({seed,tick,agents,food,links}));note("World saved locally")};
$("load").onclick=()=>{try{let state=JSON.parse(localStorage.getItem("meatware-world"));if(!state)throw Error();importState(state);note("Saved world restored · deterministic state resumed")}catch(e){note("No valid local save found · "+e.message)}};
function exportState(){return JSON.stringify({version:6,worldSize:10,seed,rngState,tick,agents,food,links,nextId,births,predations,worldWrap,modular:window.MeatwareModular?.snapshot?.(),platonic:window.MeatwarePlatonic?.snapshot?.(),parameters:{population:$("population").value,radius:$("radius").value,repro:$("repro").value,speed:$("speed").value,food:$("food").value,mutation:$("mutation").value}})}
function importState(s){if(!s||![2,3,4,5,6].includes(s.version)||!Array.isArray(s.agents)||!Array.isArray(s.food)||!Number.isInteger(s.tick)||s.tick<0)throw Error("Invalid world file");const ids=new Set();for(const a of s.agents){if(!a||!Number.isInteger(a.id)||ids.has(a.id)||![a.x,a.y,a.vx,a.vy,a.energy,a.age,a.trait?.speed,a.trait?.social,a.trait?.avoid,a.trait?.size].every(Number.isFinite)||!(["grazer","predator"].includes(a.diet)))throw Error("Invalid entity record");ids.add(a.id)}for(const f of s.food){if(!f||![f.x,f.y,f.value].every(Number.isFinite))throw Error("Invalid resource record")}seed=Number(s.seed)||42;if(s.worldSize!==10){const scale=Math.sqrt(10);for(const a of s.agents){a.x*=scale;a.y*=scale}for(const f of s.food){f.x*=scale;f.y*=scale}}worldWrap=s.worldWrap!==false;window.MeatwareBoundary={get wrap(){return worldWrap}};$("boundary").textContent=worldWrap?"World wrap: ON":"World borders: ON";rngState=Number.isInteger(s.rngState)?s.rngState>>>0:(seed>>>0);tick=s.tick;agents=s.agents;food=s.food;links=Array.isArray(s.links)?s.links.filter(e=>e&&Number.isInteger(e.a)&&Number.isInteger(e.b)):[];nextId=Math.max(Number(s.nextId)||1,...agents.map(a=>a.id+1));births=Number(s.births)||0;predations=Number(s.predations)||0;if(s.version>=4&&s.modular)window.MeatwareModular?.restore?.(s.modular);else window.MeatwareModular?.init(seed);window.MeatwarePlatonic?.init(W,H,seed);if(s.platonic)window.MeatwarePlatonic?.restore?.(s.platonic);const p=s.parameters||{};for(const id of ["population","radius","repro","speed","food","mutation"])if(p[id]!==undefined)$(id).value=p[id];$("seed").value=seed;selected=null;running=false;$("toggle").textContent="Resume";render()}
$("save").onclick=()=>{localStorage.setItem("meatware-world",exportState());note("Checkpoint saved")};
$("export").onclick=()=>{let a=document.createElement("a"),u=URL.createObjectURL(new Blob([exportState()],{type:"application/json"}));a.href=u;a.download="meatware-discrete-world.json";a.click();URL.revokeObjectURL(u)};
$("import").onclick=()=>$("file").click();$("file").onchange=async e=>{try{window.MeatwareStateTimelineInstance?.allowOverwrite();importState(JSON.parse(await e.target.files[0].text()));window.MeatwareStateTimelineInstance?.markDirty();window.MeatwareStateTimelineInstance?.save();note("Imported world checkpoint")}catch(err){note("Import rejected: "+err.message)}};
canvas.addEventListener("pointerdown",e=>{let r=canvas.getBoundingClientRect(),scale=Math.max(canvas.width/W,canvas.height/H),ox=(canvas.width-W*scale)/2,oy=(canvas.height-H*scale)/2,px=(e.clientX-r.left)*canvas.width/r.width,py=(e.clientY-r.top)*canvas.height/r.height,sx=(px-ox)/scale,sy=(py-oy)/scale,iso=Math.min(.92*W/(.70710678*(W+H)),.9*H/(.35355339*(W+H))),ix=(sx-W/2)/iso,iy=(sy-H/2)/iso,ux=ix/(2*.70710678)+iy/(2*.35355339),uy=-ix/(2*.70710678)+iy/(2*.35355339),camera=window.MeatwareCamera?.state||{},z=camera.zoom||1,dx=ux/z,dy=uy/z,x=W/2+dx+(camera.x||0),y=H/2+dy+(camera.y||0),best=20,hit=null;for(const a of agents){let ax=a.x-x,ay=a.y-y,d=ax*ax+ay*ay;if(d<best*best){best=Math.sqrt(d);hit=a.id}}selected=hit;render()});
$("fullscreen").onclick=()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.()};
document.addEventListener("keydown",e=>{if(e.code==="Space"&&e.target.tagName!=="INPUT"){e.preventDefault();$("toggle").click()}if(e.key.toLowerCase()==="n")$("step").click()});
window.addEventListener("resize",resize);reset();resize();window.MeatwareDiscrete={reset,step:()=>{update();render();window.MeatwareStateTimelineInstance?.markDirty()},advance:update,paint:render,render,snapshot:()=>exportState(),load:importState,modularStats:()=>window.MeatwareModular?.inspect?.()};window.addEventListener("meatware:visual-change",()=>{myceliumLayer=null;render()});if(window.MeatwareStateTimeline){window.MeatwareStateTimelineInstance=window.MeatwareStateTimeline.attach({profile:"discrete",engine:window.MeatwareDiscrete,isRunning:()=>running,onStatus:s=>{if(s.type==="error")note("Autosave error · "+s.error.message);else if(s.type==="restored")note("Autosaved checkpoint restored · "+s.slot)}});window.MeatwareStateTimelineInstance.restore()}requestAnimationFrame(frame);
})();