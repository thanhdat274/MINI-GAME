// Danh sách dài trong ván phải lật trang được tới từng dòng, không cuộn. Chạy sau npm run build.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
process.env.DB_PATH=':memory:'
;(async()=>{const {server}=await import('../serve.mjs');await new Promise(r=>server.listen(0,'127.0.0.1',r))
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'})
const jobs=[['noi-tu-viet','.word-feed'],['noi-tu','.word-feed'],['co-vua','.chess-moves'],['co-tuong','.xq-moves'],['co-ty-phu','.tc-log','Nhật ký'],['co-ty-phu','.tc-lots']]
for(const [w,h] of [[568,320],[375,667],[1366,768]])for(const [g,sel,tab] of jobs){
 const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>{throw e})
 await p.goto('http://127.0.0.1:'+server.address().port+'/'+g);await p.locator('.game-entry button.primary').last().click();await p.waitForTimeout(1500)
 if(tab)await p.locator('.tc-tabs button',{hasText:tab}).click()
 const has=await p.evaluate(sel=>{const e=document.querySelector(sel);if(!e||!e.offsetHeight||sel==='.word-feed'&&e.clientHeight<200)return 0;const tag=e.matches('ol,ul')?'li':'div';for(let i=1;i<=40;i++){const k=document.createElement(tag);k.className=sel==='.word-feed'?'word-message':'';k.dataset.t=i;k.innerHTML=sel==='.word-feed'?'<div class="word-bubble">Từ thử '+i+'</div>':'<b>Dòng '+i+'</b>';e.append(k)}return 1},sel)
 if(!has){console.log(w,g,sel,'ẩn ở cỡ này');await c.close();continue}
 await p.waitForTimeout(700)
 const seen=new Set(),look=()=>p.evaluate(sel=>{const e=document.querySelector(sel);let o=e.closest('[data-paged]')||e;const r=o.getBoundingClientRect();return [...e.querySelectorAll('[data-t]')].filter(k=>{const q=k.getBoundingClientRect();return q.top>=r.top-3&&q.bottom<=r.bottom+3}).map(k=>+k.dataset.t)},sel)
 const bars=await p.locator('.page-flip:visible').count()
 for(let i=0;i<60;i++){const u=p.locator('.page-flip:visible button').first();if(!bars||await u.isDisabled())break;await u.click()}
 let n=0;for(;n<80;n++){(await look()).forEach(x=>seen.add(x));const d=p.locator('.page-flip:visible button').last();if(!bars||await d.isDisabled())break;await d.click()}
 assert.equal(bars,1,w+' '+g+' '+sel+' thiếu nút lật trang');assert.equal(seen.size,40,w+' '+g+' '+sel+' sót dòng')
 console.log('OK',w,g,sel);await c.close()}
process.exit()})().catch(e=>{console.error(e);process.exit(1)})
