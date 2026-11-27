import {
  allowedBrowserOrigin,
  hashAccountIdentifier,
  mediaTypeIsJson,
  PayloadLimitError,
  readBoundedJson,
  validRateCount,
  validTranslation,
} from "../supabase/functions/zakaria-ai-chat/transport.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function assertRejects(
  action: () => Promise<unknown>,
  expected: (error: unknown) => boolean,
  message: string,
): Promise<void> {
  try {
    await action();
  } catch (error) {
    assert(expected(error), message);
    return;
  }
  throw new Error(message);
}

Deno.test("rate-count validation accepts only positive safe integers", () => {
  assert(validRateCount(1), "1 should be valid");
  assert(validRateCount(Number.MAX_SAFE_INTEGER), "maximum safe integer should be valid");
  for (const value of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, "1", null]) {
    assert(!validRateCount(value), `unexpectedly accepted ${String(value)}`);
  }
});

Deno.test("JSON media-type validation is narrow", () => {
  assert(mediaTypeIsJson("application/json"), "plain JSON media type should pass");
  assert(mediaTypeIsJson("Application/JSON; charset=utf-8"), "UTF-8 JSON should pass case-insensitively");
  assert(!mediaTypeIsJson("text/plain"), "text/plain must fail");
  assert(!mediaTypeIsJson("application/json; charset=latin1"), "non-UTF-8 JSON must fail");
  assert(!mediaTypeIsJson("application/jsonp"), "JSONP must fail");
});

Deno.test("browser origin validation rejects mismatches and insecure configuration", () => {
  const origin = "https://staging.zakaria.example";
  assert(allowedBrowserOrigin(origin, origin), "exact HTTPS origin should pass");
  assert(allowedBrowserOrigin(null, origin), "non-browser requests without Origin remain eligible for bearer validation");
  assert(!allowedBrowserOrigin("https://evil.example", origin), "foreign origin must fail");
  assert(!allowedBrowserOrigin(origin, "http://staging.zakaria.example"), "HTTP configuration must fail");
  assert(!allowedBrowserOrigin(origin, "https://staging.zakaria.example/path"), "path-bearing origin config must fail");
});

Deno.test("translation metadata requires the expected ayah, surah and edition", () => {
  const valid = {
    text: "A translated verse.",
    numberInSurah: 255,
    surah: { number: 2 },
    edition: { identifier: "en.sahih", englishName: "Saheeh International" },
  };
  assert(validTranslation(valid, 2, 255, "en.sahih"), "correct translation metadata should pass");
  assert(!validTranslation({ ...valid, numberInSurah: 254 }, 2, 255, "en.sahih"), "wrong ayah must fail");
  assert(!validTranslation({ ...valid, edition: { identifier: "other", englishName: "Other" } }, 2, 255, "en.sahih"), "wrong edition must fail");
  assert(!validTranslation({ ...valid, text: " " }, 2, 255, "en.sahih"), "blank text must fail");
});

Deno.test("account identifiers are HMAC-pseudonymised and secret-dependent", async () => {
  const id = "550e8400-e29b-41d4-a716-446655440000";
  const secret = "s".repeat(40);
  const first = await hashAccountIdentifier(id, secret);
  const repeat = await hashAccountIdentifier(id, secret);
  const otherSecret = await hashAccountIdentifier(id, "t".repeat(40));
  assert(first !== null && /^account-hmac-v1:[0-9a-f]{64}$/.test(first), "HMAC format must be exact");
  assert(first === repeat, "same account and secret should be deterministic");
  assert(first !== otherSecret, "different server secret must produce a different pseudonym");
  assert(await hashAccountIdentifier("not-a-uuid", secret) === null, "invalid UUID must fail closed");
  assert(await hashAccountIdentifier(id, "short") === null, "short secret must fail closed");
});

Deno.test("bounded JSON reader parses valid UTF-8 JSON", async () => {
  const response = new Response(JSON.stringify({ ok: true, count: 3 }), {
    headers: { "content-type": "application/json", "content-length": "23" },
  });
  const result = await readBoundedJson(response, 128, new AbortController().signal) as { ok: boolean; count: number };
  assert(result.ok && result.count === 3, "JSON payload should be parsed");
});

Deno.test("bounded JSON reader rejects oversized declared bodies", async () => {
  const response = new Response("{}", { headers: { "content-length": "999" } });
  await assertRejects(
    () => readBoundedJson(response, 16, new AbortController().signal),
    error => error instanceof PayloadLimitError,
    "oversized content-length must raise PayloadLimitError",
  );
});

Deno.test("bounded JSON reader rejects malformed JSON", async () => {
  await assertRejects(
    () => readBoundedJson(new Response("{invalid"), 128, new AbortController().signal),
    error => error instanceof SyntaxError,
    "malformed JSON must reject",
  );
});

Deno.test("bounded JSON reader cancels an unread body when aborted during read", async () => {
  let cancelled = false;
  const abort = new AbortController();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode('{"partial":'));
    },
    cancel() {
      cancelled = true;
    },
  });
  const pending = readBoundedJson(new Response(stream), 128, abort.signal);
  setTimeout(() => abort.abort(), 0);
  await assertRejects(
    () => pending,
    error => error instanceof DOMException && error.name === "AbortError",
    "mid-read abort must reject as AbortError",
  );
  await new Promise(resolve => setTimeout(resolve, 0));
  assert(cancelled, "aborted unread body must be cancelled");
});

Deno.test("bounded JSON reader respects an already-aborted signal", async () => {
  const controller = new AbortController();
  controller.abort();
  await assertRejects(
    () => readBoundedJson(new Response("{}"), 128, controller.signal),
    error => error instanceof DOMException && error.name === "AbortError",
    "pre-aborted signal must reject as AbortError",
  );
});
