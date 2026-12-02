import type { AiStep } from "./AiView";

export function binaryLayout(step:AiStep){
  const ids=new Set(step.nodes.map(n=>n.id));
  if(!ids.size || !step.edges.length)return null;
  const children=new Map<string,{left?:string;right?:string}>();
  const parents=new Set<string>();
  for(const e of step.edges){
    const side=e.label.trim().toLowerCase().replace(/[^a-z]/g,"");
    if(side!=="left"&&side!=="right")return null;
    if(!ids.has(e.from)||!ids.has(e.to)||parents.has(e.to))return null;
    const pair=children.get(e.from)??{};
    if(pair[side])return null;
    pair[side]=e.to;children.set(e.from,pair);parents.add(e.to);
  }
  const roots=[...ids].filter(id=>!parents.has(id));
  if(roots.length!==1)return null;
  const positions=new Map<string,{x:number;y:number}>();
  const seen=new Set<string>();
  let cursor=0,depthMax=0;
  function visit(id:string,depth:number){
    if(seen.has(id))return;
    seen.add(id);depthMax=Math.max(depthMax,depth);
    const pair=children.get(id);
    if(pair?.left)visit(pair.left,depth+1);
    else if(pair?.right)cursor+=.5;
    positions.set(id,{x:44+cursor++*78,y:60+depth*100});
    if(pair?.right)visit(pair.right,depth+1);
    else if(pair?.left)cursor+=.5;
  }
  visit(roots[0],0);
  if(seen.size!==ids.size)return null;
  return {positions,root:roots[0],width:Math.max(160,88+(cursor-1)*78),height:120+depthMax*100};
}

export function AiTree({step,previous,reference}:{step:AiStep;previous?:AiStep;reference?:AiStep}){
  const local=binaryLayout(step);
  const full=reference&&binaryLayout(reference);
  const compatible=full && step.nodes.every(n=>full.positions.has(n.id)) && step.edges.every(e=>reference!.edges.some(r=>r.from===e.from&&r.to===e.to&&r.label===e.label));
  const layout=compatible?full:local;
  if(!layout)return null;
  const aliases=(id:string)=>step.values.filter(v=>v.value===id).map(v=>v.name).join(", ");
  return <div className="ai-tree"><svg viewBox={`0 0 ${layout.width} ${layout.height}`} style={{width:"100%",maxWidth:Math.max(320,layout.width)}} role="img" aria-label="Binary tree structure">
    {step.edges.map((e,i)=>{const a=layout.positions.get(e.from),b=layout.positions.get(e.to);if(!a||!b)return null;const d=Math.hypot(b.x-a.x,b.y-a.y)||1;const dx=(b.x-a.x)/d,dy=(b.y-a.y)/d;return <g key={i}><line x1={a.x+dx*25} y1={a.y+dy*25} x2={b.x-dx*25} y2={b.y-dy*25} stroke="#a096b8" strokeWidth="1.8"/><text x={(a.x+b.x)/2+ (e.label==="left"?-8:8)} y={(a.y+b.y)/2-5} textAnchor="middle" fill="#70667f" fontSize="10">{e.label}</text></g>})}
    {step.nodes.map(n=>{const p=layout.positions.get(n.id);if(!p)return null;const label=n.label.replace(/^Node\s+(-?\d+(?:\.\d+)?)$/i,"$1");const changed=!previous?.nodes.some(old=>old.id===n.id&&old.label===n.label);const alias=aliases(n.id)|| (n.id===layout.root?"root":"");return <g key={n.id} transform={`translate(${p.x} ${p.y})`}><circle r="25" fill={changed?"#e3f5ea":n.state==="active"?"#ece4fa":"#f8f6fc"} stroke={changed?"#69a784":"#9c86c3"} strokeWidth="1.8"/><text textAnchor="middle" y="5" fontSize="14" fontWeight="600" fill="#29253b">{label.length>9?label.slice(0,8)+"…":label}</text>{alias&&<text textAnchor="middle" y="-34" fontSize="11" fill="#716185">{alias}</text>}<title>{n.label+" "+n.detail}</title></g>})}
  </svg></div>;
}
