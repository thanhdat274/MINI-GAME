# Chơi Vui · Rà soát trải nghiệm và lối chơi

Kho có 20 thẻ, tương ứng 18 nhóm trò khi gộp hai cặp 2D/3D. Các trò nhỏ bên trong Đoán từ được tính chung. Cột cuối là ý tưởng thử nghiệm, chưa phải tính năng đã triển khai. Chưa có dữ liệu hành vi để kết luận về tỷ lệ quay lại.

| Trò | Điểm nên phát huy | Thử nghiệm đề xuất |
|---|---|---|
| UNO | Tùy luật, bot và phòng đông người | Đặt nút chơi nhanh một ván lên đầu, thu gọn tùy chọn. Đưa mã phòng vào sảnh chung. |
| Kéo co | Canh nhịp, hiệp phụ | Sau hiệp hiện số nhịp chuẩn và ai cứu đội ở nhịp cuối. |
| Bắn bi | Thi đấu đôi mang màu sắc sân trường | Thử thách ít cú bắn nhất trên cùng thế bi mỗi ngày. |
| Đuổi hình bắt chữ | 180 câu, chơi nhóm | Ưu tiên câu cả nhóm ít gặp, sau ván cho xem lại câu sai và lời giải. |
| Đặt bom mê cung | Ba bản đồ, cùng máy, online, 2D/3D | Thêm nhiệm vụ phối hợp hai người phá đường thoát trước giờ đóng cửa. |
| Rắn săn mồi | Sinh tồn có vòng bo, chơi tính giờ | Cho người bị loại theo dõi đối thủ vừa hạ mình và đăng ký ván kế. |
| Nối hình | Combo, gợi ý, đảo bàn | Bàn chung 60 giây, so chuỗi nối dài nhất với bạn. |
| Dò mìn | Ba mức và kỷ lục thời gian | Chế độ luyện giải thích vì sao một ô chắc chắn an toàn. |
| 2048 | Hoàn tác, sao, lưu ván | Thử thách đạt 256 trong số lượt giới hạn với cùng dãy ô mới. Tách khỏi ván đang lưu. |
| Lật ảnh | Trí nhớ, thử thách chung | Đấu tiếp sức hai người, một người lật sai thì người kia tận dụng thông tin. |
| Đoán từ | Nhiều cấp, từ trong ngày, nhóm trò chữ | Đổi mô tả thẻ để người chơi biết có thể đấu bot, cùng máy và online. |
| Cờ caro | Bot có cá tính, ba độ khó, cùng máy, phòng | Cuối ván cho thử lại từ nước bỏ lỡ cơ hội chặn đối thủ. |
| Ô ăn quan | Trò dân gian có tiến trình riêng | Bài tập một nước ăn nhiều nhất, minh họa đường rải và cách tính điểm. |
| Nối từ | Anh/Việt, phòng nhóm | Chế độ hợp tác nối 20 từ, cả nhóm dùng chung ba mạng. |
| Bắn tàu | Đọc vị đối thủ | Sau ván cho tua lại các phát bắn và thời điểm phát hiện từng tàu. |
| Cá ngựa | Hai góc nhìn, phù hợp nhóm | Một thẻ chọn 2D/3D, nhớ lựa chọn. Thử luật đua nhanh chỉ cần đưa một ngựa về. |
| Cờ vua | Hai góc nhìn, bài chiếu hết hằng ngày | Sau khi hết lượt, cho xem chuỗi đáp trả chứng minh lời giải. |
| Sudoku | Ghi chú, gợi ý, nhiều mức | Gợi ý theo từng bước suy luận, để người chơi tự điền đáp án. |

## Thứ tự kiểm chứng

1. **Mời bạn**. Tạo phòng UNO riêng, nhập mã ở trang chủ trên máy khác, kiểm tra vào đúng bàn. Thử thêm mã sai, hết hạn và trùng giữa hai trò. Đối chiếu `frontend/src/rooms.js`, `backend/site/lounge.js` và `frontend/src/games/Prism.jsx`.
2. **Ghi nhận kết quả**. Với mỗi chế độ, công bố có tính XP, chuỗi ngày, nhiệm vụ hay chỉ lưu máy. Thử hoàn thành một ván rồi tải lại hồ sơ. Kiểm tra ván chỉ tính một lần. Đối chiếu `backend/site/plays.js` và `frontend/src/progress.mjs`.
3. **Tìm trò**. Giữ lối vào sảnh nhóm, thêm chơi một mình, nhập mã và chơi tiếp ở đầu trang. Đo thời gian từ mở trang đến thao tác đầu tiên trong ván, tách khách mới và người quay lại.
4. **Chơi tiếp cùng nhóm**. Thử một Đêm hội ngắn với Kéo co, Đuổi hình và một trò hiện có. Quy định cách xếp đội lẻ, tính điểm cá nhân và xử lý rời giữa vòng trước khi mở rộng. Đo tỷ lệ nhóm sang vòng hai và hoàn thành cả hội.
5. **Quay lại**. So sánh tỷ lệ chơi ván thứ hai, quay lại hôm sau và sau bảy ngày. Tách theo trò và thiết bị để tránh nhầm việc người chơi thích một trò với hiệu quả của thay đổi trang chủ.
