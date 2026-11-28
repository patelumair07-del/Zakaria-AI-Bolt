export type RoadmapCohort = "original" | "historical" | "additional";
export interface RoadmapFilterRecord {
 id:string;
 title:string;
 category:string;
 detail:string;
 status:string;
 cohort:RoadmapCohort;
 route?:string;
 acceptance?:string;
}
export interface RoadmapFilters {
 term?:string;
 category?:string;
 status?:string;
 cohort?:string;
}
export function filterRoadmapRecords<T extends RoadmapFilterRecord>(
 records:readonly T[],
 filters:RoadmapFilters={}
):T[]{
 const term=(filters.term??"").trim().toLocaleLowerCase("en-GB");
 return records.filter(item=>
  (!filters.cohort||filters.cohort==="all"||item.cohort===filters.cohort)&&
  (!filters.category||filters.category==="all"||item.category===filters.category)&&
  (!filters.status||filters.status==="all"||item.status===filters.status)&&
  (!term||[item.id,item.title,item.category,item.detail,item.route??"",item.acceptance??""]
   .join(" ").toLocaleLowerCase("en-GB").includes(term))
 );
}
