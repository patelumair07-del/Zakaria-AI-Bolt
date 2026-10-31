import { useState } from 'react';
import { EMPTY_REFLECTION, REFLECTION_PROMPTS, formatReflectionText, reflectionExportFilename, updateReflectionDraft, updateReflectionPrompt, type ReflectionDraft } from '../features/daily-deen/reflection-draft';

/** Draft is in App memory to survive tab changes; never stored on disk or sent. */
export function PrivateReflectionWorkspace({ reflection, onReflectionChange }: {
  reflection: ReflectionDraft; onReflectionChange: (next: ReflectionDraft) => void;
}) {
  const [notice, setNotice] = useState('');
  const reset = () => { onReflectionChange(EMPTY_REFLECTION); setNotice('Reflection cleared from this session.'); };
  const copy = async () => {
    if (!reflection.draft.trim()) { setNotice('Write something first, or leave this blank.'); return; }
    try {
      if (!navigator.clipboard?.writeText || !window.isSecureContext) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(formatReflectionText(reflection));
      setNotice('Copied by your choice. This may remain in your device clipboard; clear it afterwards if private.');
    } catch { setNotice('Clipboard unavailable. Nothing was sent; you can manually select your text.'); }
  };
  const download = () => {
    if (!reflection.draft.trim()) { setNotice('Write something first, or leave this blank.'); return; }
    // Download is user-initiated and creates an unencrypted local file; no API call.
    const blob = new Blob([formatReflectionText(reflection)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = reflectionExportFilename(new Date());
    try {
      link.click();
      setNotice('Text export requested. The downloaded file is NOT encrypted: store or delete it carefully.');
    } finally { window.setTimeout(() => URL.revokeObjectURL(url), 1000); }
  };
  return <section className="v104-workspace" aria-labelledby="v104-reflection-heading">
    <p className="full-page-kicker">Private, optional practice</p>
    <h3 id="v104-reflection-heading">My reflection space</h3>
    <p>Write about the linked references above. Your words stay in this browser tab’s temporary memory when you switch pages. They are not uploaded or automatically saved. Leaving or refreshing this website, closing the tab, or changing accounts clears the draft, including when a browser restores it from Back/Forward history. Please avoid personal secrets.</p>
    <label className="v104-field-label" htmlFor="v104-reflection-prompt">Reflection prompt</label>
    <select id="v104-reflection-prompt" value={reflection.prompt} onChange={event => { onReflectionChange(updateReflectionPrompt(reflection, Number(event.target.value))); setNotice(''); }}>
      {REFLECTION_PROMPTS.map((item, index) => <option key={index} value={index}>{item}</option>)}
    </select>
    <label className="v104-field-label" htmlFor="v104-reflection-draft">Your private thoughts (optional)</label>
    <textarea id="v104-reflection-draft" rows={5} maxLength={2000} placeholder="Write here if it helps. No account required." value={reflection.draft} onChange={event => { onReflectionChange(updateReflectionDraft(reflection, event.target.value)); setNotice(''); }} />
    <div className="page-actions">
      <button className="page-primary-btn" type="button" onClick={copy}>Copy by choice</button>
      <button className="page-outline-btn" type="button" onClick={download}>Download .txt</button>
      <button className="page-outline-btn" type="button" onClick={reset}>Clear reflection</button>
    </div>
    <p className="v104-small" role="status" aria-live="polite">{notice || `${reflection.draft.length}/2000 characters · no auto-save · private exports are unencrypted`}</p>
  </section>;
}
