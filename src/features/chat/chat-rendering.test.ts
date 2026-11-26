import {createElement,createRef} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,it,expect} from "vitest";
import {ChatSection} from "../../components/ChatSection";
import type {ChatMessage} from "./types";
function render(status:"unverified"|"live"|"demo"|"unavailable",source?:ChatMessage["source"],live=false){
 const messages:ChatMessage[]=source?[{id:"a",role:"assistant",content:"Educational response",status:"live",timestamp:0,source}]:[];
 return renderToStaticMarkup(createElement(ChatSection,{
  connectionStatus:status,messages,isLoading:false,input:"",onInputChange:()=>{},onSend:()=>{},
  onRetry:()=>{},onLiveSend:live?()=>{}:undefined,onExampleClick:()=>{},messagesEndRef:createRef<HTMLDivElement>()
 }));
}
describe("rendered Islamic chat safety",()=>{
 it("shows a separate live send only when enabled and explains local sending",()=>{expect(render("unverified")).not.toContain("Send this question to staging AI");expect(render("unverified",undefined,true)).toContain("Send this question to staging AI");expect(render("unverified")).toContain("regular Send uses the local prototype")});
 it("does not advertise an untested live connection",()=>{const html=render("unverified");expect(html).toContain("AI connection unverified");expect(html).not.toContain("Live AI is connected");});
 it("labels demo-only and network-failure modes",()=>{expect(render("demo")).toContain("Prototype responses only");expect(render("unavailable")).toContain("AI service unavailable")});
 it("hides a dangerous server-provided citation URL",()=>{const html=render("live",{reference:"2:255",translation:"test",sourceUrl:"javascript:alert(1)"});expect(html).not.toContain("javascript:");expect(html).toContain("source link could not be validated")});
 it("links only a validated canonical verse reference",()=>{const html=render("live",{reference:"2:255",translation:"Saheeh International",sourceUrl:"https://quran.com/2:255"});expect(html).toContain('href="https://quran.com/2:255"');expect(html).toContain("text not independently checked")});
});
