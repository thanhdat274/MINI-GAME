const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/nong-trai-vui-ve'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const p=await browser.newPage({viewport:{width:375,height:790},hasTouch:true})
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(12000)
 const btn=name=>p.getByRole('radio',{name}).or(p.getByRole('button',{name})).first()
 const start=()=>btn(/Bắt đầu chơi/).click()
 await p.goto(root)
 await start()
 for(const i of [1,2]){
  await btn('Gieo ô '+i).click()
  await p.locator('.farmLand progress').nth(i-1).waitFor()
  if(await btn('Tưới ô '+i).count())await btn('Tưới ô '+i).click()
 }
 await btn('Thu hoạch ô 2').waitFor({timeout:50000})
 await btn(/Thu tất cả/).click()
 await btn(/Kho \(2\)/).click()
 await btn(/Gửi nhà hàng/).click()
 await btn(/Kho \(1\)/).waitFor()
 await btn(/Gửi siêu thị/).click()
 await btn(/Kho \(0\)/).waitFor()
 console.log('Transferred')
 await p.getByText('Mở bếp nhà hàng',{exact:false}).click()
 await start()
 await btn(/Nấu Súp cà rốt/).click()
 await p.getByText(/Đã bán 1 suất/).waitFor({timeout:45000})
 console.log('Meal sold')
 await p.getByText('Về kho nông trại',{exact:false}).click()
 await start()
 await p.getByText('Mở kho siêu thị',{exact:false}).click()
 await start()
 const item=p.locator('.mkItems article').filter({hasText:'Cà rốt'})
 await item.getByText(/Đã nhận từ trại/).waitFor()
 await item.getByText(/Xếp lên kệ/).click()
 await item.getByText(/Kệ 1\//).waitFor()
 assert.deepEqual(errors,[])
 console.log('Stocked')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
