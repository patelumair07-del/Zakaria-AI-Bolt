import { describe, it, expect } from "vitest";
import { demoProvider } from "../demo";

describe("demoProvider", () => {
  it("reports isLive as false", () => {
    expect(demoProvider.isLive).toBe(false);
  });

  it("returns mode 'demo' not 'live'", async () => {
    const result = await demoProvider.generate({ message: "hello" });
    expect(result.mode).toBe("demo");
  });

  it("includes prototype disclaimer in every response", async () => {
    const result = await demoProvider.generate({ message: "hello" });
    expect(result.content).toContain("Prototype response");
    expect(result.content).toContain("no live AI is connected");
  });

  it("does not fabricate prayer times", async () => {
    const result = await demoProvider.generate({ message: "What are the prayer times?" });
    expect(result.content).toContain("don't currently have verified");
    expect(result.content).toContain("no live");
  });

  it("does not fabricate Qur'an verses", async () => {
    const result = await demoProvider.generate({ message: "Can you give me a Quran verse?" });
    expect(result.content).toContain("not able to provide");
    expect(result.content).toContain("qualified scholar");
  });

  it("does not fabricate community events", async () => {
    const result = await demoProvider.generate({ message: "What events are happening?" });
    expect(result.content).toContain("don't currently have verified");
  });

  it("does not fabricate Rida programme details", async () => {
    const result = await demoProvider.generate({ message: "Tell me about Rida Boys" });
    expect(result.content).toContain("don't have verified programme details");
  });

  it("does not fabricate contact information", async () => {
    const result = await demoProvider.generate({ message: "What is the masjid phone number?" });
    expect(result.content).toContain("don't have verified contact details");
  });

  it("default response explains no live AI is connected", async () => {
    const result = await demoProvider.generate({ message: "xyz random question" });
    expect(result.content).toContain("not connected to a live AI model");
  });

  it("does not return any sources (no fabricated references)", async () => {
    const result = await demoProvider.generate({ message: "What is Islam?" });
    expect(result.sources).toBeUndefined();
  });

  it("id contains 'demo'", () => {
    expect(demoProvider.id).toContain("demo");
  });

  it("name indicates no live AI", () => {
    expect(demoProvider.name.toLowerCase()).toContain("no live ai");
  });

  it("does not fabricate Zakaria Masjid contact details", async () => {
    const result = await demoProvider.generate({ message: "What is the masjid address?" });
    expect(result.content).toContain("don't have verified contact details");
  });

  it("refers to qualified scholar for religious rulings", async () => {
    const result = await demoProvider.generate({ message: "Tell me about Ramadan fasting" });
    expect(result.content).toContain("qualified scholar");
  });
});
