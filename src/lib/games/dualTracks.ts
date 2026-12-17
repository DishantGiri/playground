import {run,randomStream,clamp,type Run} from "./run"
export interface Wave{at:number;safe:number[]}
export interface Dual extends Run{lanes:number[];waves:Wave[];pairs:number;elapsed:number}
export function dual(seed:number,practice=false):Dual{
 const random=randomStream(seed),waves:Wave[]=[]
 // Each lane change is one press. Every wave allows two changes per side.
 for(let at=3;at<59.8;at+=Math.max(1.15,2.45-at*.024)){
 const active=at<8?0:at<15?1:waves.length%3===0?waves.length%2:2
 waves.push({at,safe:[0,1].map(i=>active===2||active===i?Math.floor(random()*3):-1)})
 }
 return {...run(practice),lanes:[1,1],waves,pairs:0,elapsed:0}
}
export function dualInput(s:Dual,key:string,down:boolean){
 if(!down||s.end)return
 const i=["KeyA","KeyD","ArrowLeft","ArrowRight"].indexOf(key)
 if(i<0)return
 const side=i>>1
 s.lanes[side]=clamp(s.lanes[side]+(i%2?1:-1),0,2)
}
export function stepDual(s:Dual,dt:number){
 if(s.end)return
 s.time=Math.min(60,s.time+dt);s.elapsed=s.time*(s.practice?.72:1)
 while(s.waves.length&&s.elapsed>=s.waves[0].at){
 const {safe}=s.waves.shift()!
 const hit=safe.findIndex((lane,i)=>lane!==-1&&s.lanes[i]!==lane)
 if(hit!==-1){s.end=(hit===0?"Left":"Right")+" track collision after "+s.time.toFixed(1)+" seconds.";break}
 if(!safe.includes(-1))s.pairs++
 s.cue="good"
 }
 s.score=Math.floor(s.time)+5*s.pairs
 s.status=Math.ceil(60-s.time)+"s  ·  "+(s.elapsed<7?"Left track · A / D":s.elapsed<14?"Right track · ← / →":s.pairs+" pairs · +5 per pair")
 if(!s.end&&s.time>=60){s.won=true;s.end="Both tracks clear! "+s.pairs+" gem pairs collected."}
}
