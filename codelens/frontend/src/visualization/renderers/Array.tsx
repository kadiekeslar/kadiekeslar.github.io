import { sameValue, shorten, valueText } from "../../learning/valueText";
import { changedCell } from "../layout";
import { keyboardSelect, type ObjectRendererProps } from "./types";

export function ArrayRenderer({ slot, snapshot, previous, scene, technical, muted, onSelect }: ObjectRendererProps) {
  const object = snapshot.heap[slot.id];
  if (!object) return null;
  const allocated = snapshot.changes.some(c => c.kind === "allocate" && c.objectId === slot.id);
  const written = snapshot.changes.some(c => c.kind === "write" && "objectId" in c && c.objectId === slot.id);
  const aliases = Object.entries(snapshot.environment).filter(([, v]) => v.kind === "ref" && v.id === slot.id).map(([name]) => name);
  return <g className={`array-object ${muted ? "muted" : ""} ${allocated ? "object-enter" : ""}`} data-testid={`array-${slot.id}`} data-x={slot.x} data-y={slot.y}>
    <rect className={`array-frame ${written || allocated ? "frame-changed" : ""}`} x={slot.x} y={slot.y} width={slot.width} height={slot.height} rx="20" />
    <g role="button" tabIndex={0} aria-label={`${slot.label}, ${object.items.length} ${object.items.length === 1 ? "item" : "items"}`} onClick={() => onSelect({ objectId: slot.id })} onKeyDown={e => keyboardSelect(e, () => onSelect({ objectId: slot.id }))}>
      <text className="list-name" x={slot.x + 24} y={slot.y + 32}>{slot.label}</text>
      <text className="list-context" x={slot.x + 24} y={slot.y + 57}>{shorten(object.kind === "array" ? `Local ${object.elementType} array · stack storage` : aliases.length ? `Named ${aliases.join(" · ")}` : "Inside another list, or no longer named", Math.floor((slot.width - 48) / 7))}</text>
      <text className="list-count" x={slot.x + slot.width - 24} y={slot.y + 32} textAnchor="end">{allocated ? object.kind === "array" ? "New array" : "New list" : written ? "Changed" : `${object.items.length} ${object.items.length === 1 ? "item" : "items"}`}</text>
      {technical && <text className="technical-label" x={slot.x + slot.width - 24} y={slot.y + 57} textAnchor="end">@{slot.id}</text>}
    </g>
    {!object.items.length && <text className="empty-list-label" x={slot.x + 24} y={slot.y + 134}>An empty list. No items yet.</text>}
    {object.items.map((value, index) => {
      const cell = slot.cells[index];
      const old = previous?.heap[slot.id]?.items[index];
      const changed = !!old && !sameValue(old, value);
      const tone = changedCell(snapshot, slot.id, index) || (allocated ? "write" : "");
      return <g key={index} className={`list-cell tone-${tone || ((value.kind === "ref" || value.kind === "pointer") ? "reference" : "neutral")}`} role="button" tabIndex={0}
        data-testid={`cell-${slot.id}-${index}`} aria-label={`${slot.label} position ${index}, value ${valueText(value, scene.labels)}`}
        onClick={() => onSelect({ objectId: slot.id, index })} onKeyDown={e => keyboardSelect(e, () => onSelect({ objectId: slot.id, index }))}>
        <title>Position {index}: {valueText(value, scene.labels)}</title>
        <text className="position-label" x={object.kind === "array" ? cell.x + 8 : cell.x + cell.width / 2} y={cell.y - 12} textAnchor={object.kind === "array" ? "start" : "middle"}>{index}</text>
        <rect x={cell.x} y={cell.y} width={cell.width} height={cell.height} rx="13" />
        {changed && <text className="old-cell-value" x={cell.x + cell.width / 2} y={cell.y + 24} textAnchor="middle">was {shorten(valueText(old, scene.labels), 10)}</text>}
        <text key={snapshot.step} className={`cell-value ${changed ? "value-enter" : ""}`} x={cell.x + cell.width / 2} y={cell.y + (changed ? 61 : 54)} textAnchor="middle">{shorten(valueText(value, scene.labels), 7)}</text>
        {tone && <text className="cell-state" x={cell.x + cell.width / 2} y={cell.y + cell.height - 8} textAnchor="middle">{tone === "write" ? "Changed" : tone === "address" ? "Address" : "Read"}</text>}
      </g>;
    })}
  </g>;
}
