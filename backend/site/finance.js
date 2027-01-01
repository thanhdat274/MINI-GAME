const {sources,keys}=require('./businessWallet')
// Giờ Việt Nam đi trước 7 giờ. Ngày và giờ trong sổ đều tính theo giờ này.
const hourOf=now=>Math.floor(now/3600000)
module.exports=db=>{
 // Một câu cho cả hai biểu đồ: theo giờ của hôm nay và theo ngày của 30 ngày qua.
 const book=db.prepare(`SELECT 'h' AS kind,(hour+7)%24 AS at,game,income,expense FROM business_ledger WHERE owner=?1 AND hour>=?2
  UNION ALL SELECT 'd',(hour+7)/24 AS at,game,SUM(income),SUM(expense) FROM business_ledger WHERE owner=?1 AND hour>=?3 GROUP BY at,game`)
 // Ví của mỗi người là tổng phần đóng góp ở mười một trò. Chỉ xếp hạng người đã lập thị trấn.
 const wealth=Object.entries(sources).map(([name,[path]])=>`SELECT owner,json_extract(data,'${path}') AS v FROM ${name}`).join(' UNION ALL ')
 const board=db.prepare(`WITH w AS (SELECT owner,SUM(v) AS money FROM (${wealth}) GROUP BY owner),
  r AS (SELECT w.owner,w.money,t.data,ROW_NUMBER() OVER (ORDER BY w.money DESC,t.rowid) AS place,COUNT(*) OVER () AS total FROM w JOIN towns t ON t.owner=w.owner)
  SELECT place,money,total,owner=?1 AS me,json_extract(data,'$.name') AS name,json_extract(data,'$.hidden') AS hidden
  FROM r WHERE place<=10 OR owner=?1 ORDER BY place`)
 return (id,now)=>{
  const hour=hourOf(now),today=Math.floor((hour+7)/24),start=today*24-7
  const hours=[],days=[]
  for(const {kind,at,game,income,expense} of book.all(id,start,start-29*24))(kind==='h'?hours:days).push([at,game,income,expense])
  const list=board.all(id)
  return {today,hours,days,players:list[0]?.total||0,
   rank:list.map(v=>({place:v.place,money:v.money,me:!!v.me,name:v.hidden&&!v.me?'Người chơi ẩn danh':v.name||'Thị trưởng'}))}
 }
}
module.exports.games=Object.values(keys)
