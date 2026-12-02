import type { Snapshot, Value } from "../types/trace";

export interface Link { from: string; to: string; index: number }
export interface GraphNode { id: string; x: number; y: number; aliases: string[]; items: Value[] }
export interface Structure { kind: "tree" | "chain" | "graph"; nodes: GraphNode[]; edges: Link[]; width: number; height: number }

// Only use the structural view for reference-bearing Python lists. Scalar
// arrays and exact C pointer targets retain the existing memory renderer.
export function structureFor(snapshot: Snapshot): Structure | null {
  const entries = Object.entries(snapshot.heap);
  if (!entries.length || entries.some(([, o]) => o.kind !== "list")) return null;
  if (Object.values(snapshot.environment).some(v => v.kind === "pointer")) return null;
  const ids = new Set(entries.map(([id]) => id));
  const edges: Link[] = [];
  const incoming = new Map(entries.map(([id]) => [id, 0]));
  const outgoing = new Map(entries.map(([id]) => [id, [] as Link[]]));
  for (const [id, object] of entries) {
    for (const [index, value] of object.items.entries()) {
      if (value.kind === "pointer") return null;
      if (value.kind !== "ref") continue;
      if (!ids.has(value.id)) return null;
      const edge = { from: id, to: value.id, index };
      edges.push(edge);
      outgoing.get(id)!.push(edge);
      incoming.set(value.id, incoming.get(value.id)! + 1);
    }
  }
  if (!edges.length) return null;
  // Shape is a presentation hint, not a claim about the programmer's intent.
  // A binary record has a scalar payload and two nullable references.
  const record = (arity: number) => entries.every(([, o]) =>
    o.items.length === arity && o.items[0].kind !== "ref" &&
    o.items.slice(1).every(v => v.kind === "ref" || v.kind === "none"));
  const roots = entries.filter(([id]) => incoming.get(id) === 0).map(([id]) => id);
  const positions = new Map<string, {x: number; y: number}>();
  let cursor = 0;
  let depthMax = 0;
  let kind: Structure["kind"] = "graph";
  const uniqueParent = [...incoming.values()].every(n => n <= 1);
  if (uniqueParent && (record(3) || record(2))) {
    const visited = new Set<string>();
    const walk = (id: string, depth: number): number => {
      if (visited.has(id)) return 0;
      visited.add(id);
      depthMax = Math.max(depthMax, depth);
      const children = outgoing.get(id)!;
      const xs = children.map(edge => walk(edge.to, depth + 1));
      const x = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : 120 + cursor++ * 220;
      positions.set(id, {x, y: 105 + depth * 155});
      return x;
    };
    for (const root of roots) walk(root, 0);
    if (visited.size === entries.length) kind = record(2) ? "chain" : "tree";
  }
  if (kind === "chain") {
    positions.clear();
    let row = 0;
    for (const root of roots) {
      let id: string | undefined = root;
      let col = 0;
      while (id !== undefined) {
        positions.set(id, {x: 120 + col++ * 220, y: 105 + row * 155});
        id = outgoing.get(id)![0]?.to;
      }
      row++;
    }
  } else if (kind === "graph") {
    positions.clear();
    const columns = Math.ceil(Math.sqrt(entries.length));
    entries.forEach(([id], i) => positions.set(id, {x: 120 + i % columns * 240, y: 105 + Math.floor(i / columns) * 175}));
  }
  const nodes = entries.map(([id, object]) => ({
    id, ...positions.get(id)!, items: object.items,
    aliases: Object.entries(snapshot.environment).filter(([, v]) => v.kind === "ref" && v.id === id).map(([name]) => name)
  }));
  return {kind, nodes, edges,
    width: Math.max(480, ...nodes.map(n => n.x + 120)),
    height: Math.max(260, ...nodes.map(n => n.y + 110))};
}
