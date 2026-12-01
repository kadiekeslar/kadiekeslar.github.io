import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import fixtures from "./fixtures/executions.json";
import type { Snapshot } from "../src/types/trace";
import { Visualization } from "../src/visualization/Visualization";

it("renders a cyclic list by stable IDs without recursively traversing it", () => {
  const snapshot = fixtures.cycle.trace.snapshots.at(-1) as Snapshot;
  render(<Visualization snapshot={snapshot} />);
  expect(screen.getByRole("button", { name: "Array o1 index 0, value @o1" })).toBeTruthy();
  expect(screen.getAllByTestId("reference-arrow")).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "Array o1 index 0, value @o1" }));
  expect(screen.getByText("Referenced by: a")).toBeTruthy();
});
