// Career progress shared by the server and the pages: grades, daily missions, ship colours and match statistics.
import { fleets } from './rules.mjs'

export const winPoints = {room:3,easy:1,normal:3,hard:5}

export const grades = [
  {name:'Thủy thủ',from:0},{name:'Thủy thủ trưởng',from:15},{name:'Thuyền trưởng',from:45},
  {name:'Phó đô đốc',from:120},{name:'Đô đốc',from:300}
]
export const gradeOf = points => grades.findLastIndex(grade=>points>=grade.from)

export const skins = [
  {key:'classic',name:'Cổ điển',stars:0},{key:'navy',name:'Hải quân',stars:3},{key:'sunset',name:'Hoàng hôn',stars:6},
  {key:'candy',name:'Kẹo ngọt',stars:10},{key:'night',name:'Bóng đêm',stars:16},{key:'gold',name:'Hoàng kim',stars:25},
  {key:'coral',name:'San hô',stars:0,campaign:20}
]

// Days and weeks turn over at midnight in Vietnam (UTC+7). Weeks start on Monday.
const day = 86400000, offset = 7*3600000
export const dayOf = time => Math.floor((time+offset)/day)
export const dayStart = time => dayOf(time)*day-offset
export const weekStart = time => dayStart(time)-(dayOf(time)+3)%7*day

const sum = value => rows => rows.reduce((total,row)=>total+value(row),0)
const missions = [
  {key:'wins',label:'Thắng 2 trận',goal:2,value:sum(r=>r.won)},
  {key:'hits',label:'Bắn trúng 25 ô',goal:25,value:sum(r=>r.hits)},
  {key:'combo',label:'Đạt combo ×5 trong một trận',goal:5,value:rows=>Math.max(0,...rows.map(r=>r.combo))},
  {key:'sunk',label:'Hạ 10 tàu',goal:10,value:sum(r=>r.sunk)},
  {key:'sharp',label:'Thắng một trận với tỉ lệ trúng từ 40%',goal:1,value:sum(r=>Number(r.won && r.shots && r.hits/r.shots>=.4))},
  {key:'hard',label:'Thắng máy mức Khó',goal:1,value:sum(r=>Number(r.won && r.mode==='bot' && r.points===winPoints.hard))},
  {key:'safe',label:'Thắng khi còn ít nhất 3 tàu',goal:1,value:sum(r=>Number(r.won && r.remaining>=3))}
]
export const missionLabel = key => missions.find(m=>m.key===key)?.label

// Days in a row with a match, counting back from today or yesterday. `days` starts with the latest.
export function streakOf(days,today) {
  if (!(days[0]>=today-1)) return 0
  let count = 1
  while (days[count]===days[0]-count) count++
  return count
}
// Bonus stars on the 3rd and 7th day, and again in every following week.
export const streakStars = streak => ({3:1,7:2})[(streak-1)%7+1] || 0
export const missionsOf = today => [0,1,2].map(n=>missions[(today*3+n)%missions.length])

// `target` is the report of the board this player was shooting at.
export function matchStats({shots,hits,sunk}) {
  let combo = 0, streak = 0
  for (const shot of shots) combo = Math.max(combo,streak = hits.includes(shot) ? streak+1 : 0)
  return {shots:shots.length,hits:hits.length,sunk:sunk.length,combo,accuracy:shots.length ? Math.round(hits.length/shots.length*100) : 0}
}

export function honour({stats,won,left,foeLeft,total,reason}) {
  if (!stats.shots) return 'Chưa kịp nổ súng'
  if (won && reason==='sunk' && left===1) return 'Thoát chết phút cuối'
  if (won && reason==='sunk' && left===total) return 'Bất khả xâm phạm'
  if (stats.shots>=10 && stats.accuracy>=45) return 'Xạ thủ'
  if (stats.combo>=5) return 'Vua combo'
  if (won) return 'Chỉ huy tài ba'
  if (reason==='sunk' && foeLeft===1) return 'Suýt nữa thì thắng'
  if (stats.shots>=10 && stats.accuracy<20) return 'Chuyên gia bắn cá'
  return 'Chiến binh kiên cường'
}
export const afloat = (report,size) => fleets[size].length-report.sunk.length
