const {work,manage}=require('../../frontend/src/games/town/shift.mjs')
const {fresh,working,shift}=require('../../frontend/src/games/town/crew.mjs')
const {sources,keys}=require('./businessWallet')
// Nhân viên của cả chuỗi. Không có đồng hồ chạy nền: ca đã qua được làm bù khi chủ mở bất kỳ trò nào trong chuỗi.
module.exports=(db,clock=Date.now)=>{
 require('./businessWallet')(db,'towns')
 db.exec('CREATE TABLE IF NOT EXISTS staffs(owner TEXT PRIMARY KEY,data TEXT,due INTEGER)')
 const tables=Object.keys(sources)
 const waiting=db.prepare('SELECT due FROM staffs WHERE owner=? AND due<=?')
 const load=db.prepare('SELECT (SELECT data FROM staffs WHERE owner=?1) AS staff,'+tables.map(t=>`(SELECT data FROM ${t} WHERE owner=?1) AS ${t}`).join(','))
 const keep=db.prepare('INSERT INTO staffs VALUES(?,?,?) ON CONFLICT(owner) DO UPDATE SET data=excluded.data,due=excluded.due')
 const write=Object.fromEntries(tables.map(t=>[t,db.prepare(`UPDATE ${t} SET data=?,version=version+1 WHERE owner=?`)]))
 // Mở giao dịch, làm bù các ca, rồi mới xử lý yêu cầu của chủ. Chỉ ghi lại trò nào thật sự đổi.
 function run(id,now,change){
  db.exec('BEGIN IMMEDIATE')
  try{
   const row=load.get(id),c=row.staff?JSON.parse(row.staff):fresh(),raw={},s={}
   for(const t of tables){
    raw[t]=row[t]&&JSON.parse(row[t])
    s[keys[t]]=raw[t]?t==='markets'?raw[t].g:raw[t]:null
   }
   const worked=work(c,s,now),message=change?.(c,s)
   if(worked||change){
    for(const t of tables){
     if(!raw[t])continue
     const text=JSON.stringify(raw[t])
     if(text!==row[t])write[t].run(text,id)
    }
    keep.run(id,JSON.stringify(c),working(c)?c.at+shift:null)
   }
   db.exec('COMMIT')
   return {c,s,message}
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 const purse=s=>Object.entries(sources).reduce((sum,[t,[,key]])=>sum+(s[keys[t]]?.[key]||0),0)
 function handle(op,d,id,send){
  if(!id)return send({},403)
  const now=clock()
  try{
   const {c,s,message}=run(id,now,op==='sync'?null:(c,s)=>{
    if(!s.town)throw Object.assign(Error('Hãy lập thị trấn trước.'),{status:404})
    if(d.rev!==c.rev)throw Object.assign(Error('Đội ngũ vừa thay đổi. Hãy thử lại.'),{status:409})
    const [cost,text]=manage(c,{...d,op},{money:purse(s),open:Object.keys(s).filter(k=>s[k]),now})
    s.town.coins-=cost;c.rev++
    return text
   })
   // Trò chưa mở thì chưa thuê được. Thợ cả cần có mẫu đạt 3 sao mới chạy máy được.
   send({c,now,money:purse(s),open:Object.keys(s).filter(k=>s[k]),pattern:!!s.tailor?.best.includes(3),message})
  }catch(e){send({error:e.message},e.status||400)}
 }
 // Gọi trước khi đọc một trò trong chuỗi. Chưa tới ca thì chỉ tốn một lần đọc theo khóa chính.
 handle.catchUp=id=>{
  const now=clock()
  if(!id||!waiting.get(id,now))return false
  // Dữ liệu đang bận thì bỏ qua, lần đọc sau sẽ làm bù.
  try{run(id,now);return true}catch{return false}
 }
 return handle
}
