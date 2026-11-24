import {describe,it,expect,vi,afterEach} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {MemoryRouter} from "react-router-dom";
import {RC32EncryptedBackup} from "../../components/RC32EncryptedBackup";
afterEach(()=>vi.unstubAllGlobals());
describe("Encrypted vault interface",()=>{
 it("renders no cloud upload and does not read/write personal records on initial render",()=>{
  const calls:string[]=[];
  vi.stubGlobal("window",{localStorage:{getItem:()=>{calls.push("read");return null},setItem:()=>calls.push("write")}});
  const html=renderToStaticMarkup(createElement(MemoryRouter,{},createElement(RC32EncryptedBackup)));
  expect(html).toContain("Encrypted personal learning backup");
  expect(html).toContain("Encrypt and download");
  expect(html).toContain("Decrypt and preview");
  expect(html).toContain("including personal Salah/prayer timetables");
  expect(calls).toEqual([]);
 });
});
