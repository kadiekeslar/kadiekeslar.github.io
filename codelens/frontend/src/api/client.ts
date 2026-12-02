import type { ExecutionTrace } from "../types/trace";
import { isExecutionTrace } from "../types/validateTrace";

export type Language = "python" | "c" | "cpp" | "sml";
export class LanguageChoiceError extends Error {
  constructor(public languages: Language[]) { super("Choose the language for this code."); }
}

// Same-origin by default; a later separate frontend host supplies the API origin.
export async function executeCode(source: string, baseUrl = "", signal?: AbortSignal, language?: Language): Promise<ExecutionTrace> {
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source, language: language ?? "auto" }),
    signal,
  });
  let body;
  try { body = await response.json(); }
  catch { throw new Error("The backend returned unreadable data. Check the Python server and try again."); }
  if (!response.ok) {
    if (body?.error?.code === "AMBIGUOUS_LANGUAGE" && Array.isArray(body?.error.languages) && body?.error.languages.length > 0 && body?.error.languages.every((l: unknown) => typeof l === "string" && ["python", "c", "cpp", "sml"].includes(l))) throw new LanguageChoiceError(body?.error.languages);
    throw new Error(body?.error?.message ?? "Execution request failed.");
  }
  if (!isExecutionTrace(body)) {
    throw new Error("Unsupported execution trace response.");
  }
  return body;
}
