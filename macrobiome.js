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
function spawnPoint(){const h=hosts[Math.floor(Math.random()*hosts.length)]||hosts[0];if(!h)return{x:W/2,y:H/2};const a=Math.random()*TAU,r=Math.sqrt(Math.random())*.78;return{x:h.x+Math.cos(a)*h.rx*r,y:h.y+Math.sin(a)*h.ry*r,host:h.name}}
function path(ctx,pts){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath()}
function ellipse(ctx,x,y,rx,ry,rot=0){ctx.beginPath();ctx.ellipse(x,y,rx,ry,rot,0,TAU)}
function renderBase({ctx,tick}){
 if(!hosts.length)init(W,H);
 ctx.save();ctx.globalCompositeOperation="source-over";ctx.fillStyle="#030609";ctx.fillRect(0,0,W,H);
 // Sparse distant stars, deliberately subdued.
 for(let i=0;i<105;i++){const x=(i*7919%10007)/10007*W,y=(i*3571%7919)/7919*H;ctx.fillStyle=i%7===0?"rgba(190,205,194,.24)":"rgba(150,165,180,.12)";ctx.fillRect(x,y,.8+(i%3)*.35,.8+(i%3)*.35)}
 for(const h of hosts){
  const breathe=1+.006*Math.sin(tick*.012+h.phase),swim=Math.sin(tick*.006+h.phase)*.018;
  ctx.save();ctx.translate(h.x,h.y);ctx.rotate(h.angle+swim);ctx.scale(breathe,1/breathe);
  // Four broad, jointed flippers. Their silhouette makes the animal legible at a glance.
  for(const side of [-1,1])for(const fore of [-1,1]){
   const fx=fore*h.rx*.48,fy=side*h.ry*.55,fl=h.rx*(fore>0?.53:.43),fw=h.ry*.19;
   ctx.save();ctx.translate(fx,fy);ctx.rotate(side*fore*.28);
   ctx.beginPath();ctx.moveTo(-fl*.12,-fw*.45);ctx.quadraticCurveTo(fl*.42,-fw*1.15,fl,side*fw*.1);ctx.quadraticCurveTo(fl*.7,side*fw*.95,-fl*.18,fw*.55);ctx.closePath();
   ctx.fillStyle="#293832";ctx.strokeStyle="#758477";ctx.lineWidth=Math.max(2,h.rx*.012);ctx.fill();ctx.stroke();
   for(let k=0;k<3;k++){ctx.beginPath();ctx.moveTo(fl*.35+k*fl*.13,side*fw*.1);ctx.lineTo(fl*.78+k*fl*.07,side*fw*.22);ctx.strokeStyle="rgba(180,188,160,.22)";ctx.lineWidth=1.2;ctx.stroke()}
   ctx.restore();
  }
  // Tail, rearward and understated.
  ctx.beginPath();ctx.moveTo(-h.rx*.72,0);ctx.lineTo(-h.rx*1.02,-h.ry*.12);ctx.lineTo(-h.rx*.94,h.ry*.13);ctx.closePath();ctx.fillStyle="#3d4b43";ctx.fill();
  // Neck and blunt head, with no cartoon facial features.
  ctx.beginPath();ctx.moveTo(h.rx*.55,-h.ry*.22);ctx.quadraticCurveTo(h.rx*.95,-h.ry*.28,h.rx*1.12,-h.ry*.12);ctx.quadraticCurveTo(h.rx*1.27,0,h.rx*1.12,h.ry*.15);ctx.quadraticCurveTo(h.rx*.88,h.ry*.27,h.rx*.53,h.ry*.2);ctx.closePath();ctx.fillStyle="#52665a";ctx.strokeStyle="#879487";ctx.lineWidth=Math.max(2,h.rx*.012);ctx.fill();ctx.stroke();
  // Shell shadow and low-profile carapace.
  ellipse(ctx,0,h.ry*.025,h.rx*.83,h.ry*.78);ctx.fillStyle="rgba(0,0,0,.6)";ctx.fill();
  ellipse(ctx,0,0,h.rx*.8,h.ry*.74);const shell=ctx.createLinearGradient(-h.rx*.5,-h.ry*.7,h.rx*.5,h.ry*.7);shell.addColorStop(0,"#a1a58d");shell.addColorStop(.35,h.plate);shell.addColorStop(1,h.shell);ctx.fillStyle=shell;ctx.strokeStyle="#b0b39c";ctx.lineWidth=Math.max(2,h.rx*.014);ctx.fill();ctx.stroke();
  // Natural scute plates: restrained polygon seams, no neon circuitry.
  for(let row=-2;row<=2;row++)for(let col=-2;col<=2;col++){
   const x=col*h.rx*.265+(Math.abs(row)%2)*h.rx*.13,y=row*h.ry*.235;
   if((x/(h.rx*.79))**2+(y/(h.ry*.73))**2>.91)continue;
   const rr=Math.min(h.rx*.145,h.ry*.14);
   ctx.beginPath();for(let k=0;k<6;k++){const a=k*TAU/6+.18;const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;if(!k)ctx.moveTo(px,py);else ctx.lineTo(px,py)}ctx.closePath();
   ctx.fillStyle="rgba(28,40,34,.13)";ctx.fill();ctx.strokeStyle="rgba(25,36,30,.48)";ctx.lineWidth=Math.max(1,h.rx*.006);ctx.stroke();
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
 for(const h of hosts){
  const ox=h.x,oy=h.y;h.x+=h.vx;h.y+=h.vy;
  if(h.x<h.rx*1.1||h.x>W-h.rx*1.1)h.vx*=-1;
  if(h.y<h.ry*1.1||h.y>H-h.ry*1.1)h.vy*=-1;
  h.x=clamp(h.x,h.rx*1.1,W-h.rx*1.1);h.y=clamp(h.y,h.ry*1.1,H-h.ry*1.1);
  const dx=h.x-ox,dy=h.y-oy;
  for(const a of agents)if(a.host===h.name){a.x+=dx;a.y+=dy}
  for(const f of food)if(f.host===h.name){f.x+=dx;f.y+=dy}
 }
 for(const a of agents){
  const hit=hostAt(a.x,a.y),host=hit.host,was=a.host;
  if(host&&hit.d<.72){
   a.host=host.name;a.fall=0;
   // Keep inhabitants on the carapace, including very large organisms.
   const dx=(a.x-host.x)/host.rx,dy=(a.y-host.y)/host.ry,d=Math.hypot(dx,dy)||.001;
   if(d>.76){a.x=host.x+dx/d*host.rx*.74;a.y=host.y+dy/d*host.ry*.74}
   if(a.diet==="grazer")a.energy=clamp(a.energy+.00045,0,1.8);
  }else{
   if(was)delete a.host;
   a.fall=(a.fall||0)+1;
   a.vy=(a.vy||0)+.018+Math.min(.08,a.fall*.0007);
   a.vx=(a.vx||0)*.997;
   a.energy-=.0025;
  }
 }
 // Food only persists on a shell. Resources drifting into open space are lost.
 for(let i=food.length-1;i>=0;i--){const f=food[i],hit=hostAt(f.x,f.y);if(hit.host&&hit.d<.72){f.host=hit.host.name}else food.splice(i,1)}
}
function renderDetail({ctx,agents,tick}){
 ctx.save();ctx.globalCompositeOperation="screen";
 for(const a of agents){const f=a.form||{},s=(3+a.energy*2)*a.trait.size,phase=tick*.018+a.id*1.37,h=(f.hue||0)+tick*.11,family=f.family||0,limbs=f.limbs||5,sym=f.symmetry||5;
  ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(a.vy,a.vx));ctx.lineCap="round";
  for(let k=0;k<Math.min(12,limbs);k++){const ang=k*TAU/limbs+phase*.08,len=s*(.7+.32*Math.sin(phase+k*2.1));ctx.beginPath();ctx.moveTo(Math.cos(ang)*s*.25,Math.sin(ang)*s*.25);ctx.quadraticCurveTo(Math.cos(ang+.2)*len*.65,Math.sin(ang-.2)*len*.65,Math.cos(ang)*len,Math.sin(ang)*len);ctx.strokeStyle="hsla("+((h+family*23+k*11)%360)+",72%,69%,.46)";ctx.lineWidth=.55+(k%3)*.4;ctx.stroke()}
  for(let k=0;k<sym;k++){const ang=k*TAU/sym+phase*.03;ctx.beginPath();ctx.ellipse(0,0,s*(.52+(k%2)*.08),s*(.28+(k%3)*.06),ang,0,TAU);ctx.strokeStyle="hsla("+((h+95+k*9)%360)+",65%,68%,.2)";ctx.lineWidth=.7;ctx.stroke()}
  for(let k=0;k<3;k++){const x=Math.cos(phase*.2+k*2.1)*s*.3,y=Math.sin(phase*.2+k*2.1)*s*.24;ctx.beginPath();ctx.arc(x,y,s*(.07+k*.018),0,TAU);ctx.fillStyle="hsla("+((h+160+k*35)%360)+",65%,76%,.5)";ctx.fill()}
  if(f.hybrid){ctx.beginPath();ctx.arc(0,0,s*(.9+.08*Math.sin(phase)),0,TAU);ctx.strokeStyle="hsla("+((h+185)%360)+",70%,74%,.7)";ctx.lineWidth=1.5;ctx.stroke()}
  ctx.restore();
 }
 ctx.restore();
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation="source-over";ctx.fillStyle="rgba(0,0,0,.72)";ctx.fillRect(10,(window.innerHeight||540)-30,250,20);ctx.font="10px ui-monospace,monospace";ctx.fillStyle="#d6dfd6";ctx.fillText("LIVING WORLDS · "+hosts.length+" turtle habitats · "+agents.filter(a=>a.host).length+" supported",17,(window.innerHeight||540)-16);ctx.restore();
}
function inspect(){return hosts.map(h=>({name:h.name,health:h.health,occupants:0}))}
window.MeatwareMacro={init,spawnPoint,renderBase,renderDetail,ecology,inspect};
})();