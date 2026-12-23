(()=>{"use strict";
const DB="meatware-workbench",STORE="checkpoints",VERSION=1,INTERVAL=30000;
function openDb(){return new Promise((resolve,reject)=>{const request=indexedDB.open(DB,VERSION);request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:"key"})};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)})}
function transaction(db,mode,run){return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,mode),store=tx.objectStore(STORE);let result;try{result=run(store)}catch(e){reject(e);return}tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error("Checkpoint transaction aborted"))})}
function attach({profile,engine,isRunning=()=>false,onStatus=()=>{},interval=INTERVAL}){
 if(!profile||!engine?.snapshot||!engine?.load)throw new TypeError("A profile and snapshot/load engine are required");
 let dbPromise=null,dirty=true,saving=false,closed=false,recoveryBlocked=false,restoreEpoch=0;
 const db=()=>dbPromise||(dbPromise=openDb());
 const key=suffix=>profile+":"+suffix;
 async function save(){
  if(closed||saving||recoveryBlocked||(!dirty&&!isRunning()))return false;
  saving=true;
  try{
   const payload=engine.snapshot();
   if(typeof payload!=="string"||!payload)throw new Error("Engine returned an empty checkpoint");
   const record={key:key("latest"),profile,schemaVersion:1,savedAt:Date.now(),payload};
   const database=await db();
   await transaction(database,"readwrite",store=>{
    const get=store.get(key("latest"));
    get.onsuccess=()=>{if(get.result)store.put({...get.result,key:key("previous")});store.put(record)};
   });
   dirty=false;onStatus({type:"saved",profile,savedAt:record.savedAt});return true;
  }catch(error){onStatus({type:"error",profile,error});return false}
  finally{saving=false}
 }
 async function restore(){
  const epoch=restoreEpoch;
  try{
   const database=await db();
   if(closed||epoch!==restoreEpoch)return false;
   const records=await new Promise((resolve,reject)=>{const tx=database.transaction(STORE,"readonly"),store=tx.objectStore(STORE),out={};for(const slot of ["latest","previous"]){const q=store.get(key(slot));q.onsuccess=()=>{out[slot]=q.result;if(Object.hasOwn(out,"latest")&&Object.hasOwn(out,"previous"))resolve(out)};q.onerror=()=>reject(q.error)}});
   if(closed||epoch!==restoreEpoch)return false;
   for(const slot of ["latest","previous"]){const record=records[slot];if(!record)continue;try{const state=JSON.parse(record.payload);if(closed||epoch!==restoreEpoch)return false;engine.load(state);recoveryBlocked=false;dirty=false;if(slot==="previous"){await transaction(database,"readwrite",store=>{store.put({...record,key:key("latest")});store.put({...record,key:key("previous")})})}onStatus({type:"restored",profile,slot,savedAt:record.savedAt});return true}catch(error){onStatus({type:"invalid",profile,slot,error})}}
   recoveryBlocked=!!(records.latest||records.previous);if(recoveryBlocked)onStatus({type:"recovery-blocked",profile});return false;
  }catch(error){onStatus({type:"error",profile,error});return false}
 }
 const timer=setInterval(()=>{if(isRunning())save()},interval);
 const onVisibility=()=>{if(document.visibilityState==="hidden"&&dirty)save()};
 const onPageHide=()=>{if(dirty)save()};
 document.addEventListener("visibilitychange",onVisibility);window.addEventListener("pagehide",onPageHide);
 return{markDirty(){dirty=true},allowOverwrite(){restoreEpoch++;recoveryBlocked=false;dirty=true},save,restore,close(){closed=true;restoreEpoch++;clearInterval(timer);document.removeEventListener("visibilitychange",onVisibility);window.removeEventListener("pagehide",onPageHide)}};
}
window.MeatwareStateTimeline={attach,interval:INTERVAL,module:"Simulation Workbench / State & Timeline"};
})();