const {randomInt}=require('node:crypto')
const {products}=require('../../../frontend/src/games/farm/rules.mjs')
const {receive}=require('../../../frontend/src/games/farm/supply.mjs')
const bistro=require('../../../frontend/src/games/bistro/rules.mjs')
const market=require('../../../frontend/src/games/market/rules.mjs')

// Đích luôn lấy theo cookie hiện tại. Không nhận mã quán hoặc tiệm từ client.
module.exports=function transfer(db,row,f,id,i,{target,count}={},now,account){
 if(!['market','bistro'].includes(target)||!Number.isInteger(i)||!Number.isInteger(count)||count<1||count>100||!(f.bag[i]>=count))
  throw Error('Kiểm tra nơi nhận và số lượng còn trong kho.')
 const shop=target==='market'
 db.exec('BEGIN IMMEDIATE')
 try{
  f.bag[i]-=count
  f.rev++
  f.delivery={target,i,count,at:now}
  if(!account.save(row.visits))
   throw Error('Kho vừa thay đổi. Hãy thử lại.')
  const delta=deposit(db,id,f.name,target,i,count,now)
  db.exec('COMMIT')
  if(row.owner===id)f.coins+=delta
 }catch(e){db.exec('ROLLBACK');throw e}
 return 'Đã chuyển '+count+' '+products[i][1]+' tới '+(shop?'siêu thị':'nhà hàng')+'.'
}

// Chạy trong giao dịch của bên gửi. Dùng chung cho chuyển nhanh và giao bằng xe.
function deposit(db,id,name,target,i,count,now,source='farm'){
  const shop=target==='market',table=shop?'markets':'bistros'
  const dest=db.prepare('SELECT data FROM '+table+' WHERE owner=?').get(id)
  const state=dest?JSON.parse(dest.data):shop?{g:market.fresh(name,now),guests:[]}:bistro.fresh(name,now)
  const previous=dest?(shop?state.g.money:state.cash):0
  if(shop)market.extendInventory(state.g)
  else bistro.advance(state,now)
  receive(shop?state.g:state,target,i,count,source)
  if(dest)db.prepare('UPDATE '+table+' SET data=?,version=version+1 WHERE owner=?').run(JSON.stringify(state),id)
  else{
   const create=db.prepare('INSERT OR IGNORE INTO '+table+' VALUES(?,?,?,0)')
   let ok=false
   for(let j=0;j<8&&!ok;j++)ok=create.run(id,String(randomInt(100000,1000000)),JSON.stringify(state)).changes
   if(!ok)throw Error('Chưa mở được kho nhận hàng.')
  }
  return (shop?state.g.money:state.cash)-previous
}
module.exports.deposit=deposit
