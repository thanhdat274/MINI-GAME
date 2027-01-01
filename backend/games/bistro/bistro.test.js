const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Quyền chủ quán, phụ bàn, ngăn gửi trùng và lưu tiến độ',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 let now=0
 const api=require('./bistro')(db,()=>now)
 function send(id,op,data={},status=200){
  let response
  api(op,data,id,(r,code=200)=>{assert.equal(code,status);response=r})
  return response
 }
 const {code}=send('a','sync')
 const data={code,rev:0,i:13}
 send('b','train',{...data,i:0},400)
 send('b','place',{...data,to:5,kind:'pot'},400)
 now=3300
 const r=send('b','help',data)
 assert.equal(r.owner,false)
 send('a','help',data,409)
 send('a','place',{code,rev:1,to:5,kind:'pot'})
 assert.equal(send('a','sync').f.items[5],'pot')
 assert.notEqual(send('b','sync').code,code)
})
