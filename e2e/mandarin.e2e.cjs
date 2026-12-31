const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const pick=require('./pick.cjs')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const shots=process.env.SHOTS
// Ô ăn quan bàn 3 người: chủ phòng đổi số người ở phòng chờ, ba máy cùng chơi, một người rời thì máy đi thay.
async function run(){
  const {server}=await import('../serve.mjs')
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  const root='http://127.0.0.1:'+server.address().port+'/o-an-quan'
  const browser=await chromium.launch({channel:'chrome'}), errors=[]
  const open=async(width,height,scheme,query='')=>{
    const p=await (await browser.newContext({viewport:{width,height},colorScheme:scheme})).newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(root+query)
    return p
  }
  const shot=(p,name)=>shots&&p.screenshot({path:shots+'/oaq-'+name+'.png'})
  try{
    const a=await open(1280,800,'light')
    await a.getByRole('button',{name:/^Phòng online/}).click()
    await a.getByRole('button',{name:/Vào sảnh online/}).click()
    await a.getByRole('button',{name:/Tạo phòng riêng/}).click()
    const code=(await a.locator('.ship-invite strong').first().innerText()).trim()
    await pick(a,'.room-rules button','3 người')
    await a.getByText('Đang chờ thêm 2 người').waitFor()
    await shot(a,'wait')
    const b=await open(375,667,'dark','?phong='+code)
    await a.getByText('Đang chờ thêm 1 người').waitFor(); await shot(b,'wait-m')
    const c=await open(360,640,'light','?phong='+code)
    await Promise.all([a,b,c].map(p=>p.locator('.oaq-ring').waitFor()))
    const play=async p=>{
      await p.locator('.oaq-pit.open').nth(2).click()
      await p.getByRole('button',{name:/Ngược kim/}).click()
    }
    await play(a); await play(b)
    await c.locator('.oaq-pit.open').first().waitFor()
    await Promise.all([shot(a,'a'),shot(b,'b'),shot(c,'c')])
    for(const p of [b,c]) assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'không cuộn ngang')
    await c.getByRole('button',{name:'Rời phòng',exact:true}).click()
    await c.locator('.cv-ask .primary').click()
    await a.locator('.oaq-pit.open').first().waitFor()
    await shot(a,'left')
    assert.deepEqual(errors,[])
    console.log('Ô ăn quan 3 người: đạt')
  }finally{ await browser.close(); server.close() }
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
