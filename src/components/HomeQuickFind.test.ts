import {describe,it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {createElement} from "react";
import {RC31_ROUTE_IDS,VERIFIED_RC31_NATIVE_ROUTES} from "../features/rc32/route-registry";
import {HomeQuickFind,findRC31Routes,RC31_LABELS,RC31_PREVIEW_PATHS} from "./HomeQuickFind";
describe("RC31 Quick Find index, without false parity claims",()=>{
  it("indexes and searches all 24 original routes",()=>{
    expect(findRC31Routes("")).toEqual([...RC31_ROUTE_IDS]);
    expect(findRC31Routes("dawah")).toContain("activities");
    expect(findRC31Routes("fiqh")).toContain("scholar");
    expect(findRC31Routes("revision")).toContain("learning-goals");
    expect(findRC31Routes("STUDENT HIFZ")).toContain("learning-goals");
    expect(findRC31Routes("Dá’wah")).toContain("activities");
    expect(findRC31Routes("Bukhari")).toContain("hadith-guide");
    expect(findRC31Routes("azAN")).toContain("jamaat");
    expect(findRC31Routes("six qualities")).toContain("activities");
  });
  it("marks only known preview destinations",()=>{
    expect(Object.keys(RC31_LABELS).sort()).toEqual([...RC31_ROUTE_IDS].sort());
    expect(Object.keys(RC31_PREVIEW_PATHS).sort()).toEqual(["about","account","activities","chat","daily-deen","deen-tools","duas","explore","hadith-guide","help","home","jamaat","journey","learning-goals","quran-references","salah","scholar","source-review","start-here","surah"]);
    expect(VERIFIED_RC31_NATIVE_ROUTES).toEqual([]);
  });
  it("renders an accessible trigger without changing storage",()=>{
    const html=renderToStaticMarkup(createElement(HomeQuickFind));
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("Quick Find · 24 routes");
  });
});
