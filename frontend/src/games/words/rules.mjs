export function normalize(value) {
  return value.normalize('NFC').trim().toLowerCase().replace(/\s+/g,' ')
    .replace(/([ou])([àáảãạèéẻẽẹỳýỷỹỵ])(?= |$)/gu, (pair,first,last,index,input)=>{
      if ((first==='u' && (!'ỳýỷỹỵ'.includes(last) || input[index-1]==='q')) ||
          (first==='o' && 'ỳýỷỹỵ'.includes(last))) return pair
      const tone = last.normalize('NFD')
      return (first+tone.slice(1)+tone[0]).normalize('NFC')
    })
}

export function dictionary(text) {
  const words = new Set()
  const byFirst = new Map()
  for (const row of text.trim().split(/\r?\n/)) {
    const [first,...seconds] = row.split(' ')
    const group = seconds.map(s=>first+' '+s)
    byFirst.set(first,group)
    for (const word of group) words.add(word)
  }
  return {words, byFirst}
}

const I_TONES = 'iìíỉĩị'
const Y_TONES = 'yỳýỷỹỵ'

function iyAlt(syllable) {
  const m = syllable.match(/^([^aeiouăâêôơư]*qu|[^aeiouăâêôơư]*)([iìíỉĩịyỳýỷỹỵ])$/u)
  if (!m) return null
  const [, onset, vowel] = m
  const iIdx = I_TONES.indexOf(vowel)
  if (iIdx >= 0) return onset + Y_TONES[iIdx]
  const yIdx = Y_TONES.indexOf(vowel)
  return yIdx >= 0 ? onset + I_TONES[yIdx] : null
}

function resolveWord(dict, first, second) {
  const firsts = [first, iyAlt(first)].filter(Boolean)
  const seconds = [second, iyAlt(second)].filter(Boolean)
  for (const a of firsts) {
    for (const b of seconds) {
      const candidate = a + ' ' + b
      if (dict.words.has(candidate)) return candidate
    }
  }
  return null
}

export const tail = word => word.split(' ')[1]
export const pick = list => list[Math.floor(Math.random()*list.length)]
export function options(dict,chain) {
  const first = tail(chain.at(-1))
  const alt = iyAlt(first)
  const list = alt
    ? [...(dict.byFirst.get(first) || []), ...(dict.byFirst.get(alt) || [])]
    : (dict.byFirst.get(first) || [])
  return list.filter(w=>!chain.includes(w))
}

export function check(dict,chain,input) {
  const first = tail(chain.at(-1))
  const text = normalize(input)
  if (!text) return {error:'Hãy nhập một tiếng để nối.'}
  const word = text.includes(' ') ? text : first+' '+text
  const parts = word.split(' ')
  if (parts.length !== 2) return {error:'Mỗi lượt chỉ dùng hai tiếng.'}
  const firstAlt = iyAlt(first)
  if (parts[0] !== first && parts[0] !== firstAlt) return {error:'Từ phải bắt đầu bằng “'+first+'”.'}
  const resolved = resolveWord(dict, parts[0], parts[1])
  if (!resolved) return {error:'Chưa có “'+word+'” trong từ điển. Thử từ khác nhé!',missing:word}
  if (chain.includes(resolved)) return {error:'Từ này đã được dùng trong ván.'}
  return {word: resolved}
}

const familiar = new Set(`học sinh|học tập|học đường|học phí|học bổng|trường học|lớp học|bạn học|sinh nhật|sinh viên|sinh học|sinh tố|nhật báo|nhật ký|báo chí|báo cáo|báo động|tập thể|tập trung|tập tạ|trung tâm|trung học|trung thu|thể thao|thể dục|đường phố|đường đi|đường hầm|phố cổ|cổ tích|tích cực|cực kỳ|kỳ nghỉ|kỷ niệm|nghỉ hè|nghỉ ngơi|nghỉ trưa|thành phố|thành công|công việc|công nhân|công viên|nhân dân|dân ca|ca sĩ|ca nhạc|tình yêu|tình bạn|yêu thương|thương mại|nhà cửa|nhà trường|nhà hàng|nhà sách|nhà ga|hàng hóa|hàng ngày|hàng xóm|ngày mai|trời xanh|trời đất|bầu trời|đất nước|nước mắt|nước hoa|nước ngọt|nước mía|nước dừa|nước lọc|nước ép|hoa hồng|hoa quả|hoa đào|hoa mai|bông hoa|pháo hoa|quả bóng|quả táo|quả cam|bóng đá|bóng rổ|bóng bàn|bóng chuyền|đá bóng|đá quý|cây xanh|xanh lá|xanh dương|mặt trời|mặt trăng|ánh trăng|ánh sáng|trăng tròn|tròn trịa|trò chơi|sân chơi|sân bay|sân khấu|chơi đùa|chơi chữ|chơi đàn|chữ cái|tiếng nói|bạn bè|bạn thân|sách vở|đọc sách|sông nước|sông biển|biển cả|biển xanh|bãi biển|cảng biển|sao biển|ngôi sao|thanh niên|thanh bình|bình minh|hoàng hôn|minh họa|sáng tạo|sáng kiến|tính toán|xuân xanh|xuân về|mùa xuân|mùa hè|mùa thu|mùa đông|hát ru|bài hát|vua chúa|cờ vua|cờ tướng|từ điển|nối từ|vui vẻ|vui chơi|vui mừng|hạnh phúc|buồn bã|lo lắng|tự hào|tự tin|biết ơn|xin lỗi|cảm ơn|dễ thương|xinh đẹp|thân thiện|nhiệt tình|tử tế|kiên nhẫn|chăm chỉ|lười biếng|thông minh|thông cảm|gia đình|ngôi nhà|người thân|trẻ em|cô giáo|thầy giáo|bác sĩ|kỹ sư|đồng nghiệp|khách hàng|bài tập|bài giảng|giáo án|tốt nghiệp|khai giảng|bế giảng|ngoại khóa|cà phê|trà sữa|trà đào|trà chanh|trà đá|phở bò|phở gà|bún bò|bún chả|bún riêu|bún đậu|cơm tấm|cơm chiên|gỏi cuốn|chả giò|bánh mì|bánh kem|bánh tráng|bánh xèo|bánh cuốn|bánh chưng|bánh bao|bánh ngọt|chè thái|kem tươi|sữa chua|sữa tươi|trứng vịt|thịt nướng|cá kho|cá vàng|canh chua|nấu ăn|đi chợ|mua sắm|dọn nhà|quán ăn|quán nước|tiệm bánh|siêu thị|cửa hàng|hiệu thuốc|phòng khám|bệnh viện|thư viện|bảo tàng|vườn thú|rạp phim|xem phim|nghe nhạc|điện ảnh|chụp ảnh|vẽ tranh|du lịch|dã ngoại|cắm trại|leo núi|chạy bộ|đi bộ|đạp xe|bơi lội|cầu lông|trượt băng|trượt tuyết|xe máy|xe đạp|xe buýt|xe tải|bến xe|tàu hỏa|tàu ngầm|máy bay|thuyền buồm|cầu vượt|vỉa hè|ngã tư|điện thoại|máy tính|máy ảnh|máy chiếu|máy in|máy giặt|máy sấy|tai nghe|bàn phím|màn hình|ổ cứng|sạc pin|tủ lạnh|điều hòa|quạt máy|bếp từ|lò nướng|nồi cơm|ứng dụng|phần mềm|phần cứng|lập trình|dữ liệu|bảo mật|tài khoản|mật khẩu|tin nhắn|gọi điện|trực tuyến|ngoại tuyến|mạng lưới|trí tuệ|tự động|kết nối|rửa tay|rửa mặt|đánh răng|chống nắng|dưỡng ẩm|khẩu trang|kính mắt|kính râm|áo khoác|áo phông|áo dài|nón lá|quần áo|giày dép|túi xách|ba lô|đồng hồ|ngủ trưa|thức khuya|dậy sớm|con mèo|con chó|con cá|mèo con|gấu trúc|thỏ trắng|chim sẻ|vàng óng|cơn mưa|mưa rào|cầu vồng|sấm chớp|gió mùa|giao thừa|lì xì|múa lân|đèn lồng|hòn đảo|rừng thông|âm thanh|thời gian|không gian|cuộc sống|thế giới|tương lai|quá khứ|hiện tại|hy vọng|ước mơ|niềm vui|nụ cười|giấc mơ|kỷ luật|trách nhiệm|kinh nghiệm|kiến thức|kỹ năng|sức khỏe|thể lực|tinh thần|cảm xúc|tính cách|phong cách|văn hóa|lịch sử|địa lý|toán học|vật lý|hóa học|văn học|âm nhạc|mỹ thuật|ngoại ngữ|nem nướng|nem chua|nem rán|xôi xéo|xôi gấc|mì cay|mì quảng|hủ tiếu|gà rán|gà nướng|bò né|bò kho|cá viên|ốc luộc|ốc hương|bánh khọt|bánh giò|bánh tiêu|bánh tét|bánh ướt|bánh đúc|bánh hỏi|bánh lọt|bánh bèo|trà tắc|trà gừng|chè bưởi|chè đậu|chè khúc|sữa đậu|sữa đặc|nước sâm|cục sạc|ốp lưng|dây sạc|bộ nhớ|băng thông|tải về|đăng nhập|đăng xuất|đăng ký|bình luận|chia sẻ|theo dõi|yêu thích|lưu trữ|sao lưu|cập nhật|tăng ca|họp nhóm|xả hơi|nghỉ phép|đi làm|về quê|ra trường|lên lớp|chốt đơn|cà khịa|cháy phố|đi bão|phá đảo|trùm cuối|đồng đội|xu hướng|tâm sự|hẹn hò|tỏ tình|chia tay|cưới hỏi|tụ tập|vui tính|khó tính|hài hước|lầy lội|duyên dáng|cá tính|năng động|sáng suốt|tỉnh táo`.split('|').map(normalize))

export const starters = [
  'học sinh','trường học','bầu trời','mặt trời','bông hoa','trò chơi','sân chơi','tình yêu',
  'máy tính','bạn học','thành công','công nhân','âm thanh','ánh sáng','bài hát','ngôi nhà',
  'gia đình','học tập','cây xanh','nước hoa','trời xanh','mặt trăng','ngôi sao','biển xanh',
  'cơn mưa','sinh nhật','nhật ký','báo chí','thể thao','thể dục','mùa xuân','mùa thu',
  'mùa đông','bạn bè','tình bạn','bánh mì','bánh kem','trà sữa','nước mắt','con mèo',
  'con chó','con cá','quả táo','quả cam','hoa hồng','cá vàng','hoa quả','bóng đá',
  'đá bóng','đá quý','từ điển','nối từ','báo cáo','thông minh','công viên','siêu thị',
  'bệnh viện','thư viện','nhà sách','nhà hàng','nhà cửa','sân bay','bến xe','xe máy',
  'xe đạp','máy bay','tàu hỏa','bình minh','hoàng hôn','sáng tạo','đất nước','sông nước',
  'thời gian','không gian','cuộc sống','thế giới','tương lai','ước mơ','niềm vui','nụ cười',
  'sức khỏe','tinh thần','văn hóa','lịch sử','âm nhạc','đọc sách','xem phim','nghe nhạc',
  'du lịch','chạy bộ','nhân dân','cầu lông','cô giáo','thầy giáo','bác sĩ','kỹ sư',
  'đồng hồ','áo dài','nón lá','hạnh phúc'
].map(normalize)

// Adapter used by the shared match engine, both offline and in online rooms.
export function matchRules(dict) {
  const rules = {
    chop:true,
    valid:(match,value)=>!check(dict,[...match.used],value).error,
    hasNext:(word,used)=>options(dict,[...used,word]).length>0,
    open:used=>pick(starters.filter(w=>dict.words.has(w) && !used.has(w))) ||
      [...dict.words].find(w=>!used.has(w) && rules.hasNext(w,used)),
    bonus(word,used) {
      const left = options(dict,[...used,word]).length
      return left>0 && left<=3 ? {bonus:1,tag:'Từ hiểm'} : null
    },
    hint(match) {
      const all = options(dict,[...match.used])
      const word = pick(all.filter(w=>familiar.has(w))) || pick(all)
      return word && '“'+word.split(' ')[0]+' '+tail(word).slice(0,2)+'…”'
    },
    // Words that leave the next player with nothing to say.
    deadEnds:match=>options(dict,[...match.used]).filter(w=>!rules.hasNext(w,match.used))
  }
  return rules
}

// Prefer playable continuations, especially when the chain is still short.
export function choose(dict,chain,difficulty='normal') {
  const available = options(dict,chain)
  const candidates = available.map(word=>{
    const nextFirst = tail(word)
    const nextAlt = iyAlt(nextFirst)
    const nextList = nextAlt
      ? [...(dict.byFirst.get(nextFirst) || []), ...(dict.byFirst.get(nextAlt) || [])]
      : (dict.byFirst.get(nextFirst) || [])
    return {
      word,
      count: nextList.filter(w=>w!==word && !chain.includes(w)).length
    }
  })
  const common = candidates.filter(c=>c.count>=5)
  const playable = candidates.filter(c=>c.count>0)
  if (difficulty === 'easy') {
    const easyPool = common.length ? common : playable.length ? playable : candidates
    const preferred = easyPool.filter(c=>familiar.has(c.word))
    return pick(preferred.length ? preferred : easyPool)?.word
  }
  if (difficulty === 'hard') {
    const traps = candidates.filter(c=>c.count>0 && c.count<=3)
    const hardPool = traps.length ? traps : playable.length ? playable : candidates
    return pick(hardPool)?.word
  }
  const choices = chain.length<10 && common.length ? common : playable.length ? playable : candidates
  const preferred = choices.filter(c=>familiar.has(c.word))
  return pick(preferred.length ? preferred : choices)?.word
}


