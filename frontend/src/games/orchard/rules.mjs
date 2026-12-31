export const fruits=[
  ['Việt quất',13,'#8188ed'],['Anh đào',17,'#ff5374'],['Mận',22,'#b07be8'],
  ['Quýt',28,'#ff9a31'],['Chanh',35,'#ffdf45'],['Kiwi',42,'#9ad34d'],
  ['Đào',50,'#ff9c95'],['Táo',59,'#f34942'],['Dứa',68,'#ffc53a'],['Dưa lưới',78,'#70d9ac'],['Dưa hấu',89,'#37b878']
]
export const width=360, floor=510, line=88, dt=1/120
export const radius=k=>fruits[k][1]
// Tên, ghi chú, bề dày thành hộp, các chốt [x, y, bán kính]
export const boxes=[
  ['Hộp thường','Rộng rãi',0,[]],
  ['Hộp hẹp','Ít chỗ xoay xở',44,[]],
  ['Hộp có chốt','Quả lăn khó đoán',0,[[118,360,13],[242,360,13]]]
]
export const tools={shake:['🫨','Lắc hộp'],clear:['🧹','Quét quả nhỏ']}
export const drops=80
// Thử thách ngày và đấu online dùng hạt giống nên hai bên nhận cùng thứ tự quả.
// Lắc hộp dùng hạt giống riêng (luck) để không làm lệch thứ tự quả.
function chance(g,key){
  if(!g.daily&&!g.duel)return Math.random()
  g[key]=(Math.imul(1664525,g[key])+1013904223)>>>0
  return g[key]/4294967296
}
const pick=g=>Math.floor(chance(g,'seed')*4)
export function create({box=0,daily='',duel=0}={}){
  const g={box:daily?0:box,daily,seed:[...daily].reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0)>>>0,7),tools:{shake:1,clear:1}}
  if(daily)g.left=drops
  if(duel){g.duel=true;g.seed=duel;g.tick=0}
  g.luck=g.seed^90210
  const current=pick(g)
  return {...g,rest:0,current,next:pick(g),aim:180,balls:[],serial:0,score:0,combo:0,peak:0,cool:0,danger:0,end:false}
}
export function aim(g,x){
  const r=radius(g.current)+boxes[g.box][2]
  g.aim=Math.max(r,Math.min(width-r,x))
}
function ball(g,k,x,y){
  return {id:++g.serial,k,x,y,vx:0,vy:0,age:0,angle:0}
}
export function drop(g){
  if(g.end||g.cool>0||g.left===0)return false
  g.balls.push(ball(g,g.current,g.aim,40))
  g.current=g.next;g.next=pick(g);if(g.daily)g.left--
  aim(g,g.aim)
  g.cool=.46;g.combo=0
  return true
}
export function use(g,name){
  if(g.end||!g.tools[name]||!g.balls.length)return false
  g.tools[name]--;g.combo=0
  if(name==='clear')g.balls=g.balls.filter(b=>b.k>1)
  else for(const b of g.balls){b.vx+=(chance(g,'luck')-.5)*560;b.vy-=120+chance(g,'luck')*300}
  return true
}
function bounds(g,b){
  const r=radius(b.k),[,,inset,pegs]=boxes[g.box],side=r+inset
  for(const [x,y,size] of pegs){
    const dx=b.x-x,dy=b.y-y,d=Math.sqrt(dx*dx+dy*dy)
    if(d>=r+size)continue
    const nx=d?dx/d:0,ny=d?dy/d:-1,speed=b.vx*nx+b.vy*ny
    b.x=x+nx*(r+size);b.y=y+ny*(r+size)
    if(speed<0){b.vx-=1.15*speed*nx;b.vy-=1.15*speed*ny}
  }
  if(b.x<side||b.x>width-side){
    b.x=Math.max(side,Math.min(width-side,b.x))
    b.vx*=-.15
  }
  if(b.y>=floor-r){
    b.y=floor-r
    if(b.vy>0)b.vy=b.vy>90?-b.vy*.16:0
    b.vx*=.94
  }
}
function merge(g,a,b,emit){
  a.gone=b.gone=true
  const k=a.k+1,x=(a.x+b.x)/2,y=(a.y+b.y)/2
  if(k<fruits.length){
    const result=ball(g,k,x,y)
    result.vx=(a.vx+b.vx)*.35
    result.vy=Math.min(0,(a.vy+b.vy)*.25)
    bounds(g,result)
    g.balls.push(result)
  }
  g.peak=Math.max(g.peak,++g.combo)
  const points=10*2**(k-1)*g.combo
  // Cứ 2.500 điểm được thêm một lượt mỗi vật phẩm.
  if(Math.floor((g.score+points)/2500)>Math.floor(g.score/2500)){g.tools.shake++;g.tools.clear++}
  g.score+=points
  emit({x,y,points,combo:g.combo,k})
}
// Fixed time step, with inverse masses proportional to 1 / area.
export function step(g,emit=()=>{}){
  if(g.end)return
  g.cool=Math.max(0,g.cool-dt)
  for(const b of g.balls){
    b.age+=dt
    b.vy+=1150*dt;b.vx*=.997
    b.x+=b.vx*dt;b.y+=b.vy*dt
    b.angle+=b.vx*dt/radius(b.k)
    bounds(g,b)
  }
  for(let pass=0;pass<6;pass++){
    const list=g.balls
    let changed=false
    for(let i=0;i<list.length;i++){
      const a=list[i]
      if(a.gone)continue
      const r=radius(a.k)
      for(let j=i+1;j<list.length;j++){
        const b=list[j]
        if(b.gone)continue
        const dx=b.x-a.x,dy=b.y-a.y,s=radius(b.k),d2=dx*dx+dy*dy
        if(d2>(r+s)**2)continue
        if(a.k===b.k){merge(g,a,b,emit);changed=true;break}
        const d=Math.sqrt(d2),nx=d?dx/d:1,ny=d?dy/d:0
        const share=s*s/(r*r+s*s),overlap=r+s-d
        a.x-=nx*overlap*share;a.y-=ny*overlap*share
        b.x+=nx*overlap*(1-share);b.y+=ny*overlap*(1-share)
        const speed=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny
        if(speed>0){
          const impulse=speed*(speed>90?1.13:1)
          a.vx-=nx*impulse*share;a.vy-=ny*impulse*share
          b.vx+=nx*impulse*(1-share);b.vy+=ny*impulse*(1-share)
        }
      }
    }
    if(changed)g.balls=list.filter(b=>!b.gone)
    g.balls.forEach(b=>bounds(g,b))
  }
  const high=g.balls.some(b=>b.age>.65&&b.y-radius(b.k)<line)
  g.danger=high?g.danger+dt:0
  if(g.danger>=2)g.end=true
  if(g.left===0&&(g.rest+=dt)>=2.5)g.end=true
}

// Đấu 1v1: mỗi hộp chạy theo nhịp 1/120 giây với danh sách thao tác [nhịp, tên, x].
// Trình duyệt và máy chủ chạy cùng hàm này nên ra cùng một hộp, điểm lấy theo máy chủ.
export const duelTicks=120*120, countdown=3000
export function run(g,ops,tick,emit){
  let i=0
  const goal=Math.min(tick,duelTicks)
  for(;;){
    for(;i<ops.length&&ops[i][0]<=g.tick;i++){
      if(ops[i][0]<g.tick)continue
      if(ops[i][1]==='drop'){aim(g,ops[i][2]);drop(g)}
      else use(g,ops[i][1])
    }
    if(g.tick>=goal||g.end)return
    step(g,emit);g.tick++
  }
}
