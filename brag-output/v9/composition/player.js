// Safe to open from disk. No fetches, tracking or upload.
(() => {
  const get = id => document.getElementById(id)
  const shots = new Map([...document.querySelectorAll('[data-clip]')].map(el => [
    el.dataset.clip, {title:el.querySelector('[data-title]').textContent, ...el.dataset}
  ]))
  const player = get('player')
  const feature = player.getAttribute('src')
  const poster = player.getAttribute('poster')
  const sequenceFile = 'demos/save-and-launch.mp4'
  const lengthOf=id=>Number(shots.get(id).seconds)
  const duration=list=>[...list].reduce((time,id)=>time+lengthOf(id),0)
  const modeKey = 'nice-speed-dials-v9:third-cut'
  const uhd = 'nice-speed-dials-v9-4k.mp4'
  let selected = [], playing = [], position = 0, active = '', order = 'ABCDEFGHIJK'
  // Build the optional caption track locally. A file:// tab cannot fetch a sibling VTT in every browser.
  const captions = JSON.parse(get('timed').textContent)
  const renderCaptions=()=>{
    if(!player.addTextTrack || !window.VTTCue)return
    let track=[...player.textTracks].find(t=>t.label==='English with visual descriptions')
    const previous=track?.mode || 'disabled'
    if(!track)track=player.addTextTrack('captions','English with visual descriptions','en')
    track.mode='hidden'
    for(const cue of [...track.cues])track.removeCue(cue)
    const ids=playing.length?[...playing[position]]:[...order]
    let offset=0
    for(const id of ids){
      captions[id].forEach(([time,text],j,rows)=>{
        const cue=new VTTCue(offset+time,offset+(rows[j+1]?.[0]??lengthOf(id)),text)
        track.addCue(cue)
      })
      offset+=lengthOf(id)
    }
    track.mode=previous
  }
  if(player.readyState>=1)renderCaptions()
  player.addEventListener('loadedmetadata',renderCaptions)
  const chips = get('queue')
  const message = get('message')
  const preview = (file, cover) => {
    player.pause()
    get('save').href = file
    const saveNames = {[sequenceFile]:'Save clip ↓',[feature]:'Save HD ↓',[uhd]:'Save HD ↓'}
    if(file===uhd)get('save').href=feature
    get('save').textContent=saveNames[file] || 'Save clip ↓'
    player.poster = cover
    player.src = file
    player.setAttribute('aria-label',get('current').textContent)
    player.play().catch(err => {
      if(err.name !== 'AbortError') message.textContent = 'Use the player controls to start playback.'
    })
  }
  function focusPlayer(){
    const bounds = player.getBoundingClientRect()
    if (bounds.top < 0 || bounds.bottom > innerHeight)
      player.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  }
  function mark(id) {
    if(active===id) return
    active=id
    for(const el of document.querySelectorAll('[data-scene]')){
      const current=el.dataset.scene===id
      el.dataset.current=String(current)
      el.querySelector('[data-clip]').setAttribute('aria-current', String(current))
    }
  }
  function showClip() {
    const id = playing[position]
    if(id==='DE'){
      order='DE'
      mark('D')
      get('current').textContent='From a link to six tabs'
      get('meta').textContent='Mix '+(position+1)+' of '+playing.length+' / D + E / 18s'
      get('info').textContent=shots.get('D').caption
      preview(sequenceFile,shots.get('D').still)
      return
    }
    const c = shots.get(id)
    mark(id)
    get('current').textContent = id+' · '+c.title
    get('meta').textContent = playing.length>1 ? 'Mix '+(position+1)+' of '+playing.length+' / '+c.look : c.seconds+'s / '+c.look
    get('info').textContent=c.caption
    preview(c.file,c.still)
  }
  function play(list) {
    if(!list.length)return
    if(list.join('')==='DE')return sequence()
    if(list.join('')==='ABCDEFGHIJK')return whole()
    // Keep the save and drag in one stream whenever they appear together.
    playing=list.join('').match(/DE|[A-K]/g)
    position=0
    showClip()
    focusPlayer()
  }
  function sequence(){
    playing=[]
    order='DE'
    mark('')
    get('current').textContent='From a link to six tabs'
    get('meta').textContent='D + E / 18s'
    get('info').textContent='Save a link, move it to Work and launch a folder.'
    preview(sequenceFile,shots.get('D').still)
    focusPlayer()
  }
  function whole(high=false) {
    playing=[]
    order='ABCDEFGHIJK'
    mark('')
    get('meta').textContent=(high?'4K':'HD')+' / 1m 28s'
    get('current').textContent='The 88-second film'
    get('info').textContent='Eleven scenes set to one continuous score.'
    preview(high?uhd:feature,poster)
    focusPlayer()
  }
  player.addEventListener('ended',()=>{
    if(playing.length>1 && position+1<playing.length){
      position++
      showClip()
    }
  })
  player.addEventListener('timeupdate',()=>{
    if((playing.length && playing[position]!=='DE') || !Number.isFinite(player.duration))return
    const start=Number(shots.get(order[0]).at)
    const id=[...order].findLast(item=>Number(shots.get(item).at)-start<=player.currentTime) || order[0]
    if(active===id)return
    const c=shots.get(id)
    mark(id)
    get('info').textContent=id+' · '+c.title+' — '+c.caption
  })
  function toggle(id){
    if(selected.includes(id)) selected=selected.filter(x=>x!==id)
    else selected.push(id)
    paintQueue()
  }
  function paintQueue(){
    const count=selected.length
    chips.replaceChildren()
    for(const id of selected){
      const el=document.createElement('button')
      el.className='inline-flex h-9 cursor-pointer items-center gap-1 rounded-md border border-[#845364] bg-[#38212b] px-2.5 text-sm text-[#ffe7ef] transition-colors hover:border-[#ffa8bc] focus-visible:outline-2 focus-visible:outline-[#ffa8bc]'
      el.type='button'
      el.textContent=id+' ×'
      el.title=el.ariaLabel='Remove '+shots.get(id).title
      el.onclick=()=>toggle(id)
      chips.append(el)
    }
    if(!count){
      const el=document.createElement('span')
      el.className='text-base text-[#efced8]'
      el.textContent='Start with a preset or build your own.'
      chips.append(el)
    }
    for(const el of document.querySelectorAll('[data-add]')){
      const id=el.dataset.add, added=selected.includes(id)
      el.setAttribute('aria-pressed',String(added))
      el.title=el.ariaLabel=(added?'Remove ':'Add ')+shots.get(id).title+(added?' from mix':' to mix')
    }
    message.textContent=count?'Select a scene to remove it. Add it again to move it to the end.':'Use + to add scenes in playback order.'
    get('duration').textContent=count?duration(selected)+'s':''
    get('clear').disabled=get('playMix').disabled=!count
    get('export').hidden=!count
    get('cmd').textContent='node composition/finish.cjs mix '+selected.join('')
    get('copy').textContent='Copy command'
    try{localStorage.setItem(modeKey,selected.join(''))}catch{}
  }
  get('library').addEventListener('click',e=>{
    const btn=e.target.closest('button')
    if(!btn)return
    if(btn.dataset.clip)play([btn.dataset.clip])
    else if(btn.dataset.add)toggle(btn.dataset.add)
  })
  for(const el of document.querySelectorAll('[data-preset]'))el.onclick=()=>{
    selected=[...el.dataset.preset]
    paintQueue()
  }
  get('copy').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(get('cmd').textContent)
      get('copy').textContent='Copied'
    }catch{
      const range=document.createRange()
      range.selectNodeContents(get('cmd'))
      const selection=window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      get('copy').textContent='Select and copy'
    }
  }
  get('transition').onclick=sequence
  get('playMix').onclick=()=>play(selected)
  get('reset').onclick=()=>whole()
  get('uhd').onclick=()=>whole(true)
  get('clear').onclick=()=>{selected=[]; paintQueue()}
  try{selected=[...new Set(localStorage.getItem(modeKey)||'')].filter(c=>shots.has(c))}catch{}
  paintQueue()
})()
