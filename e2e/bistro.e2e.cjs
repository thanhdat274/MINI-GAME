const assert=require('node:assert/strict')
const {chromium}=require('playwright')

process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/nha-hang-hanh-phuc'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:375,height:740},hasTouch:!i})
  p.setDefaultTimeout(7000)
  p.on('dialog',d=>d.accept())
  p.on('pageerror',e=>errors.push(e.message))
  await p.emulateMedia({colorScheme:i?'light':'dark'})
  await p.goto(root)
  return p
 }))
 const [a,b]=pages,click=(p,name)=>p.getByRole('button',{name}).or(p.getByRole('radio',{name})).first().click()
 await click(a,/Bắt đầu chơi/)
 const room=a.locator('.bs-room')
 await room.waitFor()
 await click(a,/Bài trí/)
 await click(a,/Chậu hoa/)
 await a.getByRole('button',{name:'Ô 6',exact:true}).click()
 await a.getByRole('button',{name:'Chậu hoa 6'}).waitFor()
 await click(a,/Nhân sự/)
 await click(a,/Đào tạo 120/)
 await a.getByText(/Cấp 2 · Đào tạo/).waitFor()
 await click(a,/Món ăn/)
 await click(a,/Cơm nắm/)
 await a.getByText(/Nghiên cứu/).waitFor()
 await click(a,/Bạn bè/)
 const code=(await a.locator('.bs-panel h3').innerText()).slice(-6)
 await b.goto(root+'?quan='+code)
 await b.locator('.bs-room').waitFor()
 assert.equal(await b.getByRole('button',{name:'Bài trí'}).count(),0)
 await click(a,/Phục vụ/)
 await click(b,/Nhận đơn|Mang món|Thu tiền|Dọn bàn/)
 for(const [i,p] of pages.entries()){
   console.log(i,await p.locator('.bs-game').boundingBox(),await p.locator('.bs-room').boundingBox())
   if(process.env.BISTRO_SHOT)await p.screenshot({path:'bistro'+i+'.png'})
 }
 await a.reload()
 await click(a,/Bắt đầu chơi/)
 await click(a,/Bài trí/)
 await a.getByRole('button',{name:'Chậu hoa 6'}).waitFor()
 assert.deepEqual(errors,[])
 console.log('Online OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
