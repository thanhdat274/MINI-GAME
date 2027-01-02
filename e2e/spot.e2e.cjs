const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/tim-diem-khac-biet'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:375,height:740},hasTouch:!i})
  p.setDefaultTimeout(30000)
  p.on('dialog',d=>d.accept())
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  if(!i)await p.addInitScript(()=>localStorage.setItem('color-scheme','dark'))
  await p.goto(root)
  return p
 }))
 const [a,b]=pages,click=(p,name)=>p.getByRole('button',{name}).first().click()
 await a.locator('.how-open').first().click()
 await a.locator('dialog[open]').first().waitFor()
 await a.keyboard.press('Escape')
 await click(a,/Bắt đầu chơi/)


 const {points}=await import('../frontend/src/games/spot/rules.mjs')
 const first=p=>p.locator('.sp-pair svg').first()
 const diff=p=>p.locator('.sp-pair svg').evaluateAll(async (els,points)=>{
  const data=await Promise.all(els.map(async el=>{
   const img=new Image()
   img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(el))
   await img.decode()
   const canvas=document.createElement('canvas');canvas.width=480;canvas.height=320
   const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,480,320)
   return ctx.getImageData(0,0,480,320).data
  }))
  return points.filter(([x,y])=>{
   let n=0
   for(let j=y-21;j<=y+21;j++)for(let k=x-21;k<=x+21;k++){
    const i=(j*480+k)*4
    if([0,1,2].some(c=>data[0][i+c]!==data[1][i+c]))n++
   }
   return n>12
  })
 },points)
 async function hit(p,[x,y]){
  const box=await first(p).boundingBox()
  await p.mouse.click(box.x+x*box.width/480,box.y+y*box.height/320)
 }
 const shot=(p,n)=>p.screenshot({path:require('path').join(require('os').tmpdir(),'spot-'+n+'.png')})
 await first(a).waitFor()
 await click(a,/Tạm dừng/);await click(a,/Tiếp tục/)
 await a.locator('.sp-cover').waitFor({state:'hidden'})
 await shot(a,'mobile')
 const targets=await diff(a)
 assert.equal(targets.length,7)
 await hit(a,targets[0])
 await a.locator('.sp-scores strong').filter({hasText:'1đ'}).first().waitFor()
 await a.reload()
 await click(a,/Online/);await click(a,/Bắt đầu chơi/);await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.sp-game h2').first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await b.locator('.sp-game h2').first().waitFor()
 await click(a,/Bắt đầu trận/)
 await first(b).waitFor().catch(async err=>{for(const p of pages)console.log((await p.locator('body').innerText()).slice(-500));throw err})
 for(let i=0;i<3;i++){
  await b.locator('.sp-bar').getByText('Vòng '+(i+1)+'/3').waitFor()
  await b.locator('.sp-cover').waitFor({state:'hidden'})
  await a.locator('.sp-cover').waitFor({state:'hidden'})
  const answers=await diff(b)
  assert.equal(answers.length,7)
  assert.deepEqual(await diff(a),answers)
  await shot(b,i)
  for(const [j,point] of answers.entries()){
   if(!j)await Promise.all([hit(a,point),hit(b,point)])
   else await hit(b,point)
   await b.locator('.sp-bar').getByText((j+1)+'/7').waitFor()
  }
  const scores=await b.locator('.sp-scores strong').allTextContents()
  assert.equal(scores.reduce((sum,x)=>sum+parseInt(x),0),7*(i+1))
  console.log('Round',i+1,await b.locator('.sp-scores').innerText())
 }
 await click(a,/Chơi lại/)
 await b.locator('.sp-bar').getByText('Vòng 1/3').waitFor()
 assert.deepEqual(errors,[])
 console.log('Online OK')
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exit(1)})
