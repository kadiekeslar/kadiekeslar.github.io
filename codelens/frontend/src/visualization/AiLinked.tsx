import {useId} from "react";
import type {AiStep} from "./AiView";

export function AiLinked({step,previous}:{step:AiStep;previous?:AiStep}){
 const marker=useId().replaceAll(":","");
 const ids=new Set(step.nodes.map(n=>n.id));
 const edges=step.edges.filter(e=>ids.has(e.from)&&ids.has(e.to));
 const incoming=new Set(edges.map(e=>e.to));
 const head=step.values.find(v=>v.name==="head"&&ids.has(v.value))?.value;
 const starts=[...(head?[head]:[]),...step.nodes.filter(n=>!incoming.has(n.id)).map(n=>n.id),...ids];
 const rows:string[][]=[];
 const seen=new Set<string>();
 for(const start of starts){
   if(seen.has(start))continue;
   const row:string[]=[];
   let id:string|undefined=start;
   while(id&&!seen.has(id)){
     seen.add(id);row.push(id);
     id=edges.find(e=>e.from===id)?.to;
   }
   rows.push(row);
 }
 const pos=new Map<string,{x:number;y:number}>();
 rows.forEach((row,r)=>row.forEach((id,i)=>pos.set(id,{x:76+i*170,y:65+r*125})));
 const width=Math.max(200,...rows.map(r=>r.length*170)),height=rows.length*125+30;
 return <div className="ai-linked"><svg viewBox={`0 0 ${width} ${height}`} style={{width:"100%",maxWidth:Math.max(320,width),minWidth:Math.min(width,560)}} role="img" aria-label="Linked nodes">
 <defs><marker id={marker} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8Z" fill="#81759f"/></marker></defs>
 {edges.map((e,i)=>{const a=pos.get(e.from)!,b=pos.get(e.to)!;const changed=!previous?.edges.some(p=>p.from===e.from&&p.to===e.to&&p.label===e.label);let d:string;if(a.y===b.y&&b.x>a.x)d=`M${a.x+47} ${a.y} H${b.x-49}`;else if(a.y===b.y)d=`M${a.x} ${a.y+26} V${a.y+43} H${b.x} V${b.y+28}`;else d=`M${a.x} ${a.y-26} C${a.x} ${a.y-55},${b.x} ${b.y+65},${b.x} ${b.y+28}`;return <path key={i} d={d} fill="none" stroke={changed?"#518b6c":"#81759f"} strokeWidth={changed?2.5:1.8} markerEnd={`url(#${marker})`}/>})}
 {step.nodes.map(n=>{const p=pos.get(n.id)!;const aliases=step.values.filter(v=>v.value===n.id).map(v=>v.name).join(", ");const changed=!previous?.nodes.some(old=>old.id===n.id&&old.label===n.label)||edges.some(e=>e.from===n.id&&!previous?.edges.some(p=>p.from===e.from&&p.to===e.to));return <g key={n.id} transform={`translate(${p.x} ${p.y})`}><rect x="-47" y="-26" width="94" height="52" rx="8" fill={changed?"#e3f5ea":"#faf8fd"} stroke={changed?"#69a784":"#9c86c3"} strokeWidth="1.8"/><text textAnchor="middle" y="5" fontSize="16" fontWeight="600" fill="#302942">{n.label.replace(/^Node\s+/i,"").slice(0,14)}</text>{aliases&&<text textAnchor="middle" y="-35" fontSize="12" fill="#716185">{aliases}</text>}<title>{n.label+" "+n.detail}</title></g>})}
 </svg><small>Arrows show which node comes next.</small></div>
}
