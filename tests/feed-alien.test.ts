import test from "node:test"
import assert from "node:assert/strict"
import {kitchen,kitchenInput,stepKitchen} from "../src/lib/games/feedAlien"
test("crossings count once, stars cap, junk has grace and last hit wins timeout tie",()=>{
 const s=kitchen(7)
 function hit(...kinds:number[]){
 s.snacks=kinds.map(kind=>({x:s.x,y:407,kind}));stepKitchen(s,.01)
 }
 hit(3);assert.equal(s.hearts,3)
 hit(0);assert.notEqual(s.order,0);stepKitchen(s,.01);assert.equal(s.score,10)
 hit(0);assert.equal(s.combo,0)
 hit(4,4);hit(4);assert.equal(s.hearts,2)
 s.hearts=1;s.time=59.99;s.shield=0;hit(4)
 assert.ok(s.end&&!s.won)
})
test("every order is reachable and a streak cannot exceed 20 points per snack",()=>{
 for(let seed=0;seed<20;seed++){
 const s=kitchen(seed)
 while(!s.end){
 const next=s.snacks.find(item=>item.kind===s.order)
 if(next)kitchenInput(s,"drag",true,next)
 stepKitchen(s,1/120)
 }
 assert.ok(s.won&&s.combo>=40);assert.equal(s.score,s.combo*20-30)
 }
})
