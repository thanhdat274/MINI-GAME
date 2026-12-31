// Phần chung của các phòng nhận người chơi bằng cookie khách, lưu ở cột `data` và `touched`.
const { recorder } = require('./results')
const BEAT = 15000, GONE = 45000

// Phòng chờ: báo mình còn đây và mời ra những ai đã đóng trang lâu, để chủ phòng không bị bỏ trống.
// `people` là danh sách xếp cùng thứ tự với r.ids. Trả về false khi chưa cần lưu lại.
function keep(r, people, id, now) {
  r.seen ??= {}
  if (now - (r.seen[id] || 0) < BEAT) return false
  r.seen[id] = now
  for (let i = r.ids.length - 1; i >= 0; i--) {
    const other = r.ids[i]
    if (other.startsWith('bot:')) continue
    r.seen[other] ??= now
    if (now - r.seen[other] > GONE) { r.ids.splice(i, 1); people.splice(i, 1); delete r.seen[other] }
  }
  return true
}
// Đang chơi hoặc vừa xong ván: giữ nguyên thứ tự ghế, chỉ chuyển quyền chủ phòng khi chủ đã vắng lâu.
const away = (r, id, now) => id.startsWith('bot:') || now - (r.seen?.[id] ?? now) > GONE
function attend(r, id, now) {
  r.seen ??= {}
  let changed = false
  if (now - (r.seen[id] || 0) >= BEAT) { r.seen[id] = now; changed = true }
  for (const other of r.ids) if (!other.startsWith('bot:') && !r.seen[other]) { r.seen[other] = now; changed = true }
  if (away(r, r.ids[r.host ?? 0], now)) { r.host = r.ids.indexOf(id); changed = true }
  return changed
}
// Xong ván: bỏ máy và người đã vắng, đưa chủ phòng lên ghế đầu rồi trở lại phòng chờ.
function regroup(r, now) {
  const host = r.ids[r.host ?? 0]
  const stay = r.ids.map((id, i) => [id, r.names[i]]).filter(([id]) => !away(r, id, now))
    .sort((a, b) => (b[0] === host) - (a[0] === host))
  r.ids = stay.map(s => s[0]); r.names = stay.map(s => s[1])
  r.host = 0; r.match = r.game.match; r.game = null; r.quit = []
}
// Ghi kết quả ván có từ hai người thật. Bỏ giữa chừng hoặc vắng lâu tính thua,
// ai ở lại một mình sau khi mọi người bỏ hết thì thắng, dù máy đi tiếp ra sao.
const outcome = (winner, i) => winner < 0 ? 0 : winner === i ? 1 : -1
// side(ghế): phe của ghế đó, chỉ cần khi chơi theo đội. r.quit: [mã khách, tên, kết quả, ghế].
function settle(record, src, code, r, winner, now, side = i => i) {
  const stay = [], gone = [...r.quit || []]
  r.ids.forEach((id, i) => {
    if (id.startsWith('bot:')) return
    if (away(r, id, now)) gone.push([id, r.names[i], -1, i])
    else stay.push([id, r.names[i], outcome(winner, side(i)), i])
  })
  if (stay.length === 1 && gone.length && gone.every(p => p[2] < 0 && side(p[3]) !== side(stay[0][3]))) stay[0][2] = 1
  const rows = [...stay, ...gone]
  if (rows.length > 1) record(src, code, rows.map(p => 'guest:' + p[0]), rows.map(p => p[1]), rows.map(p => p[2]), now)
}
// results: kết quả 1, 0 hoặc -1 của từng ghế, theo thứ tự ids.
const ending = db => {
  const record = recorder(db)
  return (src, code, ids, names, results, now) =>
    record.all(src, code + '-' + now, ids.map((id, i) => [id, names[i], results[i]]), true, now)
}
// Chủ phòng đổi luật ở phòng chờ: chỉ nhận khóa và giá trị có trong `rules`, còn lại bỏ qua.
// Trả về true khi có mục thật sự đổi.
function configure(room, asked, rules) {
  let changed = false
  for (const key in rules) if (rules[key].includes(asked[key]) && room[key] !== asked[key]) { room[key] = asked[key]; changed = true }
  return changed
}
module.exports = { keep, configure, ending, attend, away, regroup, outcome, settle }
