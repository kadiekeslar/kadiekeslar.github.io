import { useEffect, useId, useRef, useState } from "react";
import type { Snapshot } from "../types/trace";
import { valueText } from "../learning/valueText";
import { activeConnections, focusFor, type Connection, type Scene } from "./layout";
import { structureFor } from "./structure";
import { findMatrix, MatrixView } from "./MatrixView";
import { FunctionalView } from "./FunctionalView";
import { StructureView } from "./StructureView";
import { Variables } from "./renderers/Variables";
import { objectRenderers } from "./renderers";
import type { Selection } from "./renderers/types";

export function Visualization({ snapshot, previous = null, scene, technical = false, language }: { snapshot: Snapshot | null; previous?: Snapshot | null; scene: Scene; technical?: boolean; language?: string }) {
  const [zoom, setZoom] = useState(1);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [from, setFrom] = useState<Snapshot | null>(null);
  const lastView = useRef<Snapshot | null>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const marker = useId().replaceAll(":", "");
  useEffect(() => { setSelection(null); setZoom(1); }, [scene]);
  useEffect(() => { setFrom(lastView.current); lastView.current = snapshot; }, [snapshot]);
  useEffect(() => {
    if (!snapshot || !selection) return;
    const exists = "name" in selection ? Object.hasOwn(snapshot.environment, selection.name) : !!snapshot.heap[selection.objectId] && (selection.index === undefined || selection.index < snapshot.heap[selection.objectId].items.length);
    if (!exists) setSelection(null);
  }, [snapshot, selection]);
  if (!snapshot) return <div className="stage-empty"><span className="empty-symbol" aria-hidden="true">[ ]</span><p>Your code, made visible.</p></div>;
  const matrix = findMatrix(snapshot);
  const structure = structureFor(snapshot);
  const focus = focusFor(snapshot);
  if (selection) {
    if ("name" in selection) {
      focus.names.add(selection.name);
      const value = snapshot.environment[selection.name];
      if (value?.kind === "ref") focus.objects.add(value.id);
      if (value?.kind === "pointer" && value.target) { if ("name" in value.target) focus.names.add(value.target.name); else focus.objects.add(value.target.objectId); }
    } else focus.objects.add(selection.objectId);
    focus.active = true;
  }
  const connections = activeConnections(scene, snapshot);
  const currentKeys = new Set(connections.map(edge => edge.key));
  const removed = from ? activeConnections(scene, from).filter(edge => !currentKeys.has(edge.key)) : [];
  const oldKeys = new Set(from ? activeConnections(scene, from).map(edge => edge.key) : []);
  const write = snapshot.changes.find(c => c.kind === "write");
  const writeValue = write && "name" in write ? snapshot.environment[write.name] : null;
  const targetObjectId = write && "objectId" in write ? write.objectId : writeValue?.kind === "ref" ? writeValue.id : null;
  const changeTarget = targetObjectId ? scene.objects.find(o => o.id === targetObjectId) : write && "name" in write ? scene.variables.find(v => v.name === write.name) : null;
  const findChange = () => {
    if (structure) { if (targetObjectId) setSelection({ objectId: targetObjectId }); return; }
    if (!changeTarget || !canvas.current || !svg.current) return;
    const scale = svg.current.getBoundingClientRect().width / scene.width;
    canvas.current.scrollTo({ top: Math.max(0, changeTarget.y * scale - 28), left: Math.max(0, changeTarget.x * scale - 50), behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  let selectedValue;
  let selectedLabel = "";
  if (selection && "name" in selection) { selectedValue = snapshot.environment[selection.name]; selectedLabel = selection.name; }
  else if (selection) {
    const object = snapshot.heap[selection.objectId];
    selectedValue = selection.index === undefined ? (object ? { kind: "ref" as const, id: selection.objectId } : undefined) : object?.items[selection.index];
    selectedLabel = `${scene.labels[selection.objectId]}${selection.index === undefined ? "" : ` · position ${selection.index}`}`;
  }
  const aliases = selectedValue?.kind === "ref" ? Object.entries(snapshot.environment).filter(([, v]) => v.kind === "ref" && v.id === selectedValue.id).map(([name]) => name) : [];
  const arrow = (edge: Connection, ghost = false) => {
    const active = !focus.active || focus.objects.has(edge.target) || (edge.location && "name" in edge.location && focus.names.has(edge.location.name)) || ("name" in edge.source && focus.names.has(edge.source.name));
    const endpoint = edge.points.at(-1)!;
    return <g key={`${ghost ? "old" : "new"}:${edge.key}`} className={`connection ${active ? "" : "muted"} ${ghost ? "connection-leaving" : !oldKeys.has(edge.key) ? "connection-entering" : ""}`}
      data-testid={ghost ? "previous-reference" : "reference-arrow"} data-target={edge.target} data-target-index={edge.location && "index" in edge.location ? edge.location.index : undefined} data-target-name={edge.location && "name" in edge.location ? edge.location.name : undefined} aria-hidden="true">
      <path d={edge.path} className="connection-clearance" />
      <path d={edge.path} className="connection-line" pathLength="1" markerEnd={`url(#${edge.location ? `${marker}-pointer` : marker})`} />
      {edge.pastEnd && <text className="pointer-boundary" x={endpoint.x + 9} y={endpoint.y + (edge.location && "name" in edge.location ? -9 : 5)}>past end</text>}
    </g>;
  };
  return <div className="visualization">
    <div className="visual-tools"><span className="canvas-label">Visualization</span><button className="find-change" disabled={!changeTarget} onClick={findChange}>Find this change</button><div className="zoom-tools"><button aria-label="Zoom out" disabled={zoom <= .6} onClick={() => setZoom(z => Math.max(.6, z - .2))}>−</button>
      <button aria-label="Reset zoom" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
      <button aria-label="Zoom in" disabled={zoom >= 1.8} onClick={() => setZoom(z => Math.min(1.8, z + .2))}>+</button></div></div>
    <div ref={canvas} className={`canvas-scroll ${snapshot.event === "error" ? "canvas-error" : ""}`}>
      {language === "sml" ? <FunctionalView snapshot={snapshot} previous={previous} zoom={zoom}/> : matrix ? <MatrixView matrix={matrix} snapshot={snapshot} previous={previous} zoom={zoom} /> : structure ? <StructureView structure={structure} snapshot={snapshot} previous={previous} zoom={zoom} onSelect={id => setSelection({objectId:id})} /> : <svg ref={svg} role="group" aria-label="Execution memory visualization" viewBox={`0 0 ${scene.width} ${scene.height}`} style={{ width: `${100 * zoom}%`, minWidth: `${Math.min(scene.width * .78, 680) * zoom}px`, height: "auto" }}>
        <title>Values after {snapshot.event === "initial" ? "no instructions" : `step ${snapshot.step}`}</title>
        <defs><marker id={marker} markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0 0 L9 4.5 L0 9Z" fill="#8270cd" /></marker><marker id={`${marker}-pointer`} markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" viewBox="0 0 9 9" refX="8" refY="4.5" orient="auto"><path d="M0 0 L9 4.5 L0 9Z" fill="#8270cd" /></marker></defs>
        <Variables snapshot={snapshot} previous={previous} scene={scene} technical={technical} focus={focus.active ? focus.names : null} onSelect={setSelection} />
        {scene.objects.map(slot => {
          const object = snapshot.heap[slot.id];
          if (!object) return null;
          const Renderer = objectRenderers[object.kind];
          return <Renderer key={slot.id} slot={slot} snapshot={snapshot} previous={previous} scene={scene} technical={technical} muted={focus.active && !focus.objects.has(slot.id)} onSelect={setSelection} />;
        })}
        {removed.map(edge => arrow(edge, true))}
        {connections.map(edge => arrow(edge))}
        {!Object.keys(snapshot.environment).length && !Object.keys(snapshot.heap).length && <g className="scene-start"><text x={scene.width / 2} y="136" textAnchor="middle">A clean slate.</text><text className="scene-start-hint" x={scene.width / 2} y="172" textAnchor="middle">Use Next to see the first value appear.</text></g>}
      </svg>}
    </div>
    <div className={`inspector ${selectedValue ? "has-selection" : ""}`} aria-live="polite">{selectedValue ? <><strong>{selectedLabel}</strong><output>{valueText(selectedValue, scene.labels)}</output>{selectedValue.kind === "pointer" && <span>{selectedValue.target ? "A simulated address. Follow its arrow to the target; dereferencing reads or writes that storage." : "No target. Dereferencing NULL is an error."}</span>}{selectedValue.kind === "uninitialized" && <span>No value has been assigned to this storage yet.</span>}{aliases.length > 0 && <span>Shared by: {aliases.join(", ")}</span>}<button onClick={() => setSelection(null)}>Clear selection</button></> : null}</div>
  </div>;
}
