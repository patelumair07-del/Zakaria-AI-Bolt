import {hifzRound,courseRound} from "../rc54/reviewSession";
import type {ResolveRound} from "./portfolio.mjs";
export const resolveReviewRound:ResolveRound=target=>target.course==="hifz"
 ?hifzRound(String(target.surah),String(target.start),String(target.end),target.stage)
 :courseRound(target.course);
