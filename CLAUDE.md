# Quy tắc làm game trong Chơi Vui

Đọc trước khi thêm game mới hoặc sửa game cũ. Cách chạy, triển khai và luật từng trò nằm trong `README.md`.

## 1. Chọn chế độ ở ngoài, vào trong chỉ để chơi

Mở một game từ kho thì **không được vào thẳng ván chơi**. Người chơi phải thấy màn hình bắt đầu, **chọn xong chế độ, độ khó, luật ở đó**, rồi mới bấm **▶ Bắt đầu chơi**.

- Dùng `StartScreen` và `Choices` trong `frontend/src/StartScreen.jsx`. Ảnh bìa, tên và mô tả lấy tự động từ `catalog` và `guides.jsx`. Mẫu: `games/link/Link.jsx` (chỉ có độ khó), `games/caro/Caro.jsx` (đấu máy, cùng máy, phòng online), `games/marbles/Marbles.jsx` (nhiều chế độ và phòng online).
- Mọi lựa chọn trước ván nằm ở màn hình bắt đầu. Chỉ hiện lựa chọn hợp với chế độ đang chọn, ví dụ Độ khó chỉ hiện khi Đấu máy. Luôn có sẵn một lựa chọn mặc định.
- Trong ván **không** đặt tab chế độ, nút độ khó hay ô bật tắt luật. Chỉ có một nút **⚙ Đổi chế độ** (hoặc Đổi độ khó) để quay ra màn hình bắt đầu, hỏi lại nếu đang chơi dở hoặc đang giữ ghế trong phòng. Dùng `<ModeButton onClick={…}>⚙ Đổi chế độ · Đấu máy · Khó</ModeButton>` trong `frontend/src/ModeButton.jsx`: nút tự hiện trên thanh đầu trang, sau nút Về kho, cùng chỗ cùng cỡ ở mọi game; phần sau dấu · hiện cạnh tên game. Nút Rời phòng cũng dùng `ModeButton`. Đừng tự đặt nút này trong khung game hay viết CSS riêng cho nó.
- Chế độ online: bấm bắt đầu thì vào sảnh để tìm trận, tạo phòng hoặc nhập mã.
- Có link mời `?phong=<mã>` hoặc đang giữ ghế trong phòng thì bỏ qua màn hình bắt đầu và vào thẳng phòng.
- Đồng hồ, lượt của máy, âm thanh và việc ghi kết quả chỉ chạy sau khi bấm bắt đầu.
- Bấm Chơi lại hoặc Ván mới thì vào ván luôn với lựa chọn cũ, không quay ra ngoài.
- Game không có gì để chọn vẫn phải có `StartScreen`, chỉ là không truyền lựa chọn. Có lưu ván dở thì cho chọn Chơi tiếp hoặc Ván mới, mẫu: `games/stars/Stars.jsx`.
- Không bắt bấm bắt đầu hai lần liên tiếp. Ngoại lệ: thử thách mỗi ngày chỉ có một lượt thì được hỏi thêm một lần trước khi tính giờ.

## 2. Các chỗ phải đăng ký game mới

Mọi game:

| Tệp | Việc cần làm |
| --- | --- |
| `frontend/src/games/<id>/` | Mã, CSS và kiểm thử của game |
| `frontend/src/main.jsx` | Thêm đường dẫn vào `games` bằng `React.lazy` |
| `frontend/src/Home.jsx` | Vẽ ảnh bìa SVG và thêm vào `catalog` (`id`, `group`, `path`, `name`, `detail`, `Cover`). `group` là `id` của một danh mục trong `categories`; thiếu là game không hiện ở kho và trang Hướng dẫn |
| `frontend/src/hall/guides.jsx` | Thêm hướng dẫn. `id` phải trùng `path`, `cover` phải trùng `id` trong `catalog`; thiếu là nút Cách chơi bị lỗi |

Game có phòng online, thêm:

| Tệp | Việc cần làm |
| --- | --- |
| `backend/games/<id>/<id>.js`, `backend/request.js` | Xử lý phòng, nối đường dẫn API và cấp cookie khách |
| `backend/site/lounge.js` | Cách đọc phòng để hiện ở sảnh |
| `frontend/src/rooms.js` | Khóa ghế và thiết lập phòng mặc định |
| `frontend/src/progress.mjs` | Tên, biểu tượng, đường dẫn trong `GAMES` |
| `frontend/src/lounge/icons.jsx` | Biểu tượng ở sảnh |
| `frontend/src/games/ship/Invite.jsx` | Dùng lại để mời bạn; thêm đường dẫn vào `gameOf` |

Game có lưu kết quả lên máy chủ, thêm: `backend/site/plays.js`, `backend/site/hall.js`, `frontend/src/hall/Leaderboard.jsx`, và `GAMES` trong `progress.mjs`.

## 3. Cấu trúc mã

- Component chính nhận `player` gồm `name` và `type` (`guest` hoặc `user`).
- Luật chơi nằm trong `rules.mjs`, là hàm thuần, không đụng React hay DOM, có `rules.test.mjs` đi kèm. Máy chủ dùng lại chính tệp này để kiểm tra nước đi.
- Lưu trên trình duyệt bằng `read` / `save` trong `storage.js`. Khóa kỷ lục gồm tên game, `player.type`, `player.name` và mức độ.
- Đang chơi dở mà đổi mức hoặc bấm Ván mới thì hỏi lại trước khi bỏ ván.
- Backend chia ba thư mục: `backend/games/<id>/` cho mã, điểm và kiểm thử của từng game, `backend/site/` cho phần chung của trang, `backend/core/` cho cơ sở dữ liệu và đăng nhập. Không đặt tệp game ngay trong `backend/`.
- Backend không giữ trạng thái trong biến hay `setInterval`, và dùng ít câu SQL mỗi yêu cầu (lý do ở mục Vercel trong README).

## 4. Giao diện

- Chữ trên giao diện là tiếng Việt, ngắn, dễ hiểu.
- Dùng biến màu trong `styles.css` (`--surface`, `--ink`, `--accent`…) để chạy được cả giao diện sáng và tối. Nút chính dùng class `primary`.
- Class CSS của game có tiền tố riêng (`mb-`, `link-`) để không ảnh hưởng game khác.
- Hỏi lại người chơi bằng `askUser` trong `ask.js` (`await askUser('Bỏ ván đang chơi?')`), không dùng `confirm`, `alert` hay `prompt` của trình duyệt.
- Dùng lại `SoundButton`, `useGameSounds`, `BackToLibrary`, `HowToPlay`. `main.jsx` đã gắn sẵn nút Về kho và Cách chơi, đừng thêm lần nữa.
- Chơi được trên điện thoại dọc rộng 375px: không cuộn ngang, nút chạm cao khoảng 44px, bàn chơi vừa màn hình.
- Ván chơi không cuộn: khung `overflow:auto` còn tràn sẽ được `useFit.js` co lại, vẫn dài hơn thì `pages.js` tự đổi sang nút lật trang ▲▼.
- Nút chỉ có biểu tượng phải có `aria-label`. Tôn trọng `prefers-reduced-motion`.

## 5. Kiểm tra trước khi báo xong

- [ ] Mở game từ kho thấy màn hình bắt đầu, chọn từng chế độ rồi bấm nút đều vào đúng ván
- [ ] Trong ván không còn chỗ chọn chế độ, nút Đổi chế độ quay ra được
- [ ] Game online: mở link mời và tải lại trang khi đang ở phòng đều vào thẳng phòng
- [ ] Nút Cách chơi mở được và đúng luật
- [ ] Xem ở máy tính, ở 375px, giao diện sáng và tối
- [ ] `node --test` các tệp kiểm thử liên quan đều đạt
- [ ] `npm --prefix frontend run build` không lỗi
- [ ] Cập nhật `README.md` nếu có đường dẫn, lệnh hoặc luật mới
