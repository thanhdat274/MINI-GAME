const {randomUUID,randomInt}=require('node:crypto')
const {fresh,act,receive,take}=require('../../../frontend/src/games/port/rules.mjs')
const {upgrade}=require('../../../frontend/src/games/farm/rules.mjs')
const {wares:products}=require('../../../frontend/src/games/tailor/clothes.mjs')
const tailor=require('../../../frontend/src/games/tailor/rules.mjs')
const factory=require('../../../frontend/src/games/factory/rules.mjs')
const town=require('../../../frontend/src/games/town/rules.mjs')
const {deposit}=require('../farm/supply')
const names={bistro:'nhà hàng',market:'siêu thị',town:'thị trấn',factory:'nhà máy',tailor:'xưởng may'}
module.exports=(db,clock=Date.now)=>{
 const wallet=require('../../site/businessWallet')(db,'ports')
 const of=(table,path)=>`(SELECT ${path?`json_extract(t.data,'${path}')`:'t.data'} FROM ${table} t WHERE t.owner=ports.owner)`
 // Một câu đọc đủ cảng, ví, kho trại, kho nhà máy và các mốc của nhiệm vụ chuỗi.
 const read=db.prepare(`SELECT ${wallet.columns},${of('farms')} AS farm,${of('factories')} AS mill,
  ${of('freights','$.done')} AS trips,${of('bistros','$.served')} AS served,${of('markets','$.g.customers')} AS customers,
  ${of('towns','$.delivered')} AS delivered,${of('tailors','$.sewn')} AS sewn,${of('recycles','$.loads')} AS loads,${of('energies','$.lit')} AS lit,${of('builders','$.built')} AS built,${of('garages','$.fixed')} AS fixed,${of('airports','$.flown')} AS flown,${of('furnitures','$.crafted')} AS crafted FROM ports WHERE owner=?`)
 const create=db.prepare('INSERT OR IGNORE INTO ports VALUES(?,?,?,0)')
 const findTown=db.prepare('SELECT data FROM towns WHERE owner=?')
 const findTailor=db.prepare('SELECT data FROM tailors WHERE owner=?')
 const write=table=>db.prepare('UPDATE '+table+' SET data=?,version=version+1 WHERE owner=?')
 const saveFarm=write('farms'),saveMill=write('factories'),saveTown=write('towns'),saveTailor=write('tailors')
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
   const f=row.farm&&upgrade(JSON.parse(row.farm)),mill=row.mill&&JSON.parse(row.mill)
   if(mill)factory.advance(mill,now)
   const counts={farm:f?.xp||0,factory:mill?.made||0,freight:row.trips||0,bistro:row.served||0,market:row.customers||0,town:row.delivered||0,tailor:row.sewn||0,recycle:row.loads||0,energy:row.lit||0,build:row.built||0,garage:row.fixed||0,airport:row.flown||0,furniture:row.crafted||0}
   let message='',gift
   if(change){
    if(d.rev!==g.rev)throw Object.assign(Error('Cảng vừa thay đổi. Hãy thử lại.'),{status:409})
    if(op==='import'){
     const from=d.source==='factory'?mill:d.source==='farm'?f:null
     if(!(from?.bag[d.i]>=d.count))throw Error('Kho gửi không đủ hàng.')
     receive(g,d.i,d.count)
     from.bag[d.i]-=d.count
     from.rev++
     if(from===mill){mill.shipped+=d.count;saveMill.run(JSON.stringify(mill),id)}
     else saveFarm.run(JSON.stringify(f),id)
     message='Đã nhập '+d.count+' '+products[d.i][1].toLowerCase()+' vào kho cảng.'
    }else if(op==='transfer'){
     if(typeof d.target!=='string'||!Object.hasOwn(names,d.target))throw Error('Chọn nơi nhận hàng.')
     take(g,d.i,d.count)
     if(d.target==='factory'){
      if(!mill)throw Error('Mở Quản lý nhà máy chế biến trước khi giao.')
      factory.receiveRaw(mill,d.i,d.count)
      mill.rev++
      saveMill.run(JSON.stringify(mill),id)
     }else if(d.target==='town'){
      const home=findTown.get(id)
      if(!home)throw Error('Mở Thị trấn hạnh phúc trước khi giao.')
      const city=JSON.parse(home.data)
      town.advance(city,now)
      town.deliver(city,d.i<16?'farm':'factory',d.i,d.count)
      saveTown.run(JSON.stringify(city),id)
      counts.town=city.delivered
     }else if(d.target==='tailor'){
      const home=findTailor.get(id)
      if(!home)throw Error('Mở Xưởng may hạnh phúc trước khi giao.')
      const shop=JSON.parse(home.data)
      tailor.receive(shop,d.i,d.count)
      shop.rev++
      saveTailor.run(JSON.stringify(shop),id)
     }else gift=d.target
     message='Đã chuyển '+d.count+' '+products[d.i][1].toLowerCase()+' tới '+names[d.target]+'.'
    }else message=act(g,{...d,op},{now,seed:randomInt(2**31),pop:row.residents,counts})
    g.rev++
    if(!account.save())throw Object.assign(Error('Ví vừa thay đổi. Hãy thử lại.'),{status:409})
    // Lần đầu gửi hàng có thể mở quán hoặc tiệm mới, kèm vốn của nơi đó vào ví.
    if(gift)g.coins+=deposit(db,id,String(d.nick||d.name||f?.name||'Chủ cảng').slice(0,20),gift,d.i,d.count,now,'port')
    db.exec('COMMIT')
   }
   result={g,now,farm:f?.bag||[],mill:mill?.bag||[],pop:row.residents,counts,message}
  }catch(e){
   if(change)db.exec('ROLLBACK')
   return send({error:e.message},e.status||400)
  }
  send(result)
 }
}
