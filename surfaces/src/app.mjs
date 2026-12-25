import fonts from './glyphs.json'
import {geometry,presets,modes,planar} from './geometry.mjs'
import {draw,vector} from './render.mjs'
import {paths,obj} from './export.mjs'
const $=id=>document.getElementById(id),art=$('art')
const set=(k,v)=>$(k).textContent=v
const press=(k,v)=>$(k).setAttribute('aria-pressed',v)
const config={
 flat:['',0,1,1],exp:['Curvatura k',-2.95,2.95,.01],mobius:['Curvatura k',-.9,.9,.01],
 sphere:['Escala',.15,2.4,.01],minimal:['Ángulo',0,90,.1],band:['Semiancho',.16,.78,.01]
}
let s={},g,playing=false,phase=0,t0,drag,pending=0,settled
for(const [id,[label]] of Object.entries(modes))$('map').add(new Option(label,id))
function choose(id){
 stop()
 const [param,coverage,yaw,pitch,roll]=presets[id]
 const [name,min,max,step]=config[id], [,kind,formula,desc]=modes[id]
 s={id,param,coverage,yaw,pitch,roll,zoom:1}
 $('map').value=id
 Object.assign($('param'),{min,max,step,value:param})
 $('coverage').value=coverage*100
 $('covBox').hidden=!['minimal','band'].includes(id)
 $('paramBox').hidden=$('start').hidden=id==='flat'
 $('surfLabel').hidden=planar(id)
 art.style.cursor=planar(id)?'default':'grab'
 set('pname',name);set('kind',kind);set('formula',formula);set('desc',desc)
 set('gesture',planar(id)?'Vista plana':'Arrastra para girar')
 update()
}
function update(){
 Object.assign(s,{text:$('text').value,cut:$('cut').value,param:+$('param').value,coverage:$('coverage').value/100,
    gap:+$('gap').value,axes:$('axes').checked,grid:$('grid').checked,surface:$('surface').checked})
 set('pv',s.id==='minimal'?s.param.toFixed(1)+'°':s.param.toFixed(2))
 set('gv','+'+s.gap);set('cv',$('coverage').value+'%');set('scale',Math.round(s.zoom*100)+'%')
 g=geometry(fonts[s.cut],s)
 set('notice',g.error||'')
 $('save').disabled=!!g.error
 $('start').disabled=!!g.error
 if(g.error&&playing)stop()
 set('stats',g.error?'':g.bars.length+' trazos · '+new Set(g.bars.map(b=>b.index+':'+b.x)).size+' columnas')
 set('exportNote',{
   PNG:'Vista actual con fondo y controles de visualización aplicados.',
   SVG:'Proyección de todos los trazos, incluso los ocultos, sin superficie ni fondo.',
   JSON:'Ejes y contornos XYZ antes de girar la cámara. Incluye los parámetros y el ancho original.',
   OBJ:s.axes?'Una polilínea 3D por trazo.':'Mallas de los trazos en 3D. Activa «Ejes» para guardar polilíneas.'
 }[$('format').value])
 request()
}
function paint(quick){
 if($('lab').hidden||!art.clientWidth)return
 const r=Math.min(quick?1:3,(quick?860:2650)/Math.max(art.clientWidth,art.clientHeight))
 const w=Math.round(art.clientWidth*r),h=Math.round(art.clientHeight*r)
 if(art.width!==w||art.height!==h){art.width=w;art.height=h}
 if(g.error)art.getContext('2d').clearRect(0,0,w,h)
 else draw(g,s,art,quick)
}
function request(){
 if(!pending)pending=requestAnimationFrame(()=>{pending=0;paint(true)})
 clearTimeout(settled)
 settled=setTimeout(()=>{if(!playing)paint(false)},115)
}
function stop(){
 playing=false;press('start',false);set('start','Animar')
}
function animate(now){
 if(!playing)return
 const [,min,max]=config[s.id]
 $('param').value=min+(max-min)*(.5-.5*Math.cos(phase+(now-t0)*Math.PI/8000))
 update()
 if(playing)anim=requestAnimationFrame(animate)
}
let anim
$('start').onclick=()=>{
 if(playing){stop();request();return}
 cancelAnimationFrame(anim)
 const [,min,max]=config[s.id]
 phase=Math.acos(1-2*(s.param-min)/(max-min));t0=performance.now()
 playing=true;press('start',true);set('start','Pausar');anim=requestAnimationFrame(animate)
}
$('reset').onclick=()=>{
 $('gap').value=0;$('axes').checked=$('grid').checked=false;$('surface').checked=true
 choose(s.id)
}
$('map').onchange=()=>choose($('map').value)
for(const k of ['text','cut','gap','param','coverage','axes','grid','surface','format'])$(k).oninput=()=>{
 if(k==='param')stop()
 update()
}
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
 save(new Blob([fn(g,s)],{type}))
}
let alt=true
function proof(){
 $('arcPreset').hidden=!alt
 const suffix=alt?'-exp':''
 press('exp',alt);press('hilbert',!alt)
 $('proof').src=window.images[$('device').value+suffix]
 $('proof').className=$('device').value
 $('proof').dataset.device=$('device').value
 $('bannerfile').href=window.images['full'+suffix];$('bannerfile').download='banner'+suffix+'.png'
 $('profilefile').href=window.images.profile;$('waterfile').href=window.images.water
 set('design',alt?'Pinsky Vertical Tall forma los arcos de los extremos. La firma del centro usa Regular y repite los tres acentos del avatar.':'Las curvas de Hilbert enmarcan la firma en Pinsky Vertical Regular. El avatar conserva el fondo negro.')
}
$('exp').onclick=()=>{alt=true;proof()};$('hilbert').onclick=()=>{alt=false;proof()};$('device').onchange=proof
function tabs(yt){
 stop();press('labTab',!yt);press('ytTab',yt)
 $('lab').hidden=yt;$('channel').hidden=!yt
 if(yt)proof();else request()
}
$('labTab').onclick=()=>tabs(false);$('ytTab').onclick=()=>tabs(true)
const hash=location.hash.slice(1)
choose(Object.hasOwn(modes,hash)?hash:'minimal')
tabs(hash==='youtube'||(!hash&&window.showChannel))
new ResizeObserver(request).observe(art)
$('arcPreset').onclick=()=>{
 $('text').value='PINSKY';$('cut').value='Tall';$('gap').value=0
 $('grid').checked=$('axes').checked=false
 choose('exp');tabs(false);window.scrollTo(0,0)
}
