// Join frame-accurate, intra-start H.264 sections without another picture encode.
const {execFileSync}=require('node:child_process')
const path=require('node:path')
const fs=require('node:fs')
const chapters=require('./chapters.json')
const duration=items=>items.reduce((sum,c)=>sum+c.seconds,0)
const runtime=duration(chapters)
process.chdir(path.resolve(__dirname,'..'))
const uhd=process.env.UHD==='1'
const wd=uhd?'.work/uhd':'.work/parts'
const master=uhd?'nice-speed-dials-v9-4k.mp4':'nice-speed-dials-v9-preview.mp4'
// Only produce the final film by default. Review clips are an explicit export.
const command=process.argv[2]||'master'
const ff=(...args)=>execFileSync('ffmpeg',['-nostdin','-hide_banner','-v','error','-y',...args],{stdio:'inherit'})
const pathFor=c=>'demos/'+c.id.toLowerCase()+'-'+c.file
const part=c=>String(c.at)
const selected=process.argv.slice(3).join('').toUpperCase().split('')
function check(file,frames,width,withSound=false) {
  const raw=execFileSync('ffprobe',['-v','error','-show_streams','-print_format','json',file])
  const streams=JSON.parse(raw).streams
  const v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio')
  if(!v || +v.nb_frames!==frames || v.width!==width || v.height!==width*9/16 ||
     Math.abs(+v.start_time)>0.0001 || v.avg_frame_rate!=='60/1' || v.codec_name!=='h264' || v.pix_fmt!=='yuv420p' || Math.abs(+v.duration-frames/60)>0.001)
    throw Error('Unexpected picture format in '+file)
  if(withSound && (!a || Math.abs(+a.start_time)>0.0001 || a.channels!==2 || +a.sample_rate!==48000 || Math.abs(+a.duration-frames/60)>0.001))
    throw Error('Check the audio stream in '+file)
}
function join(filename,files) {
  fs.writeFileSync(filename,files.map(f=>"file '"+f+"'").join('\n')+'\n')
  return ['-f','concat','-safe','0','-i',filename]
}
function metadata(file,title,order,letters=false) {
  const marks=[';FFMETADATA1','title=Nice Speed Dials | '+title]
  let at=0
  for(const c of order){
    marks.push('[CHAPTER]','TIMEBASE=1/1000','START='+at*1000,'END='+(at+c.seconds)*1000,
      'title='+(letters?c.id+' · ':'')+c.name)
    at+=c.seconds
  }
  fs.writeFileSync(file,marks.join('\n')+'\n')
}
function assemble() {
  const width=uhd?3840:1920
  const main=chapters
  if(command!=='demos'){
    const split=['0','keylight','14',...main.slice(2).map(part)]
    for(const p of split)check(wd+'/'+p+'.mp4',p==='keylight'?360:p==='14'?120:60*main.find(c=>part(c)===p).seconds,width)
    const list=join(wd+'/edit.ffconcat',split.map(p=>p+'.mp4'))
    metadata(wd+'/chapters.txt','Your bookmarks on every new tab',main)
    ff(...list,'-i','.work/mix.wav','-i',wd+'/chapters.txt','-map','0:v:0','-map','1:a:0','-map_metadata','2',
       '-map_chapters','2','-c:v','copy','-c:a','aac','-b:a','256k','-movflags','+faststart',wd+'/master.mp4')
    check(wd+'/master.mp4',runtime*60,width,true)
    fs.renameSync(wd+'/master.mp4',master)
    console.log(master)
  }
  if(uhd || command==='master')return
  fs.mkdirSync('demos/stills',{recursive:true})
  for(const c of chapters){
    if(selected.length&&!selected.includes(c.id))continue
    const clip=pathFor(c)
    const pic=c.at===8 ? join(wd+'/hero.ffconcat',['keylight.mp4','14.mp4']) : ['-i',wd+'/'+part(c)+'.mp4']
    const audio='.work/mix.wav'
    const gain=({A:2.1,B:1.2,I:1.0})[c.id]??0
    const tame='alimiter=limit=0.79:attack=3:release=35:level=false:latency=true'
    ff(...pic,'-ss',String(c.at),'-t',String(c.seconds),'-i',audio,'-map','0:v:0','-map','1:a:0','-c:v','copy',
        '-af','volume='+gain+'dB,'+tame+',afade=t=in:st=0.024:d=0.056:curve=hsin,afade=t=out:st='+(c.seconds-0.245)+':d=0.22:curve=hsin','-c:a','aac','-b:a','224k',
        '-metadata','title=Nice Speed Dials | '+c.name,'-movflags','+faststart',wd+'/clip.mp4')
    check(wd+'/clip.mp4',60*c.seconds,1920,true)
    fs.renameSync(wd+'/clip.mp4',clip+'.mp4')
    ff('-ss',String(c.thumb),'-i',clip+'.mp4','-frames:v','1','-vf','scale=832:468:flags=lanczos','-q:v','2','demos/stills/'+c.id+'.jpg')
    console.log(clip+'.mp4')
  }
}
// Use the uninterrupted section of the original score so the chapter seam is inaudible.
function saveAndLaunch() {
  if(uhd)throw Error('The combined preview uses the HD sections')
  fs.mkdirSync('demos',{recursive:true})
  const cuts=chapters.filter(c=>c.id==='D'||c.id==='E')
  const seconds=duration(cuts)
  const pic=join(wd+'/save.ffconcat',cuts.map(c=>part(c)+'.mp4'))
  const marks=wd+'/save-meta.txt'
  const out=wd+'/save.mp4'
  metadata(marks,'Save a link and launch six sites',cuts,true)
  ff(...pic,'-ss',String(cuts[0].at),'-t',String(seconds),'-i','.work/mix.wav','-i',marks,
    '-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2','-c:v','copy',
    '-af','afade=t=in:st=0.024:d=0.056:curve=hsin,afade=t=out:st='+(seconds-0.79)+':d=0.75:curve=hsin',
    '-c:a','aac','-b:a','256k','-movflags','+faststart',out)
  check(out,60*seconds,1920,true)
  fs.renameSync(out,'demos/save-and-launch.mp4')
  require('./captions.cjs').write('demos/save-and-launch.en.vtt','DE')
}
function mix() {
  if(!selected.length||selected.length>32)throw Error('Choose one to 32 scenes. For example, use node composition/finish.cjs mix ABCEFGIK')
  const cuts=selected.map(id=>chapters.find(c=>c.id===id))
  if(cuts.includes(undefined))throw Error('Use scenes A through K')
  fs.mkdirSync('.work',{recursive:true})
  const order=selected.join('')
  const dst='mix-'+order+'.mp4'
  const vtt=dst.replace('.mp4','.en.vtt')
  const entire=chapters.map(c=>c.id).join('')
  if(order===entire || order==='DE'){
    fs.copyFileSync(order==='DE'?'demos/save-and-launch.mp4':'nice-speed-dials-v9-preview.mp4',dst)
    require('./captions.cjs').write(vtt,selected)
    console.log(dst)
    return
  }
  // The transition and music between D and E are continuous, even in a short edit.
  const blocks=order.match(/DE|[A-K]/g).map(ids=>{
    const items=[...ids].map(id=>chapters.find(c=>c.id===id))
    return {file:ids==='DE'?'demos/save-and-launch.mp4':pathFor(items[0])+'.mp4',seconds:duration(items)}
  })
  const list=join('.work/selection.ffconcat',blocks.map(c=>'../'+c.file))
  const marks='.work/selection.txt'
  metadata(marks,'Mix '+selected.join(''),cuts,true)
  // Drop the encoder priming of each AAC stream by decoding separately; reuse the picture.
  const audioInputs=blocks.flatMap(c=>['-i',c.file])
  const trim=blocks.map((c,i)=>'['+(i+1)+':a]atrim=end_sample='+(48000*c.seconds)+',asetpts=PTS-STARTPTS[a'+i+']').join(';')
  const concat=blocks.map((_,i)=>'[a'+i+']').join('')+'concat=n='+blocks.length+':v=0:a=1[bed]'
  const meta=String(blocks.length+1)
  const out='.work/selection.mp4'
  // The concat input includes an AAC priming packet at -1024 samples. Keep its original video PTS.
  ff('-copyts',...list,...audioInputs,'-i',marks,'-filter_complex',trim+';'+concat,'-map','0:v:0','-map','[bed]',
    '-map_metadata',meta,'-map_chapters',meta,'-c:v','copy','-c:a','aac','-b:a','224k','-movflags','+faststart',out)
  check(out,60*duration(cuts),1920,true)
  fs.renameSync(out,dst)
  require('./captions.cjs').write(vtt,selected)
  console.log(dst)
}
if(command==='mix')mix()
else if(command==='sequence')saveAndLaunch()
else if(['master','demos','all'].includes(command)){
  assemble()
  if(!uhd && command!=='master')saveAndLaunch()
}
else throw Error('Use all, master, demos, sequence or mix')
