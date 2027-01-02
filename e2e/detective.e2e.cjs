const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
async function run(){
 const {server}=await import('../serve.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/tham-tu-pha-an-3d'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{
  const p=await browser.newPage({viewport:i?{width:1200,height:820}:{width:375,height:740},hasTouch:!i})
  p.setDefaultTimeout(15000)
  p.on('dialog',d=>d.accept())
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  if(!i)await p.addInitScript(()=>localStorage.setItem('color-scheme','dark'))
  await p.goto(root)
  return p
 }))
 const [a,b]=pages,click=(p,name)=>p.getByRole('button',{name}).or(p.getByRole('radio',{name})).first().click()
 await a.locator('.how-open').first().click()
 await a.locator('dialog[open]').first().waitFor()
 await a.keyboard.press('Escape')
 await click(a,/Bắt đầu chơi/)




 const shot=(p,n)=>p.screenshot({path:require('path').join(require('os').tmpdir(),'detective-'+n+'.png')})
 const {cases:[{needed}]}=await import('../frontend/src/games/detective/cases.mjs')
 const investigate=async(p,k)=>{
  await p.locator('.dt-pin').nth(k).click()
  await p.locator('.dt-kit button').nth(needed[k]).click()
  await p.locator('.dt-evidence').waitFor()
 }
 await a.locator('.dt-room canvas').waitFor()
 await a.waitForTimeout(650)
 await shot(a,'mobile')
 await click(a,/Tạm dừng/);await a.locator('.dt-result button').click()
 await investigate(a,5)
 await a.getByText('Hồ sơ 2/6').waitFor()
 console.log('Bot collected evidence')
 await a.reload()
 await click(a,/Online/);await click(a,/Bắt đầu chơi/);await click(a,/Tạo phòng riêng/)
 const code=(await a.locator('.dt-game h2').first().innerText()).match(/[0-9]{6}/)[0]
 await b.goto(root+'?phong='+code)
 await b.locator('.dt-game h2').first().waitFor()
 await click(a,/Bắt đầu trận/)
 await b.locator('.dt-room canvas').waitFor()
 await b.waitForTimeout(450)
 await shot(b,'desktop')
 await Promise.all([investigate(a,3),investigate(b,4)])
 await b.reload()
 await b.locator('.dt-room canvas').waitFor()
 await Promise.all([investigate(a,0),investigate(b,2)])
 await Promise.all([investigate(a,1),investigate(b,5)])
 for(const p of pages)await click(p,/Hồ sơ 6/)
 const clues=await a.locator('.dt-notes article span').allTextContents()
 assert.deepEqual(clues,await b.locator('.dt-notes article span').allTextContents())
 const words=[clues[0],clues[1],clues[2].includes('Mai')?clues[3]:clues[4]].join(' ').toLowerCase()
 await shot(a,'notes')
 for(const p of pages){
  await click(p,/Nghi phạm/)
  const rows=await p.locator('.dt-files article span').allTextContents()
  const answers=rows.filter(r=>r.split(' · ').every(s=>words.includes(s.toLowerCase())))
  assert.equal(answers.length,1)
  await p.locator('.dt-files article').nth(rows.indexOf(answers[0])).getByText('Bỏ phiếu').click()
  await p.locator('dialog .primary').click()
 }
 for(const p of pages)await p.getByText('Đã phá án!').waitFor()
 await click(a,/Chơi lại/)
 await b.locator('.dt-room canvas').waitFor()
 await a.setViewportSize({width:740,height:375})
 await a.waitForTimeout(350)
 await shot(a,'landscape')
 assert.deepEqual(errors,[])
 console.log('Room, rejoin, evidence, voting and rematch OK')
 }finally{await browser.close();server.close()}
}
run().catch(e=>{console.error(e);process.exit(1)})
