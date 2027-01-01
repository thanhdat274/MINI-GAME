const {sources,keys}=require('./businessWallet')
// Đọc và ghi dữ liệu cả mười một trò của một người trong một giao dịch. Chỉ ghi lại trò nào thật sự đổi.
module.exports=db=>{
 require('./businessWallet')(db,'towns')
 const tables=Object.keys(sources)
 const load=db.prepare('SELECT '+tables.map(t=>`(SELECT data FROM ${t} WHERE owner=?1) AS ${t}`).join(','))
 const write=Object.fromEntries(tables.map(t=>[t,db.prepare(`UPDATE ${t} SET data=?,version=version+1 WHERE owner=?`)]))
 // `change` nhận dữ liệu từng trò, trò chưa mở là null. Tiền mỗi trò là phần đóng góp vào ví chung.
 function run(id,change){
  db.exec('BEGIN IMMEDIATE')
  try{
   const row=load.get(id),raw={},s={}
   for(const t of tables){
    raw[t]=row[t]&&JSON.parse(row[t])
    s[keys[t]]=raw[t]?t==='markets'?raw[t].g:raw[t]:null
   }
   const result=change(s)
   for(const t of tables){
    if(!raw[t])continue
    const text=JSON.stringify(raw[t])
    if(text!==row[t])write[t].run(text,id)
   }
   db.exec('COMMIT')
   return result
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 const purse=s=>Object.entries(sources).reduce((sum,[t,[,key]])=>sum+(s[keys[t]]?.[key]||0),0)
 return {run,purse}
}
