"use client"
import {useRunPause} from "@/components/game/Session"
import {useState,useEffect,useRef} from "react"
import Link from "next/link"
import {Pause,Play,Volume2,VolumeX,Trophy} from "lucide-react"
import {sound} from "@/lib/audio"
import {createRunResultId, submitGameResultOnce} from "@/lib/submitGameResult"
import {getArcadeGameSpec} from "@/lib/gameRegistry"
import {type Point,type Run} from "@/lib/games/run"
import { GamePop, ScorePulse } from "@/components/game/GameMotion"
import { getCanvasDprCap, reportFrameDelta } from "@/lib/performanceMode"
import "./console.css"

export interface Arcade<S extends Run>{
 slug:string; guide:string; practice?:string; width:number; height:number;
 controls:{key:string;label:string;color?:string}[]
 create:(seed:number,practice:boolean)=>S
 step:(s:S,dt:number)=>void
 draw:(c:CanvasRenderingContext2D,s:S,reduced:boolean)=>void
 input:(s:S,key:string,down:boolean,p?:Point)=>void
}
type Phase="ready"|"playing"|"paused"|"over"
export function Console<S extends Run>({game}:{game:Arcade<S>}){
 const canvas=useRef<HTMLCanvasElement>(null)
 const [phase,setPhase]=useState<Phase>("ready")
 const [muted,setMuted]=useState(()=>sound.isMuted())
 const [hud,setHud]=useState({score:0,status:"",best:0,practice:false,end:"",won:false,xp:0})
 const [warning,setWarning]=useState("")
 const runIdRef=useRef("")
 const action=useRef<(next:Phase,practice?:boolean)=>void>(()=>{})
 useRunPause(phase==="playing",phase==="paused",()=>action.current(phase==="playing"?"paused":"playing"))
 const spec=getArcadeGameSpec(game.slug)!
 useEffect(()=>sound.subscribe(setMuted),[])
 useEffect(()=>{
 const el=canvas.current!, c=el.getContext("2d")!
 const {width,height}=game
 const reduced=matchMedia("(prefers-reduced-motion: reduce)")
 let s=game.create(7,false), mode:Phase="ready", raf=0, previous=0, bank=0,best=0
 const held=new Map<string,string>()
 const key=()=> "bored."+game.slug+(s.practice?".practice":".best")
 const readBest=()=>{try{const n=Number(localStorage.getItem(key()));best=Number.isSafeInteger(n)&&n>=0?n:0}catch{setWarning("Records unavailable on this device.")}}
 function report(xp=0){
 const {score,status,practice,end,won}=s
 setHud({score,status,practice,end,won,best,xp})
 }
 function paint(){
 const dprCap=getCanvasDprCap()
 const scale=Math.min(dprCap,Math.max(1,el.clientWidth*Math.min(dprCap,devicePixelRatio||1)/width))
 const w=Math.round(width*scale),h=Math.round(height*scale)
 if(el.width!==w||el.height!==h){el.width=w;el.height=h}
 c.save();c.setTransform(w/width,0,0,h/height,0,0);game.draw(c,s,reduced.matches);c.restore()
 }
 function release(id:string,p?:Point){
 const k=held.get(id);held.delete(id)
 if(k&&!Array.from(held.values()).includes(k))game.input(s,k,false,p)
 }
 function change(next:Phase,practice=false){
 cancelAnimationFrame(raf)
 for(const id of held.keys())release(id)
 if(next==="playing"){
 if(mode!=="paused"){s=game.create(crypto.getRandomValues(new Uint32Array(1))[0],practice);runIdRef.current=createRunResultId(game.slug);readBest()}
 sound.playClick()
 previous=performance.now();bank=0;raf=requestAnimationFrame(frame)
 }
 if(next==="over"){
 if(s.won)sound.playWin();else sound.playError()
 if(s.score>best){best=s.score;try{localStorage.setItem(key(),String(best))}catch{setWarning("Could not save your best.")}}
 if(!s.practice && runIdRef.current){
   void submitGameResultOnce({activitySlug:game.slug,resultId:runIdRef.current,score:Math.max(0,Math.round(s.score)),timeMs:Math.round(s.time*1000)}).then(res=>{
     if(res.success && res.pointsEarned>0) setHud(prev=>({...prev,xp:res.pointsEarned}))
   })
 }
 }
 mode=next;setPhase(next);report();paint()
 }
 function frame(now:number){
 if(document.hidden){change("paused");return}
 const rawMs=now-previous
 reportFrameDelta(rawMs)
 bank+=Math.min(.125,Math.max(0,rawMs/1000));previous=now
 const before=s.score,info=s.status
 while(bank>=1/120&&!s.end){game.step(s,1/120);bank-=1/120}
 if(s.end){change("over");return}
 if(s.cue==="good")sound.playSuccess()
 if(s.cue==="bad")sound.playError()
 if(s.cue==="jump")sound.playFlip()
 s.cue=undefined
 if(s.score!==before||s.status!==info)report()
 paint();raf=requestAnimationFrame(frame)
 }
 action.current=change
 function press(id:string,k:string,p?:Point){
 if(mode!=="playing"||held.has(id))return
 const existing=Array.from(held.values()).includes(k)
 held.set(id,k)
 if(!existing)game.input(s,k,true,p)
 }
 function resolveAliasCode(code: string, controls: { key: string }[]): string {
  if (controls.some((x) => x.key === code)) return code;
  const arrowAlias: Record<string, string> = {
    KeyW: "ArrowUp",
    KeyS: "ArrowDown",
    KeyA: "ArrowLeft",
    KeyD: "ArrowRight",
  };
  const mapped = arrowAlias[code];
  if (mapped && controls.some((x) => x.key === mapped)) return mapped;
  return code;
}

 function keyboard(e:KeyboardEvent){
 const mapped = resolveAliasCode(e.code, game.controls);
 if(e.type==="keyup"){release(e.code);return}
 if(e.code==="Escape"&&mode==="playing"){change("paused");return}
 if(mode!=="playing"||!game.controls.some(x=>x.key===mapped))return
 e.preventDefault();if(!e.repeat)press(e.code,mapped)
 }
 function point(e:PointerEvent){const r=el.getBoundingClientRect();return {x:(e.clientX-r.left)*width/r.width,y:(e.clientY-r.top)*height/r.height}}
 function pointer(e:PointerEvent){
 const target=e.currentTarget as HTMLElement,id=String(e.pointerId)
 if(e.type==="pointerdown"){
 if(mode!=="playing"||e.button!==0)return
 target.setPointerCapture(e.pointerId);press(id,target.dataset.control||"drag",point(e))
 }else if(e.type==="pointermove"){if(held.get(id)==="drag")game.input(s,"move",true,point(e))}
 else release(id,e.type==="pointerup"?point(e):undefined)
 }
 const blur=()=>{if(mode==="playing")change("paused")}
 const visibility=()=>{if(document.hidden)blur()}
 const targets=[el,...el.parentElement!.parentElement!.querySelectorAll<HTMLElement>("[data-control]")]
 const events=["pointerdown","pointerup","pointermove","pointercancel","lostpointercapture"] as const
 targets.forEach(t=>events.forEach(e=>t.addEventListener(e,pointer)))
 const observer=new ResizeObserver(paint);observer.observe(el)
 window.addEventListener("keydown",keyboard);window.addEventListener("keyup",keyboard)
 window.addEventListener("blur",blur);document.addEventListener("visibilitychange",visibility)
 readBest();report();paint()
 return ()=>{cancelAnimationFrame(raf);observer.disconnect()
 targets.forEach(t=>events.forEach(e=>t.removeEventListener(e,pointer)))
 window.removeEventListener("keydown",keyboard);window.removeEventListener("keyup",keyboard)
 window.removeEventListener("blur",blur);document.removeEventListener("visibilitychange",visibility)}
 },[game])
 const playing=phase==="playing",paused=phase==="paused",over=phase==="over"
 return <section className="arcade-console" data-game={game.slug} data-phase={phase} style={{maxWidth:"min(1100px, max(290px, calc((var(--play-height) - 162px) * "+game.width/game.height+")))"}}>
 <header><strong><ScorePulse value={hud.score}>{hud.score}</ScorePulse> <small>PTS</small></strong><span><Trophy size={15}/> {hud.best}</span>
 <div>{hud.practice?"Practice":"Solo"}</div>
 <button aria-label={muted?"Unmute sound":"Mute sound"} onClick={()=>sound.toggleMute()}>{muted?<VolumeX/>:<Volume2/>}</button>
 {(playing||paused)&&<button aria-label={paused?"Resume game":"Pause game"} onClick={()=>action.current(paused?"playing":"paused")}>{paused?<Play/>:<Pause/>}</button>}</header>
 <div className="arcade-scene">
 <canvas aria-label={spec.title} ref={canvas} style={{aspectRatio:game.width+"/"+game.height}}/>
 {!playing&&<article key={phase} className="animate-game-pop">
 <GamePop>
 <h2>{paused?"Paused":over?hud.won?"You won!":hud.score+" points":spec.title}</h2>
 <p>{paused?"Your run is on hold.":over?`${hud.end}${hud.xp>0?` (+${hud.xp} XP)`:""}`:game.guide}</p>
 <div><button onClick={()=>action.current("playing",hud.practice)}>{paused?"Resume":over?"Play Again":"Start"}</button>
 {!paused&&game.practice&&<button onClick={()=>action.current("playing",!hud.practice)}>{hud.practice?"Standard":game.practice}</button>}
 {over&&<Link href="/explore">Back to Games</Link>}</div>
 </GamePop>
 </article>}
 </div>
 <footer>{playing?hud.status:warning||spec.controls}</footer>
 <nav>{game.controls.map(({key,label,color})=><button onClick={e=>{if(e.detail===0){const el=e.currentTarget;el.dispatchEvent(new KeyboardEvent("keydown",{code:key,bubbles:true}));el.dispatchEvent(new KeyboardEvent("keyup",{code:key,bubbles:true}))}}} disabled={!playing} key={key} data-control={key} style={{color}}>{label}</button>)}</nav>
 </section>
}
