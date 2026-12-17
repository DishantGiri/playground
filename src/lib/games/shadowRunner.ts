import {run,randomStream,type Run} from "./run"
export type Roof={x:number;w:number;kind:"gap"|"beam"|"crate";lantern:boolean}
export interface Runner extends Run{
 distance:number;speed:number;y:number;vy:number;sliding:boolean;down:boolean;held:boolean;
 grounded:boolean;grace:number;buffer:number;lights:number;roofs:Roof[];random:()=>number
}
export function runner(seed:number,practice=false):Runner{
 const s:Runner={...run(practice),distance:0,speed:practice?155:210,y:0,vy:0,sliding:false,down:false,held:false,grounded:true,grace:.09,buffer:0,lights:0,roofs:[],random:randomStream(seed)}
 extend(s);return s
}
function extend(s:Runner){
 while(!s.roofs.length||s.roofs.at(-1)!.x<740){
 const prev=s.roofs.at(-1)
 const x=prev?prev.x+prev.w+Math.max(310,s.speed*1.28)+s.random()*120:465
 const kind=!prev?"gap":s.random()<.34?"beam":s.random()<.5?"crate":"gap"
 // A full jump lasts .8 s. Leave .32 s of leeway for takeoff and landing.
 const w=kind==="beam"?85+s.random()*85:kind==="crate"?36:s.speed*(.31+.17*s.random())
 s.roofs.push({x,w,kind,lantern:true})
 }
}
export function runnerInput(s:Runner,key:string,down:boolean){
 if(key==="ArrowUp"){s.held=down;if(down)s.buffer=.13}
 if(key==="ArrowDown")s.down=down
}
export function stepRunner(s:Runner,dt:number){
 if(s.end)return
 s.time+=dt
 s.speed=s.practice?Math.min(215,155+s.time*1.4):Math.min(355,210+s.time*3)
 s.distance+=dt*s.speed
 for(const r of s.roofs)r.x-=dt*s.speed
 if(s.roofs[0].x+s.roofs[0].w<0)s.roofs.shift()
 extend(s)
 const near=s.roofs.find(r=>r.x<122&&r.x+r.w>98)
 const under=near?.kind==="beam"
 s.sliding=s.grounded&&(s.down||(under&&s.sliding))
 if(s.buffer>0&&s.grace>0&&!s.sliding){
 s.vy=520;s.grace=0;s.buffer=0;s.grounded=false;s.cue="jump"
 }
 s.buffer-=dt;s.grace-=dt
 if(!s.held&&s.vy>320)s.vy=320
 const old=s.y
 s.vy-=1300*dt;s.y+=s.vy*dt
 s.grounded=near?.kind!=="gap"&&s.y<=0&&old>=-6
 if(s.grounded){s.y=0;s.vy=0;s.grace=.09}
 if(under&&(!s.sliding||s.y>0))s.end="You hit a beam. Hold slide before reaching it."
 if(near?.kind==="crate"&&s.y<36)s.end="You clipped a rooftop crate. Jump a little earlier."
 if(s.y < -65)s.end="You fell between rooftops. Hold jump for more height."
 for(const r of s.roofs){
 if(r.lantern&&Math.abs(r.x+r.w/2-110)<26&&Math.abs(s.y+(s.sliding?12:30)-(r.kind==="beam"?15:117))<38){
 s.lights++;s.cue="good";r.lantern=false
 }}
 s.score=Math.floor(s.distance/10)+s.lights*10
 s.status=Math.floor(s.distance/10)+" m  ·  "+s.lights+" lanterns  ·  Hold ↑ to jump higher"
}
