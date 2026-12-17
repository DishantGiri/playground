import test from "node:test"
import assert from "node:assert/strict"
import {dual,dualInput,stepDual} from "../src/lib/games/dualTracks"
test("separate inputs, cancellation, lane boundaries and simultaneous collision",()=>{
 const s=dual(1)
 for(const key of ["KeyA","ArrowRight","KeyA"])dualInput(s,key,true)
 dualInput(s,"KeyA",false)
 assert.deepEqual(s.lanes,[0,2])
 s.waves=[{at:.01,safe:[1,1]}]
 stepDual(s,.01);assert.ok(s.end);stepDual(s,5);assert.equal(s.time,.01)
})
test("two-sided movement windows and pair scores are reachable",()=>{
 for(let seed=0;seed<100;seed++){
 const s=dual(seed,seed%2===1)
 let pairs=0
 while(s.time<60&&!s.end){
 const w=s.waves[0]
 if(w&&w.at-s.elapsed<.95)w.safe.forEach((target,i)=>{
 if(target>=0&&target!==s.lanes[i])dualInput(s,[["KeyA","KeyD"],["ArrowLeft","ArrowRight"]][i][+(target>s.lanes[i])],true)
 })
 stepDual(s,.25)
 if(w&&s.waves[0]!==w&&!w.safe.includes(-1))pairs++
 }
 assert.ok(s.won);assert.equal(s.score,60+5*pairs)
 }
})
