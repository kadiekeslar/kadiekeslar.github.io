import { useId, useState, type KeyboardEvent } from "react";
import type { Snapshot, Value } from "../types/trace";
import { CELL_WIDTH, COLUMNS, formatValue, layout } from "./layout";

type Selection = { name: string } | { objectId: string; index?: number };
const short = (text: string, limit = 18) => text.length > limit ? text.slice(0, limit - 1) + "…" : text;
const activate = (event: KeyboardEvent<SVGGElement>, action: () => void) => {
  if (event.key === "Enter" || event.key === " ") { event.preventDefault(); action(); }
};

export function Visualization({ snapshot }: { snapshot: Snapshot | null }) {
  const [zoom, setZoom] = useState(1);
  const [selection, setSelection] = useState<Selection | null>(null);
  const marker = useId().replaceAll(":", "");
  if (!snapshot) return <div className="empty-state"><div className="empty-boxes"><i>x</i><span /><i>2</i></div>
    <h3>Your code, made visible.</h3><p>Run a program, then step through it.<br />See values, arrays, and references change.</p></div>;
  const { objects, width, height } = layout(snapshot);
  const positions = new Map(objects.map(object => [object.id, object]));
  const changedName = (name: string) => snapshot.changes.find(c => "name" in c && c.name === name && c.kind === "write") ? "write" : snapshot.changes.some(c => "name" in c && c.name === name) ? "read" : "";
  const changedCell = (objectId: string, index: number) => snapshot.changes.some(c => "index" in c && c.objectId === objectId && c.index === index && c.kind === "write") ? "write" : snapshot.changes.some(c => "index" in c && c.objectId === objectId && c.index === index) ? "read" : "";
  const arrows: { key: string; fromX: number; fromY: number; to: string; nested: boolean }[] = [];
  Object.entries(snapshot.environment).forEach(([name, value], i) => { if (value.kind === "ref") arrows.push({ key: name, fromX: 254, fromY: 72 + i * 90, to: value.id, nested: false }); });
  objects.forEach(object => object.object.items.forEach((value, index) => {
    if (value.kind === "ref") arrows.push({ key: `${object.id}-${index}`, fromX: object.x + 20 + index % COLUMNS * 70 + CELL_WIDTH / 2, fromY: object.y + 116 + Math.floor(index / COLUMNS) * 78, to: value.id, nested: true });
  }));
  let selectedValue: Value | undefined;
  let selectedLabel = "";
  if (selection && "name" in selection) { selectedValue = snapshot.environment[selection.name]; selectedLabel = selection.name; }
  else if (selection && "objectId" in selection) {
    const object = snapshot.heap[selection.objectId];
    selectedValue = selection.index === undefined ? (object ? { kind: "ref", id: selection.objectId } : undefined) : object?.items[selection.index];
    selectedLabel = selection.index === undefined ? `Array ${selection.objectId}` : `${selection.objectId}[${selection.index}]`;
  }
  const aliases = selectedValue?.kind === "ref" ? Object.entries(snapshot.environment).filter(([, v]) => v.kind === "ref" && v.id === selectedValue.id).map(([name]) => name) : [];
  return <div className="visualization">
    <div className="canvas-tools"><span>MEMORY VIEW</span><div><button aria-label="Zoom out" disabled={zoom <= .6} onClick={() => setZoom(z => Math.max(.6, z - .2))}>−</button>
      <button aria-label="Reset zoom" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
      <button aria-label="Zoom in" disabled={zoom >= 1.6} onClick={() => setZoom(z => Math.min(1.6, z + .2))}>+</button></div></div>
    <div className={`canvas-scroll ${snapshot.event === "error" ? "canvas-error" : ""}`}>
      <svg role="group" aria-label="Execution memory visualization" viewBox={`0 0 ${width} ${height}`} style={{ width: `${zoom * 100}%`, minWidth: `${760 * zoom}px`, height: "auto" }}>
        <title>Variables, arrays, and references at step {snapshot.step}</title>
        <defs><marker id={marker} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8Z" fill="#4388ab" /></marker></defs>
        <text className="section-label" x="28" y="22">VARIABLES</text><text className="section-label" x="340" y="22">ARRAY OBJECTS</text>
        {arrows.filter(arrow => !arrow.nested).map(arrow => {
          const to = positions.get(arrow.to);
          if (!to) return null;
          return <path key={arrow.key} className="reference-arrow" data-testid="reference-arrow" data-target={arrow.to}
            d={`M${arrow.fromX} ${arrow.fromY} C${arrow.fromX + 40} ${arrow.fromY},${to.x - 45} ${to.y + 28},${to.x - 4} ${to.y + 28}`}
            markerEnd={`url(#${marker})`} />;
        })}
        {!Object.keys(snapshot.environment).length && <text className="empty-label" x="28" y="78">No variables yet</text>}
        {!objects.length && <text className="empty-label" x="340" y="78">No arrays allocated</text>}
        {Object.entries(snapshot.environment).map(([name, value], i) => <g key={name} role="button" tabIndex={0}
          aria-label={`Variable ${name}, value ${formatValue(value)}`} onClick={() => setSelection({ name })} onKeyDown={e => activate(e, () => setSelection({ name }))}
          className={`memory-item ${changedName(name)}`} data-testid={`variable-${name}`}>
          <title>{name}: {formatValue(value)}</title><rect x="28" y={40 + i * 90} width="226" height="64" rx="10" />
          <text className="variable-name" x="44" y={66 + i * 90}>{short(name, 17)}</text>
          <text key={snapshot.step} className={`variable-value ${value.kind === "ref" ? "reference-value" : ""}`} x="238" y={86 + i * 90} textAnchor="end">{short(formatValue(value), 17)}</text>
        </g>)}
        {objects.map(object => <g key={object.id}>
          <rect className={`array-frame ${snapshot.changes.some(c => c.kind === "allocate" && c.objectId === object.id) ? "allocated" : ""}`} x={object.x} y={object.y} width={object.width} height={object.height} rx="12" />
          <g role="button" tabIndex={0} aria-label={`Array ${object.id}, length ${object.object.items.length}`} onClick={() => setSelection({ objectId: object.id })} onKeyDown={e => activate(e, () => setSelection({ objectId: object.id }))}>
            <text className="array-title" x={object.x + 20} y={object.y + 30}>Array {object.id}</text>
            <text className="array-length" x={object.x + object.width - 20} y={object.y + 30} textAnchor="end">{object.object.items.length} {object.object.items.length === 1 ? "item" : "items"}</text>
          </g>
          {!object.object.items.length && <text className="empty-label" x={object.x + 20} y={object.y + 90}>[ ] Empty array</text>}
          {object.object.items.map((value, index) => {
            const x = object.x + 20 + index % COLUMNS * 70;
            const y = object.y + 58 + Math.floor(index / COLUMNS) * 78;
            return <g key={index} role="button" tabIndex={0} aria-label={`Array ${object.id} index ${index}, value ${formatValue(value)}`}
              onClick={() => setSelection({ objectId: object.id, index })} onKeyDown={e => activate(e, () => setSelection({ objectId: object.id, index }))}
              className={`memory-item cell ${changedCell(object.id, index)}`} data-testid={`cell-${object.id}-${index}`}>
              <title>{object.id}[{index}]: {formatValue(value)}</title><rect x={x} y={y} width={CELL_WIDTH} height="52" rx="7" />
              <text key={snapshot.step} className="cell-value" x={x + CELL_WIDTH / 2} y={y + 32} textAnchor="middle">{short(formatValue(value), 6)}</text>
              <text className="cell-index" x={x + CELL_WIDTH / 2} y={y + 69} textAnchor="middle">{index}</text>
            </g>;
          })}
        </g>)}
        {arrows.filter(arrow => arrow.nested).map(arrow => {
          const to = positions.get(arrow.to);
          return to ? <path key={arrow.key} className="reference-arrow nested-arrow" data-testid="reference-arrow" data-target={arrow.to}
            d={`M${arrow.fromX} ${arrow.fromY} C968 ${arrow.fromY},968 ${to.y + 28},${to.x + to.width + 4} ${to.y + 28}`} markerEnd={`url(#${marker})`} /> : null;
        })}
      </svg>
    </div>
    <div className="selection-info" aria-live="polite">{selectedValue ? <><strong>{selectedLabel}</strong><span>{formatValue(selectedValue)}</span>{aliases.length > 0 && <span>Referenced by: {aliases.join(", ")}</span>}</> : <span>Select a variable or array cell to inspect its value.</span>}</div>
  </div>;
}
