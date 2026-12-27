import {planar} from './geometry.mjs'
// Orthographic, CPU-only rasterization. No GPU, network or external library required.
const {cos,sin,abs,min,max,sqrt,ceil,floor,PI}=Math
export function camera(s){
 const {yaw:y,pitch:p,roll:r}=s,cy=cos(y),sy=sin(y),cp=cos(p),sp=sin(p),cr=cos(r),sr=sin(r)
 const rotate=([x,y,z])=>{
   const u=cy*x+sy*z,w=-sy*x+cy*z,v=cp*y-sp*w
   return [cr*u-sr*v,sr*u+cr*v,sp*y+cp*w]
 }
 const R=[rotate([1,0,0]),rotate([0,1,0]),rotate([0,0,1])]
 return {rotate,R}
}
const fixed=n=>Math.round(n*10000)/10000
export function vector(g,s){
 const rot=camera(s).rotate
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
 const paths=g.bars.map(b=>{
   const points=(s.axes?b.axis:b.outline).map(p=>{
     let [x,y]=rot(p);y=-y
     x0=min(x0,x);y0=min(y0,y);x1=max(x1,x);y1=max(y1,y)
     return [x,y]
   })
   return {accent:b.accent,points}
 })
 const scale=2000/max(x1-x0,y1-y0,1e-6),pad=s.axes?10:2
 const w=ceil((x1-x0)*scale+2*pad),h=ceil((y1-y0)*scale+2*pad)
 const d=paths.map(({points,accent})=>{
   const color=accent?'#fb651a':s.surface&&!planar(s.id)?'#191817':'#f6f5f0'
   const a=s.axes?'fill="none" stroke="'+color+'" stroke-linecap="round" stroke-width="5"':'fill="'+color+'"'
   return '<path '+a+' d="M'+points.map(([x,y])=>fixed((x-x0)*scale+pad)+' '+fixed((y-y0)*scale+pad)).join('L')+(s.axes?'':'Z')+'"/>'
 }).join('\n')
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+d+'</svg>'
}
export function planarDraw(g,s,canvas,{w,h,cx,cy}){
 const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height
 ctx.fillStyle='#101010';ctx.fillRect(0,0,W,H)
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
 for(const b of g.bars)for(const [x,y] of b.outline){x0=min(x0,x);y0=min(y0,y);x1=max(x1,x);y1=max(y1,y)}
 const k=min(w*.9/(x1-x0),h*.9/(y1-y0))*s.zoom
 function lines(pts,fill,color,width){
  ctx.beginPath()
  for(const [x,y] of pts)ctx.lineTo(cx+k*(x-(x1+x0)*.5),cy-k*(y-(y1+y0)*.5))
  if(fill){ctx.fillStyle=color;ctx.fill()}else{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
 }
 if(s.grid){
   const step=max(g.hw,g.hh)/10
   for(let i=-10;i<=10;i++){
     const v=i*step
     if(abs(v)<=g.hw)lines(Array.from({length:129},(_,j)=>g.at(v,g.hh*(j/64-1))),false,'#444',W/1260)
     if(abs(v)<=g.hh)lines(Array.from({length:129},(_,j)=>g.at(g.hw*(j/64-1),v)),false,'#444',W/1260)
   }
 }
 for(const b of g.bars)lines(s.axes?b.axis:b.outline,!s.axes,b.accent?'#fb651a':'#f6f5f0',W/500)
}
// Rasterize the source bars only as an ink mask. Analytic coordinates drive the maps and all exports.
let cached='',mask,tw,th
function texture(g,s){
 const key=[s.text,s.cut,s.gap,s.axes].join('|')
 if(key===cached)return
 tw=Math.max(20,Math.round(3000*g.hw));th=Math.max(20,Math.round(3000*g.hh))
 mask=new Uint8Array(tw*th)
 for(let b of g.bars){
   const width=s.axes?min(.009,b.width*.34):b.width
   const x0=max(0,Math.round((b.x-width/2+g.hw)*tw/(2*g.hw)))
   const x1=min(tw,max(x0+1,Math.round((b.x+width/2+g.hw)*tw/(2*g.hw))))
   const y0=max(0,Math.round((b.y0+g.hh)*th/(2*g.hh)))
   const y1=min(th,Math.round((b.y1+g.hh)*th/(2*g.hh)))
   for(let y=y0;y<y1;y++)mask.fill(b.accent?2:1,y*tw+x0,y*tw+x1)
 }
 cached=key
}
function light(nx,ny,nz){
 if(nz<0){nx=-nx;ny=-ny;nz=-nz}
 const key=max(0,-.39*nx+.72*ny+.575*nz)
 return min(1,.43+.51*key+.11*nz+.065*(1-nz)**5)
}
// The interactive canvas extends behind the controls. Fit only the initial
// composition to the clear region. Exports use the full output rectangle.
export function draw(g,s,canvas,quick=false,frame){
 const view=frame??{w:canvas.width,h:canvas.height,cx:canvas.width/2,cy:canvas.height/2}
 if(planar(s.id))return planarDraw(g,s,canvas,view)
 const {w,h,cx,cy}=view
 texture(g,s)
 const {rotate,R}=camera(s),ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height
 const image=ctx.createImageData(W,H),rgba=image.data,buf=new Uint32Array(rgba.buffer)
 buf.fill(0xff101010)
 const {k,offset,u:um,v:vm}=g.d
 const xs=tw/(2*g.hw*k),ys=th/(2*g.hh*k)
 const gridStep=['band','torus'].includes(s.id)?PI/14:s.id==='sphere'?.2:.18
 const area=s.surface,show=s.grid
 // Approximate the projected pixel footprint in chart coordinates. A fixed
 // UV width makes the grid disappear near a fold or stereographic pole.
 const lineRadius=max(.65,min(w,h)/800)
 let gridU,gridV
 function paint(i,u,v,L,back=false){
   const a=(u-offset)*xs+tw/2,b=v*ys+th/2
   const mark=a>=0&&b>=0&&a<tw&&b<th?mask[floor(a)+tw*floor(b)]:0
   let r=246,gc=242,bc=232
   if(mark===2){r=255;gc=100;bc=20;L=.66+.34*L}
   else if(mark===1){
     if(area){r=27;gc=26;bc=24}else L=.46+.54*L
   }else{
     if(!show&&!area)return false
     const du=abs(u-gridStep*Math.round(u/gridStep))
     const dv=abs(v-gridStep*Math.round(v/gridStep))
     const onGrid=show&&(du<gridU&&gridU<gridStep*.13||dv<gridV&&gridV<gridStep*.13)
     if(onGrid)L*=area?.63:.46
     else if(!area)return false
   }
   if(back)L*=.52
   const p=i*4;rgba[p]=r*L;rgba[p+1]=gc*L;rgba[p+2]=bc*L
   return true
 }
 if(s.id==='sphere'){
   const r=.47*min(w,h)*s.zoom, shift=s.shift||0
   const [a,b,c]=R
   for(let row=max(0,floor(cy-r));row<min(H,cy+r);row++){
     const y=(cy-row-.5)/r,span=sqrt(max(0,1-y*y))*r
     for(let col=max(0,floor(cx-span));col<min(W,cx+span);col++){
       const x=(col+.5-cx)/r,zz=1-x*x-y*y
       if(zz<0)continue
       const z=sqrt(zz)
       for(let side=1;side>=-1;side-=2){
         const dz=side*z,div=s.param*max(1e-9,1+c[0]*x+c[1]*y+c[2]*dz)
         gridU=gridV=lineRadius/(r*div)
         if(paint(row*W+col,(a[0]*x+a[1]*y+a[2]*dz)/div-shift/s.param,(b[0]*x+b[1]*y+b[2]*dz)/div,light(x,y,dz),side<0))break
       }
     }
   }
 }else{
   const depth=new Float32Array(W*H).fill(-Infinity)
   const nu=quick?84:184,nv=quick?46:100,points=[]
   let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
   for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
     const u=offset+(2*i/nu-1)*um,v=(2*j/nv-1)*vm
     const [x,y,z]=rotate(g.map(u,v))
     x0=min(x,x0);x1=max(x,x1);y0=min(y,y0);y1=max(y,y1)
     points.push({x,y,z,u,v,l:0})
   }
   const factor=min(w*.92/(x1-x0),h*.91/(y1-y0))*s.zoom
   for(let i=0;i<points.length;i++){
     const p=points[i],l=i%(nu+1)?points[i-1]:p,r=i%(nu+1)!==nu?points[i+1]:p
     const a=points[i-nu-1]||p,b=points[i+nu+1]||p
     const ux=r.x-l.x,uy=r.y-l.y,uz=r.z-l.z,vx=b.x-a.x,vy=b.y-a.y,vz=b.z-a.z
     const X=uy*vz-uz*vy,Y=uz*vx-ux*vz,Z=ux*vy-uy*vx,k=1/sqrt(X*X+Y*Y+Z*Z)
     p.l=light(X*k,Y*k,Z*k)
   }
   for(const p of points){p.x=cx+factor*(p.x-(x0+x1)/2);p.y=cy-factor*(p.y-(y0+y1)/2)}
   function tri(a,b,c){
     const left=max(0,ceil(min(a.x,b.x,c.x))),right=min(W-1,floor(max(a.x,b.x,c.x)))
     const top=max(0,ceil(min(a.y,b.y,c.y))),bottom=min(H-1,floor(max(a.y,b.y,c.y)))
     const ux=b.x-a.x,uy=b.y-a.y,vx=c.x-a.x,vy=c.y-a.y,det=ux*vy-uy*vx
     if(abs(det)<1e-9)return
     const iv=1/det
     if(show){
       // Each triangle has two edges parallel to the source axes.
       const footprint=(du,dv)=>lineRadius*abs(iv)*sqrt((du*vy-dv*uy)**2+(dv*ux-du*vx)**2)
       gridU=footprint(b.u-a.u,c.u-a.u)
       gridV=footprint(b.v-a.v,c.v-a.v)
     }
     for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
       const dx=col-a.x,dy=row-a.y,r=(dx*vy-dy*vx)*iv,t=(dy*ux-dx*uy)*iv,h=1-r-t
       if(min(h,t,r)<-1e-7)continue
       const idx=row*W+col,z=h*a.z+r*b.z+t*c.z
       if(z<=depth[idx])continue
       if(paint(idx,h*a.u+r*b.u+t*c.u,h*a.v+r*b.v+t*c.v,h*a.l+r*b.l+t*c.l))depth[idx]=z
     }
   }
   for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
     const a=i+j*(nu+1),b=a+nu+1
     tri(points[a],points[a+1],points[b]);tri(points[a+1],points[b+1],points[b])
   }
 }
 ctx.putImageData(image,0,0)
}
