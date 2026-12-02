import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import fixtures from "./fixtures/executions.json";
import type { ExecutionTrace } from "../src/types/trace";
import { isExecutionTrace } from "../src/types/validateTrace";
import { explainStep } from "../src/learning/explainStep";
import { valueText } from "../src/learning/valueText";
import { activeConnections, buildScene } from "../src/visualization/layout";
import { Visualization } from "../src/visualization/Visualization";

it("draws C pointers to exact cells and restores the original targets/values on replay", () => {
  const trace = fixtures.c_pointers.trace as ExecutionTrace;
  const scene = buildScene(trace);
  const { rerender } = render(<Visualization snapshot={trace.snapshots[3]} previous={trace.snapshots[2]} scene={scene} />);
  const originalX = screen.getByTestId("array-o1").getAttribute("data-x");
  const originalY = screen.getByTestId("array-o1").getAttribute("data-y");
  expect(screen.getByRole("button", { name: "Array a position 1, value 8" })).toBeTruthy();
  const p = activeConnections(scene, trace.snapshots[3]).find(edge => "name" in edge.source && edge.source.name === "p")!;
  const q = activeConnections(scene, trace.snapshots[3]).find(edge => "name" in edge.source && edge.source.name === "q")!;
  expect(p.location).toEqual({ objectId: "o1", index: 0 });
  expect(q.location).toEqual({ objectId: "o1", index: 1 });
  expect(p.points.at(-1)).not.toEqual(q.points.at(-1));
  const sharedEndpoints = activeConnections(scene, trace.snapshots[4]).filter(edge => edge.location && "index" in edge.location && edge.location.index === 1).map(edge => edge.points.at(-1)!);
  expect(Math.abs(sharedEndpoints[0].x - sharedEndpoints[1].x)).toBeGreaterThan(14);
  rerender(<Visualization snapshot={trace.snapshots[5]} previous={trace.snapshots[4]} scene={scene} />);
  expect(screen.getByRole("button", { name: "Array a position 1, value 10" })).toBeTruthy();
  expect(screen.getByTestId("cell-o1-1").getAttribute("class")).toContain("tone-write");
  expect(screen.getByTestId("array-o1").getAttribute("data-x")).toBe(originalX);
  expect(screen.getByTestId("array-o1").getAttribute("data-y")).toBe(originalY);
  rerender(<Visualization snapshot={trace.snapshots[3]} previous={trace.snapshots[2]} scene={scene} />);
  expect(screen.getByRole("button", { name: "Array a position 1, value 8" })).toBeTruthy();
});
it("rewires scalar addresses and retains the departing arrow briefly", () => {
  const trace = fixtures.c_scalar_pointers.trace as ExecutionTrace; const scene = buildScene(trace);
  const { rerender } = render(<Visualization snapshot={trace.snapshots[4]} scene={scene} />);
  rerender(<Visualization snapshot={trace.snapshots[5]} previous={trace.snapshots[4]} scene={scene} />);
  expect(screen.getByTestId("previous-reference").getAttribute("data-target-name")).toBe("x");
  expect(activeConnections(scene, trace.snapshots[5]).filter(edge => edge.target === "name:y")).toHaveLength(1);
  expect(activeConnections(scene, trace.snapshots[5]).filter(edge => edge.target === "name:x")).toHaveLength(1);
});
it("shows uninitialized and NULL states honestly, without invented targets", () => {
  const trace = fixtures.c_uninitialized.trace as ExecutionTrace;
  render(<Visualization snapshot={trace.snapshots[2]} scene={buildScene(trace)} />);
  expect(screen.getByRole("button", { name: "Variable x, value not set" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Variable x, value not set" }));
  expect(screen.getByText("No value has been assigned to this storage yet.")).toBeTruthy();
  const nullTrace = fixtures.c_null_error.trace as ExecutionTrace;
  expect(activeConnections(buildScene(nullTrace), nullTrace.snapshots[2])).toHaveLength(0);
  expect(valueText(nullTrace.snapshots[2].environment.p)).toBe("NULL");
});
it("marks one-past pointers separately from real cells", () => {
  const trace = fixtures.c_one_past.trace as ExecutionTrace; const scene = buildScene(trace);
  render(<Visualization snapshot={trace.snapshots[2]} scene={scene} />);
  expect(screen.getByText("past end")).toBeTruthy();
  expect(screen.queryByTestId("cell-o1-2")).toBeNull();
  expect(activeConnections(scene, trace.snapshots[2]).some(edge => edge.pastEnd)).toBe(true);
});
it("explains actual storage and indirect writes without recognizing the program", () => {
  const trace = fixtures.c_pointers.trace as ExecutionTrace; const labels = buildScene(trace).labels;
  expect(explainStep("", trace, 1, labels).body).toContain("a reserves 3 numbered cells");
  expect(explainStep("", trace, 3, labels).body).toContain("q now points to Array a[1]");
  expect(explainStep("", trace, 5, labels).body).toBe("Writing through p changes Array a[1] from 8 to 10.");
  const scalar = fixtures.c_scalar_pointers.trace as ExecutionTrace;
  expect(explainStep("", scalar, 6).body).toBe("Writing through p changes y from 2 to 7.");
  const nullTrace = fixtures.c_null_error.trace as ExecutionTrace;
  expect(explainStep("", nullTrace, 3).body).toContain("points to no object");
});
it("rejects corrupt addresses, extra-past-end positions, unknown storage and old-schema pointers", () => {
  const trace = fixtures.c_pointers.trace as ExecutionTrace;
  expect(isExecutionTrace(trace)).toBe(true);
  for (const target of [{ objectId: "missing", index: 0 }, { objectId: "o1", index: 4 }, { objectId: "o1", index: -1 }, { name: "missing", offset: 0 }, { name: "a", offset: 0 }, { name: "p", offset: 2 }]) {
    const bad = structuredClone(trace);
    bad.snapshots[2].environment.p = { kind: "pointer", target, pointeeType: "int" };
    expect(isExecutionTrace(bad)).toBe(false);
  }
  expect(isExecutionTrace({ ...trace, schemaVersion: 1 })).toBe(false);
  expect(isExecutionTrace({ ...trace, schemaVersion: "2" })).toBe(false);
});

it("rejects typed storage and indirect-write metadata that contradict the memory state", () => {
  const bad = structuredClone(fixtures.c_pointers.trace) as ExecutionTrace;
  bad.snapshots[2].environment.p = { kind: "pointer", target: { objectId: "o1", index: 0 }, pointeeType: "int*" };
  expect(isExecutionTrace(bad)).toBe(false);
  const badCell = structuredClone(fixtures.c_pointers.trace) as ExecutionTrace;
  badCell.snapshots[1].heap.o1.items[0] = { kind: "pointer", target: null, pointeeType: "int" };
  expect(isExecutionTrace(badCell)).toBe(false);
  const badWrite = structuredClone(fixtures.c_pointers.trace) as ExecutionTrace;
  badWrite.snapshots[5].changes.push({ kind: "write", name: "p", through: "a" });
  expect(isExecutionTrace(badWrite)).toBe(false);
});
