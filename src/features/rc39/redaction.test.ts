
import {describe,it,expect} from "vitest";
import {redactionDraft,redactLiteral,redactedText} from "./redaction";
const original={id:"private-id",title:"Test student",answer:"Test student [literal] shared a note.",sourceReference:"Test student",source:{secret:"hidden metadata"},addedAt:123456,checkedByUser:true};
describe("Selective notebook export",()=>{
 it("copies visible fields only and excludes metadata",()=>{const text=redactedText(redactionDraft(original));expect(text).not.toContain("private-id");expect(text).not.toContain("hidden metadata");expect(text).not.toContain("123456")});
 it("removes literal text in all fields without changing original",()=>{const draft=redactLiteral(redactionDraft(original),"Test student");expect(redactedText(draft)).not.toContain("Test student");expect(original.title).toBe("Test student");expect(draft.reference).toBe("[removed]")});
 it("treats regex characters as literal text",()=>{expect(redactLiteral(redactionDraft(original),"[literal]").answer).toBe("Test student [removed] shared a note.")});
 it("rejects empty and oversized removal terms",()=>{expect(()=>redactLiteral(redactionDraft(original)," ")).toThrow();expect(()=>redactLiteral(redactionDraft(original),"x".repeat(251))).toThrow()});
 it("rejects empty or oversized export body",()=>{expect(()=>redactedText({title:"",answer:"",reference:""})).toThrow();expect(()=>redactedText({title:"",answer:"x".repeat(25001),reference:""})).toThrow()});
});
