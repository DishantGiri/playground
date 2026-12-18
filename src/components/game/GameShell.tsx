"use client"
import {useCallback,useEffect,useRef,useState,type CSSProperties,type ReactNode} from "react"
import {useRouter} from "next/navigation"
import {Orbitron,Outfit,Space_Grotesk} from "next/font/google"
import {ArrowLeft,Check,CircleHelp,Expand,Maximize,Minimize,PanelsTopLeft,Pause,Play,RotateCcw,Settings2,Shrink,Volume2,VolumeX,X} from "lucide-react"
import {sound} from "@/lib/audio"
import {usePerformanceMode, type PerformanceModePreference} from "@/lib/performanceMode"
import {getActivityIcon} from "@/lib/icons"
import {getArcadeGameSpec} from "@/lib/gameRegistry"
import {palette,themes,games} from "@/lib/game/themes"
import {Paused} from "./Session"
import "./game.css"

const titleFont=Outfit({subsets:["latin"],variable:"--game-title"})
const headingFont=Space_Grotesk({subsets:["latin"],variable:"--game-heading"})
const digitalFont=Orbitron({subsets:["latin"],variable:"--game-digital"})

type Panel="settings"|"help"|"pause"|null
type Props={slug:string;title:string;objective?:string;children:ReactNode;guide?:ReactNode;onExit?:()=>void;online?:boolean;quiz?:boolean;status?:ReactNode}
const reading=["shower-thoughts","dad-jokes","would-you-rather","pixel-art","personality-archetype"]
const words=["hangman","daily-word-guess","typing-test"]
const timed=["science-quiz","general-knowledge-quiz","true-or-false","flag-country-quiz","guess-the-country","sudoku"]
function load(key:string){
 try{return localStorage.getItem("bored.game."+key)}catch{return null}
}
function save(key:string,value:string){
 try{localStorage.setItem("bored.game."+key,value)}catch{}
}
function IconButton({name,onClick,children,active=false,className=""}:{name:string;onClick:()=>void;children:ReactNode;active?:boolean;className?:string}){
 return <button type="button" className={["game-icon",className].filter(Boolean).join(" ")} data-active={active} aria-label={name} title={name} onClick={onClick}>{children}</button>
}
export function GameShell({slug,title,objective,children,guide,onExit,online=false,quiz=false,status}:Props){
 const router=useRouter()
 const shell=useRef<HTMLDivElement>(null)
 const dialog=useRef<HTMLDialogElement>(null)
 const [theater,setTheater]=useState(true)
 const [fullscreen,setFullscreen]=useState(false)
 const [message,setMessage]=useState("")
 const [muted,setMuted]=useState(false)
 const [volume,setVolume]=useState(100)
 const [theme,setTheme]=useState("Original")
 const [reduce,setReduce]=useState(false)
 const [large,setLarge]=useState(false)
 const [panel,setPanel]=useState<Panel>(null)
 const [fromPause,setFromPause]=useState(false)
 const [run,setRun]=useState(0)
 const [sfxEnabled,setSfxEnabled]=useState(true)
 const [musicEnabled,setMusicEnabled]=useState(true)
 const {mode:perfMode,tier:perfTier,setMode:setPerfMode}=usePerformanceMode()
 const [started,setStarted]=useState(online||(!quiz&&!timed.includes(slug)))
 const [touch,setTouch]=useState(false)
 const canPause=started&&!online&&!reading.includes(slug)
 const pause=canPause&&panel!==null
 const spec=getArcadeGameSpec(slug)
 const colors=palette(slug,theme)
 const hints=touch?spec?.controls.split(/ or |, | \+ /i).filter(x=>/tap|swipe|touch|drag|pad|button/i.test(x)).join(" · "):spec?.controls
 const exit=()=>{
 sound.stopAll()
 if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{})
 if(onExit)onExit()
 else router.push(new URLSearchParams(location.search).get("from")==="daily"?"/daily":online?"/multiplayer":"/explore")
 }
 const toggleFull=useCallback(async()=>{
 try{
 if(document.fullscreenElement)await document.exitFullscreen()
 else await document.documentElement.requestFullscreen()
 }catch{
 setTheater(true)
 setMessage("Fullscreen unavailable. Theater mode is on.")
 }
 },[])
 const close=()=>{
 if(fromPause&&panel!=="pause")setPanel("pause")
 else {setPanel(null);setFromPause(false)}
 }
 useEffect(()=>{
  let cancelled=false
  queueMicrotask(()=>{
   if(cancelled)return
   setMuted(sound.isMuted());setVolume(sound.getVolume())
   setSfxEnabled(sound.isSfxEnabled());setMusicEnabled(sound.isMusicEnabled())
   setTheme(load("theme."+slug)||"Original")
   setReduce(load("motion")==="reduce"||matchMedia("(prefers-reduced-motion: reduce)").matches)
   setLarge(load("large")==="yes")
   setTouch(matchMedia("(pointer: coarse)").matches)
   setFullscreen(!!document.fullscreenElement)
  })
  const screen=()=>setFullscreen(!!document.fullscreenElement)
  document.addEventListener("fullscreenchange",screen)
  const unsub=sound.subscribe(setMuted)
  return ()=>{cancelled=true;unsub();document.removeEventListener("fullscreenchange",screen)}
 },[slug])
 useEffect(()=>()=>{sound.stopAll();if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{})},[])
 useEffect(()=>{
 if(!message)return
 const timer=setTimeout(()=>setMessage(""),3600)
 return ()=>clearTimeout(timer)
 },[message])
 useEffect(()=>{
 if(panel)dialog.current?.showModal()
 else dialog.current?.close()
 },[panel])
 useEffect(()=>{
 function key(e:KeyboardEvent){
 const target=e.target as HTMLElement
 if(panel){
 if(e.key==="Escape"&&!document.fullscreenElement){e.preventDefault();close()}
 e.stopPropagation()
 return
 }
 if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing||target.closest?.("input,textarea,select,[contenteditable=true],[role=textbox]"))return
 if(!online&&words.includes(slug))return
 const k=e.key.toLowerCase()
 if(!["f","m","p"].includes(k))return
 if(k==="p"&&!canPause)return
 e.preventDefault();e.stopPropagation()
 if(e.repeat)return
 if(k==="f")void toggleFull()
 if(k==="m")sound.toggleMute()
 if(k==="p")setPanel("pause")
 }
 window.addEventListener("keydown",key,true)
 return ()=>window.removeEventListener("keydown",key,true)
 })
 useEffect(()=>{
 const root=shell.current!
 let timeout:ReturnType<typeof setTimeout>
 function reveal(){
 root.removeAttribute("data-idle")
 clearTimeout(timeout)
 if(fullscreen&&!panel)timeout=setTimeout(()=>root.setAttribute("data-idle",""),3500)
 }
 reveal()
 window.addEventListener("pointermove",reveal)
 window.addEventListener("pointerdown",reveal)
 window.addEventListener("keydown",reveal)
 return ()=>{clearTimeout(timeout);window.removeEventListener("pointermove",reveal);window.removeEventListener("pointerdown",reveal);window.removeEventListener("keydown",reveal)}
 },[fullscreen,panel])
 const display=fullscreen?"fullscreen":theater?"theater":"standard"
 const help=<button onClick={()=>setPanel("help")}><CircleHelp/>How to play</button>
 return <div ref={shell} className={["game-shell",titleFont.variable,headingFont.variable,digitalFont.variable].join(" ")} data-slug={slug} data-display={display} data-touch={touch} data-theme={theme} data-reduce={reduce} data-large={large} data-online={online} data-quiz={quiz||slug.includes("quiz")||slug==="true-or-false"} style={colors as CSSProperties} onPointerDownCapture={e=>setTouch(e.pointerType==="touch")}>
 <header className="game-header">
 <IconButton name={online?"Leave room":"Exit game"} onClick={exit}><ArrowLeft/></IconButton>
 <div className="game-name">{getActivityIcon(slug,"size-5")}{guide?<span className="game-title-label">{title}</span>:<h1>{title}</h1>}</div>
 {pause&&<span className="game-paused-pill" role="status">Paused</span>}
 {status&&<div className="game-status">{status}</div>}
 <nav aria-label="Game controls">
 {objective&&<IconButton name="How to play" onClick={()=>setPanel("help")}><CircleHelp/></IconButton>}
 <IconButton name={muted?"Unmute sound":"Mute sound"} onClick={()=>sound.toggleMute()}>{muted?<VolumeX/>:<Volume2/>}</IconButton>
 {canPause&&<IconButton name="Pause game" onClick={()=>setPanel("pause")}><Pause/></IconButton>}
 <IconButton name="Game settings" onClick={()=>setPanel("settings")}><Settings2/></IconButton>
 {!fullscreen&&<IconButton name={theater?"Standard mode":"Theater mode"} onClick={()=>setTheater(!theater)}>{theater?<Shrink/>:<Expand/>}</IconButton>}
 <IconButton name={fullscreen?"Exit fullscreen":"Fullscreen"} active={fullscreen} className="game-fullscreen-btn" onClick={toggleFull}>{fullscreen?<Minimize/>:<Maximize/>}<span className="hidden sm:inline">{fullscreen?"Exit":"Fullscreen"}</span></IconButton>
 </nav></header>
 <div className="game-stage game-arena-surface" inert={!!panel}>
 <div id="game-top" className={guide?"game-play-viewport":"contents"}>
 {started?<Paused.Provider value={pause}><div className="game-content" key={run}>{children}</div></Paused.Provider>:
 <article className="game-intro">
 <div className="intro-art">{getActivityIcon(slug,"size-24")}</div>
 <h2>{title}</h2><p>{objective}</p>
 <button className="game-primary" onClick={()=>{sound.playClick();setStarted(true)}}><Play fill="currentColor"/>Start Game</button>
 {help}
 </article>}
 </div>
 {guide}
 </div>
 {message&&<div role="status" className="game-toast">{message}</div>}
 <dialog ref={dialog} className="game-menu" aria-labelledby="game-menu-title" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
 <div>
 <div className="menu-title"><h2 id="game-menu-title">{panel==="pause"?"Game paused":panel==="help"?"How to play":"Game settings"}</h2><IconButton name="Close menu" onClick={close}><X/></IconButton></div>
 {online&&<p>Live match · Play continues while this menu is open.</p>}
 {panel==="pause"&&<>
 <button className="game-primary" onClick={close}><Play/>Resume</button>
 <button onClick={()=>{setRun(r=>r+1);close()}}><RotateCcw/>Restart game</button>
 {objective&&<button onClick={()=>{setFromPause(true);setPanel("help")}}><CircleHelp/>How to play</button>}
 <button onClick={()=>{setFromPause(true);setPanel("settings")}}><Settings2/>Settings</button>
 <button onClick={exit}><ArrowLeft/>Exit game</button></>}
 {panel==="help"&&<><h3>{title}</h3><p>{objective}</p>{hints&&<p>{hints}</p>}
 {!touch&&!words.includes(slug)&&<small>F · Fullscreen　 M · Sound {canPause&&"　 P · Pause"}</small>}
 <button className="game-primary" onClick={close}>Got it</button></>}
 {panel==="settings"&&<>
 <div className="volume"><IconButton name={muted?"Enable audio":"Mute all"} onClick={()=>sound.toggleMute()}>{muted?<VolumeX/>:<Volume2/>}</IconButton>
 <input aria-label="Master volume" type="range" value={volume} onChange={e=>{const v=Number(e.target.value);setVolume(v);sound.setVolume(v);if(v>0&&muted)sound.setMuted(false)}}/><span>{volume}%</span></div>
 {!fullscreen&&<button onClick={()=>setTheater(!theater)}><PanelsTopLeft/>{theater?"Switch to standard":"Switch to theater"}</button>}
 <button onClick={toggleFull}>{fullscreen?<Minimize/>:<Maximize/>}{fullscreen?"Exit fullscreen":"Fullscreen"}</button>
 <label>Reduce motion<input type="checkbox" checked={reduce} onChange={()=>{save("motion",reduce?"full":"reduce");setReduce(!reduce)}}/></label>
 <label>Larger text<input type="checkbox" checked={large} onChange={()=>{save("large",large?"no":"yes");setLarge(!large)}}/></label>
 <label>Sound effects (SFX)<input type="checkbox" checked={sfxEnabled} onChange={()=>{const next=!sfxEnabled;setSfxEnabled(next);sound.setSfxEnabled(next);if(next)sound.playClick()}}/></label>
 <label>Background music<input type="checkbox" checked={musicEnabled} onChange={()=>{const next=!musicEnabled;setMusicEnabled(next);sound.setMusicEnabled(next);sound.playClick()}}/></label>
 <h3>Graphics quality {perfMode==="auto"?`(${perfTier})`:""}</h3>
 <div className="theme-list">{([["auto","Auto"],["performance","Performance"],["balanced","Balanced"],["high","High Quality"]] as Array<[PerformanceModePreference,string]>).map(([val,label])=>
 <button key={val} type="button" aria-pressed={perfMode===val} onClick={()=>{sound.playClick();setPerfMode(val)}}>
 {label}{perfMode===val&&<Check/>}</button>)}</div>
 <h3>Theme for this game</h3>
 <div className="theme-list">{Object.entries({Original:games[slug]||games["quiz-battle"],...themes}).map(([name,swatch])=>
 <button key={name} aria-pressed={theme===name} onClick={()=>{setTheme(name);save("theme."+slug,name)}}>
 <i style={{background:"linear-gradient(120deg,"+swatch.join(",")+")"}}/>{name}{theme===name&&<Check/>}</button>)}</div>
 {objective&&<button onClick={()=>setPanel("help")}><CircleHelp/>How to play</button>}
 </>}
 </div>
 </dialog>
 </div>
}
