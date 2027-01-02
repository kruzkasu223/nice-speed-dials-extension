// English descriptions and sound cues relative to a scene's first frame.
const chapters=require('./chapters.json')
const fs=require('node:fs')
const path=require('node:path')
const cues={
 A:[[0,'[Soft pulse] Ctrl+T opens a new tab.\nBookmarks fill a grid of shortcuts.'],
    [3.95,'[Two clicks] Work opens, followed by\nthe Dev docs folder inside it.']],
 B:[[0,'A rose inlay comes into focus.\nThe camera pulls back from a key.'],
    [3.75,'[A deep click] The surrounding keys dip.'],
    [6,'Nice Speed Dials for Chrome,\nFirefox and Edge.']],
 C:[[0,'Choose a bookmark folder as Home\nin Settings, under General.'],
    [3.5,'Click + or press A on the focused tab\nto add a dial or folder.'],
    [6,'Name it Design and pick an icon.']],
 D:[[0,'Right-click the ArchWiki page and\nchoose “Add to Speed Dials”.'],
    [4,'Right-click kruz.me to save the link\nwithout opening it.']],
 E:[[0,'Drag the new kruz.me dial into Work.'],
    [3.07,'Open Work, then the menu for Dev docs.'],
    [5.57,'Choose “Open all in new tabs”.'],
    [7.9,'[Six clicks] The sites open in new tabs.']],
 F:[[0,'Press / on the focused new tab.\nType “dev docs” to find the folder.'],
    [2.68,'[Enter] The folder opens.']],
 G:[[0,'Six sites switch between themes,\nrounded corners and square ones.'],
    [3,'Add a wallpaper. Hide titles,\ndim the image or blur it.']],
 H:[[0,'Fit the grid and show folders first.'],
    [4.5,'[Quick taps] Settings cycle through\n20 languages, then return to Automatic.']],
 I:[[0,'Helen · ★★★★★\n“I just love how easy this makes bookmarks.”'],
    [4,'Tanya · ★★★★★\n“Simple, fast and does exactly\nwhat a speed dial should.”']],
 J:[[0,'Work and five sites fill the bookmark list.'],
    [2.46,'Your browser can sync these links.'],
    [4.8,'Move MDN Docs up. The grid follows.'],
    [6.5,'Your layout stays on this device.']],
 K:[[0,'The dials fold into the extension logo.'],
    [2,'Nice Speed Dials is free and open source.\nNo ads, account or analytics.'],
    [5,'[Music fades] Chrome Web Store\n4.6 stars · 40 ratings · 1,000+ users']]
}
function sequence(order){
  let start=0
  return [...order].flatMap(id=>{
    const {seconds}=chapters.find(c=>c.id===id)
    const offset=start
    start+=seconds
    return cues[id].map(([time,text],j,rows)=>[offset+time,offset+(rows[j+1]?.[0]??seconds),text])
  })
}
function timestamp(t){return new Date(Math.round(1000*t)).toISOString().slice(11,-1)}
function write(filename,order){
  const body=sequence(order).map(([a,b,text])=>timestamp(a)+' --> '+timestamp(b)+'\n'+text)
  fs.writeFileSync(path.resolve(__dirname,'..',filename),'WEBVTT\n\n'+body.join('\n\n')+'\n')
}
if(require.main===module)write('nice-speed-dials-v9.en.vtt','ABCDEFGHIJK')
module.exports={cues,sequence,write}
