import { useRef, useState } from "react";
import { getShareableDemoUrl, makeWhatsAppDemoMessage } from "../features/sharing/public-demo-url";

/**
 * A consent-first helper for sharing a published demo.
 * Never implies that URL validation guarantees the deployment is public.
 */
export function ShareDemo() {
  const candidate = getShareableDemoUrl(typeof window === "undefined" ? "" : window.location.href);
  const [verified, setVerified] = useState(false);
  const [status, setStatus] = useState("");
  const [manualCopy, setManualCopy] = useState("");
  const manualRef = useRef<HTMLTextAreaElement>(null);

  const copy = async (message: string, label: string, testingOnly = false) => {
    if (!candidate.ok || (!verified && !testingOnly)) return;
    setManualCopy("");
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(message);
      setStatus(testingOnly ? "Link copied for testing only. Open it in a private/incognito window and check access before sharing." : label + " copied. Paste it into WhatsApp when ready.");
    } catch {
      setManualCopy(message);
      setStatus("Automatic copying is unavailable. Select and copy the text shown below instead.");
      // Focus on the next frame after React mounts the fallback text field.
      window.requestAnimationFrame(() => manualRef.current?.select());
    }
  };

  return (
    <section className="zd-share" aria-labelledby="zd-share-title">
      <div className="zd-share-heading">
        <span className="zd-share-icon" aria-hidden="true">↗</span>
        <div>
          <p className="zd-share-eyebrow">COMMITTEE DEMO · OPTIONAL</p>
          <h2 id="zd-share-title">Share this demo on WhatsApp</h2>
          <p>Check that people can access the public website before sending its link.</p>
        </div>
      </div>
      {!candidate.ok ? (
        <div className="zd-share-warning" role="status">
          <strong>This is not a share-ready public website link.</strong>
          <p>{candidate.reason === "non-https"
            ? "This page does not use HTTPS. Publish a public HTTPS demo first."
            : candidate.reason === "invalid-url"
              ? "The current page address cannot be validated for sharing."
              : "You may be using a private editor, preview or local development address. Publish the website and open its public hosting URL instead."}</p>
          <p>Do not share a Bolt editor URL such as <code>bolt.new/~/…</code>. A public Bolt deployment usually has a <code>.bolt.host</code> address. Publishing and making it public are separate from reviewing the content.</p>
        </div>
      ) : (
        <div className="zd-share-body">
          <p className="zd-share-url-label"><strong>Demo address to test</strong></p>
<div className="zd-share-url"><code>{candidate.url}</code></div>
          <button className="zd-share-test-btn" type="button"
            onClick={() => void copy(candidate.url, "Test URL", true)}>
            Copy URL to test in an incognito window
          </button>
          <p className="zd-share-note">A valid HTTPS address can still display “This site is private.” Test this exact URL in a private/incognito browser window while signed out before sharing.</p>
          <label className="zd-share-confirm">
            <input type="checkbox" checked={verified} onChange={event => {
              setVerified(event.target.checked);
              setStatus("");
              setManualCopy("");
            }} />
            <span>I opened this exact link while signed out and confirmed that it loads without asking for access.</span>
          </label>
          <div className="zd-share-actions">
            <button type="button" disabled={!verified} onClick={() => void copy(candidate.url, "Public demo link")}>
              Copy verified link
            </button>
            <button type="button" disabled={!verified}
              onClick={() => void copy(makeWhatsAppDemoMessage(candidate.url), "WhatsApp demo message")}>
              Copy WhatsApp message
            </button>
          </div>
          <p className="zd-share-note">This is an independent educational prototype, not an officially approved mosque service. Sharing does not publish the site or enable any AI provider.</p>
        </div>
      )}
      <p className="zd-share-status" role="status" aria-live="polite">{status}</p>
      {manualCopy && (
        <div className="zd-share-fallback">
          <label htmlFor="zd-share-manual">Manually copy the message</label>
          <textarea ref={manualRef} id="zd-share-manual" rows={6} readOnly value={manualCopy}
            onFocus={event => event.target.select()} />
        </div>
      )}
    </section>
  );
}
