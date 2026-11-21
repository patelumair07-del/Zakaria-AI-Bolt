/**
 * Determine whether the CURRENT page URL could be a public demonstration URL.
 * This validates URL shape only, not actual public visibility, hosting approval
 * or website availability. The owner must test the link signed out.
 *
 * No chat, private notes, user IDs, route hash, or access query parameters may
 * enter the copied URL.
 */
export type ShareableDemoResult =
  | { ok: true; url: string }
  | { ok: false; reason: "private-preview" | "non-https" | "invalid-url" };

const PRIVATE_HOSTS = new Set([
  "bolt.new", "www.bolt.new", "stackblitz.com", "www.stackblitz.com",
  "replit.com", "www.replit.com", "github.com", "www.github.com",
  "localhost", "127.0.0.1", "0.0.0.0", "[::1]",
]);
function isPrivateHost(host: string): boolean {
  if (PRIVATE_HOSTS.has(host)) return true;
  // A Vercel READY deployment can still be a protected, unapproved preview.
  // Never turn the Zakaria preview lab or a draft/staging deployment into a
  // copyable WhatsApp invite merely because the hostname uses HTTPS.
  if (host.endsWith(".vercel.app")) {
    const name = host.slice(0, -".vercel.app".length);
    if (/(?:^|[-.])(preview|staging|draft)(?:[-.]|$)/.test(name) || name.includes("--")) return true;
  }
  if (host.endsWith(".bolt.new") || host.endsWith(".replit.com")
    || host.endsWith(".replit.dev") || host.endsWith(".webcontainer.io")
    || host.endsWith(".webcontainer-api.io") || host.endsWith(".codesandbox.io")
    || host.endsWith(".github.com") || host.endsWith(".stackblitz.com")) return true;
  if (host.endsWith(".local") || host.endsWith(".localhost")
    || host.endsWith(".lan") || host.endsWith(".internal")
    || host.endsWith(".test") || host.endsWith(".invalid") || host.endsWith(".example")) return true;
  if (host === "example.com" || host === "example.org" || host === "example.net") return true;
  // IP addresses and one-label hosts are usually development/LAN endpoints.
  if (!host.includes(".") || /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(":")) return true;
  return false;
}
export function getShareableDemoUrl(rawUrl: string): ShareableDemoResult {
  let parsed: URL;
  try { parsed = new URL(rawUrl); } catch { return { ok: false, reason: "invalid-url" }; }
  if (parsed.protocol !== "https:") return { ok: false, reason: "non-https" };
  if (parsed.username || parsed.password || parsed.port || isPrivateHost(parsed.hostname.toLowerCase().replace(/\.$/, ""))) {
    return { ok: false, reason: "private-preview" };
  }
  // React's page selections use hash/fragment; strip any tracking or private state.
  // Public demos are served at the site root on supported hosted deployments.
  return { ok: true, url: parsed.origin + "/" };
}
export function makeWhatsAppDemoMessage(url: string): string {
  const checked = getShareableDemoUrl(url);
  if (!checked.ok || checked.url !== url) throw new Error("A clean public HTTPS demo URL is required.");
  return [
    "Assalamu Alaikum,",
    "",
    "I've been developing Zakaria AI, an independent Islamic educational and community website prototype.",
    "",
    "Here is the demo: " + checked.url,
    "",
    "This is a work-in-progress concept, not an officially approved Zakaria Masjid service. Please don't enter sensitive information.",
    "I'd appreciate your feedback on its design and features.",
    "",
    "JazakAllah Khair.",
  ].join("\n");
}
