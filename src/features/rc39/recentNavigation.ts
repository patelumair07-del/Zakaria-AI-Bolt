
import {legacyDestination} from "../rc32/route-registry";
import {readRoutes,writeRoutes,nextRecent,RECENT_KEY,MAX_RECENT,type SafeStore} from "../rc32/quickPrefs";
export const HISTORY_OPT_IN="zakaria_route_history_opt_in_v1";
export function historyEnabled(store:Pick<SafeStore,"getItem">){try{return store.getItem(HISTORY_OPT_IN)==="true"}catch{return false}}
export function recordVisit(store:SafeStore,pathname:string,hash=""){
 if(!historyEnabled(store))return false;
 const id=legacyDestination(pathname,hash);
 if(!id||id==="home")return false;
 const current=readRoutes(store,RECENT_KEY,MAX_RECENT);
 if(current.blocked||current.items[0]===id)return false;
 try{writeRoutes(store,RECENT_KEY,nextRecent(current.items,id),current.raw,MAX_RECENT);return true}catch{return false}
}
