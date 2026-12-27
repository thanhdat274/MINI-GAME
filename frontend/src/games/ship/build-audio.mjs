// Creates the original splash, hit and sinking sounds. Run: node build-audio.mjs
import { writeFileSync } from 'node:fs'
const rate = 16000
let seed = 7
const noise = () => {
  seed = (Math.imul(seed,1664525)+1013904223)>>>0
  return seed/2147483648-1
}
function write(name,seconds,sample) {
  const count = Math.floor(rate*seconds), file = Buffer.alloc(44+count*2)
  file.write('RIFF'); file.writeUInt32LE(36+count*2,4); file.write('WAVEfmt ',8)
  file.writeUInt32LE(16,16); file.writeUInt16LE(1,20); file.writeUInt16LE(1,22)
  file.writeUInt32LE(rate,24); file.writeUInt32LE(rate*2,28); file.writeUInt16LE(2,32); file.writeUInt16LE(16,34)
  file.write('data',36); file.writeUInt32LE(count*2,40)
  let low = 0
  for (let i=0;i<count;i++) {
    const t = i/rate, fade = Math.min(1,t*200,(seconds-t)*40)
    low += (noise()-low)*(name==='miss' ? .35*Math.exp(-t*5)+.03 : .22*Math.exp(-t*4)+.02)
    file.writeInt16LE(Math.round(Math.max(-1,Math.min(1,sample(t,low)*fade))*30000),44+i*2)
  }
  writeFileSync(new URL('./audio/'+name+'.wav',import.meta.url),file)
}
const boom = (t,from) => Math.sin(2*Math.PI*(38*t+from*(1-Math.exp(-t*14))/14))
write('miss',.45,(t,n)=>n*1.5*Math.exp(-t*7)+Math.sin(2*Math.PI*(420*t+500*t*t))*.16*Math.exp(-t*16))
write('hit',.5,(t,n)=>n*2*Math.exp(-t*7)+boom(t,120)*.55*Math.exp(-t*8))
write('sunk',1.1,(t,n)=>n*2.4*Math.exp(-t*3)+boom(t,150)*.6*Math.exp(-t*4)+(t>.25 ? n*2*Math.exp(-(t-.25)*5) : 0))
write('fire',.4,(t,n)=>n*1.1*Math.exp(-t*12)+boom(t,190)*.3*Math.exp(-t*14))
write('radar',.6,t=>Math.sin(2*Math.PI*880*t)*.35*Math.exp(-t*7)+(t>.2 ? Math.sin(2*Math.PI*1175*t)*.25*Math.exp(-(t-.2)*9) : 0))
write('shield',.55,t=>[523,784,1319].reduce((sum,f)=>sum+Math.sin(2*Math.PI*f*t),0)*.17*Math.exp(-t*8))
