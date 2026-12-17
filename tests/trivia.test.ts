import test from "node:test"
import assert from "node:assert/strict"
import {createTrivia,answerTrivia,tickTrivia,leaveTrivia,type Trivia} from "../src/lib/games/trivia"
import {triviaBank} from "../src/lib/games/triviaBank"
import {createRoom,joinRoom,handleRoomAction,clearRoomTimer} from "../src/lib/multiplayerStore"
function pick(s:Trivia,n:number,right:boolean,ms:number){
 const key=triviaBank.find(q=>q[0]===s.question)![1]
 return answerTrivia(s,n,s.id,s.round,s.options.find(o=>(o.text===key)===right)!.id,ms)
}
test("quiz locks answers privately until reveal, counts whole seconds and shares ties",()=>{
 const s=createTrivia("quiz-battle",[1,2,3],0,53)
 const seen=new Set()
 for(let i=1;i<=10;i++){
 seen.add(s.question)
 const t=s.until-1999
 assert.ok(pick(s,1,true,t))
 assert.equal(s.solution,undefined)
 assert.equal(s.scores[1],520*(i-1))
 assert.ok(!pick(s,1,true,t))
 assert.ok(!pick(s,2,true,s.until))
 assert.ok(pick(s,2,true,t))
 if(i===1)leaveTrivia(s,3,t)
 assert.equal(s.phase,"reveal")
 assert.ok(s.solution&&s.explanation)
 tickTrivia(s,s.until)
 }
 assert.equal(seen.size,10);assert.deepEqual(s.winners,[1,2])
 assert.equal(s.scores[1],5200)
})
test("bomb keeps its fuse, rotates clockwise, blocks stale and early input, eliminates at deadline",()=>{
 const s=createTrivia("bomb-pass",[1,2,3],0,13)
 const end=s.until
 const first=s.holder
 assert.ok(!pick(s,first%3+1,true,2))
 assert.ok(pick(s,first,false,20))
 assert.ok(!pick(s,first,true,1019))
 assert.ok(pick(s,first,true,end-1))
 assert.equal(s.holder,first%3+1)
 assert.equal(end,s.until)
 const out=s.holder
 assert.ok(!pick(s,out,true,end));tickTrivia(s,end)
 assert.ok(!s.alive.includes(out));assert.ok(!pick(s,out,true,end+1))
 tickTrivia(s,s.until);assert.equal(s.winners.length,1)
})
test("forty distinct questions and options before reshuffle",()=>{
 const s=createTrivia("bomb-pass",[1,2],0,24)
 const seen=new Set()
 for(let i=0;i<40;i++){seen.add(s.question);assert.equal(new Set(s.options.map(o=>o.text)).size,4);assert.ok(pick(s,s.holder,true,i*50))}
 assert.equal(seen.size,40)
})
test("twenty seat lobby, atomic capacity and private room state",()=>{
 const {room,playerToken}=createRoom("quiz-battle","Host",undefined,{lobbyMode:true,isPublic:false})
 for(let i=2;i<=20;i++){
 const guest=joinRoom(room.code,"Guest"+i)
 assert.equal(guest.playerNumber,i)
 assert.ok(handleRoomAction(room.code,guest.playerToken!,"toggle_ready").success)
 }
 assert.equal(joinRoom(room.code,"Extra").success,false)
 const result=handleRoomAction(room.code,playerToken,"start_game")
 assert.equal(result.room?.trivia?.players.length,20)
 assert.ok(!JSON.stringify(result.room).includes("explanation"))
 clearRoomTimer(room.code)
})
