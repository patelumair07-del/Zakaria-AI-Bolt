import { useMemo, useState } from "react";

const OPTIONS = [
  ["zakaria-madrasah", "Zakaria Madrasah"],
  ["zakaria-education", "Zakaria Education Centre"],
  ["rida-boys", "Rida Boys High School"],
  ["rida-girls", "Rida Girls High School"],
  ["rida-nursery", "Rida Early Years Nursery"],
] as const;
const FIELDS = [
  ["entry", "Age range and entry requirements"],
  ["learning", "Learning approach and curriculum"],
  ["timetable", "Timings, attendance and term dates"],
  ["costs", "Fees, funding and additional costs"],
  ["support", "Safeguarding, accessibility and learner support"],
  ["travel", "Location, travel and collection arrangements"],
] as const;
type FieldId = (typeof FIELDS)[number][0];
type Notes = Record<FieldId, string>;
const emptyNotes = (): Notes => ({ entry: "", learning: "", timetable: "", costs: "", support: "", travel: "" });

/** A private, temporary worksheet for comparing information parents verify themselves. */
export function FamilyLearningPlanner() {
  const [first, setFirst] = useState<(typeof OPTIONS)[number][0]>("zakaria-madrasah");
  const [second, setSecond] = useState<(typeof OPTIONS)[number][0]>("rida-boys");
  const [left, setLeft] = useState<Notes>(emptyNotes);
  const [right, setRight] = useState<Notes>(emptyNotes);
  const [checked, setChecked] = useState("");
  const [status, setStatus] = useState("");
  const firstLabel = OPTIONS.find(([id]) => id === first)?.[1] ?? "";
  const secondLabel = OPTIONS.find(([id]) => id === second)?.[1] ?? "";
  const report = useMemo(() => [
    "FAMILY LEARNING COMPARISON",
    "This is my own comparison based on information I have checked. Blank fields are not confirmed.",
    "",
    ...FIELDS.flatMap(([id, label]) => [
      label,
      firstLabel + ": " + (left[id] || "Not checked / not recorded"),
      secondLabel + ": " + (right[id] || "Not checked / not recorded"),
      "",
    ]),
    "Source checked on: " + (checked || "Not recorded"),
    "Verify current details directly with each institution before making a decision.",
  ].join("\n"), [firstLabel, secondLabel, left, right, checked]);
  const copy = async () => {
    setStatus("");
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(report);
      setStatus("Comparison copied. Check that the details and dates are accurate.");
    } catch {
      setStatus("Clipboard unavailable. Select and copy the comparison text below.");
    }
  };
  const reset = () => {
    setLeft(emptyNotes()); setRight(emptyNotes()); setChecked(""); setStatus("");
  };
  return <section className="zd-family-planner page-content" aria-labelledby="zd-family-planner-title">
    <p className="full-page-kicker">A PRACTICAL TOOL FOR PARENTS AND CARERS</p>
    <h2 id="zd-family-planner-title">Compare learning options</h2>
    <p>Use this private worksheet to organise information you obtain directly from schools and learning institutions. Zakaria AI does not fill in or verify these details for you.</p>
    <div className="zd-family-pair">
      <label>First institution
        <select value={first} onChange={event => { setFirst(event.target.value as typeof first); setLeft(emptyNotes()); setStatus(""); }}>
          {OPTIONS.map(([id, label]) => <option value={id} key={id}>{label}</option>)}
        </select>
      </label>
      <label>Second institution
        <select value={second} onChange={event => { setSecond(event.target.value as typeof second); setRight(emptyNotes()); setStatus(""); }}>
          {OPTIONS.map(([id, label]) => <option value={id} key={id}>{label}</option>)}
        </select>
      </label>
    </div>
    {first === second && <p className="zd-family-warning" role="status">Choose two different institutions to make a useful comparison.</p>}
    <div className="zd-family-table">
      {FIELDS.map(([id, label]) => <fieldset className="zd-family-row" key={id}>
        <legend>{label}</legend>
        <label>{firstLabel}
          <textarea rows={2} value={left[id]} onChange={event => { setLeft(old => ({ ...old, [id]: event.target.value })); setStatus(""); }} placeholder="Record what the institution confirmed…" />
        </label>
        <label>{secondLabel}
          <textarea rows={2} value={right[id]} onChange={event => { setRight(old => ({ ...old, [id]: event.target.value })); setStatus(""); }} placeholder="Record what the institution confirmed…" />
        </label>
      </fieldset>)}
    </div>
    <label className="zd-family-date">Date you checked these details
      <input type="date" value={checked} onChange={event => { setChecked(event.target.value); setStatus(""); }} />
    </label>
    <div className="zd-family-actions">
      <button type="button" onClick={() => void copy()} disabled={first === second}>Copy comparison</button>
      <button type="button" className="zd-family-reset" onClick={reset}>Clear notes</button>
    </div>
    <label htmlFor="zd-family-preview">Comparison preview</label>
    <textarea id="zd-family-preview" rows={12} readOnly value={report} onFocus={event => event.currentTarget.select()} />
    <p role="status" aria-live="polite" className="zd-family-status">{status}</p>
    <p className="zd-family-privacy">Your notes stay in this page only. They are not saved to an account, browser storage or a server, and are cleared when you leave. Do not enter sensitive personal information about a child.</p>
  </section>;
}
