// Các bài nhạc đều tự soạn. Mỗi bài dài đúng 48 giây, chia ô theo nốt móc đơn.
// Giai điệu: mỗi chuỗi là một ô nhịp 8 móc đơn, chữ số là bậc trong thang âm (a=10, b=11…), '.' là ngân hoặc nghỉ.
export const LENGTH=48000
const pent=[0,3,5,7,10],major=[0,2,4,5,7,9,11],minor=[0,2,3,5,7,8,10],harmonic=[0,2,3,5,7,8,11]
const hoiA=['5.7.89..','8.7.5...','4.5.7.5.','7.......','5.7.89a.','9.8.7...','5.4.3.4.','5.......']
const hoiB=['a.9.8.9.','7.8.9...','8.7.5.7.','4.......']
const bienA=['7.9.b.97','8...6.4.','9.9.b.c.','a.9.7...','7.9.b.97','8.9.b...','c.b.9.7.','8.......']
const bienB=['b.b.c.b.','9.8.6...','7.7.9.b.','a.......','b.b.c.b.','d...b.9.','c.b.a.9.','7.......']
const duaA=['7.79.7b.','9.97.5..','7.79.7b.','a.98.6..','7.79.7b.','c.b.9.7.','b.99.7.9','8.8.6.6.']
const duaB=['b..b.ce.','c..c.b9.','b..b.9b.','8.68.a..','b..b.ce.','c.e.c.9.','b.9.7.9.','8.a.d...']
const baoA=['7b79b.97','8.a.8.5.','8.8.a.c.','b.b.9.6.','7b79b.97','c.a.8.a.','b.a.8.6.','7..7.7..']
const baoB=['e.d.b.9.','c.c.a...','d.b.8.b.','b.9.6.4.','e.d.b.e.','c.a.c.e.','d.c.b.8.','b.9.b.d.']
const baoC=['7...b...','c...a...','b...d...','b.9.6.b.']
const rest='........'
export const songs=[
 {name:'Neon',bpm:120},
 {name:'Đêm rằm phố Hội',bpm:90,root:57,scale:pent,lead:'pluck',beat:'soft',
  chords:[[0,'m'],[3,''],[10,''],[0,'m']],bars:[rest,...hoiA,...hoiB,...hoiA.slice(4),'5.......']},
 {name:'Sóng hè',bpm:100,root:60,scale:major,lead:'bell',beat:'beach',
  chords:[[0,''],[7,''],[9,'m'],[5,'']],bars:[rest,...bienA,...bienB,'7.9.b.9.','7.......',rest]},
 {name:'Đường đua đêm',bpm:140,root:52,scale:minor,lead:'saw',beat:'drive',
  chords:[[0,'m'],[8,''],[3,''],[10,'']],bars:[rest,rest,...duaA,...duaB,...duaA,'7.7.7.7.','7.......']},
 {name:'Bão sét',bpm:160,root:50,scale:harmonic,lead:'square',beat:'drive',
  chords:[[0,'m'],[8,''],[5,'m'],[7,'']],bars:[rest,rest,...baoA,...baoB,...baoC,...baoA,'7.7.7.7.','7.......']}
]
export const eighth=song=>30000/song.bpm
// Nốt chính của bài: {slot: vị trí móc đơn, step: bậc thang âm}.
export const melody=song=>song.bars.flatMap((bar,b)=>[...bar].flatMap((c,k)=>c==='.'?[]:[{slot:b*8+k,step:parseInt(c,36)}]))
export const pitch=(song,step)=>song.root+12*Math.floor(step/song.scale.length)+song.scale[step%song.scale.length]
// Nốt đệm rải theo hợp âm, vang ở mọi móc đơn nên bản Khó lấy thêm từ đây.
export const chordOf=(song,bar)=>{const [r,kind]=song.chords[bar%song.chords.length];return [r,r+(kind==='m'?3:4),r+7]}
export const arp=(song,slot)=>song.root+[...chordOf(song,slot>>3),chordOf(song,slot>>3)[0]+12][[0,2,1,3,2,1,3,2][slot%8]]
export function chartFor(song,mode){
 const main=new Map(melody(song).map(n=>[n.slot,n.step])),size=eighth(song),out=[]
 const first=Math.ceil(1500/size),last=song.bars.length*8
 const slow=song.bpm<120 // bài chậm thì chèn thêm nốt đệm để ba mức khác nhau rõ
 let lane=0,before=null,seen=-9
 for(let slot=first;slot<last;slot++){
  const step=main.get(slot),beat=slot%2===0
  const quiet=song.bars[slot>>3]===rest&&slot>>3>2
  if(mode===0&&(step===undefined||!beat||(slot-seen)*size<450))continue
  if(mode===1&&step===undefined&&(quiet||slot%(slow?2:4)))continue
  if(mode===2&&step===undefined&&(quiet||!beat&&(slow?slot%8===3:slot%8!==7)))continue
  const t=Math.round(slot*size)
  if(t>LENGTH-500)break
  // Nốt cao hơn thì sang phải, thấp hơn thì sang trái, lặp lại thì giữ làn.
  if(step===undefined)lane=(lane+2)%4
  else{
   if(before!==null&&step!==before)lane=(lane+(step>before?1:-1)*(Math.abs(step-before)>2?2:1)+4)%4
   before=step
  }
  seen=slot
  out.push({t,lane})
 }
 return out
}
