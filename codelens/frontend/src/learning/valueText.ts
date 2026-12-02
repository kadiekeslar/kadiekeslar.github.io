import type { Value } from "../types/trace";

export function valueText(value: Value | undefined, labels: Record<string, string> = {}): string {
  if (!value) return "not set";
  switch (value.kind) {
    case "uninitialized": return "not set";
    case "pointer": {
      if (!value.target) return "NULL";
      if ("name" in value.target) return value.target.offset ? `past ${value.target.name}` : `&${value.target.name}`;
      const name = (labels[value.target.objectId] ?? "array").replace(/^Array /, "");
      return `&${name}[${value.target.index}]`;
    }
    case "none": return "None";
    case "bool": return value.value ? "True" : "False";
    case "str": return JSON.stringify(value.value);
    case "ref": return labels[value.id] ?? "a list";
    default: return String(value.value);
  }
}
export const sameValue = (a: Value | undefined, b: Value | undefined) => JSON.stringify(a) === JSON.stringify(b);
export const shorten = (s: string, length: number) => s.length > length ? s.slice(0, length - 1) + "…" : s;
