import { useMemo, useState } from 'react';
import { validateReferenceInput } from '../features/navigation/quran-reference-tool';
import type { NavSection } from '../features/navigation/full-tabs';

export function QuranReferenceExplorer({ onNavigate }: { onNavigate: (page: NavSection) => void }) {
  const [surah, setSurah] = useState('2');
  const [ayah, setAyah] = useState('255');
  const [requested, setRequested] = useState(false);
  const ref = useMemo(() => validateReferenceInput(surah, ayah), [surah, ayah]);
  return <section className="page-content" aria-labelledby="quran-tool-heading">
    <div className="feature-banner"><span className="feature-banner-icon" aria-hidden="true">▣</span><div><h2 id="quran-tool-heading">Find a Qur’an reference</h2><p>Check whether a surah:ayah number is in range, then open its text at Quran.com. This page does not generate verses, translations or tafsir.</p></div></div>
    <form className="reference-form" onSubmit={event => { event.preventDefault(); setRequested(true); }}>
      <div className="reference-form-row"><label>Surah number <input inputMode="numeric" autoComplete="off" maxLength={3} value={surah} aria-invalid={requested && !ref.ok} aria-describedby="quran-reference-result" onChange={e => {setSurah(e.target.value); setRequested(false);}} /></label>
        <label>Ayah number <input inputMode="numeric" autoComplete="off" maxLength={3} value={ayah} aria-invalid={requested && !ref.ok} aria-describedby="quran-reference-result" onChange={e => {setAyah(e.target.value); setRequested(false);}} /></label></div>
      <button type="submit" className="page-primary-btn">Check reference</button>
    </form>
    <div id="quran-reference-result" className="reference-result" role="status" aria-live="polite" aria-atomic="true">
      {requested && (ref.ok ? <><strong>Reference {ref.surah}:{ref.ayah} is within the recorded bounds.</strong><p>This checks the numbers only — not the interpretation or authenticity of anything quoted about the verse.</p><a className="page-primary-link" href={ref.url} target="_blank" rel="noopener noreferrer">Read Qur’an {ref.surah}:{ref.ayah} at Quran.com ↗</a></> : <p>{ref.message}</p>)}
      {!requested && <p>Enter the reference and choose “Check reference” to see a source link.</p>}
    </div>
    <div className="page-split"><article><h3>What this tool can do</h3><p>Check a numbered reference and link you to an external reading site. It does not fetch or store what you read.</p></article><article><h3>What it cannot do</h3><p>Authenticate a translated quotation, interpret a verse, issue a fatwa or guarantee that an external site is error-free.</p></article></div>
    <button type="button" className="page-outline-btn" onClick={() => onNavigate('source-review')}>Open the source-checking checklist ↗</button>
  </section>;
}
