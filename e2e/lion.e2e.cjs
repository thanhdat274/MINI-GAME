const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/mua-lan-ngay-tet'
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




 const shot=(p,n)=>p.screenshot({path:require('path').join(require('os').tmpdir(),'lion-'+n+'.png')})
 const cue=p=>p.evaluate(()=>new Promise((resolve,reject)=>{
  const start=performance.now()
  function frame(){
   const el=document.querySelector('.ln-strike')
   if(el&&document.querySelector('.ln-cue b').textContent.startsWith('Cọc 1 ')){
    el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));resolve();return
   }
   if(performance.now()-start>9000){reject(new Error(document.querySelector('.ln-play').innerText));return}
   requestAnimationFrame(frame)
  }
  frame()
 }))
 await a.locator('.ln-art').waitFor()
 await click(a,/Tạm dừng/);await click(a,/Tiếp tục/)
 await cue(a)
 await a.locator('.ln-head').getByText('1/23').waitFor({timeout:5000})
 await shot(a,'mobile')
 await a.reload()
 await click(a,/Online/);await click(a,/Bắt đầu chơi/);await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.ln-game h2').first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await click(b,/Bật trống trước trận/)
 await click(a,/Bắt đầu trận/)
 await b.locator('.ln-head').getByText('Đuôi lân').waitFor()
 await a.locator('.ln-head').getByText('Đầu lân').waitFor()
 await Promise.all(pages.map(cue))
 await Promise.all(pages.map(p=>p.locator('.ln-head').getByText('1/23').waitFor({timeout:4500})))
 await shot(b,'desktop')
 console.log('Team points',await b.locator('.ln-head').innerText())
 await Promise.all(pages.map(p=>p.evaluate(()=>new Promise(resolve=>{
  let prev='';const start=performance.now()
  function frame(){
   const active=document.querySelector('.ln-strike')
   const text=document.querySelector('.ln-cue b')?.textContent
   if(!text||performance.now()-start>52000){resolve();return}
   if(active&&text!==prev){prev=text;active.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))}
   requestAnimationFrame(frame)
  }
  frame()
 }))))
 await a.locator('.ln-cover').getByText('Đội bạn thắng!').waitFor({timeout:5000})
 assert.equal(await a.locator('.ln-board b').innerText(),await b.locator('.ln-board b').innerText())
 await click(a,/Chơi lại/)
 await b.locator('.ln-cue').waitFor()
 assert.deepEqual(errors,[])
 console.log('Solo + online OK')
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exit(1)})
