import { describe, expect, it } from "vitest";
import { getShareableDemoUrl, makeWhatsAppDemoMessage } from "./public-demo-url";

describe("public demo sharing", () => {
  it.each([
    "https://bolt.new/~/sb1-uv1p9hk9",
    "https://www.bolt.new/~/sb1-uv1p9hk9",
    "https://workspace.bolt.new/foo",
    "https://replit.com/@Patelumair/Zakaria-AI",
    "https://workspace.replit.dev/",
    "https://stackoverflow.replit.com/",
    "https://stackblitz.com/edit/zakaria-ai",
    "https://my-preview.webcontainer.io/",
    "https://github.com/patelumair07-del/Zakaria-AI-Bolt",
    "https://localhost:5173",
    "https://editor.localhost",
    "https://my-site.internal",
    "https://192.168.1.18",
    "https://example.com",
    "https://user:secret@myapp.bolt.host/",
    "https://myapp.bolt.host:4443/",
    "https://zakaria-ai-preview-lab.vercel.app/",
    "https://zakaria-ai-preview-cl4xlbx37-chat-7df1.vercel.app/",
    "https://zakaria--draft-team.vercel.app/",
    "https://my-staging-site.vercel.app/",
  ])("rejects editor/private or placeholder URL: %s", url => {
    expect(getShareableDemoUrl(url).ok).toBe(false);
  });

  it("rejects invalid and non-HTTPS addresses", () => {
    expect(getShareableDemoUrl("not a URL")).toEqual({ ok: false, reason: "invalid-url" });
    expect(getShareableDemoUrl("http://myapp.bolt.host/")).toEqual({ ok: false, reason: "non-https" });
    expect(getShareableDemoUrl("javascript:alert(1)")).toEqual({ ok: false, reason: "non-https" });
  });

  it.each([
    ["https://myapp.bolt.host/path?token=secret#notebook", "https://myapp.bolt.host/"],
    ["https://zakaria-demo.replit.app/#chat", "https://zakaria-demo.replit.app/"],
    ["https://zakaria.netlify.app/#start-here", "https://zakaria.netlify.app/"],
    ["https://zakaria.vercel.app/?session=123", "https://zakaria.vercel.app/"],
    ["https://zakaria-ai.vercel.app/#chat", "https://zakaria-ai.vercel.app/"],
    ["https://zakaria-example.org/app?private=1#account", "https://zakaria-example.org/"],
  ])("keeps only HTTPS public site origin: %s", (input, expected) => {
    expect(getShareableDemoUrl(input)).toEqual({ ok: true, url: expected });
  });

  it("makes a clearly labelled independent educational prototype message", () => {
    const message = makeWhatsAppDemoMessage("https://myapp.bolt.host/");
    expect(message).toContain("https://myapp.bolt.host/");
    expect(message).toContain("not an officially approved Zakaria Masjid service");
    expect(message).toContain("Assalamu Alaikum");
    expect(message).toContain("Please don't enter sensitive information.");
  });

  it("refuses to compose a message from private editor, query or hash URLs", () => {
    expect(() => makeWhatsAppDemoMessage("https://bolt.new/~/project")).toThrow();
    expect(() => makeWhatsAppDemoMessage("https://myapp.bolt.host/#private")).toThrow();
    expect(() => makeWhatsAppDemoMessage("https://myapp.bolt.host/?token=x")).toThrow();
    expect(() => makeWhatsAppDemoMessage("https://myapp.bolt.host/")).not.toThrow();
  });
});
