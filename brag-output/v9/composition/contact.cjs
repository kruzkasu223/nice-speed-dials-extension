// Generate an offline player with Tailwind utilities from this project's toolchain.
const fs = require('node:fs')
const path = require('node:path')
const tw = require('tailwindcss')
const chapters = require('./chapters.json')
process.chdir(path.resolve(__dirname,'..'))
const catalog = chapters
const photos=[
 ['listing-promo-1280x600.png','Listing promo'],
 ['home-folder-1280x600.png','Home folder promo'],
 ['01-new-tab-1280x800.png','New tab'],
 ['02-save-links-1280x800.png','Save links'],
 ['03-organize-folders-1280x800.png','Organize folders'],
 ['04-customize-layout-1280x800.png','Customize layout'],
 ['05-browser-bookmarks-1280x800.png','Browser bookmarks'],
 ['listing-promo-1280x800.png','Tall promo'],
 ['home-folder-1280x800.png','Home folder settings'],
 ['alternates/03-folder-icons-1280x800.png','Folder icons'],
 ['alternates/04-themes-1280x800.png','Themes'],
 ['small-promo-440x280.png','Small promo'],
 ['marquee-promo-1400x560.png','Marquee'],
 ['buy-me-a-coffee-cover-1600x400.jpg','Buy Me a Coffee'],
 ['trailer-poster-3840x2160.jpg','Film poster'],
 ['store-icon-128x128.png','Store icon']
]
const view = 'cursor-pointer rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffabc1]'
const quiet = view+' border border-[#58404a] px-3 py-2 text-sm hover:bg-white/10'
const small = 'font-mono text-[11px] uppercase tracking-widest text-[#e4adb9]'
const play = '<svg aria-hidden="true" focusable="false" width="13" height="14" viewBox="0 0 13 14" fill="currentColor"><path d="M1 1v12l11-6z"/></svg>'
const plus = '<svg aria-hidden="true" focusable="false" width="17" height="17" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.5"><path d="M2 8h12M8 2v12"/></svg>'
function row(c){
 const img='demos/stills/'+c.id+'.jpg'
 const video='demos/'+c.id.toLowerCase()+'-'+c.file+'.mp4'
 return `<li class="flex items-center gap-1 rounded-lg p-1 transition-colors hover:bg-white/5 data-[current=true]:bg-[#462736]" data-scene="${c.id}">
  <button class="flex min-w-0 flex-1 items-center gap-2 px-1.5 py-1 text-left ${view}" type="button" data-clip="${c.id}" data-file="${video}" data-still="${img}" data-look="${c.look}" data-caption="${c.action}" data-at="${c.at}" data-seconds="${c.seconds}" aria-label="Preview ${c.id}, ${c.name}" title="${c.action}">
    <span class="w-3 shrink-0 font-mono text-xs text-[#f1a6ba]">${c.id}</span>
    <img src="${img}" alt="" class="aspect-video w-20 shrink-0 rounded-sm object-cover sm:w-[86px]" width="832" height="468">
    <span class="pl-0.5"><span class="block text-[15px] font-bold leading-tight tracking-[-0.025em] text-[#fff3e7]" data-title>${c.name}</span>
      <span class="mt-1 block text-xs leading-tight text-[#cdafb9]">${c.seconds}s · ${c.look}</span></span>
  </button>
  <button class="group mr-0.5 grid size-10 shrink-0 place-items-center rounded-full ${view} text-[#f5b2c4] hover:bg-[#ffe2ed]/15 aria-pressed:bg-[#ffc4d3] aria-pressed:text-[#28141e]" aria-label="Add ${c.name} to mix" aria-pressed="false" data-add="${c.id}" type="button"><span class="transition-transform group-aria-pressed:rotate-45">${plus}</span></button>
 </li>`
}
function photo([file,label]){
  const dim=file.match(/(\d+)x(\d+)/).slice(1)
  const special=+dim[0]<400?'h-20 w-20':'h-full w-full'
  return `<a href="images/${file}" target="_blank" class="group block ${view}">
  <div class="grid aspect-[8/5] place-items-center overflow-hidden rounded-lg border border-white/10 bg-[#2e2026]"><img class="${special} object-contain" width="${dim[0]}" height="${dim[1]}" src="images/${file}" loading="lazy" alt="${label}"></div>
  <div class="mt-2 flex flex-wrap items-baseline justify-between gap-x-2 text-sm group-hover:text-[#ffa8bc]"><span>${label}</span><span class="font-mono text-[11px] text-[#cdafb9]">${dim.join(' × ')}</span></div></a>`
}
const link4k=fs.existsSync('nice-speed-dials-v9-4k.mp4')?'<a href="nice-speed-dials-v9-4k.mp4" class="font-bold text-[#ffa8bc] hover:underline" download title="88-second release film">Save 4K ↓</a>':''
const doc=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="referrer" content="no-referrer">
<link rel="icon" href="images/store-icon-128x128.png">
<title>Nice Speed Dials · Film room</title>
<style>/* TW */</style>
<script>
for(const [name,file,weight] of [['Sans','dm-sans-500',500],['Sans','dm-sans-750',700],['Book','instrument',400],['Italic','instrument-italic',400]]){
 const face=new FontFace(name,'url(composition/fonts/'+file+'.ttf)',{weight:String(weight)})
 document.fonts.add(face)
 face.load().catch(()=>{})
}
</script>
</head>
<body class="min-h-screen bg-[#170f14] font-[Sans] font-medium text-[#fff3e7] antialiased selection:bg-[#ffd3dd] selection:text-[#201117]">
<div class="mx-auto max-w-[1550px] px-4 pt-3 pb-12 sm:px-8 lg:px-11">
  <header class="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 py-4">
    <div class="flex items-center gap-2.5">
       <img src="composition/assets/logo.png" alt="" class="size-8 rounded-md">
       <h1 class="text-xl font-bold tracking-[-0.045em]">Nice Speed Dials</h1>
       <span class="hidden border-l border-white/20 pl-3 sm:block ${small}">Film room</span>
    </div>
    <nav class="flex items-center gap-3 text-sm text-[#efccd4] sm:gap-6" aria-label="Files">
      <a href="#images" class="hover:underline">Images</a>
      <a href="README.md" class="hover:underline">Edit notes ↗</a>
      <a id="save" href="nice-speed-dials-v9-preview.mp4" class="font-bold text-[#ffa8bc] hover:underline" download>Save HD ↓</a>
      ${link4k}
    </nav>
  </header>
  <main>
  <div class="mt-6 grid gap-7 lg:grid-cols-[minmax(0,1fr)_370px] xl:gap-10">
    <section class="min-w-0" aria-label="Player and selection">
      <div class="relative overflow-hidden rounded-xl border border-white/10 bg-black shadow-2xl">
       <video id="player" class="block aspect-video w-full" src="nice-speed-dials-v9-preview.mp4" poster="images/trailer-poster-3840x2160.jpg" controls playsinline preload="metadata" aria-label="Nice Speed Dials v9 film">
         <a href="nice-speed-dials-v9-preview.mp4">Watch the full preview</a>
       </video>
      </div>
      <div class="mt-5 flex flex-col items-start justify-between gap-3 sm:flex-row">
        <div class="min-w-0 flex-1">
         <p id="meta" class="${small}">Full preview &nbsp; / &nbsp; 1m 28s</p>
         <h2 class="mt-1 font-[Book] text-4xl leading-none tracking-tight sm:text-5xl" id="current">The 88-second film</h2>
         <p class="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#d7bac2]" id="info" aria-live="polite">Play the film, watch a single chapter or pick scenes for a shorter cut.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
        <button id="reset" type="button" class="${quiet} inline-flex items-center gap-2">${play} Play in HD</button>
        <button id="uhd" type="button" class="${quiet} inline-flex items-center gap-2" ${link4k?'':'hidden'}>${play} Play in 4K</button>
        </div>
      </div>
      <div id="mix" class="mt-6 border-t border-white/15 pt-5">
       <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-baseline gap-2.5"><h2 class="text-xl font-bold tracking-[-0.035em]">Your mix</h2><span id="duration" class="${small}" aria-live="polite"></span></div>
        <button type="button" class="inline-flex items-center gap-2 bg-[#ffafc2] px-4 py-2 text-sm font-bold text-[#26171d] hover:bg-[#ffc4d2] disabled:cursor-default disabled:opacity-40 ${view}" disabled id="playMix">${play} Play mix</button>
       </div>
       <div class="mt-2 flex min-h-11 flex-wrap items-center gap-1.5" id="queue"></div>
       <p id="message" class="min-h-5 text-sm text-[#d7bac2]" role="status">Use + to add scenes in playback order.</p>
       <div class="mt-3 flex flex-wrap gap-2">
        <button type="button" class="${quiet}" data-preset="ADEGJK">50s overview</button>
        <button type="button" class="${quiet}" data-preset="ACDEGIJK">66s with reviews</button>
        <button type="button" class="${quiet}" data-preset="ABCDEFGHIJK">Full sequence</button>
        <button type="button" class="${view} px-2 py-1 text-sm text-[#ffabc1] underline-offset-4 hover:underline disabled:opacity-40" id="clear">Clear</button>
       </div>
       <details class="mt-4 text-sm text-[#d7bac2]" id="export" hidden>
        <summary class="cursor-pointer text-[#ffb0c3] hover:underline">Export this sequence</summary>
        <p class="mt-2">Run this command from <code>brag-output/v9</code> with Node and FFmpeg installed. The MP4 and its English captions will appear in this folder.</p>
        <div class="mt-2 flex flex-wrap items-center gap-3"><code id="cmd" class="select-all break-all font-mono text-[13px] text-[#fff3e7]"></code><button class="${quiet}" type="button" id="copy">Copy command</button></div>
       </details>
      </div>
    </section>
    <aside class="min-w-0 self-start lg:sticky lg:top-4" aria-label="Chapters">
      <div class="mb-3 flex items-center justify-between gap-2">
        <h2 class="font-[Book] text-4xl tracking-tight">Choose a <span class="font-[Italic] text-[#ffa8bc]">scene.</span></h2>
        <a class="${small} underline-offset-4 hover:underline" href="demos/contact-sheet.jpg" target="_blank" title="See the film and both review cards on one page">Contact sheet ↗</a>
      </div>
      <button type="button" class="${quiet} mb-3 inline-flex w-full items-center justify-center gap-2 text-[#ffbfd0]" id="transition">${play} Watch D + E together · 18s</button>
      <div class="lg:max-h-[min(76vh,850px)] lg:overflow-y-auto lg:pr-2 lg:[scrollbar-color:#803c52_transparent]">
        <ol id="library" class="space-y-0.5" aria-label="Film chapters">${catalog.map(row).join('')}</ol>
      </div>
    </aside>
  </div>
  <section id="images" class="mt-12 scroll-mt-5 border-t border-white/15 pt-8">
    <div class="mb-6 flex flex-wrap items-end justify-between gap-3"><div>
      <h2 class="font-[Book] text-5xl tracking-tight">Release <span class="font-[Italic] text-[#ffa8bc]">images.</span></h2>
      <p class="mt-2 text-sm text-[#d7bac2]">Home folder graphics, five store screenshots, two alternates and campaign artwork. Select an image to open the original.</p>
    </div><a class="${quiet}" href="images.zip" download>Save all images ↓</a></div>
    <div class="grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">${photos.map(photo).join('')}</div>
  </section>
  </main>
  <footer class="mt-10 flex flex-wrap justify-between gap-4 border-t border-white/15 pt-6 text-sm text-[#cfafb9]">
    <p>Blood + Bloodshot · 60 fps · Original score · <a href="nice-speed-dials-v9.en.vtt" class="hover:underline" download>English captions ↓</a></p>
    <a class="font-bold text-[#ffa8bc] hover:underline" href="nice-speed-dials-v9-press-kit.zip" download>Save films, images and copy ↓</a>
    <a class="text-[#ffa8bc] hover:underline" href="#player">Back to the film ↑</a>
  </footer>
</div>
<script type="application/json" id="timed">${JSON.stringify(require('./captions.cjs').cues)}</script>
<script>
/* PLAYER */
</script>
</body></html>`
async function generate(){
 const markup=doc.replace('/* PLAYER */',()=>fs.readFileSync('composition/player.js','utf8'))
 const classes=[...markup.matchAll(/(?:class=|className\s*=\s*)["']([^"']+)["']/g)].flatMap(m=>m[1].split(/\s+/))
 const base=['theme','preflight','utilities'].map(x=>fs.readFileSync(require.resolve('tailwindcss/'+x+'.css'),'utf8')).join('\n')
 const compiler=await tw.compile(base)
 fs.writeFileSync('index.html',markup.replace('/* TW */',()=>compiler.build([...new Set(classes)])))
}
generate().catch(e=>{console.error(e);process.exitCode=1})
