import { useCallback, useEffect, useMemo, useState } from "react";
import type { AuthSession } from "../features/account-api";
import {
  getReviewerAccess,
  listReviewProposals,
  recordReviewDecision,
  submitEditorialDraft,
  type ReviewDecision,
  type ReviewProposal,
} from "../features/review-proposals-api";

interface ReviewerQueueProps { session: AuthSession }

const DECISION_LABELS: Record<ReviewDecision, string> = {
  approved_for_editorial_follow_up: "Approved for editorial follow-up",
  rejected: "Rejected",
  changes_requested: "Changes requested",
};
const CATEGORY_LABELS: Record<ReviewProposal["category"], string> = {
  accuracy: "Potentially inaccurate or unsupported",
  citation: "Qur’an or hadith reference needs checking",
  personal_ruling: "May be a personal fatwa or sensitive ruling",
  safeguarding: "Safeguarding or harmful advice concern",
  local_information: "Unverified Zakaria Masjid information",
  other: "Other concern",
};
function latestAction(proposal: ReviewProposal) {
  return [...proposal.answer_review_actions].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0];
}

export function ReviewerQueue({ session }: ReviewerQueueProps) {
  const [isReviewer, setIsReviewer] = useState(false);
  const [checkedMembership, setCheckedMembership] = useState(false);
  const [checkedUserId, setCheckedUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [proposals, setProposals] = useState<ReviewProposal[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [editText, setEditText] = useState<Record<string, string>>({});
  const [editRationale, setEditRationale] = useState<Record<string, string>>({});
  const [reviewFilter, setReviewFilter] = useState<"all" | "pending" | "decided">("all");
  const [busyProposalId, setBusyProposalId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try { const firstPage = await listReviewProposals(session); setProposals(firstPage); setHasMore(firstPage.length === 50); }
    catch (err) { setError(err instanceof Error ? err.message : "The review queue is unavailable."); }
    finally { setLoading(false); }
  }, [session]);

  useEffect(() => {
    let active = true;
    setCheckedMembership(false);
    setCheckedUserId(null);
    setIsReviewer(false);
    void getReviewerAccess(session).then((allowed) => {
      if (!active) return;
      setIsReviewer(allowed);
      setCheckedUserId(session.user.id);
      setCheckedMembership(true);
      // A non-reviewer can see only their own submissions through RLS, so load
      // history for ordinary users too. The reviewer-wide list remains server-gated.
      void refresh();
    }).catch(() => {
      if (active) {
        setIsReviewer(false);
        setCheckedUserId(session.user.id);
        setCheckedMembership(true);
      }
      // Fail closed: membership lookup errors never grant queue access.
    });
    return () => { active = false; };
  }, [session, refresh]);

  const loadMore = useCallback(async () => {
    if (loading || loadingMore || !hasMore) return;
    setLoadingMore(true); setError("");
    try {
      const nextPage = await listReviewProposals(session, proposals.length);
      setProposals((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...nextPage.filter((item) => !seen.has(item.id))];
      });
      setHasMore(nextPage.length === 50);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not load older reports."); }
    finally { setLoadingMore(false); }
  }, [session, proposals.length, loading, loadingMore, hasMore]);

  const pendingCount = useMemo(() => proposals.filter((item) => { const action = latestAction(item); return !action || action.decision === "changes_requested"; }).length, [proposals]);
  const visibleProposals = useMemo(() => proposals.filter((proposal) => {
    if (reviewFilter === "all") return true;
    const action = latestAction(proposal);
    const pending = !action || action.decision === "changes_requested";
    return reviewFilter === "pending" ? pending : !pending;
  }), [proposals, reviewFilter]);
  const decide = useCallback(async (proposal: ReviewProposal, decision: ReviewDecision) => {
    setBusyProposalId(proposal.id); setError(""); setNotice("");
    try {
      await recordReviewDecision(session, proposal.id, decision, notes[proposal.id] ?? "");
      setNotice(`${DECISION_LABELS[decision]} recorded. This decision does not publish or change any answer.`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The review decision could not be recorded.");
    } finally { setBusyProposalId(null); }
  }, [session, notes, refresh]);

  const proposeEdit = useCallback(async (proposal: ReviewProposal) => {
    if (!window.confirm("Submit this private editorial suggestion? It cannot be edited or deleted, and it will NOT publish or replace the AI answer.")) return;
    setBusyProposalId(proposal.id); setError(""); setNotice("");
    try {
      await submitEditorialDraft(session, proposal.id, editText[proposal.id] ?? "", editRationale[proposal.id] ?? "");
      setEditText((current) => ({ ...current, [proposal.id]: "" }));
      setEditRationale((current) => ({ ...current, [proposal.id]: "" }));
      setNotice("Private editorial draft recorded. Nothing was published or changed in the chatbot.");
      await refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "The draft could not be saved."); }
    finally { setBusyProposalId(null); }
  }, [session, editText, editRationale, refresh]);

  // Avoid rendering stale reviewer data for even one render after an account switch.
  if (!checkedMembership || checkedUserId !== session.user.id) return null;

  if (!isReviewer) {
    const ownProposals = proposals.filter((proposal) => proposal.submitted_by === session.user.id);
    return <section className="reviewer-queue" aria-labelledby="my-review-history-heading">
      <div className="reviewer-queue-heading-row">
        <div>
          <h3 id="my-review-history-heading">My answer feedback</h3>
          <p>Only reports submitted by this account are shown here. Review decisions are for editorial follow-up and do not publish or change assistant answers.</p>
        </div>
      </div>
      <div className="reviewer-queue-actions">
        <button type="button" className="account-secondary" onClick={() => void refresh()} disabled={loading || loadingMore}>{loading ? "Refreshing…" : "Refresh my reports"}</button>
      </div>
      {error && <p className="account-error" role="alert">{error}</p>}
      {!loading && !error && ownProposals.length === 0 && <p className="account-footnote">You have not submitted any answer feedback yet.</p>}
      <div className="reviewer-proposal-list">
        {ownProposals.map((proposal) => {
          const latest = latestAction(proposal);
          return <article className="reviewer-proposal" key={proposal.id}>
            <div className="reviewer-proposal-topline">
              <strong>{CATEGORY_LABELS[proposal.category]}</strong>
              <span>{new Date(proposal.created_at).toLocaleString()}</span>
            </div>
            <h4>Your reported answer</h4>
            <p className="reviewer-proposal-body">{proposal.answer_excerpt}</p>
            {proposal.suggested_correction && <><h4>Your suggested correction (not published)</h4><p className="reviewer-proposal-body">{proposal.suggested_correction}</p></>}
            {latest ? <div className="reviewer-latest-decision"><strong>Latest status: {DECISION_LABELS[latest.decision]}</strong><span>{new Date(latest.created_at).toLocaleString()}</span>{latest.reviewer_note && <p>{latest.reviewer_note}</p>}</div> : <p className="account-footnote">Status: submitted and awaiting reviewer action.</p>}
            <p className="account-footnote">This report is private to your account and authorised reviewers. Nothing is published automatically.</p>
          </article>;
        })}
      </div>
      {hasMore && <button type="button" className="account-secondary" onClick={() => void loadMore()} disabled={loading || loadingMore}>{loadingMore ? "Loading older reports…" : "Load older reports"}</button>}
    </section>;
  }

  return <section className="reviewer-queue" aria-labelledby="reviewer-queue-heading">
    <div className="reviewer-queue-heading-row">
      <div>
        <h3 id="reviewer-queue-heading">Answer review queue</h3>
        <p>Private, permission-controlled proposals. Decisions are recorded for editorial follow-up only.</p>
      </div>
      <span className="reviewer-queue-count" aria-label={`${pendingCount} pending proposals among ${proposals.length} loaded reports`}>{pendingCount} pending in loaded reports</span>
    </div>
    <div className="reviewer-queue-actions">
      <button type="button" className="account-secondary" onClick={() => void refresh()} disabled={loading || loadingMore}>{loading ? "Refreshing…" : "Refresh queue"}</button>
    </div>
    <label htmlFor="review-queue-filter">Show reports</label>
    <select id="review-queue-filter" value={reviewFilter} onChange={(event) => setReviewFilter(event.target.value as "all" | "pending" | "decided")}>
      <option value="all">All loaded reports</option>
      <option value="pending">Pending or changes requested</option>
      <option value="decided">Approved or rejected</option>
    </select>
    <p className="account-footnote" role="status">Showing {visibleProposals.length} of {proposals.length} loaded reports for this filter.</p>
    {error && <p className="account-error" role="alert">{error}</p>}
    {notice && <p className="account-message" role="status">{notice}</p>}
    {!loading && !error && proposals.length === 0 && <p className="account-footnote">There are no proposals in the queue yet.</p>}
    <div className="reviewer-proposal-list">
      {visibleProposals.map((proposal) => {
        const latest = latestAction(proposal);
        const busy = busyProposalId === proposal.id;
        return <article className="reviewer-proposal" key={proposal.id}>
          <div className="reviewer-proposal-topline">
            <strong>{CATEGORY_LABELS[proposal.category]}</strong>
            <span>{new Date(proposal.created_at).toLocaleString()}</span>
          </div>
          <p className="reviewer-proposal-meta">Proposal {proposal.id.slice(0, 8)} · Submitter {proposal.submitted_by.slice(0, 8)}</p>
          <h4>Answer excerpt</h4>
          <p className="reviewer-proposal-body">{proposal.answer_excerpt}</p>
          {proposal.source_reference && <p className="reviewer-proposal-meta">Source: {proposal.source_reference} {proposal.source_url ? <a href={proposal.source_url} target="_blank" rel="noopener noreferrer">Open retrieved source</a> : null}</p>}
          {proposal.reviewer_note && <><h4>Submitter’s note</h4><p className="reviewer-proposal-body">{proposal.reviewer_note}</p></>}
          {proposal.suggested_correction && <><h4>Suggested correction (unapproved)</h4><p className="reviewer-proposal-body">{proposal.suggested_correction}</p></>}
          {latest && <div className="reviewer-latest-decision"><strong>Latest decision: {DECISION_LABELS[latest.decision]}</strong><span>{new Date(latest.created_at).toLocaleString()}</span>{latest.reviewer_note && <p>{latest.reviewer_note}</p>}</div>}
          <details className="reviewer-edit-draft-panel">
            <summary>Suggest corrected wording (private reviewer draft)</summary>
            <p className="account-footnote">Only an administrator-approved reviewer may propose revisions for someone else's report. Suggestions are append-only and never become answers, public content, mosque notices, or religious rulings without independent approval.</p>
            {proposal.answer_review_edit_drafts.length > 0 && <div className="reviewer-edit-history">
              <h4>Previous private editorial drafts ({proposal.answer_review_edit_drafts.length})</h4>
              {[...proposal.answer_review_edit_drafts].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).map((edit) => (
                <details key={edit.id}>
                  <summary>Draft saved {new Date(edit.created_at).toLocaleString()} · reviewer {edit.reviewer_id?.slice(0, 8) ?? "deleted account"}</summary>
                  <p className="reviewer-proposal-body" dir="auto">{edit.proposed_text}</p>
                  {edit.rationale && <p className="reviewer-proposal-body" dir="auto">Reason: {edit.rationale}</p>}
                </details>
              ))}
            </div>}
            {proposal.submitted_by === session.user.id ? <p className="account-footnote">You cannot review your own submission.</p> : <>
              <label htmlFor={`edit-proposed-${proposal.id}`}>Suggested corrected answer (20–5,000 characters, unpublished)</label>
              <textarea id={`edit-proposed-${proposal.id}`} rows={5} minLength={20} maxLength={5000} value={editText[proposal.id] ?? ""} onChange={(event) => setEditText((current) => ({ ...current, [proposal.id]: event.target.value }))} disabled={busy} dir="auto" />
              <label htmlFor={`edit-rationale-${proposal.id}`}>Reason and source-checking notes (up to 1,500 characters)</label>
              <textarea id={`edit-rationale-${proposal.id}`} rows={2} maxLength={1500} value={editRationale[proposal.id] ?? ""} onChange={(event) => setEditRationale((current) => ({ ...current, [proposal.id]: event.target.value }))} disabled={busy} />
              <button type="button" className="account-secondary" onClick={() => void proposeEdit(proposal)} disabled={busy || (editText[proposal.id] ?? "").trim().length < 20}>Save private editorial draft</button>
            </>}
          </details>
          <label htmlFor={`review-note-${proposal.id}`}>Reviewer note (optional)</label>
          <textarea id={`review-note-${proposal.id}`} rows={2} maxLength={1000} value={notes[proposal.id] ?? ""} onChange={(event) => setNotes((current) => ({ ...current, [proposal.id]: event.target.value }))} placeholder="Record what was checked or what remains to do." disabled={busy} />
          <div className="reviewer-decision-buttons">
            <button type="button" className="account-primary" onClick={() => void decide(proposal, "approved_for_editorial_follow_up")} disabled={busy}>{busy ? "Saving…" : "Approve for editorial follow-up"}</button>
            <button type="button" className="account-secondary" onClick={() => void decide(proposal, "changes_requested")} disabled={busy}>Request changes</button>
            <button type="button" className="account-secondary" onClick={() => void decide(proposal, "rejected")} disabled={busy}>Reject</button>
          </div>
          <p className="account-footnote">A decision is an append-only review record. It never changes the live assistant, mosque knowledge, or published content.</p>
        </article>;
      })}
    </div>
    {hasMore && <button type="button" className="account-secondary" onClick={() => void loadMore()} disabled={loading || loadingMore}>{loadingMore ? "Loading older reports…" : "Load older reports"}</button>}
    {proposals.length > 0 && <p className="account-footnote">Showing {proposals.length} most recent reports loaded. Older reports can be retrieved in batches of 50. The pending count includes loaded reports only.</p>}
  </section>;
}
