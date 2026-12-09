import { createClient } from "npm:@supabase/supabase-js@2.49.1";
import { evaluateChatOrigin } from "../_shared/chat-origin-policy.ts";
import { readBoundedTextBody } from "../_shared/bounded-request-body.ts";
import { MAX_DELETE_BODY_BYTES, MAX_DELETE_ATTEMPTS, hasRecentInteractiveLogin, isDeletionConfirmed } from "../_shared/account-delete-guard.ts";

const corsHeaders = {
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Apikey, Content-Type, X-Client-Info",
  // Deletion/identity results are private even when sent as POST responses.
  "Cache-Control": "no-store, max-age=0",
  "Pragma": "no-cache",
  "X-Content-Type-Options": "nosniff",
};

function jsonResponse(body: unknown, status: number, originHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", ...originHeaders },
  });
}

Deno.serve(async (req: Request) => {
  // Same strict HTTPS browser origin policy as AI chat. This complements,
  // never replaces, JWT verification. A direct client without Origin still
  // requires a valid bearer and Supabase Auth verification.
  const origin = evaluateChatOrigin(req.headers.get("Origin"), Deno.env.get("ZAKARIA_AI_ALLOWED_ORIGINS"));
  if (!origin.allowed) return jsonResponse({ error: "Browser origin is not permitted for account deletion." }, 403, origin.headers);
  const respond = (body: unknown, status: number) => jsonResponse(body, status, origin.headers);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...corsHeaders, ...origin.headers } });
  if (req.method !== "POST") return respond({ error: "Method not allowed." }, 405);

  const authorization = req.headers.get("Authorization") ?? "";
  const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
  if (!tokenMatch) return respond({ error: "Sign in again before deleting your account." }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return respond({ error: "Account deletion is not configured on the server." }, 503);
  }

  // Verify the bearer token with Auth. Never accept a user ID supplied in the body.
  const userClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await userClient.auth.getUser(tokenMatch[1]);
  if (error || !data.user?.id) {
    return respond({ error: "Your session could not be verified. Sign in again and retry." }, 401);
  }

  // v110: reserve an attempt in PostgreSQL before parsing the body or checking AMR.
  // This is an atomic, per-account rolling 10-minute limit shared across all
  // Edge instances. Missing migration, RPC denial, DB failure, or invalid
  // return value must NEVER allow an account deletion to proceed.
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  let attemptCount: number;
  try {
    const { data: reserved, error: reservationError } = await adminClient.rpc("reserve_account_deletion_attempt", {
      p_account_id: data.user.id,
    });
    if (reservationError || typeof reserved !== "number" || !Number.isInteger(reserved) || reserved < 1) {
      return respond({ error: "Account deletion security checks are temporarily unavailable. Please try again later." }, 503);
    }
    attemptCount = reserved;
  } catch {
    return respond({ error: "Account deletion security checks are temporarily unavailable. Please try again later." }, 503);
  }
  if (attemptCount > MAX_DELETE_ATTEMPTS) {
    return respond({ error: "Too many deletion attempts. Please wait a few minutes and try again." }, 429);
  }

  // The body must explicitly confirm deletion. The browser's typed DELETE is only
  // a convenience; the server enforces it too.
  const rawBody = await readBoundedTextBody(req, MAX_DELETE_BODY_BYTES);
  if (rawBody === null || !isDeletionConfirmed(rawBody)) {
    return respond({ error: "Deletion must be confirmed. Please confirm in the app and try again." }, 400);
  }

  // Step-up proof: the session must come from a sign-in within the last few
  // minutes. A refreshed or long-lived stolen session cannot delete the account.
  if (!hasRecentInteractiveLogin(tokenMatch[1], Math.floor(Date.now() / 1000))) {
    return respond({ error: "For your security, please enter your password again to delete your account.", code: "recent_login_required" }, 403);
  }

  // The service-role client was initialised above for the DB reservation.
  // The database migration cascades deletion to the user's profile, saved chats
  // and the private deletion-attempt counter (FK to auth.users).
  const deletion = await adminClient.auth.admin.deleteUser(data.user.id);
  if (deletion.error) {
    return respond({ error: "The account could not be deleted. Please try again or contact the service owner." }, 500);
  }

  return respond({ success: true }, 200);
});
