const town=require('../../../frontend/src/games/town/rules.mjs')
const {randomUUID}=require('node:crypto')
const {fresh,dispatch,finish,improve}=require('../../../frontend/src/games/freight/rules.mjs')
const {upgrade}=require('../../../frontend/src/games/farm/rules.mjs')
const factory=require('../../../frontend/src/games/factory/rules.mjs')
const port=require('../../../frontend/src/games/port/rules.mjs')
const tailor=require('../../../frontend/src/games/tailor/rules.mjs')
const {deposit}=require('../farm/supply')
module.exports=(db,clock=Date.now)=>{
 const wallet=require('../../site/businessWallet')(db,'freights')
 const read=db.prepare('SELECT '+wallet.columns+' FROM freights WHERE owner=?')
 const create=db.prepare('INSERT OR IGNORE INTO freights VALUES(?,?,?,0)')
 const findTown=db.prepare('SELECT data FROM towns WHERE owner=?')
 const saveTown=db.prepare('UPDATE towns SET data=?,version=version+1 WHERE owner=?')
 const plant=db.prepare('SELECT data FROM factories WHERE owner=?')
 const savePlant=db.prepare('UPDATE factories SET data=?,version=version+1 WHERE owner=?')
 const addPlant=db.prepare('INSERT INTO factories VALUES(?,?,?,0)')
 const farm=db.prepare('SELECT data FROM farms WHERE owner=?')
 const saveFarm=db.prepare('UPDATE farms SET data=?,version=version+1 WHERE owner=?')
 const quay=db.prepare('SELECT data FROM ports WHERE owner=?')
 const saveQuay=db.prepare('UPDATE ports SET data=?,version=version+1 WHERE owner=?')
 const shop=db.prepare('SELECT data FROM tailors WHERE owner=?')
 const saveShop=db.prepare('UPDATE tailors SET data=?,version=version+1 WHERE owner=?')
 const yard=db.prepare('SELECT data FROM recycles WHERE owner=?')
 const saveYard=db.prepare('UPDATE recycles SET data=?,version=version+1 WHERE owner=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=clock(),write=op!=='sync'
  if(write)db.exec('BEGIN IMMEDIATE')
  let result
  try{
   let row=read.get(id)
   if(!row){
    create.run(id,randomUUID(),JSON.stringify(fresh()))
    row=read.get(id)
   }
   const g=JSON.parse(row.data),account=wallet.open(row,g,true)
   const source=farm.get(id)
   const f=source?upgrade(JSON.parse(source.data)):null
   const facility=plant.get(id)
   let mill=facility?JSON.parse(facility.data):null
   if(mill)factory.advance(mill,now)
   const pier=quay.get(id),harbor=pier&&JSON.parse(pier.data)
   const room=shop.get(id),atelier=room&&JSON.parse(room.data)
   const plot=yard.get(id),depot=plot&&JSON.parse(plot.data)
   if(write){
    if(d.rev!==g.rev)throw Object.assign(Error('Chuyến xe vừa thay đổi. Hãy thử lại.'),{status:409})
    const j=g.job
    let farmChanged=false,plantChanged=false,quayChanged=false,shopChanged=false,yardChanged=false
    const from=op==='dispatch'?d.source:j?.source
    const fromMill=from==='factory',fromQuay=from==='harbor',fromShop=from==='tailor',fromYard=from==='recycle'
    const sender=fromMill?mill:fromQuay?harbor:fromShop?atelier:fromYard?depot:f
    const touch=()=>{if(fromMill)plantChanged=true;else if(fromQuay)quayChanged=true;else if(fromShop)shopChanged=true;else if(fromYard)yardChanged=true;else farmChanged=true}
    if(op==='dispatch'){
     if(d.target==='town'&&!findTown.get(id))throw Error('Mở Thị trấn hạnh phúc trước khi giao.')
     if(d.target==='harbor'&&!harbor)throw Error('Mở Quản lý cảng biển trước khi giao.')
     if(d.target==='tailor'&&!atelier)throw Error('Mở Xưởng may hạnh phúc trước khi giao.')
     dispatch(g,d,sender?.bag,now)
     if(g.job.target!=='port')touch()
    }else if(op==='cancel'&&j){
     if(j.target!=='port'){
      sender.bag[j.i]+=j.count
      touch()
     }
     g.job=null
    }else if(op==='finish'){
     finish(g,now)
     if(j.target!=='port'){
      sender.delivery={target:j.target,i:j.i,count:j.count,at:now}
      if(fromMill)mill.shipped+=j.count
      if(j.target==='town'){
       const city=JSON.parse(findTown.get(id).data)
       town.advance(city,now)
       town.deliver(city,fromQuay?j.i<16?'farm':'factory':j.source,j.i,j.count)
       saveTown.run(JSON.stringify(city),id)
      }
      if(j.target==='factory'){
       mill??=factory.fresh(f?.name||'Chủ xưởng')
       factory.receiveRaw(mill,j.i,j.count)
      }
      if(j.target==='harbor'){port.receive(harbor,j.i,j.count);quayChanged=true}
      if(j.target==='tailor'){tailor.receive(atelier,j.i,j.count);shopChanged=true}
      touch()
      if(j.target==='factory')plantChanged=true
     }
    }else if(op==='improve')improve(g,d.key)
    else throw Error('Thao tác không hợp lệ.')
    if(farmChanged){f.rev++;saveFarm.run(JSON.stringify(f),id)}
    if(quayChanged){harbor.rev++;saveQuay.run(JSON.stringify(harbor),id)}
    if(shopChanged){atelier.rev++;saveShop.run(JSON.stringify(atelier),id)}
    if(yardChanged){depot.rev++;saveYard.run(JSON.stringify(depot),id)}
    if(plantChanged){
     mill.rev++
     if(facility)savePlant.run(JSON.stringify(mill),id)
     else addPlant.run(id,randomUUID(),JSON.stringify(mill))
    }
    g.rev++
    if(!account.save())throw Error('Ví vừa thay đổi. Hãy thử lại.')
    if(op==='finish'&&['bistro','market'].includes(j.target))g.coins+=deposit(db,id,sender.name||f?.name||'Chủ tiệm',j.target,j.i,j.count,now,j.source)
    db.exec('COMMIT')
   }
   result={g,bag:f?.bag||[],finished:mill?.bag||[],quay:harbor?.bag||[],closet:atelier?.bag||[],heap:depot?.bag||[],now}
  }catch(e){
   if(write)db.exec('ROLLBACK')
   return send({error:e.message},e.status||400)
  }
  send(result)
 }
}
