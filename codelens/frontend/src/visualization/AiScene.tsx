import {useId} from "react";
export type Shape={id:string;kind:"rect"|"circle"|"line"|"arrow"|"text"|"polyline";x:number;y:number;w:number;h:number;text:string;tone:"neutral"|"accent"|"active"|"done"|"muted"|"warning";points:{x:number;y:number}[]};
export type Scene={title:string;description:string;shapes:Shape[]};
const palette={neutral:["#fff","#c4bfd1","#302942"],accent:["#eee8f8","#a08cc5","#514567"],active:["#e5dbfa","#8768c2","#49316f"],done:["#e3f5ea","#69a784","#285b40"],muted:["#f0eff3","#b6b2c0","#696473"],warning:["#fff0dd","#c89152","#805121"]};
export function AiScene({scene}:{scene:Scene}){
 const marker=useId().replaceAll(":","");
 return <section className="ai-custom-scene"><strong>{scene.title}</strong><svg viewBox="0 0 800 440" width="100%" role="img" aria-label={scene.title}>
 <defs><marker id={marker} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7Z" fill="#81759f"/></marker></defs>
 {scene.shapes.map(s=>{const [fill,stroke,ink]=palette[s.tone]??palette.neutral;const label=(x:number,y:number)=><text x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize={15} fill={ink}>{s.text}</text>;return <g key={s.id}>
 {s.kind==="rect"?<><rect x={s.x} y={s.y} width={s.w} height={s.h} rx="8" fill={fill} stroke={stroke} strokeWidth="2"/>{s.text&&label(s.x+s.w/2,s.y+s.h/2)}</>:s.kind==="circle"?<><circle cx={s.x} cy={s.y} r={s.w} fill={fill} stroke={stroke} strokeWidth="2"/>{s.text&&label(s.x,s.y)}</>:s.kind==="line"||s.kind==="arrow"?<><line x1={s.x} y1={s.y} x2={s.w} y2={s.h} stroke={stroke} strokeWidth="2" markerEnd={s.kind==="arrow"?`url(#${marker})`:undefined}/>{s.text&&label((s.x+s.w)/2,(s.y+s.h)/2-12)}</>:s.kind==="polyline"?<polyline points={s.points.map(p=>p.x+","+p.y).join(" ")} fill="none" stroke={stroke} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>:label(s.x,s.y)}
 <title>{s.text||s.kind}</title></g>})}
 </svg>{scene.description&&<p>{scene.description}</p>}</section>
}
