const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/van-chuyen-hang-hoa'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const p=await browser.newPage({viewport:{width:375,height:790},hasTouch:true})
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(12000)
 const btn=name=>p.getByRole('button',{name}).first()
 const start=()=>btn(/Bắt đầu chơi/).click()
 await p.goto(root)
 await start()
 const first=p.locator('.ft-board')
 await first.waitFor()
 for(const label of ['Nút 7','Nút 2','Xưởng may','Nút 4','Nhà hàng','Bến cảng'])await p.getByRole('button',{name:label,exact:true}).tap()
 const depart=btn(/Xuất phát ·/)
 await depart.waitFor()
 if(process.env.FREIGHT_SHOT)await p.screenshot({path:'freight-mobile.png'})
 await depart.click()
 await btn(/Đang chạy/).waitFor()
 await p.setViewportSize({width:1250,height:820})
 await p.reload()
 await start()
 await first.waitFor()
 if(process.env.FREIGHT_SHOT)await p.screenshot({path:'freight-desktop.png'})
 await btn(/Giao hàng ·/).click({timeout:24000})
 await p.getByText(/Giao thành công/).waitFor()
 assert.ok(!/🪙 0 xu/.test(await p.locator('.business-wallet').innerText()))
 await p.getByRole('radio',{name:/Nhật ký/}).click()
 await p.getByText(/Đã kiếm/).waitFor()
 assert.deepEqual(errors,[])
 console.log('Freight OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
