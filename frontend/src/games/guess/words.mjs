// Từ của trò Đoán từ. Mỗi mục là "từ|gợi ý", cách nhau bằng dấu phẩy hoặc xuống dòng.
// Sửa xong chạy: node --test src/games/guess/rules.test.mjs (trong thư mục frontend).
const pairs = (text, split = /\n/) => text.trim().split(split).map(row => row.trim().split('|'))

// Lớp 1: từ một tiếng, tối đa 5 chữ, nhìn hình là biết.
export const mam = pairs(`mèo|🐱,chó|🐶,gà|🐔,vịt|🦆,cá|🐟,bò|🐮,lợn|🐷,gấu|🐻,hổ|🐯,thỏ|🐰,chuột|🐭,khỉ|🐵,ngựa|🐴,cừu|🐑,dê|🐐,voi|🐘,rắn|🐍,rùa|🐢,ếch|🐸,cua|🦀,
tôm|🦐,mực|🦑,ốc|🐌,ong|🐝,kiến|🐜,bướm|🦋,chim|🐦,cáo|🦊,sói|🐺,nhím|🦔,sóc|🐿️,dơi|🦇,cú|🦉,công|🦚,táo|🍎,cam|🍊,chuối|🍌,nho|🍇,dưa|🍉,dâu|🍓,
lê|🍐,đào|🍑,dứa|🍍,xoài|🥭,dừa|🥥,chanh|🍋,ngô|🌽,khoai|🍠,ớt|🌶️,nấm|🍄,hành|🧅,tỏi|🧄,lạc|🥜,cơm|🍚,mì|🍜,trứng|🥚,kem|🍦,kẹo|🍬,sữa|🥛,trà|🍵,
muối|🧂,bơ|🥑,hoa|🌸,cây|🌳,lá|🍃,sao|⭐,trăng|🌙,mây|☁️,mưa|🌧️,lửa|🔥,núi|⛰️,sóng|🌊,nhà|🏠,cửa|🚪,ghế|🪑,đèn|💡,nến|🕯️,sách|📖,bút|✏️,kéo|✂️,
thước|📏,khóa|🔒,búa|🔨,rìu|🪓,kính|👓,mũ|🧢,áo|👕,quần|👖,váy|👗,giày|👟,dép|🩴,tất|🧦,găng|🧤,nhẫn|💍,bóng|⚽,diều|🪁,cờ|🚩,đàn|🎸,trống|🥁,kèn|🎺,
xe|🚗,tàu|🚂,mắt|👁️,mũi|👃,tai|👂,tay|✋,chân|🦶,răng|🦷,miệng|👄,lưỡi|👅,tim|❤️,xương|🦴,quà|🎁,cúp|🏆,thư|✉️,tiền|💵,bé|👶,
hươu|🦌,vẹt|🦜,sứa|🪼,cà|🍆,cải|🥬,phở|🍲,bia|🍺,rượu|🍷,thìa|🥄,dao|🔪,hộp|📦,túi|👜,ví|👛,đá|🪨,cầu|🌉,lều|⛺,tháp|🗼,cưa|🪚,kim|🪡,chỉ|🧵,len|🧶,pin|🔋,loa|🔊,cân|⚖️,gió|💨,bão|🌪️,băng|🧊,vua|👑,ma|👻,rồng|🐉,cung|🏹,chổi|🧹,xô|🪣,lịch|📅,vé|🎫,máu|🩸,thuốc|💊,kiếm|⚔️,khiên|🛡️,phao|🛟,thang|🪜,bánh|🍰`, /,/)

// Lớp 2–3: từ một tiếng, có câu gợi ý ngay từ đầu.
export const choi = pairs(`
bàn|Đồ vật em ngồi học, có mặt phẳng và bốn chân
bảng|Cô giáo viết phấn lên đây
phấn|Dùng để viết lên bảng đen
vở|Quyển này để em viết bài
cặp|Đựng sách vở đi học
trường|Nơi em đến học mỗi ngày
lớp|Phòng có thầy cô và các bạn cùng học
thầy|Người đàn ông dạy em học
bạn|Người cùng chơi, cùng học với em
mẹ|Người sinh ra em
bà|Mẹ của bố hoặc của mẹ
ông|Bố của bố hoặc của mẹ
anh|Con trai lớn hơn em trong nhà
chị|Con gái lớn hơn em trong nhà
nắng|Trời có cái này thì ấm và sáng
gió|Không nhìn thấy, nhưng làm lá cây rung
bão|Gió rất to kèm mưa rất lớn
sấm|Tiếng nổ to trên trời khi mưa
biển|Nơi có nước mặn và sóng
sông|Dòng nước lớn chảy ra biển
suối|Dòng nước nhỏ chảy trong rừng
rừng|Nơi có rất nhiều cây và thú hoang
đảo|Vùng đất có nước bao quanh
cát|Hạt nhỏ li ti ở bãi biển
đá|Rất cứng, có nhiều trên núi
đất|Cây cối mọc lên từ đây
ruộng|Nơi bác nông dân trồng lúa
lúa|Cây cho ta hạt gạo
gạo|Đem nấu lên thì thành cơm
rau|Món màu xanh, ăn nhiều cho khỏe
canh|Món có nước, chan vào cơm
bánh|Sinh nhật có món này và nến
đường|Thứ hạt trắng có vị ngọt
mật|Ong làm ra thứ ngọt ngào này
nước|Khát thì em uống
bát|Đựng cơm để ăn
đũa|Một đôi dùng để gắp thức ăn
thìa|Dùng để múc canh
nồi|Dùng để nấu cơm, nấu canh
chảo|Dùng để rán trứng
dao|Dùng để cắt, trẻ nhỏ không nên nghịch
cốc|Đựng nước để uống
giường|Em nằm ngủ trên đây
gối|Em kê đầu lên khi ngủ
chăn|Đắp cho ấm khi ngủ
màn|Che cho muỗi khỏi đốt
quạt|Quay tít cho em mát
gương|Soi vào thì thấy chính mình
lược|Dùng để chải tóc
khăn|Dùng để lau mặt
tóc|Mọc trên đầu, dài thì phải cắt
cổ|Nối đầu với thân, hươu có cái này rất dài
vai|Em đeo cặp ở chỗ này
bụng|Ăn no thì chỗ này căng tròn
ngón|Mỗi bàn tay có năm cái
xanh|Màu của lá cây
đỏ|Màu của lá cờ Tổ quốc
vàng|Màu của ngôi sao trên lá cờ
tím|Màu của quả cà và hoa sim
hồng|Màu nhạt hơn đỏ, cũng là tên một loài hoa
đen|Màu của ban đêm
trắng|Màu của bông và tuyết
cao|Ngược với thấp
thấp|Ngược với cao
dài|Ngược với ngắn
ngắn|Ngược với dài
nhanh|Thỏ chạy thế này
chậm|Rùa bò thế này
nóng|Mùa hè trời thế này
lạnh|Mùa đông trời thế này
vui|Khi được quà em thấy thế nào?
buồn|Muốn khóc là khi em thấy thế này
ngoan|Em bé biết vâng lời
khỏe|Không ốm, chạy nhảy được nhiều
sạch|Rửa tay xong thì tay thế nào?
ngọt|Vị của kẹo
chua|Vị của quả chanh
cay|Vị của quả ớt
mặn|Vị của muối
đắng|Vị của thuốc
chạy|Đi rất nhanh bằng hai chân
nhảy|Bật người lên khỏi mặt đất
bơi|Cá làm việc này trong nước
bay|Chim làm việc này trên trời
hát|Cất giọng theo điệu nhạc
múa|Uốn tay, bước chân theo nhạc
vẽ|Dùng bút màu để làm ra bức tranh
đọc|Nhìn chữ rồi nói thành tiếng
ngủ|Nhắm mắt vào buổi tối để làm việc này
cười|Vui thì em làm thế này
khóc|Buồn thì nước mắt chảy ra
thuyền|Đi trên sông nước, có mái chèo
cầu|Bắc qua sông để đi sang bên kia
hổ|Chúa sơn lâm, lông vằn vàng đen
trâu|Con vật to, có sừng, giúp bác nông dân cày ruộng
mèo|Con vật kêu meo meo, thích bắt chuột
muỗi|Con vật nhỏ xíu, đốt ngứa, kêu vo ve
nhện|Con vật tám chân, giăng tơ
bưởi|Quả to, vỏ xanh, có ở mâm cỗ Trung thu
mít|Quả to có gai, múi vàng rất thơm
hè|Mùa em được nghỉ học dài nhất
xuân|Mùa có Tết và hoa nở
trống|Đánh lên báo giờ ra chơi
hộp|Đựng bút hoặc đựng đồ chơi
tẩy|Xóa nét chì viết sai
bố|Người đàn ông sinh ra em
em|Người nhỏ tuổi hơn mình trong nhà
cô|Người phụ nữ dạy em học
chú|Em trai của bố
hươu|Con vật có cổ rất dài, ăn lá trên cao
sói|Con vật muốn ăn thịt cô bé quàng khăn đỏ
tôm|Con vật nhiều chân, lưng cong, luộc lên thì đỏ
cua|Con vật có hai càng, bò ngang
ốc|Con vật mang cả nhà trên lưng
ếch|Con vật kêu ộp ộp, nhảy rất xa
bướm|Trước khi có cánh, nó là con sâu
kiến|Con vật tí hon, đi thành hàng
ong|Con vật chăm chỉ hút mật hoa
ổi|Quả xanh, giòn, có nhiều hạt nhỏ
dừa|Quả có nước mát ở bên trong
nhãn|Quả nhỏ, tròn, hạt đen như mắt rồng
vải|Quả vỏ đỏ sần, cùi trắng ngọt
hành|Củ cắt ra thì cay mắt
áo|Mặc ở nửa người trên
quần|Mặc ở nửa người dưới, có hai ống
mũ|Đội đầu cho khỏi nắng
giày|Đi vào chân, có dây buộc
tất|Đi vào chân trước khi xỏ giày
đèn|Bật lên cho phòng sáng
ghế|Em ngồi lên đồ vật này
cửa|Mở ra thì vào được nhà
sân|Chỗ rộng để em chạy chơi trước nhà
tay|Dùng để cầm, nắm
chân|Dùng để đi, đứng
mũi|Dùng để ngửi
tai|Dùng để nghe
lưng|Phía sau của ngực và bụng
nâu|Màu của gỗ và sô cô la
to|Ngược với nhỏ
nhỏ|Ngược với to
tròn|Hình của quả bóng
vuông|Hình có bốn cạnh bằng nhau
sáng|Lúc mặt trời vừa lên
tối|Lúc mặt trời đã lặn
thu|Mùa lá vàng rơi, em rước đèn ông sao
đông|Mùa lạnh nhất trong năm
`)

// Lớp 4 trở lên: gợi ý chỉ hiện khi bấm và bớt 1 điểm.
export const la = pairs(`
buồm|Căng ra để đẩy thuyền đi
nhạc|Nghe bằng tai, có giai điệu
tranh|Treo trên tường để ngắm
truyện|Đọc để biết chuyện của các nhân vật
thơ|Có vần, có nhịp, thường chia khổ
kịch|Diễn trên sân khấu
phim|Xem ở rạp hoặc trên màn hình
báo|Đăng tin tức mỗi ngày, cũng là tên con vật chạy rất nhanh
chợ|Nơi mua bán đông vui
phố|Đường có nhà cửa san sát hai bên
làng|Nơi cư dân nông thôn sống cùng nhau
đình|Ngôi nhà chung của làng, thường có cây đa bên cạnh
chùa|Nơi có sư và tượng Phật
tháp|Công trình cao và hẹp
giếng|Hố sâu lấy nước ngầm
ngói|Lợp mái nhà, thường màu đỏ
gạch|Xếp chồng lên nhau để xây tường
tường|Ngăn các phòng trong nhà
sắt|Kim loại hay bị gỉ
đồng|Kim loại màu đỏ nâu, dẫn điện tốt
bạc|Kim loại quý màu trắng
thép|Hợp kim cứng của sắt
than|Màu đen, dùng để đốt
dầu|Chất lỏng không tan trong nước
khói|Bay lên khi có lửa
sương|Đọng trên lá vào sáng sớm
băng|Nước đông cứng lại
thác|Dòng nước đổ từ trên cao xuống
vịnh|Hạ Long là một nơi như thế
hang|Khoảng rỗng sâu trong núi
đèo|Đường vượt qua núi, như Hải Vân
đồi|Thấp hơn núi, dốc thoai thoải
kênh|Dòng nước do con người đào
đê|Đắp cao để ngăn lũ
cảng|Nơi tàu thuyền cập bến
tre|Cây có đốt, gắn với Thánh Gióng
sen|Hoa mọc trong đầm, gần bùn mà thơm
mai|Hoa vàng ngày Tết miền Nam
cúc|Hoa mùa thu, cũng là thứ cài trên áo
lan|Loài hoa hay trồng trong giỏ treo
rễ|Phần cây hút nước dưới đất
cành|Mọc ra từ thân cây
hạt|Gieo xuống đất thì nảy mầm
mầm|Cây non vừa nhú
vườn|Khoảng đất trồng cây quanh nhà
diêm|Quẹt một cái là có lửa
gừng|Củ cay, pha trà cho ấm bụng
nghệ|Củ màu vàng cam, cho vào món kho
riềng|Củ họ gừng, hay kho với cá
tiêu|Hạt cay, rắc vào cháo
giấm|Nước chấm có vị chua
tương|Làm từ đậu nành
bún|Sợi trắng, tròn, ăn với chả
xôi|Nấu từ gạo nếp
cháo|Món loãng cho người ốm
chè|Món ngọt, có đậu và đường
giò|Thịt giã nhuyễn gói lá chuối
nem|Món cuốn rồi rán giòn
mắm|Làm từ cá và muối, để lâu mới ngon
lụa|Vải mềm dệt từ tơ tằm
len|Sợi ấm để đan áo
kim|Nhỏ, nhọn, dùng để khâu
chỉ|Luồn qua lỗ kim
khung|Viền quanh bức tranh
trục|Bánh xe quay quanh nó
phanh|Bóp vào để xe dừng lại
lốp|Phần cao su bọc bánh xe
vé|Phải mua trước khi lên tàu
ga|Nơi tàu hỏa dừng đón khách
bến|Nơi thuyền hoặc xe đón khách
kho|Nơi cất hàng hóa
tủ|Có cánh, đựng quần áo
rèm|Che cửa sổ
chiếu|Trải ra để ngồi hoặc nằm
võng|Mắc giữa hai cây, nằm đu đưa
thang|Bậc nối bậc để trèo lên cao
xẻng|Dùng để xúc đất
cuốc|Dụng cụ xới đất của nhà nông
cày|Trâu kéo cái này để lật đất
liềm|Lưỡi cong, dùng để gặt lúa
lưới|Dùng để bắt cá, cũng có trong khung thành
cung|Bắn ra mũi tên
khiên|Che chắn cho chiến binh
giáp|Bộ đồ cứng mặc khi ra trận
kiếm|Lê Lợi trả lại vật này cho Rùa Vàng
trạng|Người đỗ đầu kỳ thi thời xưa
vua|Người đứng đầu một nước thời xưa
lính|Người cầm súng bảo vệ đất nước
thợ|Người làm nghề bằng tay nghề giỏi
khách|Người đến chơi nhà
hồn|Phần không nhìn thấy của con người
mộng|Điều ta thấy trong giấc ngủ
buồng|Phòng nhỏ, cũng để đếm chuối
nhịp|Vỗ tay theo cái này của bài hát
giọng|Mỗi người nói có một chất riêng
dũng|Gan dạ, không sợ khó
hiền|Tính tình dịu dàng, tốt bụng
siêng|Chăm chỉ, trái với lười
khéo|Làm việc gì cũng tinh tế
giàu|Có nhiều của cải
nghèo|Thiếu thốn tiền bạc
rộng|Trái với hẹp
sâu|Trái với nông, cũng là con ăn lá
nhẹ|Như một chiếc lông vũ
cứng|Như đá, không bẻ được
sáo|Nhạc cụ có lỗ, thổi bằng hơi
chiêng|Nhạc cụ bằng đồng của Tây Nguyên
trầu|Lá cay, bà hay nhai cùng cau
cau|Cây thân thẳng, quả ăn cùng trầu
đa|Cây cổ thụ có chú Cuội ngồi gốc
bàng|Cây sân trường, lá đỏ vào mùa đông
thông|Cây lá kim, trang trí dịp Giáng sinh
rêu|Mọc xanh trên đá ẩm
nấm|Mọc sau mưa, trông như chiếc ô
sầu|Buồn kéo dài, đứng đầu tên một loại quả gai
hẻm|Lối đi nhỏ giữa các dãy nhà
hầm|Đường đi dưới lòng đất
xưởng|Nơi thợ làm ra sản phẩm
quán|Nơi bán đồ ăn, thức uống nhỏ
lầu|Tầng trên của ngôi nhà
mái|Phần che trên cùng của ngôi nhà
cột|Trụ đứng chống đỡ mái nhà
khuy|Cài hai vạt áo lại với nhau
nhung|Vải mềm, mịn, có lông ngắn
gấm|Vải dệt hoa văn, may áo quý
ngọc|Đá quý màu xanh, cũng nằm trong vỏ trai
chì|Kim loại nặng, từng nằm trong ruột bút
kẽm|Kim loại mạ ngoài tôn để chống gỉ
nhựa|Chất liệu của chai lọ và đồ chơi
bùn|Đất nhão dưới đáy ao
lũ|Nước dâng nhanh sau nhiều ngày mưa
hạn|Lâu ngày không có mưa
triều|Nước biển lên xuống mỗi ngày
xoáy|Dòng nước quay tròn, hút xuống
sạn|Hạt đá nhỏ lẫn trong cơm
trấu|Vỏ của hạt thóc
rơm|Thân lúa phơi khô cho trâu ăn
cốm|Đặc sản mùa thu Hà Nội, gói lá sen
mứt|Món ngọt ngày Tết, làm từ quả và đường
bơ|Quả xanh béo ngậy, cũng là thứ phết bánh mì
vừng|Hạt nhỏ xíu, rắc lên bánh đa
sếp|Người đứng đầu ở chỗ làm
sư|Người tu ở chùa
quạ|Loài chim đen, biết thả sỏi vào bình để uống nước
cò|Loài chim trắng, bay lả bay la
vượn|Họ hàng của khỉ, tay dài, giỏi đu cành
lươn|Con vật trơn tuột, sống dưới bùn
nghé|Con của trâu
bê|Con của bò
mưu|Kế khôn ngoan để thắng đối phương
bẫy|Đặt sẵn để bắt con mồi
nợ|Đã vay thì phải trả
quê|Nơi cha ông sinh ra, Tết hay về
hẹn|Chốt trước giờ gặp nhau
tuổi|Mỗi năm thêm một
`)

// Người lớn: từ hai tiếng quen thuộc.
export const coThu = `học sinh|sinh nhật|bạn bè|gia đình|cà phê|bánh mì|trà sữa|nước mắm|cơm tấm|bún chả|áo dài|nón lá|xe máy|máy bay|tàu hỏa|đường phố|thành phố|nông thôn|ruộng đồng|bầu trời
mặt trăng|mặt trời|cầu vồng|cơn mưa|mùa xuân|mùa thu|hoàng hôn|bình minh|bãi biển|hòn đảo|thác nước|núi rừng|dòng sông|cánh đồng|vườn cây|bông hoa|hoa hồng|hoa sen|con mèo|gấu trúc
bóng đá|cầu lông|bơi lội|chạy bộ|leo núi|đạp xe|cờ tướng|trò chơi|âm nhạc|bài hát|ca sĩ|diễn viên|sân khấu|điện ảnh|hội họa|bức tranh|nhà văn|tiểu thuyết|thư viện|quyển sách
từ điển|tiếng Việt|giáo viên|bác sĩ|kỹ sư|công nhân|nông dân|luật sư|cảnh sát|đầu bếp|khách hàng|đồng nghiệp|công ty|văn phòng|cuộc họp|hợp đồng|tiền lương|ngân hàng|siêu thị|cửa hàng
điện thoại|máy tính|màn hình|bàn phím|mật khẩu|tin nhắn|phần mềm|dữ liệu|đồng hồ|tủ lạnh|máy giặt|quạt máy|chìa khóa|cửa sổ|phòng khách|nhà bếp|giấc mơ|niềm vui|nụ cười|nước mắt
tình yêu|tình bạn|hạnh phúc|bình yên|hy vọng|tương lai|quá khứ|kỷ niệm|tuổi thơ|quê hương|đất nước|lịch sử|văn hóa|truyền thống|lễ hội|giao thừa|pháo hoa|bánh chưng|lì xì|du lịch
khách sạn|hành lý|bản đồ|sân bay|sức khỏe|bệnh viện|tập luyện|thói quen|kiên nhẫn|chăm chỉ|thông minh|dũng cảm|trung thực|tự tin|bí mật|câu chuyện|bất ngờ|thử thách|chiến thắng
sinh viên|giảng viên|hiệu trưởng|bài tập|kỳ thi|điểm số|bằng khen|học bổng|tốt nghiệp|đại học|sân trường|bút chì|cục tẩy|bảng đen|thước kẻ|máy ảnh|tai nghe|ổ khóa|đèn pin|nồi cơm
quả táo|trái cây|dưa hấu|sầu riêng|thanh long|nước dừa|sinh tố|phở bò|bún bò|nem rán|canh chua|cá kho|xôi gấc|bánh cuốn|sữa chua|nước ép|gia vị|bữa sáng|bữa tối|món ăn
hàng xóm|ông bà|cha mẹ|anh em|chị gái|con cháu|đám cưới|sinh nở|trẻ em|người lớn|phi công|thợ may|nhà báo|ca hát|nhạc sĩ|họa sĩ|phóng viên|thủ môn|trọng tài|khán giả
con đường|ngã tư|cầu vượt|bến xe|nhà ga|công viên|quảng trường|bảo tàng|nhà hàng|quán ăn|đèn đỏ|xe đạp|xe buýt|tàu ngầm|thuyền buồm|bản tin|thời tiết|gió mùa|sương mù|sa mạc
rừng rậm|núi lửa|sao băng|trái đất|vũ trụ|hành tinh|động đất|mùa đông|mùa hè|buổi sáng|ban đêm|cuối tuần|ngày nghỉ|năm mới|trung thu|đèn lồng|múa lân|câu đố|trốn tìm|nhảy dây
lòng tốt|biết ơn|tha thứ|can đảm|tò mò|vui vẻ|buồn bã|giận dữ|lo lắng|tự hào|thành công|thất bại|cố gắng|ước mơ|lời hứa|sự thật|may mắn|quà tặng|chiến binh|kho báu`
  .toLowerCase().split(/[|\n]/).map(word => [word])
