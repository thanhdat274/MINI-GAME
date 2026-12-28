// Cấp độ theo từng trò, dùng chung cho máy chủ và trang.
export const XP = { win: 30, draw: 20, loss: 10, pair: 2 }

// Tổng kinh nghiệm cần có để đạt một cấp: 0, 50, 150, 300, 500…
export const xpFor = level => 25 * level * (level - 1)
export function levelOf(xp) {
  let level = 1
  while (xp >= xpFor(level + 1)) level++
  const from = xpFor(level), next = xpFor(level + 1)
  return { level, done: xp - from, need: next - from }
}
