import type { Snapshot } from "../../types/trace";
import { sameValue, shorten, valueText } from "../../learning/valueText";
import { changedName, type Scene } from "../layout";
import { keyboardSelect, type Selection } from "./types";

export function Variables({ snapshot, previous, scene, technical, focus, onSelect }: { snapshot: Snapshot; previous: Snapshot | null; scene: Scene; technical: boolean; focus: Set<string> | null; onSelect: (s: Selection) => void }) {
  return <>{scene.variables.map(slot => {
    const value = snapshot.environment[slot.name];
    if (!value) return null;
    const old = previous?.environment[slot.name];
    const changed = !!old && !sameValue(old, value);
    const tone = changedName(snapshot, slot.name);
    const muted = focus !== null && !focus.has(slot.name);
    return <g key={slot.name} transform={`translate(${slot.x} ${slot.y})`} role="button" tabIndex={0}
      className={`variable-card tone-${tone || ((value.kind === "ref" || value.kind === "pointer") ? "reference" : "neutral")} ${muted ? "muted" : ""}`}
      data-testid={`variable-${slot.name}`} data-x={slot.x} data-y={slot.y} aria-label={`Variable ${slot.name}, value ${valueText(value, scene.labels)}`}
      onClick={() => onSelect({ name: slot.name })} onKeyDown={e => keyboardSelect(e, () => onSelect({ name: slot.name }))}>
      <title>{slot.name}: {valueText(value, scene.labels)}</title>
      <rect width={slot.width} height={slot.height} rx="18" />
      <text className="name-label" x="20" y="32">{shorten(slot.name, 12)}</text>
      {tone && <text className="state-label" x={slot.width - 18} y="32" textAnchor="end">{tone === "write" ? "Changed" : tone === "address" ? "Address" : "Read"}</text>}
      {changed && <text className="old-value" x="20" y="61">was {shorten(valueText(old, scene.labels), 20)}</text>}
      <text key={snapshot.step} className={`big-value ${changed ? "value-enter" : ""}`} x="20" y="99">{shorten(valueText(value, scene.labels), 9)}</text>
      {technical && value.kind === "ref" && <text className="technical-label" x={slot.width - 18} y="116" textAnchor="end">@{value.id}</text>}
    </g>;
  })}</>;
}
