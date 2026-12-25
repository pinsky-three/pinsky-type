// Native vectors for the signature, specimen and circular proofs. Run after build.py.
const fs=require('fs'), {execFileSync:run}=require('child_process')
process.chdir(__dirname+'/..')
const glyphs=JSON.parse(fs.readFileSync('source/glyphs.json','utf8'))
const ink='#111110',paper='#f6f5f0',orange='#fb651a'
function read(f){return fs.readFileSync('artwork/'+f+'.svg','utf8').replace(/^<svg[^>]+>|<\/svg>$/g,'')}
function group(x,y,z,content){return `<g transform="translate(${x} ${y}) scale(${z})">${content}</g>`}
function r(x,y,w,h,c){return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`}
function l(t,x,y,h,fill,anchor='start',weight=500){
 return `<text x="${x}" y="${y}" font-family="Helvetica Neue,Helvetica,sans-serif" font-size="${h}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}">${t}</text>`
}
function word(t,x,y,height,fg,labels=false){
 const scale=height/984; let str='',dx=0
 for(const c of t){
   const [advance,bars]=glyphs.Regular[c]
   bars.forEach(([a,b,w,h],i)=>{str+=r(x+(dx+a)*scale,y+b*scale,w*scale,h*scale,labels&&((c==='S'&&[1,2].includes(i))||(c==='Y'&&i===1))?orange:fg)})
   if(labels)str+=l(c,x+(dx+advance/2)*scale,y+height+43,21,paper,'middle')
   dx+=advance
 }
 return str
}
function proof(name,x,y,w,key){
 return `<clipPath id="c${key}"><circle cx="${x}" cy="${y}" r="${w/2}"/></clipPath><g clip-path="url(#c${key})">${group(x-w/2,y-w/2,w/1024,read(name))}</g>`
}
function write(name,w,h,data){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${data}</svg>`
 fs.writeFileSync(name+'.svg',svg);run('rsvg-convert',[name+'.svg','-o',name+'.png'])
}
for(const name of ['profile','profile-wide','profile-orange'])run('rsvg-convert',['artwork/'+name+'.svg','-o','artwork/'+name+'.png'])
let board=r(0,0,1392,1128,ink)+l('Pinsky Vertical',54,66,35,paper,'start',600)+l('Regular',1338,65,23,paper,'end')
board+=word('PINSKY',38,117,302,paper,true)
board+=group(1039,118,300/1024,read('profile').replace(/<rect x="0" y="0" width="1024" height="1024" fill="[^"]+"\/>/,''))
board+=l('Tall',1189,462,21,paper,'middle')
board+=r(0,516,1392,612,paper)
let lines=['ABCDEFGHIJKLMN','ÑOPQRSTUVWXYZ','abcdefghijklmn','ñopqrstuvwxyz','0123456789¿?¡!']
for (const [j,t] of lines.entries()){
 for(const [i,c] of [...t].entries()){
 const center=85+94*i,y=556+j*111
 const [advance]=glyphs.Regular[c],size=j>=2&&j<=3?52:56
 board+=word(c,center-advance*size/1968,y,size,ink)
 board+=l(c,center,y+83,18,ink,'middle')
 }
}
write('specimen',1392,1128,board)
let test=r(0,0,1050,420,'#292929')
;['profile','profile-orange','profile-wide'].forEach((name,i)=>{
 const x=175+350*i
 test+=proof(name,x,166,268,i)+proof(name,x-64,352,80,i+4)+proof(name,x+20,352,40,i+8)+proof(name,x+80,352,24,i+12)
})
write('artwork/crops',1050,420,test)
