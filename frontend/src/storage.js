const pick = list => list[Math.floor(Math.random()*list.length)]
function read(key){try{return localStorage.getItem(key)}catch{return null}}
function save(key,value){try{localStorage.setItem(key,value)}catch{}}
const guestName=read('cvGuest') || pick(['Gấu','Mèo','Thỏ','Cáo'])+' '+pick(['Mây','Kem','Bông','Mít'])+' '+Math.floor(100+Math.random()*900)
save('cvGuest',guestName)
export { read, save, guestName }
