import {run,randomStream,clamp,type Point,type Run} from "./run"
export const foods=["Donut","Melon","Orange"]
type Snack={x:number;y:number;kind:number}
export interface Kitchen extends Run{
 snacks:Snack[];order:number;combo:number;hearts:number;shield:number;x:number;left:boolean;right:boolean;
 target?:number;random:()=>number;next:number;message:string;until:number
}
export function kitchen(seed:number):Kitchen{
 const s:Kitchen={...run(false),snacks:[],order:0,combo:0,hearts:3,shield:0,x:260,left:false,right:false,random:randomStream(seed),next:0,message:"",until:0}
 spawn(s);return s
}
function spawn(s:Kitchen){
 const lane=Math.floor(s.random()*5)
 // Only one row crosses the basket at a time. Even the fastest row
 // takes longer to arrive than crossing the kitchen from edge to edge.
 const columns=[0,1,2,3,4].filter(n=>n!==lane)
 const take=()=>columns.splice(Math.floor(s.random()*columns.length),1)[0]
 const add=(n:number,kind:number)=>s.snacks.push({x:60+n*100,y:70,kind})
 add(lane,s.order);add(take(),(s.order+1+Math.floor(s.random()*2))%3)
 add(take(),s.random()<.17?3:4)
 if(s.time>30)add(take(),4)
 s.next=s.time+1.65-.007*s.time
}
export function kitchenInput(s:Kitchen,key:string,down:boolean,p?:Point){
 if(key==="ArrowLeft")s.left=down
 if(key==="ArrowRight")s.right=down
 if(key==="move"||key==="drag")s.target=down?p?.x:undefined
}
function catchSnack(s:Kitchen,kind:number){
 if(kind===4&&s.shield>0)return
 s.until=s.time+.65
 if(kind===s.order){
 const points=10+Math.min(10,s.combo*2)
 s.combo++;s.score+=points;s.message="+"+points;s.cue="good"
 s.order=(s.order+1+Math.floor(s.random()*2))%3
 }else if(kind===4){
 s.hearts--;s.shield=1;s.message="Junk! −1";s.cue="bad"
 }else if(kind===3){
 s.message=s.hearts===3?"Full hearts":"+1 heart";s.hearts=Math.min(3,s.hearts+1);s.cue="good"
 }else{s.combo=0;s.message="Combo lost";s.cue="bad"}
}
export function stepKitchen(s:Kitchen,dt:number){
 if(s.end)return
 s.time=Math.min(60,s.time+dt);s.shield=Math.max(0,s.shield-dt)
 const dir=s.target===undefined?Number(s.right)-Number(s.left):clamp((s.target-s.x)/(460*dt),-1,1)
 s.x=clamp(s.x+dir*460*dt,43,477)
 if(s.time>=s.next)spawn(s)
 for(const snack of s.snacks){
 const old=snack.y
 snack.y+=dt*(222+s.time*1.7)
 if(old<408&&snack.y>=408&&Math.abs(snack.x-s.x)<=49)catchSnack(s,snack.kind)
 }
 s.snacks=s.snacks.filter(item=>item.y<408)
 s.status="Catch "+foods[s.order]+"  ·  Combo ×"+s.combo+"  ·  "+Math.ceil(60-s.time)+"s"
 if(!s.hearts)s.end="Out of hearts. Avoid the crossed cans."
 else if(s.time>=60){s.won=true;s.end="Kitchen closed! You finished with "+s.hearts+" hearts."}
}
