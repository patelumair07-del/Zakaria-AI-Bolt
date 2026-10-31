/**
 * Browser session privacy lifecycle.
 *
 * In-app route changes do not emit pagehide. Navigating away can put the
 * document into bfcache, however; an in-memory state claim is not a promise
 * that the browser will discard that state. Clear it on pagehide AND when a
 * previously frozen page is restored. Do not clear on visibilitychange:
 * changing between ordinary browser tabs is not leaving the app.
 */
export type PageLifecycleTarget = Pick<Window, "addEventListener" | "removeEventListener">;

export function attachPrivatePageLifecycle(target: PageLifecycleTarget, clearPrivateState: () => void): () => void {
  const clearOnExit = () => clearPrivateState();
  const clearOnRestore = (event: Event) => {
    if ((event as PageTransitionEvent).persisted === true) clearPrivateState();
  };
  target.addEventListener("pagehide", clearOnExit);
  target.addEventListener("pageshow", clearOnRestore);
  return () => {
    target.removeEventListener("pagehide", clearOnExit);
    target.removeEventListener("pageshow", clearOnRestore);
  };
}
