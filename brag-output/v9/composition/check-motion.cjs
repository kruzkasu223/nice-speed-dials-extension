// Regression checks on decoded frames from the public files, independent of the render cache.
const assert = require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const path=require('node:path')
const languages=require('./languages.json')
process.chdir(path.resolve(__dirname,'..'))
const decode=(file,start,...args)=>execFileSync('ffmpeg',[
  '-v','error','-nostdin','-threads','4','-ss',String(start),'-i',file,...args,'-'
],{maxBuffer:64*1024*1024})
const bytes=960*540*3
function frames(file,start,count=1,fps=60){
  const filter=(fps===60?'':'fps='+fps+',')+'scale=960:540:flags=area,format=rgb24'
  const data=decode(file,start,'-an','-frames:v',String(count),'-vf',filter,'-f','rawvideo')
  assert.equal(data.length,count*bytes,'Short decode in '+file)
  return Array.from({length:count},(_,i)=>data.subarray(i*bytes,(i+1)*bytes))
}
function diff(a,b,x,y,w,h,bx=x,by=y){
  let delta=0
  for(let row=0;row<h;row++){
    const p=3*((y+row)*960+x),q=3*((by+row)*960+bx)
    for(let col=0;col<3*w;col++)delta+=Math.abs(a[p+col]-b[q+col])
  }
  return delta/(3*w*h)
}
// Sample empty stretches of the active tab and the remaining rail, away
// from icons and antialiased edges. Allow for YUV rounding in the encode.
function testPalette(file,frame,active,rail,y) {
  for(const [x,expected] of [[active,[69,49,57]],[rail,[34,23,29]]]){
    const total=[0,0,0]
    for(let j=0;j<8;j++)for(let i=0;i<14;i++){
      const at=3*((y+j)*960+x+i)
      for(let c=0;c<3;c++)total[c]+=frame[at+c]
    }
    const rgb=total.map(n=>Math.round(n/112))
    assert.ok(rgb.every((v,c)=>Math.abs(v-expected[c])<=5),'Check the plum tab strip in '+file+' at '+x+', '+y+' ('+rgb+')')
  }
}
function testBoundary(file,at) {
  const [d,e]=frames(file,at-1/60,2)
  testPalette(file,d,568,800,74)
  testPalette(file,e,568,800,74)
  const shift=diff(d,e,428,51,496,444)
  assert.ok(shift<1.5,'Window or pointer jumps at D–E in '+file+' ('+shift+')')
  return shift
}
function testWindow(file,at){
  const [menu]=frames(file,at+6.1)
  const strip=frames(file,at+7.875,8,4)
  const end=strip.at(-1)
  testPalette(file,end,131,893,101)
  // At both scales the top border must be present, with the darker background
  // still visible outside the rounded upper left corner.
  const red=(frame,x,y)=>frame[(y*960+x)*3]
  const border=(frame,x,y,w)=>{
    let total=0
    for(let n=0;n<w;n++)total+=Math.max(red(frame,x+n,y-1),red(frame,x+n,y),red(frame,x+n,y+1))
    return total/w
  }
  assert.ok(border(menu,286,43,118)-border(menu,237,43,10)>28,'Check Dev docs top edge in '+file)
  assert.ok(border(end,60,130,76)-border(end,44,130,3)>7,'Check the breadcrumb in '+file)
  const counts=strip.map(frame=>{
    let count=0
    for(let k=0;k<6;k++){
      let ink=0
      for(let y=94;y<116;y++)for(let x=180+116*k;x<279+116*k;x++){
        const p=3*(y*960+x)
        if(Math.max(frame[p],frame[p+1],frame[p+2])>90)ink++
      }
      if(ink>70)count++
    }
    return count
  })
  assert.equal(counts[0],0,file)
  assert.equal(counts.at(-1),6,file)
  assert.ok(new Set(counts).size>=5 && counts.every((n,i)=>!i || counts[i-1]<=n),'Check the tab sequence in '+file)
}
const labels=[...languages,'auto']
let references
function testLanguages(file,at){
  const samples=frames(file,at,languages.length+2,4)
  // Match the text inside each closed selector to its native browser capture.
  // Include both sides of the field so Arabic is tested in its RTL position.
  const w=440,h=28
  references??=labels.map(lang=>execFileSync('magick',[
    'composition/assets/locale-'+lang+'.png','-filter','Box','-resize','506x428!',
    '-crop',w+'x'+h+'+33+367','+repage','-depth','8','gray:-'
  ]))
  const selected=samples.map((frame,index)=>{
    const scores=references.map(ref=>{
      let sum=0
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        // Only the first frame sample is still moving with the introductory slide.
        const dy=index===0?2:0
        sum+=Math.abs(frame[3*((423+j+dy)*960+440+i)+1]-ref[w*j+i])
      }
      return sum/(w*h)
    })
    const best=Math.min(...scores)
    assert.ok(best<10,'Unclear language selector at sample '+index+' in '+file+' ('+best+')')
    return labels[scores.indexOf(best)]
  })
  assert.deepEqual(selected,[...labels,'auto'],'Check the selected languages in '+file)
  const active=diff(samples[10],samples.at(-1),450,414,420,4)
  assert.ok(active>9,'The Automatic outline is missing in '+file)
}
function testReorder(file,at){
  const [before]=frames(file,at+4.5)
  testPalette(file,before,151,335,183)
  const [after]=frames(file,at+7.9)
  // Compare the icons and names, excluding any hover border. Each tile must
  // be a closer match to its new position than to its previous one.
  const source=[126,235,344]
  const order=source.map(x=>{
    const deltas=source.map(to=>diff(before,after,x-41,334,82,77,to-41,334))
    return deltas.indexOf(Math.min(...deltas))
  })
  assert.deepEqual(order,[1,2,0],'The MDN tile should move from right to left in '+file)
  const matching=diff(before,after,557,402,137,22,557,331)
  const previous=diff(before,after,557,402,137,22)
  assert.ok(matching<previous*0.6,'MDN should also move up two bookmark rows in '+file)
}
function testFade(file,start){
  const stereo=decode(file,start,'-map','0:a:0','-ac','2','-ar','48000','-f','s16le')
  const rms=(from,to)=>{
    let power=0
    const a=Math.round(96000*from),b=Math.round(96000*to)
    for(let i=a;i<b;i++)power+=(stereo.readInt16LE(2*i)/32768)**2
    return 10*Math.log10(Math.max(1e-12,power/(b-a)))
  }
  const levels=[rms(0,1),rms(1,2),rms(2,3),rms(3,3.5),rms(3.75,4)]
  assert.ok(levels.slice(1).every((n,i)=>n<levels[i]-3) && levels.at(-1)<-70,
            'Check the final fade in '+file+' '+levels)
  return levels
}
function checkMotion(files){
  const rows=[]
  for(const use of files){
    const film='nice-speed-dials-v9-'+use+'.mp4'
    const seam=testBoundary(film,32)
    testWindow(film,32)
    testLanguages(film,58.5)
    testReorder(film,72)
    const levels=testFade(film,84)
    rows.push({use,seam:+seam.toFixed(3),fade:levels.map(n=>+n.toFixed(1))})
  }
  return rows
}
if(require.main===module)console.log(checkMotion(process.env.HD_ONLY?['preview']:['preview','4k']))
module.exports=checkMotion
