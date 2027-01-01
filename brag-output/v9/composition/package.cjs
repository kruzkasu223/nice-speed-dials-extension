// Only named public files can enter either ZIP. Never walk the working directory.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const images = [
  '01-new-tab-1280x800.png', '02-save-links-1280x800.png',
  '03-organize-folders-1280x800.png', '04-customize-layout-1280x800.png',
  '05-browser-bookmarks-1280x800.png', 'home-folder-1280x600.png',
  'home-folder-1280x800.png', 'alternates/03-folder-icons-1280x800.png',
  'alternates/04-themes-1280x800.png', 'listing-promo-1280x600.png',
  'listing-promo-1280x800.png', 'small-promo-440x280.png',
  'marquee-promo-1400x560.png', 'store-icon-128x128.png',
  'buy-me-a-coffee-cover-1600x400.jpg', 'trailer-poster-3840x2160.jpg'
].map(f=>'images/'+f)
const kit = [
  'nice-speed-dials-v9-4k.mp4', 'nice-speed-dials-v9-preview.mp4',
  'nice-speed-dials-v9.en.vtt', 'share-copy.txt', ...images
]
const archives = {'images.zip':images,'nice-speed-dials-v9-press-kit.zip':kit}
function verifyArchive(file,expected) {
  const contents=execFileSync('unzip',['-Z1',file],{encoding:'utf8'}).trimEnd().split('\n')
  assert.deepEqual(contents.sort(),[...expected].sort(),file)
  for (const name of expected) {
    const size=fs.statSync(name).size
    assert.equal(fs.realpathSync(name),path.resolve(name),'Unexpected link '+name)
    const packed=execFileSync('unzip',['-p',file,name],{maxBuffer:size+1024})
    assert.ok(packed.equals(fs.readFileSync(name)),file+' differs from '+name)
  }
}
if(require.main===module){
  process.chdir(path.resolve(__dirname,'..'))
  fs.mkdirSync('.work',{recursive:true})
  const tmp=fs.mkdtempSync('.work/pack-')
  try {
    for(const [file,names] of Object.entries(archives)){
      if(process.argv.includes('--images') && names!==images)continue
      const dest=path.join(tmp,file)
      execFileSync('zip',['-q','-X','-0',dest,...names])
      verifyArchive(dest,names)
      fs.renameSync(dest,file)
      console.log('Verified '+names.length+' files in '+file)
    }
  } finally { fs.rmSync(tmp,{recursive:true,force:true}) }
}
module.exports={archives,verifyArchive,images}
