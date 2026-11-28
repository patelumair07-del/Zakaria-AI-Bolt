import {demoProvider} from "../../zakaria-ai/provider/demo";
import {liveProvider,ProviderNotConfiguredError,ProviderUnavailableError} from "../../zakaria-ai/provider/live";
import {stagingLiveAiAvailable} from "../rc35/stagingSession";
import type {ChatMessage} from "./types";
import type {AiProviderResponse} from "../../zakaria-ai/provider/types";
export type ChatSendMode="offline"|"staging-live";
/** Conversation context is accepted only for an explicitly selected staging-live request. */
export async function generateChatReply(
 message:string,
 mode:ChatSendMode,
 signal:AbortSignal,
 history:ChatMessage[]=[],
):Promise<AiProviderResponse>{
 if(signal.aborted)throw new ProviderUnavailableError("Request cancelled.");
 if(mode==="offline")return demoProvider.generate({message,signal});
 if(mode!=="staging-live"||!stagingLiveAiAvailable())throw new ProviderUnavailableError("Staging AI is unavailable. Use the local preview instead.");
 try{return await liveProvider.generate({message,signal,history})}
 catch(e){if(e instanceof ProviderNotConfiguredError)throw new ProviderUnavailableError("Staging AI is not configured. Nothing was substituted for a live answer.");throw e}
}
