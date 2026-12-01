import type { ExecutionTrace } from "../types/trace";

// Same-origin by default; a later separate frontend host supplies the API origin.
export async function executeCode(source: string, baseUrl = ""): Promise<ExecutionTrace> {
  const response = await fetch(`${baseUrl}/api/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source }),
  });
  const body = await response.json();
  if (!response.ok) {
    throw new Error(body.error?.message ?? "Execution request failed.");
  }
  if (body.schemaVersion !== 1 || !Array.isArray(body.snapshots)) {
    throw new Error("Unsupported execution trace response.");
  }
  return body as ExecutionTrace;
}
