import test from "node:test"
import assert from "node:assert/strict"
import {runner,stepRunner,runnerInput} from "../src/lib/games/shadowRunner"
test("a full jump clears every generated gap and crate at both speeds",()=>{
 for(let i=0;i<30;i++){
 const s=runner(i,i%2===0)
 runnerInput(s,"ArrowUp",true)
 for(let j=0;j<7200&&!s.end;j++){
 const r=s.roofs.find(r=>r.x+r.w>98)!
 if(r.kind==="beam")runnerInput(s,"ArrowDown",r.x<145)
 else{
 runnerInput(s,"ArrowDown",false)
 if(s.grounded&&r.x>110&&r.x<110+s.speed*.2)runnerInput(s,"ArrowUp",true)
 }
 stepRunner(s,1/120)
 }
 assert.equal(s.end,"",String(i)+" "+s.time+" "+s.end)
 }
})
test("coyote jump, buffered landing, slide lock and clean restart",()=>{
 const s=runner(8)
 s.roofs[0].x=103;stepRunner(s,.01);runnerInput(s,"ArrowUp",true);stepRunner(s,.01)
 assert.ok(s.vy>0)
 s.y=3;s.vy=-340;s.roofs[0].x=220;runnerInput(s,"ArrowUp",true)
 stepRunner(s,.01);stepRunner(s,.01);assert.ok(s.vy>0)
 const r=runner(7)
 r.roofs[0]={x:80,w:155,kind:"beam",lantern:true}
 runnerInput(r,"ArrowDown",true);stepRunner(r,.01);runnerInput(r,"ArrowDown",false);stepRunner(r,.01)
 assert.ok(r.sliding&&!r.end);assert.equal(runner(7).y,0)
})
