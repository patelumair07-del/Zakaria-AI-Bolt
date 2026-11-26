import {TARGET_GATES,BASELINE,TARGET} from "../features/rc45/targetPath";
export function RC45ReleasePath(){
 return <section className="rc37-learning-card" aria-labelledby="rc45-target-title">
 <h2 id="rc45-target-title">Major release milestone path</h2>
 <p><strong>Ultimate goals: 100% implementation, 100% verification and 100% launch readiness.</strong> The prior 85% implementation milestone has been surpassed. The next intermediate targets are 90% implementation and 50% launch readiness. RC64 exact application build, 1,890 tests, signed editorial checks and 336 completed synthetic Chromium assertions support the internal estimates of 87% implementation, 73% verification and 22% launch readiness. Current full browser rerun remains incomplete. Real staging identities, authorised content and publishing, physical devices, protected deployment and institutional sign-off remain outstanding.</p>
 <p>Proposed additional points under the existing rubric, not earned points or a production launch approval. Each requires reviewed evidence on the relevant release. Committee authorisation remains a separate hard gate regardless of the percentage.</p>
 {(["IP","LPR"] as const).map(metric=><details key={metric}><summary>{metric}: {BASELINE[metric]}% → {TARGET[metric]}% · {TARGET[metric]-BASELINE[metric]} points to earn</summary>
 <ul>{TARGET_GATES.filter(g=>g.metric===metric).map(g=><li key={g.id}><strong>{g.title} · up to +{g.points} points</strong><p>{g.evidence}</p><p>Not awarded in this release.</p></li>)}</ul></details>)}
 <p role="note">Critical path: restore reproducible build and browser tests; preserve local data; verify authorised staging identity and source integrity; complete device, privacy and operational review. No official institution endorsement or release permission is implied.</p>
 </section>;
}
