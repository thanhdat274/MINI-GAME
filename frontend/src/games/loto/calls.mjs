// Cách đọc số và câu hô có vần. Câu hô do Chơi Vui tự đặt, từ cuối vần với số.
const digits = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín']
export function words(n) {
  const ten = Math.floor(n / 10), one = n % 10
  if (!ten) return digits[one]
  const head = ten === 1 ? 'mười' : digits[ten] + ' mươi'
  if (!one) return head
  return head + ' ' + (one === 1 && ten > 1 ? 'mốt' : one === 5 ? 'lăm' : digits[one])
}
const rhymes = {
  một: ['Mèo leo lên cột', 'Cờ bay trên cột'],
  mốt: ['Áo dài đúng mốt'],
  hai: ['Quang gánh trên vai', 'Nắng đổ hiên dài'],
  ba: ['Cả xóm cùng ca', 'Bưởi chín vườn nhà'],
  bốn: ['Trẻ nhỏ chơi trốn'],
  năm: ['Chợ quê ngày rằm', 'Trăng sáng đêm rằm'],
  lăm: ['Ngõ nhỏ xa xăm', 'Ngoại tới hỏi thăm'],
  sáu: ['Nồi chè bà nấu', 'Cơm ngon mẹ nấu'],
  bảy: ['Cá vàng quẫy nhảy', 'Suối reo nước chảy'],
  tám: ['Mây che núi xám', 'Vườn sau cây trám'],
  chín: ['Quà quê gói kín', 'Cổng làng khép kín'],
  mười: ['Cả nhà cùng cười', 'Đầu ngõ tiếng cười'],
  mươi: ['Vườn rau xanh tươi', 'Hoa nở đẹp tươi']
}
export function rhyme(n) {
  const list = rhymes[words(n).split(' ').at(-1)]
  return list[Math.floor(n / 10) % list.length]
}
// Có vần thì đọc câu hô trước rồi mới tới số.
export const callText = (n, rich) => rich ? `${rhyme(n)}, là con số ${words(n)}` : words(n)
