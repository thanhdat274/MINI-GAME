const {SKINS} = require('../../frontend/src/games/archery/skins.mjs')
const catalog = [
  ['leaf','🌿','Vườn ban mai',2],
  ['wave','🌊','Sóng mùa hè',5],
  ['moon','🌙','Đêm trăng',8],
  ['flame','🔥','Ngọn lửa',12],
  ['cosmos','🪐','Dải ngân hà',18],
  ['dragon','🐉','Rồng vàng',25]
].map(([id,icon,name,price])=>({id,icon,name,price}))
  .concat(SKINS.map(({id,icon,name,price,slot})=>({id,icon,name,price,slot})))

module.exports = db => {
  db.exec(`CREATE TABLE IF NOT EXISTS collectibles(
    player TEXT, item TEXT, price INTEGER NOT NULL, name TEXT NOT NULL, icon TEXT NOT NULL,
    PRIMARY KEY(player,item));
    CREATE TABLE IF NOT EXISTS wearing(player TEXT PRIMARY KEY,item TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS gear(player TEXT NOT NULL,slot TEXT NOT NULL,item TEXT NOT NULL,PRIMARY KEY(player,slot))`)
  const insert=db.prepare('INSERT OR IGNORE INTO collectibles VALUES(?,?,?,?,?)')
  const own=db.prepare('SELECT item id,name,icon,price FROM collectibles WHERE player=?')
  const equip=db.prepare('INSERT OR REPLACE INTO wearing VALUES(?,?)')
  const current=db.prepare('SELECT item id,name,icon FROM wearing JOIN collectibles USING(player,item) WHERE player=?')
  const hold=db.prepare('INSERT OR REPLACE INTO gear VALUES(?,?,?)')
  const held=db.prepare('SELECT slot,item FROM gear WHERE player=?')
  // Mẫu cung và tên đang dùng: {bow, arrow}.
  const gear=player=>Object.fromEntries(held.all(player).filter(r=>r.item).map(r=>[r.slot,r.item]))
  const trophy=(player,season)=>{
    if(season?.rp>=60) insert.run(player,'cup-'+season.id,0,'Tinh tú · '+season.label,'🏆')
  }
  // Giao dịch của profile tuần tự hóa kiểm tra số dư, mua và trang bị.
  function visit(player,season,stars,action,item,off) {
    const items=own.all(player)
    let balance=stars-items.reduce((n,r)=>n+r.price,0)
    const owned=items.some(r=>r.id===item)
    if(action==='buy' && !owned){
      const product=catalog.find(r=>r.id===item)
      if(!product || balance<product.price) return [{error:'Vật phẩm không hợp lệ hoặc bạn chưa đủ sao.'},403]
      insert.run(player,item,product.price,product.name,product.icon)
      balance-=product.price
    }
    if(action==='equip' && item!=='' && !owned) return [{error:'Bạn chưa sở hữu vật phẩm này.'},403]
    // Cung và tên có chỗ đeo riêng, không thay vật phẩm trên hồ sơ.
    const slot=catalog.find(r=>r.id===item)?.slot || (item==='' && ['bow','arrow'].includes(off) ? off : null)
    if(action==='equip'||action==='buy') slot ? hold.run(player,slot,item) : equip.run(player,item)
    return [{stars,balance,season:season.current,items:[...items.filter(r=>!r.price),...catalog]
      .map(r=>({...r,owned:items.some(o=>o.id===r.id)||(action==='buy'&&r.id===item)})),wearing:current.get(player),gear:gear(player)}]
  }
  return {visit,current:player=>current.get(player),trophy,gear}
}
