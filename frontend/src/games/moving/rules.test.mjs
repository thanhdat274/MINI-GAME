import test from 'node:test'
import assert from 'node:assert/strict'
import {stages,level,start,control,advance,nearest,holders} from './rules.mjs'

// Use movement commands only, including the narrow turn from the dining room.
function complete(id){
 const g=start(id,1,0),p=g.people[0]
 function cmd(d={},dt=50){control(g,0,{match:1,...d},g.time);advance(g,g.time+dt)}
 function go(x,z,near=false){
  for(let i=0;i<190;i++){
   if(near&&nearest(g,p)===current)return
   if(p.hold<0&&!near&&current>=0&&g.items[current].loaded)return
   const dx=x-p.x,dz=z-p.z
   if(Math.hypot(dx,dz)<.24)break
   cmd({x:dx*2,z:dz*2})
  }
 }
 let current=-1
 for(const i of [0,2,3,1,4,6,5]){
  const b=g.items[i];if(!b)continue
  current=-1
  if(i)go(-1.5,0)
  if(i>=4)go(-4.45,0)
  if(i===4&&level(id).map>=4)go(-4.45,3.3)
  current=i
  go(b.x,b.z,true)
  cmd({action:'grab'})
  if(p.hold!==i)throw Error('grab '+id+' '+i+' at '+[p.x,p.z,p.hold])
  if(i===1)for(let k=0;k<12;k++)cmd({r:-1})
  if(i===4&&level(id).map>=4){
   for(let k=0;k<12;k++)cmd({r:1})
   go(-4.41,3.3);go(-4.41,0)
   for(let k=0;k<12;k++)cmd({r:-1})
  }
  go(b.x,0)
  go(6.9,0)
  for(let j=0;j<85&&!b.loaded;j++)cmd()
  if(!b.loaded)throw Error('stuck '+id+' '+i+' at '+[p.x,p.z,b.a])
 }
 return g
}
test('All fifteen stages can be cleared solo without damage',()=>{
 for(let i=1;i<=stages.length;i++){
  const g=complete(i)
  assert.equal(g.phase,'end')
  assert.equal(g.stars,3,stages[i-1])
 }
})
test('Two players can share a sofa and one can release without throwing the other',()=>{
 const g=start(2,2,0),b=g.items[1]
 for(const [i,p] of g.people.entries()){
  p.x=b.x+1;p.z=b.z+(i?1:-1)
  control(g,i,{match:1,action:'grab',x:1},0)
 }
 assert.equal(holders(g,1).length,2)
 advance(g,240)
 assert.ok(b.v>2.2)
 control(g,0,{match:1,action:'throw'},250)
 assert.equal(holders(g,1).length,1)
 assert.equal(b.vy,0)
})
test('A vase fits through the window only when thrown, then takes impact damage',()=>{
 const g=start(1,1,0),b=g.items[2],p=g.people[0]
 p.z=3.25
 for(let i=0;i<12;i++){
  control(g,0,{match:1,x:1,action:i?'':'grab'},g.time)
  advance(g,g.time+100)
 }
 assert.ok(b.x<1)
 control(g,0,{match:1,x:1,action:'throw'},g.time)
 advance(g,g.time+1600)
 assert.ok(b.x>1)
 assert.equal(b.damage,true)
})
test('Input expires and stale commands cannot move a new round',()=>{
 const g=start(1,1,0,2),p=g.people[0]
 control(g,0,{match:1,action:'grab'},0)
 assert.equal(p.hold,-1)
 control(g,0,{match:2,x:Infinity,z:100},0)
 advance(g,3000)
 assert.ok(Math.abs(p.u)<.01&&Number.isFinite(p.x))
 advance(g,g.until)
 assert.equal(g.phase,'end')
 assert.equal(g.stars,0)
})
