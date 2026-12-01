import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import App from "../src/App";
import fixtures from "./fixtures/executions.json";

afterEach(() => vi.unstubAllGlobals());
const respond = (trace: unknown) => new Response(JSON.stringify(trace), { status: 200 });

it("runs real-trace data, highlights lines, and restores old cell values when stepping backward", async () => {
  const fetchMock = vi.fn().mockResolvedValue(respond(fixtures.arrays.trace));
  vi.stubGlobal("fetch", fetchMock);
  render(<App />);
  expect((screen.getByRole("button", { name: "Next" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Run code" }));
  await screen.findByText("Before execution");
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByTestId("line-highlight").getAttribute("data-line")).toBe("1");
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getAllByTestId("reference-arrow")).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByTestId("cell-o1-1").textContent).toContain("9");
  expect(screen.getByTestId("cell-o1-1").getAttribute("class")).toContain("write");
  fireEvent.click(screen.getByRole("button", { name: "Previous" }));
  expect(screen.getByTestId("cell-o1-1").textContent).not.toContain("9");
  expect(screen.getByTestId("line-highlight").getAttribute("data-line")).toBe("2");
  fireEvent.click(screen.getByRole("button", { name: "Variable values, value @o1" }));
  const aliases = screen.getByText(/Referenced by:/).textContent;
  expect(aliases).toContain("values");
  expect(aliases).toContain("other");
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  expect(screen.queryByTestId("variable-values")).toBeNull();
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("invalidates a trace when edited and sends the changed source on rerun", async () => {
  const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(respond(fixtures.arrays.trace)));
  vi.stubGlobal("fetch", fetchMock);
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Run code" }));
  await screen.findByText("Before execution");
  fireEvent.change(screen.getByRole("textbox", { name: "Python code" }), { target: { value: "x = 42" } });
  expect(screen.getByText("Run your code to create a trace")).toBeTruthy();
  expect((screen.getByRole("button", { name: "Next" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Run code" }));
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  expect(JSON.parse(fetchMock.mock.calls[1][1].body).source).toBe("x = 42");
});

it("ignores a stale response after code changes", async () => {
  let resolve!: (response: Response) => void;
  vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(r => { resolve = r; })));
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Run code" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Python code" }), { target: { value: "x = 99" } });
  await act(async () => { resolve(respond(fixtures.arrays.trace)); });
  expect(screen.queryByText("Before execution")).toBeNull();
  expect(screen.getByText("Run your code to create a trace")).toBeTruthy();
});

it("shows backend diagnostics, highlights the failed line, and preserves the last valid array", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respond(fixtures.bounds_error.trace)));
  render(<App />);
  fireEvent.change(screen.getByRole("combobox", { name: "Example program" }), { target: { value: "bounds" } });
  fireEvent.click(screen.getByRole("button", { name: "Run code" }));
  await screen.findByRole("alert");
  expect(screen.getByText("Index 3 is outside a list of length 3.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Inspect error" }));
  expect(screen.getByTestId("line-highlight").getAttribute("data-line")).toBe("2");
  expect(screen.getByTestId("cell-o1-1").textContent).toContain("1");
  expect(screen.getByText("Stopped at line 2", { selector: ".event-tag" })).toBeTruthy();
});

it("reports a disconnected backend instead of creating fake execution frames", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Run code" }));
  expect((await screen.findByRole("alert")).textContent).toContain("Start Flask on port 5001");
  expect(screen.queryByTestId("variable-values")).toBeNull();
});
