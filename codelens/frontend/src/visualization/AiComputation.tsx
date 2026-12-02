import type {AiStep} from "./AiView";

type Position={x:number;y:number};
function layout(step:AiStep){
 const ids=new Set(step.nodes.map(n=>n.id));
 const children=new Map<string,typeof step.edges>();
 const parents=new Set<string>();
 for(const e of step.edges){
   if(!ids.has(e.from)||!ids.has(e.to)||parents.has(e.to))return null;
   parents.add(e.to);
   const list=children.get(e.from)??[];list.push(e);children.set(e.from,list);
 }
 const roots=step.nodes.filter(n=>!parents.has(n.id));
 if(!roots.length)return null;
 const positions=new Map<string,Position>();
 let leaf=0,depthMax=0;
 function visit(id:string,depth:number):number{
   if(positions.has(id))return positions.get(id)!.x;
   positions.set(id,{x:0,y:depth*105+40});
   depthMax=Math.max(depthMax,depth);
   const list=(children.get(id)??[]).slice().sort((a,b)=>{
     const rank=(s:string)=>s.toLowerCase()==="left"?0:s.toLowerCase()==="right"?2:1;
     return rank(a.label)-rank(b.label);
   });
   const xs=list.map(e=>visit(e.to,depth+1));
   const x=xs.length?(xs[0]+xs[xs.length-1])/2:75+leaf++*150;
   positions.set(id,{x,y:depth*105+40});
   return x;
 }
 roots.forEach(n=>visit(n.id,0));
 if(positions.size!==ids.size)return null;
 return {positions,width:Math.max(150,leaf*150),height:depthMax*105+90};
}
export function AiComputation({step,reference}:{step:AiStep;reference?:AiStep}){
 const full=reference&&layout(reference);
 const compatible=full&&step.nodes.every(n=>full.positions.has(n.id))&&step.edges.every(e=>reference!.edges.some(r=>r.from===e.from&&r.to===e.to));
 const local=layout(step);
 const chosen=compatible?full:local;
 const positions=chosen?.positions??new Map(step.nodes.map(n=>[n.id,{x:75+n.column*150,y:40+n.row*105}]));
 const width=chosen?.width??Math.max(150,...step.nodes.map(n=>150+n.column*150));
 const height=chosen?.height??Math.max(90,...step.nodes.map(n=>90+n.row*105));
 return <div className="ai-computation"><div className="ai-computation-key"><span>● Active call</span><span>● Returned result</span></div><svg viewBox={`0 0 ${width} ${height}`} style={{width:Math.min(width,Math.max(320,width)),maxWidth:"100%",minWidth:Math.min(width,560)}} role="img" aria-label="Recursive computation tree">
 {step.edges.map((e,i)=>{const a=positions.get(e.from),b=positions.get(e.to);return a&&b?<line key={i} x1={a.x} y1={a.y+28} x2={b.x} y2={b.y-28} stroke="#a79cbb" strokeWidth="1.6"/>:null})}
 {step.nodes.map(n=>{const p=positions.get(n.id)!;const active=n.state==="active",done=n.state==="done";return <g key={n.id} transform={`translate(${p.x} ${p.y})`}><rect x="-66" y="-28" width="132" height="56" rx="9" fill={active?"#ece4fa":done?"#e3f5ea":"#fff"} stroke={active?"#8768c2":done?"#69a784":"#d1cadf"} strokeWidth={active?2:1.3}/><text textAnchor="middle" y={n.detail?-5:5} fontSize="12" fontWeight="600" fill="#302942">{n.label.length>22?n.label.slice(0,21)+"…":n.label}</text>{n.detail&&<text textAnchor="middle" y="13" fontSize="11" fill="#514567">{n.detail.length>24?n.detail.slice(0,23)+"…":n.detail}</text>}<title>{n.label+" "+n.detail}</title></g>})}
 </svg></div>;
}
