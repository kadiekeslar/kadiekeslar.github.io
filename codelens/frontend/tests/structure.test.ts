import { describe, expect, it } from "vitest";
import { structureFor } from "../src/visualization/structure";
import type { Snapshot, Value } from "../src/types/trace";
const ref = (id: string): Value => ({kind:"ref",id});
const num = (value: number): Value => ({kind:"int",value});
const nil: Value = {kind:"none"};
function snap(items: Record<string, Value[]>): Snapshot {
  return {step:1,event:"statement",line:1,column:1,environment:{root:ref("a"),alias:ref("a")},heap:Object.fromEntries(Object.entries(items).map(([id,items])=>[id,{kind:"list" as const,items}])),changes:[],stdout:"",diagnostic:null};
}
describe("automatic structure layout",()=>{
  it("recognizes a tree and preserves aliases",()=>{
    const s=structureFor(snap({a:[num(4),ref("b"),ref("c")],b:[num(2),nil,nil],c:[num(6),nil,nil]}))!;
    expect(s.kind).toBe("tree"); expect(s.edges).toHaveLength(2);
    expect(s.nodes.find(n=>n.id==="a")?.aliases).toEqual(["root","alias"]);
    expect(s.nodes.find(n=>n.id==="a")!.y).toBeLessThan(s.nodes.find(n=>n.id==="b")!.y);
  });
  it("lays out a chain horizontally",()=>{
    const s=structureFor(snap({a:[num(1),ref("b")],b:[num(2),ref("c")],c:[num(3),nil]}))!;
    expect(s.kind).toBe("chain"); expect(new Set(s.nodes.map(n=>n.y)).size).toBe(1);
  });
  it("keeps shared targets and cycles as a general graph",()=>{
    const s=structureFor(snap({a:[num(1),ref("b"),ref("b")],b:[num(2),ref("a"),nil]}))!;
    expect(s.kind).toBe("graph");expect(s.edges).toHaveLength(3);expect(s.nodes).toHaveLength(2);
  });
  it("does not replace ordinary arrays",()=>{expect(structureFor(snap({a:[num(1),num(2)]}))).toBeNull()});
  it("recomputes layout after a rotation",()=>{
    const s=structureFor(snap({a:[num(40),ref("c"),nil],b:[num(20),nil,ref("a")],c:[num(30),nil,nil]}))!;
    expect(s.kind).toBe("tree");expect(s.nodes.find(n=>n.id==="b")!.y).toBeLessThan(s.nodes.find(n=>n.id==="a")!.y);
  });
});
