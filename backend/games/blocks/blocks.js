const {randomInt}=require('node:crypto')
const who=require('../../core/who')
const {ending}=require('../../site/rooms')
const {create,advance,action,commands}=require('../../../frontend/src/games/blocks/rules.mjs')

module.exports=db=>{
 const record=ending(db)
 db.exec(`CREATE TABLE IF NOT EXISTS block_rooms(code TEXT PRIMARY KEY, data TEXT, rev INTEGER, touched INTEGER);
 CREATE TABLE IF NOT EXISTS block_victories(code TEXT, born INTEGER, player TEXT, name TEXT, PRIMARY KEY(code,born))`)
 const insert=db.prepare('INSERT OR IGNORE INTO block_rooms VALUES(?,?,0,?)')
 const get=db.prepare('SELECT * FROM block_rooms WHERE code=?')
 const update=db.prepare('UPDATE block_rooms SET data=?,rev=rev+1,touched=? WHERE code=? AND rev=?')
 const win=db.prepare('INSERT OR IGNORE INTO block_victories VALUES(?,?,?,?)')
 const rank=db.prepare('SELECT max(name) AS name,count(*) AS wins FROM block_victories GROUP BY player ORDER BY wins DESC,name LIMIT 10')
 return (op,d,guest,send)=>{
  const me=who(d,null,guest)
  if(me.error)return send(me,me.status)
  const now=Date.now(),cutoff=now-86400000
  if(op==='rank')return send({rows:rank.all()})
  let code=String(d.code)
  const reply=(r,i)=>send({code,seat:i,names:r.names,game:r.game,seq:r.seq[i],closed:r.closed})
  if(op==='create'){
   db.prepare('DELETE FROM block_rooms WHERE touched<?').run(cutoff)
   const r={public:d.public===true,ids:[me.id],names:[me.name],born:now,seq:[0,0],game:null}
   do{code=String(randomInt(100000,1000000))}while(!insert.run(code,JSON.stringify(r),now).changes)
   return reply(r,0)
  }
  if(!['join','sync','leave','again'].includes(op))return send({},404)
  for(let attempt=0;attempt<6;attempt++){
   const row=get.get(code)
   if(!row||row.touched<cutoff)return send({error:'Không tìm thấy phòng.'},404)
   const r=JSON.parse(row.data)
   if(op==='again'&&(r.game?.end||r.closed)){
    Object.assign(r,{ids:[],names:[],born:now,seq:[0,0],game:null,closed:false})
   }
   let i=r.ids.indexOf(me.id)
   if(i<0){
    if(!['join','again'].includes(op)||r.ids.length===2||r.closed)return send({error:'Phòng đã đủ người hoặc đã đóng.'},403)
    r.names.push(me.name);i=r.ids.push(me.id)-1
    if(i){r.game=create('online');r.at=now}
   }
   const g=r.game
   if(g?.end||r.closed||!g&&op!=='leave'&&row.touched>now-15000&&JSON.stringify(r)===row.data)return reply(r,i)
   if(!g){if(op==='leave')r.closed=true}
   else{
    advance(g,Math.max(0,(now-r.at)/1000))
    // A read-only poll can replay gravity from the last checkpoint.
    if(!g.end&&op==='sync'&&!d.keys&&now-r.at<2000)return reply(r,i)
    r.at=Math.max(now,r.at)
    if(!g.end&&op==='leave'){g.winner=1-i;g.end=true}
    if(!g.end&&op==='sync'&&d.seq===r.seq[i]+1&&Array.isArray(d.keys)){
     for(const key of d.keys.slice(0,20))if(commands.includes(key))action(g,i,key)
     r.seq[i]++
    }
   }
   if(!update.run(JSON.stringify(r),now,code,row.rev).changes)continue
   if(g?.end&&g.winner!==null)win.run(code,r.born,r.ids[g.winner],r.names[g.winner])
   if(g?.end)record('blocks',code,r.ids,r.names,[0,1].map(k=>g.winner===null?0:g.winner===k?1:-1),now)
   return reply(r,i)
  }
  return send({error:'Phòng đang bận.'},409)
 }
}

