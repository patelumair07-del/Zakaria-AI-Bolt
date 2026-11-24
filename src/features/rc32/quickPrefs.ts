import {RC31_ROUTE_IDS,type RC31RouteId} from "./route-registry";
export const PIN_KEY="zakaria_quick_pins_v1", RECENT_KEY="zakaria_quick_recent_v1";
export const MAX_PINS=6,MAX_RECENT=7;
const valid=new Set<string>(RC31_ROUTE_IDS);
export interface SafeStore {getItem(k:string):string|null;setItem(k:string,v:string):void;removeItem?(k:string):void}
export type SavedRoutes={items:RC31RouteId[];raw:string|null;blocked:boolean;error:string|null};
export function readRoutes(store:Pick<SafeStore,"getItem">,key:string,limit:number):SavedRoutes{
 try{
  const raw=store.getItem(key);
  if(raw===null)return {items:[],raw,blocked:false,error:null};
  if(raw.length>2048)throw Error("Oversized navigation preferences");
  const parsed:unknown=JSON.parse(raw);
  if(!Array.isArray(parsed))throw Error("Unexpected preference shape");
  const items=Array.from(new Set(parsed.filter((id):id is RC31RouteId=>typeof id==="string"&&valid.has(id)))).slice(0,limit);
  // RC31 intentionally ignores invalid IDs; do not overwrite original malformed data.
  return {items,raw,blocked:false,error:null};
 }catch{return {items:[],raw:null,blocked:true,error:"Saved navigation preferences cannot be read. They were left untouched."}}
}
export function writeRoutes(store:SafeStore,key:string,next:readonly RC31RouteId[],expected:string|null,limit:number):string{
 if(next.length>limit||new Set(next).size!==next.length||next.some(id=>!valid.has(id)))throw Error("Invalid route preference");
 const current=store.getItem(key);
 if(current!==expected)throw Error("Navigation preferences changed in another tab; reload before saving.");
 const serialized=JSON.stringify(next);
 try{
  store.setItem(key,serialized);
  if(store.getItem(key)!==serialized)throw Error("Write verification failed.");
  return serialized;
 }catch{
  // Attempt a conditional rollback only when our value is still current.
  // Never overwrite another tab's newer value to "repair" our failed save.
  let restored=false;
  try{
   const observed=store.getItem(key);
   if(observed===serialized){
    if(expected===null){
     if(typeof store.removeItem==="function")store.removeItem(key);
    }else store.setItem(key,expected);
   }
   restored=store.getItem(key)===expected;
  }catch{}
  throw Error(restored
   ?"Navigation save failed; the original preference value was restored."
   :"Navigation save failed; recovery could not be verified. Preserve your browser data.");
 }
}
export function nextRecent(current:readonly RC31RouteId[],id:RC31RouteId):RC31RouteId[]{
 return [id,...current.filter(x=>x!==id)].slice(0,MAX_RECENT);
}
export function nextPins(current:readonly RC31RouteId[],id:RC31RouteId):RC31RouteId[]{
 if(current.includes(id))return current.filter(x=>x!==id);
 if(current.length>=MAX_PINS)throw Error("Six pinned pages maximum. Unpin one first.");
 return [...current,id];
}
