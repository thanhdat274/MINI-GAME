// Career progress shared by the server and the pages: points, grades, daily missions and hats.
export { dayOf, dayStart, weekStart, streakOf, streakStars } from '../ship/progress.mjs'

export const WIN_POINTS = { room: 3, easy: 1, medium: 2, hard: 3 }

export const GRADES = [
  { name: 'Ngựa con', icon: '🐴', from: 0 }, { name: 'Ngựa tơ', icon: '🐎', from: 15 },
  { name: 'Ngựa chiến', icon: '⚔️', from: 45 }, { name: 'Tuấn mã', icon: '🏇', from: 120 },
  { name: 'Thần mã', icon: '🦄', from: 300 }
]
export const gradeOf = points => GRADES.findLastIndex(grade => points >= grade.from)

export const HATS = [
  { key: 'none', name: 'Không đội', icon: '', stars: 0 }, { key: 'cap', name: 'Mũ lưỡi trai', icon: '🧢', stars: 3 },
  { key: 'flower', name: 'Hoa anh đào', icon: '🌸', stars: 6 }, { key: 'bow', name: 'Nơ hồng', icon: '🎀', stars: 10 },
  { key: 'top', name: 'Mũ ảo thuật', icon: '🎩', stars: 16 }, { key: 'crown', name: 'Vương miện', icon: '👑', stars: 25 }
]
export const hatIcon = key => HATS.find(hat => hat.key === key)?.icon || ''

const sum = value => rows => rows.reduce((total, row) => total + Number(value(row)), 0)
const missions = [
  { key: 'wins', label: 'Thắng 2 ván', goal: 2, value: sum(r => r.won) },
  { key: 'kicks', label: 'Đá 5 quân', goal: 5, value: sum(r => r.kicks) },
  { key: 'games', label: 'Chơi xong 3 ván', goal: 3, value: sum(() => 1) },
  { key: 'homes', label: 'Đưa 8 ngựa về chuồng', goal: 8, value: sum(r => r.homes) },
  { key: 'sixes', label: 'Tung được 10 mặt sáu', goal: 10, value: sum(r => r.sixes) },
  { key: 'hard', label: 'Thắng máy mức Khó', goal: 1, value: sum(r => r.won && r.mode === 'bot' && r.points === WIN_POINTS.hard) },
  { key: 'safe', label: 'Thắng khi bị đá tối đa 1 lần', goal: 1, value: sum(r => r.won && r.kicked <= 1) }
]
export const missionLabel = key => missions.find(m => m.key === key)?.label
export const missionsOf = today => [0, 1, 2].map(n => missions[(today * 3 + n) % missions.length])
