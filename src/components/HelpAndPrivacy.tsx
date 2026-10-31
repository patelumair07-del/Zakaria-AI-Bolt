import { ACCOUNT_DELETION_RETENTION_NOTICE } from "../features/account-deletion-messages";
import type { NavSection } from '../features/navigation/full-tabs';
const QA = [
 { question: 'Is Zakaria AI officially run by the mosque?', answer: 'No. It is an independent educational project unless an official organisation explicitly approves and confirms its involvement.' },
 { question: 'Does this replace a qualified scholar?', answer: 'No. Questions about rulings, personal circumstances or disputed issues should go to a qualified scholar.' },
 { question: 'Why are prayer times sometimes unavailable?', answer: 'The app shows local timetable data only when a configured source passes date and validation checks. Unavailable is safer than an invented congregation time.' },
 { question: 'Are my earlier messages always shared?', answer: 'No. Sharing earlier chat context is off by default. The Chat screen offers an explicit choice; the current message can still be transmitted to the app server when you send it.' },
 { question: 'What do local notebooks and journey steps store?', answer: 'The Study Notebook uses browser local storage, which is not encrypted. The Journey checklist is session-only and not uploaded. Do not save sensitive information.' },
 { question: 'What happens to my private reflections?', answer: 'Reflection drafts are held only in this open browser tab’s memory across page switches. Refreshing, navigating away from this website, or changing accounts clears them, including when a browser restores a page from its Back/Forward cache. Switching between the seven Zakaria AI pages keeps them. Copying or downloading happens only when you choose it; exported .txt files are not encrypted.' },
 { question: 'What happens to a password-reset link if I leave?', answer: 'Recovery tokens and password or account-deletion fields are cleared from the app when you leave this website or restore it from Back/Forward history. You may need to request a new reset email. Your browser or password manager can independently retain or autofill values.' },
 { question: 'Does deleting my account erase every copy of my data?', answer: ACCOUNT_DELETION_RETENTION_NOTICE },
 { question: 'Why can the AI be unavailable?', answer: 'Production mode deliberately shows a failure instead of a fabricated live answer when the provider or required server configuration is missing.' },
] as const;
export function HelpAndPrivacy({ onNavigate }: { onNavigate: (page: NavSection) => void }) {
 return <section className="page-content" aria-labelledby="help-heading">
  <div className="feature-banner"><span className="feature-banner-icon" aria-hidden="true">ⓘ</span><div><h2 id="help-heading">Clear answers about this companion</h2><p>How sources, privacy, local information and independent scholarly review work.</p></div></div>
  <div className="help-questions">{QA.map((item,i)=><details key={item.question} open={i===0}><summary>{item.question}</summary><p>{item.answer}</p></details>)}</div>
  <div className="page-bottom-note"><h3>Where to go next</h3><div className="page-actions"><button className="page-outline-btn" type="button" onClick={() => onNavigate('source-review')}>Source Checker ↗</button><button className="page-outline-btn" type="button" onClick={() => onNavigate('scholar')}>Ask a Scholar ↗</button><button className="page-outline-btn" type="button" onClick={() => onNavigate('account')}>Account & Privacy ↗</button></div></div>
 </section>;
}
