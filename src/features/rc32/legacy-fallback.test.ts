import {describe,it,expect} from "vitest";
import {ORIGINAL_RC31_SHA256,ORIGINAL_RC31_BYTES,isVerifiedRC31} from "../../components/RC31FallbackLauncher";
describe("Legacy fallback fail-closed asset verification",()=>{
 it("pins the original 1.2MB RC31 file by SHA-256",()=>{
  expect(ORIGINAL_RC31_SHA256).toBe("194c0bedd3c107cca885988126e8abf8b90d83c0029b1658c5c1aad9f0144b6a");
  expect(ORIGINAL_RC31_BYTES).toBe(1215744);
 });
 it("will not run an arbitrary or mismatched HTML file",async()=>{
  expect(await isVerifiedRC31({size:10,arrayBuffer:async()=>new ArrayBuffer(10)})).toBe(false);
  const bad=new Uint8Array(ORIGINAL_RC31_BYTES);
  expect(await isVerifiedRC31({size:bad.byteLength,arrayBuffer:async()=>bad.buffer})).toBe(false);
 });
});
