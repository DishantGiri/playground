"use client"
import {useRef,type ReactNode} from "react"
import {MessageSquare,ChartNoAxesColumn,X} from "lucide-react"
export function BoardPanel({children,chat=false}:{children:ReactNode;chat?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 const name=chat?"Chat":"Stats"
 return <div className={chat?"board-chat":"board-inspector"}>
 <button className="panel-toggle" onClick={()=>ref.current?.showModal()}>{chat?<MessageSquare size={16}/>:<ChartNoAxesColumn size={16}/>} {name}</button>
 <dialog className="game-menu" ref={ref} onClick={e=>{if(e.target===e.currentTarget)ref.current?.close()}}>
 <section><header className="menu-title"><strong>{name}</strong><button className="game-icon" aria-label="Close" onClick={()=>ref.current?.close()}><X/></button></header>
 {children}</section>
 </dialog>
 </div>
}
