import React from 'react'

const ink = '#201d35'

// Bàn minh họa: mỗi ký tự là một ô, `draw` vẽ nội dung ô đó.
function Grid({ rows, label, draw }) {
  const width = rows[0].length * 24, height = rows.length * 24
  return <svg viewBox={`-2 -2 ${width + 4} ${height + 4}`} role="img" aria-label={label} style={{ maxWidth: (width + 4) * 1.6 }}>
    {rows.flatMap((row, y) => [...row].map((cell, x) => <g key={x + '-' + y} transform={`translate(${x * 24} ${y * 24})`}>{draw(cell, x, y)}</g>))}
    <rect width={width} height={height} rx="3" fill="none" stroke={ink} strokeWidth="2.5"/>
  </svg>
}
const square = fill => <rect width="24" height="24" fill={fill} stroke={ink} strokeOpacity=".25"/>

// Bàn cờ tướng thu nhỏ: quân đứng trên giao điểm.
function Points({ label }) {
  const at = n => 14 + n * 28
  const disc = (x, y, color, word, back = '#fff3d9') => <g><circle cx={at(x)} cy={at(y)} r="12" fill={back} stroke={color} strokeWidth="2"/>
    <text x={at(x)} y={at(y) + 4} textAnchor="middle" fontSize="11" fontWeight="bold" fill={color}>{word}</text></g>
  return <svg viewBox="0 0 140 140" role="img" aria-label={label} style={{ maxWidth: 224 }}>
    <rect width="140" height="140" rx="8" fill="#edc88f" stroke={ink} strokeWidth="2.5"/>
    <path d={[0, 1, 2, 3, 4].map(n => `M14 ${at(n)}H126M${at(n)} 14V126`).join('')} stroke="#6b3f1d" strokeWidth="1.5"/>
    {[[0, 1], [0, 3], [4, 1], [4, 3], [1, 4], [3, 4]].map(([x, y]) => <circle key={x + '-' + y} cx={at(x)} cy={at(y)} r="6" fill="#0b8f66" stroke={ink} strokeWidth="1.5"/>)}
    {[1, 3].map(x => <path key={x} d={`M${at(x) - 6} 8l12 12m0-12l-12 12`} stroke="#c0182b" strokeWidth="3" strokeLinecap="round"/>)}
    {disc(2, 2, '#c0182b', 'Mã')}{disc(2, 1, '#fff3d9', 'Tốt', '#2c2942')}
  </svg>
}
const caro = (cell, x, y) => <>
  {square(y === 3 && x > 0 && x < 6 ? '#ffe894' : '#fffcf3')}
  {cell === 'x' && <path d="M7 7l10 10m0-10L7 17" stroke="#e63e64" strokeWidth="3.5" strokeLinecap="round"/>}
  {cell === 'o' && <circle cx="12" cy="12" r="5.5" fill="none" stroke="#7046d5" strokeWidth="3.5"/>}
</>
const reversi = cell => <>
  {square('#2fae7d')}
  {/[bwf]/.test(cell) && <circle cx="12" cy="12" r="8.500" fill={cell === 'w' ? '#fffdf6' : '#2b2742'} stroke={cell === 'f' ? '#ffda50' : ink} strokeWidth={cell === 'f' ? 3 : 1.5}/>}
  {cell === '*' && <><circle cx="12" cy="12" r="8.500" fill="#2b2742" stroke={ink} strokeWidth="1.5"/><circle cx="12" cy="12" r="3" fill="#ff5c7a"/></>}
</>
const chess = (cell, x, y) => <>
  {square((x + y) % 2 ? '#9b82e3' : '#fff3d6')}
  {cell === 'n' && <text x="12" y="19" textAnchor="middle" fontSize="21" fill={ink}>♞</text>}
  {cell === '*' && <circle cx="12" cy="12" r="5" fill="#e63e64" stroke={ink} strokeWidth="1.5"/>}
</>
const sea = cell => <>
  {square(cell === 's' || cell === 'h' ? '#8fa3b5' : '#a9dcf7')}
  {cell === 'h' && <path d="M12 3l2.6 5.6L21 8l-3.6 4.6L20 19l-6-2-4 4-1-6-6-2 5.4-3L7 4l4 2z" fill="#e63e64" stroke={ink}/>}
  {cell === 'm' && <circle cx="12" cy="12" r="4" fill="white" stroke={ink} strokeWidth="1.5"/>}
</>

function Links({ words }) {
  return <ol className="guide-links">{words.map(([start, shared], i) => <li key={i}>{start}<mark>{shared}</mark></li>)}</ol>
}
function Dice({ n }) {
  const spots = { 1: [4], 6: [0, 2, 3, 5, 6, 8] }[n]
  return <svg viewBox="0 0 60 60" role="img" aria-label={'Mặt ' + n}>
    <rect x="3" y="3" width="54" height="54" rx="12" fill="white" stroke={ink} strokeWidth="4"/>
    {spots.map(i => <circle key={i} cx={16 + i % 3 * 14} cy={16 + Math.floor(i / 3) * 14} r="5" fill={n === 1 ? '#e63e64' : ink}/>)}
  </svg>
}
const Cards = () => <div className="guide-cards" role="img" aria-label="Hai thẻ giống nhau đang mở, hai thẻ còn úp">
  <b>🐱</b><b className="shut">★</b><b>🐱</b><b className="shut">★</b>
</div>

// Luật ít gặp hoặc chỉ có khi bật tùy chọn, tách khỏi các bước chính.
export const Extras = ({ list = [] }) => list.map(({ title, items }) => <section key={title} className="guide-extra">
  <h3>{title}</h3>
  <ul>{items.map(([name, text]) => <li key={name}><strong>{name}:</strong> {text}</li>)}</ul>
</section>)

const Marks = () => <svg viewBox="-2 -2 200 100" role="img" aria-label="Đoán SẠCH: S, C, H đúng, chữ A sai dấu. Đoán SÁCH: đúng cả bốn chữ">
  {['SẠCH', 'SÁCH'].flatMap((word, y) => [...word].map((c, x) => <g key={word + x} transform={`translate(${x * 50} ${y * 50})`}>
    <rect width="44" height="44" rx="9" fill={c === 'Ạ' ? '#8ccdf7' : '#5fd6a4'} stroke={ink} strokeWidth="2.5"/>
    <text x="22" y="33" textAnchor="middle" fontSize="28" fontWeight="700" fill={ink}>{c}</text></g>))}
</svg>

const Sowing = () => <svg viewBox="-2 -2 254 64" role="img" aria-label="Rải hết quân ở ô thứ hai, ô kế tiếp trống, ăn 4 dân ở ô sau đó">
  {[['', '1'], ['', '2'], ['trống', ''], ['ăn', '4'], ['', '3']].map(([note, n], i) => <g key={i} transform={`translate(${i * 50} 0)`}>
    <rect width="50" height="60" fill={note === 'ăn' ? '#83edbd' : '#f0c3a0'} stroke={ink} strokeWidth="2.5"/>
    <text x="25" y={note ? 28 : 38} textAnchor="middle" fontSize="22" fontWeight="700" fill={ink}>{n}</text>
    <text x="25" y={n ? 49 : 36} textAnchor="middle" fontSize="13" fill={ink}>{note}</text></g>)}
</svg>

const SnakeFigure = () => <svg viewBox="0 0 260 120" role="img" aria-label="Rắn xanh ăn mồi sáng và cắt đầu đối thủ" style={{ maxWidth: 360 }}>
  <rect width="260" height="120" rx="10" fill="#161230" stroke={ink} strokeWidth="2.5"/>
  <circle cx="195" cy="46" r="7" fill="#ffda50"/>
  <circle cx="216" cy="70" r="5" fill="#ff5c8a"/>
  <circle cx="228" cy="40" r="4.5" fill="#7fd3ff"/>
  <path d="M28 84 C64 94, 78 44, 118 46 C148 48, 152 68, 178 54" fill="none" stroke="#3bf5b5" strokeWidth="14" strokeLinecap="round"/>
  <circle cx="178" cy="54" r="8.5" fill="#3bf5b5" stroke="#161230" strokeWidth="2"/>
  <circle cx="181" cy="51" r="2.2" fill="#fff"/><circle cx="181" cy="57" r="2.2" fill="#fff"/>
  <path d="M54 24 C86 20, 108 86, 146 96" fill="none" stroke="#ff5c8a" strokeWidth="10" strokeLinecap="round" strokeDasharray="1 0"/>
  <circle cx="146" cy="96" r="6" fill="#ff5c8a"/>
</svg>

const MarblesRing = () => <svg viewBox="0 0 220 110" role="img" aria-label="Bi cái ngắm từ ngoài vòng phấn để bắn bi mục tiêu văng ra ngoài">
  <rect width="220" height="110" rx="12" fill="#dfae74" stroke={ink} strokeWidth="2.5"/>
  <circle cx="136" cy="55" r="38" fill="none" stroke="#fffdf6" strokeWidth="3.5"/>
  <circle cx="136" cy="55" r="9" fill="#f5a623" stroke={ink} strokeWidth="2"/>
  <circle cx="152" cy="44" r="8" fill="#e63e64" stroke={ink} strokeWidth="2"/>
  <circle cx="122" cy="68" r="8" fill="#2e86de" stroke={ink} strokeWidth="2"/>
  <path d="M56 76 L112 58" stroke="#fffdf6" strokeWidth="3" strokeDasharray="5 5" strokeLinecap="round"/>
  <circle cx="48" cy="79" r="11" fill="#19a974" stroke={ink} strokeWidth="2.5"/>
</svg>

export const guides = [
  {
    id: 'danh-chuyen', name: 'Đánh chuyền', cover: 'danhchuyen', people: '1 người',
    goal: 'Tung banh lên không, nhặt đủ số que chuyền theo từng bàn (từ Bàn 1 đến Bàn 10) rồi bắt banh trước khi rơi.',
    steps: [
      'Chọn chế độ Qua 10 bàn hoặc Vô tận cùng độ khó phù hợp.',
      'Bấm Tung banh (hoặc phím Space) để ném quả banh lên cao.',
      'Khi banh đang bay, chạm nhanh để nhặt đúng số que của bàn hiện tại (ví dụ Bàn 3 nhặt 3–3–3–1 que).',
      'Chạm Bắt banh khi banh rơi vào vùng bắt sáng xanh; để banh rơi hoặc nhặt dư que sẽ mất 1 tim.'
    ],
    tips: ['Bàn càng cao cần nhặt càng nhiều que trong một lần tung — hãy bấm liên tiếp thật đều tay.', 'Nhớ chừa khoảnh khắc cuối để chạm Bắt banh kịp lúc.'],
    score: 'Hoàn thành trọn vẹn Bàn 10 để thắng chế độ Cổ điển; chế độ Vô tận lưu điểm combo cao nhất.',
    play: [['danh-chuyen', 'Chơi ngay']]
  },
  {
    id: 'da-cau', name: 'Đá cầu', cover: 'dacau', people: '1–2 người',
    goal: 'Giữ quả cầu bay trên không để ghi chuỗi điểm nghệ thuật hoặc đánh bại đối thủ qua lưới 1v1.',
    steps: [
      'Chọn chế độ Tâng cầu nghệ thuật hoặc Đá cầu đối kháng 1v1 (đấu máy hoặc 2 người cùng máy).',
      'Di chuyển trái/phải để đón điểm rơi của quả cầu.',
      'Chọn cú Đá mu (cân bằng), Đỡ gối (dễ kiểm soát), Đánh đầu (phải đứng ngay dưới cầu) hoặc Móc cầu (khi cầu ở tầm cao). Đánh đầu và Móc cầu được gấp đôi điểm.',
      'Trong chế độ Tâng cầu, đá cầu xuyên qua vòng vàng trên không để nhận thưởng lớn; trong 1v1, chọn trận 11 hoặc 21 điểm, phải hơn 2 điểm mới thắng (giằng co thì dừng ở 15 hoặc 25 điểm).'
    ],
    tips: ['Quả cầu chịu lực cản không khí mạnh nên rơi khá nhanh ở đoạn cuối — đón sớm hơn bóng bay thường.', 'Chú ý mũi tên hướng gió khi tâng cầu chuỗi dài.'],
    score: 'Lưu kỷ lục chuỗi tâng cầu dài nhất và số trận thắng 1v1.',
    play: [['da-cau', 'Chơi ngay']]
  },
  {
    id: 'nem-lon', name: 'Ném lon tuổi thơ', cover: 'nemlon', people: '1–2 người',
    goal: 'Căn góc và lực ném chiếc dép tổ ong để hất đổ toàn bộ tháp lon với số lượt ít nhất.',
    steps: [
      'Chọn chế độ 12 màn vượt ải (mỗi màn 3 chiếc dép), Tính điểm theo lượt hoặc Vô tận.',
      'Tính điểm theo lượt: mỗi lượt một tháp mới và một chiếc dép, đổ sạch tháp được thêm 300 điểm. Chơi một mình 10 lượt, đạt 3000 điểm là thắng; hai người cùng máy thì mỗi người 6 lượt, ném cùng một tháp.',
      'Kéo ngược chiếc dép trên sân để chỉnh góc và lực ném theo đường chấm dự đoán, rồi thả tay.',
      'Tận dụng Lon Đỏ nổ lan để hất tung nhiều lon xung quanh; Lon Thép cần trúng 2 lần; Lon Vàng nhân đôi điểm.',
      'Hất rơi sạch tất cả lon khỏi bệ trước khi hết dép để qua màn.'
    ],
    tips: ['Nhắm vào chân tháp hoặc thẳng vào Lon Đỏ để tạo hiệu ứng domino đổ cả tháp trong 1 phát ném.', 'Ở các màn sau nhớ nhìn cờ gió phía trên để bù hướng ném.'],
    score: 'Mỗi màn xếp hạng tối đa 3 sao dựa trên số dép còn dư.',
    play: [['nem-lon', 'Chơi ngay']]
  },
  {
    id: 'co-vay', name: 'Cờ vây mini', cover: 'covay', people: '1–2 người',
    goal: 'Vây bắt quân đối phương và chiếm nhiều đất hơn trên bàn cờ 9×9 hoặc 13×13.',
    steps: [
      'Chọn cỡ bàn 9×9 (nhanh) hoặc 13×13, chế độ Đấu máy hoặc 2 người cùng máy.',
      'Hai bên luân phiên đặt quân Đen và Trắng lên các giao điểm trống (Đen đi trước).',
      'Một nhóm quân mất hết khí (không còn giao điểm trống kề cạnh) sẽ bị ăn khỏi bàn.',
      'Không được tự sát (trừ khi nước đó ăn được quân địch) và không được lặp lại ngay thế bàn cũ (luật Ko). Hai bên liên tiếp Bỏ lượt sẽ tính đất (Trắng được cộng 5.5 komi).',
      'Trước khi chốt điểm, quân chết được làm mờ và không tính. Đấu máy thì bấm Đánh tiếp nếu chưa đồng ý; hai người cùng máy thì chạm vào cụm quân để sửa.'
    ],
    tips: ['Giữ hai mắt thật cho nhóm quân của mình để đối thủ không bao giờ vây bắt được.', 'Các điểm sao (hoshi) ở góc và biên rất hiệu quả để mở đất đầu ván.'],
    score: 'Tính điểm kiểu Trung Quốc (số quân trên bàn + số ô đất bao quanh + komi 5.5 cho Trắng).',
    play: [['co-vay', 'Chơi ngay']]
  },
  {
    id: 'chiem-lanh-tho', name: 'Chiếm lãnh thổ', cover: 'dicewars', people: '1 người',
    goal: 'Tung xúc xắc tấn công các ô lục giác lân cận để thống nhất toàn bộ bản đồ.',
    steps: [
      'Chọn cỡ bản đồ (3, 4 hoặc 5 phe) và độ khó máy.',
      'Trong lượt của mình, chọn một ô lãnh thổ của bạn có từ 2 viên xúc xắc trở lên, rồi chọn ô địch kề cạnh để tấn công.',
      'Hai bên cùng tung số xúc xắc đang có: nếu tổng của bạn lớn hơn, bạn chiếm ô đó và dồn quân sang (chừa 1 viên giữ ô cũ); ngược lại bạn mất quân tấn công.',
      'Bấm Kết thúc lượt để nhận quân tiếp viện bằng số ô thuộc cụm lãnh thổ liên thông lớn nhất của bạn (tối đa 8 viên/ô).'
    ],
    tips: ['Ưu tiên nối liền các vùng đất thành một cụm lớn để nhận nhiều quân tiếp viện nhất mỗi lượt.', 'Hạn chế đánh khi số xúc xắc của mình ít hơn đối thủ.'],
    score: 'Phe chiếm toàn bộ bản đồ sẽ giành chiến thắng.',
    play: [['chiem-lanh-tho', 'Chơi ngay']]
  },
  {
    id: 'hanh-trinh-the-bai', name: 'Hành trình thẻ bài', cover: 'deckrogue', people: '1 người',
    goal: 'Xây dựng bộ bài chiến đấu mạnh mẽ để chinh phục 6 tầng tháp và hạ gục Hỏa Long Cổ Đại.',
    steps: [
      'Chọn lớp nhân vật Hiệp sĩ (mạnh Công/Giáp) hoặc Pháp sư (mạnh Độc/Phép & Rút bài) và độ khó.',
      'Mỗi lượt bạn có 3 Năng lượng và rút 5 lá bài. Quan sát ý định tấn công/phòng thủ hiển thị trên đầu quái để chọn đánh bài hợp lý.',
      'Dùng lá Khiên để chặn sát thương sắp tới, lá Công/Độc/Phép để tiêu diệt kẻ địch, rồi bấm Kết thúc lượt.',
      'Thắng mỗi tầng được chọn thêm 1 trong 3 lá bài thưởng (hoặc bỏ qua để hồi 8 máu); trước tầng Boss có Lửa trại để nghỉ ngơi.'
    ],
    tips: ['Không nhất thiết phải nhặt mọi lá bài thưởng — bộ bài gọn gàng giúp rút lá chủ lực nhanh hơn.', 'Khi thấy quái báo ý định đánh mạnh, ưu tiên dựng đủ Khiên trước.'],
    score: 'Đánh bại Boss tầng 6 để hoàn thành hành trình; lưu tầng cao nhất và số lần phá đảo.',
    play: [['hanh-trinh-the-bai', 'Chơi ngay']]
  },
  {
    id: 'rot-nuoc-phan-mau', name: 'Rót nước phân màu', cover: 'watersort', people: '1 người',
    goal: 'Rót chất lỏng giữa các ống nghiệm sao cho mỗi ống chỉ chứa duy nhất một màu đồng nhất.',
    steps: [
      'Chọn độ khó (Dễ 4 màu, Vừa 7 màu, Khó 9 màu) và màn chơi.',
      'Chạm vào ống nguồn rồi chạm vào ống đích để rót lớp màu trên cùng sang.',
      'Chỉ rót được khi ống đích còn chỗ trống và đang rỗng hoặc có lớp trên cùng trùng màu.',
      'Dùng Đi lại nếu đi nhầm, 💡 Gợi ý để xem nước rót tiếp theo, hoặc +1 Ống phụ (1 lần mỗi màn) khi bị bí.',
      'Bàn hôm nay: cả trang chung một bàn 7 màu. Đi lại và làm lại thoải mái, chỉ tính số bước lúc xong; ít bước hơn xếp trên, bằng bước thì ai nhanh hơn xếp trên.'
    ],
    tips: ['Ưu tiên giải phóng một ống rỗng sớm để có chỗ xoay xở các màu bị kẹt bên dưới.', 'Có thể bật ký hiệu trên màu nếu muốn phân biệt nhanh hơn.'],
    score: 'Lưu từng màn đã qua và số bước ít nhất. Có dùng gợi ý hoặc ống phụ thì vẫn qua màn nhưng không tính kỷ lục.',
    play: [['rot-nuoc-phan-mau', 'Chơi ngay']]
  },
  {
    id: 'giai-cuu-ket-xe', name: 'Giải cứu kẹt xe', cover: 'rushhour', people: '1 người',
    goal: 'Trượt các xe trong bãi đỗ 6×6 để mở lối đưa chiếc xe đỏ thoát ra cổng RA.',
    steps: [
      'Chọn độ khó (Dễ, Vừa, Khó) và một trong 20 màn thử thách.',
      'Kéo trực tiếp từng xe dọc theo chiều thân xe (xe ngang trượt trái/phải, xe dọc trượt lên/xuống).',
      'Mở đường thoáng ở hàng giữa để đưa chiếc xe đỏ chạm cổng RA bên phải.',
      'Dùng nút Hoàn tác hoặc Gợi ý 1 nước (tính đường đi ngắn nhất) khi cần.'
    ],
    tips: ['Quan sát xem chiếc xe nào đang chắn trực tiếp xe đỏ, rồi lần ngược ra xe nào đang chắn nó.', 'Di chuyển ít nước nhất có thể để đạt trọn 3 sao.'],
    score: 'Mỗi màn lưu kỷ lục số nước ít nhất và xếp hạng 1–3 sao. Mỗi lần gợi ý tính thêm một nước.',
    play: [['giai-cuu-ket-xe', 'Chơi ngay']]
  },
  {
    id: 'mat-chuoc-xep-tang', name: 'Mạt chược xếp tầng', cover: 'mahjong', people: '1 người',
    goal: 'Tìm và ghép hết các cặp quân Mạt chược giống nhau đang nằm thoáng trên bàn xếp tầng 3D.',
    steps: [
      'Chọn một trong 3 thế bài: Kim tự tháp (48 quân), Hoa sen (60 quân) hoặc Rồng bay (72 quân).',
      'Một quân được xem là "thoáng" khi không có quân nào ở tầng trên đè lên và trống ít nhất một cạnh trái hoặc phải.',
      'Chạm chọn hai quân thoáng giống hệt nhau để gỡ chúng khỏi bàn.',
      'Dùng Gợi ý, Hoàn tác hoặc Xáo lại các quân còn lại nếu hết nước đi.'
    ],
    tips: ['Ưu tiên gỡ các quân nằm trên tầng cao hoặc đầu hàng dài để nhanh chóng giải phóng nhiều quân bên dưới.', 'Chú ý nếu có 3 quân giống nhau đang mở, hãy chọn cặp giúp mở khóa thêm quân mới.'],
    score: 'Gỡ sạch toàn bộ bàn để thắng; lưu thời gian nhanh nhất cho từng thế bài, mỗi lần gợi ý hoặc xáo bài cộng 15 giây.',
    play: [['mat-chuoc-xep-tang', 'Chơi ngay']]
  },
  {
    id: 'noi-dong-mau', name: 'Nối dòng màu', cover: 'flowfree', people: '1 người',
    goal: 'Nối tất cả các cặp chấm cùng màu thành đường ống không cắt nhau và phủ kín 100% ô trên bàn.',
    steps: [
      'Chọn cỡ bàn (5×5, 6×6 hoặc 7×7) và màn chơi.',
      'Chạm và kéo từ một chấm màu sang chấm cùng màu kia theo đường ngang/dọc.',
      'Kéo đè qua ống màu khác sẽ tự cắt ống đó; kéo ngược lại để rút ngắn ống hiện tại.',
      'Hoàn thành khi mọi cặp màu đều nối thông và không còn ô nào bị bỏ trống.'
    ],
    tips: ['Các chấm nằm sát góc và viền thường chỉ có một đường đi hợp lý — hãy nối chúng trước.', 'Nếu đã nối hết màu mà chưa đạt 100%, hãy uốn lại đường ống để đi qua các ô trống còn sót.'],
    score: 'Lưu các màn đã giải (★) và thời gian nhanh nhất khi không dùng gợi ý.',
    play: [['noi-dong-mau', 'Chơi ngay']]
  },
  {
    id: 'bong-ro', name: 'Bóng rổ ném rổ', cover: 'basketball', people: '1 người',
    goal: 'Vuốt ném bóng theo đường cong vào rổ để ghi thật nhiều điểm.',
    steps: [
      'Chọn chế độ 60 giây ghi điểm, Sinh tồn 3 mạng hoặc Đấu máy 1v1.',
      'Chạm vào quả bóng và vuốt lên về phía rổ (quan sát đường chấm dự đoán) rồi thả tay để ném.',
      'Như thi đấu: đứng trong vạch ném được 2 điểm, lùi ra ngoài vạch được 3 điểm. Chọn chỗ đứng bằng hai nút dưới sân hoặc phím 2, 3.',
      'Bị phạm lỗi lúc ném thì được ném phạt, mỗi quả 1 điểm và đồng hồ dừng: vào rổ được thêm 1 quả, trượt được 2 quả (ngoài vạch 3 quả).',
      'Kiểu vui: bóng lọt thẳng qua lưới không chạm vành sẽ tính là Swish (+2 điểm thưởng). Hai cú Swish liền nhân ×2, từ cú thứ ba nhân ×3.',
      'Kiểu vui: vào rổ 3 quả liên tiếp thì bóng Rực lửa ×2, từ 5 quả là ×3, nhân chung với chuỗi Swish. Ném trượt là mất chuỗi.',
      'Kiểu vui: khi chuỗi tăng cao, rổ sẽ bắt đầu di chuyển ngang và đổi độ cao để tăng thử thách.'
    ],
    tips: ['Góc ném hơi cao sẽ giúp bóng rơi thẳng vào rổ và dễ ăn Swish hơn ném quá thấp.', 'Khi rổ di chuyển, hãy đón đầu hướng đi của rổ một nhịp.'],
    score: 'Lưu kỷ lục riêng cho từng chế độ và từng cách tính điểm.',
    play: [['bong-ro', 'Chơi ngay']]
  },
  {
    id: 'pha-gach', name: 'Phá gạch', cover: 'breakout', people: '1 người',
    goal: 'Điều khiển thanh đỡ hứng bóng phá sạch toàn bộ gạch trên bàn và thu thập vật phẩm tăng sức mạnh.',
    steps: [
      'Chọn chế độ 15 màn vượt ải hoặc Vô tận cùng độ khó.',
      'Chạm/kéo trên sân hoặc dùng phím mũi tên / A–D để di chuyển thanh đỡ; bấm Space hoặc chạm để phóng bóng.',
      'Gạch bạc cần 2 chạm, gạch vàng cần 3 chạm; hứng các viên vật phẩm rơi xuống để nhận Nhân 3 bóng, Bóng lửa xuyên gạch, Thanh đỡ dài, Súng laser hoặc +1 mạng.',
      'Đừng để mất hết bóng xuống đáy màn hình.'
    ],
    tips: ['Đón bóng gần mép thanh đỡ sẽ đánh bóng đi góc nghiêng sâu hơn, dễ lách lên phía trên khối gạch.', 'Khi có Bóng lửa, hãy tận dụng 8 giây xuyên thẳng qua các hàng gạch cứng.'],
    score: 'Lưu điểm cao nhất và số màn đã vượt qua.',
    play: [['pha-gach', 'Chơi ngay']]
  },
  {
    id: 'san-tan-bang', name: 'Sàn tan băng', cover: 'tiles', people: '1–2 người',
    goal: 'Chặn đường đối thủ trước khi băng quanh bạn tan hết.',
    steps: [
      'Chọn đấu máy hoặc hai người cùng thiết bị. Quân xanh đi trước.',
      'Chọn ô có chấm tròn sát quân mình theo hàng ngang hoặc dọc.',
      'Ô vừa rời sẽ chìm vĩnh viễn. Đến lượt mà không còn ô để đi thì thua.'
    ],
    tips: ['Giữ đường về vùng băng rộng.', 'Cắt ngang lối ra khi đối thủ tiến sát góc.'],
    score: 'Mỗi lần di chuyển tính một bước chung cho cả hai người. Mỗi ván có một người thắng.',
    play: [['san-tan-bang', 'Chơi ngay']]
  },
  {
    id: 'ban-bi-sat', name: 'Bắn bi sắt', cover: 'pinball', people: '1 người',
    goal: 'Điều khiển hai cần gạt Flipper giữ viên bi sắt nảy qua các chốt đèn, kích hoạt Đa bóng và ghi điểm kỷ lục.',
    steps: [
      'Chọn bàn chơi Thành phố Neon hoặc Trạm Vũ Trụ.',
      'Giữ rồi thả nút Phóng bi (hoặc phím Space / mũi tên xuống) để bắn bi vào bàn.',
      'Dùng nút Gạt trái / Gạt phải (hoặc phím Z/← và M/→) để hất bi lên các chốt nảy, rãnh V–U–I và bia mục tiêu.',
      'Bắn hạ đủ 3 bia mục tiêu bên hông để kích hoạt chế độ ĐA BÓNG (Multiball) và nhân đôi điểm!',
      'Từ cần trái, bắn bi vào cửa DỐC có mũi tên bên phải để bi chạy vòng trên cao và về lại bên trái: 300 điểm, lên dốc liên tiếp trong 9 giây được nhân tới ×5.'
    ],
    tips: ['Chờ bi lăn xuống gần đầu cần gạt mới bấm để tạo cú bắn mạnh và nhắm góc chính xác.', '5 giây đầu sau khi phóng có Khiên cứu bi tự động nếu bi lọt khe sớm.'],
    score: 'Mỗi lượt chơi gồm 3 viên bi; kỷ lục lưu điểm cao nhất ở từng bàn.',
    play: [['ban-bi-sat', 'Chơi ngay']]
  },
  {
    id: 'giai-o-chu', name: 'Giải ô chữ', cover: 'crossword', people: '1 người',
    goal: 'Dựa vào gợi ý hàng ngang, hàng dọc và các chữ cái giao nhau để điền kín toàn bộ bảng ô chữ tiếng Việt.',
    steps: [
      'Chọn một trong 8 chủ đề (Ẩm thực Việt, Thiên nhiên, Địa danh, Ngày Tết...).',
      'Chạm vào một ô để chọn từ cần giải; chạm lại ô đó để đổi giữa hàng Ngang và hàng Dọc.',
      'Gõ chữ cái trên bàn phím máy tính hoặc bàn phím A–Z trên màn hình (không cần gõ dấu).',
      'Dùng nút Kiểm tra để phát hiện chữ sai hoặc Gợi ý để mở 1 chữ cái khi bị bí. Nút Câu hỏi mở danh sách hàng ngang và hàng dọc.',
      'Chữ đã điền được tự lưu, lần sau mở lại chủ đề đó thì chọn Chơi tiếp.',
      'Ô chữ hôm nay: cả trang chung một bảng, mỗi người một lượt. Bắt đầu với 10 điểm, mỗi ô mở gợi ý mất 1 điểm; bằng điểm thì ai nhanh hơn xếp trên.'
    ],
    tips: ['Giải những từ ngắn và dễ trước để lấy các chữ giao cắt mở đường cho các từ dài.', 'Bấm mũi tên Trước/Sau trên thanh gợi ý để lướt nhanh qua từng hàng chữ.'],
    score: 'Hoàn thành toàn bộ bảng để xem danh sách đáp án đầy đủ dấu tiếng Việt; lưu các chủ đề đã giải (★).',
    play: [['giai-o-chu', 'Chơi ngay']]
  },
  {
    id: 'bau-cua-tom-ca', name: 'Bầu cua tôm cá 3D', cover: 'baucua', people: '1–6 người',
    goal: 'Đoán đúng các linh vật sẽ hiện ra trên 3 viên xúc xắc để ghi nhiều điểm nhất.',
    steps: [
      'Chọn Đấu máy (đua điểm với 3 bạn máy) hoặc Online 2–6 người, rồi chọn chơi 6, 10 hoặc 15 ván.',
      'Mỗi ván bạn có 3 lượt đoán. Chạm vào Bầu, Cua, Tôm, Cá, Gà, Nai; được dồn nhiều lượt vào một linh vật.',
      'Đấu máy: bấm Xóc bát rồi Mở bát. Online: bấm Chốt lượt đoán, đủ người chốt hoặc hết 25 giây thì bát tự mở.',
      'Mỗi lượt đoán được 1 điểm cho mỗi viên xúc xắc ra đúng linh vật đó. Đoán sai không bị trừ điểm.'
    ],
    tips: ['Dồn 3 lượt vào một con thì được nhiều điểm khi trúng, chia ra ba con thì dễ có điểm hơn.', 'Ở chế độ Đấu máy, bật Tự mở bát nếu muốn ván diễn ra nhanh hơn.'],
    score: 'Hết số ván, ai nhiều điểm nhất thì thắng. Kỷ lục trên máy là điểm cao nhất ở mỗi số ván.',
    play: [['bau-cua-tom-ca', 'Chơi ngay']]
  },
  {
    id: 'dua-thuyen-rong', name: 'Đua thuyền rồng', cover: 'dragonboat', people: '1–2 người',
    goal: 'Gõ trống đúng nhịp và lái thuyền khéo léo để về đích 1000m đầu tiên.',
    steps: [
      'Chọn Đua với 3 thuyền máy hoặc 2 người chung máy đối đầu.',
      'Bấm nút Trống (hoặc phím Space / S / K) đúng lúc vòng nhịp chạm tâm để tăng tốc và giữ chuỗi combo.',
      'Chuyển giữa 3 làn sông (A/D, mũi tên trái/phải hoặc nút chạm) để né xoáy nước và đi qua cửa hoa sen tăng tốc.',
      'Thuyền chạm mốc 1000m trước về nhất. Các thuyền còn lại vẫn đua tới đích để xếp đủ hạng.'
    ],
    tips: ['Giữ nhịp gõ Chuẩn liên tiếp sẽ tăng tốc mạnh hơn bấm loạn nhịp.', 'Tránh xoáy nước vì chúng làm tụt tốc và ngắt combo.'],
    score: 'Kỷ lục ghi lại thời gian hoàn thành đường đua 1000m nhanh nhất của bạn, kể cả khi không về nhất.',
    play: [['dua-thuyen-rong', 'Chơi ngay']]
  },
  {
    id: 'co-ganh', name: 'Cờ gánh', cover: 'coganh', people: '1–2 người',
    goal: 'Gánh và vây quân đối phương để đổi màu toàn bộ bàn cờ sang phe mình.',
    steps: [
      'Chọn Đấu máy (Dễ, Vừa, Khó) hoặc 2 người cùng máy, có hoặc không chơi luật thế mở.',
      'Mỗi lượt, chọn một quân của mình và di chuyển theo đường kẻ tới một giao điểm trống liền kề.',
      'Gánh: khi quân bạn đi vào chính giữa hai quân đối phương nằm đối xứng trên cùng một đường thẳng (ngang, dọc hoặc chéo), cả hai quân đó lập tức đổi thành quân của bạn.',
      'Vây (Chẹt): sau khi đi, nhóm quân đối phương bị khóa kín không còn nước đi hợp lệ nào cũng bị đổi phe.',
      'Thế mở: dời một quân ra mà không ăn quân, để lại khe cho đối phương vào gánh, thì đối phương bắt buộc phải vào gánh. Quân phải đi có viền xanh lá.'
    ],
    tips: ['Các giao điểm có đường chéo (góc, tâm và trung điểm cạnh) rất mạnh để tạo thế Gánh kép.', 'Mở một khe để ép đối thủ vào gánh, rồi gánh hoặc vây lại được nhiều quân hơn.'],
    score: 'Ai thu phục toàn bộ quân đối phương (hoặc khiến đối phương hết nước đi) sẽ thắng.',
    play: [['co-ganh', 'Chơi ngay']]
  },
  {
    id: 'rung-chuong-vang', name: 'Rung chuông vàng', cover: 'quiz', people: '1–20 người · Online cùng trả lời 5, 10 hoặc 15 câu',
    goal: 'Trả lời chính xác các câu hỏi kiến thức để trụ lại cuối cùng và rung chuông vàng.',
    steps: [
      'Chọn chế độ Đấu trường 20 thí sinh (loại trực tiếp trong 15 giây mỗi câu) hoặc Leo mốc 15 câu (có 3 quyền trợ giúp 50:50, Hỏi khán giả, Đổi câu).',
      'Chọn chủ đề Tổng hợp hoặc một trong 5 chủ đề riêng: Việt Nam, Khoa học, Địa lý, Văn hóa, Tư duy. Có 300 câu, mỗi chủ đề 60 câu.',
      'Chọn đáp án A, B, C hoặc D (hoặc bấm phím 1–4) trước khi hết giờ.',
      'Đọc phần giải thích ngắn sau mỗi câu để tích lũy thêm kiến thức.'
    ],
    tips: ['Trong Đấu trường, giữ quyền Cứu trợ cho các câu khó ở chặng cuối.', 'Ở chế độ Leo mốc, vượt qua câu 5 và câu 10 sẽ chốt được mốc điểm an toàn.'],
    score: 'Lưu điểm cao nhất và số lần rung chuông vàng thành công của bạn.',
    play: [['rung-chuong-vang', 'Chơi ngay']]
  },
  {
    id: 'chiec-non-ky-dieu', name: 'Chiếc nón kỳ diệu', cover: 'wheel', people: '1–3 người',
    goal: 'Quay chiếc nón để tích lũy điểm thưởng và giải đúng ô chữ bí mật tiếng Việt.',
    steps: [
      'Chọn chế độ Đấu máy, Một mình hoặc 2 người cùng máy.',
      'Bấm Quay nón để nhận mốc điểm (100–1000), Nhân đôi, Thêm lượt hoặc cẩn thận các ô Mất lượt, Chia đôi, Mất điểm.',
      'Chọn một chữ cái A–Z (không cần dấu — hệ thống tự mở toàn bộ chữ có dấu tương ứng). Đúng k chữ được cộng k lần điểm quay.',
      'Khi đã đoán ra đáp án, bấm Giải ô chữ. Chỉ người giải được hoặc mở hết ô chữ giữ điểm vòng đó, những người khác mất điểm vòng.'
    ],
    tips: ['Các chữ cái N, G, H, T, A, O xuất hiện rất nhiều trong cụm từ tiếng Việt.', 'Hãy xem gợi ý chủ đề phía trên ô chữ trước khi đoán.'],
    score: 'Trải qua 3 vòng chơi, người có tổng điểm cao nhất sẽ chiến thắng.',
    play: [['chiec-non-ky-dieu', 'Chơi ngay']]
  },
  {
    id: 'mat-danh', name: 'Mật danh', cover: 'codenames', people: '1–4 người · Online ghế 1–2 đoán, 3–4 gợi ý',
    goal: 'Dựa vào từ gợi ý của Đội trưởng để mở hết toàn bộ thẻ bài đội mình trước đối thủ và tránh thẻ Đen.',
    steps: [
      'Chọn vai trò: Làm Điệp viên (bot làm Đội trưởng gợi ý), Làm Đội trưởng (bạn gợi ý cho bot đoán) hoặc Chuyền máy 2 đội.',
      'Mỗi ván bốc ngẫu nhiên đội đi trước. Bàn có 25 thẻ: 9 thẻ của đội đi trước, 8 thẻ của đội đi sau, 7 Dân thường và 1 Thẻ Đen.',
      'Mỗi lượt, Đội trưởng đưa ra 1 từ gợi ý kèm số lượng thẻ liên quan. Điệp viên lần lượt chọn thẻ khớp với gợi ý đó.',
      'Mở đúng thẻ đội mình được đoán tiếp; mở trúng Dân thường hoặc thẻ địch thì mất lượt; mở trúng Thẻ Đen là thua ngay lập tức.'
    ],
    tips: ['Nếu phân vân ở lượt đoán cuối, bạn có thể bấm Kết thúc lượt để tránh mở nhầm Thẻ Đen.', 'Khi làm Đội trưởng, kiểm tra kỹ xem từ gợi ý có vô tình liên quan đến Thẻ Đen không.'],
    score: 'Đội mở hết toàn bộ thẻ màu của mình trước (hoặc khi đối thủ mở trúng Thẻ Đen) sẽ thắng.',
    play: [['mat-danh', 'Chơi ngay']]
  },
  {
    id: 'meo-no', name: 'Mèo nổ', cover: 'meowboom', people: '2–5 người online · Máy bù đủ 3 ghế',
    goal: 'Sống sót đến cuối cùng bằng cách né hoặc gỡ những lá Mèo Nổ ẩn trong bộ bài.',
    steps: [
      'Chọn số người chơi (3–5 người) và độ khó của bot.',
      'Trong lượt của mình, bạn có thể đánh bao nhiêu lá Chức năng tùy thích (Tiên tri, Xáo bài, Bỏ lượt, Tấn công, Xin bài, hoặc đánh đôi Mèo giống nhau).',
      'Xin bài: đối thủ tự chọn 1 lá đưa cho bạn. Đánh đôi Mèo: bạn cướp ngẫu nhiên 1 lá của đối thủ.',
      'Chặn đòn: ai cũng chặn được lá của người khác, trừ Mèo Nổ và Gỡ Bom. Lá Chặn đòn cũng bị chặn lại được, khi đó lá đầu có hiệu lực trở lại.',
      'Có người đánh bài mà bạn đang giữ Chặn đòn thì bạn được hỏi. Bấm Bỏ qua hết lượt này nếu chỉ muốn được hỏi khi lá liên quan tới bạn.',
      'Kết thúc lượt bằng cách rút 1 lá từ bộ bài (trừ khi bạn dùng Bỏ lượt hoặc Tấn công).',
      'Nếu rút trúng Mèo Nổ, bạn phải dùng lá Gỡ Bom và đặt lại Mèo Nổ vào bất kỳ vị trí nào trong chồng bài; không có Gỡ Bom sẽ bị loại.'
    ],
    tips: ['Dùng Tiên tri để soi 3 lá trên cùng; nếu thấy Mèo Nổ, hãy dùng Xáo bài, Bỏ lượt hoặc Tấn công để đẩy sang người kế tiếp.', 'Bị xin bài thì có thể đưa lá ít quý nhất, nên hãy để dành Chặn đòn cho Tấn công hoặc đôi Mèo.'],
    score: 'Người cuối cùng còn trụ lại trên bàn thắng ván đấu.',
    play: [['meo-no', 'Chơi ngay']]
  },
  {
    id: 'co-tu-dong', name: 'Cờ tự động mini', cover: 'autobattler', people: '1 người',
    goal: 'Mua quân, ghép sao, kích hoạt tộc hệ và sắp xếp đội hình để chiến thắng qua các vòng giao tranh tự động.',
    steps: [
      'Chọn chế độ Chiến dịch 10 vòng hoặc Vô tận và độ khó.',
      'Ở pha Chuẩn bị: mua quân trong cửa hàng, chạm để xếp quân lên 2 hàng dưới của bàn cờ 4×5 hoặc hàng dự bị.',
      'Sở hữu 3 quân giống nhau 1★ sẽ tự động ghép thành 2★ (mạnh vượt trội), và 3 quân 2★ ghép thành 3★.',
      'Kích hoạt mốc 2 hoặc 4 quân cùng tộc hệ (Hiệp sĩ, Cung thủ, Pháp sư, Sát thủ, Thú tộc, Hỏa tộc), rồi bấm Chiến đấu.'
    ],
    tips: ['Giữ mốc 10, 20, 30 vàng để nhận thêm tiền lãi mỗi vòng (+1 đến +3 vàng).', 'Đặt Hiệp sĩ / Thú tộc ở hàng trước chịu đòn, Cung thủ / Pháp sư ở hàng sau gây sát thương.'],
    score: 'Chiến dịch thắng khi vượt qua vòng 10; chế độ Vô tận lưu kỷ lục số vòng trụ vững cao nhất.',
    play: [['co-tu-dong', 'Chơi ngay']]
  },
  {
    id: 'ban-bong-mau', name: 'Bắn bóng màu', cover: 'bubbles', people: '1 người',
    goal: 'Ngắm bắn tạo cụm từ 3 bóng cùng màu trở lên để phá bóng và làm rơi cả chùm bóng treo.',
    steps: [
      'Chọn chế độ Vô tận (chọn độ khó Dễ, Vừa, Khó) hoặc Qua màn (30 màn giải đố chia 3 chặng, có giới hạn phát bắn).',
      'Kéo hoặc chạm vào hướng muốn bắn để ngắm (có đường nét đứt phản xạ vào tường hai bên), rồi thả tay để bắn.',
      'Chạm nút Đổi bóng (hoặc phím Space) để tráo giữa bóng hiện tại và bóng kế tiếp.',
      'Cứ sau chuỗi combo hoặc 12 phát bắn sẽ nhận bóng Cầu Vồng ghép được với mọi màu.'
    ],
    tips: ['Ưu tiên bắn phá cụm bóng ở trên cao để toàn bộ bóng treo phía dưới rơi tự do, ghi điểm cực lớn.', 'Tận dụng cú bắn đập tường để lách vào các khe hẹp.'],
    score: 'Ghi điểm theo số bóng nổ và bóng rơi; giữ không để bóng chạm vạch nguy hiểm phía dưới.',
    play: [['ban-bong-mau', 'Chơi ngay']]
  },
  {
    id: 'giai-tranh-so', name: 'Giải tranh số', cover: 'nonogram', people: '1 người',
    goal: 'Dựa vào các con số gợi ý ở đầu hàng và cột để tô đúng các ô, mở ra bức tranh pixel bí mật.',
    steps: [
      'Chọn cỡ bàn (5×5, 8×8 hoặc 10×10) và chọn một bức tranh hoặc bàn ngẫu nhiên.',
      'Mỗi con số cho biết độ dài một nhóm ô liền nhau cần tô trên hàng/cột đó; nhiều số cách nhau nghĩa là giữa các nhóm có ít nhất 1 ô trống.',
      'Dùng chế độ Tô ô (■) để tô ô đúng và Đánh dấu (✕) để gạch bỏ ô chắc chắn trống (chuột phải trên máy tính đánh dấu nhanh).',
      'Hoàn thành tất cả các ô đúng trước khi hết 3 trái tim.',
      'Tranh hôm nay: cả trang chung một đề 10×10, mỗi người một lượt. Không có tim và gợi ý, tô nhầm thì bấm lại để xóa; ai giải nhanh hơn xếp trên.'
    ],
    tips: ['Bắt đầu từ những hàng hoặc cột có số lớn nhất (ví dụ số 5 trên bàn 5×5 là tô kín cả hàng).', 'Đánh dấu ✕ ngay những ô chắc chắn trống giúp suy luận các hàng giao nhau rất nhanh.'],
    score: 'Hệ thống lưu các bức tranh đã giải xong (★) và thời gian hoàn thành nhanh nhất.',
    play: [['giai-tranh-so', 'Chơi ngay']]
  },
  {
    id: 'bong-ban', name: 'Bóng bàn', cover: 'pingpong', people: '1–2 người',
    goal: 'Đánh bóng vượt qua phòng thủ đối phương để chạm mốc 7 hoặc 11 điểm và hơn 2 điểm.',
    steps: [
      'Chọn kiểu bàn Bóng bàn (vợt trượt ngang, có bóng xoáy và đập mạnh) hoặc Air Hockey (đĩa đẩy tự do trong nửa sân, đưa đĩa vào khung thành).',
      'Bóng bàn có hai luật. Bàn chuẩn: bóng phải nảy trong bàn đối phương, rơi ra ngoài là mất điểm. Bàn có thành: bóng bật vào thành bên.',
      'Chọn Đấu máy hoặc 2 người cùng máy, cùng mốc điểm thắng (7 hoặc 11 điểm).',
      'Kéo trực tiếp trên sân (hỗ trợ cảm ứng đa điểm cho 2 người) hoặc dùng phím A/D và mũi tên trái/phải để điều khiển.',
      'Di chuyển vợt nhanh khi chạm bóng để tạo đường bóng xoáy khó đoán.'
    ],
    tips: ['Ở Bàn chuẩn, đỡ bóng bằng giữa vợt cho an toàn; đỡ bằng mép vợt thì bóng đi sát biên, khó đỡ nhưng dễ ra ngoài.', 'Ở bàn Bóng bàn, vẩy vợt ngang lúc tiếp xúc bóng sẽ bẻ cong quỹ đạo bóng.', 'Ở Air Hockey, giữ đĩa gần khung thành khi phòng thủ và đẩy thẳng nhanh để phản công.'],
    score: 'Bóng bàn: đạt mốc điểm và hơn 2 điểm mới thắng, mỗi người giao 2 quả liên tiếp, hòa sát nút thì đổi giao từng quả. Air Hockey: chạm mốc trước là thắng.',
    play: [['bong-ban', 'Chơi ngay']]
  },
  {
    id: 'golf-mini',
    name: 'Golf mini',
    cover: 'golf',
    people: '1–4 người · 8 sân, 72 hố · Đấu máy & Cùng máy',
    goal: 'Chọn một trong 8 sân rồi đưa bóng vào lỗ với ít gậy nhất qua 3 hoặc 9 hố đầy chướng ngại vật.',
    steps: [
      'Kéo ngược trên sân để ngắm hướng và chỉnh lực đánh (vòng lực đổi màu xanh, vàng, đỏ).',
      'Thả tay để đánh bóng. Tận dụng tường gỗ và cột đàn hồi để đánh bật qua chướng ngại vật.',
      'Tránh bẫy cát (làm bóng chậm lại), hồ nước, dung nham và hố đen (bị phạt +1 gậy và quay lại chỗ cũ).',
      'Một số hố có dốc gió, mặt băng trơn, thanh cản di chuyển, cánh quay và cổng dịch chuyển.',
      'Ô mũi tên vàng tăng tốc bóng. Vùng tím hoặc xoáy nước hút bóng vào tâm, vùng hồng đẩy bóng ra.',
      'Sân Ngẫu nhiên trộn hố từ cả 8 sân, mỗi vòng một khác và không tính kỷ lục.',
      'Kết thúc vòng golf, người có tổng số gậy thấp nhất sẽ chiến thắng.'
    ],
    tips: ['Tự vẽ hố: đặt tường, cát, nước, băng, trụ nảy và cánh quay. Tự đánh vào lỗ một lần là có link đố bạn đánh ít gậy hơn, và chọn được hố đó khi chơi Cùng máy.',
      'Đánh nhẹ tay khi gần lỗ — bóng lăn quá nhanh sẽ trượt qua miệng lỗ.',
      'Hố có cổng dịch chuyển: nhắm vào cổng tím để bóng xuất hiện ở cổng cam bên kia tường. Có hai cặp cổng thì xem số trên cổng.'
    ],
    play: [['golf-mini', 'Mở Golf mini']]
  },
  {
    id:'UNO', name:'UNO', cover:'prism', people:'1–20 người · Đấu máy & Online',
    goal:'Đánh hết bài trước để ăn điểm bài còn lại của cả bàn. Ai chạm 500 điểm trước thì thắng trận.',
    steps:[
      'Mỗi người rút một lá, số lớn nhất được chia bài. Mỗi người nhận 7 lá, lật một lá mở đầu. Người bên trái người chia đi trước.',
      'Tới lượt, đánh một lá cùng màu, cùng số hoặc cùng ký hiệu với lá trên bàn, hoặc đánh lá đổi màu ★.',
      'Không có hoặc không muốn đánh thì rút một lá. Lá vừa rút hợp lệ thì được đánh ngay lá đó, không thì bấm Giữ lá.',
      '+2: người kế tiếp rút 2 lá và mất lượt. ⊘: người kế tiếp mất lượt. ↶: đảo chiều, còn hai người thì tính như ⊘.',
      '★: đánh lúc nào cũng được và chọn màu tiếp theo. +4: chọn màu, người kế tiếp rút 4 lá và mất lượt, nhưng chỉ đúng luật khi bạn không còn lá cùng màu đang chơi.',
      'Bị +4 thì có thể thách đấu và được xem bài người đánh. Họ đánh sai luật thì họ rút 4 lá, bạn đi tiếp. Họ đánh đúng thì bạn rút 6 lá và mất lượt.',
      'Còn hai lá, bấm Hô UNO rồi mới đánh. Quên hô mà bị bắt trước khi người kế tiếp bắt đầu lượt thì rút 2 lá.',
      'Lá cuối là +2 hoặc +4 thì người kế tiếp vẫn phải rút trước khi tính điểm. Hết chồng rút thì trộn lại chồng đã đánh.'
    ],
    figure:<svg viewBox="0 0 210 90">{['#c82348','#1d5fd6','#1d5fd6'].map((fill,i)=><g key={i} transform={'translate('+(i*72+3)+' 4)'}>
      <rect width="60" height="82" rx="9" fill={fill}/><text x="30" y="54" textAnchor="middle" fontSize="34" fill="white">{'55⊘'[i]}</text>
    </g>)}</svg>,
    caption:'5 đỏ, rồi 5 xanh vì cùng số, rồi ⊘ xanh vì cùng màu.',
    extras:[{title:'Đấu đội 2–2',items:[
      ['Chia đội','bốn người, hai người ngồi đối diện là một đội. Ở phòng online, chủ phòng chọn ai cùng đội với mình.'],
      ['Thắng ván','một người hết bài là cả đội thắng, ăn điểm bài của đội kia. Điểm tính chung cho đội.'],
      ['Bỏ trận','có người rời bàn giữa ván thì trận dừng và đội kia thắng.']
    ]},{title:'Ván nhanh',items:[
      ['Chia bài','mỗi người 5 lá, 10 giây mỗi lượt, được cộng dồn +2 và +4.'],
      ['Kết thúc','ai hết bài trước thì thắng. Sau 4 phút chưa ai hết bài thì người còn ít điểm trên tay nhất thắng.']
    ]},{title:'Lá mở đầu',items:[
      ['+2','người đi đầu rút 2 lá và mất lượt.'],
      ['⊘','người đi đầu mất lượt.'],
      ['↶','người chia đi trước, rồi chơi theo chiều ngược lại.'],
      ['★','người đi đầu chọn màu rồi đánh.'],
      ['+4','trả lại bộ bài và lật lá khác.']
    ]},{title:'Chơi với bạn bè',items:[
      ['Luật nhà','chủ phòng bật tắt từng luật trước trận: cộng dồn, chồng lẫn +2 và +4, 7 đổi bài, 0 chuyền bài, chen ngang, rút tới khi đánh được, bắt buộc đánh, không về bằng lá chức năng.'],
      ['Bỏ ván','rời phòng hoặc mất kết nối quá 1 phút khi đang đánh với người khác thì tính là thua ván đó.'],
      ['Người và máy','chung tối đa 20 ghế. Một bộ 108 lá đủ cho 10 người, đông hơn thì trộn thêm bộ.']
    ]}],
    tips:['Giữ ★ cho lúc không ghép được màu hoặc số, nhưng đừng để dồn cuối ván vì mỗi lá tính 50 điểm.'],
    score:'Lá số tính theo số trên lá. +2, ↶, ⊘ là 20 điểm. ★ và +4 là 50 điểm. Người hết bài nhận tổng điểm bài còn lại của cả bàn. Có thể chọn cách tính thứ hai của Mattel: ai còn bài thì tự cộng điểm, có người chạm 500 thì ít điểm nhất thắng. Trò này chưa tính vào bảng xếp hạng.',
    play:[['UNO','Mở UNO']]
  },
  {
    id: 'keo-co', name: 'Kéo co', cover: 'tug', people: '1–8 người',
    goal: 'Bấm KÉO đúng nhịp trống để kéo chiếc khăn qua vạch đội mình.',
    steps: [
      'Vòng vàng thu nhỏ dần theo nhịp. Bấm KÉO đúng lúc vòng chạm mép nút.',
      'Bấm Chuẩn kéo mạnh gấp ba bấm Được. Lỡ nhịp thì không có lực.',
      'Bấm lệch quá xa hoặc bấm loạn sẽ trượt chân và mất luôn nhịp đang tới.',
      'Khăn dịch về phía đội có lực kéo trung bình lớn hơn. Nhịp nhanh dần về cuối hiệp.',
      'Kéo khăn qua vạch là thắng hiệp. Hết 60 giây thì đội đang lợi hơn thắng. Thắng trước 2 hiệp là thắng trận.'
    ],
    figure: <svg viewBox="0 0 220 76" role="img" aria-label="Vòng vàng thu nhỏ dần đến khi chạm nút Kéo" style={{ maxWidth: 360 }}>
      {[34, 27, 20].map((r, i) => <g key={r}>
        <circle cx={38 + i * 72} cy="38" r="18" fill="#c92549" stroke={ink} strokeWidth="2"/>
        <text x={38 + i * 72} y="42" fontSize="10" fontWeight="700" textAnchor="middle" fill="white">KÉO</text>
        <circle cx={38 + i * 72} cy="38" r={r} fill="none" stroke="#f5b800" strokeWidth="4"/>
      </g>)}
    </svg>,
    caption: 'Chờ đến hình thứ ba, khi vòng chạm nút, rồi mới bấm.',
    extras: [{ title: 'Chế độ chơi', items: [
      ['🤖 Đấu máy', 'bạn và 2 đồng đội máy đấu với 3 máy, có ba độ khó. Bạn bấm Chuẩn liên tiếp thì đồng đội kéo đều hơn. Cả đội cùng Chuẩn thì có “Hò dô!”, lực nhân 1,5. Máy tính bấm phím cách.'],
      ['🏆 Giải làng', 'lần lượt gặp 5 đội, đội sau mạnh hơn đội trước. Được thua một trận, thua trận thứ hai là dừng giải.'],
      ['👥 Cùng máy', 'hai người đấu 1 với 1, mỗi người một nút. Máy tính dùng phím A và L.'],
      ['🌐 Chơi online', '2–8 người, mỗi người một máy, chia hai đội tối đa 4 người. Tìm trận nhanh, hoặc tạo phòng rồi gửi mã, link. Đội ít người hơn được máy vào kéo cho bằng. Khăn dịch chậm hơn tay bấm một chút vì phải chờ kết quả của mọi người. Rớt mạng thì máy kéo thay tới hết hiệp, cả đội rời trận thì đội kia thắng.'],
      ['⏱ Hiệp phụ', 'hết giờ mà khăn ở đúng giữa thì kéo thêm tối đa 15 giây, vẫn bằng thì hiệp hòa. Phòng online dừng ở hiệp 5.']
    ] }, { title: 'Sân kéo (Đấu máy, Cùng máy và phòng online)', items: [
      ['🏡 Sân đất', 'chắc chân, luật chuẩn. Giải làng luôn đấu ở sân này.'],
      ['🏖️ Bãi cát', 'chân lún nên cú Được chỉ còn chưa tới một phần ba sức. Phải bấm Chuẩn.'],
      ['🐃 Ruộng bùn', 'khăn nhích chậm hơn. Ai trượt chân thì cả đội bị lôi ngược về phía đối thủ.'],
      ['🧊 Sân băng', 'khăn còn trôi thêm theo đà của nhịp trước, trượt chân cũng bị lôi đi. Dễ thắng nhanh và dễ bị lật ngược.'],
      ['Trong phòng online', 'chủ phòng chọn sân lúc chờ, mọi người đều thấy.']
    ] }, { title: 'Nhịp đặc biệt (Đủ kiểu và Giải làng)', items: [
      ['Nhịp đôi', 'bấm hai lần liền nhau. Cả hai lần đều Chuẩn thì mới được Chuẩn.'],
      ['Nhịp giữ', 'bấm đúng nhịp, giữ một chút rồi thả.'],
      ['Mạnh hơn', 'hai loại nhịp này kéo mạnh gấp rưỡi cho cả hai đội.'],
      ['Bung sức', 'bấm Chuẩn 6 lần thì đầy thanh. Dùng để kéo gấp đôi trong 3 nhịp.']
    ] }],
    tips: ['Nghe tiếng trống và giữ nhịp đều, đừng bấm nhanh.', 'Lỡ một nhịp thì bỏ qua và chờ nhịp sau, bấm vội dễ trượt chân.'],
    score: 'Số trận thắng máy được lưu trên thiết bị theo từng độ khó. Trận online có người thật ở cả hai đội mới tính bảng xếp hạng: thắng 3 điểm, hòa 1 điểm, rời trận giữa chừng tính thua.',
    play: [['keo-co', 'Chơi ngay']]
  },
  {
    id: 'ban-cung', name: 'Bắn cung', cover: 'archery', people: '1–4 người',
    goal: 'Giương cung, canh gió rồi thả tên. Trúng càng gần tâm càng nhiều điểm.',
    steps: [
      'Nhấn giữ trên sân để kéo cung, thanh lực xanh là đã kéo hết.',
      'Vẫn giữ và kéo tay để đưa chấm ngắm tới chỗ muốn bắn. Trên máy tính có thể dùng phím mũi tên và giữ phím Cách.',
      'Thả tay để bắn. Thả khi chưa đủ lực thì chỉ hạ cung, không mất mũi. Muốn thôi thì kéo vào ô Hạ cung rồi thả.',
      'Hai người lần lượt bắn từng mũi, mỗi mũi 20 giây. Đủ 3 mũi mỗi người là hết một hiệp.',
      'Hiệp sau, người đang kém điểm bắn trước.'
    ],
    figure: <svg viewBox="0 0 300 150" role="img" aria-label="Bia mười vòng: vàng 10 và 9, đỏ 8 và 7, xanh 6 và 5, đen 4 và 3, trắng 2 và 1">
      <g stroke="#201d35" strokeWidth="1.500">{['#ffffff','#ffffff','#23212e','#23212e','#39a8ea','#39a8ea','#ee3b42','#ee3b42','#ffd93b','#ffd93b'].map((fill,i) =>
        <circle key={i} cx="80" cy="75" r={(10-i)*6.8} fill={fill} stroke={i===3 ? '#fff' : '#201d35'}/>)}</g>
      {[['#ffd93b','10 – 9'],['#ee3b42','8 – 7'],['#39a8ea','6 – 5'],['#23212e','4 – 3'],['#ffffff','2 – 1']].map(([fill,text],i) => <g key={text}>
        <circle cx="184" cy={19+i*28} r="9" fill={fill} stroke="#8b86a5" strokeWidth="2"/><text x="204" y={25+i*28} fontSize="16" fontWeight="bold" fill="currentColor">{text}</text></g>)}
    </svg>,
    caption: 'Tên chạm vạch thì được tính điểm vòng cao hơn. X là vòng nhỏ giữa tâm, cũng 10 điểm. M là trượt.',
    extras: [{
      title: '🏅 Sự nghiệp',
      items: [
        ['10 chặng', 'Từ sân làng tới chung kết Olympic. Thắng chặng trước mới mở chặng sau, đối thủ mỗi lúc một giỏi.'],
        ['Sao', 'Thắng được 1 sao. Trung bình mỗi mũi từ 8 điểm được 2 sao, từ 9 điểm được 3 sao.']
      ]
    }, {
      title: 'Hai cách tính thắng',
      items: [
        ['Đấu hiệp (Olympic)', 'Ai nhiều điểm hơn trong hiệp được 2 điểm hiệp, hòa mỗi người 1. Chạm 6 điểm trước là thắng.'],
        ['Cộng điểm', 'Bắn 5 hiệp, 15 mũi mỗi người. Tổng điểm cao hơn là thắng.'],
        ['Mũi phân định', 'Sau 5 hiệp vẫn bằng nhau thì mỗi người bắn một mũi. Bằng điểm nữa thì ai gần tâm hơn thắng.']
      ]
    }, {
      title: 'Đấu đội 2 – 2 online',
      items: [
        ['Lượt bắn', 'Hai đội lần lượt bắn từng mũi, hai đồng đội thay phiên nhau. Mỗi hiệp mỗi đội 4 mũi.'],
        ['Tính thắng', 'Đấu hiệp chạm 5 điểm là thắng, Cộng điểm bắn đủ 16 mũi mỗi đội. Sau 4 hiệp vẫn hòa thì mỗi người bắn một mũi phân định.'],
        ['Thiếu người', 'Chủ phòng bấm bắt đầu thì máy ngồi vào chỗ trống. Ai rời giữa trận tính thua và máy bắn thay.']
      ]
    }, {
      title: 'Bốn cự ly',
      items: [
        ['18 m', 'Trong nhà, không có gió, hợp để làm quen.'],
        ['50 m và 70 m', 'Ngoài trời, có gió. Sân 70 m gió mạnh hơn và tay rung hơn.'],
        ['Bia chạy', 'Bia chạy qua lại, phải ngắm đón trước hướng chạy.']
      ]
    }],
    tips: ['Gió thổi sang phải thì ngắm lệch sang trái, gió càng mạnh lệch càng nhiều.', 'Kéo hết cung rồi chờ khoảng một giây cho tay vững. Giữ quá lâu tay sẽ mỏi và rung mạnh.'],
    score: 'Tính điểm một mình tối đa 150, thành tích tốt nhất ở mỗi cự ly lên bảng Kỷ lục chung. Trận online thắng được 3 điểm xếp hạng, đấu đội cần có người thật ở cả hai bên. Rời giữa trận hoặc bỏ lỡ 3 mũi liền tính thua. Mẫu cung và tên ở Cửa hàng chỉ để đẹp, không bắn mạnh hơn.',
    play: [['ban-cung', 'Chơi ngay']]
  },
  {
    id: 'bowling', name: 'Bowling', cover: 'bowling', people: '1–4 người',
    goal: 'Lăn bóng đổ càng nhiều ky càng tốt. Hết số lượt, ai nhiều điểm hơn thì thắng.',
    steps: [
      'Cầm quả bóng kéo ngang để chọn chỗ đứng, kéo phía trên đường băng để xoay hướng ngắm.',
      'Để ném: cầm bóng kéo lùi xuống lấy đà, rồi vung lên dọc theo đường chấm tím và buông tay. Vung càng nhanh bóng càng mạnh, vung lệch thì bóng lệch theo.',
      'Vung tay theo đường cong thì bóng xoáy về phía đó ở cuối đường. Vung quá mạnh thì khó giữ hướng.',
      'Mỗi lượt có 10 ky và được ném tối đa hai lần. Đổ hết ngay lần đầu là strike, hết sau lần hai là spare.'
    ],
    figure: <svg viewBox="0 0 240 104" role="img" aria-label="Mười ky xếp thành tam giác, đánh số từ 1 tới 10. Ky 1 ở gần người ném nhất.">
      <rect x="4" y="4" width="232" height="96" rx="10" fill="#e9b877"/>
      {[[1, 120, 86], [2, 103, 62], [3, 137, 62], [4, 86, 40], [5, 120, 40], [6, 154, 40], [7, 69, 18], [8, 103, 18], [9, 137, 18], [10, 171, 18]].map(([n, x, y]) => <g key={n}>
        <circle cx={x} cy={y} r="10.500" fill="#fffdf6" stroke="#e0325c" strokeWidth="2.500"/><text x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#201d35">{n}</text></g>)}
      <path d="M176 98Q160 92 134 78" fill="none" stroke="#7444eb" strokeWidth="4" strokeDasharray="2 7" strokeLinecap="round"/>
    </svg>,
    caption: 'Ky số 1 ở gần bạn nhất. Cho bóng vào khe giữa ky 1 và ky 3 thì dễ strike nhất.',
    extras: [{
      title: 'Cách tính điểm',
      items: [
        ['Thường', 'Mỗi ky đổ được 1 điểm.'],
        ['Spare ( / )', 'Được 10 điểm, cộng số ky của lần ném kế tiếp.'],
        ['Strike ( X )', 'Được 10 điểm, cộng số ky của hai lần ném kế tiếp. Lượt đó không ném lần hai.'],
        ['Lượt cuối', 'Strike hoặc spare ở lượt cuối thì được ném thêm, tối đa ba lần. Toàn strike ở ván 10 lượt được 300 điểm.']
      ]
    }, {
      title: 'Chế độ chơi',
      items: [
        ['🎯 Một mình', 'Phá kỷ lục ở ván 10, 5 hoặc 3 lượt. Điểm được đưa lên bảng kỷ lục chung.'],
        ['🤖 Đấu máy', 'Ba mức Dễ, Vừa, Khó. Mỗi ván đổi người ném trước.'],
        ['👥 Cùng máy', '2–4 người chuyền tay nhau trên một máy.'],
        ['🧩 Thử thách', '12 thế ky khó, phải dọn hết trong một lần ném. Có ba lần thử, xong lần đầu được 3 sao.'],
        ['🧹 Dọn ky lẻ', 'Thế ky ngẫu nhiên, mỗi thế ném một lần, trượt ba lần là hết ván. Dọn liền mạch được thưởng thêm điểm, thế ky càng lúc càng khó.'],
        ['🌐 Chơi online', '2–4 người, tìm trận hoặc gửi mã phòng. Chủ phòng được bắt đầu sớm khi có từ 2 người. Quá giờ mất lần ném, bỏ lỡ 3 lần liền thì mất ghế.']
      ]
    }],
    tips: [
      'Chưa quen thì vung thật thẳng, lực vừa phải, ngắm lệch khỏi ky 1 một chút.',
      'Không tiện vung tay thì mở Chỉnh bằng thanh trượt và nút ở dưới đường băng: giữ nút lấy đà, thả khi lực vào vùng xanh.',
      'Còn ky ở góc phải thì đứng lệch trái ném chéo sang, và ngược lại.',
      'Máy tính: phím mũi tên đổi hướng, A và D đổi chỗ đứng, Q và E đổi độ xoáy, giữ phím cách để ném.'
    ],
    score: 'Thắng trong phòng online được 3 điểm, hòa ở vị trí đầu 1 điểm. Ván đấu máy và chơi cùng máy không tính vào bảng xếp hạng.',
    play: [['bowling', 'Chơi ngay']]
  },
  {
    id: 'ban-bi', name: 'Bắn bi', cover: 'marbles', people: '1–2 người',
    goal: 'Canh góc và lực để bắn bi mục tiêu văng ra khỏi vòng phấn trắng.',
    steps: [
      'Khi bi cái chưa nằm trên sân, chạm vào vòng nét đứt bên ngoài để chọn góc đặt bi.',
      'Nhấn giữ và kéo ngược từ bi cái để chỉnh hướng cùng lực bắn (hoặc dùng phím mũi tên + Cách), rồi thả tay.',
      'Đẩy được bi mục tiêu văng ra khỏi vòng phấn là ăn bi và được bắn tiếp ngay.',
      'Bắn trượt hoặc để bi cái dừng lại trong vòng (khi bật luật Chết vòng) sẽ đổi lượt cho đối thủ.',
      'Trong chế độ đối kháng, ai ăn quá nửa số bi trước (5/9, 6/11 hoặc 7/13) hoặc nhiều bi hơn khi dọn sạch vòng sẽ thắng.',
      'Bộ bi Ringer xếp 13 viên hình chữ thập như giải quốc tế. Ăn bi thì bắn tiếp từ chỗ bi cái dừng, trượt thì nhặt bi cái lên và nhường lượt. Không phạt chết vòng.'
    ],
    figure: <MarblesRing/>,
    caption: 'Kéo ngược từ bi cái xanh để đẩy các viên bi màu văng khỏi vòng phấn trắng.',
    extras: [{
      title: 'Chế độ chơi & Vượt màn',
      items: [
        ['🤖 Đấu máy & 👥 Cùng máy', 'Chơi với máy 3 mức độ hoặc hai người luân phiên trên cùng thiết bị.'],
        ['⭐ Vượt màn (35 màn)', 'Thử thách dọn sạch sân với gạch chắn và bãi cát trong giới hạn lượt để nhận sao và mở khóa Bi cái mới.'],
        ['📅 Màn mỗi ngày', 'Mỗi ngày một sân mới, ai cũng gặp cùng một màn. Chơi lại bao nhiêu lần cũng được, máy giữ kết quả tốt nhất của bạn.'],
        ['🌐 Phòng online', 'Tìm trận nhanh, tạo phòng riêng 6 số hoặc gửi link/mã QR cho bạn bè. Chỉ ván online giữa hai người khác nhau mới tính điểm xếp hạng.']
      ]
    }],
    tips: [
      'Đánh thẳng tâm viên bi mục tiêu gần mép vòng sẽ giúp bi mục tiêu bay vọt ra ngoài còn bi cái đứng lại an toàn.',
      'Ở màn có bãi cát, bi giảm tốc rất nhanh nên hãy kéo lực mạnh hơn bình thường.'
    ],
    score: 'Thắng phòng online được 3 điểm, hòa 1 điểm, thua 0 điểm. Rời giữa ván sau lượt đầu hoặc im lặng quá 2 phút tính thua.',
    play: [['ban-bi', 'Chơi ngay']]
  },
  {
    id: 'duoi-hinh-bat-chu', name: 'Đuổi hình bắt chữ', cover: 'rebus', people: '1–8 người',
    goal: 'Nhìn hình, đọc tên từng vật rồi ghép lại thành từ, cụm từ, thành ngữ hoặc tục ngữ.',
    steps: [
      'Nhìn từ trái sang phải và gọi tên từng hình. Một hình có thể đọc theo nhiều cách, ví dụ hình con heo là “heo” hoặc “lợn”.',
      'Ghép các tiếng lại, kể cả khi chúng chỉ đồng âm. Hình cá và hình heo ghép thành “cá heo”.',
      'Bấm các mảnh bên dưới để xếp vào ô, bấm ô đã xếp để lấy ra. Đủ ô là máy tự chấm.',
      'Bạn cũng có thể gõ đáp án. Không cần viết hoa, bỏ dấu cũng được.',
      'Có câu là một bức tranh. Hãy tả lại chuyện đang xảy ra trong tranh để tìm thành ngữ.'
    ],
    figure: <svg viewBox="0 0 260 130" role="img" aria-label="Hình cá cộng hình heo thành cá heo" style={{ maxWidth: 360 }}>
      <rect width="260" height="130" rx="12" fill="#fff6d6" stroke={ink} strokeWidth="2.5"/>
      <g textAnchor="middle" fill={ink} fontWeight="700"><text x="76" y="64" fontSize="46">🐟</text><text x="130" y="60" fontSize="30">+</text><text x="184" y="64" fontSize="46">🐷</text>
        <text x="76" y="104" fontSize="20">cá</text><text x="130" y="104" fontSize="20">→</text><text x="184" y="104" fontSize="20">heo</text></g>
    </svg>,
    caption: 'Cá + heo = cá heo, loài vật thông minh ở biển.',
    extras: [
      { title: 'Bốn cách chơi', items: [
        ['Vượt ải', 'Có 240 câu chia ba bậc Dễ, Vừa, Khó. Luôn có 3 câu chưa giải được mở sẵn, nên bí câu này thì làm câu khác.'],
        ['Tính giờ', 'Bắt đầu với 90 giây. Đúng cộng 6 giây, bỏ qua mất 5 giây. Đúng liên tiếp được cộng thêm điểm.'],
        ['Phòng online', 'Từ 2 đến 8 người cùng nhìn một hình. Chủ phòng chọn số câu, thời gian, độ khó, rồi gửi link hoặc mã 6 số.'],
        ['Mỗi ngày', 'Năm câu giống nhau cho mọi người, mỗi người một lượt. Mỗi câu đoán được 3 lần, đúng ngay được 10 điểm, sau đó 7 rồi 4 điểm. Có xếp hạng riêng từng ngày.']
      ] },
      { title: 'Gợi ý khi Vượt ải', items: [
        ['💡 Nghĩa', 'Cho biết ý nghĩa của đáp án.'],
        ['🔓 Mở ô', 'Điền sẵn một ô đúng.'],
        ['🧹 Bớt mảnh', 'Bỏ những mảnh không có trong đáp án.'],
        ['🏳️ Đáp án', 'Hiện đáp án, nhưng câu đó được 0 sao.']
      ] },
      { title: 'Ký hiệu trong hình', items: [
        ['≈ và =', 'Dấu ≈ thường đọc là “như”, dấu = đọc là “là” hoặc “thì”.'],
        ['Mũi tên', 'Chỉ hướng hoặc hành động như lên, xuống, đến, về, qua.'],
        ['Ô có dấu ?', 'Tiếng không vẽ được, bạn tự suy ra từ các tiếng còn lại.']
      ] }
    ],
    tips: ['Đếm số ô để biết đáp án có mấy tiếng.', 'Thử đọc to các tiếng, tai thường nhận ra cụm từ nhanh hơn mắt.', 'Bậc Khó toàn thành ngữ, tục ngữ và lời ăn tiếng nói quen thuộc.'],
    score: 'Vượt ải: mỗi câu tối đa 3 sao, mỗi gợi ý mất 1 sao, giải được thì luôn có ít nhất 1 sao. Phòng online: đúng được 5 điểm cộng tối đa 5 điểm theo thời gian còn lại, đoán sai không bị trừ. Chỉ phòng online được tính vào bảng xếp hạng, rời giữa ván tính là thua.',
    play: [['duoi-hinh-bat-chu', 'Chơi ngay']]
  },
  {
    id: 'dat-bom', name: 'Đặt bom mê cung', cover: 'bomb', people: '1–4 người, online hoặc cùng máy',
    goal: 'Dùng bom hạ hết đối thủ và là người sống sót cuối cùng.',
    steps: [
      'Người chơi 1 đi bằng W A S D và đặt bom bằng Space. Người chơi 2 dùng phím mũi tên và Enter. Chơi một mình thì dùng bộ phím nào cũng được.',
      'Bom nổ sau khoảng 2,4 giây, lửa lan theo hình chữ thập. Đặt xong hãy chạy ra chỗ khuất.',
      'Lửa phá thùng gỗ và có thể làm rơi vật phẩm. Cột cứng chặn được lửa.',
      'Dính lửa là bị loại, kể cả lửa từ bom của bạn. Lửa chạm quả bom khác thì quả đó nổ ngay.',
      'Sau 2 phút, tường rơi dần từ ngoài vào giữa. Ô sắp có tường rơi nhấp nháy đỏ.',
      'Chơi online: tạo phòng, gửi link hoặc mã 6 số cho bạn bè, tối đa 4 người. Chủ phòng nên giữ trang mở vì trận chạy trên máy chủ phòng. Rời giữa trận với người khác thì tính là thua.'
    ],
    figure: <Grid rows={['..F..','.#F#.','FFBFC','.#F#.','..F..']} label="Lửa lan bốn hướng từ quả bom" draw={c => <>
      {square({F:'#ffb52e',B:'#ffb52e','#':'#8b7bd8',C:'#e5a35a'}[c] || '#a5e07a')}
      {c==='B' && <circle cx="12" cy="12" r="8" fill={ink}/>}
      {c==='C' && <path d="M6 6L18 18M18 6L6 18" stroke={ink} strokeWidth="2"/>}
    </>}/>,
    caption: 'Lửa lan từ quả bom theo bốn hướng và phá thùng gỗ. Đứng chéo sau cột tím là an toàn.',
    extras: [
      { title: 'Chế độ chơi', items: [
        ['🤖 Đấu máy', 'từ 1 đến 3 máy, ai nấy đánh.'],
        ['🤝 Đội 2–2', 'bạn và một máy đấu với hai máy, hoặc chơi online: mỗi người tự chọn đội xanh hay đỏ, thiếu người thì máy vào thay. Bom của bạn không làm đồng đội bị thương, nhưng vẫn làm bạn bị thương.'],
        ['👹 Phiêu lưu', 'hạ hết quái vật để qua màn. Dơi bay qua được thùng, người đá và rồng phải trúng bom nhiều lần.'],
        ['👥 Cùng máy', 'hai người trên một bàn phím, có thể thêm máy hoặc cùng đội đấu 2 máy.']
      ] },
      { title: 'Luật riêng của từng bản đồ', items: [
        ['🍭 Vườn kẹo', 'bước vào cổng dịch chuyển là sang cổng bên kia.'],
        ['❄️ Băng tuyết', 'mặt băng trơn nên đi quá đà, bù lại ai cũng đẩy được bom.'],
        ['🌋 Núi lửa', 'dung nham lan dần. Ô sắp bị phủ được báo trước vài giây.'],
        ['🌊 Tàu ngầm', 'cứ 5 giây một đợt nước đẩy mọi quả bom trôi tới vật cản. Mũi tên cạnh điểm số chỉ hướng đợt kế tiếp.'],
        ['👻 Nhà ma', 'thùng ma hiện ra ở ô trống, ô sáng tím là sắp có thùng. Thùng không đè lên người, bom hay vật phẩm.']
      ] },
      { title: 'Vật phẩm', items: [
        ['🔥 💣 👟', 'lửa dài hơn, đặt được nhiều bom hơn, chạy nhanh hơn.'],
        ['🛡️ Khiên', 'đỡ một lần dính lửa.'],
        ['🥾 Giày đá', 'đi vào quả bom để đá nó trượt đi.'],
        ['⚡ Xuyên', 'lửa đi xuyên qua thùng gỗ.'],
        ['⏰ Đóng băng', 'mọi đối thủ đứng yên 2,5 giây.']
      ] }
    ],
    tips: ['Luôn nhìn đường thoát trước khi đặt bom.', 'Đặt bom ở miệng ngõ cụt để nhốt đối thủ.', 'Có 🥾 thì đi thẳng vào quả bom để đá nó trượt đi.'],
    score: 'Mỗi ván thắng được một sao. Đủ số sao đã chọn là thắng cả trận. Số trận thắng máy được lưu trên thiết bị theo từng độ khó, chưa tính vào bảng xếp hạng.',
    play: [['dat-bom', 'Chơi ngay']]
  },
  {
    id: 'ban-ga', name: 'Bắn gà vũ trụ', cover: 'chicken', people: '1–2 người, cùng máy hoặc online',
    goal: 'Lái tàu bắn tan đàn gà vũ trụ trước khi hết mạng.',
    steps: [
      'Máy tính: bay bằng W A S D hoặc phím mũi tên, giữ Space để bắn, E để phóng tên lửa. Dùng chuột thì tàu đi theo con trỏ, giữ chuột trái để bắn, chuột phải phóng tên lửa.',
      'Điện thoại: kéo ngón tay ở bất cứ đâu trên bàn chơi, tàu đi theo và tự bắn. Bấm nút 🚀 để phóng tên lửa.',
      'Tránh trứng gà thả xuống và đừng đâm vào gà hay thiên thạch. Mỗi lần trúng mất một mạng và giảm một nấc sức mạnh.',
      'Nhặt đùi gà rơi ra. Cứ 25 đùi gà được một tên lửa: nổ giữa màn hình, xóa hết trứng và làm đau cả đàn gà.',
      'Hộp quà cho loại súng khác. Trúng loại đang dùng hoặc hộp mũi tên vàng thì súng mạnh thêm một nấc.',
      'Cứ năm đợt gặp một trùm. Chiến dịch có 25 đợt qua năm vùng, Vô tận thì khó dần cho đến khi hết mạng. Tuần này có một luật riêng, đổi mỗi tuần, chơi một mình hoặc hai người.',
      'Hai người thì chung điểm. Ai hết mạng được cứu khi đồng đội qua đợt.',
      'Chơi online: tìm trận nhanh, hoặc tạo phòng rồi gửi link, mã 6 số. Chủ phòng nên giữ trang mở vì trận chạy trên máy chủ phòng.'
    ],
    figure: <Grid rows={['g.g.g','.g.g.','e...e','..s..']} label="Tàu ở dưới bắn lên đàn gà" draw={c => <>
      {square('#232a6b')}
      {c==='g' && <text x="12" y="18" textAnchor="middle" fontSize="16">🐔</text>}
      {c==='e' && <ellipse cx="12" cy="12" rx="4.5" ry="6" fill="#fff" stroke={ink} strokeWidth="1.5"/>}
      {c==='s' && <path d="M12 3l4 9 5 6v3l-9-2-9 2v-3l5-6z" fill="#7fc0ff" stroke={ink} strokeWidth="1.5"/>}
    </>}/>,
    caption: 'Tàu ở dưới, đàn gà ở trên thả trứng xuống. Len vào khoảng trống giữa các quả trứng.',
    extras: [{ title: 'Ba loại súng', items: [
      ['🔹 Súng ion', 'Bắn thẳng và nhanh.'], ['✳️ Súng chùm', 'Tỏa rộng, hợp khi gà bay khắp nơi.'], ['⚡ Tia xuyên', 'Bắn chậm nhưng xuyên qua cả hàng gà.']] },
    { title: '🔧 Xưởng tàu', items: [
      ['Cách nâng cấp', 'Đùi gà nhặt được trong ván được cộng vào kho. Mở Xưởng tàu ở màn hình bắt đầu để mua, mỗi món có ba bậc giá 80, 200 và 450 đùi gà.'],
      ['❤️ Vỏ tàu', 'Được che chắn lâu hơn khi hồi sinh, bậc 2 và 3 thêm 1 mạng.'],
      ['🔫 Nòng súng', 'Vào ván với súng mạnh sẵn, trúng đạn vẫn giữ một phần.'],
      ['🚀 Khoang tên lửa', 'Mỗi bậc thêm 1 tên lửa đầu ván.'],
      ['🧲 Nam châm', 'Hút đùi gà và quà từ xa hơn.'],
      ['Chơi online', 'Không dùng nâng cấp, để hai người ngang sức.']] }],
    tips: ['Hạ gà liên tiếp để nhân điểm, trúng đòn là mất chuỗi.', 'Để dành tên lửa cho trùm hoặc lúc trứng phủ kín màn hình.', 'Gà đeo khăn xanh, khăn đỏ thì trâu hơn. Gà đội mũ kính thả trứng nổ.', 'Có đợt gà lao thẳng vào chỗ bạn đứng, thấy gà tách đàn là né ngay.'],
    score: 'Ván một mình và ván online được ghi vào bảng xếp hạng khi qua ít nhất một đợt. Phá đảo Chiến dịch hoặc qua 10 đợt Vô tận tính là thắng. Ván cùng máy chỉ lưu kỷ lục trên thiết bị.',
    play: [['ban-ga', 'Chơi ngay']]
  },
  {
    id: 'ran-san-moi', name: 'Rắn săn mồi online', cover: 'snake', people: '1–16 người',
    goal: 'Ăn mồi và hạ gục đối thủ để trở thành chú rắn dài nhất, ghi điểm cao nhất hoặc sống sót cuối cùng trong đấu trường.',
    steps: [
      'Di chuyển chuột, dùng phím mũi tên / WASD hoặc kéo cần điều khiển cảm ứng để đổi hướng cho rắn.',
      'Giữ chuột trái, phím Space hoặc nút Tăng tốc để bứt tốc vượt mặt đối thủ. Tăng tốc sẽ tiêu hao nhẹ chiều dài và thả ra các hạt năng lượng phía sau.',
      'Ăn các hạt mồi phát sáng và vật phẩm đặc biệt rải khắp đấu trường để tăng chiều dài và điểm số.',
      'Tránh đâm đầu vào thân rắn khác hoặc tường biên đấu trường. Nếu đối thủ đâm vào thân bạn, họ sẽ bị hạ và biến thành dải mồi khổng lồ sáng rực để bạn ăn ngay!'
    ],
    figure: <SnakeFigure/>,
    caption: 'Lách đầu cắt ngang đường đối thủ để hạ gục và ăn trọn dải mồi rơi ra.',
    extras: [
      { title: 'Năm luật chơi', items: [
        ['♾️ Vô tận (Endless)', 'Chơi tự do không giới hạn thời gian, ăn mồi và phá kỷ lục điểm số cùng chiều dài.'],
        ['🔥 Sinh tồn vòng bo (Battle Royale)', 'Vòng an toàn thu hẹp dần theo thời gian. Ra ngoài vòng đỏ sẽ mất chiều dài nhanh chóng — người sống sót cuối cùng chiến thắng.'],
        ['⏱️ Đua điểm 3 phút (Timed)', 'Tất cả cùng tranh tài trong 3 phút; hết giờ ai có điểm cao nhất sẽ giành ngôi vô địch, bằng nhau hoàn toàn thì hòa. Chơi online, bị hạ thì hồi sinh và giữ lại nửa số điểm.'],
        ['🤝 Đấu đội', 'Đội Xanh gặp đội Đỏ trong 3 phút, cộng điểm của cả đội. Bị hạ thì hồi sinh và giữ nguyên điểm, chạm đồng đội thì không sao. Chơi online cần ít nhất 2 người, mỗi đội tối đa 4 người, đổi đội được ở phòng chờ.'],
        ['👑 Giữ vương miện (chỉ đấu máy)', 'Nhặt vương miện rồi giữ cho đủ 45 giây. Bị hạ thì vương miện rơi ra cho rắn khác nhặt.']
      ] },
      { title: 'Bốn sân đấu', items: [
        ['🌌 Sân trống', 'Chỉ cần tránh tường và rắn khác.'],
        ['🪨 Bãi đá', 'Đá nằm rải khắp sân, đâm đầu vào là thua.'],
        ['🧊 Băng trơn', 'Rẽ là trượt dài theo hướng cũ, phải bẻ lái sớm.'],
        ['🌀 Cổng dịch chuyển', 'Chui vào một cổng thì ra ở cổng phía đối diện. Vòng bo thu qua cổng nào thì cổng đó đóng.'],
        ['Trong phòng online', 'Chủ phòng đổi sân lúc chờ, mọi người đều thấy.']
      ] },
      { title: 'Vật phẩm trên bản đồ', items: [
        ['🧲 Nam châm', 'Tự động hút toàn bộ hạt mồi xung quanh trong bán kính rộng.'],
        ['🛡️ Khiên bảo vệ', 'Chặn va chạm nguy hiểm trong thời gian ngắn, giúp bạn tự tin lao vào tranh mồi.'],
        ['✨ x2 Điểm', 'Nhân đôi toàn bộ điểm nhận được từ ăn mồi và hạ gục đối thủ.'],
        ['⚡ Turbo', 'Tăng tốc tối đa miễn phí mà không bị tiêu hao chiều dài.']
      ] },
      { title: 'Phòng Online', items: [
        ['Tìm trận nhanh', 'Tự động ghép vào phòng công khai đang chờ hoặc mở phòng mới.'],
        ['Tạo phòng & Mã 6 số', 'Tạo phòng công khai hoặc riêng tư, bật/tắt rắn máy và gửi mã 6 số hoặc link mời cho bạn bè cùng vào đấu.']
      ] }
    ],
    tips: ['Phòng online ít rắn thì sân nhỏ lại để dễ gặp nhau, đông thì sân lớn dần. Rắn máy cũng được tính.',
      'Dùng Tăng tốc đúng lúc để cắt đầu đối thủ, đừng giữ liên tục khi thân còn ngắn.',
      'Khi thấy rắn lớn bị hạ, bật Khiên hoặc Nam châm để gom dải xác rắn an toàn.',
      'Trong chế độ Sinh tồn vòng bo, luôn để ý bản đồ nhỏ ở góc trái dưới để di chuyển sớm vào vùng an toàn.'
    ],
    score: 'Điểm tăng khi ăn mồi, ăn xác rắn và hạ gục đối thủ (có nhân combo khi hạ liên tiếp). Cả trận Đấu máy và Phòng Online đều được lưu lên bảng xếp hạng.',
    play: [['ran-san-moi', 'Chơi ngay']]
  },
  {
    id: '2048', name: '2048', cover: 'stars', people: '1 người',
    goal: 'Gộp hai ô 1024 để tạo ô 2048. Sau khi thắng, bạn có thể chơi tiếp để phá kỷ lục.',
    steps: [
      'Vuốt hoặc kéo trên bàn, dùng phím mũi tên, WASD hay các nút hướng để dồn tất cả các ô về một phía.',
      'Hai số bằng nhau chạm nhau sẽ cộng lại. Mỗi ô chỉ gộp một lần mỗi lượt. Sau khi bàn thay đổi, một ô 2 hoặc 4 xuất hiện.',
      'Gộp ít nhất hai cặp trong một lượt để nhận một sao. Khi đủ 3 sao, bấm Dùng sao để xóa một ô có giá trị nhỏ nhất.',
      'Khi hết hướng đi và không đủ sao, ván kết thúc. Bạn có thể hoàn tác một bước hoặc bắt đầu ván mới.'
    ],
    figure: <Grid rows={['2222','44  ']} label="Trước và sau khi vuốt trái" draw={c => <>
      {square(c==='4'?'#ffda50':c==='2'?'#92efd7':'#eee6ff')}
      <text x="12" y="17" fontSize="15" textAnchor="middle" fill={ink}>{c}</text>
    </>}/>,
    caption: 'Vuốt trái để gộp bốn ô 2 thành hai ô 4. Bạn nhận 8 điểm và 1 sao trước khi ô mới xuất hiện.',
    extras: [{ title: 'Các chế độ', items: [
      ['Cổ điển 4×4', 'bàn chuẩn của trò 2048, đích 2048.'],
      ['4×5 Mở rộng', 'thêm một hàng nên dễ thở hơn, đích 2048.'],
      ['Bàn 5×5', 'rộng hơn, đích 4096.'],
      ['3 phút', 'ghi càng nhiều điểm càng tốt, có ô 512 là thắng.'],
      ['Đếm lượt', 'tạo ô 128 trong 95 lượt, 256 trong 190 lượt hoặc 512 trong 370 lượt.']
    ] }],
    tips: ['Giữ số lớn nhất ở một góc.', 'Dùng sao trước khi gộp nhiều cặp nếu đã đủ 3 sao.'],
    score: 'Điểm tăng bằng tổng các số vừa tạo khi gộp. Trình duyệt tự lưu ván và kỷ lục của từng chế độ trên thiết bị này. Ván thắng được cộng điểm vào bảng xếp hạng chung.',
    play: [['2048','Chơi ngay']]
  },
  {
    id:'co-ty-phu',name:'Cờ tỷ phú',cover:'typhu',people:'1–10 người',
    goal:'Mua đất, xây nhà và thu tiền thuê trên bản đồ bạn chọn. Người cuối cùng chưa phá sản là người thắng.',
    steps:[
      'Chọn Đấu máy, Cùng máy hoặc Online rồi chọn số người. Bàn 2–4 người có 40 ô. Từ 5 đến 10 người, bàn lần lượt có 52, 56, 60, 64, 72 và 80 ô. Phòng thiếu người thì chủ phòng thêm máy.',
      'Chọn luật Chơi nhanh hoặc Cổ điển. Luật Cổ điển: phải đủ nhóm màu mới được xây, tiền thuê không tăng theo vòng và không bán đất cho ngân hàng, chỉ thế chấp. Các mục dưới đây về tăng tiền thuê, xây khi về lại đất mình và bán đất là của luật Chơi nhanh.',
      'Chọn một trong bốn bản đồ: Dọc miền Việt, Miền Tây, Tây Nguyên hoặc Vòng quanh thế giới. Tên đất và cảnh vật đổi theo, còn giá và luật giống nhau.',
      'Bật Mua lại đất thì sau khi trả tiền thuê, bạn được mua luôn lô đó của đối thủ với giá gấp đôi tiền đất cộng tiền nhà. Đất có khách sạn hoặc đang thế chấp thì không mua lại được. Luật này không dùng với Cổ điển.',
      'Vốn đầu từ 2.500 đến 3.200 xu tùy cỡ bàn. Gieo hai xúc xắc rồi đi theo chiều kim đồng hồ. Đi tiến qua hoặc đến Xuất phát nhận 800 xu, kể cả khi đi bằng thẻ. Gieo đôi được đi tiếp, ba lần đôi liên tiếp thì vào tù. Bàn kinh điển 2 người tăng tiền thuê đất lên gấp đôi từ vòng 11 và gấp ba từ vòng 21.',
      'Bàn 3–10 người tăng tiền thuê đất từ vòng 17 theo lịch hiển thị khi chọn bàn. Với xúc xắc tốc độ, tiền thuê đất giảm một nửa trong 14 vòng đầu, bàn 8 và 9 người về cuối tăng tiếp tới ×8. Bàn 7 và 10 người luôn tăng tiếp đến vòng 44, tới ×9 và ×10. Khi tắt xúc xắc tốc độ, bàn 3–6 và 8–9 người tăng lên ×10 từ vòng 61, bàn 3–10 người lên ×18 từ vòng 81. Ga và tiện ích giữ giá cũ.',
      'Dừng ở đất, ga hoặc tiện ích còn trống thì được mua theo giá ghi trên ô. Không mua thì ngân hàng đấu giá cho mọi người, mỗi lần trả thêm ít nhất 10 xu. Nếu chọn Đấu giá kín thì mỗi người chỉ trả một lần, cao nhất được mua.',
      'Chọn Xúc xắc tốc độ ở bàn từ 7 người thì có thêm một viên. Mặt 1, 2, 3 cộng vào số bước, mặt ⏩ đưa bạn tới lô trống gần nhất. Từ vòng 46 trên bàn 7–10 người bật xúc xắc tốc độ, ⏩ tìm tài sản chưa thế chấp của đối thủ từ ô đích của hai xúc xắc. Riêng bàn 7 người bật tốc độ, từ vòng 61 mặt ⏩ chỉ tìm đất của đối thủ có ít nhất 3 nhà hoặc khách sạn. Không có thì đi bình thường. Từ vòng 81, tiền thuê đất trên bàn 7 người cũng tăng từ ×9 lên ×18 khi bật tốc độ.',
      'Mua đất xong, ô đổi sang màu và số của bạn, có cờ cắm trên đất. Đó mới là đất trống, muốn có nhà phải gom đủ cả nhóm màu rồi bấm Nâng cấp nhà. Mái nhà theo màu của chủ.',
      'Dừng ở đất của người khác thì tự trả tiền thuê, bàn cờ báo trả cho ai và bao nhiêu. Đi vào lại đất của mình thì được nâng một cấp nhà, không cần đủ nhóm màu. Đủ nhóm màu thì đất trống thu gấp đôi và được xây bất cứ lúc nào, nhưng phải xây đều. Sau 4 nhà là khách sạn. Ga thu 25, 50, 100, 200 theo số ga đang có, bàn lớn có thêm ga thì tăng tiếp 50 mỗi ga. Tiện ích thu tổng xúc xắc nhân 4, 10, 15 hoặc 20 theo số công ty. Bàn 40 ô chỉ có 32 nhà và 12 khách sạn, bàn lớn có nhiều hơn; hết thì phải chờ người khác bán lại.',
      'Bật Tự gieo khi đến lượt để không phải bấm gieo mỗi vòng. Khi ở tù hoặc có đề nghị thương lượng thì bạn vẫn tự bấm.',
      'Đổi góc nhìn bằng nút 2.5D, 2D hoặc Nhẹ phía trên bàn. Ở 2.5D kéo để xoay, bấm Phóng to để đọc rõ ô. Máy yếu hoặc giật thì chọn Nhẹ.',
      'Bấm vào một ô để xem bảng giá thuê, xây, bán nhà, thế chấp hoặc chuộc. Làm được cả khi chưa đến lượt, trừ lúc đấu giá.',
      'Thế chấp nhận nửa giá đất và ngừng thu thuê, chuộc trả thêm 10%. Bán nhà nhận nửa giá xây.',
      'Cần tiền thì bấm Bán đất lấy tiền, chọn lô và xem số xu nhận được. Bán đứt cho ngân hàng được 70% giá mua, đất đang thế chấp bị trừ tiền chuộc. Đất bán rồi thành ô trống. Nhóm còn nhà phải bán hết nhà trước.',
      'Cơ hội và Khí vận có 60 thẻ mỗi bộ. Thẻ thu hoặc tặng tiền cho cả bàn chia đều mức tối đa 200 xu giữa các đối thủ, làm tròn xuống.',
      'Trong tù thì nộp 50 xu, dùng thẻ ra tù hoặc gieo đôi. Lần gieo thứ ba không được đôi thì phải nộp 50 xu rồi đi.',
      'Thương lượng để mua bán, đổi đất, xu hoặc thẻ ra tù với người khác. Nhận đất đang thế chấp phải trả ngân hàng 10% khoản vay. Máy trả lời ngay, luôn giữ lại ít nhất 150 xu. Nhóm còn nhà thì phải bán hết nhà trước.',
      'Thiếu tiền thì bán nhà, thế chấp hoặc bấm Tự xoay tiền. Không trả nổi là phá sản. Nợ người chơi thì tài sản về chủ nợ, nợ ngân hàng thì đất được đấu giá từng lô.',
      'Bàn Nhanh · 2 người, 20 ô. Mỗi người có 700 xu và 2 vé, gieo một xúc xắc. Dùng 1 vé để đi thêm 1 ô. Về đất mình được xây tối đa 2 lần, mỗi lần 80 xu.'
    ],
    figure:<Grid rows={['ABC']} label="Ví dụ ba lô cùng vùng" draw={c=><>{square(c==='C'?'#fff8e4':'#ff826a')}<text x="12" y="16" textAnchor="middle" fontSize="9" fill={ink}>{c==='C'?120:c==='A'?90:110}</text></>}/>,
    caption:'Bàn Nhanh · Hai lô đỏ giá 100 và 140 thu 90 và 110 xu mỗi lần. Lô trắng giá 120 còn trống.',
    extras:[],tips:['Ở phòng chờ online, chủ phòng đổi được cỡ bàn, vốn khởi đầu, thời gian mỗi lượt, đấu giá và giao dịch. Để Theo số người thì bàn tự lớn khi có thêm người.','Giữ khoảng 200 xu phòng khi trả thuê.','Đổi đất để đủ nhóm màu sớm rồi xây đến 3 nhà, tiền thuê tăng mạnh nhất ở mức này.'],
    score:'Ván mặc định 30 vòng. Hết 16 hoặc 30 vòng thì so tổng tài sản gồm tiền mặt, giá đất và nhà, trừ khoản thế chấp. Chọn Đến cùng thì người cuối cùng còn lại thắng, ván có thể rất lâu. Ván online có từ hai người thật được tính vào bảng xếp hạng, thắng 5 ván mở danh hiệu Trùm địa ốc. Điểm hạng chia đều theo thứ hạng giữa người thật, từ +25 cho hạng nhất tới -10 cho hạng chót. Bỏ cuộc luôn bị -10. Ván dưới 10 vòng không được cộng, và mỗi ngày chỉ 3 ván đầu với cùng một nhóm được tính. Bàn Nhanh · Âm tiền mặt là thua ngay.',
    play:[['co-ty-phu','Chơi ngay']]
  },
  {
    id: 'noi-hinh', name: 'Nối hình', cover: 'link', people: '1 người',
    goal: 'Nối hết các cặp hình giống nhau trước khi hết giờ.',
    steps: [
      'Chọn độ khó, bấm một hình rồi bấm hình thứ hai giống nó. Đồng hồ chạy từ lần chọn đầu tiên.',
      'Đường nối chỉ đi ngang hoặc dọc qua ô trống và rẽ tối đa hai lần. Đường nối được vòng ra ngoài mép bàn.',
      'Mỗi ván có 3 lần Gợi ý và 3 lần Đảo hình.',
      'Nếu không còn cặp nào nối được, bàn tự xếp lại miễn phí. Xóa hết hình là thắng.'
    ],
    figure: <Grid rows={['....','ABA.','CBC.']} label="Hai hình A nối vòng qua phía trên hình B" draw={(c,x,y) => <>
      {square(c==='A'?'#ffda50':c==='.'?'#eee6ff':'#fffcf3')}
      {c!=='.' && <text x="12" y="18" fontSize="16" fontWeight="700" textAnchor="middle" fill={ink}>{c}</text>}
      {y===0 && x<3 && <path d={['M12 24V12H24','M0 12H24','M0 12H12V24'][x]} fill="none" stroke="#e63e64" strokeWidth="3"/>}
    </>}/>,
    caption: 'B chặn ở giữa, nhưng hai hình A vẫn nối được bằng đường vòng rẽ hai lần.',
    extras: [{ title: 'Kiểu bàn', items: [
      ['Tự do', 'chọn chữ nhật, kim cương, vòng khuyên, chữ thập hoặc cái nơ. Ô trống trong bàn cũng là đường nối.'],
      ['Kỷ lục', 'tính riêng cho từng kiểu bàn và độ khó.']
    ] }, { title: 'Qua màn', items: [
      ['25 màn', 'qua màn trước mới mở màn sau, màn sau khó hơn.'],
      ['Dồn hình', 'sau mỗi cặp, các hình còn lại dồn về một phía hoặc tách ra hai bên.'],
      ['🔒 Hình khóa', 'nối một cặp nằm sát bên để mở khóa.'],
      ['🧊 Hình băng', 'nối lần đầu chỉ làm tan băng, nối thêm lần nữa mới xóa được.']
    ] }],
    tips: ['Xóa các cặp nằm cạnh nhau và ở mép bàn trước để mở đường.', 'Tìm sẵn cặp tiếp theo để giữ chuỗi điểm.'],
    score: 'Mỗi cặp được 10 điểm. Nối tiếp trong 5 giây để nhân điểm, tối đa ×5. Khi thắng, mỗi giây còn lại cộng 5 điểm. Kỷ lục được lưu trên thiết bị theo từng độ khó. Ván thắng được cộng điểm vào bảng xếp hạng chung.',
    play: [['noi-hinh', 'Chơi ngay']]
  },
  {
    id: 'giai-ma-can-phong', name: 'Giải mã căn phòng', cover: 'escape', people: '1–8 người',
    goal: 'Lục tìm manh mối, mở hết các khóa rồi thoát ra trước khi hết giờ.',
    steps: [
      'Bấm vào đồ vật không có ổ khóa để lục tìm giấy ghi chú và đồ nghề. Tìm được gì cũng tự vào túi đồ.',
      'Bấm vào đồ vật có 🔒 để xem câu đố. Đọc giấy trong túi rồi nhập đáp án và bấm Mở khóa.',
      'Trong chỗ đang khóa có manh mối cho khóa khác hoặc mảnh mã của cửa ra.',
      'Đủ mảnh mã thì bấm vào Cửa ra, nhập các số theo thứ tự hình trên cửa.'
    ],
    figure: <strong>🔴 = 7　⭐ = 3　➜　🔐</strong>, caption: 'Mỗi mảnh mã cho biết một hình ứng với số nào.',
    extras: [{ title: 'Các loại khóa', items: [
      ['Mã ký hiệu', 'giấy cho biết mỗi hình là số mấy, mức Khó thì phải cộng trừ.'],
      ['Xếp thứ tự', 'suy luận từ lời dặn để xếp các món từ trái sang phải.'],
      ['Đường đi', 'nhập mũi tên theo bản đồ, để ý lời dặn đi ngược hoặc cầm ngược.'],
      ['Đồng hồ', 'tính giờ đúng từ giấy hẹn.'],
      ['Bóng đèn', 'bấm một bóng thì các bóng sát bên cũng đổi. Bật sáng tất cả.'],
      ['Cân', 'chọn vài quả cân có tổng đúng bằng số đã cho.'],
      ['Đếm hình', 'đếm những hình nhỏ dán khắp phòng.'],
      ['Đồ nghề', 'chọn đúng món trong túi. Từ mức Vừa có thêm món chẳng để làm gì.']
    ] }, { title: 'Chơi online', items: [
      ['Chung một phòng', '2 đến 8 người dùng chung túi đồ, gợi ý và đồng hồ. Ai mở được khóa thì cả đội cùng thấy.'],
      ['Gọi cả đội', 'chỗ được gọi sẽ sáng lên trên màn hình của mọi người.']
    ] }],
    tips: ['Lục hết những chỗ không khóa trước khi giải câu đố.', 'Chia nhau mỗi người một khóa để kịp giờ.', 'Gợi ý chỉ chỗ thiếu manh mối trước, rồi mới nói cách làm và đáp án.'],
    score: 'Thoát được là có 1 sao. Thêm 1 sao nếu xong nhanh (Dễ 4 phút, Vừa 9 phút, Khó 16 phút) và 1 sao nếu không dùng gợi ý. Mỗi lần thử sai cộng 10 giây. Kỷ lục lưu trên thiết bị theo từng phòng và độ khó. Kết quả được cộng vào bảng xếp hạng chung.',
    play: [['giai-ma-can-phong', 'Chơi ngay']]
  },
  {
    id: 'day-thung-vao-kho', name: 'Đẩy thùng vào kho', cover: 'sokoban', people: '1–2 người',
    goal: 'Đẩy hết các thùng vào ô có viền xanh, càng ít bước càng nhiều sao.',
    steps: [
      'Chọn chế độ, độ khó và màn. Qua một màn thì mở màn kế tiếp, màn 1 của cả ba mức luôn mở sẵn.',
      'Đi bằng phím mũi tên, W A S D hoặc các nút trên màn hình. Khi chơi một mình còn vuốt được, hoặc bấm vào ô muốn tới.',
      'Đi vào thùng để đẩy nó sang ô kế tiếp. Chỉ đẩy được, không kéo được, và mỗi lần chỉ đẩy một thùng.',
      'Đi nhầm thì bấm Đi lại, bao nhiêu lần cũng được. Tất cả thùng vào đúng chỗ là xong màn.'
    ],
    figure: <Grid rows={['######','#@$ .#','######']} label="Người đứng bên trái thùng, chỗ đặt ở bên phải" draw={c => <>
      {square(c==='#'?'#6d63a8':'#f3e6cf')}
      {c==='.' && <rect x="4" y="4" width="16" height="16" rx="3" fill="#bdeed6" stroke="#1f9d69" strokeWidth="2" strokeDasharray="4 2"/>}
      {c==='$' && <rect x="3" y="3" width="18" height="18" rx="2" fill="#e0a458" stroke={ink} strokeWidth="2"/>}
      {c==='@' && <circle cx="12" cy="12" r="8" fill="#ff5b63" stroke={ink} strokeWidth="2"/>}
    </>}/>,
    caption: 'Đi sang phải hai bước để đẩy thùng vào chỗ đặt.',
    extras: [{ title: 'Hai người cùng máy', items: [
      ['Thùng có chủ', 'người 1 màu đỏ chỉ đẩy được thùng số 1, người 2 màu xanh chỉ đẩy được thùng số 2.'],
      ['Chỗ đặt chung', 'thùng nào vào ô viền xanh nào cũng được.'],
      ['Điều khiển', 'người 1 dùng W A S D, người 2 dùng phím mũi tên. Trên điện thoại mỗi người có một cụm nút.'],
      ['Nhường đường', 'hai người không đi xuyên qua nhau. Đi lại sẽ lùi bước vừa đi, của ai cũng vậy.']
    ] }, { title: 'Tự vẽ màn', items: [
      ['Vẽ', 'chọn Tường, Chỗ đặt, Thùng hoặc Người rồi chạm vào ô. Kéo để vẽ tường liền nhau.'],
      ['Giải thử', 'phải tự giải được một lần thì mới có link, nên màn nào gửi đi cũng giải được.'],
      ['Đố bạn', 'gửi link cho bạn bè. Số bước của bạn là mốc để họ vượt qua. Màn tự vẽ không tính vào 30 màn và không cộng điểm.']
    ] }],
    tips: ['Đừng đẩy thùng vào góc không có chỗ đặt, vì sẽ không lấy ra được.', 'Nghĩ xem thùng nào cần vào trước để không chặn đường thùng sau.'],
    score: 'Mỗi màn được 1 đến 3 sao theo số bước, hiện sẵn trong ván. Kỷ lục là số bước ít nhất, lưu trên thiết bị, tính riêng cho một mình và hai người. Mỗi lần xong màn được cộng điểm vào bảng xếp hạng chung.',
    play: [['day-thung-vao-kho', 'Chơi ngay']]
  },
  {
    id: 'do-min', name: 'Dò mìn', cover: 'mines', people: '1 người',
    goal: 'Mở hết các ô không có mìn.',
    steps: [
      'Chọn độ khó rồi mở một ô bất kỳ. Ô đầu tiên và các ô sát bên luôn an toàn.',
      'Mỗi số cho biết có bao nhiêu mìn ở các ô liền kề, kể cả đường chéo.',
      'Chuột phải hoặc nhấn giữ để cắm hay gỡ cờ. Bật Cờ để đánh dấu bằng một chạm.',
      'Mở trúng mìn là thua. Bấm mặt cười để chơi lại.'
    ],
    figure: <Grid rows={['111','1⚑1','111']} label="Một quả mìn ở giữa" draw={c=><>
      {square('#ddd')}<text x="12" y="18" textAnchor="middle" fill={c==='1'?'blue':'red'}>{c}</text>
    </>}/>,
    caption: 'Cả tám ô đều tiếp giáp với quả mìn ở giữa.',
    extras: [{ title: 'Loại bàn và trợ giúp', items: [
      ['Tùy chỉnh', 'từ 6×6 tới 30×24. Bàn không cần đoán chứa tối đa 22% mìn, bàn cổ điển 40%. Không lưu kỷ lục.'],
      ['Ô lục giác', 'mỗi ô chỉ có 6 ô liền kề, không tính đường chéo. Kỷ lục tính riêng với ô vuông.'],
      ['Không cần đoán', 'bàn luôn suy luận ra được từ đầu tới cuối.'],
      ['Cổ điển', 'mìn rải ngẫu nhiên nên có lúc phải đoán.'],
      ['Mở nhanh', 'đủ cờ quanh một số thì bấm số đó để mở hết các ô còn lại. Cắm cờ sai là trúng mìn.'],
      ['💡 Gợi ý', 'chỉ ra ô chắc chắn an toàn hoặc chắc chắn có mìn. Ván có dùng gợi ý không tính kỷ lục.'],
      ['📅 Bàn chung mỗi ngày', 'ai cũng gặp cùng một bàn 9×12 có 18 mìn, mỗi người một lượt.']
    ] }],
    tips: ['Bắt đầu từ các số 1 ở góc và ở mép, vì chúng ít ô kề nhất.'],
    score: 'Thời gian thắng nhanh nhất được lưu trên thiết bị theo từng độ khó. Ván thắng được cộng điểm vào bảng xếp hạng chung.',
    play: [['do-min', 'Chơi ngay']]
  },
  {
    id: 'sudoku', name: 'Sudoku', cover: 'sudoku', people: '1 người',
    goal: 'Điền số từ 1 đến 9 sao cho mỗi hàng, mỗi cột và mỗi khối 3×3 đều có đủ chín số, không lặp.',
    steps: ['Đua 2 người: chủ phòng gửi link, cả hai nhận cùng một đề 9×9, ai điền đúng cả bàn trước thì thắng.',
      'Chọn độ khó rồi bấm Bắt đầu chơi. Các số cho sẵn được giữ cố định.',
      'Chạm một ô trống, đối chiếu hàng, cột và khối của ô đó rồi chọn số.',
      'Bật Ghi chú để đánh dấu các số có thể điền. Tắt Ghi chú trước khi nhập đáp án.',
      'Dùng Gợi ý khi bí. Điền đúng mọi ô để hoàn thành.'
    ],
    figure: <Grid rows={['123','456','78?']} label="Khối 3×3 còn thiếu số 9" draw={(c) => <>
      <rect width="24" height="24" fill={c === '?' ? '#ffda50' : '#eee6ff'}/>
      <text x="12" y="17" fontSize="15" textAnchor="middle" fill={ink}>{c}</text>
    </>}/>,
    caption: 'Khối đã có số 1 đến 8, ô cuối phải là 9.',
    extras: [{ title: 'Kiểu bàn', items: [
      ['9×9', 'luật thường.'],
      ['6×6', 'dành cho người mới: số từ 1 đến 6, mỗi khối có 2 hàng và 3 cột.'],
      ['Sudoku X', 'hai đường chéo lớn cũng phải đủ số từ 1 đến 9.'],
      ['📅 Đề chung mỗi ngày', 'ai cũng giải cùng một đề, mỗi người một lượt, nhanh hơn thì xếp trên.']
    ] }],
    tips: ['Bắt đầu từ hàng hoặc cột còn ít ô trống.', 'Loại dần các số đã có trong cùng hàng, cột và khối.'],
    score: 'Mỗi đề do máy chủ cấp chỉ tính điểm một lần, giải lại đề đã xong thì không tính kỷ lục. Dễ được 1 điểm, Trung bình 2, Khó 3 và Chuyên gia 4. Ván ngoại tuyến chỉ lưu thành tích trên máy.',
    play: [['sudoku', 'Chơi ngay']]
  },
  {
    id: 'co-vua', name: 'Cờ vua', cover: 'chess', people: '1–2 người',
    goal: 'Chiếu hết vua đối thủ: vua đang bị tấn công và không còn cách nào thoát.',
    steps: [
      'Quân trắng đi trước, sau đó hai bên thay phiên, mỗi lượt một nước.',
      'Xe đi thẳng, tượng đi chéo, hậu đi cả hai kiểu. Mã đi hình chữ L và nhảy qua được quân khác. Vua đi một ô.',
      'Tốt tiến một ô, từ hàng xuất phát được tiến hai ô, và ăn chéo. Tới hàng cuối thì phong thành quân khác.',
      'Đi vào ô có quân đối thủ là ăn quân đó. Không được đi nước khiến vua mình bị chiếu.',
      'Nhập thành: vua đi hai ô về phía xe khi cả hai chưa đi, đường trống và vua không đi qua ô bị chiếu.'
    ],
    figure: <Grid label="Mã ở giữa bàn nhảy được tới tám ô quanh nó theo hình chữ L" draw={chess} rows={['.*.*.', '*...*', '..n..', '*...*', '.*.*.']}/>,
    caption: 'Tám ô mã có thể nhảy tới.',
    extras: [
      { title: 'Bắt tốt qua đường', items: [
        ['Khi nào', 'tốt đối thủ vừa tiến hai ô và dừng ngay cạnh tốt của bạn.'],
        ['Cách bắt', 'đi chéo vào ô tốt đó vừa lướt qua, tốt đối thủ bị ăn. Chỉ làm được ở ngay nước kế tiếp.']
      ] },
      { title: 'Khi nào ván hòa', items: [
        ['Hết nước đi', 'bên tới lượt không bị chiếu nhưng không còn nước hợp lệ nào.'],
        ['Không đủ quân', 'chỉ còn hai vua, hoặc thêm một mã hay một tượng. Các tượng còn lại đều đứng cùng màu ô cũng hòa.'],
        ['Lặp lại', 'cùng một thế cờ xuất hiện ba lần.'],
        ['50 nước', 'mỗi bên đi 50 nước liền mà không ai ăn quân hay đi tốt.'],
        ['Xin hòa', 'trong phòng online, sau khi mỗi bên đã đi ít nhất một nước. Đối thủ đi tiếp nghĩa là từ chối.'],
        ['Hết giờ', 'trong phòng online, hết giờ là thua, nhưng nếu đối thủ chỉ còn vua thì hòa.']
      ] },
      { title: 'Cờ 960', items: [
        ['Xếp quân', 'hàng quân sau tốt được xếp ngẫu nhiên, hai bên giống nhau. Vua luôn đứng giữa hai xe, hai tượng khác màu ô.'],
        ['Nhập thành', 'bấm vua rồi bấm vào xe của mình. Vua và xe dừng ở đúng ô như cờ vua thường.'],
        ['Tính điểm', 'ván Cờ 960 không tính sao và không tính Elo.']
      ] },
      { title: 'Cờ thế và xem lại ván', items: [
        ['Cờ thế', 'bạn đi trước và phải chiếu hết trong 2 hoặc 3 nước. Đi sai thì quân về chỗ cũ và trò chơi báo đối thủ đỡ bằng nước nào.'],
        ['Dấu ★ và ✓', '★ là tự giải đúng ngay lần đầu, ✓ là có đi sai hoặc xem gợi ý.'],
        ['Xem lại ván', 'hết ván bấm Xem lại ván và nước sai để biết từng nước hay dở và nước nên đi.']
      ] }
    ],
    tips: ['Đưa mã và tượng ra sớm, chiếm bốn ô giữa bàn.', 'Trước khi đi, xem nước vừa rồi của đối thủ đang đe dọa quân nào.'],
    score: 'Chỉ ván trong phòng online được xếp hạng. Ai cũng bắt đầu từ 1200 Elo; thắng người mạnh hơn thì được cộng nhiều hơn.',
    play: [['co-vua', 'Chơi ngay']]
  },
  {
    id: 'co-tuong', name: 'Cờ tướng', cover: 'xiangqi', people: '1–2 người',
    goal: 'Chiếu bí tướng đối thủ, hoặc làm đối thủ không còn nước nào để đi.',
    steps: [
      'Quân đứng trên giao điểm. Bên Đỏ đi trước (ván chấp quân thì bên được chấp đi trước), sau đó hai bên thay phiên, mỗi lượt một nước. Đi vào chỗ có quân đối thủ là ăn quân đó.',
      'Tướng đi một bước thẳng, sĩ đi một bước chéo, cả hai chỉ ở trong cung. Hai tướng không được đối mặt trên cùng một cột trống.',
      'Tượng đi chéo đúng hai bước, không qua sông, bị cản khi có quân nằm giữa đường.',
      'Xe đi thẳng bao xa cũng được. Pháo đi như xe, nhưng muốn ăn thì phải nhảy qua đúng một quân.',
      'Mã đi một bước thẳng rồi một bước chéo ra ngoài. Có quân sát bên theo hướng bước thẳng thì mã bị cản.',
      'Tốt tiến từng bước một. Qua sông rồi thì được đi ngang, không bao giờ lùi.'
    ],
    figure: <Points label="Mã ở giữa đi được sáu chỗ, hai chỗ phía trên bị cản vì có tốt đứng sát trên đầu mã"/>,
    caption: 'Tốt đen đứng sát trên đầu nên mã không nhảy lên hai chỗ có dấu ×.',
    extras: [
      { title: 'Cờ úp', items: [
        ['Bày quân', 'chỉ tướng ngửa mặt, 15 quân còn lại bị xáo và úp xuống các ô xuất phát.'],
        ['Nước đầu', 'quân úp đi theo quân vốn đứng ở ô đó, đi xong thì lật ra và từ đó đi theo mặt thật.'],
        ['Sĩ, tượng đã lật', 'được ra khỏi cung và qua sông.'],
        ['Ăn quân úp', 'chỉ người ăn biết đó là quân gì.']
      ] },
      { title: 'Khi nào thua', items: [
        ['Chiếu bí', 'tướng đang bị chiếu và không còn cách nào thoát.'],
        ['Hết nước đi', 'tới lượt mà không còn nước hợp lệ nào cũng là thua, khác với cờ vua.'],
        ['Chiếu mãi', 'thế cờ lặp lại ba lần vì một bên chiếu liên tục thì bên chiếu thua.'],
        ['Đuổi mãi', 'đuổi bắt liên tục một quân không được bảo vệ tới khi thế cờ lặp lại ba lần thì bên đuổi thua.'],
        ['Hết giờ', 'trong phòng online. Nếu đối thủ không còn quân qua sông được thì hòa.']
      ] },
      { title: 'Khi nào hòa', items: [
        ['Lặp lại', 'thế cờ lặp lại ba lần mà không bên nào phạm luật, hoặc cả hai cùng phạm.'],
        ['Hết quân tấn công', 'cả hai bên chỉ còn tướng, sĩ, tượng.'],
        ['60 nước', 'mỗi bên đi 60 nước liền mà không ai ăn quân.'],
        ['Xin hòa', 'đối thủ đồng ý. Trong phòng online, đối thủ đi tiếp nghĩa là từ chối.']
      ] },
      { title: 'Cờ thế', items: [
        ['Mục tiêu', 'bạn cầm Đỏ, đi trước và phải chiếu hết trong 2 hoặc 3 nước. Nước nào của Đen cũng là nước đỡ tốt nhất.'],
        ['Đi sai', 'quân trở về chỗ cũ, trò chơi báo Đen đỡ bằng nước nào để bạn thử lại.'],
        ['Dấu ★ và ✓', '★ là tự giải đúng ngay lần đầu, ✓ là đã giải nhưng có đi sai hoặc xem gợi ý.']
      ] },
      { title: 'Xem lại ván', items: [
        ['Chấm nước', 'hết ván bấm Xem lại ván và nước sai. Mỗi nước được chấm từ Nước hay đến Sai lầm lớn, kèm nước nên đi. Cờ úp không chấm.']
      ] },
      { title: 'Cách ghi nước đi', items: [
        ['Tên quân', 'Tg là tướng, S sĩ, T tượng, X xe, P pháo, M mã, B tốt (binh).'],
        ['P2-5', 'pháo 2 bình 5: pháo ở cột 2 đi ngang sang cột 5. Mỗi bên đếm cột từ phải sang trái theo phía mình.'],
        ['Tấn, thoái', 'tiến ghi dấu chấm (M2.3), lùi ghi dấu gạch chéo (X1/2). Xe, pháo, tướng, tốt ghi số bước; mã, sĩ, tượng ghi cột đến.'],
        ['Trước, sau', 'chữ t và s sau tên quân, dùng khi hai quân giống nhau đứng cùng một cột.']
      ] }
    ],
    tips: ['Đưa xe ra sớm, xe là quân mạnh nhất.', 'Trước khi đi, xem quân vừa rời chỗ có mở đường cho pháo hay xe đối thủ chiếu tướng không.', 'Muốn cân sức với người mới thì chọn chấp mã hoặc chấp xe.'],
    score: 'Chỉ ván trong phòng online được xếp hạng. Ai cũng bắt đầu từ 1200 Elo; thắng người mạnh hơn thì được cộng nhiều hơn.',
    play: [['co-tuong', 'Chơi ngay']]
  },
  {
    id: 'co-caro', name: 'Cờ caro', cover: 'caro', people: '1–2 người',
    goal: 'Xếp được 5 quân liền nhau trước đối thủ, theo hàng ngang, dọc hoặc chéo.',
    steps: [
      'Bàn chuẩn có 15 × 15 ô, chơi máy hoặc cùng máy có thêm bàn 12 × 12 và 19 × 19. X đi trước.',
      'Hai bên thay phiên đặt một quân vào ô trống. Quân đã đặt không di chuyển nữa.',
      'Có từ 5 quân liền nhau là thắng, kể cả khi bị chặn hai đầu, trừ khi bật luật Chặn hai đầu.',
      'Kín bàn mà chưa ai thắng thì hòa.'
    ],
    figure: <Grid label="Năm quân X liền nhau theo hàng ngang" draw={caro} rows={['.......', '..o.o..', '...o...', '.xxxxxo', '..o....', '.......']}/>,
    caption: 'X thắng dù một đầu đã bị chặn.',
    extras: [{ title: 'Luật và trợ giúp', items: [
      ['Chặn hai đầu', 'khi bật luật này, đúng 5 quân mà bị đối thủ chặn cả hai đầu thì chưa thắng. Mép bàn không tính là bị chặn.'],
      ['Đúng 5 quân', 'khi bật luật này, 6 quân liền trở lên không được tính thắng.'],
      ['Renju', 'X đi trước nên bị cấm ba kiểu nước: tạo hai ba thoáng, tạo hai bốn, hoặc nối từ 6 quân. Ô cấm có dấu gạch và không đặt được. X thắng khi đúng 5 quân, O thắng từ 5 quân trở lên.'],
      ['💡 Gợi ý', 'mỗi ván đấu máy có 3 lần.'],
      ['🔎 Xem lại ván', 'xem từng nước sau khi hết ván, có chỉ ra nước làm bên thua mất ván và nước nên đi thay.']
    ] }, { title: 'Phòng online', items: [
      ['Đi trước', 'mỗi ván chơi lại thì đổi người đi trước.'],
      ['Bỏ ván', 'rời phòng giữa ván thì tính là thua. Đối thủ vắng quá 2 phút thì bạn được nhận thắng.']
    ] }],
    tips: ['Đối thủ có 3 quân liền mà hai đầu còn trống thì chặn ngay.', 'Tạo hai đường cùng lúc: đối thủ chỉ chặn được một.'],
    score: 'Thắng 3 điểm, hòa 1 điểm.',
    play: [['co-caro', 'Chơi ngay']]
  },
  {
    id: 'tien-len', name: 'Tiến lên & Sâm lốc', cover: 'tienlen', people: '2–4 người',
    goal: 'Đánh hết bài trên tay trước mọi người.',
    steps: [
      'Có ba kiểu: miền Nam, miền Bắc và Sâm lốc. Các bước dưới đây là miền Nam, hai kiểu kia xem phần riêng bên dưới.',
      'Mỗi người 13 lá. Thứ tự từ nhỏ tới lớn: 3, 4, 5… 10, J, Q, K, A, 2 (heo). Cùng số thì so chất: bích, chuồn, rô, cơ.',
      'Ván đầu, ai giữ lá nhỏ nhất (thường là 3 bích) đánh trước và phải đánh kèm lá đó. Các ván sau, người về nhất đánh trước.',
      'Được đánh lá lẻ, đôi, ba lá, tứ quý, sảnh từ 3 lá liên tiếp, hoặc đôi thông (từ 3 đôi liên tiếp). Heo không nằm trong sảnh hay đôi thông.',
      'Người sau phải đánh cùng loại, cùng số lá và lớn hơn. Không đánh thì bỏ lượt và nghỉ tới hết vòng.',
      'Mọi người đều bỏ lượt thì người đánh sau cùng được ra bài mới. Nếu người đó đã hết bài thì người ngồi kế ra bài.'
    ],
    figure: <svg viewBox="0 0 260 70" role="img" aria-label="Sảnh 9 bích, 10 rô, J chuồn, Q cơ">
      {[['9', '♠'], ['10', '♦'], ['J', '♣'], ['Q', '♥']].map(([rank, suit], i) => <g key={i} transform={'translate(' + (18 + i * 58) + ' 4)'} fill={i % 2 ? '#c4232e' : '#201d35'}>
        <rect width="46" height="62" rx="6" fill="#fffdf6" stroke={ink} strokeWidth="2"/><text x="6" y="20" fontSize="17" fontWeight="900">{rank}</text><text x="23" y="52" textAnchor="middle" fontSize="27">{suit + '\uFE0E'}</text></g>)}
    </svg>,
    caption: 'Sảnh 4 lá, các lá không cần cùng chất. Hai sảnh dài bằng nhau thì so lá lớn nhất.',
    extras: [{ title: 'Phỏm (tá lả)', items: [
      ['Phỏm', 'ba hoặc bốn lá cùng số, hoặc từ ba lá liên tiếp cùng chất. A nhỏ nhất, K lớn nhất và không nối với A.'],
      ['Chia bài', 'mỗi người 9 lá, người đi đầu 10 lá và đánh trước. Người thắng ván trước đi đầu ván sau.'],
      ['Lượt chơi', 'ăn lá người trước vừa đánh nếu ghép được phỏm, hoặc bốc một lá ở nọc, rồi đánh ra một lá. Lá đã ăn phải giữ trong phỏm.'],
      ['Hạ bài', 'mỗi người đánh bốn lần. Lần thứ tư thì phỏm tự hạ, lá lẻ nối được vào phỏm người khác đã hạ cũng tự gửi.'],
      ['Xếp hạng', 'ai còn ít điểm lá lẻ nhất thì nhất, bằng nhau thì người hạ trước xếp trên. A là 1, J Q K là 11, 12, 13. Về nhì, ba, bét bị trừ 1, 2, 3 điểm. Không có phỏm nào là móm, bị trừ 4.'],
      ['Ăn bài', 'cho ăn lá thứ nhất, hai, ba thì bị trừ ngay 1, 2, 3 điểm. Cho ăn ở lượt cuối (ăn chốt) bị trừ 4.'],
      ['Ù', 'mọi lá đều nằm trong phỏm thì thắng ngay, mỗi người còn lại bị trừ 5 điểm. Ai cho người ù ăn ba lá thì bị trừ thay cả bàn.']
    ] }, { title: 'Tiến lên miền Bắc', items: [
      ['Cùng chất, cùng màu', 'đôi phải cùng đỏ hoặc cùng đen, sảnh phải cùng một chất. Lá lẻ và sảnh chặn đúng chất, đôi chặn đúng màu. Ba lá thì chất nào cũng được.'],
      ['Heo', 'chặn được mọi lá lẻ, đôi heo chặn được mọi đôi. Tứ quý chặt được một heo hoặc đôi heo. Không có đôi thông.'],
      ['Không về bằng heo', 'lá cuối cùng là heo hoặc tứ quý thì bị xếp chót.'],
      ['Tính điểm', 'luôn đánh tới khi còn một người, tính nhất nhì ba bét. Không có tới trắng.']
    ] }, { title: 'Sâm lốc', items: [
      ['Bài', 'mỗi người 10 lá, không so chất. Sảnh có thêm A-2-3 (nhỏ nhất) và 2-3-4, lớn nhất là sảnh tới A. Không có đôi thông.'],
      ['Báo sâm', 'trước khi đánh, từng người được hỏi. Người báo đánh trước: về mà không ai chặn được thì mỗi người còn lại bị trừ 20 điểm, bị chặn một lần thì người báo bị trừ 20 điểm thay cả bàn, cộng cho người chặn.'],
      ['Còn một lá', 'người ngồi kế chỉ còn một lá thì bạn đánh lá lẻ phải là lá lớn nhất.'],
      ['Tính điểm', 'có người hết bài là dừng, mỗi lá còn lại bị trừ 1 điểm. Chưa đánh lá nào là cóng, bị trừ 15. Heo bị chặt hoặc bị thối 5 điểm, tứ quý 10. Về bằng heo là thua, bị trừ 10 điểm cho mỗi người còn lại.'],
      ['Ăn trắng (bật tắt được)', 'sảnh 10 lá, tứ quý heo, 10 lá cùng màu, ba bộ ba lá hoặc năm đôi thì thắng ngay, mỗi người còn lại bị trừ 20 điểm.'],
      ['Lưu ý', 'mỗi nơi chơi Sâm một khác, trang này dùng đúng các luật ghi ở đây.']
    ] }, { title: 'Chặt ở miền Nam', items: [
      ['Ba đôi thông', 'chặt được một heo và ba đôi thông nhỏ hơn.'],
      ['Tứ quý', 'chặt được một heo, đôi heo, ba đôi thông và tứ quý nhỏ hơn.'],
      ['Bốn đôi thông', 'chặt được một heo, đôi heo, ba đôi thông, tứ quý và bốn đôi thông nhỏ hơn. Đã bỏ lượt vẫn được chặt.'],
      ['Chặt chồng', 'bật luật này thì người bị chặt sau cùng bị trừ điểm cho cả chuỗi. Tắt thì ai bị chặt nấy bị trừ.']
    ] }, { title: 'Tới trắng ở miền Nam (bật tắt được)', items: [
      ['Thắng ngay khi chia bài', 'sảnh rồng từ 3 tới A, tứ quý heo, năm đôi thông hoặc sáu đôi. Mỗi người còn lại bị trừ 4 điểm, hoặc 26 điểm khi đếm lá.']
    ] }, { title: 'Phòng online', items: [
      ['Hết giờ', 'chủ phòng chọn 15, 30 hoặc 60 giây mỗi lượt. Quá giờ thì tự bỏ lượt, hoặc tự đánh lá nhỏ nhất nếu đang ra bài.'],
      ['Chỗ trống', 'máy ngồi vào khi thiếu người. Điểm cộng dồn qua các ván trong phòng.'],
      ['Bỏ ván', 'rời phòng giữa ván thì tính là thua, máy đánh nốt bài của bạn.']
    ] }],
    tips: ['Đánh sớm các lá nhỏ lẻ, giữ heo để giành lại quyền ra bài.', 'Có người còn 1 lá thì đừng ra lá lẻ nhỏ.', 'Đừng giữ heo tới cuối: về chót mà còn heo là bị thối.'],
    score: 'Miền Nam và miền Bắc, nhất nhì ba bét: bốn người +2, +1, −1, −2; ba người +2, 0, −2; hai người +2, −2. Đếm lá: thua bị trừ 1 điểm mỗi lá, chưa đánh lá nào là cóng, bị trừ 26. Bị chặt hoặc thối: heo đen 1, heo đỏ 2, ba đôi thông 3, tứ quý 4, bốn đôi thông 5; Đếm lá thì nhân ba. Người về chót bị trừ điểm thối, cộng cho người ngay trên, Đếm lá thì cộng cho người nhất. Bảng xếp hạng tính người về nhất là thắng, còn lại là thua.',
    play: [['tien-len', 'Chơi ngay']]
  },
  {
    id: 'co-lat', name: 'Cờ lật', cover: 'reversi', people: '1–2 người',
    goal: 'Khi hết ván, có nhiều quân màu của mình trên bàn hơn đối thủ.',
    steps: [
      'Bàn chuẩn có 8 × 8 ô, ở giữa đặt sẵn 2 quân đen và 2 quân trắng. Đen đi trước.',
      'Đặt một quân vào ô trống sao cho kẹp được ít nhất một quân đối thủ giữa quân vừa đặt và một quân khác của mình, theo hàng ngang, dọc hoặc chéo.',
      'Mọi quân đối thủ bị kẹp đều lật sang màu của bạn. Một nước có thể lật theo nhiều hướng cùng lúc.',
      'Không có ô nào kẹp được thì mất lượt, đối thủ đi tiếp.',
      'Cả hai đều hết nước đi hoặc bàn đầy thì đếm quân. Ai nhiều hơn thì thắng, bằng nhau thì hòa.'
    ],
    figure: <Grid label="Quân đen vừa đặt kẹp ba quân trắng, cả ba lật thành đen" draw={reversi} rows={['.......', '..w....', '.bfff*.', '...w...', '.......']}/>,
    caption: 'Đen đặt quân có chấm đỏ. Ba quân viền vàng đang là trắng, bị kẹp nên lật thành đen.',
    extras: [{ title: 'Cỡ bàn', items: [
      ['6 × 6', 'ván nhanh, mỗi bên khoảng 16 nước. Sớm chạm góc nên mỗi nước đều nặng.'],
      ['8 × 8', 'bàn chuẩn quốc tế.'],
      ['10 × 10', 'ván dài, mỗi bên khoảng 48 nước. Nhiều chỗ để lật ngược thế cờ.'],
      ['Bảng xếp hạng', 'mỗi cỡ bàn có bảng riêng.']
    ] }, { title: 'Trợ giúp', items: [
      ['Đánh dấu ô đi được', 'bật sẵn, chọn được trước khi vào ván. Chỉ chuột vào ô có chấm để xem trước những quân sẽ lật.'],
      ['💡 Gợi ý', 'mỗi ván trên máy có 3 lần. Đi lại thì không giới hạn.'],
      ['🔎 Xem lại ván', 'xem từng nước sau khi hết ván, có chỉ ra nước thiệt nhất của bên thua và ô nên đi. Có thể đi thử tiếp từ nước bất kỳ.']
    ] }, { title: 'Phòng online', items: [
      ['Cỡ bàn', 'chủ phòng riêng chọn lúc chờ bạn. Tìm trận nhanh luôn là bàn 8 × 8.'],
      ['Đi trước', 'mỗi ván chơi lại thì đổi màu quân.'],
      ['Bỏ ván', 'rời phòng giữa ván thì tính là thua. Đối thủ vắng quá 2 phút thì bạn được nhận thắng.']
    ] }],
    tips: ['Chiếm góc khi có thể: quân ở góc không bao giờ bị lật lại.', 'Tránh đặt vào ô sát góc còn trống, vì đối thủ dễ lấy được góc.', 'Đầu ván đừng ham lật nhiều. Ít quân hơn thường có nhiều nước để chọn hơn.'],
    score: 'Thắng 3 điểm, hòa 1 điểm.',
    play: [['co-lat', 'Chơi ngay']]
  },
  {
    id: 'o-an-quan', name: 'Ô ăn quan', cover: 'mandarin', people: '1–4 người',
    goal: 'Ăn được nhiều điểm hơn đối thủ. Mỗi dân 1 điểm, mỗi quan 10 điểm.',
    steps: [
      'Bàn có hai ô quan ở hai đầu và 10 ô dân. Mỗi ô dân có 5 dân; hàng dưới là của bạn.',
      'Tới lượt, chọn một ô có dân trên hàng mình rồi rải sang trái hoặc phải, mỗi ô một dân.',
      'Rải hết mà ô kế tiếp là ô dân có quân thì bốc lên rải tiếp.',
      'Ô kế tiếp trống, ô sau nữa có quân thì ăn hết ô đó. Cứ cách một ô trống như vậy thì được ăn tiếp.',
      'Gặp ô quan còn quân, hoặc hai ô trống liền nhau, thì hết lượt.',
      'Khi mọi ô quan đều bị ăn hết là tàn ván. Dân còn trên hàng nào thuộc về người giữ hàng đó.'
    ],
    figure: <Sowing/>,
    caption: 'Rải tới ô thứ hai là hết, cách một ô trống thì ăn 4 dân.',
    extras: [{ title: 'Bàn 3 và 4 người', items: [
      ['Bàn chơi', '3 người ngồi quanh bàn tam giác có 3 quan, 4 người quanh bàn vuông có 4 quan. Mỗi người giữ 5 ô dân ở một cạnh.'],
      ['Lượt đi', 'đi lần lượt quanh bàn, chọn rải xuôi hay ngược chiều kim đồng hồ.'],
      ['Kết thúc', 'ăn hết mọi quan thì tàn ván, ai nhiều điểm nhất thắng.'],
      ['Phòng online', 'chủ phòng chọn số người. Ai rời ván thì máy đi thay ghế đó.']
    ] }, { title: 'Trường hợp riêng', items: [
      ['Hết dân trên hàng nhà', 'phải bỏ 5 dân đã ăn ra rải lại mỗi ô một dân. Không đủ thì vay, bị trừ vào điểm.'],
      ['Quan non', 'ô còn quan mà có dưới 5 dân thì chưa được ăn. Tắt được bằng ô Cấm ăn quan non.'],
      ['Ván quá dài', 'sau 200 lượt thì dừng lại tính điểm.']
    ] }],
    tips: ['Đếm trước xem viên cuối rơi vào đâu: cần một ô trống ngay sau nó.', 'Đừng để ô đông dân của bạn nằm sau một ô trống.'],
    score: 'Ai nhiều điểm hơn khi tàn ván thì thắng. Bảng xếp hạng chỉ tính ván trong phòng online: thắng 3 điểm, hòa 1. Rời phòng giữa ván hoặc để đối thủ chờ quá 2 phút rồi họ nhận thắng thì tính là thua.',
    play: [['o-an-quan', 'Chơi ngay']]
  },
  {
    id: 'ca-ngua', name: 'Cờ cá ngựa', cover: 'ludo', people: '2–4 người',
    goal: 'Đưa tất cả ngựa của bạn đi hết một vòng bàn và vào chuồng trước các đối thủ.',
    steps: [
      'Tung xúc xắc. Ra 1 hoặc 6 thì được đưa một ngựa ra ô xuất phát.',
      'Ngựa đi đúng số ô vừa tung và không nhảy qua được ngựa khác.',
      'Dừng đúng ô có ngựa đối thủ là đá nó về nhà.',
      'Tung ra 1, 6 hoặc đá được ngựa thì được tung thêm. Tung 6 lần thứ ba liên tiếp thì mất lượt. Chọn kiểu Quốc tế thì chỉ mặt 6 được thưởng.',
      'Ngựa phải dừng đúng cửa chuồng, rồi tung tiếp để lên các bậc từ 1 đến 6.'
    ],
    figure: <div className="guide-dice"><Dice n={1}/><Dice n={6}/></div>,
    caption: 'Hai mặt cho phép xuất quân.',
    extras: [{ title: '⚡ Ván nhanh, khoảng 3–5 phút', items: [
      ['Xuất phát', 'mỗi người 2 ngựa, một con đứng sẵn ở ô xuất phát. Ra quân bằng 1, 5 hoặc 6.'],
      ['Thắng', 'ngựa đầu tiên về chuồng là thắng. Hết 25 lượt mỗi người thì ai đi xa nhất thắng.']
    ] }, { title: 'Ô đặc biệt (khi bật trong cài đặt)', items: [
      ['⚡ Ô tia chớp', 'dừng đúng ô này thì được tung thêm một lượt.'],
      ['🛡️ Ô khiên', 'ngựa đứng ở đây không bị đá. Ngựa khác không dừng được ở ô khiên đang có ngựa.']
    ] }],
    tips: ['Ngựa đã đi xa mà bị đá thì mất nhiều nhất, nên ưu tiên đưa vào chuồng.', 'Đừng dừng ngay trước mũi ngựa đối thủ trong tầm 6 ô.'],
    score: 'Chỉ ván online được tính. Thắng ván có từ hai người được 3 điểm; thắng máy Dễ, Vừa, Khó được 1, 2, 3 điểm.',
    play: [['ca-ngua', 'Chơi ngay']]
  },
  {
    id: 'ban-tau', name: 'Bắn tàu', cover: 'ship', people: '1–2 người',
    goal: 'Tìm và bắn chìm toàn bộ hạm đội của đối thủ trước khi tàu của bạn chìm hết.',
    steps: [
      'Xếp tàu lên bàn của bạn trong 60 giây. Bàn 10 × 10 có 5 tàu, bàn 8 × 8 có 4 tàu.',
      'Mỗi lượt chọn một ô trên biển đối thủ để bắn.',
      'Theo luật mặc định, bắn trúng thì được bắn tiếp, bắn trượt thì đổi lượt.',
      'Trúng mọi ô của một tàu là tàu đó chìm. Hạ hết tàu là thắng.',
      'Chế độ kỹ năng có thêm radar, khiên và bom, dùng bằng năng lượng nhận được khi bắn trúng.'
    ],
    figure: <Grid label="Một tàu bốn ô đã trúng hai phát, quanh đó có ba phát trượt" draw={sea} rows={['..m....', '.......', '.hhss..', '..m....', '.....m.']}/>,
    caption: 'Đỏ là trúng, trắng là trượt.',
    extras: [
      { title: 'Chế độ kỹ năng', items: [
        ['Năng lượng', 'thường bắt đầu với 1, giữ tối đa 6. Mỗi phát bắn thường trúng tàu được 1; mỗi tàu của bạn bị chìm cũng cho bạn 1.'],
        ['📡 Radar (2 năng lượng)', 'cho biết vùng 3 × 3 còn bao nhiêu ô tàu chưa trúng. Dùng xong vẫn được bắn.'],
        ['🛡️ Khiên (3 năng lượng)', 'chặn phát bắn trúng kế tiếp của đối thủ và kết thúc lượt của họ. Bật xong vẫn được bắn.'],
        ['💣 Bom (4 năng lượng)', 'bắn một ô và bốn ô kề bên, thay cho phát bắn của lượt. Bom trúng không cho năng lượng.'],
        ['Giới hạn', 'mỗi lượt dùng một kỹ năng, kể cả khi bắn trúng và được bắn tiếp.']
      ] },
      { title: 'Sự kiện trên biển (chỉ có ở chế độ kỹ năng)', items: [
        ['Thùng tiếp tế', 'bắn trúng được 2 năng lượng.'],
        ['Thủy lôi', 'ai bắn trúng thì mất lượt kế tiếp.'],
        ['Bão', 'đổi chỗ một tàu chưa trúng đạn của mỗi bên. Số trên vùng radar đã dò tự cập nhật theo.']
      ] }
    ],
    tips: ['Bắn cách ô như bàn cờ: tàu ngắn nhất dài 2 ô nên không lọt được.', 'Trúng một ô thì dò bốn ô kề bên để tìm hướng tàu.'],
    score: 'Thắng người được 3 điểm; thắng máy Dễ, Vừa, Khó được 1, 3, 5 điểm. Chiến dịch chỉ cho sao và kinh nghiệm.',
    play: [['ban-tau', 'Chơi ngay']]
  },
  {
    id: 'noi-tu-viet', name: 'Nối từ tiếng Việt', cover: 'words', people: '1–12 người',
    goal: 'Nối từ hai tiếng liên tục và là người cuối cùng còn tim.',
    steps: [
      'Tiếng cuối của từ trước là tiếng đầu của từ tiếp theo.',
      'Gõ cả từ hoặc chỉ gõ tiếng thứ hai. Từ phải có trong từ điển và chưa dùng trong ván.',
      'Nhập sai thì được thử lại đến khi hết giờ. Hết giờ hoặc bỏ lượt thì mất một tim.',
      'Nối đúng 5 từ liền nhau thì hồi một tim nếu đang thiếu.',
      'Mỗi ván có một gợi ý 💡, một lần đổi từ 🎲 và một lần chặt đẹp ⚔️.'
    ],
    figure: <Links words={[['học ', 'sinh'], ['sinh ', 'nhật'], ['nhật ', 'ký']]}/>,
    caption: 'Phần tô vàng là tiếng người sau phải nối.',
    tips: ['Chặt đẹp: sau vòng đầu, ra từ không ai nối được nữa thì người kế tiếp mất một tim.', 'Từ khó nối tiếp được cộng thêm điểm trong ván.'],
    score: 'Xếp theo số trận thắng, sau đó tới tổng số từ nối đúng.',
    play: [['noi-tu-viet', 'Chơi ngay']]
  },
  {
    id: 'noi-tu-anh', name: 'Nối từ tiếng Anh', cover: 'words', people: '1–12 người',
    goal: 'Nối từ tiếng Anh liên tục và là người cuối cùng còn tim.',
    steps: [
      'Chữ cái cuối của từ trước là chữ cái đầu của từ tiếp theo.',
      'Từ dài 2–16 chữ cái, có trong từ điển và chưa dùng trong ván.',
      'Nhập sai thì được thử lại đến khi hết giờ. Hết giờ hoặc bỏ lượt thì mất một tim.',
      'Nối đúng 5 từ liền nhau thì hồi một tim nếu đang thiếu.',
      'Mỗi ván có một gợi ý 💡 và một lần đổi từ 🎲.'
    ],
    figure: <Links words={[['no', 'w'], ['wome', 'n'], ['nebul', 'a']]}/>,
    caption: 'Phần tô vàng là chữ người sau phải nối.',
    tips: ['Từ từ 7 chữ cái trở lên hoặc từ hiếm được cộng thêm điểm trong ván.', 'Kết thúc bằng x, z, q để làm khó người sau.'],
    score: 'Xếp theo số trận thắng, sau đó tới tổng số từ nối đúng.',
    play: [['noi-tu', 'Chơi ngay']]
  },
  {
    id:'quan-ly-sieu-thi', name:'Quản lý siêu thị', cover:'market', people:'1–4 người',
    goal:'Từ một tiệm tạp hóa, mở thêm quầy hàng và phát triển thành đại siêu thị.',
    steps:['Ở Quầy thu ngân, quét từng món, chọn các mệnh giá để trả tiền thừa rồi xác nhận.','Trong Hàng hóa, nhập hàng về kho rồi xếp lên kệ. Chọn giá bán cho từng mặt hàng.','Tuyển người xếp kệ và thu ngân, nâng cấp thiết bị, mua trang trí hoặc mở rộng cửa hàng.','Mỗi 8 hóa đơn kết thúc một ngày. Xem dòng tiền trong Sổ sách.'],
    figure:<strong>📦　→　🛒　→　🧾　→　🪙</strong>,caption:'Giá quá cao khiến khách không mua. Hàng trong giỏ giữ nguyên giá lúc khách chọn.',
    tips:['Lãi ròng của tiệm được ghi riêng, tiền bán sau phí vào ví chung với trại và nhà hàng. Từ Kho của Nông trại vui vẻ, gửi hàng sang siêu thị trên cùng trình duyệt. Trong Hàng hóa, xếp lên kệ và đặt giá. Có thể bán hàng từ trại trước khi mở khóa nhà cung cấp.','Cứ 3 ngày đổi một mùa. Món hợp mùa được tìm nhiều và khách chịu giá cao hơn 20%.','Cứ 5 khách có một khách đặc biệt: Khách sộp thưởng thêm 20%, Khách mua sỉ mua nhiều món, Nhà phê bình thưởng 12 xu nếu bạn tự tay thanh toán trong 30 giây.','Thu ngân chỉ tự xử lý giỏ chưa quét. Khi bạn quét một món, hãy hoàn thành đơn.','Chia sẻ mã cho tối đa 3 người tin cậy cùng quản lý. Mọi người dùng chung ngân quỹ.'],
    score:'Dòng tiền bằng doanh thu trừ chi mua hàng, đầu tư và phí nhân viên. Tiến trình tự lưu theo cookie trình duyệt.',
    play:[['quan-ly-sieu-thi','Chơi ngay']]
  },
  {
    id:'sinh-ton-dao-hoang', name:'Sinh tồn đảo hoang', cover:'island', people:'1–10 người',
    goal:'Khám phá đảo, xây nơi trú ẩn và cùng bạn bè dựng tháp phát tín hiệu cứu hộ.',
    steps:['Chạm đất để di chuyển hoặc chạm cây, đá, bụi xoài, suối để tự đến gần và thu thập. Có thể dùng WASD hoặc phím mũi tên.','Chế tạo rìu, cuốc, giáo, cung trong bảng Chế tạo. Chạm thú nhiều lần để săn. Nướng thịt cạnh lửa trại.','Chọn đất trống rồi xây nhà, giếng, đốt lửa hoặc gieo ngô. Chạm công trình để sử dụng. Đứng cạnh nhà gỗ và vào mục Sinh tồn để góp đồ vào kho chung.','Tìm pha lê gần bờ biển, gom 18 gỗ, 16 đá và 6 pha lê để dựng tháp. Sau khi phát tín hiệu, cả nhóm vẫn có thể xây dựng tiếp.'],
    figure:<strong>🌴　🪓　🏡　🗼</strong>,caption:'Một ngày trên đảo kéo dài 4 phút chơi.',
    tips:['Mưa hồi nước nhưng đêm mưa mất máu nếu không có nơi trú. Nắng gắt làm bạn khát nhanh hơn.','Lửa và nhà xua thú. Khi hết máu bạn hồi sinh ở nhà gần nhất hoặc giữa đảo, mất nửa gỗ, đá và thịt sống.'],
    score:'Tháp cứu hộ là mục tiêu chung. Đảo tự lưu trên máy chủ theo cookie trình duyệt. Chia sẻ mã đảo để bạn bè cùng chơi.',
    play:[['sinh-ton-dao-hoang','Chơi ngay']]
  },
  {
    id:'thi-tran-hanh-phuc',name:'Thị trấn hạnh phúc',cover:'town',people:'Một thị trưởng · Bạn bè ghé thăm',
    goal:'Xây làng quê thành đô thị và điều hành cả chuỗi chín cơ sở kinh doanh từ một nơi.',
    steps:['Trong mục Xây, chọn công trình rồi chạm ô đất cạnh đường. Ô vàng đậm là đúng khu. Kéo để xem bản đồ, dùng nút + và − để thu phóng.','Chạm vào nhà để nâng cấp: nhà cấp 4 lên nhà phố rồi biệt thự, chung cư lên cao tầng rồi tháp căn hộ.','Chấm đỏ trên mái là cơ sở đang cần bạn. Chạm vào để mở trò đó. Xe và tàu trên bản đồ là chuyến hàng đang chạy thật.','Mục Kho gom hàng của cả chuỗi. Chọn một món để giao, chuyển xưởng, xuất khẩu hoặc bán. Xem Cần xử lý để biết ai đang thiếu hàng.','Mục Dân cư để chọn mức thuế và thu tiền. Mục Tài chính có biểu đồ thu chi, lợi nhuận từng cơ sở, mục tiêu tiết kiệm và bảng tỷ phú.','Mục Nhân viên: thuê quản lý cho từng cơ sở bằng ví chung. Họ làm việc mỗi 5 phút, cả khi bạn vắng mặt, và chừa lại số xu bạn đã chọn. Lên cấp để họ làm thêm việc.','Mục Nhiệm vụ: mỗi tuần một lễ hội theo mùa của nông trại. Làm xong chín việc rồi mở hội để nhận xu, công trình quà và trang phục cho cư dân. Chuỗi nhiệm vụ làm lần lượt từng bước. Hợp đồng lớn có 24 giờ để giao đủ hàng.','Mục Chợ: mua bán với người chơi khác, tặng hàng cho bạn, vào hợp tác xã để cùng chất đầy tàu, và ghi danh thi đua thị trấn giàu đẹp nhất tuần. Tiền và hàng nhận được nằm trong hộp thư ở phần Quà.'],
    figure:<strong>🏭　🛍️　⚓　🏡</strong>,caption:'Bốn khu: công nghiệp, thương mại, cảng biển và dân cư.',
    tips:['Hạnh phúc từ 55% thu hút người mới nếu còn chỗ ở, dưới 30% cư dân rời đi. Công viên, trường học, bệnh viện và việc làm giúp cư dân hài lòng.','Xây đúng khu thêm tối đa 6% hạnh phúc. Đài phun nước, tượng đài, đèn đường và ghế đá thêm tối đa 10%.','Một món hàng thành 6 suất dự trữ cho dân, một món quần áo thành 12 suất.','Một ngày kéo dài 6 phút, lễ hội mỗi 10 phút nhân đôi thuế kỳ đó. Thu nhập lúc vắng mặt tính tối đa 8 giờ mỗi lần.','Lương nhân viên 1 xu mỗi việc, không có việc thì không tốn. Thợ cả chỉ may được mẫu bạn đã tự may đạt 3 sao.','Món hợp mùa tính gấp đôi trong lễ hội. Nhớ nhận thưởng trước khi hết tuần. Quà lễ hội đặt miễn phí trong mục Xây.','Hợp đồng lớn trả cao hơn 50%. Hết hạn thì phần đã giao vẫn được trả theo giá thường. Mời bạn ghé thăm ở mục Dân cư.','Cần 15 cư dân để buôn bán và tặng quà. Giá bán từ nửa đến gấp đôi giá gốc, người bán trả phí chợ 5%. Tin hết hạn sau 48 giờ thì hàng hoặc tiền được trả lại.','Góp hàng lên tàu chung được trả tiền ngay. Tàu đầy, mỗi người nhận thêm 60% phần mình đã góp.'],
    score:'Đạt 15, 40 và 90 cư dân để lên thị trấn, thành phố và đại đô thị. Bảng tỷ phú xếp theo số xu trong ví chung, bạn có thể ẩn tên mình.',
    play:[['thi-tran-hanh-phuc','Chơi ngay']]
  },
  {
    id:'quan-ly-nha-may-che-bien',name:'Quản lý nhà máy chế biến',cover:'factory',people:'1 người',
    goal:'Vận hành bốn dây chuyền, chế biến nông sản và điều xe giao thành phẩm.',
    steps:['Nhập hàng từ trại chính trong mục Nguyên liệu hoặc chở bằng xe. Nhà máy mới tặng hai cà rốt để thử máy ép.','Chọn máy và công thức, kiểm tra nguyên liệu rồi xếp mẻ. Có thể hủy mẻ cuối đang chờ để lấy lại nguyên liệu.','Bấm Tăng tốc khi tiến độ trong vùng xanh để tiết kiệm 20% thời gian mẻ. Máy vẫn chạy khi bạn rời trang.','Tại Thành phẩm, chọn món và nơi nhận. Mở xe, vạch đường rồi giao vào bếp hoặc kho siêu thị.'],
    figure:<strong>🌾 → 🥣 → 🍞 → 🚚</strong>,caption:'Bột, đường, bánh mì và phô mai có thể dùng tiếp cho công thức khác.',
    tips:['Chỉ nâng cấp bằng tiền trong ví chung. Mẻ đã xếp giữ thời gian cũ.','Hàng đi đường được giữ trên xe. Nếu kho nhận đầy, bạn có thể trả hàng về đúng nơi gửi.'],
    score:'Theo dõi số sản phẩm làm ra và giao thành công. Cước vận chuyển cùng doanh thu bán hàng vào ví chung.',
    play:[['quan-ly-nha-may-che-bien','Chơi ngay']]
  },
  {
    id:'quan-ly-cang-bien',name:'Quản lý cảng biển',cover:'port',people:'1 người',
    goal:'Xếp container lên tàu thật kín và cân, xuất khẩu hàng của cả chuỗi rồi chở hàng mới về.',
    steps:['Cho một tàu cập bến rồi chạm vào tàu để xếp hàng. Tàu neo có giờ, đi trễ bị trừ 25% tiền.','Chạm một thùng trên bờ rồi chạm ô trên boong, hoặc kéo thả. Chạm lại thùng đang chọn hay bấm R để xoay. Ô có nắp hầm không xếp được.','Thùng nào cũng có thể chở hàng thuê. Chọn hàng trong kho cảng để được giá cao hơn, nhất là món tàu đang thích. Mỗi ô của thùng chứa một món.','Xếp ít nhất nửa boong thì được xuất bến. Khi tàu về, chạm vào tàu để nhận tiền vào ví chung.'],
    figure:<strong>🌾 🏭 → ⚓ → 🚢 → 🪙</strong>,caption:'Nông trại và nhà máy gửi hàng ra cảng, tàu chở đi và mang tiền về.',
    tips:['Kín boong thêm 20%, tàu cân bằng thêm 15%. Gặp bão mà tàu nghiêng thì mất 20%.','Chở đủ đơn lớn để nhận thưởng. Có thể mua hàng giá rẻ chở về kho cảng, rồi chuyển cho siêu thị, nhà hàng, thị trấn hoặc nhà máy.','Thị trấn càng đông dân, càng nhiều tàu ghé. Đội tàu nhà không tốn phí bến.'],
    score:'Nhiệm vụ chuỗi cần làm đủ mười bốn việc ở mười bốn trò, tính từ lúc nhận. Thưởng bắt đầu từ 180 xu và tăng dần.',
    play:[['quan-ly-cang-bien','Chơi ngay']]
  },
  {
    id:'xuong-may-hanh-phuc',name:'Xưởng may hạnh phúc',cover:'tailor',people:'1 người',
    goal:'May đồ cho các bạn thú, mở sàn diễn và may đồng phục cho cả chuỗi kinh doanh.',
    steps:['Chạm một khách để nhận đơn, chọn màu vải và phụ kiện đúng ý khách rồi cắt vải.','Chạm hoặc kéo kim qua các chấm để may hết đường nét đứt. Mỗi đường chỉ may một lần. Hết đường đi thì bấm Cắt chỉ rồi bắt đầu ở chấm khác.','Cắt chỉ càng ít càng đẹp. May với số lần ít nhất được 3 sao, mỗi lần cắt thừa mất 1 sao.','May để bán thì món đồ vào tủ. Mẫu đã đạt 3 sao có thể giao cho máy may hàng loạt.'],
    figure:<strong>🧶 → 🧵 → 👗 → 🪙</strong>,caption:'Vải và len thành quần áo, tiền vào ví chung.',
    tips:['Nên bắt đầu ở chấm có số đường lẻ: 1, 3 hoặc 5 đường. Mèo thợ phụ chỉ được mũi kim kế tiếp.','Khách có túi vải mang sẵn vải, không tốn nguyên liệu. Nhanh tay kịp giờ được thêm 25%.','Len và nông sản nhuộm màu lấy từ trại, nhà máy hoặc cảng. Quần áo bán được ở tiệm, siêu thị, thị trấn và tàu biển. Tàu đi Nhật, Hàn, Pháp trả giá cao.','Đồng phục giúp nhà hàng, nhà máy, xe tải và trại kiếm thêm.'],
    score:'Sàn diễn đổi chủ đề mỗi 10 phút. Chọn 3 bộ đã may, đúng màu và đúng mẫu để được nhiều xu. Từ 90 xu được một huy chương.',
    play:[['xuong-may-hanh-phuc','Chơi ngay']]
  },
  {
    id:'nha-may-tai-che',name:'Nhà máy tái chế',cover:'recycle',people:'1 người',
    goal:'Phân loại rác của cả chuỗi kinh doanh rồi biến thành phân bón, hộp giấy, phụ tùng, gạch và túi vải.',
    steps:['Trong Gom rác, chọn nơi có chuyến đang chờ. Khu phố lúc nào cũng có rác.','Nhìn món trên băng chuyền rồi chạm hoặc kéo vào thùng đúng. Món có vết bẩn phải Rửa trước. Món có hai chất liệu phải Tháo rời rồi bỏ từng phần.','Hết chuyến thì nhận tiền gom và nguyên liệu. Đúng từ 9/10 được 3 sao, mỗi loại thêm 1 phần.','Vào Tái chế, chọn số món rồi chạy máy. Máy xong thì cất kho để giao đơn, bán hoặc gửi đi.'],
    figure:<strong>🗑️ → ♻️ → 🌱 📦 🔩 → 🪙</strong>,caption:'Rác thành hàng xanh, tiền vào ví chung.',
    tips:['Pin, bóng đèn, bình xịt luôn vào thùng Nguy hại. Loại này không tái chế nhưng được thêm tiền xử lý.','Cấp 2 mở thùng Thủy tinh và món hai chất liệu, cấp 3 mở Vải vụn. Nhanh tay kịp giờ được thêm 25%.','Trồng trọt, nấu ăn, bán hàng, chạy tàu càng nhiều thì càng có nhiều chuyến rác để gom.','Trong Chuỗi, tặng hàng xanh để cây lớn nhanh, máy và xe chạy nhanh, khách trả thêm, dân vui hơn. Bốn vải vụn đổi được 3 phần vải cho xưởng may.','Mỗi món đúng được 1 điểm xanh, dùng để trang trí Vườn xanh. Mỗi món trong vườn tăng 2% tiền gom.'],
    score:'Bỏ sai không bị trừ tiền nhưng không có nguyên liệu. Dưới 7/10 được 1 sao và một nửa tiền gom, từ 7/10 được 2 sao và 80%.',
    play:[['nha-may-tai-che','Chơi ngay']]
  },
  {
    id:'de-che-nang-luong',name:'Đế chế năng lượng',cover:'energy',people:'1 người',
    goal:'Xây trạm điện sạch, nối dây thắp sáng từng ngôi nhà rồi cấp điện cho cả chuỗi kinh doanh.',
    steps:['Trong Nhà máy, chạm ô đất trống để xây trạm. Chạm trạm đã có để nâng cấp hoặc lau bụi. Trạm vẫn làm điện khi bạn đi vắng, tới lúc pin đầy.','Trong Nối điện, chọn nơi cần nối. Khu phố lúc nào cũng có việc. Chạm một đoạn dây để xoay.','Đưa điện từ trạm ⚡ tới mọi ngôi nhà. Không để dây có điện chĩa vào vũng nước.','Cả khu sáng đèn thì nhận tiền công, thêm điện vào pin và đốm sáng.','Trong Bán điện, chờ lúc giá cao rồi bán, hoặc để dành giao hợp đồng.'],
    figure:<strong>☀️ 🌀 💧 → 🔋 → 🏘️ → 🪙</strong>,caption:'Nắng, gió, nước thành điện, tiền vào ví chung.',
    tips:['Thời tiết và giá điện đổi mỗi 10 phút. Mỗi giờ có 20 phút ban đêm, giá cao hơn 1 xu nhưng pin mặt trời nghỉ.','Trạm bám bụi sau 2 giờ và chỉ còn một nửa sức. Hãy lau để trạm chạy lại như mới.','Lò khí sinh học cần nhiên liệu. Ủ từ rác hữu cơ của Nhà máy tái chế, nông sản dư hoặc mua bằng xu trong mục Chuỗi.','Cấp điện trong mục Chuỗi để cây lớn nhanh, máy và xe chạy nhanh, khách trả thêm, dân vui hơn.','Từ cấp 3 có vũng nước. Nhanh tay kịp giờ được thêm 25% tiền công.','Dùng đốm sáng để trang trí Phố đèn. Mỗi món đèn tăng 2% tiền công.'],
    score:'Xoay ít lần được nhiều sao. 3 sao nhận đủ tiền công, 2 sao nhận 80%, 1 sao nhận 60%. Mỗi sao thêm 3 số điện vào pin.',
    play:[['de-che-nang-luong','Chơi ngay']]
  },
  {
    id:'cong-ty-xay-dung',name:'Công ty xây dựng',cover:'build',people:'1 người',
    goal:'Dựng nhà đúng bản vẽ với ít khối nhất, rồi xây thêm tầng cho cả chuỗi kinh doanh.',
    steps:['Trong Nhận việc, chọn nơi cần xây và cỡ công trình. Khu phố lúc nào cũng có việc và không tốn vật liệu.','Đợi thợ làm móng xong thì chạm lô đất để mở bản vẽ.','Chạm ô để thêm khối, chọn Bớt để gỡ khối. Số ở mép dưới là độ cao nhìn từ trước của từng cột, số ở mép phải là độ cao nhìn từ bên của từng hàng.','Mọi số đều có dấu ✓ thì bấm Dựng nhà. Thợ sơn và lợp mái xong, chạm lần nữa để bàn giao và nhận tiền.','Trong Vật liệu, mua lúc đang rẻ. Trong Chuỗi, dùng vật liệu xây thêm tầng cho các trò khác.'],
    figure:<strong>🧱 → 📐 → 🏗️ → 🏠 → 🪙</strong>,caption:'Xây xong nhà, tiền vào ví chung.',
    tips:['Một khối cao đặt ở chỗ giao nhau lo được cả hàng lẫn cột, nhờ vậy tốn ít khối hơn.','Ô có cây không xây được. Từ cấp 2 mới có cây.','Máy tính: chuột phải để bớt khối. Hình khối bên cạnh có bóng xanh lá ở chỗ đã đúng, đỏ ở chỗ cao quá.','Để sau thì các khối đã xếp vẫn còn. Nhanh tay kịp giờ được thêm 25% tiền.','Hàng tái chế của Nhà máy tái chế đổi được thành gạch, thép và kính.','Mỗi loại nhà mới trong Khu mẫu tăng 1% tiền công.'],
    score:'Ít khối nhất được 3 sao và đủ tiền công, 2 sao nhận 80%, 1 sao nhận 60%. Tiền vật liệu luôn được trả lại kèm thêm 10%.',
    play:[['cong-ty-xay-dung','Chơi ngay']]
  },
  {
    id:'gara-o-to',name:'Gara ô tô',cover:'garage',people:'1 người',
    goal:'Nhận xe hỏng, lắp bánh răng trong hộp máy cho xe nổ máy, trả khách lấy tiền và làm mới tám chiếc xe cổ.',
    steps:['Nhận xe ở khu phố hoặc ở các trò khác trong chuỗi. Xe mỗi nơi cần đồ nghề khác nhau','Mở máy, chọn cỡ bánh răng rồi chạm vào trục để lắp. Chạm lần nữa để gỡ','Hai bánh chạm nhau thì quay ngược chiều nhau. Nối từ động cơ tới bánh xe sao cho bánh xe quay đúng chiều mũi tên cam','Đậy nắp máy, chờ rửa và sơn khô rồi trả xe','Mua xe cổ, sửa máy, gò vỏ, chọn màu sơn và hình dán để đưa vào phòng trưng bày'],
    figure:<strong>🔥 → ⚙️ → ⚙️ → 🛞 → 🪙</strong>,caption:'Xe nổ máy, tiền vào ví chung.',
    score:'Bánh xe chạy tới được 1 sao, quạt mát quay thêm 1 sao, đèn sáng thêm 1 sao. Mỗi xe cổ làm xong tăng tiền công 3%. Nhanh tay kịp giờ thêm 25% tiền.',
    tips:['Bánh xe chạy lùi thì thêm hoặc bớt một bánh ở giữa','Ba bánh chạm nhau thành vòng sẽ kẹt cứng','Bảo dưỡng giúp mười ba trò kia làm nhanh hơn hoặc kiếm thêm xu trong vài giờ','Phụ tùng, lọ thủy tinh và túi vải từ Nhà máy tái chế đổi được thành đồ nghề'],
    play:[['gara-o-to','Chơi ngay']]
  },
  {
    id:'quan-ly-san-bay',name:'Quản lý sân bay',cover:'airport',people:'1 người',
    goal:'Nhận chuyến bay, xếp chỗ sao cho khách nào cũng vui, đón máy bay lấy tiền và mở tám đường bay mới.',
    steps:['Nhận khách ở khu phố hoặc ở các trò khác trong chuỗi. Đoàn mỗi nơi cần đồ dùng khác nhau','Chạm một khách để xem điều ước rồi chạm ghế trống. Chạm khách đang ngồi rồi chạm ghế khác để đổi chỗ, chạm lại chính khách đó để mời đứng dậy','Khách vui có dấu ✓ xanh. Khách chưa vui có dấu ✗ cam','Cất cánh, chờ máy bay hạ cánh rồi nhận tiền','Mở đường bay mới, xếp chỗ chuyến khai trương, sơn máy bay và nhận bưu thiếp'],
    figure:<strong>🪟 💺 💺 🚶 💺 💺 🪟</strong>,caption:'Ghế ngoài sát cửa sổ, ghế trong sát lối đi.',
    score:'Mọi khách đều vui được 3 sao, từ 80% được 2 sao, từ 60% được 1 sao. Mỗi bưu thiếp tăng tiền công 3%. Nhanh tay kịp giờ thêm 25% tiền.',
    tips:['🪟 cửa sổ, 🚶 lối đi, ⏪ hàng đầu, ⏩ hàng cuối, ❤️ ngồi cạnh bạn, 🚫 không ngồi gần','Hai ghế cạnh nhau là hai ghế cùng hàng, cùng một bên lối đi. Ngồi ngay trước hoặc sau cũng tính là gần','Xếp khách có hai điều ước trước, khách dễ tính sau','Đưa khách du lịch tới mười ba trò kia để mỗi lần làm việc ở đó được thêm xu'],
    play:[['quan-ly-san-bay','Chơi ngay']]
  },
  {
    id:'xuong-noi-that',name:'Xưởng nội thất',cover:'furniture',people:'1 người',
    goal:'Nhận đơn, xẻ tấm gỗ thành các miếng vừa khít, đóng đồ giao khách và bày nội thất cho cả chuỗi kinh doanh để thu tiền thuê.',
    steps:['Nhận đơn ở khu phố hoặc ở các trò khác trong chuỗi. Mỗi nơi cần vật liệu khác nhau','Kéo từ góc này sang góc kia của tấm gỗ để xẻ một miếng chữ nhật, hoặc chạm lần lượt hai góc. Chạm miếng đã xẻ để gỡ','Mỗi miếng phải chứa đúng một con số và có số ô bằng con số đó. Miếng đúng đổi sang màu xanh','Lắp ráp, chờ sơn khô rồi giao khách nhận tiền','Ở mục Bày biện, đóng đồ đặt tại từng trò. Trò đó làm việc thật thì có tiền thuê, nhớ ghé thu'],
    figure:<strong>🪵 2×3 = 6 ✓</strong>,caption:'Miếng rộng 2 ô, cao 3 ô phải chứa đúng số 6.',
    score:'Mọi miếng đều đúng được 3 sao, từ 80% được 2 sao, từ 60% được 1 sao. Mỗi mẫu đẹp đã trưng bày tăng tiền công 3%. Nhanh tay kịp giờ thêm 25% tiền.',
    tips:['Tìm số lớn nằm sát mép trước, số đó ít cách xẻ nhất','Số 5 và số 7 chỉ xẻ được thành một hàng hoặc một cột','Mỗi nơi giữ tối đa 10 lượt tiền thuê, để lâu không thêm nữa','Phụ tùng, túi vải và hộp giấy từ Nhà máy tái chế đổi được thành vật liệu'],
    play:[['xuong-noi-that','Chơi ngay']]
  },
  {
    id:'van-chuyen-hang-hoa',name:'Vận chuyển hàng hóa',cover:'freight',people:'1 người',
    goal:'Vạch đường xe tải, giao nông sản và kiếm xu cho ví chung.',
    steps:['Chở nguyên liệu từ trại đến nhà máy, hoặc chở hàng từ trại hay nhà máy đến bếp, siêu thị và kho cảng. Kho cảng cũng gửi được hàng đi. Nếu chưa có hàng, nhận đơn thuê ra cảng.','Từ xe tải, chạm các nút kề nhau hoặc dùng phím mũi tên. Chạm lại một nút đã đi để lùi. Nút đỏ bị chặn, nút cam mất gấp đôi thời gian.','Chọn Xuất phát để lấy hàng. Đến nơi, bấm Giao hàng để nhập kho đích và thu cước.'],
    figure:<strong>🌾　🚚　🍽️　🛒</strong>,caption:'Cước giao hàng được cộng thẳng vào ví chung.',
    tips:['Mỗi sao trên đường thêm 8 xu. Đi nhanh được thêm tối đa 16 xu.','Gara cho nâng động cơ và thùng xe. Khi kho đích đầy, hãy xếp hàng lên kệ rồi thử lại hoặc trả hàng về kho gửi.','Xe vẫn chạy khi bạn rời trang. Chỉ trại chính của trình duyệt được kết nối.'],
    score:'Tiền cước tính theo số món, sao và thời gian của tuyến đã chọn. Trả hàng sẽ không nhận cước.',
    play:[['van-chuyen-hang-hoa','Chơi ngay']]
  },
  {
    id:'nha-hang-hanh-phuc', name:'Nhà hàng hạnh phúc', cover:'bistro', people:'Một chủ quán · Bạn bè ghé giúp',
    goal:'Biến quán ăn nhỏ thành chuỗi nhà hàng với thực đơn và cách bài trí của riêng bạn.',
    steps:['Khách tự tìm chỗ. Chạm bong bóng trên bàn để nhận đơn, mang món, thu tiền hoặc dọn đĩa. Nhân viên sẽ tự làm khi bạn bận.','Trong Bài trí, chọn món đồ rồi chạm ô trống để đặt. Chạm bàn, bếp hoặc cửa để chuyển chỗ. Cửa phải ở một trong hai mép phía trước.','Tuyển người, đào tạo và nghiên cứu món mới để phục vụ tốt hơn. Chia sẻ mã quán để bạn bè đến phụ việc.'],
    tips:['Tiền bán món và tiền boa vào ví chung với trại và siêu thị. Từ Kho của Nông trại vui vẻ, gửi nguyên liệu sang nhà hàng. Trong Món ăn, chọn Bếp nông trại và nấu một suất cho khách kế tiếp. Nếu khách bỏ đi, suất ăn sẽ dành cho khách sau.','Tim thể hiện thời gian khách còn chờ. Trang trí giúp khách kiên nhẫn và boa thêm.','Mỗi lần thu tiền được 10 kinh nghiệm. Đạt cấp 41 để mở chi nhánh.','Tiến độ gắn với cookie trình duyệt. Khi quay lại, quán tự cộng doanh thu vắng mặt tối đa 8 giờ và mô phỏng khoảng 99 giây gần nhất.'],
    figure:<strong>🍜　→　💕　→　🪙</strong>,caption:'Chăm khách nhanh để nhận thêm tiền boa.',
    score:'Cấp tối đa 50. Phục vụ càng nhiều, quán càng phát triển.',
    play:[['nha-hang-hanh-phuc','Chơi ngay']]
  },
  {
    id:'nong-trai-vui-ve', name:'Nông trại vui vẻ', cover:'farm', people:'1–8 người',
    goal:'Trồng trọt, nuôi thú, chế biến nông sản và cùng bạn bè lập hợp tác xã.',
    steps:['Chọn hạt giống rồi chạm ô đất trống để gieo. Cà rốt luôn miễn phí.','Chạm cây để tưới một lần, giảm nửa thời gian còn lại. Chạm lần nữa khi chín để thu hoạch.','Xây chuồng, mua vật nuôi rồi cho ăn để lấy trứng, sữa, len hoặc nấm truffle do heo tìm được.','Bán sản phẩm trong Kho để mở đất và xây công trình.'],
    figure:<strong>🌱　💧　🥕　🧺　🪙</strong>,caption:'Cây và vật nuôi vẫn phát triển khi bạn rời trang.',
    tips:['Trong Kho, chọn sản phẩm và số lượng rồi gửi miễn phí tới nhà hàng hoặc siêu thị của bạn trên trình duyệt này. Hàng rời trại ngay, tiền bán tự vào ví chung của ba trò.','Ghé Chuồng để nuôi ong, cá và trồng cây ăn quả lâu năm. Nắng ấm và đúng mùa mỗi yếu tố giúp cây lớn nhanh hơn 10%.','Trong Xây, mua máy kéo để gieo đồng loạt và máy gặt để có thêm kinh nghiệm. Mở Xưởng để xay lúa mì thành bột, nướng bánh rồi làm hamburger.','Vận tải có xe tải và tàu xuất khẩu. Giao đúng hàng và quay lại nhận tiền. Sân vườn cho phép đặt nhà, đường, hồ, hoa và hàng rào.','Chợ cho phép mỗi trại bán một món với giá tự chọn. Tạo hoặc nhập mã Hội để cùng góp 10 món mỗi ngày.','Mục Đơn có ba vị khách mỗi ngày, trả cao hơn bán ở Kho.','Mùa đổi mỗi tuần, vài món bán thêm 30%. Mỗi ngày có thể gặp Phiên chợ, Mưa rào hoặc Ngày hội mùa.','Mời tối đa 7 người ghé trại bằng mã hoặc liên kết. Khách có thể tưới giúp.','Lưu mã khôi phục trong mục Bạn bè để mở lại trại ở máy khác hoặc sau khi xóa cookie. Không gửi mã này cho ai.'],
    score:'Thu hoạch và thu sản phẩm để nhận kinh nghiệm. Cây lớn càng lâu càng cho nhiều điểm, cấp càng cao càng cần nhiều điểm hơn. Quà hằng ngày làm mới lúc 0 giờ Việt Nam.',
    play:[['nong-trai-vui-ve','Chơi ngay']]
  },
  {
    id:'gap-thu-bong-3d', name:'Gắp thú bông 3D', cover:'claw', people:'1–8 người',
    goal:'Điều khiển móc gắp, căn chính giữa thú rồi đưa về cửa nhận quà.',
    steps:['Dùng WASD, các phím mũi tên hoặc chạm vào sàn máy để di chuyển.','Đổi sang góc nhìn từ trên để canh tâm. Nhấn Space hoặc nút Gắp để hạ móc. Móc luôn đung đưa, hãy chờ đúng lúc.','Thú hiếm nhiều điểm hơn và đòi hỏi căn chính xác hơn. Gắp liên tiếp nhận thêm tối đa 100 điểm mỗi lượt.'],
    figure:<strong>🧸　🐰　🐱　🐸</strong>,caption:'Mỗi lượt online có 25 giây ngắm. Hết thời gian sẽ mất lượt.',
    tips:['Đổi góc nhìn để căn chiều sâu. Nếu thú tuột hãy đưa tâm gần giữa hơn.','Bộ sưu tập lưu trên trình duyệt của bạn.'],
    score:'Trong trận đấu, người có tổng điểm cao nhất thắng. Người đồng điểm cùng thắng.',
    play:[['gap-thu-bong-3d','Chơi ngay']]
  },
  {
    id:'dau-gia-kho-hang-bi-an', name:'Đấu giá kho hàng bí ẩn', cover:'auction', people:'1–12 người',
    goal:'Khởi đầu với 10.000 xu. Định giá kho, trả giá và bán đồ để có tổng tài sản cao nhất.',
    steps:['Quan sát 6 thùng. Trả 60 xu để soi riêng một thùng mỗi ngày, trừ đấu mù.','Đến lượt, tăng ít nhất 100 xu hoặc bỏ cuộc đến hết phiên. Người cuối giữ giá mua kho.','Mở thùng, sửa đồ hỏng rồi bán hoặc giữ chờ giá tốt. Chuyển ngày sẽ tự nhận các thùng chưa mở.'],
    figure:<strong>📦　🔎　🔨　🪙</strong>,caption:'Đấu tốc độ giới hạn 8 giây một lượt. Online bình thường có 30 giây trả giá và 60 giây kiểm kho.',
    tips:['Lúc chưa tới lượt vẫn mua, bán và sửa đồ được.','Chợ đổi giá mỗi ngày. Khi sinh tồn, đồ có thể tự bán để trả phí thuê kho.','Chung máy nên chuyển thiết bị khi có màn che lượt. Sự nghiệp tự lưu trên trình duyệt.'],
    score:'Tài sản bằng tiền mặt cộng giá bán đồ đang giữ. Người có tài sản cao nhất thắng. Sự nghiệp còn yêu cầu đạt mốc sau 15 ngày: Dễ 25.000, Vừa 22.000, Khó 18.000 xu.',
    play:[['dau-gia-kho-hang-bi-an','Chơi ngay']]
  },
  {
    id:'quan-ly-cong-vien-giai-tri', name:'Quản lý công viên giải trí', cover:'park', people:'1–4 người',
    goal:'Xây điểm vui chơi, bán vé và cân đối doanh thu với mức hài lòng của khách.',
    steps:['Chọn ô đất rồi chọn công trình. Bắt đầu với ít nhất một trò chơi để đón khách.','Chỉnh giá vé, số nhân viên và xem dự báo trước khi mở cửa.','Kiểm tra báo cáo cuối ngày. Sửa công trình hỏng, nâng cấp và mở thêm đất.'],
    figure:<strong>🎡　🎟️　🎢　🍦</strong>,caption:'Một nhân viên phục vụ tốt 45 khách. Hãy chú ý thời tiết và sức chứa.',
    tips:['Mùa đổi sau 5 ngày. Công trình hợp mùa hút khách hơn 35%.','Cách một ngày có khách đặc biệt. Xây sẵn công trình họ thích để được thưởng.','Đặt quầy hàng cạnh trò chơi để bán thêm 1 xu mỗi khách, đặt vườn hoa cạnh trò chơi để hút thêm khách.','Online có 90 giây mỗi ngày. Khi hợp tác, người chưa chốt vẫn có thể chỉnh công viên chung.','Còn dưới 200 xu thì nhận được cứu trợ, mỗi ngày một lần và bị trừ 20% hài lòng.'],
    score:'Đối đầu tính tiền mặt, lượng khách, độ hài lòng và 70% giá trị công trình theo cấp. Hợp tác cùng thắng khi đạt mục tiêu.',
    play:[['quan-ly-cong-vien-giai-tri','Chơi ngay']]
  },
  {
    id:'leo-nui-noi-day', name:'Leo núi nối dây 3D', cover:'climb', people:'1–8 người',
    goal:'Đưa tất cả thành viên lên đỉnh núi. Đừng để dây căng kéo cả đội rơi xuống vực.',
    steps:['Dùng WASD và Space. Nhảy khi đứng yên để lấy đà hướng tới bậc kế tiếp, hoặc giữ hướng để tự điều chỉnh.','Giữ E khi đứng trên đá để neo và thu dây cứu người đang treo bên dưới.','Chung máy, người thứ hai dùng phím mũi tên, Enter để nhảy và Shift phải để neo.'],
    figure:<strong>🧗　⛓　🚩　🏔️</strong>,caption:'Mỗi bốn bậc có một trạm nghỉ. Trạm được kích hoạt khi cả đội đã vượt qua.',
    tips:['Đợi bạn bắt kịp trước khi nhảy tiếp. Giữ neo khi có cảnh báo đá rơi.','Trên đỉnh băng, để ý gió và đà trượt.','Hang Pha Lê không có gió, nhưng bệ xanh ngọc co lại rồi nở ra. Hãy nhảy lúc bệ đang rộng.'],
    score:'Đua hai đội chia ghế xen kẽ, đội về đủ trước thắng. Thử thách một mạng kết thúc ngay khi có người rơi sâu. Kỷ lục thời gian lưu trên máy.',
    play:[['leo-nui-noi-day','Chơi ngay']]
  },
  {
    id:'hai-tac-san-kho-bau', name:'Hải tặc săn kho báu 3D', cover:'pirates', people:'1–20 người',
    goal:'Lái tàu trên quần đảo, săn rương, đấu hạm hoặc hợp sức hạ quái vật.',
    steps:['Dùng WASD, phím mũi tên hoặc cần cảm ứng. Bản đồ hướng Bắc lên trên.','Giữ Space bắn pháo tự ngắm trong 48 đơn vị. E bắn đạn nổ, Q thả mìn.','Rương vàng hồi 20 máu. Tránh lốc xoáy, bão đẩy tàu và sương mù hạn chế tầm nhìn.'],
    figure:<strong>⛵　🧭　💰　🐙</strong>,caption:'Trong Thế giới tự do, giá ở cảng A, B và C lên xuống liên tục: mua lúc rẻ, bán lúc đắt.',
    tips:['Phòng online ít tàu thì vùng biển Sinh tồn hẹp hơn và có ít rương hơn, đông tàu thì ngược lại.','Trong Sinh tồn, ở trong vòng an toàn. Đấu đội xếp hai phe xen kẽ và bù chỗ trống bằng máy.','Phiêu lưu yêu cầu ba rương, một mạng và trở về cảng A.'],
    score:'Đấu máy cần 3 mạng, đấu đội cần 10 mạng, săn kho báu cần 6 rương. Đấu máy, Sinh tồn, Đấu đội và Săn kho báu chọn được 1, 3 hoặc 5 hiệp: thắng quá nửa số hiệp là thắng trận. Nâng cấp lưu trên trình duyệt và chỉ áp dụng khi chơi riêng.',
    play:[['hai-tac-san-kho-bau','Chơi ngay']]
  },
  {
    id:'thu-phuc-thu-cung', name:'Thu phục thú cưng', cover:'pets', people:'1–10 người',
    goal:'Kết bạn với 12 loài thú, luyện cấp và chinh phục bốn thủ lĩnh.',
    steps:['Chọn bạn đồng hành, khám phá và làm yếu thú hoang trước khi dùng ấn.','Đánh thường hoặc thủ để nạp năng lượng. Kỹ năng và hồi máu tốn 2 năng lượng.','Thắng thủ lĩnh để mở vùng mới. Trong trại, đổi thú và tiến hóa ở cấp 4 và 9.'],
    figure:<strong>🌱　🔥　💧　⚡</strong>,caption:'Lá thắng Điện, Điện thắng Nước, Nước thắng Lửa, Lửa thắng Lá.',
    tips:['Thú về trại sẽ hồi đầy máu. Tiến trình phiêu lưu lưu trên trình duyệt.','Online chọn thú ở phòng chờ. Sau 20 giây máy tự đánh thường nếu chưa chọn.'],
    score:'Đấu tay đôi tối đa 20 lượt, ai còn nhiều máu hơn sẽ thắng. Khi săn thủ lĩnh, cả đội cùng thắng nếu hạ được thủ lĩnh.',
    play:[['thu-phuc-thu-cung','Chơi ngay']]
  },
  {
    id:'cau-long-sieu-cap', name:'Cầu lông siêu cấp', cover:'badminton', people:'1–4 người',
    goal:'Đưa cầu chạm sân đối phương. Chọn phông cao, bỏ nhỏ hoặc đập cầu khi cầu sang sân mình.',
    steps:['Chọn đánh đơn hoặc đôi. Trong trận đôi người đứng trước đỡ cầu gần lưới, người phía sau đỡ cầu dài.','Điểm của bên giao là số chẵn thì giao từ ô phải, số lẻ thì từ ô trái, cầu luôn bay chéo sân. Thắng pha cầu thì được giao tiếp. Đánh đôi, bên đang giao ghi điểm thì hai người đổi ô cho nhau.','Nhân vật tự chạy. Khi thanh thời gian vào vùng xanh, bấm phím hoặc chạm nút đánh.','Ba lần trả cầu nạp đầy năng lượng để tung Sấm sét.'],
    figure:<strong>🏸　⚡　🏆</strong>,caption:'Người 1 dùng A S D F, người 2 dùng J K L và dấu chấm phẩy.',
    tips:['Đập cầu trước vùng đỏ. Khi quá muộn hãy phông cao cứu cầu.','Chọn 3 ván thì thắng 2 ván trước là thắng trận. Điểm về 0 sau mỗi ván, bên vừa thắng giao trước.','Ở phòng online, ghế 1 và 3 cùng đội, ghế 2 và 4 cùng đội.','Thời tiết chọn trước trận: gió đổi hướng sau mỗi điểm và đẩy cầu đi lệch, mưa làm cầu nhanh và thấp, tuyết làm cầu chậm và bổng.'],
    score:'Chạm mốc 5, 11 hoặc 21 điểm và dẫn hai điểm để thắng. Nếu giằng co, ai đạt mốc cộng 9 trước sẽ thắng.',
    play:[['cau-long-sieu-cap','Chơi ngay']]
  },
  {
    id:'may-ban-da', name:'Máy bắn đá công thành', cover:'siege', people:'1–8 người',
    goal:'Phá hết thành đối phương. Nhắm vào chân tháp để các tầng phía trên đổ theo.',
    steps:['Kéo trên chiến trường hoặc chỉnh góc và lực. Đường chấm cho biết đoạn đầu quỹ đạo.','Xem chiều gió trước mỗi lượt. Chọn đạn rồi bấm Bắn.','Đá tảng dùng vô hạn. Đạn tách ba tỏa ở đỉnh, đá nảy bật hai lần, băng giá khóa đạn đặc biệt của đối thủ một lượt khi trúng.'],
    figure:<strong>🏰　☄　🏰</strong>,caption:'Gió đổi sau mỗi phát. Đạn có thể phá cả thành mình.',
    tips:['Đá nảy hữu ích khi bắn thấp. Phá từ hai khối dưới cùng một cột để làm sập phần trên.','Online chia đội xen kẽ theo thứ tự vào. Mỗi lượt 35 giây, hết giờ máy tự bắn.','Đất ướt làm đá nảy không nảy, ban đêm đường ngắm ngắn lại, thành kính vỡ dây chuyền, trên mặt trăng đạn bay rất xa. Xem ghi chú dưới tên chiến trường.'],
    score:'Đội còn nhiều khối hơn sau 32 lượt thắng nếu cả hai thành vẫn đứng.',
    play:[['may-ban-da','Chơi ngay']]
  },
  {
    id:'dieu-phoi-duong-sat', name:'Điều phối đường sắt 3D',cover:'rail',people:'1–4 người',
    goal:'Đưa tàu về đúng ga ghi trên đầu tàu trước khi hết giờ.',
    steps:['Tàu chạy từ trái sang phải. Đèn đỏ giữ tàu trước điểm nhập làn. Khi hai tàu sắp tới cùng lúc, chặn một bên rồi mở lại khi tàu trước qua cầu.','Bấm ghi giữa để chọn nhánh AB hoặc CD, sau đó chọn ga trên nhánh đó trước khi đầu tàu qua ghi.','Online chia việc theo tên trên các nút. Nếu bạn rời trận, đồng đội tiếp quản.'],
    figure:<strong>🚂 B → AB → B</strong>,caption:'Đường vàng là hướng đã chọn.',
    tips:['Đừng để hai tàu bám nhau quá sát trên đoạn chung.','Sai ga hoặc va chạm làm mất một tim.','Mưa và tuyết làm ghi chuyển chậm nên phải bấm sớm. Trời sương mù, chữ ga chỉ hiện khi tàu qua đèn. Tàu dễ vỡ chờ quá 9 giây là mất tim.'],
    score:'Đạt chỉ tiêu để thắng. Nếu không mắc lỗi, nhận ba sao. Chế độ vô tận kéo dài đến khi hết tim. Ván online ở ba ca đầu được ghi vào bảng xếp hạng, cả đội chung kết quả. Vô tận và chơi một mình không tính.',
    play:[['dieu-phoi-duong-sat','Chơi ngay']]
  },
  {
    id:'dau-truong-robot-3d', name:'Đấu trường robot 3D', cover:'robot', people:'1–8 người',
    goal:'Hạ 5 robot trước đối thủ hoặc dẫn đầu khi hết 90 giây.',
    steps:['Chọn khung robot và vũ khí. Khi chơi online, bạn có thể đổi trang bị ở phòng chờ.','Di chuyển bằng WASD, phím mũi tên hoặc cần cảm ứng. Giữ Space hoặc nút Bắn để tự ngắm đối thủ gần nhất không bị chắn.','Nhấn E để bật khiên trong 1,5 giây. Nhặt hộp chữ thập xanh ở giữa sàn để hồi giáp.'],
    figure:<strong>🤖　⚡　🤖</strong>,caption:'Núp sau trụ để tránh đạn, rồi vòng ra phản công.',
    tips:['Súng chùm mạnh ở gần. Pháo nặng bắn chậm. Liên thanh thích hợp để bám đuổi.','Robot bị hạ sẽ hồi sinh sau 2 giây. Khiên cần 7 giây để nạp lại.'],
    score:'Mỗi lần hạ đối thủ được 1 điểm. Nếu bằng điểm cao nhất khi hết giờ, trận đấu hòa.',
    play:[['dau-truong-robot-3d','Chơi ngay']]
  },
  {
    id:'bit-mat-chi-duong-3d', name:'Bịt mắt chỉ đường 3D', cover:'blind', people:'1–8 người',
    goal:'Phối hợp theo cặp để nhặt đủ ngọc rồi đến cổng cờ trước khi hết giờ.',
    steps:['Hai ghế liền nhau thành một đội. Người dẫn nhìn toàn bản đồ, người bịt mắt chỉ thấy sát chân.','Dùng WASD, phím mũi tên hoặc nút cảm ứng. Người dẫn gửi tối đa 5 hướng, người bịt mắt làm theo từ trái sang phải.','Mỗi lần di chuyển tiêu thụ một chỉ dẫn. Người dẫn có thể xóa chuỗi và gửi lại. Tránh gai đỏ vì chúng làm bạn đứng yên 2 giây.'],
    figure:<strong>🧭　→　💎　→　🏁</strong>,caption:'Hướng trên luôn là phía trên màn hình của cả hai người.',
    tips:['Nhìn vị trí đồng đội và các mũi tên đã gửi trước khi thêm hướng mới.','Máy có thể dẫn đường hoặc làm theo lệnh. Chơi lại sẽ đảo vai.'],
    score:'Một đội chơi đua với thời gian. Nếu có nhiều đội, đội về đích đầu tiên thắng. Hết giờ mà chưa có đội nào về đích thì tất cả cùng thua.',
    play:[['bit-mat-chi-duong-3d','Chơi ngay']]
  },
  {
    id:'dai-chien-bong-ne-3d', name:'Đại chiến bóng né 3D', cover:'dodge', people:'1–12 người',
    goal:'Ném trúng đối thủ và né bóng để giữ đồng đội trên sân. Thắng hai hiệp để thắng trận.',
    steps:['Ghế lẻ thuộc đội xanh, ghế chẵn thuộc đội cam. Bạn có vòng trắng. Dùng WASD, mũi tên hoặc cần cảm ứng để di chuyển trong nửa sân của mình.','Nhấn Space để ném vào đối thủ được đánh dấu. Bóng tự nạp lại. Nhấn Q để lướt né theo hướng đang chạy.','Nhấn E ngay trước khi bóng tới để bắt bóng, loại người ném và cứu một đồng đội đã bị loại.'],
    figure:<strong>🔵　☄️　🟠</strong>,caption:'Các nút Ném, Bắt và Né cũng dùng được trên điện thoại.',
    tips:['Bắt bóng chỉ có hiệu lực trong 0,45 giây. Đợi bóng đến gần rồi nhấn.','Khi bị loại, bạn có thể quay lại nếu đồng đội bắt bóng thành công.'],
    score:'Mỗi hiệp kéo dài 40 giây. Loại hết đội kia hoặc còn nhiều người hơn khi hết giờ để thắng hiệp. Tối đa ba hiệp, bằng điểm thì hòa.',
    play:[['dai-chien-bong-ne-3d','Chơi ngay']]
  },
  {
    id:'bong-chuyen-bai-bien-3d', name:'Bóng chuyền bãi biển 3D', cover:'volley', people:'1–6 người',
    goal:'Đưa bóng chạm cát bên sân đối thủ. Đội nào đạt đủ điểm trước và hơn ít nhất 2 điểm sẽ thắng.',
    steps:['Chọn trận tới 7, 15 hoặc 21 điểm. Ghế lẻ vào đội xanh, ghế chẵn vào đội cam. Máy bù đủ hai đội. Bạn có vòng trắng dưới chân.','Di chuyển bằng cần cảm ứng, WASD hoặc phím mũi tên đến vòng dự báo bóng rơi. Đứng gần bóng để tự đỡ.','Nhấn Space để giao bóng hoặc nhảy đập. Nhảy sát lưới để chắn bóng. Nhấn E trước khi đỡ để chuyền cho đồng đội.'],
    figure:<strong>🏝️　🏐　🌊</strong>,caption:'Di chuyển ngang sân khi chạm bóng để điều hướng cú đánh.',
    tips:['Mỗi đội được chạm tối đa ba lần. Khi đánh đơn, hãy nhảy đúng lúc bóng hạ xuống.','Sau vài giây hệ thống sẽ tự giao bóng. Bóng không qua lưới hoặc rơi ngoài sân sẽ mất điểm.'],
    score:'Mỗi pha thắng được một điểm và quyền giao bóng. Trận không tính giờ. Khi 6–6, 14–14 hoặc 20–20, hai đội đánh tiếp tới khi một đội hơn 2 điểm.',
    play:[['bong-chuyen-bai-bien-3d','Chơi ngay']]
  },
  {
    id:'tau-ngam-gap-nan-3d', name:'Tàu ngầm gặp nạn 3D', cover:'submarine', people:'1–8 người',
    goal:'Đưa tàu tới trạm cứu hộ trước khi hết giờ, hết oxy hoặc nước ngập kín khoang.',
    steps:['Chọn trạm bằng nút trên màn hình hoặc phím 1–8. Nhân vật có vòng trắng sẽ đi đến trạm và tự làm việc.','Ưu tiên các trạm đỏ. Vá vỏ tàu để chặn nước tràn, chạy bơm hút nước, duy trì điện và oxy.','Khi sonar báo vật cản, chọn hướng an toàn bằng ↑ hoặc ↓. Nhân vật sẽ tới bánh lái. Nếu không kịp, tàu bị va đập.'],
    figure:<strong>⚙️　🚢　🛟</strong>,caption:'Chia nhau sửa tàu và canh hướng đi.',
    tips:['Máy hỗ trợ sửa chữa, bơm nước và tạo oxy. Người chơi quyết định hướng lái.','Trạm tăng tốc giúp rút ngắn hành trình. Sonar hỏng sẽ che hướng an toàn cho đến khi được sửa.'],
    score:'Cập bến được một sao. Thêm một sao khi tránh mọi va chạm và một sao khi còn ít nhất 20 giây.',
    play:[['tau-ngam-gap-nan-3d','Chơi ngay']]
  },
  {
    id:'biet-doi-cuu-hoa-3d', name:'Biệt đội cứu hỏa 3D', cover:'rescue', people:'1–8 người',
    goal:'Dập hết lửa và đưa mọi người về trạm chữ thập xanh trước khi hết giờ.',
    steps:['Đi bằng WASD, phím mũi tên hoặc cần cảm ứng. Bạn có vòng sáng dưới chân.','Giữ Space hoặc Phun nước để dập đám cháy gần nhất trong tầm nhìn. Về trạm để nạp nước.','Đứng cạnh người có dấu chấm than, nhấn E hoặc Cứu người rồi đưa họ về trạm. Nhấn E lần nữa để đặt xuống.'],
    figure:<strong>🔥　🚒　🏥</strong>,caption:'Chia nhau cứu người và khống chế lửa.',
    tips:['Lửa lan sang ô bên cạnh. Đứng trong lửa quá lâu sẽ bị đưa về trạm.','Khi cõng người bạn đi chậm và không thể phun nước. Máy hỗ trợ khi đội dưới ba người.'],
    score:'Hoàn thành được một sao. Thêm một sao nếu không ai quá nhiệt và một sao nếu còn ít nhất một phần ba thời gian.',
    play:[['biet-doi-cuu-hoa-3d','Chơi ngay']]
  },
  {
    id:'chuyen-nha', name:'Chuyển nhà siêu quậy 3D', cover:'moving', people:'1–4 người',
    goal:'Đưa tất cả đồ đạc qua vạch sọc vàng vào thùng xe trước khi hết giờ.',
    steps:['Dùng WASD, phím mũi tên hoặc cần điều khiển để đi. Đứng sát món đồ có vòng sáng rồi nhấn E hoặc Nâng.','Giữ Q hoặc R để xoay khi đang khiêng. Đi cùng hướng với bạn để khiêng nhanh hơn. Nhấn E để thả, Space để ném theo hướng nhìn.','Đưa đồ vào đuôi xe bên phải. Xe tự xếp hàng. Ở chung cư, đợi sàn nâng hạ xuống.'],
    figure:<strong>📦　→　🚚</strong>,caption:'Hai người có thể nâng cùng một món đồ.',
    tips:['Ném qua cửa sổ có bệ vàng bên cạnh lối chính. Bình sứ, ti vi và đèn dễ hỏng khi va mạnh.','Trên băng hãy phanh sớm. Băng chuyền đẩy đồ về phía xe.','Mười màn sau có mưa trơn, gió đẩy đồ, trời tối và đồ dễ vỡ. Xem ghi chú dưới tên địa điểm trước khi bắt đầu.'],
    score:'Một sao khi chuyển đủ đồ, thêm một sao nếu không hỏng đồ và một sao nếu dùng dưới 65% thời gian. Cả đội chung kết quả.',
    play:[['chuyen-nha','Chơi ngay']]
  },
  {
    id:'xay-cau', name:'Kỹ sư xây cầu 3D', cover:'bridge', people:'1–4 người',
    goal:'Đưa xe qua sông với chi phí thấp nhất. Hai chốt vàng là gối cố định.',
    steps:['Mặt đường đã lát sẵn. Chọn vật liệu rồi kéo giữa hai chốt hoặc chạm lần lượt hai đầu.','Dựng các tam giác chung cạnh để phân tải. Chọn Xóa rồi chạm giữa thanh để tháo.','Thử tải để xem độ võng và ứng suất. Thanh đỏ sắp gãy. Sửa thiết kế rồi thử lại.'],
    figure:<strong>▲ △ ▲ △ ▲</strong>,caption:'Gỗ rẻ, thép khỏe, cáp chỉ chịu kéo.',
    tips:['Gỗ và thép dài tối đa √5 ô, cáp tối đa 5 ô. Các thanh chỉ nối tại đầu mút.','Chế độ tự do không giới hạn ngân sách.'],
    score:'Online có 5 phút để nộp một cầu vượt thử tải. Chi phí thấp nhất thắng, bằng tiền ưu tiên người nộp trước.',
    play:[['xay-cau','Chơi ngay']]
  },
  {
    id:'rut-go', name:'Rút gỗ 3D', cover:'timber', people:'1–12 người',
    goal:'Rút một thanh rồi đặt lên đỉnh. Giữ tháp đứng vững qua lượt của mình.',
    steps:['Chạm thanh dưới tầng hoàn chỉnh cao nhất. Xoay góc nhìn bằng cách kéo nền, cuộn hoặc chụm hai ngón để zoom.','Kéo dọc thanh ra một trong hai phía hoặc dùng nút rút. Kéo nhẹ để giảm rung.','Chọn vị trí đặt trên đỉnh. Khi chơi thử thách, chỉ được lấy màu hoặc số yêu cầu.'],
    figure:<strong>🪵　🏗️　🏆</strong>,caption:'Chạm để xem độ khít. Tháp rung mạnh khi trọng tâm gần mép đỡ.',
    tips:['Tháp cao theo số người: 1–4 người 15 tầng, 5–8 người 18 tầng, 9–12 người 21 tầng.','Mời bạn bằng mã phòng. Vào khi đã bắt đầu để xem.','Sinh tồn loại người làm đổ tháp rồi dựng lại cho đến khi còn một người.'],
    score:'Mỗi lần đặt thành công được một điểm. Ngoài sinh tồn, người còn lại nhiều điểm nhất thắng, bằng điểm ưu tiên người vừa hoàn thành lượt gần nhất. Kỷ lục tầng lưu trên thiết bị.',
    play:[['rut-go','Chơi ngay']]
  },
  {
    id:'dai-hoi-tro-choi', name:'Đại hội trò chơi', cover:'cup', people:'2–8 người',
    goal:'Chuyền máy qua từng lượt, tích điểm qua 5 hoặc 10 vòng để giành cúp.',
    steps:['Chọn số người và số vòng, nhập tên từng người.','Đọc luật rồi bấm Sẵn sàng. Chạm đáp án hoặc bấm phím 1–4 trong 14 giây.','Chuyền máy cho người tiếp theo. Mỗi vòng đổi người đi trước.'],
    figure:<strong>🥇　🥈　🥉</strong>,caption:'Mỗi vòng có một trò khác nhau.',
    tips:['Trả lời sai mất một điểm trong lượt, tối thiểu là 0.','Có thể tạm dừng khi cần.'],
    score:'Nhất vòng được 100 điểm, các hạng sau giảm đều tới 10. Không ghi điểm nhận 0. Bằng điểm được đồng hạng.',
    play:[['dai-hoi-tro-choi','Chơi ngay']]
  },
  {
    id:'dai-hoi-mini-game', name:'Đại hội mini game', cover:'festival', people:'1–30 người',
    goal:'Tranh cúp qua chuỗi trò chơi ngắn. Người có tổng điểm cao nhất thắng đại hội.',
    steps:['Chọn giải 3, 5 hoặc 8 vòng. Các trò được bốc ngẫu nhiên, không lặp.','Mỗi vòng có hướng dẫn trước khi bắt đầu. Tất cả cùng chơi trong 14 giây.','Chạm các ô hoặc dùng phím 1–4 theo thứ tự từ trái qua phải, trên xuống dưới. Khi chơi chung máy, người 2 dùng J K L và dấu chấm phẩy.','Xem điểm sau mỗi vòng và bảng tổng kết cuối giải.'],
    figure:<strong>🐹　🧠　🎯　🏆</strong>,caption:'Mỗi lượt đúng được 1 điểm. Phản ứng trong nửa giây khi đèn xanh được 2 điểm. Sai mất 1 điểm, tối thiểu 0.',
    tips:['Canh tâm cần chốt đúng lúc kim chạm vùng xanh. Đèn xanh cần đợi tín hiệu.','Phòng online nhận 2–30 người, có thể thêm máy để đủ quân số tối thiểu.'],
    score:'Nhất vòng nhận 100 điểm đại hội. Các hạng sau giảm đều tới 10 điểm. Không ghi điểm trong trò thì nhận 0. Đồng hạng chia sẻ cùng mức điểm, bằng tổng điểm cao nhất cùng vô địch.',
    play:[['dai-hoi-mini-game','Chơi ngay']]
  },
  {
    id:'lo-to', name:'Lô tô', cover:'loto', people:'1–30 người',
    goal:'Nghe gọi số, đánh dấu trên vé. Ai kín hàng trước và hô “Kinh!” thì thắng.',
    steps:['Mỗi vé có 3 hàng, mỗi hàng 5 số từ 1 đến 90. Bạn cầm từ 1 đến 3 vé. Chưa ưng thì bấm Đổi vé trước khi gọi số.','Nghe và nhìn số vừa gọi. Trên vé có số đó thì chạm vào để đánh dấu, chạm lại để bỏ. Chọn Tự động thì máy đánh dấu giúp.','Kín đủ số hàng theo luật thì bấm KINH! ngay. Máy dừng gọi và dò vé trước mặt cả phòng.'],
    figure:<strong>🎱　🎟️　📣</strong>,caption:'Kinh nghĩa là kín đủ 5 số của một hàng ngang.',
    extras:[{title:'Luật thắng',items:[['Một hàng','kín 5 số của một hàng ngang bất kỳ.'],['Hai hàng','kín hai hàng nằm trong cùng một vé.'],['Kín vé','kín cả ba hàng của một vé.']]},{title:'Khi hô Kinh',items:[['Cùng Kinh','trong lúc dò vé, ai cũng kín đúng ở số đó mà kịp hô thì cùng thắng.'],['Hô nhầm','chưa đủ mà hô thì không được hô trong 3 số tiếp theo.'],['Sót số','đã đủ nhưng quên đánh dấu thì máy nhắc, dò lại rồi hô tiếp, không bị phạt.'],['Không ai hô','gọi hết 90 số mà không ai hô thì ván hòa.']]},{title:'Gọi số cho vé giấy',items:[['Người hô','máy gọi số cho cả nhà chơi vé giấy. Có thể tạm dừng, đọc lại và nhập số để dò vé.']]}],
    tips:['Nhìn ô Đang chờ để biết ai chỉ còn thiếu một số.','Bỏ sót số thì xem lại các số đã gọi ở dưới vé.','Nếu không nghe giọng đọc, thiết bị của bạn chưa có giọng tiếng Việt. Số và câu hô vẫn hiện trên màn hình.'],
    score:'Lô tô chỉ tính thắng thua, không cược tiền. Phòng online tính ván có từ hai người thật. Rời phòng giữa ván tính là thua. Kỷ lục trên máy là Kinh sau ít số được gọi nhất.',
    play:[['lo-to','Chơi ngay']]
  },
  {
    id:'than-giao-cach-cam',name:'Thần giao cách cảm',cover:'mind',people:'1–12 người',
    goal:'Đoán xem cả nhóm sẽ chọn gì. Càng nhiều người cùng ý, bạn càng được nhiều điểm.',
    steps:['Chọn chủ đề và độ dài ván. Chơi với máy hoặc mời bạn bè vào phòng.','Mỗi câu có 20 giây. Chạm một trong bốn đáp án để chốt bí mật.','Khi tất cả đã chọn hoặc hết giờ, xem nhóm nào trùng ý. Nhấn Câu tiếp khi đã sẵn sàng.'],
    figure:<strong>💭　⚡　💭</strong>,caption:'Không có đáp án đúng hay sai.',
    tips:['Nếu bỏ lỡ một câu, bạn không nhận điểm câu đó.','Cuối ván, xem ai hợp ý với bạn nhất và xem lại từng câu.'],
    score:'Mỗi người chọn giống bạn đem lại 1 điểm. Từ ba người, ai nhiều điểm nhất thắng. Nếu chỉ có hai người, cả hai cùng thắng khi trùng ít nhất một nửa số câu.',
    play:[['than-giao-cach-cam','Chơi ngay']]
  },
  {
    id:'tam-sao-that-ban',name:'Tam sao thất bản',cover:'relay',people:'1–12 người',
    goal:'Viết một câu, vẽ lại lời của người khác và đoán xem tranh tiếp theo kể chuyện gì.',
    steps:['Mỗi người bắt đầu một cuốn sổ bằng câu tự nghĩ hoặc đề gợi ý. Mọi người chơi cùng lúc.','Sổ chuyển sang ghế kế tiếp sau mỗi lượt. Bạn chỉ thấy trang ngay trước đó. Gặp chữ thì vẽ, gặp tranh thì đoán bằng lời.','Hết giờ, trò chơi dùng bản nháp đã lưu. Nếu để trống, máy làm thay.','Cuối ván, mở từng sổ để xem câu chuyện biến đổi. Chọn một trang yêu thích của người khác để bình chọn.'],
    figure:<strong>✍️　→　🖍️　→　💬</strong>,caption:'Mỗi sổ có 3, 5 hoặc 7 trang. Nếu ít người, sổ có thể quay lại với bạn.',
    tips:['Đề có con vật, đồ vật và hành động thường dễ vẽ.','Dùng Ctrl+Z để hoàn tác. Bấm Phát lại để xem tranh hình thành theo từng nét.'],
    score:'Mỗi người có một phiếu. Người nhận nhiều phiếu nhất thắng. Nếu cùng dẫn đầu thì hòa.',
    play:[['tam-sao-that-ban','Chơi ngay']]
  },
  {
    id:'tham-tu-pha-an-3d',name:'Thám tử phá án 3D',cover:'detective',people:'1–6 người',
    goal:'Điều tra vụ trộm, đối chiếu dấu vết và lời khai để xác định thủ phạm trước khi hết giờ.',
    steps:['Chạm số trên hiện trường để đi tới và khám xét. Chạm sàn hoặc dùng WASD, phím mũi tên để di chuyển.','Chọn dụng cụ phù hợp khi đến nơi. Bot có thể giúp thu thập tối đa hai manh mối cho cả đội.','Mở hồ sơ, so sánh màu áo, cỡ giày và huy hiệu. Camera xác định nhân chứng nào đã có mặt lúc xảy ra vụ trộm.','Mỗi người thật chọn một nghi phạm. Quá nửa số người thật phải cùng bỏ phiếu cho một người. Có thể đổi phiếu trước khi đủ đa số.'],
    figure:<strong>🔍　📷　👣　🗂️</strong>,caption:'Số vàng là nơi chưa điều tra. Số xanh là manh mối đã chia sẻ.',
    tips:['Chỉ người có mặt đúng giờ mới khai thật.','Có 8 vụ án. Từ vụ Chuyến tàu đêm trở đi, sợi vải hay dấu giày có thể bị cài để đổ tội: đọc kỹ xem kẻ trộm có hay không có đặc điểm đó.'],
    score:'Cả đội cùng thắng nếu xác định đúng thủ phạm. Kết luận sai hoặc hết giờ thì thua.',
    play:[['tham-tu-pha-an-3d','Chơi ngay']]
  },
  {
    id:'biet-doi-go-bom',name:'Biệt đội gỡ bom',cover:'defuse',people:'1–6 người',
    goal:'Cùng đồng đội giải hết các bảng đố trước khi đồng hồ về 0. Cả đội được phép sai hai lần.',
    steps:['Người thao tác nhấn Phát tín hiệu để gửi cặp ký hiệu. Chỉ người này nhìn thấy bảng đố.','Chuyên gia tìm đúng cặp ký hiệu trong sổ tay rồi chạm vào dòng đó để gửi chỉ dẫn. Có thể gửi lại nếu chọn nhầm.','Người thao tác dùng chỉ dẫn để chọn đáp án, sau đó nhấn Xác nhận. Nếu máy thao tác, máy làm theo chỉ dẫn bạn gửi.','Vai thao tác chuyển sang người tiếp theo sau mỗi bảng. Các chuyên gia có thể trao đổi bằng nút gửi nhanh, không cần micro.'],
    figure:<strong>📟　↔　📖</strong>,caption:'Bảng điều khiển và sổ tay cung cấp hai phần của cùng câu đố.',
    tips:['Đọc ký hiệu theo thứ tự từ trái sang phải.','Với lưới ô vuông, bắt đầu từ ô sáng và đi lần lượt theo từng mũi tên.'],
    score:'Đội thắng khi mở hết các khóa. Lần xác nhận sai thứ ba hoặc hết giờ sẽ kết thúc trận.',
    play:[['biet-doi-go-bom','Chơi ngay']]
  },
  {
    id:'mua-lan-ngay-tet',name:'Múa lân ngày Tết',cover:'lion',people:'1–6 người',
    goal:'Điều khiển đầu và đuôi lân theo nhịp trống để vượt mai hoa thung.',
    steps:['Hai người liên tiếp trong phòng thành một đội. Máy bù vị trí còn thiếu. Chọn vai đầu hoặc đuôi cho chủ phòng.','Nhấn phím hoặc chạm nút có hình trùng với hiệu lệnh khi vòng sáng khép lại. Đầu lân vào nhịp trước, đuôi lân theo sau.','Cả hai đúng nhịp sẽ vượt một cọc. Cố giữ chuỗi liên tiếp để nhận thêm điểm.'],
    figure:<strong>🥁　🦁　🧧</strong>,caption:'← hoặc A để cúi, Space để bật cao, → hoặc D để vươn.',
    tips:['Quan sát vòng của vai mình. Nếu vào bằng liên kết mời, hãy bật trống trước khi chủ phòng bắt đầu.'],
    score:'Một đội cần vượt ít nhất nửa số cọc để thắng. Khi có nhiều đội, đội nhiều điểm nhất thắng.',
    play:[['mua-lan-ngay-tet','Chơi ngay']]
  },
  {
    id:'truong-hoc-ma-am-3d',name:'Trường học ma ám 3D',cover:'haunt',people:'1–6 người',
    goal:'Cùng đồng đội tìm đủ bùa vàng rồi đưa một người chơi thật tới cổng xanh trước khi hết giờ.',
    steps:['W/S tiến lùi, A/D quay 90 độ. Dùng các mũi tên hoặc nút cảm ứng tương ứng. Bước lên ô vàng để lấy bùa.','F bật hoặc tắt đèn. Tắt để sạc và giảm khả năng bị phát hiện. Di chuyển liên tục sẽ gây tiếng động.','Đến ô tủ màu tím, nhấn E để ẩn hoặc ra ngoài. Bước tới chỗ đồng đội bị bắt hoặc đứng ngay cạnh để cứu.','Khi tìm đủ bùa, đưa một người thật tới cổng. Đội thua nếu tất cả bị bắt hoặc hết giờ.'],
    figure:<strong>🔦　👻　🗝️　🚪</strong>,caption:'Bản đồ luôn hướng bắc. Mũi tên trắng chỉ hướng bạn nhìn, chấm đỏ báo ma ở gần.',
    tips:['Máy có thể thu thập bùa và cứu người. Đội phải tự đưa người thật tới cổng.','Rẽ vào phòng rồi tắt đèn để cắt đuôi.'],
    score:'Cả đội cùng thắng hoặc thua. Mỗi người có thống kê bùa và lượt cứu.',
    play:[['truong-hoc-ma-am-3d','Chơi ngay']]
  },
  {
    id:'tim-diem-khac-biet',name:'Tìm điểm khác biệt',cover:'spot',people:'1–8 người',
    goal:'So sánh hai bức tranh và tìm nhiều điểm khác biệt nhất sau ba vòng.',
    steps:['Chọn độ khó và số người. Online có thể tạo phòng riêng hoặc nhập mã bạn gửi.','Chạm vào chi tiết khác nhau trên một trong hai tranh. Người tìm ra trước nhận một điểm.','Chạm sai phải chờ 2 giây. Khi hết giờ, vòng nét đứt chỉ các điểm còn sót.'],
    figure:<strong>🌳 🏠 🌻　🔍　🌳 🏠 🌷</strong>,caption:'Tìm cả thay đổi màu sắc, hình dáng và vật bị thiếu.',
    tips:['So sánh lần lượt từ trên xuống dưới. Vòng tròn cùng màu với người tìm thấy.'],
    score:'Cộng dồn điểm của ba vòng. Các người chơi có điểm cao nhất bằng nhau cùng đứng đầu.',
    play:[['tim-diem-khac-biet','Chơi ngay']]
  },
  {
    id:'dai-chien-am-nhac', name:'Đại chiến âm nhạc',cover:'beat',people:'1–8 người',
    goal:'Chạm đúng nhịp để vượt đối thủ trong 48 giây.',
    steps:['Chọn một trong 5 bài nhạc, độ khó và số người. Online thì chủ phòng chọn bài, dùng mã mời, máy bù chỗ còn trống.','Nhấn D F J K hoặc chạm vào làn khi nốt đến vạch sáng.','Bấm trượt hoặc bỏ nốt sẽ mất chuỗi combo.'],
    figure:<strong>D　F　J　K</strong>,caption:'Bốn phím từ trái sang phải.',
    tips:['Bài càng nhiều BPM thì nốt càng dày. Mới chơi nên bắt đầu với Đêm rằm phố Hội.','Dùng tai nghe có dây để giảm độ trễ.'],score:'Perfect 100, Great 70, Good 40. Cộng thêm tối đa 20 điểm theo combo. Điểm cao nhất thắng.',
    play:[['dai-chien-am-nhac','Chơi ngay']]
  },
  {
    id:'tron-tim-hoa-vat-3d', name:'Trốn tìm hóa vật 3D', cover:'props', people:'1–12 người',
    goal:'Tìm hết người ẩn nấp trong 90 giây hoặc giữ ít nhất một đồng đội ẩn mình đến hết giờ.',
    steps:['Chọn phe và sân chơi. Online có thể dùng mã mời hoặc tìm phòng. Máy bù đến quân số tối thiểu.','Phe trốn có 12 giây chuẩn bị. Dùng WASD, mũi tên hoặc cần cảm ứng để đi. Bước vào ô đồ vật để đổi chỗ với nó.','Nhấn Space hoặc nút hành động để đổi hình khi trốn, hoặc quét ô đang đứng và bốn ô kề khi đi tìm. Quét hụt cần chờ 4 giây.'],
    figure:<strong>🌵　📦　🔎</strong>,caption:'Vòng trắng đánh dấu bạn. Sau mỗi 20 giây truy tìm, vùng vàng gợi ý nơi có người trốn.',
    tips:['Đứng im giữa các đồ vật giống mình.','Để ý đồ vật đổi chỗ. Tiến lại gần trước khi quét.'],
    score:'Mỗi người bị phát hiện mang về một điểm cho người quét. Thắng thua tính theo đội.',
    play:[['tron-tim-hoa-vat-3d','Chơi ngay']]
  },
  {
    id:'canh-sat-bat-cuop', name:'Cảnh sát bắt cướp', cover:'chase', people:'1–20 người',
    goal:'Cảnh sát bắt cả đội cướp hoặc giữ thành phố 120 giây. Cướp gom đủ túi tiền và đưa đủ người qua cổng thoát.',
    steps:['Chọn đội và thành phố khi đấu máy. Online chia đội xen kẽ theo thứ tự vào phòng, chủ phòng chọn đội đầu tiên.','Di chuyển bằng WASD, phím mũi tên hoặc cần điều khiển cảm ứng. Nhấn Shift hoặc Tăng tốc để bứt phá.','Cảnh sát áp sát để bắt. Cướp chạm túi vàng để thu tiền chung. Khi đủ túi, chạy tới một trong hai cổng xanh ở phía bắc.','Chạm đồng đội đang bị bắt để cứu. Sau 15 giây, người bị bắt tự do nếu đội còn người chạy. Trận 2 người, tên cướp có hai mạng. Từ 11 người, giam 30 giây và sau 5 giây mới cứu được.'],
    figure:<strong>🚓　🏃　💰　🏁</strong>,caption:'Vòng trắng trên bản đồ nhỏ đánh dấu bạn. Xanh dương là cảnh sát, đỏ là cướp.',
    tips:['Trận đông phải có nửa đội Cướp qua cổng mới thắng: 2–4 người cần 1, 6 người cần 2, 10 người cần 3, 20 người cần 5. Ai đã qua cổng thì an toàn và không bị bắt nữa.','Đông người thì phải gom nhiều túi hơn: từ 3 túi cho 2 người đến 9 túi cho 18 người trở lên. Trên phố luôn có dư ít nhất 3 túi.','Lách qua công viên để cắt đường đối thủ.','Cảng đêm có bãi container che tầm nhìn, Trung tâm mua sắm có nhiều sân trống để chạy tắt.','Tăng tốc hồi sau 7,5 giây. Có thể cứu đồng đội rồi cùng chạy qua cổng.'],
    score:'Mỗi lần bắt, cứu hoặc nhặt túi được một điểm cá nhân. Thắng thua tính theo đội. Phòng từ hai người thật ghi kết quả online.',
    play:[['canh-sat-bat-cuop','Chơi ngay']]
  },
  {
    id:'dau-truong-nguoi-que', name:'Đấu trường người que', cover:'stick', people:'1–8 người',
    goal:'Đánh bật đối thủ khỏi sàn hoặc làm họ hết máu để giành chiến thắng.',
    steps:['Chọn đấu máy, chung bàn phím hoặc Online. Chọn số đấu sĩ, máy sẽ lấp các chỗ còn trống.','Người 1 dùng A/D di chuyển, W nhảy, F đánh, G dùng kỹ năng. Người 2 dùng ←/→, ↑, K và L. Nhảy được hai lần.','Chạy qua kiếm, súng, cung hoặc bom để nhặt. Giữ đánh để tấn công, dừng di chuyển để tự quay về đối thủ gần nhất.','Tránh gai, phá sàn lơ lửng bằng đòn đánh hoặc bom. Kỹ năng hồi sau 7 giây.'],
    figure:<strong>⚔️　🏹　💣</strong>,caption:'Đấu đội chia theo ghế xen kẽ đỏ và xanh. Đồng đội không gây sát thương cho nhau.',
    tips:['Từ 5 đấu sĩ, sân có 6 chỗ nhặt vũ khí thay vì 4.','Đấu đơn và đội có hai mạng. Sinh tồn chỉ có một mạng và vùng an toàn co lại.','Sau 90 giây, bên còn nhiều mạng hơn thắng. Nếu bằng nhau sẽ xét tổng máu.'],
    score:'Mỗi trận hoàn tất nhận 1 sao, thắng thêm 2 sao. Sao và đấu sĩ đã mở được lưu trên trình duyệt. Trận online có ít nhất hai người thật được ghi kết quả.',
    play:[['dau-truong-nguoi-que','Chơi ngay']]
  },
  {
    id:'dua-xe-dia-hinh', name:'Đua xe địa hình', cover:'moto', people:'1–12 người',
    goal:'Phóng xe qua đồi dốc, giữ thăng bằng trên không và tiếp đất bằng hai bánh.',
    steps:['Chọn chế độ, chọn xe rồi bấm Bắt đầu chơi. Năm chế độ Đấu máy, Sinh tồn, Đấu đội, Săn xu và Biểu diễn chơi được với máy hoặc online 2–12 người.','Giữ Ga để chạy, Phanh để giảm tốc hoặc lùi. Trên không dùng Ngả sau và Chúi trước để xoay xe cho hai bánh chạm dốc.','Đầu chạm đất là ngã, xe tự dựng lại sau hơn một giây tại chỗ gần đó. Vạch xanh giúp tăng tốc, bùn nâu làm xe chậm.','Nitro đẩy xe mạnh hơn khi bánh đang chạm đất. Nitro đầy dần theo thời gian, đầy nhanh khi nhặt xu và nhào lộn.','Phiêu lưu có 12 màn: 1 sao khi về đích, thêm 1 sao khi nhanh hơn mốc, thêm 1 sao khi nhặt đủ 75% xu. Có sao là mở màn sau.'],
    figure:<strong>🏍️　⛰️　🔄　🏁</strong>,caption:'Máy tính: ↑/W ga, ↓/S phanh, ←/A ngả sau, →/D chúi trước, Space nitro. Điện thoại dùng các nút dưới đường đua.',
    tips:['Nhả ga trên không để mũi xe không ngóc lên.','Lộn trọn một vòng rồi tiếp đất an toàn mới được tính điểm.','Sinh tồn: bão cát đuổi nhanh dần, đừng dừng lại nhào lộn quá lâu.'],
    score:'Đấu máy xếp theo giờ về đích. Đấu đội cộng điểm thứ hạng của cả đội. Săn xu và Biểu diễn đếm xu, điểm trong 60 giây. Sinh tồn xếp theo quãng đường. Xu, xe và nâng cấp lưu trên trình duyệt này; nâng cấp chỉ dùng khi chơi một mình. Bỏ giữa trận online tính thua.',
    play:[['dua-xe-dia-hinh','Chơi ngay']]
  },
  {
    id:'vuot-chuong-ngai-vat-3d', name:'Vượt chướng ngại vật 3D', cover:'dash', people:'1–30 người',
    goal:'Vượt ba đường đua trên mây và cán đích đầu tiên ở chung kết.',
    steps:['Chọn đấu máy hoặc chơi online. Phòng dưới 6 người được bổ sung máy.','Mỗi trận bốc ngẫu nhiên ba đường khác nhau trong bảy đường, cả phòng chạy cùng một đường.','Nhân vật tự chạy. Nhấn A/D hoặc ←/→ để đổi làn, Space hoặc ↑ để nhảy. Đang trên không, nhấn Shift hoặc ↓ để lao tới một lần. Điện thoại dùng các nút trên màn hình.','Nhảy qua búa xoay, tránh bóng lớn, giữ giữa cầu rung và tránh ô hồng sắp biến mất. Nếu ngã, bạn trở lại cờ gần nhất.','Hai vòng đầu giữ khoảng 55% người chạy nhanh nhất. Hết 48 giây, các suất còn lại xét theo quãng đường.'],
    figure:<strong>🏁　→　⚒️　→　🏆</strong>,caption:'Dấu vàng trên đầu chỉ nhân vật camera đang theo dõi.',
    tips:['Tự vẽ đường: xếp chướng ngại vào 10 ô, tự chạy tới đích một lần là có link đố bạn vượt thời gian của mình. Phòng online cũng chọn được đường này: chạy một vòng, ai về trước thì thắng.','Nhảy cách búa khoảng 4 mét.','Có thể xem tiếp khi bị loại.'],
    score:'Qua mỗi vòng nhận 1 sao, vô địch nhận thêm 3 sao. Sao mở khóa trang phục trên trình duyệt này. Online bỏ giữa trận tính thua, người ở lại cuối cùng được tính thắng.',
    play:[['vuot-chuong-ngai-vat-3d','Chơi ngay']]
  },
  {
    id:'to-mau-theo-so', name:'Tô màu theo số', cover:'color', people:'1–4 người',
    goal:'Tô đúng màu theo số để hiện ra bức tranh.',
    steps:['Chọn chế độ và tranh rồi bấm Bắt đầu chơi. Có 24 tranh với ba cỡ, hoặc dùng ảnh trong máy bạn.','Chọn một màu ở bảng màu. Các ô mang số đó sáng lên, trừ chế độ Ba trái tim.','Chạm hoặc kéo qua các ô cùng số để tô. Dùng hai ngón, con lăn chuột hoặc nút Phóng và Thu để xem rõ. Nút Kéo giúp di chuyển bằng một ngón.','Trên bàn phím: mũi tên để đi, phím cách để tô, phím số để chọn màu.','Tô hết các ô có số là tranh hoàn thành. Bạn có thể tải tranh về máy.'],
    figure:<strong>1️⃣ 🟥　2️⃣ 🟨　3️⃣ 🟩</strong>,caption:'Mỗi số là một màu.',
    tips:['Phòng online chọn được cỡ tranh Tự động: 2 người tranh nhỏ, 3 người tranh vừa, 4 người tranh lớn. Đua tranh luôn dùng tranh nhỏ.','Thư giãn tự lưu tranh và có thêm Đổ màu, Tìm ô.','Đua giờ và Tranh hôm nay: mỗi lần tô sai cộng 3 giây.','Ba trái tim: sai 3 lần là thua, kéo nhầm sang số khác cũng mất tim.','Cùng máy: mỗi lượt tô tối đa 12 ô trong 15 giây, tô sai thì mất lượt.','Online: tô sai phải chờ một chút mới tô tiếp được. Đổi tranh hoặc kiểu chơi thì tạo phòng mới.'],
    score:'Một người: 3 sao nếu xong trong thời gian chuẩn và không tô sai. Cùng máy và Tranh ô: ai tô nhiều ô hơn thì thắng. Đua tranh: xong trước thắng, hết giờ thì tính số ô. Hợp tác: cả nhóm phải xong trước khi hết giờ. Ảnh riêng, Cùng máy và Hợp tác không tính vào bảng xếp hạng. Bỏ trận Tranh ô hoặc Đua tranh tính thua.',
    play:[['to-mau-theo-so','Chơi ngay']]
  },
  {
    id:'dai-chien-son-mau-3d',name:'Đại chiến sơn màu 3D',cover:'ink',people:'1–12 người',
    goal:'Phủ màu lên sân và giành lại đất của đối thủ trong 3 phút.',
    steps:['Chọn đấu tự do hoặc chia đội 2v2, 3v3, 4v4. Ghế đội xen kẽ xanh và cam. Máy lấp ghế đội còn thiếu.','Di chuyển bằng WASD, phím mũi tên hoặc cần trái. Giữ chuột trên sân để bắn hoặc kéo cần phải để vừa ngắm vừa bắn.','Dùng phím 1, 2, 3 hoặc chạm biểu tượng để đổi dụng cụ. Vòng trắng đánh dấu bạn.'],
    figure:<strong>🔫　💣　🖌️</strong>,caption:'Phun xa, ném phủ rộng hoặc lăn liên tục.',
    tips:['Trúng sơn địch khiến bạn chậm lại trong nửa giây. Tường chặn đường bắn.','Mỗi trận hoàn thành có sơn được đất sẽ tích lũy một lượt mở khóa trên thiết bị này.'],
    score:'Khi hết giờ, màu chiếm nhiều ô sàn nhất thắng. Bằng điểm cao nhất là hòa.',
    play:[['dai-chien-son-mau-3d','Chơi ngay']]
  },
  {
    id:'chim-canh-cut-day-nhau', name:'Chim cánh cụt đẩy nhau', cover:'penguin', people:'1–16 người',
    goal:'Đẩy đối thủ xuống biển và là chú chim cuối cùng đứng trên băng.',
    steps:['Chọn đấu máy hoặc mời bạn bè vào phòng bằng mã 6 số.','Chạm hoặc kéo từ chim có vòng vàng về phía muốn lao. Kéo xa để tăng lực, hoặc chỉnh bằng hai thanh trượt.','Nhấn Chốt hướng. Khi mọi người đã chọn xong, tất cả cùng lao. Online có 20 giây để chọn, hết giờ sẽ đứng yên.','Sau mỗi vòng, phần băng ngoài đường nét đứt sẽ tan.'],
    figure:<strong>🐧　➜　🐧　🌊</strong>,caption:'Va chạm truyền lực cho đối thủ.',
    tips:['Sân băng rộng theo số chim: dưới 4 con sân nhỏ, trên 10 con sân rất rộng.','Có năm sân, online thì chủ phòng chọn: Băng tròn, Lỗ băng có hố nước ở giữa, Cột băng có bốn cột nảy mạnh, Băng nứt và Băng trôi.','Băng nứt: ô có viền đỏ sẽ vỡ khi cả đàn sắp dừng và thành hố nước từ đó về sau. Trượt qua kịp thì không sao.','Băng trôi: mỗi vòng mũi tên trên băng chỉ hướng và quãng cả đàn sẽ bị đẩy, đứng yên cũng trôi.','Nhắm vào giữa người đối thủ để đẩy mạnh hơn.','Khi ở sát mép, hãy ưu tiên trở về tâm.'],
    score:'Người trụ lại cuối cùng thắng. Nếu tất cả cùng rơi thì hòa. Phòng có từ hai người thật được ghi kết quả online. Bỏ giữa trận tính thua, người ở lại cuối cùng được tính thắng.',
    play:[['chim-canh-cut-day-nhau','Chơi ngay']]
  },
  {
    id:'ma-soi', name:'Ma sói', cover:'wolves', people:'1–50 người',
    goal:'Dân làng tìm và loại hết sói. Sói thắng khi số sói bằng hoặc vượt số người còn lại của phe làng.',
    steps:['Chuyền một máy hoặc tạo phòng và gửi mã cho bạn bè. Mỗi người xem vai riêng.','Ban đêm, sói chọn con mồi, Tiên tri soi một người và Bảo vệ chọn người cần cứu. Các vai khác xác nhận ngủ.','Ban ngày, cùng xem nhật ký, thảo luận rồi bỏ phiếu kín. Người có nhiều phiếu nhất và được quá nửa làng đồng ý sẽ bị loại.','Thợ săn bị loại có thể bắn một người trước khi xét thắng thua.'],
    figure:<strong>🌙　🐺　→　☀️　🗳️</strong>,caption:'Khi hòa có thể bỏ phiếu vòng hai. Trưởng làng có hai phiếu và được truyền chức khi chết.',
    tips:['Chơi với máy: chỉ mình bạn, các ghế còn lại là máy. Máy chỉ biết điều vai của nó được biết, sói máy có thể giả Tiên tri. Ban ngày bấm tên để tố ai đó, máy sẽ cân nhắc khi bỏ phiếu. Phòng online cũng thêm được máy cho đủ người.','Trong Luật phòng có thể tắt quy tắc quá nửa phiếu và quy tắc Già làng chết oan làm phe làng mất phép.','Chọn Cổ điển, Chơi nhanh, Mở rộng hoặc tự xếp vai. Quản trò thủ công có một ghế riêng, được xem tất cả vai và chuyển lượt.','Một đêm dành cho 3–10 người, xong trong khoảng 5 phút. Ba lá để giữa bàn, Kẻ trộm và Kẻ gây rối đổi bài lúc nửa đêm, cả làng bỏ phiếu đúng một lần.','Online có chat riêng cho bầy sói vào ban đêm. Bật mic khi thảo luận, nhường lời cho người bị nghi khi biện hộ. Người chết có kênh riêng.'],
    score:'Sói trắng thắng khi sống một mình. Kẻ chán đời thắng nếu bị treo cổ. Tình nhân khác phe phải cùng sống đến cuối. Cuối ván công bố tất cả vai.',
    play:[['ma-soi','Chơi ngay']]
  },
  {
    id:'cau-ca-thu-gian', name:'Câu cá thư giãn', cover:'fishing', people:'1–8 người',
    goal:'Sưu tầm 24 loài cá ở ao làng, sông chiều, biển xanh và đảo bí ẩn.',
    steps:['Chọn điểm câu rồi nhấn Thả câu hoặc Space.','Chờ phao chìm và hiện dấu ! rồi giật cần trước khi thanh thời gian hết.','Câu tự do: cá hiếm và huyền thoại phải kéo dây. Giữ nút hoặc Space để thu, thả ra khi dây căng đỏ hoặc cá vùng.','Dùng xu nâng cần để kéo dài thời gian giật, giảm căng dây, và nâng mồi để tăng cơ hội gặp cá hiếm.','Trong bể cá, chạm một thẻ để đưa cá vào hoặc cất đi. Có thể trưng bày 8 loài cùng lúc.'],
    figure:<strong>🎣　→　❗　→　🐟</strong>,caption:'Giật trong 0,65 giây đầu được thưởng thêm xu và điểm.',
    tips:['Mỗi điểm câu có 6 loài, trong đó có một loài huyền thoại. Sưu tầm 4, 9 và 14 loài để mở sông, biển và đảo.','Thời tiết đổi mỗi 90 giây. Mưa thì cá cắn nhanh, sương mù dễ gặp cá hiếm nhưng giật khó hơn, gió lớn cho cá nặng hơn.','Mỗi ngày có 3 nhiệm vụ tặng thêm xu.','Tạo phòng để thi câu trong 90 giây. Mọi người dùng cùng trang bị tiêu chuẩn.'],
    score:'Cá thường, hiếm và huyền thoại lần lượt cho 12, 30 và 90 xu. Thi online tính điểm theo độ hiếm, trọng lượng tương đối và thời điểm giật. Bộ sưu tập và xu câu cá lưu trên trình duyệt.',
    play:[['cau-ca-thu-gian','Chơi ngay']]
  },
  {
    id:'thu-thanh', name:'Thủ thành', cover:'tower', people:'1–4 người',
    goal:'Giữ cổng thành còn ít nhất 1 máu sau 12 đợt quái, hoặc trụ lâu nhất ở chế độ Vô tận. Cứ 4 đợt có một boss.',
    steps:['Chọn ô dấu +, chọn loại tháp rồi bấm Xây. Vòng tròn là tầm bắn.','Bấm Đợt để bắt đầu. Tháp tự đánh. Chọn tháp để nâng tới cấp 3, rồi chọn một trong hai hướng tiến hóa, hoặc bán thu lại 70% vàng đã bỏ ra.','Khi quái đông, dùng Băng để đóng băng 3 giây hoặc Lửa để gây sát thương toàn bản đồ.','Chơi online bằng mã phòng, đủ hai người là bắt đầu, tối đa bốn người và vào thêm được giữa trận. Cả đội dùng chung vàng, kỹ năng và máu thành. Chơi đơn có thể tăng tốc gấp đôi và lưu ván.'],
    figure:<strong>🏹　💣　❄️　⚡　🔮</strong>,caption:'Cung bắn nhanh, Pháo nổ lan, Băng làm chậm, Sét đánh nhiều mục tiêu, Phép xuyên giáp.',
    tips:['Ba boss luân phiên: Boss thường, Chúa sói gọi thêm sói, Rồng lửa làm một tháp ngừng bắn 2,5 giây.','📅 Tuần này: cả nước chơi chung bản đồ và một luật riêng, đổi vào mỗi tuần. Chơi một mình hoặc mở phòng cho cả đội, kỷ lục tính riêng.','Mỗi tháp chọn được cách ngắm: quái đi đầu, máu nhiều, máu ít hoặc gần nhất.','Chọn góc cua để một tháp bắn được nhiều đoạn đường.','Dơi bay thẳng tới thành và Pháo không bắn trúng. Thầy thuốc hồi máu cho quái quanh mình. Slime chết sẽ tách làm hai.','Ngã ba sông và Đảo núi lửa có hai cổng quái, hãy chia tháp cho cả hai phía.','Boss lọt qua mất 6 máu, lính giáp và slime lớn mất 2, các quái khác mất 1.'],
    score:'Khởi đầu với 240 vàng và 20 máu. Hạ quái nhận 3–75 vàng, hoàn thành mỗi đợt nhận thêm 45 vàng. Kỷ lục từng bản đồ lưu trên máy.',
    play:[['thu-thanh','Chơi ngay']]
  },
  {
    id:'quan-ly-khach-san', name:'Quản lý khách sạn', cover:'hotel', people:'1–4 người',
    goal:'Nhận khách, phục vụ, dọn phòng và dùng tiền kiếm được để mở rộng khách sạn.',
    steps:['Chạm một vị khách ở sảnh rồi chạm phòng đang sáng viền. Phòng phải đúng hạng khách cần hoặc cao hơn. Có thể chạm thẳng vào phòng trống để nhận khách phù hợp đến sớm nhất.','Khi phòng hiện yêu cầu như nước, khăn, bữa ăn hay sửa điện nước, chạm phòng để phục vụ trước khi hết giờ.','Khách ở xong thì chạm phòng để thu tiền rồi chạm lần nữa để dọn. Thu chậm quá 8 giây sẽ mất 15% tiền phòng.','Bấm Mở rộng để xây phòng, nâng hạng phòng, thuê nhân viên và mở Nhà hàng, Hồ bơi, Khu vườn.'],
    figure:<strong>🧳　→　🛏️　→　🪙　→　🧹</strong>,caption:'Mỗi vị khách đi qua bốn bước: nhận phòng, ở và gọi phục vụ, trả tiền, dọn phòng.',
    tips:['Chơi một mình hay mở phòng đều chọn được mùa: xuân tăng danh tiếng nhanh, hạ đông khách, thu và đông giá phòng cao hơn. Tự do thì 2 phút đổi một mùa.','Có 7 chế độ: Khởi nghiệp 10 màn, Đấu máy, Sinh tồn, Đấu đội 2v2, Săn khách VIP, Đoàn khách lớn và Tự do. Bốn chế độ Sinh tồn, Đấu đội, Săn khách VIP, Đoàn khách lớn chơi được online.','Cho khách ở phòng cao hơn hạng họ cần sẽ làm khách vui hơn.','Khách VIP cần phòng Hoàng gia. Riêng ở Săn khách VIP, khách trên phố chỉ cần phòng Cao cấp trong hai phút đầu.','Sự kiện đổi luật trong 14 giây: Lễ hội tăng giá phòng, Mưa lớn đông khách, Mất điện làm việc chậm, Thanh tra thay đổi danh tiếng gấp đôi.'],
    score:'Danh tiếng quyết định số sao từ 1 đến 5, sao càng cao thì giá phòng càng cao và khách đến càng nhanh. Khách bỏ về hoặc yêu cầu bị bỏ lỡ đều tính là một lượt lỡ. Màn Khởi nghiệp được 3 huy chương sao khi không lỡ lượt nào, 2 khi lỡ tối đa 2 lượt.',
    play:[['quan-ly-khach-san','Chơi ngay']]
  },
  {
    id:'nha-hang-toc-do', name:'Nhà hàng tốc độ', cover:'kitchen', people:'1–4 người',
    goal:'Phục vụ đủ khách trong ca 90 giây, kiếm xu để nâng cấp và mở quán mới.',
    steps:['Chạm khách để chọn đơn. Lấy nguyên liệu theo công thức riêng của món, đúng thứ tự được tô sáng, rồi sơ chế hai lần.','Bắt đầu nấu. Bạn có thể làm đơn khác trong lúc chờ. Khi món chín, lấy món trong 6 giây rồi bấm phục vụ. Đơn có 🥤 cần rót nước trước.','Để quá giờ, món bị hỏng và cần làm lại. Thanh chờ cạn thì khách giận bỏ đi.','Chơi online bằng mã phòng. Cả đội có thể chia đơn hoặc cùng làm các bước của một món.'],
    figure:<strong>🍚 + 🥚 + 🥒</strong>,caption:'Mỗi món có công thức riêng từ 2 đến 4 bước.',
    tips:['Ưu tiên khách có thanh chờ đỏ và món đã chín. Khách 👑 trả gấp đôi nhưng chờ ít hơn.','Bếp chỉ nấu được 2 món cùng lúc, phòng đông người thêm 1–2 chỗ.','Giờ cao điểm đông khách và thêm 30% xu. Ca thư giãn khách chờ lâu nhưng chỉ được 60% xu.','Bếp nhanh, ghế êm và trang trí đều có 3 cấp. Tiến độ được lưu trên trình duyệt.'],
    score:'Doanh thu gồm giá món, tiền boa theo thời gian còn lại và thưởng combo. Hết ca vẫn nhận doanh thu dù chưa đạt mục tiêu. Xu chỉ dùng trong Nhà hàng tốc độ.',
    play:[['nha-hang-toc-do','Chơi ngay']]
  },
  {
    id:'dua-xe-mini-3d', name:'Đua xe mini 3D', cover:'race', people:'1–8 người',
    goal:'Về đích đầu tiên sau 2–3 vòng. Giải vô địch gồm 4, 6 hoặc 8 chặng, mỗi chặng một đường đua.',
    steps:['Chọn xe, đường đua và độ khó. Online tạo phòng và gửi mã 6 số cho bạn bè.','Xe tự tăng ga. Dùng ← → hoặc A, D để lái và ↓ để phanh. Giữ Space khi vào cua để drift nạp Nitro.','Nhấn N hoặc Shift dùng 25 Nitro. Đi qua hộp vàng rồi nhấn E dùng vật phẩm. Điện thoại dùng nút trên màn hình.','Tên lửa bám xe phía trước, dầu làm trượt xe phía sau, khiên chặn đòn trong 5 giây và bình Nitro nạp đầy.'],
    figure:<strong>🏁 25 · 18 · 15 · 12 · 10 · 8 · 6 · 4</strong>,caption:'Điểm từng chặng cho các vị trí 1–8. Xe chưa về đích không có điểm. Nếu bằng điểm, thứ hạng chặng cuối quyết định.',
    tips:['Tự vẽ đường: kéo qua các ô thành vòng kín, đặt dải tăng tốc hay chướng ngại. Tự chạy tới đích một lần là có link đố bạn vượt thời gian của mình, và chọn được đường đó trong phòng online.','Drift từ 0,75 giây rồi thả ra được tăng tốc ngắn, từ 1,6 giây được tăng tốc dài hơn. Nhấn Space trong nửa giây cuối trước khi xuất phát để vọt lên.','Dải xanh giúp tăng tốc, hố cát và bùn làm chậm xe, dung nham và đá lở trên đèo núi làm trượt bánh.','Ở sân bay đêm, luồng gió phản lực đẩy xe sang ngang. Bẻ lái ngược lại để không ra sát lề.','Sát mép đường xe sẽ chậm lại. Lái nhẹ trên tuyết vì bánh ít bám đường.','Tính giờ cho bạn chạy một mình với bóng của lần nhanh nhất.'],
    score:'Về nhất được 3 sao, hạng 2–3 được 2 sao, các xe khác về đích được 1 sao. Mỗi chặng có giới hạn khoảng 2 phút và kết thúc muộn nhất 18 giây sau xe dẫn đầu. Sao và kết quả từng chặng lưu trên trình duyệt.',
    play:[['dua-xe-mini-3d','Chơi ngay']]
  },
  {
    id:'sinh-ton-zombie', name:'Sinh tồn Zombie', cover:'zombie', people:'1–4 người',
    goal:'Giữ ít nhất một thành viên sống sót qua 12 đợt zombie, hoặc trụ càng lâu càng tốt ở chế độ Vô tận.',
    steps:['Chọn bản đồ, mục tiêu, độ khó và một trong 24 vũ khí. Vũ khí tự nhắm mục tiêu gần nhất trong tầm.','Kéo trên sân hoặc dùng WASD và phím mũi tên để chạy. Chấm đỏ trên radar là zombie.','Khi lên cấp, chọn một trong ba kỹ năng. Từ cấp 6 có thể gặp Tiến hóa vũ khí. Online cả đội có 12 giây, hết giờ sẽ tự chọn mục đầu tiên.','Nhặt ✚ để hồi 35 máu, ✸ để quét sạch quanh mình, ⚡ để đánh nhanh trong 8 giây.','Phối hợp online bằng mã phòng. Đứng gần đồng đội bị hạ trong 2 giây để hồi sinh họ.'],
    figure:<strong>3 · 6 · 9 · 12</strong>,caption:'Các đợt có boss: con đầu bắn tỏa, con thứ hai lao tới, con thứ ba gọi thêm zombie.',
    tips:['Cứ 3 đợt có một trong năm trùm. Trùm khiên thép đang giơ khiên thì gần như không mất máu, hãy chờ nó hạ khiên. Bóng ma mờ đi rồi hiện ra chỗ khác.','📅 Tuần này: bản đồ, súng và luật đổi mỗi tuần, chơi một mình hoặc mở phòng cho cả đội. Kỷ lục một mình tính riêng.','Chơi một mình có thể nhấn Space để lướt, 3,2 giây một lần.','Cận chiến đánh trúng mọi zombie ở gần và chỉ chịu 55% sát thương. Đạn nổ và tia xuyên phù hợp khi bị bao vây.','Zombie xanh lá phun axit từ xa, zombie cam phát nổ khi chết gần bạn.','Nghĩa trang có zombie chui lên từ mộ. Nhà máy có thùng dầu nổ. Phòng thí nghiệm có vũng axit gây mất máu.','Bệnh viện có hai ô ✚ xanh, đứng trong đó để hồi máu. Nhà ga có tàu chạy qua, đường ray nháy đỏ 2 giây trước khi tàu tới. Tàu tông cả người lẫn zombie.','Qua mỗi đợt, thành viên còn trong trận được hồi 20 máu.'],
    score:'Đội chia sẻ kinh nghiệm. Zombie thường cho 1 XP, zombie giáp cho 2 XP, boss cho 8 XP. Kỷ lục cá nhân tính số zombie tự hạ trong một trận trên máy này.',
    play:[['sinh-ton-zombie','Chơi ngay']]
  },
  {
    id:'bong-da-dau-to', name:'Bóng đá đầu to', cover:'football', people:'1–2 người',
    goal:'Đưa bóng vào khung thành đối thủ nhiều lần hơn trước khi hết giờ.',
    steps:['Chọn cầu thủ, sân, thời gian rồi đấu máy, đá Cúp 3 vòng, hai người chung máy hoặc online.','Xanh tấn công sang phải, đỏ sang trái. Dùng A, D di chuyển, W nhảy và F sút cho xanh. Đỏ dùng ← →, ↑ và Space.','Trên màn hình cảm ứng, giữ nút di chuyển và chạm Nhảy hoặc Sút. Khi chơi riêng có thể dùng một trong hai bộ phím.'],
    figure:<strong>🔵 → ⚽ ← 🔴</strong>,caption:'Nhảy đón bóng để đánh đầu. Sút khi bóng gần chân.',
    tips:['Đừng bỏ trống khung thành khi bóng đang bay cao.','Sân băng trơn trượt, bãi biển làm bóng ít nảy, mặt trăng khiến cả bóng lẫn người bay lâu.','Thời tiết chọn trước trận: gió đẩy bóng và đổi chiều dần, mưa làm sân trơn, bóng lướt nhanh, tuyết làm người chạy chậm, bóng ì. Cúp luôn đá trời quang.','Tia chớp chạy nhanh, Lò xo nhảy cao, Chân sắt sút căng. Cúp đi qua ba sân và ba đối thủ.','Online bắt đầu khi bạn thứ hai vào phòng. Rời trận hoặc mất kết nối quá 15 giây sẽ tính thua.'],
    score:'Mỗi bàn được một điểm. Nếu hết giờ mà hòa thì đá theo lựa chọn trước trận. Bàn thắng vàng: ai ghi bàn tiếp theo thì thắng. Luân lưu: người sút và thủ môn cùng chọn kín trái, giữa hoặc phải, trùng hướng là cản được. Mỗi bên 5 lượt, vẫn hòa thì sút tiếp từng cặp.',
    play:[['bong-da-dau-to','Chơi ngay']]
  },
  {
    id:'ca-lon-nuot-ca-be', name:'Cá lớn nuốt cá bé', cover:'ocean', people:'1–20 người',
    goal:'Bơi tìm mồi, tránh sinh vật nguy hiểm và lớn lên qua 6 cấp.',
    steps:['Chọn vùng biển và loài cá. Nhấn giữ rồi kéo trên mặt biển hoặc dùng phím mũi tên, WASD để bơi.','Ăn cá nhỏ hơn. Tránh dấu đỏ, cá mập và sứa. Nhấn Space hoặc nút kỹ năng để tăng tốc, bật khiên hay hút cá tùy loài.','Sinh tồn có 3 mạng. Ăn 5 cá để lên một cấp. Đạt cấp 6 để thắng.','Vô tận: lớn tới cấp 12, đủ to thì ăn được cả cá mập. Cá voi sát thủ xuất hiện từ giây 45 và là con lớn nhất.','Online có 2–20 người, chủ phòng chọn bản đồ. Thi điểm trong 120 giây. Khi bị ăn, bạn hồi sinh và mất nửa tiến độ lớn nhưng giữ điểm.'],
    figure:<strong>🐟 → 🐠 → 🐡</strong>,caption:'Vòng sáng sau khi hồi sinh bảo vệ bạn trong 3 giây.',
    tips:['Thi online từ 5 người thì biển rộng gấp đôi, từ 11 người rộng gấp ba và có nhiều cá hơn.','Cá lớn hơn có thể ăn bạn trong đấu trường.','Biển băng trơn: cá trượt theo đà, khó dừng, và tảng băng chắn đường mọi con cá.','Đại dương mở rộng gấp 4 và có 5 cá mập. Chấm đỏ ở mép màn hình chỉ hướng cá voi sát thủ.','Đạt kỷ lục 100 và 300 điểm trên máy để mở khóa cá thiên thần và cá đèn lồng. Thi online thì mở sẵn mọi loài.'],
    score:'Cá càng lớn càng nhiều điểm. Ăn đối thủ được 100 điểm. Vực phát sáng thưởng thêm 50% điểm.',
    play:[['ca-lon-nuot-ca-be','Chơi ngay']]
  },
  {
    id:'xep-gach', name:'Xếp gạch', cover:'blocks', people:'1–2 người',
    goal:'Xếp đầy hàng để dọn bàn và đừng để gạch chạm nóc.',
    steps:['Cổ điển dùng bảng 10×20 và 7 khối chuẩn, cứ 7 khối liên tiếp là đủ 7 loại. Biến tấu dùng bảng 9×16, khối lạ và vật phẩm.','Sprint 40 là xóa 40 hàng nhanh nhất có thể.','Gạch rơi dùng ← → để di chuyển, ↑ xoay phải, Z xoay trái, ↓ hạ, Space thả và C giữ khối. Có thể dùng nút dưới bàn hoặc vuốt ngang, chạm xoay, vuốt xuống để thả.','Ở Tự do, xóa được cả hàng và cột: kéo khối lên bảng hoặc chọn khối rồi chạm ô góc trên bên trái. Dùng hết ba khối sẽ được cấp thêm.','Đấu chung máy dùng A/D, W, S, F, Q cho người 1 và các phím mũi tên, Space, C cho người 2. Online chia sẻ mã phòng với bạn.'],
    figure:<strong>🟪 🟪 🟪 🟪</strong>,caption:'Khi đối kháng, xóa 2, 3, 4 hàng gửi 1, 2, 3 hàng rác. Bộ tiêu chuẩn xóa 4 hàng gửi đủ 4.',
    tips:['Ở bộ tiêu chuẩn, khối chạm đáy còn nửa giây để dịch hoặc xoay. Xem trước được ba khối.','Ở Tự do và Biến tấu, búa phá một ô, bom phá vùng 3×3, đổi khối làm mới khối tiếp theo hoặc ba khối tự do. Mỗi vật phẩm dùng một lần trong ván đơn.','Bóng mờ cho biết khối sẽ đáp ở đâu. Đấu online bắt đầu khi có người thứ hai. Rời ván online đang chơi sẽ tính thua.'],
    score:'Bộ tiêu chuẩn: xóa 1, 2, 3, 4 hàng được 100, 300, 500, 800 điểm nhân với cấp, thêm 50 điểm nhân cấp cho mỗi lượt xóa liên tiếp. Hai lần xóa 4 hàng liền nhau thì lần sau nhân 1,5. Hạ mỗi ô được 1 điểm, thả mỗi ô được 2 điểm. Cứ 10 hàng lên một cấp và gạch rơi nhanh hơn. Biến tấu: mỗi khối rơi được 10 điểm, mỗi ô đặt tự do được 5 điểm, xóa n hàng hoặc cột được 100 × n² điểm, cộng thêm 50 điểm cho mỗi lượt liên tiếp có xóa. Bảng online xếp theo số trận thắng.',
    play:[['xep-gach','Chơi ngay']]
  },
  {
    id:'dao-vang', name:'Đào vàng', cover:'miner', people:'1 người',
    goal:'Khi hết giờ mỗi màn, tổng vật kéo được phải đạt mục tiêu. Phiêu lưu có 8 màn, Vô tận đào tới khi trượt mục tiêu.',
    steps:['Chờ móc quay đúng hướng rồi chạm sân, nhấn Space hoặc phím ↓ để thả.','Móc kéo vật chạm đầu tiên. Dùng thuốc nổ hoặc phím ↑ để bỏ vật đang kéo.','Sau mỗi màn, mua tời nhanh, thêm giờ, cỏ may mắn, sổ sưu tầm đá hoặc thuốc nổ. Có thể giữ xu cho màn sau.'],
    figure:<strong>💎 450 · 🪙 300 · 🪨 20</strong>,caption:'Kim cương nhỏ nhưng kéo nhanh và có giá trị cao nhất.',
    tips:['Mỗi màn có 50 giây. Đạt mục tiêu rồi vẫn nên kéo tiếp để có thêm xu, hoặc bấm Qua màn để đi luôn.','Chuột chạy qua lại từ màn 2, chuột ôm kim cương từ màn 4. Móc trúng thùng TNT thì mọi vật quanh đó nổ tung, kéo theo các thùng TNT gần đó.','Tời, đồng hồ, cỏ và sổ dùng cho màn kế tiếp. Thuốc nổ giữ được đến khi dùng.'],
    score:'Tổng điểm cộng dồn giá trị vật kéo về. Mỗi điểm cũng cho một xu. Chi xu không làm giảm điểm. Kỷ lục lưu trên trình duyệt.',
    play:[['dao-vang','Chơi ngay']]
  },
  {
    id:'tha-trai-cay', name:'Thả trái cây', cover:'orchard', people:'1–2 người',
    goal:'Ghép các quả giống nhau để tạo dưa hấu và giữ hộp không bị tràn.',
    steps:['Kéo sang trái hoặc phải rồi thả tay. Trên máy tính có thể dùng phím mũi tên và phím cách.','Hai quả cùng loại chạm nhau sẽ ghép thành một quả lớn hơn. Hai dưa hấu ghép lại sẽ biến mất.','Nếu quả nằm vượt vạch đỏ liên tục 2 giây, ván kết thúc.'],
    figure:<strong>🫐 + 🫐 → 🍒</strong>,caption:'Xem thứ tự 11 cấp trái cây ở thanh dưới hộp.',
    tips:['Đấu online: hai người nhận cùng thứ tự quả trong 120 giây. Tràn hộp trước là thua, hết giờ thì ai nhiều điểm hơn thắng. Rời trận hoặc mất kết nối quá 15 giây sẽ tính thua.','Nhìn quả tiếp theo trước khi thả.','Lắc hộp để gỡ quả kẹt, Quét để bỏ việt quất và anh đào. Cứ 2.500 điểm được thêm một lượt mỗi món.','Thử thách ngày có 80 lần thả, ai cũng cùng thứ tự quả. Hộp hẹp và hộp có chốt có kỷ lục riêng.','Để các quả lớn nằm cùng một bên và chừa khoảng trống để quả nhỏ lăn xuống.'],
    score:'Ghép việt quất được 10 điểm. Mỗi cấp tiếp theo có giá trị gấp đôi. Trong một lần thả, lần ghép thứ hai nhân 2, thứ ba nhân 3 và tiếp tục tăng. Kỷ lục và ván dở lưu trên trình duyệt này.',
    play:[['tha-trai-cay','Chơi ngay']]
  },
  {
    id:'chem-hoa-qua', name:'Chém hoa quả', cover:'fruit', people:'1–2 người',
    goal:'Chém nhiều quả trong cùng một đường vuốt và tránh bom đen có dấu ×.',
    steps:['Chọn Cổ điển, Siêu tốc, Thư giãn, Đấu máy hoặc Hai người.','Vuốt trên màn hình hoặc giữ và kéo chuột xuyên qua quả đang bay.','Ở Cổ điển, bỏ lỡ một quả mất một mạng, chém bom kết thúc ván. Siêu tốc kéo dài 60 giây và bom trừ 30 điểm. Thư giãn có 90 giây không bom.','Đấu máy và Hai người: mỗi bên một sân, quả như nhau, 60 giây, ai nhiều điểm hơn thì thắng. Một đường vuốt qua 3 quả sẽ ném một quả bom sang sân đối thủ. Hai người cần màn hình cảm ứng.'],
    figure:<strong>🍉 🍊 🍎</strong>,caption:'Một đường chém qua ba quả thường được 45 điểm.',
    tips:['Quả băng làm chậm mọi thứ 4 giây, quả ×2 nhân đôi điểm trong 5 giây.','Đợi quả lên gần đỉnh quỹ đạo để dễ chém liên tiếp.','Nhấn Ⅱ để tạm dừng.'],
    score:'Quả thường 10 điểm, quả vàng 50 điểm. Mỗi quả tiếp theo trong cùng đường chém cách nhau tối đa 0,34 giây tăng thêm 5 điểm thưởng, tối đa 40 điểm thưởng mỗi quả. Kỷ lục lưu riêng theo chế độ trên máy.',
    play:[['chem-hoa-qua','Chơi ngay']]
  },
  {
    id:'ve-hinh-doan-chu', name:'Vẽ hình đoán chữ', cover:'paint', people:'2–12 người',
    goal:'Dùng nét vẽ để gợi ý từ bí mật, rồi thử đoán tranh của bạn bè.',
    steps:['Chọn chơi chung máy hoặc tạo phòng online và gửi mã 8 số cho bạn bè.','Người vẽ có 60 giây. Chọn màu và cỡ bút, dùng hình thoi để tẩy.','Online, hình tự cập nhật để cả phòng nhập đáp án. Chơi chung máy, hãy che từ rồi chuyển máy cho nhóm đoán.'],
    figure:<strong>☀️ + 🌧️ → 🌈</strong>,caption:'Thử vẽ một cầu vồng sau cơn mưa.',
    tips:['Vẽ đường viền trước khi thêm chi tiết.','Đừng viết chữ hoặc số để tiết lộ từ.'],
    score:'Online, người đoán đúng đầu tiên được 1 điểm. Từ 3 người, người vẽ cũng được 1 điểm. Chơi chung máy tính số từ cả nhóm đoán đúng.',
    play:[['ve-hinh-doan-chu','Chơi ngay']]
  },
  {
    id:'ai-la-gian-diep', name:'Ai là gián điệp', cover:'spy', people:'3–15 người',
    goal:'Tìm người có từ khác với số đông trước khi phe gián điệp chiếm nửa bàn.',
    steps:['Chuyền một máy hoặc tạo phòng và mời bạn bè bằng mã.','Xem riêng từ của mình. Kẻ trắng không nhận từ.','Lần lượt mô tả bằng lời hoặc tin nhắn rồi thảo luận.','Bỏ phiếu kín. Người nhiều phiếu nhất bị loại. Hòa phiếu thì chơi thêm một vòng.'],
    figure:<strong>🍊 Cam · 🍋 Chanh</strong>,caption:'Cả hai đều có thể pha nước. Bạn sẽ gợi ý thế nào?',
    tips:['Đừng nói thẳng đáp án.','Nếu là Kẻ trắng bị loại, hãy đoán từ của dân thường trong 30 giây để thắng riêng.'],
    score:'Dân thường thắng khi loại hết đối thủ. Gián điệp và Kẻ trắng thắng nếu số người còn lại trong phe bằng hoặc nhiều hơn số dân. Ván chơi không tính điểm xếp hạng.',
    play:[['ai-la-gian-diep','Chơi ngay']]
  },
  {
    id: 'doan-tu', name: 'Đoán từ', cover: 'guess', people: '1–10 người',
    goal: 'Tìm ra từ bí mật với ít lần đoán nhất.',
    steps: [
      'Chọn cấp vừa sức, rồi chọn Chơi tự do hoặc Từ hôm nay.',
      'Điền đủ các ô rồi bấm Đoán. Mỗi chữ cái là một ô; ă, â, đ, ê, ô, ơ, ư là các chữ riêng.',
      'Xanh lá là đúng chỗ. Xanh dương là đúng chỗ nhưng sai dấu. Vàng là có chữ này nhưng ở chỗ khác. Xám là không có.',
      'Dựa vào màu để đoán tiếp đến khi ra từ hoặc hết lượt.'
    ],
    figure: <Marks/>,
    caption: 'Từ cần tìm là SÁCH. Lần đầu chỉ sai dấu chữ A.',
      extras: [{title:'Gameshow',items:[
        ['🌐 Phòng online','Tạo phòng, gửi mã 8 số cho bạn bè rồi bắt đầu. Chơi Bom chữ, Vẽ và đoán, Từ cấm, Cướp đáp án, Đua đoán từ, Gián điệp hoặc Tâm đầu ý hợp.'],
        ['💣 Bom chữ','2–8 người, mỗi người 3 tim. Nhập từ hai tiếng có chứa tiếng yêu cầu, đúng dấu và chưa dùng để chuyền bom. Bom nổ sau 20–45 giây. Người cuối còn tim thắng.'],
        ['🚪 Rời giữa trận','Người rời thua trận đó. Ở Gián điệp và Tâm đầu ý hợp, quá 90 giây chưa chọn thì trò chơi tự đi tiếp.'],
        ['🎧 Chơi đơn','Đảo chữ trong 30 giây, nghe tiếng động, khám phá 8 chủ đề hoặc mở 16 ô hình. Mỗi ô mở trừ 5 điểm.'],
        ['🎁 Quà mỗi ngày','Mở Điểm danh để nhận xu. Vào Túi đồ để mua vật phẩm, thay avatar và xem các từ đã giải.'],
        ['🗺️ Vượt ải','Giải 4 câu mỗi chặng, giữ tim để đạt 3 sao. Sinh tồn có 15 câu và phần thưởng sau mỗi 5 câu.'],
        ['🎒 Túi đồ','Đổi xu lấy khiên và gợi ý. Tiến trình cá nhân lưu trên trình duyệt.']
      ]},{ title: 'Bốn cấp độ', items: [
      ['🐣 Mầm (lớp 1)', 'nhìn hình, chạm chữ để ghép từ. Sai thì thử lại, không bị thua.'],
      ['🌱 Chồi (lớp 2–3)', 'có câu gợi ý, chọn trong 8 chữ, 8 lượt.'],
      ['🌿 Lá (lớp 4 trở lên)', 'bàn phím đầy đủ, 6 lượt. Được xem một câu gợi ý, bớt 1 điểm.'],
      ['🌳 Cổ thụ (người lớn)', 'từ hai tiếng, 6 lượt, không có gợi ý.']
    ] }, { title: 'Từ hôm nay', items: [
      ['Cùng một từ', 'ai chơi cùng cấp cũng gặp từ giống nhau, mỗi người một lần. Từ mới lúc 0 giờ.'],
      ['Từ lạ', 'ở cấp Lá và Cổ thụ, tiếng không có trong từ điển được báo lại và không mất lượt.']
    ] }],
    tips: ['Lần đầu nên đoán từ có nhiều chữ khác nhau.', 'Có thể gõ bằng bàn phím máy tính, kể cả khi chưa bật bộ gõ: “meof” thành “mèo”.'],
    score: 'Bảng chung tính điểm Từ hôm nay và 1 điểm mỗi lần thắng Gameshow online. Đúng ngay lần đầu được 10 điểm, mỗi lần sai bớt 1. Từ hôm nay xếp theo điểm, bằng điểm thì ai nhanh hơn xếp trên. Đoán ra ít nhất một cấp thì được một sao trong ngày.',
    play: [['doan-tu', 'Chơi ngay']]
  },
  {
    id: 'lat-anh', name: 'Lật ảnh', cover: 'memory', people: '1–2 người',
    goal: 'Tìm đủ các cặp hình giống nhau với ít lượt lật nhất.',
    steps: [
      'Chọn Cặp đôi hoặc Bộ ba, rồi chọn số hình.',
      'Cặp đôi: mỗi lượt lật hai thẻ. Bộ ba: mỗi lượt lật ba thẻ. Giống nhau thì giữ nguyên, khác nhau thì úp lại.',
      'Nhớ vị trí đã thấy và ghép hết thẻ để hoàn thành.'
    ],
    figure: <Cards/>,
    caption: 'Hai thẻ giống nhau là một cặp.',
    extras: [{ title: 'Đấu máy và Cùng máy', items: [
      ['Lượt chơi', 'lật trúng cặp hoặc bộ ba thì được đi tiếp, trượt thì sang lượt người kia. Hết thẻ, ai nhiều điểm hơn thắng.'],
      ['👁️ Mắt thần', 'soi 4 thẻ trong chốc lát.'],
      ['🌀 Lốc xoáy', 'đảo các thẻ chưa mở.'],
      ['⭐ Sao vàng', 'cặp hoặc bộ kế tiếp trong lượt được 2 điểm.']
    ] }],
    tips: ['Lật thẻ mới trước, thẻ đã nhớ sau: nếu trùng thì ghép được ngay.', 'Đi theo hàng để dễ nhớ vị trí.'],
    score: 'Chơi Một mình, hoàn thành một bàn được 1 điểm mỗi hình trên bảng chung. Mỗi cỡ bàn có kỷ lục riêng, cặp đôi và bộ ba xếp hạng riêng. Ít lượt hơn xếp trên, bằng lượt thì ai nhanh hơn xếp trên.',
    play: [['lat-anh', 'Chơi ngay']]
  },
  {
    id: 'bida-8-bong', name: 'Bida 8 bóng', cover: 'bida', people: '1–2 người',
    goal: 'Dọn hết nhóm bi của mình (trơn 1–7 hoặc sọc 9–15) rồi đưa bi 8 vào lỗ hợp lệ.',
    steps: [
      'Phá bi: Bi cái đặt trong vạch đầu bàn. Phá bi hợp lệ khi có ít nhất 1 bi vào lỗ hoặc 4 bi chạm băng.',
      'Phá bi hỏng: Đối thủ chọn đánh tiếp thế bi đang có, tự phá lại hoặc bắt bạn phá lại. Bi 8 vào lỗ khi phá thì được đặt lại, người phá chọn đánh tiếp hoặc phá lại.',
      'Rơi bi cái khi phá: Đối thủ đặt bi cái trong vạch đầu bàn. Cú đó phải đưa bi cái qua vạch trước khi chạm bi nằm sau vạch.',
      'Bàn mở: Sau cú phá bi, bàn vẫn mở. Người đầu tiên đánh vào lỗ hợp lệ sau đó sẽ nhận nhóm bi tương ứng.',
      'Lượt đánh: Đánh đúng nhóm bi của mình vào lỗ để tiếp tục lượt. Nếu vào bi của đối thủ hoặc trượt thì chuyển lượt.',
      'Chiến thắng: Sau khi dọn hết nhóm bi, chọn lỗ (trừ khi chơi luật Tự do) rồi đưa bi 8 vào đúng lỗ đó.',
      'Chọn được 8 bóng, 9 bóng hoặc Carom ở màn hình bắt đầu. Các bước trên là luật 8 bóng.',
      'Luật Chọn lỗ mọi cú: Trước mỗi cú phải báo một lỗ. Bi của bạn vào lỗ khác vẫn nằm trong lỗ nhưng bạn mất lượt.'
    ],
    extras: [{ title: 'Luật 9 bóng', items: [
      ['Chạm bi nhỏ nhất', 'mỗi cú bi cái phải chạm bi có số nhỏ nhất còn trên bàn trước. Sau đó bi nào vào lỗ cũng được đánh tiếp.'],
      ['Thắng', 'đưa bi 9 vào lỗ trong một cú hợp lệ, kể cả ngay cú phá hoặc nhờ bi khác đẩy vào.'],
      ['Phạm lỗi', 'đối thủ được đặt bi cái ở bất kỳ đâu. Bi 9 vào lỗ khi phạm lỗi thì được đặt lại. Phạm lỗi 3 cú liên tiếp là thua.'],
      ['Đẩy bi', 'cú ngay sau cú phá hợp lệ được phép đẩy bi: không cần chạm bi nhỏ nhất hay chạm băng. Đối thủ chọn đánh thế đó hoặc nhường lại.']
    ] }, { title: 'Luật Carom', items: [
      ['Bàn và bi', 'bàn không có lỗ. Bạn đánh bi trắng, đối thủ đánh bi vàng, bi đỏ dùng chung.'],
      ['Ghi điểm', 'bi cái phải chạm đủ hai bi kia. Mỗi cú đạt được 1 điểm và được đánh tiếp, trượt thì chuyển lượt.'],
      ['3 băng', 'trước khi chạm bi thứ hai, bi cái phải chạm băng ít nhất ba lần. Mức 1 băng cần một lần, mức Tự do không cần.'],
      ['Cú mở màn', 'phải chạm bi đỏ trước.'],
      ['Thắng', 'ai đủ điểm đã chọn trước thì thắng. Luyện tập thì không giới hạn điểm, trò chơi ghi lại chuỗi dài nhất.'],
      ['Áp-phê', 'kéo chấm đỏ sang trái hoặc phải để bi cái bật khỏi băng lệch về phía đó.']
    ] }],
    tips: [
      'Bàn 3D: kéo ngang để xoay hướng đánh, kéo dọc để nâng hoặc hạ góc nhìn, chạm vào một chỗ để ngắm thẳng vào đó.',
      'Kéo cây cơ ở mép phải xuống rồi thả tay để bắn, kéo càng dài càng mạnh.',
      'Nút Từ trên cho thấy cả bàn, dễ tính đường bi. Máy yếu thì chọn Bàn 2D ở màn hình bắt đầu.',
      'Dùng nút − / + để ngắm tinh. Kéo chấm đỏ trên bi trắng để chọn điểm chạm: lên trên bi cái chạy theo, xuống dưới bi cái lùi lại.'
    ],
    score: 'Lỗi (rơi bi cái, không chạm bi nào, chạm sai nhóm bi hoặc không có bi chạm băng) sẽ trao quyền đặt bi cái tự do cho đối thủ. Rơi bi 8 sớm, phạm lỗi khi vào bi 8 hoặc vào sai lỗ đã chọn sẽ thua ngay.',
    play: [['bida-8-bong', 'Chơi ngay']]
  },
  {
    id: 'xep-kim-cuong', name: 'Xếp kim cương', cover: 'match3', people: '1 người',
    goal: 'Đổi chỗ các viên đá quý kề nhau để tạo chuỗi từ 3 viên cùng màu trở lên và ghi điểm tối đa.',
    steps: [
      'Bấm chọn một viên đá quý rồi bấm viên kề cạnh (hoặc vuốt) để đổi chỗ.',
      'Tạo hàng ngang hoặc dọc từ 3 viên cùng màu để phá hủy và nhận điểm.',
      'Ghép 4 viên tạo đá nổ hàng/cột; ghép 5 viên hoặc chữ L/T tạo đá cầu vồng xóa toàn bộ một màu.',
      'Chuỗi rơi liên tiếp (cascade) sẽ nhân hệ số combo.'
    ],
    tips: ['Ưu tiên ghép ở nửa dưới bàn để kích hoạt nhiều chuỗi rơi tự động hơn.', 'Kết hợp đá cầu vồng với màu đang xuất hiện nhiều nhất trên bàn.'],
    score: 'Lưu kỷ lục điểm cao nhất riêng cho chế độ Cổ điển (60 giây) và Vô tận.',
    play: [['xep-kim-cuong', 'Chơi ngay']]
  },
  {
    id: 'xep-khoi-go', name: 'Xếp khối gỗ', cover: 'blockblast', people: '1 người',
    goal: 'Đặt các mảnh khối gỗ vào bàn 8×8 để lấp đầy hàng hoặc cột và ghi điểm càng cao càng tốt.',
    steps: [
      'Mỗi lượt có 3 mảnh khối ngẫu nhiên ở khay dưới.',
      'Bấm chọn một mảnh rồi bấm vào ô trống trên bàn 8×8 để đặt.',
      'Khi một hàng ngang hoặc cột dọc kín hết, toàn bộ hàng/cột đó sẽ được xóa.',
      'Ván kết thúc khi không còn chỗ đặt bất kỳ mảnh nào còn lại.'
    ],
    tips: ['Chừa khoảng trống rộng cho các mảnh 3×3 hoặc thanh dài 1×4.', 'Xóa đồng thời nhiều hàng/cột cùng lúc để nhận thưởng combo lớn.'],
    score: 'Lưu kỷ lục điểm cao nhất theo từng chế độ Cổ điển và Khó.',
    play: [['xep-khoi-go', 'Chơi ngay']]
  },
  {
    id: 'phan-xa-laser', name: 'Phản xạ Laser', cover: 'lasermaze', people: '1 người',
    goal: 'Xoay các tấm gương trên bàn để dẫn tia sáng laser từ nguồn phát chiếu trúng đích.',
    steps: [
      'Tia laser bắn thẳng từ nguồn phát và phản xạ 90 độ khi gặp gương chéo (/ hoặc \\).',
      'Bấm vào từng tấm gương để xoay hướng phản xạ.',
      'Tránh để tia chiếu vào tường chắn; khi tia chạm đích là qua màn.'
    ],
    tips: ['Lần ngược đường đi từ đích về nguồn phát giúp tìm góc gương nhanh hơn.', 'Dùng nút Gợi ý nếu bị kẹt ở các màn 7×7 khó.'],
    score: 'Lưu tiến độ số màn đã hoàn thành qua 15 màn từ Dễ đến Khó.',
    play: [['phan-xa-laser', 'Chơi ngay']]
  },
  {
    id: 'xep-bai-solitaire', name: 'Xếp bài Solitaire', cover: 'solitaire', people: '1 người',
    goal: 'Đưa toàn bộ 52 lá bài lên 4 ô nền theo thứ tự từ A đến K của từng chất.',
    steps: [
      'Trên 7 cột bàn chơi, xếp bài giảm dần và xen kẽ màu Đỏ – Đen.',
      'Ô cột trống chỉ nhận lá K (hoặc chồng bài bắt đầu bằng K).',
      'Bấm chọn lá bài rồi bấm cột đích để di chuyển, hoặc bấm đúp để tự đẩy lên ô nền.',
      'Bấm bộ bài úp ở góc trên trái để rút thêm 1 hoặc 3 lá.'
    ],
    tips: ['Ưu tiên lật các lá bài úp ở những cột dài trước.', 'Dùng nút Hoàn tác hoặc Gợi ý khi cần tính lại nước đi.'],
    score: 'Lưu kỷ lục điểm cao nhất và thời gian hoàn thành ván nhanh nhất.',
    play: [['xep-bai-solitaire', 'Chơi ngay']]
  },
  {
    id: 'tha-xu-4-hang', name: 'Thả xu 4 hàng', cover: 'connect4', people: '1–2 người',
    goal: 'Thả xu vào bàn 7×6 để tạo thành một hàng 4 xu cùng màu theo chiều ngang, dọc hoặc chéo trước đối thủ.',
    steps: [
      'Hai bên luân phiên chọn một cột còn trống để thả xu rơi xuống đáy.',
      'Bên nào nối đủ 4 xu liên tiếp cùng màu trước sẽ thắng ngay.',
      'Nếu bàn đầy 42 ô mà chưa ai nối đủ 4 thì ván hòa.'
    ],
    tips: ['Kiểm soát cột giữa giúp mở ra nhiều đường chéo và ngang nhất.', 'Luôn chặn sớm các hàng 3 mở hai đầu của đối thủ.'],
    score: 'Lưu số trận thắng khi đấu máy theo từng mức độ Dễ, Thường, Khó.',
    play: [['tha-xu-4-hang', 'Chơi ngay']]
  },
  {
    id: 'co-nhay-ngoi-sao', name: 'Cờ nhảy ngôi sao', cover: 'chinesecheckers', people: '1–3 người',
    goal: 'Đưa toàn bộ 10 quân của mình sang chiếm kín góc tam giác đối diện trên bàn ngôi sao 6 cánh.',
    steps: [
      'Mỗi lượt, chọn 1 quân để đi 1 bước sang ô trống liền kề, hoặc nhảy qua đầu 1 quân khác sang ô trống phía sau.',
      'Có thể nhảy liên tiếp nhiều bước trong cùng một lượt nếu có chuỗi quân làm cầu.',
      'Bên nào đưa đủ 10 quân vào góc đích trước sẽ thắng.'
    ],
    tips: ['Xếp quân thành hàng cầu ở giữa bàn để nhảy vượt nhiều ô trong một lượt.', 'Đừng bỏ quên quân lẻ ở góc xuất phát quá lâu.'],
    score: 'Hiển thị tiến độ số quân đã về đích (/10) và lưu số trận thắng.',
    play: [['co-nhay-ngoi-sao', 'Chơi ngay']]
  },
  {
    id: 'chiem-dat', name: 'Chiếm đất tốc độ', cover: 'paperio', people: '1 người',
    goal: 'Mở rộng lãnh thổ bằng cách vẽ đường vòng khép kín và hạ gục đối thủ bằng cách cắt đuôi của họ.',
    steps: [
      'Dùng phím mũi tên / WASD, vuốt màn hình hoặc nút điều hướng để rẽ.',
      'Rời khỏi vùng màu của mình để vẽ đường đuôi rồi quay lại vùng nhà để chiếm toàn bộ phần khép kín.',
      'Cắt ngang đường đuôi của bot để loại họ; không để ai cắt đuôi mình và không tự đâm vào đuôi của mình.'
    ],
    tips: ['Ăn từng mảng vừa phải gần nhà sẽ an toàn hơn là đi vòng quá xa.', 'Canh lúc bot đi xa lãnh thổ để cắt đuôi bất ngờ.'],
    score: 'Lưu kỷ lục phần trăm diện tích chiếm được cao nhất.',
    play: [['chiem-dat', 'Chơi ngay']]
  },
  {
    id: 'nem-dao', name: 'Ném dao trúng đích', cover: 'knifehit', people: '1 người',
    goal: 'Phóng hết số dao yêu cầu cắm vào khúc gỗ đang xoay mà không chạm vào các con dao đã cắm trước đó.',
    steps: [
      'Bấm chuột, chạm màn hình hoặc nhấn Space để phóng dao lên.',
      'Canh nhịp xoay của khúc gỗ (có lúc đổi tốc độ, dừng nhịp hoặc đảo chiều).',
      'Chém trúng quả táo để cộng thêm điểm; mỗi 5 màn sẽ gặp Boss đặc biệt.'
    ],
    tips: ['Quan sát 1–2 giây đầu màn để nắm quy luật đảo chiều của khúc gỗ.', 'Đừng bấm quá vội khi gỗ chuẩn bị đổi hướng.'],
    score: 'Lưu kỷ lục màn cao nhất và tổng điểm theo chế độ Vượt màn & Khó.',
    play: [['nem-dao', 'Chơi ngay']]
  },
  {
    id: 'chay-vo-tan', name: 'Chạy vô tận', cover: 'runner', people: '1 người',
    goal: 'Chạy xa nhất có thể, nhảy hoặc cúi trượt né chướng ngại vật và thu thập xu, khiên bảo vệ.',
    steps: [
      'Nhấn Space / W / ↑ (hoặc chạm nửa trên) để nhảy qua chướng ngại thấp.',
      'Nhấn S / ↓ (hoặc chạm nửa dưới) để cúi trượt qua chướng ngại cao.',
      'Nhặt khiên bảo vệ để đỡ 1 lần va chạm; tốc độ sẽ tăng dần theo quãng đường.'
    ],
    tips: ['Khi đang trên không, bấm cúi xuống sẽ giúp tiếp đất nhanh hơn để chuẩn bị cú nhảy tiếp theo.'],
    score: 'Lưu kỷ lục quãng đường và điểm cao nhất theo chế độ Thường & Tốc độ.',
    play: [['chay-vo-tan', 'Chơi ngay']]
  },
  {
    id: 'xep-thap', name: 'Xếp tháp canh nhịp', cover: 'stack', people: '1 người',
    goal: 'Thả các tầng khối chồng lên nhau thật khớp để xây tòa tháp cao nhất có thể.',
    steps: [
      'Bấm chuột, chạm màn hình hoặc nhấn Space đúng lúc khối di chuyển trùng khít với tầng bên dưới.',
      'Phần khối nhô ra ngoài sẽ bị cắt rơi xuống làm bề mặt tháp nhỏ dần.',
      'Đặt chuẩn khít (Perfect) liên tiếp sẽ tạo combo và giúp khối phình to lại nhẹ.'
    ],
    tips: ['Giữ nhịp đếm đều theo tốc độ trượt của khối thay vì chỉ nhìn bằng mắt.'],
    score: 'Lưu kỷ lục độ cao tầng tháp và chuỗi Perfect dài nhất.',
    play: [['xep-thap', 'Chơi ngay']]
  },
  {
    id: 'dap-nieu', name: 'Bịt mắt đập niêu', cover: 'dapnieu', people: '1 người',
    goal: 'Ghi nhớ vị trí niêu đất, lắng nghe tín hiệu định hướng khi bịt mắt và vung gậy đập trúng niêu.',
    steps: [
      'Đầu mỗi lượt, quan sát vị trí niêu treo trong 2 giây trước khi bịt mắt.',
      'Di chuyển sang trái/phải theo tín hiệu la bàn và nhịp âm thanh (càng gần càng dồn dập).',
      'Bấm giữ/thả đúng vùng lực để vung gậy đập trúng niêu; niêu vàng được nhân đôi điểm.'
    ],
    tips: ['Ở các vòng sau niêu có thể đung đưa nhẹ, hãy canh đúng lúc tín hiệu mạnh nhất.'],
    score: 'Lưu kỷ lục điểm cao nhất cho chế độ Lễ hội (10 lượt) và Vô tận.',
    play: [['dap-nieu', 'Chơi ngay']]
  },
  {
    id: 'co-hum', name: 'Cờ hùm', cover: 'cohum', people: '1–2 người',
    goal: 'Phe Hổ cố gắng ăn đủ 5 con Dê; phe Dê cố gắng vây kín khiến cả 4 con Hổ không còn nước đi.',
    steps: [
      'Bàn cờ 5×5 gồm 4 con Hổ ở 4 góc và 20 con Dê.',
      'Giai đoạn đầu, phe Dê lần lượt đặt từng con lên ô trống; sau khi đặt hết 20 con mới được di chuyển.',
      'Phe Hổ đi 1 bước theo đường kẻ hoặc nhảy qua đầu 1 con Dê sang ô trống phía sau để ăn Dê.'
    ],
    tips: ['Chơi Dê: luôn đặt Dê theo cặp bảo vệ nhau sát mép bàn để Hổ không nhảy qua được.', 'Chơi Hổ: tách Dê ra sớm và giữ trung tâm để có nhiều hướng nhảy.'],
    score: 'Lưu số trận thắng theo từng phe Hổ/Dê và độ khó.',
    play: [['co-hum', 'Chơi ngay']]
  },
  {
    id: 'tim-tu-an', name: 'Tìm từ ẩn', cover: 'wordsearch', people: '1 người',
    goal: 'Tìm và khoanh hết toàn bộ danh sách từ tiếng Việt ẩn trong bảng chữ cái.',
    steps: [
      'Các từ có thể nằm theo 8 hướng: ngang, dọc, chéo (xuôi hoặc ngược).',
      'Kéo chuột hoặc vuốt từ chữ cái đầu đến chữ cái cuối của từ để khoanh.',
      'Dùng nút Gợi ý nếu cần chỉ vị trí chữ cái đầu tiên của một từ chưa tìm thấy.'
    ],
    tips: ['Tìm các chữ cái ít gặp trong từ (như Q, X, D, K, V) để khoanh vùng nhanh hơn.'],
    score: 'Lưu kỷ lục thời gian hoàn thành nhanh nhất theo cỡ bàn 9×9 và 11×11.',
    play: [['tim-tu-an', 'Chơi ngay']]
  },
  {
    id: 'go-phim', name: 'Phòng thủ gõ phím', cover: 'typing', people: '1 người',
    goal: 'Gõ chính xác các từ trên thiên thạch đang rơi để bắn hạ chúng trước khi chạm thành phố.',
    steps: [
      'Gõ chữ cái đầu tiên của một thiên thạch để khóa mục tiêu.',
      'Gõ tiếp các chữ cái còn lại để bắn laser phá hủy hoàn toàn thiên thạch đó.',
      'Vượt qua các đợt tấn công và tiêu diệt thiên thạch Boss nhiều từ.'
    ],
    tips: ['Ưu tiên bắn những thiên thạch đang rơi thấp nhất trước.', 'Chọn chế độ Tiếng Việt không dấu nếu muốn tập trung vào tốc độ gõ thuần túy.'],
    score: 'Theo dõi tốc độ gõ (WPM), độ chính xác % và lưu kỷ lục điểm cao nhất.',
    play: [['go-phim', 'Chơi ngay']]
  },
  {
    id: 'noi-ong-nuoc', name: 'Nối ống nước', cover: 'pipeconnect', people: '1 người',
    goal: 'Xoay các đoạn ống trên bàn để nối liền dòng nước từ van nguồn tới vòi đích.',
    steps: [
      'Bấm vào từng ô ống nước để xoay 90 độ theo chiều kim đồng hồ.',
      'Các đoạn ống nối thông với nguồn sẽ tự động sáng xanh có nước chảy.',
      'Khi dòng nước chạm tới ô đích là hoàn thành màn chơi.'
    ],
    tips: ['Nối từ hai đầu (nguồn và đích) vào giữa sẽ nhanh hơn.', 'Để ý các ống thẳng sát mép tường để cố định hướng trước.'],
    score: 'Lưu kỷ lục số bước ít nhất và thời gian nhanh nhất theo cỡ bàn 5×5, 6×6, 7×7.',
    play: [['noi-ong-nuoc', 'Chơi ngay']]
  },
  {
    id: 'cat-day-hung-keo', name: 'Cắt dây hứng kẹo', cover: 'cutrope', people: '1 người',
    goal: 'Cắt dây đúng thời điểm để viên kẹo ăn đủ 3 ngôi sao và rơi vào miệng chú ếch xanh.',
    steps: [
      'Vuốt ngang qua sợi dây hoặc bấm trực tiếp vào dây để cắt.',
      'Bấm vào bóng bay để làm vỡ khi kẹo đã bay lên đúng vị trí.',
      'Tận dụng đệm bật ở các màn sau để đổi hướng kẹo ăn hết 3 sao.'
    ],
    tips: ['Canh lúc kẹo đang đu tới điểm cao nhất để cắt dây tạo đà bay xa hơn.'],
    score: 'Lưu số sao đạt được (tối đa 3 sao) cho từng màn trong 12 màn chơi.',
    play: [['cat-day-hung-keo', 'Chơi ngay']]
  },
  {
    id: 'xep-tranh-truot', name: 'Xếp tranh trượt 15 ô', cover: 'sliding', people: '1 người',
    goal: 'Trượt các ô vuông vào khoảng trống để sắp xếp đúng thứ tự từ 1 đến hết (hoặc hoàn chỉnh bức tranh).',
    steps: [
      'Bấm vào ô nằm kề khoảng trống (hoặc dùng phím mũi tên / WASD) để trượt ô đó.',
      'Chọn cỡ bàn 3×3 (8 ô), 4×4 (15 ô) hoặc 5×5 (24 ô) và chủ đề Số hoặc Tranh màu.',
      'Mọi bàn xáo trộn đều được kiểm tra 100% có lời giải.'
    ],
    tips: ['Giải từng hàng trên cùng và cột ngoài cùng bên trái trước để thu nhỏ dần phạm vi.'],
    score: 'Lưu kỷ lục số bước ít nhất và thời gian nhanh nhất cho mỗi cỡ bàn.',
    play: [['xep-tranh-truot', 'Chơi ngay']]
  },
  {
    id: 'co-dam', name: 'Cờ Đam', cover: 'checkers', people: '1–2 người',
    goal: 'Ăn hết quân của đối thủ hoặc chặn khiến đối thủ không còn nước đi hợp lệ.',
    steps: [
      'Quân thường đi chéo 1 ô về phía trước vào ô tối trống.',
      'Khi có quân đối thủ ở ô chéo kề và ô sau trống, bạn bắt buộc phải nhảy qua để ăn (có thể ăn liên hoàn nhiều quân).',
      'Quân đi tới hàng cuối bên đối thủ sẽ phong Vua và được đi chéo cả tiến lẫn lùi.'
    ],
    tips: ['Giữ hàng quân cuối cùng nguyên vẹn càng lâu càng tốt để ngăn đối thủ phong Vua.'],
    score: 'Lưu số trận thắng khi đấu máy theo mức Dễ và Khó.',
    play: [['co-dam', 'Chơi ngay']]
  },
  {
    id: 'co-luc-giac', name: 'Cờ Lục Giác', cover: 'hex', people: '1–2 người',
    goal: 'Tạo một chuỗi quân liền nhau nối thông 2 cạnh đối diện cùng màu của mình trên bàn lục giác.',
    steps: [
      'Phe Đỏ nối cạnh trên và cạnh dưới; phe Xanh nối cạnh trái và cạnh phải.',
      'Hai bên luân phiên đặt 1 quân vào bất kỳ ô lục giác trống nào.',
      'Trò chơi không bao giờ hòa — bên nào nối thông 2 cạnh trước sẽ thắng ngay.'
    ],
    tips: ['Dùng thế "cầu đôi" (2 ô trống song song nối 2 quân) để đối thủ không thể chặn đứt đường nối.'],
    score: 'Lưu số trận thắng theo cỡ bàn 7×7, 9×9 và độ khó.',
    play: [['co-luc-giac', 'Chơi ngay']]
  },
  {
    id: 'co-lay-nhiem', name: 'Cờ Lây Nhiễm', cover: 'ataxx', people: '1–2 người',
    goal: 'Kết thúc ván với số lượng quân màu của mình nhiều hơn đối thủ trên bàn 7×7.',
    steps: [
      'Chọn quân của mình để nhân bản sang ô trống kề (khoảng cách 1) hoặc nhảy sang ô trống cách 2 ô.',
      'Mọi quân đối thủ nằm ở 8 ô xung quanh ô đích sẽ lập tức bị lây màu sang phe bạn.',
      'Khi bàn đầy hoặc một bên hết nước đi, bên nào nhiều quân hơn thắng.'
    ],
    tips: ['Ưu tiên nước nhân bản (tăng thêm 1 quân) hơn là nhảy, trừ khi cú nhảy lây nhiễm được nhiều quân đối thủ.'],
    score: 'Lưu số trận thắng theo bản đồ Trống hoặc Có tường chắn.',
    play: [['co-lay-nhiem', 'Chơi ngay']]
  },
  {
    id: 'nhay-len-may', name: 'Nhảy lên mây', cover: 'doodlejump', people: '1 người',
    goal: 'Bật nhảy liên tục trên các bậc thang để leo lên độ cao kỷ lục mà không bị rơi xuống đáy.',
    steps: [
      'Nhân vật tự động bật nhảy khi rơi trúng bậc thang.',
      'Dùng phím mũi tên / A–D hoặc nút Trái/Phải để di chuyển (đi xuyên qua biên trái–phải).',
      'Tận dụng lò xo và tên lửa để bay vọt lên cao, tránh rơi khỏi bậc vỡ 1 lần.'
    ],
    tips: ['Tận dụng cơ chế xuyên biên trái–phải để đón các bậc thang ở rìa màn hình.'],
    score: 'Lưu kỷ lục độ cao tối đa cho chế độ Cổ điển và Khó.',
    play: [['nhay-len-may', 'Chơi ngay']]
  },
  {
    id: 'day-da-tren-bang', name: 'Đẩy đá trên băng', cover: 'curling', people: '1–2 người',
    goal: 'Đẩy các viên đá trượt vào gần tâm bia nhất và hất văng đá đối thủ để ghi điểm sau 3 hiệp.',
    steps: [
      'Kéo-thả trực tiếp trên sân (hoặc chỉnh góc và thanh lực) để đẩy viên đá trượt trên băng.',
      'Mỗi hiệp mỗi bên có 4 viên đá đánh luân phiên.',
      'Hết hiệp, bên có viên gần tâm nhất sẽ được cộng 1 điểm cho mỗi viên nằm gần tâm hơn viên gần nhất của đối thủ.'
    ],
    tips: ['Dùng viên đầu tiên để chắn phía trước tâm bia (guard), hoặc đẩy mạnh hất văng đá đối thủ.'],
    score: 'Tổng điểm qua 3 hiệp, lưu số trận thắng khi đấu máy.',
    play: [['day-da-tren-bang', 'Chơi ngay']]
  },
  {
    id: 'dap-chuot-chui', name: 'Đập chuột chũi', cover: 'whackamole', people: '1 người',
    goal: 'Phản xạ nhanh đập trúng thật nhiều chuột chũi, săn chuột vàng x2 và tránh đập nhầm bom.',
    steps: [
      'Bấm hoặc chạm nhanh vào hang khi chuột chũi trồi lên.',
      'Chuột thường +10 điểm, chuột vàng đội vương miện +30 điểm, đập trúng bom sẽ bị trừ điểm hoặc mất mạng.',
      'Đập trúng liên tiếp để tăng combo thưởng.'
    ],
    tips: ['Tốc độ chuột sẽ tăng dần — nhìn kỹ màu vàng/đen trước khi đập để không chạm bom.'],
    score: 'Lưu kỷ lục điểm cao nhất cho chế độ 60 giây và Sinh tồn (3 mạng).',
    play: [['dap-chuot-chui', 'Chơi ngay']]
  },
  {
    id: 'nhay-lo-co', name: 'Nhảy lò cò', cover: 'hopscotch', people: '1 người',
    goal: 'Hoàn thành 10 bàn nhảy lò cò từ ô số 1 đến ô số 10 mà không ném trượt hay nhảy sai chân.',
    steps: [
      'Bước 1: Canh thanh lực để ném miếng sành rơi đúng vào ô mục tiêu của bàn hiện tại.',
      'Bước 2: Bấm nút 1 chân cho ô đơn (1, 2, 3, 6, 9, 10) và 2 chân cho ô đôi (4–5, 7–8), bỏ qua ô có miếng sành.',
      'Nhảy tới ô 10 rồi quay đầu nhặt lại miếng sành để về đích.'
    ],
    tips: ['Ghi nhớ vị trí ô có miếng sành để nhảy vượt qua đúng nhịp.'],
    score: 'Lưu kỷ lục điểm và bàn cao nhất cho chế độ Cổ điển và Tốc độ.',
    play: [['nhay-lo-co', 'Chơi ngay']]
  },
  {
    id: 'nhay-day', name: 'Nhảy dây tập thể', cover: 'jumprope', people: '1 người',
    goal: 'Canh nhịp dây quay để nhảy qua liên tục và gọi thêm bạn bè vào nhảy cùng thật lâu.',
    steps: [
      'Nhấn Space hoặc chạm màn hình đúng lúc dây chuẩn bị quét qua chân để nhảy.',
      'Tốc độ dây có thể quay đều, tăng tốc hoặc đổi nhịp bất ngờ.',
      'Mỗi 10 nhịp nhảy chuẩn sẽ có thêm 1 bạn chạy vào nhảy đồng thanh (tối đa 4 người).'
    ],
    tips: ['Nhìn bóng dây trên mặt sân giúp canh thời điểm Perfect chính xác hơn.'],
    score: 'Lưu kỷ lục số nhịp nhảy và điểm cao nhất theo chế độ Cổ điển & Siêu tốc.',
    play: [['nhay-day', 'Chơi ngay']]
  },
  {
    id: 'quan-tra-sua', name: 'Quán trà sữa pha chế', cover: 'bobashop', people: '1 người',
    goal: 'Pha chế đúng công thức trà sữa khách gọi trước khi thanh kiên nhẫn hết để nhận thưởng tip và combo.',
    steps: [
      'Xem đơn hàng của khách: Cốt trà (Hồng trà, Lục trà, Matcha, Khoai môn), mức Đường/Đá và Topping.',
      'Bấm chọn đúng từng nguyên liệu để rót vào ly, sau đó bấm Giao món.',
      'Giao đúng 100% nhận điểm + tip combo; giao sai hoặc để khách chờ lâu sẽ mất chuỗi/mạng.'
    ],
    tips: ['Nhìn nhanh cốt trà và topping trước vì đó là phần dễ nhầm nhất khi khách đông.'],
    score: 'Lưu kỷ lục doanh thu cho chế độ Ca làm 90 giây và Vô tận (3 tim).',
    play: [['quan-tra-sua', 'Chơi ngay']]
  },
  {
    id: 've-mot-net', name: 'Vẽ một nét', cover: 'onelinedraw', people: '1 người',
    goal: 'Vẽ đúng một nét liền đi qua toàn bộ các cạnh của hình mà không đi lặp lại bất kỳ cạnh nào.',
    steps: [
      'Bấm chọn một đỉnh xuất phát rồi bấm (hoặc kéo) sang đỉnh kề để nối cạnh.',
      'Mỗi cạnh chỉ được đi qua đúng 1 lần.',
      'Nối kín toàn bộ các cạnh trên màn hình để qua màn.'
    ],
    tips: ['Nếu hình có đúng 2 đỉnh bậc lẻ (số cạnh nối vào là số lẻ), bạn bắt buộc phải xuất phát từ một trong hai đỉnh đó.'],
    score: 'Lưu tiến độ số màn đã giải qua 18 màn từ Dễ đến Khó.',
    play: [['ve-mot-net', 'Chơi ngay']]
  },
  {
    id: 'thap-ha-noi', name: 'Tháp Hà Nội', cover: 'hanoi', people: '1 người',
    goal: 'Chuyển toàn bộ chồng đĩa từ cọc đầu tiên sang cọc đích với số bước ít nhất.',
    steps: [
      'Mỗi lần chỉ được chuyển 1 đĩa trên cùng của một cọc sang cọc khác.',
      'Không được đặt đĩa lớn hơn đè lên đĩa nhỏ hơn.',
      'Chọn từ 3 đến 8 đĩa ở màn hình bắt đầu; có thể dùng phím 1, 2, 3 để chọn cọc nhanh.'
    ],
    tips: ['Số bước tối ưu cho n đĩa luôn là 2^n − 1. Bạn có thể bấm Xem máy giải để quan sát quy luật đệ quy.'],
    score: 'Lưu kỷ lục số bước ít nhất và thời gian nhanh nhất cho từng mức số đĩa.',
    play: [['thap-ha-noi', 'Chơi ngay']]
  },
  {
    id: 'co-den-tat', name: 'Cờ Đèn Tắt', cover: 'lightsout', people: '1 người',
    goal: 'Tắt toàn bộ các bóng đèn đang sáng trên bảng với ít lượt bấm nhất.',
    steps: [
      'Bấm vào một ô sẽ đảo trạng thái (sáng ↔ tắt) của chính ô đó và 4 ô kề trên, dưới, trái, phải.',
      'Chọn cỡ bàn 4×4, 5×5 hoặc 6×6.',
      'Khi toàn bộ bảng tối hoàn toàn là bạn chiến thắng.'
    ],
    tips: ['Dùng mẹo "đuổi đèn" từ hàng trên xuống dưới: bấm ô ngay dưới mỗi bóng đèn còn sáng ở hàng trên.'],
    score: 'Lưu kỷ lục số bước ít nhất cho từng cỡ bàn.',
    play: [['co-den-tat', 'Chơi ngay']]
  },
  {
    id: 'co-thu', name: 'Cờ Thú', cover: 'junglechess', people: '1–2 người',
    goal: 'Đưa một quân thú vào hang của đối phương hoặc ăn hết toàn bộ quân của đối phương.',
    steps: [
      '8 cấp thú từ mạnh đến yếu: Voi (8) > Sư tử (7) > Hổ (6) > Báo (5) > Sói (4) > Chó (3) > Mèo (2) > Chuột (1).',
      'Luật đặc biệt: Chuột ăn được Voi; Chuột bơi được xuống sông (không ăn Voi từ dưới sông lên bờ); Sư tử & Hổ nhảy thẳng qua sông nếu không có Chuột chắn đường.',
      'Quân đi vào ô bẫy của đối phương bị hạ sức mạnh về 0 và có thể bị bất kỳ quân nào ăn.'
    ],
    tips: ['Giữ Chuột để khắc chế Voi và chặn đường nhảy sông của Hổ, Sư tử.'],
    score: 'Lưu số trận thắng khi đấu máy ở mức Dễ và Khó.',
    play: [['co-thu', 'Chơi ngay']]
  },
  {
    id: 'co-rao-chan', name: 'Cờ Rào Chắn', cover: 'quoridor', people: '1–2 người',
    goal: 'Đưa quân của mình sang chạm hàng đối diện trước đối thủ.',
    steps: [
      'Mỗi lượt, chọn 1 trong 2 hành động: đi quân 1 ô (có thể nhảy qua mặt đối thủ nếu đứng kề) HOẶC đặt 1 thanh tường dài 2 ô.',
      'Không được đặt tường bít kín hoàn toàn đường về đích của bất kỳ bên nào.',
      'Hỗ trợ bàn 7×7 (6 tường/người) và 9×9 (10 tường/người).'
    ],
    tips: ['Đừng tiêu hết tường quá sớm — hãy giữ lại vài thanh tường để xoay chuyển tình thế ở đoạn nước rút.'],
    score: 'Lưu số trận thắng theo cỡ bàn và độ khó.',
    play: [['co-rao-chan', 'Chơi ngay']]
  },
  {
    id: 'co-coi-xay', name: 'Cờ Cối Xay', cover: 'morris', people: '1–2 người',
    goal: 'Ăn quân đối thủ cho đến khi họ chỉ còn 2 quân hoặc bị chặn hết nước đi.',
    steps: [
      'Giai đoạn 1: Hai bên luân phiên đặt 9 quân lên 24 giao điểm của 3 vòng vuông.',
      'Giai đoạn 2: Trượt quân sang giao điểm trống liền kề (khi còn đúng 3 quân được nhảy tự do tới bất kỳ ô trống nào).',
      'Mỗi khi xếp được 3 quân thẳng hàng (Mill), bạn được loại bỏ 1 quân của đối thủ.'
    ],
    tips: ['Tạo thế "cối xay đôi" (2 hàng 3 dùng chung 1 quân xoay qua lại) để ăn quân đối thủ liên tục mỗi lượt.'],
    score: 'Lưu số trận thắng khi đấu máy ở mức Dễ và Khó.',
    play: [['co-coi-xay', 'Chơi ngay']]
  },
  {
    id: 'vo-canh-vuot-ong', name: 'Vỗ cánh vượt ống', cover: 'flappy', people: '1 người',
    goal: 'Giữ nhịp vỗ cánh để chú chim bay qua thật nhiều khe ống xanh mà không va chạm.',
    steps: [
      'Chạm màn hình, bấm chuột hoặc nhấn Space để chim vỗ cánh bay lên.',
      'Mỗi khe ống vượt qua được cộng 1 điểm.',
      'Đạt mốc 5, 15, 30, 50 điểm để nhận huy chương Đồng, Bạc, Vàng, Bạch Kim.'
    ],
    tips: ['Giữ chim ở nửa dưới khe ống rồi vỗ nhẹ từng nhịp đều thay vì bấm dồn dập.'],
    score: 'Lưu kỷ lục điểm cao nhất cho chế độ Cổ điển và Khó.',
    play: [['vo-canh-vuot-ong', 'Chơi ngay']]
  },
  {
    id: 'ban-chuoi-bong', name: 'Bắn chuỗi bóng phá gạch', cover: 'ballz', people: '1 người',
    goal: 'Ngắm góc bắn chuẩn để chuỗi bóng nảy liên hoàn phá sạch các khối gạch trước khi chúng chạm đáy.',
    steps: [
      'Kéo chuột hoặc ngón tay để ngắm đường bắn rồi thả để phóng toàn bộ chuỗi bóng.',
      'Ăn các vòng tròn +1 để tăng thêm số bóng cho lượt sau.',
      'Có thể bấm nút Tua nhanh 2x khi bóng đang nảy lâu.'
    ],
    tips: ['Bắn góc chéo sát tường để bóng luồn lên phía trên hàng gạch và nảy qua lại liên tục.'],
    score: 'Lưu kỷ lục số vòng sống sót cao nhất theo chế độ Cổ điển và Khó.',
    play: [['ban-chuoi-bong', 'Chơi ngay']]
  },
  {
    id: 'chat-cay-toc-do', name: 'Chặt cây tốc độ', cover: 'timberman', people: '1 người',
    goal: 'Chặt thân cây thật nhanh để giữ thanh thời gian không tụt hết, đồng thời né các cành cây rơi xuống.',
    steps: [
      'Bấm phím Trái/Phải (A/D) hoặc chạm nửa trái/phải màn hình để chặt và đổi bên.',
      'Mỗi nhát chặt cộng 1 điểm và hồi một chút thanh thời gian.',
      'Nếu đổi sang bên có cành cây hoặc để hết giờ thì ván kết thúc.'
    ],
    tips: ['Nhìn trước 2–3 khúc cây phía trên để chuẩn bị nhịp đổi bên thật mượt.'],
    score: 'Lưu kỷ lục số nhát chặt cao nhất cho chế độ Cổ điển và Siêu tốc.',
    play: [['chat-cay-toc-do', 'Chơi ngay']]
  },
  {
    id: 'tha-dieu', name: 'Thả diều cánh đồng', cover: 'kite', people: '1 người',
    goal: 'Điều khiển cánh diều bay thật xa, ăn mây vàng và sao gió, tránh chim trời và mây sét.',
    steps: [
      'Nhấn giữ chuột, phím Space/↑ hoặc chạm màn hình để kéo dây cho diều bay lên.',
      'Thả tay ra để diều hạ độ cao theo gió.',
      'Chú ý hướng và cường độ gió thay đổi liên tục trên màn hình.'
    ],
    tips: ['Nhấp giữ nhịp ngắn giúp diều giữ độ cao ổn định giữa màn hình để dễ né chướng ngại.'],
    score: 'Lưu kỷ lục điểm cao nhất cho chế độ Thư giãn và Gió lớn.',
    play: [['tha-dieu', 'Chơi ngay']]
  },
  {
    id: 'cuop-co', name: 'Cướp cờ sân đình', cover: 'cuopco', people: '1 người',
    goal: 'Nghe hiệu lệnh chạy lên cướp cờ ở giữa sân và mang về vạch nhà, hoặc đuổi chạm đối thủ trước khi họ về đích.',
    steps: [
      'Chờ trọng tài hô "CƯỚP!" rồi mới xuất phát (chạy sớm sẽ bị phạt phạm quy).',
      'Dùng phím mũi tên / WASD hoặc nút điều hướng chạy tới giữa sân lấy cờ rồi quay về vạch nhà mình.',
      'Nếu đối thủ lấy cờ trước, hãy đuổi theo chạm vào đối thủ trước khi họ qua vạch để ghi điểm.'
    ],
    tips: ['Đánh lừa đối thủ bằng cách lách hướng chéo khi đang cầm cờ chạy về.'],
    score: 'Thi đấu 5 hiệp hoặc 7 hiệp, lưu số trận thắng theo mức Dễ và Khó.',
    play: [['cuop-co', 'Chơi ngay']]
  },
  {
    id: 'tiem-banh-kem', name: 'Tiệm bánh kem trang trí', cover: 'cakestudio', people: '1 người',
    goal: 'Lắp ráp đủ 4 lớp bánh kem đúng hệt mẫu khách đặt trước khi thanh kiên nhẫn hết.',
    steps: [
      'Quan sát mẫu bánh khách yêu cầu gồm: Cốt bánh, Lớp kem phủ, Trang trí viền và Phụ kiện đỉnh.',
      'Bấm chọn lần lượt từng lớp nguyên liệu rồi bấm Giao bánh.',
      'Giao đúng 100% nhận điểm thưởng và tăng combo.'
    ],
    tips: ['Chọn theo đúng thứ tự từ dưới lên trên (Cốt → Kem → Viền → Đỉnh) để không bỏ sót lớp nào.'],
    score: 'Lưu kỷ lục doanh thu cho chế độ Ca làm 90 giây và Vô tận (3 tim).',
    play: [['tiem-banh-kem', 'Chơi ngay']]
  },
  {
    id: 'lan-khoi-go', name: 'Lăn khối gỗ vào lỗ', cover: 'bloxorz', people: '1 người',
    goal: 'Lăn khối hộp chữ nhật 1×1×2 trên nền gạch sao cho khối dựng đứng rơi lọt vào lỗ đích.',
    steps: [
      'Dùng phím mũi tên / WASD hoặc nút điều hướng để lăn khối sang 4 phía.',
      'Khối chỉ thắng khi dựng đứng trên đúng 1 ô lỗ đích.',
      'Tránh dựng đứng lên ô gạch cam yếu (sẽ gãy) và tận dụng ô công tắc để mở cầu.'
    ],
    tips: ['Tính ngược từ ô đích: trước khi rơi vào lỗ, khối phải nằm ngang ở 2 ô liền kề lỗ đích.'],
    score: 'Lưu kỷ lục số bước ít nhất qua 12 màn từ Dễ đến Khó.',
    play: [['lan-khoi-go', 'Chơi ngay']]
  },
  {
    id: 'toan-hoc-kenken', name: 'Toán học KenKen', cover: 'kenken', people: '1 người',
    goal: 'Điền các số từ 1 đến N sao cho mỗi hàng và cột không trùng số, đồng thời mỗi cụm ô thỏa mãn phép tính mục tiêu.',
    steps: [
      'Chọn cỡ bàn 4×4, 5×5 hoặc 6×6.',
      'Mỗi cụm viền đậm ghi số mục tiêu và phép tính (+, −, ×, ÷) ở góc trên trái.',
      'Điền số bằng bàn phím hoặc bảng số trên màn hình; dùng nút Kiểm tra hoặc Gợi ý khi cần.'
    ],
    tips: ['Điền trước các cụm 1 ô (cho sẵn đáp án) và các cụm phép nhân/chia có ít cặp số thỏa mãn.'],
    score: 'Lưu kỷ lục thời gian hoàn thành nhanh nhất theo từng cỡ bàn.',
    play: [['toan-hoc-kenken', 'Chơi ngay']]
  },
  {
    id: 'do-mau-loang', name: 'Đổ màu loang', cover: 'floodit', people: '1 người',
    goal: 'Phủ kín toàn bộ bàn chơi thành một màu duy nhất trong số lượt giới hạn.',
    steps: [
      'Vùng của bạn bắt đầu từ ô góc trên bên trái (0,0).',
      'Bấm chọn 1 trong 6 màu ở dưới để đổi màu vùng hiện tại và loang sang tất cả ô cùng màu kề cạnh.',
      'Hoàn thành trước khi hết số lượt quy định để thắng.'
    ],
    tips: ['Ưu tiên chọn màu giúp mở rộng vùng sâu nhất về phía trung tâm và góc dưới phải.'],
    score: 'Lưu kỷ lục số lượt ít nhất cho cỡ bàn 10×10, 12×12 và 14×14.',
    play: [['do-mau-loang', 'Chơi ngay']]
  },
  {
    id: 'xep-hinh-tangram', name: 'Xếp hình Tangram', cover: 'tangram', people: '1 người',
    goal: 'Sắp xếp đủ 7 mảnh hình học Tangram sao cho ghép khít hoàn toàn vào hình bóng mẫu.',
    steps: [
      'Kéo thả từng mảnh vào vị trí trên hình bóng (tự động hút lưới 0.5 đơn vị).',
      'Bấm nút Xoay 45° để xoay mảnh đang chọn, hoặc bấm Lật cho hình bình hành.',
      'Dùng nút Gợi ý để đặt giúp 1 mảnh khi bị kẹt.'
    ],
    tips: ['Đặt 2 tam giác lớn nhất trước vì chúng chiếm gần một nửa diện tích hình mẫu.'],
    score: 'Lưu tiến độ số hình đã hoàn thành trong 10 hình bóng mẫu.',
    play: [['xep-hinh-tangram', 'Chơi ngay']]
  },
  {
    id: 'noi-diem-dong-o', name: 'Nối điểm đóng ô', cover: 'dotsboxes', people: '1–2 người',
    goal: 'Chiếm được nhiều ô vuông hơn đối thủ bằng cách vẽ nét thứ 4 khép kín từng ô.',
    steps: [
      'Hai bên luân phiên bấm vào cạnh trống giữa 2 chấm liền kề.',
      'Ai vẽ cạnh thứ 4 khép kín 1 (hoặc 2) ô vuông sẽ chiếm ô đó và được đi tiếp thêm lượt.',
      'Hết cạnh trên bàn, bên nào nhiều ô hơn sẽ thắng.'
    ],
    tips: ['Tránh vẽ cạnh thứ 3 cho bất kỳ ô nào khi vẫn còn nước an toàn, vì đối thủ sẽ ăn cả chuỗi ô.'],
    score: 'Lưu số trận thắng theo cỡ bàn 4×4, 5×5 và độ khó.',
    play: [['noi-diem-dong-o', 'Chơi ngay']]
  },
  {
    id: 'co-quarto', name: 'Cờ Quarto', cover: 'quarto', people: '1–2 người',
    goal: 'Xếp 4 quân cờ thẳng hàng (ngang, dọc hoặc chéo) có chung ít nhất 1 trong 4 thuộc tính.',
    steps: [
      'Mỗi quân cờ có 4 thuộc tính: Cao/Thấp, Sáng/Tối, Vuông/Tròn, Rỗng/Đặc.',
      'Lượt chơi gồm 2 bước: đặt quân đối thủ vừa chọn cho bạn lên bàn, rồi chọn 1 quân còn lại giao cho đối thủ.',
      'Bên nào đặt quân tạo thành hàng 4 cùng thuộc tính sẽ thắng ngay.'
    ],
    tips: ['Trước khi giao quân cho đối thủ, luôn kiểm tra kỹ các hàng đã có sẵn 3 quân trên bàn.'],
    score: 'Lưu số trận thắng khi đấu máy ở mức Dễ và Khó.',
    play: [['co-quarto', 'Chơi ngay']]
  },
  {
    id: 'ban-bi-xoan-oc', name: 'Bắn bi xoắn ốc', cover: 'zuma', people: '1 người',
    goal: 'Phá sạch chuỗi bi màu chạy dọc đường xoắn ốc trước khi viên bi đầu tiên lọt vào hố đích.',
    steps: [
      'Di chuyển chuột hoặc chạm để xoay hướng pháo ở tâm và bắn bi vào chuỗi.',
      'Ghép từ 3 viên bi cùng màu trở lên để làm nổ và kích hoạt chuỗi phản ứng dây chuyền.',
      'Bấm chuột phải, nhấn Space hoặc nút Đổi bi để hoán đổi bi hiện tại với bi kế tiếp.'
    ],
    tips: ['Tạo khoảng trống giữa 2 cụm bi cùng màu để chúng tự hút vào nhau và nổ combo.'],
    score: 'Lưu kỷ lục điểm cao nhất cho chế độ Cổ điển và Tốc độ.',
    play: [['ban-bi-xoan-oc', 'Chơi ngay']]
  },
  {
    id: 'nem-phi-tieu', name: 'Ném phi tiêu', cover: 'darts', people: '1–2 người',
    goal: 'Ném phi tiêu trừ điểm từ 301 (hoặc 501) về đúng 0 trước đối thủ.',
    steps: [
      'Mỗi lượt gồm 3 phi tiêu. Canh nhịp 1 bấm để khóa trục ngang (X), nhịp 2 bấm để khóa trục dọc (Y).',
      'Vòng ngoài cùng tính ×2 (Double), vòng trong tính ×3 (Triple), hồng tâm tính 25 hoặc 50 điểm.',
      'Nếu số điểm trừ vượt quá 0 sẽ bị Bust (hủy toàn bộ lượt và giữ nguyên điểm cũ).'
    ],
    tips: ['Nhắm vào ô Triple 20 (60 điểm) ở đầu ván để kéo điểm xuống nhanh nhất.'],
    score: 'Lưu số trận thắng khi đấu máy theo thể thức 301 và 501.',
    play: [['nem-phi-tieu', 'Chơi ngay']]
  },
  {
    id: 'truot-tuyet', name: 'Trượt tuyết né cây', cover: 'ski', people: '1 người',
    goal: 'Trượt xuống dốc tuyết càng xa càng tốt, né cây thông và tảng đá, xuyên qua các cổng cờ để ăn thưởng.',
    steps: [
      'Dùng phím ←/→, A/D hoặc chạm nửa trái/phải màn hình để bẻ lái.',
      'Trượt lọt giữa 2 lá cờ của cổng để nhận điểm thưởng và tăng chuỗi combo.',
      'Va chạm vào cây thông hoặc tảng đá sẽ kết thúc lượt trượt.'
    ],
    tips: ['Giữ góc lái mềm mại để dễ xuyên qua các cổng cờ liên tiếp khi tốc độ tăng cao.'],
    score: 'Lưu kỷ lục điểm cao nhất cho chế độ Cổ điển và Dốc hiểm.',
    play: [['truot-tuyet', 'Chơi ngay']]
  },
  {
    id: 'danh-khang', name: 'Đánh khăng tuổi thơ', cover: 'danhkhang', people: '1 người',
    goal: 'Canh đúng 2 nhịp hất khăng và vung gậy để đánh thanh khăng bay xa nhất.',
    steps: [
      'Nhịp 1: Bấm canh thanh lực để hất thanh khăng con bật lên không trung.',
      'Nhịp 2: Khi thanh khăng rơi vào đúng vùng vàng, bấm vung gậy đánh bay thật xa.',
      'Tổng khoảng cách (mét) sau 5 lượt sẽ là thành tích của bạn (hoặc so điểm với máy ở chế độ 1v1).'
    ],
    tips: ['Để ý hướng gió thổi trên sân để ước lượng tầm bay xa nhất.'],
    score: 'Lưu kỷ lục cú đánh xa nhất và tổng mét sau 5 lượt.',
    play: [['danh-khang', 'Chơi ngay']]
  },
  {
    id: 'nem-vong', name: 'Ném vòng hội chợ', cover: 'nemvong', people: '1 người',
    goal: 'Canh góc và lực ném vòng nhựa tròng trúng thật nhiều cổ chai thưởng ở 3 cự ly.',
    steps: [
      'Kéo thả trên sân (hoặc chỉnh thanh hướng và lực) để ném vòng bay theo quỹ đạo parabol.',
      'Hàng gần +10đ, hàng giữa +25đ, hàng xa +50đ và chai Vàng đặc biệt +100đ.',
      'Chế độ Cổ điển có 10 vòng; chế độ Vô tận sẽ cộng thêm vòng mỗi khi ném trúng.'
    ],
    tips: ['Ném vòng vào hàng giữa ổn định sẽ giúp giữ chuỗi trúng lâu trong chế độ Vô tận.'],
    score: 'Lưu kỷ lục điểm cao nhất cho chế độ Cổ điển và Vô tận.',
    play: [['nem-vong', 'Chơi ngay']]
  },
  {
    id: 'tiem-hoa-tuoi', name: 'Tiệm hoa tươi', cover: 'flowershop', people: '1 người',
    goal: 'Gói bó hoa đúng hệt yêu cầu của khách (giấy gói, loài hoa, lá điểm, nơ) trước khi hết kiên nhẫn.',
    steps: [
      'Xem kỹ đơn hàng của khách ở góc trên.',
      'Chọn lần lượt Giấy gói, Loài hoa chính, Lá điểm và Nơ ruy băng để lắp bó hoa.',
      'Bấm Giao hoa để nhận điểm và thưởng combo.'
    ],
    tips: ['Chú ý yêu cầu "Không lá" ở một số đơn hàng để tránh chọn thừa lá điểm.'],
    score: 'Lưu kỷ lục doanh thu cho chế độ Ca làm 90 giây và Vô tận (3 tim).',
    play: [['tiem-hoa-tuoi', 'Chơi ngay']]
  },
  {
    id: 'giai-ma-mau-sac', name: 'Giải mã Màu sắc', cover: 'mastermind', people: '1 người',
    goal: 'Tìm ra đúng dãy 4 hoặc 5 viên bi màu bí mật trong tối đa 10 lượt đoán.',
    steps: [
      'Chọn màu để điền vào từng ô của lượt hiện tại rồi bấm Kiểm tra.',
      'Chốt Đen báo số bi đúng cả màu lẫn vị trí; chốt Trắng báo số bi đúng màu nhưng sai vị trí.',
      'Dựa vào gợi ý qua từng lượt để suy luận ra dãy màu chính xác.'
    ],
    tips: ['Bắt đầu bằng 2 cặp màu khác nhau (ví dụ AABB) để loại trừ nhanh các màu không xuất hiện.'],
    score: 'Lưu kỷ lục số lượt đoán ít nhất theo 3 mức Dễ, Thường, Khó.',
    play: [['giai-ma-mau-sac', 'Chơi ngay']]
  },
  {
    id: 'cau-noi-dao', name: 'Cầu Nối Đảo', cover: 'hashi', people: '1 người',
    goal: 'Nối các hòn đảo bằng 1 hoặc 2 cây cầu ngang/dọc sao cho mỗi đảo đủ số cầu ghi trên đó và tất cả đảo liên thông thành một mạng.',
    steps: [
      'Bấm chọn 1 hòn đảo rồi bấm hòn đảo thẳng hàng ngang hoặc dọc để xây 1 cầu.',
      'Bấm lại lần nữa để nâng thành 2 cầu, bấm lần thứ 3 để xóa cầu.',
      'Các cây cầu không được phép cắt nhau và không được đi xuyên qua đảo khác.'
    ],
    tips: ['Giải trước các đảo góc có số 4 (phải nối 2 cầu về cả 2 hướng) hoặc đảo số 1 chỉ có 1 hàng xóm.'],
    score: 'Lưu tiến độ số màn đã hoàn thành qua 12 màn từ 5×5 đến 7×7.',
    play: [['cau-noi-dao', 'Chơi ngay']]
  },
  {
    id: 'me-cung-den-pin', name: 'Mê cung Đèn pin', cover: 'fogmaze', people: '1 người',
    goal: 'Khám phá mê cung tối với tầm nhìn đèn pin giới hạn, tìm chìa khóa rồi mở cổng thoát hiểm nhanh nhất.',
    steps: [
      'Dùng phím mũi tên / WASD hoặc nút D-pad để di chuyển qua các lối đi.',
      'Đèn pin chỉ soi sáng một vùng xung quanh nhân vật; các ô đã đi qua sẽ mờ lại để bạn nhớ đường.',
      'Nhặt chìa khóa vàng trước rồi tìm đường đến cổng thoát hiểm.'
    ],
    tips: ['Áp dụng quy tắc bám sát một bên tường (trái hoặc phải) để không bị đi vòng lặp trong bóng tối.'],
    score: 'Lưu kỷ lục thời gian nhanh nhất và số bước ít nhất theo cỡ bàn 11×11, 15×15, 19×19.',
    play: [['me-cung-den-pin', 'Chơi ngay']]
  },
  {
    id: 'co-xay-thap', name: 'Cờ Xây Tháp', cover: 'santorini', people: '1–2 người',
    goal: 'Đưa một trong 2 thợ xây của bạn đứng lên đỉnh tháp tầng 3 trước đối thủ (hoặc chặn hết nước đi của đối thủ).',
    steps: [
      'Đầu ván, mỗi bên đặt 2 thợ xây lên bàn 5×5.',
      'Mỗi lượt gồm 2 bước: di chuyển 1 thợ sang ô kề (8 hướng, leo lên tối đa +1 tầng) rồi xây +1 tầng ở 1 ô kề thợ vừa đi.',
      'Xây từ tầng 3 lên tầng 4 sẽ tạo mái vòm xanh chặn không ai được bước lên nữa.'
    ],
    tips: ['Khi đối thủ đã lên tầng 2 cạnh ô tầng 3, hãy ưu tiên xây mái vòm (tầng 4) lên ô tầng 3 đó để chặn thắng ngay.'],
    score: 'Lưu số trận thắng khi đấu máy ở mức Dễ và Khó.',
    play: [['co-xay-thap', 'Chơi ngay']]
  },
  {
    id: 'co-chup-non', name: 'Cờ Chụp Nón', cover: 'gobblet', people: '1–2 người',
    goal: 'Xếp 3 quân cùng màu thẳng hàng ngang, dọc hoặc chéo trên bàn 3×3.',
    steps: [
      'Mỗi bên có 6 quân gồm 3 kích cỡ: 2 Nhỏ, 2 Vừa, 2 Lớn.',
      'Mỗi lượt, đặt 1 quân từ khay hoặc di chuyển 1 quân trên bàn sang ô trống hay chụp đè lên quân nhỏ hơn.',
      'Cẩn thận: nếu nhấc quân lên làm lộ hàng 3 của đối thủ bên dưới thì đối thủ thắng ngay!'
    ],
    tips: ['Giữ lại ít nhất 1 quân Lớn để chụp đè phá thế thắng bất ngờ của đối thủ.'],
    score: 'Lưu số trận thắng khi đấu máy ở mức Dễ và Khó.',
    play: [['co-chup-non', 'Chơi ngay']]
  },
  {
    id: 'do-bong-vong-tron', name: 'Đỡ Bóng Vòng Tròn', cover: 'circpong', people: '1 người',
    goal: 'Di chuyển thanh đỡ cong quanh vòng tròn để giữ quả bóng nảy bên trong càng lâu càng tốt và ăn sao thưởng.',
    steps: [
      'Dùng phím Trái/Phải, A/D, rê chuột/chạm trên vòng tròn hoặc nút chạm để xoay thanh đỡ.',
      'Mỗi lần đỡ bóng thành công được +1 điểm và bóng tăng tốc nhẹ.',
      'Hướng bóng chạm vào ngôi sao xuất hiện ở giữa để ăn +5 điểm thưởng.'
    ],
    tips: ['Đánh bóng bằng mép thanh đỡ sẽ đổi góc nảy mạnh hơn để nhắm ăn sao thưởng.'],
    score: 'Lưu kỷ lục điểm cao nhất cho chế độ Cổ điển và Siêu tốc.',
    play: [['do-bong-vong-tron', 'Chơi ngay']]
  },
  {
    id: 'vuot-duong-dong-duc', name: 'Vượt Đường Đông Đúc', cover: 'crossy', people: '1 người',
    goal: 'Điều khiển chú vịt nhảy tiến lên xa nhất có thể qua đường xe cộ và dòng sông khúc gỗ trôi.',
    steps: [
      'Dùng phím mũi tên / WASD, vuốt màn hình hoặc D-pad để nhảy từng ô.',
      'Tránh va vào xe cộ trên đường và chỉ nhảy lên các khúc gỗ khi băng qua sông.',
      'Ăn đồng xu vàng dọc đường để cộng thêm điểm thưởng.'
    ],
    tips: ['Quan sát trước hướng trôi của 2 làn sông liên tiếp để không bị kẹt ở mép màn hình.'],
    score: 'Lưu kỷ lục quãng đường xa nhất cho chế độ Cổ điển và Giờ cao điểm.',
    play: [['vuot-duong-dong-duc', 'Chơi ngay']]
  },
  {
    id: 'ban-thien-thach', name: 'Bắn Thiên Thạch', cover: 'asteroids', people: '1 người',
    goal: 'Điều khiển phi thuyền xoay 360° bắn vỡ toàn bộ thiên thạch vũ trụ mà không để va chạm.',
    steps: [
      'Dùng Trái/Phải (A/D) để xoay hướng, Lên (W) để bật động cơ đẩy, và Space để bắn đạn (có nút cảm ứng trên mobile).',
      'Thiên thạch lớn khi trúng đạn sẽ tách thành 2 thiên thạch vừa rồi 2 thiên thạch nhỏ.',
      'Phi thuyền và đạn có thể bay xuyên qua mép màn hình sang phía đối diện.'
    ],
    tips: ['Đừng giữ nút đẩy liên tục — đẩy từng nhịp ngắn để dễ kiểm soát quán tính trong không gian.'],
    score: 'Lưu kỷ lục điểm cao nhất cho chế độ Cổ điển và Vô tận.',
    play: [['ban-thien-thach', 'Chơi ngay']]
  },
  {
    id: 'dua-ca-kheo', name: 'Đua Cà Kheo', cover: 'cakheo', people: '1 người',
    goal: 'Bấm nhịp luân phiên Trái – Phải giữ thăng bằng để bước cà kheo cán đích 100m nhanh nhất.',
    steps: [
      'Bấm luân phiên phím Trái (←/A) và Phải (→/D) hoặc 2 nút Trái/Phải để bước đều.',
      'Bấm trùng chân hoặc quá gấp sẽ làm thanh thăng bằng nghiêng mạnh và ngã xuống mất thời gian đứng dậy.',
      'Thi đua 100m tính thời gian kỷ lục hoặc đấu 1v1 với máy.'
    ],
    tips: ['Giữ nhịp đều tay thay vì bấm loạn sẽ giúp chạy nhanh và ổn định hơn nhiều.'],
    score: 'Lưu kỷ lục thời gian cán đích nhanh nhất và số trận thắng 1v1.',
    play: [['dua-ca-kheo', 'Chơi ngay']]
  },
  {
    id: 'trong-hoi-lang', name: 'Trống Hội Làng', cover: 'tronghoi', people: '1 người',
    goal: 'Đập đúng nhịp các nốt trống chạy qua vạch đích để giữ chuỗi combo và đạt hạng S.',
    steps: [
      'Có 3 loại nốt: Đỏ (Mặt trống - phím F/←), Xanh (Viền trống - phím J/→), Vàng (Dùi đôi - phím Space/↓) hoặc chạm 3 nút trống.',
      'Bấm đúng lúc nốt trùng vạch đích để nhận Chuẩn (Perfect) hoặc Tốt (Good).',
      'Hoàn thành trọn bài nhịp với độ chính xác cao nhất.'
    ],
    tips: ['Bật âm thanh để bắt nhịp tiếng trống trầm/bổng tự nhiên và dễ đạt Perfect hơn.'],
    score: 'Lưu kỷ lục điểm và hạng (S, A, B, C, D) riêng cho 3 bài Hội Làng, Múa Lân, Trống Trận.',
    play: [['trong-hoi-lang', 'Chơi ngay']]
  },
  {
    id: 'quan-pho-gia-truyen', name: 'Quán Phở Gia Truyền', cover: 'phoshop', people: '1 người',
    goal: 'Lắp tô phở đúng hệt yêu cầu của thực khách (thịt, nước dùng, hành ngò, món kèm) trước khi hết kiên nhẫn.',
    steps: [
      'Xem đơn hàng của khách ở góc trên.',
      'Chọn lần lượt Loại thịt, Nước dùng, Hành ngò và Món kèm rồi bấm Bưng phở.',
      'Giao đúng 100% để nhận điểm thưởng và chuỗi combo.'
    ],
    tips: ['Chú ý kỹ yêu cầu "Không hành" và phân biệt nước dùng Bò / Gà để không bị giao nhầm.'],
    score: 'Lưu kỷ lục doanh thu cho chế độ Ca sáng 90 giây và Vô tận (3 tim).',
    play: [['quan-pho-gia-truyen', 'Chơi ngay']]
  },
  {
    id: 'xuong-gom-bat-trang', name: 'Xưởng Gốm Bát Tràng', cover: 'pottery', people: '1 người',
    goal: 'Nặn dáng bình gốm 5 tầng khớp với mẫu khách đặt, chọn đúng màu men và hoa văn rồi đem nung.',
    steps: [
      'Kéo thanh trượt hoặc bấm +/− ở 5 tầng (Cổ, Vai, Bụng trên, Bụng dưới, Đáy) sao cho viền bình khớp đường nét đứt mẫu.',
      'Chọn đúng Màu men và Hoa văn theo yêu cầu đơn hàng.',
      'Bấm Nung & Giao khi độ khớp đạt từ 85% trở lên (hoặc chơi chế độ Tự do sáng tạo tùy thích).'
    ],
    tips: ['Nhìn tỷ lệ % khớp hiển thị trực tiếp để tinh chỉnh từng tầng đạt 95–100% nhận điểm tối đa.'],
    score: 'Lưu kỷ lục điểm trung bình qua 5 bình ở chế độ Đơn hàng.',
    play: [['xuong-gom-bat-trang', 'Chơi ngay']]
  },
  {
    id: 'ghep-khoi-luc-giac', name: 'Ghép Khối Lục Giác', cover: 'hexapuzzle', people: '1 người',
    goal: 'Đặt các mảnh ghép tổ ong vào bàn lục giác 61 ô để lấp kín các hàng theo cả 3 trục và ghi điểm tối đa.',
    steps: [
      'Mỗi lượt có 3 mảnh khối lục giác ở khay dưới.',
      'Bấm chọn 1 mảnh rồi bấm vào ô trống trên bàn để đặt (có xem trước vị trí hợp lệ).',
      'Khi lấp kín bất kỳ hàng nào theo trục ngang hoặc 2 trục chéo 60°, hàng đó sẽ bị xóa và cộng điểm combo.'
    ],
    tips: ['Giữ vùng trung tâm thông thoáng để dễ đặt các mảnh dài 4 ô và kích hoạt xóa đa trục.'],
    score: 'Lưu kỷ lục điểm cao nhất cho chế độ Cổ điển và Khó.',
    play: [['ghep-khoi-luc-giac', 'Chơi ngay']]
  },
  {
    id: 'me-cung-bang-truot', name: 'Mê Cung Băng Trượt', cover: 'iceslide', people: '1 người',
    goal: 'Trượt nhân vật trên sàn băng sao cho dừng lại đúng ô Cửa thoát trong ít bước nhất.',
    steps: [
      'Dùng phím mũi tên / WASD hoặc nút D-pad để chọn hướng trượt.',
      'Trên băng, nhân vật sẽ trượt thẳng một mạch cho tới khi đụng tường hoặc tảng đá mới dừng.',
      'Chinh phục 15 màn từ Dễ (8×8) đến Khó (9×9), có nút Hoàn tác và Làm lại.'
    ],
    tips: ['Quan sát tảng đá nằm cạnh ô Cửa thoát — đó thường là điểm chặn cuối cùng bạn cần trượt tới.'],
    score: 'Lưu tiến độ số màn đã qua và kỷ lục số bước ít nhất từng màn.',
    play: [['me-cung-bang-truot', 'Chơi ngay']]
  },
  {
    id: 'vong-khep-kin', name: 'Vòng Khép Kín', cover: 'slitherlink', people: '1 người',
    goal: 'Vẽ đúng một vòng nét liền khép kín duy nhất sao cho số cạnh xung quanh mỗi ô số đúng bằng con số bên trong.',
    steps: [
      'Bấm vào cạnh giữa 2 chấm để vẽ hoặc xóa nét liền.',
      'Bấm chuột phải (hoặc dùng nút ✕) để đánh dấu loại trừ cạnh chắc chắn không đi qua.',
      'Thắng khi mọi ô số đều đúng số cạnh và toàn bộ nét vẽ tạo thành 1 vòng khép kín không rẽ nhánh.'
    ],
    tips: ['Đánh dấu loại trừ (✕) cả 4 cạnh quanh ô số 0 trước, rồi xử lý các ô số 3 ở góc bàn.'],
    score: 'Lưu tiến độ hoàn thành 12 màn từ 4×4 đến 6×6.',
    play: [['vong-khep-kin', 'Chơi ngay']]
  },
  {
    id: 'co-xoay-ban', name: 'Cờ Xoay Bàn', cover: 'pentago', people: '1–2 người',
    goal: 'Xếp được 5 viên bi cùng màu thẳng hàng ngang, dọc hoặc chéo trên bàn 6×6.',
    steps: [
      'Mỗi lượt gồm 2 bước: đặt 1 viên bi của mình vào ô trống, sau đó chọn 1 trong 4 góc 3×3 để xoay 90° sang trái hoặc phải.',
      'Viên bi có thể tạo thành hàng 5 ngay khi đặt hoặc sau khi xoay góc bàn.',
      'Hỗ trợ Đấu máy (Dễ/Khó) và 2 người cùng máy.'
    ],
    tips: ['Đặt bi vào ô trung tâm của góc 3×3 vì ô đó không bị đổi vị trí khi góc xoay.'],
    score: 'Lưu số trận thắng khi đấu máy ở mức Dễ và Khó.',
    play: [['co-xoay-ban', 'Chơi ngay']]
  },
  {
    id: 'co-day-bi', name: 'Cờ Đẩy Bi Lục Giác', cover: 'abalone', people: '1–2 người',
    goal: 'Đẩy bi đối thủ rơi khỏi mép bàn lục giác trước: 4 viên ở bàn mini, 6 viên ở bàn chuẩn.',
    steps: [
      'Chọn bàn trước ván: mini 37 ô, mỗi bên 9 bi; chuẩn 61 ô, mỗi bên 14 bi. Trắng đi trước.',
      'Bấm chọn từ 1 đến 3 viên bi thẳng hàng của mình rồi bấm ô đích để đẩy.',
      'Đẩy thẳng hàng có ưu thế quân số: 2 bi đẩy được 1 bi đối thủ, 3 bi đẩy được 1 hoặc 2 bi đối thủ.',
      'Cũng có thể đẩy ngang nhóm bi sang các ô trống song song.'
    ],
    tips: ['Giữ nhóm bi tập trung ở khu vực trung tâm để tránh bị đối thủ ép sát mép bàn.'],
    score: 'Lưu số trận thắng khi đấu máy ở mức Dễ và Khó.',
    play: [['co-day-bi', 'Chơi ngay']]
  },
  {
    id: 'da-phat-den', name: 'Đá Phạt Đền 11m', cover: 'penalty', people: '1–2 người',
    goal: 'Ghi nhiều bàn thắng hơn đối thủ sau 5 lượt sút luân lưu (và loạt Sudden Death nếu hòa).',
    steps: [
      'Khi sút phạt: chọn 1 trong 6 vùng khung thành rồi canh thanh lực dao động để dứt điểm chuẩn xác.',
      'Khi làm thủ môn: đoán và chọn hướng đổ người để cản phá cú sút của đối thủ.',
      'Hỗ trợ Đấu máy (Dễ/Khó) và 2 người cùng máy.'
    ],
    tips: ['Sút vào 2 góc cao khó bị bắt hơn nhưng cần canh thanh lực chuẩn để không bay vọt xà.'],
    score: 'Lưu số trận thắng loạt luân lưu theo độ khó.',
    play: [['da-phat-den', 'Chơi ngay']]
  },
  {
    id: 'du-day-moc', name: 'Đu Dây Móc', cover: 'swinghook', people: '1 người',
    goal: 'Bắn dây móc đu lắc qua các điểm treo trên không để ăn sao và bay tới vạch đích mà không rơi xuống vực.',
    steps: [
      'Nhấn giữ chuột, phím Space hoặc chạm màn hình để bắn dây móc vào điểm treo gần nhất phía trước.',
      'Đợi nhân vật đu văng về phía trước rồi thả tay để bay vọt lên cao.',
      'Chinh phục 10 màn thiết kế sẵn hoặc chế độ Vô tận.'
    ],
    tips: ['Thả tay khi dây đang nghiêng góc khoảng 45° về phía trước sẽ tạo đà bay xa nhất.'],
    score: 'Lưu kỷ lục số màn vượt qua và quãng đường xa nhất.',
    play: [['du-day-moc', 'Chơi ngay']]
  },
  {
    id: 'roi-xuyen-khe', name: 'Rơi Xuyên Khe', cover: 'falldown', people: '1 người',
    goal: 'Lăn quả bóng rơi liên tục qua các khe hở giữa những thanh sàn trồi lên từ đáy mà không bị ép chạm trần.',
    steps: [
      'Dùng phím ←/→, A/D hoặc chạm nửa trái/phải màn hình (kèm 2 nút mobile) để lăn bóng.',
      'Chui qua từng khe hở để ăn điểm và thu thập sao thưởng.',
      'Tốc độ trồi lên sẽ nhanh dần — nếu bị sàn đẩy chạm trần là kết thúc.'
    ],
    tips: ['Nhìn trước vị trí khe hở của thanh sàn phía dưới để lăn đón đầu sớm.'],
    score: 'Lưu kỷ lục điểm cao nhất cho chế độ Cổ điển và Tốc độ.',
    play: [['roi-xuyen-khe', 'Chơi ngay']]
  },
  {
    id: 'danh-cu', name: 'Đánh Cù', cover: 'danhcu', people: '1 người',
    goal: 'Phóng con quay gỗ vào sân đất, giữ thăng bằng và húc con quay đối thủ văng khỏi vòng tròn.',
    steps: [
      'Bước 1: Bấm canh thanh lực quấn dây để phóng cù với tốc độ quay (RPM) cao nhất.',
      'Bước 2: Dùng phím mũi tên / WASD hoặc D-pad điều khiển con quay né mép vòng và húc văng đối thủ.',
      'Thắng khi đối thủ văng khỏi vòng tròn hoặc dừng quay trước.'
    ],
    tips: ['Canh lực phóng vào đúng vùng xanh lá để có ưu thế RPM áp đảo ngay từ đầu.'],
    score: 'Lưu số trận thắng 1v1 và chuỗi hạ gục cao nhất ở chế độ Sinh tồn.',
    play: [['danh-cu', 'Chơi ngay']]
  },
  {
    id: 'ganh-nuoc-cau-khi', name: 'Gánh Nước Qua Cầu Khỉ', cover: 'ganhnuoc', people: '1 người',
    goal: 'Giữ thăng bằng đòn gánh 2 thùng nước bước qua cây cầu tre lắc lư để đổ đầy chum nước.',
    steps: [
      'Bấm phím Trái/Phải (A/D) hoặc 2 nút Trái/Phải để giữ kim thăng bằng nằm trong vùng xanh.',
      'Bấm W / Space nếu muốn tăng tốc bước qua cầu nhanh hơn.',
      'Nếu nghiêng quá giới hạn sẽ đổ nước xuống rạch.'
    ],
    tips: ['Chú ý chiều gió thổi trên cầu để bấm bù lực ngược chiều gió kịp thời.'],
    score: 'Lưu kỷ lục số gánh nước và điểm cao nhất cho chế độ Cổ điển (5 gánh) & Vô tận.',
    play: [['ganh-nuoc-cau-khi', 'Chơi ngay']]
  },
  {
    id: 'quan-banh-mi', name: 'Quán Bánh Mì Sài Gòn', cover: 'banhmishop', people: '1 người',
    goal: 'Làm ổ bánh mì đúng hệt yêu cầu của khách (sốt, nhân chính, rau dưa, ớt) trước khi hết kiên nhẫn.',
    steps: [
      'Xem đơn hàng của khách ở góc trên.',
      'Chọn lần lượt Sốt, Nhân chính, Rau dưa và Ớt để xếp vào ổ bánh mì rồi bấm Giao bánh.',
      'Giao đúng 100% nhận điểm thưởng và tăng chuỗi combo.'
    ],
    tips: ['Nhớ kiểm tra kỹ mục "Không ngò" và "Không cay" để không làm sai ý khách.'],
    score: 'Lưu kỷ lục doanh thu cho chế độ Ca sáng 90 giây và Vô tận (3 tim).',
    play: [['quan-banh-mi', 'Chơi ngay']]
  },
  {
    id: 'phong-pha-mau', name: 'Phòng Pha Màu', cover: 'colorlab', people: '1 người',
    goal: 'Nhỏ từng giọt màu cơ bản để pha ra sắc màu khớp từ 90% trở lên so với cốc mẫu.',
    steps: [
      'Quan sát màu mẫu ở cốc bên trái và bấm nhỏ từng giọt Đỏ, Vàng, Xanh dương, Trắng hoặc Đen vào cốc pha.',
      'Hệ thống trộn màu trực quan theo hệ họa sĩ (Vàng + Xanh dương ra Xanh lá).',
      'Khi độ khớp đạt ≥ 90%, bấm Nộp màu để ghi điểm (hoặc bấm Đổ đi để pha lại từ đầu).'
    ],
    tips: ['Pha đúng tông màu chính trước bằng Đỏ/Vàng/Xanh, sau đó mới thêm Trắng hoặc Đen để chỉnh độ sáng tối.'],
    score: 'Lưu kỷ lục điểm cho chế độ 10 câu (Cổ điển) và Vô tận.',
    play: [['phong-pha-mau', 'Chơi ngay']]
  },
  {
    id: 'nhay-bao-bo', name: 'Nhảy Bao Bố', cover: 'saccorace', people: '1–2 người',
    goal: 'Nhảy trong bao bố về đích 30 mét trước đối thủ.',
    steps: ['Vạch đen chạy qua lại trên thanh nhịp.', 'Bấm Nhảy (Space) khi vạch nằm trong vùng xanh để tiến lên, đúng giữa thì nhảy xa nhất.', 'Bấm lệch sẽ ngã và mất hơn một giây. Chế độ 2 người: người 2 dùng Enter hoặc nút riêng.'],
    tips: ['Đừng bấm dồn: chờ vạch vào giữa vùng xanh đi xa hơn nhiều.'],
    score: 'Lưu thời gian về đích nhanh nhất khi thắng máy.',
    play: [['nhay-bao-bo', 'Chơi ngay']]
  },
  {
    id: 'leo-cot-mo', name: 'Leo Cột Mỡ', cover: 'greasepole', people: '1 người',
    goal: 'Leo lên đỉnh cột cao 10 mét để giật giải trước khi hết giờ.',
    steps: ['Giữ nút (hoặc Space) để leo, thanh sức bên trái giảm dần.', 'Buông tay để nghỉ lấy sức nhưng người sẽ tuột xuống.', 'Đoạn vàng phết mỡ tuột nhanh gấp ba. Cạn sức thì tuột nhanh và phải hồi mới leo tiếp được.'],
    tips: ['Nghỉ ở ngay dưới đoạn vàng, đầy sức rồi leo một mạch qua.'],
    score: 'Lưu thời gian lên đỉnh nhanh nhất theo từng mức.',
    play: [['leo-cot-mo', 'Chơi ngay']]
  },
  {
    id: 'bit-mat-bat-de', name: 'Bịt Mắt Bắt Dê', cover: 'goatcatch', people: '1 người',
    goal: 'Bắt được dê trong sân tối trước khi hết số bước.',
    steps: ['Bạn đi từng ô bằng nút mũi tên hoặc phím mũi tên.', 'Tiếng dê cho biết gần hay xa và ở hướng nào.', 'Dê hay chạy ra xa: hãy dồn nó vào góc sân.'],
    tips: ['Ép dê sát mép sân thì nó hết đường chạy.'],
    score: 'Lưu số bước còn dư nhiều nhất theo từng mức.',
    play: [['bit-mat-bat-de', 'Chơi ngay']]
  },
  {
    id: 'dau-xe-tang', name: 'Đấu Tăng Góc Bắn', cover: 'tankduel', people: '1–2 người',
    goal: 'Bắn hạ xe tăng đối phương bằng cách chọn góc và lực.',
    steps: ['Mỗi lượt chỉnh góc và lực rồi bấm Bắn.', 'Gió đổi sau mỗi phát và làm lệch đường đạn.', 'Đạn nổ gần thì mất máu, đất bị khoét làm đổi địa hình. Hết máu là thua.'],
    tips: ['Nhớ góc và lực phát trước rồi chỉnh từng chút.'],
    score: 'Không lưu điểm.',
    play: [['dau-xe-tang', 'Chơi ngay']]
  },
  {
    id: 'khuc-con-cau-ban', name: 'Khúc Côn Cầu Bàn', cover: 'airhockey', people: '1–2 người',
    goal: 'Đánh đĩa vào khung thành đối phương, ai ghi 7 bàn trước thì thắng.',
    steps: ['Kéo tay cầm trong nửa sân của mình bằng ngón tay hoặc chuột.', 'Chế độ 2 người: mỗi người giữ một đầu màn hình.', 'Đĩa nảy vào thành bàn, vung tay càng nhanh đĩa bay càng mạnh.'],
    tips: ['Lùi về trước khung khi đĩa đang lao tới.'],
    score: 'Không lưu điểm.',
    play: [['khuc-con-cau-ban', 'Chơi ngay']]
  },
  {
    id: 'co-chiem-goc', name: 'Cờ Chiếm Góc', cover: 'corner', people: '1–2 người',
    goal: 'Phủ được nhiều ô hơn đối thủ bằng 21 khối hình của mình.',
    steps: ['Khối đầu tiên phải phủ ô có chấm màu của bạn.', 'Các khối sau phải chạm góc một khối cùng màu, không được chung cạnh.', 'Chọn khối, xoay hoặc lật, chạm vào bàn rồi bấm Đặt khối. Hết chỗ đặt thì đối thủ đi tiếp, cả hai hết chỗ thì đếm ô.'],
    tips: ['Đặt khối to trước và vươn góc sang phía đối thủ.'],
    score: 'Không lưu điểm.',
    play: [['co-chiem-goc', 'Chơi ngay']]
  },
  {
    id: 'co-vay-vua', name: 'Cờ Vây Vua', cover: 'viking', people: '1–2 người',
    goal: 'Phe hộ vệ đưa vua ra một trong bốn góc; phe vây bắt được vua.',
    steps: ['Phe vây (16 quân đen) đi trước. Mọi quân đi thẳng như quân xe, không nhảy qua quân khác.', 'Kẹp một quân địch giữa hai quân của mình thì ăn; ô góc và ngai trống cũng tính là một đầu kẹp.', 'Chỉ vua được dừng ở ngai giữa bàn và bốn góc. Vua bị bắt khi cả bốn phía bị vây, đứng ở mép thì không bắt được.'],
    tips: ['Phe vây nên chặn bốn góc trước khi tính chuyện bắt vua.'],
    score: 'Không lưu điểm.',
    play: [['co-vay-vua', 'Chơi ngay']]
  },
  {
    id: 'thap-den', name: 'Thắp Đèn', cover: 'akari', people: '1 người',
    goal: 'Đặt đèn sao cho mọi ô trắng đều sáng mà không đèn nào chiếu vào đèn khác.',
    steps: ['Đèn chiếu thẳng theo hàng và cột cho tới khi gặp ô tường.', 'Ô tường có số cho biết đúng bấy nhiêu đèn nằm sát bốn cạnh của nó.', 'Chạm một ô để đặt đèn, chạm lần nữa đánh dấu ×, chạm tiếp thì xóa.'],
    tips: ['Bắt đầu từ ô số 4 và số 0.'],
    score: 'Lưu thời gian giải nhanh nhất theo từng mức.',
    play: [['thap-den', 'Chơi ngay']]
  },
  {
    id: 'toa-nha-choc-troi', name: 'Tòa Nhà Chọc Trời', cover: 'skyscraper', people: '1 người',
    goal: 'Điền độ cao các tòa nhà đúng với số tòa nhìn thấy từ mép bàn.',
    steps: ['Mỗi hàng và cột có đủ các độ cao, không lặp.', 'Số ngoài mép là số tòa nhìn thấy khi đứng ở đó nhìn vào: tòa cao che tòa thấp phía sau.', 'Chạm ô rồi chọn số; ô xám là cho sẵn.'],
    tips: ['Mép ghi 1 thì tòa sát đó là cao nhất.'],
    score: 'Lưu thời gian giải nhanh nhất theo từng mức.',
    play: [['toa-nha-choc-troi', 'Chơi ngay']]
  },
  {
    id: 'xep-mau-luc-giac', name: 'Xếp Màu Lục Giác', cover: 'hexsort', people: '1 người',
    goal: 'Đạt mục tiêu điểm trước khi bàn 19 ô bị lấp đầy.',
    steps: ['Chọn một trong ba chồng rồi đặt vào ô trống.', 'Lớp trên cùng giống màu ở hai ô kề nhau sẽ dồn về một ô.', 'Đủ 10 miếng cùng màu trên đỉnh thì nổ, mỗi miếng một điểm. Dùng hết ba chồng thì được ba chồng mới.'],
    tips: ['Chừa ô giữa trống để gom nhiều hướng.'],
    score: 'Lưu điểm cao nhất theo từng mức.',
    play: [['xep-mau-luc-giac', 'Chơi ngay']]
  },
  {
    id: 'xep-chu', name: 'Xếp Chữ Tiếng Việt', cover: 'wordtiles', people: '1–2 người',
    goal: 'Ghép chữ cái thành tiếng trên bàn để được nhiều điểm nhất sau 10 lượt.',
    steps: ['Tiếng đầu tiên đi qua ô giữa; các tiếng sau phải nối với chữ đã có, đọc từ trái sang phải hoặc từ trên xuống.', 'Ô chữ không có dấu thanh, nhưng ă, â, đ, ê, ô, ơ, ư là chữ riêng. Tiếng nào thêm thanh mà có nghĩa đều được tính.', 'Mọi dãy chữ liền nhau đều phải là tiếng. Dùng hết 7 chữ một lượt được thưởng 20 điểm.'],
    tips: ['Nối chéo để một chữ tính điểm cho hai tiếng.'],
    score: 'Lưu điểm cao nhất khi chơi một mình.',
    play: [['xep-chu', 'Chơi ngay']]
  }
]
