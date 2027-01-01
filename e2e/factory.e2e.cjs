const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/quan-ly-nha-may-che-bien'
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
 await p.locator('.fc-recipe').filter({hasText:'Cà rốt 2/2'}).getByRole('button').click()
 await btn(/Tăng tốc/).waitFor()
 if(process.env.FACTORY_SHOT)await p.screenshot({path:'factory-mobile.png'})
 await btn(/Tăng tốc/).click()
 await p.setViewportSize({width:1250,height:820})
 if(process.env.FACTORY_SHOT)await p.screenshot({path:'factory-desktop.png'})
 await p.reload()
 await start()
 await p.getByText(/Đã làm 1 món/).waitFor({timeout:20000})
 await p.getByRole('radio',{name:'Thành phẩm'}).click()
 const market=process.env.FACTORY_MARKET
 await p.getByText(market?/Chở tới Siêu thị/:/Chở tới Nhà hàng/).click()
 await start()
 await p.getByLabel('Thành phẩm nhà máy').waitFor()
 for(const label of market?['Nhà máy','Nút 12','Nút 13','Nút 14','Siêu thị']:['Thị trấn','Nút 2','Xưởng may','Nút 4','Nhà hàng'])await p.getByRole('button',{name:label,exact:true}).click()
 await btn(/Xuất phát ·/).click()
 await btn(/Giao hàng ·/).click({timeout:22000})
 await p.getByText(market?/Mở kho siêu thị/:/Mở kho nhà hàng/).click()
 await start()
 if(market){
  const card=p.locator('.mkItems article').filter({hasText:'Đã nhận từ nhà máy'})
  await card.getByText('Xếp lên kệ').click()
  await card.getByText(/Kệ 1\//).waitFor()
 }else{
 await btn(/Nấu Cocktail trái cây/).click()
 await p.getByText(/Đã bán 1 suất/).waitFor({timeout:40000})
 }
 assert.deepEqual(errors,[])
 console.log(market?'Factory to market OK':'Factory to restaurant OK')
 }catch(e){console.error(errors);throw e}finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
