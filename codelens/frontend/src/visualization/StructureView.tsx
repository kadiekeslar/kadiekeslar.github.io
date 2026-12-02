import { useId } from "react";
import type { Snapshot, Value } from "../types/trace";
import type { Structure } from "./structure";

function label(v: Value): string {
  if (v.kind === "ref") return "→";
  if (v.kind === "none") return "None";
  if (v.kind === "uninitialized") return "?";
  if (v.kind === "pointer") return "pointer";
  return String(v.value);
}
export function StructureView({ structure, snapshot, previous, zoom, onSelect }: {
  structure: Structure; snapshot: Snapshot; previous: Snapshot | null; zoom: number;
  onSelect: (id: string) => void;
}) {
  const marker = useId().replaceAll(":", "");
  const nodes = new Map(structure.nodes.map(n => [n.id, n]));
  const scalarNames = Object.entries(snapshot.environment).filter(([, v]) => v.kind !== "ref");
  const scalarRows = Math.ceil(scalarNames.length / Math.max(1, Math.floor(structure.width / 150)));
  const columns = Math.max(1, Math.floor(structure.width / 150));
  const offset = scalarRows * 52;
  const compact = structure.kind !== "graph";
  return <svg role="group" aria-label="Execution structure visualization" data-testid="structure-view" data-layout={structure.kind}
    viewBox={`0 0 ${structure.width} ${structure.height + offset}`} style={{width: zoom * 100 + "%", height: zoom * 100 + "%", minWidth: Math.max(0, structure.width - 200)}}>
    <defs><marker id={marker} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8Z" fill="#71629d"/></marker></defs>
    <text x="20" y="24" fontSize="13" fill="#626879">{structure.kind === "tree" ? "Tree-shaped references" : structure.kind === "chain" ? "Linked references" : "Object connections"}</text>
    {scalarNames.map(([name, value], i) => <g key={name} transform={`translate(${20 + i % columns * 150} ${34 + Math.floor(i / columns) * 52})`}><rect width="138" height="40" rx="7" fill="#fff" stroke="#d5dbe8"/><text x="9" y="16" fontSize="11" fill="#626879">{name}</text><text x="9" y="32" fontSize="14" fill="#242936">{label(value).slice(0,18)}</text></g>)}
    <g transform={`translate(0 ${offset})`}>
      {structure.edges.map(edge => {
        const a = nodes.get(edge.from)!, b = nodes.get(edge.to)!;
        const changed = previous?.heap[edge.from]?.items[edge.index]?.kind !== "ref" || JSON.stringify(previous?.heap[edge.from]?.items[edge.index]) !== JSON.stringify(snapshot.heap[edge.from].items[edge.index]);
        const key = edge.from + ":" + edge.index + ":" + edge.to;
        const dx = b.x-a.x, dy = b.y-a.y;
        const length = Math.hypot(dx,dy) || 1;
        const radius = compact ? 30 : 51;
        const sx = a.x + dx/length*radius, sy = a.y + dy/length*radius;
        const ex = b.x - dx/length*(radius+5), ey = b.y - dy/length*(radius+5);
        const bend = structure.kind === "graph" ? (edge.index % 3 - 1) * 26 : 0;
        const path = edge.from === edge.to ? `M${a.x+25} ${a.y-25} C${a.x+100} ${a.y-100},${a.x-100} ${a.y-100},${a.x-25} ${a.y-25}` : `M${sx} ${sy} Q${(sx+ex)/2-dy/length*bend} ${(sy+ey)/2+dx/length*bend} ${ex} ${ey}`;
        return <g key={key} data-testid="structure-edge"><path d={path} fill="none" stroke={changed?"#26815b":"#71629d"} strokeWidth={changed?3:1.7} markerEnd={`url(#${marker})`}/><text x={edge.from===edge.to?a.x:(sx+ex)/2-dy/length*bend/2} y={edge.from===edge.to?a.y-72:(sy+ey)/2+dx/length*bend/2-7} fontSize="11" textAnchor="middle" fill="#55596b" paintOrder="stroke" stroke="#fcfdff" strokeWidth="4">[{edge.index}]</text></g>;
      })}
      {structure.nodes.map(n => {
        const changed = snapshot.changes.some(c => "objectId" in c && c.objectId === n.id && (c.kind === "write" || c.kind === "allocate"));
        return <g key={n.id} data-testid="structure-node" data-object-id={n.id} role="button" tabIndex={0} aria-label={n.aliases.join(", ") || n.id} onClick={()=>onSelect(n.id)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onSelect(n.id);}}} style={{cursor:"pointer"}}>
          <title>{n.items.map((v,i)=>i+": "+(v.kind==="ref"?v.id:label(v))).join(", ")}</title>
          {compact ? <circle cx={n.x} cy={n.y} r="30" fill={changed?"#e0f5e8":"#fff"} stroke={changed?"#26815b":"#9183b3"} strokeWidth="2"/> : <rect x={n.x-92} y={n.y-32} width="184" height="64" rx="10" fill={changed?"#e0f5e8":"#fff"} stroke={changed?"#26815b":"#9183b3"} strokeWidth="2"/>}
          <text x={n.x} y={n.y+5} textAnchor="middle" fontSize={compact?19:12} fill="#242936">{compact?label(n.items[0]).slice(0,12):n.items.map(label).join(" · ").slice(0,25)}</text>
          <text x={n.x} y={n.y+49} textAnchor="middle" fontSize="12" fill="#4e4968">{n.aliases.join(" · ").slice(0,30)}</text>
        </g>;
      })}
    </g>
  </svg>;
}
