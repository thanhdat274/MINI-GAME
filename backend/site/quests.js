const {open,view,act}=require('../../frontend/src/games/town/quests.mjs')
// Lễ hội mùa, chuỗi nhiệm vụ và hợp đồng lớn của thị trấn. Thưởng, hàng giao và tiến độ cùng lưu trong một giao dịch.
module.exports=(db,clock=Date.now)=>{
 const {run}=require('./whole')(db)
 require('./trade').tables(db)
 const mail=db.prepare('SELECT COUNT(*) AS n FROM parcels WHERE owner=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=clock()
  try{
   send(run(id,s=>{
    if(!s.town)throw Object.assign(Error('Hãy lập thị trấn trước.'),{status:404})
    let message=open(s,now)
    if(op!=='sync'){
     if(d.rev!==s.town.quest.rev)throw Object.assign(Error('Nhiệm vụ vừa thay đổi. Hãy thử lại.'),{status:409})
     message=act(s,{op,key:d.key,value:d.value},now)
     s.town.quest.rev++
    }
    return {...view(s,now),now,message,mail:mail.get(id).n}
   }))
  }catch(e){send({error:e.message},e.status||400)}
 }
}
