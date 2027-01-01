const {randomInt}=require('node:crypto')
const {wares}=require('../../frontend/src/games/tailor/clothes.mjs')
const {advance}=require('../../frontend/src/games/town/rules.mjs')
const {day}=require('../../frontend/src/games/farm/rules.mjs')
const {held,take,put}=require('../../frontend/src/games/town/stores.mjs')
const T=require('../../frontend/src/games/town/trade.mjs')
// Giao thương giữa người chơi: chợ, quà, hợp tác xã, thi đua tuần.
// Mọi thứ gửi cho người khác đi qua bảng `parcels`, họ tự mở, nên không bao giờ ghi đè ván của người khác.
// Hàng đăng bán và tiền đặt mua bị trừ ngay lúc đăng. Mỗi thao tác là một giao dịch.
const ready=new WeakSet()
function tables(db){
 if(ready.has(db))return
 db.exec(`CREATE TABLE IF NOT EXISTS trades(id INTEGER PRIMARY KEY,owner TEXT,name TEXT,kind TEXT,item INTEGER,left INTEGER,price INTEGER,until INTEGER,target TEXT,coop INTEGER);
  CREATE INDEX IF NOT EXISTS trades_until ON trades(until);CREATE INDEX IF NOT EXISTS trades_owner ON trades(owner);
  CREATE TABLE IF NOT EXISTS parcels(id INTEGER PRIMARY KEY,owner TEXT,kind TEXT,sender TEXT,item INTEGER,count INTEGER,coins INTEGER,note INTEGER,at INTEGER);
  CREATE INDEX IF NOT EXISTS parcels_owner ON parcels(owner);
  CREATE TABLE IF NOT EXISTS coops(id INTEGER PRIMARY KEY,code TEXT UNIQUE,name INTEGER,boss TEXT,wins INTEGER,ship TEXT);
  CREATE TABLE IF NOT EXISTS coop_members(owner TEXT PRIMARY KEY,coop INTEGER,name TEXT,given INTEGER,at INTEGER);
  CREATE INDEX IF NOT EXISTS coop_members_coop ON coop_members(coop);
  CREATE TABLE IF NOT EXISTS contest(week INTEGER,owner TEXT,name TEXT,score INTEGER,paid INTEGER,PRIMARY KEY(week,owner));
  CREATE TABLE IF NOT EXISTS hearts(week INTEGER,giver TEXT,owner TEXT,PRIMARY KEY(week,giver,owner))`)
 ready.add(db)
}
const fail=(text,status=400)=>{throw Object.assign(Error(text),{status})}
const check=(ok,text)=>{if(!ok)fail(text)}
const whole=(n,max)=>Number.isSafeInteger(n)&&n>0&&n<=max
module.exports=(db,clock=Date.now)=>{
 tables(db)
 const {run,purse}=require('./whole')(db)
 const sql=text=>db.prepare(text)
 const points=`c.score+${T.heartPoints}*MIN(${T.maxHearts},(SELECT COUNT(*) FROM hearts h WHERE h.week=c.week AND h.owner=c.owner))`
 const post=`json_object('id',t.id,'kind',t.kind,'item',t.item,'left',t.left,'price',t.price,'until',t.until,'name',t.name,'mine',t.owner=?1,'direct',t.target IS NOT NULL)`
 // Một câu đọc đủ cho cả màn hình. Mã người chơi không bao giờ gửi ra ngoài.
 const look=sql(`WITH me AS (SELECT coop FROM coop_members WHERE owner=?1) SELECT
  (SELECT code FROM towns WHERE owner=?1) AS code,
  (SELECT json_group_array(json(v)) FROM (SELECT ${post} AS v FROM trades t WHERE owner=?1 OR until>?2 AND (target=?1 OR coop=(SELECT coop FROM me)) ORDER BY id DESC LIMIT 60)) AS near,
  (SELECT json_group_array(json(v)) FROM (SELECT ${post} AS v FROM trades t WHERE until>?2 AND owner<>?1 AND target IS NULL AND coop IS NULL AND kind=?4 AND (?5<0 OR item=?5) ORDER BY id DESC LIMIT 60)) AS open,
  (SELECT json_group_array(json(v)) FROM (SELECT json_object('id',id,'kind',kind,'sender',sender,'item',item,'count',count,'coins',coins,'note',note) AS v FROM parcels WHERE owner=?1 ORDER BY id LIMIT 50)) AS parcels,
  (SELECT json_object('id',id,'code',code,'name',name,'boss',boss=?1,'wins',wins,'ship',json(ship)) FROM coops WHERE id=(SELECT coop FROM me)) AS coop,
  (SELECT json_group_array(json(v)) FROM (SELECT json_object('name',m.name,'given',m.given,'me',m.owner=?1,'boss',m.owner=(SELECT boss FROM coops WHERE id=m.coop),'code',(SELECT code FROM towns WHERE owner=m.owner)) AS v FROM coop_members m WHERE coop=(SELECT coop FROM me) ORDER BY given DESC,at)) AS members,
  (SELECT json_group_array(json(v)) FROM (SELECT json_object('code',c.code,'name',c.name,'wins',c.wins,'size',COUNT(*)) AS v FROM coops c JOIN coop_members m ON m.coop=c.id WHERE NOT EXISTS(SELECT 1 FROM me) GROUP BY c.id HAVING COUNT(*)<${T.coopSize} ORDER BY c.wins DESC,COUNT(*) DESC LIMIT 6)) AS coops,
  (SELECT json_group_array(json(v)) FROM (SELECT json_object('place',place,'name',name,'score',total,'hearts',hearts,'me',owner=?1,'code',(SELECT code FROM towns WHERE owner=r.owner),'loved',EXISTS(SELECT 1 FROM hearts WHERE week=?3 AND giver=?1 AND owner=r.owner)) AS v
   FROM (SELECT c.owner,c.name,${points} AS total,(SELECT COUNT(*) FROM hearts h WHERE h.week=c.week AND h.owner=c.owner) AS hearts,ROW_NUMBER() OVER (ORDER BY ${points} DESC,c.rowid) AS place FROM contest c WHERE week=?3) r WHERE place<=10 OR owner=?1 ORDER BY place)) AS board,
  (SELECT COUNT(*) FROM contest WHERE week=?3) AS joined,
  (SELECT score FROM contest WHERE week=?3 AND owner=?1) AS entered,
  (SELECT COUNT(*) FROM hearts WHERE week=?3 AND giver=?1) AS gave,
  (SELECT MAX(week) FROM contest WHERE owner=?1 AND paid=0 AND week<?3) AS due,
  (SELECT COUNT(*) FROM trades WHERE owner=?1 AND until<=?2) AS late`)
 const send1=sql('INSERT INTO parcels(owner,kind,sender,item,count,coins,note,at) VALUES(?,?,?,?,?,?,?,?)')
 const parcel=(owner,kind,sender,v,now)=>send1.run(owner,kind,sender,v.item??null,v.count||0,v.coins||0,v.note??null,now)
 const trade=sql('SELECT * FROM trades WHERE id=?'),erase=sql('DELETE FROM trades WHERE id=?'),shrink=sql('UPDATE trades SET left=left-? WHERE id=?')
 const add=sql('INSERT INTO trades(owner,name,kind,item,left,price,until,target,coop) VALUES(?,?,?,?,?,?,?,?,?)')
 const mine=sql('SELECT * FROM trades WHERE owner=?'),byCode=sql('SELECT owner,json_extract(data,\'$.name\') AS name FROM towns WHERE code=?')
 const member=sql('SELECT * FROM coop_members WHERE owner=?'),coopAt=sql('SELECT * FROM coops WHERE id=?'),crew=sql('SELECT owner FROM coop_members WHERE coop=? ORDER BY at,rowid')
 const keepShip=sql('UPDATE coops SET ship=?,wins=? WHERE id=?'),thank=sql('UPDATE coop_members SET given=given+? WHERE owner=?')
 // Trả lại hàng hoặc tiền đã giữ khi gỡ tin hay hết hạn.
 function back(t,now){
  erase.run(t.id)
  if(t.kind==='sell')parcel(t.owner,'back',null,{item:t.item,count:t.left},now)
  if(t.kind==='buy')parcel(t.owner,'back',null,{coins:t.left*t.price},now)
 }
 // Sang tuần thì tàu chung đổi chuyến mới.
 function shipOf(c,now){
  const ship=JSON.parse(c.ship)
  if(ship.week===T.week(now))return ship
  const next=T.newShip(c.id,T.week(now),0,crew.all(c.id).length,c.wins)
  keepShip.run(JSON.stringify(next),c.wins,c.id)
  return next
 }
 function leave(id,m,now){
  for(const t of mine.all(id))if(t.coop!==null)back(t,now)
  db.prepare('DELETE FROM coop_members WHERE owner=?').run(id)
  const [next]=crew.all(m.coop)
  if(next)db.prepare('UPDATE coops SET boss=? WHERE id=? AND boss=?').run(next.owner,m.coop,id)
  else db.prepare('DELETE FROM coops WHERE id=?').run(m.coop)
 }
 // Quà và hàng hỗ trợ bị giới hạn theo giá trị mỗi ngày.
 function spend(g,value,now){
  if(g.sent?.day!==day(now))g.sent={day:day(now),value:0}
  check(g.sent.value+value<=T.giftCap,'Mỗi ngày chỉ tặng tối đa '+T.giftCap+' xu tiền hàng. Hôm nay còn '+(T.giftCap-g.sent.value)+'.')
  g.sent.value+=value
 }
 function friend(code,id){
  const to=/^\d{6}$/.test(String(code))&&byCode.get(String(code))
  check(to,'Không tìm thấy thị trấn của bạn này.')
  check(to.owner!==id,'Đây là mã của chính bạn.')
  return to
 }
 const label=(i,n)=>n+' '+wares[i][1].toLowerCase()
 const ops={
  post(s,d,id,now){
   const g=s.town,{kind,item:i,count:n,price}=d
   check(['sell','buy','ask'].includes(kind)&&Number.isInteger(i)&&wares[i],'Chọn món hàng.')
   check(whole(n,kind==='ask'?T.askCap:T.maxCount),'Số lượng không hợp lệ.')
   const all=mine.all(id),m=kind==='ask'&&member.get(id)
   check(all.length<T.maxPosts,'Chỉ được đăng '+T.maxPosts+' tin cùng lúc.')
   if(kind==='ask'){
    check(m,'Hãy vào một hợp tác xã trước.')
    check(!all.some(t=>t.kind==='ask'),'Bạn đang có một lời nhờ rồi.')
   }else check(Number.isInteger(price)&&price>=T.lowest(i)&&price<=T.highest(i),'Giá phải từ '+T.lowest(i)+' đến '+T.highest(i)+' xu.')
   const to=kind!=='ask'&&d.to?friend(d.to,id):null
   if(kind==='sell')take(s,i,n)
   if(kind==='buy'){check(purse(s)>=n*price,'Ví chưa đủ '+n*price+' xu.');g.coins-=n*price}
   add.run(id,g.name,kind,i,n,kind==='ask'?0:price,now+T.hold,to?.owner??null,m?m.coop:null)
   return kind==='ask'?'Đã nhờ cả nhóm góp '+label(i,n)+'.':'Đã đăng tin '+(kind==='sell'?'bán ':'mua ')+label(i,n)+(to?' cho '+to.name:'')+'.'
  },
  cancel(s,d,id,now){
   const t=trade.get(Number(d.id))
   check(t?.owner===id,'Tin này không còn nữa.')
   back(t,now)
   return t.kind==='ask'?'Đã gỡ lời nhờ.':'Đã gỡ tin. Mở hộp thư để nhận lại.'
  },
  fill(s,d,id,now){
   const g=s.town,t=trade.get(Number(d.id)),n=d.count
   if(!t||t.until<=now)fail('Tin này vừa hết.',409)
   check(t.owner!==id,'Đây là tin của bạn.')
   check(t.target===null||t.target===id,'Tin này dành cho người khác.')
   if(t.coop!==null)check(member.get(id)?.coop===t.coop,'Tin này dành cho hợp tác xã khác.')
   // Giá trên màn hình phải đúng giá đang đăng.
   check(d.price===t.price,'Giá đã thay đổi. Hãy xem lại.')
   check(whole(n,T.maxCount),'Số lượng không hợp lệ.')
   if(n>t.left)fail('Chỉ còn '+t.left+' món.',409)
   const cost=n*t.price,i=t.item
   if(t.kind==='sell'){
    check(purse(s)>=cost,'Ví chưa đủ '+cost+' xu.')
    g.coins-=cost
    if(!put(s,i,n))parcel(id,'bought',t.name,{item:i,count:n},now)
    parcel(t.owner,'sold',g.name,{item:i,count:n,coins:T.payout(cost)},now)
   }else{
    take(s,i,n)
    if(t.kind==='ask'){spend(g,n*wares[i][2],now);thank.run(n*wares[i][2],id)}
    else g.coins+=T.payout(cost)
    parcel(t.owner,t.kind==='ask'?'help':'bought',g.name,{item:i,count:n},now)
   }
   n===t.left?erase.run(t.id):shrink.run(n,t.id)
   return t.kind==='sell'?'Đã mua '+label(i,n)+' giá '+cost+' xu.':t.kind==='ask'?'Đã góp '+label(i,n)+' cho '+t.name+'.':'Đã bán '+label(i,n)+', nhận '+T.payout(cost)+' xu.'
  },
  gift(s,d,id,now){
   const g=s.town,{item:i,count:n}=d
   check(Number.isInteger(i)&&wares[i]&&whole(n,T.maxCount),'Chọn món quà.')
   check(Number.isInteger(d.note)&&T.notes[d.note],'Chọn lời nhắn.')
   const to=friend(d.to,id)
   spend(g,n*wares[i][2],now);take(s,i,n)
   parcel(to.owner,'gift',g.name,{item:i,count:n,note:d.note},now)
   return 'Đã gửi '+label(i,n)+' cho '+to.name+'.'
  },
  // Mở hộp thư. Món chưa có chỗ cất thì để lại.
  open(s,d,id){
   let coins=0,stuck=0
   const list=db.prepare('SELECT * FROM parcels WHERE owner=? ORDER BY id LIMIT 50').all(id),done=db.prepare('DELETE FROM parcels WHERE id=?')
   check(list.length,'Hộp thư đang trống.')
   for(const p of list){
    // Tin bán xong chỉ mang tiền về, món ghi kèm là để biết đã bán gì.
    if(p.item!==null&&p.kind!=='sold'&&!put(s,p.item,p.count)){stuck++;continue}
    coins+=p.coins;done.run(p.id)
   }
   s.town.coins+=coins
   check(stuck<list.length,'Chưa có chỗ cất. Hãy mở nông trại, xưởng may hoặc dọn bớt tủ đồ.')
   return 'Đã nhận '+(list.length-stuck)+' gói'+(coins?', thêm '+coins+' xu':'')+'.'+(stuck?' Còn '+stuck+' gói chưa có chỗ cất.':'')
  },
  found(s,d,id,now){
   const g=s.town
   check(!member.get(id),'Bạn đã có hợp tác xã.')
   check(Number.isInteger(d.name)&&T.coopNames[d.name],'Chọn tên hợp tác xã.')
   check(purse(s)>=T.coopCost,'Cần '+T.coopCost+' xu để thành lập.')
   g.coins-=T.coopCost
   let code
   do code=String(randomInt(100000,1000000));while(db.prepare('SELECT 1 FROM coops WHERE code=?').get(code))
   const c=Number(db.prepare('INSERT INTO coops(code,name,boss,wins,ship) VALUES(?,?,?,0,?)').run(code,d.name,id,'{}').lastInsertRowid)
   keepShip.run(JSON.stringify(T.newShip(c,T.week(now),0,1,0)),0,c)
   db.prepare('INSERT INTO coop_members VALUES(?,?,?,0,?)').run(id,c,g.name,now)
   return 'Đã lập hợp tác xã '+T.coopNames[d.name][1]+'. Mã mời '+code+'.'
  },
  join(s,d,id,now){
   check(!member.get(id),'Bạn đã có hợp tác xã.')
   const c=db.prepare('SELECT * FROM coops WHERE code=?').get(String(d.code))
   check(c,'Không tìm thấy hợp tác xã.')
   check(crew.all(c.id).length<T.coopSize,'Hợp tác xã đã đủ '+T.coopSize+' người.')
   db.prepare('INSERT INTO coop_members VALUES(?,?,?,0,?)').run(id,c.id,s.town.name,now)
   return 'Chào mừng bạn đến '+T.coopNames[c.name][1]+'!'
  },
  leave(s,d,id,now){
   const m=member.get(id)
   check(m,'Bạn chưa vào hợp tác xã nào.')
   leave(id,m,now)
   return 'Bạn đã rời hợp tác xã.'
  },
  kick(s,d,id,now){
   const m=member.get(id),who=friend(d.code,id),other=member.get(who.owner)
   check(m&&coopAt.get(m.coop).boss===id,'Chỉ trưởng nhóm được mời ra.')
   check(other?.coop===m.coop,'Người này không còn trong nhóm.')
   leave(who.owner,other,now)
   return 'Đã mời '+who.name+' ra khỏi nhóm.'
  },
  // Góp hàng lên tàu chung: trả ngay giá thường, tàu đầy thì chia thêm thưởng theo phần góp.
  load(s,d,id,now){
   const m=member.get(id),n=d.count
   check(m,'Bạn chưa vào hợp tác xã nào.')
   const c=coopAt.get(m.coop),ship=shipOf(c,now),k=d.k
   check(Number.isInteger(k)&&ship.items[k],'Chọn món để góp.')
   check(!T.loaded(ship),'Tuần này tàu đã chở xong.')
   if(d.trip!==ship.trip||d.week!==ship.week)fail('Tàu vừa đổi chuyến. Hãy xem lại.',409)
   const [i,goal]=ship.items[k]
   check(whole(n,goal),'Số lượng không hợp lệ.')
   if(n>goal-ship.have[k])fail('Tàu chỉ còn chỗ cho '+(goal-ship.have[k])+' món.',409)
   const value=n*wares[i][2]
   take(s,i,n);s.town.coins+=value;ship.have[k]+=n
   ship.given[id]=(ship.given[id]||0)+value
   thank.run(value,id)
   let text='Đã góp '+label(i,n)+', nhận '+value+' xu.',next=ship,wins=c.wins
   if(T.loaded(ship)){
    wins++
    for(const [owner,v] of Object.entries(ship.given))parcel(owner,'ship',null,{coins:Math.floor(v*T.shipBonus)},now)
    if(ship.trip+1<T.shipsPerWeek)next=T.newShip(c.id,ship.week,ship.trip+1,crew.all(c.id).length,wins)
    text='Tàu đã đầy và ra khơi! Cả nhóm có xu thưởng trong hộp thư.'
   }
   keepShip.run(JSON.stringify(next),wins,c.id)
   return text
  },
  enter(s,d,id,now){
   const w=T.week(now),{beauty,wealth}=T.score(s.town,purse(s))
   const ok=db.prepare('INSERT OR IGNORE INTO contest VALUES(?,?,?,?,0)').run(w,id,s.town.name,beauty+wealth).changes
   check(ok,'Bạn đã ghi danh tuần này.')
   db.prepare('DELETE FROM hearts WHERE week<?').run(w-4);db.prepare('DELETE FROM contest WHERE week<? AND paid=1').run(w-4)
   return 'Đã ghi danh. Điểm tự cập nhật đến hết tuần.'
  },
  heart(s,d,id,now){
   const w=T.week(now),to=friend(d.code,id)
   check(db.prepare('SELECT 1 FROM contest WHERE week=? AND owner=?').get(w,to.owner),'Thị trấn này chưa ghi danh.')
   check(db.prepare('SELECT COUNT(*) AS n FROM hearts WHERE week=? AND giver=?').get(w,id).n<T.heartsPerWeek,'Tuần này bạn đã tặng hết tim.')
   check(db.prepare('INSERT OR IGNORE INTO hearts VALUES(?,?,?)').run(w,id,to.owner).changes,'Bạn đã tặng tim cho thị trấn này.')
   return 'Đã tặng tim cho '+to.name+'.'
  }
 }
 // Người mới vẫn được nhận quà, vào nhóm, nhờ giúp và góp tàu.
 const free=new Set(['open','cancel','join','leave','kick','load'])
 const settled=sql(`SELECT place,total FROM (SELECT c.owner,ROW_NUMBER() OVER (ORDER BY ${points} DESC,c.rowid) AS place,COUNT(*) OVER () AS total FROM contest c WHERE week=?1) WHERE owner=?2`)
 function screen(s,d,id,now){
  const read=()=>look.get(id,now,T.week(now),d.kind==='buy'?'buy':'sell',Number.isInteger(d.only)?d.only:-1)
  let r=read(),again=false
  if(r.late){for(const t of mine.all(id))if(t.until<=now)back(t,now);again=true}
  if(r.due!==null){
   const {place,total}=settled.get(r.due,id)
   parcel(id,'prize',null,{coins:T.prize(place,total),count:place},now)
   db.prepare('UPDATE contest SET paid=1 WHERE owner=? AND week<?').run(id,T.week(now));again=true
  }
  const coop=r.coop&&JSON.parse(r.coop)
  if(coop&&coop.ship.week!==T.week(now)){shipOf(coopAt.get(coop.id),now);again=true}
  const mark=T.score(s.town,purse(s))
  if(r.entered!==null&&r.entered!==mark.beauty+mark.wealth){db.prepare('UPDATE contest SET score=?,name=? WHERE week=? AND owner=?').run(mark.beauty+mark.wealth,s.town.name,T.week(now),id);again=true}
  if(again)r=read()
  const list=k=>JSON.parse(r[k]),c=r.coop&&JSON.parse(r.coop)
  if(c){
   const {given,...ship}=c.ship
   c.ship={...ship,mine:given[id]||0,done:T.loaded(ship)}
   delete c.id
   c.members=list('members')
  }
  const g=s.town
  return {code:r.code,near:list('near'),open:list('open'),parcels:list('parcels'),coop:c||null,coops:list('coops'),
   contest:{board:list('board'),joined:r.joined,entered:r.entered!==null,gave:r.gave,...mark},
   held:wares.map((_,i)=>held(s,i)),money:purse(s),pop:g.pop,able:!!g.trader,gift:T.giftCap-(g.sent?.day===day(now)?g.sent.value:0)}
 }
 return (op,d,id,send)=>{
  if(!id)return send({},403)
  const now=clock()
  try{
   send(run(id,s=>{
    if(!s.town)fail('Hãy lập thị trấn trước.',404)
    advance(s.town,now)
    // Đã đủ dân một lần thì được buôn bán mãi, kể cả khi dân giảm.
    if(s.town.pop>=T.minPop)s.town.trader=true
    let message=''
    if(op!=='sync'){
     check(Object.hasOwn(ops,op),'Thao tác không hợp lệ.')
     check(free.has(op)||op==='post'&&d.kind==='ask'||s.town.trader,'Thị trấn cần '+T.minPop+' cư dân để giao thương.')
     message=ops[op](s,d,id,now)
    }
    return {...screen(s,d,id,now),now,message}
   }))
  }catch(e){send({error:e.message},e.status||400)}
 }
}
module.exports.tables=tables
