/**
 * Live AI provider — calls the Supabase edge function.
 *
 * This provider talks to the secure server-side boundary (the
 * zakaria-ai-chat edge function). API keys live only in the edge function's
 * environment secrets — this frontend code never touches them.
 *
 * If the edge function reports that no provider is configured, this provider
 * throws a special error so the chat hook can fall back to demo mode
 * gracefully.
 */

import type { AiProvider, AiProviderRequest, AiProviderResponse } from "./types";
import {explicitClaimBlocks,claimBlockNotice} from "../safety/clientClaimGuard";
import {scanCitations,buildCitationFallbackResponse} from "../safety/scan-citations";
import {parseQuranRef} from "../quran/parse";
import {safeQuranCitationUrl} from "../../features/chat/display-safety";
import {readBoundedJson} from "./boundedJson";
import {makeChatPayload} from "./requestLimits";
import {DEFAULT_AI_RESPONSE_MODE} from "../../features/chat/response-modes";

const REQUEST_TIMEOUT_MS = 35_000;

/**
 * A real signed-in access token is required. The publishable/anon key MUST
 * NOT be supplied as an Authorization bearer token.
 * React account integration may register an in-memory session-token supplier.
 * The supplier is NEVER persisted, logged or placed inside a chat message.
 */
let sessionAccessToken: (() => Promise<string | null>) | null = null;
let sessionGeneration = 0;
const activeRequests=new Set<AbortController>();
export function configureAiSessionTokenSupplier(next: (() => Promise<string | null>) | null): void {
  sessionAccessToken = next;
  sessionGeneration++;
  for(const controller of activeRequests)controller.abort();
  activeRequests.clear();
}

interface EdgeFunctionResponse {
  content: string;
  mode: "live" | "not-configured";
  error?: string;
  source?: {
    reference: string;
    translation: string;
    sourceUrl: string;
  };
}

export class ProviderNotConfiguredError extends Error {
  constructor() {
    super("AI provider is not configured.");
    this.name = "ProviderNotConfiguredError";
  }
}

export class ProviderUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProviderUnavailableError";
  }
}

function getEdgeFunctionUrl(): string {
  const base = import.meta.env.VITE_SUPABASE_URL;
  if (!base) throw new ProviderNotConfiguredError();
  let url: URL;
  try { url = new URL(base); } catch { throw new ProviderNotConfiguredError(); }
  if (url.protocol !== "https:" || !/^[a-z0-9-]+\.supabase\.co$/i.test(url.hostname) ||
      url.username || url.password || url.port || url.search || url.hash || url.pathname !== "/")
    throw new ProviderNotConfiguredError();
  const slug=import.meta.env.VITE_ZAKARIA_AI_FUNCTION || "zakaria-ai-chat";
  if (slug !== "zakaria-ai-chat" && slug !== "zakaria-ai-chat-staging")
    throw new ProviderNotConfiguredError();
  return url.origin + "/functions/v1/" + slug;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!key || !sessionAccessToken) throw new ProviderNotConfiguredError();
  const generation=sessionGeneration;
  let token: string | null;
  try { token = await sessionAccessToken(); }
  catch { throw new ProviderNotConfiguredError(); }
  if (generation!==sessionGeneration || typeof token !== "string" || token.length < 16 || token.length > 4096 ||
      !/^[A-Za-z0-9._~-]+$/.test(token) || token === key)
    throw new ProviderNotConfiguredError();
  return {
    "Content-Type": "application/json",
    apikey: key,
    Authorization: "Bearer " + token,
  };
}


export const liveProvider: AiProvider = {
  id: "live",
  name: "Live AI Provider",
  isLive: true,

  async generate(request: AiProviderRequest): Promise<AiProviderResponse> {
    if(request.signal?.aborted)throw new ProviderUnavailableError("Request cancelled.");
    let payload:string;
    try{payload=makeChatPayload(request.message,request.history,request.responseMode ?? DEFAULT_AI_RESPONSE_MODE)}catch(e){throw new ProviderUnavailableError(e instanceof Error?e.message:"Invalid request.");}
    const url = getEdgeFunctionUrl();
    const generation=sessionGeneration;
    const headers = await getAuthHeaders();
    if(generation!==sessionGeneration)throw new ProviderNotConfiguredError();
    if(request.signal?.aborted)throw new ProviderUnavailableError("Request cancelled.");

    const controller = new AbortController();
    const cancel=()=>controller.abort();
    request.signal?.addEventListener("abort",cancel,{once:true});
    activeRequests.add(controller);
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const cleanup=()=>{clearTimeout(timeout);activeRequests.delete(controller);request.signal?.removeEventListener("abort",cancel)};
    try {

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        redirect: "error",
        cache: "no-store",
        credentials: "omit",
        headers,
        body: payload,
        signal: controller.signal,
      });
    } catch (err) {
      cleanup();
      if(request.signal?.aborted||generation!==sessionGeneration)throw new ProviderUnavailableError("Request cancelled or session changed.");
      if (err instanceof DOMException && err.name === "AbortError") {
        throw new ProviderUnavailableError("The request timed out. Please try again.");
      }
      throw new ProviderUnavailableError("Could not reach the AI service. Please check your connection and try again.");
    }

    if(request.signal?.aborted||controller.signal.aborted||generation!==sessionGeneration){try{void response.body?.cancel().catch(()=>{})}catch{}cleanup();throw new ProviderUnavailableError("Account session changed. Response discarded.");}

    if (!response.ok) {
      try{void response.body?.cancel().catch(()=>{})}catch{}
      cleanup();
      // Never expose raw error details to the user — return a generic message.
      if (response.status === 429) {
        throw new ProviderUnavailableError("Too many requests. Please wait a moment and try again.");
      }
      if (response.status === 504) {
        throw new ProviderUnavailableError("The request timed out. Please try again.");
      }
      throw new ProviderUnavailableError("The AI service encountered an error. Please try again later.");
    }

    let data: EdgeFunctionResponse;
    try {
      data = await readBoundedJson(response,96000,controller.signal) as EdgeFunctionResponse;
    } catch {
      if(controller.signal.aborted||request.signal?.aborted||generation!==sessionGeneration) {
        throw new ProviderUnavailableError("Request cancelled, timed out or account session changed. Response discarded.");
      }
      throw new ProviderUnavailableError("Received an invalid response from the AI service.");
    } finally {cleanup();}
    if(controller.signal.aborted||request.signal?.aborted||generation!==sessionGeneration)throw new ProviderUnavailableError("Request cancelled, timed out or account session changed. Response discarded.");

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new ProviderUnavailableError("Received an invalid response from the AI service.");
    }
    if (data.mode === "not-configured") {
      throw new ProviderNotConfiguredError();
    }
    if (data.mode !== "live" || typeof data.content !== "string" ||
        !data.content.trim() || data.content.length > 12000) {
      throw new ProviderUnavailableError("The AI service returned an invalid answer. No live answer was accepted.");
    }

    if(data.source!==undefined&&!safeQuranCitationUrl(data.source))throw new ProviderUnavailableError("The AI service returned invalid source metadata.");
    const safeSource=data.source;
    const requested=parseQuranRef(request.message);
    const retrieved=safeSource?parseQuranRef(safeSource.reference):null;
    // A source-shaped URL is not independent proof of retrieval. Reject mismatches and unsupported citation patterns.
    if(safeSource&&(!requested||!retrieved||requested.surah!==retrieved.surah||requested.ayah!==retrieved.ayah))throw new ProviderUnavailableError("The AI service returned a mismatched source. No answer was accepted.");
    const scan=scanCitations(data.content,retrieved?[retrieved]:[]);
    if(scan.hasFindings)return {content:buildCitationFallbackResponse(scan.findings,null),mode:"live"};
    if(explicitClaimBlocks(data.content,retrieved?retrieved.surah+":"+retrieved.ayah:null).length)return {content:claimBlockNotice(),mode:"live"};
    return {
      content: data.content,
      mode: "live",
      ...(safeSource ? { source: safeSource } : {}),
    };
    } finally {cleanup();}
  },
};
