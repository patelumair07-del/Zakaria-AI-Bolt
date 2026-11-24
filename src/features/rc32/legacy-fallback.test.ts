import {describe,it,expect} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {MemoryRouter} from "react-router-dom";
import {RC31_ROUTE_IDS} from "./route-registry";
import {RC31FallbackLauncher,ORIGINAL_RC31_SHA256,ORIGINAL_RC31_BYTES,isVerifiedRC31} from "../../components/RC31FallbackLauncher";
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

describe("RC34 fallback routing without unverified execution",()=>{
 it.each(RC31_ROUTE_IDS)("retains the requested destination %s and exposes all route links",(id)=>{
  const html=renderToStaticMarkup(createElement(MemoryRouter,{initialEntries:["/legacy-fallback?route="+id]},createElement(RC31FallbackLauncher)));
  expect(html).toContain("Requested original destination: <strong>"+id+"</strong>");
  for(const route of RC31_ROUTE_IDS)expect(html).toContain('href="/legacy-fallback?route='+route+'"');
  expect(html).not.toContain("<iframe");
 });
 it("rejects an unrecognised route parameter and defaults to home",()=>{
  const html=renderToStaticMarkup(createElement(MemoryRouter,{initialEntries:["/legacy-fallback?route=https://example.com"]},createElement(RC31FallbackLauncher)));
  expect(html).toContain("Requested original destination: <strong>home</strong>");
  expect(html).not.toContain("<iframe");
 });
});
