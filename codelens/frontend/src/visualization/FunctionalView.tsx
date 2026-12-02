import type { Snapshot, Value } from "../types/trace";

const scalar = (v: Value) => v.kind === "none" ? "None" : v.kind === "uninitialized" ? "?" : v.kind === "ref" ? "reference" : v.kind === "pointer" ? "pointer" : String(v.value);

export function FunctionalView({snapshot, previous, zoom}: {snapshot: Snapshot; previous: Snapshot | null; zoom: number}) {
  const entries = Object.entries(snapshot.environment);
  const lists = entries.filter(([,v])=>v.kind==="ref");
  const scalars = entries.filter(([,v])=>v.kind!=="ref");
  const renderValue = (v:Value, seen=new Set<string>(), depth=0): React.ReactNode => {
    if(v.kind!=="ref") return scalar(v);
    if(seen.has(v.id))return "↻";
    if(depth>=8)return "…";
    const next=new Set(seen);next.add(v.id);
    const items=snapshot.heap[v.id]?.items;
    if(!items)return "?";
    if(!items.length)return <span className="functional-empty">[ ]</span>;
    return <span className="functional-items">{items.map((item,i)=><span className="functional-cell" key={i}>{renderValue(item,next,depth+1)}</span>)}</span>;
  };
  return <section className="functional-view" style={{fontSize:14*zoom}} aria-label="Current functional bindings">
    <div className="functional-heading">{snapshot.event==="complete"?"Final bindings":"Current bindings"}</div>
    {!entries.length && <p className="functional-empty">No values bound at this step.</p>}
    <div className="functional-scalars">{scalars.map(([name,v])=><div key={name} className={"functional-scalar "+(JSON.stringify(previous?.environment[name])!==JSON.stringify(v)?"functional-changed":"")}><small>{name}</small><strong>{scalar(v)}</strong></div>)}</div>
    <div className="functional-lists">{lists.map(([name,v])=><div className={"functional-row "+(JSON.stringify(previous?.environment[name])!==JSON.stringify(v)?"functional-changed":"")} key={name}><div className="functional-name">{name}</div>{renderValue(v)}</div>)}</div>
  </section>;
}
