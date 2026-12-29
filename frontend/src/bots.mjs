// Dàn nhân vật máy của cả trang. Năm bạn đầu cũng là đối thủ trong Cờ vua.
export const CAST = {
  tho: { name: 'Thỏ Bông', icon: '🐰', style: 'Dễ thương · Nhẹ nhàng', stars: 0, says: {
    start: ['Mình mới học thôi, nhẹ tay nhé!', 'Chơi vui là chính ha!'], play: ['Hay là đi chỗ này nhỉ?', 'Ủa, tới lượt mình à?', 'Bạn đi nhanh ghê!'],
    good: ['Ơ, mình làm được này!', 'Hú hồn, trúng rồi!'], bad: ['Á, đau quá!', 'Bạn ăn hiếp thỏ!'],
    win: ['Ơ, mình thắng thật à?'], lose: ['Bạn giỏi quá, dạy mình với!'], draw: ['Hòa rồi, vui ghê!'] } },
  gau: { name: 'Gấu Mây', icon: '🐻', style: 'Điềm tĩnh · Chậm mà chắc', stars: 0, says: {
    start: ['Gấu ăn no rồi, vào ván thôi.', 'Từ từ mà chơi nhé.'], play: ['Để gấu nghĩ chút…', 'Ừm… mật ong…', 'Gấu chậm mà chắc.'],
    good: ['Gấu mạnh lắm đó!', 'Ngon như mật ong!'], bad: ['Gấu không giận đâu… chắc thế.', 'Ui da!'],
    win: ['Thắng rồi, đi ăn mật ong thôi!'], lose: ['Gấu đi ngủ đông đây…'], draw: ['Hòa thì chia đôi hũ mật nhé.'] } },
  meo: { name: 'Mèo Mít', icon: '🐱', style: 'Lanh lợi · Thích trêu chọc', stars: 0, says: {
    start: ['Meo! Chơi thôi, đừng khóc nhé.', 'Mèo sẵn sàng rồi, còn bạn?'], play: ['Meo… để xem nào.', 'Bạn chắc chưa đấy?', 'Mèo thấy hết rồi nha.'],
    good: ['Dễ như bắt chuột!', 'Meo meo, tuyệt chưa?'], bad: ['Khè! Nhớ đấy!', 'Ai cho làm thế, meo!'],
    win: ['Mèo thắng, vuốt ve đi nào!'], lose: ['Mèo nhường thôi, meo…'], draw: ['Hòa à? Chơi lại, meo!'] } },
  cao: { name: 'Cáo Kem', icon: '🦊', style: 'Tinh ranh · Hay giăng bẫy', stars: 0, says: {
    start: ['Cáo không vội đâu.', 'Cẩn thận, cáo nhiều mẹo lắm.'], play: ['Bạn vừa mắc bẫy thì phải…', 'Cáo chờ nước này lâu rồi.', 'Kiên nhẫn là thắng.'],
    good: ['Đúng như cáo tính!', 'Bẫy sập rồi nhé!'], bad: ['Khá đấy, cáo ghi sổ rồi.', 'Hừm, chưa tính tới nước đó.'],
    win: ['Kiên nhẫn là thắng.'], lose: ['Bạn còn tinh ranh hơn cáo!'], draw: ['Ngang tài ngang sức đấy.'] } },
  cu: { name: 'Cú Đêm', icon: '🦉', style: 'Thông thái · Tính toán kỹ', stars: 0, says: {
    start: ['Cú đã đọc hết sách rồi.', 'Mời bạn. Cú tính cả rồi.'], play: ['Thú vị… cú đang tính.', 'Nước này có trong sách.', 'Hú… bạn nghĩ kỹ chưa?'],
    good: ['Chính xác từng ly.', 'Đúng như tính toán.'], bad: ['Sách không ghi nước này!', 'Hú… bất ngờ đấy.'],
    win: ['Kiến thức là sức mạnh.'], lose: ['Cú phải đọc thêm sách thôi.'], draw: ['Một kết quả cân bằng.'] } },
  vit: { name: 'Vịt Xoài', icon: '🐥', style: 'Nhộn nhịp · Hài hước', stars: 0, says: { start: ['Cạp! Vịt tới đây!'], play: ['Cạp cạp cạp!'], good: ['Cạp! Đỉnh chưa!'], bad: ['Cạp… hu hu!'], win: ['Vịt vô địch, cạp!'], lose: ['Vịt bơi về nhà đây.'], draw: ['Hòa, cạp!'] } },
  nai: { name: 'Nai Khoai', icon: '🦌', style: 'Ngây thơ · Dễ mến', stars: 0, says: { start: ['Nai hơi run đó nha.'], play: ['Nai ngơ ngác quá…'], good: ['Ơ, nai giỏi vậy sao?'], bad: ['Nai có làm gì đâu!'], win: ['Nai thắng thật hả?'], lose: ['Nai về rừng đây.'], draw: ['Hòa là đẹp rồi.'] } },
  rong: { name: 'Rồng Lửa', icon: '🐲', style: 'Hào sảng · Thích thử thách', stars: 20, unlockAch: 'wins_10', unlockHint: '20⭐ hoặc thắng 10 ván', says: {
    start: ['Khà khà! Hôm nay phá kỷ lục nào!', 'Ngọn lửa chiến thắng đang bùng cháy!'], play: ['Tới lượt rồi, bung hết sức đi!', 'Chơi lớn luôn cho nóng!'],
    good: ['Đỉnh cao! Rồng cũng phải vỗ tay!', 'Cháy quá bạn ơi!'], bad: ['Không sao, lửa tắt lại nhen!', 'Đòn đó khá rát đấy!'],
    win: ['Vinh quang thuộc về kẻ gan dạ!'], lose: ['Trận sau phục thù gấp đôi!'], draw: ['Hai con rồng gặp nhau, ngang tài!'] } },
  ky: { name: 'Kỳ Lân', icon: '🦄', style: 'Huyền diệu · Cổ vũ tận tình', stars: 40, unlockAch: 'explorer_8', unlockHint: '40⭐ hoặc chơi 8 trò khác nhau', says: {
    start: ['Chúc bạn một ván thật nhiều may mắn ✨', 'Kỳ Lân luôn đồng hành cùng bạn!'], play: ['Bình tĩnh quan sát nhé, bạn làm được mà.', 'Một nước đi thật đẹp đang chờ bạn.'],
    good: ['Tuyệt vời quá, lấp lánh luôn ✨', 'Đúng là phong độ của cao thủ!'], bad: ['Đừng nản nhé, cơ hội vẫn còn phía trước.', 'Hít thở sâu rồi gỡ lại nào!'],
    win: ['Chiến thắng rực rỡ như cầu vồng 🌈'], lose: ['Thua một ván nhưng học thêm nhiều điều!'], draw: ['Một ván hòa thật đẹp và công bằng!'] } }
}
export const byLevel = { easy: 'tho', medium: 'meo', normal: 'gau', hard: 'cu' }
export const line = (id, mood, beat = 0) => { const list = CAST[id].says[mood]; return list[beat % list.length] }
export const botNamed = name => Object.keys(CAST).find(id => CAST[id].name === name)
const COMPANION_KEY = 'cv-companion'
export const botUnlocked = (bot, stars = 0, doneAchs = new Set()) =>
  !bot.stars || stars >= bot.stars || (bot.unlockAch && doneAchs.has(bot.unlockAch))
export function companionOf(stars = Infinity, doneAchs = new Set()) {
  try {
    const saved = typeof localStorage !== 'undefined' && localStorage.getItem(COMPANION_KEY)
    if (saved && CAST[saved] && botUnlocked(CAST[saved], stars, doneAchs)) return saved
  } catch {}
  return 'meo'
}
export function setCompanion(id) {
  if (!CAST[id]) return
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(COMPANION_KEY, id) } catch {}
}
