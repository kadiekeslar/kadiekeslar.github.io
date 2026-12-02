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
    case "none": case "uninitialized": return true;
    case "pointer": return typeof v.pointeeType === "string" && /^int\*{0,50}$/.test(v.pointeeType) && (v.target === null || record(v.target));
    case "ref": return typeof v.id === "string" && v.id.length > 0;
    default: return false;
  }
}

export function isExecutionTrace(input: unknown): input is ExecutionTrace {
  if (!record(input) || (input.schemaVersion !== 1 && input.schemaVersion !== 2) || !["completed", "error", "limit"].includes(String(input.status))) return false;
  if (input.language !== undefined && (typeof input.language !== "string" || !["python", "c", "cpp", "sml"].includes(input.language))) return false;
  if (!Array.isArray(input.snapshots) || !input.snapshots.length) return false;
  if (input.status === "completed" ? input.diagnostic !== null : !diagnostic(input.diagnostic)) return false;
  for (const [index, snapshot] of input.snapshots.entries()) {
    if (!record(snapshot) || snapshot.step !== index || !["initial", "statement", "error", "complete"].includes(String(snapshot.event))) return false;
    if (!position(snapshot.line) || !position(snapshot.column) || typeof snapshot.stdout !== "string") return false;
    if (snapshot.diagnostic !== null && !diagnostic(snapshot.diagnostic)) return false;
    if (!record(snapshot.environment) || !record(snapshot.heap) || !Array.isArray(snapshot.changes)) return false;
    const heap = snapshot.heap;
    const environment = snapshot.environment;
    const validValue = (v: unknown): boolean => {
      if (!value(v) || !record(v)) return false;
      if (v.kind === "ref") return Object.hasOwn(heap, String(v.id));
      if (v.kind === "uninitialized") return input.schemaVersion === 2;
      if (v.kind !== "pointer") return true;
      if (input.schemaVersion !== 2) return false;
      if (v.target === null) return true;
      const target = v.target;
      if (!record(target)) return false;
      if (typeof target.name === "string") {
        const stored = environment[target.name];
        return Object.hasOwn(environment, target.name) && record(stored) && (stored.kind === "uninitialized" || stored.kind === "int" && v.pointeeType === "int" || stored.kind === "pointer" && v.pointeeType === `${stored.pointeeType}*`) && Number.isInteger(target.offset) && Number(target.offset) >= 0 && Number(target.offset) <= 1;
      }
      if (typeof target.objectId !== "string" || !Object.hasOwn(heap, target.objectId)) return false;
      const object = heap[target.objectId];
      return record(object) && object.kind === "array" && Array.isArray(object.items) && object.elementType === v.pointeeType && Number.isInteger(target.index) && Number(target.index) >= 0 && Number(target.index) <= object.items.length;
    };
    if (!Object.values(snapshot.environment).every(validValue)) return false;
    for (const object of Object.values(heap)) {
      if (!record(object) || (object.kind !== "list" && !(input.schemaVersion === 2 && object.kind === "array" && object.storage === "stack" && typeof object.elementType === "string" && /^int\*{0,50}$/.test(object.elementType))) || !Array.isArray(object.items) || !object.items.every(validValue)) return false;
    }
    for (const object of Object.values(heap)) {
      if (record(object) && object.kind === "array" && Array.isArray(object.items)) {
        if (!object.items.length || !object.items.every(item => record(item) && (item.kind === "uninitialized" || object.elementType === "int" && item.kind === "int" || item.kind === "pointer" && `${item.pointeeType}*` === object.elementType))) return false;
      }
    }
    for (const change of snapshot.changes) {
      if (!record(change)) return false;
      if (change.through !== undefined) {
        if (input.schemaVersion !== 2 || change.kind !== "write" || typeof change.through !== "string" || !Object.hasOwn(environment, change.through)) return false;
        const through = environment[change.through];
        if (!record(through) || through.kind !== "pointer" || through.target === null) return false;
      }
      if (change.kind === "allocate") {
        if (typeof change.objectId !== "string" || !Object.hasOwn(heap, change.objectId)) return false;
      } else if (change.kind === "read" || change.kind === "write" || input.schemaVersion === 2 && change.kind === "address") {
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
