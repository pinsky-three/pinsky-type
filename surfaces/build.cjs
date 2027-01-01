const fs=require('node:fs')
const esbuild=require('esbuild')
process.chdir(__dirname)

const bundle=esbuild.buildSync({
 entryPoints:['src/app.mjs'],bundle:true,minify:true,format:'iife',write:false
}).outputFiles[0].text
const page=fs.readFileSync('src/page.html','utf8')
 .replace('%NOTICES%',()=>fs.readFileSync('src/NOTICES.txt','utf8'))
 .replace('%LOGO%',fs.readFileSync('src/logo.svg','utf8'))
 .replace('%FONT%',fs.readFileSync('src/dm-sans.woff2').toString('base64'))
 .replace('%SCRIPT%',()=>bundle.replace(/<\/script/gi,'<\\/script'))
fs.writeFileSync('index.html',page)
