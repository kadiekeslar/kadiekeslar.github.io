import type { ExecutionTrace, Snapshot, Value, PointerTarget } from "../types/trace";
export { valueText as formatValue } from "../learning/valueText";

export const COLUMNS = 4;
export const CELL_WIDTH = 126;
export const CELL_PITCH = CELL_WIDTH + 16;
export const CELL_HEIGHT = 96;
export interface Point { x: number; y: number }
export interface Rect extends Point { width: number; height: number }
export interface VariableSlot extends Rect { name: string }
export interface ObjectSlot extends Rect { id: string; label: string; cells: Rect[]; entries: Record<string, number>; outlets: Record<number, number> }
export interface Connection { key: string; target: string; source: { name: string } | { objectId: string; index: number }; location?: PointerTarget; pastEnd?: boolean; points: Point[]; path: string }
export interface Scene { variables: VariableSlot[]; objects: ObjectSlot[]; labels: Record<string, string>; connections: Connection[]; width: number; height: number }

// Plan ONCE from the full trace: later allocation, rewiring and backward replay
// cannot resize an existing slot or move its neighbours.
export function buildScene(trace: ExecutionTrace | null): Scene {
  const names = new Set<string>();
  const objects = new Map<string, { length: number; references: Set<number>; array: boolean; name: string }>();
  const edges = new Map<string, Omit<Connection, "points" | "path">>();
  const addEdge = (source: Connection["source"], value: Value) => {
    const prefix = "name" in source ? `name:${source.name}` : `cell:${source.objectId}:${source.index}`;
    if (value.kind === "ref") {
      const key = `${prefix}:${value.id}`;
      edges.set(key, { key, target: value.id, source });
    } else if (value.kind === "pointer" && value.target) {
      const target = "name" in value.target ? `name:${value.target.name}` : value.target.objectId;
      const key = `${prefix}:pointer:${JSON.stringify(value.target)}`;
      edges.set(key, { key, target, source, location: value.target });
    }
  };
  for (const snapshot of trace?.snapshots ?? []) {
    Object.entries(snapshot.environment).forEach(([name, value]) => { names.add(name); addEdge({ name }, value); });
    Object.entries(snapshot.heap).forEach(([id, object]) => {
      const name = Object.entries(snapshot.environment).find(([, value]) => value.kind === "ref" && value.id === id)?.[0] ?? id;
      const metadata = objects.get(id) ?? { length: 0, references: new Set<number>(), array: object.kind === "array", name };
      metadata.length = Math.max(metadata.length, object.items.length);
      object.items.forEach((value, index) => {
        if (value.kind === "ref" || value.kind === "pointer" && value.target) metadata.references.add(index);
        addEdge({ objectId: id, index }, value);
      });
      objects.set(id, metadata);
    });
  }
  const pointers = [...edges.values()].some(edge => edge.location);
  const scalarOnly = objects.size === 0 && !pointers;
  const variables = [...names].map((name, i) => ({ name, x: scalarOnly ? 52 + i % 3 * 282 : 40, y: scalarOnly ? 58 + Math.floor(i / 3) * 182 : 70 + i * 166, width: 244, height: 130 }));
  const corridorWidth = Math.max(180, edges.size * 12 + 60);
  const objectX = 284 + corridorWidth + 48;
  let y = 70;
  const slots: ObjectSlot[] = [];
  const labels: Record<string, string> = {};
  for (const [id, metadata] of objects) {
    const label = metadata.array ? `Array ${metadata.name}` : `List ${slots.length + 1}`;
    labels[id] = label;
    const cells: Rect[] = [];
    const outlets: Record<number, number> = {};
    const entries: Record<string, number> = {};
    let rowY = y + 100;
    for (let row = 0; row < Math.max(1, Math.ceil(metadata.length / COLUMNS)); row++) {
      const incomingCells = [...edges.values()].filter(edge => edge.location && "objectId" in edge.location && edge.location.objectId === id && Math.min(Math.floor(edge.location.index / COLUMNS), Math.max(0, Math.ceil(metadata.length / COLUMNS) - 1)) === row);
      const gap = incomingCells.length * 10;
      rowY += gap;
      incomingCells.forEach((edge, rank) => { entries[edge.key] = rowY - gap - 26 + rank * 10 + .25; });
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
    slots.push({ id, label, x: objectX, y, width: Math.min(COLUMNS, Math.max(2, metadata.length)) * CELL_PITCH + 50, height, cells, entries, outlets });
    y += height + 44;
  }
  const objectMap = new Map(slots.map(slot => [slot.id, slot]));
  const variableMap = new Map(variables.map(slot => [slot.name, slot]));
  const incomingRanks = new Map<string, number>();
  const cellRanks = new Map<string, number>();
  const connections: Connection[] = [];
  [...edges.values()].forEach((edge, index) => {
    const target = objectMap.get(edge.target);
    const targetName = edge.location && "name" in edge.location ? variableMap.get(edge.location.name) : null;
    if (!target && !targetName) return;
    const rank = incomingRanks.get(edge.target) ?? 0;
    incomingRanks.set(edge.target, rank + 1);
    const count = [...edges.values()].filter(e => e.target === edge.target).length;
    const laneX = 316 + index * 12;
    let points: Point[];
    if ("name" in edge.source) {
      const slot = variableMap.get(edge.source.name)!;
      const start = { x: slot.x + slot.width + 3, y: slot.y + slot.height / 2 };
      points = [start, { x: laneX, y: start.y }];
    } else {
      const source = objectMap.get(edge.source.objectId)!;
      const cell = source.cells[edge.source.index];
      const start = { x: cell.x + cell.width / 2, y: cell.y + cell.height + 2 };
      const outletY = source.outlets[edge.source.index];
      points = [start, { x: start.x, y: outletY }, { x: laneX, y: outletY }];
    }
    if (targetName) {
      const targetY = Math.floor(targetName.y + 14 + (rank + 1) * (targetName.height - 28) / (count + 1)) + .5;
      points.push({ x: laneX, y: targetY }, { x: targetName.x + targetName.width + 6, y: targetY });
    } else if (edge.location && "objectId" in edge.location && target) {
      // Enter the precise cell through its reserved header gap, never through
      // neighbouring cells. One-past pointers end at a marked empty position.
      const cell = target.cells[edge.location.index];
      const lastCell = target.cells.at(-1)!;
      const entryY = target.entries[edge.key];
      const cellKey = `${edge.location.objectId}:${edge.location.index}`;
      const cellRank = cellRanks.get(cellKey) ?? 0;
      cellRanks.set(cellKey, cellRank + 1);
      const cellCount = [...edges.values()].filter(other => other.location && "objectId" in other.location && other.location.objectId === edge.target && other.location.index === (edge.location && "index" in edge.location ? edge.location.index : -1)).length;
      const endX = cell ? cell.x + 16 + (cellRank + 1) * (cell.width - 32) / (cellCount + 1) : lastCell.x + lastCell.width + 12 + (rank + 1) * 3 / (count + 1);
      const endY = cell ? cell.y - 4 : lastCell.y + lastCell.height / 2;
      points.push({ x: laneX, y: entryY }, { x: endX, y: entryY }, { x: endX, y: endY });
    } else if (target) {
      // Reference bindings point to the container boundary. Cell pointers above
      // point inside it; the different endpoints preserve the distinction.
      const targetY = target.label.startsWith("Array ") ? target.y + 36.5 : Math.floor(target.y + 24 + (rank + 1) * (target.height - 48) / (count + 1)) + .5;
      points.push({ x: laneX, y: targetY }, { x: target.x - 6, y: targetY });
    }
    connections.push({ ...edge, pastEnd: !!edge.location && ("name" in edge.location ? edge.location.offset === 1 : edge.location.index === target?.cells.length), points, path: points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ") });
  });
  return { variables, objects: slots, labels, connections,
    width: scalarOnly ? Math.max(620, Math.min(3, variables.length) * 282 + 76) : Math.max(980, objectX + Math.max(0, ...slots.map(o => o.width)) + 44),
    height: Math.max(340, ...variables.map(v => v.y + v.height + 50), y) };
}

export function activeConnections(scene: Scene, snapshot: Snapshot) {
  return scene.connections.filter(edge => {
    const value = "name" in edge.source ? snapshot.environment[edge.source.name] : snapshot.heap[edge.source.objectId]?.items[edge.source.index];
    return value?.kind === "ref" ? !edge.location && value.id === edge.target : value?.kind === "pointer" && !!value.target && JSON.stringify(value.target) === JSON.stringify(edge.location);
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
      if (value?.kind === "pointer" && value.target) { if ("name" in value.target) names.add(value.target.name); else objects.add(value.target.objectId); }
    } else {
      objects.add(change.objectId);
      // Follow only the cell actually used, not every sibling list in a large
      // container. Unrelated branches remain visible but fade into context.
      if ("index" in change) {
        const value = snapshot.heap[change.objectId]?.items[change.index];
        if (value?.kind === "ref") objects.add(value.id);
        if (value?.kind === "pointer" && value.target) { if ("name" in value.target) names.add(value.target.name); else objects.add(value.target.objectId); }
      }
    }
  }
  Object.entries(snapshot.environment).forEach(([name, value]) => {
    if (value.kind === "ref" && objects.has(value.id)) names.add(name);
    if (value.kind === "pointer" && value.target && ("name" in value.target ? names.has(value.target.name) : objects.has(value.target.objectId))) names.add(name);
  });
  return { names, objects, active: snapshot.changes.length > 0 };
}

export function changedName(snapshot: Snapshot, name: string): "write" | "read" | "address" | "" {
  const events = snapshot.changes.filter(c => "name" in c && c.name === name);
  return events.some(c => c.kind === "write") ? "write" : events.some(c => c.kind === "address") ? "address" : events.length ? "read" : "";
}
export function changedCell(snapshot: Snapshot, id: string, index: number): "write" | "read" | "address" | "" {
  const events = snapshot.changes.filter(c => "index" in c && c.objectId === id && c.index === index);
  return events.some(c => c.kind === "write") ? "write" : events.some(c => c.kind === "address") ? "address" : events.length ? "read" : "";
}
