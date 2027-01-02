import React, { useEffect, useState } from 'react'
import { Cover } from './Guide'
import { levelOf, XP } from './levels.mjs'
import { RANK_TIERS, rankOf } from '../progress.mjs'

const games = {
  chicken: { name: 'Bắn gà vũ trụ', cover: 'chicken', path: 'ban-ga' },
  tug: { name: 'Kéo co', cover: 'tug', path: 'keo-co' },
  rebus: { name: 'Đuổi hình bắt chữ', cover: 'rebus', path: 'duoi-hinh-bat-chu' },
  snake: { name: 'Rắn săn mồi', cover: 'snake', path: 'ran-san-moi' },
  sudoku: { name: 'Sudoku', cover: 'sudoku', path: 'sudoku' },
  guess: { name: 'Đoán từ', cover: 'guess', path: 'doan-tu' },
  chess: { name: 'Cờ vua', cover: 'chess', path: 'co-vua' },
  xiangqi: { name: 'Cờ tướng', cover: 'xiangqi', path: 'co-tuong' },
  caro: { name: 'Cờ caro', cover: 'caro', path: 'co-caro' },
  reversi: { name: 'Cờ lật', cover: 'reversi', path: 'co-lat' },
  mandarin: { name: 'Ô ăn quan', cover: 'mandarin', path: 'o-an-quan' },
  marbles: { name: 'Bắn bi', cover: 'marbles', path: 'ban-bi' },
  bida: { name: 'Bida 8 bóng', cover: 'bida', path: 'bida-8-bong' },
  bowling: { name: 'Bowling', cover: 'bowling', path: 'bowling' },
  archery: { name: 'Bắn cung', cover: 'archery', path: 'ban-cung' },
  ludo: { name: 'Cờ cá ngựa', cover: 'ludo', path: 'ca-ngua' },
  typhu: { name: 'Cờ tỷ phú', cover: 'typhu', path: 'co-ty-phu' },
  ship: { name: 'Bắn tàu', cover: 'ship', path: 'ban-tau' },
  'chain-vi': { name: 'Nối từ tiếng Việt', cover: 'words', path: 'noi-tu-viet' },
  'chain-en': { name: 'Nối từ tiếng Anh', cover: 'words', path: 'noi-tu' },
  memory: { name: 'Lật ảnh', cover: 'memory', path: 'lat-anh' },
  mines: { name: 'Dò mìn', cover: 'mines', path: 'do-min' },
  stars: { name: '2048', cover: 'stars', path: '2048' },
  sokoban: { name: 'Đẩy thùng vào kho', cover: 'sokoban', path: 'day-thung-vao-kho' },
  link: { name: 'Nối hình', cover: 'link', path: 'noi-hinh' },
  claw: { name:'Gắp thú bông 3D', cover:'claw', path:'gap-thu-bong-3d' },
  auction: { name:'Đấu giá kho hàng bí ẩn', cover:'auction', path:'dau-gia-kho-hang-bi-an' },
  park: { name:'Quản lý công viên giải trí', cover:'park', path:'quan-ly-cong-vien-giai-tri' },
  escape: { name:'Giải mã căn phòng', cover:'escape', path:'giai-ma-can-phong' },
  climb: { name:'Leo núi nối dây 3D', cover:'climb', path:'leo-nui-noi-day' },
  pirates: { name:'Hải tặc săn kho báu 3D', cover:'pirates', path:'hai-tac-san-kho-bau' },
  pets: { name:'Thu phục thú cưng', cover:'pets', path:'thu-phuc-thu-cung' },
  badminton: { name:'Cầu lông siêu cấp', cover:'badminton', path:'cau-long-sieu-cap' },
  siege: {name:'Máy bắn đá công thành',cover:'siege',path:'may-ban-da'},
  rail: {name:'Điều phối đường sắt 3D',cover:'rail',path:'dieu-phoi-duong-sat'},
  robot: {name:'Đấu trường robot 3D',cover:'robot',path:'dau-truong-robot-3d'},
  blind: {name:'Bịt mắt chỉ đường 3D',cover:'blind',path:'bit-mat-chi-duong-3d'},
  dodge: {name:'Đại chiến bóng né 3D',cover:'dodge',path:'dai-chien-bong-ne-3d'},
  volley: {name:'Bóng chuyền bãi biển 3D',cover:'volley',path:'bong-chuyen-bai-bien-3d'},
  submarine: {name:'Tàu ngầm gặp nạn 3D',cover:'submarine',path:'tau-ngam-gap-nan-3d'},
  rescue: {name:'Biệt đội cứu hỏa 3D',cover:'rescue',path:'biet-doi-cuu-hoa-3d'},
  moving: {name:'Chuyển nhà siêu quậy 3D',cover:'moving',path:'chuyen-nha'},
  bridge: {name:'Kỹ sư xây cầu 3D',cover:'bridge',path:'xay-cau'},
  timber: { name:'Rút gỗ 3D', cover:'timber', path:'rut-go' },
  festival: { name:'Đại hội mini game', cover:'festival', path:'dai-hoi-mini-game' },
  loto: { name:'Lô tô', cover:'loto', path:'lo-to' },
  tienlen: { name:'Tiến lên & Sâm lốc', cover:'tienlen', path:'tien-len' },
  mind: {name:'Thần giao cách cảm',cover:'mind',path:'than-giao-cach-cam'},
  relay: { name:'Tam sao thất bản', cover:'relay', path:'tam-sao-that-ban' },
  detective: { name:'Thám tử phá án 3D', cover:'detective', path:'tham-tu-pha-an-3d' },
  defuse: { name:'Biệt đội gỡ bom', cover:'defuse', path:'biet-doi-go-bom' },
  lion: { name:'Múa lân ngày Tết', cover:'lion', path:'mua-lan-ngay-tet' },
  haunt: { name:'Trường học ma ám 3D', cover:'haunt', path:'truong-hoc-ma-am-3d' },
  spot: { name:'Tìm điểm khác biệt', cover:'spot', path:'tim-diem-khac-biet' },
  beat: { name:'Đại chiến âm nhạc', cover:'beat', path:'dai-chien-am-nhac' },
  props: { name:'Trốn tìm hóa vật 3D', cover:'props', path:'tron-tim-hoa-vat-3d' },
  chase: { name:'Cảnh sát bắt cướp', cover:'chase', path:'canh-sat-bat-cuop' },
  stick: { name:'Đấu trường người que', cover:'stick', path:'dau-truong-nguoi-que' },
  moto: { name:'Đua xe địa hình', cover:'moto', path:'dua-xe-dia-hinh' },
  dash: { name:'Vượt chướng ngại vật 3D', cover:'dash', path:'vuot-chuong-ngai-vat-3d' },
  ink: { name:'Đại chiến sơn màu 3D', cover:'ink', path:'dai-chien-son-mau-3d' },
  penguin: { name:'Chim cánh cụt đẩy nhau', cover:'penguin', path:'chim-canh-cut-day-nhau' },
  color: { name:'Tô màu theo số', cover:'color', path:'to-mau-theo-so' },
  wolves: { name: 'Ma sói', cover: 'wolves', path: 'ma-soi' },
  fishing: { name: 'Câu cá thư giãn', cover: 'fishing', path: 'cau-ca-thu-gian' },
  tower: { name: 'Thủ thành', cover: 'tower', path: 'thu-thanh' },
  hotel: { name: 'Quản lý khách sạn', cover: 'hotel', path: 'quan-ly-khach-san' },
  kitchen: { name: 'Nhà hàng tốc độ', cover: 'kitchen', path: 'nha-hang-toc-do' },
  race: { name: 'Đua xe mini 3D', cover: 'race', path: 'dua-xe-mini-3d' },
  zombie: { name: 'Sinh tồn Zombie', cover: 'zombie', path: 'sinh-ton-zombie' },
  football: { name: 'Bóng đá đầu to', cover: 'football', path: 'bong-da-dau-to' },
  orchard: { name: 'Thả trái cây', cover: 'orchard', path: 'tha-trai-cay' },
  ocean: { name: 'Cá lớn nuốt cá bé', cover: 'ocean', path: 'ca-lon-nuot-ca-be' },
  blocks: { name: 'Xếp gạch', cover: 'blocks', path: 'xep-gach' },
  danhchuyen: { name: 'Đánh chuyền', cover: 'danhchuyen', path: 'danh-chuyen' },
  dacau: { name: 'Đá cầu', cover: 'dacau', path: 'da-cau' },
  nemlon: { name: 'Ném lon tuổi thơ', cover: 'nemlon', path: 'nem-lon' },
  covay: { name: 'Cờ vây mini', cover: 'covay', path: 'co-vay' },
  xidach: { name: 'Xì dách', cover: 'xidach', path: 'xi-dach' },
  dicewars: { name: 'Chiếm lãnh thổ', cover: 'dicewars', path: 'chiem-lanh-tho' },
  deckrogue: { name: 'Hành trình thẻ bài', cover: 'deckrogue', path: 'hanh-trinh-the-bai' },
  watersort: { name: 'Rót nước phân màu', cover: 'watersort', path: 'rot-nuoc-phan-mau' },
  rushhour: { name: 'Giải cứu kẹt xe', cover: 'rushhour', path: 'giai-cuu-ket-xe' },
  mahjong: { name: 'Mạt chược xếp tầng', cover: 'mahjong', path: 'mat-chuoc-xep-tang' },
  flowfree: { name: 'Nối dòng màu', cover: 'flowfree', path: 'noi-dong-mau' },
  basketball: { name: 'Bóng rổ ném rổ', cover: 'basketball', path: 'bong-ro' },
  breakout: { name: 'Phá gạch', cover: 'breakout', path: 'pha-gach' },
  pinball: { name: 'Bắn bi sắt', cover: 'pinball', path: 'ban-bi-sat' },
  quiz: { name:'Rung chuông vàng', cover:'quiz', path:'rung-chuong-vang' },
  meowboom: { name:'Mèo nổ', cover:'meowboom', path:'meo-no' },
  codenames: { name:'Mật danh', cover:'codenames', path:'mat-danh' },
  baucua: { name: 'Bầu cua tôm cá 3D', cover: 'baucua', path: 'bau-cua-tom-ca' },
  crossword: { name: 'Giải ô chữ', cover: 'crossword', path: 'giai-o-chu' }
}
const tabs = [['', 'Điểm'], ['mua-giai', 'Mùa giải'], ['cap-do', 'Cấp độ'], ['ky-luc', 'Kỷ lục']]

export default function Leaderboard({ page = '' }) {
  const Tab = { 'mua-giai': Season, 'cap-do': Levels, 'ky-luc': Records }[page] || Points
  return <main className="hall">
    <h1>Bảng xếp hạng</h1>
    <nav className="hall-tabs" aria-label="Loại bảng xếp hạng">{tabs.map(([path, label]) =>
      <a key={path} href={'/bang-xep-hang' + (path && '/' + path)} aria-current={(page || '') === path ? 'page' : undefined}>{label}</a>)}</nav>
    <Tab/>
  </main>
}

function useHall(path) {
  const [state, setState] = useState({})
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/hall/' + path, { signal: controller.signal })
      .then(res => res.ok ? res.json() : Promise.reject())
      .then(data => { if (!controller.signal.aborted) setState({ path, data }) })
      .catch(() => { if (!controller.signal.aborted) setState({ path, error: true }) })
    return () => controller.abort()
  }, [path, attempt])
  const { data, error } = state.path === path ? state : {}
  const notice = error
    ? <p role="alert">Không tải được bảng xếp hạng. <button onClick={() => { setState({}); setAttempt(n => n + 1) }}>Thử lại</button></p>
    : !data && <p role="status">Đang tải…</p>
  return [data, notice]
}

// Khách mang tên con vật thì dùng luôn con vật đó.
const animals = { Gấu: '🐻', Mèo: '🐱', Thỏ: '🐰', Cáo: '🦊' }
const tints = ['#ffda50', '#c9baff', '#98edc9', '#ffb3c4', '#a9dcf7', '#ffc79c']
function Avatar({ name }) {
  const code = [...name].reduce((sum, letter) => sum + letter.codePointAt(0), 0)
  return <i className="hall-avatar" aria-hidden="true" style={{ background: tints[code % tints.length] }}>
    {animals[name.split(' ')[0]] || [...name][0].toUpperCase()}</i>
}
const Name = ({ row }) => <b className="hall-name" title={row.name}>{row.name}{!!row.mine && <em>Bạn</em>}</b>

function Podium({ rows, value }) {
  return <ol className="podium">{rows.slice(0, 3).map((row, i) => <li key={i} className={'step' + (i + 1) + (row.mine ? ' mine' : '')}>
    <Avatar name={row.name}/>
    <Name row={row}/>
    <div><strong>{row.position}</strong>{value(row)}</div>
  </li>)}</ol>
}
function Rows({ rows, value }) {
  return <ol className="hall-rows">{rows.map((row, i) => <li key={i} className={row.mine ? 'mine' : ''}>
    <strong>{row.position}</strong><Avatar name={row.name}/><Name row={row}/>{value(row)}
  </li>)}</ol>
}
const Empty = ({ path, children }) => <div className="hall-empty"><p>{children}</p><a className="hall-button" href={'/' + path}>Vào chơi</a></div>

function Chips({ label, options, value, onChange }) {
  return <div className="hall-chips" role="group" aria-label={label}>{options.map(([key, text]) =>
    <button key={key} aria-pressed={key === value} onClick={() => onChange(key)}>{text}</button>)}</div>
}

function left(until) {
  const hours = Math.max(1, Math.ceil((until - Date.now()) / 3600000))
  return hours >= 24 ? `${Math.floor(hours / 24)} ngày ${hours % 24} giờ` : hours + ' giờ'
}

function Season() {
  const [data, notice] = useHall('season')
  if (notice) return notice
  const { season, rows } = data
  const badge = row => {
    const tier = rankOf(row.rp)
    return <data value={row.rp} title={`${row.wins} thắng, ${row.losses} thua`}>{tier.icon} {tier.name} · {row.rp} RP</data>
  }
  return <>
    <div className="hall-bar">
      <p><b>🏆 {season.label}</b> · Còn {left(season.end)}</p>
    </div>
    <ul className="hall-tiers" aria-label="Các bậc hạng">{RANK_TIERS.map(t =>
      <li key={t.id}><span>{t.icon}</span><b>{t.name}</b><small>{t.min}+ RP · +{t.stars}⭐</small></li>)}</ul>
    <section className="hall-board hall-season">
      <h2>Bảng đấu hạng {season.label}<small>Thắng +25 · Hòa +8 · Thua -10 RP</small></h2>
      {rows.length ? <><Podium rows={rows} value={badge}/><Rows rows={rows.slice(3)} value={badge}/></>
        : <Empty path="">Chưa có trận đấu hạng nào trong mùa này. Chơi phòng online để lên hạng!</Empty>}
    </section>
    <p className="hall-note">Đấu hạng tính theo mọi trận online ở các trò đối kháng (Cờ caro, Cờ lật, Cờ vua, Cờ tướng, Bắn tàu, Nối từ, UNO, Cá ngựa, Kéo co, Đuổi hình, Đặt bom, Bắn bi, Ô ăn quan, Bắn cung, Bowling, Cờ tỷ phú). Cờ tỷ phú chia điểm theo thứ hạng. Sang tháng mới, bậc hạng mùa trước sẽ tự động thưởng thêm ⭐ sao vào hồ sơ của bạn.</p>
  </>
}

function Points() {
  const [period, setPeriod] = useState('week')
  const [data, notice] = useHall('points/' + period)
  return <>
    <div className="hall-bar">
      <Chips label="Thời gian" value={period} onChange={setPeriod} options={[['week', 'Tuần này'], ['all', 'Tất cả']]}/>
      {period === 'week' && data && <p>⏳ Còn {left(data.resetAt)}</p>}
    </div>
    {notice || <div className="hall-boards">{Object.keys(games).map(key => {
      const { unit, rows } = data.boards.find(b => b.board === key), { name, cover, path } = games[key]
      const value = row => <data value={row.value} title={`${row.wins} thắng, ${row.losses} thua`}>{row.value}</data>
      return <section key={key} className="hall-board">
        <h2><Cover id={cover}/>{name}<small>{unit}</small></h2>
        {rows.length ? <><Podium rows={rows} value={value}/><Rows rows={rows.slice(3)} value={value}/></>
          : <Empty path={path}>{period === 'week' ? 'Tuần này chưa ai có điểm.' : 'Chưa ai có điểm.'}</Empty>}
      </section>
    })}</div>}
    <p className="hall-note">Lật ảnh cộng 1 điểm mỗi cặp khi hoàn thành. Sudoku cộng 1–4 điểm theo độ khó. Đoán từ cộng điểm Từ hôm nay và 1 điểm mỗi lần thắng Gameshow online. Đuổi hình bắt chữ cộng điểm ghi được trong phòng online. Dò mìn, 2048 và Nối hình cộng 3 điểm mỗi ván thắng. Bắn gà vũ trụ tính thắng khi phá đảo Chiến dịch hoặc qua 10 đợt Vô tận. Ván hai người trên cùng máy không tính vào đây. Cờ vua và Cờ tướng xếp theo Elo ở mục Tất cả và theo điểm phòng online trong tuần.</p>
  </>
}

const fold = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s]/g, '').replaceAll('đ', 'd')

function Levels() {
  const [game, setGame] = useState('chess')
  const [query, setQuery] = useState('')
  const [rows, notice] = useHall('levels/' + game)
  const found = Object.entries(games).filter(([, { name }]) => fold(name).includes(fold(query)))
  const value = row => {
    const { level, done, need } = levelOf(row.value)
    return <><data value={level} className="hall-level">Cấp {level}</data>
      <progress max={need} value={done} aria-label="Tiến độ lên cấp" title={`${done}/${need} kinh nghiệm`}/></>
  }
  return <>
    <div className="hall-levels">
      <aside>
        <input type="search" placeholder="Tìm trò chơi..." aria-label="Tìm trò chơi" value={query} onChange={e => setQuery(e.target.value)}/>
        <div className="hall-games">{found.map(([key, { name, cover }]) =>
          <button key={key} aria-pressed={key === game} onClick={() => setGame(key)}><Cover id={cover}/>{name}</button>)}</div>
        {!found.length && <p>Không tìm thấy trò này.</p>}
      </aside>
      <section className="hall-board">
        <h2><Cover id={games[game].cover}/>{games[game].name}</h2>
        {notice || (rows.length ? <><Podium rows={rows} value={value}/><Rows rows={rows.slice(3)} value={value}/></>
          : <Empty path={games[game].path}>Chưa ai có kinh nghiệm ở trò này.</Empty>)}
      </section>
    </div>
    <p className="hall-note">{game === 'memory' ? `Xong một bàn Lật ảnh được ${XP.pair} kinh nghiệm cho mỗi cặp hình.`
      : `Mỗi ván thắng được ${XP.win} kinh nghiệm, hòa ${XP.draw}, thua ${XP.loss}. Cấp độ không bị giảm.${['chess', 'xiangqi', 'mandarin', 'marbles', 'archery', 'bowling', 'rebus', 'tug', 'typhu'].includes(game) ? ` ${games[game].name} chỉ tính ván trong phòng online.` : ''}`}</p>
  </>
}

const clock = seconds => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
const records = [
  { key: 'streak', title: 'Chuỗi thắng dài nhất', unit: row => row.value + ' ván',
    options: Object.entries(games).filter(([key]) => !['guess','sudoku','memory','mines','stars','link','sokoban'].includes(key)).map(([key, { name }]) => [key, name.replace('Nối từ tiếng', 'Nối từ')]) },
  { key: 'memory', title: 'Lật ảnh ít lượt nhất', cover: 'memory', path: 'lat-anh', unit: row => `${row.value} lượt, ${clock(row.detail)}`,
    options: [4, 6, 8, 10, 12, 15, 18].map(n => [String(n), n + ' cặp']) },
  { key: 'words', title: 'Nối nhiều từ nhất một ván', cover: 'words', path: 'noi-tu-viet', unit: row => row.value + ' từ', options: [['vi', 'Tiếng Việt'], ['en', 'Tiếng Anh']] },
  { key: 'ship', title: 'Xạ thủ Bắn tàu', cover: 'ship', path: 'ban-tau', unit: (row, option) => option === 'combo' ? row.value + ' phát liền' : row.value + '% trúng',
    options: [['combo', 'Combo dài nhất'], ['accuracy', 'Chính xác nhất']] },
  { key: 'archery', title: 'Bắn cung điểm cao nhất', cover: 'archery', path: 'ban-cung', unit: row => `${row.value}/150, ${Math.abs(row.detail)} X`,
    options: [['r18', '18 m'], ['r50', '50 m'], ['r70', '70 m'], ['move', 'Bia chạy']] },
  { key: 'bowling', title: 'Bowling điểm cao nhất', cover: 'bowling', path: 'bowling', unit: row => `${row.value} điểm, ${-row.detail} strike`,
    options: [['10', '10 lượt'], ['5', '5 lượt'], ['3', '3 lượt']] },
  { key: 'ludo', title: 'Đá nhiều ngựa nhất một ván', cover: 'ludo', path: 'ca-ngua', unit: row => row.value + ' lần', options: [['kicks', '']] },
  { key: 'chicken', title: 'Điểm cao Bắn gà', cover: 'chicken', path: 'ban-ga', unit: row => `${row.value.toLocaleString('vi-VN')} điểm, ${-row.detail} đợt`,
    options: [['easy', 'Dễ'], ['medium', 'Vừa'], ['hard', 'Khó']] }
]

function Records() {
  const [data, notice] = useHall('records')
  return notice || <>
    <div className="hall-boards">{records.map(({ key, ...record }) => <Record key={key} {...record} data={data[key]}/>)}</div>
    <p className="hall-note">Mỗi người giữ một thành tích tốt nhất. Độ chính xác chỉ tính trận thắng có từ 10 phát bắn. Bắn cung tính 15 mũi ở chế độ Tính điểm, bằng điểm thì xét số mũi trúng vòng X. Bowling tính ván Một mình, bằng điểm thì xét số strike.</p>
  </>
}

function Record({ title, cover, path, unit, options, data }) {
  // Mở sẵn mục đầu tiên đã có người lập kỷ lục.
  const [option, setOption] = useState(() => (options.find(([key]) => data[key].length) || options[0])[0])
  const rows = data[option]
  return <section className="hall-board">
    <h2><Cover id={cover || games[option].cover}/>{title}</h2>
    {options.length > 1 && <Chips label={title} options={options} value={option} onChange={setOption}/>}
    {rows.length ? <Rows rows={rows} value={row => <data value={row.value}>{unit(row, option)}</data>}/>
      : <Empty path={option === 'en' ? 'noi-tu' : path || games[option].path}>Chưa có kỷ lục. Bạn mở màn nhé!</Empty>}
  </section>
}
