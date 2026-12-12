(()=>{"use strict";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let W=1,H=1,hosts=[];
const TAU=Math.PI*2;
function init(w,h,seed=42){
 W=w;H=h;
 const specs=[
  ["PELAGIA",.25,.32,.235,.285,188,322],
  ["THALASSA",.72,.29,.205,.235,202,18],
  ["VITREA",.52,.76,.275,.205,132,246],
  ["UMBRA",.87,.78,.13,.17,278,92]
 ];
 hosts=specs.map((s,i)=>({name:s[0],x:s[1]*W,y:s[2]*H,rx:s[3]*W,ry:s[4]*H,hue:s[5],accent:s[6],phase:(seed+i*71)*.17,rate:.00012+i*.000035,kind:i,health:.8+i*.04,drift:i*.9}));
}
function shape(ctx,h,tick,scale=1,phase=0){
 ctx.beginPath();
 for(let i=0;i<=128;i++){
  const a=i/128*TAU,breath=1+.022*Math.sin(tick*h.rate*1.8+h.phase),
  n=1+.105*Math.sin(a*3+h.phase+phase)+.055*Math.sin(a*7-h.phase*.7+phase*.4)+.035*Math.cos(a*11+tick*.0005+h.kind),
  x=h.x+Math.cos(a)*h.rx*n*breath*scale,y=h.y+Math.sin(a)*h.ry*n*breath*scale;
  if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);
 }
 ctx.closePath();
}
function line(ctx,x1,y1,c1x,c1y,c2x,c2y,x2,y2,color,width){
 ctx.beginPath();ctx.moveTo(x1,y1);ctx.bezierCurveTo(c1x,c1y,c2x,c2y,x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function renderBase({ctx,tick}){
 if(!hosts.length)init(W,H);
 // A genuinely dark void makes the luminous tissue read as light, not fog.
 ctx.save();ctx.globalCompositeOperation="source-over";ctx.fillStyle="#020308";ctx.fillRect(0,0,W,H);
 for(let i=0;i<155;i++){const x=(i*7919%10007)/10007*W,y=(i*3571%7919)/7919*H,r=.35+(i%4)*.22;ctx.fillStyle=i%5===0?"rgba(113,231,255,.35)":"rgba(160,174,210,.18)";ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()}
 for(const h of hosts){
  const pulse=.5+.5*Math.sin(tick*h.rate+h.phase),breath=1+.022*Math.sin(tick*h.rate*1.8+h.phase),dx=Math.sin(tick*.00019+h.phase)*h.rx*.012,dy=Math.cos(tick*.00016+h.phase)*h.ry*.012;
  ctx.save();ctx.translate(dx,dy);ctx.translate(h.x,h.y);ctx.scale(breath,breath);ctx.translate(-h.x,-h.y);
  // Deep shadow halo and bright outer membrane.
  shape(ctx,h,tick,1.12);ctx.fillStyle="hsla("+h.hue+",95%,42%,.11)";ctx.shadowColor="hsla("+h.hue+",100%,62%,.55)";ctx.shadowBlur=34;ctx.fill();ctx.shadowBlur=0;
  shape(ctx,h,tick,1.045);ctx.strokeStyle="hsla("+h.accent+",100%,72%,.92)";ctx.lineWidth=3.2;ctx.stroke();
  shape(ctx,h,tick,1);const skin=ctx.createRadialGradient(h.x-h.rx*.25,h.y-h.ry*.32,4,h.x,h.y,Math.max(h.rx,h.ry)*1.05);
  skin.addColorStop(0,"hsla("+h.accent+",95%,48%,.96)");skin.addColorStop(.32,"hsla("+h.hue+",90%,25%,.98)");skin.addColorStop(.72,"hsla("+(h.hue+28)+",85%,12%,.99)");skin.addColorStop(1,"#05060d");ctx.fillStyle=skin;ctx.fill();
  // Irregular concentric dermal plates.
  for(let k=1;k<=8;k++){shape(ctx,h,tick,1-k*.085,k*.13);ctx.strokeStyle="hsla("+((h.hue+k*29)%360)+",100%,"+(48+k%3*9)+"%,"+(.22+pulse*.2)+")";ctx.lineWidth=k%2?1.4:2.2;ctx.stroke()}
  // Broad muscle bands visibly contract around the central organ.
  for(let b=0;b<5;b++){const yy=h.y-h.ry*.62+b*h.ry*.31;ctx.beginPath();ctx.ellipse(h.x,yy,h.rx*(.58+.025*Math.sin(tick*.012+b)),h.ry*.095,Math.sin(h.phase+b)*.12,0,TAU);ctx.strokeStyle="hsla("+((h.accent+b*21)%360)+",100%,65%,"+(.13+pulse*.13)+")";ctx.lineWidth=2.5;ctx.stroke()}
  // Huge beating heart, with a bright core and layered chambers.
  const ox=h.x+Math.sin(tick*.0003+h.phase)*h.rx*.08,oy=h.y+Math.cos(tick*.00027+h.phase)*h.ry*.08,hr=Math.min(h.rx,h.ry)*(.27+.035*pulse);
  const heart=ctx.createRadialGradient(ox,oy,2,ox,oy,hr*1.55);heart.addColorStop(0,"hsla("+h.accent+",100%,92%,"+(.85+pulse*.12)+")");heart.addColorStop(.18,"hsla("+h.accent+",100%,65%,.8)");heart.addColorStop(.55,"hsla("+h.hue+",100%,46%,.34)");heart.addColorStop(1,"hsla("+h.hue+",100%,38%,0)");
  ctx.fillStyle=heart;ctx.beginPath();ctx.arc(ox,oy,hr*1.55,0,TAU);ctx.fill();
  for(let c=0;c<3;c++){ctx.beginPath();ctx.ellipse(ox,oy,hr*(.42+c*.2),hr*(.28+c*.13),tick*.001*(c+1)+h.phase,0,TAU);ctx.strokeStyle="hsla("+((h.accent+c*38)%360)+",100%,78%,"+(.42-pulse*.12)+")";ctx.lineWidth=2;ctx.stroke()}
  // Thick branching vessels with illuminated moving pulse nodes.
  for(let v=0;v<24;v++){
   const a=v*2.399963+h.phase,ex=h.x+Math.cos(a)*h.rx*.84,ey=h.y+Math.sin(a)*h.ry*.84,
   cx1=h.x+Math.cos(a+1)*h.rx*.34,cy1=h.y+Math.sin(a+1)*h.ry*.34,cx2=h.x+Math.cos(a-.5)*h.rx*.66,cy2=h.y+Math.sin(a-.5)*h.ry*.66,
   col="hsla("+((h.accent+v*13)%360)+",100%,72%,"+(.32+pulse*.42)+")";
   line(ctx,ox,oy,cx1,cy1,cx2,cy2,ex,ey,"hsla("+h.hue+",100%,48%,.36)",3.5);
   line(ctx,ox,oy,cx1,cy1,cx2,cy2,ex,ey,col,1.25);
   const q=(tick*.006+v*.173)%1,px=(1-q)**3*ox+3*(1-q)**2*q*cx1+3*(1-q)*q*q*cx2+q**3*ex,py=(1-q)**3*oy+3*(1-q)**2*q*cy1+3*(1-q)*q*q*cy2+q**3*ey;
   ctx.beginPath();ctx.arc(px,py,2.2+pulse*1.1,0,TAU);ctx.fillStyle="hsla("+h.accent+",100%,88%,.9)";ctx.shadowColor=col;ctx.shadowBlur=9;ctx.fill();ctx.shadowBlur=0;
  }
  // A recognisable sensory end: paired eyes, brow ridge and breathing mouth.
  const faceX=h.x+Math.cos(h.phase)*h.rx*.18,faceY=h.y-h.ry*.36,eyeGap=h.rx*.17,eyeR=Math.max(3,Math.min(h.rx,h.ry)*.055);
  for(let e=-1;e<=1;e+=2){const ex=faceX+e*eyeGap,ey=faceY+Math.sin(tick*.009+h.phase+e)*eyeR*.12;ctx.beginPath();ctx.ellipse(ex,ey,eyeR*1.55,eyeR*1.08,0,0,TAU);ctx.fillStyle="#02030a";ctx.fill();ctx.strokeStyle="hsla("+h.accent+",100%,76%,.95)";ctx.lineWidth=2.3;ctx.stroke();ctx.beginPath();ctx.arc(ex,ey,eyeR*.48,0,TAU);ctx.fillStyle="hsla("+h.accent+",100%,86%,.98)";ctx.shadowColor="hsla("+h.accent+",100%,65%,.9)";ctx.shadowBlur=12;ctx.fill();ctx.shadowBlur=0}
  ctx.beginPath();ctx.ellipse(faceX,faceY+eyeR*2.65,eyeR*(1.8+.3*pulse),eyeR*(.35+.2*pulse),0,0,TAU);ctx.strokeStyle="hsla("+((h.accent+45)%360)+",100%,72%,.9)";ctx.lineWidth=2.2;ctx.stroke();
  // Gill slits and luminous respiratory vents.
  for(let g=0;g<9;g++){const side=g%2?1:-1,x=h.x+side*h.rx*(.5+(g%3)*.09),y=h.y-h.ry*.42+Math.floor(g/2)*h.ry*.19;ctx.beginPath();ctx.ellipse(x,y,h.rx*.035,h.ry*.018,side*.25,0,TAU);ctx.fillStyle="hsla("+((h.accent+g*18)%360)+",100%,68%,"+(.3+pulse*.5)+")";ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=8;ctx.fill();ctx.shadowBlur=0}
  // Surface colonies: bright symbiotic pools, nodules and bioluminescent pores.
  for(let p=0;p<76;p++){const a=p*2.399963+h.phase,r=.2+.67*((p*37%73)/73),x=h.x+Math.cos(a)*h.rx*r,y=h.y+Math.sin(a)*h.ry*r,rad=1.2+(p%6)*.75;ctx.beginPath();ctx.arc(x,y,rad*(.82+.18*pulse),0,TAU);ctx.fillStyle=p%5===0?"hsla("+((h.accent+p*9)%360)+",100%,78%,.95)":"hsla("+((h.hue+p*5)%360)+",90%,48%,.56)";ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=p%5===0?8:2;ctx.fill();ctx.shadowBlur=0}
  // Rooted cilia/tentacles flex with the heartbeat. These make the landmass read as an animal.
  for(let n=0;n<11;n++){const a=n*TAU/11+h.phase*.2,x=h.x+Math.cos(a)*h.rx*.91,y=h.y+Math.sin(a)*h.ry*.91,len=.34+.12*Math.sin(tick*.012+n+h.phase),ex=x+Math.cos(a)*h.rx*len,ey=y+Math.sin(a)*h.ry*len,wave=Math.sin(tick*.014+n*1.7+h.phase)*Math.min(h.rx,h.ry)*.08,wx=(x+ex)*.5-Math.sin(a)*wave,wy=(y+ey)*.5+Math.cos(a)*wave;
   line(ctx,x,y,wx,wy,wx+Math.cos(a)*h.rx*.12,wy+Math.sin(a)*h.ry*.12,ex,ey,"hsla("+h.accent+",100%,60%,.35)",5);
   line(ctx,x,y,wx,wy,wx+Math.cos(a)*h.rx*.12,wy+Math.sin(a)*h.ry*.12,ex,ey,"hsla("+((h.accent+45)%360)+",100%,78%,.85)",1.5);
   ctx.beginPath();ctx.arc(ex,ey,2.5+pulse,0,TAU);ctx.fillStyle="hsla("+h.accent+",100%,82%,.95)";ctx.fill();
  }
  // A clear nameplate embedded in each giant body.
  ctx.font="bold "+Math.max(9,Math.min(16,h.rx*.09))+"px ui-monospace,monospace";ctx.textAlign="center";ctx.fillStyle="hsla("+h.accent+",100%,82%,.92)";ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=8;ctx.fillText(h.name, h.x, h.y+h.ry*.79);ctx.shadowBlur=0;
  ctx.restore();
 }
 ctx.restore();
}
function hostAt(x,y){let best=null,dBest=Infinity;for(const h of hosts){const dx=(x-h.x)/h.rx,dy=(y-h.y)/h.ry,d=dx*dx+dy*dy;if(d<dBest){dBest=d;best=h}}return{host:best,d:dBest}}
function ecology(agents,tick){
 for(const a of agents){
  const hit=hostAt(a.x,a.y),host=hit.host,small=(a.trait?.size??1)<=1.12;
  // Only small fauna may occupy living continents. Larger bodies are pushed back into open water.
  if(host&&hit.d<.92&&!small){
   const dx=(a.x-host.x)/host.rx,dy=(a.y-host.y)/host.ry,len=Math.max(.001,Math.hypot(dx,dy)),r=.99;
   a.x=host.x+(dx/len)*host.rx*r;a.y=host.y+(dy/len)*host.ry*r;
   const nx=dx/len,ny=dy/len,dot=(a.vx||0)*nx+(a.vy||0)*ny;
   if(dot<0){a.vx-=1.8*dot*nx;a.vy-=1.8*dot*ny}
   delete a.host;continue;
  }
  if(host&&hit.d<.82&&small){
   a.host=host.name;
   if(a.diet==="grazer"){a.energy=clamp(a.energy+(hit.d<.58?.00065:.00028),0,1.8);a.trait.social=clamp(a.trait.social+.000001,0,1.8)}
   else if(hit.d<.58){a.energy=clamp(a.energy-.00018,0,1.8);host.health=clamp(host.health-.0000008,0,1)}
  }else if(a.host)delete a.host;
 }
}
function renderDetail({ctx,agents,tick}){
 ctx.save();ctx.globalCompositeOperation="screen";
 for(const a of agents){const f=a.form||{},s=(3+a.energy*2)*a.trait.size,phase=tick*.018+a.id*1.37,h=(f.hue||0)+tick*.11,family=f.family||0,limbs=f.limbs||5,sym=f.symmetry||5;
  ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(a.vy,a.vx));ctx.lineCap="round";
  for(let k=0;k<Math.min(12,limbs);k++){const ang=k*TAU/limbs+phase*.08,len=s*(.7+.32*Math.sin(phase+k*2.1));ctx.beginPath();ctx.moveTo(Math.cos(ang)*s*.25,Math.sin(ang)*s*.25);ctx.quadraticCurveTo(Math.cos(ang+.2)*len*.65,Math.sin(ang-.2)*len*.65,Math.cos(ang)*len,Math.sin(ang)*len);ctx.strokeStyle="hsla("+((h+family*23+k*11)%360)+",100%,78%,.52)";ctx.lineWidth=.55+(k%3)*.4;ctx.stroke()}
  for(let k=0;k<sym;k++){const ang=k*TAU/sym+phase*.03;ctx.beginPath();ctx.ellipse(0,0,s*(.52+(k%2)*.08),s*(.28+(k%3)*.06),ang,0,TAU);ctx.strokeStyle="hsla("+((h+95+k*9)%360)+",100%,78%,.25)";ctx.lineWidth=.7;ctx.stroke()}
  for(let k=0;k<3;k++){const x=Math.cos(phase*.2+k*2.1)*s*.3,y=Math.sin(phase*.2+k*2.1)*s*.24;ctx.beginPath();ctx.arc(x,y,s*(.07+k*.018),0,TAU);ctx.fillStyle="hsla("+((h+160+k*35)%360)+",100%,82%,.68)";ctx.fill()}
  if(f.hybrid){ctx.beginPath();ctx.arc(0,0,s*(.9+.08*Math.sin(phase)),0,TAU);ctx.strokeStyle="hsla("+((h+185)%360)+",100%,83%,.9)";ctx.lineWidth=1.5;ctx.stroke()}
  if(a.host){ctx.beginPath();ctx.arc(0,0,s*1.25,phase,phase+Math.PI*1.35);ctx.strokeStyle="rgba(177,255,205,.9)";ctx.lineWidth=1.4;ctx.stroke()}
  ctx.restore();
 }
 ctx.restore();
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation="source-over";ctx.fillStyle="rgba(0,0,0,.78)";ctx.fillRect(10,(window.innerHeight||540)-30,252,20);ctx.font="10px ui-monospace,monospace";ctx.fillStyle="#e3faff";ctx.fillText("MACROBIOME · "+hosts.length+" host organisms · "+agents.filter(a=>a.host).length+" small symbionts",17,(window.innerHeight||540)-16);ctx.restore();
}
function inspect(){return hosts.map(h=>({name:h.name,health:h.health}))}
window.MeatwareMacro={init,renderBase,renderDetail,ecology,inspect};
})();