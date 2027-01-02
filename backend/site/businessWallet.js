// Mỗi trò lưu phần đóng góp ròng (vốn + thu - chi). Phần này có thể âm,
// nhưng tổng theo owner luôn không âm. Dữ liệu cũ đã có sẵn số dư riêng của từng trò.
// Không ghi số dư tổng vào từng trò, kể cả khi lưu lại một ván từ tab khác.
const sources={
 farms:['$.coins','coins','visits TEXT,'],
 markets:['$.g.money','money',''],
 bistros:['$.cash','cash',''],
 freights:['$.coins','coins',''],
 factories:['$.coins','coins',''],
 towns:['$.coins','coins',''],
 ports:['$.coins','coins',''],
 tailors:['$.coins','coins',''],
 recycles:['$.coins','coins',''],
 energies:['$.coins','coins',''],
 builders:['$.coins','coins',''],
 garages:['$.coins','coins',''],
 airports:['$.coins','coins',''],
 furnitures:['$.coins','coins','']
}
// Sổ thu chi: cơ sở dữ liệu tự cộng dồn theo giờ mỗi khi phần đóng góp của một trò đổi,
// nên mọi nơi ghi tiền đều được tính mà không tốn thêm câu lệnh. Giữ 62 ngày gần nhất.
const keys={farms:'farm',markets:'market',bistros:'bistro',freights:'freight',factories:'factory',towns:'town',ports:'port',tailors:'tailor',recycles:'recycle',energies:'energy',builders:'build',garages:'garage',airports:'airport',furnitures:'furniture'}
const ledger='CREATE TABLE IF NOT EXISTS business_ledger(owner TEXT,hour INTEGER,game TEXT,income INTEGER,expense INTEGER,PRIMARY KEY(owner,hour,game));'
 +Object.entries(sources).map(([name,[path]])=>{
  const change=`(json_extract(NEW.data,'${path}')-json_extract(OLD.data,'${path}'))`,hour="CAST(strftime('%s','now') AS INTEGER)/3600"
  return `CREATE TRIGGER IF NOT EXISTS ${name}_ledger AFTER UPDATE OF data ON ${name} WHEN ${change}<>0 BEGIN
 INSERT INTO business_ledger VALUES(NEW.owner,${hour},'${keys[name]}',MAX(${change},0),MAX(-${change},0))
  ON CONFLICT(owner,hour,game) DO UPDATE SET income=income+excluded.income,expense=expense+excluded.expense;
 DELETE FROM business_ledger WHERE owner=NEW.owner AND hour<${hour}-1488;
END`}).join(';')
const initialized=new WeakSet()
module.exports=function businessWallet(db,table){
 if(!initialized.has(db)){
  db.exec(Object.entries(sources).map(([name,[,,extra]])=>
   'CREATE TABLE IF NOT EXISTS '+name+'(owner TEXT PRIMARY KEY,code TEXT UNIQUE,data TEXT,'+extra+'version INTEGER)'
  ).join(';')+';'+ledger)
  initialized.add(db)
 }
 const key=sources[table][1]
 const other=Object.entries(sources).filter(([name])=>name!==table).map(([name,[path]])=>
  `COALESCE((SELECT json_extract(w.data,'${path}') FROM ${name} w WHERE w.owner=${table}.owner),0)`
 ).join('+')
 // Kiểm tra số dư của các trò khác ngay trong UPDATE, cùng với version của trò hiện tại.
 const update=db.prepare(`UPDATE ${table} SET data=?,${table==='farms'?'visits=?,':''}version=version+1
  WHERE code=? AND version=? AND (${other})=?`)
 function open(row,state,owner){
  const game=table==='markets'?state.g:state
  const local=game[key],balance=local+row.other
  // Người phụ giúp chỉ dùng được phần còn lại của riêng trò này.
  const visible=owner?balance:Math.max(0,Math.min(local,balance))
  const offset=visible-local
  game[key]=visible
  function encode(){
   const value=game[key]-offset
   if(!Number.isSafeInteger(value)||game[key]<0||value+row.other<0)throw Error('Số dư không hợp lệ.')
   const stored={...game,[key]:value}
   return JSON.stringify(table==='markets'?{...state,g:stored}:stored)
  }
  function save(visits){
   const args=[encode()]
   if(table==='farms')args.push(visits)
   return update.run(...args,row.code,row.version,row.other).changes
  }
  return {save,encode}
 }
 const residents=['markets','bistros','ports','tailors','recycles','energies','builders','garages','airports','furnitures'].includes(table)?`,COALESCE((SELECT json_extract(t.data,'$.pop') FROM towns t WHERE t.owner=${table}.owner),0) AS residents`:''
 return {columns:'*,('+other+') AS other'+residents,open}
}
module.exports.sources=sources
module.exports.keys=keys
