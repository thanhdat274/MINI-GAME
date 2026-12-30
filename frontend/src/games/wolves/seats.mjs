// Xếp ghế quanh lửa trại theo kích thước thật của sân (px).
// Ít người thì một vòng, đông thì thêm vòng trong; chọn cỡ ghế lớn nhất mà không đè nhau.
const SIZES=[[116,86],[104,80],[92,74],[82,68],[74,62],[66,56],[60,50],[54,46],[48,42],[44,38],[40,35],[36,32]]
const GAP=4,STEPS=[1.42,1.25,1.12,1.6]
export const sayRoom=24
export const centerSize=(n,w,h)=>n>13?[Math.min(180,w*.36),Math.min(140,h*.3)]:[Math.min(240,w*.38),Math.min(220,h*.4)]
export const hit=(a,b,w,h)=>Math.abs(a[0]-b[0])<w-1e-6&&Math.abs(a[1]-b[1])<h-1e-6

// c điểm cách đều trên elip, bắt đầu từ giữa cạnh dưới, đi theo chiều kim đồng hồ.
function ring(a,b,c,shift=0){
 const N=180,at=t=>[-a*Math.sin(t),b*Math.cos(t)],sum=[0]
 let last=at(0)
 for(let i=1;i<=N;i++){
  const p=at(2*Math.PI*i/N)
  sum.push(sum[i-1]+Math.max(Math.abs(p[0]-last[0]),Math.abs(p[1]-last[1])))
  last=p
 }
 let i=0
 return Array.from({length:c},(_,k)=>{
  const want=(k+shift)*sum[N]/c
  while(i<N&&sum[i+1]<want)i++
  return at(2*Math.PI*(i+(want-sum[i])/((sum[i+1]-sum[i])||1))/N)
 })
}
const clear=list=>list.every((p,i)=>list.slice(i+1).every(q=>!hit(p,q,1,1)))

function arrange(n,a,b,cx,cy,step){
 const placed=[]
 for(let r=0;placed.length<n&&a-r*step>.3&&b-r*step>.3;r++){
  const x=a-r*step,y=b-r*step,need=n-placed.length
  let best=[]
  for(let c=Math.min(need+(r?12:0),60);c>0;c--){
   if(c<=best.length)break
   for(const shift of r?[0,.5,.25]:[0]){
    const all=ring(x,y,c,shift)
    if(!clear(all))continue
    const list=all.filter(p=>!hit(p,[0,0],cx,cy)&&placed.every(q=>!hit(p,q,1,1)))
    if(list.length>best.length)best=list
   }
  }
  // Vòng cuối còn dư chỗ thì rải đều.
  placed.push(...(best.length>need?Array.from({length:need},(_,i)=>best[Math.floor(i*best.length/need)]):best))
 }
 return placed.length===n?placed:null
}

export function seats(n,w,h){
 const [cw,ch]=centerSize(n,w,h),top=n>13?0:sayRoom,H=h-top
 const put=(sw,sh,list)=>({w:sw,h:sh,spots:list.map(([x,y])=>[w/2+x*(sw+GAP),top+H/2+y*(sh+GAP)]),center:[w/2,top+H/2,cw,ch]})
 for(const [sw,sh] of SIZES){
  // Tổng diện tích ghế đã vượt sân thì khỏi thử.
  if(n*(sw+GAP)*(sh+GAP)>w*H*.9)continue
  const uw=sw+GAP,uh=sh+GAP,a=(w-sw-GAP*2)/2/uw,b=(H-sh-GAP*2)/2/uh
  if(a<=0||b<=0)continue
  for(const step of STEPS){
   const list=arrange(n,a,b,(cw+sw)/2/uw,(ch+sh)/2/uh,step)
   if(list)return put(sw,sh,list)
   if(n<=8)break
  }
 }
 const [sw,sh]=SIZES.at(-1)
 return put(sw,sh,ring(Math.max(0,w-sw)/2/(sw+GAP),Math.max(0,H-sh)/2/(sh+GAP),n))
}
