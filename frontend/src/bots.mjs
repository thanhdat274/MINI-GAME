// Dàn nhân vật máy của cả trang. Năm bạn đầu cũng là đối thủ trong Cờ vua.
export const CAST = {
  tho: { name: 'Thỏ Bông', icon: '🐰', says: {
    start: ['Mình mới học thôi, nhẹ tay nhé!', 'Chơi vui là chính ha!'], play: ['Hay là đi chỗ này nhỉ?', 'Ủa, tới lượt mình à?', 'Bạn đi nhanh ghê!'],
    good: ['Ơ, mình làm được này!', 'Hú hồn, trúng rồi!'], bad: ['Á, đau quá!', 'Bạn ăn hiếp thỏ!'],
    win: ['Ơ, mình thắng thật à?'], lose: ['Bạn giỏi quá, dạy mình với!'], draw: ['Hòa rồi, vui ghê!'] } },
  gau: { name: 'Gấu Mây', icon: '🐻', says: {
    start: ['Gấu ăn no rồi, vào ván thôi.', 'Từ từ mà chơi nhé.'], play: ['Để gấu nghĩ chút…', 'Ừm… mật ong…', 'Gấu chậm mà chắc.'],
    good: ['Gấu mạnh lắm đó!', 'Ngon như mật ong!'], bad: ['Gấu không giận đâu… chắc thế.', 'Ui da!'],
    win: ['Thắng rồi, đi ăn mật ong thôi!'], lose: ['Gấu đi ngủ đông đây…'], draw: ['Hòa thì chia đôi hũ mật nhé.'] } },
  meo: { name: 'Mèo Mít', icon: '🐱', says: {
    start: ['Meo! Chơi thôi, đừng khóc nhé.', 'Mèo sẵn sàng rồi, còn bạn?'], play: ['Meo… để xem nào.', 'Bạn chắc chưa đấy?', 'Mèo thấy hết rồi nha.'],
    good: ['Dễ như bắt chuột!', 'Meo meo, tuyệt chưa?'], bad: ['Khè! Nhớ đấy!', 'Ai cho làm thế, meo!'],
    win: ['Mèo thắng, vuốt ve đi nào!'], lose: ['Mèo nhường thôi, meo…'], draw: ['Hòa à? Chơi lại, meo!'] } },
  cao: { name: 'Cáo Kem', icon: '🦊', says: {
    start: ['Cáo không vội đâu.', 'Cẩn thận, cáo nhiều mẹo lắm.'], play: ['Bạn vừa mắc bẫy thì phải…', 'Cáo chờ nước này lâu rồi.', 'Kiên nhẫn là thắng.'],
    good: ['Đúng như cáo tính!', 'Bẫy sập rồi nhé!'], bad: ['Khá đấy, cáo ghi sổ rồi.', 'Hừm, chưa tính tới nước đó.'],
    win: ['Kiên nhẫn là thắng.'], lose: ['Bạn còn tinh ranh hơn cáo!'], draw: ['Ngang tài ngang sức đấy.'] } },
  cu: { name: 'Cú Đêm', icon: '🦉', says: {
    start: ['Cú đã đọc hết sách rồi.', 'Mời bạn. Cú tính cả rồi.'], play: ['Thú vị… cú đang tính.', 'Nước này có trong sách.', 'Hú… bạn nghĩ kỹ chưa?'],
    good: ['Chính xác từng ly.', 'Đúng như tính toán.'], bad: ['Sách không ghi nước này!', 'Hú… bất ngờ đấy.'],
    win: ['Kiến thức là sức mạnh.'], lose: ['Cú phải đọc thêm sách thôi.'], draw: ['Một kết quả cân bằng.'] } },
  vit: { name: 'Vịt Xoài', icon: '🐥', says: { start: ['Cạp! Vịt tới đây!'], play: ['Cạp cạp cạp!'], good: ['Cạp! Đỉnh chưa!'], bad: ['Cạp… hu hu!'], win: ['Vịt vô địch, cạp!'], lose: ['Vịt bơi về nhà đây.'], draw: ['Hòa, cạp!'] } },
  nai: { name: 'Nai Khoai', icon: '🦌', says: { start: ['Nai hơi run đó nha.'], play: ['Nai ngơ ngác quá…'], good: ['Ơ, nai giỏi vậy sao?'], bad: ['Nai có làm gì đâu!'], win: ['Nai thắng thật hả?'], lose: ['Nai về rừng đây.'], draw: ['Hòa là đẹp rồi.'] } },
  rong: { name: 'Rồng Lửa', icon: '🐲', says: {
    start: ['Khà khà! Hôm nay phá kỷ lục nào!', 'Ngọn lửa chiến thắng đang bùng cháy!'], play: ['Tới lượt rồi, bung hết sức đi!', 'Chơi lớn luôn cho nóng!'],
    good: ['Đỉnh cao! Rồng cũng phải vỗ tay!', 'Cháy quá bạn ơi!'], bad: ['Không sao, lửa tắt lại nhen!', 'Đòn đó khá rát đấy!'],
    win: ['Vinh quang thuộc về kẻ gan dạ!'], lose: ['Trận sau phục thù gấp đôi!'], draw: ['Hai con rồng gặp nhau, ngang tài!'] } }
}
export const byLevel = { easy: 'tho', medium: 'meo', normal: 'gau', hard: 'cu' }
export const line = (id, mood, beat = 0) => { const list = CAST[id].says[mood]; return list[beat % list.length] }
export const botNamed = name => Object.keys(CAST).find(id => CAST[id].name === name)
