import type {NotebookItem} from "../rc38/notebook";
export type RedactionDraft={title:string;answer:string;reference:string};
export function redactionDraft(note:NotebookItem):RedactionDraft{return {title:note.title,answer:note.answer,reference:note.sourceReference??""}}
export function redactLiteral(draft:RedactionDraft,term:string):RedactionDraft{
 if(!term.trim()||term.length>250)throw Error("Enter exact text to remove (1–250 characters).");
 const remove=(s:string)=>s.split(term).join("[removed]");
 return {title:remove(draft.title),answer:remove(draft.answer),reference:remove(draft.reference)};
}
export function redactedText(draft:RedactionDraft){
 if(draft.title.length>2500||draft.answer.length>25000||draft.reference.length>2500||!draft.answer.trim())throw Error("Review the redacted text before exporting.");
 return ["Zakaria AI — user-reviewed learning excerpt","Personal notes only; not authenticated religious guidance or a teacher assessment.","Title: "+draft.title,"Reference: "+(draft.reference||"Omitted"),"Note:",draft.answer].join("\n\n");
}
