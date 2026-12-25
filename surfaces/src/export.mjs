import {modes} from './geometry.mjs'
export function paths(g,s){
 return JSON.stringify({
   version:1,typeface:'Pinsky Vertical',settings:s,formula:modes[s.id][2],
   coordinates:'Right-handed XYZ, Y up, before camera. Axis goes from bottom to top. Close outline to first point.',
   domain:g.d,hw:g.hw,hh:g.hh,
   bars:g.bars
 },(k,v)=>typeof v==='number'?+v.toFixed(9):v)
}
export function obj(g,s){
 let out=['# Pinsky Vertical / '+s.id+' / Y up'],next=1
 const vertex=p=>{out.push('v '+p.map(v=>+v.toFixed(8)).join(' '));next++}
 for(const b of g.bars){
   out.push('g glyph_'+b.index+'_part_'+b.part+(b.accent?'_orange':''))
   if(s.axes){
     const start=next
     b.axis.forEach(vertex)
     out.push('l '+b.axis.map((_,i)=>i+start).join(' '))
   }else{
     const m=Math.max(2,Math.ceil(b.width*48*g.d.k)),n=b.axis.length-1
     for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
       const p=next
       vertex(b.point(i/m,j/n))
       if(i&&j)out.push('f '+[p-m-2,p-m-1,p,p-1].join(' '))
     }
   }
 }
 return out.join('\n')+'\n'
}
