// Run from v9. A disposable profile and local favicon responses keep the take reproducible.
const { chromium } = require('playwright')
const fs = require('node:fs')
const {execFileSync} = require('node:child_process')
const path = require('node:path')
const root = path.resolve('../../.output/chrome-mv3')
const out = path.resolve(process.env.CAPTURE_DIR || 'composition/assets')
fs.mkdirSync(out,{recursive:true})
fs.mkdirSync('.work',{recursive:true})
const languages = require('./languages.json')
const {sites,docs} = require('./demo-sites.cjs')
const manifest = require(root+'/manifest.json')
// The local build still carries v8 store metadata. Test the actual layout and controls.
if (!manifest.chrome_url_overrides?.newtab || manifest.name!=='Nice Speed Dials') throw Error('Use the local Nice Speed Dials build')
const shell=fs.readdirSync(root+'/chunks').filter(x=>x.startsWith('newtab-')&&x.endsWith('.js')).map(f=>fs.readFileSync(root+'/chunks/'+f,'utf8')).join(' ')
if(!shell.includes('max-w-[min(18rem,80vw)]')||!shell.includes('[grid-area:1/1]'))throw Error('The current breadcrumb / toolbar fixes are missing from this build')
async function capture(){
 const ext = await chromium.launchPersistentContext('',{
   executablePath:process.env.CHROMIUM_PATH, channel:'chromium',headless:true,
   locale:'en-US',viewport:{width:960,height:600},deviceScaleFactor:2,
   args:['--disable-extensions-except='+root,'--load-extension='+root,'--disable-background-networking']
 })
 try{
  const bg = ext.serviceWorkers()[0] || await ext.waitForEvent('serviceworker',{timeout:8000})
  const ui = new URL('newtab.html',bg.url()).href
  const page = await ext.newPage()
  page.setDefaultTimeout(4500)
  const wait = ms=>page.waitForTimeout(ms)
  const size = (width,height)=>page.setViewportSize({width,height})
  const capture = async(name,clip)=>{await wait(365);await page.screenshot({path:out+'/'+name+'.png',clip,caret:'hide',animations:'disabled'});console.log(name)}
  const btn = name=>page.getByRole('button',{name,exact:true})
  const click = name=>btn(name).click()
  const tab = name=>page.getByRole('tab',{name,exact:true}).click()
  const set = values=>bg.evaluate(data=>chrome.storage.local.set(data),values)
  const esc = async()=>{await page.keyboard.press('Escape');await wait(350)}
  const grid = name=>page.locator('[data-dial-id]').filter({has:page.getByText(name,{exact:true})}).first()
  const action = async(name,op)=>{
    await grid(name).hover()
    await click('Actions for '+name)
    if(op) await page.getByRole('menuitem',{name:op,exact:true}).click()
  }
  const daily = await bg.evaluate(async({sites,docs})=>{
    const tree=(await chrome.bookmarks.getTree())[0]
    const bar=tree.children.find(f=>f.folderType==='bookmarks-bar')||tree.children[0]
    const folder=(parentId,title)=>chrome.bookmarks.create({parentId,title})
    const insert=async (parentId,names)=>{for(const key of names){
      const [title,domain]=sites[key]
      await chrome.bookmarks.create({parentId,title,url:'https://'+domain+'/'})
    }}
    const name='NICE_SPEED_DIALS_BOOKMARKS_[DO_NOT_DELETE]'
    const home=(await chrome.bookmarks.search({title:name}))[0]||await folder(bar.id,name)
    const daily=await folder(bar.id,'Development')
    const folderIcons={},folderLayouts={}
    for(const parent of [home,daily]){
      const work=await folder(parent.id,'Work')
      const read=await folder(parent.id,'Reading')
      const ref=await folder(parent.id,'Reference')
      await insert(parent.id,['solid','wxt','tw','vite','ark','lucide'])
      if(parent.id===home.id) await insert(home.id,['arch','mdn','kruz'])
      else await insert(parent.id,['mdn'])
      const dev=await folder(work.id,'Dev docs')
      await insert(work.id,['wxt','ts','lucide'])
      await insert(dev.id,docs)
      Object.assign(folderIcons,{[work.id]:'BriefcaseBusiness',[read.id]:'BookOpen',[ref.id]:'LibraryBig',[dev.id]:'CodeXml'})
      Object.assign(folderLayouts,{[work.id]:{columns:2},[dev.id]:{columns:3}})
    }
    await chrome.storage.local.set({darkMode:true,gridColumns:4,dialSize:136,dialRadius:'2xl',dialTextSize:16,folderIcons,folderLayouts})
    return daily.id
  },{sites,docs})
  // Seed Chromium's favicon cache without loading any live demo site.
  await ext.route(/^https?:/,async route=>{
    const url = new URL(route.request().url())
    const file = 'composition/icons/'+url.hostname+'.png'
    if (!fs.existsSync(file)) return route.abort()
    if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<link rel="icon" sizes="64x64" href="/icon.png">Demo'})
    return route.fulfill({contentType:'image/png',path:file})
  })
  for(const [,url] of Object.values(sites)){
    await page.goto('https://'+url+'/')
    await wait(150)
  }
  await page.goto(ui)
  await btn('Open Work folder').waitFor()
  await wait(550)
  if(!process.env.LANGUAGES_ONLY)await capture('home')
  if(await page.locator('[data-monogram]').count())throw Error('Check icon cache')
  const clean = async()=>{await page.mouse.move(8,8);await wait(220)}
  const fresh = async()=>{await page.goto(ui);await page.locator('[data-dial-id]').first().waitFor();if(await btn("Home").isVisible())await click("Home");await clean()}
  const inspect = async name => {
    const boxes = await page.evaluate(()=>Array.from(document.querySelectorAll('[data-dial-id], [data-scope="dialog"][data-part="content"],[role="menu"],[role="option"],[role="combobox"],[data-folder-id],[role="alert"],[role="status"],[data-part="root"][data-scope="toast"],[data-scope="tabs"][data-part="content"]:not([hidden]),[aria-label="Choose folder"],[aria-label="Undo"]'),el=>{
      const {x,y,width,height}=el.getBoundingClientRect()
      return [el.getAttribute('role') || el.tagName,el.innerText.slice(0,22),x,y,width,height]
    }))
    fs.writeFileSync('.work/'+name+'.json',JSON.stringify(boxes))
  }
  const fill = async (title,url)=>{
    await page.locator('input[name="title"]').fill(title)
    await page.locator('input[name="url"]').fill('https://'+url+'/')
  }
  if(process.env.LANGUAGES_ONLY){
    await size(1050,750)
    await click('Open settings')
    await clean()
    await click('Choose folder')
    await page.locator('[data-folder-id="'+daily+'"]').click()
    await clean()
    await captureLanguages()
    return
  }
  // A. Enter actual folders on a 16:9 new tab. No browser chrome is composited here.
  await size(960,540)
  await clean()
  for (const [stage,name] of [['tab-home',null],['tab-work','Work'],['tab-docs','Dev docs']]){
    if(name) await click('Open '+name+' folder')
    await clean()
    await capture(stage)
    await inspect(stage)
  }
  await esc()
  await esc()
  await size(960,600)
  await clean()
  await page.keyboard.press("a")
  await capture("add")
  console.log("Folder",await btn("Folder").boundingBox())
  await click("Folder")
  await clean()
  await capture("new-folder")
  for(const [i,value] of ["D","De","Des","Design"].entries()){
    await page.locator('input[name="title"]').fill(value)
    await capture("design-"+i)
  }
  const gallery=btn('Album')
  await gallery.waitFor({state:'attached',timeout:2000})
  console.log("Album",await gallery.boundingBox())
  await gallery.click()
  await clean()
  await capture('album')
  await esc()
  await clean()
  // Every link in Home corresponds to a v7 demo site.
  await inspect('home')
  for(const name of ['Work','Reading','Reference','SolidJS','WXT','Tailwind CSS','Vite','Ark UI','Lucide','ArchWiki','MDN Docs','kruz.me']){
    await grid(name).screenshot({path:out+'/tile-'+name.split(' ')[0]+'.png',animations:'disabled'})
  }
  // A short keyboard example. Type the nested folder name, then enter it.
  await page.keyboard.press('/')
  const barfield=page.getByRole('combobox')
  await barfield.waitFor()
  const terms=['','d','de','dev','dev d','dev do','dev doc','dev docs']
  for (const [i,term] of terms.entries()){
    await barfield.fill(term)
    await capture('path-'+i,{x:420,y:0,width:540,height:282})
  }
  await inspect('search')
  await page.keyboard.press('Enter')
  await btn('Open Dev docs folder').waitFor({state:'hidden'})
  await page.getByRole('link',{name:'Open MDN Docs'}).waitFor()
  await capture('docs')
  await inspect('docs')
  await esc()
  await capture('work')
  await grid('Dev docs').screenshot({path:out+'/dev-code.png',animations:'disabled'})
  await action('Dev docs')
  await page.getByRole('menuitem',{name:'Open all in new tabs',exact:true}).hover()
  await capture('menu')
  await inspect('menu')
  await esc()
  await clean()
  // C. Change Home to a second, pre-existing collection. No bookmark imports.
  await fresh()
  await size(1050,750)
  await click('Open settings')
  await clean()
  await click('Choose folder')
  await page.locator('[data-folder-id="'+daily+'"]').waitFor()
  await page.locator('[data-folder-id="'+daily+'"]').hover()
  await capture('choose')
  // Dedicated Home folder image with the whole picker and its warning.
  await page.locator('[data-folder-id="'+daily+'"]').waitFor({state:'visible'})
  await capture('home-panel',{x:434,y:103,width:444,height:458})
  await inspect('choose')
  await page.locator('[data-folder-id="'+daily+'"]').click()
  await clean()
  await capture('chosen')
  await click('Close settings')
  await size(960,600)
  await fresh()
  await capture('daily')
  await inspect('daily')
  // D. Stage the result of Add to Speed Dials and then add the direct link.
  // Both destinations must be new in the entire Home subtree, including Dev docs.
  await bg.evaluate(async({daily,sites})=>{
    const branch=(await chrome.bookmarks.getSubTree(daily))[0]
    const contains=(node,url)=>node.url===url||node.children?.some(k=>contains(k,url))
    for(const key of ['arch','kruz']){
      if(contains(branch,'https://'+sites[key][1]+'/')) throw Error('Example already in Home')
    }
    await chrome.bookmarks.create({parentId:daily,title:sites.arch[0],url:'https://'+sites.arch[1]+'/'})
  },{daily,sites})
  await clean()
  await page.getByRole('link',{name:'Open ArchWiki'}).waitFor()
  await fresh()
  await page.keyboard.press('a')
  await fill('kruz.me','kruz.me')
  await capture('ready')
  await click('Add speed dial')
  await clean()
  await page.getByRole('link',{name:'Open kruz.me'}).waitFor()
  await fresh()
  // E. Move the same saved address into the existing Work folder.
  const from=await grid('kruz.me').boundingBox(), to=await grid('Work').boundingBox()
  const mouse=page.mouse
  await mouse.move(from.x+68,from.y+68)
  await mouse.down()
  await mouse.move(from.x+60,from.y+46,{steps:7})
  await wait(120)
  await mouse.move(to.x+68,to.y+68,{steps:24})
  await wait(330)
  await capture('drag')
  await mouse.up()
  await clean()
  await capture('moved')
  await click('Open Work folder')
  await page.getByRole('link',{name:'Open kruz.me'}).waitFor()
  await clean()
  await capture('inside')
  await inspect('inside')
  // The Work menu occupies almost seven device pixels per CSS pixel in the 4K close-up.
  // Restrict this pass to the visible center, leaving the full window and toolbar at 2×.
  const detail=await ext.newCDPSession(page)
  const setScale=deviceScaleFactor=>detail.send('Emulation.setDeviceMetricsOverride',{width:960,height:600,deviceScaleFactor,mobile:false})
  const center=async name=>{
    await page.evaluate(()=>document.fonts.ready)
    await wait(365)
    const {data}=await detail.send('Page.captureScreenshot',{format:'png',fromSurface:true,
      clip:{x:297,y:75,width:366,height:520,scale:1}})
    const png=Buffer.from(data,'base64')
    if(png.readUInt32BE(16)!==2562 || png.readUInt32BE(20)!==3640)throw Error('Check the Work close-up resolution')
    fs.writeFileSync(out+'/'+name+'.png',png)
    console.log(name)
  }
  await setScale(7)
  await center('inside-detail')
  await grid('Dev docs').hover()
  await center('inside-hover')
  await action('Dev docs')
  await center('inside-menu')
  await inspect('inside-menu')
  await page.getByRole('menuitem',{name:'Open all in new tabs',exact:true}).hover()
  await center('inside-command')
  await esc()
  await setScale(2)
  await detail.detach()
  // Preserve the real nested folder while we capture the grid controls.
  await click('Open Dev docs folder')
  await clean()
  await size(1050,750)
  await click('Open settings')
  await tab('Layout')
  await clean()
  await capture('docs-layout')
  await capture('layout')
  await set({responsiveGrid:true})
  await capture('layout-fit')
  await set({foldersFirst:true})
  await capture('layout-group')
  await set({foldersFirst:false})
  await click('Close settings')
  await clean()
  // G and H. Same six sites across window sizes, themes and languages.
  await size(1600,720)
  await set({responsiveGrid:true})
  await size(420,600)
  await capture("narrow")
  await inspect("narrow")
  const navBox=await btn('Open settings').boundingBox(), here=await btn('Dev docs').boundingBox()
  if(!navBox||!here||Math.abs(navBox.y-here.y)>10||!await btn('Dev docs').evaluate(el=>el.scrollWidth<=el.clientWidth+1))throw Error('Breadcrumb or toolbar not aligned')
  await size(1600,720)
  await set({darkMode:false, mainBackgroundColor:{preset:'Aqua'},dialRadius:'4xl',dialSize:156,dialTextSize:18})
  await capture('aqua')
  await set({mainBackgroundColor:{preset:'Violet'},dialRadius:'none',dialSize:132,dialTextSize:14})
  await capture('violet')
  await set({mainBackgroundColor:{preset:'Original'},darkMode:true,dialRadius:'lg',dialSize:156,dialTextSize:16})
  await capture('plum')
  const wallpaper='data:image/jpeg;base64,'+fs.readFileSync('composition/assets/folds.jpg').toString('base64')
  await set({mainBackgroundImage:wallpaper,mainTextColor:'#FFFFFF',dimming:28,blur:0,dialRadius:'3xl'})
  await capture('wallpaper')
  await set({dimming:42,blur:9,showSpeedDialTitles:false,showSettingsButton:false,showAddNewButton:false,showSearch:false})
  await capture('blur')
  await set({showSettingsButton:true,showAddNewButton:true,showSearch:true,showSpeedDialTitles:true})
  await size(1050,750)
  await click('Open settings')
  await tab('Appearance')
  await clean()
  await page.getByRole('slider',{name:'Background blur'}).scrollIntoViewIfNeeded()
  await capture('effects')
  await tab('General')
  await captureLanguages()
  console.log('OK')
  async function captureLanguages(){
    const locales=fs.readdirSync(path.join(root,'_locales')).filter(l=>fs.existsSync(path.join(root,'_locales',l,'messages.json')))
    if(locales.length!==languages.length || languages.some(l=>!locales.includes(l)))throw Error('The film must show every packed language exactly once')
    // The General drawer stays in frame while the real extension changes locale.
    // Capture at 5× so the 4K frame can show the native text without upscaling.
    const field=page.locator('[data-slot="select-trigger"]').first()
    const drawer=await ext.newCDPSession(page)
    const scale=5
    await drawer.send('Emulation.setDeviceMetricsOverride',{width:1050,height:750,deviceScaleFactor:scale,mobile:false})
    await clean()
    const selections=new Set()
    for (const lang of [...languages,'auto']){
      const automatic=lang==='auto'
      await set({language:automatic?'':lang})
      await page.waitForFunction(code=>document.documentElement.lang===code.replace('_','-'),automatic?'en':lang)
      await page.evaluate(()=>document.fonts.ready)
      await wait(180)
      const box=await field.boundingBox()
      const value=(await field.innerText()).trim()
      const general=await field.locator('xpath=ancestor::*[@role="tabpanel"][1]').locator('h3').first().boundingBox()
      if(!box || !general || box.width!==398 || box.height!==38 || !value)throw Error('Missing language selector for '+lang)
      if(selections.has(value))throw Error('The selector did not update for '+lang)
      selections.add(value)
      const offset=box.y-general.y
      if(offset!==284 && offset!==304)throw Error('Check General drawer spacing for '+lang)
      const padding=304-offset
      // Center on the field, including the right-to-left layout. Keep a third
      // line of blank space below two-line Home notes so the control stays put.
      const clip={x:box.x-21,y:general.y-8,width:440,height:372-padding,scale:1}
      const {data}=await drawer.send('Page.captureScreenshot',{format:'png',fromSurface:true,clip})
      const png=Buffer.from(data,'base64')
      if(png.readUInt32BE(16)!==440*scale || png.readUInt32BE(20)!==clip.height*scale)throw Error('Check the drawer resolution')
      const dest=out+'/locale-'+lang+'.png'
      const gap=padding?['-background','#151315','-splice','0x'+(padding*scale)+'+0+'+(232*scale)]:[]
      execFileSync('magick',['png:-',...gap,'-strip','PNG24:'+dest],{input:png})
      console.log(lang,value,box.x,box.y,padding)
    }
    await drawer.detach()
  }
 } finally {await ext.close()}
}
capture().catch(e=>{console.error(e);process.exitCode=1})
