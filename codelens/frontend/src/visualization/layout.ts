import type { ExecutionTrace, Snapshot, Value } from "../types/trace";
export { valueText as formatValue } from "../learning/valueText";

export const COLUMNS = 4;
export const CELL_WIDTH = 126;
export const CELL_PITCH = CELL_WIDTH + 16;
export const CELL_HEIGHT = 96;
export interface Point { x: number; y: number }
export interface Rect extends Point { width: number; height: number }
export interface VariableSlot extends Rect { name: string }
export interface ObjectSlot extends Rect { id: string; label: string; cells: Rect[]; outlets: Record<number, number> }
export interface Connection { key: string; target: string; source: { name: string } | { objectId: string; index: number }; points: Point[]; path: string }
export interface Scene { variables: VariableSlot[]; objects: ObjectSlot[]; labels: Record<string, string>; connections: Connection[]; width: number; height: number }

// Plan ONCE from the full trace: later allocation, rewiring and backward replay
// cannot resize an existing slot or move its neighbours.
export function buildScene(trace: ExecutionTrace | null): Scene {
  const names = new Set<string>();
  const objects = new Map<string, { length: number; references: Set<number> }>();
  const edges = new Map<string, Omit<Connection, "points" | "path">>();
  for (const snapshot of trace?.snapshots ?? []) {
    Object.entries(snapshot.environment).forEach(([name, value]) => {
      names.add(name);
      if (value.kind === "ref") {
        const key = `name:${name}:${value.id}`;
        edges.set(key, { key, target: value.id, source: { name } });
      }
    });
    Object.entries(snapshot.heap).forEach(([id, object]) => {
      const metadata = objects.get(id) ?? { length: 0, references: new Set<number>() };
      metadata.length = Math.max(metadata.length, object.items.length);
      object.items.forEach((value, index) => {
        if (value.kind === "ref") {
          metadata.references.add(index);
          const key = `cell:${id}:${index}:${value.id}`;
          edges.set(key, { key, target: value.id, source: { objectId: id, index } });
        }
      });
      objects.set(id, metadata);
    });
  }
  const scalarOnly = objects.size === 0;
  const variables = [...names].map((name, i) => ({ name, x: scalarOnly ? 52 + i % 3 * 282 : 40, y: scalarOnly ? 58 + Math.floor(i / 3) * 182 : 70 + i * 166, width: 244, height: 130 }));
  const corridorWidth = Math.max(180, edges.size * 12 + 60);
  const objectX = 284 + corridorWidth + 48;
  let y = 70;
  const slots: ObjectSlot[] = [];
  const labels: Record<string, string> = {};
  for (const [id, metadata] of objects) {
    const label = `List ${slots.length + 1}`;
    labels[id] = label;
    const cells: Rect[] = [];
    const outlets: Record<number, number> = {};
    let rowY = y + 100;
    for (let row = 0; row < Math.max(1, Math.ceil(metadata.length / COLUMNS)); row++) {
      const references = [...metadata.references].filter(i => Math.floor(i / COLUMNS) === row).sort((a, b) => a - b);
      for (let col = 0; col < COLUMNS && row * COLUMNS + col < metadata.length; col++) {
        const index = row * COLUMNS + col;
        cells[index] = { x: objectX + 24 + col * CELL_PITCH, y: rowY, width: CELL_WIDTH, height: CELL_HEIGHT };
      }
      references.forEach((index, rank) => { outlets[index] = rowY + CELL_HEIGHT + 18 + rank * 14 + .25; });
      rowY += CELL_HEIGHT + 24 + Math.max(32, references.length * 14 + 24);
    }
    const incoming = [...edges.values()].filter(e => e.target === id).length;
    const height = Math.max(rowY - y + 10, incoming * 10 + 56);
    slots.push({ id, label, x: objectX, y, width: Math.min(COLUMNS, Math.max(2, metadata.length)) * CELL_PITCH + 32, height, cells, outlets });
    y += height + 44;
  }
  const objectMap = new Map(slots.map(slot => [slot.id, slot]));
  const variableMap = new Map(variables.map(slot => [slot.name, slot]));
  const incomingRanks = new Map<string, number>();
  const connections: Connection[] = [];
  [...edges.values()].forEach((edge, index) => {
    const target = objectMap.get(edge.target);
    if (!target) return;
    const rank = incomingRanks.get(edge.target) ?? 0;
    incomingRanks.set(edge.target, rank + 1);
    const count = [...edges.values()].filter(e => e.target === edge.target).length;
    // Half-pixel target rows differ from integer source rows, preventing shared
    // horizontal runs. Each reference has a separate vertical corridor lane.
    const targetY = Math.floor(target.y + 24 + (rank + 1) * (target.height - 48) / (count + 1)) + .5;
    const laneX = 316 + index * 12;
    let points: Point[];
    if ("name" in edge.source) {
      const slot = variableMap.get(edge.source.name)!;
      const start = { x: slot.x + slot.width + 3, y: slot.y + slot.height / 2 };
      points = [start, { x: laneX, y: start.y }, { x: laneX, y: targetY }, { x: target.x - 6, y: targetY }];
    } else {
      const source = objectMap.get(edge.source.objectId)!;
      const cell = source.cells[edge.source.index];
      const start = { x: cell.x + cell.width / 2, y: cell.y + cell.height + 2 };
      const outletY = source.outlets[edge.source.index];
      points = [start, { x: start.x, y: outletY }, { x: laneX, y: outletY }, { x: laneX, y: targetY }, { x: target.x - 6, y: targetY }];
    }
    connections.push({ ...edge, points, path: points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ") });
  });
  return { variables, objects: slots, labels, connections,
    width: scalarOnly ? Math.max(620, Math.min(3, variables.length) * 282 + 76) : Math.max(980, objectX + Math.max(0, ...slots.map(o => o.width)) + 44),
    height: Math.max(340, ...variables.map(v => v.y + v.height + 50), y) };
}

export function activeConnections(scene: Scene, snapshot: Snapshot) {
  return scene.connections.filter(edge => {
    const value = "name" in edge.source ? snapshot.environment[edge.source.name] : snapshot.heap[edge.source.objectId]?.items[edge.source.index];
    return value?.kind === "ref" && value.id === edge.target;
  });
}

export function focusFor(snapshot: Snapshot) {
  const names = new Set<string>();
  const objects = new Set<string>();
  for (const change of snapshot.changes) {
    if ("name" in change) {
      names.add(change.name);
      const value = snapshot.environment[change.name];
      if (value?.kind === "ref") objects.add(value.id);
    } else {
      objects.add(change.objectId);
      // Follow only the cell actually used, not every sibling list in a large
      // container. Unrelated branches remain visible but fade into context.
      if ("index" in change) {
        const value = snapshot.heap[change.objectId]?.items[change.index];
        if (value?.kind === "ref") objects.add(value.id);
      }
    }
  }
  Object.entries(snapshot.environment).forEach(([name, value]) => { if (value.kind === "ref" && objects.has(value.id)) names.add(name); });
  return { names, objects, active: snapshot.changes.length > 0 };
}

export function changedName(snapshot: Snapshot, name: string): "write" | "read" | "" {
  const events = snapshot.changes.filter(c => "name" in c && c.name === name);
  return events.some(c => c.kind === "write") ? "write" : events.length ? "read" : "";
}
export function changedCell(snapshot: Snapshot, id: string, index: number): "write" | "read" | "" {
  const events = snapshot.changes.filter(c => "index" in c && c.objectId === id && c.index === index);
  return events.some(c => c.kind === "write") ? "write" : events.length ? "read" : "";
}
