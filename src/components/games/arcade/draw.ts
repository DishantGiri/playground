export type C=CanvasRenderingContext2D
export function box(c:C,x:number,y:number,w:number,h:number,color:string|CanvasGradient,r=0){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
}
export function dot(c:C,x:number,y:number,r:number,color:string){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
}
export function line(c:C,points:number[],color:string,w=2){
 c.beginPath();c.moveTo(points[0],points[1])
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 c.lineWidth=w;c.strokeStyle=color;c.lineJoin="round";c.lineCap="round";c.stroke()
}
export function sky(c:C,w:number,h:number,...colors:string[]){
 const g=c.createLinearGradient(0,0,0,h)
 colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));box(c,0,0,w,h,g)
}
export function label(c:C,x:number,y:number,t:string,size=16,color="white"){
 c.fillStyle=color;c.textAlign="center";c.font="bold "+size+"px system-ui";c.fillText(t,x,y)
}
export function alien(c:C,x:number,y:number,scale=1){
 c.save();c.translate(x,y);c.scale(scale,scale)
 line(c,[0,-17,5,-34],"#c4fc48",4);dot(c,5,-34,5,"#ffe289")
 box(c,-29,-24,58,46,"#7eb832",21);box(c,-29,-24,58,41,"#c5f943",19)
 for(const i of [-1,1]){
 box(c,13*i-7,-13,14,22,"#21253d",7);dot(c,13*i-2,-7,3,"white")
 }
 line(c,[-4,9,0,11,4,9],"#202536",2)
 c.restore()
}
