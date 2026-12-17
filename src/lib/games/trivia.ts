import {triviaBank} from "./triviaBank"
import {randomStream} from "./run"
type Game="quiz-battle"|"bomb-pass"
export interface Trivia {
 game:Game; id:string;round:number;until:number;phase:"answer"|"reveal"|"done";
 players:number[]; scores:Record<number,number>; correct:Record<number,number>; locked:number[]
 question:string;options:{id:string;text:string}[];solution?:string;explanation?:string;
 holder:number;freeze:number;alive:number[];winners:number[];notice:string
}
type Secret={random:()=>number;deck:number[];key:string;explanation:string;answers:Map<number,number>}
const secrets=new WeakMap<Trivia,Secret>()
function shuffle<T>(items:T[],random:()=>number){
 for(let i=items.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[items[i],items[j]]=[items[j],items[i]]}
 return items
}
export function createTrivia(game:Game,players:number[],now:number,seed:number):Trivia{
 const scores=Object.fromEntries(players.map(n=>[n,0]))
 const s:Trivia={game,id:crypto.randomUUID(),players,scores,correct:{...scores},round:0,until:0,phase:"answer",locked:[],question:"",options:[],holder:0,freeze:0,alive:[...players],winners:[],notice:""}
 secrets.set(s,{random:randomStream(seed),deck:[],key:"",explanation:"",answers:new Map()})
 next(s,now,true)
 return s
}
function next(s:Trivia,now:number,newFuse=false){
 const sec=secrets.get(s)!
 if(!sec.deck.length)sec.deck=shuffle(triviaBank.map((_,i)=>i),sec.random)
 const [question,right,b,c,d,explanation]=triviaBank[sec.deck.pop()!]
 s.round++;s.phase="answer";s.question=question;s.locked=[]
 s.solution=undefined;s.explanation=undefined
 s.options=shuffle([right,b,c,d].map(text=>({id:crypto.randomUUID(),text})),sec.random)
 sec.key=s.options.find(o=>o.text===right)!.id;sec.explanation=explanation;sec.answers.clear()
 if(s.game==="quiz-battle")s.until=now+15000
 else if(newFuse){
 s.until=now+18000+Math.floor(sec.random()*10001)
 s.holder=s.alive[Math.floor(sec.random()*s.alive.length)];s.freeze=0
 }
}
function reveal(s:Trivia,now:number){
 const sec=secrets.get(s)!
 for(const [id,points] of sec.answers)if(points>0){s.scores[id]+=points;s.correct[id]++}
 s.solution=sec.key;s.explanation=sec.explanation;s.until=now+3600;s.phase="reveal"
}
export function rankTrivia(s:Trivia){
 return [...s.players].sort((a,b)=>s.scores[b]-s.scores[a]||s.correct[b]-s.correct[a])
}
export function tickTrivia(s:Trivia,now:number){
 if(s.phase==="done"||now<s.until)return false
 if(s.game==="bomb-pass"){
 s.alive=s.alive.filter(n=>n!==s.holder)
 s.notice="Seat "+s.holder+" popped!"
 if(s.alive.length===1){s.winners=[...s.alive];s.phase="done"}
 else next(s,now,true)
 }else if(s.phase==="answer")reveal(s,now)
 else if(s.round===10){
 const top=rankTrivia(s)[0]
 s.winners=s.players.filter(n=>s.scores[n]===s.scores[top]&&s.correct[n]===s.correct[top]);s.phase="done"
 }else next(s,now)
 return true
}
export function answerTrivia(s:Trivia,seat:number,match:unknown,round:unknown,option:unknown,now:number){
 if(s.phase!=="answer"||s.id!==match||s.round!==round||now>=s.until||now<s.freeze||!s.alive.includes(seat)||s.locked.includes(seat)||!s.options.some(o=>o.id===option))return false
 const sec=secrets.get(s)!
 const right=sec.key===option
 if(s.game==="bomb-pass"){
 if(seat!==s.holder)return false
 if(right){
 s.holder=s.alive[(s.alive.indexOf(seat)+1)%s.alive.length];s.scores[seat]++;s.notice="Passed!"
 }else{s.freeze=now+1000;s.notice="Wrong answer · one second penalty"}
 next(s,now)
 }else{
 sec.answers.set(seat,right?500+20*Math.floor((s.until-now)/1000):0)
 s.locked.push(seat)
 if(s.alive.every(n=>s.locked.includes(n)))reveal(s,now)
 }
 return true
}
export function leaveTrivia(s:Trivia,seat:number,now:number){
 s.players=s.players.filter(n=>n!==seat);s.alive=s.alive.filter(n=>n!==seat)
 if(s.alive.length<=1){s.winners=[...s.alive];s.phase="done";s.notice="Opponent left";return}
 if(s.game==="bomb-pass"&&s.holder===seat)s.holder=s.alive.find(n=>n>seat)??s.alive[0]
 if(s.game==="quiz-battle"&&s.phase==="answer"&&s.alive.every(n=>s.locked.includes(n)))reveal(s,now)
}
