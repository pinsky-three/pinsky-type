const fs=require('fs'),esbuild=require('esbuild')
process.chdir(__dirname)
const root='../../youtube/vertical/'
const data=p=>fs.readFileSync(p).toString('base64')
const names={preview:'preview.png',mobile:'mobile.png',full:'upload/banner.png','full-exp':'optional/banner-exp.png','preview-exp':'preview-exp.png','mobile-exp':'mobile-exp.png',profile:'upload/profile.png',water:'upload/watermark.png'}
const images=Object.fromEntries(Object.entries(names).map(([k,p])=>[k,'data:image/png;base64,'+data(root+p)]))
const logo=fs.readFileSync(root+'source/profile.svg','utf8').replace('0 0 1024 1024','100 368 824 288').replace('width="1024" height="1024"','width="824" height="288"')
const bundle=esbuild.buildSync({entryPoints:['src/app.mjs'],bundle:true,minify:true,format:'iife',write:false}).outputFiles[0].text
const page=fs.readFileSync('src/page.html','utf8').replace('%LOGO%',logo).replace('%FONT%',data('src/dm-sans.woff2'))
for(const [target,yt] of [['index.html',false],[root+'compare.html',true]]){
 const code='window.showChannel='+yt+';window.images='+JSON.stringify(images)+';'+bundle
 fs.writeFileSync(target,page.replace('%SCRIPT%',()=>code.replace(/<\/script/gi,'<\\/script')))
}
