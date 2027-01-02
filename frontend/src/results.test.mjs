import test from 'node:test'
import assert from 'node:assert/strict'
import {setPlayer} from './site.js'
import {syncResults} from './results.js'

test('Kết quả hợp lệ vẫn đồng bộ sau bản ghi hỏng', async t=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  let data=JSON.stringify([null,{}, {game:'abc',src:'breakout',res:1}])
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>data,setItem:(_,value)=>{data=value}
  }})
  t.after(()=>{
    if(original) Object.defineProperty(globalThis,'localStorage',original)
    else delete globalThis.localStorage
    setPlayer(null)
  })
  const sent=[]
  t.mock.method(globalThis,'fetch',async (_,options)=>{
    sent.push(JSON.parse(options.body).game)
    return Response.json({})
  })
  setPlayer({type:'guest',name:'test'})
  await syncResults()
  assert.deepEqual(sent,['abc'])
  assert.equal(data,'[]')
})
