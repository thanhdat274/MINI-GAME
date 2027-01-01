const {randomUUID,randomInt}=require('node:crypto')
const {fresh,act,receive,take,uniforms,firstWare,wares,clothes}=require('../../../frontend/src/games/tailor/rules.mjs')
const {upgrade}=require('../../../frontend/src/games/farm/rules.mjs')
const factory=require('../../../frontend/src/games/factory/rules.mjs')
const port=require('../../../frontend/src/games/port/rules.mjs')
const town=require('../../../frontend/src/games/town/rules.mjs')
const {deposit}=require('../farm/supply')
const tables={farm:'farms',factory:'factories',freight:'freights',bistro:'bistros',port:'ports',town:'towns'}
const names={farm:'Nông trại vui vẻ',factory:'Quản lý nhà máy chế biến',freight:'Vận chuyển hàng hóa',bistro:'Nhà hàng hạnh phúc',port:'Quản lý cảng biển',town:'Thị trấn hạnh phúc'}
const has=(list,key)=>typeof key==='string'&&Object.hasOwn(list,key)
module.exports=(db,clock=Date.now)=>{
 const wallet=require('../../site/businessWallet')(db,'tailors')
 const of=(table,path)=>`(SELECT json_extract(t.data,'${path}') FROM ${table} t WHERE t.owner=tailors.owner)`
 // Một câu đọc đủ xưởng, ví, ba kho gửi nguyên liệu và số lượt đồng phục còn lại.
 const read=db.prepare(`SELECT ${wallet.columns},${of('farms','$.bag')} AS farm,${of('factories','$.bag')} AS mill,${of('ports','$.bag')} AS quay,
  ${Object.keys(uniforms).map(k=>`COALESCE(${of(tables[k],'$.uniform')},0) AS u_${k}`).join(',')} FROM tailors WHERE owner=?`)
 const create=db.prepare('INSERT OR IGNORE INTO tailors VALUES(?,?,?,0)')
 const find={},write={}
 for(const [k,table] of Object.entries(tables)){
  find[k]=db.prepare('SELECT data FROM '+table+' WHERE owner=?')
  write[k]=db.prepare('UPDATE '+table+' SET data=?,version=version+1 WHERE owner=?')
 }
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=clock(),change=op!=='sync'
  if(change)db.exec('BEGIN IMMEDIATE')
  let result
  try{
   let row=read.get(id)
   if(!row){
    create.run(id,randomUUID(),JSON.stringify(fresh(randomInt(2**31))))
    row=read.get(id)
   }
   const g=JSON.parse(row.data),account=wallet.open(row,g,true)
   const bags={farm:JSON.parse(row.farm||'[]'),factory:JSON.parse(row.mill||'[]'),port:JSON.parse(row.quay||'[]')}
   const wearing=Object.fromEntries(Object.keys(uniforms).map(k=>[k,row['u_'+k]]))
   let message='',gift=false
   // Mở dữ liệu trò khác, sửa rồi ghi lại trong cùng giao dịch.
   function visit(key,change){
    const row=find[key].get(id)
    if(!row)throw Error('Mở '+names[key]+' trước đã nhé.')
    const state=JSON.parse(row.data)
    if(key==='farm')upgrade(state)
    if(key==='factory')factory.advance(state,now)
    change(state)
    write[key].run(JSON.stringify(state),id)
    return state
   }
   if(change){
    if(d.rev!==g.rev)throw Object.assign(Error('Xưởng may vừa thay đổi. Hãy thử lại.'),{status:409})
    if(op==='import'){
     if(!has(bags,d.source))throw Error('Chọn nơi gửi hàng.')
     const gain=receive(g,d.i,d.count)
     bags[d.source]=visit(d.source,from=>{
      if(!(from.bag[d.i]>=d.count))throw Error('Kho gửi không đủ hàng.')
      from.bag[d.i]-=d.count;from.rev++
      if(d.source==='factory')from.shipped+=d.count
     }).bag
     message='Đã nhập '+d.count+' '+wares[d.i][1].toLowerCase()+', được '+gain+'.'
    }else if(op==='send'){
     if(!['market','port','town'].includes(d.target))throw Error('Chọn nơi nhận hàng.')
     take(g,d.i,d.count)
     if(d.target==='port')bags.port=visit('port',p=>{port.receive(p,d.i,d.count);p.rev++}).bag
     else if(d.target==='town')visit('town',city=>{town.advance(city,now);town.deliver(city,'tailor',d.i,d.count)})
     else gift=true
     message='Đã gửi '+d.count+' '+wares[d.i][1].toLowerCase()+' tới '+{market:'siêu thị',port:'kho cảng',town:'thị trấn'}[d.target]+'.'
    }else if(op==='uniform'){
     if(!has(uniforms,d.target))throw Error('Chọn nơi nhận đồng phục.')
     const [,name,i,count,uses]=uniforms[d.target]
     take(g,firstWare+i,count)
     visit(d.target,v=>{
      if((v.uniform||0)+uses>uses*3)throw Error(name+' còn nhiều đồng phục mới, lát nữa hãy may thêm.')
      v.uniform=(v.uniform||0)+uses;v.rev++
      wearing[d.target]=v.uniform
     })
     g.xp+=6
     message=name+' đã mặc '+clothes[i][1].toLowerCase()+' mới, dùng cho '+uses+' lượt tới.'
    }else message=act(g,{...d,op},{now,seed:randomInt(2**31),pop:row.residents})
    g.rev++
    if(!account.save())throw Object.assign(Error('Ví vừa thay đổi. Hãy thử lại.'),{status:409})
    // Lần đầu gửi hàng có thể mở siêu thị mới, kèm vốn của tiệm vào ví.
    if(gift)g.coins+=deposit(db,id,String(d.nick||d.name||'Chủ tiệm').slice(0,20),'market',d.i,d.count,now,'tailor')
    db.exec('COMMIT')
   }
   result={g,now,bags,wearing,pop:row.residents,message}
  }catch(e){
   if(change)db.exec('ROLLBACK')
   return send({error:e.message},e.status||400)
  }
  send(result)
 }
}
