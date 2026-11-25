export type GuideResult={status:"invalid"|"matched"|"unmatched";ids:string[];message:string};
export function guide(question:unknown):GuideResult;
