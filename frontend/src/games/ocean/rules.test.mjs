import test from 'node:test'
import assert from 'node:assert/strict'
import {control,create,advance,level,ranking} from './rules.mjs'
function setup(skin=0,map=0,online=false){
 const g=create(map,[{name:'A',skin},{name:'B',skin:0}].slice(0,online?2:1),online)
 g.sea=[]
 return g
}
const food=(p,kind='fish')=>({kind,id:9,x:p.x,y:p.y,r:9,vx:0,vy:0})
test('Ăn 25 con lên cấp 6 và có thưởng ở vực sâu',()=>{
 const g=setup(0,2),p=g.players[0]
 for(let i=0;i<25;i++){
  g.sea=[food(p)]
  advance(g,.01)
 }
 assert.equal(level(p),6)
 assert.equal(p.score,675)
 assert.ok(g.won)
})
test('Hết khiên, cá mập và sứa trừ mạng',()=>{
 const g=setup(1),p=g.players[0]
 p.safe=0
 control(g,0,0,0,true)
 g.sea=[food(p,'jelly')]
 advance(g,.1)
 assert.equal(p.lives,3)
 for(let i=0;i<3;i++){
  g.sea=[];advance(g,3.2)
  g.sea=[food(p,i?'shark':'jelly')]
  advance(g,.1)
 }
 assert.ok(g.end)
 assert.equal(p.lives,0)
})
test('Tăng tốc và hút mồi',()=>{
 const g=setup(),p=g.players[0]
 control(g,0,1,0,true);advance(g,.5)
 assert.ok(p.x>585)
 const a=setup(2),b=a.players[0]
 a.sea=[{...food(b),x:b.x+125}]
 control(a,0,0,0,true);advance(a,1)
 assert.equal(b.food,1)
})
test('Ăn đối thủ, hồi sinh, xếp hạng và hết giờ',()=>{
 const g=setup(0,0,true),[a,b]=g.players
 Object.assign(a,{safe:0,r:28,x:b.x,y:b.y,food:10})
 Object.assign(b,{safe:0,food:5,r:23})
 advance(g,.05)
 assert.equal(b.food,2)
 assert.equal(a.score,100)
 assert.ok(b.safe>0)
 advance(g,121)
 assert.ok(g.end)
 assert.equal(ranking(g)[0],a)
})
test('Cá tái xuất có thể được người chơi thứ hai ăn',()=>{
 const g=setup(0,0,true),[a,b]=g.players
 g.sea=[{...food(a),wait:.001,id:7}]
 const replay=structuredClone(g)
 advance(g,.02);advance(replay,.02)
 assert.deepEqual(g.sea,replay.sea)
 Object.assign(g.sea[0],{x:b.x,y:b.y})
 advance(g,.01)
 assert.equal(b.food,1)
 assert.equal(a.food,0)
})

test('Biển băng: trượt theo đà và không xuyên qua tảng băng',async()=>{
 const {floes}=await import('./rules.mjs')
 const swim=map=>{
  const g=create(map,[{name:'A',skin:0}],false),p=g.players[0]
  g.sea=[];Object.assign(p,{x:300,y:300})
  control(g,0,1,0);advance(g,1);control(g,0,0,0)
  const x=p.x;advance(g,1);return p.x-x
 }
 assert.ok(swim(4)>swim(0)*3)
 const g=create(4,[{name:'A',skin:0}],false),p=g.players[0],[x,y,r]=floes[0]
 g.sea=[];Object.assign(p,{x:x-120,y})
 control(g,0,1,0);advance(g,4)
 assert.ok(Math.hypot(p.x-x,p.y-y)>=r+p.r*.8-1)
})
