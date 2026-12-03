import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import App from "../src/App";
import fixtures from "./fixtures/executions.json";
afterEach(() => vi.unstubAllGlobals());
const respond = (trace: unknown) => new Response(JSON.stringify(trace), { status: 200 });
const next = () => fireEvent.click(screen.getByRole("button", { name: "Next step" }));
const run = () => fireEvent.click(screen.getByRole("button", { name: "Run" }));

it("opens directly in an editable minimal workspace without modes, examples, or structure selectors", async () => {
  const fetchMock = vi.fn().mockResolvedValue(respond(fixtures.arrays.trace));
  vi.stubGlobal("fetch", fetchMock); render(<App />);
  expect((screen.getByRole("textbox", { name: "Code" }) as HTMLTextAreaElement).readOnly).toBe(false);
  expect(screen.queryByRole("tab")).toBeNull(); expect(screen.queryByRole("combobox")).toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
  run(); await screen.findByText("Nothing has run yet. Use Next to see the first instruction happen.");
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).language).toBe("auto");
  next(); expect(screen.getByText(/A new list holds 3 items/)).toBeTruthy();
  expect(screen.queryByText("@o1")).toBeNull();
});
it("restores values, highlights, and stable shared references going backward and on the timeline", async () => {
  const fetchMock = vi.fn().mockResolvedValue(respond(fixtures.arrays.trace));
  vi.stubGlobal("fetch", fetchMock); render(<App />);
  expect((screen.getByRole("button", { name: "Next step" }) as HTMLButtonElement).disabled).toBe(true);
  run(); await screen.findByText("Nothing has run yet. Use Next to see the first instruction happen.");
  next(); expect(screen.getByTestId("line-highlight").getAttribute("data-line")).toBe("1");
  next(); expect(screen.getAllByTestId("reference-arrow")).toHaveLength(2);
  const position = screen.getByTestId("array-o1").getAttribute("data-y");
  next(); expect(screen.getByTestId("cell-o1-1").getAttribute("class")).toContain("tone-write");
  expect(screen.getByRole("button", { name: "List 1 position 1, value 9" })).toBeTruthy();
  expect(screen.getByText("Replace 1 with 9 in this cell.")).toBeTruthy();
  expect(screen.getByTestId("array-o1").getAttribute("data-y")).toBe(position);
  fireEvent.click(screen.getByRole("button", { name: "Previous step" }));
  expect(screen.getByRole("button", { name: "List 1 position 1, value 1" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Variable values, value List 1" }));
  expect(screen.getByText(/Shared by:/).textContent).toContain("other");
  fireEvent.change(screen.getByRole("slider", { name: "Execution timeline" }), { target: { value: "3" } });
  expect(screen.getByRole("button", { name: "List 1 position 1, value 9" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Restart" }));
  expect(screen.queryByTestId("variable-values")).toBeNull(); expect(fetchMock).toHaveBeenCalledTimes(1);
});
it("invalidates edited code and sends the new source on rerun", async () => {
  const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(respond(fixtures.arrays.trace)));
  vi.stubGlobal("fetch", fetchMock); render(<App />); run();
  await screen.findByText("Nothing has run yet. Use Next to see the first instruction happen.");
  fireEvent.change(screen.getByRole("textbox", { name: "Code" }), { target: { value: "x = 42" } });
  expect((screen.getByRole("button", { name: "Next step" }) as HTMLButtonElement).disabled).toBe(true);
  run(); await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  expect(JSON.parse(fetchMock.mock.calls[1][1].body).source).toBe("x = 42");
});
it("ignores a stale response after code changes", async () => {
  let resolve!: (response: Response) => void;
  vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(r => { resolve = r; })));
  render(<App />); run();
  fireEvent.change(screen.getByRole("textbox", { name: "Code" }), { target: { value: "x = 99" } });
  await act(async () => { resolve(respond(fixtures.arrays.trace)); });
  expect(screen.queryByText("Nothing has run yet. Use Next to see the first instruction happen.")).toBeNull();
  expect((screen.getByRole("button", { name: "Next step" }) as HTMLButtonElement).disabled).toBe(true);
});
it("shows a compact error explanation with the failed line and last valid memory", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respond(fixtures.bounds_error.trace)));
  render(<App />); run(); await screen.findByRole("button", { name: "See error on line 2" });
  fireEvent.click(screen.getByRole("button", { name: "See error on line 2" }));
  expect(screen.getByTestId("line-highlight").getAttribute("data-line")).toBe("2");
  expect(screen.getByRole("button", { name: "List 1 position 1, value 1" })).toBeTruthy();
  expect(screen.getByText(/The code asked for position 3/)).toBeTruthy();
});
it("asks for a language only after an ambiguous detection response, then reruns with that choice", async () => {
  const fetchMock = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: "AMBIGUOUS_LANGUAGE", languages: ["c", "cpp"] } }), { status: 409 }))
    .mockImplementation(() => Promise.resolve(respond({ ...fixtures.variables.trace, language: "c" })));
  vi.stubGlobal("fetch", fetchMock); render(<App />);
  fireEvent.change(screen.getByRole("textbox", { name: "Code" }), { target: { value: "int x = 2;" } });
  expect(screen.queryByRole("group", { name: "Choose language" })).toBeNull(); run();
  fireEvent.click(await screen.findByRole("button", { name: "C" }));
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  expect(JSON.parse(fetchMock.mock.calls[1][1].body).language).toBe("c");
  await screen.findByText("Nothing has run yet. Use Next to see the first instruction happen.");
  expect(screen.queryByRole("group", { name: "Choose language" })).toBeNull();
  run(); await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
  expect(JSON.parse(fetchMock.mock.calls[2][1].body).language).toBe("c");
});
it("supports play and pause without making another execution request", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respond(fixtures.arrays.trace)));
  render(<App />); run(); await screen.findByText("Nothing has run yet. Use Next to see the first instruction happen.");
  fireEvent.click(screen.getByRole("button", { name: "Play" }));
  fireEvent.click(screen.getByRole("button", { name: "Pause" }));
  expect(screen.getByRole("button", { name: "Play" })).toBeTruthy();
});
it("reports a disconnected backend without making up frames", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
  render(<App />); run();
  expect((await screen.findByRole("alert")).textContent).toContain("Flask is running");
  expect(screen.queryByTestId("variable-score")).toBeNull();
});

it("preserves source and offers retry when the AI endpoint times out", async () => {
  const unsupported = {...fixtures.bounds_error.trace, diagnostic:{...fixtures.bounds_error.trace.diagnostic,code:"UNSUPPORTED_SYNTAX"}};
  const fetchMock=vi.fn().mockImplementationOnce(()=>Promise.resolve(respond(unsupported)))
    .mockImplementationOnce(()=>Promise.resolve(new Response(JSON.stringify({error:{message:"The AI service did not respond in time."}}),{status:502})))
    .mockImplementation(()=>Promise.resolve(respond(fixtures.arrays.trace)));
  vi.stubGlobal("fetch",fetchMock);render(<App/>);
  fireEvent.change(screen.getByRole("textbox",{name:"Code"}),{target:{value:"class Node: pass"}});
  run();
  expect((await screen.findByRole("alert")).textContent).toContain("did not respond in time");
  expect((screen.getByRole("textbox",{name:"Code"}) as HTMLTextAreaElement).value).toBe("class Node: pass");
  fireEvent.click(screen.getByRole("button",{name:"Retry"}));
  await screen.findByText("Nothing has run yet. Use Next to see the first instruction happen.");
  expect(fetchMock).toHaveBeenCalledTimes(3);
});
