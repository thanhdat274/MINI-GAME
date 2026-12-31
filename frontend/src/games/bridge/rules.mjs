export const materials=['Mặt đường','Gỗ','Thép','Cáp']
export const spans=['Thung lũng thông','Hẻm đá đỏ','Đỉnh tuyết','Vịnh ngọc','Chiều cao nguyên']
export function level(id){
 const n=4+Math.floor((id-1)/10), k=(id-1)%10
 return {id,n,theme:Math.floor(k/2),load:14+k*2+(n-4)*4,budget:n*(192-k*2),depth:2+k%2}
}
export const point=(x,y)=>x*10+y+3
export const xy=i=>[Math.floor(i/10),i%10-3]
export const price=([a,b,m])=>{
 const [x,y]=xy(a),[u,v]=xy(b)
 return Math.round(Math.hypot(x-u,y-v)*[30,18,39,12][m])
}
export const cost=edges=>edges.reduce((s,e)=>s+price(e),0)
export function valid(l,e){
 if(!Array.isArray(e)||e.length!==3||!e.every(Number.isInteger))return false
 const [a,b,m]=e,[x,y]=xy(a),[u,v]=xy(b)
 if(a>=b||x<0||u>l.n||Math.min(y,v)<-l.depth||Math.max(y,v)>3||m<0||m>3)return false
 if(!y&&!v)return !m&&u===x+1
 return m>0&&Math.hypot(x-u,y-v)<=(m===3?5:2.25)
}
export function deck(l){return Array.from({length:l.n},(_,i)=>[point(i,0),point(i+1,0),0])}
export function sample(l,m=2){
 const edges=deck(l)
 for(let i=0;i<l.n;i++){
  const a=point(i,0),b=a+10
  edges.push([a,a+1,m],[a+1,b+1,m],i<l.n/2?[a+1,b,m]:[a,b+1,m])
 }
 const b=point(l.n,0)
 return [...edges,[b,b+1,m]]
}
// Fixed-step axial spring truss. Units: one grid interval, seconds, scaled mass.
export function simulate(l,edges,view=false){
 if(!Array.isArray(edges)||edges.length>80||!edges.every(e=>valid(l,e))||
 new Set(edges.map(([a,b])=>a*100+b)).size!==edges.length||edges.filter(e=>!e[2]).length!==l.n)return null
 const nodes={},frames=[]
 function node(id){
  const [x,y]=xy(id)
  return nodes[id]??={x,y,v:0,w:0,m:.25,fixed:!y&&(x===0||x===l.n)}
 }
 const bars=edges.map(([i,j,m])=>{
  const a=node(i),b=node(j),len=Math.hypot(a.x-b.x,a.y-b.y)
  a.m+=len*[.65,.25,.48,.1][m];b.m+=len*[.65,.25,.48,.1][m]
  return {a,b,len,m,s:0}
 })
 const all=Object.values(nodes),dt=1/480
 let fail='',stop=2880,peak=0,drop=-1,dropY=0
 for(let t=0;t<=stop;t++){
  const x=(t/2880)*(l.n+2)-1
  for(const a of all){a.fx=-a.v*2;a.fy=-9.81*a.m-a.w*2}
  if(drop<0)for(const wheel of [x-.29,x+.29]){
   if(wheel<=0||wheel>=l.n)continue
   const i=Math.floor(wheel),f=wheel-i
   nodes[point(i,0)].fy-=4.905*l.load*(1-f)
   nodes[point(i+1,0)].fy-=4.905*l.load*f
  }
  for(const bar of bars){
   if(bar.broken)continue
   const {a,b,len,m}=bar,dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1e-8
   const rate=((b.v-a.v)*dx+(b.w-a.w)*dy)/d
   let force=([45000,24000,95000,42000][m]*(d-len)+42*rate)/len
   if(m===3)force=Math.max(0,force)
   const limit=[1250,255,2200,680][m]/(force<0?len*len:1)
   bar.s=Math.abs(force)/limit
   peak=Math.max(peak,bar.s)
   if(bar.s>1){bar.broken=true;continue}
   a.fx+=force*dx/d;a.fy+=force*dy/d;b.fx-=force*dx/d;b.fy-=force*dy/d
  }
  for(const a of all)if(!a.fixed){
   a.v+=dt*a.fx/a.m;a.w+=dt*a.fy/a.m;a.x+=dt*a.v;a.y+=dt*a.w
  }
  if(!fail){
   if(bars.some(b=>b.broken))fail='Thanh vượt giới hạn chịu lực'
   else if(bars.some(b=>!b.m&&Math.abs(b.a.y)>.04*l.n))fail='Mặt cầu võng quá mức'
   if(fail){if(!view)break;stop=t+430}
  }
  if(view&&fail&&drop<0&&x>0&&x<l.n){
   const road=bars.find(b=>!b.m&&b.a===nodes[point(Math.floor(x),0)])
   if(road.broken||Math.abs(road.a.y-road.b.y)>.55){
    drop=t;dropY=(road.a.y+road.b.y)/2
   }
  }
  if(view&&t%12===0)frames.push({x,dropY,fall:drop<0?0:(t-drop)*dt,p:Object.fromEntries(Object.entries(nodes).map(([i,a])=>[i,[a.x,a.y]])),stress:bars.map(b=>b.broken?-1:b.s),fail})
 }
 return {frames,fail,peak,cost:cost(edges)}
}
