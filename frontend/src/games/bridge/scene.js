import * as T from 'three'
import {sizer} from '../../three-kit.mjs'
import {lightMode} from '../../quality'
import {xy,point} from './rules.mjs'

export function mount(canvas,l){
 const {n,theme}=l
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-6,6,4,-4,.1,100)
 const renderer=new T.WebGLRenderer({canvas,antialias:!lightMode()})
 const sharp=sizer(renderer,canvas,2)
 renderer.outputColorSpace=T.SRGBColorSpace
 const [sky,grass,rock,pine]=[
 [0x92dcfa,0x8bc648,0x996451,0x13705b],[0xffce92,0xe9a557,0xac5240,0x507040],
 [0xb6ddfc,0xe7f7ff,0x667596,0x346278],[0x79e1ee,0x77c864,0x766654,0x008476],
 [0xffb797,0xdba354,0x814959,0x434563]][theme]
 scene.background=new T.Color(sky)
 scene.fog=new T.Fog(sky,17,36)
 scene.add(new T.HemisphereLight(0xfff9e9,0xbad2fc,1.85))
 const sun=new T.DirectionalLight(0xffe7bc,2.25)
 sun.position.set(-5,9,4);scene.add(sun)
 const cube=new T.BoxGeometry(),cone=new T.ConeGeometry(.5,1,7),stone=new T.DodecahedronGeometry(.5),wheel=new T.CylinderGeometry(.5,.5,1,14)
 const mats=new Map()
 function mesh(geo,c,x,y,z,w,h,d,parent=scene){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,flatShading:true}))
  const o=new T.Mesh(geo,mats.get(c))
  o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
 }
 const box=(...a)=>mesh(cube,...a)
 let seed=l.id
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=-8;i<10;i++){
  const x=i*2,h=6+rand()*6,z=-11+rand()*4
  mesh(cone,theme===1?rock:0x48788c,x,h/2-6,z,9,h,8)
  mesh(cone,theme===1?grass:0xfff9ef,x,h*.89-6,z,2,h*.23,1.82)
 }
 for(let i=0;i<14;i++)mesh(stone,0xfff8e7,rand()*24-9,2+rand()*4,-6,1+rand()*3,.32+rand()*.5,1)
 box(0x169dbc,n/2,-4,0,48,1,36)
 for(let i=0;i<85;i++)box(i%3?0x57d9df:0xb1f5ee,rand()*16-5,-3.49,rand()*14-7,.15+rand(),.015,.045)
 // A distant river bend behind the truss remains visible in elevation.
 const bend=new T.Group();scene.add(bend)
 box(0x24b5cf,n/2,-2.69,-6.1,n+4,2.23,.06,bend)
 for(let i=0;i<46;i++)box(i%3?0x68dfe6:0xd5ffff,rand()*n,-1.62-rand()*2,-6,.08+rand()*.47,.024,.05,bend)
 for(const sign of [-1,1]){
  const end=sign===1?n:0
  box(rock,end+sign*6,-2.32,0,12,4,14)
  box(grass,end+sign*6,-.23,0,12,.24,14)
  for(let i=0;i<58;i++){
   const x=end+sign*(rand()*9+.32),y=-.6-rand()*3.6
   const boulder=mesh(stone,i%4===0?0x704849:rock,x,y,7,1.1+rand()*1.5,.32+rand()*.9,.4+rand()*.95)
   boulder.rotation.y=rand()*2
  }
  for(let i=0;i<20;i++){
   const x=end+sign*(i*.53+.3)
   mesh(stone,i%2?grass:pine,x,-.22,7.2,.9,.26+rand()*.34,.65)
  }
  box(0x405167,end+sign*6,-.055,0,12,.11,1)
  for(let i=0;i<12;i++)box(0xfff4bf,end+sign*(i+.5),.006,0,.48,.01,.04)
  for(let i=0;i<26;i++){
   const x=end+sign*(.6+rand()*9),z=-1-rand()*5,h=.55+rand()*1.85
   box(0x67433d,x,h*.15,z,.1,h*.5,.1)
   for(let j=0;j<3;j++)mesh(cone,j===2&&theme===2?grass:pine,x,h*(.4+j*.19),z,h*(.55-.09*j),h*.56,h*(.55-.09*j))
   mesh(stone,rock,end+sign*.13,-1-rand()*2.6,rand()*9-4,rand(),1.6,1.2)
  }
  box(0xced4ce,end,-.35,0,.35,.65,1.34)
  box(0xffb01a,end,-.08,0,.4,.12,1.38)
 }
 const truck=new T.Group();scene.add(truck)
 const part=(c,x,y,z,w,h,d)=>box(c,x,y,z,w,h,d,truck)
 part(0x273246,0,.19,0,1,.14,.51)
 part(0xff6324,.31,.38,0,.35,.38,.5)
 part(0x15405d,.34,.46,0,.32,.15,.51)
 part(0xffc028,-.19,.43,0,.63,.38,.54)
 for(let i=0;i<5;i++)part(0xff9216,-.45+i*.125,.43,0,.035,.31,.56)
 for(const side of [-1,1]){
  part(0xfff0a1,.49,.28,side*.17,.04,.08,.11)
  for(const x of [-.29,.29])for(const hub of [false,true]){
   const size=hub?.12:.26
   mesh(wheel,hub?0xdce2eb:0x192437,x,.13,side*(hub?.315:.26),size,.11,size,truck).rotation.x=Math.PI/2
  }
 }
 const beams=[]
 const palette=[0x485366,0xd68332,0x297bb9,0x393853]
 function draw(edges,frame,angle=0){
  sharp(performance.now())
  bend.visible=angle<.26
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  renderer.setSize(w,h,false)
  const height=Math.max(7.6,(n+2)*h/w),width=height*w/h
  Object.assign(cam,{left:-width/2,right:width/2,top:height/2,bottom:-height/2})
  cam.position.set(n/2+angle*5,angle*5,15);cam.lookAt(n/2,0,0);cam.updateProjectionMatrix()
  let count=0
  for(const [i,[a,b,m]] of edges.entries()){
   const stress=frame?.stress[i]??0
   if(stress<0)continue
   const [x,y]=frame?.p[a]||xy(a),[u,v]=frame?.p[b]||xy(b)
   for(const z of m?[-.5,.5]:[0]){
    const o=beams[count++]??=box(palette[m],0,0,0,1,1,1)
    o.visible=true;o.position.set((x+u)/2,(y+v)/2-(m?0:.055),z)
    o.rotation.z=Math.atan2(v-y,u-x)
    o.scale.set(Math.hypot(u-x,v-y)+.012,m===3?.036:.11,m?.085:1.08)
    const c=stress>.85?0xe92c18:stress>.6?0xffae12:palette[m]
    if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c}))
    o.material=mats.get(c)
   }
  }
  for(let i=count;i<beams.length;i++)beams[i].visible=false
  const x=frame?.x??-.62
  function road(t){
   if(!frame||t<=0||t>=n)return 0
   const j=Math.floor(t),f=t-j
   return frame.p[point(j,0)][1]*(1-f)+frame.p[point(j+1,0)][1]*f
  }
  const left=road(x-.29),right=road(x+.29)
  const fall=frame?.fall||0
  truck.position.set(x,fall?frame.dropY-4.905*fall*fall:(left+right)/2,0)
  truck.rotation.z=fall?-fall*2.7:Math.atan2(right-left,.58)
  renderer.render(scene,cam)
 }
 return {draw,dispose(){for(const g of [cube,stone,cone,wheel])g.dispose();mats.forEach(m=>m.dispose());renderer.dispose()}}
}
