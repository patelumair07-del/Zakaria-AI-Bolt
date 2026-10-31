import {describe,expect,it} from "vitest";
import {freshStudentSession,freshStudentSessions,resetStudentSession,studyStepsCompleted,updateStudentSession} from "./session-progress";

describe("v155 private per-course study state",()=>{
  it("starts four independent zero-progress sessions",()=>{
    const sessions=freshStudentSessions();
    expect(Object.keys(sessions)).toHaveLength(4);
    expect(studyStepsCompleted(sessions.hifz)).toBe(0);
    expect(sessions.hifz.completed).not.toBe(sessions.alim.completed);
  });
  it("keeps Hifz and Alimiyyah checklists separate",()=>{
    const a=updateStudentSession(freshStudentSessions(),"hifz",s=>({...s,completed:[true,false,false]}));
    const b=updateStudentSession(a,"alim",s=>({...s,completed:[true,true,false]}));
    expect(studyStepsCompleted(b.hifz)).toBe(1);
    expect(studyStepsCompleted(b.alim)).toBe(2);
    expect(studyStepsCompleted(b.sanatayn)).toBe(0);
  });
  it("never mutates the earlier state object",()=>{
    const old=freshStudentSessions();
    const next=updateStudentSession(old,"hifz",s=>({...s,reference:"my private lesson"}));
    expect(old.hifz.reference).toBe("");
    expect(next.hifz.reference).toBe("my private lesson");
  });
  it("preserves flashcards independently",()=>{
    const next=updateStudentSession(freshStudentSessions(),"foundations",s=>({...s,cardDecisions:["again",null,null],cardIndex:1}));
    expect(next.foundations.cardDecisions).toEqual(["again",null,null]);
    expect(next.hifz.cardDecisions).toEqual([null,null,null]);
  });
  it("resets one course without clearing another",()=>{
    let sessions=freshStudentSessions();
    sessions=updateStudentSession(sessions,"sanatayn",s=>({...s,reference:"class work"}));
    sessions=updateStudentSession(sessions,"hifz",s=>({...s,completed:[true,true,true]}));
    sessions=resetStudentSession(sessions,"hifz");
    expect(studyStepsCompleted(sessions.hifz)).toBe(0);
    expect(sessions.sanatayn.reference).toBe("class work");
  });
  it("clears a course reference and revision state on explicit reset",()=>{
    const sessions=updateStudentSession(freshStudentSessions(),"hifz",s=>({...s,reference:"surah",cardDecisions:["comfortable",null,null]}));
    expect(resetStudentSession(sessions,"hifz")).toEqual({...sessions,hifz:freshStudentSession()});
  });
  it("never conflates progress count with flashcard confidence",()=>{
    const sessions=updateStudentSession(freshStudentSessions(),"hifz",s=>({...s,cardDecisions:["comfortable","comfortable","comfortable"]}));
    expect(studyStepsCompleted(sessions.hifz)).toBe(0);
  });
  it("creates new clean memory on a new mount",()=>{
    const old=updateStudentSession(freshStudentSessions(),"alim",s=>({...s,reference:"private"}));
    const reinitialised=freshStudentSessions();
    expect(old.alim.reference).toBe("private");
    expect(reinitialised.alim.reference).toBe("");
  });
});
