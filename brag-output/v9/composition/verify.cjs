// Validate the deliverable, with all paths relative to v9 for portable reports.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const chapters = require('./chapters.json')
const languages = require('./languages.json')
const {images} = require('./package.cjs')
const {createHash} = require('node:crypto')
const captions = require('./captions.cjs')
process.chdir(path.join(__dirname,'..'))
const read = name => fs.readFileSync(name,'utf8')
const run = (bin,...args) => execFileSync(bin,args,{maxBuffer:32*1024*1024})
const masters=['nice-speed-dials-v9-4k.mp4','nice-speed-dials-v9-preview.mp4']
const films=masters.filter(file=>fs.existsSync(file))
const writeReport=process.argv.includes('--report')
if(writeReport)assert.equal(films.length,masters.length,'Generate both films before updating the release report')
const report=[]
const checksums=[]
const order=chapters.map(c=>c.id)
const length=chapters.reduce((sec,c)=>sec+c.seconds,0)
assert.equal(length,88)
const words=captions.sequence(order)
assert.equal(words[0][0],0)
assert.equal(words.at(-1)[1],length)
for(const [i,[a,b,text]] of words.entries()){
  if(i)assert.equal(a,words[i-1][1])
  assert.ok(b>a && text.length>0)
}
const stamp=t=>new Date(Math.round(t*1000)).toISOString().slice(11,-1)
const vtt='WEBVTT\n\n'+words.map(([a,b,text])=>stamp(a)+' --> '+stamp(b)+'\n'+text).join('\n\n')+'\n'
const captionFile='nice-speed-dials-v9.en.vtt'
if(writeReport||fs.existsSync(captionFile)){
  assert.ok(fs.existsSync(captionFile),'Generate subtitles with node composition/captions.cjs')
  assert.equal(read(captionFile),vtt)
}
assert.ok(read('share-copy.txt').trim(),'Missing launch copy')
for(const file of films){
  const probe=JSON.parse(run('ffprobe','-v','error','-show_streams','-show_chapters','-of','json',file))
  const pic=probe.streams.find(s=>s.codec_type==='video')
  const snd=probe.streams.find(s=>s.codec_type==='audio')
  const width=file.includes('-4k')?3840:1920
  for(const [attr,expected] of Object.entries({codec_name:'h264',width,height:width*9/16,pix_fmt:'yuv420p',field_order:'progressive',
    color_space:'bt709',color_transfer:'bt709',color_primaries:'bt709',avg_frame_rate:'60/1',r_frame_rate:'60/1'})){
    assert.equal(pic[attr],expected,file+' '+attr)
  }
  assert.equal(+pic.nb_frames,60*length,file)
  assert.equal(snd.codec_name,'aac',file)
  assert.equal(+snd.sample_rate,48000,file)
  assert.equal(snd.channels,2,file)
  for(const stream of [pic,snd]){
    assert.equal(+stream.start_time,0,file)
    assert.equal(+stream.duration,length,file)
  }
  assert.equal(probe.chapters.length,chapters.length,file)
  probe.chapters.forEach((c,i)=>{
    const chapter=chapters[i]
    assert.equal(+c.start_time,chapter.at,file)
    assert.equal(+c.end_time,chapter.at+chapter.seconds,file)
    assert.ok(c.tags.title.endsWith(chapter.name),file)
  })
  const json='.work/final/'+path.basename(file,'.mp4')+'.json'
  const hash=createHash('sha256').update(fs.readFileSync(file)).digest('hex')
  const line=hash+'  '+file
  checksums.push(line)
  const hint='Run composition/qa.sh before updating the report for '+file
  // A restored master can be checked without installing Bloodshot.
  // Writing a new report still requires the strict decode for each video.
  if(!writeReport && read('composition/verification.md').split('\n').includes(line))continue
  assert.ok(fs.existsSync(json) && fs.existsSync(json+'.sha256'),hint)
  assert.equal(read(json+'.sha256').trim(),hash,hint)
  const q=JSON.parse(read(json))
  assert.ok(q.passed&&q.audio.passed&&q.picture.passed&&q.video_audio.passed,file)
  assert.equal(q.picture.width,width,file)
  assert.equal(q.picture.frames,length*60,file)
  for(const v of [q.picture.black_head_frames,q.picture.black_tail_frames,q.picture.flash_violations,
    q.picture.flash_warnings,q.audio.clipped_samples,q.audio.click_count,q.video_audio.delta_ms])assert.equal(v,0,file)
  report.push([path.basename(file),length,width,q.picture.frames,q.audio.integrated_lufs,q.audio.true_peak_dbtp,q.picture.frozen_spans.length])
}
if(writeReport)assert.equal(report.length,films.length)
assert.equal(chapters.at(-1).at+chapters.at(-1).seconds,88)
for(const [i,c] of chapters.entries()){
  if (i>0)assert.equal(chapters[i-1].at+chapters[i-1].seconds,c.at,c.id)
  assert.ok(c.thumb>0 && c.thumb<c.seconds,c.id)
}
assert.equal(new Set(languages).size,20)
const names=JSON.parse(read('composition/fluorine/main.blood').match(/let locales=(\[[^\n]+\])/)[1])
assert.deepEqual(names,languages)
for(const code of [...names,'auto']){
  const png=fs.readFileSync('composition/assets/locale-'+code+'.png')
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[2200,1860],'General drawer capture for '+code)
}
const ahash=file=>run('ffmpeg','-nostdin','-v','error','-i',file,'-map','0:a:0','-c','copy','-f','hash','-hash','sha256','-').toString().trim()
if(films.length===2)assert.equal(ahash(films[0]),ahash(films[1]),'The two masters have different AAC streams')
assert.equal(images.length,16)
assert.equal(new Set(images).size,16)
assert.equal(images.filter(n=>n.includes('1280x800')).length,9)
assert.equal(images.filter(n=>n.includes('1280x600')).length,2)
for(const file of images) {
  const dim=file.match(/(\d+x\d+)\.(png|jpg)$/)[1]
  const [wh,opaque]=run('magick','identify','-format','%wx%h %[opaque]',file).toString().split(' ')
  assert.equal(wh,dim,file)
  assert.equal(opaque.toLowerCase(),dim==='128x128'?'false':'true',file)
}
assert.equal(run('magick','images/store-icon-128x128.png','-alpha','extract','-threshold','0','-format','%@','info:').toString(),'96x96+16+16')
for(const file of ['README.md','research.md','composition/README.md','composition/verification.md']){
  if(writeReport && file==='composition/verification.md')continue
  const rx=/\]\(([^)]+)\)/g
  for(const [,link] of read(file).matchAll(rx)){
    if(link.startsWith('https://') || link.startsWith('#'))continue
    const dest=path.resolve(path.dirname(file),link.split('#')[0])
    assert.ok(fs.existsSync(dest),'Missing file '+dest+' linked by '+file)
  }
}
console.log('Verified',images.length,'images, local links, chapters and caption times.')
console.log(films.length?'Verified local video files: '+films.join(', '):'No local MP4s. Source checks only.')
if(writeReport){
  require('./check-credits.cjs')
  const motion=require('./check-motion.cjs')(['preview','4k'])
  console.log('Verified the D–E transition, rounded corners, six tabs, 20 language choices, MDN reorder and final fade.',motion)
  const notes=[
    '# Media verification','',
    'Both resolutions of the 88-second film passed Bloodshot’s strict small-patch picture check and audio check. FFprobe confirms progressive 60 fps H.264, BT.709 and stereo 48 kHz AAC. All tracks start at zero. The measured audio and picture duration difference is 0 ms for each file.','',
    'No flash violations, flash warnings, black opening or closing frames, clipped samples or audio click detections were reported. The final column counts spans with little image change. These include deliberate holds on text, settings, the two reviews and the closing card. The count also includes shots where only the pointer moves.','',
    'Both editions have identical AAC audio, eleven chapter marks and matching English caption timings. All 16 images have the expected dimensions. The store icon has a 96 × 96 mark centered on a transparent 128 × 128 canvas.','',
    'Local OCR confirmed first names only in eight credits across the two films and both campaign graphics. The two Blood sources use the same first names.','',
    'The window and pointer match across the D–E boundary. On a 960 × 540 decode, the mean absolute channel difference in that window is '+motion[0].seam+' in HD and '+motion[1].seam+' in 4K, on a scale of 0 to 255. The top edges of the Dev docs dial and breadcrumb remain visible. The browser adds six tabs in sequence. The tab strip uses the plum palette in D, E and J.','',
    'The selected language in each frame sample matches its browser capture. All 20 languages appear in menu order at quarter-second intervals, followed by Automatic. MDN Docs moves up two list rows and its dial moves from bottom right to bottom left. The final quarter-second of both masters measures '+motion[0].fade.at(-1)+' dBFS RMS.','',
    '| File | Seconds | Width | Frames | LUFS | dBTP | Holds |','| --- | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...report.map(row=>'| '+row.join(' | ')+' |'),'',
    '## Master file checksums','', 'SHA-256, relative to the v9 folder.','', '```text',...checksums,'```','',
    'Recheck with [the validation scripts](README.md#verification).','']
  fs.writeFileSync('composition/verification.md',notes.join('\n'))
}
