import type { KeyboardEvent } from "react";
import type { Snapshot } from "../../types/trace";
import type { ObjectSlot, Scene } from "../layout";

export type Selection = { name: string } | { objectId: string; index?: number };
export interface ObjectRendererProps { slot: ObjectSlot; snapshot: Snapshot; previous: Snapshot | null; scene: Scene; technical: boolean; muted: boolean; onSelect: (selection: Selection) => void }
export function keyboardSelect(event: KeyboardEvent<SVGGElement>, action: () => void) {
  if (event.key === "Enter" || event.key === " ") { event.preventDefault(); action(); }
}
