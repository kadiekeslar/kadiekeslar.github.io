import { expect, it } from "vitest";
import fixtures from "./fixtures/executions.json";
import { explainStep } from "../src/learning/explainStep";
import type { ExecutionTrace } from "../src/types/trace";
import { buildScene } from "../src/visualization/layout";
const explain = (fixture: { source: string; trace: unknown }, index: number) => {
  const trace = fixture.trace as ExecutionTrace;
  return explainStep(fixture.source, trace, index, buildScene(trace).labels);
};
it("describes real scalar changes and values read before storing a result", () => {
  expect(explain(fixtures.variables, 1).body).toBe("x now holds 2.");
  expect(explain(fixtures.variables, 2).body).toBe("y now holds 5.");
  expect(explain(fixtures.variables, 2).reads).toContain("x = 2");
  expect(explain(fixtures.variables, 3).body).toBe("x changes from 2 to 5.");
});
it("uses actual names and values rather than recognizing an example program", () => {
  const story = explain(fixtures.guided_variables, 3);
  expect(story.body).toBe("score changes from 2 to 5."); expect(story.reads).toEqual(["score = 2", "bonus = 3"]);
  const custom = structuredClone(fixtures.guided_variables.trace) as ExecutionTrace;
  custom.snapshots[3].environment.score = { kind: "int", value: 17 };
  expect(explainStep("unfamiliar source", custom, 3).body).toBe("score changes from 2 to 17.");
});
it("distinguishes list creation, aliasing, and cell mutation", () => {
  expect(explain(fixtures.arrays, 1).title).toBe("Create a list for values");
  expect(explain(fixtures.arrays, 2).body).toContain("other and values");
  expect(explain(fixtures.arrays, 3).body).toBe("Replace 1 with 9 in this cell.");
  expect(explain(fixtures.arrays, 3).why).toContain("share this list");
});
it("explains a nested mutation using the actual referenced object", () => {
  const story = explain(fixtures.nested_sharing, 4);
  expect(story.body).toBe("Replace 1 with 9 in this cell."); expect(story.title).toContain("position 0 in List 1");
  expect(story.why).toContain("position 1 in List 4");
});
it("explains rewiring without claiming a copy was made", () => {
  const story = explain(fixtures.rewiring, 4);
  expect(story.title).toBe("selected now points to List 2"); expect(story.body).toContain("selected and b");
  expect(story.why).toContain("doesn't make a new copy");
});
it("turns the actual bounds diagnostic into a beginner explanation", () => {
  const story = explain(fixtures.bounds_error, 2);
  expect(story.error).toBe(true); expect(story.body).toContain("positions start at 0 and end at 2");
  expect(story.body).toContain("position 3"); expect(story.why).toContain("changed nothing");
});
it("handles initial/completed states, syntax errors and missing traces", () => {
  expect(explain(fixtures.syntax_error, 1).title).toBe("The engine couldn't read this instruction");
  expect(explain(fixtures.variables, 0).title).toBe("A fresh start");
  expect(explain(fixtures.variables, 4).title).toBe("You reached the end!"); expect(explainStep("", null, 0).error).toBe(false);
});

it("explains SML shadowing without describing mutation of an immutable binding", () => {
  const story = explain(fixtures.sml_scalars, 3);
  expect(story.body).toBe("A new binding of x holds -6, shadowing the earlier value 3.");
  expect(story.why).toContain("immutable");
});
it("describes C and C++ scalar traces with the same reusable explanations", () => {
  expect(explain(fixtures.c_scalars, 3).body).toBe("score changes from 2 to 5.");
  expect(explain(fixtures.cpp_scalars, 2).body).toBe("x changes from 4 to 8.");
});
