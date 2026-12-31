import {rankPoints} from './rank.mjs'
import {pause} from './pace.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { CARD_LAP, create, current, mapFor, play, drop, fee, options, total, alive, salaryFor, startCashFor, stock, sale, takeCost, themes } from './city.mjs'
import { cards } from './map.mjs'
import { ranking, buildHint, landPrice } from './city.mjs'
import { act, timeout, think, worth, cover, nextBidder, robotSale, agrees, pitch } from './bot.mjs'

const dice = (...list) => { const r = list.map(d=>(d-1)/6+.01); return () => r.shift() ?? 0 }
const lots = (map,group) => map.flatMap((t,i)=>t.group===group?[i]:[])

test('Hai người tăng thuê đất cùng lúc từ vòng 11 và 21, ga và tiện ích giữ giá',()=>{
  const g=create(2), map=mapFor(g)
  g.land={1:{id:1,level:0},3:{id:1,level:1},5:{id:1,level:0},12:{id:1,level:0}}
  g.dice=[1,2]
  for(const [turn,m] of [[18,1],[19,1],[20,2],[21,2],[39,2],[40,3],[41,3],[200,3]]){
    g.turn=turn
    assert.deepEqual([1,3,5,12].map(i=>fee(g,map,i)),[4*m,20*m,25,12])
  }
  g.land[1].loan=true
  assert.equal(fee(g,map,1),0)
  play(g,0,'roll',null,dice(1,2))
  assert.deepEqual(g.players.map(p=>p.cash),[2440,2560])
})
test('Bàn ba người còn hai người vẫn dùng lịch bàn ba người',()=>{
  const g=create(3)
  g.players[2].out=true
  g.turn=45
  g.land[3]={id:1,level:1}
  assert.equal(fee(g,mapFor(g),3),20)
  g.turn=48
  assert.equal(fee(g,mapFor(g),3),40)
})
test('Các ghế cùng đổi giá thuê từ đầu vòng, giữ trần theo bàn',()=>{
  for(let n=3;n<=10;n++){
    const g=create(n), map=mapFor(g)
    const at=n<=4?[17,26,35]:n<=6?[17,24,31]:n===7?[17,22,27,32,35,38,41,44]:n===8?[17,22,27,32]:n===9?[17,21,25,29]:[17,21,25,29,32,35,38,41,44]
    g.land[1]={id:0,level:1}
    const base=map[1].rents[1]
    for(const [i,r] of at.entries()){
      g.turn=(r-1)*n-1
      assert.equal(fee(g,map,1),base*(i+1))
      g.turn++
      assert.equal(fee(g,map,1),base*(i+2))
    }
    g.turn=60*n-1
    assert.equal(fee(g,map,1),base*(1+at.length))
    g.limit=16
    assert.equal(fee(g,map,1),base)
  }
})
test('Xúc xắc tốc độ giảm tiền thuê đất 14 vòng đầu, làm tròn đến xu',()=>{
  const g=create(9,0,{speed:true}), map=mapFor(g)
  const lot=map.findIndex(t=>t.rents?.[1]%2===1)
  assert.ok(lot>0)
  g.land[lot]={id:0,level:1}
  const base=map[lot].rents[1]
  for(const [r,scale] of [[1,.5],[14,.5],[15,1],[16,1],[17,2]]){
    g.turn=(r-1)*9
    assert.equal(fee(g,map,lot),Math.round(base*scale))
  }
})
test('Bàn 40 ô giống bàn ngoài đời',()=>{
  const map = mapFor(4)
  assert.deepEqual([0,10,20,30].map(i=>map[i].name),['Xuất phát','Thăm tù','Bãi đỗ xe','Đi tù'])
  assert.deepEqual(map.flatMap((t,i)=>t.type==='Ga'?[i]:[]),[5,15,25,35])
  assert.deepEqual(map.flatMap((t,i)=>t.type==='Tiện ích'?[i]:[]),[12,28])
  assert.deepEqual(map.flatMap((t,i)=>t.type==='Cơ hội'?[i]:[]),[7,22,36])
  assert.deepEqual(map.flatMap((t,i)=>t.type==='Khí vận'?[i]:[]),[2,17,33])
  assert.deepEqual([4,38].map(i=>map[i].tax),[200,100])
  assert.deepEqual([map[1].price,map[39].price,map[39].rents[5]],[60,400,2000])
})
for (const [n,size,plots,ga,ti,card,tax] of [[2,40,22,4,2,3,2],[5,52,32,4,2,4,2],[6,56,32,6,2,4,4],[7,60,34,6,4,4,4],[8,64,38,6,4,4,4],[9,72,40,8,4,6,4],[10,80,44,8,4,8,4]])
  test(n+' người · '+size+' ô',()=>{
    const map = mapFor(n), count = type => map.filter(t=>t.type===type).length
    assert.equal(map.length,size)
    assert.deepEqual(['Đất','Ga','Tiện ích','Cơ hội','Khí vận','Thuế'].map(count),[plots,ga,ti,card,card,tax])
    assert.equal(new Set(map.filter(t=>t.price).map(t=>t.name)).size,plots+ga+ti)
    // Mỗi nhóm nằm trên một cạnh và chung giá xây.
    for (let g=0;lots(map,g).length;g++) {
      const ids = lots(map,g)
      assert.ok([2,3].includes(ids.length))
      assert.equal(new Set(ids.map(i=>Math.floor(i/(size/4)))).size,1)
      assert.equal(new Set(ids.map(i=>map[i].house)).size,1)
    }
  })
test('Ô trống không mua được thì tự qua lượt, gieo đôi được đi tiếp',()=>{
  const g = create(3)
  play(g,0,'roll',null,dice(4,6))
  assert.deepEqual([g.players[0].pos,g.players[0].jail,current(g),g.phase],[10,0,1,'roll'])
  play(g,1,'roll',null,dice(5,5))
  assert.equal(current(g),1)
  g.players[2].pos = 20
  g.turn = 2; g.doubles = 0
  play(g,2,'roll',null,dice(4,6))
  assert.deepEqual([g.players[2].pos,g.players[2].jail],[10,1])
})
test('Ba lần đôi vào tù, ra tù bằng tiền, thẻ hoặc gieo đôi không được thêm lượt',()=>{
  const g = create(2)
  g.doubles = 2
  play(g,0,'roll',null,dice(1,1))
  assert.deepEqual([g.players[0].jail,g.players[0].cash,current(g)],[1,2500,1])
  g.turn = 2
  play(g,0,'roll',null,dice(1,2))
  assert.equal(g.players[0].jail,2)
  g.turn = 4
  play(g,0,'roll',null,dice(5,5))
  assert.deepEqual([g.players[0].jail,g.players[0].pos,current(g)],[0,20,1])
  g.turn = 6
  Object.assign(g.players[0],{jail:3,pos:10})
  play(g,0,'roll',null,dice(4,6))
  assert.deepEqual([g.players[0].jail,g.players[0].cash,g.players[0].pos],[0,2450,20])
  g.turn = 8
  Object.assign(g.players[0],{jail:1,free:1})
  assert.ok(play(g,0,'card'))
  assert.deepEqual([g.players[0].jail,g.players[0].free,g.phase],[0,0,'roll'])
})
test('Tiền thuê: đủ nhóm gấp đôi, nhà, ga, tiện ích, thế chấp',()=>{
  const g = create(2), map = mapFor(2)
  g.land = {1:{id:0,level:0}}
  assert.equal(fee(g,map,1),2)
  g.land[3] = {id:0,level:0}
  assert.equal(fee(g,map,1),4)
  assert.ok(play(g,0,'build',1))
  assert.equal(play(g,0,'build',1),false) // phải xây đều
  assert.equal(fee(g,map,1),10)
  assert.equal(play(g,0,'loan',3),false) // trong nhóm còn nhà
  assert.ok(play(g,0,'sell',1))
  assert.ok(play(g,0,'loan',3))
  assert.equal(fee(g,map,3),0)
  assert.equal(play(g,0,'build',1),false)
  assert.ok(play(g,0,'redeem',3))
  assert.equal(g.players[0].cash,2500-50+25+30-33)
  for (const i of [5,15,25]) g.land[i] = {id:1,level:0}
  assert.equal(fee(g,map,5),100)
  g.dice = [3,4]
  g.land[12] = {id:1,level:0}
  assert.equal(fee(g,map,12),28)
  g.land[28] = {id:1,level:0}
  assert.equal(fee(g,map,12),70)
})
test('Quản lý đất được khi chưa đến lượt nhưng không đụng đất người khác',()=>{
  const g = create(3)
  g.land = {1:{id:2,level:0},3:{id:2,level:0}}
  const stage = g.stage
  assert.ok(play(g,2,'build',1))
  assert.equal(g.stage,stage)
  assert.equal(play(g,1,'sell',1),false)
})
test('Đấu giá mở: trả thêm, bỏ cuộc, người cuối cùng thắng',()=>{
  const g = create(3), map = mapFor(3)
  g.players[0].pos = 1; g.phase = 'deal'
  play(g,0,'pass')
  assert.equal(play(g,1,'bid',5),false)
  assert.ok(play(g,1,'bid',20))
  assert.equal(play(g,1,'bid',40),false)
  assert.equal(play(g,2,'bid',20),false)
  assert.ok(play(g,2,'bid',50))
  assert.ok(play(g,0,'fold'))
  assert.ok(play(g,1,'fold'))
  assert.deepEqual([g.land[1].id,g.players[2].cash,g.phase,current(g)],[2,2450,'roll',1])
  g.players[1].pos = 3; g.phase = 'deal'
  play(g,1,'pass')
  for (const i of [0,1,2]) play(g,i,'fold')
  assert.equal(g.land[3],undefined)
  assert.equal(map[3].price,60)
})
test('Nợ tiền thuê: xoay tiền thì chủ đất nhận đủ, phá sản thì nhận tài sản',()=>{
  const setup = () => {
    const g = create(3)
    g.land = {39:{id:1,level:5},37:{id:1,level:5},5:{id:0,level:0},15:{id:0,level:0},1:{id:0,level:1},3:{id:0,level:1}}
    g.players[0].cash = 1900; g.players[0].pos = 36
    play(g,0,'roll',null,dice(1,2))
    return g
  }
  const g = setup()
  assert.deepEqual([g.phase,g.players[0].cash,g.players[1].cash],['debt',-100,4400])
  assert.ok(cover(g,0))
  assert.equal(g.players[1].cash,4500)
  assert.equal(g.phase,'roll')
  const h = setup()
  assert.ok(play(h,0,'quit'))
  assert.equal(h.players[0].out,true)
  assert.deepEqual([5,15,1,3].map(i=>h.land[i].id),[1,1,1,1])
  assert.equal(h.land[1].level,0)
  assert.equal(h.players[1].cash,4450) // còn thiếu 100, bán hai nhà được 50
  assert.equal(current(h),1)
})
test('Phá sản vì nợ ngân hàng thì đấu giá từng lô rồi mới qua lượt',()=>{
  const g = create(3)
  g.land = {1:{id:0,level:0,loan:true},5:{id:0,level:0}}
  g.players[0].cash = 10; g.players[0].pos = 1
  play(g,0,'roll',null,dice(1,2))
  assert.equal(g.phase,'debt')
  const stage = g.stage
  assert.ok(play(g,0,'quit'))
  assert.deepEqual([g.phase,g.sale.lot,g.queue],['auction',1,[5]])
  assert.ok(g.stage>stage)
  play(g,1,'bid',10); play(g,2,'fold')
  assert.deepEqual([g.phase,g.sale.lot,g.land[1]],['auction',5,{id:1,level:0}])
  play(g,1,'fold'); play(g,2,'fold')
  assert.deepEqual([g.phase,current(g),g.land[5],g.queue],['roll',1,undefined,undefined])
  // Bỏ cuộc khi không nợ thì đất chỉ thành ô trống.
  drop(g,1)
  assert.equal(g.phase,'end')
})
test('Ngân hàng hết nhà thì không xây được, bán khách sạn thiếu nhà phải hạ đều cả nhóm',()=>{
  const g = create(2), map = mapFor(2)
  assert.deepEqual(stock(g,map),{houses:32,hotels:12})
  assert.deepEqual([5,8,10].map(n=>stock(create(n),mapFor(n))),[{houses:47,hotels:17},{houses:55,hotels:21},{houses:64,hotels:24}])
  g.land = {1:{id:0,level:5},3:{id:0,level:5}}
  for (const i of [6,8,9,11,13,14,16]) g.land[i] = {id:1,level:4}
  g.land[18] = {id:1,level:3}
  assert.equal(stock(g,map).houses,1)
  assert.deepEqual(sale(g,map,1),{level:0,cash:225,levels:{3:1,1:0}})
  // Nhóm [5,4] thiếu nhà (còn 1 nhà): hạ đều xuống [2,3], không lệch quá 1 cấp.
  g.land[3].level = 4
  g.land[18].level = 0
  g.land[6].level = 3
  assert.equal(stock(g,map).houses,1)
  assert.deepEqual(sale(g,map,1),{level:2,cash:100,levels:{3:3,1:2}})
  // Hết sạch nhà trong ngân hàng: bán [5,5] hạ đều xuống [0,0].
  g.land[3].level = 5
  g.land[6].level = 4
  g.land[18].level = 4
  g.land[19] = {id:1,level:4}
  g.players[1].cash = 5000
  assert.equal(stock(g,map).houses,0)
  assert.equal(options(g,map,19,1).includes('build'),true) // lên khách sạn, trả lại 4 nhà
  g.land[37] = {id:1,level:0}; g.land[39] = {id:1,level:0}
  assert.equal(play(g,1,'build',37),false)
  assert.ok(play(g,0,'sell',1))
  assert.deepEqual([g.land[1].level,g.land[3].level,g.players[0].cash],[0,0,2750])
})
test('Chủ nợ nhận đất thế chấp thì trả phí 10%',()=>{
  const g = create(3)
  g.land = {39:{id:1,level:5},5:{id:0,level:0,loan:true}}
  g.players[0].cash = 0; g.players[0].pos = 36
  play(g,0,'roll',null,dice(1,2))
  play(g,0,'quit')
  assert.deepEqual([g.land[5],g.players[1].cash],[{id:1,level:0,loan:true},2490])
})
test('Thẻ di chuyển, thẻ ra tù và rút hết mới xáo lại',()=>{
  const g = create(2), map = mapFor(2)
  const force = (type,kind) => { g.decks[type] = [cards[type].findIndex(c=>c[1]===kind)] }
  const go = (pos,type,kind) => { force(type,kind); g.turn = 0; g.phase = 'roll'; g.doubles = 0; g.players[0].pos = pos-3; play(g,0,'roll',null,dice(1,2)) }
  go(7,'Cơ hội','back')
  assert.deepEqual([g.players[0].pos,g.players[0].cash],[4,2300])
  go(22,'Cơ hội','free')
  assert.equal(g.players[0].free,1)
  g.land[25] = {id:1,level:0}
  go(22,'Cơ hội','station')
  assert.deepEqual([g.players[0].pos,g.players[0].cash],[25,2250])
  go(36,'Cơ hội','to')
  assert.deepEqual([g.players[0].pos,g.players[0].cash],[0,3050])
  go(33,'Khí vận','jail')
  assert.deepEqual([g.players[0].pos,g.players[0].jail,g.players[0].cash],[10,1,3050])
  assert.equal(map[25].type,'Ga')
})
test('Thẻ theo xúc xắc, tiền mặt và danh mục tài sản',()=>{
  function drawCard(kind,a=1,b=2,cash=500,type='Cơ hội') {
    const g = create(3), p = g.players[0]
    const index = cards[type].findIndex(c=>c[1]===kind)
    assert.ok(index>=0)
    g.decks[type] = [index]
    p.pos = (type==='Cơ hội' ? 22 : 17)-a-b
    p.cash = cash
    g.land = {1:{id:0,level:5},3:{id:0,level:4},5:{id:0,level:0},
      6:{id:0,level:0,loan:true},15:{id:1,level:0,loan:true}}
    play(g,0,'roll',null,dice(a,b))
    return p
  }
  for (const [kind,amount] of Object.entries({pip:45,high:-40,even:-30,pair:20,sets:70,colors:40,hotels:80,asset:45}))
    assert.equal(drawCard(kind).cash,500+amount,kind)
  assert.equal(drawCard('high',3,5).cash,620)
  assert.equal(drawCard('even',1,3).cash,600)
  assert.equal(drawCard('pair',4,4).cash,720)
  assert.equal(drawCard('next').pos,23)
  assert.equal(drawCard('loans',1,2,500,'Khí vận').cash,540)
  assert.equal(drawCard('taxpct',1,2,4000).cash,3820)
  assert.equal(drawCard('relief',1,2,499,'Khí vận').cash,679)
  assert.equal(drawCard('relief',1,2,500,'Khí vận').cash,530)
})
test('Mỗi bộ 60 thẻ, thẻ đến tiện ích, ga đầu và lô sau Thăm tù chạy đúng mọi cỡ bàn',()=>{
  assert.deepEqual(Object.values(cards).map(d=>d.length),[60,60])
  for (const n of [2,5,6,7,8,9,10]) {
    const map = mapFor(n), size = map.length, start = map.findLastIndex(t=>t.type==='Cơ hội')
    const go = (kind,land={}) => {
      const g = create(n)
      g.land = land; g.decks['Cơ hội'] = [cards['Cơ hội'].findIndex(c=>c[1]===kind)]
      g.players[0].pos = start-3
      play(g,0,'roll',null,dice(1,2))
      return [g.players[0].pos,g.players[0].cash-startCashFor(size)-CARD_LAP,g.phase]
    }
    assert.equal(map[size/4+1].type,'Đất')
    assert.deepEqual(go('side'),[size/4+1,0,'deal'])
    assert.deepEqual(go('first'),[map.findIndex(t=>t.type==='Ga'),0,'deal'])
    const i = [...map.keys()].map(k=>(start+k)%size).find(j=>map[j].type==='Tiện ích')
    const lap = i<start ? 0 : -CARD_LAP
    assert.deepEqual(go('utility'),[i,lap,'deal'])
    assert.deepEqual(go('utility',{[i]:{id:1,level:0}}),[i,lap-30,'roll'])
    assert.deepEqual(go('utility',{[i]:{id:1,level:0,loan:true}}),[i,lap,'roll'])
  }
})
test('Các loại thẻ mở rộng hoạt động đúng: vacant, cheap, park, ahead, bonus, perlot, taxpct, upgrade, redeem1, peer, leader',()=>{
  const run = (type,match,setup=()=>{}) => {
    const g = create(3), map = mapFor(3)
    const idx = cards[type].findIndex(match)
    assert.ok(idx>=0,'Tìm thấy thẻ')
    g.decks[type] = [idx]
    const pos = type==='Cơ hội' ? 7 : 2
    g.players[0].pos = (pos-3+map.length)%map.length
    setup(g,map)
    play(g,0,'roll',null,dice(1,2))
    return g
  }
  // vacant: từ ô 7 tới ô trống gần nhất là 8 (Mộc Châu)
  let g = run('Cơ hội',c=>c[1]==='vacant')
  assert.deepEqual([g.players[0].pos,g.phase],[8,'deal'])
  // cheap: lô trống rẻ nhất là 1 (Sa Pa, giá 60), đi qua Xuất phát được thưởng
  g = run('Cơ hội',c=>c[1]==='cheap')
  assert.deepEqual([g.players[0].pos,g.players[0].cash,g.phase],[1,3300,'deal'])
  // park: tới Bãi đỗ xe (ô 20)
  g = run('Cơ hội',c=>c[1]==='park')
  assert.deepEqual([g.players[0].pos,g.phase],[20,'roll'])
  // ahead 2: từ ô 7 tiến tới ô 9 (Hà Nội)
  g = run('Cơ hội',c=>c[1]==='ahead' && c[2]===2)
  assert.deepEqual([g.players[0].pos,g.phase],[9,'deal'])
  // bonus: vẫn là lượt người 0 sau khi rút thẻ
  g = run('Cơ hội',c=>c[1]==='bonus')
  assert.deepEqual([current(g),g.phase],[0,'roll'])
  // perlot +25 với 2 lô đất -> +50
  g = run('Cơ hội',c=>c[1]==='perlot' && c[2]>0,g=>{ g.land = {1:{id:0,level:0},3:{id:0,level:0}} })
  assert.equal(g.players[0].cash,2550)
  // taxpct +10%: 1800 cộng thưởng qua Xuất phát 800 rồi nhận lãi 260
  g = run('Khí vận',c=>c[1]==='taxpct' && c[2]===10,g=>{ g.players[0].cash = 1800 })
  assert.equal(g.players[0].cash,2860)
  // upgrade: nâng miễn phí 1 cấp nhà ở lô đang có
  g = run('Cơ hội',c=>c[1]==='upgrade',g=>{ g.land = {1:{id:0,level:0}} })
  assert.equal(g.land[1].level,1)
  // upgrade khi chưa có đất -> thưởng +100
  g = run('Cơ hội',c=>c[1]==='upgrade')
  assert.equal(g.players[0].cash,2600)
  // redeem1: chuộc miễn phí lô đang thế chấp đắt nhất
  g = run('Khí vận',c=>c[1]==='redeem1',g=>{ g.land = {1:{id:0,level:0,loan:true},39:{id:0,level:0,loan:true}} })
  assert.deepEqual([!!g.land[1].loan,!!g.land[39].loan],[true,false])
  // peer +60: thu từ người nhiều xu nhất
  g = run('Cơ hội',c=>c[1]==='peer' && c[2]===60,g=>{ g.players[1].cash = 3000; g.players[2].cash = 1000 })
  assert.deepEqual([g.players[0].cash,g.players[1].cash],[2560,2940])
  // peer -40: tặng người ít xu nhất
  g = run('Khí vận',c=>c[1]==='peer' && c[2]===-40,g=>{ g.players[1].cash = 3000; g.players[2].cash = 500 })
  assert.deepEqual([g.players[0].cash,g.players[2].cash],[3260,540])
  // leader: tiến tới vị trí người nhiều xu nhất (ô 14)
  g = run('Cơ hội',c=>c[1]==='leader',g=>{ g.players[1].cash = 4000; g.players[1].pos = 14 })
  assert.deepEqual([g.players[0].pos,g.phase],[14,'deal'])
})
test('Bỏ cuộc giữa phiên đấu giá vẫn chạy tiếp, bàn có số lượt kết thúc đúng',()=>{
  const g = create(3)
  g.players[0].pos = 1; g.phase = 'deal'
  play(g,0,'pass'); play(g,1,'bid',10)
  drop(g,1)
  assert.deepEqual([g.phase,g.sale.by,g.sale.price],['auction',null,0])
  drop(g,0)
  assert.equal(g.phase,'end')
  const h = create(4,16)
  for (let i=0;i<9000 && h.phase!=='end';i++) timeout(h)
  assert.equal(h.phase,'end')
})
// Bộ số ngẫu nhiên cố định để kiểm thử lặp lại được.
function random(seed) { return () => { seed = seed*16807%2147483647; return seed/2147483647 } }
for (const n of [2,4,6,8,10]) test('Máy tự chơi '+n+' ghế, không kẹt, không âm tiền ngoài lúc nợ',()=>{
  for (let seed=1;seed<=8;seed++) {
    const g = create(n,seed%2?30:0), rand = random(seed*97)
    let steps = 0
    for (;g.phase!=='end' && steps<60000 && g.turn<n*150;steps++) {
      if (g.phase==='auction') {
        const id = nextBidder(g,()=>true)
        assert.ok(play(g,id,...think(g,id)))
      } else act(g,current(g),rand)
      for (const i of alive(g)) {
        assert.ok(Number.isInteger(g.players[i].cash))
        assert.ok(g.players[i].cash>=0 || g.phase==='debt' && i===current(g))
        assert.ok(total(g,i)>=0 || g.phase==='debt')
      }
    }
    assert.ok(g.phase==='end' || g.turn>=n*150)
  }
})
test('Máy đổi đất hợp lý và chủ động hỏi mua lô còn thiếu',()=>{
  const g = create(2)
  g.land = {1:{id:1,level:0},3:{id:0,level:0}}
  assert.equal(agrees(g,{from:0,to:1,give:[],take:[1],cash:70}),false)
  assert.equal(agrees(g,{from:0,to:1,give:[],take:[1],cash:140}),true)
  g.players[0].free = 1
  assert.equal(agrees(g,{from:0,to:1,give:[],take:[],cash:-30,card:1}),true)
  assert.equal(agrees(g,{from:0,to:1,give:[],take:[],cash:-90,card:1}),false)
  const t = pitch(g,1)
  assert.deepEqual([t.to,t.take,t.cash>60],[0,[3],true])
  assert.deepEqual(options(g,mapFor(2),3,0),['loan','dump'])
})

test('Bàn 10 người chia đều tối đa 200 xu, không mất tiền lẻ',()=>{
  const g = create(10), map = mapFor(10)
  const pos = map.findIndex((t,i)=>i>=3 && t.type==='Cơ hội')
  g.players[0].pos = pos-3
  g.decks['Cơ hội'] = [cards['Cơ hội'].findIndex(c=>c[1]==='each' && c[2]===-50)]
  play(g,0,'roll',null,dice(1,2))
  assert.deepEqual(g.players.map(p=>p.cash-3200),[-198,...Array(9).fill(22)])
})
test('Thẻ khao cả bàn (-50) không tạo tiền ảo khi thiếu tiền, xoay được thì trả đủ',()=>{
  const setup = cash => {
    const g = create(3)
    g.players[0].cash = cash
    g.players[0].pos = 4
    g.land = {1:{id:0,level:0},3:{id:0,level:0}}
    g.decks['Cơ hội'] = [cards['Cơ hội'].findIndex(c=>c[1]==='each' && c[2]===-50)]
    play(g,0,'roll',null,dice(1,2))
    return g
  }
  const g = setup(40)
  assert.deepEqual([g.phase,g.players[0].cash,g.players[1].cash,g.players[2].cash],['debt',-60,2500,2500])
  assert.ok(play(g,0,'loan',1))
  assert.ok(play(g,0,'loan',3))
  assert.deepEqual([g.phase,g.players[0].cash,g.players[1].cash,g.players[2].cash],['roll',0,2550,2550])
  // Nếu phá sản vì không xoay đủ: không đẻ thêm tiền ảo, tài sản đem đấu giá.
  const h = setup(40)
  const before = h.players.reduce((s,p)=>s+p.cash,0)+100 // cash trước khi trừ 100
  assert.ok(play(h,0,'quit'))
  assert.equal(h.phase,'auction')
  assert.ok(h.players[1].cash+h.players[2].cash<=before)
  assert.deepEqual([h.players[1].cash,h.players[2].cash],[2520,2520])
})

test('Lượt tù thứ 3 thiếu tiền nộp phạt: vào debt ngân hàng trước khi di chuyển',()=>{
  const setup = (cash=20) => {
    const g = create(3)
    Object.assign(g.players[0],{jail:3,pos:10,cash})
    g.land = {1:{id:0,level:0},13:{id:1,level:0}}
    play(g,0,'roll',null,dice(1,2))
    return g
  }
  const g = setup(20)
  assert.deepEqual([g.phase,g.players[0].pos,g.players[0].cash,g.players[0].jail],['debt',10,-30,0])
  assert.equal(g.players[1].cash,2500)
  // Phá sản nộp phạt thuộc về ngân hàng (đấu giá), không về chủ ô 13.
  assert.ok(play(g,0,'quit'))
  assert.equal(g.phase,'auction')
  assert.equal(g.land[1],undefined)
  // Xoay đủ tiền nộp phạt thì đi tiếp 3 bước tới ô 13 và trả thuê bình thường.
  const h = setup(40)
  assert.ok(play(h,0,'loan',1))
  assert.deepEqual([h.players[0].pos,h.players[1].cash,h.players[0].cash],[13,2510,10])
})

test('Thẻ tiện ích không phạt ngược chủ sở hữu 3–4 tiện ích trên bàn lớn',()=>{
  const g = create(8), map = mapFor(8), start = map.findLastIndex(t=>t.type==='Cơ hội')
  const utils = map.flatMap((t,i)=>t.type==='Tiện ích'?[i]:[])
  assert.equal(utils.length,4)
  for (const u of utils) g.land[u] = {id:1,level:0}
  g.decks['Cơ hội'] = [cards['Cơ hội'].findIndex(c=>c[1]==='utility')]
  g.players[0].pos = start-3
  const before = g.players[0].cash
  play(g,0,'roll',null,dice(1,2))
  const target = [...map.keys()].map(k=>(start+k)%map.length).find(j=>map[j].type==='Tiện ích')
  const lap = target<start ? CARD_LAP : 0
  // 4 tiện ích = 20x xúc xắc (3 * 20 = 60), lớn hơn 10x (30).
  assert.equal(g.players[0].cash,before+lap-60)
})

test('Cả hai thẻ ra tù (Cơ hội và Khí vận) tồn tại đồng thời, tối đa 2 thẻ',()=>{
  const g = create(2)
  g.decks['Cơ hội'] = [cards['Cơ hội'].findIndex(c=>c[1]==='free')]
  g.players[0].pos = 4
  play(g,0,'roll',null,dice(1,2)) // ô 7 Cơ hội -> rút thẻ ra tù
  assert.equal(g.players[0].free,1)
  // Khí vận xáo mới vẫn còn thẻ ra tù của riêng nó.
  g.turn = 0; g.phase = 'roll'; g.doubles = 0; g.players[0].pos = 14
  delete g.decks['Khí vận']
  play(g,0,'roll',null,dice(1,2)) // ô 17 Khí vận -> khởi tạo bộ bài
  const chestFree = cards['Khí vận'].findIndex(c=>c[1]==='free')
  assert.ok(g.decks['Khí vận'].includes(chestFree) || g.players[0].free===2)
  // Nếu giữ đủ 2 thẻ thì xáo lại bộ bài nào cũng không sinh thẻ thứ 3.
  g.players[0].free = 2
  g.decks['Cơ hội'] = []
  g.turn = 0; g.phase = 'roll'; g.doubles = 0; g.players[0].pos = 4
  play(g,0,'roll',null,dice(1,2))
  const chanceFree = cards['Cơ hội'].findIndex(c=>c[1]==='free')
  assert.equal(g.decks['Cơ hội'].includes(chanceFree),false)
})

test('Đi đến và đi qua Xuất phát chỉ nhận 800 xu trên mọi bàn',()=>{
  for (let n=2;n<=10;n++) for (const pos of [0,1]) {
    const g=create(n), size=mapFor(g).length, p=g.players[0], cash=p.cash
    assert.equal(salaryFor(size),800)
    p.pos=size-3+pos
    play(g,0,'roll',null,dice(1,2))
    assert.deepEqual([p.pos,p.cash],[pos,cash+800])
  }
})
test('Ván lưu cũ giữ vị trí đất kể cả khi cỡ bàn mới thay đổi',()=>{
  for(const [n,oldSize,newSize] of [[5,48,52],[6,48,56],[7,64,60],[9,80,72]]){
    const g=create(n)
    assert.equal(mapFor(g).length,newSize)
    delete g.boardSize
    assert.equal(mapFor(g).length,oldSize)
    g.players[0].pos=oldSize-3
    play(g,0,'roll',null,dice(1,2))
    assert.equal(g.players[0].pos,0)
  }
})
test('Vốn đầu tăng theo cỡ bàn, bàn 52 cân 4 cạnh và bàn 80 có nhóm 2 lô',()=>{
  assert.deepEqual([40,52,56,60,64,72,80].map(startCashFor),[2500,2700,2800,2900,3000,3100,3200])
  assert.deepEqual([2,5,8,10].map(n=>create(n).players[0].cash),[2500,2700,3000,3200])
  const map52 = mapFor(5)
  for (let s=0;s<4;s++) {
    const side = map52.slice(s*13+1,(s+1)*13)
    assert.equal(side.filter(t=>t.type==='Đất').length,8)
    assert.equal(side.filter(t=>t.type==='Ga').length,1)
    assert.equal(side.filter(t=>t.type==='Cơ hội').length,1)
    assert.equal(side.filter(t=>t.type==='Khí vận').length,1)
  }
  const map80 = mapFor(10)
  const sizes = []
  for (let g=0;lots(map80,g).length;g++) sizes.push(lots(map80,g).length)
  assert.equal(sizes.filter(k=>k===2).length,4)
  assert.equal(sizes.filter(k=>k===3).length,12)
})

test('Bot định giá chặn nhóm đối thủ, giữ vốn theo cỡ bàn và đề nghị đổi 1-1',()=>{
  const g = create(2), map = mapFor(2)
  g.land = {3:{id:1,level:0}}
  assert.equal(worth(g,map,1,0),map[1].price*1.5)
  // Dự trữ xây nhà tăng theo cỡ bàn: bàn 80 cần house + 500, bàn 40 cần house + 250.
  const g40 = create(2), m40 = mapFor(2)
  g40.land = {1:{id:0,level:0},3:{id:0,level:0}}
  g40.players[0].cash = m40[1].house+300
  assert.equal(think(g40,0)[0],'build')
  const g80 = create(10), m80 = mapFor(10)
  const g0 = lots(m80,0)
  for (const i of g0) g80.land[i] = {id:0,level:0}
  g80.players[0].cash = m80[g0[0]].house+300
  assert.equal(think(g80,0)[0],'roll')
  // Đề nghị đổi 1-1 (+ xu chênh lệch) khi hai bên cùng ghép nhóm.
  const s = create(2)
  s.land = {1:{id:0,level:0},3:{id:1,level:0},6:{id:0,level:0},8:{id:1,level:0},9:{id:1,level:0}}
  s.players[0].cash = 200
  const offer = pitch(s,0)
  assert.deepEqual([offer.from,offer.to,offer.give,offer.take],[0,1,[6],[3]])
})

test('Đấu giá kín: mỗi người trả một lần, cao nhất thắng, bằng nhau thì người trả trước',()=>{
  const g = create(3,0,{sealed:true}), map = mapFor(3)
  play(g,0,'roll',null,dice(1,2)); assert.equal(g.phase,'deal')
  play(g,0,'pass')
  assert.deepEqual(g.sale.bids,[])
  assert.equal(play(g,1,'bid',5),false)
  play(g,1,'bid',90)
  assert.equal(play(g,1,'bid',200),false) // Không được trả lần hai.
  assert.deepEqual([g.sale.price,g.sale.by],[0,null])
  play(g,0,'bid',90); play(g,2,'fold')
  assert.equal(g.land[3].id,1)
  assert.equal(g.players[1].cash,startCashFor(40)-90)
  assert.ok(map[3].price)
})

test('Xúc xắc tốc độ chỉ có ở bàn lớn: cộng 1–3 hoặc tới lô trống',()=>{
  assert.equal(create(4,0,{speed:true}).speed,undefined)
  const g = create(8,0,{speed:true})
  play(g,0,'roll',null,dice(1,2,3))
  assert.deepEqual([g.extra,g.players[0].pos],[3,6])
  const h = create(8,0,{speed:true}), map = mapFor(8)
  play(h,0,'roll',null,dice(1,3,6))
  assert.ok(h.extra>=4 && map[h.players[0].pos].price)
  const full = create(8,0,{speed:true})
  map.forEach((t,i)=>{ if (t.price) full.land[i]={id:0,level:0} })
  play(full,0,'roll',null,dice(1,3,6))
  assert.equal(full.dice[0]+full.dice[1],4)
  assert.equal(full.extra,6)
})

test('Bàn 7–10 người bật tốc độ đổi đích ⏩ từ vòng 46',()=>{
  for(const n of [7,8,9,10]) for(const [round,expected] of [[45,3],[46,8]]){
    const g=create(n,0,{speed:true})
    g.turn=(round-1)*n
    g.land={4:{id:0,level:0},7:{id:1,level:0,loan:true},8:{id:2,level:1}}
    const cash=g.players[0].cash
    play(g,0,'roll',null,dice(1,2,6))
    assert.equal(g.players[0].pos,expected)
    if(expected===8){
      const rent=fee(g,mapFor(g),8)
      assert.deepEqual([g.players[0].cash,g.players[2].cash],[cash-rent,cash+rent])
      assert.match(g.log[0].msg,/Tới tài sản đối thủ/)
    }
  }
})
test('⏩ bàn 7 người từ vòng 61 tìm đất từ 3 nhà hoặc khách sạn, bỏ qua đất mình',()=>{
  for (const [n,round,level,expected] of [[7,60,3,3],[7,61,3,8],[7,61,5,8],[7,61,2,3],[8,61,3,3]]) {
    const g=create(n,0,{speed:true})
    g.turn=(round-1)*n
    g.players[0].cash=50000
    g.land={3:{id:1,level:2},[n===7?7:6]:{id:0,level:4},8:{id:2,level}}
    play(g,0,'roll',null,dice(1,2,6))
    assert.equal(g.players[0].pos,expected)
    assert.equal(g.players[0].cash,50000-fee(g,mapFor(g),expected))
  }
})
test('⏩ bàn 7 người cuối ván vẫn thưởng 800 khi qua Xuất phát',()=>{
  const g=create(7,0,{speed:true})
  g.turn=60*7
  g.players[0].pos=54
  g.land[1]={id:1,level:3}
  const cash=g.players[0].cash
  play(g,0,'roll',null,dice(1,2,4))
  assert.equal(g.players[0].pos,1)
  assert.equal(g.players[0].cash,cash+800-fee(g,mapFor(g),1))
})
test('⏩ cuối ván tính lương một lần, không có đích thì đi theo hai xúc xắc',()=>{
  const g=create(10,0,{speed:true})
  g.turn=450
  g.players[0].pos=74
  g.land={4:{id:1,level:0}}
  play(g,0,'roll',null,dice(1,2,4))
  assert.deepEqual([g.players[0].pos,g.players[0].cash],[4,3200+800-25])
  const h=create(10,0,{speed:true})
  h.turn=450
  play(h,0,'roll',null,dice(1,2,5))
  assert.deepEqual([h.players[0].pos,h.phase],[3,'deal'])
})
test('Ván toàn máy với đấu giá kín và xúc xắc tốc độ chạy đến hết',()=>{
  let seed = 7
  const old = Math.random
  Math.random = () => (seed = seed*16807%2147483647)/2147483647
  try {
    const g = create(10,16,{sealed:true,speed:true})
    let n = 0
    while (g.phase!=='end' && n++<6000) g.phase==='auction' ? robotSale(g,()=>true) : act(g,current(g))
    assert.equal(g.phase,'end')
  } finally { Math.random = old }
})

test('Không bán lại cho máy kiếm lời, không vét sạch tiền của máy',()=>{
  const g = create(2)
  g.land = {39:{id:0,level:0},5:{id:0,level:0},12:{id:0,level:0}}
  const sell = (lot,cash) => agrees(g,{from:0,to:1,give:[lot],take:[],cash:-cash})
  assert.deepEqual([sell(39,400),sell(39,360),sell(5,200),sell(5,180),sell(12,150),sell(12,130)],[false,true,false,true,false,true])
  g.players[1].cash = 500
  assert.equal(sell(39,360),false)
  g.players[1].cash = 510
  assert.equal(sell(39,360),true)
})

test('Xếp hạng cuối ván: so tài sản, người trụ lâu hơn xếp trên, bằng nhau thì đồng hạng',()=>{
  const g = create(5)
  g.players[0].cash = 100
  Object.assign(g.players[1],{out:true,fell:1})
  Object.assign(g.players[4],{out:true,fell:2})
  assert.deepEqual(ranking(g).map(r=>[r.id,r.rank]),[[2,1],[3,1],[0,3],[4,4],[1,5]])
})
test('Điểm hạng chia đều theo hạng, đồng hạng lấy trung bình', () => {
  const points = (cash,opt) => {
    const g = create(cash.length); g.turn = 900
    cash.forEach((c,i) => { g.players[i].cash = c })
    return cash.map((_,i) => rankPoints(g,cash.map((_,j)=>j),i,opt).rp)
  }
  assert.deepEqual(points([2,1]),[25,-10])
  assert.deepEqual(points([1,1]),[8,8])
  assert.deepEqual(points([3,2,1]),[25,8,-10])
  assert.deepEqual(points([10,9,8,7,6,5,4,3,2,1]),[25,21,17,13,9,6,2,-2,-6,-10])
  assert.deepEqual(points([3,1,1]),[25,-1,-1])
  assert.deepEqual(points([2,1],{again:true}),[0,0])
})
test('Nhịp hỏi máy chủ: dồn sau khi bàn đổi, thưa khi đứng yên, tự giãn khi máy chủ chậm', () => {
  assert.equal(pause({phase:'roll',changed:500}),400)
  assert.equal(pause({phase:'roll',changed:9000}),1000)
  assert.equal(pause({phase:'roll',mine:true,changed:500}),1500)
  assert.equal(pause({phase:'auction',changed:500,took:300}),900)
  assert.equal(pause({phase:'roll',changed:500,took:60000}),2500)
  assert.equal(pause({phase:'roll',hidden:true,changed:500}),4000)
  assert.deepEqual([pause({}),pause({phase:'end'})],[1500,3000])
})

test('Trả thuê ghi rõ ai trả, trả cho ai và còn thiếu bao nhiêu',()=>{
  const g=create(2)
  g.land[3]={id:1,level:0}
  const rent=fee(g,mapFor(2),3)
  play(g,0,'roll',undefined,dice(1,2))
  assert.deepEqual(g.rent,{from:0,to:1,sum:rent,lot:3,level:0,roll:1})
  assert.equal(g.log[0].to,1)
  const poor=create(2)
  poor.land[3]={id:1,level:0}
  poor.players[0].cash=1
  play(poor,0,'roll',undefined,dice(1,2))
  assert.equal(poor.rent.owe,rent-1)
})

test('Gợi ý xây nhà nói đúng điều còn thiếu',()=>{
  const g=create(2),map=mapFor(2),ids=[1,3]
  g.land[1]={id:0,level:0}
  assert.deepEqual(buildHint(g,map,1),{kind:'group',lots:[3]})
  g.land[3]={id:0,level:0,loan:true}
  assert.deepEqual(buildHint(g,map,1),{kind:'loan',lots:[3]})
  delete g.land[3].loan
  assert.equal(buildHint(g,map,1).kind,'ready')
  assert.ok(ids.every(i=>options(g,map,i,0).includes('build')))
  g.land[1].level=1
  assert.deepEqual(buildHint(g,map,1),{kind:'even',lots:[3]})
  g.players[0].cash=0
  assert.equal(buildHint(g,map,3).kind,'cash')
  g.land[1].level=g.land[3].level=5
  assert.equal(buildHint(g,map,1).kind,'max')
})

test('Bán đất cho ngân hàng: nhận 70%, trừ tiền chuộc, còn nhà thì không bán được',()=>{
  const g=create(2),map=mapFor(2),cash=g.players[0].cash
  g.land[1]={id:0,level:0};g.land[3]={id:0,level:0,loan:true};g.land[5]={id:1,level:0}
  assert.equal(play(g,0,'dump',5),false)
  assert.equal(play(g,0,'dump',1),true)
  assert.equal(g.players[0].cash,cash+42)
  assert.equal(g.land[1],undefined)
  assert.equal(landPrice(map[3],g.land[3]),42-33)
  assert.equal(play(g,0,'dump',3),true)
  assert.equal(g.players[0].cash,cash+42+9)
  g.land[1]={id:0,level:1};g.land[3]={id:0,level:0}
  assert.equal(play(g,0,'dump',3),false)
})
test('Tự xoay tiền chỉ bán đứt đất khi đủ trả nợ',()=>{
  const owing=debt=>{const g=create(2);g.phase='debt';g.owe={to:1,sum:debt};g.players[0].cash=-debt;g.land[39]={id:0,level:0,loan:true};return g}
  const ok=owing(50)
  assert.equal(cover(ok,0),true)
  assert.equal(ok.land[39],undefined)
  assert.notEqual(ok.phase,'debt')
  const no=owing(500)
  assert.equal(cover(no,0),false)
  assert.ok(no.land[39])
})

test('Vào lại đất của mình thì được nâng một cấp, không cần đủ nhóm',()=>{
  const g=create(2),map=mapFor(2),go=()=>{g.turn=0;g.phase='roll';g.players[0].pos=0;play(g,0,'roll',null,dice(1,2))}
  g.land[3]={id:0,level:0};g.land[1]={id:1,level:1}
  assert.deepEqual(options(g,map,3,0),['loan','dump']) // chưa tới ô thì chưa xây được
  go()
  assert.equal(g.phase,'visit')
  const cash=g.players[0].cash
  assert.equal(play(g,1,'pass'),false)
  assert.equal(play(g,0,'build',3),true)
  assert.deepEqual([g.land[3].level,g.players[0].cash,g.phase,current(g)],[1,cash-map[3].house,'roll',1])
  assert.deepEqual(options(g,map,3,0),['sell'])
  go();assert.equal(play(g,0,'pass'),true)
  assert.deepEqual([g.land[3].level,g.phase,current(g)],[1,'roll',1])
  // Khách sạn, đang thế chấp hoặc thiếu xu thì qua lượt luôn.
  g.land[3].level=5;go();assert.equal(g.phase,'roll')
  g.land[3]={id:0,level:0,loan:true};go();assert.equal(g.phase,'roll')
  g.land[3]={id:0,level:0};g.players[0].cash=10;go();assert.equal(g.phase,'roll')
})
test('Khách sạn lẻ bán được khi ngân hàng thiếu nhà, không đụng lô khác trong nhóm',()=>{
  const g=create(2),map=mapFor(2)
  g.land[3]={id:0,level:5};g.land[1]={id:0,level:1}
  for(const i of [6,8,9,11,13,14,16])g.land[i]={id:1,level:4}
  g.land[18]={id:1,level:2} // 31 nhà trên bàn, ngân hàng còn 1
  assert.equal(play(g,0,'sell',3),true)
  assert.deepEqual([g.land[3].level,g.land[1].level],[1,1])
})
test('Máy tự nâng nhà khi về đất mình, ván máy đánh với nhau không kẹt',()=>{
  for(let k=0;k<20;k++){
    const g=create(4)
    for(let s=0;g.phase!=='end'&&s<1500;s++){
      if(g.phase==='auction')robotSale(g,()=>true)
      else {const {stage}=g;act(g,current(g));assert.notEqual(g.stage,stage,g.phase)}
      const left=stock(g,mapFor(4)),used=Object.values(g.land).reduce((n,l)=>n+(l.level<5?l.level:0),0)
      assert.equal(left.houses+used,32)
      assert.ok(g.phase==='debt'||g.players.every(p=>p.cash>=0))
    }
  }
})
test('Xúc xắc tốc độ tăng thuê thêm ở cuối ván, đầu ván giữ như cũ',async()=>{
  const { landMultiplier, rentRule } = await import('./city.mjs')
  const at = (n,speed,round) => { const g = create(n,0,{speed}); g.turn = (round-1)*n; return landMultiplier(g) }
  assert.deepEqual([14,15,17,29,33,37,41,90].map(r=>at(9,true,r)),[.5,1,2,5,6,7,8,8])
  assert.deepEqual([14,17,32,36,40,44].map(r=>at(8,true,r)),[.5,2,5,6,7,8])
  assert.deepEqual([at(9,false,90),at(8,false,90),at(4,true,90)],[18,18,18])
  for (const speed of [false,true]) assert.deepEqual([at(7,speed,31),at(7,speed,44),at(10,speed,31),at(10,speed,32),at(10,speed,44)],[4,9,5,6,10])
  assert.match(rentRule(9,true,0),/vòng 41 \(×8\)/)
  assert.doesNotMatch(rentRule(10,true,30),/vòng 32/)
  assert.match(rentRule(7,true,0),/vòng 61/)
  assert.match(rentRule(7,true,0),/vòng 81.*×18/)
  assert.doesNotMatch(rentRule(7,true,80),/vòng 81/)
  assert.deepEqual([at(7,true,80),at(7,true,81),at(7,true,150),at(7,false,80),at(7,false,81),at(7,false,150),at(8,true,81)],[9,18,18,9,18,18,8])
  assert.match(rentRule(7,false,0),/vòng 81.*×18/)
  assert.doesNotMatch(rentRule(7,false,80),/vòng 81/)
  assert.doesNotMatch(rentRule(7,true,60),/vòng 61/)
  assert.doesNotMatch(rentRule(8,true,0),/vòng 61/)
  for(const n of [7,8,9,10]){
    assert.match(rentRule(n,true,0),/vòng 46, ⏩/)
    assert.doesNotMatch(rentRule(n,true,30),/⏩/)
    assert.doesNotMatch(rentRule(n,false,0),/⏩/)
  }
})
test('Không bật tốc độ: chỉ tăng thuê đất cuối ván theo số ghế ban đầu',async()=>{
  const { rentRule } = await import('./city.mjs')
  for(const [n,values] of [[2,[3,3,3,3]],[3,[4,10,10,18]],[4,[4,10,10,18]],[5,[4,10,10,18]],[6,[4,10,10,18]],[7,[9,9,9,18]],[8,[5,10,10,18]],[9,[5,10,10,18]],[10,[10,10,10,18]]]){
    const g=create(n),map=mapFor(g)
    g.land[1]={id:0,level:1}
    g.players[n-1].out=true
    for(const [i,turn] of [60*n-1,60*n,80*n-1,80*n].entries()){
      g.turn=turn
      assert.equal(fee(g,map,1),map[1].rents[1]*values[i])
    }
    g.limit=30
    assert.equal(fee(g,map,1),map[1].rents[1]*(n<=6?3:n<=8?4:5))
  }
  for(let n=3;n<=6;n++){
    assert.match(rentRule(n,false,0),/vòng 61.*×10.*vòng 81.*×18/)
    assert.doesNotMatch(rentRule(n,false,30),/vòng 61|vòng 81/)
    assert.equal(rentRule(n,true,0),rentRule(n,false,0))
  }
  assert.doesNotMatch(rentRule(2,false,0),/vòng 61|vòng 81/)
})
test('Luật cổ điển: đủ nhóm mới xây, thuê không tăng, không bán đất cho ngân hàng',()=>{
  const g=create(2,0,{strict:true}), map=mapFor(g), p=g.players[0]
  g.land={1:{id:0,level:0}}
  p.pos=1
  g.turn=60
  assert.equal(fee(g,map,1),map[1].rents[0])
  g.phase='deal'
  assert.deepEqual(options(g,map,1,0),['loan'])
  g.phase='visit'
  assert.deepEqual(options(g,map,1,0),['loan'])
  g.phase='roll'
  for(const i of lots(map,map[1].group))g.land[i]={id:0,level:0}
  assert.ok(options(g,map,1,0).includes('build'))
  assert.equal(create(2).strict,undefined)
})
test('Luật cổ điển: máy chơi trọn ván 30 vòng',()=>{
  for(let n=2;n<=10;n+=4){
    let seed=n
    const rand=()=>(seed=seed*16807%2147483647)/2147483647
    const g=create(n,30,{strict:true})
    for(let step=0;g.phase!=='end';step++){
      assert.ok(step<60000)
      if(g.phase==='auction')robotSale(g,()=>true)
      else act(g,current(g),rand)
    }
  }
})

test('Bốn bản đồ đủ 48 nơi và 8 ga, cỡ bàn nào cũng không trùng tên',()=>{
  for(const [id,t] of Object.entries(themes)){
    assert.equal(new Set(t.places).size,48,id)
    assert.equal(new Set(t.stations).size,8,id)
    for(let n=2;n<=10;n++){
      const map=mapFor(create(n,0,{theme:id})), names=map.filter(c=>c.price).map(c=>c.name)
      assert.equal(new Set(names).size,names.length,id+n)
      assert.deepEqual(map.map(c=>c.price),mapFor(create(n)).map(c=>c.price),id+n)
    }
  }
  assert.equal(create(2,0,{theme:'toString'}).theme,undefined)
  assert.equal(create(2,0,{theme:'viet'}).theme,undefined)
})
const owned=(rule={},lot={},cash=2000)=>{
  const g=create(2,0,{takeover:true,...rule}), map=mapFor(g)
  g.land={3:{id:1,level:1,...lot}};g.dice=[1,2];g.players[0].cash=cash
  play(g,0,'roll',null,dice(1,2))
  return {g,map,cost:takeCost(map[3],{level:1,...lot})}
}
test('Mua lại đất: trả thuê xong được mua gấp đôi giá trị, tiền về chủ cũ',()=>{
  const {g,map,cost}=owned()
  assert.equal(g.phase,'seize')
  assert.equal(cost,2*(map[3].price+map[3].house))
  const [me,foe]=g.players.map(p=>p.cash)
  play(g,0,'take')
  assert.deepEqual({id:g.land[3].id,level:g.land[3].level},{id:0,level:1})
  assert.deepEqual(g.players.map(p=>p.cash),[me-cost,foe+cost])
  assert.notEqual(g.phase,'seize')
})
test('Bỏ qua thì đất giữ nguyên; tắt luật, luật cổ điển, khách sạn, thế chấp hay thiếu xu thì không được hỏi',()=>{
  const {g}=owned()
  play(g,0,'pass')
  assert.equal(g.land[3].id,1)
  assert.notEqual(g.phase,'seize')
  for(const [rule,lot,cash] of [[{takeover:false}],[{strict:true}],[{},{level:5}],[{},{loan:true}],[{},{},60]])assert.notEqual(owned(rule,lot,cash).g.phase,'seize')
})
test('Máy chỉ mua lại khi được trọn nhóm hoặc phá nhóm, và còn đủ tiền dự phòng',()=>{
  const {g,map}=owned()
  assert.deepEqual(think(g,0),['pass'])
  for(const i of lots(map,map[3].group))if(i!==3)g.land[i]={id:0,level:0}
  assert.deepEqual(think(g,0),['take'])
  g.players[0].cash=300
  assert.deepEqual(think(g,0),['pass'])
})
