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
