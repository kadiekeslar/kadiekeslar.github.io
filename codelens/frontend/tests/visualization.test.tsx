import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import fixtures from "./fixtures/executions.json";
import type { ExecutionTrace } from "../src/types/trace";
import { Visualization } from "../src/visualization/Visualization";
import { buildScene } from "../src/visualization/layout";

it("renders cyclic references by identity without recursive rendering or exposed IDs", () => {
  const trace = fixtures.cycle.trace as ExecutionTrace;
  render(<Visualization snapshot={trace.snapshots.at(-1)!} scene={buildScene(trace)} />);
  expect(screen.getByRole("button", { name: "List 1 position 0, value List 1" })).toBeTruthy();
  expect(screen.getAllByTestId("reference-arrow")).toHaveLength(2); expect(screen.queryByText("@o1")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "List 1 position 0, value List 1" }));
  expect(screen.getByText("Shared by: a")).toBeTruthy();
});
it("keeps slots and viewBox fixed throughout nested allocation and backward replay", () => {
  const trace = fixtures.nested_sharing.trace as ExecutionTrace; const scene = buildScene(trace);
  const { rerender } = render(<Visualization snapshot={trace.snapshots[1]} scene={scene} />);
  const y = screen.getByTestId("array-o1").getAttribute("data-y");
  const box = screen.getByRole("group", { name: "Execution memory visualization" }).getAttribute("viewBox");
  rerender(<Visualization snapshot={trace.snapshots.at(-1)!} scene={scene} />);
  expect(screen.getByTestId("array-o1").getAttribute("data-y")).toBe(y);
  expect(screen.getByRole("group", { name: "Execution memory visualization" }).getAttribute("viewBox")).toBe(box);
  rerender(<Visualization snapshot={trace.snapshots[1]} scene={scene} />);
  expect(screen.getByTestId("array-o1").getAttribute("data-y")).toBe(y);
});
it("highlights changes and fades unrelated objects without removing them", () => {
  const trace = fixtures.rewiring.trace as ExecutionTrace;
  render(<Visualization snapshot={trace.snapshots[4]} previous={trace.snapshots[3]} scene={buildScene(trace)} />);
  expect(screen.getByTestId("variable-selected").getAttribute("class")).toContain("tone-write");
  expect(screen.getByTestId("array-o1").getAttribute("class")).toContain("muted");
  expect(screen.getByTestId("array-o2").getAttribute("class")).not.toContain("muted");
});
it("briefly retains a departing reference when a name is rewired", () => {
  const trace = fixtures.rewiring.trace as ExecutionTrace; const scene = buildScene(trace);
  const { rerender } = render(<Visualization snapshot={trace.snapshots[3]} scene={scene} />);
  rerender(<Visualization snapshot={trace.snapshots[4]} previous={trace.snapshots[3]} scene={scene} />);
  expect(screen.getAllByTestId("previous-reference")).toHaveLength(1);
  expect(screen.getByTestId("previous-reference").getAttribute("data-target")).toBe("o1");
  expect(screen.getAllByTestId("reference-arrow").some(edge => edge.getAttribute("data-target") === "o2")).toBe(true);
});

it("fades unrelated nested branches instead of highlighting the whole graph", () => {
  const trace = fixtures.nested_sharing.trace as ExecutionTrace;
  render(<Visualization snapshot={trace.snapshots[4]} previous={trace.snapshots[3]} scene={buildScene(trace)} />);
  expect(screen.getByTestId("array-o1").getAttribute("class")).not.toContain("muted");
  expect(screen.getByTestId("array-o2").getAttribute("class")).toContain("muted");
  expect(screen.getByTestId("array-o3").getAttribute("class")).toContain("muted");
});

it("clears an inspection when replay moves before that name exists", () => {
  const trace = fixtures.rewiring.trace as ExecutionTrace;
  const scene = buildScene(trace);
  const { rerender } = render(<Visualization snapshot={trace.snapshots[5]} scene={scene} />);
  fireEvent.click(screen.getByRole("button", { name: "Variable unrelated, value 99" }));
  rerender(<Visualization snapshot={trace.snapshots[1]} scene={scene} />);
  expect(screen.queryByRole("button", { name: "Clear selection" })).toBeNull();
  expect(screen.getByTestId("array-o1").getAttribute("class")).not.toContain("muted");
});

for (const language of ["c", "cpp", "sml"] as const) {
  it(`renders ${language} real execution with the common variable renderer`, () => {
    const trace = fixtures[`${language}_scalars`].trace as ExecutionTrace;
    render(<Visualization snapshot={trace.snapshots[2]} previous={trace.snapshots[1]} scene={buildScene(trace)} />);
    expect(screen.getByRole("group", { name: "Execution memory visualization" })).toBeTruthy();
    expect(screen.getAllByTestId(/variable-/).length).toBeGreaterThan(0);
    expect(screen.queryByTestId(/array-/)).toBeNull();
  });
}
