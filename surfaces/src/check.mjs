import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {geometry,presets,mapper,defaults,controls} from './geometry.mjs'
import {paths,obj} from './export.mjs'
const fonts=JSON.parse(readFileSync(new URL('glyphs.json',import.meta.url)))
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const diff=(a,b)=>a.map((x,i)=>x-b[i])
let angleError=0,scaleError=0,lengthError=0
for(const [id,[param]] of Object.entries(presets)){
 const settings={...defaults(id),text:'PINSKY',gap:0,cut:'Regular'}
 const g=geometry(fonts.Regular,settings)
 assert.equal(g.bars.length,15)
 assert.equal(new Set(g.bars.map(b=>b.x)).size,11)
 assert.equal(g.bars.filter(b=>b.accent).length,3)
 assert.equal(JSON.parse(paths(g,settings)).bars.length,15)
 assert.equal(obj(g,{...settings,axes:true}).match(/^l /gm).length,15)
 for(const cut of Object.keys(fonts))for(const text of ['¡Perú!','PINSKY THREE','π','Ω', 'Ñandú']){
   if(!Object.hasOwn(fonts[cut],text[0]))continue
   const h=geometry(fonts[cut],{...settings,text,cut})
   assert.ok(!h.error,h.error)
   for(const b of h.bars)for(const p of b.axis.concat(b.outline))assert.ok(p.every(Number.isFinite))
 }
 // Exercise every slider at its bounds, including settings recorded by exports.
 for(const [key,,min,max,step] of controls[id]){
   assert.ok(settings[key]>=min&&settings[key]<=max)
   assert.ok(Math.abs((settings[key]-min)/step-Math.round((settings[key]-min)/step))<1e-8)
   for(const value of [min,max]){
     const state={...settings,[key]:value}
     const model=geometry(fonts.Regular,state)
     const file=JSON.parse(paths(model,state))
     assert.equal(file.settings[key],value)
     for(const bar of file.bars)assert.ok(bar.axis.concat(bar.outline).flat().every(Number.isFinite))
   }
 }
 if(['band','torus','ripple','spiral'].includes(id))continue
 for(const a of id==='minimal'?[0,12,30,45,77,90]:[param]){
   const f=mapper(id,a)
   for(const x of [-.96,-.38,0,.63,.99])for(const y of [-.65,-.32,0,.15,.69]){
     const h=1e-5
     const u=diff(f(x+h,y),f(x-h,y)),v=diff(f(x,y+h),f(x,y-h))
     const lu=Math.hypot(...u),lv=Math.hypot(...v)
     angleError=Math.max(angleError,Math.abs(dot(u,v)/lu/lv))
     scaleError=Math.max(scaleError,Math.abs(lu/lv-1))
     if(id==='enneper')assert.ok(Math.abs(lu/(2*h)-(1+x*x+y*y))<1e-8)
     if(id==='minimal')assert.ok(Math.abs(lu/(2*h)-Math.cosh(y))<1e-8)
   }
   if(id==='minimal'){
     const {bars,d}=geometry(fonts.Regular,{...settings,param:a,coverage:1})
     for(const b of bars){
       const len=b.axis.slice(1).reduce((sum,p,i)=>sum+Math.hypot(...diff(p,b.axis[i])),0)
       const exact=Math.sinh(b.y1*d.k)-Math.sinh(b.y0*d.k)
       lengthError=Math.max(lengthError,Math.abs(len/exact-1))
     }
   }
 }
}
console.log({angleError,scaleError,lengthError})
assert.ok(angleError<1e-7&&scaleError<1e-7&&lengthError<1e-4)

// Free deformations have different invariants from conformal charts.
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-10,`${x} ≠ ${y}`)
for(const n of [1,3,5,7]){
 const band=mapper('band',.52,{twists:n})
 close(Math.hypot(...diff(band(0,.4),band(2*Math.PI,-.4))),0)
}
for(const n of [-4,0,3]){
 const torus=mapper('torus',.6,{twists:n})
 const [x,y,z]=torus(.8,-.3)
 close(Math.hypot(Math.hypot(x,y)-1,z),.6)
 close(Math.hypot(...diff(torus(.8,-.3),torus(.8+2*Math.PI,-.3))),0)
}
const waves=mapper('ripple',.4,{frequency:Math.PI,phase:90})
close(waves(.3,.4)[2],-.4)
const spiral=mapper('spiral',2,{flare:.7,rise:.15})
const [x,y,z]=spiral(.5,.2)
close(Math.hypot(x,z),1.35)
close(y,.2+.15*Math.PI)
const sphere=mapper('sphere',1.7,{shift:.8})
const [a,b,c]=sphere(.1,-.2)
close(Math.hypot(a,b,c),1)
close((a/(1+c)-.8)/1.7,.1)
close(b/(1+c)/1.7,-.2)
