import { useCallback, useEffect, useRef, useState } from "react";
import type { AuthSession } from "../features/account-api";
import {
  getReviewerAccess,
  listReviewProposals,
  recordReviewDecision,
  submitEditorialDraft,
  type ReviewDecision,
  type ReviewProposal,
} from "../features/review-proposals-api";

interface ReviewerWorkspaceProps {
  session: AuthSession;
}

const DECISIONS: Array<{ value: ReviewDecision; label: string }> = [
  { value: "changes_requested", label: "Request changes" },
  { value: "rejected", label: "Reject proposal" },
  { value: "approved_for_editorial_follow_up", label: "Approve for editorial follow-up" },
];

/**
 * Private reviewer queue. Database RLS remains authoritative; this client-side
 * access check only controls the interface and is never treated as permission.
 */
export function ReviewerWorkspace({ session }: ReviewerWorkspaceProps) {
  const [access, setAccess] = useState<"checking" | "allowed" | "denied" | "error">("checking");
  const [items, setItems] = useState<ReviewProposal[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [drafts, setDrafts] = useState<Record<string, { wording: string; rationale: string }>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [offset, setOffset] = useState(0);
  const requestGeneration = useRef(0);

  const refresh = useCallback(async () => {
    const generation = ++requestGeneration.current;
    // Re-check access before showing any previously fetched private excerpts.
    // A manual refresh must not leave a stale queue visible while permission
    // is being revalidated or if that revalidation ultimately fails.
    setAccess("checking");
    setItems([]);
    setNotes({});
    setDrafts({});
    setLoading(true);
    setNotice("");
    try {
      const permitted = await getReviewerAccess(session);
      if (generation !== requestGeneration.current) return;
      if (!permitted) {
        setAccess("denied");
        setItems([]);
        setNotes({});
        setDrafts({});
        return;
      }
      setAccess("allowed");
      const proposals = await listReviewProposals(session, offset);
      if (generation === requestGeneration.current) setItems(proposals);
    } catch (error) {
      // Fail closed: never leave stale proposal data visible after an access or
      // queue refresh failure.
      if (generation === requestGeneration.current) {
        setAccess("error");
        setItems([]);
        setNotes({});
        setDrafts({});
        setNotice(error instanceof Error ? error.message : "The reviewer queue could not be loaded.");
      }
    } finally {
      if (generation === requestGeneration.current) setLoading(false);
    }
  }, [session, offset]);

  useEffect(() => {
    setItems([]);
    setNotes({});
    setDrafts({});
    setNotice("");
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const clearPrivateQueue = () => {
      // Reviewer-submitted excerpts and drafts may contain sensitive details.
      // Invalidate pending responses before clearing all in-memory queue data.
      requestGeneration.current += 1;
      setAccess("checking");
      setItems([]);
      setNotes({});
      setDrafts({});
      setBusyId(null);
      setNotice("Private reviewer data was cleared when leaving the page.");
      setLoading(false);
    };
    const onPageHide = () => clearPrivateQueue();
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        clearPrivateQueue();
        void refresh();
      }
    };
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      requestGeneration.current += 1;
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [refresh]);

  const decide = async (proposal: ReviewProposal, decision: ReviewDecision) => {
    const generation = requestGeneration.current;
    setBusyId(proposal.id);
    setNotice("");
    try {
      await recordReviewDecision(session, proposal.id, decision, notes[proposal.id] ?? "");
      // A page exit or session invalidation must prevent an old action from
      // repopulating private UI after the lifecycle handler has cleared it.
      if (generation !== requestGeneration.current) return;
      setBusyId(null);
      setNotice("Decision recorded in the private review history. This does not publish or approve lesson content.");
      await refresh();
    } catch (error) {
      if (generation === requestGeneration.current) {
        setNotice(error instanceof Error ? error.message : "The decision could not be recorded.");
      }
    } finally {
      if (generation === requestGeneration.current) setBusyId(null);
    }
  };

  const saveDraft = async (proposal: ReviewProposal) => {
    const generation = requestGeneration.current;
    const draft = drafts[proposal.id] ?? { wording: "", rationale: "" };
    setBusyId(proposal.id);
    setNotice("");
    try {
      await submitEditorialDraft(session, proposal.id, draft.wording, draft.rationale);
      if (generation !== requestGeneration.current) return;
      setDrafts((current) => ({ ...current, [proposal.id]: { wording: "", rationale: "" } }));
      setBusyId(null);
      setNotice("Editorial suggestion saved privately. It has not changed the answer or published any content.");
      await refresh();
    } catch (error) {
      if (generation === requestGeneration.current) {
        setNotice(error instanceof Error ? error.message : "The editorial suggestion could not be saved.");
      }
    } finally {
      if (generation === requestGeneration.current) setBusyId(null);
    }
  };

  return (
    <section className="reviewer-workspace" aria-labelledby="reviewer-workspace-title">
      <h2 id="reviewer-workspace-title">Private reviewer workspace</h2>
      <p>Access is checked against the account's reviewer record. Database permissions remain the final authority. Decisions and suggested wording never publish content automatically.</p>
      {access === "checking" && <p role="status">Checking reviewer access…</p>}
      {access === "denied" && <p>This account does not currently have reviewer access.</p>}
      {access === "error" && <p role="status">Reviewer access could not be confirmed. No queue data is shown.</p>}
      {access === "allowed" && (
        <>
          <div className="reviewer-workspace-toolbar">
            <p>Showing proposals {items.length ? offset + 1 : 0}–{offset + items.length} · page size 50</p>
            <div className="reviewer-workspace-pagination">
              <button type="button" onClick={() => setOffset((current) => Math.max(0, current - 50))} disabled={loading || busyId !== null || offset === 0}>Previous</button>
              <button type="button" onClick={() => setOffset((current) => current + 50)} disabled={loading || busyId !== null || items.length < 50}>Next</button>
              <button type="button" onClick={() => void refresh()} disabled={loading || busyId !== null}>Refresh</button>
            </div>
          </div>
          {loading && <p role="status">Loading private proposals…</p>}
          {!loading && items.length === 0 && <p>No proposals are currently available on this page.</p>}
          {items.map((proposal) => {
            const draft = drafts[proposal.id] ?? { wording: "", rationale: "" };
            return (
              <article className="reviewer-proposal" key={proposal.id}>
                <p><strong>{proposal.category.replaceAll("_", " ")}</strong> · {new Date(proposal.created_at).toLocaleString("en-GB")}</p>
                <h3>Submitted answer excerpt</h3>
                <blockquote>{proposal.answer_excerpt}</blockquote>
                {proposal.source_reference && <p>Source reference: {proposal.source_reference}</p>}
                {proposal.source_url && <p><a href={proposal.source_url} target="_blank" rel="noopener noreferrer">Open submitted source (external)</a></p>}
                {proposal.reviewer_note && <p><strong>Submitter note:</strong> {proposal.reviewer_note}</p>}
                {proposal.suggested_correction && <p><strong>Suggested correction:</strong> {proposal.suggested_correction}</p>}
                <p>{proposal.answer_review_actions.length} recorded decision{proposal.answer_review_actions.length === 1 ? "" : "s"} · {proposal.answer_review_edit_drafts.length} editorial draft{proposal.answer_review_edit_drafts.length === 1 ? "" : "s"}</p>
                {proposal.answer_review_actions.map((action) => (
                  <p key={action.id}><small>{action.decision.replaceAll("_", " ")} · {new Date(action.created_at).toLocaleString("en-GB")}{action.reviewer_note ? ` · ${action.reviewer_note}` : ""}</small></p>
                ))}
                {proposal.answer_review_edit_drafts.map((edit) => (
                  <details key={edit.id}>
                    <summary>Earlier editorial suggestion · {new Date(edit.created_at).toLocaleString("en-GB")}</summary>
                    <p>{edit.proposed_text}</p>
                    {edit.rationale && <p><strong>Rationale:</strong> {edit.rationale}</p>}
                  </details>
                ))}
                <label>
                  Reviewer note
                  <textarea rows={2} maxLength={1000} value={notes[proposal.id] ?? ""} onChange={(event) => setNotes((current) => ({ ...current, [proposal.id]: event.target.value }))} />
                </label>
                <div className="reviewer-decision-actions">
                  {DECISIONS.map((decision) => (
                    <button key={decision.value} type="button" disabled={busyId !== null} onClick={() => void decide(proposal, decision.value)}>
                      {busyId === proposal.id ? "Saving…" : decision.label}
                    </button>
                  ))}
                </div>
                <details>
                  <summary>Suggest revised wording (private draft)</summary>
                  <label>
                    Proposed wording
                    <textarea rows={4} minLength={20} maxLength={5000} value={draft.wording} onChange={(event) => setDrafts((current) => ({ ...current, [proposal.id]: { ...draft, wording: event.target.value } }))} />
                  </label>
                  <label>
                    Editorial rationale
                    <textarea rows={2} maxLength={1500} value={draft.rationale} onChange={(event) => setDrafts((current) => ({ ...current, [proposal.id]: { ...draft, rationale: event.target.value } }))} />
                  </label>
                  <button type="button" disabled={busyId !== null || draft.wording.trim().length < 20} onClick={() => void saveDraft(proposal)}>
                    {busyId === proposal.id ? "Saving…" : "Save private suggestion"}
                  </button>
                </details>
              </article>
            );
          })}
        </>
      )}
      <p role="status" aria-live="polite">{notice}</p>
      <p><small>Reviewer access does not prove a person's scholarly qualification. Personal rulings, safeguarding matters and disputed religious questions must follow the approved escalation process. This workspace is not a public moderation or publishing tool.</small></p>
    </section>
  );
}
