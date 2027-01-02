# Chơi Vui · Quy trình phát hành

## Kiểm tra trước khi phát hành

Dùng Node 24 và cài các phụ thuộc của frontend, backend theo README. Chạy từ thư mục gốc trên máy thử nghiệm. Cấu hình Playwright và CHROME_PATH cho các tệp e2e. Không trỏ kiểm thử vào dữ liệu thật.

```powershell
npm run release:check
if ($LASTEXITCODE) { throw 'Lỗi đóng gói' }
node --test --test-concurrency=1 'backend/**/*.test.js' 'frontend/src/**/*.test.mjs' serve.test.mjs
if ($LASTEXITCODE) { throw 'Lỗi kiểm thử' }
$cases = @(Get-ChildItem -Path ./e2e -Filter '*.e2e.cjs' -File)
if (!$cases.Count) { throw 'Không tìm thấy kịch bản e2e' }
foreach ($file in $cases) {
  node $file.FullName
  if ($LASTEXITCODE) { throw $file.Name }
}
npm run load:test
if ($LASTEXITCODE) { throw 'Lỗi tải' }
```

Kiểm tra gói frontend, tài nguyên offline, biểu tượng và backend tại bước đóng gói. Bài tải dùng SQLite trong bộ nhớ trên localhost. Đo lại độ trễ ở môi trường thử nghiệm có cấu hình tương đương máy thật trước khi tăng lưu lượng.

## Dữ liệu SQLite cục bộ

Kiểm tra DB_PATH của tiến trình và tệp .env trước khi chạy. Mặc định dùng players.sqlite ở gốc dự án. Với Turso/Vercel, dùng quy trình xuất bên dưới. Lệnh backup cục bộ từ chối chạy nếu phát hiện cấu hình đám mây. Lệnh restore chỉ tạo tệp SQLite mới trên máy.

```powershell
npm run backup
npm run verify -- "backups/<mã>/players.sqlite"
npm run restore -- "backups/<mã>/players.sqlite" "recovered.sqlite"
```

Thay đường dẫn bằng kết quả của lệnh backup. Giữ cả tệp .sha256 bên cạnh bản sao. Mã kiểm tra giúp phát hiện hỏng khi lưu hoặc truyền. Chỉ dùng bản sao từ nguồn đáng tin cậy. Bản sao chứa dữ liệu người chơi và báo cáo nhạy cảm. Lưu trong thư mục riêng có kiểm soát truy cập, mã hóa khi lưu ngoài máy. Nên sao lưu hằng ngày và trước mỗi bản phát hành, thử khôi phục định kỳ.

Khôi phục tạo tệp mới trên hệ thống hỗ trợ liên kết cứng, xóa các phiên đăng nhập cũ nếu có. Kiểm tra số người chơi và số ván trên bản thử. Khi cần chuyển đổi, tạm dừng ghi, giữ lại dữ liệu mới nhất, dừng máy chủ, đổi DB_PATH sang bản đã xác minh rồi khởi động lại. Các thay đổi sau mốc sao lưu cần đối soát riêng.

## Phát hành và theo dõi

Giữ gói phiên bản trước. Triển khai thử với HTTPS, kiểm tra /healthz trên máy chạy serve.mjs, vào sảnh, kết thúc một ván, kiểm tra XP và tải lại PWA. /healthz chỉ kiểm tra tiến trình HTTP. Nếu có lỗi, tạm dừng phát hành, chuyển về gói trước và kiểm tra lại trước khi mở lưu lượng. Chỉ chuyển dữ liệu khi thật sự cần.

Trang /quan-tri đã ngừng dùng khi bỏ đăng nhập, xem README. Khi có cách vào mới: bấm Làm mới để xem lỗi 7 ngày gần nhất. Trình duyệt chỉ gửi nhóm lỗi và khu vực, tối đa một lần mỗi 30 giây trong trang. Lỗi API được tổng hợp tại bộ xử lý yêu cầu. Dữ liệu do trình duyệt gửi có thể thiếu hoặc không chính xác. Đối chiếu nhật ký máy chủ và các phép thử thực tế. Khi dịch vụ hoặc cơ sở dữ liệu ngừng hoạt động, cần giám sát từ bên ngoài.

Trong Kiểm duyệt, xem mô tả và bản chụp giới thiệu, đối chiếu mã ván trước khi xử lý. Hạn chế tương tác kéo dài 24 giờ cho từng quyết định. Gỡ sớm không khôi phục phần giới thiệu đã xóa. Danh sách ưu tiên báo cáo đang chờ và hiển thị tối đa 100 mục. Người chơi được nhận diện theo cookie.

## Dev và production

Dùng npm run dev để phát triển. Với production, chạy npm run release:check rồi npm start. Dùng cấu hình riêng cho mỗi môi trường để tránh ghi dữ liệu thử vào production. npm run load:disk thử tải bằng SQLite tạm trên máy cục bộ.

Đặt ALERT_WEBHOOK trên máy chủ để nhận cảnh báo qua HTTPS. Hệ thống gửi khi có một lỗi máy chủ hoặc 5 lỗi trình duyệt cùng nhóm trong 5 phút. Mỗi nhóm cách nhau ít nhất 15 phút giữa hai lần gửi.

Để sao lưu Turso, đăng nhập CLI vào đúng tổ chức rồi chạy npm run backup:turso -- TEN_DATABASE. Kiểm tra bằng npm run verify -- FILE. Đối chiếu giao dịch gần nhất vì bản xuất có thể chậm hơn dữ liệu hiện tại. npm run restore:turso -- FILE restore-tenmoi tạo một cơ sở dữ liệu mới từ bản đã xóa phiên cũ. Thao tác này có thể phát sinh phí và không chuyển kết nối đang dùng.
