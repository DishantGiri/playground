"use client"
import {useEffect,useState} from "react"
import {Bomb,Check,Volume2,VolumeX} from "lucide-react"
import type {MultiplayerRoom,RoomActionPayload} from "@/lib/multiplayerStore"
import { GamePop, ScorePulse } from "@/components/game/GameMotion"
import { PlayerScoreboard, buildScoreboardEntries } from "@/components/multiplayer/PlayerScoreboard"
import { WinnerPodium } from "@/components/multiplayer/WinnerPodium"
import {sound} from "@/lib/audio"
interface Props {
 room:MultiplayerRoom; seat:number; offset:number; busy:boolean; error:string
 onAction:(action:string,payload?:RoomActionPayload)=>Promise<void>; onLeave:()=>void
}
const colors=["#85d6ff","#fda6c9","#e9c07a","#9feca3"]
export function OnlineTrivia({room,seat,offset,busy,onAction,onLeave,error}:Props){
 const s=room.trivia!
 const [time,setTime]=useState(Date.now)
 const [muted,setMuted]=useState(()=>sound.isMuted())
 useEffect(()=>sound.subscribe(setMuted),[])
 const bomb=s.game==="bomb-pass"
 const now=time+offset
 const done=s.phase==="done"
 const locked=s.locked.includes(seat)
 const name=(n:number)=>room.players.find(p=>p.playerNumber===n)?.name||"Departed"
 const left=Math.max(0,(s.until-now)/1000)
 const canPlay=!busy&&!locked&&left>0&&s.phase==="answer"&&(!bomb||(s.holder===seat&&now>=s.freeze))
 const rank=[...s.players].sort((a,b)=>Number(s.alive.includes(b))-Number(s.alive.includes(a))||s.scores[b]-s.scores[a]||s.correct[b]-s.correct[a])
 function answer(i:number){
 if(!canPlay||!s.options[i])return
 sound.playClick()
 void onAction("answer",{match:s.id,round:s.round,move:s.options[i].id})
 }
 useEffect(()=>{
 if(done)return
 const id=setInterval(()=>setTime(Date.now()),80)
 return ()=>clearInterval(id)
 },[done])
 useEffect(()=>{
 function key(e:KeyboardEvent){
 if(e.repeat||e.ctrlKey||e.metaKey||!/^([1-4])$/.test(e.key)||(e.target as HTMLElement).closest("input,textarea"))return
 answer(Number(e.key)-1)
 }
 window.addEventListener("keydown",key)
 return ()=>window.removeEventListener("keydown",key)
 })
 return <div className="w-full max-w-none mx-auto px-2 sm:px-4 py-2">
 <header className="flex items-center gap-2 text-sm font-bold">
 <strong className="mr-auto">{bomb?"Bomb Pass":"Quiz Battle"} · {room.code}</strong>
 <button className="h-11 w-11 grid place-items-center" aria-label={muted?"Unmute":"Mute"} onClick={()=>sound.toggleMute()}>{muted?<VolumeX/>:<Volume2/>}</button>
 <button className="rounded-xl bg-white/10 h-11 px-4" onClick={onLeave}>Leave</button>
 </header>
 <section className="mt-2 border border-white/10 rounded-3xl overflow-hidden bg-[#181b26]">
 {done ? (
   <div className="p-4 sm:p-6">
     <WinnerPodium
       title={`${s.winners.map(name).join(" & ")} ${s.winners.length === 1 ? "wins!" : "tie!"}`}
       subtitle={bomb ? "Bomb Pass Final Standings" : "Quiz Battle Final Standings"}
       scoreUnit={bomb ? "passes" : "pts"}
       standings={rank.map((n) => {
         const p = room.players.find((pl) => pl.playerNumber === n);
         return {
           playerNumber: n,
           name: p?.name || name(n),
           avatarId: p?.avatar,
           score: s.scores[n] ?? 0,
           isYou: seat === n,
           isHost: p?.role === "host",
         };
       })}
       isSubmitting={busy}
       onPlayAgain={() => void onAction("rematch")}
       onReturnToLobby={() => void onAction("return_to_lobby")}
       onLeaveRoom={onLeave}
     />
   </div>
 ) : (
 <>
 <div className="flex items-center justify-between px-4 py-3 text-sm font-bold">
 <span>{bomb?s.alive.length+" left":"Round "+s.round+" / 10"}</span>
 <span className="text-lime-300"><ScorePulse value={s.scores[seat]}>{s.scores[seat]}</ScorePulse> {bomb?"passes":"pts"}</span>
 <span className={"font-mono text-lg transition-colors "+(left<4?"text-red-300 animate-pulse":"")}>{left.toFixed(1)}s</span>
 </div>
 <div className="bg-black/40 h-1"><div className="h-full bg-amber-400 transition-[width] duration-100" style={{width:Math.min(100,left/(bomb?28:s.phase==="reveal"?3.6:15)*100)+"%"}}/></div>
 <GamePop key={s.round} className="bg-[radial-gradient(ellipse_at_top,#373461,#141521)] text-center p-4 sm:p-6">
 {bomb&&<div className="flex items-center justify-center gap-3 font-bold text-amber-300">
 <Bomb size={42} className={"fill-[#393245] "+(left<6||s.holder===seat?"animate-bomb-pulse":"")}/>
 {s.holder===seat?"Your orb!":name(s.holder)+" has the orb"}</div>}
 <h2 className="mx-auto max-w-xl font-bold text-xl sm:text-3xl my-3">{s.question}</h2>
 <div role="status" className="text-sm min-h-6 text-slate-300">{bomb?(!s.alive.includes(seat)?"Out · Spectating":s.freeze>now?"Locked for one second":s.notice||"Answer correctly to pass clockwise"):s.explanation||(locked?"Answer locked":"Choose an answer · Keys 1–4")}</div>
 </GamePop>
 <div className="grid grid-cols-2 p-3 gap-2 sm:gap-3">{s.options.map((o,i)=>{
 const correct=s.solution===o.id
 return <button disabled={!canPlay} onClick={()=>answer(i)} key={o.id} style={{color:colors[i],backgroundColor:colors[i]+"16",borderColor:correct?"#bafa52":colors[i]+"50"}} className={"min-h-20 border-2 rounded-2xl flex items-center gap-2 p-2 sm:p-4 font-bold text-left text-sm sm:text-lg transition-all enabled:hover:brightness-125 enabled:active:scale-[0.98] enabled:cursor-pointer "+(correct?"animate-game-pop ":"")+(s.solution&&!correct?"opacity-50":"")}>
 <span className="grid place-items-center bg-black/30 rounded-lg size-7 shrink-0 text-xs">{correct?<Check size={18}/>:i+1}</span>{o.text}
 </button>
 })}</div>
 </>)}
 {error&&<p role="alert" className="text-rose-300 p-2">{error}</p>}
 <div className="p-3 border-t border-white/10 max-h-72 overflow-auto">
   <PlayerScoreboard
     variant="grid"
     scoreUnit={bomb ? "passes" : "pts"}
     myPlayerNumber={seat}
     entries={buildScoreboardEntries(room.players, s.scores, {
       currentTurnPlayerNumber: bomb ? s.holder : null,
       guessedPlayerNumbers: s.locked,
       eliminatedPlayerNumbers: s.players.filter((n) => !s.alive.includes(n)),
     }).map((entry) => ({
       ...entry,
       statusText: bomb && s.holder === entry.playerNumber ? "Holding orb" : undefined,
     }))}
   />
 </div>
 </section></div>
}
