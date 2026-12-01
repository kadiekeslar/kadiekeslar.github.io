import type { ExecutionTrace } from "../types/trace";
import { isExecutionTrace } from "../types/validateTrace";

// Same-origin by default; a later separate frontend host supplies the API origin.
export async function executeCode(source: string, baseUrl = "", signal?: AbortSignal): Promise<ExecutionTrace> {
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source }),
    signal,
  });
  let body;
  try { body = await response.json(); }
  catch { throw new Error("The backend returned unreadable data. Check the Python server and try again."); }
  if (!response.ok) {
    throw new Error(body.error?.message ?? "Execution request failed.");
  }
  if (!isExecutionTrace(body)) {
    throw new Error("Unsupported execution trace response.");
  }
  return body;
}
