(()=>{"use strict";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
let W=1,H=1,hosts=[],lastTick=0;
const specs=[
 ["PELAGIA",.22,.28,.205,.245,"#66786b","#9aa58c",-.12],
 ["THALASSA",.72,.24,.19,.225,"#777b68","#b0a98e",.18],
 ["VITREA",.43,.72,.235,.205,"#68796f","#a2a68e",-.28],
 ["UMBRA",.84,.73,.125,.15,"#5e6d68","#8d9b8c",.42]
];
function init(w,h,seed=42){
 W=w;H=h;lastTick=0;
 hosts=specs.map((s,i)=>({name:s[0],x:s[1]*W,y:s[2]*H,rx:s[3]*W,ry:s[4]*H,shell:s[5],plate:s[6],angle:s[7],phase:(seed+i*71)*.17,vx:Math.sin(seed+i*13)*.035,vy:Math.cos(seed+i*19)*.025,health:1,kind:i}));const nested=hosts[3],carrier=hosts[2];nested.parent=carrier.name;nested.rx=W*.073;nested.ry=H*.082;nested.offsetX=carrier.rx*.30;nested.offsetY=-carrier.ry*.12;nested.x=carrier.x+nested.offsetX;nested.y=carrier.y+nested.offsetY;nested.vx=0;nested.vy=0;
}
function inside(h,x,y,pad=1){const dx=(x-h.x)/h.rx,dy=(y-h.y)/h.ry;return dx*dx+dy*dy<=pad*pad}
function hostAt(x,y){let best=null,dBest=Infinity;for(const h of hosts){const dx=(x-h.x)/h.rx,dy=(y-h.y)/h.ry,d=dx*dx+dy*dy;if(d<dBest){dBest=d;best=h}}return{host:best,d:dBest}}
function spawnPoint(random=Math.random){const h=hosts[Math.floor(random()*hosts.length)]||hosts[0];if(!h)return{x:W/2,y:H/2};const a=random()*TAU,r=Math.sqrt(random())*.72;return{x:h.x+Math.cos(a)*h.rx*r,y:h.y+Math.sin(a)*h.ry*r,host:h.name}}
function path(ctx,pts){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath()}
function ellipse(ctx,x,y,rx,ry,rot=0){ctx.beginPath();ctx.ellipse(x,y,rx,ry,rot,0,TAU)}
function renderBase({ctx,tick}){
 if(!hosts.length)init(W,H);
 ctx.save();ctx.globalCompositeOperation="source-over";ctx.fillStyle="#030609";ctx.fillRect(0,0,W,H);
 // Sparse distant stars, deliberately subdued.
 for(let i=0;i<105;i++){const x=(i*7919%10007)/10007*W,y=(i*3571%7919)/7919*H;ctx.fillStyle=i%7===0?"rgba(190,205,194,.24)":"rgba(150,165,180,.12)";ctx.fillRect(x,y,.8+(i%3)*.35,.8+(i%3)*.35)}
 for(const h of hosts){
  const breathe=1+.006*Math.sin(tick*.012+h.phase),swim=Math.sin(tick*.006+h.phase)*.018;
  ctx.save();ctx.translate(h.x,h.y);ctx.rotate(h.angle+swim+Math.sin(tick*.009+h.phase)*.035);ctx.scale(breathe,1/breathe);
  // Four broad, jointed flippers. Their silhouette makes the animal legible at a glance.
  for(const side of [-1,1])for(const fore of [-1,1]){
   const fx=fore*h.rx*.48,fy=side*h.ry*.55,fl=h.rx*(fore>0?.53:.43),fw=h.ry*.19;
   ctx.save();ctx.translate(fx,fy);const stroke=Math.sin(tick*.085+h.phase+side*1.7+fore*.9);ctx.rotate(side*fore*.28+stroke*.22);
   ctx.beginPath();ctx.moveTo(-fl*.12,-fw*.45);ctx.quadraticCurveTo(fl*.42,-fw*1.15,fl,side*fw*.1);ctx.quadraticCurveTo(fl*.7,side*fw*.95,-fl*.18,fw*.55);ctx.closePath();
   const limb=ctx.createLinearGradient(-fl*.2,-fw,fl*.8,fw);limb.addColorStop(0,"#849080");limb.addColorStop(.45,"#526457");limb.addColorStop(1,"#26372f");ctx.fillStyle=limb;ctx.strokeStyle="#9ba894";ctx.lineWidth=Math.max(2,h.rx*.014);ctx.fill();ctx.stroke();
   for(let k=0;k<3;k++){ctx.beginPath();ctx.moveTo(fl*.35+k*fl*.13,side*fw*.1);ctx.lineTo(fl*.78+k*fl*.07,side*fw*.22);ctx.strokeStyle="rgba(180,188,160,.22)";ctx.lineWidth=1.2;ctx.stroke()}
   ctx.restore();
  }
  // Tail, rearward and understated.
  ctx.beginPath();ctx.moveTo(-h.rx*.68,0);ctx.quadraticCurveTo(-h.rx*.88,-h.ry*.1,-h.rx*1.08,-h.ry*.04);ctx.quadraticCurveTo(-h.rx*.96,h.ry*.15,-h.rx*.72,h.ry*.12);ctx.closePath();ctx.fillStyle="#526457";ctx.strokeStyle="#9ba894";ctx.lineWidth=Math.max(1.5,h.rx*.01);ctx.fill();ctx.stroke();
  // Neck and blunt head, with no cartoon facial features.
  ctx.beginPath();ctx.moveTo(h.rx*.48,-h.ry*.2);ctx.bezierCurveTo(h.rx*.66,-h.ry*.31,h.rx*.78,-h.ry*.4,h.rx*.94,-h.ry*.34);ctx.bezierCurveTo(h.rx*1.17,-h.ry*.27,h.rx*1.27,-h.ry*.12,h.rx*1.24,0);ctx.bezierCurveTo(h.rx*1.28,h.ry*.18,h.rx*1.12,h.ry*.32,h.rx*.92,h.ry*.29);ctx.bezierCurveTo(h.rx*.72,h.ry*.27,h.rx*.62,h.ry*.17,h.rx*.48,h.ry*.16);ctx.closePath();const skin=ctx.createLinearGradient(h.rx*.5,-h.ry*.35,h.rx*1.2,h.ry*.3);skin.addColorStop(0,"#a1ad98");skin.addColorStop(.45,"#718475");skin.addColorStop(1,"#3e5146");ctx.fillStyle=skin;ctx.strokeStyle="#b1bba5";ctx.lineWidth=Math.max(2,h.rx*.014);ctx.fill();ctx.stroke();
  // Shell shadow and low-profile carapace.
  ellipse(ctx,0,h.ry*.025,h.rx*.83,h.ry*.78);ctx.fillStyle="rgba(0,0,0,.6)";ctx.fill();
  ellipse(ctx,0,h.ry*.035,h.rx*.86,h.ry*.78);ctx.fillStyle="#18251f";ctx.fill();ellipse(ctx,0,0,h.rx*.82,h.ry*.76);const shell=ctx.createRadialGradient(-h.rx*.24,-h.ry*.42,h.rx*.06,h.rx*.08,h.ry*.12,h.rx*.96);shell.addColorStop(0,"#c0bda1");shell.addColorStop(.22,"#8f9b83");shell.addColorStop(.62,h.plate);shell.addColorStop(1,"#34483d");ctx.fillStyle=shell;ctx.strokeStyle="#c0c3a9";ctx.lineWidth=Math.max(2.5,h.rx*.018);ctx.fill();ctx.stroke();
  // Natural scute plates: restrained polygon seams, no neon circuitry.
  for(let row=-2;row<=2;row++)for(let col=-2;col<=2;col++){
   const x=col*h.rx*.265+(Math.abs(row)%2)*h.rx*.13,y=row*h.ry*.235;
   if((x/(h.rx*.79))**2+(y/(h.ry*.73))**2>.91)continue;
   const rr=Math.min(h.rx*.145,h.ry*.14);
   ctx.beginPath();for(let k=0;k<6;k++){const a=k*TAU/6+.18;const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;if(!k)ctx.moveTo(px,py);else ctx.lineTo(px,py)}ctx.closePath();
   ctx.fillStyle="rgba(22,34,28,.17)";ctx.fill();ctx.strokeStyle="rgba(24,38,31,.62)";ctx.lineWidth=Math.max(1.3,h.rx*.008);ctx.stroke();ctx.beginPath();ctx.moveTo(x-rr*.42,y-rr*.45);ctx.lineTo(x+rr*.36,y+rr*.42);ctx.strokeStyle="rgba(226,224,195,.13)";ctx.lineWidth=Math.max(1,h.rx*.004);ctx.stroke();
  }
  // Subtle weathering and growth rings, mostly visible at close zoom.
  for(let k=0;k<7;k++){ellipse(ctx,0,0,h.rx*(.18+k*.085),h.ry*(.16+k*.079));ctx.strokeStyle="rgba(218,218,190,.045)";ctx.lineWidth=Math.max(1,h.rx*.004);ctx.stroke()}
  // A restrained dorsal ridge suggests living anatomy without turning the shell into a face.
  ctx.beginPath();ctx.moveTo(-h.rx*.52,0);ctx.quadraticCurveTo(0,-h.ry*.17,h.rx*.54,0);ctx.strokeStyle="rgba(220,222,197,.18)";ctx.lineWidth=Math.max(2,h.rx*.018);ctx.stroke();
  ctx.restore();
  // Species label outside shell detail, small and neutral.
  ctx.save();ctx.font="11px ui-monospace,monospace";ctx.textAlign="center";ctx.fillStyle="rgba(211,219,207,.62)";ctx.fillText(h.name,h.x,h.y+h.ry*1.13);ctx.restore();
 }
 ctx.restore();
}
function ecology(agents,tick,food=[]){
 // Turtles swim slowly through the void. Their occupants and surface resources travel with them.
 for(const h of hosts){if(h.parent)continue;
  const ox=h.x,oy=h.y;h.x+=h.vx;h.y+=h.vy;
  if(h.x<h.rx*1.1||h.x>W-h.rx*1.1)h.vx*=-1;
  if(h.y<h.ry*1.1||h.y>H-h.ry*1.1)h.vy*=-1;
  h.x=clamp(h.x,h.rx*1.1,W-h.rx*1.1);h.y=clamp(h.y,h.ry*1.1,H-h.ry*1.1);
  const dx=h.x-ox,dy=h.y-oy;
  for(const a of agents)if(a.host===h.name){a.x+=dx;a.y+=dy}
  for(const f of food)if(f.host===h.name){f.x+=dx;f.y+=dy}
 }
 // Nested carriers inherit their parent transform; no independent drift or teleporting.
 for(const h of hosts)if(h.parent){const p=hosts.find(q=>q.name===h.parent);if(p){const ox=h.x,oy=h.y;h.x=p.x+h.offsetX;h.y=p.y+h.offsetY;const dx=h.x-ox,dy=h.y-oy;for(const a of agents)if(a.host===h.name){a.x+=dx;a.y+=dy}for(const f of food)if(f.host===h.name){f.x+=dx;f.y+=dy}}}
 for(const a of agents){
  const hit=hostAt(a.x,a.y),host=hit.host,was=a.host;
  if(host&&hit.d<.88){
   a.host=host.name;a.fall=0;a.fallScale=1;
   // Keep inhabitants on the carapace, including very large organisms.
   const dx=(a.x-host.x)/host.rx,dy=(a.y-host.y)/host.ry,d=Math.hypot(dx,dy)||.001;
   if(d>.86){a.x=host.x+dx/d*host.rx*.85;a.y=host.y+dy/d*host.ry*.85}a.vy*=.72;
   if(a.diet==="grazer")a.energy=clamp(a.energy+.00045,0,1.8);
  }else{
   if(was)delete a.host;
   a.fall=(a.fall||0)+1;a.fallScale=Math.max(0,(a.fallScale??1)*.982);
   a.vy=(a.vy||0)+.026+Math.min(.12,a.fall*.0012);a.vx=(a.vx||0)*.994;a.energy-=.0035;
  }
 }
 // Food only persists on a shell. Resources drifting into open space are lost.
 for(let i=food.length-1;i>=0;i--){const f=food[i],hit=hostAt(f.x,f.y);if(hit.host&&hit.d<.88){f.host=hit.host.name}else food.splice(i,1)}
 // Local shell-plane contact: soft separation and damped rebound, restricted to shared habitats.
 const cell=52,grid=new Map();for(let i=0;i<agents.length;i++){const a=agents[i];if(!a.host||a.fallScale<.08)continue;const k=Math.floor(a.x/cell)+","+Math.floor(a.y/cell);let q=grid.get(k);if(!q)grid.set(k,q=[]);q.push(i)}
 for(let i=0;i<agents.length;i++){const a=agents[i];if(!a.host||a.fallScale<.08)continue;const gx=Math.floor(a.x/cell),gy=Math.floor(a.y/cell),ra=2.8*(a.trait?.size||1);for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){const q=grid.get((gx+ox)+","+(gy+oy));if(!q)continue;for(const j of q){if(j<=i)continue;const b=agents[j];if(a.host!==b.host)continue;let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.001,rb=2.8*(b.trait?.size||1),min=ra+rb;if(d>=min)continue;const nx=dx/d,ny=dy/d,over=(min-d)*.5;a.x-=nx*over;a.y-=ny*over;b.x+=nx*over;b.y+=ny*over;const rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rel<0){const impulse=-rel*.34;a.vx-=nx*impulse;a.vy-=ny*impulse;b.vx+=nx*impulse;b.vy+=ny*impulse}}}}
}
function renderDetail({ctx,agents,tick}){
 ctx.save();ctx.globalCompositeOperation="screen";
 for(const a of agents){const f=a.form||{},s=(3+a.energy*2)*a.trait.size,phase=tick*.018+a.id*1.37,h=(f.hue||0)+tick*.11,family=f.family||0,limbs=f.limbs||5,sym=f.symmetry||5;
  ctx.save();ctx.translate(a.x,a.y);ctx.globalAlpha=clamp(a.fallScale??1,0,1);ctx.scale(a.fallScale??1,a.fallScale??1);ctx.rotate(Math.atan2(a.vy,a.vx));ctx.lineCap="round";
  for(let k=0;k<Math.min(12,limbs);k++){const ang=k*TAU/limbs+phase*.08,len=s*(.7+.32*Math.sin(phase+k*2.1));ctx.beginPath();ctx.moveTo(Math.cos(ang)*s*.25,Math.sin(ang)*s*.25);ctx.quadraticCurveTo(Math.cos(ang+.2)*len*.65,Math.sin(ang-.2)*len*.65,Math.cos(ang)*len,Math.sin(ang)*len);ctx.strokeStyle="hsla("+((h+family*23+k*11)%360)+",72%,69%,.46)";ctx.lineWidth=.55+(k%3)*.4;ctx.stroke()}
  for(let k=0;k<sym;k++){const ang=k*TAU/sym+phase*.03;ctx.beginPath();ctx.ellipse(0,0,s*(.52+(k%2)*.08),s*(.28+(k%3)*.06),ang,0,TAU);ctx.strokeStyle="hsla("+((h+95+k*9)%360)+",65%,68%,.2)";ctx.lineWidth=.7;ctx.stroke()}
  for(let k=0;k<3;k++){const x=Math.cos(phase*.2+k*2.1)*s*.3,y=Math.sin(phase*.2+k*2.1)*s*.24;ctx.beginPath();ctx.arc(x,y,s*(.07+k*.018),0,TAU);ctx.fillStyle="hsla("+((h+160+k*35)%360)+",65%,76%,.5)";ctx.fill()}
  if(f.hybrid){ctx.beginPath();ctx.arc(0,0,s*(.9+.08*Math.sin(phase)),0,TAU);ctx.strokeStyle="hsla("+((h+185)%360)+",70%,74%,.7)";ctx.lineWidth=1.5;ctx.stroke()}
  ctx.restore();
 }
 ctx.restore();
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation="source-over";ctx.fillStyle="rgba(0,0,0,.72)";ctx.fillRect(10,(window.innerHeight||540)-30,250,20);ctx.font="10px ui-monospace,monospace";ctx.fillStyle="#d6dfd6";ctx.fillText("LIVING WORLDS · "+hosts.length+" turtle habitats · "+agents.filter(a=>a.host).length+" supported",17,(window.innerHeight||540)-16);ctx.restore();
}
function snapshot(){return hosts.map(h=>({...h}))}
function restore(state){if(!Array.isArray(state)||state.length!==hosts.length)return;hosts=state.map(h=>({...h}))}
function inspect(){return hosts.map(h=>({name:h.name,health:h.health,occupants:0}))}
window.MeatwareMacro={init,spawnPoint,renderBase,renderDetail,ecology,inspect,snapshot,restore};
})();