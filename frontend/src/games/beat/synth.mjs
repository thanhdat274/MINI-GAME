// Tổng hợp nhạc từ songs.mjs thành mẫu âm thanh. Hàm thuần, không đụng DOM.
import {songs,eighth,melody,pitch,chordOf,arp,LENGTH} from './songs.mjs'
export const RATE=24000
const hz=n=>440*2**((n-69)/12),TAU=Math.PI*2
const SIN=Float32Array.from({length:4096},(_,i)=>Math.sin(TAU*i/4096))
// Mỗi nhạc cụ là vài họa âm: [bội số tần số, độ lớn, tốc độ tắt].
const waves={
 pluck:[[1,1,3.2],[2,.5,8.2],[3,.3,12.2]],
 bell:[[1,1,3.6],[4,.45,15.6],[2,.2,3.6]],
 saw:[1,2,3,4,5].map(k=>[k,.8/k,1.6+k]),
 square:[1,3,5,7].map(k=>[k,.85/k,1.8+k*.8]),
 bass:[[1,1,2.4],[2,.4,6.4]],
 pad:[[1,1,0],[2.003,.3,0]]
}
// Chạy từng nốt một để nơi gọi có thể nghỉ giữa chừng, không làm đứng màn hình.
export function* render(map){
 const song=songs[map],step=eighth(song)/1000,total=LENGTH/1000*RATE,out=new Float32Array(total)
 function note(at,midi,length,gain,wave){
  const from=Math.round(at*RATE),n=Math.min(Math.round(length*RATE),total-from),slow=wave==='pad'?RATE/6:90,tail=wave==='pad'?RATE/6:240
  for(const [times,size,decay] of waves[wave]){
   const jump=hz(midi)*times/RATE*4096,fade=Math.exp(-decay/RATE)
   let phase=0,level=gain*size
   for(let i=0;i<n;i++){
    out[from+i]+=level*SIN[phase&4095]*(i<slow?i/slow:i>n-tail?(n-i)/tail:1)
    phase+=jump;level*=fade
   }
  }
 }
 let seed=7
 const noise=()=>(seed=seed*16807%2147483647)/1073741823-1
 function drum(at,kind,gain){
  const from=Math.round(at*RATE),len={kick:.24,snare:.16,hat:.045,wood:.07}[kind],n=Math.min(Math.round(len*RATE),total-from)
  let old=0
  for(let i=0;i<n;i++){
   const t=i/RATE,r=noise(),high=r-old;old=r
   out[from+i]+=gain*(kind==='kick'?Math.sin(TAU*(48*t+5.5*(1-Math.exp(-28*t))))*Math.exp(-15*t)
    :kind==='snare'?(r*.7+Math.sin(TAU*185*t)*.5)*Math.exp(-24*t):kind==='hat'?high*.5*Math.exp(-85*t):Math.sin(TAU*820*t)*Math.exp(-60*t))
  }
 }
 const main=melody(song),bars=song.bars.length
 for(const [i,n] of main.entries()){
  const gap=Math.min(6,(main[i+1]?.slot??n.slot+6)-n.slot)*step
  note(n.slot*step,pitch(song,n.step),Math.max(.3,gap*1.1),.3,song.lead)
  note(n.slot*step+step*1.5,pitch(song,n.step),.35,.07,song.lead)
  yield
 }
 for(let bar=0;bar<bars;bar++){
  const at=bar*8*step,chord=chordOf(song,bar),final=bar===bars-1
  for(const c of chord)note(at,song.root+c,8*step,.05,'pad')
  for(const k of final?[0]:song.beat==='drive'?[0,2,3,4,6,7]:[0,3,4,6])note(at+k*step,song.root-(song.root>=57?24:12)+chord[0]%12,step*(final?6:1.7),.27,'bass')
  yield
  if(final)break
  for(let k=0;k<8;k++){
   const t=at+k*step
   note(t,arp(song,bar*8+k)+12,step*1.3,song.beat==='drive'?.075:.09,song.beat==='drive'?'square':'pluck')
   if(song.beat==='soft'){if(k===0||k===5)drum(t,'kick',.5);if(k===4)drum(t,'wood',.22);if(k%2)drum(t,'hat',.13)}
   else if(song.beat==='beach'){if(k%4===0)drum(t,'kick',.55);if(k===3||k===6)drum(t,'wood',.2);if(k===4)drum(t,'snare',.2);drum(t,'hat',k%2?.2:.1)}
   else{if(k%2===0&&bar>0)drum(t,'kick',.55);if(k%4===2)drum(t,'snare',.3);if(bar>0)drum(t,'hat',k%2?.25:.12)}
  }
  yield
 }
 for(let i=0;i<total;i++)out[i]=Math.tanh(out[i]*1.15)*.85*Math.min(1,(total-i)/RATE)
 return out
}
