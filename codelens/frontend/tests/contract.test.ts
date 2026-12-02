import { afterEach, describe, expect, it, vi } from "vitest";
import fixtures from "./fixtures/executions.json";
import { isExecutionTrace } from "../src/types/validateTrace";
import { executeCode } from "../src/api/client";

afterEach(() => vi.unstubAllGlobals());

describe("real multilingual Flask trace contract", () => {
  for (const [name, fixture] of Object.entries(fixtures)) {
    it(`accepts ${name}`, () => expect(isExecutionTrace(fixture.trace)).toBe(true));
  }
  it("rejects an unknown or malformed language", () => {
    expect(isExecutionTrace({ ...fixtures.variables.trace, language: 1 })).toBe(false);
    expect(isExecutionTrace({ ...fixtures.variables.trace, language: ["python"] })).toBe(false);
    expect(isExecutionTrace({ ...fixtures.variables.trace, language: "rust" })).toBe(false);
  });
  it("rejects a dangling reference", () => {
    const trace = structuredClone(fixtures.arrays.trace);
    delete trace.snapshots[1].heap.o1;
    expect(isExecutionTrace(trace)).toBe(false);
  });
  it("rejects unsafe integers and unknown heap objects", () => {
    const trace = structuredClone(fixtures.variables.trace);
    trace.snapshots[1].environment.x!.value = Number.MAX_SAFE_INTEGER + 1;
    expect(isExecutionTrace(trace)).toBe(false);
    expect(isExecutionTrace({ schemaVersion: 2, snapshots: [] })).toBe(false);
  });
  it("rejects corrupt step sequence and malformed diagnostics", () => {
    const trace = structuredClone(fixtures.bounds_error.trace);
    trace.snapshots[1].step = 9;
    expect(isExecutionTrace(trace)).toBe(false);
    expect(isExecutionTrace({ ...fixtures.bounds_error.trace, diagnostic: null })).toBe(false);
  });
});

describe("API client", () => {
  it("posts edited source and an abort signal", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(fixtures.arrays.trace), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const controller = new AbortController();
    expect(await executeCode("edited code", "", controller.signal)).toEqual(fixtures.arrays.trace);
    expect(fetchMock).toHaveBeenCalledWith("/api/execute", expect.objectContaining({
      method: "POST", body: JSON.stringify({ source: "edited code", language: "auto" }), signal: controller.signal,
    }));
  });
  it("preserves program errors returned with HTTP 200", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(fixtures.bounds_error.trace))));
    expect((await executeCode("bad index")).diagnostic?.code).toBe("INDEX_OUT_OF_RANGE");
  });
  it("reports HTTP errors and rejects malformed traces", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: "Too large" } }), { status: 413 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ schemaVersion: 1, snapshots: [{}] })));
    vi.stubGlobal("fetch", fetchMock);
    await expect(executeCode("source")).rejects.toThrow("Too large");
    await expect(executeCode("source")).rejects.toThrow("Unsupported execution trace");
  });
  it("explains unreadable backend responses", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>Bad gateway</html>", { status: 502 })));
    await expect(executeCode("source")).rejects.toThrow("backend returned unreadable data");
  });
});
