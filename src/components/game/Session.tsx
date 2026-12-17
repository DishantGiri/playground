"use client"
import {createContext,useContext,useEffect,useRef,useState} from "react"
import {GameClock} from "@/lib/game/clock"

export const Paused=createContext(false)
export function useGameClock(){
 const [clock]=useState(()=>new GameClock())
 const paused=useContext(Paused)
 useEffect(()=>{clock.freeze(paused)},[clock,paused])
 useEffect(()=>clock.clear,[clock])
 return clock
}
// Bridge games that already own a pause state. Never toggle a user-paused game open.
export function useRunPause(active:boolean,paused:boolean,toggle:()=>void){
 const requested=useContext(Paused)
 const owned=useRef(false)
 useEffect(()=>{
 if(requested&&active&&!owned.current){owned.current=true;toggle()}
 if(!requested&&owned.current){owned.current=false;if(paused)toggle()}
 },[active,paused,requested,toggle])
}
