// Exercise the two animated browser interactions using isolated bookmarks and local pages.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {sites,docs}=require('./demo-sites.cjs')
const http=require('node:http')
process.chdir(path.resolve(__dirname,'..'))
const bundle=path.resolve('../../.output/chrome-mv3')
const bar=['solid','wxt','tw','vite','mdn']
const links=names=>['Work',...names.map(key=>sites[key][0])]
async function verify(){
  const served=new Set()
  const fixtures=http.createServer((req,res)=>{
    const key=docs.find(id=>req.url==='/'+sites[id][1]+'/')
    if(!key){res.writeHead(404).end();return}
    served.add(key)
    res.writeHead(200,{'Content-Type':'text/html'}).end('<title>'+sites[key][0]+'</title>')
  })
  await new Promise((resolve,reject)=>fixtures.once('error',reject).listen(0,'127.0.0.1',resolve))
  const origin='http://127.0.0.1:'+fixtures.address().port
  const address=key=>origin+'/'+sites[key][1]+'/'
  let context
  try {
    context=await chromium.launchPersistentContext('',{
      executablePath:process.env.CHROMIUM_PATH,channel:'chromium',headless:true,locale:'en-US',
      viewport:{width:960,height:600},
      args:['--disable-extensions-except='+bundle,'--load-extension='+bundle,'--disable-background-networking']
    })
    const service=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker',{timeout:10000})
    const url=new URL('newtab.html',service.url()).href
    const {home,mdn}=await service.evaluate(async ({sites,bar,docs,origin})=>{
      const bm=chrome.bookmarks
      const toolbar=(await bm.getTree())[0].children[0]
      const folder=(parentId,title)=>bm.create({parentId,title})
      const add=(parentId,key)=>bm.create({parentId,title:sites[key][0],url:origin+'/'+sites[key][1]+'/'})
      const title='NICE_SPEED_DIALS_BOOKMARKS_[DO_NOT_DELETE]'
      const root=(await bm.search({title}))[0]||await folder(toolbar.id,title)
      const work=await folder(root.id,'Work')
      const dev=await folder(work.id,'Dev docs')
      for(const id of docs)await add(dev.id,id)
      let mdn
      for(const id of bar){
        const child=await add(root.id,id)
        if(id==='mdn')mdn=child.id
      }
      await chrome.storage.local.set({gridColumns:3,dialSize:136,folderIcons:{[work.id]:'BriefcaseBusiness'}})
      return {home:root.id,mdn}
    },{sites,bar,docs,origin})
    const page=context.pages()[0]||await context.newPage()
    page.setDefaultTimeout(8000)
    await page.goto(url)
    const checkGrid=async expected=>{
      const rows=await service.evaluate(home=>chrome.bookmarks.getChildren(home),home)
      assert.deepEqual(rows.map(b=>b.title),expected)
      // The temporary profile may substitute a monogram before a favicon is cached.
      // The bookmark ID remains stable in the DOM and in the browser.
      await page.waitForFunction(ids=>{
        const dials=[...document.querySelectorAll('[data-dial-id]')]
        return dials.length===ids.length&&dials.every((el,i)=>el.dataset.dialId===ids[i])
      },rows.map(b=>b.id))
    }
    await checkGrid(links(bar))
    // J. Change the browser list only. The open extension tab must refresh on its own.
    await service.evaluate(({mdn,home})=>chrome.bookmarks.move(mdn,{parentId:home,index:3}),{mdn,home})
    await checkGrid(links(['solid','wxt','mdn','tw','vite']))
    console.log('J passed. MDN Docs moved two places and the tab followed without reloading.')
    const click=name=>page.getByRole('button',{name,exact:true}).click()
    // E. Confirm all six tabs actually open, in order, with the new tab still active.
    await click('Open Work folder')
    await page.getByRole('button',{name:'Open Dev docs folder'}).hover()
    await click('Actions for Dev docs')
    await page.getByRole('menuitem',{name:'Open all in new tabs',exact:true}).click()
    // Chromium can report about:blank as complete before the six navigations start.
    for(let i=0;i<100&&served.size<docs.length;i++)await page.waitForTimeout(50)
    await Promise.all(context.pages().filter(tab=>tab!==page).map(tab=>tab.waitForURL(/^http:/,{timeout:7000})))
    await page.waitForFunction(async n=>{
      const tabs=await chrome.tabs.query({currentWindow:true})
      return tabs.length===n+1 && tabs.every(t=>t.status==='complete')
    },docs.length)
    const tabs=await page.evaluate(async ()=>(await chrome.tabs.query({currentWindow:true})).map(t=>({id:t.id,active:t.active})))
    assert.equal(tabs.length,7)
    assert.deepEqual(tabs.map(t=>t.active),[true,false,false,false,false,false,false])
    assert.deepEqual([...served].sort(),[...docs].sort())
    const actual=context.pages().filter(p=>p!==page)
    assert.equal(actual.length,6)
    // Playwright announces background pages as each renderer attaches. Read the
    // real tab-strip index for each URL after checking the original active tab.
    const byIndex=[]
    for(const tab of actual){
      await tab.bringToFront()
      const index=await service.evaluate(async ()=>{
        const [active]=await chrome.tabs.query({active:true,lastFocusedWindow:true})
        return active.index
      })
      byIndex[index-1]=tab.url()
    }
    assert.deepEqual(byIndex,docs.map(address))
    console.log('E passed. Six local sites opened in order, with the new tab active.')
  } finally {
    fixtures.close()
    await context?.close()
  }
}
verify().catch(err=>{console.error(err);process.exitCode=1})
