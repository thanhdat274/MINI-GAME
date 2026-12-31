const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
delete process.env.TURSO_DATABASE_URL
delete process.env.VERCEL
const shots=process.env.SHOTS
async function run(){
 const {server}=await import('../serve.mjs')
 const {picture,colorAt,total}=await import('../frontend/src/games/color/rules.mjs')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const root='http://127.0.0.1:'+server.address().port+'/to-mau-theo-so'
 const browser=await chromium.launch({channel:'chrome'})
 const errors=[]
 const open=async(width,height,scheme='light',touch=false)=>{
  const p=await (await browser.newContext({viewport:{width,height},colorScheme:scheme,hasTouch:touch,deviceScaleFactor:shots?2:1})).newPage()
  p.setDefaultTimeout(9000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(root)
  return p
 }
 const click=(p,name)=>p.getByRole('button',{name}).first().click()
 const shot=async(p,name)=>{
  const wide=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
  assert.ok(wide<=0,name+' cuộn ngang '+wide)
  if(shots)await p.screenshot({path:shots+'/'+name+'.png'})
 }
 const choose=async(p,mode,pic)=>{
  await click(p,mode)
  if(pic)await p.getByRole('group',{name:'Chọn tranh'}).getByRole('button',{name:pic}).click()
 }
 // Chọn từng màu rồi kéo chuột qua từng hàng ngang của màu đó.
 const solve=async(p,id,rows=99,stop=null)=>{
  const pic=picture(id),n=pic.size,box=await p.locator('.tm-paper canvas').boundingBox(),s=box.width/n
  const at=(x,y)=>[box.x+(x+.5)*s,box.y+(y+.5)*s]
  for(let c=1;c<=pic.palette.length;c++){
   if(stop&&await stop())return
   const b=p.getByRole('button',{name:new RegExp('^Màu '+c+',')})
   if(await b.isDisabled().catch(()=>true))continue
   await b.click()
   for(let y=0;y<Math.min(n,rows);y++){
    const xs=[...Array(n).keys()].filter(x=>colorAt(pic,y*n+x)===c)
    if(!xs.length)continue
    await p.mouse.move(...at(xs[0],y));await p.mouse.down()
    await p.mouse.move(...at(xs.at(-1),y));await p.mouse.up()
   }
  }
 }
 const solo=async()=>{
  const p=await open(1280,860)
  await shot(p,'menu-desktop')
  await choose(p,/^Thư giãn/,/Quả táo|Táo/)
  await click(p,/Bắt đầu chơi/)
  await p.locator('.tm-paper').waitFor()
  assert.equal(await p.getByRole('button',{name:/^Đua giờ|^Đấu máy/}).count(),0)
  await solve(p,'tao',7)
  await shot(p,'relax-desktop')
  const left=await p.locator('.tm-stats b').last().innerText()
  assert.ok(parseInt(left)<total(picture('tao')))
  await p.reload()
  await choose(p,/^Thư giãn/,/Táo/i)
  await p.getByRole('button',{name:/^Chơi tiếp/}).waitFor()
  await click(p,/Bắt đầu chơi/)
  assert.equal(await p.locator('.tm-stats b').last().innerText(),left)
  await click(p,/Đổ màu/);await click(p,/Tìm ô/);await click(p,/Cọ/)
  await solve(p,'tao')
  await p.getByText('Tranh hoàn thành!').waitFor()
  await p.waitForTimeout(700);await shot(p,'done-desktop')
  await click(p,/Tranh khác/);await p.locator('.tm-palette').waitFor()
  await click(p,/Đổi chế độ/)
  // Ba trái tim: phím bấm, sai ba lần là thua.
  await choose(p,/^Ba trái tim/,/Táo/i);await click(p,/Bắt đầu chơi/)
  const pic=picture('tao'),n=16
  await p.locator('.tm-paper canvas').focus()
  let x=8,y=8
  const key=async k=>{await p.keyboard.press(k)}
  await key('ArrowRight');x=9
  for(let miss=0;miss<3;miss++){
   while(!colorAt(pic,y*n+x)){await key('ArrowUp');y--}
   const wrong=colorAt(pic,y*n+x)===1?2:1
   await key(String(wrong));await key('Space');await p.waitForTimeout(100)
  }
  await p.getByText('Hết tim').waitFor()
  await click(p,/Chơi lại/);await p.locator('.tm-palette').waitFor()
  await click(p,/Đổi chế độ/)
  for(const [mode,text] of [[/^Đua giờ/,/Tô sai cộng/],[/^Tranh hôm nay/,/Tô sai cộng/],[/^Đấu máy/,/Xong trước để thắng/]]){
   await choose(p,mode);await click(p,/Bắt đầu chơi/);await p.getByText(text).waitFor();await click(p,/Đổi chế độ/)
  }
  // Ảnh riêng chuyển thành tranh ngay trên máy.
  await click(p,/^Ảnh của bạn/)
  assert.ok(await p.getByRole('button',{name:/Bắt đầu chơi/}).isDisabled())
  await p.locator('input[type=file]').setInputFiles({name:'a.png',mimeType:'image/png',buffer:await p.locator('.entry-cover').screenshot()})
  await p.getByRole('group',{name:'Số màu'}).waitFor()
  await shot(p,'photo-menu')
  await click(p,/Bắt đầu chơi/);await p.locator('.tm-palette').waitFor();await shot(p,'photo-play')
  await p.context().close();console.log('Một người OK')
 }
 const phone=async()=>{
  const p=await open(375,667,'dark',true)
  await shot(p,'menu-375')
  await choose(p,/^Thư giãn/);await click(p,/^Lớn/);await p.getByRole('button',{name:/Gấu trúc/}).click()
  await p.getByRole('group',{name:'Chọn tranh'}).scrollIntoViewIfNeeded();await shot(p,'gallery-375')
  await click(p,/Bắt đầu chơi/)
  const canvas=p.locator('.tm-paper canvas');await canvas.waitFor();await p.waitForTimeout(300)
  const box=await canvas.boundingBox(),pic=picture('gau-truc'),i=pic.cells.indexOf('1'),s=box.width/32
  assert.ok(box.width>240)
  await p.touchscreen.tap(box.x+(i%32+.5)*s,box.y+(Math.floor(i/32)+.5)*s)
  await p.waitForTimeout(150)
  assert.equal(parseInt(await p.locator('.tm-stats b').last().innerText()),total(pic)-1)
  await shot(p,'play-375')
  const cdp=await p.context().newCDPSession(p),cx=box.x+box.width/2,cy=box.y+box.height/2
  const touch=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:cx-d,y:cy,id:0},{x:cx+d,y:cy,id:1}]:[]})
  await touch('touchStart',30);for(let d=40;d<120;d+=10)await touch('touchMove',d);await touch('touchEnd',0)
  await p.waitForTimeout(150);await shot(p,'zoom-375')
  assert.equal(parseInt(await p.locator('.tm-stats b').last().innerText()),total(pic)-1,'Hai ngón không được tô')
  for(const b of await p.locator('.tm button:visible').all())assert.ok((await b.boundingBox()).height>=43)
  await p.setViewportSize({width:740,height:360});await p.waitForTimeout(400);await shot(p,'play-landscape')
  await p.context().close()
  const t=await open(820,1180);await choose(t,/^Đấu máy/,/dưa hấu/);await click(t,/Bắt đầu chơi/);await solve(t,'dua-hau',6);await shot(t,'bot-tablet');await t.context().close()
  console.log('Điện thoại OK')
 }
 const party=async()=>{
  const p=await open(1100,800,'dark'),pic=picture('kem')
  await choose(p,/^Cùng máy/,/Kem/i);await click(p,/^3 người/);await click(p,/Bắt đầu chơi/)
  await p.locator('.tm-palette').waitFor()
  await solve(p,'kem',99,()=>p.getByRole('button',{name:'Tô thôi!'}).isVisible())
  await p.getByText('Đến lượt Người 2').waitFor()
  await shot(p,'party')
  assert.match(await p.locator('.tm-scores li').first().innerText(),/12/)
  await click(p,/Tô thôi/)
  await p.context().close();console.log('Cùng máy OK '+pic.id)
 }
 const online=async(style,id,name,text)=>{
  const [a,b]=await Promise.all([open(1200,820),open(375,740,'light',true)])
  await choose(a,/^Online/);await click(a,style);await p0(a,name)
  await click(a,/Bắt đầu chơi/);await click(a,/Tạo phòng riêng/)
  const code=(await a.getByRole('heading',{name:/^Phòng \d{6}/}).innerText()).slice(-6)
  await b.goto(root+'?phong='+code)
  await b.getByText(/Chờ chủ phòng/).waitFor();await shot(b,'lobby-'+id)
  await click(a,/Bắt đầu trận/)
  await a.locator('.tm-count').waitFor()
  await a.locator('.tm-count').waitFor({state:'detached'})
  await solve(a,id,6);await b.waitForTimeout(1300)
  await shot(a,'online-'+id);await shot(b,'online-375-'+id)
  await b.reload();await b.locator('.tm-palette').waitFor()
  for(let k=0;k<3&&!await a.locator('.tm-result').isVisible();k++){await solve(a,id,99,()=>a.locator('.tm-result').isVisible());await a.waitForTimeout(1200)}
  await a.getByText(text[0]).waitFor();await b.getByText(text[1]).first().waitFor()
  await shot(b,'online-end-'+id)
  await click(a,/Chơi lại/);await b.locator('.tm-count').waitFor()
  await b.getByRole('button',{name:'Rời phòng'}).click();await b.locator('dialog button').last().click().catch(()=>{})
  await a.context().close();await b.context().close();console.log('Online '+id+' OK')
 }
 const p0=(p,name)=>p.getByRole('group',{name:'Chọn tranh'}).getByRole('button',{name}).click()
 try{
  const all=[['solo',solo],['phone',phone],['party',party],['claim',()=>online(/^Tranh ô/,'nam',/Nấm/i,['Bạn thắng!',/thắng!/])],
   ['race',()=>online(/^Đua tranh/,'hoa',/Hoa/i,['Bạn thắng!',/thắng!/])],['coop',()=>online(/^Hợp tác/,'ca-vang',/Cá/i,['Cả nhóm đã tô xong!',/Cả nhóm đã tô xong!/])]]
  const got=await Promise.allSettled(all.map(([,f])=>f()))
  got.forEach((r,i)=>{if(r.status==='rejected')console.error('HỎNG',all[i][0],r.reason.message?.slice(0,900),r.reason.stack.split('\n').filter(l=>l.includes('color.e2e')).join('\n'))})
  assert.deepEqual(errors,[])
  assert.ok(got.every(r=>r.status==='fulfilled'))
 }finally{await browser.close();server.close()}
}
run().then(()=>process.exit(0),e=>{console.error(e.message);process.exit(1)})
