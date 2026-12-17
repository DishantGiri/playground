// A local timeline. Browser timers are disarmed with their remaining time intact.
// Match deadlines always use the server clock instead.
interface Task { callback:()=>void; due:number; period:number; timer?:ReturnType<typeof setTimeout> }
export class GameClock{
 private tasks=new Set<Task>()
 private pausedAt:number|null=null
 private offset=0
 now=()=> (this.pausedAt??performance.now())-this.offset
 private arm=(task:Task)=>{
 if(this.pausedAt!==null)return
 task.timer=setTimeout(()=>{
 if(!this.tasks.has(task)||this.pausedAt!==null)return
 if(task.period){task.due=Math.max(this.now(),task.due+task.period);this.arm(task)}
 else this.tasks.delete(task)
 task.callback()
 },Math.max(0,task.due-this.now()))
 }
 private schedule=(callback:()=>void,ms:number,period:number)=>{
 const task={callback,due:this.now()+ms,period}
 this.tasks.add(task);this.arm(task);return task
 }
 delay=(callback:()=>void,ms:number)=>this.schedule(callback,ms,0)
 repeat=(callback:()=>void,ms:number)=>this.schedule(callback,ms,ms)
 cancel=(task?:Task|null)=>{if(task){this.tasks.delete(task);clearTimeout(task.timer)}}
 freeze=(paused:boolean)=>{
 if(paused&&this.pausedAt===null){
 this.pausedAt=performance.now()
 this.tasks.forEach(task=>clearTimeout(task.timer))
 }else if(!paused&&this.pausedAt!==null){
 this.offset+=performance.now()-this.pausedAt;this.pausedAt=null
 this.tasks.forEach(this.arm)
 }
 }
 clear=()=>this.tasks.forEach(this.cancel)
}
export type GameTask=ReturnType<GameClock["delay"]>
