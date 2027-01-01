const {randomUUID,randomInt}=require('node:crypto')
const {fresh,act,take,tally,gives,greens,firstGreen,wares}=require('../../../frontend/src/games/recycle/rules.mjs')
const {upgrade}=require('../../../frontend/src/games/farm/rules.mjs')
const factory=require('../../../frontend/src/games/factory/rules.mjs')
const port=require('../../../frontend/src/games/port/rules.mjs')
const town=require('../../../frontend/src/games/town/rules.mjs')
const {deposit}=require('../farm/supply')
const tables={farm:'farms',factory:'factories',freight:'freights',bistro:'bistros',market:'markets',port:'ports',tailor:'tailors',town:'towns'}
// Số liệu đếm việc của từng trò, dùng để tính số chuyến rác.
const marks={farm:['xp'],factory:['made'],freight:['done'],bistro:['served'],market:['customers'],port:['sent'],tailor:['sewn'],town:['tick','at']}
const names={farm:'Nông trại vui vẻ',factory:'Quản lý nhà máy chế biến',freight:'Vận chuyển hàng hóa',bistro:'Nhà hàng hạnh phúc',market:'Quản lý siêu thị',port:'Quản lý cảng biển',tailor:'Xưởng may hạnh phúc',town:'Thị trấn hạnh phúc'}
const has=(list,key)=>typeof key==='string'&&Object.hasOwn(list,key)
module.exports=(db,clock=Date.now)=>{
 const wallet=require('../../site/businessWallet')(db,'recycles')
 const at=key=>key==='market'?'$.g.':'$.'
 const pack=key=>`(SELECT json_object(${[...marks[key],'green'].map(f=>`'${f}',json_extract(t.data,'${at(key)}${f}')`).join(',')}) FROM ${tables[key]} t WHERE t.owner=recycles.owner) AS s_${key}`
 // Một câu đọc đủ nhà máy, ví và số việc đã làm ở tám trò kia.
 const read=db.prepare(`SELECT ${wallet.columns},${Object.keys(tables).map(pack).join(',')} FROM recycles WHERE owner=?`)
 const create=db.prepare('INSERT OR IGNORE INTO recycles VALUES(?,?,?,0)')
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
   const s=Object.fromEntries(Object.keys(tables).map(k=>[k,row['s_'+k]?JSON.parse(row['s_'+k]):null]))
   const counts=tally(s,now),open=Object.keys(tables).filter(k=>s[k])
   // Thị trấn lưu phút hết hạn, các trò khác lưu số lượt còn lại.
   const left=(key,v)=>!v?0:key==='town'?Math.max(0,(v.green||0)-v.tick):v.green||0
   const gifts=Object.fromEntries(Object.keys(gives).map(k=>[k,left(k,s[k])]))
   let message='',parcel=false
   // Mở dữ liệu trò khác, sửa rồi ghi lại trong cùng giao dịch.
   function visit(key,change){
    const row=find[key].get(id)
    if(!row)throw Error('Mở '+names[key]+' trước đã nhé.')
    const data=JSON.parse(row.data),state=key==='market'?data.g:data
    if(key==='farm')upgrade(state)
    if(key==='factory')factory.advance(state,now)
    if(key==='town')town.advance(state,now)
    change(state)
    write[key].run(JSON.stringify(data),id)
   }
   if(change){
    if(d.rev!==g.rev)throw Object.assign(Error('Nhà máy tái chế vừa thay đổi. Hãy thử lại.'),{status:409})
    if(op==='send'){
     if(!['market','port','town'].includes(d.target))throw Error('Chọn nơi nhận hàng.')
     take(g,d.i,d.count)
     if(d.target==='port')visit('port',p=>{port.receive(p,d.i,d.count);p.rev++})
     else if(d.target==='town')visit('town',city=>town.deliver(city,'recycle',d.i,d.count))
     else parcel=true
     message='Đã gửi '+d.count+' '+wares[d.i][1].toLowerCase()+' tới '+{market:'siêu thị',port:'kho cảng',town:'thị trấn'}[d.target]+'.'
    }else if(op==='give'){
     if(!has(gives,d.target))throw Error('Chọn nơi nhận quà.')
     const [,name,k,count,uses,text]=gives[d.target]
     take(g,firstGreen+k,count)
     visit(d.target,v=>{
      const have=left(d.target,v)
      if(have+uses>uses*3)throw Error(name+' còn dùng chưa hết, lát nữa hãy tặng thêm.')
      v.green=(d.target==='town'?v.tick:0)+have+uses;v.rev++
      gifts[d.target]=have+uses
     })
     g.xp+=6
     message=name+' nhận '+count+' '+greens[k][1].toLowerCase()+': '+text+'.'
    }else if(op==='scrap'){
     // Một lô 4 vải vụn được 3 phần vải thường.
     if(!Number.isInteger(d.count)||d.count<1||d.count>50||g.raw[5]<d.count*4)throw Error('Cần 4 vải vụn cho mỗi lô.')
     g.raw[5]-=d.count*4
     visit('tailor',shop=>{shop.cloth=Math.min(9999,shop.cloth+d.count*3);shop.rev++})
     message='Xưởng may nhận '+d.count*3+' phần vải từ vải vụn.'
    }else message=act(g,{...d,op},{now,seed:randomInt(2**31),pop:row.residents,counts})
    g.rev++
    if(!account.save())throw Object.assign(Error('Ví vừa thay đổi. Hãy thử lại.'),{status:409})
    // Lần đầu gửi hàng có thể mở siêu thị mới, kèm vốn của tiệm vào ví.
    if(parcel)g.coins+=deposit(db,id,String(d.nick||d.name||'Chủ tiệm').slice(0,20),'market',d.i,d.count,now,'recycle')
    db.exec('COMMIT')
   }
   result={g,now,counts,gifts,open,pop:row.residents,message}
  }catch(e){
   if(change)db.exec('ROLLBACK')
   return send({error:e.message},e.status||400)
  }
  send(result)
 }
}
