import {render} from "@testing-library/react";
import {expect,it} from "vitest";
import {AiLinked,linkedOrder} from "../src/visualization/AiLinked";
import type {AiStep} from "../src/visualization/AiView";
function frame(ids:string[],links:string[][]):AiStep{
 return {line:1,explanation:"",nodes:ids.map(id=>({id,label:id,detail:"",row:0,column:0,state:"normal"})),edges:links.map(([from,to])=>({from,to,label:"next"})),values:[{name:"head",value:"10"}]};
}
it("reserves final chain slots and keeps the original link until insertion",()=>{
 const early=frame(["10","30"],[["10","30"]]);
 const before=frame(["10","30","20"],[["10","30"],["20","30"]]);
 const after=frame(["10","30","20"],[["10","20"],["20","30"]]);
 const steps=[early,before,after];
 expect(linkedOrder(steps)).toEqual(["10","20","30"]);
 const {container,rerender}=render(<AiLinked step={early} steps={steps}/>);
 const node=(id:string)=>container.querySelector('[data-node-id="'+id+'"]');
 const position=node("30")?.getAttribute("transform");
 expect(node("20")).toBeNull();
 rerender(<AiLinked step={before} steps={steps} previous={early}/>);
 expect(node("30")?.getAttribute("transform")).toBe(position);
 expect(node("20")?.getAttribute("transform")).toBe("translate(215 105)");
 expect(container.querySelectorAll("svg > path")).toHaveLength(2);
 expect(container.querySelector("svg > path")?.getAttribute("d")).toContain("28");
 rerender(<AiLinked step={after} steps={steps} previous={before}/>);
 expect(node("30")?.getAttribute("transform")).toBe(position);
 expect(container.querySelector("svg > path")?.getAttribute("d")).toBe("M112 105 H166");
});
