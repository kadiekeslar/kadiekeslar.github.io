import type { ExecutionTrace } from "./trace";

const record = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const position = (v: unknown) => v === null || (Number.isInteger(v) && Number(v) > 0);
const diagnostic = (v: unknown) => record(v) && [v.code, v.message, v.hint].every(x => typeof x === "string") && position(v.line) && position(v.column);

function value(v: unknown): boolean {
  if (!record(v)) return false;
  switch (v.kind) {
    case "int": return typeof v.value === "number" && Number.isSafeInteger(v.value);
    case "bool": return typeof v.value === "boolean";
    case "str": return typeof v.value === "string";
    case "none": return true;
    case "ref": return typeof v.id === "string" && v.id.length > 0;
    default: return false;
  }
}

export function isExecutionTrace(input: unknown): input is ExecutionTrace {
  if (!record(input) || input.schemaVersion !== 1 || !["completed", "error", "limit"].includes(String(input.status))) return false;
  if (input.language !== undefined && (typeof input.language !== "string" || !["python", "c", "cpp", "sml"].includes(input.language))) return false;
  if (!Array.isArray(input.snapshots) || !input.snapshots.length) return false;
  if (input.status === "completed" ? input.diagnostic !== null : !diagnostic(input.diagnostic)) return false;
  for (const [index, snapshot] of input.snapshots.entries()) {
    if (!record(snapshot) || snapshot.step !== index || !["initial", "statement", "error", "complete"].includes(String(snapshot.event))) return false;
    if (!position(snapshot.line) || !position(snapshot.column) || typeof snapshot.stdout !== "string") return false;
    if (snapshot.diagnostic !== null && !diagnostic(snapshot.diagnostic)) return false;
    if (!record(snapshot.environment) || !record(snapshot.heap) || !Array.isArray(snapshot.changes)) return false;
    const heap = snapshot.heap;
    const validValue = (v: unknown) => value(v) && (!record(v) || v.kind !== "ref" || Object.hasOwn(heap, String(v.id)));
    if (!Object.values(snapshot.environment).every(validValue)) return false;
    for (const object of Object.values(heap)) {
      if (!record(object) || object.kind !== "list" || !Array.isArray(object.items) || !object.items.every(validValue)) return false;
    }
    for (const change of snapshot.changes) {
      if (!record(change)) return false;
      if (change.kind === "allocate") {
        if (typeof change.objectId !== "string" || !Object.hasOwn(heap, change.objectId)) return false;
      } else if (change.kind === "read" || change.kind === "write") {
        if (typeof change.name === "string") continue;
        const object = heap[String(change.objectId)];
        if (!record(object) || !Array.isArray(object.items) || !Number.isInteger(change.index) || Number(change.index) < 0 || Number(change.index) >= object.items.length) return false;
      } else return false;
    }
  }
  const first = input.snapshots[0];
  const last = input.snapshots.at(-1);
  return first.event === "initial" && last.event === (input.status === "completed" ? "complete" : "error");
}
