const {work,manage}=require('../../frontend/src/games/town/shift.mjs')
const {fresh,working,shift}=require('../../frontend/src/games/town/crew.mjs')
// Nhân viên của cả chuỗi. Không có đồng hồ chạy nền: ca đã qua được làm bù khi chủ mở bất kỳ trò nào trong chuỗi.
module.exports=(db,clock=Date.now)=>{
 db.exec('CREATE TABLE IF NOT EXISTS staffs(owner TEXT PRIMARY KEY,data TEXT,due INTEGER)')
 const {run:whole,purse}=require('./whole')(db)
 const waiting=db.prepare('SELECT due FROM staffs WHERE owner=? AND due<=?')
 const load=db.prepare('SELECT data FROM staffs WHERE owner=?')
 const keep=db.prepare('INSERT INTO staffs VALUES(?,?,?) ON CONFLICT(owner) DO UPDATE SET data=excluded.data,due=excluded.due')
 // Làm bù các ca đã qua rồi mới xử lý yêu cầu của chủ.
 const run=(id,now,change)=>whole(id,s=>{
  const row=load.get(id),c=row?JSON.parse(row.data):fresh()
  const worked=work(c,s,now),message=change?.(c,s)
  if(worked||change)keep.run(id,JSON.stringify(c),working(c)?c.at+shift:null)
  return {c,s,message}
 })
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
