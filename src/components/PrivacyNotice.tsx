import { ACCOUNT_DELETION_RETENTION_NOTICE } from "../features/account-deletion-messages";
export function PrivacyNotice() {
  return (
    <details className="privacy-disclosure">
      <summary>Privacy and data — read before using an account</summary>
      <div className="privacy-disclosure-body">
        <p><strong>Prototype notice:</strong> Zakaria AI has not yet completed live privacy, security, or religious-content review. Do not enter passwords, bank details, identity documents, children's sensitive information, or private family, health, or safeguarding details.</p>
        <h3>Chat messages and external services</h3>
        <ul>
          <li>You can chat without creating an account. Messages stay in the current page state unless you explicitly save a conversation; refreshing or closing the page may clear the unsaved chat.</li>
          <li>When live AI is configured, your current question is sent to the app server and may be passed to the configured AI provider. Sharing earlier chat turns is off by default and requires an explicit opt-in checkbox for this page session. Turning it off stops future history sharing but cannot retract earlier requests; clearing chat, switching accounts and loading saved conversations reset it to off. If switched on, up to 20 recent earlier turns (with recognised private, malformed and oversized turns filtered out) may be included. A specific Qur'an reference may be requested from alquran.cloud. An explicitly numbered hadith reference may be requested from Sunnah.com. Only the reference is sent to those retrieval endpoints, not the full chat transcript.</li>
          <li>Accidental disclosure protection: a basic pattern check warns about passwords, contact details and payment-card-like numbers. Recognised sensitive older chat turns are omitted in the browser before transport and rechecked at the server before the AI provider is called. In the normal chat interface or live-provider transport, recognised private current messages are refused in the browser before submission. The server independently refuses matching requests submitted directly, before any AI or religious-source lookup. Only a request that bypasses the browser safeguards can reach the app server. This is a limited heuristic; it cannot detect or remove every sensitive detail and does not replace careful data minimisation. Urgent, locally recognised safeguarding requests are answered with fixed safety guidance without sending them to the AI model.</li>
          <li>A narrow secondary safeguarding check is available for ambiguous personal-disclosure messages that do not match the immediate local safety patterns. When the operator enables `ZAKARIA_AI_SAFEGUARDING_CLASSIFIER_ENABLED`, only that current message—not the chat history—is sent to the AI provider for classification. The result can select only a pre-written safety response; model-generated text is never shown. If the classifier is disabled or unavailable, the app returns a fixed general-support reply instead. This optional provider processing must receive privacy and safeguarding approval before enablement.</li>
          <li>When relevant to a question about local mosque details, the server may retrieve the official Zakaria Masjid page. This does not mean the mosque endorses the app.</li>
        </ul>
        <h3>Accounts, saved chats, and browser storage</h3>
        <ul>
          <li>Under-13 account creation is paused in the browser and app client until verified guardian safeguards are designed and approved. This does not replace server-side Supabase Auth signup restrictions, which must be configured and tested before public registration.</li>
          <li>Creating an account uses your email and display name with Supabase Auth/profile storage. The app sends passwords to Supabase Auth for authentication and does not ask you to put them into chat.</li>
          <li>The browser stores your Supabase session tokens in localStorage to keep you signed in. Anyone who can execute malicious script in the same origin could potentially access browser-stored tokens; this risk must be reviewed before public launch.</li>
          <li>In the separate Deen practice tools, checklist and dhikr counts may be stored in this browser. Reflection text is temporary by default; saving a readable copy requires an explicit device-save opt-in. Legacy auto-saved reflection text is loaded into the current session and its old device copy is cleared unless you opt in again. Any device-saved reflection can be read by other users or accounts sharing this browser profile; it is not account-isolated. Unencrypted downloaded backups are separate and can contain private reflections.</li>
          <li>Study notes saved to the browser are separated by signed-in account and guest mode. They are not encrypted; people with access to the same browser profile could still inspect stored data. Account sign-out does not delete those notes.</li>
          <li>Private download files can be encrypted locally with a passphrase. Encrypted downloads do not encrypt browser-stored study notes or chats already stored in the Supabase account. Losing the passphrase means the encrypted download cannot be opened. Unencrypted exports remain readable to anyone with the file.</li>
          <li>Saved conversations are stored in your account only after you choose to save them. The deletion endpoint verifies your identity and recent sign-in before requesting deletion, but the database cascade has not been tested against a live database and retention behaviour still requires operator review.</li>
          <li>{ACCOUNT_DELETION_RETENTION_NOTICE}</li>
        </ul>
        <h3>Operational data and limitations</h3>
        <p>The server needs request-protection data to apply rate limits. The release code is designed to store a keyed pseudonymous identifier with short-lived counter records instead of retaining a plain IP address in the rate-limit table; this migration and the live retention behaviour have not yet been deployed or independently verified.</p>
        <p>This notice describes the current prototype design; it is not a substitute for a complete, operator-approved privacy policy. Do not use real personal data until the service is deployed, configuration and retention are verified, and an appropriate privacy notice is approved.</p>
      </div>
    </details>
  );
}
