// Hẹn lần đồng bộ sau: gọi sớm (fast) khi người chơi vừa đổi thao tác, còn lại chờ tới slow.
// Trả về hàm hủy.
export function pace(run, fast, slow = fast, changed = () => false) {
  let waited = fast, timer
  const check = () => {
    if (waited >= slow || changed()) return run()
    waited += 30
    timer = setTimeout(check, 30)
  }
  timer = setTimeout(check, fast)
  return () => clearTimeout(timer)
}
// Hai hướng đi khác nhau đủ để người khác nhận ra.
export const turned = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) > .2 || !a.x !== !b.x || !a.y !== !b.y
