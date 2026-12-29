const pick = list => list[Math.floor(Math.random()*list.length)]
function read(key){try{return localStorage.getItem(key)}catch{return null}}
function save(key,value){try{localStorage.setItem(key,value)}catch{}}
// Tên tự tạo kiểu @heovui4309. Người đã có tên thì giữ nguyên, vì kỷ lục trên máy lưu theo tên.
const makeName=()=>'@'+pick(['heo','meo','tho','gau','cao','soc','vit','ech'])+pick(['vui','may','kem','mit','keo','sua','dua','xinh'])+Math.floor(1000+Math.random()*9000)
const guestName=read('cvGuest') || makeName()
save('cvGuest',guestName)
export { read, save, guestName, makeName }
