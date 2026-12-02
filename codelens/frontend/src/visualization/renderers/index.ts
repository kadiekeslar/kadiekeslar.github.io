import { ArrayRenderer } from "./Array";

// New concepts add a renderer and a matching scene planner/type. They do not
// change the Python interpreter or turn the SVG layer into an evaluator.
export const objectRenderers = { list: ArrayRenderer, array: ArrayRenderer };
