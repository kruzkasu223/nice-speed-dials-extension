// Launched only inside the disposable Wayland session from capture-tabs.sh.
const {chromium}=require('playwright')
const {execFileSync}=require('node:child_process')
const {sites,docs}=require('./demo-sites.cjs')
const path=require('node:path')
const work=process.env.TAB_SESSION
if(!work||work!==process.env.XDG_RUNTIME_DIR||!process.env.WAYLAND_DISPLAY||process.env.WLR_BACKENDS!=='headless') {
  throw Error('Run composition/capture-tabs.sh to create the private display')
}
const tabs=new Map([['demo.test','New Tab'],...docs.map(id=>[sites[id][1],sites[id][0]])])
async function captureTabs(){
  const context=await chromium.launchPersistentContext(path.join(work,'profile'),{
    executablePath:process.env.CHROMIUM_PATH,headless:false,viewport:null,locale:'en-US',
    ignoreDefaultArgs:['--enable-automation'],colorScheme:'dark',
    args:['--force-device-scale-factor=3','--force-dark-mode','--no-first-run','--disable-background-networking',
      '--ozone-platform=wayland','--disable-infobars','--disable-gpu','--window-size=1250,710']
  })
  try {
    const icons=new Set()
    await context.route('**/*',async route=>{
      const {hostname,pathname}=new URL(route.request().url())
      if(!tabs.has(hostname))return route.abort()
      if(pathname==='/icon.png'){
        const icon=hostname==='demo.test'?'composition/assets/logo.png':'composition/icons/'+hostname+'.png'
        await route.fulfill({contentType:'image/png',path:icon})
        icons.add(hostname)
        return
      }
      return route.fulfill({contentType:'text/html',body:'<title>'+tabs.get(hostname)+'</title><link rel="icon" href="/icon.png"><body bgcolor="#2c2124"></body>'})
    })
    const first=context.pages()[0]
    for(const [host,title] of tabs){
      const tab=host==='demo.test'?first:await context.newPage()
      await tab.goto('https://'+host+'/'+encodeURIComponent(title))
      if(await tab.title()!==title)throw Error('Check tab '+title)
      await tab.waitForTimeout(180)
    }
    await first.bringToFront()
    await first.waitForTimeout(700)
    if(icons.size!==tabs.size||context.pages().length!==7)throw Error('Check the tab count and local favicon fixtures')
    execFileSync('grim',['-g','0,0 4140x150',path.join(work,'header.png')])
    console.log('Captured seven tabs from '+context.browser().version())
  } finally {await context.close()}
}
captureTabs().catch(e=>{console.error(e);process.exitCode=1})
