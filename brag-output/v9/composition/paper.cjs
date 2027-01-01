// Procedural folded paper, generated at capture size. Seeded flecks avoid a shimmering grain.
const {execFileSync}=require('node:child_process')
function render(name,w,h,paint) {
 const data=Buffer.alloc(w*h*3)
 let seed=2139
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed/4294967296)-0.5}
 for(let j=0,i=0;j<h;j++)for(let k=0;k<w;k++){
   const rgb=paint(k/w,j/h), g=rand()*6+rand()*5
   for(let q=0;q<3;q++)data[i++]=Math.min(255,Math.max(0,Math.round(rgb[q]+g)))
 }
 execFileSync('magick',['-size',w+'x'+h,'-depth','8','rgb:-','-strip','-quality','95','composition/assets/'+name+'.jpg'],{input:data})
}
const lerp=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t)
const stops=[[255,174,120],[253,117,95],[251,82,100],[208,41,93],[123,29,87],[61,21,59],[30,17,40],[14,15,34]]
render('folds',2400,1500,(x,y)=>{
 const level=0.03+0.86*y+0.19*x-0.085*Math.cos(x*5.5-0.5*y)
 const m=7.2*level+0.64*Math.sin(4.8*x+3.2*y+1.4)
 const i=Math.min(6,Math.max(0,Math.floor(m)))
 const part=m-i
 const turn=0.4*y+0.32*x
 return lerp(lerp(stops[i],stops[i+1],0.28*part+turn),[255,201,150],0.21*Math.exp(-part*5.7)*(1-y)-0.11*Math.pow(part,3))
})
render('ivory',1920,1080,(x,y)=>lerp([255,249,235],[228,202,188],0.05+0.36*x*x+0.22*y))
render('ink',1920,1080,(x,y)=>lerp([20,13,21],[104,38,54],0.72*Math.exp(-4.8*((x-0.78)**2+(y-0.25)**2))))
