(()=>{"use strict";
const $=id=>document.getElementById(id),canvas=$("world"),ctx=canvas.getContext("2d"),logEl=$("events");
let seed=Number($("seed").value)||42,rng,agents=[],food=[],links=[],tick=0,running=true,selected=null,last=0,raf=0,nextId=1;
const rand=()=>rng()/4294967296;
const randSeed=s=>()=>{let t=s+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return(t^t>>>14)>>>0};
const W=900,H=540,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function note(s){let d=document.createElement("div");d.textContent="T"+tick+" · "+s;logEl.prepend(d);while(logEl.children.length>40)logEl.lastChild.remove()}
function makeAgent(x,y,parent){return{id:nextId++,x,y,vx:(rand()-.5)*2,vy:(rand()-.5)*2,energy:.55+rand()*.4,age:0,trait:{speed:.7+rand()*.9,social:.25+rand()*.75,avoid:.7+rand()*.8,size:.7+rand()*.8},diet:rand()<.17?"predator":"grazer",parent:parent||null}}
function reset(){seed=Number($("seed").value)||42;rng=randSeed(seed);agents=[];food=[];links=[];tick=0;nextId=1;selected=null;for(let i=0;i<Number($("population").value);i++)agents.push(makeAgent(rand()*W,rand()*H));for(let i=0;i<Number($("food").value||90);i++)food.push({x:rand()*W,y:rand()*H,value:.6+rand()*.8});note("World seeded "+seed+" · "+agents.length+" entities");render()}
function wrap(v,m){return(v%m+m)%m}
function update(){const radius=Number($("radius").value),repro=Number($("repro").value),mutation=Number($("mutation").value||.12),next=[],dead=new Set();for(let i=0;i<agents.length;i++){let a=agents[i];if(dead.has(a.id))continue;let cx=0,cy=0,avx=0,avy=0,repX=0,repY=0,n=0,nearest=null,nd=Infinity,prey=null,pd=Infinity;
for(let j=0;j<agents.length;j++){if(i===j)continue;let b=agents[j];if(dead.has(b.id))continue;let dx=b.x-a.x,dy=b.y-a.y;dx-=Math.round(dx/W)*W;dy-=Math.round(dy/H)*H;let d2=dx*dx+dy*dy;if(d2<radius*radius){let d=Math.sqrt(d2)+.001;cx+=b.x;cy+=b.y;avx+=b.vx;avy+=b.vy;n++;if(d<radius*.42){repX-=dx/d;repY-=dy/d}}if(a.diet==="predator"&&b.diet==="grazer"&&d2<pd&&b.age>20){pd=d2;prey={b,dx,dy}}}
for(const f of food){let dx=f.x-a.x,dy=f.y-a.y;dx-=Math.round(dx/W)*W;dy-=Math.round(dy/H)*H;let d=dx*dx+dy*dy;if(d<nd){nd=d;nearest={f,dx,dy}}}
let fx=0,fy=0;if(n){cx/=n;cy/=n;let dx=cx-a.x,dy=cy-a.y;dx-=Math.round(dx/W)*W;dy-=Math.round(dy/H)*H;fx+=dx*.0012*a.trait.social;fy+=dy*.0012*a.trait.social;fx+=(avx/n-a.vx)*.035;fy+=(avy/n-a.vy)*.035;fx+=repX*.035*a.trait.avoid;fy+=repY*.035*a.trait.avoid}
if(a.diet==="predator"&&prey){let d=Math.sqrt(pd)+.01;fx+=prey.dx/d*.045;fy+=prey.dy/d*.045;if(pd<100&&rand()<.075&&!dead.has(prey.b.id)){dead.add(prey.b.id);a.energy=Math.min(1.8,a.energy+.34);note("Predation · #"+a.id+" consumed #"+prey.b.id)}}else if(nearest&&nd<19000){let d=Math.sqrt(nd)+.01;fx+=nearest.dx/d*.018;fy+=nearest.dy/d*.018;if(nd<110){a.energy=Math.min(1.5,a.energy+.012);nearest.f.value-=.025}}
a.vx=(a.vx+fx)*.985;a.vy=(a.vy+fy)*.985;let sp=Math.hypot(a.vx,a.vy),max=a.trait.speed*1.8;if(sp>max){a.vx=a.vx/sp*max;a.vy=a.vy/sp*max}a.x=wrap(a.x+a.vx,W);a.y=wrap(a.y+a.vy,H);a.energy-=a.diet==="predator"?.00125+sp*.0001:.0009+sp*.00008;a.age++;
if(a.energy>repro&&a.age>220&&agents.length+next.length<260&&rand()<(a.diet==="predator"?.0018:.003)){a.energy*=.53;let child=makeAgent(wrap(a.x+(rand()-.5)*24,W),wrap(a.y+(rand()-.5)*24,H),a.id);child.trait.speed=clamp(a.trait.speed+(rand()-.5)*mutation,.4,1.8);child.trait.social=clamp(a.trait.social+(rand()-.5)*mutation,0,1);child.trait.size=clamp(a.trait.size+(rand()-.5)*mutation,.4,1.8);child.diet=a.diet;next.push(child);links.push({a:a.id,b:child.id,type:"parent"})}
if(a.energy>.02)next.push(a)}
agents=next.filter(a=>!dead.has(a.id));food=food.filter(f=>f.value>0);const season=.5+.5*Math.sin(tick/1800*Math.PI*2);if(food.length<Number($("food").value||90)*1.35&&rand()<(.12+.42*season))food.push({x:rand()*W,y:rand()*H,value:.8});tick++;if(tick%60===0)note("Population "+agents.length+" · resources "+food.length)}
function resize(){let r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);render()}
function render(){let d=canvas.width/W;ctx.setTransform(d,0,0,d,0,0);ctx.fillStyle="#07121a";ctx.fillRect(0,0,W,H);ctx.strokeStyle="rgba(95,150,160,.09)";ctx.lineWidth=1;for(let x=0;x<W;x+=60){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}for(let y=0;y<H;y+=60){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
for(const f of food){ctx.fillStyle="rgba(246,190,94,"+clamp(f.value,0,1)+")";ctx.beginPath();ctx.arc(f.x,f.y,2+f.value*2,0,Math.PI*2);ctx.fill()}
for(const a of agents){let s=(3+a.energy*2)*a.trait.size;ctx.fillStyle=a.id===selected?"#fff":a.diet==="predator"?"hsl("+(8+a.trait.speed*18)+",78%,"+(45+a.energy*16)+"%)":"hsl("+(145+a.trait.social*65)+",70%,"+(42+a.energy*18)+"%)";ctx.beginPath();ctx.arc(a.x,a.y,s,0,Math.PI*2);ctx.fill();if(a.id===selected){ctx.strokeStyle="#fff";ctx.beginPath();ctx.arc(a.x,a.y,s+5,0,Math.PI*2);ctx.stroke()}}
$("count").textContent=agents.length;$("resources").textContent=food.length;$("generation").textContent=tick;$("relations").textContent=links.length;$("runstate").textContent=running?"RUNNING":"PAUSED";$("predators").textContent=agents.filter(a=>a.diet==="predator").length;if(selected){let a=agents.find(x=>x.id===selected);$("inspect").textContent=a?"#"+a.id+" · "+a.diet+" · age "+a.age+" · energy "+a.energy.toFixed(2)+" · size "+a.trait.size.toFixed(2)+" · speed "+a.trait.speed.toFixed(2)+" · social "+a.trait.social.toFixed(2):"Selected entity no longer exists"}else $("inspect").textContent="Tap an entity to inspect its state."}
function frame(t){if(running&&t-last>24){let steps=Number($("speed").value);for(let i=0;i<steps;i++)update();render();last=t}raf=requestAnimationFrame(frame)}
$("toggle").onclick=()=>{running=!running;$("toggle").textContent=running?"Pause":"Resume";render()};
$("step").onclick=()=>{running=false;$("toggle").textContent="Resume";update();render()};
$("reset").onclick=reset;$("seed").onchange=()=>{};$("population").onchange=reset;
$("speed").oninput=()=> $("speedOut").textContent=$("speed").value;
$("radius").oninput=()=> $("radiusOut").textContent=$("radius").value;
$("repro").oninput=()=> $("reproOut").textContent=Number($("repro").value).toFixed(2);
for(const id of ["food","mutation"])$(id).oninput=()=>$(id+"Out").textContent=Number($(id).value).toFixed(2);
$("spawn").onclick=()=>{if(agents.length<260){let a=makeAgent(rand()*W,rand()*H);agents.push(a);note("Manually created entity #"+a.id);render()}};
$("save").onclick=()=>{localStorage.setItem("meatware-world",JSON.stringify({seed,tick,agents,food,links}));note("World saved locally")};
$("load").onclick=()=>{try{let s=JSON.parse(localStorage.getItem("meatware-world"));if(!s)throw Error();seed=s.seed;tick=s.tick;agents=s.agents;food=s.food;links=s.links;selected=null;note("Saved world restored");render()}catch(e){note("No valid local save found")}};
function exportState(){return JSON.stringify({version:2,seed,tick,agents,food,links,nextId})}
function importState(s){if(!s||!Array.isArray(s.agents)||!Array.isArray(s.food))throw Error("Invalid world file");seed=s.seed||42;tick=s.tick||0;agents=s.agents;food=s.food;links=s.links||[];nextId=Math.max(s.nextId||1,...agents.map(a=>a.id+1));selected=null;render()}
$("save").onclick=()=>{localStorage.setItem("meatware-world",exportState());note("Checkpoint saved")};
$("export").onclick=()=>{let a=document.createElement("a"),u=URL.createObjectURL(new Blob([exportState()],{type:"application/json"}));a.href=u;a.download="meatware-discrete-world.json";a.click();URL.revokeObjectURL(u)};
$("import").onclick=()=>$("file").click();$("file").onchange=async e=>{try{importState(JSON.parse(await e.target.files[0].text()));note("Imported world checkpoint")}catch(err){note("Import rejected: "+err.message)}};
canvas.addEventListener("pointerdown",e=>{let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H,best=20,hit=null;for(const a of agents){let dx=a.x-x,dy=a.y-y,d=dx*dx+dy*dy;if(d<best*best){best=Math.sqrt(d);hit=a.id}}selected=hit;render()});
$("fullscreen").onclick=()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.()};
document.addEventListener("keydown",e=>{if(e.code==="Space"&&e.target.tagName!=="INPUT"){e.preventDefault();$("toggle").click()}if(e.key.toLowerCase()==="n")$("step").click()});
window.addEventListener("resize",resize);reset();resize();requestAnimationFrame(frame);
})();