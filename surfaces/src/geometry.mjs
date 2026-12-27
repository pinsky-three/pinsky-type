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
 sphere:['Esfera','Conforme','S(u,v) = (2u, 2v, 1 − r²) / (1 + r²)','La proyección estereográfica inversa lleva el texto a la esfera unitaria. Con escala a y desplazamiento b, u = ax + b, v = ay y r² = u² + v². Los ángulos se conservan sobre la esfera, aunque la vista de cámara los acorte.'],
 minimal:['Catenoide y helicoide','Conforme e isométrica entre superficies','Xθ = cos(θ) C + sen(θ) H','Mueve el ángulo de 0° a 90°. La catenoide se abre en un helicoide. Cada trazo conserva su longitud sobre la superficie en toda la transición.'],
 band:['Banda de Möbius','Deformación libre','B = (r cos u, r sen u, v sen(nu/2))','Con r = 1 + v cos(nu/2), un número impar n de medias vueltas une los extremos con orientación opuesta. El texto ocupa una parte de la banda y evita la unión. Esta parametrización puede cambiar ángulos.'],
 torus:['Toro','Deformación libre','T = (r cos u, r sen u, a sen t)','El círculo de radio a gira alrededor de un eje a distancia 1. Con t = v + nu y r = 1 + a cos t, la torsión n enrolla el texto alrededor del tubo.'],
 enneper:['Enneper','Conforme','E = (u − u³/3 + uv², v − v³/3 + vu², u² − v²)','Esta superficie mínima se pliega sobre sí misma al aumentar la escala. El factor local de longitud es 1 + u² + v². El desplazamiento cambia la zona que ocupa el texto.'],
 ripple:['Ondas radiales','Deformación libre','Z = a cos(ω √(u² + v²) + φ)','El plano sube y baja según la distancia al centro. La amplitud a controla la altura, la frecuencia angular ω separa las crestas y la fase φ desplaza los anillos.'],
 spiral:['Espiral','Deformación libre','X = (r cos t, v + pt, r sen t)','Los trazos siguen una espiral con t = πnu y radio r = 1 + bu. El número de vueltas n, la apertura b y el ascenso p determinan cómo se superponen los trazos.']
}
export const presets={
 flat:[0,1,0,0,0], exp:[1.45,1,0,0,0], mobius:[.61,1,0,0,0],
 sphere:[1.85,1,1.02,-.54,-.28], minimal:[32,.54,-.25,.23,-.25], band:[.52,1,1.07,.38,1.25],
 torus:[.46,1,-.25,.83,-.4],enneper:[1.36,1,.45,-.65,.32],
 ripple:[.32,1,.18,-.91,-.22],spiral:[1.65,1,-.64,.62,.35]
}
// Each slider specifies a key, label, bounds, increment and optional initial value.
// Primary values, coverage and camera angles come from presets above.
const coverage=['coverage','Extensión',.2,1,.01]
const shift=['shift','Desplazamiento',-1.5,1.5,.01,0]
export const controls={
 flat:[],
 exp:[['param','Curvatura k',-2.95,2.95,.01]],
 mobius:[['param','Curvatura k',-.9,.9,.01]],
 sphere:[['param','Escala',.15,3,.01],shift],
 minimal:[['param','Ángulo',0,90,.1],coverage],
 band:[['param','Semiancho',.16,.78,.01],['twists','Medias vueltas',1,7,2,1],coverage],
 torus:[['param','Radio del tubo',.12,.85,.01],['twists','Torsión',-4,4,1,1],coverage],
 enneper:[['param','Escala',.45,2,.01],shift],
 ripple:[['param','Amplitud',0,.65,.01],['frequency','Frecuencia',1,22,.1,10],['phase','Fase',0,360,1,0]],
 spiral:[['param','Vueltas',.5,4,.01],['flare','Apertura',0,.9,.01,.55],['rise','Ascenso',-.3,.3,.01,.08]]
}
export function defaults(id){
 const [param,coverage,yaw,pitch,roll]=presets[id]
 const settings={id,param,coverage,yaw,pitch,roll,zoom:1}
 for(const [key,,,,,initial] of controls[id])if(initial!==undefined)settings[key]=initial
 return settings
}
export function mapper(id,a,settings={}){
 const {shift=0,twists=1,frequency,phase,flare,rise}={...defaults(id),...settings}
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
   const u=a*x+shift,v=a*y,r=u*u+v*v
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
    const t=twists*u/2,r=1+v*Math.cos(t)
    return [r*Math.cos(u),r*Math.sin(u),v*Math.sin(t)]
 }
 if(id==='torus')return (u,v)=>{
   const t=v+twists*u,r=1+a*Math.cos(t)
   return [r*Math.cos(u),r*Math.sin(u),a*Math.sin(t)]
 }
 if(id==='enneper')return (u,v)=>[
   u-u**3/3+u*v*v,v-v**3/3+v*u*u,u*u-v*v
 ]
 if(id==='ripple')return (u,v)=>[
   u,v,a*Math.cos(frequency*Math.hypot(u,v)+phase*Math.PI/180)
 ]
 if(id==='spiral')return (u,v)=>{
   const t=Math.PI*a*u,r=1+flare*u
   return [r*Math.cos(t),v+rise*t,r*Math.sin(t)]
 }
 throw Error('Unknown surface')
}
export function domain(id,a,amount,l,shift=0){
 if(id==='torus')return {k:amount*Math.PI*.96,offset:0,u:Math.PI,v:Math.PI}
 if(id==='enneper')return {k:a,offset:shift,u:l.hw*a*1.04,v:l.hh*a*1.04}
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
// Sample rapidly winding maps more densely across each ribbon, including OBJ.
export function widthSegments(bar,domain,id){
 const rate=id==='spiral'||id==='ripple'?192:48
 return Math.max(2,Math.ceil(bar.width*rate*domain.k))
}
export function geometry(font,settings,{sample=true}={}){
 const {text,id,param,coverage,gap}=settings,l=layout(font,text,gap)
 if(l.error)return l
 const d=domain(id,param,coverage,l,settings.shift),map=mapper(id,param,settings)
 const at=(x,y)=>map(d.offset+x*d.k,y*d.k)
 if(!sample)return {...l,map,at,d}
 const bars=l.bars.map(b=>{
   const point=(s,t)=>at(b.x+(s-.5)*b.width,b.y0+(b.y1-b.y0)*t)
   const line=(s,n)=>Array.from({length:n+1},(_,j)=>point(s,j/n))
   const n=Math.max(12,Math.ceil(96*(b.y1-b.y0)*d.k))
   const m=widthSegments(b,d,id)
   const outline=[...line(0,n),...Array.from({length:m-1},(_,j)=>point((j+1)/m,1)),
     ...line(1,n).reverse(),...Array.from({length:m-1},(_,j)=>point(1-(j+1)/m,0))]
   return {...b,axis:line(.5,n),outline,point}
 })
 return {...l,bars,map,at,d}
}
