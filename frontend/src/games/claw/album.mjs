// Bộ sưu tập: số lần gắp được từng mẫu, và số thú đã tính của ván gần nhất để không cộng hai lần.
export const emptyAlbum=()=>({toys:{},game:'',count:0})
export function collect(album,game,caught){
 const from=album.game===game?album.count:0
 if(caught.length<=from)return album
 const toys={...album.toys}
 for(const id of caught.slice(from))toys[id]=(toys[id]||0)+1
 return {toys,game,count:caught.length}
}
export const owned=album=>Object.keys(album.toys).length
