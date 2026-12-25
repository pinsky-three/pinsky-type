// Pinsky Vertical. One segment per ink fragment, normalized in the source plane.
// x increases to the right, y points up. The plane is centered on the ink.
export function layout(font,text,gap=0){
 let pen=0,bars=[],unknown=[],index=0
 for(const c of text.normalize('NFC')){
   if(!Object.hasOwn(font,c)){ unknown.push(c);continue }
   const [advance,rects]=font[c]
   rects.forEach(([x,y,w,h],part)=>{
     bars.push({char:c,index,part,x:pen+x+w/2,y0:-y-h,y1:-y,width:w,accent:(c==='S'&&(part===1||part===2))||(c==='Y'&&part===1)})
   })
   pen+=advance+gap; index++
 }
 if(!bars.length||unknown.length) return {error:unknown.length?'Falta el carácter '+[...new Set(unknown)].join(' '):'Escribe una palabra para empezar.'}
 const minX=Math.min(...bars.map(b=>b.x-b.width/2)),maxX=Math.max(...bars.map(b=>b.x+b.width/2))
 const bottom=Math.min(...bars.map(b=>b.y0)),top=Math.max(...bars.map(b=>b.y1))
 const cx=(maxX+minX)/2,cy=(top+bottom)/2,scale=2/Math.max(maxX-minX,top-bottom)
 for(const b of bars){
   b.x=(b.x-cx)*scale;b.y0=(b.y0-cy)*scale;b.y1=(b.y1-cy)*scale;b.width*=scale
 }
 return {bars,hw:(maxX-minX)*scale/2,hh:(top-bottom)*scale/2}
}
export const planar=id=>['flat','exp','mobius'].includes(id)
export const modes={
 flat:['Plano','Identidad','f(z) = z','Cada fragmento tiene un eje vertical y un ancho. Activa «Ejes» para ver las líneas que puedes llevar al plóter.'],
 exp:['Exponencial','Conforme','f(z) = (exp(kz) − 1) / k','La parte real fija el radio y la imaginaria determina el ángulo. Cada trazo vertical se convierte en un arco. Cuando k vale cero se recupera el plano.'],
 mobius:['Möbius','Conforme','f(z) = z / (1 + i k z)','Las líneas se curvan en arcos de circunferencia o siguen rectas. El polo permanece fuera del área del texto.'],
 sphere:['Esfera','Conforme','S(u,v) = (2u, 2v, 1 − r²) / (1 + r²)','La proyección estereográfica inversa lleva el texto a la esfera unitaria. Aquí r² = u² + v². Los ángulos se conservan sobre la esfera, aunque la vista de cámara los acorte.'],
 minimal:['Catenoide y helicoide','Conforme e isométrica entre superficies','Xθ = cos(θ) C + sen(θ) H','Mueve el ángulo de 0° a 90°. La catenoide se abre en un helicoide. Cada trazo conserva su longitud sobre la superficie en toda la transición.'],
 band:['Banda de Möbius','Deformación libre','B(u,v) = ((1 + v cos(u/2)) cos u, (1 + v cos(u/2)) sen u, v sen(u/2))','Una media vuelta une los extremos con orientación opuesta. El texto ocupa una parte de la banda y evita la unión. Esta parametrización puede cambiar ángulos.']
}
export const presets={
 flat:[0,1,0,0,0], exp:[1.45,1,0,0,0], mobius:[.61,1,0,0,0],
 sphere:[.72,1,-.22,-.3,.14], minimal:[32,.54,-.25,.23,-.25], band:[.52,1,1.07,.38,1.25]
}
// The tuple contains the map parameter, type coverage, yaw, pitch and roll.
export function mapper(id,a){
 if(id==='flat')return (x,y)=>[x,y,0]
 if(id==='exp')return (x,y)=>{
   if(a===0)return [x,y,0]
   const r=Math.exp(a*x),t=a*y
   return [(r*Math.cos(t)-1)/a,r*Math.sin(t)/a,0]
 }
 if(id==='mobius')return (x,y)=>{
   const q=1-a*y,d=q*q+a*a*x*x
   return [x/d,(y*q-a*x*x)/d,0]
 }
 if(id==='sphere')return (x,y)=>{
   const u=a*x,v=a*y,r=u*u+v*v
   return [2*u/(1+r),2*v/(1+r),(1-r)/(1+r)]
 }
 if(id==='minimal'){
   const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180)
   // C_u = -H_v and C_v = H_u, with metric cosh(v)^2 I.
   return (x,y)=>{
     const u=x,v=y,co=Math.cos(u),si=Math.sin(u),ch=Math.cosh(v),sh=Math.sinh(v)
     return [c*ch*si-s*sh*co, c*v+s*u, c*ch*co+s*sh*si]
   }
 }
 if(id==='band')return (u,v)=>{
    const r=1+v*Math.cos(u/2)
    return [r*Math.cos(u),r*Math.sin(u),v*Math.sin(u/2)]
 }
 throw Error('Unknown surface')
}
export function domain(id,a,amount,l){
 if(id==='minimal'){
  const k=amount*Math.min(2.7/l.hw,1.13/l.hh)
  return {k,offset:0,u:l.hw*k+.17,v:l.hh*k+.14}
 }
 if(id==='band'){
  const k=amount*Math.min(2.94/l.hw,.93*a/l.hh)
  return {k,offset:Math.PI,u:Math.PI,v:a}
 }
 return {k:1,offset:0,u:l.hw*1.08,v:l.hh*1.08}
}
export function geometry(font,settings){
 const {text,id,param,coverage,gap}=settings,l=layout(font,text,gap)
 if(l.error)return l
 const d=domain(id,param,coverage,l),map=mapper(id,param)
 const at=(x,y)=>map(d.offset+x*d.k,y*d.k)
 const bars=l.bars.map(b=>{
   const point=(s,t)=>at(b.x+(s-.5)*b.width,b.y0+(b.y1-b.y0)*t)
   const line=(s,n)=>Array.from({length:n+1},(_,j)=>point(s,j/n))
   const n=Math.max(12,Math.ceil(96*(b.y1-b.y0)*d.k))
   const m=Math.max(2,Math.ceil(b.width*48*d.k))
   const outline=[...line(0,n),...Array.from({length:m-1},(_,j)=>point((j+1)/m,1)),
     ...line(1,n).reverse(),...Array.from({length:m-1},(_,j)=>point(1-(j+1)/m,0))]
   return {...b,axis:line(.5,n),outline,point}
 })
 return {...l,bars,map,at,d}
}
