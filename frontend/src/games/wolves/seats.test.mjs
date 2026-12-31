import test from 'node:test'
import assert from 'node:assert/strict'
import {seats,hit} from './seats.mjs'

// Cỡ sân: máy tính thấp, máy tính vừa, màn lớn, máy tính bảng, điện thoại (cao dần theo số người).
const views=[()=>[560,380],()=>[690,440],()=>[840,600],()=>[900,700],n=>[720,340+n*6],n=>[357,340+n*6],n=>[342,340+n*6]]
test('ghế 1-50 người không đè nhau, không ra ngoài sân, không che lửa trại',()=>{
 for(const v of views)for(let n=1;n<=50;n++){
  const [w,h]=v(n),r=seats(n,w,h),why=`${n} người, sân ${w}x${h}, ghế ${r.w}x${r.h}`
  assert.equal(r.spots.length,n,why)
  r.spots.forEach((p,i)=>{
   assert.ok(p[0]-r.w/2>=0&&p[0]+r.w/2<=w&&p[1]-r.h/2>=0&&p[1]+r.h/2<=h,'ra ngoài: '+why)
   assert.ok(!hit(p,r.center,(r.w+r.center[2])/2,(r.h+r.center[3])/2),'che lửa: '+why)
   for(const q of r.spots.slice(i+1))assert.ok(!hit(p,q,r.w,r.h),'đè nhau: '+why)
  })
 }
})
test('ghế đầu tiên ở giữa cạnh dưới',()=>{
 const r=seats(13,840,600)
 assert.equal(Math.round(r.spots[0][0]),420)
 assert.ok(r.spots[0][1]>500)
})
