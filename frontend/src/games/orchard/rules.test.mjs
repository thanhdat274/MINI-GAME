import test from 'node:test'
import assert from 'node:assert/strict'
import {use,drops,boxes,create,step,drop,aim,radius,floor,dt} from './rules.mjs'
function advance(g,t){for(let n=0;n<t/dt;n++)step(g)}
test('First pair, cooldown, floor and walls',()=>{
 const g=create()
 aim(g,-1);g.next=g.current;assert.equal(g.aim,radius(g.current))
 const k=g.current
 assert.ok(drop(g));assert.ok(!drop(g))
 advance(g,1);drop(g);advance(g,2)
 assert.equal(g.score,10*2**k)
 assert.equal(g.balls.length,1)
 const b=g.balls[0]
 assert.equal(b.k,k+1)
 assert.equal(b.y,floor-radius(b.k))
 assert.ok(b.x>=radius(b.k))
})
const ball=(id,k,x,y)=>({id,k,x,y,vx:0,vy:0,age:1,angle:0})
test('Chain bonus and final pair',()=>{
 const g=create()
 g.balls=[ball(1,0,100,300),ball(2,0,126,300),ball(3,1,113,270)]
 step(g)
 assert.equal(g.score,50)
 assert.equal(g.peak,2)
 assert.equal(g.balls[0].k,2)
 g.balls=[ball(4,10,90,300),ball(5,10,250,300)]
 step(g)
 assert.equal(g.balls.length,0)
})
test('Overflow only after grace period, saved game resumes',()=>{
 const g=create()
 for(const k of [9,8,7,6]){g.current=k;drop(g);advance(g,1.1)}
 assert.ok(!g.end)
 const restored=JSON.parse(JSON.stringify(g))
 advance(restored,3)
 assert.ok(restored.end)
 assert.ok(!drop(restored))
})

test('Thử thách ngày cùng thứ tự quả và dừng sau 80 lần thả',()=>{
 const order=day=>{const g=create({daily:day}),list=[];for(let i=0;i<30;i++){list.push(g.current);g.cool=0;drop(g);g.balls=[]}return list.join('')}
 assert.equal(order('2026-12-30'),order('2026-12-30'))
 assert.notEqual(order('2026-12-30'),order('2026-12-31'))
 const g=create({daily:'2026-12-30'})
 for(let i=0;i<drops;i++){g.cool=0;g.balls=[];assert.ok(drop(g))}
 g.cool=0;assert.ok(!drop(g));g.balls=[];advance(g,2.6);assert.ok(g.end)
})
test('Hộp hẹp, hộp có chốt và vật phẩm',()=>{
 const g=create({box:1});aim(g,0);assert.equal(g.aim,44+radius(g.current))
 const p=create({box:2}),[x,y,r]=boxes[2][3][0]
 p.balls=[ball(1,3,x,200)];advance(p,3)
 assert.ok(Math.hypot(p.balls[0].x-x,p.balls[0].y-y)>=r+radius(3)-1)
 p.balls=[ball(2,0,40,300),ball(3,5,200,300)]
 assert.ok(use(p,'clear'));assert.ok(!use(p,'clear'));assert.equal(p.balls.length,1)
 assert.ok(use(p,'shake'));assert.ok(p.balls[0].vy<0)
})
