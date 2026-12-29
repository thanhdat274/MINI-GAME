import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import {mapFor} from './map.mjs'
import {cellRect,cellAt,stand,bandOf} from './grid.mjs'
import {SIDES,FACE,figure,buildings} from './scenery.mjs'

const inside=(p,r)=>p.x>r.x&&p.x<r.x+r.w&&p.y>r.y&&p.y<r.y+r.h
for(const n of [4,5,6,7,8,9,10])test('bàn '+n+' người: chạm đúng ô, quân và nhà nằm trong ô',()=>{
  const size=mapFor(n).length,side=size/4
  for(let i=0;i<size;i++){
    const r=cellRect(i,side)
    for(const a of [.02,.5,.98])for(const b of [.02,.5,.98])assert.equal(cellAt(r.x+r.w*a,r.y+r.h*b,side),i)
    if(i%side)assert.ok(inside(bandOf(i,side),r))
    for(let m=1;m<=n;m++){
      const spots=Array.from({length:m},(_,k)=>stand(i,side,k,m))
      assert.ok(spots.every(p=>inside(p,r)))
      assert.equal(new Set(spots.map(p=>p.x.toFixed(3)+','+p.y.toFixed(3))).size,m)
    }
  }
  const middle=(side+2)/2
  for(const [x,y] of [[middle,middle],[-.1,1],[1,side+2.1],[NaN,1]])assert.equal(cellAt(x,y,side),-1)
})
test('xúc xắc nổi khối ngửa đúng mặt',()=>{
  const normals=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(a=>new THREE.Vector3(...a))
  for(let v=1;v<=6;v++)assert.ok(normals[SIDES.indexOf(v)].clone().applyQuaternion(FACE[v]).y>.999,'mặt '+v)
  assert.ok([0,2,4].every(k=>SIDES[k]+SIDES[k+1]===7))
})
test('đủ mười quân cờ và năm mức nhà dựng được',()=>{
  const material=new THREE.MeshBasicMaterial(),points=m=>m.mesh(material).geometry.attributes.position.array,count=m=>points(m).length
  assert.equal(new Set(Array.from({length:10},(_,j)=>points(figure(j,'#ff826a')).join())).size,10)
  for(const along of ['x','y'])for(let level=1;level<=5;level++)assert.ok(count(buildings(level,along))>0)
})
