// One gain per audio context. Individual games retain their mute switches.
const outputs=new WeakMap()
function stored(key) {
  try { return localStorage.getItem(key) } catch { return null }
}
function persist(key,value) {
  try { localStorage.setItem(key,String(value)) } catch {}
}
function level(value) {
  return Number.isFinite(value) ? Math.max(0,Math.min(100,Math.round(value))) : 100
}
let volume=level(Number(stored('cv-volume')??100))
export const volumeOf=()=>volume
export function setVolume(value) {
  volume=level(value)
  persist('cv-volume',volume)
  window.dispatchEvent(new Event('cv-volume'))
}
export function outputFor(ctx) {
  if (outputs.has(ctx)) return outputs.get(ctx)
  const node=ctx.createGain()
  const target=()=>document.hidden ? 0 : volume/100
  node.gain.value=target()
  node.connect(ctx.destination)
  outputs.set(ctx,node)
  const update=()=>node.gain.setTargetAtTime(target(),ctx.currentTime,.008)
  const release=()=>{
    if (ctx.state!=='closed') return
    document.removeEventListener('visibilitychange',update)
    window.removeEventListener('cv-volume',update)
    ctx.removeEventListener('statechange',release)
    outputs.delete(ctx)
  }
  document.addEventListener('visibilitychange',update)
  window.addEventListener('cv-volume',update)
  ctx.addEventListener('statechange',release)
  return node
}

let reduced=stored('cv-motion')==='reduce'
export const motionSetting=()=>reduced
export const calmMode=()=>reduced || !!globalThis.document?.documentElement?.classList.contains('cv-light') ||
  !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
export function setReduced(value) {
  reduced=value
  persist('cv-motion',value?'reduce':'auto')
  document.documentElement.classList.toggle('cv-calm',value)
}
globalThis.document?.documentElement?.classList.toggle('cv-calm',reduced)
