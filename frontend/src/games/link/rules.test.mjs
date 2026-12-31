import test from 'node:test'
import assert from 'node:assert/strict'
import {choose,findPair,findPath,fresh,icons,levels,pause,rearrange,slide,stages,takeHint,takeShuffle,tick} from './rules.mjs'

// Dấu chấm là ô trống.
const board = (...rows)=>({cols:rows[0].length,rows:rows.length,cells:[...rows.join('')].map(c=>c==='.'?null:c)})
const turns = path=>path.length-2

test('Đường nối thẳng, rẽ một lần và hai lần',()=>{
  assert.equal(turns(findPath(board('A..A'),0,3)),0)
  assert.equal(turns(findPath(board('A.','BA'),0,3)),1)
  assert.equal(turns(findPath(board('ABA'),0,2)),2)
  assert.deepEqual(findPath(board('ABA'),0,2),[[1,1],[1,0],[3,0],[3,1]])
})

test('Không nối chéo, xuyên hình hoặc rẽ quá hai lần',()=>{
  assert.equal(findPath(board('AB','BA'),0,3),null)
  assert.equal(findPath(board('BBBBB','BABAB','BBBBB'),6,8),null)
  assert.equal(findPath(board('A'),0,0),null)
})

// Đối chiếu với cách vét cạn: thử mọi đường ba đoạn.
test('Khớp với cách vét cạn trên bàn ngẫu nhiên',()=>{
  for(let n=0;n<300;n++){
    const b = {cols:5,rows:4,cells:Array.from({length:20},()=>Math.random()<.55?null:'A')}
    const filled = b.cells.flatMap((v,i)=>v?[i]:[])
    if(filled.length<2) continue
    const [a,c] = filled.sort(()=>Math.random()-.5)
    const at = i=>[i%5+1,Math.floor(i/5)+1]
    const [p,q] = [at(a),at(c)]
    const clear = (s,t)=>{
      if(s[0]!==t[0] && s[1]!==t[1]) return false
      const d = [Math.sign(t[0]-s[0]),Math.sign(t[1]-s[1])]
      for(let [x,y]=s;;x+=d[0],y+=d[1]){
        const end = (x===p[0]&&y===p[1]) || (x===q[0]&&y===q[1])
        const inside = x>0 && y>0 && x<6 && y<5
        if(!end && inside && b.cells[(y-1)*5+x-1]) return false
        if(x===t[0] && y===t[1]) return true
      }
    }
    let expected = false
    for(let x=0;x<7;x++) expected ||= clear(p,[x,p[1]]) && clear([x,p[1]],[x,q[1]]) && clear([x,q[1]],q)
    for(let y=0;y<6;y++) expected ||= clear(p,[p[0],y]) && clear([p[0],y],[q[0],y]) && clear([q[0],y],q)
    assert.equal(Boolean(findPath(b,a,c)),expected,JSON.stringify([b.cells,a,c]))
  }
})

test('Bàn mới đủ hình, mỗi loại bốn hình và có nước đi',()=>{
  assert.equal(new Set(icons.map(i=>i[0])).size,icons.length)
  for(const level of levels) for(const tall of [false,true]){
    const g = fresh(level,tall)
    assert.equal(g.cells.length,g.cols*g.rows)
    const count = {}
    g.cells.forEach(k=>{assert.ok(icons[k]);count[k]=(count[k]||0)+1})
    assert.ok(Object.values(count).every(n=>n===4))
    assert.ok(findPair(g))
  }
})

test('Xếp lại giữ ô trống và luôn mở được nước đi',()=>{
  for(let n=0;n<200;n++){
    const b = board('AB.','BA.','...')
    const r = rearrange(b)
    assert.ok(findPair(r))
    assert.deepEqual(r.cells.map(v=>v===null),b.cells.map(v=>v===null))
    assert.deepEqual(r.cells.filter(Boolean).sort(),['A','A','B','B'])
  }
})

test('Chọn, bỏ chọn, bị chặn và combo',()=>{
  const g = {...fresh(levels[0]),...board('AABB','CDDC')}
  assert.equal(choose(choose(g,0),0).selected,null)
  assert.equal(choose(choose(g,0),2).selected,2)
  const one = choose(choose(g,0),1)
  assert.equal(one.score,10)
  assert.equal(one.event,'match')
  assert.equal(choose(choose(one,2),3).score,30)
  assert.equal(choose(choose(tick(one,5000),2),3).score,20)
  const blocked = {...g,...board('AB','BA')}
  const miss = choose(choose(blocked,0),3)
  assert.equal(miss.event,'blocked')
  assert.deepEqual(miss.cells,blocked.cells)
})

test('Hết đường đi thì tự xếp lại, không tốn lượt đảo',()=>{
  const g = {...fresh(levels[0]),...board('CC..','AB..','BA..')}
  const next = choose(choose(g,0),1)
  assert.equal(next.event,'stuck')
  assert.equal(next.shuffles,3)
  assert.ok(findPair(next))
})

test('Đi theo gợi ý luôn xóa sạch bàn',()=>{
  for(const level of levels) for(let n=0;n<10;n++){
    let g = fresh(level,n%2===0)
    while(g.status!=='won'){
      const [a,b] = findPair(g)
      g = choose(choose(g,a),b)
    }
    assert.ok(g.cells.every(v=>v===null))
  }
})

test('Gợi ý, đảo hình, tạm dừng và hết giờ',()=>{
  let g = fresh(levels[0])
  assert.equal(tick(g,1000),g)
  g = takeHint(g)
  assert.equal(g.hints,2)
  assert.equal(takeHint(g),g)
  g = takeShuffle(g)
  assert.equal(g.shuffles,2)
  assert.equal(g.hint,null)
  const p = pause(g)
  assert.equal(tick(p,1000),p)
  assert.equal(choose(p,0),p)
  assert.equal(pause(p).status,'playing')
  const lost = tick(g,g.left)
  assert.equal(lost.status,'lost')
  assert.equal(choose(lost,0),lost)
})

test('Dồn hình sau mỗi cặp',()=>{
  const cells = (dir,...rows)=>slide(board(...rows),dir).cells.map(c=>c??'.').join('')
  assert.equal(cells('down','AB','..','C.'),'..A.CB')
  assert.equal(cells('up','..','A.','CB'),'ABC...')
  assert.equal(cells('left','.A.B'),'AB..')
  assert.equal(cells('right','A.B.'),'..AB')
  assert.equal(cells('split','.AB.'),'A..B')
  const g = {...fresh(levels[0]),...board('AAB','CCB'),level:{...levels[0],shift:'down'},marks:Array(6).fill(null)}
  assert.deepEqual(choose(choose(g,3),4).cells,[null,null,'B','A','A','B'])
})

test('Hình khóa mở khi hình cạnh nó biến mất, hình băng phải nối hai lần',()=>{
  const g = {...fresh(levels[0]),...board('AABB'),marks:[null,null,'lock',null]}
  assert.equal(choose(g,2).event,'locked')
  assert.equal(choose(g,2).selected,null)
  assert.deepEqual(choose(choose(g,0),1).marks,[null,null,null,null])
  const ice = {...g,marks:['ice',null,null,null]}
  const once = choose(choose(ice,0),1)
  assert.deepEqual([once.event,once.cells.join('')],['thaw','AABB'])
  assert.deepEqual(choose(choose(once,0),1).cells,[null,null,'B','B'])
})

test('Mọi màn đều chơi được tới hết',()=>{
  for(const level of stages) for(const tall of [false,true]){
    let g = fresh(level,tall), turns = 0
    while(g.status!=='won' && turns++<200){
      const pair = findPair(g)
      assert.ok(pair,level.name)
      g = choose(choose({...g,selected:null},pair[0]),pair[1])
    }
    assert.equal(g.status,'won',level.name)
  }
})

test('Mỗi kiểu bàn: đủ bốn hình mỗi loại, xoay dọc ngang như nhau, chơi được tới hết',async()=>{
  const {boards,mask}=await import('./rules.mjs')
  assert.equal(new Set(boards.map(l=>l.id)).size,15)
  for(const l of boards) for(const tall of [false,true]){
    let g=fresh(l,tall)
    const on=mask(l.shape,g.cols,g.rows)
    assert.deepEqual(g.cells.map(v=>v!==null),on,l.name)
    const count={}
    for(const v of g.cells) if(v!==null) count[v]=(count[v]||0)+1
    assert.ok(Object.values(count).every(n=>n===4)&&on.filter(Boolean).length>=20,l.name)
    for(let n=0;n<60&&g.status!=='won';n++){const [a,b]=findPair(g);g=choose(choose({...g,selected:null},a),b)}
    assert.equal(g.status,'won')
  }
})
