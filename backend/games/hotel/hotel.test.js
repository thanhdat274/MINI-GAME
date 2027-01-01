const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
function lab(){
 const db=new DatabaseSync(':memory:'),state={now:1e12,code:''}
 const api=require('./hotel')(db,()=>state.now)
 const send=(op,id,d={},status=200)=>{let out;api(op,{name:'P'+id,code:state.code,...d},String(id),(r,s=200)=>{assert.equal(s,status,JSON.stringify(r.error));out=r});return out}
 return {db,state,send}
}
const rows=db=>db.prepare("SELECT player,res FROM game_results WHERE src='hotel' ORDER BY player").all().map(r=>[r.player,r.res])
test('phòng 4 người: cấu hình, bắt đầu, lệnh, rời giữa ván và ghi kết quả',()=>{
 const {db,state,send}=lab()
 state.code=send('create',0,{mode:3}).code
 send('sync',9,{},403);send('start',0,{},409)
 assert.equal(send('join',1).me,1)
 assert.equal(send('configure',1,{mode:5},409)?.mode,undefined)
 assert.equal(send('configure',0,{mode:99,level:2}).mode,2)
 send('configure',0,{mode:3,level:1})
 let r=send('start',0)
 assert.equal(r.names.length,4);assert.deepEqual(r.game.bots,[2,3]);assert.equal(r.game.hotels.length,2)
 send('join',5,{},409)
 state.now+=1000
 assert.equal(send('sync',0,{match:1,acts:[{op:'hire',item:2}]}).game.hotels[0].staff[2],0)
 state.now+=2000
 r=send('sync',1,{match:1,acts:[{op:'build',room:4},{op:'build',room:4},null,'x']})
 assert(r.note);assert(r.game.hotels[1].rooms[4]);assert.equal(r.game.hotels[1].cash,22)
 assert.equal(send('sync',0,{match:9,acts:[{op:'build',room:4}]}).game.hotels[0].cash>=0,true)
 assert(send('sync',0,{match:1}).game.hotels[1].rooms[4],'người kia phải thấy phòng mới')
 for(let k=0;k<60;k++){state.now+=5000;r=send('sync',0,{match:1});send('sync',1,{match:1})}
 assert.equal(r.phase,'end')
 const result=rows(db);assert.equal(result.length,2);assert.equal(result[0][1],-result[1][1])
 r=send('start',0);assert.equal(r.game.match,2)
 send('leave',0)
 r=send('sync',1,{match:2});assert.equal(r.host,1);assert(r.bots[0])
 send('leave',1);send('sync',1,{},404)
 assert.equal(rows(db).length,4);db.close()
})
test('hợp sức: cả nhóm chung một khách sạn, không thêm máy, cùng thua khi hết lượt',()=>{
 const {db,state,send}=lab()
 state.code=send('create',0,{mode:2,level:2}).code;send('join',1)
 let r=send('start',0);assert.equal(r.names.length,2);assert.equal(r.game.hotels.length,1)
 for(let k=0;k<30;k++){state.now+=5000;r=send('sync',0,{match:1});send('sync',1,{match:1})}
 assert.equal(r.phase,'end');assert.deepEqual(rows(db).map(x=>x[1]),[-1,-1]);db.close()
})
test('tìm trận chỉ ghép phòng cùng chế độ',()=>{
 const {db,state,send}=lab();require('../../site/hub')(db)
 const lounge=require('../../site/lounge')(db,()=>state.now)
 const find=mode=>{let out;lounge('match',{type:'guest',name:'Zz',game:'hotel',mode},null,r=>out=r,'zz');return out.code}
 const code=send('create',0,{mode:4,public:true}).code
 assert.equal(find(4),code);assert.equal(find(2),undefined);db.close()
})
test('phòng chọn được mùa, mùa lạ thì về thường',()=>{
 const {db,state,send}=lab()
 let r=send('create',0,{mode:3,season:2});state.code=r.code;assert.equal(r.season,2)
 send('join',1)
 assert.equal(send('configure',0,{mode:3,season:9}).season,-1)
 assert.equal(send('start',0).game.season,undefined)
 state.code=send('create',5,{mode:3,season:0}).code;send('join',6)
 assert.equal(send('start',5).game.season,0);db.close()
})
