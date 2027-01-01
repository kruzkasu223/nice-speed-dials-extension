// Inspect the release bytes with local OCR. Do not print unexpected personal data on failure.
const {execFileSync}=require('node:child_process')
const path=require('node:path')
const fs=require('node:fs')
process.chdir(path.resolve(__dirname,'..'))
const run=(cmd,args,input)=>execFileSync(cmd,args,{input,maxBuffer:8*1024*1024})
let total=0
const issues=[]
function check(src,rect,name,at){
  const movie=at!==undefined
  const frame=movie?run('ffmpeg',['-nostdin','-v','error','-ss',String(at),'-i',src,'-frames:v','1',
    '-vf','scale=1280:720:flags=lanczos','-f','image2pipe','-c:v','png','-']):undefined
  const crop=run('magick',[movie?'png:-':src,'-crop',rect,'+repage','-resize','250%','-colorspace','Gray','png:-'],frame)
  const actual=run('tesseract',['stdin','stdout','-l','eng','--psm','7'],crop).toString().trim()
  if(actual!==name)issues.push(src+' '+rect+' '+(movie?at+'s':''))
  total++
}
for(const [i,name] of ['Helen','Tanya'].entries()){
  for(const size of ['preview','4k'])check('nice-speed-dials-v9-'+size+'.mp4','940x116+26+528',name,66+i*4)
  for(const height of [600,800]){
    const xy='+'+(i?967:342)+'+'+(height===600?520:688)
    check('images/listing-promo-1280x'+height+'.png','267x48'+xy,name)
  }
}
// Match name fields in the shared rendering sources as well as the decoded frames.
for(const file of ['closing','promo']){
  const text=fs.readFileSync('composition/fluorine/'+file+'.blood','utf8')
  if(!text.includes('{"Helen"} else {"Tanya"}'))issues.push(file+' credit fields')
}
if(issues.length)throw Error('Inspect the first-name credits in '+issues.join(', '))
console.log('First names only in '+total+' rendered review credits and both Blood sources.')
