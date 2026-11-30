import recovered from "./recoveredDirectory.json";
import {RC31_ROUTE_IDS,type RC31RouteId} from "../rc32/route-registry";
import {normalizeSearch} from "../rc36/referenceTools";
export const GROUPS=recovered.groups;
export const DIRECTORY=recovered.directory;
export function directorySearch(query:string,kind:string){
 const terms=normalizeSearch(query.slice(0,100)).split(/\s+/).filter(Boolean);
 return DIRECTORY.filter(row=>(kind==="all"||row.kind===kind)&&terms.every(t=>normalizeSearch(row.name+" "+row.desc+" "+row.kind).includes(t)));
}
export function knownGroupsValid(){
 const ids=GROUPS.flatMap(g=>g.tabs.map(t=>t.id));return ids.length===RC31_ROUTE_IDS.length&&new Set(ids).size===ids.length&&RC31_ROUTE_IDS.every(id=>ids.includes(id));
}
export function groupRoute(id:string):RC31RouteId|null{return (RC31_ROUTE_IDS as readonly string[]).includes(id)?id as RC31RouteId:null}
export const VISITOR_CHECKS=["Confirm the opening and congregation times directly.","Ask about accessibility and any facilities you require.","Ask about appropriate clothing and local visitor arrangements.","Confirm travel, parking and any planned meeting before leaving."] as const;
