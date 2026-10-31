/**
 * A tiny generation guard for sensitive browser-only asynchronous workflows.
 * Every new action and privacy boundary invalidates older in-flight work.
 * No timers, network calls or shared global state.
 */
export function createPrivateArchiveGuard() {
  let revision = 0;
  let revoked = false;
  return {
    begin(): number {
      if (revoked) throw new Error('Private archive is no longer available');
      revision += 1;
      return revision;
    },
    invalidate(): void { revision += 1; },
    isCurrent(token: number, visible: boolean): boolean {
      return !revoked && visible && Number.isSafeInteger(token) && token > 0 && token === revision;
    },
    dispose(): void { revoked = true; revision += 1; },
  };
}
