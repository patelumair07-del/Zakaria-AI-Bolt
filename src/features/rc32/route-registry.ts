/** Canonical RC31 legacy IDs verified in the RC32 preservation archive. */
export const RC31_ROUTE_IDS = [
 "home","start-here","chat","daily-deen","quran-references","hadith-guide","duas","surah",
 "explore","learning-goals","activities","source-review","deen-tools","salah","jamaat",
 "updates","visitor","scholar","journey","notebook","account","how-it-works","help","about"
] as const;
export type RC31RouteId=(typeof RC31_ROUTE_IDS)[number];
/** New native tools are additions, NOT accepted parity for one of the 24 RC31 routes. */
export const NATIVE_TOOL_PATHS=["/today","/revision","/progress","/roadmap"] as const;
/** Add a canonical legacy ID here only after route+feature+storage parity is independently verified. */
export const VERIFIED_RC31_NATIVE_ROUTES: readonly RC31RouteId[]=[];
export function isRecognisedLegacyRoute(id:string):id is RC31RouteId {
 return (RC31_ROUTE_IDS as readonly string[]).includes(id);
}

/** Explicit canonical URL mapping; legacy-only paths must not render an unrelated landing page. */
export const NATIVE_PREVIEW_PATHS:Partial<Record<RC31RouteId,string>>={
 home:"/",chat:"/ask",explore:"/explore",about:"/about","learning-goals":"/learning-goals",activities:"/activities",help:"/backup",account:"/account",salah:"/salah",jamaat:"/jamaat","daily-deen":"/daily-deen",duas:"/duas","hadith-guide":"/hadith-guide","deen-tools":"/deen-tools",journey:"/journey","start-here":"/start-here",surah:"/surah","quran-references":"/quran-references",scholar:"/scholar","source-review":"/source-review",updates:"/updates",visitor:"/visitor",notebook:"/notebook","how-it-works":"/how-it-works"
};
export function destinationFor(id:RC31RouteId):string {
 return NATIVE_PREVIEW_PATHS[id]??("/legacy-fallback?route="+id);
}
export function legacyDestination(path:string,hash=""):RC31RouteId|null {
 const legacyHash=hash.match(/^#\/tab\/([a-z-]+)$/)?.[1];
 if((path==="/"||path==="/home")&&legacyHash&&isRecognisedLegacyRoute(legacyHash))return legacyHash;
 const id=path.replace(/^\//,"").replace(/\/+$/,"");
 if(id==="ask")return "chat";
 if(id==="backup")return "help";
 if(id==="daily-reflection")return "daily-deen";
 if(id==="community")return "updates";
 return isRecognisedLegacyRoute(id)?id:null;
}
