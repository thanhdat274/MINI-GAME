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
// results: kết quả 1, 0 hoặc -1 của từng ghế, theo thứ tự ids.
const ending = db => {
  const record = recorder(db)
  return (src, code, ids, names, results, now) =>
    record.all(src, code + '-' + now, ids.map((id, i) => [id, names[i], results[i]]), true, now)
}
module.exports = { keep, ending }
