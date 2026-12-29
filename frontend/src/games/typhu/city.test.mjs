import {rankPoints} from './rank.mjs'
import {pause} from './pace.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { create, current, mapFor, play, drop, fee, options, total, alive, salaryFor, startCashFor, stock, sale } from './city.mjs'
import { cards } from './map.mjs'
import { ranking } from './city.mjs'
import { act, timeout, think, worth, cover, nextBidder, robotSale, agrees, pitch } from './bot.mjs'

const dice = (...list) => { const r = list.map(d=>(d-1)/6+.01); return () => r.shift() ?? 0 }
const lots = (map,group) => map.flatMap((t,i)=>t.group===group?[i]:[])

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
for (const [n,size,plots,ga,ti,card,tax] of [[2,40,22,4,2,3,2],[5,48,28,4,2,4,2],[8,64,38,6,4,4,4],[10,80,44,8,4,8,4]])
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
  assert.deepEqual([g.players[0].jail,g.players[0].cash,current(g)],[1,1500,1])
  g.turn = 2
  play(g,0,'roll',null,dice(1,2))
  assert.equal(g.players[0].jail,2)
  g.turn = 4
  play(g,0,'roll',null,dice(5,5))
  assert.deepEqual([g.players[0].jail,g.players[0].pos,current(g)],[0,20,1])
  g.turn = 6
  Object.assign(g.players[0],{jail:3,pos:10})
  play(g,0,'roll',null,dice(4,6))
  assert.deepEqual([g.players[0].jail,g.players[0].cash,g.players[0].pos],[0,1450,20])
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
  assert.equal(g.players[0].cash,1500-50+25+30-33)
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
  assert.deepEqual([g.land[1].id,g.players[2].cash,g.phase,current(g)],[2,1450,'roll',1])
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
  assert.deepEqual([g.phase,g.players[0].cash,g.players[1].cash],['debt',-100,3400])
  assert.ok(cover(g,0))
  assert.equal(g.players[1].cash,3500)
  assert.equal(g.phase,'roll')
  const h = setup()
  assert.ok(play(h,0,'quit'))
  assert.equal(h.players[0].out,true)
  assert.deepEqual([5,15,1,3].map(i=>h.land[i].id),[1,1,1,1])
  assert.equal(h.land[1].level,0)
  assert.equal(h.players[1].cash,3450) // còn thiếu 100, bán hai nhà được 50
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
  assert.deepEqual([5,8,10].map(n=>stock(create(n),mapFor(n))),[{houses:41,hotels:15},{houses:55,hotels:21},{houses:64,hotels:24}])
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
  assert.deepEqual([g.land[1].level,g.land[3].level,g.players[0].cash],[0,0,1750])
})
test('Chủ nợ nhận đất thế chấp thì trả phí 10%',()=>{
  const g = create(3)
  g.land = {39:{id:1,level:5},5:{id:0,level:0,loan:true}}
  g.players[0].cash = 0; g.players[0].pos = 36
  play(g,0,'roll',null,dice(1,2))
  play(g,0,'quit')
  assert.deepEqual([g.land[5],g.players[1].cash],[{id:1,level:0,loan:true},1490])
})
test('Thẻ di chuyển, thẻ ra tù và rút hết mới xáo lại',()=>{
  const g = create(2), map = mapFor(2)
  const force = (type,kind) => { g.decks[type] = [cards[type].findIndex(c=>c[1]===kind)] }
  const go = (pos,type,kind) => { force(type,kind); g.turn = 0; g.phase = 'roll'; g.doubles = 0; g.players[0].pos = pos-3; play(g,0,'roll',null,dice(1,2)) }
  go(7,'Cơ hội','back')
  assert.deepEqual([g.players[0].pos,g.players[0].cash],[4,1300])
  go(22,'Cơ hội','free')
  assert.equal(g.players[0].free,1)
  g.land[25] = {id:1,level:0}
  go(22,'Cơ hội','station')
  assert.deepEqual([g.players[0].pos,g.players[0].cash],[25,1250])
  go(36,'Cơ hội','to')
  assert.deepEqual([g.players[0].pos,g.players[0].cash],[0,1450])
  go(33,'Khí vận','jail')
  assert.deepEqual([g.players[0].pos,g.players[0].jail,g.players[0].cash],[10,1,1450])
  assert.equal(map[25].type,'Ga')
})
test('Mỗi bộ 16 thẻ, thẻ đến tiện ích, ga đầu và lô sau Thăm tù chạy đúng mọi cỡ bàn',()=>{
  assert.deepEqual(Object.values(cards).map(d=>d.length),[16,16])
  for (const n of [2,5,8,10]) {
    const map = mapFor(n), size = map.length, start = map.findLastIndex(t=>t.type==='Cơ hội')
    const go = (kind,land={}) => {
      const g = create(n)
      g.land = land; g.decks['Cơ hội'] = [cards['Cơ hội'].findIndex(c=>c[1]===kind)]
      g.players[0].pos = start-3
      play(g,0,'roll',null,dice(1,2))
      return [g.players[0].pos,g.players[0].cash-startCashFor(size)-salaryFor(size),g.phase]
    }
    assert.equal(map[size/4+1].type,'Đất')
    assert.deepEqual(go('side'),[size/4+1,0,'deal'])
    assert.deepEqual(go('first'),[map.findIndex(t=>t.type==='Ga'),0,'deal'])
    const i = [...map.keys()].map(k=>(start+k)%size).find(j=>map[j].type==='Tiện ích')
    const lap = i<start ? 0 : -salaryFor(size)
    assert.deepEqual(go('utility'),[i,lap,'deal'])
    assert.deepEqual(go('utility',{[i]:{id:1,level:0}}),[i,lap-30,'roll'])
    assert.deepEqual(go('utility',{[i]:{id:1,level:0,loan:true}}),[i,lap,'roll'])
  }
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
  assert.equal(salaryFor(80),400)
  assert.deepEqual(options(g,mapFor(2),3,0),['loan'])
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
  assert.deepEqual([g.phase,g.players[0].cash,g.players[1].cash,g.players[2].cash],['debt',-60,1500,1500])
  assert.ok(play(g,0,'loan',1))
  assert.ok(play(g,0,'loan',3))
  assert.deepEqual([g.phase,g.players[0].cash,g.players[1].cash,g.players[2].cash],['roll',0,1550,1550])
  // Nếu phá sản vì không xoay đủ: không đẻ thêm tiền ảo, tài sản đem đấu giá.
  const h = setup(40)
  const before = h.players.reduce((s,p)=>s+p.cash,0)+100 // cash trước khi trừ 100
  assert.ok(play(h,0,'quit'))
  assert.equal(h.phase,'auction')
  assert.ok(h.players[1].cash+h.players[2].cash<=before)
  assert.deepEqual([h.players[1].cash,h.players[2].cash],[1520,1520])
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
  assert.equal(g.players[1].cash,1500)
  // Phá sản nộp phạt thuộc về ngân hàng (đấu giá), không về chủ ô 13.
  assert.ok(play(g,0,'quit'))
  assert.equal(g.phase,'auction')
  assert.equal(g.land[1],undefined)
  // Xoay đủ tiền nộp phạt thì đi tiếp 3 bước tới ô 13 và trả thuê bình thường.
  const h = setup(40)
  assert.ok(play(h,0,'loan',1))
  assert.deepEqual([h.players[0].pos,h.players[1].cash,h.players[0].cash],[13,1510,10])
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
  const lap = target<start ? salaryFor(map.length) : 0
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

test('Vốn đầu tăng theo cỡ bàn, bàn 48 cân 4 cạnh và bàn 80 có nhóm 2 lô',()=>{
  assert.deepEqual([40,48,64,80].map(startCashFor),[1500,1700,2000,2200])
  assert.deepEqual([2,5,8,10].map(n=>create(n).players[0].cash),[1500,1700,2000,2200])
  const map48 = mapFor(5)
  for (let s=0;s<4;s++) {
    const side = map48.slice(s*12+1,(s+1)*12)
    assert.equal(side.filter(t=>t.type==='Đất').length,7)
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
