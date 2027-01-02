const {randomUUID,randomInt}=require('node:crypto')
const {fresh,act,tally,tours,guide,swaps,store}=require('../../../frontend/src/games/airport/rules.mjs')
const farm=require('../../../frontend/src/games/farm/rules.mjs')
const factory=require('../../../frontend/src/games/factory/rules.mjs')
const town=require('../../../frontend/src/games/town/rules.mjs')
const energy=require('../../../frontend/src/games/energy/rules.mjs')
const tables={farm:'farms',factory:'factories',freight:'freights',bistro:'bistros',market:'markets',port:'ports',tailor:'tailors',recycle:'recycles',energy:'energies',build:'builders',garage:'garages',furniture:'furnitures',town:'towns'}
// Số việc đã làm của từng trò để tính khách đặt vé. Hàng xanh trong kho tái chế đổi được thành đồ dùng.
const marks={farm:['xp'],factory:['made'],freight:['done'],bistro:['served'],market:['customers'],port:['sent'],tailor:['sewn'],recycle:['loads','bag'],energy:['lit'],build:['built'],garage:['fixed'],furniture:['crafted'],town:['tick','at']}
const names={farm:'Nông trại vui vẻ',factory:'Quản lý nhà máy chế biến',freight:'Vận chuyển hàng hóa',bistro:'Nhà hàng hạnh phúc',market:'Quản lý siêu thị',port:'Quản lý cảng biển',tailor:'Xưởng may hạnh phúc',recycle:'Nhà máy tái chế',energy:'Đế chế năng lượng',build:'Công ty xây dựng',garage:'Gara ô tô',furniture:'Xưởng nội thất',town:'Thị trấn hạnh phúc'}
module.exports=(db,clock=Date.now)=>{
 const wallet=require('../../site/businessWallet')(db,'airports')
 const at=key=>key==='market'?'$.g.':'$.'
 const pack=key=>`(SELECT json_object(${[...marks[key],'tour'].map(f=>`'${f}',json_extract(t.data,'${at(key)}${f}')`).join(',')}) FROM ${tables[key]} t WHERE t.owner=airports.owner) AS s_${key}`
 // Một câu đọc đủ sân bay, ví và số việc đã làm ở mười ba trò kia.
 const read=db.prepare(`SELECT ${wallet.columns},${Object.keys(tables).map(pack).join(',')} FROM airports WHERE owner=?`)
 const create=db.prepare('INSERT OR IGNORE INTO airports VALUES(?,?,?,0)')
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
   const s=Object.fromEntries(Object.keys(tables).map(k=>[k,row['s_'+k]?JSON.parse(row['s_'+k]):null]))
   const counts=tally(s,now),open=Object.keys(tables).filter(k=>s[k])
   // Số lượt khách du lịch còn lại ở từng cơ sở.
   const tour=Object.fromEntries(Object.keys(tours).map(k=>[k,s[k]?.tour||0]))
   const green=swaps.map(([i])=>s.recycle?.bag?.[i]||0)
   let message=''
   // Mở dữ liệu trò khác, tính bù tới hiện tại, sửa rồi ghi lại trong cùng giao dịch.
   function visit(key,change){
    const row=find[key].get(id)
    if(!row)throw Error('Mở '+names[key]+' trước đã nhé.')
    const data=JSON.parse(row.data),state=key==='market'?data.g:data
    if(key==='farm')farm.upgrade(state)
    if(key==='factory')factory.advance(state,now)
    if(key==='energy')energy.advance(state,now)
    if(key==='town')town.advance(state,now)
    change(state)
    state.rev=(state.rev||0)+1
    write[key].run(JSON.stringify(data),id)
   }
   if(change){
    if(d.rev!==g.rev)throw Object.assign(Error('Sân bay vừa thay đổi. Hãy thử lại.'),{status:409})
    if(op==='tour'){
     if(typeof d.target!=='string'||!Object.hasOwn(tours,d.target))throw Error('Chọn nơi đưa khách tới.')
     visit(d.target,v=>{v.tour=tour[d.target]=guide(g,d.target,v.tour)})
     message='Đoàn khách đang ghé '+tours[d.target][1]+', còn '+tour[d.target]+' lượt.'
    }else if(op==='swap'){
     const v=Number.isInteger(d.k)&&swaps[d.k]
     if(!v||!Number.isInteger(d.count)||d.count<1||d.count>50)throw Error('Chọn món tái chế và số lượng.')
     store(g,v[1],v[2]*d.count)
     visit('recycle',r=>{
      if(!(r.bag[v[0]]>=d.count))throw Error('Nhà máy tái chế chưa đủ món này.')
      green[d.k]=r.bag[v[0]]-=d.count
     })
     message='Đã nhận '+v[2]*d.count+' phần đồ dùng từ Nhà máy tái chế.'
    }else message=act(g,{...d,op},{now,seed:randomInt(2**31),pop:row.residents,counts})
    g.rev++
    if(!account.save())throw Object.assign(Error('Ví vừa thay đổi. Hãy thử lại.'),{status:409})
    db.exec('COMMIT')
   }
   result={g,now,counts,tour,open,green,pop:row.residents,message}
  }catch(e){
   if(change)db.exec('ROLLBACK')
   return send({error:e.message},e.status||400)
  }
  send(result)
 }
}
