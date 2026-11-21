import { useState } from "react";
import {
  COMMUNITY_INSTITUTIONS, COMMUNITY_TOPICS, prepareCommunityEnquiry,
  type CommunityInstitution, type CommunityTopic,
} from "../features/community/enquiry-builder";

/** Builds an editable enquiry template without transmitting or saving data. */
export function CommunityEnquiryPrep() {
  const [institution,setInstitution]=useState<CommunityInstitution>("zakaria-madrasah");
  const [topic,setTopic]=useState<CommunityTopic>("learning");
  const [status,setStatus]=useState("");
  const [fallback,setFallback]=useState(false);
  const prepared=prepareCommunityEnquiry(institution,topic);
  const copy=async()=>{
    setStatus("");
    setFallback(false);
    try {
      if(!navigator.clipboard?.writeText)throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(prepared.message);
      setStatus("Enquiry questions copied. Check current official contact details before sending.");
    } catch {
      setFallback(true);
      setStatus("Clipboard permission unavailable. Select and copy the text below manually.");
    }
  };
  return <section className="zd-enquiry page-content" aria-labelledby="zd-enquiry-title">
    <p className="full-page-kicker">FAMILIES · LEARNERS · COMMUNITY</p>
    <h2 id="zd-enquiry-title">Prepare a question for a school or the masjid</h2>
    <p>Get suggested questions to ask an institution about its current arrangements. No personal information is needed or sent by this tool.</p>
    <div className="zd-enquiry-controls">
      <label htmlFor="zd-enquiry-institution">Who would you like to ask?</label>
      <select id="zd-enquiry-institution" value={institution} onChange={event=>{
        setInstitution(event.target.value as CommunityInstitution); setStatus(""); setFallback(false);
      }}>{COMMUNITY_INSTITUTIONS.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select>
      <label htmlFor="zd-enquiry-topic">What is your question about?</label>
      <select id="zd-enquiry-topic" value={topic} onChange={event=>{
        setTopic(event.target.value as CommunityTopic); setStatus(""); setFallback(false);
      }}>{COMMUNITY_TOPICS.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select>
    </div>
    <div className="zd-enquiry-result" aria-live="polite">
      <h3>{prepared.heading}</h3>
      <ol>{prepared.questions.map(q=><li key={q}>{q}</li>)}</ol>
      <p className="zd-enquiry-caveat">{prepared.caveat}</p>
      <button type="button" onClick={()=>void copy()}>Copy enquiry questions</button>
    </div>
    {fallback && <div className="zd-enquiry-fallback">
      <label htmlFor="zd-enquiry-copy">Manually copy your message</label>
      <textarea id="zd-enquiry-copy" rows={9} value={prepared.message} readOnly
        onFocus={event=>event.target.select()} />
    </div>}
    <p role="status" aria-live="polite" className="zd-enquiry-status">{status}</p>
    <p className="zd-enquiry-privacy">No accounts, message sending, source claims or browser storage are used. The institution must confirm current facts.</p>
  </section>;
}
