import test from "node:test"
import assert from "node:assert/strict"
import {advanceRps,chooseRps,createRps,decide,moves} from "../src/lib/games/rps"
import {createRoom,joinRoom,getRoom,handleRoomAction,clearRoomTimer} from "../src/lib/multiplayerStore"
test("all nine pairings and timeout rules",()=>{
 for(const [i,a] of moves.entries())for(const [j,b] of moves.entries())assert.equal(decide([a,b]),[[0,2,1],[1,0,2],[2,1,0]][i][j])
 assert.equal(decide(["Paper",null]),1);assert.equal(decide([null,"Rock"]),2)
 const s=createRps(0)
 for(let i=0;i<3;i++){
 assert.ok(!chooseRps(s,1,s.id,s.round,"Paper",s.until))
 advanceRps(s,s.until);advanceRps(s,s.until)
 }
 assert.equal(s.phase,"done")
})
test("locked moves remain secret even across reconnect, stale actions rejected",()=>{
 const {room,playerToken:a}=createRoom("rps-arena","A","0042")
 const b=joinRoom(room.code,"B").playerToken!
 const r=getRoom(room.code).room!.rps!
 const payload={match:r.id,round:1,move:"Scissors"}
 assert.ok(handleRoomAction(room.code,a,"choose",payload).success)
 assert.ok(!handleRoomAction(room.code,a,"choose",payload).success)
 for(const token of [a,b,undefined]){
 const snap=getRoom(room.code,token).room!
 assert.ok(snap.rps?.locked[0])
 for(const secret of [a,b,"Scissors"])assert.ok(!JSON.stringify(snap).includes(secret))
 }
 assert.ok(handleRoomAction(room.code,b,"choose",{...payload,move:"Rock"}).success)
 assert.equal(getRoom(room.code).room!.scores.p2,1)
 assert.ok(!handleRoomAction(room.code,a,"choose",payload).success)
 clearRoomTimer(room.code)
})
test("first to five, no replay into next match",()=>{
 const s=createRps(0)
 for(let i=1;i<=5;i++){
 chooseRps(s,1,s.id,i,"Rock",s.until-10)
 chooseRps(s,2,s.id,i,"Scissors",s.until-5)
 advanceRps(s,s.until)
 }
 assert.deepEqual(s.points,[5,0]);assert.equal(s.phase,"done")
 const next=createRps(0)
 assert.equal(chooseRps(next,1,s.id,1,"Rock",1),false)
})
