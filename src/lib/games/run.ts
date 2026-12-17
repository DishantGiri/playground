export function randomStream(seed:number) {
  return () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed/4294967296;
  };
}
export type Point = {x:number;y:number}
export type Run = {
  time:number; score:number; end:string; won:boolean; status:string;
  practice:boolean; cue?:"good"|"bad"|"jump";
}
export function run(practice:boolean):Run {
 return {time:0,score:0,end:"",won:false,status:"",practice}
}
export const clamp=(value:number,min:number,max:number)=>Math.min(max,Math.max(min,value))
