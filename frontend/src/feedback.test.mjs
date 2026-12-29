import test from 'node:test'
import assert from 'node:assert/strict'
import {outputFor,setVolume,volumeOf,calmMode,setReduced} from './feedback.mjs'

function setup(t) {
  const classes=new Set(),store=new Map()
  globalThis.window=new EventTarget()
  globalThis.document=Object.assign(new EventTarget(),{hidden:false,documentElement:{classList:{
    contains:key=>classes.has(key),toggle:(key,on)=>on?classes.add(key):classes.delete(key)
  }}})
  globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)}
  t.after(()=>{
    setVolume(100)
    setReduced(false)
    delete globalThis.window
    delete globalThis.document
    delete globalThis.localStorage
  })
  return {classes,store}
}
test('Âm lượng chung, ẩn tab và đóng bộ phát',t=>{
  const {store}=setup(t)
  const levels=[]
  const ctx=Object.assign(new EventTarget(),{createGain:()=>({
    connect(){},gain:{setTargetAtTime:v=>levels.push(v)}
  })})
  setVolume(35)
  const node=outputFor(ctx)
  assert.equal(node.gain.value,.35)
  assert.equal(outputFor(ctx),node)
  document.hidden=true
  document.dispatchEvent(new Event('visibilitychange'))
  setVolume(120)
  assert.equal(volumeOf(),100)
  document.hidden=false
  document.dispatchEvent(new Event('visibilitychange'))
  setVolume(-4)
  assert.equal(store.get('cv-volume'),'0')
  ctx.state='closed'
  ctx.dispatchEvent(new Event('statechange'))
  setVolume(75)
  assert.deepEqual(levels,[0,0,1,0])
})
test('Giảm chuyển động theo cài đặt, chế độ tiết kiệm hoặc hệ thống',t=>{
  const {classes}=setup(t)
  assert.equal(calmMode(),false)
  setReduced(true)
  assert.ok(calmMode() && classes.has('cv-calm'))
  setReduced(false)
  classes.add('cv-light')
  assert.ok(calmMode())
  classes.clear()
  globalThis.matchMedia=()=>({matches:true})
  t.after(()=>{delete globalThis.matchMedia})
  assert.ok(calmMode())
})
