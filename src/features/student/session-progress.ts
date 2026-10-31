/** v155 — independent, private-in-memory course sessions. Never synced or graded. */
import {STUDENT_TRACKS, type ReviewDecision, type StudentTrack} from "./study-hub.ts";
export type StudentSession = {
  completed: boolean[];
  reference: string;
  flashcardVisible: boolean;
  cardIndex: number;
  cardDecisions: (ReviewDecision | null)[];
  reviewFinished: boolean;
};
export type StudentSessions = Record<StudentTrack, StudentSession>;
export function freshStudentSession(): StudentSession {
  return {completed:[false,false,false],reference:"",flashcardVisible:false,cardIndex:0,
          cardDecisions:[null,null,null],reviewFinished:false};
}
export function freshStudentSessions(): StudentSessions {
  return Object.fromEntries(STUDENT_TRACKS.map(track=>[track.id,freshStudentSession()])) as StudentSessions;
}
export function updateStudentSession(
  current: StudentSessions, track: StudentTrack,
  transform: (session: StudentSession)=>StudentSession
): StudentSessions {
  return {...current,[track]:transform(current[track])};
}
export function resetStudentSession(current:StudentSessions, track:StudentTrack):StudentSessions {
  return {...current,[track]:freshStudentSession()};
}
export function studyStepsCompleted(session:StudentSession):number {
  return session.completed.filter(Boolean).length;
}
