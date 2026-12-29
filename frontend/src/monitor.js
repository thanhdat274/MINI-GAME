import {GAMES} from './progress.mjs'
const screens=new Set([...Object.values(GAMES).map(g=>g.path),'ho-so','su-kien','dau-truong','cua-hang','ban-be','dem-hoi','quan-tri','thu-thach','bang-xep-hang','huong-dan'])
let next=0
export function fault(kind){
  if(!navigator.onLine||Date.now()<next)return
  next=Date.now()+30000
  const page=location.pathname.split('/')[1]
  const area=!page?'home':screens.has(page)?page:'other'
  fetch('/api/monitor/fault',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({area,kind}),keepalive:true}).catch(()=>{})
}
window.addEventListener('error',e=>fault(e.target===window?'script':'asset'),true)
window.addEventListener('unhandledrejection',()=>fault('promise'))
