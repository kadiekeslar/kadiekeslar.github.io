import type { Snapshot, Value } from "../types/trace";

export const CELL_WIDTH = 66;
export const COLUMNS = 8;
export function layout(snapshot: Snapshot) {
  let y = 40;
  const objects = Object.entries(snapshot.heap).map(([id, object]) => {
    const height = 72 + Math.max(1, Math.ceil(object.items.length / COLUMNS)) * 78;
    const position = { id, object, x: 340, y, width: 596, height };
    y += height + 28;
    return position;
  });
  return { objects, width: 970, height: Math.max(360, y + 16, 90 * Object.keys(snapshot.environment).length + 80) };
}

export function formatValue(value: Value): string {
  switch (value.kind) {
    case "none": return "None";
    case "bool": return value.value ? "True" : "False";
    case "str": return JSON.stringify(value.value);
    case "ref": return `@${value.id}`;
    default: return String(value.value);
  }
}
