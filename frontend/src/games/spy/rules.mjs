export const packs = {
  'Ẩm thực':'Phở/Bún bò|Bánh mì/Hamburger|Cam/Chanh|Trà sữa/Trà đào|Cà phê/Ca cao|Bánh cuốn/Bánh ướt|Xôi/Cơm nếp|Bún chả/Bún thịt nướng|Kem/Sữa chua|Dừa/Dưa hấu|Lẩu/Nướng|Bánh chưng/Bánh tét',
  'Đời sống':'Chó/Mèo|Mưa/Tuyết|Xe máy/Xe đạp|Bể bơi/Bãi biển|Máy lạnh/Quạt máy|Đèn pin/Nến|Công viên/Sở thú|Tết/Trung thu|Xe buýt/Tàu điện|Gối/Chăn|Thang máy/Thang cuốn|Bác sĩ/Y tá',
  'Học đường':'Bút chì/Bút bi|Kiểm tra/Thi cuối kỳ|Lớp trưởng/Lớp phó|Bảng đen/Bảng trắng|Căn tin/Quán ăn|Ba lô/Túi xách|Thước kẻ/Ê ke|Học thêm/Tự học|Giờ ra chơi/Giờ tan học|Sách giáo khoa/Vở bài tập',
  'Lầy lội':'Crush/Bạn thân|Người yêu/Người yêu cũ|Bùng kèo/Trễ hẹn|Đọc không trả lời/Chặn tin nhắn|Ảnh mạng/Ảnh thật|Ngủ gật/Giả vờ ngủ|Hóng chuyện/Buôn chuyện|Lương về/Thưởng Tết|Thả thính/Tỏ tình|Ế độc thân/Yêu đơn phương|Săn sale/Chốt đơn|Mất Wi-Fi/Hết pin|Meme/Ảnh dìm|Quay cóp/Học tủ|Trốn học/Đi muộn',
  'Công nghệ':'Điện thoại/Máy tính bảng|Laptop/Máy tính bàn|Wi-Fi/4G|Chuột máy tính/Bàn di chuột|Tai nghe/Loa|Sạc dự phòng/Cục sạc|Mật khẩu/Mã PIN|USB/Ổ cứng|Camera/Máy ảnh|Ứng dụng/Trang web|Email/Tin nhắn',
  'Giải trí':'Rạp chiếu phim/Sân khấu|Ca sĩ/Diễn viên|Bóng đá/Bóng rổ|Đàn guitar/Đàn piano|Karaoke/Nghe nhạc|Truyện tranh/Tiểu thuyết|Game online/Game offline|Ảo thuật/Hài kịch|Lễ hội/Hội chợ|Du lịch/Cắm trại'
}
export const defaults={mode:'chat',topic:'Ngẫu nhiên',spies:1,white:false,seconds:30,talk:60,custom:''}
export const roles=['Dân thường','Gián điệp','Kẻ trắng']
const clean=x=>typeof x==='string'?x.normalize().trim().replace(/\s+/g,' '):''
const fold=x=>clean(x).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d').replace(/[^a-z0-9]/g,'')
function check(ok,msg='Lượt đã thay đổi. Hãy thử lại.') {if(!ok) throw Error(msg)}
export function lobby(names,options){
  const {mode,topic,spies,white,seconds,talk,custom}=options
  check(['chat','voice','local'].includes(mode)&&[1,2,3,4].includes(spies)&&typeof white==='boolean'&&[15,30,45,60].includes(seconds)&&[30,60,90,120].includes(talk),'Cài đặt không hợp lệ.')
  const raw=topic==='Tự tạo'?custom:topic==='Ngẫu nhiên'?Object.values(packs).join('|'):packs[topic]
  check(typeof raw==='string'&&raw.length<=2400,'Bộ từ tối đa 2.400 ký tự.')
  const pairs=raw.trim().split(/[|\n]+/).map(line=>line.split('/').map(clean))
  check(pairs.every(p=>p.length===2&&p.every(w=>fold(w)&&w.length<=40)&&fold(p[0])!==fold(p[1])),'Mỗi dòng cần hai từ khác nhau, tối đa 40 ký tự mỗi từ, ví dụ Cam/Chanh.')
  const s={phase:'wait',mode,topic,spies,white,seconds,talk,pairs,names:[],step:0}
  names.forEach(n=>add(s,n))
  return s
}
export function add(s,n){
  const name=clean(n)
  check(s.phase==='wait'&&s.names.length<15,'Phòng đã đầy hoặc đang chơi.')
  check(name&&name.length<=24&&!s.names.some(x=>x.toLowerCase()===name.toLowerCase()),'Tên trống, quá dài hoặc đã có người dùng.')
  s.names.push(name)
}
function phase(s,p,time=0){
  s.phase=p
  s.step++
  s.until=time?Date.now()+time*1000:0
}
function round(s){
  s.round++
  s.order=s.names.map((_,i)=>i).filter(i=>!s.out.includes(i))
  const start=(s.round-1)%s.order.length
  s.order.push(...s.order.splice(0,start))
  if(s.round===1&&s.roles[s.order[0]]===2){
    const k=s.order.findIndex(i=>s.roles[i]!==2)
    if(k>0)s.order.push(...s.order.splice(0,k))
  }
  s.turn=s.order[0]
  s.lines=[]
  s.votes={}
  phase(s,'clue',s.seconds)
}
function finish(s,white=false){
  const alive=s.roles.filter((_,i)=>!s.out.includes(i))
  const agents=alive.filter(Boolean).length
  if(white||!agents||agents*2>=alive.length){
    s.win=white?'Kẻ trắng':agents?'Phe gián điệp':'Dân thường'
    phase(s,'end')
  }else round(s)
}
function tally(s){
  const scores=s.names.map(()=>0)
  for(const i of Object.values(s.votes)) scores[i]++
  const max=Math.max(...scores), i=scores.indexOf(max)
  const tie=!max||scores.lastIndexOf(max)!==i
  s.report={scores,tie,number:s.round}
  if(tie)return round(s)
  s.out.push(i)
  s.report.i=i
  if(s.roles[i]===2) phase(s,'guess',30)
  else finish(s)
}
export function act(s,i,a,value){
  const local=s.mode==='local', p=s.phase
  if(a==='start'&&(p==='wait'||p==='end')&&i===0){
    const n=s.names.length
    check(n>2*(s.spies+Number(s.white)),'Cần ít nhất '+(2*(s.spies+Number(s.white))+1)+' người với số vai đã chọn.')
    const choices=s.pairs.filter(pair=>!s.words||!pair.includes(s.words[0])||!pair.includes(s.words[1]))
    const pool=choices.length?choices:s.pairs
    s.words=[...pool[Math.floor(Math.random()*pool.length)]]
    if(Math.random()<.5)s.words.reverse()
    s.roles=s.names.map((_,j)=>j<s.spies?1:s.white&&j===s.spies?2:0)
    for(let j=n-1;j>0;j--){
      const k=Math.floor(Math.random()*(j+1))
      ;[s.roles[j],s.roles[k]]=[s.roles[k],s.roles[j]]
    }
    Object.assign(s,{round:0,out:[],ready:[],lines:[],votes:{},report:null,win:null})
    phase(s,'deal',local?0:45)
    return
  }
  const timeout=a==='tick'&&s.until&&Date.now()>=s.until
  check(timeout||Number.isInteger(i)&&s.names[i]!==undefined)
  if(p==='deal'&&(timeout||a==='ready'&&!s.ready.includes(i))){
    if(!timeout)s.ready.push(i)
    if(timeout||s.ready.length===s.names.length)round(s)
  }else if(p==='clue'&&(timeout||a==='clue'&&(local||s.turn===i))){
    let text=timeout?'Hết giờ':'Đã mô tả'
    if(!timeout&&s.mode==='chat'){
      text=clean(value)
      const word=s.words[s.roles[i]]
      check(text&&text.length<=160&&(!word||!fold(text).includes(fold(word))),'Hãy mô tả ngắn gọn và tránh nói từ của bạn.')
    }
    s.lines.push([s.turn,text])
    s.turn=s.order[s.lines.length]
    if(s.turn===undefined)phase(s,'talk',s.talk)
    else phase(s,'clue',s.seconds)
  }else if(p==='talk'&&a==='chat'&&s.mode==='chat'&&s.order.includes(i)){
    const text=clean(value)
    check(text&&text.length<=160&&s.lines.filter(l=>l[0]===i).length<13,'Mỗi người có tối đa 12 tin nhắn mỗi vòng.')
    s.lines.push([i,text])
  }else if(p==='talk'&&(timeout||a==='next'&&i===0)){
    phase(s,'vote',local?0:45)
  }else if(p==='vote'&&(timeout||a==='vote'&&s.order.includes(i)&&s.order.includes(value)&&i!==value&&!(i in s.votes))){
    if(!timeout)s.votes[i]=value
    if(timeout||Object.keys(s.votes).length===s.order.length)tally(s)
  }else if(p==='guess'&&(timeout||a==='guess'&&i===s.report.i)){
    finish(s,!timeout&&fold(value)===fold(s.words[0]))
  }else check(false)
}
export function view(s,me){
  const {pairs,roles:secret,words,votes,ready,...data}=s
  const done=s.phase==='end'
  return {...data,me,ready:ready||[],voted:Object.keys(votes||{}).map(Number),
    card:secret&&!done?(words[secret[me]]||'Kẻ trắng • Không có từ khóa'):null,
    roles:secret?.map((r,i)=>done||s.out.includes(i)?r:null),words:done?words:undefined}
}
