import { getAgeCategory, AGE_CATEGORY_LABELS, type AgeCategory } from "../features/daily-deen/age-groups";
import { useCallback, useEffect, useRef, useState } from "react";
import { SESSION_KEY, clearStoredSession, clearStoredSessionForAccount, deleteAccount, getProfile, readStoredSession, refreshSession, requestPasswordReset, signIn, signOut, signUp, storeSession, updatePassword, updateProfile, type AuthSession } from "../features/account-api";
import type { ChatMessage } from "../features/chat/types";
import { SavedConversations } from "./SavedConversations";
import { PrivacyNotice } from "./PrivacyNotice";
import { ACCOUNT_DELETION_WARNING, ACCOUNT_DELETION_SUCCESS } from "../features/account-deletion-messages";
import { ReviewerQueue } from "./ReviewerQueue";
import { attachPrivatePageLifecycle } from "../features/privacy/page-lifecycle";
import { affectsStoredSession, mayApplyAccountResult, sameSessionCredentials } from "../features/session-storage-validation";

type Mode = "signin" | "signup";
interface AccountPanelProps {
  messages: ChatMessage[];
  onLoadConversation: (messages: ChatMessage[]) => void;
  onAgeCategoryChange: (category: AgeCategory | null) => void;
  onAuthSessionChange: (session: AuthSession | null) => void;
}

export function AccountPanel({ messages, onLoadConversation, onAgeCategoryChange, onAuthSessionChange }: AccountPanelProps) {
  const [mode, setMode] = useState<Mode>("signup");
  const [session, setSession] = useState<AuthSession | null>(null);
  // A late profile/refresh result must not re-identify a signed-out browser.
  const sessionGenerationRef = useRef(0);
  const currentSessionRef = useRef<AuthSession | null>(null);
  const applySession = useCallback((next: AuthSession | null) => {
    sessionGenerationRef.current += 1;
    currentSessionRef.current = next;
    setSession(next);
    onAuthSessionChange(next);
  }, [onAuthSessionChange]);
  const [displayName, setDisplayName] = useState("");
  const [age, setAge] = useState("");
  const [profileAge, setProfileAge] = useState("");
  const [ageCategory, setAgeCategory] = useState<AgeCategory | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [recoveryToken, setRecoveryToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  // Pagehide/BFCache must not retain private recovery and deletion form data.
  // Navigating between our own seven full-page tabs does not trigger pagehide.
  useEffect(() => attachPrivatePageLifecycle(window, () => {
    setPassword("");
    setDeletePassword("");
    setDeleteConfirmation("");
    setShowDeleteConfirmation(false);
    setRecoveryToken(null);
    setNewPassword("");
    setConfirmNewPassword("");
  }), []);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const recoveryAccessToken = hash.get("access_token");
    if (hash.get("type") === "recovery" && recoveryAccessToken) {
      setRecoveryToken(recoveryAccessToken);
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    } else if (hash.get("error") || hash.get("error_code")) {
      setError("That password-reset link is invalid or expired. Request a new reset email.");
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    }
    let active = true;
    const startingGeneration = sessionGenerationRef.current;
    const stored = readStoredSession();
    if (!stored) return;
    void (async () => {
      try {
        const current = stored.expires_at < Math.floor(Date.now() / 1000) + 60 ? await refreshSession(stored) : stored;
        // A delayed refresh must NEVER restore credentials after sign-out or
        // another tab has replaced the session. Check before writing storage.
        if (!active || sessionGenerationRef.current !== startingGeneration ||
            readStoredSession()?.refresh_token !== stored.refresh_token ||
            !sameSessionCredentials(stored, readStoredSession())) return;
        storeSession(current);
        applySession(current);
        const appliedGeneration = sessionGenerationRef.current;
        setEmail(current.user.email ?? "");
        const savedName = await getProfile(current).catch(() => null);
        if (active && sessionGenerationRef.current === appliedGeneration && savedName &&
            sameSessionCredentials(current, readStoredSession())) {
          if (savedName.displayName) setDisplayName(savedName.displayName);
          setAgeCategory(savedName.ageCategory);
          onAgeCategoryChange(savedName.ageCategory);
        }
      } catch {
        if (active && sessionGenerationRef.current === startingGeneration &&
            sameSessionCredentials(stored, readStoredSession())) {
          try { clearStoredSession(); }
          catch { setError("Browser storage could not be cleared. Close this tab and clear website data before signing in elsewhere."); }
          applySession(null);
        }
      }
    })();
    return () => { active = false; };
  }, [onAgeCategoryChange, onAuthSessionChange, applySession]);

  // Account changes in another tab must not leave this tab displaying the
  // previous user's profile or private chat. A token refresh for the SAME user
  // updates the session without clearing that user's current conversation.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      // Another tab can clear ALL site data, which emits a null StorageEvent
      // key. Ignore changes from sessionStorage or other storage areas.
      try { if (event.storageArea !== window.localStorage) return; }
      catch { return; }
      if (!affectsStoredSession(event.key, SESSION_KEY)) return;
      const latest = readStoredSession();
      const nextId = latest?.user.id ?? null;
      const current = currentSessionRef.current;
      const currentId = current?.user.id ?? null;
      if (latest && nextId === currentId) {
        if (!sameSessionCredentials(latest, current)) applySession(latest);
        return;
      }
      // A clear/removal while already a guest still invalidates pending
      // sign-in and recovery completions. The ref reflects the last applied
      // identity even before React commits the next render.
      applySession(latest);
      setEmail(latest?.user.email ?? "");
      setDisplayName("");
      setPassword("");
      setAgeCategory(null);
      setAge(""); setProfileAge("");
      setDeletePassword(""); setDeleteConfirmation(""); setShowDeleteConfirmation(false);
      setRecoveryToken(null); setNewPassword(""); setConfirmNewPassword("");
      onAgeCategoryChange(null);
      setNotice("Account changed in another tab. Your previous account's private content is no longer shown here.");
      setError("");
      if (latest) {
        const generation = sessionGenerationRef.current;
        void getProfile(latest).then((profile) => {
          if (sessionGenerationRef.current !== generation) return;
          if (!sameSessionCredentials(latest, readStoredSession())) return;
          if (profile?.displayName) setDisplayName(profile.displayName);
          setAgeCategory(profile?.ageCategory ?? null);
          onAgeCategoryChange(profile?.ageCategory ?? null);
        }).catch(() => { /* A stale or unavailable profile does not reveal old data. */ });
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [session, applySession, onAgeCategoryChange]);

  const submit = useCallback(async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const generationAtSubmit = sessionGenerationRef.current;
    const storageAtSubmit = readStoredSession();
    let ownedGeneration = generationAtSubmit;
    let expectedStorage = storageAtSubmit;
    const stillOwnsResult = () => mayApplyAccountResult(ownedGeneration, sessionGenerationRef.current, expectedStorage, readStoredSession());
    try {
      if (mode === "signup") {
        if (!displayName.trim()) throw new Error("Please enter a display name.");
        const selectedCategory = getAgeCategory(Number(age));
        if (!selectedCategory) throw new Error("Enter an age between 5 and 120.");
        if (Number(age) < 13) throw new Error("Accounts for under-13s are paused until a verified guardian process is in place. Use public learning tools with an adult instead.");
        const created = await signUp(email.trim(), password, displayName, selectedCategory);
        if (generationAtSubmit !== sessionGenerationRef.current || !stillOwnsResult()) return;
        setAgeCategory(selectedCategory); onAgeCategoryChange(selectedCategory);
        if (!created) setNotice("Account request received. Check your email to confirm the account, then sign in.");
        else {
          storeSession(created); applySession(created); setPassword("");
          ownedGeneration = sessionGenerationRef.current; expectedStorage = created;
          try { await updateProfile(created, displayName, selectedCategory); if (stillOwnsResult()) setNotice("Account created and profile saved."); }
          catch { if (stillOwnsResult()) setNotice("Account created and signed in, but profile storage is not ready. Apply the included Supabase migration before saving profile details."); }
        }
      } else {
        const loggedIn = await signIn(email.trim(), password);
        if (generationAtSubmit !== sessionGenerationRef.current || !stillOwnsResult()) return;
        storeSession(loggedIn); applySession(loggedIn); setPassword("");
        const signedInGeneration = sessionGenerationRef.current;
        ownedGeneration = signedInGeneration; expectedStorage = loggedIn;
        const savedName = await getProfile(loggedIn).catch(() => null);
        if (sessionGenerationRef.current !== signedInGeneration) return;
        if (!stillOwnsResult()) return;
        if (savedName?.displayName) setDisplayName(savedName.displayName);
        const selectedCategory = savedName?.ageCategory ?? null;
        setAgeCategory(selectedCategory); onAgeCategoryChange(selectedCategory);
        setNotice("Signed in successfully.");
      }
    } catch (err) { if (stillOwnsResult()) setError(err instanceof Error ? err.message : "Something went wrong. Please try again."); }
    finally { setBusy(false); }
  }, [mode, displayName, email, password, age, onAgeCategoryChange, applySession]);

  const handleProfileSave = useCallback(async () => {
    if (!session) return;
    const generation = sessionGenerationRef.current;
    const stillOwnsResult = () => mayApplyAccountResult(generation, sessionGenerationRef.current, session, readStoredSession());
    if (!stillOwnsResult()) return;
    setBusy(true); setError(""); setNotice("");
    try {
      if (!ageCategory) throw new Error("Your age category is missing. Enter your age in the Update your age group field first.");
      await updateProfile(session, displayName, ageCategory); if (stillOwnsResult()) setNotice("Profile updated.");
    }
    catch (err) { if (stillOwnsResult()) setError(err instanceof Error ? err.message : "Could not update the profile."); }
    finally { setBusy(false); }
  }, [session, displayName, ageCategory]);

  const handleAgeCategoryUpdate = useCallback(async () => {
    if (!session) return;
    const selectedCategory = getAgeCategory(Number(profileAge));
    if (!selectedCategory) { setError("Enter an age between 5 and 120."); return; }
    if (selectedCategory === "kids") { setError("Under-13 account profiles are paused pending verified guardian safeguards."); return; }
    const generation = sessionGenerationRef.current;
    const stillOwnsResult = () => mayApplyAccountResult(generation, sessionGenerationRef.current, session, readStoredSession());
    if (!stillOwnsResult()) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await updateProfile(session, displayName, selectedCategory);
      if (!stillOwnsResult()) return;
      setAgeCategory(selectedCategory); onAgeCategoryChange(selectedCategory); setProfileAge("");
      setNotice(`Age group updated to ${AGE_CATEGORY_LABELS[selectedCategory]}. Your exact age was not saved.`);
    } catch (err) { if (stillOwnsResult()) setError(err instanceof Error ? err.message : "Could not update your age group."); }
    finally { setBusy(false); }
  }, [session, profileAge, displayName, onAgeCategoryChange]);

  const handleSignOut = useCallback(async () => {
    if (!session) return;
    setBusy(true); setError("");
    const generationAtSignOut = sessionGenerationRef.current;
    let storageCleared = false;
    try { await signOut(session); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not confirm sign-out."); }
    finally {
      // Storage events may have already switched this tab to B while the
      // network was revoking A. A's late callback must never reset B's UI.
      if (generationAtSignOut !== sessionGenerationRef.current) {
        setBusy(false);
        return;
      }
      try { storageCleared = clearStoredSessionForAccount(session); }
      catch { setError("Browser storage could not be cleared. Close this tab and clear website data before using another account."); }
      if (!storageCleared) {
        const latest = readStoredSession();
        if (latest && latest.user.id !== session.user.id) {
          applySession(latest);
          setEmail(latest.user.email ?? "");
          setDisplayName(""); setPassword(""); setAge(""); setProfileAge(""); setAgeCategory(null);
          onAgeCategoryChange(null);
          setNotice("Another account signed in while sign-out was running. Its session was preserved.");
          setBusy(false);
          return;
        }
      }
      applySession(null); setEmail(""); setDisplayName(""); setPassword(""); setAge(""); setProfileAge(""); setAgeCategory(null);
      onAgeCategoryChange(null); setBusy(false);
      if (storageCleared) setNotice("You are signed out on this device.");
    }
  }, [session, onAgeCategoryChange, applySession]);

  const handleRequestPasswordReset = useCallback(async () => {
    setBusy(true); setError(""); setNotice("");
    try {
      await requestPasswordReset(email, window.location.origin);
      setNotice("If an account exists for that email, a password-reset link will be sent. Check your inbox and spam folder.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not request a password reset."); }
    finally { setBusy(false); }
  }, [email]);

  const handleCompletePasswordReset = useCallback(async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!recoveryToken) { setError("The password-reset link is invalid or expired. Request a new one."); return; }
    if (newPassword !== confirmNewPassword) { setError("The passwords do not match."); return; }
    setBusy(true); setError(""); setNotice("");
    const generationAtReset = sessionGenerationRef.current;
    try {
      const recoveredAccountId = await updatePassword(recoveryToken, newPassword);
      // The recovery link may belong to account A while B is signed in in
      // another tab. Never clear or de-identify B when A's reset finishes.
      // Also ignore a stale completion after a newer account transition.
      if (generationAtReset !== sessionGenerationRef.current) return;
      if (session?.user.id === recoveredAccountId) applySession(null);
      setRecoveryToken(null); setNewPassword(""); setConfirmNewPassword(""); setMode("signin");
      setNotice("Your password has been updated. Sign in with the new password to use that account.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not update your password."); }
    finally { setBusy(false); }
  }, [recoveryToken, newPassword, confirmNewPassword, session, applySession]);

  const handleDeleteAccount = useCallback(async () => {
    if (!session) return;
    if (deleteConfirmation !== "DELETE") { setError("Type DELETE exactly to confirm permanent account deletion."); return; }
    if (!deletePassword) { setError("Enter your password to confirm this is you."); return; }
    if (!session.user.email) { setError("Sign out and sign in again before deleting your account."); return; }
    setBusy(true); setError(""); setNotice("");
    const generationAtDelete = sessionGenerationRef.current;
    try {
      // Fresh sign-in: the server only deletes for a session created in the last few minutes.
      const fresh = await signIn(session.user.email, deletePassword);
      if (fresh.user.id !== session.user.id) throw new Error("The verified password belongs to a different account. Nothing was deleted.");
      if (generationAtDelete !== sessionGenerationRef.current) throw new Error("The account changed during verification. Nothing was deleted.");
      await deleteAccount(fresh);
      if (generationAtDelete !== sessionGenerationRef.current) return;
      clearStoredSessionForAccount(session);
      applySession(null); setEmail(""); setDisplayName(""); setPassword(""); setAge(""); setProfileAge(""); setAgeCategory(null); onAgeCategoryChange(null); setDeleteConfirmation(""); setDeletePassword(""); setShowDeleteConfirmation(false);
      setNotice(ACCOUNT_DELETION_SUCCESS);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not confirm account deletion.");
    } finally { setDeletePassword(""); setBusy(false); }
  }, [session, deleteConfirmation, deletePassword, onAgeCategoryChange, applySession]);

  return <section className="account-section" id="account" aria-labelledby="account-heading">
    <div className="account-card">
      <div className="account-heading-row"><div><p className="account-eyebrow">Optional account</p><h2 id="account-heading">Your Zakaria AI account</h2></div><span className="account-lock" aria-hidden="true">◇</span></div>
      <p className="account-intro">You can use the assistant without signing in. Sign-up uses your age to select an age group; the exact age is not saved in your profile. Only the age category is stored to tailor educational content.</p>
      <PrivacyNotice />
      {recoveryToken ? <form className="account-form" onSubmit={(event) => void handleCompletePasswordReset(event)}>
        <h3>Choose a new password</h3>
        <label htmlFor="new-password">New password</label><input id="new-password" type="password" autoComplete="new-password" minLength={8} maxLength={128} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required />
        <label htmlFor="confirm-new-password">Confirm new password</label><input id="confirm-new-password" type="password" autoComplete="new-password" minLength={8} maxLength={128} value={confirmNewPassword} onChange={(event) => setConfirmNewPassword(event.target.value)} required />
        <button type="submit" className="account-primary" disabled={busy}>{busy ? "Updating…" : "Update password"}</button>
        <button type="button" className="account-secondary" onClick={() => { setRecoveryToken(null); setNewPassword(""); setConfirmNewPassword(""); setMode("signin"); setError(""); }} disabled={busy}>Back to sign in</button>
      </form> : session ? <div className="account-form">
        <p className="account-status">Signed in as <strong>{session.user.email ?? "your account"}</strong></p>
        <label htmlFor="profile-name">Display name</label><input id="profile-name" autoComplete="nickname" maxLength={80} value={displayName} onChange={(e) => setDisplayName(e.target.value)} /><p className="account-status">Age group: <strong>{ageCategory ? AGE_CATEGORY_LABELS[ageCategory] : "Not set"}</strong></p><p className="account-footnote">Age group is used to tailor learning explanations. The exact age is not stored.</p><label htmlFor="profile-age-update">Update your age group</label><input id="profile-age-update" type="number" inputMode="numeric" min={5} max={120} step={1} value={profileAge} onChange={(e) => setProfileAge(e.target.value)} placeholder="Enter age to update group" /><button type="button" className="account-secondary" onClick={() => void handleAgeCategoryUpdate()} disabled={busy || !profileAge}>Update age group</button>
        <div className="account-actions"><button type="button" className="account-primary" onClick={() => void handleProfileSave()} disabled={busy || !displayName.trim()}>Save profile</button><button type="button" className="account-secondary" onClick={() => void handleSignOut()} disabled={busy}>Sign out</button></div>
        <SavedConversations key={session.user.id} session={session} messages={messages} onLoad={onLoadConversation} />
        <ReviewerQueue key={session.user.id} session={session} />
        <div className="account-delete-area">
          {!showDeleteConfirmation ? <button type="button" className="account-danger-link" onClick={() => { setShowDeleteConfirmation(true); setDeleteConfirmation(""); setError(""); }}>Delete account</button> : <div className="account-delete-confirmation">
            <p><strong>Permanent action.</strong> {ACCOUNT_DELETION_WARNING}</p>
            <label htmlFor="delete-account-confirmation">Type DELETE to confirm</label>
            <input id="delete-account-confirmation" value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} autoComplete="off" maxLength={10} />
            <label htmlFor="delete-account-password">Enter your password to confirm it is you</label>
            <input id="delete-account-password" type="password" value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} autoComplete="current-password" maxLength={128} />
            <div className="account-actions"><button type="button" className="account-danger" onClick={() => void handleDeleteAccount()} disabled={busy || deleteConfirmation !== "DELETE" || !deletePassword}>{busy ? "Deleting…" : "Permanently delete account"}</button><button type="button" className="account-secondary" onClick={() => { setShowDeleteConfirmation(false); setDeleteConfirmation(""); setDeletePassword(""); }} disabled={busy}>Cancel</button></div>
          </div>}
        </div>
      </div> : <>
        <div className="account-mode" role="group" aria-label="Account action"><button type="button" className={mode === "signup" ? "selected" : ""} onClick={() => { setMode("signup"); setError(""); setNotice(""); }}>Create account</button><button type="button" className={mode === "signin" ? "selected" : ""} onClick={() => { setMode("signin"); setError(""); setNotice(""); }}>Sign in</button></div>
        <form className="account-form" onSubmit={(event) => void submit(event)}>
          {mode === "signup" && <><label htmlFor="account-name">Display name</label><input id="account-name" autoComplete="nickname" maxLength={80} value={displayName} onChange={(e) => setDisplayName(e.target.value)} required /><label htmlFor="account-age">Age</label><input id="account-age" type="number" inputMode="numeric" min={13} max={120} step={1} value={age} onChange={(e) => { setAge(e.target.value); const category = getAgeCategory(Number(e.target.value)); setAgeCategory(category); onAgeCategoryChange(category); }} required /><p className="account-footnote">Your age selects one of six groups: kids, teens, youth, adults, middle-aged or elderly. The exact age is not stored; only the group is saved. <strong>Accounts for under-13s are paused</strong> until the project has an independently reviewed guardian-verification process; a checkbox alone is not adequate. Family-supervised public learning remains available without signing up.</p></>}
          <label htmlFor="account-email">Email</label><input id="account-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label htmlFor="account-password">Password</label><input id="account-password" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="submit" className="account-primary" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}</button>
        </form>
        {mode === "signin" && <button type="button" className="account-danger-link" onClick={() => void handleRequestPasswordReset()} disabled={busy || !email.trim()}>Forgot password? Send reset email</button>}
      </>}
      {notice && <p className="account-message" role="status">{notice}</p>}{error && <p className="account-error" role="alert">{error}</p>}
      <p className="account-footnote">Leaving this website or restoring it from browser history clears temporary password, account-deletion and recovery forms. You may need a new password-reset email after leaving. Your browser or password manager may still autofill values. Accounts, age-category profile storage, password recovery, saved conversations, and account deletion are implemented in source but have not been end-to-end tested against a configured Supabase project. They require reviewed database migrations, Auth redirect settings, and server-side secrets. This prototype is not ready for real personal data.</p>
    </div>
  </section>;
}
