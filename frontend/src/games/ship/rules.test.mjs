import test from 'node:test'
import assert from 'node:assert/strict'
import {canPlace,cellsOf,cleanFleet,cleanRules,computerShot,defaults,fleets,randomFleet,report,rotate} from './rules.mjs'

test('ships stay inside the board without wrapping',()=>{
  assert.deepEqual(cellsOf({at:6,down:false},4,10),[6,7,8,9])
  assert.equal(cellsOf({at:7,down:false},4,10),null)
  assert.deepEqual(cellsOf({at:60,down:true},4,10),[60,70,80,90])
  assert.equal(cellsOf({at:70,down:true},4,10),null)
  for (const at of [-1,100,1.5,'3']) assert.equal(cellsOf({at,down:false},2,10),null)
})

test('touching covers sides and corners, overlap is never allowed',()=>{
  const ships=[{at:0,down:false}]
  const free={...defaults,touch:true}
  for (const at of [10,5,15]) {
    assert.equal(canPlace(ships,1,{at,down:false},defaults),false)
    assert.equal(canPlace(ships,1,{at,down:false},free),true)
  }
  assert.equal(canPlace(ships,1,{at:4,down:true},free),false)
  assert.equal(canPlace(ships,1,{at:20,down:false},defaults),true)
})

test('random and rotated fleets are valid under every rule',()=>{
  for (const size of [8,10]) for (const touch of [true,false]) for (let n=0;n<100;n++) {
    const rules={...defaults,size,touch}
    let ships=randomFleet(rules)
    assert.ok(cleanFleet(ships,rules))
    for (let i=0;i<ships.length;i++) ships=rotate(ships,i,rules)
    assert.ok(cleanFleet(ships,rules))
  }
  for (const bad of [null,[],[{at:0,down:false}],Array(5).fill({at:0,down:false}),Array(5).fill(null)])
    assert.equal(cleanFleet(bad,defaults),null)
  assert.equal(cleanRules({...defaults,size:9}),null)
  assert.equal(cleanRules({...defaults,limit:5}),null)
  assert.equal(cleanRules(),null)
})

test('report only names ships that are fully sunk',()=>{
  const ships=[0,20,40,60,80].map(at=>({at,down:false}))
  const partial=report({ships,shots:[0,9,80]},10)
  assert.deepEqual(partial,{shots:[0,9,80],hits:[0,80],sunk:[]})
  assert.deepEqual(report({ships,shots:[80,81]},10).sunk,[{index:4,at:80,down:false}])
})

test('computer finishes every fleet, never repeats a shot and follows hits',()=>{
  for (const size of [8,10]) for (const touch of [true,false]) for (let n=0;n<15;n++) {
    const rules={...defaults,size,touch}, board={ships:randomFleet(rules),shots:[]}
    while (report(board,size).sunk.length<fleets[size].length) {
      const shot=computerShot(report(board,size),rules)
      assert.ok(shot>=0 && shot<size*size && !board.shots.includes(shot))
      board.shots.push(shot)
    }
  }
  assert.ok([45,54,56,65].includes(computerShot({shots:[55],hits:[55],sunk:[]},defaults,'hard')))
})

test('Máy khó dò theo tàu ngắn nhất còn lại khi chưa bắn trúng',()=>{
  const cell=computerShot({shots:[],hits:[],sunk:[]},defaults,'hard')
  assert.equal((Math.floor(cell/10)+cell%10)%2,0)
})
