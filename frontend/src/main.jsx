import './lane'
import { remember } from './returnPlay'
import { currentRoute, listenRoutes } from './navigation.js'
import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { accountInfo } from './api'
import { guestName, read, save } from './storage'
import { LoadGuard, Update } from './Install'
import { setOffline } from './pwa'
import './pwa.css'
import Account from './Account'
import ThemeToggle from './ThemeToggle'
import BackToLibrary from './BackToLibrary'
import { ModeSlot } from './ModeButton'
const Memory = React.lazy(()=>import('./games/memory/Memory'))
const Caro = React.lazy(()=>import('./games/caro/Caro'))
import Home, { catalog, categories, padImage } from './Home'
import Sidebar, { DesktopSidebar } from './Sidebar'
// Bài hướng dẫn nặng nên chỉ tải khi vào game hoặc trang Hướng dẫn.
const Guide = React.lazy(()=>import('./hall/Guide'))
const HowToPlay = React.lazy(()=>import('./hall/HowToPlay'))
const Leaderboard = React.lazy(()=>import('./hall/Leaderboard'))
import './styles.css'
import './scenery.css'
import './hall/hall.css'
const Friends = React.lazy(()=>import('./site/Friends'))
const Events = React.lazy(()=>import('./site/Events'))
const Profile = React.lazy(()=>import('./site/Profile'))
const Party = React.lazy(()=>import('./site/Party'))
import Pulse from './site/Pulse'
import Moment from './site/Moment'
import { syncResults } from './results'

function ConnectionNotice() {
  const [offline, setOffline] = React.useState(() => navigator.onLine === false)
  React.useEffect(() => {
    const refresh = () => setOffline(navigator.onLine === false)
    const events = ['online', 'offline', 'pageshow']
    events.forEach(event => window.addEventListener(event, refresh))
    refresh()
    return () => events.forEach(event => window.removeEventListener(event, refresh))
  }, [])
  return offline ? <div role="status" style={{position:'fixed',top:'max(6px, env(safe-area-inset-top))',left:'50%',transform:'translateX(-50%)',zIndex:9999,pointerEvents:'none',background:'#542c12',color:'#fff7dc',padding:'6px 14px',borderRadius:18,fontSize:13,width:'max-content',maxWidth:'95vw'}}>Mất mạng · Đang chờ kết nối lại</div> : null
}
import { setPlayer } from './site'
import './site/site.css'
import './site/events.css'
import './sidebar.css'
import {useGameViewport} from './useGameViewport'
import {useFit} from './useFit'

const Arena = React.lazy(()=>import('./site/Arena'))
const Shop = React.lazy(()=>import('./site/Shop'))
const Daily = React.lazy(()=>import('./site/Daily'))
const Guess = React.lazy(()=>import('./games/guess/Guess'))
const Mandarin = React.lazy(()=>import('./games/mandarin/Mandarin'))
const Marbles = React.lazy(()=>import('./games/marbles/Marbles'))
const Chain = React.lazy(()=>import('./games/chain/Chain'))
const Ship = React.lazy(()=>import('./games/ship/Ship'))
const Ludo = React.lazy(()=>import('./games/ludo/Ludo'))
const Chess = React.lazy(()=>import('./games/chess/Chess'))
const Sudoku = React.lazy(()=>import('./games/sudoku/Sudoku'))
const Stars = React.lazy(()=>import('./games/stars/Stars'))
const Snake = React.lazy(()=>import('./games/snake/Snake'))
const games = new Map([
  ['/xep-chu',[React.lazy(()=>import('./games/wordtiles/WordTiles')),'Xếp Chữ Tiếng Việt']],
  ['/xep-mau-luc-giac',[React.lazy(()=>import('./games/hexsort/HexSort')),'Xếp Màu Lục Giác']],
  ['/toa-nha-choc-troi',[React.lazy(()=>import('./games/skyscraper/Skyscraper')),'Tòa Nhà Chọc Trời']],
  ['/thap-den',[React.lazy(()=>import('./games/akari/Akari')),'Thắp Đèn']],
  ['/co-vay-vua',[React.lazy(()=>import('./games/viking/Viking')),'Cờ Vây Vua']],
  ['/co-chiem-goc',[React.lazy(()=>import('./games/corner/Corner')),'Cờ Chiếm Góc']],
  ['/khuc-con-cau-ban',[React.lazy(()=>import('./games/airhockey/AirHockey')),'Khúc Côn Cầu Bàn']],
  ['/dau-xe-tang',[React.lazy(()=>import('./games/tankduel/TankDuel')),'Đấu Tăng Góc Bắn']],
  ['/bit-mat-bat-de',[React.lazy(()=>import('./games/goatcatch/GoatCatch')),'Bịt Mắt Bắt Dê']],
  ['/leo-cot-mo',[React.lazy(()=>import('./games/greasepole/GreasePole')),'Leo Cột Mỡ']],
  ['/nhay-bao-bo',[React.lazy(()=>import('./games/saccorace/SaccoRace')),'Nhảy Bao Bố']],
  ['/ghep-khoi-luc-giac',[React.lazy(()=>import('./games/hexapuzzle/HexaPuzzle')),'Ghép Khối Lục Giác']],
  ['/me-cung-bang-truot',[React.lazy(()=>import('./games/iceslide/IceSlide')),'Mê Cung Băng Trượt']],
  ['/vong-khep-kin',[React.lazy(()=>import('./games/slitherlink/Slitherlink')),'Vòng Khép Kín']],
  ['/co-xoay-ban',[React.lazy(()=>import('./games/pentago/Pentago')),'Cờ Xoay Bàn']],
  ['/co-day-bi',[React.lazy(()=>import('./games/abalone/Abalone')),'Cờ Đẩy Bi Lục Giác']],
  ['/da-phat-den',[React.lazy(()=>import('./games/penalty/Penalty')),'Đá Phạt Đền 11m']],
  ['/du-day-moc',[React.lazy(()=>import('./games/swinghook/SwingHook')),'Đu Dây Móc']],
  ['/roi-xuyen-khe',[React.lazy(()=>import('./games/falldown/FallDown')),'Rơi Xuyên Khe']],
  ['/danh-cu',[React.lazy(()=>import('./games/danhcu/DanhCu')),'Đánh Cù']],
  ['/ganh-nuoc-cau-khi',[React.lazy(()=>import('./games/ganhnuoc/GanhNuoc')),'Gánh Nước Qua Cầu Khỉ']],
  ['/quan-banh-mi',[React.lazy(()=>import('./games/banhmishop/BanhMiShop')),'Quán Bánh Mì Sài Gòn']],
  ['/phong-pha-mau',[React.lazy(()=>import('./games/colorlab/ColorLab')),'Phòng Pha Màu']],
  ['/giai-ma-mau-sac',[React.lazy(()=>import('./games/mastermind/Mastermind')),'Giải mã Màu sắc']],
  ['/cau-noi-dao',[React.lazy(()=>import('./games/hashi/Hashi')),'Cầu Nối Đảo']],
  ['/me-cung-den-pin',[React.lazy(()=>import('./games/fogmaze/FogMaze')),'Mê cung Đèn pin']],
  ['/co-xay-thap',[React.lazy(()=>import('./games/santorini/Santorini')),'Cờ Xây Tháp']],
  ['/co-chup-non',[React.lazy(()=>import('./games/gobblet/Gobblet')),'Cờ Chụp Nón']],
  ['/do-bong-vong-tron',[React.lazy(()=>import('./games/circpong/CircPong')),'Đỡ Bóng Vòng Tròn']],
  ['/vuot-duong-dong-duc',[React.lazy(()=>import('./games/crossy/Crossy')),'Vượt Đường Đông Đúc']],
  ['/ban-thien-thach',[React.lazy(()=>import('./games/asteroids/Asteroids')),'Bắn Thiên Thạch']],
  ['/dua-ca-kheo',[React.lazy(()=>import('./games/cakheo/CaKheo')),'Đua Cà Kheo']],
  ['/trong-hoi-lang',[React.lazy(()=>import('./games/tronghoi/TrongHoi')),'Trống Hội Làng']],
  ['/quan-pho-gia-truyen',[React.lazy(()=>import('./games/phoshop/PhoShop')),'Quán Phở Gia Truyền']],
  ['/xuong-gom-bat-trang',[React.lazy(()=>import('./games/pottery/Pottery')),'Xưởng Gốm Bát Tràng']],
  ['/lan-khoi-go',[React.lazy(()=>import('./games/bloxorz/Bloxorz')),'Lăn khối gỗ vào lỗ']],
  ['/toan-hoc-kenken',[React.lazy(()=>import('./games/kenken/KenKen')),'Toán học KenKen']],
  ['/do-mau-loang',[React.lazy(()=>import('./games/floodit/FloodIt')),'Đổ màu loang']],
  ['/noi-diem-dong-o',[React.lazy(()=>import('./games/dotsboxes/DotsBoxes')),'Nối điểm đóng ô']],
  ['/co-quarto',[React.lazy(()=>import('./games/quarto/Quarto')),'Cờ Quarto']],
  ['/xep-hinh-tangram',[React.lazy(()=>import('./games/tangram/Tangram')),'Xếp hình Tangram']],
  ['/ban-bi-xoan-oc',[React.lazy(()=>import('./games/zuma/Zuma')),'Bắn bi xoắn ốc']],
  ['/nem-phi-tieu',[React.lazy(()=>import('./games/darts/Darts')),'Ném phi tiêu']],
  ['/truot-tuyet',[React.lazy(()=>import('./games/ski/Ski')),'Trượt tuyết né cây']],
  ['/danh-khang',[React.lazy(()=>import('./games/danhkhang/DanhKhang')),'Đánh khăng tuổi thơ']],
  ['/nem-vong',[React.lazy(()=>import('./games/nemvong/NemVong')),'Ném vòng hội chợ']],
  ['/tiem-hoa-tuoi',[React.lazy(()=>import('./games/flowershop/FlowerShop')),'Tiệm hoa tươi']],
  ['/ve-mot-net',[React.lazy(()=>import('./games/onelinedraw/OneLineDraw')),'Vẽ một nét']],
  ['/thap-ha-noi',[React.lazy(()=>import('./games/hanoi/Hanoi')),'Tháp Hà Nội']],
  ['/co-den-tat',[React.lazy(()=>import('./games/lightsout/LightsOut')),'Cờ Đèn Tắt']],
  ['/co-thu',[React.lazy(()=>import('./games/junglechess/JungleChess')),'Cờ Thú']],
  ['/co-rao-chan',[React.lazy(()=>import('./games/quoridor/Quoridor')),'Cờ Rào Chắn']],
  ['/co-coi-xay',[React.lazy(()=>import('./games/morris/Morris')),'Cờ Cối Xay']],
  ['/vo-canh-vuot-ong',[React.lazy(()=>import('./games/flappy/Flappy')),'Vỗ cánh vượt ống']],
  ['/ban-chuoi-bong',[React.lazy(()=>import('./games/ballz/Ballz')),'Bắn chuỗi bóng phá gạch']],
  ['/chat-cay-toc-do',[React.lazy(()=>import('./games/timberman/Timberman')),'Chặt cây tốc độ']],
  ['/tha-dieu',[React.lazy(()=>import('./games/kite/Kite')),'Thả diều cánh đồng']],
  ['/cuop-co',[React.lazy(()=>import('./games/cuopco/CuopCo')),'Cướp cờ sân đình']],
  ['/tiem-banh-kem',[React.lazy(()=>import('./games/cakestudio/CakeStudio')),'Tiệm bánh kem trang trí']],
  ['/noi-ong-nuoc',[React.lazy(()=>import('./games/pipeconnect/PipeConnect')),'Nối ống nước']],
  ['/cat-day-hung-keo',[React.lazy(()=>import('./games/cutrope/CutRope')),'Cắt dây hứng kẹo']],
  ['/xep-tranh-truot',[React.lazy(()=>import('./games/sliding/Sliding')),'Xếp tranh trượt 15 ô']],
  ['/co-dam',[React.lazy(()=>import('./games/checkers/Checkers')),'Cờ Đam']],
  ['/co-luc-giac',[React.lazy(()=>import('./games/hex/Hex')),'Cờ Lục Giác']],
  ['/co-lay-nhiem',[React.lazy(()=>import('./games/ataxx/Ataxx')),'Cờ Lây Nhiễm']],
  ['/nhay-len-may',[React.lazy(()=>import('./games/doodlejump/DoodleJump')),'Nhảy lên mây']],
  ['/day-da-tren-bang',[React.lazy(()=>import('./games/curling/Curling')),'Đẩy đá trên băng']],
  ['/dap-chuot-chui',[React.lazy(()=>import('./games/whackamole/WhackAMole')),'Đập chuột chũi']],
  ['/nhay-lo-co',[React.lazy(()=>import('./games/hopscotch/Hopscotch')),'Nhảy lò cò']],
  ['/nhay-day',[React.lazy(()=>import('./games/jumprope/JumpRope')),'Nhảy dây tập thể']],
  ['/quan-tra-sua',[React.lazy(()=>import('./games/bobashop/BobaShop')),'Quán trà sữa pha chế']],
  ['/xep-kim-cuong',[React.lazy(()=>import('./games/match3/Match3')),'Xếp kim cương']],
  ['/xep-khoi-go',[React.lazy(()=>import('./games/blockblast/BlockBlast')),'Xếp khối gỗ']],
  ['/phan-xa-laser',[React.lazy(()=>import('./games/lasermaze/LaserMaze')),'Phản xạ Laser']],
  ['/xep-bai-solitaire',[React.lazy(()=>import('./games/solitaire/Solitaire')),'Xếp bài Solitaire']],
  ['/tha-xu-4-hang',[React.lazy(()=>import('./games/connect4/Connect4')),'Thả xu 4 hàng']],
  ['/co-nhay-ngoi-sao',[React.lazy(()=>import('./games/chinesecheckers/ChineseCheckers')),'Cờ nhảy ngôi sao']],
  ['/chiem-dat',[React.lazy(()=>import('./games/paperio/PaperIo')),'Chiếm đất tốc độ']],
  ['/nem-dao',[React.lazy(()=>import('./games/knifehit/KnifeHit')),'Ném dao trúng đích']],
  ['/chay-vo-tan',[React.lazy(()=>import('./games/runner/Runner')),'Chạy vô tận']],
  ['/xep-thap',[React.lazy(()=>import('./games/stack/Stack')),'Xếp tháp canh nhịp']],
  ['/dap-nieu',[React.lazy(()=>import('./games/dapnieu/DapNieu')),'Bịt mắt đập niêu']],
  ['/co-hum',[React.lazy(()=>import('./games/cohum/CoHum')),'Cờ hùm']],
  ['/tim-tu-an',[React.lazy(()=>import('./games/wordsearch/WordSearch')),'Tìm từ ẩn']],
  ['/go-phim',[React.lazy(()=>import('./games/typing/Typing')),'Phòng thủ gõ phím']],
  ['/danh-chuyen',[React.lazy(()=>import('./games/danhchuyen/DanhChuyen')),'Đánh chuyền']],
  ['/da-cau',[React.lazy(()=>import('./games/dacau/DaCau')),'Đá cầu']],
  ['/nem-lon',[React.lazy(()=>import('./games/nemlon/NemLon')),'Ném lon tuổi thơ']],
  ['/co-vay',[React.lazy(()=>import('./games/covay/CoVay')),'Cờ vây mini']],
  ['/chiem-lanh-tho',[React.lazy(()=>import('./games/dicewars/DiceWars')),'Chiếm lãnh thổ']],
  ['/hanh-trinh-the-bai',[React.lazy(()=>import('./games/deckrogue/DeckRogue')),'Hành trình thẻ bài']],
  ['/rot-nuoc-phan-mau',[React.lazy(()=>import('./games/watersort/WaterSort')),'Rót nước phân màu']],
  ['/giai-cuu-ket-xe',[React.lazy(()=>import('./games/rushhour/RushHour')),'Giải cứu kẹt xe']],
  ['/mat-chuoc-xep-tang',[React.lazy(()=>import('./games/mahjong/Mahjong')),'Mạt chược xếp tầng']],
  ['/noi-dong-mau',[React.lazy(()=>import('./games/flowfree/FlowFree')),'Nối dòng màu']],
  ['/bong-ro',[React.lazy(()=>import('./games/basketball/Basketball')),'Bóng rổ ném rổ']],
  ['/pha-gach',[React.lazy(()=>import('./games/breakout/Breakout')),'Phá gạch']],
  ['/ban-bi-sat',[React.lazy(()=>import('./games/pinball/Pinball')),'Bắn bi sắt']],
  ['/san-tan-bang',[React.lazy(()=>import('./games/tiles/Tiles')),'Sàn tan băng']],
  ['/giai-o-chu',[React.lazy(()=>import('./games/crossword/Crossword')),'Giải ô chữ']],
  ['/bau-cua-tom-ca',[React.lazy(()=>import('./games/baucua/BauCua')),'Bầu cua tôm cá 3D']],
  ['/dua-thuyen-rong',[React.lazy(()=>import('./games/dragonboat/DragonBoat')),'Đua thuyền rồng']],
  ['/co-ganh',[React.lazy(()=>import('./games/coganh/CoGanh')),'Cờ gánh']],
  ['/rung-chuong-vang',[React.lazy(()=>import('./games/quiz/Quiz')),'Rung chuông vàng']],
  ['/chiec-non-ky-dieu',[React.lazy(()=>import('./games/wheel/Wheel')),'Chiếc nón kỳ diệu']],
  ['/mat-danh',[React.lazy(()=>import('./games/codenames/Codenames')),'Mật danh']],
  ['/meo-no',[React.lazy(()=>import('./games/meowboom/MeowBoom')),'Mèo nổ']],
  ['/co-tu-dong',[React.lazy(()=>import('./games/autobattler/AutoBattler')),'Cờ tự động mini']],
  ['/ban-bong-mau',[React.lazy(()=>import('./games/bubbles/Bubbles')),'Bắn bóng màu']],
  ['/giai-tranh-so',[React.lazy(()=>import('./games/nonogram/Nonogram')),'Giải tranh số']],
  ['/bong-ban',[React.lazy(()=>import('./games/pingpong/PingPong')),'Bóng bàn']],
  ['/gap-thu-bong-3d',[React.lazy(()=>import('./games/claw/Claw')),'Gắp thú bông 3D']],
  ['/dau-gia-kho-hang-bi-an',[React.lazy(()=>import('./games/auction/Auction')),'Đấu giá kho hàng bí ẩn']],
  ['/quan-ly-cong-vien-giai-tri',[React.lazy(()=>import('./games/park/Park')),'Quản lý công viên giải trí']],
  ['/leo-nui-noi-day',[React.lazy(()=>import('./games/climb/Climb')),'Leo núi nối dây 3D']],
  ['/hai-tac-san-kho-bau',[React.lazy(()=>import('./games/pirates/Pirates')),'Hải tặc săn kho báu 3D']],
  ['/thu-phuc-thu-cung',[React.lazy(()=>import('./games/pets/Pets')),'Thu phục thú cưng']],
  ['/cau-long-sieu-cap',[React.lazy(()=>import('./games/badminton/Badminton')),'Cầu lông siêu cấp']],
  ['/may-ban-da',[React.lazy(()=>import('./games/siege/Siege')),'Máy bắn đá công thành']],
  ['/dieu-phoi-duong-sat',[React.lazy(()=>import('./games/rail/Rail')),'Điều phối đường sắt 3D']],
  ['/dau-truong-robot-3d',[React.lazy(()=>import('./games/robot/Robot')),'Đấu trường robot 3D']],
  ['/bit-mat-chi-duong-3d',[React.lazy(()=>import('./games/blind/Blind')),'Bịt mắt chỉ đường 3D']],
  ['/dai-chien-bong-ne-3d',[React.lazy(()=>import('./games/dodge/Dodge')),'Đại chiến bóng né 3D']],
  ['/bong-chuyen-bai-bien-3d',[React.lazy(()=>import('./games/volley/Volley')),'Bóng chuyền bãi biển 3D']],
  ['/tau-ngam-gap-nan-3d',[React.lazy(()=>import('./games/submarine/Submarine')),'Tàu ngầm gặp nạn 3D']],
  ['/biet-doi-cuu-hoa-3d',[React.lazy(()=>import('./games/rescue/Rescue')),'Biệt đội cứu hỏa 3D']],
  ['/chuyen-nha',[React.lazy(()=>import('./games/moving/Moving')),'Chuyển nhà siêu quậy 3D']],
  ['/xay-cau',[React.lazy(()=>import('./games/bridge/Bridge')),'Kỹ sư xây cầu 3D']],
  ['/rut-go',[React.lazy(()=>import('./games/timber/Timber')),'Rút gỗ 3D']],
  ['/dai-hoi-tro-choi',[React.lazy(()=>import('./games/cup/Cup')),'Đại hội trò chơi']],
  ['/dai-hoi-mini-game',[React.lazy(()=>import('./games/festival/Festival')),'Đại hội mini game']],
  ['/than-giao-cach-cam',[React.lazy(()=>import('./games/mind/Mind')),'Thần giao cách cảm']],
  ['/tam-sao-that-ban',[React.lazy(()=>import('./games/relay/Relay')),'Tam sao thất bản']],
  ['/tham-tu-pha-an-3d',[React.lazy(()=>import('./games/detective/Detective')),'Thám tử phá án 3D']],
  ['/biet-doi-go-bom',[React.lazy(()=>import('./games/defuse/Defuse')),'Biệt đội gỡ bom']],
  ['/mua-lan-ngay-tet',[React.lazy(()=>import('./games/lion/Lion')),'Múa lân ngày Tết']],
  ['/truong-hoc-ma-am-3d',[React.lazy(()=>import('./games/haunt/Haunt')),'Trường học ma ám 3D']],
  ['/tim-diem-khac-biet',[React.lazy(()=>import('./games/spot/Spot')),'Tìm điểm khác biệt']],
  ['/dai-chien-am-nhac',[React.lazy(()=>import('./games/beat/Beat')),'Đại chiến âm nhạc']],
  ['/tron-tim-hoa-vat-3d',[React.lazy(()=>import('./games/props/Props')),'Trốn tìm hóa vật 3D']],
  ['/canh-sat-bat-cuop',[React.lazy(()=>import('./games/chase/Chase')),'Cảnh sát bắt cướp']],
  ['/lo-to',[React.lazy(()=>import('./games/loto/Loto')),'Lô tô']],
  ['/dau-truong-nguoi-que',[React.lazy(()=>import('./games/stick/Stick')),'Đấu trường người que']],
  ['/quan-ly-sieu-thi',[React.lazy(()=>import('./games/market/Market')),'Quản lý siêu thị']],
  ['/sinh-ton-dao-hoang',[React.lazy(()=>import('./games/island/Island')),'Sinh tồn đảo hoang']],
  ['/thi-tran-hanh-phuc',[React.lazy(()=>import('./games/town/Town')),'Thị trấn hạnh phúc']],
  ['/quan-ly-nha-may-che-bien',[React.lazy(()=>import('./games/factory/Factory')),'Quản lý nhà máy chế biến']],
  ['/quan-ly-cang-bien',[React.lazy(()=>import('./games/port/Port')),'Quản lý cảng biển']],
  ['/xuong-may-hanh-phuc',[React.lazy(()=>import('./games/tailor/Tailor')),'Xưởng may hạnh phúc']],
  ['/nha-may-tai-che',[React.lazy(()=>import('./games/recycle/Recycle')),'Nhà máy tái chế']],
  ['/de-che-nang-luong',[React.lazy(()=>import('./games/energy/Energy')),'Đế chế năng lượng']],
  ['/cong-ty-xay-dung',[React.lazy(()=>import('./games/build/Build')),'Công ty xây dựng']],
  ['/gara-o-to',[React.lazy(()=>import('./games/garage/Garage')),'Gara ô tô']],
  ['/quan-ly-san-bay',[React.lazy(()=>import('./games/airport/Airport')),'Quản lý sân bay']],
  ['/xuong-noi-that',[React.lazy(()=>import('./games/furniture/Furniture')),'Xưởng nội thất']],
  ['/van-chuyen-hang-hoa',[React.lazy(()=>import('./games/freight/Freight')),'Vận chuyển hàng hóa']],
  ['/nha-hang-hanh-phuc',[React.lazy(()=>import('./games/bistro/Bistro')),'Nhà hàng hạnh phúc']],
  ['/nong-trai-vui-ve',[React.lazy(()=>import('./games/farm/Farm')),'Nông trại vui vẻ']],
  ['/dua-xe-dia-hinh',[React.lazy(()=>import('./games/moto/Moto')),'Đua xe địa hình']],
  ['/vuot-chuong-ngai-vat-3d',[React.lazy(()=>import('./games/dash/Dash')),'Vượt chướng ngại vật 3D']],
  ['/dai-chien-son-mau-3d',[React.lazy(()=>import('./games/ink/Ink')),'Đại chiến sơn màu 3D']],
  ['/chim-canh-cut-day-nhau',[React.lazy(()=>import('./games/penguin/Penguin')),'Chim cánh cụt đẩy nhau']],
  ['/to-mau-theo-so',[React.lazy(()=>import('./games/color/Color')),'Tô màu theo số']],
  ['/ma-soi',[React.lazy(()=>import('./games/wolves/Wolves')),'Ma sói']],
  ['/cau-ca-thu-gian',[React.lazy(()=>import('./games/fishing/Fishing')),'Câu cá thư giãn']],
  ['/thu-thanh',[React.lazy(()=>import('./games/tower/TowerGame')),'Thủ thành']],
  ['/quan-ly-khach-san',[React.lazy(()=>import('./games/hotel/Hotel')),'Quản lý khách sạn']],
  ['/nha-hang-toc-do',[React.lazy(()=>import('./games/kitchen/Kitchen')),'Nhà hàng tốc độ']],
  ['/dua-xe-mini-3d',[React.lazy(()=>import('./games/racing/Racing')),'Đua xe mini 3D']],
  ['/sinh-ton-zombie',[React.lazy(()=>import('./games/zombie/Zombie')),'Sinh tồn Zombie']],
  ['/bong-da-dau-to',[React.lazy(()=>import('./games/headers/Football')),'Bóng đá đầu to']],
  ['/ca-lon-nuot-ca-be',[React.lazy(()=>import('./games/ocean/Ocean')),'Cá lớn nuốt cá bé']],
  ['/xep-gach',[React.lazy(()=>import('./games/blocks/Blocks')),'Xếp gạch']],
  ['/dao-vang',[React.lazy(()=>import('./games/miner/Miner')),'Đào vàng']],
  ['/tha-trai-cay',[React.lazy(()=>import('./games/orchard/Orchard')),'Thả trái cây']],
  ['/chem-hoa-qua',[React.lazy(()=>import('./games/fruit/Fruit')),'Chém hoa quả']],
  ['/golf-mini',[React.lazy(()=>import('./games/golf/Golf')),'Golf mini']],
  ['/ve-hinh-doan-chu',[React.lazy(()=>import('./games/paint/Paint')),'Vẽ hình đoán chữ']],
  ['/bida-8-bong',[React.lazy(()=>import('./games/bida/Bida')),'Bida 8 bóng']],
  ['/ai-la-gian-diep',[React.lazy(()=>import('./games/spy/Spy')),'Ai là gián điệp']],
  ['/tien-len',[React.lazy(()=>import('./games/tienlen/TienLen')),'Tiến lên & Sâm lốc']],
  ['/UNO',[React.lazy(()=>import('./games/Prism')),'UNO']],
  ['/keo-co',[React.lazy(()=>import('./games/tug/Tug')),'Kéo co']],
  ['/duoi-hinh-bat-chu',[React.lazy(()=>import('./games/rebus/Rebus')),'Đuổi hình bắt chữ']],
  ['/ban-bi',[Marbles,'Bắn bi']],
  ['/dat-bom',[React.lazy(()=>import('./games/bomb/Bomb')),'Đặt bom mê cung']],
  ['/ban-ga',[React.lazy(()=>import('./games/chicken/Chicken')),'Bắn gà vũ trụ']],
  ['/bowling',[React.lazy(()=>import('./games/bowling/Bowling')),'Bowling']],
  ['/ban-cung',[React.lazy(()=>import('./games/archery/Archery')),'Bắn cung']],
  ['/ran-san-moi',[Snake,'Rắn săn mồi online']],
  ['/co-ty-phu',[React.lazy(()=>import('./games/typhu/TyPhu')),'Cờ tỷ phú']],
  ['/noi-hinh',[React.lazy(()=>import('./games/link/Link')),'Nối hình']],
  ['/giai-ma-can-phong',[React.lazy(()=>import('./games/escape/Escape')),'Giải mã căn phòng']],
  ['/day-thung-vao-kho',[React.lazy(()=>import('./games/sokoban/Sokoban')),'Đẩy thùng vào kho']],
  ['/do-min',[React.lazy(()=>import('./games/mines/Mines')),'Dò mìn']],
  ['/2048',[Stars,'2048']],
  ['/lat-anh', [Memory,'Lật ảnh']],
  ['/doan-tu', [Guess,'Đoán từ']],
  ['/co-caro', [Caro,'Cờ caro']],
  ['/co-lat',[React.lazy(()=>import('./games/reversi/Reversi')),'Cờ lật']],
  ['/o-an-quan', [Mandarin,'Ô ăn quan']],
  ['/noi-tu',[Chain,'Nối từ']],
  ['/noi-tu-viet',[Chain,'Nối từ tiếng Việt']],
  ['/ban-tau',[Ship,'Bắn tàu']],
  // Đường dẫn có đuôi -2d, -3d là link cũ, vẫn mở đúng bàn đó.
  ...['','-2d','-3d'].flatMap(end => [['/ca-ngua'+end,[Ludo,'Cờ cá ngựa']],['/co-vua'+end,[Chess,'Cờ vua']]]),
  ['/co-tuong',[React.lazy(()=>import('./games/xiangqi/Xiangqi')),'Cờ tướng']],
  ['/sudoku',[Sudoku,'Sudoku']]
])

// Bắn tàu có thanh đầu trang riêng nên tự đặt nút Cách chơi.
const guideOf = route => {
  const [path, query = ''] = route.split('?')
  if(path==='/dai-chien-bong-ne-3d'||path==='/tau-ngam-gap-nan-3d'||path==='/bong-chuyen-bai-bien-3d'||path==='/bit-mat-chi-duong-3d'||path==='/dau-truong-robot-3d'||path==='/biet-doi-cuu-hoa-3d'||path==='/tham-tu-pha-an-3d'||path==='/truong-hoc-ma-am-3d'||path==='/tron-tim-hoa-vat-3d'||path==='/dai-chien-son-mau-3d'||path==='/gap-thu-bong-3d'||path==='/dua-xe-mini-3d'||path==='/vuot-chuong-ngai-vat-3d')return path.slice(1)
  const clean = path.slice(1).replace(/-(2d|3d)$/, '')
  if (clean === 'noi-tu') return new URLSearchParams(query).get('lang') === 'vi' ? 'noi-tu-viet' : 'noi-tu-anh'
  return clean
}

const pages = new Map([
  ['ho-so',[Profile,'Trang cá nhân']],
  ['huong-dan',[Guide,'Hướng dẫn chơi']],
  ['bang-xep-hang',[Leaderboard,'Bảng xếp hạng']],
  ['thu-thach',[Daily,'Thử thách']],
  ['dau-truong',[Arena,'Đấu trường']],
  ['cua-hang',[Shop,'Cửa hàng']],
  ['su-kien',[Events,'Sự kiện']],
  ['ban-be',[Friends,'Bạn bè']],
  ['dem-hoi',[Party,'Đêm hội']]
])

function FullscreenButton() {
  const supported = typeof document !== 'undefined' && Boolean(document.fullscreenEnabled)
  const [active, setActive] = useState(() => supported && Boolean(document.fullscreenElement))
  useEffect(() => {
    if (!supported) return
    const sync = () => setActive(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [supported])
  if (!supported) return null
  const label = active ? 'Thoát toàn màn hình' : 'Toàn màn hình'
  function toggle() {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {})
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {})
    }
  }
  return <button type="button" className="fs-toggle" aria-label={label} title={label} aria-pressed={active} onClick={toggle}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {active
        ? <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>
        : <path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/>}
    </svg>
  </button>
}

function App() {
  const [me, setMe] = useState()
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const [route, setRoute] = useState(currentRoute)
  const [, section, page] = route.split('?')[0].split('/')
  const [Page, pageTitle] = pages.get(section) || []
  const [Game, title] = games.get(route.split('?')[0]) || [null,pageTitle || (section === 'the-loai' && categories.find(c => c.id === page)?.name) || 'Kho game']
  useEffect(()=>{
    if(!Game)return
    const slug=section.replace(/-(2d|3d)$/,'')
    const game=catalog.find(item=>item.path===section||item.path===slug||item.path.split('?')[0]===section)
    document.body.dataset.playGroup=game?.group||'chu'
    return ()=>{delete document.body.dataset.playGroup}
  },[section,Game])
  useGameViewport(Game)
  useFit(Game || section === 'thu-thach' && page)
  useEffect(() => {
    function navigate() {
      setRoute(currentRoute())
      setMenu(false)
      window.scrollTo(0, 0)
    }
    return listenRoutes(navigate)
  }, [])
  useEffect(() => {
    document.title = title + ' • Chơi Vui'
  }, [title])
  useEffect(() => {
    // Mất mạng thì dùng tên hiển thị và ảnh đại diện lần trước.
    accountInfo().then(setMe).catch(() => {
      let last
      try { last = JSON.parse(read('cvMe')) } catch { /* Dữ liệu hỏng thì dùng tên tự tạo. */ }
      setOffline(true)
      setMe({ nick: last?.nick, avatar: last?.avatar, offline: true })
    })
  }, [])
  useEffect(() => {
    if (!me) return
    if (!me.offline) return save('cvMe', JSON.stringify({ nick: me.nick, avatar: me.avatar }))
    // Có mạng lại thì hỏi máy chủ.
    let active = true
    const again = () => { if (!document.hidden) accountInfo().then(next => {
      if (!active) return
      setOffline(false)
      setMe(next)
    }, () => {}) }
    const firstRetry = setTimeout(again, 3000)
    const timer = setInterval(again, 15000)
    window.addEventListener('online', again)
    return () => { active = false; clearTimeout(firstRetry); clearInterval(timer); window.removeEventListener('online', again) }
  }, [me])
  useEffect(() => {
    if (!me) return
    syncResults()
    window.addEventListener('online',syncResults)
    return ()=>window.removeEventListener('online',syncResults)
  }, [me])
  useEffect(() => {
    if (me && Game) remember({type:'guest',name:guestName}, section==='noi-tu-viet'?'noi-tu':section)
  }, [me,Game,section])
  if (!me) return <p>Đang tải…</p>
  // Tên tự tạo là mã của người chơi trên trình duyệt này, nick là tên hiển thị sau khi đổi trong hồ sơ.
  const player = { name: guestName, type: 'guest', nick: me.nick || guestName }
  setPlayer(player) // Trước khi các trang con gọi máy chủ.
  const side = { links: [...pages].map(([path,[,label]]) => [path,label]), section, page, name: player.nick,
    onSettings: () => { setMenu(false); setOpen(true) } }
  return <>
    <DesktopSidebar {...side}/>
    <header><nav>
      <button type="button" className="menu-open" aria-label="Mở menu" aria-haspopup="dialog" onClick={() => setMenu(true)}>
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
      <a href="/" id="logo"><img width="51" height="46" alt="" src={padImage}/> Chơi<span>Vui</span></a>
      <div className="nav-actions">
        <ThemeToggle/>
        <button id="profile" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          {player.nick}
        </button>
      </div>
    </nav></header>
    {Game ? <ConnectionNotice/> : <Update/>}
    <LoadGuard at={route}>{Game ? <>
      {Game!==Ship && <div className="back" role="navigation" aria-label={title}><BackToLibrary/><ModeSlot/><strong className="game-caption">{title}<span id="mode-detail"/></strong><div className="back-actions"><FullscreenButton/>{guideOf(route) && <React.Suspense fallback={<button type="button" className="how-open" disabled><b aria-hidden="true">?</b><span>Cách chơi</span></button>}><HowToPlay id={guideOf(route)}/></React.Suspense>}</div></div>}
      <React.Suspense fallback={<main>Đang tải trò chơi…</main>}>
        <Game key={(Game===Chain ? 'chain' : route)+player.type + player.name} player={player}/>
      </React.Suspense>
    </> : Page ? <React.Suspense fallback={<main>Đang tải…</main>}><Page key={section+player.type+player.name+(section === 'ho-so' ? route : '')} page={page} player={player} onSettings={side.onSettings} onProfile={({ name, avatar }) => setMe(old => ({ ...old, nick: name, avatar }))}/></React.Suspense> : <Home key={player.type + player.name} player={player} section={section} page={page}/>}</LoadGuard>
    <Pulse key={player.type + player.name + 'pulse'} section={section}/>
    <Moment/>
    {menu && <Sidebar {...side} close={() => setMenu(false)}/>}
    {open && <Account nick={player.nick} close={() => setOpen(false)}/>}
  </>
}

createRoot(document.getElementById('root')).render(<App/>)
