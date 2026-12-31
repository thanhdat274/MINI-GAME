const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const shots=process.env.SHOTS
// Cá ngựa trên điện thoại, cỡ màn hình Safari iPhone lúc còn thanh công cụ: đủ 4 nút chọn ngựa, nút đứng yên, chạm một lần là đi.
async function run(){
  const {server}=await import('../serve.mjs')
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  const root='http://127.0.0.1:'+server.address().port+'/ca-ngua-'
  const browser=await chromium.launch({channel:'chrome'}), errors=[]
  const open=async(width,height,view,scheme='light')=>{
    const p=await (await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,colorScheme:scheme})).newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(root+view)
    return p
  }
  const shot=(p,name)=>shots&&p.screenshot({path:shots+'/ludo-'+name+'.png'})
  const start=p=>p.locator('.game-entry .entry-info > button.primary').tap()
  // Vào ván với bốn ngựa đỏ ở các quãng đường cho trước, xúc xắc luôn ra 4.
  const match=async(p,steps,options={})=>{
    await start(p)
    await p.locator('.ludo-roll-btn').waitFor()
    await p.waitForFunction(()=>Object.keys(localStorage).some(k=>k.includes('"ludo","match"')))
    const saved=await p.evaluate(([steps,options])=>{
      const key=Object.keys(localStorage).find(k=>k.includes('"ludo","match"')), state=JSON.parse(localStorage[key])
      const me=state.players[0]
      me.pawns=steps.map((d,i)=>({...me.pawns[i],zone:'track',pos:d,progress:d,step:0}))
      Object.assign(state,{turn:0,phase:'roll',options:{...state.options,...options}})
      return [key,JSON.stringify(state)]
    },[steps,options])
    await p.addInitScript(([key,state])=>{localStorage[key]=state;Math.random=()=>.5},saved)
    await p.reload()
    await start(p)
    await p.locator('.ludo-roll-btn:enabled').tap()
    await p.locator('.pawn-options button').first().waitFor()
  }
  const places=p=>p.locator('.pawn-options button').evaluateAll(list=>list.map(e=>{
    const {x,y,width,height}=e.getBoundingClientRect(), top=document.elementFromPoint(x+width/2,y+height/2)
    return {x,y,width,height,seen:y>=0&&y+height<=innerHeight&&x>=0&&x+width<=innerWidth&&(e===top||e.contains(top))}
  }))
  const moved=async(p,pawn)=>{
    await p.locator('.pawn-options').waitFor({state:'detached',timeout:2000})
    await p.waitForFunction(i=>{
      const key=Object.keys(localStorage).find(k=>k.includes('"ludo","match"'))
      const q=JSON.parse(localStorage[key]).players[0].pawns[i]
      return q.progress===[7,13,21,34][i]
    },pawn)
  }
  const local=async(width,height,view,scheme,tapPawn)=>{
    const p=await open(width,height,view,scheme), name=[view,width,height].join('-')
    await match(p,[3,9,17,30])
    const early=await places(p)
    await p.waitForTimeout(1000)
    const late=await places(p)
    await shot(p,name)
    assert.equal(late.length,4,name)
    assert.ok(late.every(b=>b.seen&&b.height>=44),name+JSON.stringify(late))
    assert.deepEqual(late,early,name+': nút không được nhảy chỗ')
    await moved(p,await tapPawn(p,late))
    await p.context().close()
  }
  const button=i=>async(p,at)=>{await p.touchscreen.tap(at[i].x+8,at[i].y+8);return i}
  // Chạm lệch khỏi quân chừng nửa ngón tay vẫn phải nhận
  const flat=async p=>{
    const b=await p.locator('.ludo-pawn-2d.selectable').nth(3).boundingBox()
    await p.touchscreen.tap(b.x+b.width/2+12,b.y+b.height/2+8)
    return 3
  }
  const deep=async p=>{
    const b=await p.locator('.ludo-board-3d').boundingBox()
    await p.touchscreen.tap(b.x+b.width*.6+9,b.y+b.height*.47+9)
    return 3
  }
  try{
    await Promise.all([local(375,553,'2d','light',button(3)),local(390,664,'2d','dark',flat)])
    await Promise.all([local(375,553,'3d','dark',button(0)),local(390,664,'3d','light',deep)])
    await Promise.all([
      local(750,342,'2d','light',button(2)),
      (async()=>{
        const p=await open(375,553,'2d')
        await match(p,[50,9,17,30],{quick:true})
        await p.locator('.pawn-options button').first().tap()
        await p.getByRole('button',{name:'Chơi lại'}).waitFor()
        await p.waitForTimeout(700); await shot(p,'over')
      })(),
    ])
    const a=await open(375,553,'2d','dark')
    await a.getByRole('button',{name:/^Online/}).tap()
    await start(a)
    await a.getByRole('button',{name:/Tạo phòng mời bạn/}).tap()
    await a.getByRole('button',{name:/Thêm máy/}).first().tap()
    await a.locator('.ludo-start-btn:enabled').last().tap()
    await a.locator('.ludo-roll-btn:enabled').waitFor()
    await a.waitForTimeout(700)
    const before=await a.locator('.ludo-roll-btn').boundingBox()
    await shot(a,'online')
    assert.ok(before.y+before.height<=553,'thấy nút tung khi chơi online')
    const box=await a.locator('.ludo-dice-box').boundingBox()
    await a.touchscreen.tap(before.x+20,before.y+20)
    await a.waitForTimeout(500)
    assert.deepEqual(await a.locator('.ludo-dice-box').boundingBox(),box,'khung xúc xắc đứng yên')
    await shot(a,'online-roll')
    assert.deepEqual(errors,[])
    console.log('ludo ok')
  }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exit(1)})
