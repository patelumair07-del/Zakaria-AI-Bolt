export const GASHT_VARIANTS={
 preparation:["Confirm local arrangements with the organiser.","Respect household privacy and boundaries.","Do not enter private places without permission."],
 accessibility:["Ask the organiser about accessible routes and facilities.","Plan a comfortable pace and rest opportunities.","Respect anyone who chooses not to participate."],
 followup:["Review the activity privately with the organiser.","Record questions without collecting personal details.","Do not share private conversations without consent."]
} as const;
export type GashtVariant=keyof typeof GASHT_VARIANTS;
export const PACKING_ITEMS=["Suitable clothing","Personal toiletries","Water and food as appropriate","Personal medication if needed","Travel documents if required","Charged phone and emergency contact details","Confirmation of arrangements from the organiser"] as const;
export function agendaDraft(topic:string,questions:string,actions:string){
 if(!topic.trim()||topic.length>120||questions.length>1200||actions.length>1200)throw Error("Enter a topic and keep each note within the limits.");
 return ["Zakaria AI — private Mashwarah preparation","Personal draft only; not an official agenda, appointment or message to an organiser.","Topic: "+topic.trim(),...(questions.trim()?["Questions to discuss:\n"+questions.trim()]:[]),...(actions.trim()?["Possible actions to review:\n"+actions.trim()]:[]),"Confirm details and responsibilities directly with the organiser."].join("\n\n");
}
export function packingDraft(items:readonly boolean[]){
 if(items.length!==PACKING_ITEMS.length||items.some(v=>typeof v!=="boolean"))throw Error("Invalid packing checklist.");
 return ["Zakaria AI — personal Khurooj preparation","Optional checklist only; no travel or participation is confirmed.",...PACKING_ITEMS.map((label,i)=>(items[i]?"[x] ":"[ ] ")+label)].join("\n");
}
