
/** Read only, fixed key inventory. No raw values, sizes, counts or identities exported. */
const courses=["hifz","alim","sanatayn","naazirah","arabic"] as const;
export const LOCAL_RECORDS=[
 ...courses.map(course=>({key:"zakaria_revision_session_v1_"+course,label:"Personal revision: "+course,group:"Encrypted vault eligible",vault:true})),
 {key:"zakaria_dawah_prep_v1",label:"Dawah preparation checklist",group:"Encrypted vault eligible",vault:true},
 {key:"zakaria_dawah_conversation_v1",label:"Private Dawah conversation plan",group:"Encrypted vault eligible",vault:true},
 {key:"zakaria_portable_prayers_v1",label:"Personal dated prayer times (optional backup)",group:"Encrypted vault eligible",vault:true},
 ...courses.map(course=>({key:"zakaria_private_study_checkpoint_v1_"+course,label:"Interrupted draft: "+course,group:"Separate plaintext records",vault:false})),
 {key:"zakaria_personal_hifz_review_v1",label:"Personal Hifz rotation",group:"Separate plaintext records",vault:false},
 {key:"zakaria-ai.study-notebook.v1",label:"Guest study notebook",group:"Separate plaintext records",vault:false},
 {key:"zakaria-ai.daily-dua.preferences.v1",label:"Dua preferences",group:"Separate plaintext records",vault:false},
 {key:"zakaria_quick_pins_v1",label:"Pinned destinations",group:"Navigation and appearance",vault:false},
 {key:"zakaria_quick_recent_v1",label:"Recent destinations",group:"Navigation and appearance",vault:false},
 {key:"zakaria_route_history_opt_in_v1",label:"Direct-page history preference",group:"Navigation and appearance",vault:false},
 {key:"zakaria.theme",label:"Colour theme preference",group:"Navigation and appearance",vault:false}
] as const;
export type LocalPresence="present"|"absent"|"unavailable";
export function readInventory(store:Pick<Storage,"getItem">){
 return LOCAL_RECORDS.map(r=>{
  let presence:LocalPresence="unavailable";
  try{presence=store.getItem(r.key)===null?"absent":"present"}catch{}
  return {label:r.label,group:r.group,vault:r.vault,presence};
 });
}
export function privacyDiagnostic(){
 // Deliberately static: no personal record presence, route history, device ID, or timestamps.
 return ["Zakaria AI — privacy and accessibility review checklist","Independent learning prototype; no account isolation certification.","Check keyboard navigation, zoom, contrast, Arabic text direction and touch controls.","Eight known record types are eligible for the encrypted local backup (the optional prayer timetable is included only when selected); other local data may not be included.","Do not attach private notes, questions, account credentials, prayer schedules or screenshots containing personal information.","Describe the issue in your own words after removing personal details."].join("\n");
}
