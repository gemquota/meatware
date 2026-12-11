(()=>{"use strict";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let W=1,H=1,hosts=[];
function init(w,h,seed=42){W=w;H=h;const specs=[["PELAGIA",.25,.34,.23,.28,178],["THALASSA",.72,.31,.2,.24,194],["VITREA",.53,.76,.28,.2,132],["UMBRA",.87,.79,.13,.17,268]];hosts=specs.map((s,i)=>({name:s[0],x:s[1]*W,y:s[2]*H,rx:s[3]*W,ry:s[4]*H,hue:s[5],phase:(seed+i*71)*.17,rate:.00012+i*.000035,kind:i,health:.8+i*.04}));}
function path(ctx,h,tick,scale=1){ctx.beginPath();for(let i=0;i<=96;i++){const a=i/96*Math.PI*2,noise=1+.105*Math.sin(a*3+h.phase)+.055*Math.sin(a*7-h.phase*.7)+.035*Math.cos(a*11+tick*.0005+h.kind),breath=1+.018*Math.sin(tick*h.rate+h.phase),x=h.x+Math.cos(a)*h.rx*noise*breath*scale,y=h.y+Math.sin(a)*h.ry*noise*breath*scale;if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.closePath()}
function renderBase({ctx,tick}){if(!hosts.length)init(W,H);ctx.save();ctx.globalCompositeOperation="source-over";
for(const h of hosts){const pulse=.5+.5*Math.sin(tick*h.rate+h.phase),breath=1+.014*Math.sin(tick*h.rate*1.8+h.phase);ctx.save();ctx.translate(h.x,h.y);ctx.scale(breath,breath);ctx.translate(-h.x,-h.y);
path(ctx,h,tick,1.08);ctx.fillStyle="hsla("+h.hue+",48%,23%,.24)";ctx.shadowColor="hsla("+h.hue+",90%,55%,.16)";ctx.shadowBlur=24;ctx.fill();ctx.shadowBlur=0;
path(ctx,h,tick,1);const skin=ctx.createLinearGradient(h.x-h.rx,h.y-h.ry,h.x+h.rx,h.y+h.ry);skin.addColorStop(0,"hsla("+(h.hue+24)+",58%,25%,.86)");skin.addColorStop(.48,"hsla("+h.hue+",52%,17%,.9)");skin.addColorStop(1,"hsla("+(h.hue-28)+",62%,29%,.88)");ctx.fillStyle=skin;ctx.fill();ctx.strokeStyle="hsla("+(h.hue+35)+",90%,72%,.5)";ctx.lineWidth=2;ctx.stroke();
// Layered dermal contours and growth rings.
for(let k=1;k<=5;k++){path(ctx,h,tick,1-k*.105);ctx.strokeStyle="hsla("+(h.hue+30+k*13)+",78%,"+(48+k*3)+"%,"+(.12+pulse*.09)+")";ctx.lineWidth=1.1;ctx.stroke()}
// Central organ / heart and radial vascular network.
const ox=h.x+Math.sin(tick*.0003+h.phase)*h.rx*.08,oy=h.y+Math.cos(tick*.00027+h.phase)*h.ry*.08;
const heart=ctx.createRadialGradient(ox,oy,2,ox,oy,Math.min(h.rx,h.ry)*.34);heart.addColorStop(0,"hsla("+(h.hue+75)+",100%,82%,"+(.22+pulse*.24)+")");heart.addColorStop(1,"hsla("+(h.hue+10)+",90%,45%,0)");ctx.fillStyle=heart;ctx.beginPath();ctx.arc(ox,oy,Math.min(h.rx,h.ry)*.34,0,Math.PI*2);ctx.fill();
for(let v=0;v<19;v++){const a=v*2.399963+h.phase,edgeX=h.x+Math.cos(a)*h.rx*.82,edgeY=h.y+Math.sin(a)*h.ry*.82;ctx.beginPath();ctx.moveTo(ox,oy);ctx.bezierCurveTo(h.x+Math.cos(a+1)*h.rx*.35,h.y+Math.sin(a+1)*h.ry*.35,h.x+Math.cos(a-.5)*h.rx*.68,h.y+Math.sin(a-.5)*h.ry*.68,edgeX,edgeY);ctx.strokeStyle="hsla("+(h.hue+75+v*3)+",100%,72%,"+(.13+pulse*.13)+")";ctx.lineWidth=.8+(v%3)*.35;ctx.stroke();}
// Membrane pores, symbiotic pools and bioluminescent vents.
for(let p=0;p<42;p++){const a=p*2.399963+h.phase,r=.25+.58*((p*37%41)/41),x=h.x+Math.cos(a)*h.rx*r,y=h.y+Math.sin(a)*h.ry*r,rad=1.2+(p%5)*.65;ctx.beginPath();ctx.arc(x,y,rad*(.8+.2*pulse),0,Math.PI*2);ctx.fillStyle=p%4===0?"hsla("+(h.hue+110)+",100%,75%,.5)":"hsla("+(h.hue+25)+",70%,8%,.55)";ctx.fill();}
// Limb-like root fronds extend from host perimeter.
for(let n=0;n<7;n++){const a=n*Math.PI*2/7+h.phase*.2,x=h.x+Math.cos(a)*h.rx*.88,y=h.y+Math.sin(a)*h.ry*.88;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+Math.cos(a+.4)*h.rx*.28,y+Math.sin(a+.4)*h.ry*.28,x+Math.cos(a-.25)*h.rx*.44,y+Math.sin(a-.25)*h.ry*.44,x+Math.cos(a)*h.rx*.58,y+Math.sin(a)*h.ry*.58);ctx.strokeStyle="hsla("+(h.hue+45)+",80%,60%,.22)";ctx.lineWidth=2.2;ctx.stroke()}
ctx.restore();}
ctx.restore();}
function ecology(agents,tick){for(const a of agents){let nearest=null,best=Infinity;for(const h of hosts){const dx=(a.x-h.x)/h.rx,dy=(a.y-h.y)/h.ry,d=dx*dx+dy*dy;if(d<best){best=d;nearest=h}}if(nearest&&best<.82){const host=nearest,inside=best<.58;a.host=host.name;if(a.diet==="grazer"){a.energy=clamp(a.energy+(inside?.00055:.00022),0,1.8);a.trait.social=clamp(a.trait.social+.000001,0,1.8)}else if(inside){a.energy=clamp(a.energy-.00018,0,1.8);host.health=clamp(host.health-.0000008,0,1)}}else if(a.host)delete a.host;}}
function renderDetail({ctx,agents,tick,selected}){ctx.save();ctx.globalCompositeOperation="screen";
for(const a of agents){const f=a.form||{},s=(3+a.energy*2)*a.trait.size,phase=tick*.018+a.id*1.37,h=(f.hue||0)+tick*.11, family=f.family||0,limbs=f.limbs||5,sym=f.symmetry||5;
ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(a.vy,a.vx));ctx.lineCap="round";
// Family-specific appendages, body striation and anatomy markings.
for(let k=0;k<Math.min(12,limbs);k++){const ang=k*Math.PI*2/limbs+phase*.08,len=s*(.7+.32*Math.sin(phase+k*2.1));ctx.beginPath();ctx.moveTo(Math.cos(ang)*s*.25,Math.sin(ang)*s*.25);ctx.quadraticCurveTo(Math.cos(ang+.2)*len*.65,Math.sin(ang-.2)*len*.65,Math.cos(ang)*len,Math.sin(ang)*len);ctx.strokeStyle="hsla("+(h+family*23+k*11)+",100%,78%,"+(.16+(f.veinSignal||0)*.28)+")";ctx.lineWidth=.45+(k%3)*.35;ctx.stroke();}
for(let k=0;k<sym;k++){const ang=k*Math.PI*2/sym+phase*.03;ctx.beginPath();ctx.ellipse(0,0,s*(.52+(k%2)*.08),s*(.28+(k%3)*.06),ang,0,Math.PI*2);ctx.strokeStyle="hsla("+(h+95+k*9)+",95%,78%,.11)";ctx.lineWidth=.55;ctx.stroke()}
for(let k=0;k<3;k++){const x=Math.cos(phase*.2+k*2.1)*s*.3,y=Math.sin(phase*.2+k*2.1)*s*.24;ctx.beginPath();ctx.arc(x,y,s*(.07+k*.018),0,Math.PI*2);ctx.fillStyle="hsla("+(h+160+k*35)+",100%,82%,.28)";ctx.fill();}
if(f.hybrid){ctx.beginPath();ctx.arc(0,0,s*(.9+.08*Math.sin(phase)),0,Math.PI*2);ctx.strokeStyle="hsla("+(h+185)+",100%,83%,.65)";ctx.lineWidth=1.3;ctx.stroke();ctx.beginPath();ctx.moveTo(-s*.8,0);ctx.lineTo(s*.8,0);ctx.strokeStyle="hsla("+(h+275)+",100%,78%,.48)";ctx.stroke()}
if(a.host){ctx.beginPath();ctx.arc(0,0,s*1.16,phase,phase+Math.PI*1.35);ctx.strokeStyle="rgba(177,255,205,.38)";ctx.lineWidth=1;ctx.stroke()}
ctx.restore();}
ctx.restore();
// Ecosystem overview as a small unobtrusive world legend.
ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation="source-over";ctx.fillStyle="rgba(5,12,18,.62)";ctx.fillRect(10,canvasHeight()-29,224,20);ctx.font="10px system-ui";ctx.fillStyle="#a9f5df";ctx.fillText("MACROBIOME  ·  "+hosts.length+" living continents  ·  "+agents.filter(a=>a.host).length+" symbionts",17,canvasHeight()-15);ctx.restore();}
function canvasHeight(){return window.innerHeight||540}
function inspect(){return hosts.map(h=>({name:h.name,health:h.health}))}
window.MeatwareMacro={init,renderBase,renderDetail,ecology,inspect};
})();