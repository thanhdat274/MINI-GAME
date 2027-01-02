import test from 'node:test'
import assert from 'node:assert/strict'
import {roomLoop,steerStick,releaseStick} from './live3d.mjs'

test('Cần ảo chống trôi, giữ ngón đầu tiên, không bị kẹt sau khi hủy',()=>{
  const stick={current:{style:{}}},pad={}
  const el={setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0,width:100,height:100})}
  const press=(pointerId,clientX)=>steerStick(pad,stick,{type:'pointerdown',pointerId,clientX,clientY:50,currentTarget:el})
  press(1,52)
  assert.equal(pad.x,0)
  press(1,100)
  press(2,0)
  releaseStick(pad,stick,{pointerId:2})
  assert.equal(pad.x,1)
  releaseStick(pad,stick,{pointerId:1})
  assert.equal(pad.x,0)
  assert.equal(stick.current.style.transform,'')
  press(2,0)
  assert.equal(pad.x,-1)
})

test('Phòng 3D giảm tần suất khi lỗi, nối lại không chồng yêu cầu và dọn bộ hẹn giờ',async t=>{
  globalThis.window=new EventTarget()
  globalThis.document=new EventTarget()
  t.mock.timers.enable({apis:['setTimeout']})
  const tick=async ms=>{t.mock.timers.tick(ms);await Promise.resolve();await Promise.resolve()}
  let calls=0,resets=0
  const pending=Promise.withResolvers()
  const stop=roomLoop(()=>++calls===3?pending.promise:false,75,()=>resets++)
  t.after(()=>{stop();delete globalThis.window;delete globalThis.document})
  await tick(50)
  await tick(249)
  assert.equal(calls,1)
  await tick(1)
  await tick(499)
  assert.equal(calls,2)
  window.dispatchEvent(new Event('offline'))
  assert.equal(resets,1)
  window.dispatchEvent(new Event('online'))
  await tick(0)
  window.dispatchEvent(new Event('pageshow'))
  await tick(0)
  assert.equal(calls,3)
  pending.resolve(true)
  await Promise.resolve()
  await tick(0)
  assert.equal(calls,4)
  stop()
  window.dispatchEvent(new Event('online'))
  await tick(10000)
  assert.equal(calls,4)
})
