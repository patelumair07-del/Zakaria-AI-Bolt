import { describe, expect, it, vi } from "vitest";
import { attachPrivatePageLifecycle, type PageLifecycleTarget } from "./page-lifecycle";

function lifecycleTarget() {
  const listeners = new Map<string, Set<EventListener>>();
  const target: PageLifecycleTarget = {
    addEventListener(type, listener) {
      const bucket = listeners.get(type) ?? new Set<EventListener>();
      bucket.add(listener as EventListener);
      listeners.set(type, bucket);
    },
    removeEventListener(type, listener) {
      listeners.get(type)?.delete(listener as EventListener);
    },
  };
  return {
    target,
    dispatch(type: string, event: Event = new Event(type)) {
      for (const listener of [...(listeners.get(type) ?? [])]) listener(event);
    },
    count(type: string) {
      return listeners.get(type)?.size ?? 0;
    },
  };
}

describe("private page lifecycle", () => {
  it("clears private state when the document is hidden for navigation", () => {
    const events = lifecycleTarget();
    const clear = vi.fn();
    const detach = attachPrivatePageLifecycle(events.target, clear);

    events.dispatch("pagehide");

    expect(clear).toHaveBeenCalledOnce();
    detach();
  });

  it("clears private state when a page is restored from the back-forward cache", () => {
    const events = lifecycleTarget();
    const clear = vi.fn();
    const detach = attachPrivatePageLifecycle(events.target, clear);
    const restore = new Event("pageshow");
    Object.defineProperty(restore, "persisted", { value: true });

    events.dispatch("pageshow", restore);

    expect(clear).toHaveBeenCalledOnce();
    detach();
  });

  it("does not clear private state on an ordinary first pageshow", () => {
    const events = lifecycleTarget();
    const clear = vi.fn();
    const detach = attachPrivatePageLifecycle(events.target, clear);

    events.dispatch("pageshow");

    expect(clear).not.toHaveBeenCalled();
    detach();
  });

  it("removes both lifecycle listeners when detached", () => {
    const events = lifecycleTarget();
    const detach = attachPrivatePageLifecycle(events.target, vi.fn());

    expect(events.count("pagehide")).toBe(1);
    expect(events.count("pageshow")).toBe(1);

    detach();

    expect(events.count("pagehide")).toBe(0);
    expect(events.count("pageshow")).toBe(0);
    events.dispatch("pagehide");
    events.dispatch("pageshow", Object.assign(new Event("pageshow"), { persisted: true }));
  });
});
