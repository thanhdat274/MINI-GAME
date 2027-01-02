const {randomUUID,randomInt}=require('node:crypto')
const {fresh,advance,act,spend,addFuel,tally,gives}=require('../../../frontend/src/games/energy/rules.mjs')
const farm=require('../../../frontend/src/games/farm/rules.mjs')
const factory=require('../../../frontend/src/games/factory/rules.mjs')
const town=require('../../../frontend/src/games/town/rules.mjs')
const tables={farm:'farms',factory:'factories',freight:'freights',bistro:'bistros',market:'markets',port:'ports',tailor:'tailors',recycle:'recycles',town:'towns'}
// Số liệu đếm việc của từng trò, dùng để tính số khu cần nối điện. Kho trại và rác hữu cơ dùng để ủ nhiên liệu.
const marks={farm:['xp','bag'],factory:['made'],freight:['done'],bistro:['served'],market:['customers'],port:['sent'],tailor:['sewn'],recycle:['loads','raw'],town:['tick','at']}
const names={farm:'Nông trại vui vẻ',factory:'Quản lý nhà máy chế biến',freight:'Vận chuyển hàng hóa',bistro:'Nhà hàng hạnh phúc',market:'Quản lý siêu thị',port:'Quản lý cảng biển',tailor:'Xưởng may hạnh phúc',recycle:'Nhà máy tái chế',town:'Thị trấn hạnh phúc'}
module.exports=(db,clock=Date.now)=>{
 const wallet=require('../../site/businessWallet')(db,'energies')
 const at=key=>key==='market'?'$.g.':'$.'
 const pack=key=>`(SELECT json_object(${[...marks[key],'power'].map(f=>`'${f}',json_extract(t.data,'${at(key)}${f}')`).join(',')}) FROM ${tables[key]} t WHERE t.owner=energies.owner) AS s_${key}`
 // Một câu đọc đủ đế chế, ví và số việc đã làm ở chín trò kia.
 const read=db.prepare(`SELECT ${wallet.columns},${Object.keys(tables).map(pack).join(',')} FROM energies WHERE owner=?`)
 const create=db.prepare('INSERT OR IGNORE INTO energies VALUES(?,?,?,0)')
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
    create.run(id,randomUUID(),JSON.stringify(fresh(randomInt(2**31),now)))
    row=read.get(id)
   }
   const g=JSON.parse(row.data),account=wallet.open(row,g,true)
   advance(g,now)
   const s=Object.fromEntries(Object.keys(tables).map(k=>[k,row['s_'+k]?JSON.parse(row['s_'+k]):null]))
   const counts=tally(s,now),open=Object.keys(tables).filter(k=>s[k])
   // Thị trấn lưu phút hết hạn, các trò khác lưu số lượt còn lại.
   const left=(key,v)=>!v?0:key==='town'?Math.max(0,(v.power||0)-v.tick):v.power||0
   const gifts=Object.fromEntries(Object.keys(gives).map(k=>[k,left(k,s[k])]))
   const waste={farm:s.farm?.bag||[],organic:s.recycle?.raw?.[0]||0}
   let message=''
   // Mở dữ liệu trò khác, sửa rồi ghi lại trong cùng giao dịch.
   function visit(key,change){
    const row=find[key].get(id)
    if(!row)throw Error('Mở '+names[key]+' trước đã nhé.')
    const data=JSON.parse(row.data),state=key==='market'?data.g:data
    if(key==='farm')farm.upgrade(state)
    if(key==='factory')factory.advance(state,now)
    if(key==='town')town.advance(state,now)
    change(state)
    state.rev=(state.rev||0)+1
    write[key].run(JSON.stringify(data),id)
   }
   if(change){
    if(d.rev!==g.rev)throw Object.assign(Error('Đế chế năng lượng vừa thay đổi. Hãy thử lại.'),{status:409})
    if(op==='give'){
     if(typeof d.target!=='string'||!Object.hasOwn(gives,d.target))throw Error('Chọn nơi nhận điện.')
     const [,name,need,uses,text]=gives[d.target]
     spend(g,need)
     visit(d.target,v=>{
      const have=left(d.target,v)
      if(have+uses>uses*3)throw Error(name+' còn dùng chưa hết, lát nữa hãy cấp thêm.')
      v.power=(d.target==='town'?v.tick:0)+have+uses
      gifts[d.target]=have+uses
     })
     g.xp+=6
     message=name+' nhận '+need+' số điện: '+text+'.'
    }else if(op==='brew'){
     // Cứ 2 phần rác hữu cơ hoặc 2 nông sản ủ được 1 bánh nhiên liệu.
     addFuel(g,d.count)
     const need=d.count*2
     if(d.from==='recycle')visit('recycle',v=>{
      if(v.raw[0]<need)throw Error('Nhà máy tái chế chưa đủ rác hữu cơ.')
      waste.organic=v.raw[0]-=need
     })
     else if(d.from==='farm'&&Number.isInteger(d.i)&&d.i>=0)visit('farm',v=>{
      if(!(v.bag[d.i]>=need))throw Error('Kho trại chưa đủ món này.')
      v.bag[d.i]-=need;waste.farm=v.bag
     })
     else throw Error('Chọn nguồn ủ nhiên liệu.')
     message='Đã ủ được '+d.count+' bánh nhiên liệu.'
    }else message=act(g,{...d,op},{now,seed:randomInt(2**31),pop:row.residents,counts})
    g.rev++
    if(!account.save())throw Object.assign(Error('Ví vừa thay đổi. Hãy thử lại.'),{status:409})
    db.exec('COMMIT')
   }
   result={g,now,counts,gifts,open,waste,pop:row.residents,message}
  }catch(e){
   if(change)db.exec('ROLLBACK')
   return send({error:e.message},e.status||400)
  }
  send(result)
 }
}
