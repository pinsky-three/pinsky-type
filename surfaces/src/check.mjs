import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {geometry,presets,mapper} from './geometry.mjs'
import {paths,obj} from './export.mjs'
const fonts=JSON.parse(readFileSync(new URL('glyphs.json',import.meta.url)))
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const diff=(a,b)=>a.map((x,i)=>x-b[i])
let angleError=0,scaleError=0,lengthError=0
for(const [id,[param,coverage]] of Object.entries(presets)){
 const settings={id,param,coverage,text:'PINSKY',gap:0,cut:'Regular'}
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
 if(id==='band')continue
 for(const a of id==='minimal'?[0,12,30,45,77,90]:[param]){
   const f=mapper(id,a)
   for(const x of [-.96,-.38,0,.63,.99])for(const y of [-.65,-.32,0,.15,.69]){
     const h=1e-5
     const u=diff(f(x+h,y),f(x-h,y)),v=diff(f(x,y+h),f(x,y-h))
     const lu=Math.hypot(...u),lv=Math.hypot(...v)
     angleError=Math.max(angleError,Math.abs(dot(u,v)/lu/lv))
     scaleError=Math.max(scaleError,Math.abs(lu/lv-1))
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
