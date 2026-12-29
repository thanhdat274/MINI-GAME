import test from 'node:test'
import assert from 'node:assert/strict'
import {later,retryDelay,pollVisible} from './later.js'
import {connect} from './games/bomb/net.js'

function browser(t) {
  globalThis.window=new EventTarget()
  globalThis.document=new EventTarget()
  t.after(()=>{delete globalThis.window;delete globalThis.document})
}

test('retry slows down, wakes once on reconnect and respects cancellation',t=>{
  browser(t)
  assert.deepEqual([0,1,2,3,4,50].map(n=>retryDelay(550,n)),[550,1100,2200,4400,6000,6000])
  let calls=0
  const run=()=>calls++
  later(run,6000)
  window.dispatchEvent(new Event('online'))
  window.dispatchEvent(new Event('pageshow'))
  assert.equal(calls,1)
  later(run,6000)()
  document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(calls,1)
})

test('reconnect cannot roll back a newer room or deliver its stale packets',async t=>{
  browser(t)
  const delayed=Promise.withResolvers()
  const rooms=[], packets=[]
  let calls=0
  const room={version:2,me:'a',host:'a',slots:[]}
  t.mock.method(globalThis,'fetch',async url=>{
    calls++
    return url.endsWith('/sync') ? delayed.promise : Response.json(room)
  })
  const net=connect({seat:{},onRoom:r=>rooms.push(r.version),onPacket:(_,p)=>packets.push(p),onTrouble(){}})
  try {
    window.dispatchEvent(new Event('online'))
    assert.equal(calls,1)
    await net.call('start')
    delayed.resolve(Response.json({...room,version:1,mail:[{src:'b',kind:'net',data:'1'}]}))
    await new Promise(resolve=>setImmediate(resolve))
    assert.deepEqual(rooms,[2])
    assert.deepEqual(packets,[])
  } finally {net.stop()}
  window.dispatchEvent(new Event('online'))
  assert.equal(calls,2)
})
test('background polling pauses while hidden, avoids overlapping requests and ignores stale responses',async t=>{
  browser(t)
  document.hidden=true
  const first=Promise.withResolvers(),second=Promise.withResolvers()
  let calls=0
  const values=[]
  const stop=pollVisible(()=>++calls===1?first.promise:second.promise,v=>values.push(v),5000)
  t.after(stop)
  assert.equal(calls,0)
  document.hidden=false
  document.dispatchEvent(new Event('visibilitychange'))
  window.dispatchEvent(new Event('online'))
  assert.equal(calls,1)
  first.resolve('fresh')
  await new Promise(resolve=>setImmediate(resolve))
  window.dispatchEvent(new Event('online'))
  assert.equal(calls,2)
  stop()
  second.resolve('stale')
  await new Promise(resolve=>setImmediate(resolve))
  window.dispatchEvent(new Event('online'))
  assert.equal(calls,2)
  assert.deepEqual(values,['fresh'])
})
