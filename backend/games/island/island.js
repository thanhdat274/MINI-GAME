const {randomInt}=require('node:crypto')
const {world,spawn,advance,act}=require('../../../frontend/src/games/island/rules.mjs')
module.exports=(db,clock=Date.now)=>{
 db.exec('CREATE TABLE IF NOT EXISTS islands(owner TEXT PRIMARY KEY, code TEXT UNIQUE, data TEXT, rev INTEGER)')
 const mine=db.prepare('SELECT * FROM islands WHERE owner=?')
 const find=db.prepare('SELECT * FROM islands WHERE code=?')
 const insert=db.prepare('INSERT OR IGNORE INTO islands VALUES(?,?,?,0)')
 const save=db.prepare('UPDATE islands SET data=?,rev=rev+1 WHERE code=? AND rev=?')
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=clock()
  for(let tries=0;tries<10;tries++){
   const row=d.code?find.get(String(d.code)):mine.get(id)
   if(!row){
    if(d.code||op!=='sync')return send({error:'Không tìm thấy đảo.'},404)
    insert.run(id,String(randomInt(100000,1000000)),JSON.stringify({g:world(now,randomInt(1,1e9)),ids:[],away:{}}))
    continue
   }
   const r=JSON.parse(row.data),{g,ids,away}=r
   let dirty=advance(g,now)
   for(let j=ids.length-1;j>=0;j--){
    if(g.people[j].seen<now-30000||op==='leave'&&ids[j]===id){
     const [person]=g.people.splice(j,1)
     delete person.target
     away[ids[j]]=person;ids.splice(j,1);dirty=true
    }
   }
   if(op==='leave'){
    if(!dirty||save.run(JSON.stringify(r),row.code,row.rev).changes)return send({left:true})
    continue
   }
   let i=ids.indexOf(id)
   if(i<0){
    if(op!=='sync')return send({error:'Hãy kết nối lại đảo.'},409)
    if(ids.length>=10)return send({error:'Đảo đã đủ 10 người. Hãy thử lại sau.'},409)
    const p=away[id]||spawn(String(d.nick||d.name||'Khách').slice(0,20))
    delete away[id]
    i=ids.push(id)-1;g.people.push(p);dirty=true
   }
   const p=g.people[i]
   if(!p.seen||now-p.seen>1000){p.seen=now;dirty=true}
   if(op!=='sync'){
    try{
     const note=act(g,p,{...d,op})
     if(note){p.note=note;p.noteAt=g.t}
    }catch(e){return send({error:e.message},400)}
    dirty=true
   }
   if(dirty&&!save.run(JSON.stringify(r),row.code,row.rev).changes)continue
   return send({...g,me:i,code:row.code,owner:row.owner===id,people:g.people.map((b,j)=>i===j?b:{x:b.x,y:b.y,name:b.name,hp:b.hp})})
  }
  send({error:'Đảo đang bận, thử lại nhé.'},409)
 }
}
