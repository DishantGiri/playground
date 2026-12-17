"use client"
import {useState,useEffect} from "react"
import {Hand,HandFist,Scissors,Lock} from "lucide-react"
import {moves,type Move} from "@/lib/games/rps"
import type {MultiplayerRoom,RoomActionPayload} from "@/lib/multiplayerStore"
import {sound} from "@/lib/audio"

const icons=[HandFist,Hand,Scissors]
function Glove({move,side}:{move?:Move|null;side:number}){
 const Icon=move?icons[moves.indexOf(move)]:HandFist
 return <div className="relative mx-auto my-3 w-20 h-20 sm:w-28 sm:h-28 grid place-items-center rounded-[36%] shadow-xl motion-safe:transition-transform" style={{background:side?"#ff906d":"#9e9aff",color:"#131827",transform:"rotate("+(side?-1:1)*(move?12:28)+"deg)"}}>
 <Icon className="w-3/5 h-3/5" strokeWidth={2.5}/>
 <div className="absolute -bottom-1 flex gap-2 rounded-full bg-slate-950 px-3 py-2"><i className="w-2 h-3 bg-white rounded-full"/><i className="w-2 h-3 bg-white rounded-full"/></div>
 </div>
}
export function OnlineRps({room,playerNumber,offset,busy,onAction}:{room:MultiplayerRoom;playerNumber:1|2;offset:number;busy:boolean;onAction:(action:string,payload:RoomActionPayload)=>Promise<void>}){
 const s=room.rps!
 const [now,setNow]=useState(Date.now)
 const choosing=s.phase==="choose"
 const locked=s.locked[playerNumber-1]
 const last=s.history.at(-1)
 const remaining=Math.max(0,(s.until-now-offset)/1000)
 const disabled=!choosing||busy||locked||room.status!=="playing"||!remaining
 function choose(move:Move){
 if(disabled)return
 sound.playClick()
 void onAction("choose",{match:s.id,round:s.round,move})
 }
 useEffect(()=>{
 const timer=setInterval(()=>setNow(Date.now()),80)
 return ()=>clearInterval(timer)
 },[])
 useEffect(()=>{
 function handle(e:KeyboardEvent){
 if(e.repeat||e.ctrlKey||e.metaKey||(e.target as HTMLElement)?.closest("input,textarea,[contenteditable]"))return
 const move=moves[Number(e.key)-1]
 if(move)choose(move)
 }
 window.addEventListener("keydown",handle)
 return ()=>window.removeEventListener("keydown",handle)
 })
 return <section className="mx-auto w-full max-w-xl bg-[#151824] border border-[#30354a] rounded-3xl p-3 sm:p-5 text-center">
 <div className="flex justify-between text-xs font-bold text-slate-300"><span>ROUND {s.round}</span><span>FIRST TO FIVE</span><span className="font-mono text-lime-300">{remaining.toFixed(1)}s</span></div>
 <div className="h-1 bg-black/40 rounded-full my-3 overflow-hidden"><div className="h-full bg-lime-300" style={{width:Math.min(100,remaining/(choosing?8:1.7)*100)+"%"}}/></div>
 <div className="flex items-center justify-evenly bg-[radial-gradient(ellipse_at_center,#35314f,#11131e)] rounded-2xl py-3">
 {[0,1].map(i=><div key={i} className="w-1/2">
 <div className="text-sm font-bold truncate">{i===playerNumber-1?"You":room.players.find(p=>p.playerNumber===i+1)?.name}</div>
 <Glove side={i} move={choosing?null:last?.moves[i]}/>
 <div className="text-sm h-6 font-semibold">{choosing?s.locked[i]?<><Lock className="inline" size={13}/> Locked</>:"Choosing…":last?.moves[i]||"Time out"}</div>
 <div className="flex justify-center gap-1 mt-1">{[0,1,2,3,4].map(n=><i key={n} className={"h-2 w-4 rounded-full "+(n<s.points[i]?"bg-lime-300":"bg-white/15")}/>)}</div>
 </div>)}</div>
 <p className="text-sm font-bold my-3" aria-live="polite">{choosing?locked?"Locked in. Waiting for the reveal.":"Pick a move · Keys 1–3":!last?.winner?"Draw":last.winner===playerNumber?"You win the round!":"Opponent wins the round"}</p>
 <div className="grid grid-cols-3 gap-2">{moves.map((m,i)=>{
 const Icon=icons[i]
 return <button key={m} disabled={disabled} onClick={()=>choose(m)} className="rounded-xl bg-[#292c40] py-3 hover:bg-[#40445b] cursor-pointer text-sm font-semibold disabled:opacity-50"><Icon className="mx-auto mb-1" size={26}/>{i+1} · {m}</button>
 })}</div>
 {s.history.length>0&&<div className="mt-3 text-xs text-slate-300">{s.history.slice(-3).reverse().map((h,i)=><p key={i}>#{s.history.length-i} · {h.moves[0]||"Timeout"} vs {h.moves[1]||"Timeout"} · {h.winner===0?"Draw":h.winner===playerNumber?"Won":"Lost"}</p>)}</div>}
 </section>
}
