/** Browser-visible Supabase credentials may only be public anon/publishable keys. */
export function isPublicSupabaseKey(key: unknown): boolean {
  if (typeof key !== 'string' || !key || key.length > 4096 || key !== key.trim()) return false;
  if (key.startsWith('sb_publishable_')) return key.length > 'sb_publishable_'.length + 5;
  if (key.startsWith('sb_secret_')) return false;
  // Legacy Supabase public keys are signed JWTs with role=anon.
  const parts = key.split('.');
  if (parts.length !== 3 || parts.some((p) => !p)) return false;
  try {
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const claims: unknown = JSON.parse(atob(payload));
    return !!claims && typeof claims === 'object' && !Array.isArray(claims) &&
      (claims as Record<string, unknown>).role === 'anon';
  } catch { return false; }
}

/** Never transmit auth tokens/passwords to an insecure or noncanonical endpoint. */
export function validateSupabaseBrowserConfig(rawUrl: unknown, key: unknown, dev: boolean): { url: string; key: string } {
  const message = 'Accounts are not safely configured. Set the HTTPS Supabase URL and its PUBLIC anon/publishable key.';
  if (typeof rawUrl !== 'string' || !rawUrl || rawUrl.trim() !== rawUrl || rawUrl.length > 2048 || !isPublicSupabaseKey(key)) {
    throw new Error(message);
  }
  let url: URL;
  try { url = new URL(rawUrl); } catch { throw new Error(message); }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  const secure = url.protocol === 'https:' || (dev && loopback && url.protocol === 'http:');
  if (!secure || url.username || url.password || url.search || url.hash || url.pathname !== '/' ||
      (url.protocol === 'https:' && url.port && !loopback)) throw new Error(message);
  return { url: url.origin, key: key as string };
}
