import {TARGET_GATES,BASELINE,TARGET} from "../features/rc45/targetPath";
export function RC45ReleasePath(){
 return <section className="rc37-learning-card" aria-labelledby="rc45-target-title">
 <h2 id="rc45-target-title">Major release milestone path</h2>
 <p><strong>Ultimate goals: 100% implementation, 100% verification and 100% launch readiness.</strong> The 85% and 50% allocations below are intermediate checkpoints, not the final release threshold. RC47 reassessed implementation to 76%; RC48 integrated timetable and privacy work brings it to 78%. RC49 added partial staging security evidence. RC50 established the independent build workaround. RC51 full local browser/Node acceptance raised IP to 80%, VP to 72% and LPR to 16%. RC52 advanced IP to 81%. RC59 restores dual-runtime build proof, byte-identical deployment artifacts and passes five new browser suites; IP is 83%, VP remains 72% and LPR is 17%. Authorised feeds, live integration, full current browser acceptance and production sign-off remain outstanding.</p>
 <p>Proposed additional points under the existing rubric, not earned points or a production launch approval. Each requires reviewed evidence on the relevant release. Committee authorisation remains a separate hard gate regardless of the percentage.</p>
 {(["IP","LPR"] as const).map(metric=><details key={metric}><summary>{metric}: {BASELINE[metric]}% → {TARGET[metric]}% · {TARGET[metric]-BASELINE[metric]} points to earn</summary>
 <ul>{TARGET_GATES.filter(g=>g.metric===metric).map(g=><li key={g.id}><strong>{g.title} · up to +{g.points} points</strong><p>{g.evidence}</p><p>Not awarded in this release.</p></li>)}</ul></details>)}
 <p role="note">Critical path: restore reproducible build and browser tests; preserve local data; verify authorised staging identity and source integrity; complete device, privacy and operational review. No official institution endorsement or release permission is implied.</p>
 </section>;
}
