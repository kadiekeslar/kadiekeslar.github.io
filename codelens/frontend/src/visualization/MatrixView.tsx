import { useId } from "react";
import type { Snapshot, Value } from "../types/trace";

export function findMatrix(snapshot: Snapshot) {
  for (const [name, value] of Object.entries(snapshot.environment)) {
    if (value.kind !== "ref") continue;
    const rows = snapshot.heap[value.id]?.items;
    if (!rows || rows.length < 3 || rows.length > 12 || !rows.every(r=>r.kind==="ref")) continue;
    const ids = rows.map(r=>r.kind==="ref"?r.id:"");
    if (new Set(ids).size !== ids.length) continue;
    const cells = ids.map(id=>snapshot.heap[id]?.items);
    if (!cells.every(row=>row && row.length===rows.length && row.every(v=>v.kind==="int"))) continue;
    const weights = cells.map(row=>row.map(v=>v.kind==="int"?v.value:0));
    // A square numeric matrix alone does not establish graph intent.
    // Require a graph-like binding name and a zero diagonal.
    if (!/^(graph|adj|adjacency|adjacency_matrix|adjmatrix)$/i.test(name) || !weights.every((row,i)=>row[i]===0)) continue;
    return {name,id:value.id,ids,weights};
  }
  return null;
}
type Matrix = NonNullable<ReturnType<typeof findMatrix>>;
const format = (v: Value) => v.kind==="none"?"None":v.kind==="ref"?"→":v.kind==="pointer"?"pointer":v.kind==="uninitialized"?"?":String(v.value);
export function MatrixView({ matrix,snapshot,previous,zoom }: {matrix:Matrix;snapshot:Snapshot;previous:Snapshot|null;zoom:number}) {
  const marker=useId().replaceAll(":","");
  const n=matrix.weights.length;
  const directed=matrix.weights.some((row,i)=>row.some((w,j)=>w!==matrix.weights[j][i]));
  const points=Array.from({length:n},(_,i)=>({x:320+208*Math.cos(-Math.PI/2+i*2*Math.PI/n),y:266+208*Math.sin(-Math.PI/2+i*2*Math.PI/n)}));
  const arrayNames=Object.entries(snapshot.environment).filter(([,v])=>v.kind==="ref" && v.id!==matrix.id && !matrix.ids.includes(v.id));
  const scalars=Object.entries(snapshot.environment).filter(([,v])=>v.kind!=="ref");
  const values=(name:string)=>{const v=snapshot.environment[name];return v?.kind==="ref"?snapshot.heap[v.id]?.items:undefined;};
  const dist=values("dist"),visited=values("visited"),parent=values("parent");
  const current=snapshot.environment.u;
  return <div className="matrix-view" style={{width:zoom*100+"%"}}>
    <div className="matrix-heading">{matrix.name} · inferred {directed?"directed":"undirected"} weighted graph</div>
    <div className="matrix-scalars">{scalars.map(([name,v])=><span key={name}><small>{name}</small> {format(v)}</span>)}</div>
    <svg viewBox="0 0 640 530" role="img" aria-label="Inferred weighted adjacency graph" data-testid="weighted-graph">
      <defs><marker id={marker} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8Z" fill="#77659f"/></marker></defs>
      {matrix.weights.flatMap((row,i)=>row.map((w,j)=>{
        if(!w || i===j || (!directed&&j<i))return null;
        const a=points[i],b=points[j],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy);
        const active=(parent?.[j]?.kind==="int"&&parent[j].value===i)||(!directed&&parent?.[i]?.kind==="int"&&parent[i].value===j);
        const bend=directed&&matrix.weights[j][i]!==0?18:0;
        const mx=(a.x+b.x)/2-dy/l*bend,my=(a.y+b.y)/2+dx/l*bend;
        return <g key={i+":"+j}><path d={`M${a.x+dx/l*25} ${a.y+dy/l*25} Q${mx} ${my} ${b.x-dx/l*29} ${b.y-dy/l*29}`} fill="none" stroke={active?"#21805a":"#a3a7b5"} strokeWidth={active?3:1.5} markerEnd={directed?`url(#${marker})`:undefined}/><text x={mx} y={my-5} textAnchor="middle" fill="#4a5062" fontSize="13" paintOrder="stroke" stroke="#fcfdff" strokeWidth="6">{w}</text></g>;
      }))}
      {points.map((p,i)=>{
        const done=visited?.[i]?.kind==="bool"&&visited[i].value;
        const selected=current?.kind==="int"&&current.value===i;
        return <g key={i}><circle cx={p.x} cy={p.y} r="24" fill={selected?"#e5dcf8":done?"#daf1e3":"#fff"} stroke={selected?"#7650ad":done?"#21805a":"#9a92af"} strokeWidth={selected?3:1.7}/><text x={p.x} y={p.y+5} textAnchor="middle" fontSize="17" fill="#252b38">{i}</text>{dist?.[i]&&<text x={p.x} y={p.y+42} textAnchor="middle" fontSize="12" fill="#52596b">dist: {format(dist[i])}</text>}</g>;
      })}
    </svg>
    <div className="matrix-arrays">{arrayNames.map(([name,v])=>{if(v.kind!=="ref")return null;return <div key={name} className="matrix-array"><strong>{name}</strong><div>{snapshot.heap[v.id]?.items.map((item,i)=><span key={i} className={JSON.stringify(previous?.heap[v.id]?.items[i])!==JSON.stringify(item)?"matrix-changed":""}><small>{i}</small>{format(item)}</span>)}</div></div>})}</div>
    <details><summary>Actual adjacency matrix (0 treated as no edge)</summary><table><tbody>{matrix.weights.map((row,i)=><tr key={i}>{row.map((w,j)=><td key={j}>{w}</td>)}</tr>)}</tbody></table></details>
  </div>;
}
