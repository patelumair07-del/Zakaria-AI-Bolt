import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  buildGroqMessages,
  buildGroqRequest,
  parseGroqResponse,
  callGroq,
  mapGroqErrorStatus,
  GroqParseError,
  GroqProviderError,
  GROQ_DEFAULT_ENDPOINT,
  GROQ_DEFAULT_MODEL,
  GROQ_DEFAULT_MAX_TOKENS,
  GROQ_DEFAULT_TEMPERATURE,
  GROQ_DEFAULT_TIMEOUT_MS,
  type GroqConfig,
} from "../groq";

const SYSTEM_INSTRUCTIONS = "You are Zakaria AI. Never fabricate Qur'an verses or hadith.";

const baseConfig: Pick<GroqConfig, "apiKey" | "endpoint" | "timeoutMs"> = {
  apiKey: "test-key",
  endpoint: GROQ_DEFAULT_ENDPOINT,
  timeoutMs: 5000,
};

const requestConfig: Pick<GroqConfig, "model" | "maxTokens" | "temperature"> = {
  model: GROQ_DEFAULT_MODEL,
  maxTokens: GROQ_DEFAULT_MAX_TOKENS,
  temperature: GROQ_DEFAULT_TEMPERATURE,
};

function makeValidGroqResponse(content: string): unknown {
  return {
    id: "chatcmpl-test",
    object: "chat.completion",
    created: 1730241104,
    model: "openai/gpt-oss-120b",
    choices: [
      {
        index: 0,
        message: { role: "assistant", content },
        finish_reason: "stop",
      },
    ],
  };
}

function mockFetch(response: Response) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
}

function mockFetchError(error: unknown) {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(error));
}

beforeEach(() => {
  vi.unstubAllGlobals();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("buildGroqMessages", () => {
  it("places system instructions first, history next, user message last", () => {
    const history = [
      { role: "user" as const, content: "Hello" },
      { role: "assistant" as const, content: "Hi there" },
    ];
    const messages = buildGroqMessages("New question", history, SYSTEM_INSTRUCTIONS, 20);
    expect(messages).toHaveLength(4);
    expect(messages[0]).toEqual({ role: "system", content: SYSTEM_INSTRUCTIONS });
    expect(messages[1]).toEqual({ role: "user", content: "Hello" });
    expect(messages[2]).toEqual({ role: "assistant", content: "Hi there" });
    expect(messages[3]).toEqual({ role: "user", content: "New question" });
  });

  it("works with no history", () => {
    const messages = buildGroqMessages("Hello", [], SYSTEM_INSTRUCTIONS, 20);
    expect(messages).toHaveLength(2);
    expect(messages[0].role).toBe("system");
    expect(messages[1].role).toBe("user");
    expect(messages[1].content).toBe("Hello");
  });

  it("truncates history to the most recent N messages", () => {
    const history = Array.from({ length: 30 }, (_, i) => ({
      role: (i % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
      content: `Message ${i}`,
    }));
    const messages = buildGroqMessages("Latest", history, SYSTEM_INSTRUCTIONS, 20);
    expect(messages).toHaveLength(22); // 1 system + 20 history + 1 user
    expect(messages[1].content).toBe("Message 10");
    expect(messages[20].content).toBe("Message 29");
    expect(messages[21].content).toBe("Latest");
  });
});

describe("buildGroqRequest", () => {
  it("builds a complete request body with model, messages, temperature, max_tokens", () => {
    const request = buildGroqRequest("Hello", [], SYSTEM_INSTRUCTIONS, requestConfig, 20);
    expect(request.model).toBe(GROQ_DEFAULT_MODEL);
    expect(request.temperature).toBe(GROQ_DEFAULT_TEMPERATURE);
    expect(request.max_tokens).toBe(GROQ_DEFAULT_MAX_TOKENS);
    expect(request.messages).toHaveLength(2);
    expect(request.messages[0].role).toBe("system");
    expect(request.messages[1].role).toBe("user");
  });

  it("does not include the API key in the request body", () => {
    const request = buildGroqRequest("Hello", [], SYSTEM_INSTRUCTIONS, requestConfig, 20);
    const bodyStr = JSON.stringify(request).toLowerCase();
    expect(bodyStr).not.toContain("test-key");
    expect(bodyStr).not.toContain("api_key");
    expect(bodyStr).not.toContain("apikey");
  });
});

describe("parseGroqResponse", () => {
  it("extracts the assistant content from a valid response", () => {
    const content = parseGroqResponse(makeValidGroqResponse("Hello from Groq!"));
    expect(content).toBe("Hello from Groq!");
  });

  it("throws GroqParseError on null input", () => {
    expect(() => parseGroqResponse(null)).toThrow(GroqParseError);
  });

  it("throws GroqParseError when choices array is missing", () => {
    expect(() => parseGroqResponse({ id: "test", object: "chat.completion" })).toThrow(GroqParseError);
  });

  it("throws GroqParseError when choices array is empty", () => {
    expect(() => parseGroqResponse({ choices: [] })).toThrow(GroqParseError);
  });

  it("throws GroqParseError when message is missing", () => {
    expect(() => parseGroqResponse({ choices: [{ index: 0 }] })).toThrow(GroqParseError);
  });

  it("throws GroqParseError when content is empty string", () => {
    expect(() =>
      parseGroqResponse({ choices: [{ index: 0, message: { role: "assistant", content: "" } }] }),
    ).toThrow(GroqParseError);
  });

  it("throws GroqParseError when content is not a string", () => {
    expect(() =>
      parseGroqResponse({ choices: [{ index: 0, message: { role: "assistant", content: 123 } }] }),
    ).toThrow(GroqParseError);
  });
});

describe("mapGroqErrorStatus", () => {
  it("maps 429 to rate limit message", () => {
    expect(mapGroqErrorStatus(429)).toContain("Too many requests");
  });

  it("maps 401 to authentication error message", () => {
    expect(mapGroqErrorStatus(401)).toContain("authentication error");
  });

  it("maps 403 to authentication error message", () => {
    expect(mapGroqErrorStatus(403)).toContain("authentication error");
  });

  it("maps 500 to server error message", () => {
    expect(mapGroqErrorStatus(500)).toContain("server error");
  });

  it("maps 503 to server error message", () => {
    expect(mapGroqErrorStatus(503)).toContain("server error");
  });

  it("maps unknown status to generic error message", () => {
    expect(mapGroqErrorStatus(418)).toContain("encountered an error");
  });
});

describe("callGroq", () => {
  it("returns assistant content on a successful response", async () => {
    mockFetch(
      new Response(JSON.stringify(makeValidGroqResponse("Test reply")), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const request = buildGroqRequest("Hello", [], SYSTEM_INSTRUCTIONS, requestConfig, 20);
    const result = await callGroq(request, baseConfig);
    expect(result).toBe("Test reply");
  });

  it("sends Authorization header with Bearer token", async () => {
    let capturedHeaders: Record<string, string> = {};
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((_url: string, opts: RequestInit) => {
        capturedHeaders = opts.headers as Record<string, string>;
        return Promise.resolve(
          new Response(JSON.stringify(makeValidGroqResponse("ok")), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
        );
      }),
    );

    const request = buildGroqRequest("Hello", [], SYSTEM_INSTRUCTIONS, requestConfig, 20);
    await callGroq(request, baseConfig);

    expect(capturedHeaders["Authorization"]).toBe("Bearer test-key");
    expect(capturedHeaders["Content-Type"]).toBe("application/json");
  });

  it("sends model and messages in the request body", async () => {
    let capturedBody: string | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((_url: string, opts: RequestInit) => {
        capturedBody = opts.body as string;
        return Promise.resolve(
          new Response(JSON.stringify(makeValidGroqResponse("ok")), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
        );
      }),
    );

    const request = buildGroqRequest("Hello", [], SYSTEM_INSTRUCTIONS, requestConfig, 20);
    await callGroq(request, baseConfig);

    const parsed = JSON.parse(capturedBody!);
    expect(parsed.model).toBe(GROQ_DEFAULT_MODEL);
    expect(parsed.messages).toHaveLength(2);
    expect(parsed.messages[0].role).toBe("system");
    expect(parsed.messages[1].content).toBe("Hello");
  });

  it("throws GroqProviderError on 429 rate limit", async () => {
    mockFetch(new Response(JSON.stringify({ error: "rate limited" }), { status: 429 }));

    const request = buildGroqRequest("Hello", [], SYSTEM_INSTRUCTIONS, requestConfig, 20);
    await expect(callGroq(request, baseConfig)).rejects.toThrow(GroqProviderError);
    await expect(callGroq(request, baseConfig)).rejects.toThrow("Too many requests");
  });

  it("throws GroqProviderError on 401 auth failure", async () => {
    mockFetch(new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 }));

    const request = buildGroqRequest("Hello", [], SYSTEM_INSTRUCTIONS, requestConfig, 20);
    await expect(callGroq(request, baseConfig)).rejects.toThrow(GroqProviderError);
    await expect(callGroq(request, baseConfig)).rejects.toThrow("authentication error");
  });

  it("throws GroqProviderError on 500 server error", async () => {
    mockFetch(new Response(JSON.stringify({ error: "internal" }), { status: 500 }));

    const request = buildGroqRequest("Hello", [], SYSTEM_INSTRUCTIONS, requestConfig, 20);
    await expect(callGroq(request, baseConfig)).rejects.toThrow(GroqProviderError);
    await expect(callGroq(request, baseConfig)).rejects.toThrow("server error");
  });

  it("throws GroqProviderError on timeout (AbortError)", async () => {
    mockFetchError(new DOMException("Aborted", "AbortError"));

    const request = buildGroqRequest("Hello", [], SYSTEM_INSTRUCTIONS, requestConfig, 20);
    await expect(callGroq(request, baseConfig)).rejects.toThrow(GroqProviderError);
    await expect(callGroq(request, baseConfig)).rejects.toThrow("timed out");
  });

  it("throws GroqProviderError on network failure", async () => {
    mockFetchError(new TypeError("Failed to fetch"));

    const request = buildGroqRequest("Hello", [], SYSTEM_INSTRUCTIONS, requestConfig, 20);
    await expect(callGroq(request, baseConfig)).rejects.toThrow(GroqProviderError);
    await expect(callGroq(request, baseConfig)).rejects.toThrow("Could not reach");
  });

  it("throws GroqParseError on invalid JSON response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() =>
        Promise.resolve(new Response("not json", { status: 200, headers: { "Content-Type": "application/json" } })),
      ),
    );

    const request = buildGroqRequest("Hello", [], SYSTEM_INSTRUCTIONS, requestConfig, 20);
    await expect(callGroq(request, baseConfig)).rejects.toThrow(GroqParseError);
    await expect(callGroq(request, baseConfig)).rejects.toThrow("invalid response");
  });

  it("throws GroqParseError on response with no choices", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() =>
        Promise.resolve(
          new Response(JSON.stringify({ id: "test", choices: [] }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
        ),
      ),
    );

    const request = buildGroqRequest("Hello", [], SYSTEM_INSTRUCTIONS, requestConfig, 20);
    await expect(callGroq(request, baseConfig)).rejects.toThrow(GroqParseError);
    await expect(callGroq(request, baseConfig)).rejects.toThrow("No choices");
  });

  it("throws GroqParseError on response with empty content", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              choices: [{ index: 0, message: { role: "assistant", content: "" } }],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
        ),
      ),
    );

    const request = buildGroqRequest("Hello", [], SYSTEM_INSTRUCTIONS, requestConfig, 20);
    await expect(callGroq(request, baseConfig)).rejects.toThrow(GroqParseError);
    await expect(callGroq(request, baseConfig)).rejects.toThrow("Empty or invalid");
  });
});

describe("GroqParseError", () => {
  it("is an Error with the correct name", () => {
    const err = new GroqParseError("test");
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe("GroqParseError");
    expect(err.message).toBe("test");
  });
});

describe("GroqProviderError", () => {
  it("is an Error with the correct name", () => {
    const err = new GroqProviderError("test");
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe("GroqProviderError");
    expect(err.message).toBe("test");
  });
});

describe("GroqParseError and GroqProviderError are distinct", () => {
  it("are not instances of each other", () => {
    const parseErr = new GroqParseError("test");
    const providerErr = new GroqProviderError("test");
    expect(parseErr).not.toBeInstanceOf(GroqProviderError);
    expect(providerErr).not.toBeInstanceOf(GroqParseError);
    expect(parseErr).toBeInstanceOf(Error);
    expect(providerErr).toBeInstanceOf(Error);
  });
});

describe("Configuration defaults", () => {
  it("uses the correct default endpoint", () => {
    expect(GROQ_DEFAULT_ENDPOINT).toBe("https://api.groq.com/openai/v1/chat/completions");
  });

  it("uses the correct default model", () => {
    expect(GROQ_DEFAULT_MODEL).toBe("openai/gpt-oss-120b");
  });

  it("uses a reasonable max token limit", () => {
    expect(GROQ_DEFAULT_MAX_TOKENS).toBe(1024);
  });

  it("uses a reasonable temperature", () => {
    expect(GROQ_DEFAULT_TEMPERATURE).toBe(0.7);
  });

  it("uses a 30-second timeout", () => {
    expect(GROQ_DEFAULT_TIMEOUT_MS).toBe(30_000);
  });
});

describe("Safety-critical: no knowledge context injection", () => {
  it("does not inject any knowledge context when modules are empty", () => {
    const messages = buildGroqMessages("What are the prayer times?", [], SYSTEM_INSTRUCTIONS, 20);
    // Only system + user message, no fabricated knowledge context
    expect(messages).toHaveLength(2);
    expect(messages[0].role).toBe("system");
    expect(messages[1].role).toBe("user");
    // The system instructions contain the safety rules
    expect(messages[0].content).toContain("Never fabricate");
  });

  it("system instructions include rule about not inventing prayer times", () => {
    const instructions = "Never invent Zakaria Masjid programmes, prayer times, Jumu'ah times, announcements, contacts, or services.";
    const messages = buildGroqMessages("test", [], instructions, 20);
    expect(messages[0].content).toContain("prayer times");
  });
});
