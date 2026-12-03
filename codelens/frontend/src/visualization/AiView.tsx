import {useId} from "react";
import {AiTree,binaryLayout} from "./AiTree";
import {AiComputation} from "./AiComputation";
import {AiLinked} from "./AiLinked";
import {AiScene,type Scene} from "./AiScene";
export type AiStep = {scene?:Scene;heading?:string;phase?:"setup"|"action"|"finished";collections?:{name:string;items:string[];active:number[]}[];line:number;explanation:string;nodes:{id:string;label:string;detail:string;row:number;column:number;state:"normal"|"active"|"done"}[];edges:{from:string;to:string;label:string}[];values:{name:string;value:string}[]};
export type AiCall = {id:string;parent:string;label:string;result:string;side:"left"|"right"|"child"|"root";enter:number;exit:number};
export type AiDiagram = {verified?:boolean;calls?:AiCall[];presentation?:string;language:string;title:string;assumptions:string;steps:AiStep[]};
function showGraphFor(step:AiStep){return step.nodes.length>0 && (!(step.collections?.length) || step.edges.length>0 && step.nodes.length>=3);}
export function AiView({diagram,index}:{diagram:AiDiagram;index:number}){
 const step=diagram.steps[index]??diagram.steps[0];
 const previous=diagram.steps[index-1];
 const custom=diagram.presentation==="custom" && !!step.scene?.shapes.length;
 const setup=!custom && step.phase==="setup" && !step.values.length && !(step.collections?.length) && !step.nodes.length;
 const finished=step.phase==="finished" || index===diagram.steps.length-1;
 const collections=step.collections??[];
 const multiCollection=diagram.steps.some(s=>(s.collections?.length??0)>1);
 const recursive=diagram.presentation==="divide_conquer"||diagram.presentation==="recursion";
 const calls=recursive?(diagram.calls??[]):[];
 const callStep=(at:number):AiStep=>{const shown=calls.filter(c=>c.enter<=at);const ids=new Set(shown.map(c=>c.id));return {...step,nodes:shown.map(c=>({id:c.id,label:c.label,detail:c.exit>=0&&c.exit<=at&&c.result?`Returns ${c.result}`:"",row:0,column:0,state:c.exit>=0&&c.exit<=at?"done":c.enter===at?"active":"normal"})),edges:shown.filter(c=>ids.has(c.parent)).map(c=>({from:c.parent,to:c.id,label:c.side}))};};
 const currentCallStep=calls.length?callStep(index):step;
 const callReference=calls.length?callStep(diagram.steps.length-1):undefined;
 const showBars=!custom && /\b(sort|sorting|fibonacci|growth)\b/i.test(diagram.title) && !recursive&&!multiCollection && !showGraphFor(step) && (!diagram.presentation||["sequence","sorting"].includes(diagram.presentation));

 const showGraph=showGraphFor(step)||recursive&&step.nodes.length>0;
 const linked=!recursive && diagram.steps.some(s=>s.edges.some(e=>e.label.trim().toLowerCase()==="next")) && step.nodes.length>0 && step.edges.every(e=>e.label.trim().toLowerCase()==="next");
 const treeReference=[...diagram.steps].reverse().find(s=>binaryLayout(s));
 const tree=!recursive&&(!!binaryLayout(step) || !!(step.nodes.length===1 && treeReference?.nodes.some(n=>n.id===step.nodes[0].id)));
 const graphSteps=diagram.steps.filter(s=>s.nodes.length>0 && (recursive || (!(s.collections?.length) || s.edges.length>0 && s.nodes.length>=3)));
 const marker=useId().replaceAll(":","");
 const rows=[...new Set(graphSteps.flatMap(s=>s.nodes.map(n=>n.row)))].sort((a,b)=>a-b);
 const columns=[...new Set(graphSteps.flatMap(s=>s.nodes.map(n=>n.column)))].sort((a,b)=>a-b);
 const w= Math.max(360,columns.length*146+24), h=Math.max(160,rows.length*106+24);
 const pos=new Map(step.nodes.map(n=>[n.id,{x:12+columns.indexOf(n.column)*146+(w-columns.length*146-24)/2,y:12+rows.indexOf(n.row)*106}]));
 return <div className="ai-view"><div className="ai-heading"><strong>{diagram.title}</strong><small>{diagram.verified?"Verified execution · supported SML subset":"AI simulation · not verified execution"}</small></div>{diagram.assumptions&&<p className="ai-assumptions">{diagram.assumptions}</p>}
 <div className={"ai-stage "+(setup?"ai-stage-setup":"")}><div className="ai-step-heading"><small>{finished?"Final state":setup?"Getting started":`Step ${index+1} of ${diagram.steps.length}`}</small><strong>{step.heading || (finished?"Final values":setup?"Prepare the program":"Watch the data change")}</strong></div>{setup&&<section className="ai-setup-card"><div className="ai-setup-symbol" aria-hidden="true">{"{ }"}</div><p>{step.explanation}</p><span>Use Next step to continue.</span></section>}<div className="ai-values">{step.values.filter(v=>!collections.some(a=>a.name===v.name)&&!((tree||linked)&&step.nodes.some(n=>n.id===v.value))).map((v,i)=><div key={i} className={previous?.values.find(p=>p.name===v.name)?.value!==v.value?"ai-value-changed":""}><small>{v.name}</small><strong>{v.value}</strong></div>)}</div>
 <div className={"ai-collections "+(multiCollection?"ai-collections-compact":"")}>{collections.map(a=><section className={"ai-collection "+(previous?.collections?.find(p=>p.name===a.name)?.items.join("\u0000")!==a.items.join("\u0000")?"ai-collection-changed":"")} key={a.name}><header><strong>{a.name}</strong><small>{a.items.length} items</small></header><div className="ai-cells">{a.items.length===0?<span className="ai-empty-list">[ ]</span>:a.items.map((v,i)=>{const old=previous?.collections?.find(p=>p.name===a.name)?.items[i];const changed=old!==v;return <div key={i} className={"ai-cell-slot "+(a.active.includes(i)?"ai-cell-active":changed?"ai-cell-changed":"")}><small>{i}</small><span title={v}>{v}</span></div>})}</div>{showBars && a.items.length>=2 && a.items.every(v=>v.trim()!=="" && Number.isFinite(Number(v)) && Number(v)>=0) && <div className="ai-bars" aria-label={a.name+" numeric values"}>{a.items.map((v,i)=>{const max=Math.max(1,...diagram.steps.flatMap(s=>(s.collections??[]).filter(p=>p.name===a.name).flatMap(p=>p.items.map(x=>Number(x)).filter(Number.isFinite))));return <div key={i} className={"ai-bar-slot "+(a.active.includes(i)?"ai-bar-active":"")}><span>{v}</span><div className="ai-bar-track"><i style={{height:Math.max(0,Number(v)/max*100)+"%"}}/></div><small>{i}</small></div>})}</div>}</section>)}</div>
 {custom&&step.scene?<AiScene scene={step.scene}/>:null}
 {!custom&&!setup&&(recursive&&currentCallStep.nodes.length>0?<AiComputation step={currentCallStep} reference={callReference??treeReference}/>:linked?<AiLinked step={step} previous={previous} steps={diagram.steps}/>:tree?<AiTree step={step} previous={previous} reference={treeReference}/>:showGraph&&<div className="ai-canvas"><svg viewBox={`0 0 ${w} ${h}`} style={{width:"100%",maxWidth:w,minWidth:Math.min(w,620)}} role="img" aria-label={diagram.title}>
 <defs><marker id={marker} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8Z" fill="#81759f"/></marker></defs>
 {step.edges.map((e,i)=>{const a=pos.get(e.from),b=pos.get(e.to);if(!a||!b)return null;const dx=b.x-a.x,dy=b.y-a.y;const horizontal=Math.abs(dx)>Math.abs(dy);const x1=a.x+65+(horizontal?Math.sign(dx)*65:0),y1=a.y+30+(horizontal?0:Math.sign(dy)*30),x2=b.x+65-(horizontal?Math.sign(dx)*65:0),y2=b.y+30-(horizontal?0:Math.sign(dy)*30);return <g key={i}><path d={`M${x1} ${y1} L${x2} ${y2}`} stroke="#81759f" strokeWidth="1.6" fill="none" markerEnd={`url(#${marker})`}/>{e.label&&Math.hypot(x2-x1,y2-y1)>55&&<text x={(x1+x2)/2} y={(y1+y2)/2-5} textAnchor="middle" fontSize="10" fill="#665d7c">{e.label.slice(0,22)}</text>}</g>})}
 {step.nodes.map(n=>{const p=pos.get(n.id)!;return <g key={n.id} style={{transition:"transform .25s ease"}} transform={`translate(${p.x} ${p.y})`}><rect width="130" height="60" rx="9" fill={n.state==="active"?"#e9e1fa":n.state==="done"?"#e5f5ea":"#ffffff"} stroke={n.state==="active"?"#8768c2":n.state==="done"?"#65a982":"#cbd0da"} strokeWidth={n.state==="active"?2:1.2}/><text x="65" y={n.detail?24:35} textAnchor="middle" fontSize="13" fontWeight="600" fill="#252239">{n.label.length>19?n.label.slice(0,18)+"…":n.label}</text>{n.detail&&<text x="65" y="43" textAnchor="middle" fontSize="10" fill="#615b72">{n.detail.length>24?n.detail.slice(0,23)+"…":n.detail}</text>}<title>{n.label+" "+n.detail}</title></g>})}
 </svg></div>)}</div></div>
}
