# Chơi Vui

Dùng Node.js 24 và Yarn Classic. Khi cài mới, chạy `npm --prefix frontend ci` một lần để cài thư viện theo package-lock.json.

## Chạy cả frontend và backend

Tại thư mục gốc, chạy `yarn dev` rồi mở http://localhost:3319. Nhấn Ctrl+C để dừng cả hai. Không chạy đồng thời với các lệnh chạy riêng bên dưới.

Trang chủ hiển thị kho trò chơi. Chọn Lật ảnh để vào `/lat-anh`, bấm logo hoặc liên kết Kho trò chơi để quay lại.

Game được xếp theo danh mục khai báo ở `categories` trong `frontend/src/Home.jsx`. `/the-loai` hiện toàn bộ kho, `/the-loai/<id>` (ví dụ `/the-loai/giai-do`) hiện một danh mục. Các trang và danh mục nằm trong thanh bên trái (`Sidebar.jsx`): cố định trên máy tính, thu vào nút ☰ khi màn hình rộng từ 1150px trở xuống.

## Người chơi và quản trị

Trang không có đăng nhập hay đăng ký. Mỗi trình duyệt được đặt một tên tự tạo kiểu `@heovui4309` (`frontend/src/storage.js`) và một cookie `cvGuest` (HttpOnly, một năm, gia hạn mỗi lần mở trang). Điểm, bạn bè và hồ sơ gắn với cookie này, nên xóa dữ liệu trang hoặc đổi máy là thành người chơi mới. Đổi tên ở trang cá nhân.

Trang `/quan-tri` cần tài khoản nên đã ngừng dùng: không còn đường dẫn và API luôn trả 403. Mã vẫn giữ trong `backend/site/admin.js` và `frontend/src/site/Admin.jsx`. Muốn dùng lại thì phải thêm cách xác nhận người quản trị trước. Báo cáo vi phạm vẫn được lưu nhưng chưa có chỗ xử lý.

Hộp Cài đặt có đồ họa, âm lượng, giảm chuyển động và rung. Đồ họa tiết kiệm giảm độ phân giải 3D, tắt khử răng cưa, bóng động và hiệu ứng ăn mừng. Chế độ tự động chọn tiết kiệm khi trình duyệt báo tối đa 4 GB bộ nhớ hoặc 4 luồng xử lý.

## Kiểm thử cục bộ

- `node load.local.cjs` dùng SQLite trong bộ nhớ, mở máy chủ riêng trên loopback, tạo 40 khách và 200 kết quả mẫu rồi đo 480 yêu cầu trên 6 API. Không dùng dữ liệu thật hoặc địa chỉ máy chủ bên ngoài.
- `node e2e/run.cjs` chạy lần lượt mọi kịch bản e2e (cần Playwright), thêm tên để chạy vài cái, `JOBS=3` để chạy song song.
- Sau khi build, chạy `node e2e/display.e2e.cjs` để kiểm tra chiều rộng màn hình mở trò và `node e2e/admin.e2e.cjs` để kiểm tra hộp Cài đặt, trang cá nhân và báo cáo bằng Playwright với Chrome.

## Backend

Để chạy riêng API, dùng `npm --prefix backend start`. API lắng nghe tại http://127.0.0.1:3001. Backend dùng thư viện tích hợp của Node.js, không cần cài thêm gói.

- `backend/games/<trò>/`: phòng, điểm và kiểm thử của từng trò. UNO nằm trong `prism`.
- `backend/site/`: phần chung của trang như sảnh, bảng xếp hạng, thử thách ngày, bạn bè, Đêm hội, trang cá nhân.
- `backend/core/`: cơ sở dữ liệu, tên người chơi.
- `server.js`, `request.js`, `gate.js` ở ngoài cùng là chỗ khởi động và nối đường dẫn API.

Chạy mọi kiểm thử backend bằng `node --test "backend/**/*.test.js"`.

Dữ liệu người chơi nằm trong `players.sqlite` ở thư mục gốc. Biến môi trường `DB_PATH` cho phép chọn tệp khác.

### Trang cá nhân

`/ho-so` là trang của mình, `/ho-so/<mã bạn bè>` là trang người khác: thống kê từng trò, 20 ván gần nhất mỗi trò, bạn bè và lượt thích. Ai cũng đổi được tên hiển thị, ảnh đại diện và lời giới thiệu của mình. Ảnh đại diện chọn hình có sẵn hoặc tự vẽ trên bảng 16×16 ô; tranh đang dùng lưu ở máy chủ cùng hồ sơ, 3 ô “Avatar đã lưu” chỉ nằm trên trình duyệt. Quy tắc kiểm tra chung ở `frontend/src/site/avatars.mjs`. Hạn chế một người vì hồ sơ vi phạm cũng xóa tranh tự vẽ của họ.

Tên hiển thị (`profiles.nick`) tách khỏi tên tự tạo. Khóa lưu trên trình duyệt vẫn gắn với tên tự tạo, nên trong mã dùng `player.name` để làm khóa và `player.nick` để hiện lên màn hình. Kiểm thử bằng `node --test backend/site/profile.test.js`.

## Frontend

Để chạy riêng frontend, dùng `npm --prefix frontend run dev`.

Mở http://localhost:3319. Vite chuyển tiếp các yêu cầu `/api/*` tới backend và bỏ tiền tố `/api`. Nếu đổi cổng backend bằng `PORT`, đặt `API_TARGET` tương ứng cho Vite.

Chạy `npm --prefix frontend run build` để tạo `frontend/dist`. Để đưa lên Internet, xem mục bên dưới.

## UNO

Luật nằm trong `frontend/src/games/prismRules.mjs`, máy chủ và chế độ đấu máy dùng chung tệp này. Có hai chế độ luật:

- **Luật chuẩn** theo [tờ luật Mattel W2085](https://service.mattel.com/instruction_sheets/W2085-Eng.pdf): 108 lá, chia 7 lá, lá mở đầu có hiệu lực, thách đấu +4 (đúng thì người đánh rút 4, sai thì người thách rút 6), hô UNO phạt 2 lá, chơi nhiều ván tới 500 điểm. Chỉ đổi được số ghế, thời gian và một trong hai cách tính điểm của Mattel.
- **Chơi với bạn bè**: chủ phòng bật tắt từng luật nhà. Cả ba chế độ đều chơi được đội 2–2 (`teams`): bốn ghế, ngồi đối diện cùng đội, chủ phòng chọn bạn cùng đội. Thêm luật thì khai báo ở `standard` trong `prismRules.mjs` và `toggles` trong `Prism.jsx`.

Tờ luật không nói về ván hai người và hơn 10 người. Hai người thì lá đảo chiều tính như cấm lượt, theo tờ luật Mattel 42001. Trên 10 người (tối đa 20) thì trộn thêm bộ bài. Kiểm thử bằng `node --test backend/games/prism/*.test.js frontend/src/games/prism*.test.mjs`.

- **Ván nhanh**: 5 lá, 10 giây mỗi lượt, cộng dồn +2 và +4, sau 4 phút ai còn ít điểm trên tay nhất thì thắng.

## Đưa lên Internet

### Vercel (trang và API trong một dự án)

`vercel.json` build `frontend` và chạy `api/index.js` cho mọi địa chỉ `/api/...`. Vercel không cho `require()` tệp `.mjs`, nên lúc cài đặt `backend/bundle.mjs` gộp backend thành `backend/dist/api.js`; mã backend đọc tệp thì viết đúng dạng `__dirname + '/...'`. Vercel không có ổ đĩa bền, nên dữ liệu nằm ở [Turso](https://turso.tech), một SQLite qua mạng. `backend/core/db.js` tự chọn: có `TURSO_DATABASE_URL` thì dùng Turso, không có thì dùng tệp như khi chạy ở nhà.

1. Tạo cơ sở dữ liệu ở Turso, vùng Singapore (`aws-ap-southeast-1`), rồi lấy URL và tạo token.
2. Ở Vercel, nhập repo này, để Root Directory là thư mục gốc.
3. Thêm hai biến môi trường `TURSO_DATABASE_URL` và `TURSO_AUTH_TOKEN`, rồi Deploy. Thiếu hai biến Turso thì API báo lỗi 503 thay vì ghi vào chỗ tạm.

Các bảng được tạo tự động. Dữ liệu trong `players.sqlite` ở máy không tự chuyển lên. Kiểm thử bằng `node --test backend/core/db.test.js` (dùng Turso giả, không cần mạng).

Chrome và Edge (thấy ở bản 159) đôi khi bị treo kết nối HTTP/2 tới Vercel khoảng 17 giây. Vì vậy `frontend/src/lane.js` gửi mọi lời gọi `/api` không kèm cookie để đi bằng kết nối khác, kèm thẻ khách ở đầu `X-Pass`. Thẻ do `/api/me` cấp (`backend/core/pass.js`), có hạn 24 giờ, mã hóa bằng khóa suy ra từ `TURSO_AUTH_TOKEN`. Trong mã giao diện cứ gọi `fetch('/api/...')` như thường.

Khi viết thêm mã backend: không giữ trạng thái người chơi trong biến hay `setInterval`, vì mỗi yêu cầu có thể vào một máy khác; hạn chế số câu SQL mỗi yêu cầu, vì mỗi câu là một lần gọi mạng.

### Máy chủ riêng

`serve.mjs` chạy cả trang và API trên một cổng. Phải đặt nó sau một proxy có HTTPS, vì cookie không được đi qua HTTP trần.

- Có `Dockerfile` dựng sẵn. Cần gắn ổ đĩa lâu dài vào `/data`, nếu không hồ sơ và xếp hạng sẽ mất mỗi lần triển khai lại.
- Chỉ chạy một máy duy nhất: dữ liệu nằm trong một tệp SQLite.
- Không dùng Docker: `yarn build` rồi `yarn start`. Biến môi trường: `PORT` (8080), `HOST` (127.0.0.1), `DB_PATH`, `TRUST_PROXY`.
- Chỉ đặt `TRUST_PROXY=1` khi có proxy phía trước; `Dockerfile` đã đặt sẵn. Khi đó cookie có cờ `Secure`.
- Kiểm tra sức khỏe tại `/healthz`. Kiểm thử bằng `node --test serve.test.mjs` sau khi build.
- Sao lưu bằng `sqlite3 players.sqlite ".backup ban-sao.sqlite"`.

## Cài thành ứng dụng (PWA)

Cần HTTPS hoặc localhost, nên bản chơi qua Wi-Fi bằng `lan.mjs` không cài và không chơi ngoại tuyến được. Android và máy tính có nút **Cài Chơi Vui** ở trang chủ; iPhone, iPad có hướng dẫn thêm vào màn hình chính.

- `frontend/public/sw.js` chỉ lưu giao diện và tệp tĩnh, không lưu `/api`. Lúc build, `vite.config.js` điền mã bản và danh sách tệp vào đó. Vite dev không bật service worker.
- Vào trang vài giây thì các trò được tải ngầm (khoảng 5 MB, bỏ qua khi máy bật tiết kiệm dữ liệu). Sau đó chơi một mình, đấu máy và cùng máy được khi mất mạng. Phòng online, bảng xếp hạng, và nhiệm vụ vẫn cần mạng.
- Khi mất mạng, trang nhớ tên người chơi lần trước. Trò dùng hàng đợi kết quả sẽ gửi lại khi kết nối được. Bắn tàu có ván tập 8×8 với máy, tự lưu trên thiết bị, không tính hạng. Mở lại bằng `/ban-tau?tap`. Có thể bấm Tải trò chơi ngoại tuyến để tải chủ động khi bật tiết kiệm dữ liệu.
- Trang đang mở tự hỏi bản mới khoảng 5 phút một lần. Có bản mới thì kho game tự tải lại khi tab đang ẩn hoặc người chơi ngừng tay 4 giây, còn ở trang khác thì nhận bản mới lúc chuyển trang. Không bao giờ tự tải lại giữa ván, khi đang gõ hay đang mở hộp thoại; lúc đó vẫn có nút **Tải lại** ở ngoài ván. Bản liền trước vẫn được giữ cho các tab đang mở.

Kiểm thử sau khi build: `node e2e/pwa.e2e.cjs` (cần Playwright và Chrome).

## Thêm trò chơi

Tạo thư mục riêng trong `frontend/src/games/` theo mẫu `memory/`. Component game nhận `player` gồm `name` và `type` (luôn là `guest`) từ `main.jsx`. Quy tắc chung, gồm màn hình bắt đầu và các chỗ phải đăng ký game, nằm trong `CLAUDE.md`. Giữ phần cài đặt trong `Account.jsx` và các lệnh gọi API trong `api.js`.

Tên khách và kỷ lục lưu trên trình duyệt. Mỗi game nên dùng khóa riêng gồm tên game, loại người chơi, tên người chơi và mức độ.

## Hồ sơ, thử thách, bạn bè và Đêm hội

### Sảnh và lịch sử chung

- Sảnh nhận mã 6 ký tự của UNO, các phòng thông thường và Đêm hội. Gameshow Đoán từ dùng 8 chữ số. Tìm trận Đoán từ sẽ mở Bom chữ khi chưa có phòng công khai. Phòng riêng ẩn tên chủ và mã với người ngoài.
- Hồ sơ phân biệt 34 nhóm trò. Cờ vua và Cá ngựa dùng chung lịch sử giữa 2D và 3D. Thử thách ngày giữ lịch sử riêng. Mỗi lần chia bài UNO hoàn tất tính một ván. Các chế độ dùng chung thiết bị ghi theo người thứ nhất, cờ vua theo bên trắng. Ván chơi tính giờ của Đoán từ và Đuổi hình được ghi thắng khi giải được ít nhất một câu.
- Máy chủ tính XP chung theo kết quả, tối đa 600 XP mỗi ngày theo giờ Việt Nam. Với các trò chạy cục bộ, `frontend/src/results.js` lưu kết quả chờ gửi trong trình duyệt theo người chơi, thử lại sau lỗi mạng. Máy chủ dùng khóa trò, mã ván và người chơi để bỏ qua lần gửi trùng. Kết quả tự báo từ thiết bị chưa được kiểm chứng bằng cách phát lại ván đấu. Các bảng xếp hạng chuyên biệt vẫn dùng nguồn điểm riêng.
- Dữ liệu cũ được dùng lại khi có bản ghi từng ván, bao gồm điểm Rắn săn mồi và các chiến thắng Gameshow có thời gian. Kỷ lục tổng lưu trên thiết bị không đủ để khôi phục lịch sử từng ván.

### Kiểm thử tích hợp

Chạy `npm run build`, `node backend/bundle.mjs` và `node --test "backend/**/*.test.js" "frontend/src/**/*.test.mjs" serve.test.mjs`. Để kiểm thử giao diện, cần Playwright và Chrome. Đặt `CHROME_PATH` trỏ đến Chrome rồi chạy từng tệp `e2e/*.e2e.cjs` bằng Node. Các kịch bản dùng dữ liệu tạm.

- Trang chủ có cấp độ, ví sao, chuỗi ngày chơi, ba nhiệm vụ hôm nay, ván dở, phòng đang chờ và top tuần. Mỗi ván xong được ghi qua `backend/site/plays.js`; cách tính nằm trong `frontend/src/progress.mjs`.
- `/dau-truong` có bang hội tối đa 30 người và cúp loại trực tiếp 2, 4 hoặc 8 người cho Caro, Cờ vua, Cờ tướng và UNO. Chia sẻ mã giải để đăng ký hoặc xem trực tiếp. Mỗi nước tối đa 120 giây, ván hòa đấu lại và ván hết giờ không nhận điểm. Bản ghi xem lại tồn tại 7 ngày từ hoạt động cuối. Chat chỉ chấp nhận câu có sẵn và biểu cảm.
- Cờ vua hỗ trợ phong cấp, Cờ tướng áp dụng luật lặp thế. Cúp UNO đấu hai người, mỗi cặp thi đấu một ván. Khán giả và bản phát lại chỉ thấy lá trên bàn, màu hiện tại, số lá và diễn biến công khai. Kiểm thử bằng `node e2e/cup.e2e.cjs`.
- Bang chủ có thể đổi tên, trao quyền hoặc loại và chặn một thành viên. Nếu bang chủ rời bang, thành viên lâu nhất còn lại kế nhiệm. Xếp hạng tuần ưu tiên tổng lượt đóng góp rồi đến số người đóng góp. Mã bang không hiện trên bảng xếp hạng.
- Thành viên bang góp lượt qua các ván online có kết quả chung với người chơi khác. Mục tiêu tuần là 5 và 15 lượt từ ít nhất 2 thành viên. Người đã góp lượt mở Đấu trường để nhận lần lượt 2 và 5 sao. Đổi bang không nhận lại sao cùng mốc trong tuần.
- Cài thành ứng dụng (PWA): xem mục riêng bên dưới.
- Tìm trận tại sảnh ưu tiên phòng công khai có chủ phòng gần RP mùa của bạn nhất. Có thể giới hạn chênh lệch tối đa 60 RP. Khi bật giới hạn mà không có phòng đạt yêu cầu, người chơi ở lại sảnh.
- `/cua-hang` cho phép mua, trang bị và tháo vật phẩm trang trí hồ sơ. Sao khả dụng bằng sao tích lũy trừ số đã tiêu. Mốc phần thưởng cũ dùng tổng tích lũy. Đạt 60 RP trong mùa và mở trang chủ hoặc hồ sơ để lưu kỷ niệm chương Tinh tú, hoặc nhận theo điểm cuối mùa trong tháng kế tiếp. Mẫu cung và mũi tên cho Bắn cung khai báo ở `frontend/src/games/archery/skins.mjs`, mỗi loại trang bị riêng.
- `/ban-be` có tùy chọn thông báo bạn bè online trong game trên trình duyệt này. Khi đang mở trang, trạng thái cập nhật theo nhịp hiện diện 15 giây. Kiểm tra bằng `node e2e/shop.e2e.cjs`.
- `/su-kien` có 5 chủ đề luân phiên mỗi tuần. Mở trang trong tuần để nhận 4 sao khi chơi 2 trò thuộc chủ đề và 1 + 3 sao khi hoàn thành 1 rồi 3 ván chung với bạn đã kết bạn. Mỗi ngày bấm điểm danh một lần, quà lần lượt là 1, 1, 2, 1, 2, 2, 5 sao. Nghỉ không mất tiến độ.
- Cúp cuối tuần tính 10 ván online đầu tiên có chung mã ván và trò giữa ít nhất hai người chơi từ thứ Bảy đến hết Chủ nhật theo giờ Việt Nam. Thắng 3 điểm, hòa 1, thua 0. Đồng điểm cùng hạng, hạng 1–3 có điểm nhận 8, 5, 3 sao khi mở trang Sự kiện trong tuần sau. Xem `backend/site/events.js` và `e2e/events.e2e.cjs`.
- `/ho-so?muc=badges` hiển thị 16 huy hiệu, danh hiệu của 34 trò và mốc mở vật phẩm. Có thể ghim một huy hiệu đã mở lên hồ sơ.
- Mỗi ngày có 3 nhiệm vụ, mỗi nhiệm vụ 1 sao và thưởng trọn bộ 1 sao. Mỗi tuần có 3 nhiệm vụ, mỗi nhiệm vụ 2 sao và thưởng trọn bộ 3 sao. Ngày mới bắt đầu lúc 0 giờ Việt Nam, tuần mới bắt đầu vào thứ Hai. Máy chủ chốt thưởng khi tải trang chủ hoặc hồ sơ của mình (`backend/site/missions.js`).
- `/thu-thach`: mỗi ngày một thế cờ chiếu hết sau 2 nước, một bàn Lật ảnh, một lượt Nối từ 90 giây, một bàn Dò mìn không cần đoán, một đề Sudoku, một tranh số 10×10, một bảng ô chữ và một bàn Rót nước 7 màu. Ba đề cuối mở được từ màn hình bắt đầu của game; kho từ ô chữ ở `frontend/src/games/crossword/daily.mjs`. Mở thẳng từ link thì trang hỏi lại trước khi tính giờ. Ai cũng cùng đề, mỗi người một lượt, đổi đề lúc 0 giờ giờ Việt Nam. Máy chủ giữ đáp án và chấm. Thế cờ nằm trong `backend/site/daily-mates.json`.
- `/duoi-hinh-bat-chu`: Đuổi hình bắt chữ 240 câu với Vượt ải, Tính giờ và phòng online 2–8 người, thêm 5 câu chung mỗi ngày ở `/thu-thach/rebus` (`backend/site/daily.js`). Câu đố ở `frontend/src/games/rebus/puzzles.mjs`, chỉ thêm câu mới vào cuối mỗi bậc để không lệch tiến trình đã lưu. Hình nằm sẵn trong `art.mjs` (Fluent Emoji Flat của Microsoft, giấy phép MIT); dùng hình mới thì chạy lại `frontend/scripts/rebus-art.mjs`. Luật ở `rules.mjs` cùng thư mục, phòng ở `backend/games/rebus/rebus.js`: máy chủ giữ đáp án và chấm điểm. Kiểm thử bằng `node --test frontend/src/games/rebus/rules.test.mjs backend/games/rebus/rebus.test.js`.
- `/doan-tu`: Đoán từ với bốn cấp Mầm, Chồi, Lá, Cổ thụ. Luật ở `frontend/src/games/guess/rules.mjs`, danh sách từ và gợi ý ở `words.mjs` cùng thư mục. Từ hôm nay do `backend/site/daily.js` chọn và chấm; Chơi tự do chạy hẳn trên trình duyệt. Kiểm thử bằng `node --test frontend/src/games/guess/rules.test.mjs`.
- `/keo-co`: Kéo co, bấm theo nhịp (có nhịp đôi, nhịp giữ, Bung sức), đấu máy ba mức, Giải làng 5 đội, hai người cùng máy hoặc phòng online 2–8 người (`?phong=<mã>`), thắng trước 2 hiệp. Bốn sân: đất, cát, bùn, băng (`grounds` trong `rules.mjs`), mỗi sân đếm trận thắng riêng, phòng online do chủ phòng chọn, Giải làng luôn ở sân đất. Máy chủ (`backend/games/tug/tug.js`) chỉ giữ giờ bắt đầu hiệp và kết quả từng nhịp, khăn và người thắng được tính lại bằng `online.mjs`. Từng nhịp do trình duyệt tự chấm nên không chặn được hết gian lận. Luật và độ khó ở `frontend/src/games/tug/rules.mjs`. Kiểm thử bằng `node --test frontend/src/games/tug/*.test.mjs backend/games/tug/tug.test.js`.
- `/ban-ga`: Bắn gà vũ trụ 1–2 người: một mình, cùng máy hoặc phòng online (`?phong=<mã>`), Chiến dịch 25 đợt qua năm vùng, Vô tận hoặc Tuần này, ba độ khó. Xưởng tàu dùng đùi gà nâng cấp tàu, lưu trên thiết bị và không dùng khi chơi online. Ván online chạy trên máy chủ phòng và nối thẳng giữa hai trình duyệt như Đặt bom (`frontend/src/games/bomb/net.js`), đồng bộ ở `online.mjs`; `backend/games/chicken/chicken.js` giữ phòng, hộp thư và điểm. Chủ phòng tải lại trang thì chơi tiếp ván đang dở, vắng quá 12 giây thì trận dừng và không ghi điểm. Máy chủ chỉ loại điểm vượt trần hoặc qua đợt quá nhanh nên không chặn được hết gian lận. Luật ở `frontend/src/games/chicken/rules.mjs`, ván một mình được lưu để chơi tiếp. Kiểm thử bằng `node --test frontend/src/games/chicken/*.test.mjs backend/games/chicken/chicken.test.js`. Luật tuần (`WEEKLY`) chọn theo `frontend/src/weekly.mjs`, không ghi vào bảng xếp hạng; phòng online cũng chọn được.
- `/golf-mini`: Golf mini, đấu máy ba mức, chơi đơn phá kỷ lục hoặc 2–4 người cùng máy. Có 8 sân (Đồng cỏ, Sa mạc, Băng tuyết, Biển đảo, Núi lửa, Vũ trụ, Hội An, Hạ Long), mỗi sân 9 hố, thêm sân Ngẫu nhiên trộn cả 72 hố; mỗi vòng 9 hoặc 3 hố. Dữ liệu hố ở `frontend/src/games/golf/courses.mjs`, màu sắc và trang trí ở `themes.mjs`, vật lý và máy tìm đường ở `rules.mjs`. Thêm hố mới thì chạy `node --test frontend/src/games/golf/rules.test.mjs`, trong đó có phần đánh thử từng hố để chắc chắn vào lỗ được. Sân dựng 3D bằng Three.js trong `frontend/src/games/golf/scene.mjs`, màn hình dọc tự xoay sân; máy không có WebGL dùng sân phẳng trong `Course.jsx`. Tự vẽ hố (`own.mjs`, bảng vẽ chung `frontend/src/ui/Maker.jsx`): đánh vào lỗ được thì có link `?ho=<mã>` để đố bạn, máy chủ không lưu gì. Hố đã đánh vào lỗ cũng chọn được khi chơi 2–4 người cùng máy.
- `/bida-8-bong`: Bida 8 bóng, 9 bóng hoặc carom (tự do, 1 băng, 3 băng; luật ở `carom.mjs`), đấu máy ba mức, hai người cùng máy, luyện tập hoặc phòng online (`?phong=<mã>`). Luật theo 8 bóng quốc tế: phá bóng phải hợp lệ, lỗi khi phá thì đặt bi cái sau vạch, chọn được gọi lỗ cho mọi cú hoặc chỉ bi 8. Bàn mặc định là 3D (`scene.mjs` bằng Three.js, chỉ vẽ theo trạng thái ván), chọn được bàn 2D ở màn hình bắt đầu và tự về 2D khi máy không có WebGL. Luật và vật lý ở `frontend/src/games/bida/rules.mjs`, máy chủ chạy lại từng cú đánh ở `backend/games/bida/bida.js`. Ván đấu máy và ván online được ghi vào hồ sơ. Rời phòng khi ván đã có cú đánh thì thua, trừ khi đối thủ mất kết nối quá 90 giây. Kiểm thử bằng `node --test frontend/src/games/bida/rules.test.mjs backend/games/bida/bida.test.js` và `node e2e/bida.e2e.cjs`.
- `/bowling`: Bowling 3D, một mình phá kỷ lục, đấu máy ba mức, 2–4 người cùng máy, 12 thử thách dọn ky, dọn ky lẻ ba mạng hoặc phòng online 2–4 người (`?phong=<mã>`). Ván dài 10, 5 hoặc 3 lượt, tính điểm strike và spare như luật thật. Luật, vật lý bóng và ky, máy ném ở `frontend/src/games/bowling/rules.mjs`, cảnh Three.js ở `scene.mjs`. Ném bằng cách cầm bóng kéo lùi rồi vung lên, `swing.mjs` đổi đường tay thành hướng, lực và độ xoáy; thanh trượt, nút giữ và bàn phím vẫn dùng được. Trình duyệt chỉ gửi chỗ đứng, hướng, lực và độ xoáy, `backend/games/bowling/bowling.js` cho bóng lăn lại để tính điểm; quá 45 giây mất lần ném, bỏ lỡ 3 lần liền thì mất ghế, rời giữa ván tính thua và những người khác chơi tiếp. Ván một mình được chấm lại rồi ghi vào `bowling_records`. Máy chủ không biết ai ngắm hộ, nên không chặn được phần mềm tự ngắm. Kiểm thử bằng `node --test frontend/src/games/bowling/rules.test.mjs frontend/src/games/bowling/swing.test.mjs backend/games/bowling/bowling.test.js` và `node e2e/bowling.e2e.cjs` (Playwright, Chrome).
- `/ai-la-gian-diep`: Ai là gián điệp cho 3–15 người, chuyền một máy, mỗi người một máy nói ngoài đời, hoặc chat online (`?phong=<mã>`, mã 6 số). Chọn chủ đề hoặc tự nhập cặp từ, 1–4 gián điệp, có thể thêm Kẻ trắng. Luật ở `frontend/src/games/spy/rules.mjs`, phòng ở `backend/games/spy/spy.js`, giữ 24 giờ từ lần thay đổi cuối. Trò này không tính điểm xếp hạng. Kiểm thử bằng `node --test frontend/src/games/spy/rules.test.mjs` và `node e2e/spy.e2e.cjs`.
- `/ve-hinh-doan-chu`: Vẽ hình đoán chữ, chơi chung một máy 5 tranh hoặc phòng online 2–12 người (`?phong=<mã>`, mã 8 số). Mỗi lượt vẽ 60 giây. Từ cần vẽ ở `frontend/src/games/paint/prompts.mjs`, bảng vẽ ở `Sketch.jsx` cùng thư mục. Phòng dùng chung `backend/games/wordshow/wordshow.js` và `frontend/src/games/guess/Online.jsx` với chế độ Vẽ và đoán của Đoán từ. Kiểm thử bằng `node --test backend/games/wordshow/wordshow.test.js` và `node e2e/paint.e2e.cjs`.
- `/chem-hoa-qua`: Chém hoa quả: một người với Cổ điển (3 mạng), Siêu tốc (60 giây) và Thư giãn (90 giây, không bom), hoặc đấu 60 giây với máy hay hai người chung màn hình cảm ứng. Luật ở `frontend/src/games/fruit/rules.mjs`, phần vẽ ở `board.js` cùng thư mục. Kỷ lục lưu trên trình duyệt theo từng chế độ. Kiểm thử bằng `node --test frontend/src/games/fruit/rules.test.mjs` và `node e2e/fruit.e2e.cjs`.
- `/ma-soi`: Ma sói 5–50 người với Cổ điển, Mở rộng, Tùy chỉnh, Chơi nhanh, Quản trò thủ công, và Một đêm cho 3–10 người. Chơi một mình với máy, chuyền một máy hoặc phòng online (chủ phòng thêm được máy) (`?phong=<mã>`) có chat, mic theo lượt. Luật ở `frontend/src/games/wolves/rules.mjs`, phòng ở `backend/games/wolves/wolves.js`. Kiểm thử bằng `node --test frontend/src/games/wolves/rules.test.mjs backend/games/wolves/wolves.test.js` và `node e2e/wolves.e2e.cjs`.
- `/cau-ca-thu-gian`: Câu cá 24 loài ở 4 vùng nước. Câu tự do có mở vùng theo bộ sưu tập, thời tiết, kéo dây với cá hiếm và 3 nhiệm vụ mỗi ngày. Thi online 2–8 người trong 90 giây dùng trang bị chung, không kéo dây. Luật ở `frontend/src/games/fishing/rules.mjs`, phòng ở `backend/games/fishing/fishing.js`. Kiểm thử bằng `node --test frontend/src/games/fishing/rules.test.mjs backend/games/fishing/fishing.test.js` và `node e2e/fishing.e2e.cjs`.
- `/thu-thanh`: Thủ thành 1–4 người, nhiều bản đồ, ba độ khó và chế độ vô tận. Luật ở `frontend/src/games/tower/rules.mjs`, phòng ở `backend/games/tower/tower.js`. Kiểm thử bằng `node --test frontend/src/games/tower/rules.test.mjs backend/games/tower/tower.test.js` và `node e2e/tower.e2e.cjs`. Ba boss luân phiên và thử thách Tuần này (`weeklyRules`, `weekGame`), chơi một mình hoặc mở phòng.
- `/quan-ly-khach-san`: Quản lý khách sạn 7 chế độ (Khởi nghiệp 10 màn, Đấu máy, Sinh tồn, Đấu đội, Săn khách VIP, Đoàn khách lớn, Tự do). Bốn chế độ từ Sinh tồn đến Đoàn khách lớn chơi online 2–4 người (`?phong=<mã>`), máy lấp chỗ trống ở Đấu đội và Săn khách VIP. Luật ở `frontend/src/games/hotel/rules.mjs`, phòng ở `backend/games/hotel/hotel.js`. Kiểm thử bằng `node --test frontend/src/games/hotel/rules.test.mjs backend/games/hotel/hotel.test.js` và `node e2e/hotel.e2e.cjs` sau khi build. Chơi một mình có bốn mùa và sự kiện; phòng online thì chủ phòng chọn mùa.
- `/nha-hang-toc-do`: Nhà hàng 5 quán, mỗi món một công thức, 3 loại ca, đơn đồ uống và khách VIP. Nấu một mình hoặc chung bếp online tới 4 người. Luật ở `frontend/src/games/kitchen/rules.mjs`, phòng ở `backend/games/kitchen/kitchen.js`. Kiểm thử bằng `node --test frontend/src/games/kitchen/rules.test.mjs backend/games/kitchen/kitchen.test.js` và `node e2e/kitchen.e2e.cjs`.
- `/quan-ly-sieu-thi`: Siêu thị tự lưu theo cookie của chủ tiệm, tối đa 3 người hỗ trợ qua `?shop=` và mã 6 số. Người có mã dùng chung ngân quỹ. Kiểm thử bằng `node --test backend/games/market/market.test.js` và `node e2e/market.e2e.cjs` (Playwright, Chrome). Mùa đổi sau 3 ngày bán, có sự kiện và khách đặc biệt (`seasons`, `guests` trong `rules.mjs`).
- `/sinh-ton-dao-hoang`: Một đảo lưu theo cookie chủ đảo, chia sẻ qua `?dao=` và mã 6 số. Tối đa 10 người cùng chơi. Thời gian mô phỏng dừng sau 8 giây không có người hoạt động. Kiểm thử bằng `node --test backend/games/island/island.test.js` và `node e2e/island.e2e.cjs` (Playwright, Chrome).
- `/nong-trai-vui-ve`: Trại lưu ở bảng `farms` theo cookie khách; mã khôi phục bí mật mở lại trại ở máy khác (bảng `farm_links`). Giá, thời gian và kinh nghiệm ở `frontend/src/games/farm/rules.mjs`. Chủ trại và tối đa 7 khách tưới giúp qua mã 6 số hoặc liên kết `?trai=`. Kiểm thử bằng `node --test backend/games/farm/farm.test.js` và `node e2e/farm.e2e.cjs` (Playwright, Chrome). Mùa theo tuần, sự kiện theo ngày Việt Nam và ba đơn hàng mỗi ngày (`season`, `happening`, `orders`).
- `/to-mau-theo-so`: Tô màu theo số, một người (thư giãn, đua giờ, ba trái tim, tranh hôm nay, đấu máy, ảnh của bạn), cùng máy 2–4 người, hoặc phòng 2–4 người (`?phong=<mã>`) với ba kiểu Tranh ô, Đua tranh, Hợp tác. Luật ở `frontend/src/games/color/rules.mjs`, tranh ở `pictures.mjs` cùng thư mục, phòng ở `backend/games/color/color.js`. Ảnh của bạn chỉ xử lý trên trình duyệt. Kiểm thử bằng `node --test frontend/src/games/color/rules.test.mjs backend/games/color/color.test.js` và `node e2e/color.e2e.cjs`.
- `/chim-canh-cut-day-nhau`: Chim cánh cụt đẩy nhau, đấu máy hoặc phòng 2–16 người (`?phong=<mã>`). Mọi người chốt hướng rồi cùng lao, băng tan dần. Năm sân: Băng tròn, Lỗ băng, Cột băng, Băng nứt, Băng trôi; ô sắp vỡ và hướng trôi nằm sẵn trong ván nên máy chủ và màn hình tính giống nhau. Luật ở `frontend/src/games/penguin/rules.mjs`, phòng ở `backend/games/penguin/penguin.js`; bỏ trận tính thua, chủ phòng vắng quá 45 giây thì chuyển quyền. Kiểm thử bằng `node --test backend/games/penguin/penguin.test.js` và `node e2e/penguin.e2e.cjs`.
- `/dai-hoi-mini-game`: Đại hội mini game, chuỗi 3, 5 hoặc 8 trò ngắn chọn từ 8 trò. Đấu máy, chung máy 2 người hoặc phòng online 2–30 người (`?phong=<mã>`). Online chấm theo thời điểm người chơi bấm, nhận lệnh trễ tối đa 1,5 giây. Luật ở `frontend/src/games/festival/rules.mjs`, API ở `backend/games/festival/festival.js`.
- `/cau-long-sieu-cap`: Cầu lông đánh đơn hoặc đánh đôi. Đấu máy ba mức, chung máy, luyện tập hoặc phòng online (`?phong=<mã>`). Có gió, mưa, tuyết đổi đường cầu (`frontend/src/climate.mjs`, dùng chung với Bóng đá đầu to). Một ván hoặc 3 ván thắng 2, mỗi ván 5, 11 hoặc 21 điểm, hơn 2 điểm mới thắng, chạm trần khi thêm 9 điểm. Giao cầu theo luật BWF: điểm chẵn giao ô phải, điểm lẻ giao ô trái, chéo sân. Người chơi tự chạy và tự giao cầu, chỉ cần chọn cú đánh đúng nhịp. Luật ở `frontend/src/games/badminton/rules.mjs`, phòng ở `backend/games/badminton/badminton.js`. Kiểm thử bằng `node --test backend/games/badminton/badminton.test.js` và `node e2e/badminton.e2e.cjs` (Playwright, Chrome).
- `/rut-go`: Rút gỗ 3D, tháp 15 tầng 45 thanh (18 tầng từ 5 người, 21 tầng từ 9 người). Chơi một mình, đấu máy ba mức, 2–12 người chung máy hoặc phòng online (`?phong=<mã>`). Chỉ rút dưới tầng đủ cao nhất, đặt lại lên đỉnh, ai làm đổ thì thua. Luật ở `frontend/src/games/timber/rules.mjs`, phòng ở `backend/games/timber/timber.js`. Kiểm thử bằng `node --test backend/games/timber/timber.test.js` và `node e2e/timber.e2e.cjs` (Playwright, Chrome).
- `/hai-tac-san-kho-bau`: Hải tặc săn kho báu 3D với 7 chế độ, bốn chế độ chơi được online 2–20 người (`?phong=<mã>`), chỗ trống có máy bù. Phiêu lưu và Thế giới tự do tự lưu chuyến đi. Vàng và xưởng tàu lưu trên trình duyệt theo tài khoản, không dùng khi chơi online. Cần WebGL 2. Luật ở `frontend/src/games/pirates/rules.mjs`, phòng ở `backend/games/pirates/pirates.js`. Kiểm thử bằng `node --test backend/games/pirates/pirates.test.js` và `node e2e/pirates.e2e.cjs` (Playwright, Chrome).
- `/thu-phuc-thu-cung`: Thu phục 12 loài thú qua 4 vùng, huấn luyện, tiến hóa và đấu thủ lĩnh. Online có Đấu tay đôi và Săn thủ lĩnh 2–10 người (`?phong=<mã>`), mọi thú cùng cấp 6. Tiến trình phiêu lưu lưu trên trình duyệt theo tài khoản. Luật ở `frontend/src/games/pets/rules.mjs`, phòng ở `backend/games/pets/pets.js`. Kiểm thử bằng `node --test backend/games/pets/pets.test.js` và `node e2e/pets.e2e.cjs` (Playwright, Chrome).
- `/lo-to`: Lô tô 1–30 người. Đấu máy, tự chơi, gọi số cho vé giấy hoặc phòng online (`?phong=<mã>`). Máy chủ tính số đã gọi theo thời gian, không gửi trước số sắp gọi và tự dò vé khi có người hô Kinh. Chỉ tính thắng thua, không cược tiền. Giọng gọi dùng giọng tiếng Việt có sẵn trên thiết bị. Luật ở `frontend/src/games/loto/rules.mjs`, câu hô ở `calls.mjs`, phòng ở `backend/games/loto/loto.js`. Kiểm thử bằng `node --test frontend/src/games/loto/rules.test.mjs backend/games/loto/loto.test.js` và `node e2e/loto.e2e.cjs` (Playwright, Chrome).
- `/canh-sat-bat-cuop`: Rượt đuổi trong thành phố 3D, chơi với máy hoặc 2–20 người online. Dùng WASD, phím mũi tên hoặc cần cảm ứng để di chuyển, Shift để tăng tốc. Cần WebGL 2. Kiểm thử bằng `node --test backend/games/chase/chase.test.js` và `node e2e/chase.e2e.cjs` (Playwright, Chrome).
- `/dau-truong-nguoi-que`: Đấu đơn, đấu đội hoặc sinh tồn, 2–8 đấu sĩ. Chơi với máy, 2 người chung bàn phím hoặc online. Người 1 dùng A/D/W/F/G, người 2 dùng ←/→/↑/K/L. Kiểm thử bằng `node --test backend/games/stick/stick.test.js` và `node e2e/stick.e2e.cjs` (Playwright, Chrome).
- `/gap-thu-bong-3d`: Gắp thú bông 3D với 7 chế độ (Cổ điển, Tự do, Siêu tốc, Săn thú hiếm, Đấu máy, Chung thiết bị 2–8 người, Online 2–8 người qua `?phong=<mã>`), 48 mẫu thú và bộ sưu tập. Móc đung đưa theo độ khó. Luật ở `frontend/src/games/claw/rules.mjs`, phòng ở `backend/games/claw/claw.js`; máy chủ quyết định thú gắp được từ điểm thả, mỗi lượt ngắm 25 giây. Bộ sưu tập và kỷ lục lưu trên trình duyệt. Cần WebGL 2. Kiểm thử bằng `node --test backend/games/claw/claw.test.js frontend/src/games/claw/rules.test.mjs` và `node e2e/claw.e2e.cjs` (Playwright, Chrome).
- `/dua-xe-dia-hinh`: Đua xe địa hình 2D với 7 chế độ (Phiêu lưu 12 màn, Đấu máy, Sinh tồn, Đấu đội, Săn xu, Biểu diễn nhào lộn, Tự do), 5 loại xe và nâng cấp. Năm chế độ giữa chơi được online 2–12 người, phòng dưới 4 xe được bổ sung máy. Trình duyệt chạy xe của mình rồi gửi chuỗi phím, máy chủ chạy lại bằng cùng `rules.mjs` nên không nhận vị trí tự khai. Xu và xe lưu trên trình duyệt. Kiểm thử bằng `node --test backend/games/moto/moto.test.js frontend/src/games/moto/rules.test.mjs frontend/src/games/moto/engine.test.mjs` và `node e2e/moto.e2e.cjs` (Playwright, Chrome).
- `/vuot-chuong-ngai-vat-3d`: Ba vòng đua loại trực tiếp, đấu máy hoặc phòng 2–30 người. Mỗi trận bốc ngẫu nhiên ba trong bảy đường (`pickMap` trong `rules.mjs`, máy chủ chọn nên cả phòng chạy cùng đường). Dùng A/D hoặc phím mũi tên để đổi làn, Space để nhảy. Cần WebGL 2. Bỏ trận và chủ phòng vắng xử lý như Chim cánh cụt. Kiểm thử bằng `node --test backend/games/dash/dash.test.js` và `node e2e/dash.e2e.cjs` (Playwright, Chrome). Tự vẽ đường (`own.mjs`): chạy tới đích được thì có link `?duong=<mã>` kèm thời gian người vẽ. Phòng online chọn được đường này: phòng giữ mã, cả phòng chạy một vòng, ai về trước thắng.
- `/dua-xe-mini-3d`: Đua xe 3D, đấu máy hoặc online tới 8 người. Luật ở `frontend/src/games/racing/rules.mjs`, phòng ở `backend/games/race/race.js`. Kiểm thử bằng `node --test frontend/src/games/racing/rules.test.mjs backend/games/race/race.test.js` và `node e2e/race.e2e.cjs`. Tự vẽ đường trên lưới 8×7 (`own.mjs`): chạy tới đích được thì có link `?duong=<mã>` kèm thời gian người vẽ; đường này không tính sao. Phòng online chọn được đường tự vẽ: phòng giữ mã, máy chủ kiểm tra bằng `lay` rồi gửi lại cho mọi người.
- `/sinh-ton-zombie`: Sinh tồn Zombie 1–4 người với 6 bản đồ và ba độ khó. Luật ở `frontend/src/games/zombie/rules.mjs`, phòng ở `backend/games/zombie/zombie.js`. Kiểm thử bằng `node --test frontend/src/games/zombie/rules.test.mjs backend/games/zombie/zombie.test.js` và `node e2e/zombie.e2e.cjs`. Năm trùm luân phiên và thử thách Tuần này (`weeklyRules`, `weekGame`), chơi một mình hoặc mở phòng.
- `/bong-da-dau-to`: Bóng đá đầu to 4 sân, 4 cầu thủ, đấu máy, Cúp 3 vòng, cùng máy hoặc online 2 người, hòa thì bàn thắng vàng hoặc luân lưu, chọn được gió, mưa, tuyết. Luật ở `frontend/src/games/headers/rules.mjs`, phòng ở `backend/games/football/football.js`. Kiểm thử bằng `node --test frontend/src/games/headers/rules.test.mjs backend/games/football/football.test.js` và `node e2e/football.e2e.cjs`.
- `/ca-lon-nuot-ca-be`: Cá lớn nuốt cá bé 5 vùng biển, Sinh tồn, Vô tận có cá voi sát thủ, hoặc thi online 2–20 người. Luật ở `frontend/src/games/ocean/rules.mjs`, phòng ở `backend/games/ocean/ocean.js`. Kiểm thử bằng `node --test frontend/src/games/ocean/rules.test.mjs backend/games/ocean/ocean.test.js` và `node e2e/ocean.e2e.cjs`.
- `/xep-gach`: Xếp gạch nhiều chế độ, đấu máy và online 2 người. Luật ở `frontend/src/games/blocks/rules.mjs`, phòng ở `backend/games/blocks/blocks.js`. Kiểm thử bằng `node --test frontend/src/games/blocks/rules.test.mjs backend/games/blocks/blocks.test.js` và `node e2e/blocks.e2e.cjs`.
- `/dao-vang`: Đào vàng một người, Phiêu lưu 8 màn hoặc Vô tận, có chuột, TNT và cửa hàng. Luật ở `frontend/src/games/miner/rules.mjs`. Kiểm thử bằng `node --test frontend/src/games/miner/rules.test.mjs` và `node e2e/miner.e2e.cjs`.
- `/tha-trai-cay`: Thả trái cây 11 cấp, 3 loại hộp, 2 vật phẩm, thử thách 80 lần thả mỗi ngày và đấu online 2 người trong 120 giây (`?phong=<mã>`). Luật ở `frontend/src/games/orchard/rules.mjs`, phòng ở `backend/games/orchard/orchard.js`. Trình duyệt chỉ gửi thao tác, máy chủ chạy lại bằng cùng hàm `run` để tính điểm, nên `rules.mjs` chỉ dùng phép tính cho kết quả giống nhau trên mọi trình duyệt (không dùng `Math.hypot`, `Math.sin`). Kiểm thử bằng `node --test frontend/src/games/orchard/rules.test.mjs backend/games/orchard/orchard.test.js` và `node e2e/orchard.e2e.cjs`.
- Các phòng của 10 trò online ở trên dùng chung `backend/site/rooms.js` (giữ ghế, ghi kết quả một lần). Trình duyệt tự chạy tiếp ván giữa hai lần nhận, máy chủ chỉ ghi khi thao tác thay đổi. Kiểm thử bằng `node --test backend/site/rooms.test.js`. Đồ mở khóa lưu trên trình duyệt nên không dùng làm lợi thế online: phòng đua xe và cá lớn mở sẵn mọi xe, mọi loài; phòng bếp luôn dùng bếp cấp 1; thi câu cá dùng trang bị chung.
- `/ban-cung`: Bắn cung 3D, Sự nghiệp 10 chặng, đấu máy ba mức, tính điểm một mình, hai người cùng máy hoặc phòng online (`?phong=<mã>`). Bốn cự ly 18 m, 50 m, 70 m, bia chạy; đấu hiệp kiểu Olympic hoặc cộng điểm 15 mũi. Luật, gió và máy ở `frontend/src/games/archery/rules.mjs`, cảnh Three.js ở `scene.mjs`. Trình duyệt chỉ gửi điểm ngắm, lực và giờ thả, `backend/games/archery/archery.js` tự tính điểm; quá 35 giây tính trượt, bỏ lỡ 3 mũi liền thì thua. Máy chủ không biết ai ngắm hộ, nên không chặn được phần mềm tự ngắm. Kiểm thử bằng `node --test frontend/src/games/archery/rules.test.mjs backend/games/archery/archery.test.js`. Phòng online có 1 – 1 hoặc 2 – 2, chỗ trống do máy bắn. Điểm chế độ Tính điểm được máy chủ chấm lại rồi lên bảng Kỷ lục chung.
- `/dat-bom`: Đặt bom với Đấu máy, Đội 2–2, Phiêu lưu 10 màn có quái, cùng máy và online. Phòng online chọn Đội 2–2 thì mỗi người tự đổi đội, máy lấp chỗ trống, đủ 4 người thì chủ phòng xếp lại đội được; ván chỉ tính là thắng người khi cả hai đội đều có người thật. Mỗi bản đồ một luật: cổng dịch chuyển, băng trơn, dung nham, dòng nước đẩy bom, thùng ma. Luật ở `frontend/src/games/bomb/rules.mjs`. Kiểm thử phòng Đội 2–2 bằng `node e2e/team.e2e.cjs` (gồm cả Đấu đội của Rắn săn mồi).
- `/tien-len`: Tiến lên miền Nam, Tiến lên miền Bắc và Sâm lốc, 2–4 người. Có thêm Phỏm (luật và máy ở `phom.mjs`), cũng chơi được online. Đấu máy ba mức hoặc phòng online (`?phong=<mã>`), thiếu người thì máy ngồi vào chỗ trống. Tính Nhất nhì ba bét hoặc Đếm lá, bật tắt Chặt chồng và Tới trắng, lưu trận đấu máy đang dở trên trình duyệt. Về nhất tính là thắng, còn lại là thua. Ở phòng, máy chủ giữ bài và chỉ gửi bài của chính người xem (`seatView`), kiểm tra từng nước, tự đi thay khi hết giờ (15, 30 hoặc 60 giây) hoặc khi người chơi vắng lâu; mỗi yêu cầu đi thay nhiều nhất một nước. Luật ở `frontend/src/games/tienlen/rules.mjs`, máy ở `bot.mjs` chỉ nhận phần nhìn thấy từ `viewOf`, phòng ở `backend/games/tienlen/tienlen.js`. Kiểm thử bằng `node --test frontend/src/games/tienlen/rules.test.mjs backend/games/tienlen/tienlen.test.js`, `node e2e/tienlen.e2e.cjs` và `node e2e/tienlen-online.e2e.cjs`.
- `/do-min`: Dò mìn ba mức hoặc tự chọn cỡ, ô vuông hoặc ô lục giác, bàn không cần đoán hoặc cổ điển, có gợi ý. `/sudoku`: bàn 9×9, 6×6 và Sudoku X.
- `/2048`: Cổ điển, Bàn 5×5, 3 phút và Đếm lượt. `/noi-hinh`: Tự do với 5 kiểu bàn, hoặc Qua màn 25 màn có dồn hình, hình khóa, hình băng.
- `/giai-ma-can-phong`: Giải mã căn phòng, bốn phòng vẽ SVG, ba độ khó, tám loại khóa, chơi một mình, phòng chung mỗi ngày hoặc phòng online 2–8 người. Luật ở `frontend/src/games/escape/rules.mjs`, nội dung phòng ở `themes.mjs`: mỗi hạt giống sinh ra một phòng luôn giải được, `view` chỉ trả về những gì người chơi đã tìm ra. Phòng online do `backend/games/escape/escape.js` giữ hạt giống và tự kiểm tra đáp án. Kiểm thử bằng `node --test frontend/src/games/escape/rules.test.mjs backend/games/escape/escape.test.js` và `node e2e/escape.e2e.cjs`.
- `/day-thung-vao-kho`: Đẩy thùng vào kho 30 màn, ba độ khó, một mình hoặc hai người cùng máy (mỗi người chỉ đẩy thùng màu mình). Chế độ Tự vẽ màn (`Maker.jsx`, `draft.mjs`): giải thử được thì có link `?man=<mã>` để đố bạn, cả màn nằm trong link nên máy chủ không lưu gì. Luật ở `frontend/src/games/sokoban/rules.mjs`, bản đồ ở `levels.mjs`, lời giải mẫu để kiểm thử ở `solutions.mjs`. Trình duyệt tự báo kết quả. Kiểm thử bằng `node --test frontend/src/games/sokoban/rules.test.mjs` và `node e2e/sokoban.e2e.cjs`.
- `/lat-anh`: Một mình, Đấu máy ba mức hoặc Cùng máy, có thẻ đặc biệt (`duelRules.mjs`). Lật cặp đôi hoặc bộ ba; máy chủ lưu bàn bộ ba n hình với cỡ 300 + n để xếp hạng riêng (`/memory/ranking/306`).
- `/ban-bi`: thêm Màn mỗi ngày, tạo từ ngày bằng `dailyLevel` trong `levels.mjs`. Chọn được bộ 9, 11 hoặc 13 viên; bộ 13 là luật Ringer. `/ran-san-moi`: thêm Đấu đội (đấu máy hoặc online) và Giữ vương miện (chỉ đấu máy). Phòng Đấu đội online cần ít nhất 2 người, mỗi đội tối đa 4 người, đổi đội ở phòng chờ; máy chủ cộng điểm đội, kể cả điểm của người đã rời. Điểm Đấu đội online tính vào bảng xếp hạng chung và bảng Online, không có bảng riêng. Bốn sân đấu: trống, đá, băng, cổng dịch chuyển, nằm ở `frontend/src/games/snake/maps.mjs` và máy chủ dùng chung. Kiểm thử bằng `node e2e/team.e2e.cjs`.
- Kết quả Dò mìn, 2048 và Nối hình do trình duyệt báo lên, máy chủ không chơi lại được ván nên không chặn được hết gian lận.
- `/o-an-quan`: Ô ăn quan, đấu máy ba mức, cùng máy, hoặc phòng online (mã 6 số, link mời, tìm trận), bàn 2, 3 hoặc 4 người. Bàn 3–4 người có ai rời thì máy đi thay. Chỉ ván online giữa hai người chơi khác nhau mới vào bảng xếp hạng; rời giữa ván hoặc để đối thủ chờ quá 2 phút rồi bị nhận thắng thì tính thua. Phòng ở `backend/games/mandarin/mandarin.js`, máy chủ tự kiểm từng nước. Kiểm thử phòng 3 người bằng `node e2e/mandarin.e2e.cjs`. Luật và máy ở `frontend/src/games/mandarin/rules.mjs`; `play` ghi từng bước để `Board.jsx` diễn lại. Kiểm thử bằng `node --test frontend/src/games/mandarin/rules.test.mjs backend/games/mandarin/mandarin.test.js`.
- `/ban-be`: kết bạn bằng mã 6 số hoặc tên hiển thị, xem ai đang online, tỉ số đối đầu và rủ vào phòng bằng một nút. Mã người chơi thật không bao giờ được gửi ra trình duyệt, vì mã của khách chính là giá trị cookie nhận diện.
- `/dem-hoi`: chủ hội chọn 3 đến 5 trò. Ván đầu tiên của mỗi bàn được cộng điểm, hết các vòng thì trao giải.
- `frontend/src/bots.mjs` khai báo nhân vật máy và lời thoại; `frontend/src/feel.js` lo rung và hiệu ứng lớn.

Kiểm thử bằng `node --test backend/site/hub.test.js backend/site/mates.test.js` và `node --test frontend/src/site.test.mjs`.

## Sảnh chơi chung

Trang chủ có khung "Chơi cùng mọi người", mã nằm trong `frontend/src/lounge/` và `backend/site/lounge.js`.

- **Tìm trận** ghép với phòng công khai đang chờ của trò đã chọn. Chưa có phòng nào thì mở phòng công khai mới.
- **Phòng chờ** và **Đang diễn ra** liệt kê phòng của cả 6 trò. Phòng riêng chỉ hiện trò và số người, không gửi mã hay tên chủ phòng ra ngoài.
- Nút **Xem** chỉ có ở Nối từ và Cờ cá ngựa vì các trò khác chưa có chế độ khán giả.
- Trang Bạn bè tìm người theo tên hoặc mã 6 số, và gợi ý người đã chơi cùng.

## Hướng dẫn chơi và bảng xếp hạng chung

- `/huong-dan` liệt kê các trò theo nhóm, `/huong-dan/<trò>` là trang luật của từng trò. Nội dung nằm trong `frontend/src/hall/guides.jsx`; đổi luật một trò thì sửa cả ở đây.
- Nút Cách chơi trong từng trò mở cùng nội dung đó ngay trong ván (`frontend/src/hall/HowToPlay.jsx`).
- `/bang-xep-hang` có ba mục: Điểm (tuần này hoặc tất cả, Cờ vua và Cờ tướng dùng Elo ở mục tất cả), Cấp độ từng trò và Kỷ lục. Tuần mới bắt đầu lúc 0 giờ thứ Hai, giờ Việt Nam.
- `backend/site/hall.js` chỉ đọc bảng kết quả của các trò, không lưu gì thêm. Ván hai người cùng máy không được tính. Mức kinh nghiệm nằm trong `frontend/src/hall/levels.mjs`.

Kiểm thử bằng `node --test backend/site/hall.test.js`.

## Cờ caro

Mở `/co-caro`. X đi trước trên bàn 15 × 15, bên nào có ít nhất 5 quân liên tiếp theo hàng ngang, dọc hoặc chéo sẽ thắng, kể cả khi bị chặn hai đầu. Có thể bật luật Chặn hai đầu: đúng 5 quân bị chặn cả hai đầu thì chưa thắng. Luật Renju: X đi trước nhưng bị cấm ba-ba, bốn-bốn và sáu quân trở lên; O không bị cấm. Chế độ Cờ thế có 30 thế "thắng trong 3 nước" (`puzzle.mjs`, `puzzles.mjs`, `PuzzleGame.jsx`): mỗi nước phải tạo bốn quân ép O chặn.

- Đấu máy có ba mức Dễ, Trung bình và Khó. Độ khó được lưu trên trình duyệt. Cùng máy cho phép hai người chơi luân phiên.
- Mức Khó nằm trong `frontend/src/games/caro/hard.mjs`. Máy chủ đi lại ván để kiểm tra kết quả, nên máy phải ra cùng một nước với cùng seed: giới hạn bằng số nút, không bằng thời gian.
- Trên màn hình cảm ứng, chạm lần đầu để ngắm, chạm lại hoặc bấm Đặt quân ở đây để đi. Tắt được bằng ô Ngắm trước khi đặt.
- Phòng chơi dùng mã 6 chữ số. Chọn Tạo phòng mới, gửi mã cho người thứ hai. Hai bên cần dùng cùng máy chủ. Tải lại trong cùng tab để nối lại. Rời phòng giữa ván thì thua ván đó; đối thủ vắng quá 2 phút thì người còn lại được nhận thắng. Mỗi ván chơi lại đổi người đi trước.
- Phòng lưu trong SQLite, hết hạn sau 60 phút không có nước đi hoặc thao tác tạo, tham gia hay mời chơi lại. Các phiên máy chủ cùng dùng một tệp SQLite có thể truy cập cùng phòng.

### Hai thiết bị cùng Wi-Fi

Trên máy chủ chạy `yarn lan` ở thư mục gốc. Lệnh này build frontend và chạy máy chủ riêng ở cổng 3320 hoặc cổng trống kế tiếp. Cả hai thiết bị cùng mở địa chỉ IPv4 Wi-Fi in trong terminal, sau đó chọn Phòng chơi. Dùng địa chỉ LAN trên cả hai thiết bị để kết nối thuận tiện. Chạy lại lệnh sau khi sửa mã nguồn. Nhấn Ctrl+C để dừng.

Chỉ dùng trên mạng nội bộ tin cậy. Máy chủ phục vụ qua HTTP, nên chơi với tên khách. Không mở cổng ra Internet. Nếu mạng chặn kết nối giữa thiết bị, có thể dùng hai trình duyệt trên cùng máy để thử.

Kiểm thử bằng `node --test backend/games/caro/caro.test.js backend/games/memory/memory.test.js`.


## Cờ lật

Mở `/co-lat`. Bàn 6 × 6, 8 × 8 (chuẩn) hoặc 10 × 10, mỗi cỡ một bảng xếp hạng; tìm trận nhanh luôn là 8 × 8, phòng riêng do chủ phòng chọn lúc chờ. Đen đi trước. Mỗi nước phải kẹp được ít nhất một quân đối thủ theo hàng ngang, dọc hoặc chéo; mọi quân bị kẹp lật sang màu của người đi. Không có nước đi thì tự mất lượt. Cả hai hết nước đi thì ai nhiều quân hơn sẽ thắng.

- Đấu máy có ba mức Dễ, Trung bình và Khó, chọn được cầm quân Đen hoặc Trắng. Cùng máy cho hai người chơi luân phiên. Phòng online có tìm trận nhanh, tạo phòng riêng và nhập mã 6 chữ số.
- Ván trên máy có đi lại, 3 lần gợi ý, tự lưu ván dở, xem lại từng nước và chỉ ra nước thiệt nhất.
- Luật và máy nằm trong `frontend/src/games/reversi/rules.mjs`. Máy chủ đi lại cả ván để kiểm tra kết quả, nên máy phải ra cùng một nước với cùng seed: giới hạn bằng độ sâu và số nút, không bằng thời gian.
- Phòng chơi, bỏ ván và cách tính điểm giống Cờ caro. Kết quả lưu ở bảng `reversi_scores`.

Kiểm thử bằng `node --test frontend/src/games/reversi/rules.test.mjs backend/games/reversi/reversi.test.js` và `node e2e/reversi.e2e.cjs` (cần build frontend trước).

## Bảng xếp hạng Cờ caro

Bảng tổng và các bảng theo chế độ hiển thị 10 hạng đầu cùng hạng của người đang xem. Thắng được 3 điểm, hòa 1 điểm và thua 0 điểm. Khi bằng điểm, ưu tiên nhiều trận thắng hơn, sau đó ít trận thua hơn.

Máy chủ lưu kết quả ván hoàn thành vào bảng SQLite `caro_scores`. Đấu máy được tách theo độ khó. Cùng máy dùng tên khách quân O gắn với hồ sơ người chơi X. Tài khoản và khách dùng hai loại định danh riêng, khách được nhận diện bằng cookie. Phòng có hai bên trùng định danh hoặc được tạo trước bản cập nhật này chỉ chơi giao hữu. Trận bỏ dở không tính điểm.

## Bắn tàu

Mở `/ban-tau`. Chơi nhanh ghép với phòng công khai cùng chế độ đang chờ, ưu tiên phòng cùng luật. Có thể tạo phòng rồi gửi link, mã QR hoặc mã 6 số, hoặc đấu với máy mức Dễ, Vừa, Khó. Hai người trên hai thiết bị dùng `yarn lan` như Cờ caro.

- Bàn 10 × 10 có 5 tàu dài 5, 4, 3, 3, 2 ô. Bàn 8 × 8 có 4 tàu dài 4, 3, 3, 2 ô. Khi tắt Tàu được chạm nhau, các tàu phải cách nhau một ô, kể cả theo đường chéo.
- Chủ phòng đổi được luật đến khi có đối thủ.
- Có 60 giây để xếp tàu. Hết giờ, trò chơi dùng cách xếp hiện tại hoặc xếp ngẫu nhiên nếu mất kết nối.
- Hết giờ ba lượt liên tiếp, rời trận hoặc mất kết nối quá 75 giây thì thua. Trước khi vào trận bắn, rời phòng chỉ hủy trận.
- Thắng người được 3 điểm; thắng máy Dễ, Vừa, Khó được 1, 3, 5 điểm. Hai bên dùng cùng hồ sơ thì không tính điểm.
- Bảng xếp hạng có mục Tuần này và Tất cả, tách riêng Hai người và Đấu máy. Tuần bắt đầu lúc 0 giờ thứ Hai, giờ Việt Nam.
- Tổng điểm quyết định cấp bậc: Thủy thủ 0, Thủy thủ trưởng 15, Thuyền trưởng 45, Phó đô đốc 120, Đô đốc 300.
- Mỗi ngày có 3 nhiệm vụ, mỗi nhiệm vụ được 1 sao. Đủ 3, 6, 10, 16, 25 sao thì mở khóa thêm màu tàu; sao không bị trừ.
- Link mời có dạng `/ban-tau?phong=<mã>` và vào thẳng phòng. Link dùng địa chỉ đang mở, nên muốn mời thiết bị khác thì mở trang bằng địa chỉ mạng, không phải `localhost`.
- Số trận: 1, loạt 3 hoặc loạt 5. Thắng 2 hoặc 3 trận trước thì thắng cả loạt; rời giữa loạt thì đối thủ thắng loạt. Mỗi trận vẫn tính điểm riêng.
- Chuỗi ngày chơi: ngày thứ 3 được thêm 1 sao, ngày thứ 7 thêm 2 sao, lặp lại mỗi 7 ngày. Mỗi ngày cần xong một trận có tính kết quả, kể cả chiến dịch.
- Chiến dịch có 10 màn đấu máy, thắng màn trước mới mở màn sau. Khi thắng còn 1, 2 hoặc từ 3 tàu thì được 1, 2 hoặc 3 sao chiến dịch; đủ 20 sao mở màu San hô. Chiến dịch không cho điểm xếp hạng. Các màn được khai báo ở `frontend/src/games/ship/campaign.mjs`.
- Sau trận có thể xem lại từng phát bắn và lưu ảnh kết quả.
- Chế độ Kỹ năng: mỗi người bắt đầu với 1 năng lượng, tối đa 6. Bắn trúng hoặc mất một tàu được thêm 1; bom không sinh năng lượng. Mỗi lượt dùng một kỹ năng:
  - Radar (2): cho biết vùng 3 × 3 còn bao nhiêu ô tàu, không mất lượt.
  - Khiên (3): chặn phát trúng kế tiếp của đối thủ và kết thúc lượt của họ. Cả hai bên đều thấy khiên.
  - Bom (4): bắn một ô và bốn ô kề bên, tính là lượt bắn.
- Sự kiện trên biển (chỉ có trong chế độ Kỹ năng, tắt được): thùng tiếp tế cho 2 năng lượng, thủy lôi làm người bắn trúng mất lượt kế, bão đổi chỗ một tàu chưa trúng đạn của mỗi bên.
- Nhấn một ô để ngắm, nhấn lại ô đó để bắn. Nhấn ô khác để đổi mục tiêu.
- Hai người chơi gửi được sáu biểu cảm có sẵn, cách nhau ít nhất 1,5 giây. Đấu máy không có biểu cảm.

Máy chủ giữ vị trí tàu và chỉ gửi tàu chưa chìm của đối thủ khi trận kết thúc. Phòng và kết quả nằm trong hai bảng SQLite `ship_rooms` và `ship_scores`; sao và màu tàu nằm trong `ship_stars` và `ship_skins`; tiến độ chiến dịch nằm trong `ship_campaign`. Cấp bậc, nhiệm vụ và màu được khai báo ở `frontend/src/games/ship/progress.mjs`. Bảng điểm cũ được tự nâng cấp khi máy chủ khởi động. Âm thanh bắn được tạo bằng `node frontend/src/games/ship/build-audio.mjs`.

Kiểm thử bằng `node --test backend/games/ship/ship.test.js frontend/src/games/ship/*.test.mjs`.

## Nối từ

Mở `/noi-tu` để đấu máy hoặc chơi luân phiên trên cùng thiết bị. Chọn 15, 30 hoặc 60 giây mỗi lượt. Mỗi người có hai gợi ý trong một ván. Tiếng cuối của từ trước là tiếng đầu của từ tiếp theo. Nhập cả cụm hai tiếng hoặc chỉ nhập tiếng thứ hai. Từ đã dùng không được lặp lại. Kỷ lục độ dài chuỗi được lưu trong trình duyệt theo hồ sơ, chế độ và thời gian.

Dữ liệu hai tiếng được lọc từ Viet74K trong gói @vntk/dictionary, kèm một số từ bổ sung. Giấy phép MIT của VNTK nằm trong `frontend/src/games/words/VNTK-LICENSE.txt`. Chạy `node frontend/src/games/words/build-list.mjs` để tạo lại danh sách và `node --test frontend/src/games/words/rules.test.mjs` để kiểm thử.

Từ đời thường nằm trong `frontend/src/games/words/everyday.txt`; sửa xong chạy lại `build-list.mjs`. Người chơi có thể bấm **Báo thiếu từ**; xem danh sách bằng `npm --prefix backend run reports`.

## Nối từ tiếng Anh

Mở `/noi-tu` để chơi với máy hoặc 2–4 người trên cùng thiết bị. Chọn Tiếng Việt để mở bản hai tiếng ở `/noi-tu-viet`. Mỗi lượt nhập một từ tiếng Anh dài 2–16 chữ cái bắt đầu bằng chữ cái cuối của từ trước. Không lặp từ. Khi bỏ lượt hoặc hết giờ, người chơi mất một tim và trò chơi chọn từ mở đầu khác. Người cuối cùng còn tim thắng.

Từ điển Anh–Việt được trích và rút gọn từ tratu-core 2.2.0 (Hieu Dong, ISC), có bổ sung và chỉnh sửa. Để tạo lại dữ liệu, chạy `npm pack tratu-core@2.2.0 --ignore-scripts` rồi `node frontend/src/games/chain/build.mjs`. Từ điển nằm trong `frontend/src/games/chain/letters/`, mỗi chữ cái một tệp, và trình duyệt chỉ tải chữ đang cần. Nếu số từ thay đổi thì sửa `WORD_COUNT` trong `game.mjs`. Kiểm thử bằng `node --test frontend/src/games/chain/game.test.mjs`.

### Phòng Nối từ tiếng Anh

Chạy `yarn lan` trên một máy trong mạng tin cậy. Mỗi người mở cùng địa chỉ Nối từ do terminal hiển thị, chọn **Phòng online**. Chủ phòng chọn chế độ (Sinh tồn, Chia 2 đội hoặc Đua nhanh), từ 2 đến 12 người và 10–60 giây mỗi lượt. Bấm **Tạo phòng mới**, chia sẻ mã 6 ký tự. Bấm **Xem** để vào xem phòng đang chơi. Người khác nhập mã và chọn **Vào phòng**. Chủ phòng có thể bắt đầu từ 2 người.

Phòng lưu trong SQLite, hết hạn sau 60 phút không có thay đổi. Tải lại cùng tab để nối lại phiên. Đóng tab không tạm dừng đồng hồ. Dùng **Rời phòng** để nhường quyền chủ phòng cho người còn lại. Người hết tim vẫn xem được đến khi kết thúc. Chủ phòng bấm **Mở lại phòng chờ** để chơi tiếp hoặc mời người khác. Chạy `node --test backend/games/chain/chain.test.js` để kiểm tra luật phòng.

### Xếp hạng Nối từ

Bảng tiếng Anh và tiếng Việt tách riêng. Mỗi bảng có mục Tổng, Đấu máy, Cùng máy. Tiếng Anh có thêm Phòng. Xếp theo số trận thắng, sau đó tổng số từ nối đúng, rồi số trận thua ít hơn. Nếu cả ba bằng nhau, người chơi đồng hạng. Bảng hiển thị 10 hạng đầu và hạng cá nhân.

Cơ sở dữ liệu SQLite lưu một dòng cho mỗi người thật trong mỗi ván hoàn thành tại bảng `chain_scores`. Từ mở đầu, từ hệ thống và lượt của máy không được cộng. Với Cùng máy, tên khách gắn với hồ sơ chính. Phòng online sử dụng danh sách người chơi khi bắt đầu trận. Người rời giữa trận nhận một trận thua khi trận kết thúc, số từ đã nối được giữ nguyên. Phòng dùng chung một định danh ở nhiều ghế hoặc thiếu thông tin người chơi từ bản cũ là phòng giao hữu.

## Cờ cá ngựa

Mở `/ca-ngua`, chọn bàn 2D hoặc 3D ở màn hình bắt đầu. Link cũ `/ca-ngua-2d` và `/ca-ngua-3d` vẫn dùng được. **Ván nhanh** cho mỗi người 2 ngựa, một con xuất phát sẵn, ra quân bằng 1, 5, 6, ngựa đầu tiên về chuồng là thắng, tối đa 25 lượt mỗi người. Hai bàn dùng chung luật và ván đang chơi, đổi qua lại được giữa ván. Chơi 2–4 người trên cùng thiết bị, mỗi màu là người hoặc máy.

- Tung được 1 hoặc 6 thì xuất quân. Tung 1, 6 hoặc đá được quân thì tung thêm (kiểu Quốc tế chỉ mặt 6). Tung 6 lần thứ ba liên tiếp thì mất lượt. Không nhảy qua quân khác trên đường đua.
- Máy có ba mức: Dễ đi ngẫu nhiên, Vừa thỉnh thoảng đi ngẫu nhiên, Khó tránh ô dễ bị đá và ưu tiên đá quân đi xa.
- Tùy chọn: 2 hoặc 4 ngựa; vào chuồng là được hoặc phải xếp từ bậc 6 xuống; dừng khi có người thắng hoặc đấu đủ thứ hạng.
- Ô đặc biệt (mặc định tắt): ô tia chớp cho tung thêm, quân đứng ở ô khiên không bị đá.
- Phím cách để tung, phím 1–4 để chọn ngựa. Khi chỉ có một nước đi, game tự đi.
- Ván đang dở, thiết lập và số trận thắng lưu trên trình duyệt. Chỉ ván có đúng một người chơi mới tính vào số trận thắng.

### Phòng online

- **Chơi nhanh** vào phòng công khai còn ghế, không có thì mở phòng mới. **Tạo phòng** cho mã 6 số, link mời và mã QR. Phòng có 2–4 ghế, trống ghế nào thì chủ phòng thêm máy vào.
- Mỗi người tự chọn màu ngựa. Chủ phòng chọn luật, thời gian mỗi lượt (10, 20 hoặc 30 giây), phòng riêng hay công khai.
- Máy chủ tung xúc xắc và kiểm tra nước đi. Người chơi bản 2D và 3D vào chung một phòng được.
- Hết giờ thì máy đi hộ lượt đó. Bỏ hai lượt liền thì máy đi hộ đến khi bấm **Tôi đã quay lại**. Tải lại cùng tab để nối lại ghế.
- Rời giữa ván thì tính thua và máy đi thay. Nếu chỉ còn một người thì người đó thắng. Rời trong 20 sự kiện đầu (mỗi lần tung hoặc đi là một sự kiện) làm ván bị hủy, không tính hạng.
- Khán giả xem được ván đang chơi và ngồi vào ghế trống khi phòng về phòng chờ. Mọi người gửi được biểu cảm.

Thắng ván có từ hai người được 3 điểm; ván một người với máy được 1, 2 hoặc 3 điểm theo độ khó. Bảng xếp hạng có mục tuần và tất cả. Hồ sơ có 5 cấp, 3 nhiệm vụ mỗi ngày, chuỗi ngày chơi và phụ kiện cho ngựa mở bằng sao. Chỉ ván online được tính; người thắng khi đang để máy đi hộ không được điểm.

Âm thanh được tạo bằng `node frontend/src/games/ludo/build-audio.mjs`. Kiểm thử bằng `node --test backend/games/ludo/ludo.test.js frontend/src/games/ludo/rules.test.mjs`; thử chạm trên cỡ màn hình iPhone bằng `node e2e/ludo.e2e.cjs`.

## Cờ vua

Mở `/co-vua`, chọn bàn 2D hoặc 3D ở màn hình bắt đầu. Link cũ `/co-vua-2d` và `/co-vua-3d` vẫn dùng được. Hai bàn dùng chung một ván, đổi qua lại giữa trận không mất nước đi. Có đấu máy, hai người cùng máy và phòng online.

- Có Cờ 960: hàng quân sau xếp ngẫu nhiên giống nhau ở hai bên, tượng khác màu ô, vua nằm giữa hai xe. Không tính Elo.
- Đủ luật nhập thành, bắt tốt qua đường, phong cấp, chiếu hết. Tự xử hòa khi hết nước đi, không đủ quân, 50 nước không ăn quân hay đi tốt, hoặc thế cờ lặp lại ba lần.
- Bàn 2D nhấp hoặc kéo quân. Bàn 3D nhấp để đi, kéo nền để xoay, cuộn hoặc chụm để phóng to.
- Có đi lại, gợi ý, xoay bàn, đầu hàng. Ván đang dở được lưu trong trình duyệt theo người chơi.
- Sáu nhân vật máy: Thỏ Bông, Gấu Mây, Mèo Mít, Cáo Kem, Cú Đêm, Rồng Lửa. Thắng nhân vật trước mới mở nhân vật sau; ván có đi lại hoặc gợi ý không được tính. Ba mức Dễ, Trung bình, Khó vẫn chơi tự do.
- Lần đầu thắng mỗi nhân vật được 2 sao, trận thắng đầu tiên trong ngày được 1 sao. Sao cộng chung mọi trò và mở thêm màu bàn, bộ quân; sao không bị trừ.
- Cờ thế: chiếu hết trong 2 hoặc 3 nước, 30 và 24 thế. Bộ thế ở `frontend/src/games/chess/puzzles.mjs`, bộ giải ở `puzzle.mjs`; thêm thế mới thì chạy `puzzle.test.mjs`.
- Hết ván có thể xem lại từng nước, biết nước nào hay, nước nào sai và nước nên đi. Việc chấm chạy trên máy người chơi.
- Máy tính nước đi trong Web Worker, nghĩ tối đa khoảng 1,5 giây. Nhân vật và các mức được khai báo ở `frontend/src/games/chess/ai.mjs`.

### Phòng và xếp hạng Cờ vua

- **Chơi nhanh** ghép với người đang chờ, ưu tiên cùng thời gian rồi tới Elo gần nhất. **Tạo phòng riêng** cho link, mã QR và mã 6 số. Hai thiết bị dùng `yarn lan` như Cờ caro. Link có dạng `/co-vua-2d?phong=<mã>`.
- Mỗi bên có 5, 10 hoặc 30 phút, cộng 3, 5 hoặc 10 giây sau mỗi nước. Máy chủ giữ đồng hồ, kiểm tra luật và chạy đồng hồ ngay khi đối thủ vào. Đóng tab không dừng đồng hồ; tải lại cùng tab để vào lại.
- Hết giờ hoặc rời phòng giữa ván thì thua. Hết giờ khi đối thủ chỉ còn vua thì hòa. Ván chưa đủ một nước mỗi bên thì hủy, không tính điểm.
- Xin hòa có hiệu lực đến khi đối thủ đồng ý hoặc đi tiếp. Đấu lại thì đổi màu quân.
- Xếp hạng bằng Elo, bắt đầu từ 1200, chỉ tính ván trong phòng. Ván đã chơi trước đây được tính lại theo thứ tự. Hai bên dùng chung hồ sơ thì không tính. Đấu máy không ảnh hưởng Elo vì máy chủ không kiểm chứng được nước của máy.
- Hai bên gửi được biểu cảm, cách nhau ít nhất 1,5 giây.

Phòng và kết quả nằm trong các bảng SQLite `chess_rooms`, `chess_scores`, `chess_ratings`, `chess_bots`, `chess_looks` và `chess_stars`. Phòng hết hạn sau 60 phút không có thao tác.

Kiểm thử bằng `node --test backend/games/chess/chess.test.js frontend/src/games/chess/*.test.mjs`.

## Cờ tướng

Mở `/co-tuong`. Bàn 2D, có đấu máy, hai người cùng máy, cờ thế và phòng online. Mặt quân chọn chữ Hán hoặc chữ Việt (Tướng ghi `Tg` kèm vương miện). Quân Đen nền sẫm, quân Đỏ nền sáng.

- Cờ úp: 15 quân mỗi bên bị xáo và úp, đi nước đầu theo ô đang đứng rồi mới lật. Máy chơi ở `frontend/src/games/xiangqi/dark.mjs` và không nhìn mặt quân úp. Phòng cờ úp không tính Elo.
- Đủ luật cản chân mã, cản tượng, pháo ăn qua ngòi, hai tướng không đối mặt. Bị chiếu bí hoặc hết nước đi là thua.
- Thế cờ lặp ba lần: bên chiếu mãi hoặc đuổi mãi bị xử thua, không ai phạm hoặc cả hai cùng phạm thì hòa. Luật đuổi mãi là bản rút gọn: chỉ tính khi mọi nước trong vòng lặp cùng đuổi một quân không được bảo vệ hoặc đáng giá hơn hẳn, không tính tướng và tốt đuổi.
- Hòa khi hai bên hết quân tấn công, mỗi bên 60 nước không ăn quân, hoặc cùng đồng ý.
- Bốn mức máy: Dễ, Trung bình, Khó, Cao thủ (nghĩ tối đa 3 giây). Máy chạy trong Web Worker, các mức nằm ở `frontend/src/games/xiangqi/ai.mjs`.
- Chấp 1 mã, 2 mã hoặc 1 xe khi đấu máy và cùng máy. Có đi lại, gợi ý, xin hòa, đầu hàng, xoay bàn, xem lại từng nước khi hết ván kèm chấm nước hay, nước sai và nước nên đi (trừ Cờ úp). Ván dở được lưu trong trình duyệt.
- Cờ thế: Đỏ đi trước, chiếu hết trong 2 hoặc 3 nước. Nước nào vẫn giữ được thắng đúng hạn đều được nhận, nước sai thì báo Đen đỡ bằng gì và cho đi lại. Thế đã giải lưu trong trình duyệt, không tính điểm hay Elo. Bộ thế nằm ở `frontend/src/games/xiangqi/puzzles.mjs`, bộ giải ở `puzzle.mjs`; thêm thế mới thì chạy kiểm thử để chắc nước đầu là duy nhất.
- Phòng online: tìm trận hoặc phòng riêng, link `/co-tuong?phong=<mã>`, mỗi bên 5, 10 hoặc 20 phút cộng 3, 5 hoặc 10 giây mỗi nước. Có xin hòa, xin đi lại (đối thủ phải đồng ý, chỉ ở ván giao hữu không tính Elo), biểu cảm, đấu lại đổi bên. Máy chủ giữ đồng hồ và kiểm tra luật.
- Xếp hạng Elo từ 1200, chỉ tính ván trong phòng. Kết quả nằm trong `xiangqi_rooms`, `xiangqi_scores` và `xiangqi_ratings`.

Kiểm thử bằng `node --test backend/games/xiangqi/xiangqi.test.js frontend/src/games/xiangqi/rules.test.mjs frontend/src/games/xiangqi/puzzle.test.mjs`.

### Phòng chờ online và bản đồ theo số người

Phòng chờ của các trò dùng chung `Invite.jsx` và `frontend/src/lounge/RoomPanel.jsx`: mã và link mời, danh sách người chơi có nhãn **Chủ phòng**, và bảng luật của phòng. Chỉ chủ phòng đổi được luật, trước khi bắt đầu. Máy chủ kiểm tra giá trị bằng `configure` trong `backend/site/rooms.js`, kiểm thử ở `backend/site/configure.test.js`.

Bản đồ tự đổi theo số người, kiểm thử ở `frontend/src/mapSize.test.mjs`:

| Trò | Thay đổi |
| --- | --- |
| Cờ tỷ phú | Bàn 40, 52, 56, 60, 64, 72 hoặc 80 ô; chủ phòng chọn cỡ khác được |
| Chim cánh cụt đẩy nhau | Bán kính sân 180 (2–3 chim), 210 (4–6), 250 (7–10), 290 (11–16); hố, cột băng và tốc độ tan theo cùng tỉ lệ |
| Cá lớn nuốt cá bé | Online 5–10 người biển rộng gấp 2, 11–20 người gấp 3, thêm cá theo |
| Rắn săn mồi | Bán kính sân 1.200 (2 rắn), 1.450 (3–4), 1.650 (5–6), 1.800 (từ 7), tính cả rắn máy |
| Hải tặc săn kho báu | Vòng Sinh tồn 92, 108 hoặc 126; 14, 17, 20 hoặc 26 rương |
| Cảnh sát bắt cướp | Cần gom 3–9 túi, trên phố có dư 3–4 túi. Dưới 4 người: Cướp có hai mạng. Từ 11 người: giam 30 giây, sau 5 giây mới cứu được |
| Rút gỗ 3D | Tháp 15, 18 hoặc 21 tầng |
| Đấu trường người que | 4 chỗ vũ khí, từ 5 đấu sĩ là 6 chỗ |
| Tô màu theo số | Cỡ tranh Tự động: nhỏ, vừa, lớn cho 2, 3, 4 người |

### Cờ tỷ phú (`/co-ty-phu`)

Ba chế độ: Đấu máy (2–10 người tính cả bạn), Cùng máy (2–6 người) và Online (2–10 người, chủ phòng thêm máy vào ghế trống được). Cả ba dùng chung luật trong `city.mjs`, bàn cờ trong `map.mjs`, máy chơi trong `bot.mjs`, thương lượng trong `trade.mjs` và giao diện `Board.jsx`. Ván đấu máy và cùng máy được lưu để chơi tiếp.

**Bàn cờ** — Bàn 2–4 người có 40 ô. Từ 5 đến 10 người, bàn lần lượt có 52, 56, 60, 64, 72 và 80 ô. Đi tiến qua hoặc đến Xuất phát nhận 800 xu, kể cả khi đi bằng thẻ. Ván đã lưu giữ nguyên cỡ bàn cũ. Bàn kinh điển khởi đầu với 2 người thu tiền thuê đất gấp đôi từ vòng 11 và gấp ba từ vòng 21. Bàn 3–10 người tăng tiền thuê đất lên ×2 từ vòng 17. Sau đó tăng thêm một bậc mỗi 9/7/5/4 vòng cho bàn 3–4/5–6/7–8/9–10 người, đến ×4 cho 3–6 người và ×5 cho 8–9 người. Riêng bàn 7 và 10 người hay kéo dài nên từ vòng 32 cứ 3 vòng tăng một bậc đến vòng 44, đạt ×9 và ×10. Xúc xắc tốc độ giảm 50% tiền thuê đất trong 14 vòng đầu. Khi bật, bàn 8 người tăng tiếp ở vòng 36/40/44 và bàn 9 người ở vòng 33/37/41, tới ×8. Khi tắt xúc xắc tốc độ, bàn 3–6 và 8–9 người tăng lên ×10 từ vòng 61, bàn 3–10 người lên ×18 từ vòng 81. Ga và tiện ích giữ nguyên giá.

**Cấu hình phòng** — Trong phòng chờ, mọi người thấy ai là chủ phòng và toàn bộ luật. Chủ phòng đổi được đến khi bắt đầu: cỡ bàn (theo số người hoặc chọn hẳn 40–80 ô), sức chứa, cách kết thúc, vốn khởi đầu, thời gian mỗi lượt, luật xây nhà, đấu giá (công khai, kín, tắt), giao dịch, xúc xắc tốc độ và phòng công khai.

**Luật** — Vốn đầu theo thứ tự cỡ bàn là 2.500 / 2.700 / 2.800 / 2.900 / 3.000 / 3.100 / 3.200 xu, gieo hai xúc xắc. Ván mặc định 30 vòng, chọn được 16 vòng hoặc đến cùng. Gieo đôi được đi tiếp, ba lần đôi vào tù. Ra tù bằng 50 xu, thẻ hoặc gieo đôi. Đất không mua thì đấu giá công khai, mỗi lần trả thêm ít nhất 10. Cơ hội và Khí vận mỗi bộ 60 thẻ, rút hết mới xáo lại. Dừng ở đất của mình thì được nâng một cấp nhà, không cần đủ nhóm hay xây đều (bước `visit` trong `city.mjs`). Đủ nhóm màu thu thuê gấp đôi và được xây đều đến khách sạn bất cứ lúc nào. Bán nhà nhận nửa giá xây, thế chấp nhận nửa giá đất, chuộc trả thêm 10%. Bán đứt đất cho ngân hàng nhận 70% giá mua, trừ tiền chuộc nếu đang thế chấp, đất thành ô trống; lô còn nhà thì chưa bán được, chủ đủ nhóm thì phải bán hết nhà cả nhóm. Quản lý đất được cả khi chưa đến lượt, trừ lúc đấu giá. Bàn 40 ô có 32 nhà và 12 khách sạn, bàn lớn tăng số nhà và khách sạn theo số lô đất; bán khách sạn lúc ngân hàng thiếu nhà thì phải bán luôn phần thiếu. Phá sản vì nợ người chơi thì tài sản về chủ nợ, chủ nợ trả phí 10% cho đất đang thế chấp (tối đa bằng số xu đang có). Phá sản vì nợ ngân hàng thì đấu giá từng lô. Bỏ cuộc giữa chừng thì đất thành ô trống. Chọn đấu đến cùng hoặc so tài sản sau 16/30 vòng; bàn 9–10 người được gợi ý 16 vòng.

**Báo trên bàn** — Trả thuê thì hiện thông báo ai trả cho ai, bao nhiêu xu (lấy từ `game.rent`). Đất đã mua có màu, số của chủ và cờ cắm trên đất; nhà và khách sạn có mái theo màu chủ. Nút **Nâng cấp nhà** hiện khi có lô xây được, còn thẻ đất nói rõ đang thiếu gì (`buildHint` trong `city.mjs`).

**Bản đồ** — Dọc miền Việt (mặc định), Miền Tây, Tây Nguyên và Vòng quanh thế giới, khai báo ở `themes` trong `map.mjs` (48 nơi, 8 ga, tên ga và phương tiện). Bản đồ chỉ đổi tên đất, lời thẻ và cảnh, giá giữ nguyên.

**Luật tùy chọn** (chọn ở màn hình bắt đầu, mặc định tắt) — *Mua lại đất* (`takeover`): trả thuê xong được mua lô đó với giá gấp đôi tiền đất cộng tiền nhà (`takeCost`), trừ khách sạn và đất thế chấp; không dùng với Cổ điển. *Cổ điển* (`strict` trong `city.mjs`): phải đủ nhóm màu mới được xây, tiền thuê không tăng theo vòng, không bán đất cho ngân hàng mà chỉ thế chấp. *Đấu giá kín*: mỗi người trả một lần trong 10 giây, cao nhất được mua đúng giá đã trả, bằng nhau thì người trả trước thắng; giá của người khác không được gửi xuống trình duyệt. *Xúc xắc tốc độ* (từ 7 người, bàn từ 60 ô): thêm một viên, mặt 1–3 cộng vào số bước, ba mặt ⏩ đưa thẳng tới lô trống gần nhất, hết lô trống thì đi như thường; gieo trong tù không có viên này. Từ vòng 46 trên bàn 7–10 người bật xúc xắc tốc độ, ⏩ tìm tài sản chưa thế chấp đầu tiên của đối thủ tính từ ô đích của hai xúc xắc, trong phạm vi dưới một vòng tính từ chỗ đứng. Riêng bàn 7 người bật tốc độ, từ vòng 61 mặt ⏩ chỉ tìm đất của đối thủ có ít nhất 3 nhà hoặc khách sạn. Nếu không tìm thấy thì đi bình thường. Từ vòng 81, tiền thuê đất trên bàn 7 người cũng tăng từ ×9 lên ×18 khi bật tốc độ. Đấu máy chọn được tốc độ máy.

**Thương lượng** — Đổi đất, xu và thẻ ra tù, kể cả đất thế chấp. Bên nhận đất thế chấp trả ngân hàng 10% khoản vay, chuộc sau thì vẫn trả thêm 10%. Nhóm còn nhà phải bán hết nhà trước. Online đề nghị có hiệu lực 2 phút. Máy trả lời ngay và thỉnh thoảng tự hỏi mua; máy trả lô lẻ thấp hơn giá ngân hàng và luôn giữ lại ít nhất 150 xu. Khi đấu giá chưa thể chốt.

**Online** — Gieo và quyết định mua có 30 giây, trả nợ 60 giây, đấu giá 12 giây và mỗi lần trả giá còn ít nhất 8 giây. Từ 6 người là 20 / 45 / 10 / 8 giây, từ 8 người là 15 / 40 / 8 / 5 giây. Khi không còn người thật nào được trả giá thì máy đấu với nhau xong ngay. Người vắng được máy đi thay cho đến khi quay lại. Tạm rời giữ ghế và tài sản, Bỏ cuộc loại bạn khỏi ván. Mở lại link bằng cùng tài khoản hoặc trình duyệt để tiếp tục. Mất mạng hoặc chuyển ứng dụng khoảng 15 giây thì hiện Vắng nhưng vẫn đủ giờ của lượt, quá 70 giây hoặc đóng trang khoảng 4 giây thì máy đi thay ngay. Trong ván, chủ phòng vắng thì quyền chủ chuyển cho người còn online. Ở phòng chờ, chủ phòng được giữ quyền 2 phút và phòng được giữ 10 phút để kịp gửi link mời. Người thật thua hết thì ván kết thúc luôn. Tất cả chủ động rời thì phòng đóng ngay, đang chơi mà không ai kết nối trong 3 phút thì link hết hiệu lực.

**Giữ phòng đông chạy nhẹ** — Trình duyệt gửi `known` là phiên bản đang có; ván chưa đổi thì máy chủ chỉ trả giờ và người online. Yêu cầu `state` không có gì phải ghi chỉ tốn một câu đọc, không mở giao dịch (`glance` trong `typhu.js`). Nhịp hỏi của trình duyệt xem ở mục Tốc độ ở phòng đông. Quân cờ nằm trên lớp riêng (`Pawns.jsx`), mỗi ô chỉ vẽ lại khi chính nó đổi.

**Kết quả** — Ván online có từ hai người thật được ghi vào `game_results`: hết ván thì người dẫn đầu thắng, đồng hạng là hòa. Phá sản hoặc bỏ cuộc tính thua ngay. Kết quả vào bảng xếp hạng, mùa giải, cấp độ và hồ sơ. Thắng 5 ván mở danh hiệu Trùm địa ốc. Ván chỉ có một người với máy, Đấu máy và Cùng máy không ghi.

**Tốc độ ở phòng đông** — Bấm nút (`play`, `trade`, và `state` khi tới giờ máy chủ đi thay) đọc phòng rồi ghi bằng một câu `UPDATE` có so khớp trạng thái cũ. Có người chen giữa hoặc phải ghi kết quả thì chạy lại trong giao dịch. Hết ván ghi cả bàn bằng vài câu gộp (`record.all`, `rewardStreaks`). Nhịp hỏi của trình duyệt nằm trong `pace.mjs`: hỏi dồn 0,4 giây trong 4 giây sau khi bàn đổi, 1 giây khi đứng yên, tự giãn khi máy chủ trả lời chậm. Ô **Tự gieo khi đến lượt** chỉ gieo thay người bật, không tự mua đất, không tự gieo khi ở tù, đang xem đất hoặc có đề nghị thương lượng.

**Điểm hạng** — Tính trong `rank.mjs`, lưu ở bảng `game_ranks`. RP chia đều theo thứ hạng giữa người thật: nhất +25, chót -10 (4 người là 25, 13, 2, -10), đồng hạng thì lấy trung bình. Bỏ cuộc luôn -10. Để chống cày điểm: ván kết thúc trước 10 vòng không cộng RP, và ai đã gặp mọi đối thủ trong bàn đủ 3 ván trong ngày (giờ Việt Nam) thì ván sau được 0 RP. Thắng thua, XP và danh hiệu vẫn ghi như thường. Trò không ghi `game_ranks` vẫn theo thắng +25, hòa +8, thua -10.

**Bàn Nhanh** — 2 người, 20 ô, luật riêng trong `rules.mjs`: 700 xu, 2 vé, một xúc xắc, xây tối đa hai lần, âm tiền là thua.

**Góc nhìn** — `2.5D` (mặc định, nhìn chéo, kéo để xoay) và `2D` (nhìn thẳng từ trên) dùng chung cảnh Three.js trong `Board3D.jsx`, vật thể dựng bằng mã ở `scenery.mjs`, hình học ô ở `grid.mjs`. `Nhẹ` là bàn HTML phẳng, không tải Three.js; máy yếu hoặc trình duyệt không mở được WebGL tự dùng bản này. Phím `V` đổi 2.5D và 2D, `Z` phóng to. Lựa chọn lưu ở `typhu:view`.

Kiểm thử giao diện sau khi build: `node e2e/typhu.e2e.cjs`.

**Chia sẻ tạm qua Internet** — Sau khi build, chạy `node typhu-public.mjs` rồi mở đường hầm HTTPS đến `http://127.0.0.1:3359` bằng `cloudflared tunnel --url http://127.0.0.1:3359`. Dùng đường dẫn `/co-ty-phu` trên tên miền được cấp. Bản này chỉ dùng khách và bộ nhớ tạm. Khi dừng dịch vụ, phòng không được lưu. Khởi động lại đường hầm sẽ đổi link.

## Kỹ sư xây cầu 3D (/xay-cau)

50 màn, tự do hoặc phòng 2–4 người. Dựng giàn tam giác trên mặt đường có sẵn. Mô phỏng giàn phẳng bước 1/480 giây, tải hai trục di động, cáp chỉ chịu kéo. Máy chủ kiểm tra lại cầu nộp trong 5 phút, xếp theo chi phí rồi thứ tự nộp. Thông số được cân chỉnh cho trò chơi.

## Chuyển nhà siêu quậy 3D (/chuyen-nha)

Chơi đơn hoặc hợp tác 2–4 người. WASD di chuyển, E nâng/thả, Q/R xoay, Space ném. Đưa đồ vào xe, hạn chế va đập. Máy chủ mô phỏng chuyển động từ lệnh người chơi. Có 15 địa điểm: cửa sổ, nền băng, băng chuyền, sàn nâng, thêm mưa, gió, ban đêm và đồ dễ vỡ.

## Máy bắn đá công thành (/may-ban-da)

Đấu máy, cùng máy hoặc phòng 2, 4, 8 người. Chỉnh góc, lực và loại đạn để phá thành. Mỗi lượt online có 35 giây. Sau 32 lượt so số khối còn lại. Có 13 chiến trường với mưa, gió mạnh, ban đêm, thành kính và trọng lực mặt trăng.

### Điều phối đường sắt 3D (/dieu-phoi-duong-sat)
Chơi đơn hoặc hợp tác 2–4 người. Đóng mở hai tín hiệu trước cầu, chuyển ba ghi để đưa tàu về đúng ga A–D. Sai ga hoặc va chạm mất tim. Có 13 ca tính giờ (mưa, tuyết, sương mù, tàu dễ vỡ, tàu tốc hành) và chế độ vô tận.

### Đại chiến sơn màu 3D — /dai-chien-son-mau-3d
Đấu máy hoặc online, 2v2 đến 4v4 hoặc tự do (2–12). WASD di chuyển, giữ chuột để phun, 1–3 đổi dụng cụ. Cảm ứng dùng hai cần. Sau 180 giây, màu phủ nhiều ô nhất thắng.

### Nhà hàng hạnh phúc — /nha-hang-hanh-phuc
Quản lý quán 2.5D theo thời gian thực. Lưu qua cookie và bảng bistros. Thăm bạn qua ?quan=123456. Khách chỉ được phụ việc bàn. Doanh thu vắng mặt tối đa 8 giờ cộng khoảng 99 giây mô phỏng chi tiết.

### Nông trại vui vẻ — mở rộng sản xuất và giao thương
Giữ nguyên đường dẫn /nong-trai-vui-ve và mã hàng cũ. Xây máy kéo, máy gặt, các xưởng, xe tải và cảng. Chuồng có ong, cá và vườn cây. Chợ cho rao một sản phẩm mỗi trại, giá 1 xu đến 5 lần giá gốc. Hợp tác xã dùng mã trại của người lập. Mỗi trại góp tối đa 6 món, tổng 10 món mở thưởng trong ngày theo giờ Việt Nam.

### Chuyển hàng từ trại
Tại Kho, chọn số lượng và gửi tới Nhà hàng hạnh phúc hoặc Quản lý siêu thị theo cookie hiện tại. Giao dịch trừ kho trại và cộng kho đích trong cùng lần ghi nguyên tử. Bếp dùng một sản phẩm cho mỗi suất đặc biệt, trừ len. Siêu thị nhận đủ 22 loại nông sản và 8 loại quần áo, cùng 6 món hàng xanh của nhà máy tái chế, tối đa 100 món mỗi loại trong kho dự trữ. Tiền bán sau phí vào ví chung.

### Ví chung
Nông trại, nhà hàng, siêu thị, vận chuyển, nhà máy, thị trấn, cảng biển, xưởng may, nhà máy tái chế, đế chế năng lượng, công ty xây dựng, gara ô tô, sân bay và xưởng nội thất cùng chủ theo cookie dùng tổng số dư của mười bốn trò. Mỗi trò góp vốn ban đầu đúng một lần khi tạo. Trong dữ liệu, từng trò lưu vốn và các khoản thu chi riêng, có thể âm khi dùng tiền từ trò khác. Tổng không được âm. Khách và thiết bị khôi phục chỉ dùng được phần khả dụng của trò đang hỗ trợ. Xóa cookie không khôi phục được ví bằng mã trại.

### Vận chuyển hàng hóa — /van-chuyen-hang-hoa
Chở thuê đến cảng hoặc chọn hàng từ trại chính của trình duyệt để giao đến bếp, siêu thị, nhà máy, thị trấn hoặc kho cảng. Kho cảng cũng gửi hàng đi được. Chọn tuyến bằng chạm hoặc phím mũi tên. Hàng được giữ trên xe đến lúc giao hoặc trả về trại. Tiền cước và chi phí nâng cấp gara dùng ví chung. Xe đầu tiên miễn phí, không cộng vốn mới.

### Quản lý nhà máy chế biến — /quan-ly-nha-may-che-bien
Nhà máy là trò thứ năm dùng ví chung theo cookie. Nhà máy mới có 2 cà rốt và không cộng thêm vốn. Nhập nguyên liệu từ trại chính trực tiếp hoặc bằng xe tải, chọn công thức, xếp mẻ và nâng cấp từng máy. Hàng chờ tiếp tục chế biến khi rời trang. Mở Thành phẩm để chở sang bếp, siêu thị hoặc thị trấn. Hủy chuyến trả hàng về kho gửi.

### Quản lý cảng biển — /quan-ly-cang-bien
Trò thứ bảy dùng ví chung, bảng `ports`, API `/port/*`. Cảng mới có 4 cà rốt và không cộng thêm vốn. Mỗi tàu sinh từ một mã số: boong luôn có ít nhất một cách xếp kín. Xếp thùng trên trình duyệt, lúc xuất bến gửi cả cách xếp một lần để máy chủ kiểm tra chồng thùng, hàng trong kho và tính tiền. Phí bến và tiền mua hàng chở về trừ thẳng vào tiền chuyến, nên ví rỗng vẫn chơi được. Tiền chỉ vào ví khi bấm nhận tàu đã về, tối đa 6 tàu trên biển.
Kho cảng nhập trực tiếp từ trại, nhà máy hoặc bằng xe tải, rồi chuyển tới siêu thị, nhà hàng, thị trấn, nhà máy. Dân số thị trấn quyết định có 2 đến 5 tàu chào hàng. Nhiệm vụ chuỗi đếm số liệu thật của cả chuỗi từ lúc nhận. Kiểm tra: `node --test frontend/src/games/port/rules.test.mjs backend/games/port/port.test.js` và `e2e/port.e2e.cjs`.

### Xưởng may hạnh phúc — /xuong-may-hanh-phuc
Trò thứ tám dùng ví chung, bảng `tailors`, API `/tailor/*`. Xưởng mới có ít vải và màu, không cộng thêm vốn. Khách đầu hàng luôn mang sẵn vải nên ví rỗng vẫn chơi được. Mỗi món sinh đường may từ một mã số. Trình duyệt gửi cả đường kim một lần, máy chủ kiểm tra từng mũi, chấm sao theo số lần cắt chỉ ít nhất rồi mới trả tiền. Chế độ Nhanh tay tính giờ theo đồng hồ máy chủ.
Quần áo dùng mã hàng 22–29, nối tiếp mã nông sản, khai báo ở `frontend/src/games/tailor/clothes.mjs`. Nguyên liệu nhập từ trại, nhà máy, cảng hoặc bằng xe tải. Quần áo gửi tới siêu thị, kho cảng, thị trấn. Đồng phục lưu số lượt ở trường `uniform` của nhà hàng, nhà máy, vận chuyển và trại. Kiểm tra: `node --test frontend/src/games/tailor/rules.test.mjs backend/games/tailor/tailor.test.js` và `e2e/tailor.e2e.cjs`.

### Nhà máy tái chế — /nha-may-tai-che
Trò thứ chín dùng ví chung, bảng `recycles`, API `/recycle/*`, không cộng thêm vốn. Khu phố luôn có rác nên ví rỗng vẫn chơi được. Tám trò kia làm việc thật (điểm trại, mẻ máy, chuyến xe, khách, tàu, quần áo, phút thị trấn) thì sinh thêm chuyến rác, xem `sources` và `tally` trong `rules.mjs`. Mỗi chuyến sinh từ một mã số. Trình duyệt gửi cách phân loại cả chuyến một lần, máy chủ chấm lại từng món rồi mới trả tiền và nguyên liệu. Chế độ Nhanh tay tính giờ theo đồng hồ máy chủ.
Hàng xanh dùng mã 30–35, nối tiếp mã quần áo, khai báo ở `frontend/src/games/tailor/clothes.mjs`. Hàng gửi tới siêu thị, kho cảng, thị trấn hoặc chở bằng xe tải (`?don=recycle`). Quà xanh lưu số lượt ở trường `green` của từng trò, riêng thị trấn lưu phút hết hạn. Bốn vải vụn đổi được ba phần vải cho xưởng may. Kiểm tra: `node --test frontend/src/games/recycle/rules.test.mjs backend/games/recycle/recycle.test.js` và `e2e/recycle.e2e.cjs`.

### Đế chế năng lượng — /de-che-nang-luong
Trò thứ mười dùng ví chung, bảng `energies`, API `/energy/*`, không cộng thêm vốn. Trại mới có sẵn một pin mặt trời và 30 số điện, khu phố luôn cần nối điện nên ví rỗng vẫn chơi được. Thời tiết, ngày đêm và giá điện đổi mỗi 10 phút, tính từ giờ máy chủ nên mọi người thấy giống nhau. Điện và nhiên liệu lưu theo phần mười, `advance` chạy bù từng phút, tối đa 24 giờ.
Bảng dây sinh từ một mã số và luôn giải được. Trình duyệt gửi cả danh sách lần xoay một lần, máy chủ xoay lại rồi mới trả tiền, xem `board`, `flow` và `judge` trong `rules.mjs`. Chín trò kia làm việc thật thì sinh thêm khu cần nối. Điện cấp cho trò khác lưu số lượt ở trường `power`, riêng thị trấn lưu phút hết hạn. Nhiên liệu ủ từ rác hữu cơ hoặc nông sản. Kiểm tra: `node --test frontend/src/games/energy/rules.test.mjs backend/games/energy/energy.test.js` và `e2e/energy.e2e.cjs`.

### Công ty xây dựng — /cong-ty-xay-dung
Trò thứ mười một dùng ví chung, bảng `builders`, API `/build/*`, không cộng thêm vốn. Công ty mới có sẵn ít vật liệu và khu phố luôn có việc không tốn vật liệu nên ví rỗng vẫn chơi được. Mỗi công trình qua bốn bước: làm móng, dựng khối theo bản vẽ, hoàn thiện, bàn giao. Giờ tính theo đồng hồ máy chủ nên đi vắng vẫn xây tiếp.
Bản vẽ sinh từ một mã số và luôn giải được: xếp khối trên lưới 3×3, 4×4 hoặc 5×5 sao cho nhìn từ trước và từ bên đúng độ cao, ít khối nhất được 3 sao. Trình duyệt gửi độ cao từng ô một lần, máy chủ chấm lại, xem `plan`, `fits` và `judge` trong `rules.mjs`. Mười ba trò kia làm việc thật thì sinh thêm đơn đặt xây. Giá vật liệu đổi mỗi 10 phút. Tầng xây thêm cho trò khác lưu vĩnh viễn ở trường `wing`, tối đa 3. Hàng tái chế mã 32–34 đổi được thành thép, kính và gạch. Kiểm tra: `node --test frontend/src/games/build/rules.test.mjs backend/games/build/build.test.js` và `e2e/build.e2e.cjs`.

### Gara ô tô — /gara-o-to
Trò thứ mười hai dùng ví chung, bảng `garages`, API `/garage/*`, không cộng thêm vốn. Khu phố luôn có xe cần sửa và không tốn đồ nghề nên ví rỗng vẫn chơi được. Mỗi xe qua ba bước: lắp hộp máy, rửa và chờ sơn khô, trả khách. Giờ tính theo đồng hồ máy chủ.
Hộp máy sinh từ một mã số và luôn có cách đạt 3 sao: lắp bánh răng ba cỡ vào trục để truyền sức quay từ động cơ tới bánh xe đúng chiều, thêm quạt mát và đèn. Trình duyệt gửi danh sách bánh đã lắp một lần, máy chủ tính lại chiều quay rồi chấm sao, xem `plan`, `turn` và `judge` trong `rules.mjs`. Mười ba trò kia làm việc thật thì sinh thêm xe hỏng. Giá đồ nghề đổi mỗi 10 phút.
Bảo dưỡng cho trò khác lưu giờ hết hạn ở trường `care`, mỗi lần 3 giờ thật, cộng dồn tối đa 12 giờ, riêng thị trấn lưu phút hết hạn. Tám xe cổ mua, sửa, sơn màu và trưng bày, mỗi xe tăng tiền công 3%. Hàng tái chế mã 32, 33, 35 đổi được thành nhông xích, sơn và nệm. Kiểm tra: `node --test frontend/src/games/garage/rules.test.mjs backend/games/garage/garage.test.js` và `e2e/garage.e2e.cjs`.

### Quản lý sân bay — /quan-ly-san-bay
Trò thứ mười ba dùng ví chung, bảng `airports`, API `/airport/*`, không cộng thêm vốn. Khu phố luôn có khách đi máy bay nhỏ và không tốn đồ dùng nên ví rỗng vẫn chơi được. Mỗi chuyến qua ba bước: xếp chỗ, bay, hạ cánh nhận tiền. Giờ tính theo đồng hồ máy chủ.
Khoang ghế sinh từ một mã số và luôn có cách để mọi khách đều vui: mỗi khách có một hoặc hai điều ước như ngồi sát cửa sổ, sát lối đi, hàng đầu, hàng cuối, cạnh bạn hoặc xa một người. Trình duyệt gửi số ghế của từng khách một lần, máy chủ chấm lại, xem `plan`, `met` và `judge` trong `rules.mjs`. Mười ba trò kia làm việc thật thì sinh thêm đoàn đặt vé. Giá đồ dùng đổi mỗi 10 phút.
Đưa khách du lịch tới trò khác thì lưu số lượt ghé ở trường `tour`, mỗi lượt được thêm xu khi trò đó kiếm tiền, chờ tối đa ba đoàn. Số lượt, số xu và hàm `greet` nằm ở `visit.mjs`. Tám đường bay mới mở, khai trương, sơn máy bay rồi nhận bưu thiếp, mỗi tấm tăng tiền công 3%. Hàng tái chế mã 31, 32, 35 đổi được thành suất ăn, phụ tùng và quà bay. Kiểm tra: `node --test frontend/src/games/airport/rules.test.mjs backend/games/airport/airport.test.js` và `e2e/airport.e2e.cjs`.

### Xưởng nội thất — /xuong-noi-that
Trò thứ mười bốn dùng ví chung, bảng `furnitures`, API `/furniture/*`, không cộng thêm vốn. Khu phố luôn có ghế cũ cần làm lại và không tốn vật liệu nên ví rỗng vẫn chơi được. Mỗi đơn qua ba bước: xẻ gỗ, khô sơn, giao khách. Giờ tính theo đồng hồ máy chủ.
Tấm gỗ 5×5, 6×6 hoặc 7×7 sinh từ một mã số và luôn giải được: chia thành các miếng chữ nhật, mỗi miếng chứa đúng một con số bằng số ô của nó. Trình duyệt gửi danh sách miếng đã xẻ một lần, máy chủ chấm lại, xem `plan`, `right` và `judge` trong `rules.mjs`. Mười ba trò kia làm việc thật thì sinh thêm đơn đặt hàng. Giá vật liệu đổi mỗi 10 phút.
Mỗi trò bày được ba món nội thất, lưu số món ở trường `decor` của trò đó. Trò làm việc thật thì sinh lượt tiền thuê, mỗi nơi giữ tối đa 10 lượt tới khi ghé thu; mức giá ở `decor.mjs`. Tám mẫu đẹp mở, xẻ gỗ, dán keo rồi sơn, mỗi mẫu tăng tiền công 3%. Ba món của Nhà máy tái chế đổi được thành ốc vít, vải bọc và bông nệm. Kiểm tra: `node --test frontend/src/games/furniture/rules.test.mjs backend/games/furniture/furniture.test.js` và `e2e/furniture.e2e.cjs`.

### Thị trấn hạnh phúc — /thi-tran-hanh-phuc
Tạo thị trấn lần đầu góp 180 xu vào ví. Chạm một cơ sở để mở một trong mười ba trò. Thị trấn cũ được tự thêm cảng, xưởng may, nhà máy tái chế, đế chế năng lượng, công ty xây dựng, gara, sân bay và xưởng nội thất vào ô trống sát đường. Nối công trình vào đường trung tâm, mở đất từ 7×7 đến 15×15. Mỗi phút cập nhật dân số, tiêu thụ, thuế và tiền thuê nhà, tối đa 8 giờ mỗi lần tính bù. Lễ hội mỗi 10 phút nhân đôi thuế. Dân số làm tăng sức mua tại siêu thị và tần suất khách ghé quán.
Bản 2.0 đánh số ô theo `20*y+x`; thị trấn cũ (`11*y+x`) được hàm `upgrade` đổi một lần, giữ nguyên vị trí công trình. Hai đường trung tâm chia đất thành khu công nghiệp, thương mại, cảng biển và dân cư. Cấp nhà lưu ở `lv`. Người, xe và tàu trên bản đồ tính vị trí từ giờ máy chủ, không tốn thêm yêu cầu.
Kho (`?tab=kho`): `chain.mjs` đọc dữ liệu cả mười bốn trò trong một câu SQL để dựng tồn kho, cảnh báo, gợi ý, xe và tàu. `logistics.mjs` liệt kê các tuyến chuyển hàng; mỗi lần chuyển gọi thẳng API sẵn có của trò giữ hàng hoặc mở xe tải.
Tài chính (`?tab=tai-chinh`): bảng `business_ledger` cộng thu chi theo giờ và theo trò, do trigger trong `backend/site/businessWallet.js` tự ghi mỗi khi tiền đổi, giữ 62 ngày, không tính vốn mở trò. Biểu đồ dùng giờ Việt Nam. Thêm trò dùng ví chung thì thêm vào `sources` và `keys` trong tệp đó. Bảng tỷ phú chỉ gửi tên và số tiền trong ví, người chơi ẩn tên được.
Mã sáu số trong mục Bạn bè chỉ cho xem thị trấn, không cấp quyền quản lý hay xem ví, kho và mục tiêu. Kiểm tra: `node --test frontend/src/games/town/*.test.mjs backend/games/town/town.test.js` và `e2e/town.e2e.cjs`.

**Nhân viên và tự động hóa** (`?tab=nhan-vien`): mỗi cơ sở thuê một người quản lý, ba cấp giá 150, 400 và 900 xu, trả từ ví chung. Mỗi ca 5 phút làm tối đa 4, 8 hoặc 14 việc theo cấp, lương 1 xu mỗi việc đã làm. Ví luôn được chừa lại 0, 200, 1.000 hoặc 5.000 xu (mặc định 200). Khi chủ vắng, ca được làm bù tối đa 8 giờ. Không có tiến trình chạy nền: `backend/site/staff.js` làm bù khi chủ mở bất kỳ trò nào trong chuỗi, lưu ở bảng `staffs`. Việc của từng người nằm trong `frontend/src/games/town/shift.mjs`, luôn đi qua luật sẵn có của từng trò; giá và lời mô tả ở `crew.mjs`.

**Nhiệm vụ** (`?tab=nhiem-vu`), API `/quests/*`, trạng thái lưu ở `quest` trong dữ liệu thị trấn với số phiên bản riêng:
- Lễ hội mùa đổi mỗi tuần theo mùa của nông trại, tính từ 0 giờ thứ Năm giờ Việt Nam. Mười ba việc, mỗi trò một việc, đếm từ lần đầu mở thị trấn trong tuần; món hợp mùa tính gấp đôi. Mỗi việc 60 xu. Xong cả mười ba thì tốn suất dự trữ để mở hội: 300 xu, công trình quà, trang phục cư dân và 10 phút lễ hội. Đã có quà thì nhận gấp đôi xu.
- Chuỗi nhiệm vụ gồm sáu chương làm lần lượt. Xong cả sáu có cổng vàng, rồi lặp lại với mục tiêu cao hơn, tối đa gấp 5.
- Hợp đồng lớn: ba lời mời mỗi ngày, nhận một cái một lúc, giao trong 24 giờ từ kho trại, nhà máy, xưởng may và cảng. Giao đủ được trả 1,5 lần giá thường, hết hạn thì trả giá thường cho phần đã giao.
- Mục tiêu và thưởng lễ hội, cỡ hợp đồng nhân 1, 2, 4, 7 theo cấp thị trấn. Chữ và số liệu ở `tales.mjs`, luật ở `quests.mjs`. Trại và nhà máy đếm món đã làm ở `got`. `backend/site/whole.js` đọc và ghi cả mười bốn trò trong một giao dịch, dùng chung cho nhân viên, nhiệm vụ và giao thương. Kiểm tra: `node --test frontend/src/games/town/quests.test.mjs backend/site/quests.test.js`.

**Chợ và giao thương** (`?tab=cho`), API `/trade/*`, mã ở `backend/site/trade.js`, số liệu ở `trade.mjs`, lấy và cất hàng ở `stores.mjs`:
- Mở khi thị trấn từng đạt 15 cư dân. Người mới vẫn được nhận quà, vào nhóm, nhờ góp hàng và góp tàu.
- Mua bán: tối đa 6 tin, mỗi tin 50 món, giá từ 50% đến 200% giá gốc, treo 48 giờ, phí chợ 5% trừ vào người bán. Hàng bán và tiền đặt mua bị giữ ngay khi đăng. Có thể đăng riêng cho một bạn.
- Mọi thứ gửi cho người khác vào bảng `parcels` để họ tự nhận, nên máy chủ không sửa ván của người khác. Món chưa có chỗ cất thì nằm lại trong hộp thư.
- Tặng quà và góp giúp: chỉ gửi hàng, tổng tối đa 300 xu giá gốc mỗi ngày. Lời nhắn và tên hợp tác xã chọn từ danh sách có sẵn.
- Hợp tác xã: lập mất 300 xu, tối đa 12 người. Mỗi tuần hai tàu chung, bốn món mỗi tàu, lượng hàng theo số người và số tàu đã chở. Góp được trả giá gốc ngay, tàu đầy thêm 60% phần đã góp.
- Thi đua tuần: tự ghi danh. Điểm gồm hạnh phúc, dân số, cấp nhà, trang trí, quà lễ hội và tiền trong ví (tối đa 200 điểm), cộng 5 điểm mỗi tim, tối đa 10 tim. Từ ba người ghi danh, ba hạng đầu nhận 500, 300, 200 xu, còn lại 50 xu, gửi khi mở mục Chợ tuần sau. Tuần đổi lúc 0 giờ thứ Năm giờ Việt Nam.
- Không gửi mã người chơi ra ngoài, chỉ gửi tên và mã thị trấn. Kiểm tra: `node --test frontend/src/games/town/trade.test.mjs backend/site/trade.test.js`.

### Trốn tìm hóa vật 3D · /tron-tim-hoa-vat-3d

Đấu máy hoặc chơi online 2–12 người bằng mã phòng, có máy bù chỗ. Phe trốn có 12 giây chuẩn bị và cần sống sót 90 giây. WASD, mũi tên hoặc cần cảm ứng để đi. Space để đổi hình hoặc quét ô hiện tại và bốn ô kề. Quét hụt chờ 4 giây. Mỗi 20 giây hiện gợi ý vùng ẩn nấp.

### Đại chiến âm nhạc · /dai-chien-am-nhac

Nhấn D F J K hoặc chạm bốn làn theo nhạc. Đấu máy hoặc online 2–8 người, máy bù chỗ. Có 5 bài tự soạn, mỗi bài 48 giây và ba độ khó. Bốn bài mới nằm ở `frontend/src/games/beat/songs.mjs`, trình duyệt tổng hợp tiếng bằng `synth.mjs` nên không cần tệp âm thanh; nốt chơi lấy thẳng từ giai điệu.

### Tìm điểm khác biệt · /tim-diem-khac-biet

Đấu bot hoặc chơi online 2–8 người. Ba vòng tranh, mỗi vòng 5, 7 hoặc 9 điểm khác biệt theo độ khó. Chạm đúng trước nhận một điểm, chạm sai chờ 2 giây.

### Trường học ma ám 3D · /truong-hoc-ma-am-3d

Phối hợp cùng bot hoặc online 2–6 người. W/S tiến lùi, A/D quay, F bật tắt đèn, E ẩn trong tủ tím. Thu bùa, cứu người bằng cách đến gần và đưa một người thật tới cổng xanh.

### Múa lân ngày Tết · /mua-lan-ngay-tet

Phối hợp đầu và đuôi lân với bot hoặc phòng 2–6 người, ghép cặp theo thứ tự vào phòng. A/← cúi, Space bật cao, D/→ vươn. Một đội cần vượt ít nhất nửa số cọc. Nhiều đội thi điểm.

### Biệt đội gỡ bom · /biet-doi-go-bom

Giải đố phối hợp với bot hoặc phòng 2–6 người. Người thao tác phát cặp ký hiệu, chuyên gia tra sổ và gửi chỉ dẫn để cả đội giải bảng. Đổi vai sau mỗi khóa. Sai ba lần hoặc hết giờ thì thua.

### Thám tử phá án 3D · /tham-tu-pha-an-3d

Điều tra tám vụ trộm (hồ sơ ở `frontend/src/games/detective/cases.mjs`) cùng bot hoặc trong phòng 2–6 người. Chạm các điểm đánh số, chọn dụng cụ, đối chiếu camera với lời khai. Năm vụ sau có vật chứng giả hoặc nhật ký chỉ ghi người vắng mặt. Tìm đủ sáu manh mối và bỏ phiếu theo đa số người thật.

### Tàu ngầm gặp nạn 3D · /tau-ngam-gap-nan-3d

Phối hợp 2–8 người online hoặc chơi cùng hai bot. Chạm nút trạm hay nhấn 1–8 để sửa chữa, giữ oxy, bơm nước hoặc tăng tốc. Khi sonar báo vật cản, chọn nổi hoặc lặn trước khi đồng hồ về 0. Máy phụ trách các trạm kỹ thuật, người chơi quyết định hướng. Bốn vùng biển với hành trình giới hạn 120 giây.

### Đại chiến bóng né 3D · /dai-chien-bong-ne-3d

Chơi cùng bot hoặc online 2–12 người, từ 1 đấu 1 đến 6 đấu 6, trên ba sân. Máy bù ghế trống. WASD, phím mũi tên hoặc cần cảm ứng để chạy, Space để ném, Q để lướt né, E để bắt bóng. Bắt được bóng thì loại người ném và cứu một đồng đội. Mỗi hiệp 40 giây, thắng hai hiệp trước là thắng trận, tối đa ba hiệp.

### Bóng chuyền bãi biển 3D · /bong-chuyen-bai-bien-3d

Chơi cùng máy hoặc online 2–6 người. Chọn 1 đấu 1, 2 đấu 2 hoặc 3 đấu 3. Máy bù ghế trống. Dùng WASD, phím mũi tên hoặc cần cảm ứng để đón bóng. Space để giao, nhảy đập hoặc chắn bóng. E để chuyền. Chọn trận tới 7, 15 hoặc 21 điểm, phải hơn 2 điểm mới thắng, không tính giờ.

### Bịt mắt chỉ đường 3D · /bit-mat-chi-duong-3d

Một người dẫn và một người bịt mắt mỗi đội. Chơi với bot hoặc lập phòng 2–8 người, tối đa 4 đội. Dùng WASD, mũi tên hoặc nút trên màn hình để gửi chỉ dẫn hay đi từng ô. Thu đủ ngọc và tới cờ trong 120 giây. Chơi lại đổi vai và tạo mê cung mới.

### Đấu trường robot 3D · /dau-truong-robot-3d

Chơi cùng bot hoặc online 2–8 người. Tùy chọn ba khung robot, ba loại súng và ba đấu trường. WASD hoặc phím mũi tên để đi, giữ Space bắn tự ngắm và nhấn E bật khiên. Có cần và nút cảm ứng. Hạ 5 đối thủ hoặc dẫn đầu khi hết 90 giây để thắng.

### Biệt đội cứu hỏa 3D · /biet-doi-cuu-hoa-3d

Sáu địa điểm, mỗi nhiệm vụ 120 giây. Chơi cùng hai bot hoặc lập phòng 2–8 người. Bot bù đủ ba thành viên và thay người rời trận. Dùng WASD hoặc phím mũi tên để đi, giữ Space phun nước, nhấn E cõng hoặc đặt người xuống. Trạm chữ thập xanh nhận người và nạp nước. Trên điện thoại dùng cần và hai nút cảm ứng.

### Thần giao cách cảm · /than-giao-cach-cam

Chơi với bot hoặc lập phòng online 2–12 người. Chọn 3, 5 hoặc 10 câu từ 36 câu hỏi. Trong 20 giây mỗi người chọn kín một đáp án. Mỗi người cùng đáp án đem lại một điểm, bỏ lượt không tính. Với hai người, cùng thắng nếu trùng ít nhất nửa số câu. Xem lại các câu và tỷ lệ hợp ý khi kết thúc.

### Tam sao thất bản · /tam-sao-that-ban

Viết câu, truyền tranh rồi đoán luân phiên 3, 5 hoặc 7 lượt. Chơi cùng bot hoặc phòng 2–12 người, máy bù tối thiểu 3 ghế. Cuối ván xem từng cuốn sổ, phát lại nét vẽ và bình chọn trang yêu thích.

### Các trò chơi trên một thiết bị

Các trò này không có phòng online. Mỗi trò gồm `rules.mjs`, `rules.test.mjs` và giao diện trong `frontend/src/games/<thư mục>/`. Kiểm thử luật bằng `node --test frontend/src/games/<thư mục>/rules.test.mjs`, chơi thử tất cả bằng `node e2e/solo15.e2e.cjs` (Playwright, Chrome, cần trang đang chạy).

| Đường dẫn | Thư mục | Nội dung |
| --- | --- | --- |
| `/danh-chuyen` | `danhchuyen` | Đánh chuyền: tung bóng, nhặt que theo bàn, một mình |
| `/da-cau` | `dacau` | Đá cầu: tâng bằng chân, gối, đầu hoặc đấu qua lưới 11, 21 điểm |
| `/nem-lon` | `nemlon` | Ném lon: tháp nhiều tầng, tính điểm theo lượt cho 1–2 người |
| `/co-vay` | `covay` | Cờ vây 9×9 và 13×13: luật Ko, kiểm quân chết rồi tự tính đất |
| `/chiem-lanh-tho` | `dicewars` | Tung xúc xắc chiếm đất, 3–5 phe, 3 mức máy |
| `/hanh-trinh-the-bai` | `deckrogue` | Xây bộ bài leo 6 tầng tháp |
| `/rot-nuoc-phan-mau` | `watersort` | Rót nước: 72 màn chia 3 độ khó, gợi ý, đi lại, ống phụ, bàn chung mỗi ngày |
| `/giai-cuu-ket-xe` | `rushhour` | Bãi xe 6×6, 20 màn, chấm sao theo số nước tối ưu |
| `/mat-chuoc-xep-tang` | `mahjong` | Mạt chược xếp tầng, 3 thế bài; gợi ý và xáo bài cộng 15 giây |
| `/noi-dong-mau` | `flowfree` | 30 màn nối màu phủ kín bàn 5×5, 6×6, 7×7 |
| `/bong-ro` | `basketball` | Ném rổ 60 giây, sinh tồn, đấu máy; luật thật 2–3 điểm theo vạch và ném phạt, hoặc kiểu vui nhân điểm |
| `/pha-gach` | `breakout` | Phá gạch 15 màn hoặc vô tận, 5 vật phẩm |
| `/ban-bi-sat` | `pinball` | Bắn bi sắt 2 bàn, có đường dốc và Multiball |
| `/giai-o-chu` | `crossword` | Ô chữ tiếng Việt 8 chủ đề, tự lưu ô chữ dở, ô chữ chung mỗi ngày |
| `/bau-cua-tom-ca` | `baucua` | Bầu cua online 2–6 người hoặc chơi với 3 máy: đoán 3 lượt mỗi ván, trúng mặt xúc xắc thì cộng điểm, không đặt cược |
| `/dua-thuyen-rong` | `dragonboat` | Gõ trống theo nhịp, đổi làn né xoáy nước, đua 1000 m, mọi thuyền đều về đích và xếp đủ hạng |
| `/co-ganh` | `coganh` | Cờ gánh 5×5: gánh và vây để đổi màu quân, bật tắt được luật thế mở (bị mở là phải vào gánh) |
| `/rung-chuong-vang` | `quiz` | Rung chuông vàng: 300 câu, 5 chủ đề, 19 thí sinh máy hoặc phòng online 2–20 người (5, 10 hoặc 15 câu) |
| `/chiec-non-ky-dieu` | `wheel` | Quay nón, đoán chữ, giải ô chữ tiếng Việt cho 1–3 người; chỉ người giải được giữ điểm vòng |
| `/mat-danh` | `codenames` | Mật danh online 2–4 người (máy bù chỗ trống), hai đội, bốc ngẫu nhiên đội đi trước (9 thẻ, đội sau 8), đội trưởng gợi ý, điệp viên mở thẻ |
| `/meo-no` | `meowboom` | Mèo nổ online 2–5 người, bàn 3–5 ghế có máy bù chỗ trống: rút bài, gỡ mèo; bị xin bài thì tự chọn lá đưa; ai cũng Chặn được và chặn lại được lá Chặn |
| `/co-tu-dong` | `autobattler` | Mua quân, ghép sao, kích hoạt tộc hệ rồi tự giao tranh |
| `/ban-bong-mau` | `bubbles` | Bắn bóng: Vô tận và 30 màn giải đố |
| `/giai-tranh-so` | `nonogram` | 30 tranh số 5×5 đến 10×10, mỗi tranh chỉ có một lời giải, tranh chung mỗi ngày |
| `/bong-ban` | `pingpong` | Bóng bàn (bàn chuẩn ra ngoài mất điểm hoặc bàn có thành, hơn 2 điểm mới thắng) và Air Hockey, đấu máy hoặc cùng máy |

### Thử thách cá nhân

Trong mỗi trò, mở **Cách chơi → Thử thách cá nhân** để chọn một mục tiêu Dễ, Vừa hoặc Khó. Có thể bỏ giới hạn giờ trước khi chọn. Đồng hồ tính cả thời gian rời trang. Người chơi mở lại mục này để xác nhận hoàn thành hoặc dừng lượt. Kỷ lục cá nhân lưu trong trình duyệt theo người chơi và trò chơi, không tác động kết quả thi đấu online. Khi thêm trò, khai báo ba mục tiêu trong `frontend/src/trails.mjs` theo mã ảnh bìa của hướng dẫn.

Phá gạch, Bắn bóng màu, Đánh chuyền, Đá cầu và Bóng bàn có thêm mức Cao thủ riêng trong phần thiết lập ván chơi.

## Đợt game và tính năng bổ sung

- Dân gian: `/nhay-bao-bo`, `/leo-cot-mo`, `/bit-mat-bat-de`.
- Đối kháng và cờ: `/dau-xe-tang`, `/khuc-con-cau-ban`, `/co-chiem-goc`, `/co-vay-vua`.
- Giải đố và chữ: `/thap-den`, `/toa-nha-choc-troi`, `/xep-mau-luc-giac`, `/xep-chu` (từ điển dùng chung `games/words/words.txt`).
- Sudoku đua 2 người: phòng ở `backend/games/sudoku/duel.js`, giao diện `Duel.jsx`.
- Sảnh online hiện số người đang online, số phòng chờ, số trận đang đấu và trò đang được chơi.
- Kiểm thử từng game: `node --test frontend/src/games/<id>/rules.test.mjs`.
