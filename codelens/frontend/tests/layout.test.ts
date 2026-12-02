import { expect, it } from "vitest";
import fixtures from "./fixtures/executions.json";
import type { ExecutionTrace } from "../src/types/trace";
import { activeConnections, buildScene, focusFor, type Point, type Rect } from "../src/visualization/layout";
function intersects(a: Point, b: Point, r: Rect) {
  if(a.x===b.x) return a.x>r.x && a.x<r.x+r.width && Math.max(a.y,b.y)>r.y && Math.min(a.y,b.y)<r.y+r.height;
  return a.y>r.y && a.y<r.y+r.height && Math.max(a.x,b.x)>r.x && Math.min(a.x,b.x)<r.x+r.width;
}
function overlaps(a: Point,b: Point,c: Point,d: Point) {
  if(a.x===b.x && c.x===d.x && a.x===c.x) return Math.min(Math.max(a.y,b.y),Math.max(c.y,d.y))>Math.max(Math.min(a.y,b.y),Math.min(c.y,d.y));
  if(a.y===b.y && c.y===d.y && a.y===c.y) return Math.min(Math.max(a.x,b.x),Math.max(c.x,d.x))>Math.max(Math.min(a.x,b.x),Math.min(c.x,d.x));
  return false;
}
for(const name of ["arrays","nested_sharing","rewiring","cycle","c_arrays","c_pointers","c_scalar_pointers","c_indirection","c_one_past"] as const) {
  it(`routes ${name} outside other objects/cells without shared edge segments`, () => {
    const trace=fixtures[name].trace as ExecutionTrace; const original=JSON.stringify(trace); const scene=buildScene(trace);
    for(const snapshot of trace.snapshots) {
      const edges=activeConnections(scene,snapshot);
      for(const edge of edges) {
        const objects=scene.objects.filter(o=>snapshot.heap[o.id] && !("objectId" in edge.source && o.id===edge.source.objectId) && !(edge.location && "objectId" in edge.location && edge.location.objectId === o.id));
        const variables=scene.variables.filter(v=>snapshot.environment[v.name]);
        const cells=scene.objects.filter(o=>snapshot.heap[o.id]).flatMap(o=>o.cells);
        for(let i=1;i<edge.points.length;i++) for(const r of [...objects,...variables,...cells])
          expect(intersects(edge.points[i-1],edge.points[i],r),`${name}: ${edge.key} crosses a box`).toBe(false);
      }
      for(let i=0;i<edges.length;i++) for(let j=i+1;j<edges.length;j++)
        for(let a=1;a<edges[i].points.length;a++) for(let b=1;b<edges[j].points.length;b++)
          expect(overlaps(edges[i].points[a-1],edges[i].points[a],edges[j].points[b-1],edges[j].points[b]),`${name}: overlapping edges`).toBe(false);
    }
    expect(JSON.stringify(trace)).toBe(original);
  });
}
it("reserves disjoint slots and uses large readable cells", () => {
  const scene=buildScene(fixtures.nested_sharing.trace as ExecutionTrace);
  for(let i=0;i<scene.objects.length;i++) for(let j=i+1;j<scene.objects.length;j++)
    expect(scene.objects[i].y+scene.objects[i].height<scene.objects[j].y).toBe(true);
  expect(scene.objects[0].cells[0].width).toBeGreaterThan(100); expect(scene.variables[0].height).toBeGreaterThan(120);
});
it("follows focus through cycles without recursion", () => {
  expect([...focusFor((fixtures.cycle.trace as ExecutionTrace).snapshots[2]).objects]).toEqual(["o1"]);
  expect(buildScene(null).objects).toEqual([]);
});
