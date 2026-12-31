const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {sample,level,xy}=require('../frontend/src/games/bridge/rules.mjs')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/xay-cau'
 let browser
 try{
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 async function open(width,url=root){
  const p=await browser.newPage({viewport:{width,height:810},colorScheme:width===375?'dark':'light'})
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  await p.goto(url)
  return p
 }
 const click=(p,name)=>p.getByRole('button',{name}).first().click()
 const a=await open(375)
 await click(a,/Bắt đầu chơi/)
 await click(a,/Cầu mẫu/)
 assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 console.log(await a.locator('.br-stage').boundingBox())
 await click(a,/Thử tải/)
 await a.getByText(/Xe qua an toàn/).waitFor()
 await click(a,/Màn tiếp/)
 await a.goto(root)
 await click(a,/Online/)
 await click(a,/Bắt đầu chơi/)
 await click(a,/Tạo phòng riêng/)
 await a.waitForURL(/phong=/)
 const b=await open(1200,a.url())
 await click(a,/Bắt đầu trận/)
 await b.locator('.br-stage').waitFor()
 await b.reload()
 async function build(p){
  const svg=p.locator('.br-stage svg')
  await svg.waitFor()
  const rect=await svg.boundingBox(),scale=Math.min(rect.width/6,rect.height/7.6)
  for(const [a,b,m] of sample(level(1),1)){
   if(!m)continue
   for(const j of [a,b]){
    const [x,y]=xy(j)
    await p.mouse.click(rect.x+rect.width/2+(x-2)*scale,rect.y+rect.height/2-y*scale)
   }
  }
  console.log(await p.locator('.br-row strong').innerText())
  await click(p,/Thử tải/)
  await click(p,/Nộp cầu/)
 }
 await Promise.all([build(a),build(b)])
 await a.getByText('Kết thúc trận').waitFor()
 assert.deepEqual(errors,[])
 console.log('bridge OK')
 }finally{await browser?.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
