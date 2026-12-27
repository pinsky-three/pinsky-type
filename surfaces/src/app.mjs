import fonts from './glyphs.json'
import {geometry,defaults,controls,modes,planar} from './geometry.mjs'
import {draw,vector} from './render.mjs'
import {paths,obj} from './export.mjs'
const $=id=>document.getElementById(id),art=$('art')
const set=(k,v)=>$(k).textContent=v
const press=(k,v)=>$(k).setAttribute('aria-pressed',v)
const maps=['sphere','torus','minimal','band','enneper','ripple','spiral','exp','mobius','flat']
const icons={
 sphere:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="5" ry="10"/><path d="M2 12h20M4 6q8 4 16 0M4 18q8-4 16 0"/>',
 torus:'<ellipse cx="12" cy="12" rx="10" ry="7"/><ellipse cx="12" cy="12" rx="5" ry="2"/>',
 minimal:'<path d="M3 3q12 9 0 18h18Q9 12 21 3ZM7 8q5 2 10 0M7 16q5-2 10 0"/>',
 band:'<path d="M2 13C2-5 22 26 22 11S2 31 2 13ZM6 10l11 5"/>',
 enneper:'<path d="M12 12Q-5 6 12 2q17 4 0 10t0 10q17-4 0-10Z"/>',
 ripple:'<path d="M2 8q5-6 10 0t10 0M2 13q5-6 10 0t10 0M2 18q5-6 10 0t10 0"/>',
 spiral:'<path d="M11 12a2 2 0 1 1 4 0 4 4 0 1 1-8 0 6 6 0 1 1 12 0 8 8 0 1 1-16 0A10 10 0 0 1 13 2"/>',
 exp:'<path d="M3 21V3M3 21h18M5 18Q16 18 20 3"/>',
 mobius:'<path d="M3 19Q16 19 20 3M3 12Q12 12 15 3M3 6Q7 6 9 3"/>',
 flat:'<path d="m7 5-5 14h15l5-14zM5 12h14M15 5 9 19"/>'
}
let s,g,playing=false,phase=0,t0,drag,pending=0,settled,anim
for(const id of maps)$('map').add(new Option(modes[id][0],id))
function slider([key,name,min,max,step],value){
 const box=document.createElement('div')
 box.className='range'
 box.innerHTML='<div class="values"><label for="'+key+'">'+name+'</label><output for="'+key+'"></output></div><div class="track"><input type="range"></div>'
 const field=box.querySelector('input')
 Object.assign(field,{id:key,min,max,step,value})
 field.oninput=()=>{
   if(key==='param')stop()
   update()
 }
 return box
}
$('spacing').append(slider(['gap','Espaciado',0,260,1],0))
function read(key){
 const field=$(key),value=field.valueAsNumber
 const pct=(value-field.min)/(field.max-field.min)
 field.parentNode.style.setProperty('--fraction',pct)
 let label=value.toFixed(field.step==='0.01'?2:field.step==='0.1'?1:0)
 if(key==='gap')label='+'+value
 if(key==='coverage')label=Math.round(value*100)+'%'
 if(key==='phase'||(key==='param'&&s.id==='minimal'))label+='°'
 field.closest('.range').querySelector('output').value=label
 field.setAttribute('aria-valuetext',label)
 return value
}
function choose(id){
 stop()
 s=defaults(id)
 const [,kind,formula,desc]=modes[id]
 $('map').value=id
 $('shape').innerHTML=icons[id]
 $('sliders').replaceChildren(...controls[id].map(spec=>slider(spec,s[spec[0]])))
 $('vary').disabled=$('start').hidden=!controls[id].length
 $('surfLabel').hidden=$('gesture').hidden=planar(id)
 art.style.cursor=planar(id)?'default':'grab'
 set('kind',kind);set('formula',formula);set('desc',desc)
 update()
}
function update(){
 Object.assign(s,{text:$('text').value,cut:$('cut').value,gap:read('gap'),axes:$('axes').checked,grid:$('grid').checked,surface:$('surface').checked})
 for(const [key] of controls[s.id])s[key]=read(key)
 set('scale',Math.round(s.zoom*100)+'%')
 g=geometry(fonts[s.cut],s,{sample:planar(s.id)})
 set('notice',g.error||'')
 $('save').disabled=$('start').disabled=!!g.error
 if(g.error&&playing)stop()
 const columns=g.error?0:new Set(g.bars.map(b=>b.index+':'+b.x)).size
 set('stats',g.error?'':g.bars.length+(g.bars.length===1?' trazo':' trazos')+' · '+columns+(columns===1?' columna':' columnas'))
 set('exportNote',{
   PNG:'Vista actual con fondo · 2400 px',
   SVG:'Todos los trazos proyectados, sin fondo.',
   JSON:'Ejes, contornos XYZ y parámetros.',
   OBJ:s.axes?'Una polilínea 3D por trazo.':'Mallas 3D. Activa «Ejes» para polilíneas.'
 }[$('format').value])
 request()
}
function paint(quick){
 if(!art.clientWidth)return
 const r=Math.min(quick?1:3,(quick?960:2900)/Math.max(art.clientWidth,art.clientHeight))
 const w=Math.round(art.clientWidth*r),h=Math.round(art.clientHeight*r)
 if(art.width!==w||art.height!==h){art.width=w;art.height=h}
 const box=$('stage').getBoundingClientRect()
 if(g.error)art.getContext('2d').clearRect(0,0,w,h)
 else draw(g,s,art,quick,{w:box.width*r,h:box.height*r,cx:(box.x+box.width/2)*r,cy:(box.y+box.height/2)*r})
}
function request(){
 if(!pending)pending=requestAnimationFrame(()=>{pending=0;paint(true)})
 clearTimeout(settled)
 settled=setTimeout(()=>{if(!playing)paint(false)},115)
}
function stop(){
 cancelAnimationFrame(anim)
 playing=false;press('start',false);set('start','Animar')
}
function animate(now){
 if(!playing)return
 const [,,min,max]=controls[s.id][0]
 $('param').value=min+(max-min)*(.5-.5*Math.cos(phase+(now-t0)*Math.PI/8000))
 update()
 if(playing)anim=requestAnimationFrame(animate)
}
$('start').onclick=()=>{
 if(playing){stop();request();return}
 const [,,min,max]=controls[s.id][0]
 phase=Math.acos(Math.max(-1,Math.min(1,1-2*(s.param-min)/(max-min))))
 t0=performance.now()
 playing=true;press('start',true);set('start','Pausar');anim=requestAnimationFrame(animate)
}
$('reset').onclick=()=>{
 for(const key of ['axes','grid','surface'])$(key).checked=$(key).defaultChecked
 $('gap').value=0
 choose(s.id)
}
$('map').onchange=()=>choose($('map').value)
$('vary').onclick=()=>{
 stop()
 for(const [key,,min,max,step] of controls[s.id]){
   const steps=Math.round((max-min)/step)
   $(key).value=min+Math.floor(Math.random()*(steps+1))*step
 }
 update()
}
$('prev').onclick=()=>choose(maps[(maps.indexOf(s.id)+maps.length-1)%maps.length])
$('next').onclick=()=>choose(maps[(maps.indexOf(s.id)+1)%maps.length])
for(const k of ['text','cut','axes','grid','surface','format'])$(k).oninput=update
function showMath(visible){
 $('info').setAttribute('aria-expanded',visible)
 $('explanation').hidden=!visible
 $('lab').classList.toggle('expanded',visible)
}
function showPanel(visible){
 $('more').setAttribute('aria-expanded',visible)
 $('panel').classList.toggle('open',visible)
}
$('info').onclick=()=>showMath($('explanation').hidden)
$('more').onclick=()=>showPanel(!$('panel').classList.contains('open'))
function focusView(active){
 document.body.classList.toggle('focus',active)
 $('leave').hidden=!active
 if(active)art.focus({preventScroll:true})
 else $('expand').focus({preventScroll:true})
 request()
}
$('expand').onclick=async()=>{
 focusView(true)
 try{await document.documentElement.requestFullscreen?.()}catch{/* The in-window view also works offline. */}
}
$('leave').onclick=()=>{
 if(document.fullscreenElement)document.exitFullscreen()
 else focusView(false)
}
document.onfullscreenchange=()=>{if(!document.fullscreenElement)focusView(false)}
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return
 if(!$('leave').hidden)$('leave').click()
 else if($('panel').classList.contains('open'))showPanel(false)
 else showMath(false)
})
$('scale').onclick=()=>zoom(1/s.zoom)
art.addEventListener('pointerdown',()=>showMath(false))
art.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey)return
 e.preventDefault()
 zoom(Math.exp(-e.deltaY*.001))
},{passive:false})
function zoom(mult){s.zoom=Math.min(4,Math.max(.4,s.zoom*mult));set('scale',Math.round(s.zoom*100)+'%');request()}
$('plus').onclick=()=>zoom(1.2);$('minus').onclick=()=>zoom(1/1.2)
art.onpointerdown=e=>{
 if(planar(s.id)||!e.isPrimary)return
 art.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]
}
art.onpointermove=e=>{
 if(!drag||!e.isPrimary)return
 const [x,y]=drag
 s.yaw+=(e.clientX-x)*.009;s.pitch+=(e.clientY-y)*.009
 drag=[e.clientX,e.clientY];request()
}
art.onlostpointercapture=()=>{drag=null;request()}
art.onkeydown=e=>{
 const v={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key]
 if(!v||planar(s.id))return
 e.preventDefault();s.yaw+=v[0]*.1;s.pitch+=v[1]*.1;request()
}
$('save').onclick=()=>{
 if(g.error)return
 stop();request()
 const fmt=$('format').value,file='pinsky-'+s.id+(s.axes?'-axes':'')+'.'+fmt.toLowerCase()
 function save(blob){
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file;a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 if(fmt==='PNG'){
    const c=document.createElement('canvas'),r=3600/Math.max(art.clientHeight,art.clientWidth)
    c.width=Math.round(art.clientWidth*r);c.height=Math.round(art.clientHeight*r)
    draw(g,s,c)
    const out=document.createElement('canvas')
    out.width=Math.round(c.width*2/3);out.height=Math.round(c.height*2/3)
    out.getContext('2d').drawImage(c,0,0,out.width,out.height)
    out.toBlob(save);return
 }
 const [fn,type]={SVG:[vector,'image/svg+xml'],JSON:[paths,'application/json'],OBJ:[obj,'text/plain']}[fmt]
 save(new Blob([fn(geometry(fonts[s.cut],s),s)],{type}))
}
const hash=location.hash.slice(1)
choose(Object.hasOwn(modes,hash)?hash:'sphere')
new ResizeObserver(request).observe($('stage'))
