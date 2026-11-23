import {describe,it,expect} from "vitest";
import {RC31_ROUTE_IDS,NATIVE_TOOL_PATHS,VERIFIED_RC31_NATIVE_ROUTES,isRecognisedLegacyRoute} from "./route-registry";
describe("RC31 legacy feature-parity ledger",()=>{
 it("retains the complete and unique list of 24 legacy identities",()=>{expect(RC31_ROUTE_IDS).toHaveLength(24);expect(new Set(RC31_ROUTE_IDS).size).toBe(24)});
 it("recognises the original routes and rejects unrelated new routes",()=>{for(const id of RC31_ROUTE_IDS)expect(isRecognisedLegacyRoute(id)).toBe(true);expect(isRecognisedLegacyRoute("today")).toBe(false)});
 it("never counts additional native tools as legacy parity",()=>{expect(NATIVE_TOOL_PATHS).toEqual(["/today","/revision","/progress","/roadmap"]);expect(VERIFIED_RC31_NATIVE_ROUTES).toEqual([])});
});
