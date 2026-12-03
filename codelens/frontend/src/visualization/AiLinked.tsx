import {useId} from "react";
import type {AiStep} from "./AiView";

// Reserve positions across the whole trace, including nodes not allocated yet.
// Prefer the final chain so an insertion never moves the existing endpoints.
export function linkedOrder(steps:AiStep[]):string[]{
 const order:string[]=[];
 const seen=new Set<string>();
 for(const step of [...steps].reverse()){
   const ids=new Set(step.nodes.map(n=>n.id));
   const edges=step.edges.filter(e=>ids.has(e.from)&&ids.has(e.to));
   const incoming=new Set(edges.map(e=>e.to));
   const head=step.values.find(v=>v.name==="head"&&ids.has(v.value))?.value;
   const starts=[...(head?[head]:[]),...step.nodes.filter(n=>!incoming.has(n.id)).map(n=>n.id),...ids];
   for(const start of starts){
     let id:string|undefined=start;
     while(id&&!seen.has(id)){
       seen.add(id);order.push(id);
       id=edges.find(e=>e.from===id)?.to;
     }
   }
 }
 return order;
}

export function AiLinked({step,previous,steps=[step]}:{step:AiStep;previous?:AiStep;steps?:AiStep[]}){
 const marker=useId().replaceAll(":","");
 const ids=new Set(step.nodes.map(n=>n.id));
 const edges=step.edges.filter(e=>ids.has(e.from)&&ids.has(e.to));
 const order=linkedOrder(steps);
 const pos=new Map(order.map((id,i)=>[id,{x:65+i*150,y:105}]));
 const width=Math.max(200,order.length*150-20);
 return <div className="ai-linked"><svg viewBox={`0 0 ${width} 180`} style={{width:"100%",maxWidth:Math.max(320,width),minWidth:Math.min(width,560)}} role="img" aria-label="Linked nodes">
 <defs>{["normal","changed"].map(t=><marker key={t} id={marker+t} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7Z" fill={t==="changed"?"#518b6c":"#81759f"}/></marker>)}</defs>
 {edges.map((e,i)=>{
   const a=pos.get(e.from),b=pos.get(e.to);if(!a||!b)return null;
   const changed=!previous?.edges.some(p=>p.from===e.from&&p.to===e.to&&p.label===e.label);
   const dx=b.x-a.x;
   let d:string;
   if(dx===150)d=`M${a.x+47} 105 H${b.x-49}`;
   else if(dx>150){
     const start=a.x+47,end=b.x-49;
     d=`M${start} 105 C${start+18} 105,${start+20} 28,${start+43} 28 H${end-43} C${end-20} 28,${end-18} 105,${end} 105`;
   }else if(dx===0)d=`M${a.x+47} 105 C${a.x+80} 105,${a.x+80} 150,${a.x} 150 V133`;
   else d=`M${a.x} 131 V155 H${b.x} V133`;
   return <path key={i} d={d} fill="none" stroke={changed?"#518b6c":"#81759f"} strokeWidth={changed?2.5:1.8} markerEnd={`url(#${marker+(changed?"changed":"normal")})`}/>;
 })}
 {step.nodes.map(n=>{const p=pos.get(n.id);if(!p)return null;const aliases=step.values.filter(v=>v.value===n.id).map(v=>v.name).join(", ");const changed=!previous?.nodes.some(old=>old.id===n.id&&old.label===n.label)||edges.some(e=>e.from===n.id&&!previous?.edges.some(p=>p.from===e.from&&p.to===e.to));return <g key={n.id} data-node-id={n.id} transform={`translate(${p.x} ${p.y})`}><rect x="-47" y="-26" width="94" height="52" rx="8" fill={changed?"#e3f5ea":"#faf8fd"} stroke={changed?"#69a784":"#9c86c3"} strokeWidth="1.8"/><text textAnchor="middle" y="5" fontSize="16" fontWeight="600" fill="#302942">{n.label.replace(/^Node\s+/i,"").slice(0,14)}</text>{aliases&&<text textAnchor="middle" y="-35" fontSize="12" fill="#716185">{aliases}</text>}<title>{n.label+" "+n.detail}</title></g>})}
 </svg><small>Arrows show which node comes next.</small></div>
}
