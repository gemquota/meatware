import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const root=process.cwd();
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css"};
const server=http.createServer((req,res)=>{const file=path.join(root,decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!file.startsWith(root)){res.writeHead(403).end();return}try{res.setHeader("content-type",mime[path.extname(file)]||"application/octet-stream");res.end(fs.readFileSync(file))}catch{res.writeHead(404).end("not found")}});
await new Promise(r=>server.listen(4173,"127.0.0.1",r));
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto("http://127.0.0.1:4173/discrete.html",{waitUntil:"networkidle"});
 await page.waitForFunction(()=>!!window.MeatwareDiscrete&&!!window.MeatwareCamera&&!!window.MeatwareModular);
 await page.locator(".dock details > summary").click();
 await page.waitForSelector("#primitive-controls .mw-slider");
 const ui=await page.evaluate(()=>({sliders:document.querySelectorAll("#primitive-controls .mw-slider").length,camera:!!document.querySelector("#mw-camera"),groups:document.querySelectorAll("#primitive-controls .mw-group").length}));
 if(ui.sliders!==23||!ui.camera||ui.groups!==4)throw new Error("Slider/camera primitive UI incomplete: "+JSON.stringify({ui,errors}));
 const metrics=await page.evaluate(()=>{
  const sim=window.MeatwareDiscrete;document.getElementById("seed").value="31415";sim.reset();
  for(let i=0;i<12;i++)sim.step();const first=sim.snapshot();
  sim.reset();for(let i=0;i<12;i++)sim.step();const second=sim.snapshot();
  sim.load(JSON.parse(first));const roundTrip=sim.snapshot()===first,deterministic=first===second&&roundTrip,firstEqual=first===second;
  document.getElementById("population").value="220";document.getElementById("population").dispatchEvent(new Event("change"));
  document.getElementById("food").value="180";document.getElementById("radius").value="150";sim.reset();
  const updateStart=performance.now();for(let i=0;i<120;i++)sim.advance();const updateMs=(performance.now()-updateStart)/120;const modRender=window.MeatwareModular.render;window.MeatwareModular.render=()=>{};const baseStart=performance.now();for(let i=0;i<120;i++)sim.paint();const baseRenderMs=(performance.now()-baseStart)/120;window.MeatwareModular.render=modRender;const renderStart=performance.now();for(let i=0;i<120;i++)sim.paint();const renderMs=(performance.now()-renderStart)/120;const start=performance.now();for(let i=0;i<120;i++)sim.step();const msPerStep=(performance.now()-start)/120;
  return {deterministic,firstEqual,roundTrip,firstLength:first.length,secondLength:second.length,diffAt:(()=>{let i=0;while(i<Math.min(first.length,second.length)&&first[i]===second[i])i++;return i})(),firstSlice:(()=>{let i=0;while(i<Math.min(first.length,second.length)&&first[i]===second[i])i++;return first.slice(Math.max(0,i-100),i+180)})(),secondSlice:(()=>{let i=0;while(i<Math.min(first.length,second.length)&&first[i]===second[i])i++;return second.slice(Math.max(0,i-100),i+180)})(),updateMs,baseRenderMs,renderMs,msPerStep,population:document.getElementById("count").textContent};
 });
 if(!metrics.deterministic)throw new Error("Discrete seeded replay/checkpoint round-trip failed: "+JSON.stringify(metrics));
 const diet=await page.evaluate(()=>{const state=JSON.parse(window.MeatwareDiscrete.snapshot());state.agents[0].diet="predator";window.MeatwareDiscrete.load(state);return JSON.parse(window.MeatwareDiscrete.snapshot()).agents[0].diet});
 if(diet!=="predator")throw new Error("Imported predator diet was not preserved: "+diet);
 const discreteAutosave=await page.evaluate(async()=>{const sim=window.MeatwareDiscrete,timeline=window.MeatwareStateTimelineInstance;sim.step();const savedTick=JSON.parse(sim.snapshot()).tick;await timeline.save();sim.step();await timeline.restore();return{savedTick,restoredTick:JSON.parse(sim.snapshot()).tick,paused:document.getElementById("toggle").textContent==="Resume"}});
 if(discreteAutosave.savedTick!==discreteAutosave.restoredTick||!discreteAutosave.paused)throw new Error("Discrete IndexedDB autosave/paused restore failed: "+JSON.stringify(discreteAutosave));
 const modular=await page.evaluate(()=>{const m=window.MeatwareModular,old=m.snapshot(),oldCfg={...m.cfg};m.init(77);Object.assign(m.cfg,{joinRadius:60,joinDrive:2.5,fieldStrength:0,collision:1.5});const a={id:9001,x:100,y:100,vx:0,vy:0,energy:1,age:1,trait:{size:1,speed:1,social:1,avoid:1},diet:"grazer"},b={id:9002,x:101,y:100,vx:0,vy:0,energy:1,age:1,trait:{size:1,speed:1,social:1,avoid:1},diet:"grazer"};let joined=false;for(let t=0;t<180;t++){m.update({agents:[a,b],tick:t});if(a.superId&&a.superId===b.superId){joined=true;if(t>4)break}}const separation=Math.hypot(a.x-b.x,a.y-b.y),stats=m.inspect();m.restore(old);Object.assign(m.cfg,oldCfg);return{joined,separation,fields:stats.fields}});
 if(!modular.joined||modular.separation<8||modular.fields!==62)throw new Error("Modular assembly, collision or species-specific and global morphogen field test failed: "+JSON.stringify(modular));
 const cameraState=await page.evaluate(()=>{const before=window.MeatwareCamera.state.zoom;document.querySelector("#mw-camera button:nth-child(2)").click();return {before,after:window.MeatwareCamera.state.zoom}});
 if(!(cameraState.after>cameraState.before))throw new Error("Camera zoom control did not change camera state");
 if(!(await page.locator("#grazerCount").textContent()))throw new Error("Discrete ecology metrics did not render");
 await page.locator("#toggle").click();await page.locator("#step").click();
 if(errors.length)throw new Error("Browser errors: "+errors.join("; "));
 console.log("Discrete browser smoke passed: seeded replay, checkpoint round-trip, modular physics, controls and metrics. Benchmark at 220 agents / 180 resources: update "+metrics.updateMs.toFixed(2)+" ms, base render "+metrics.baseRenderMs.toFixed(2)+" ms, full render "+metrics.renderMs.toFixed(2)+" ms, combined "+metrics.msPerStep.toFixed(2)+" ms/step.");

 const abyss=await browser.newPage({viewport:{width:960,height:720}});
 const abyssErrors=[];abyss.on("pageerror",e=>abyssErrors.push(e.message));
 await abyss.goto("http://127.0.0.1:4173/index.html",{waitUntil:"networkidle"});
 await abyss.waitForTimeout(500);const abyssReady=await abyss.evaluate(()=>({cameraModule:!!window.MeatwareCameraModule,camera:!!window.MeatwareCamera?.state,diagnostics:!!window.MeatwareDiagnostics,controls:!!document.querySelector("#meatware-camera-controls")}));if(!Object.values(abyssReady).every(Boolean))throw new Error("Abyssal startup incomplete: "+JSON.stringify({abyssReady,errors:abyssErrors}));
 const cameraCheck=await abyss.evaluate(()=>{
  const c=window.MeatwareCamera.state,p=c.worldToScreen(311,247),q=c.screenToWorld(p.x,p.y),roundTrip=Math.hypot(q.x-311,q.y-247);
  const controls=document.querySelectorAll("#meatware-camera-controls button").length;
  return{roundTrip,controls,hasRotation:Object.hasOwn(c,"rotation")||typeof c.rotateAt==="function",maxZoom:c.maxZoom,zoom:c.zoom};
 });
 if(cameraCheck.roundTrip>.001||cameraCheck.controls!==4||cameraCheck.hasRotation)throw new Error("Workbench camera transform/no-rotation contract failed: "+JSON.stringify(cameraCheck));
 await abyss.mouse.move(480,360);await abyss.mouse.down();await abyss.mouse.move(540,400,{steps:5});await abyss.mouse.up();
 const dragPan=await abyss.evaluate(()=>({x:window.MeatwareCamera.state.x,y:window.MeatwareCamera.state.y,zoom:window.MeatwareCamera.state.zoom}));
 if(!Number.isFinite(dragPan.x)||!Number.isFinite(dragPan.y))throw new Error("Camera drag-pan produced invalid state: "+JSON.stringify(dragPan));
 const beforeWheel=dragPan.zoom;await abyss.mouse.wheel(0,-120);const afterWheel=await abyss.evaluate(()=>window.MeatwareCamera.state.zoom);
 if(afterWheel>cameraCheck.maxZoom+1e-6)throw new Error("Camera zoom exceeded world/viewport bound: "+beforeWheel+" -> "+afterWheel);
 await abyss.evaluate(()=>window.MeatwareCamera.state.fit());
 await abyss.evaluate(()=>{document.getElementById("density").value="64";window.MeatwareDiagnostics.reset()});
 const overlap=await abyss.evaluate(()=>{const initial=window.MeatwareDiagnostics.collisionAudit();for(let i=0;i<12;i++)window.MeatwareDiagnostics.step();return{initial,after:window.MeatwareDiagnostics.collisionAudit()};});
 if(overlap.initial.population<75||overlap.initial.contacts!==0||overlap.after.contacts!==0||overlap.initial.maxPenetration>.12||overlap.after.maxPenetration>.12)throw new Error("Articulated fauna separation regression: "+JSON.stringify(overlap));
 const abyssalState=await abyss.evaluate(async()=>{const api=window.MeatwareAbyssal,timeline=window.MeatwareStateTimelineInstance;api.step();const saved=JSON.parse(api.snapshot()),savedTick=saved.tick,savedFauna=saved.fauna.length;await timeline.save();api.step();await timeline.restore();const after=JSON.parse(api.snapshot());return{savedTick,restoredTick:after.tick,savedFauna,restoredFauna:after.fauna.length,paused:api.getClock().running===false}});
 if(abyssalState.savedTick!==abyssalState.restoredTick||abyssalState.savedFauna!==abyssalState.restoredFauna||!abyssalState.paused)throw new Error("Abyssal IndexedDB autosave/restore failed: "+JSON.stringify(abyssalState));
 const abyssalStep=await abyss.evaluate(()=>{const before=window.MeatwareAbyssal.getClock().tick;document.getElementById("step").click();return{before,after:window.MeatwareAbyssal.getClock().tick,paused:window.MeatwareAbyssal.getClock().running===false}});
 if(abyssalStep.after!==abyssalStep.before+1||!abyssalStep.paused)throw new Error("Abyssal single-step control failed: "+JSON.stringify(abyssalStep));
 if(abyssErrors.length)throw new Error("Abyssal Garden browser errors: "+abyssErrors.join("; "));
 console.log("Abyssal Garden passed: Workbench camera transforms, no-rotation contract, controls and articulated overlap audit "+JSON.stringify(overlap));

}finally{await browser.close();server.close()}
