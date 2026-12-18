import {dual,dualInput,stepDual,type Dual} from "@/lib/games/dualTracks"
import {Console,type Arcade} from "./Console"
import { box, dot, label, line, sky } from "./draw";
import { getShadowBlurScale } from "@/lib/performanceMode";
const cyan="#5af0ff",orange="#ffad62"
const game:Arcade<Dual>={slug:"one-brain-two-hands",width:540,height:500,
 guide:"Steer onto diamonds and avoid crosses for 60 seconds. Start on the left. The right track joins next.",practice:"Slow practice",
 controls:[{key:"KeyA",label:"A  ◀",color:cyan},{key:"KeyD",label:"D  ▶",color:cyan},{key:"ArrowLeft",label:"◀  ←",color:orange},{key:"ArrowRight",label:"→  ▶",color:orange}],
 create:dual,step:stepDual,input:dualInput,
  draw(c,s,reduced){
  const blurScale = getShadowBlurScale();
  sky(c,540,500,"#14182b","#070917")
 for(const i of [0,1]){
 const color=i?orange:cyan,base=270*i
 box(c,base+6,0,258,500,color+"0c",12)
 for(let k=0;k<4;k++)box(c,base+12+82*k,0,2,500,color+"44")
 for(let j=0;j<12;j++)box(c,base+12,(j*46+(reduced?0:s.elapsed*180))%520,246,1,color+"22")
 const px=base+53+82*s.lanes[i]
 box(c,px-34,0,68,421,color+"0d")
 line(c,[base+12,420,base+258,420],color+"aa")
 for(const wave of s.waves){
 const y=420-(wave.at-s.elapsed)*180
 if(y< -30||wave.safe[i]<0)continue
 for(let j=0;j<3;j++){
 const x=base+53+j*82
 if(j===wave.safe[i]){
 c.save();c.translate(x,y);c.rotate(Math.PI/4);c.shadowColor=color;c.shadowBlur=16*blurScale;box(c,-14,-14,28,28,color,4);box(c,-7,-7,14,14,"white",2);c.restore()
 }else{
 box(c,x-32,y-17,64,34,"#a73861",8);box(c,x-31,y-16,62,28,"#f05679",7)
 for(const d of [-1,1])line(c,[x-7,y-2-7*d,x+7,y-2+7*d],"#551737",5)
 }
 }}
 if(i&&s.elapsed<7)label(c,base+135,145,"READY IN "+Math.ceil(7-s.elapsed),18,orange)
 c.shadowColor=color;c.shadowBlur=16*blurScale;box(c,px-25,397,50,46,color,16);c.shadowBlur=0
 box(c,px-20,403,40,25,"#162033",10)
 for(const d of [-1,1])dot(c,px+8*d,414,3,"white")
 label(c,base+135,481,i?"RIGHT   /   ←  →":"LEFT   /   A  D",16,color)
 }
 }}
export default function DualTracks(){return <Console game={game}/>}
