import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Mặt nào ngửa lên thì ra số đó. Thứ tự mặt của three.js: +x −x +y −y +z −z.
export const SIDES=[3,4,1,6,2,5]
export const FACE=[null,[0,0,0],[-Math.PI/2,0,0],[0,0,Math.PI/2],[0,0,-Math.PI/2],[Math.PI/2,0,0],[Math.PI,0,0]].map(a=>a&&new THREE.Quaternion().setFromEuler(new THREE.Euler(...a)))

// Gộp mọi khối cùng loại vào một lưới tô màu theo đỉnh, nên cả thành phố chỉ tốn một lần vẽ.
export class Mass{
  constructor(){this.parts=[];this.base=new THREE.Matrix4()}
  add(geometry,color,x=0,y=0,z=0,{ry=0,rx=0,rz=0,sx=1,sy=1,sz=1}={}){
    const g=geometry.index?geometry.toNonIndexed():geometry.clone()
    g.deleteAttribute('uv')
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz)).premultiply(this.base))
    const c=new THREE.Color(color),n=g.attributes.position.count,a=new Float32Array(n*3)
    for(let i=0;i<n;i++)c.toArray(a,i*3)
    g.setAttribute('color',new THREE.BufferAttribute(a,3))
    this.parts.push(g)
    geometry.dispose()
    return this
  }
  // Mọi khối thêm trong fn được đặt theo gốc (x,y,z) và xoay ry.
  at(x,y,z,ry,fn,scale=1){
    const old=this.base
    this.base=old.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,0)),new THREE.Vector3(scale,scale,scale)))
    fn(this)
    this.base=old
    return this
  }
  box(w,h,d,color,x,y,z,o){return this.add(new THREE.BoxGeometry(w,h,d),color,x,y+h/2,z,o)}
  tube(r1,r2,h,color,x,y,z,n=10,o){return this.add(new THREE.CylinderGeometry(r1,r2,h,n),color,x,y+h/2,z,o)}
  ball(r,color,x,y,z,o){return this.add(new THREE.IcosahedronGeometry(r,1),color,x,y,z,o)}
  // Mái dốc hai bên, nóc chạy dọc trục x.
  roof(w,h,d,color,x,y,z,o){
    const s=new THREE.Shape([new THREE.Vector2(-d/2,0),new THREE.Vector2(d/2,0),new THREE.Vector2(0,h)])
    const g=new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:false})
    g.translate(0,0,-w/2);g.rotateY(Math.PI/2)
    return this.add(g,color,x,y,z,o)
  }
  mesh(material){
    const g=mergeGeometries(this.parts)
    this.parts.forEach(p=>p.dispose())
    const m=new THREE.Mesh(g,material)
    m.castShadow=m.receiveShadow=true
    return m
  }
}
// Màu nền, thành bàn, đường kẻ và mặt ô của từng bản đồ.
export const looks={
  viet:{sky:'#b9d3dc',slab:'#3f7a68',line:'#2f5d50',cell:'#e6f2da',street:'#6c7680',land:'#aebcc4'},
  mientay:{sky:'#bfe3ea',slab:'#2f7f8f',line:'#1f5c6b',cell:'#e2f3ee',street:'#4aa7c2',land:'#9cc282'},
  taynguyen:{sky:'#d6cbd6',slab:'#8a4a30',line:'#6d3a26',cell:'#f6ead6',street:'#b4643d',land:'#8fae6e'},
  thegioi:{sky:'#c4cbec',slab:'#4a4f9a',line:'#343a78',cell:'#e9ebfa',street:'#5c6480',land:'#a9b4cb'}
}
const random=seed=>()=>{seed=seed*16807%2147483647;return seed/2147483647}
const pick=(rnd,list)=>list[Math.floor(rnd()*list.length)]

function tree(m,x,y,z,size=1,color='#5d9a2f'){
  m.at(x,y,z,x*3,m=>{
    m.tube(.05,.08,.5,'#8a5a3c',0,0,0,6)
    m.ball(.34,color,0,.72,0,{sy:1.1})
    m.ball(.22,color,.17,.55,.08)
  },size)
}
function lamp(m,x,y,z){
  m.tube(.025,.04,1.05,'#3c4555',x,y,z,6)
  m.ball(.1,'#ffe9a6',x,y+1.1,z)
}
function person(m,x,y,z,color){
  m.tube(.05,.09,.2,color,x,y,z,8)
  m.ball(.065,'#f2c49b',x,y+.25,z)
  m.add(new THREE.ConeGeometry(.14,.1,12),'#f6e3ae',x,y+.33,z)
}
function car(m,x,y,z,ry,color){
  m.at(x,y,z,ry,m=>{
    m.box(.95,.2,.46,color,0,.09,0)
    m.box(.52,.18,.4,'#cfe7f5',-.04,.29,0)
    m.box(.5,.04,.42,color,-.04,.46,0)
    for(const a of [-.29,.29])for(const b of [-.23,.23])m.tube(.09,.09,.05,'#262b38',a,.065,b,10,{rx:Math.PI/2})
    m.box(.02,.07,.34,'#fff3b8',.48,.15,0)
  })
}
// Ghe chở trái cây, có mui.
function boat(m,x,y,z,ry,color){
  m.at(x,y,z,ry,m=>{
    m.add(new THREE.SphereGeometry(.5,14,8,0,Math.PI*2,Math.PI/2,Math.PI/2),color,0,.24,0,{sy:.5,sz:.42})
    m.box(.92,.03,.36,'#8a5a3c',0,.23,0);m.roof(.42,.16,.36,'#c9a063',-.12,.34,0);m.box(.38,.1,.28,'#7a4a2c',-.12,.25,0)
    for(let i=0;i<3;i++)m.ball(.06,['#f08a24','#7fb93a','#f4d029'][i],.2+i*.08,.3,0)
  })
}
function palm(m,x,y,z,size=1){
  m.at(x,y,z,x*2+z,m=>{
    m.tube(.04,.07,1.1,'#8a6b4a',.06,0,0,6,{rz:-.12})
    for(let i=0;i<7;i++){const a=i*.9;m.box(.5,.03,.13,i%2?'#4f9a48':'#6bb04f',.12+Math.cos(a)*.22,1.05,-Math.sin(a)*.22,{ry:a,rz:-.35})}
    for(let i=0;i<3;i++)m.ball(.06,'#c98b3a',.12+Math.cos(i*2)*.09,1,Math.sin(i*2)*.09)
  },size)
}
// Nhà rông: sàn cao, mái tranh vút nhọn.
function rong(m,x,y,z,ry,size=1){
  m.at(x,y,z,ry,m=>{
    for(const a of [-.5,0,.5])for(const b of [-.25,.25])m.tube(.04,.04,.3,'#5b3a26',a,0,b,6)
    m.box(1.3,.05,.8,'#8a5a3c',0,.3,0);m.box(1.1,.32,.56,'#b57a45',0,.35,0);m.box(.22,.28,.04,'#4a2c1c',0,.35,.29)
    m.roof(1.36,1.5,.9,'#c99a54',0,.64,0);m.box(1.4,.06,.08,'#7a4a2c',0,2.1,0)
    m.box(.24,.03,.5,'#8a5a3c',0,.12,.6,{rx:.5})
  },size)
}
// Tháp thép bốn chân.
function tower(m,x,y,z,size=1){
  m.at(x,y,z,0,m=>{
    for(const a of [-1,1])for(const b of [-1,1])m.box(.13,.95,.13,'#9a7450',a*.3,0,b*.3,{rx:-b*.24,rz:a*.24})
    m.box(.72,.07,.72,'#b58a60',0,.62,0);m.tube(.12,.27,.7,'#9a7450',0,.68,0,4,{ry:Math.PI/4})
    m.box(.36,.05,.36,'#b58a60',0,1.36,0);m.tube(.03,.11,.75,'#9a7450',0,1.4,0,4,{ry:Math.PI/4});m.ball(.05,'#ffe9a6',0,2.2,0)
  },size)
}
function bike(m,x,y,z,ry,color){
  m.at(x,y,z,ry,m=>{
    for(const a of [-.19,.19])m.tube(.08,.08,.04,'#262b38',a,.06,0,10,{rx:Math.PI/2})
    m.box(.3,.09,.08,color,0,.12,0)
    m.box(.04,.16,.18,'#3c4555',.15,.2,0)
    m.tube(.05,.07,.18,'#4877c9',-.04,.2,0,8)
    m.ball(.065,'#f2c49b',-.04,.43,0)
    m.add(new THREE.ConeGeometry(.13,.09,12),'#f6e3ae',-.04,.5,0)
  })
}
// Nhà ống: mặt tiền quay về +z.
const walls=['#f3d9a4','#f0b98d','#a9cfc0','#e9e2cf','#e7a69a','#b7c9e2','#f4e08c','#c9d8a6']
function house(m,x,y,z,ry,rnd,floors,w=1.25,d=1.5){
  const wall=pick(rnd,walls),trim='#fff8e6',tile=pick(rnd,['#b8543a','#a5472f','#7a8797','#3f7d74']),awning=pick(rnd,['#e2574c','#2f7fb8','#f0a52e','#2f9e6b'])
  m.at(x,y,z,ry,m=>{
    const h=.72*floors
    m.box(w,h,d,wall,0,0,0)
    m.box(w*.72,.44,.04,'#3f6277',0,.05,d/2)
    for(let i=0;i<5;i++)m.box(w/5,.035,.34,i%2?'#fff':awning,(i-2)*w/5,.56,d/2+.14,{rx:.35})
    for(let f=1;f<floors;f++){
      const b=f*.72
      m.box(w+.04,.05,d+.04,trim,0,b-.03,0)
      for(const s of [-1,1]){
        m.box(w*.28,.36,.04,'#5d8fa8',s*w*.22,b+.2,d/2)
        m.box(w*.32,.03,.07,trim,s*w*.22,b+.16,d/2+.01)
        m.box(.04,.34,.28,'#5d8fa8',w/2,b+.2,s*d*.24)
        m.box(.04,.34,.28,'#5d8fa8',-w/2,b+.2,s*d*.24)
      }
      if(f%2){m.box(w*.86,.04,.24,trim,0,b+.02,d/2+.12);m.box(w*.86,.13,.03,'#47525f',0,b+.06,d/2+.23)}
    }
    if(rnd()<.55)m.roof(w+.16,.42,d+.2,tile,0,h,0)
    else{
      m.box(w+.06,.12,d+.06,trim,0,h,0);m.box(w-.1,.02,d-.1,tile,0,h+.12,0)
      m.tube(.16,.16,.3,'#d5dce2',w*.2,h+.13,-d*.2,12)
      m.box(.26,.16,.2,'#e9edf0',-w*.22,h+.13,d*.1)
    }
  })
}
function stall(m,x,y,z,ry,color){
  m.at(x,y,z,ry,m=>{
    m.box(.8,.3,.4,'#b97a4a',0,0,0)
    for(const a of [-.36,.36])m.tube(.02,.02,.72,'#6a4a34',a,0,.16,5)
    for(let i=0;i<5;i++)m.box(.18,.03,.66,i%2?'#fff':color,(i-2)*.18,.72,.04,{rx:.22})
    for(let i=0;i<4;i++)m.ball(.07,['#f08a24','#e2574c','#7fb93a','#f4d029'][i],-.27+i*.18,.35,.05)
  })
}
// Phố xá quanh bàn. Hai phía gần người xem chỉ đặt vật thấp để không che bàn.
export function surroundings(theme='viet'){
  const m=new Mass(),rnd=random(20260),Y=-.42,look=looks[theme]||looks.viet,river=theme==='mientay',hill=theme==='taynguyen',world=theme==='thegioi'
  m.box(90,.1,90,look.land,0,Y-.16,0)
  m.box(15.2,.5,15.2,'#c5d0d6',0,Y-.08,0)
  m.box(14.6,.06,14.6,'#dbe3e6',0,Y+.4,0)
  const {street}=look
  for(const k of [-9,9]){
    m.box(90,.02,2.5,street,0,Y-.06,k);m.box(2.5,.02,90,street,k,Y-.06,0)
    if(!river&&!hill)for(let a=-30;a<30;a+=1.3){m.box(.6,.02,.08,'#f3f0df',a,Y-.045,k);m.box(.08,.02,.6,'#f3f0df',k,Y-.045,a)}
  }
  if(!river&&!hill)for(let i=0;i<6;i++){m.box(.2,.02,1.5,'#f3f0df',-7.5+i*.36,Y-.04,-9);m.box(1.5,.02,.2,'#f3f0df',9,Y-.04,5.7+i*.36)}
  // Hai phía xa: nhiều dãy nhà ống, càng xa càng cao.
  if(hill){
    // Cao nguyên: hai dãy núi phía xa, bản làng nhà rông xen rừng.
    for(let row=0;row<2;row++)for(let k=-5;k<4;k++){
      const h=4+rnd()*3+row*2.5,a=k*4.6+row*2,b=-17-row*6,color=pick(rnd,row?['#7d93a8','#8c9fb3']:['#5f8a57','#6d9a5c','#547d5c'])
      m.add(new THREE.ConeGeometry(3.6+rnd(),h,7),color,a,Y+h/2-.2,b);if(a>-14)m.add(new THREE.ConeGeometry(3.6+rnd(),h,7),color,b,Y+h/2-.2,a)
    }
    for(const [x,z,r] of [[-5,-12,0],[1,-12.4,.2],[5.6,-12,-.2],[-12,-4,1.57],[-12.4,1,1.4],[-12,5.5,1.7]])rong(m,x,Y-.06,z,r,1.25)
    for(let i=0;i<40;i++){const a=-13+rnd()*19,b=-11-rnd()*3.4;tree(m,i%2?a:b,Y-.06,i%2?b:a,1+rnd()*.7,pick(rnd,['#4c8a3a','#5d9a2f','#79ad35']))}
  }
  else for(let row=0;row<(river?2:4);row++)for(let k=-13;k<9;k++){
    const a=k*1.42+.4,b=-11.4-row*2.7,f=(river?1:world?4:2)+row*(world?2:1)+Math.floor(rnd()*(world?4:2))
    if(Math.abs(a+9)>1.9&&Math.abs(a-9)>1.9)house(m,a,Y-.06,b,row%2?Math.PI:0,rnd,f)
    if(a>-8&&Math.abs(a-9)>1.9)house(m,b,Y-.06,a,row%2?-Math.PI/2:Math.PI/2,rnd,f)
  }
  if(river)for(let i=0;i<34;i++){const a=-14+rnd()*20,b=-10.6-rnd()*7;palm(m,i%2?a:b,Y-.06,i%2?b:a,1.3+rnd()*.7)}
  // Công viên và hồ có tháp ở góc phải.
  m.box(14,.05,18,'#83b544',17.4,Y-.09,-2.6);m.box(14,.05,12,'#83b544',17.4,Y-.09,-16.4)
  m.tube(3,3,.03,'#e9cf95',14.6,Y-.05,-3.4,28);m.tube(2.6,2.6,.04,'#58b7d3',14.6,Y-.04,-3.4,28)
  if(world)tower(m,14.6,Y-.05,-3.4,2.1)
  else if(hill)rong(m,14.6,Y,-3.4,.6,1.3)
  else m.at(14.6,Y,-3.4,.6,m=>{
    m.tube(.75,.9,.12,'#83b544',0,-.02,0,14)
    m.box(.8,.5,.6,'#d8cfae',0,.1,0);m.box(.62,.42,.46,'#cfc49e',0,.6,0);m.box(.4,.34,.32,'#d8cfae',0,1.02,0)
    m.add(new THREE.ConeGeometry(.36,.26,4),'#8c7f5f',0,1.49,0,{ry:Math.PI/4})
    for(const s of [-.2,.2])m.box(.14,.28,.62,'#6f6650',s,.16,0)
  })
  for(let i=0;i<14;i++)tree(m,12+rnd()*8,Y-.05,-15+rnd()*7+(i%2?0:14),1.1+rnd()*.5,pick(rnd,['#5d9a2f','#79ad35','#e58a2e','#f0b429']))
  // Phía gần: nhà thấp mái bằng, hàng quán, cây.
  for(let k=-12;k<10;k++){
    const a=k*1.7
    if(Math.abs(a+9)>2&&Math.abs(a-9)>2){
      house(m,a,Y-.9,12,Math.PI,rnd,2,1.5,1.8)
      if(a>1.5)house(m,12,Y-.9,a,-Math.PI/2,rnd,2,1.5,1.8)
    }
  }
  stall(m,-3,Y,7.05,0,'#e2574c');stall(m,-4.6,Y,7.05,0,'#2f7fb8');stall(m,7.05,Y,-2.2,Math.PI/2,'#2f9e6b');stall(m,7.05,Y,1,Math.PI/2,'#f0a52e')
  for(const k of [-5.6,-1.4,1.8,5.4]){
    tree(m,-7,Y+.4,k,1.05,k>0?'#e58a2e':'#79ad35');tree(m,k,Y+.4,-7,1.05,k>0?'#5d9a2f':'#f0b429')
  }
  for(const k of [-7,7]){lamp(m,k,Y+.4,-7);lamp(m,-7,Y+.4,k)}
  lamp(m,7,Y+.4,7)
  if(river){
    for(const [x,z,r,c] of [[-3.6,-8.6,0,'#c0563f'],[3,-9.4,3,'#2f7fb8'],[-.4,-9,0,'#b8743a'],[6,-8.7,0,'#2f9e6b'],[-8.6,2.4,1.57,'#c0563f'],[-9.3,-2.6,1.57,'#2f7fb8'],[8.6,-5.6,1.57,'#b8743a'],[9.2,.6,1.57,'#2f9e6b'],[-5.6,8.6,0,'#2f7fb8'],[1.6,8.7,3.1,'#c0563f'],[5.4,9.2,0,'#b8743a']])boat(m,x,Y-.02,z,r,c)
  }else{
  car(m,-3.6,Y-.03,-8.5,0,'#f4c92d');car(m,3,Y-.03,-9.5,Math.PI,'#e6a9c6');car(m,-8.5,Y-.03,2.4,Math.PI/2,'#4f9bd9')
  car(m,8.5,Y-.03,-6,Math.PI/2,'#e2574c');car(m,-6,Y-.03,8.5,0,'#6fbf73')
  for(const [x,z,r,c] of [[0,-8.4,0,'#e2574c'],[5.6,-8.6,0,'#2f7fb8'],[-9.4,-4,1.57,'#f0a52e'],[-8.6,-1,1.57,'#2f9e6b'],[8.6,1.8,1.57,'#e2574c'],[9.4,-1.6,-1.57,'#2f7fb8'],[1.8,8.6,3.14,'#f0a52e'],[4.8,9.3,0,'#e2574c']])bike(m,x,Y-.03,z,r,c)
  }
  for(const [x,z,c] of [[-2.2,7.1,'#4877c9'],[-3.9,6.9,'#e2574c'],[7.1,-1,'#f0a52e'],[7,3,'#8a5bc7'],[-6.9,-2.8,'#4877c9'],[2.9,-7,'#e2574c'],[-7,3.6,'#2f9e6b'],[4,7,'#8a5bc7']])person(m,x,Y+.46,z,c)
  return m
}
// Giữa bàn khi nhìn chéo: công viên, lối đi, chùa nhỏ và hồ sen. Trục z của nhóm hướng về người xem.
export function park(half,theme='viet'){
  const m=new Mass(),edge=half*2
  m.box(edge,.06,edge,'#7fb13a',0,-.05,0)
  for(const s of [-1,1]){m.box(edge,.1,.16,'#dba05a',0,-.03,s*(half-.08));m.box(.16,.1,edge,'#dba05a',s*(half-.08),-.03,0)}
  m.at(0,0,0,Math.PI/4,m=>{
    // Lối đi lượn từ sau ra trước.
    for(let i=0;i<=120;i++){
      const z=-4.6+i*.078,x=Math.sin(i/120*Math.PI*2)*.95
      m.tube(.56,.56,.02,'#dba05a',x,.002,z,20);m.tube(.47,.47,.03,'#f0c67c',x,.003,z,20)
    }
    for(let i=0;i<34;i++){
      const s=i%2?1:-1,z=-3+i*.2,x=s*(1.75+(i*7%5)*.42)
      if(Math.abs(x)+Math.abs(z)>half*1.32||z<.75&&z>-2)continue
      m.ball(.1,'#5d9a2f',x,.05,z,{sy:.7});m.ball(.05,['#f58ab0','#fff','#f4d029'][i%3],x,.13,z)
    }
    m.box(5.9,.05,1.7,'#dba05a',0,.02,-.75);m.box(5.6,.06,1.4,'#f0c67c',0,.03,-.75)
    m.box(4.9,.24,.94,'#fffaf0',0,.08,-.75);m.box(4.7,.26,.76,'#d8402f',0,.08,-.75)
    // Công trình tiêu biểu: chợ nổi, nhà rông, tháp thép hoặc chùa hai tầng mái.
    if(theme==='mientay'){
      m.tube(1.5,1.5,.03,'#dba05a',0,.01,-4.1,24,{sz:.62});m.tube(1.36,1.36,.04,'#58b7d3',0,.015,-4.1,24,{sz:.6})
      boat(m,-.45,.04,-4.3,.25,'#c0563f');boat(m,.5,.04,-3.85,-.2,'#2f7fb8')
    }else if(theme==='taynguyen')rong(m,0,.02,-4.15,0,.95)
    else if(theme==='thegioi')tower(m,0,.02,-4.1,1)
    else m.at(0,.02,-4.15,0,m=>{
      m.box(1.6,.12,1.3,'#d9cdb4',0,0,0)
      m.box(1.05,.42,.75,'#c4573c',0,.12,0);m.box(.3,.32,.04,'#5b2c20',0,.12,.38)
      for(const a of [-.45,.45])m.tube(.04,.04,.44,'#8f2f22',a,.12,.46,8)
      m.roof(1.6,.34,1.3,'#8c4a35',0,.54,0);m.box(.6,.24,.42,'#e8b85a',0,.76,0);m.roof(.95,.3,.76,'#8c4a35',0,1,0)
    })
    for(const s of [-1,1]){
      m.tube(.92,.92,.03,'#dba05a',s*3.75,.01,-1.6+.9,20,{sz:.75});m.tube(.8,.8,.04,'#58b7d3',s*3.75,.015,-.7,20,{sz:.75})
      for(let i=0;i<4;i++){m.tube(.13,.13,.02,'#4b9a48',s*3.75+Math.cos(i*1.7)*.45,.055,-.7+Math.sin(i*1.7)*.3,10);if(i%2)m.ball(.07,'#f58ab0',s*3.75+Math.cos(i*1.7)*.45,.11,-.7+Math.sin(i*1.7)*.3)}
      if(theme==='mientay'){palm(m,s*1.75,0,-3.5,.9);palm(m,s*2.5,0,-2.5,.8);palm(m,s*3.7,0,.75,.65)}
      else{tree(m,s*1.6,0,-3.5,.85,s>0?'#e58a2e':'#5d9a2f');tree(m,s*2.5,0,-2.5,.75,s>0?'#5d9a2f':'#f0b429');tree(m,s*3.7,0,.75,.6,'#5d9a2f')}
      m.box(.7,.06,.2,'#a9683c',s*1.15,.14,3.9,{ry:s*.5});m.box(.6,.12,.08,'#6d737d',s*1.15,.02,3.9,{ry:s*.5})
    }
  })
  return m
}
// Giữa bàn khi nhìn từ trên: các khối phố, khối sát mép mang màu nhóm đất gần nhất.
export function town(half,colorNear){
  const m=new Mass(),rnd=random(777),n=5,step=half*2/n
  m.box(half*2,.06,half*2,'#6f7a84',0,-.05,0)
  for(let k=1;k<n;k++)for(let a=-half+.3;a<half;a+=.55){m.box(.24,.01,.035,'#f3f0df',a,.012,-half+k*step);m.box(.035,.01,.24,'#f3f0df',-half+k*step,.012,a)}
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const x=-half+(i+.5)*step,z=-half+(j+.5)*step,b=step-.32,rim=i===0||j===0||i===n-1||j===n-1
    m.box(b,.05,b,'#d3dbde',x,.0,z)
    if(i===2&&j===2){m.box(b-.1,.02,b-.1,'#f0c67c',x,.05,z);continue}
    if((i+j*2)%7===3){
      m.box(b-.12,.02,b-.12,'#7fb13a',x,.05,z);m.tube(b*.2,b*.2,.02,'#58b7d3',x,.07,z,16)
      for(let k=0;k<5;k++)tree(m,x+Math.cos(k*1.26)*b*.35,.06,z+Math.sin(k*1.26)*b*.35,.42,pick(rnd,['#5d9a2f','#79ad35','#e58a2e']))
      continue
    }
    for(const u of [-1,1])for(const v of [-1,1]){
      const w=b*.42,h=.35+rnd()*(rim?.5:.95),cx=x+u*b*.235,cz=z+v*b*.235,main=rim?colorNear(cx,cz):pick(rnd,['#e8dcc0','#c9d2d8','#d9b08c','#b9c7cf','#efe6d2'])
      const roof=new THREE.Color(main).lerp(new THREE.Color('#fff'),.28),kind=Math.floor(rnd()*4)
      if(kind===0){m.tube(w*.48,w*.5,h,main,cx,.05,cz,18);m.tube(w*.36,w*.36,.03,roof,cx,h+.05,cz,18)}
      else{
        m.box(w,h,w,main,cx,.05,cz);m.box(w*.84,.03,w*.84,roof,cx,h+.05,cz)
        if(kind===1)m.roof(w*1.04,.2,w*1.04,main,cx,h+.05,cz)
        if(kind===2){m.box(w*.34,.1,w*.24,'#eef2f4',cx-w*.16,h+.08,cz);m.tube(.06,.06,.12,'#9fb0ba',cx+w*.2,h+.08,cz+w*.18,8)}
        if(kind===3)m.box(w*.5,.02,w*.32,'#58c7e3',cx,h+.08,cz)
      }
      if(h>.6)for(let f=.2;f<h-.1;f+=.18)m.box(w*1.01,.05,w*1.01,'#5d8fa8',cx,f,cz)
    }
  }
  return m
}

// Mười quân cờ. Phần thân lấy màu người chơi.
const figures=[
  (m,c)=>{m.tube(.07,.2,.26,c,0,.08,0,14);m.ball(.11,'#f2c49b',0,.42,0);m.add(new THREE.ConeGeometry(.3,.22,20),'#f7e2a6',0,.56,0)},
  (m,c)=>{m.add(new THREE.SphereGeometry(.3,14,8,0,Math.PI*2,Math.PI/2,Math.PI/2),c,0,.32,0,{sz:.5,sy:.75});m.box(.6,.03,.28,'#8a5a3c',0,.31,0);m.tube(.018,.018,.5,'#6a4a34',0,.32,0,6);m.box(.32,.36,.02,'#fff3d8',.15,.42,0)},
  (m,c)=>{m.ball(.21,c,0,.33,0,{sx:1.35});m.ball(.13,c,.31,.42,0);for(const s of [-1,1]){m.add(new THREE.ConeGeometry(.05,.3,8),'#fff3d8',.31,.55,s*.17,{rx:s*.9});for(const a of [-.15,.15])m.tube(.045,.05,.2,'#3a3440',a,.07,s*.1,8)}},
  (m,c)=>{for(const a of [-.24,.24])m.tube(.12,.12,.07,'#262b38',a,.145,0,16,{rx:Math.PI/2});m.box(.42,.14,.14,c,0,.2,0);m.box(.2,.06,.13,'#3a3440',-.1,.34,0);m.box(.05,.28,.07,c,.19,.26,0);m.box(.04,.04,.3,'#dfe6ea',.17,.52,0);m.ball(.05,'#ffe9a6',.24,.44,0)},
  (m,c)=>{m.ball(.24,c,0,.38,0,{sy:.95});m.tube(.12,.12,.05,'#e8b429',0,.58,0,14);m.tube(.12,.12,.05,'#e8b429',0,.12,0,14);m.tube(.015,.015,.14,'#6a4a34',0,.62,0,6)},
  (m,c)=>{m.tube(.2,.14,.3,c,0,.1,0,18);m.tube(.17,.17,.02,'#5b3420',0,.39,0,18);m.add(new THREE.TorusGeometry(.09,.03,8,16),c,.21,.27,0);m.tube(.26,.26,.03,'#fff8e6',0,.07,0,20)},
  (m,c)=>{m.ball(.2,c,0,.33,0,{sx:1.5,sz:.65});m.add(new THREE.ConeGeometry(.17,.24,4),c,-.36,.33,0,{rz:-Math.PI/2,sz:.35});m.add(new THREE.ConeGeometry(.1,.18,4),'#fff3d8',0,.53,0,{sz:.3});for(const s of [-1,1])m.ball(.035,'#262b38',.2,.38,s*.1)},
  (m,c)=>{m.tube(.24,.24,.3,c,0,.1,0,20);for(const y of [.1,.37])m.tube(.255,.255,.035,'#e8b429',0,y,0,20);m.tube(.21,.21,.02,'#fff3d8',0,.4,0,20);for(const s of [-1,1])m.tube(.018,.018,.34,'#8a5a3c',s*.05,.43,0,6,{rz:Math.PI/2+s*.3})},
  (m,c)=>{m.box(.42,.08,.36,'#d9cdb4',0,.07,0);m.box(.28,.18,.24,c,0,.15,0);m.roof(.46,.14,.4,'#a5472f',0,.33,0);m.box(.18,.12,.16,c,0,.42,0);m.roof(.32,.14,.28,'#a5472f',0,.53,0)},
  (m,c)=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.12:.27,a=i*Math.PI/5+Math.PI/2;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}const g=new THREE.ExtrudeGeometry(s,{depth:.08,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2});g.translate(0,0,-.04);m.tube(.04,.06,.14,'#e8b429',0,.07,0,8);m.add(g,c,0,.42,0)}
]
export function figure(j,color){
  const m=new Mass()
  m.tube(.25,.29,.08,color,0,0,0,24);m.tube(.3,.3,.02,'#1b2140',0,0,0,24)
  // Quân quay mặt về phía người nhìn chéo.
  m.at(0,0,0,Math.PI/4,m=>figures[j%figures.length](m,color))
  return m
}
// Nhà và khách sạn, mái theo màu chủ. Đất chưa xây thì cắm cờ của chủ.
export function buildings(level,along,color){
  const m=new Mass(),turn=along==='y'?Math.PI/2:0
  m.at(0,0,0,turn,m=>{
    if(!level){m.at(.32,0,0,Math.PI/4-turn,m=>{m.tube(.07,.09,.05,'#2b3147',0,0,0,12);m.tube(.02,.02,.46,'#2b3147',0,.04,0,6);m.box(.36,.25,.03,'#fff',.18,.26,-.01);m.box(.31,.2,.04,color,.18,.285,0)})}
    else if(level===5){m.box(.7,.46,.29,'#e2372f',0,0,0);m.roof(.8,.22,.4,color,0,.46,0);for(const a of [-.2,0,.2]){m.box(.1,.09,.3,'#ffe9a6',a,.08,0);m.box(.1,.09,.3,'#ffe9a6',a,.25,0)}}
    else for(let k=0;k<level;k++){const x=(k-(level-1)/2)*.235;m.box(.18,.24,.26,'#fff8e6',x,0,0);m.box(.07,.13,.28,'#7a4a2c',x,0,0);m.roof(.22,.19,.36,color,x,.24,0)}
  })
  return m
}
// Ga tàu.
export function train(along){
  const m=new Mass()
  m.at(0,0,0,along==='y'?Math.PI/2:0,m=>{
    m.box(.8,.03,.26,'#8a6b4a',0,0,0);m.box(.26,.24,.18,'#d8402f',-.22,.06,0);m.box(.3,.03,.22,'#2b3147',-.22,.3,0)
    m.tube(.08,.08,.36,'#2b3147',.12,-.02,0,12,{rz:Math.PI/2});m.tube(.035,.025,.12,'#2b3147',.22,.22,0,8)
    for(const a of [-.26,0,.2])m.box(.1,.1,.22,'#e8b429',a,.02,0)
  })
  return m
}
// Vật đứng ở điểm đỗ: tàu hỏa, tàu khách, xe khách hoặc máy bay.
export function station(along,theme){
  if(!['mientay','taynguyen','thegioi'].includes(theme))return train(along)
  const m=new Mass()
  m.at(0,0,0,along==='y'?Math.PI/2:0,m=>{
    if(theme==='mientay'){
      m.box(.84,.02,.3,'#58b7d3',0,0,0)
      m.add(new THREE.SphereGeometry(.36,14,8,0,Math.PI*2,Math.PI/2,Math.PI/2),'#d8402f',0,.2,0,{sy:.5,sz:.36})
      m.box(.42,.12,.2,'#fff8e6',-.02,.2,0);m.box(.36,.05,.21,'#5d8fa8',-.02,.24,0);m.box(.48,.03,.24,'#2f7fb8',-.02,.32,0);m.tube(.03,.03,.1,'#e8b429',-.12,.34,0,8)
    }else if(theme==='taynguyen'){
      m.box(.72,.26,.24,'#f0a52e',0,.08,0);m.box(.66,.11,.25,'#cfe7f5',.01,.2,0);m.box(.68,.03,.22,'#fff8e6',0,.34,0);m.box(.73,.04,.25,'#d8402f',0,.12,0)
      for(const a of [-.23,.23])m.tube(.07,.07,.27,'#262b38',a,-.065,0,12,{rx:Math.PI/2})
    }else{
      m.tube(.075,.075,.56,'#fff',0,-.06,0,14,{rz:Math.PI/2});m.add(new THREE.ConeGeometry(.075,.16,14),'#fff',.36,.22,0,{rz:-Math.PI/2});m.add(new THREE.ConeGeometry(.075,.18,14),'#e9edf0',-.37,.22,0,{rz:Math.PI/2})
      m.box(.17,.02,.78,'#c7d4e6',.02,.2,0);m.box(.09,.02,.3,'#c7d4e6',-.36,.24,0);m.box(.11,.17,.025,'#4a4f9a',-.37,.25,0)
      for(const s of [-1,1])m.tube(.035,.035,.12,'#5c6480',.06,.1,s*.2,10,{rz:Math.PI/2})
    }
  })
  return m
}
