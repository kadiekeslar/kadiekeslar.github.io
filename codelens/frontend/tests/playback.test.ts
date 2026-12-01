import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import fixtures from "./fixtures/executions.json";
import type { ExecutionTrace } from "../src/types/trace";
import { usePlayback } from "../src/playback/usePlayback";

const trace = fixtures.arrays.trace as ExecutionTrace;
afterEach(() => vi.useRealTimers());

it("clamps steps, restores earlier snapshots, and resets without execution", () => {
  const { result } = renderHook(() => usePlayback(trace));
  expect(result.current.index).toBe(0);
  act(() => result.current.goTo(3));
  expect(result.current.snapshot?.heap.o1.items[1]).toEqual({ kind: "int", value: 9 });
  act(() => result.current.goTo(2));
  expect(result.current.snapshot?.heap.o1.items[1]).toEqual({ kind: "int", value: 1 });
  act(() => result.current.goTo(999));
  expect(result.current.index).toBe(5);
  act(() => result.current.goTo(-9));
  expect(result.current.index).toBe(0);
});

it("plays at the selected speed, pauses, and stops at the last snapshot", () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => usePlayback(trace));
  act(() => result.current.setDelay(350));
  act(() => result.current.toggle());
  act(() => vi.advanceTimersByTime(350));
  expect(result.current.index).toBe(1);
  act(() => result.current.toggle());
  act(() => vi.advanceTimersByTime(1000));
  expect(result.current.index).toBe(1);
  act(() => result.current.goTo(result.current.last - 1));
  act(() => result.current.toggle());
  act(() => vi.advanceTimersByTime(350));
  expect(result.current.index).toBe(result.current.last);
  expect(result.current.playing).toBe(false);
});

it("clears playback when the source invalidates its trace", () => {
  const { result, rerender } = renderHook(({ current }: { current: ExecutionTrace | null }) => usePlayback(current), { initialProps: { current: trace as ExecutionTrace | null } });
  act(() => result.current.goTo(3));
  rerender({ current: null });
  expect(result.current.index).toBe(0);
  expect(result.current.snapshot).toBeNull();
  expect(result.current.playing).toBe(false);
});
