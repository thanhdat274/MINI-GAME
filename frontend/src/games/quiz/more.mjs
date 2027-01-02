// 210 câu hỏi thêm: 5 chủ đề × 3 mức × 14 câu.
// Mỗi dòng: câu hỏi | đáp án đúng | sai | sai | sai | giải thích. Vị trí đáp án đúng được xếp lại khi nạp.
const TEXT = {
  vietnam: ['vn', `
Lãnh thổ phần đất liền của Việt Nam có hình giống chữ cái nào?|Chữ S|Chữ C|Chữ L|Chữ U|Đất liền Việt Nam kéo dài từ bắc xuống nam và uốn cong giống hình chữ S.
Ngôi sao vàng trên Quốc kỳ Việt Nam có mấy cánh?|5 cánh|4 cánh|6 cánh|8 cánh|Quốc kỳ Việt Nam có nền đỏ, ở giữa là ngôi sao vàng năm cánh.
Phố cổ Hội An nằm ở miền nào của nước ta?|Miền Trung|Miền Bắc|Miền Nam|Miền núi Tây Bắc|Hội An nằm bên sông Thu Bồn ở miền Trung, là Di sản Văn hóa Thế giới từ năm 1999.
Cầu Rồng có thể phun lửa và phun nước nằm ở thành phố nào?|Đà Nẵng|Hải Phòng|Cần Thơ|Huế|Cầu Rồng bắc qua sông Hàn ở Đà Nẵng, khánh thành năm 2013.
Chợ Bến Thành là biểu tượng quen thuộc của thành phố nào?|Thành phố Hồ Chí Minh|Hà Nội|Đà Lạt|Nha Trang|Chợ Bến Thành nằm ở trung tâm Thành phố Hồ Chí Minh, hoạt động tại vị trí hiện nay từ năm 1914.
Phía đông phần đất liền nước ta giáp vùng biển nào?|Biển Đông|Biển Đỏ|Biển Đen|Biển Nhật Bản|Việt Nam có đường bờ biển dài khoảng 3.260 km trông ra Biển Đông.
Theo truyền thuyết, ai là người dựng nước Văn Lang?|Vua Hùng|An Dương Vương|Thánh Gióng|Lê Lợi|Các Vua Hùng được coi là những người dựng nước Văn Lang, nhà nước đầu tiên trong lịch sử Việt Nam.
Giỗ Tổ Hùng Vương được tổ chức vào ngày nào âm lịch?|Mùng 10 tháng 3|Mùng 5 tháng 5|Rằm tháng 7|Mùng 3 tháng 3|Câu ca dao nhắc: "Dù ai đi ngược về xuôi, nhớ ngày Giỗ Tổ mùng mười tháng ba".
Vị vua nào chỉ huy đại phá quân Thanh vào dịp Tết Kỷ Dậu 1789?|Quang Trung|Gia Long|Lê Thánh Tông|Trần Nhân Tông|Vua Quang Trung (Nguyễn Huệ) hành quân thần tốc và chiến thắng ở Ngọc Hồi – Đống Đa.
Hai Bà Trưng là Trưng Trắc và ai?|Trưng Nhị|Triệu Thị Trinh|Bùi Thị Xuân|Lê Chân|Hai chị em Trưng Trắc và Trưng Nhị khởi nghĩa chống nhà Đông Hán năm 40.
Hồ Gươm ở Hà Nội còn có tên gọi nào khác?|Hồ Hoàn Kiếm|Hồ Tây|Hồ Trúc Bạch|Hồ Xuân Hương|Hoàn Kiếm nghĩa là trả gươm, gắn với truyền thuyết vua Lê Lợi trả gươm cho Rùa Vàng.
Ai đã đọc bản Tuyên ngôn Độc lập ngày 2/9/1945?|Chủ tịch Hồ Chí Minh|Võ Nguyên Giáp|Phạm Văn Đồng|Phan Bội Châu|Chủ tịch Hồ Chí Minh đọc Tuyên ngôn Độc lập tại Quảng trường Ba Đình, Hà Nội.
Nơi nào ở nước ta thường được gọi là "thành phố ngàn hoa"?|Đà Lạt|Vũng Tàu|Nam Định|Cà Mau|Đà Lạt có khí hậu mát quanh năm, trồng rất nhiều loài hoa.
Loài hoa nào được nhiều người coi là quốc hoa của Việt Nam?|Hoa sen|Hoa hồng|Hoa tulip|Hoa hướng dương|Hoa sen tượng trưng cho vẻ đẹp thanh cao, mọc từ bùn mà vẫn thơm.
===
Ai là Quốc công Tiết chế chỉ huy quân dân nhà Trần thắng quân Nguyên?|Trần Hưng Đạo|Lý Thường Kiệt|Trần Thủ Độ|Phạm Ngũ Lão|Trần Hưng Đạo (Trần Quốc Tuấn) là tác giả "Hịch tướng sĩ" và là người chỉ huy trận Bạch Đằng năm 1288.
Ai là người lãnh đạo cuộc khởi nghĩa Lam Sơn chống quân Minh?|Lê Lợi|Nguyễn Huệ|Mai Thúc Loan|Phùng Hưng|Lê Lợi khởi nghĩa năm 1418, sau thắng lợi lên ngôi vua, lập ra nhà Hậu Lê.
Ai là tác giả của "Bình Ngô đại cáo"?|Nguyễn Trãi|Nguyễn Bỉnh Khiêm|Trương Hán Siêu|Chu Văn An|Nguyễn Trãi thay lời Lê Lợi viết bài cáo, được coi là bản tuyên ngôn độc lập thứ hai của dân tộc.
Chiến thắng Điện Biên Phủ diễn ra vào năm nào?|1954|1945|1968|1972|Chiến dịch kéo dài 56 ngày đêm và kết thúc thắng lợi ngày 7/5/1954.
Ngày nào hằng năm kỷ niệm giải phóng miền Nam, thống nhất đất nước?|30 tháng 4|19 tháng 5|27 tháng 7|22 tháng 12|Ngày 30/4/1975, Chiến dịch Hồ Chí Minh toàn thắng, đất nước thống nhất.
Kinh đô của triều Nguyễn được đặt ở đâu?|Huế|Hoa Lư|Thăng Long|Cổ Loa|Vua Gia Long chọn Phú Xuân (Huế) làm kinh đô từ năm 1802.
Ai là người lập ra nước Âu Lạc và cho xây thành Cổ Loa?|An Dương Vương|Hùng Vương|Lý Nam Đế|Triệu Việt Vương|An Dương Vương (Thục Phán) cho xây thành Cổ Loa hình xoáy trôn ốc, nay thuộc Hà Nội.
Đinh Bộ Lĩnh nổi tiếng vì đã dẹp loạn bao nhiêu sứ quân?|12 sứ quân|6 sứ quân|10 sứ quân|18 sứ quân|Sau khi dẹp xong loạn 12 sứ quân, Đinh Bộ Lĩnh lên ngôi hoàng đế năm 968.
Phần hạ lưu sông Mê Kông chảy qua Việt Nam được gọi là sông gì?|Sông Cửu Long|Sông Đồng Nai|Sông Hồng|Sông Đà|Cửu Long nghĩa là chín con rồng, gợi chín cửa sông đổ ra biển theo cách gọi dân gian.
Thánh địa Mỹ Sơn là quần thể đền tháp của vương quốc cổ nào?|Chăm Pa|Phù Nam|Âu Lạc|Chân Lạp|Mỹ Sơn là trung tâm tôn giáo của người Chăm, xây từ khoảng thế kỷ 4 đến thế kỷ 13.
Con đèo nào nằm giữa Huế và Đà Nẵng?|Đèo Hải Vân|Đèo Ngang|Đèo Ô Quy Hồ|Đèo Cả|Đèo Hải Vân được mệnh danh là "Thiên hạ đệ nhất hùng quan".
Ai là tác giả của tiểu thuyết "Tắt đèn"?|Ngô Tất Tố|Nam Cao|Nguyễn Công Hoan|Thạch Lam|"Tắt đèn" kể về cuộc đời cơ cực của chị Dậu trong mùa sưu thuế.
Ai là tác giả của "Dế Mèn phiêu lưu ký"?|Tô Hoài|Nguyễn Nhật Ánh|Võ Quảng|Đoàn Giỏi|Tác phẩm ra đời năm 1941 và đã được dịch ra nhiều thứ tiếng.
Triều đại phong kiến cuối cùng của Việt Nam là triều đại nào?|Nhà Nguyễn|Nhà Lê|Nhà Mạc|Nhà Tây Sơn|Nhà Nguyễn tồn tại từ năm 1802 đến năm 1945, trải qua 13 đời vua.
===
Ai là vị vua cuối cùng của chế độ phong kiến Việt Nam?|Bảo Đại|Khải Định|Duy Tân|Hàm Nghi|Vua Bảo Đại thoái vị ngày 30/8/1945 tại Ngọ Môn, Huế.
Ai là người đặt quốc hiệu Đại Cồ Việt?|Đinh Tiên Hoàng|Ngô Quyền|Lê Đại Hành|Lý Thái Tổ|Đinh Tiên Hoàng đặt quốc hiệu Đại Cồ Việt năm 968, đóng đô ở Hoa Lư.
Quốc hiệu Đại Việt bắt đầu được dùng từ đời vua nào?|Lý Thánh Tông|Lý Thái Tông|Trần Thái Tông|Lê Thái Tổ|Vua Lý Thánh Tông đổi quốc hiệu thành Đại Việt vào năm 1054.
Dưới triều Hồ Quý Ly, nước ta mang quốc hiệu gì?|Đại Ngu|Đại Nam|Vạn Xuân|Đại Cồ Việt|Chữ "Ngu" trong Đại Ngu có nghĩa là yên vui, thái bình.
Sông Như Nguyệt trong chiến thắng của Lý Thường Kiệt nay là sông nào?|Sông Cầu|Sông Đáy|Sông Mã|Sông Lam|Phòng tuyến Như Nguyệt dựng dọc sông Cầu đã chặn đứng quân Tống năm 1077.
Ai là vị vua đầu tiên của nhà Trần?|Trần Thái Tông|Trần Nhân Tông|Trần Thánh Tông|Trần Anh Tông|Trần Cảnh, tức Trần Thái Tông, lên ngôi sau khi Lý Chiêu Hoàng nhường ngôi năm 1225 (đầu năm 1226 dương lịch).
Trận Rạch Gầm – Xoài Mút năm 1785 đánh tan quân nào?|Quân Xiêm|Quân Thanh|Quân Minh|Quân Tống|Nguyễn Huệ mai phục trên sông Tiền và đánh tan quân Xiêm chỉ trong một trận.
Văn Miếu – Quốc Tử Giám hiện còn giữ bao nhiêu bia tiến sĩ?|82 bia|54 bia|72 bia|100 bia|82 tấm bia ghi tên người đỗ các khoa thi từ năm 1442 đến 1779, được UNESCO ghi danh là Di sản tư liệu.
Ai là Trạng nguyên trẻ tuổi nhất trong lịch sử khoa cử Việt Nam?|Nguyễn Hiền|Mạc Đĩnh Chi|Lương Thế Vinh|Nguyễn Bỉnh Khiêm|Nguyễn Hiền đỗ Trạng nguyên năm 1247, khi mới khoảng 13 tuổi theo cách tính tuổi ta.
Ai là người lập ra nước Vạn Xuân năm 544?|Lý Bí|Triệu Quang Phục|Khúc Thừa Dụ|Mai Thúc Loan|Lý Bí tức Lý Nam Đế, khởi nghĩa chống nhà Lương rồi lên ngôi hoàng đế.
Ai là tác giả của truyện thơ "Lục Vân Tiên"?|Nguyễn Đình Chiểu|Nguyễn Khuyến|Phan Huy Chú|Cao Bá Quát|Nguyễn Đình Chiểu bị mù nhưng vẫn dạy học, bốc thuốc và sáng tác thơ văn yêu nước.
Danh y Lê Hữu Trác còn được gọi bằng tên hiệu nào?|Hải Thượng Lãn Ông|Tuệ Tĩnh|Ức Trai|Bạch Vân cư sĩ|Ông để lại bộ sách y học đồ sộ "Hải Thượng y tông tâm lĩnh".
Vua nhà Nguyễn nào đổi quốc hiệu thành Đại Nam?|Minh Mạng|Gia Long|Tự Đức|Thiệu Trị|Vua Minh Mạng đổi quốc hiệu Việt Nam thành Đại Nam, công bố năm 1838.
Đảng Cộng sản Việt Nam được thành lập vào năm nào?|1930|1925|1941|1945|Hội nghị hợp nhất các tổ chức cộng sản do Nguyễn Ái Quốc chủ trì diễn ra đầu năm 1930.`],

  khoahoc: ['kh', `
Trái Đất quay hết một vòng quanh Mặt Trời trong khoảng bao lâu?|365 ngày|24 giờ|30 ngày|100 ngày|Một vòng mất khoảng 365 ngày 6 giờ, vì vậy cứ bốn năm thường có một năm nhuận.
Vệ tinh tự nhiên duy nhất của Trái Đất là gì?|Mặt Trăng|Mặt Trời|Sao Hỏa|Sao Kim|Mặt Trăng quay quanh Trái Đất, cách chúng ta trung bình khoảng 384.400 km.
Khi hít thở, cơ thể người cần lấy khí nào?|Oxy|Nitơ|Cacbonic|Heli|Oxy giúp tế bào tạo ra năng lượng, còn khí cacbonic được thải ra ngoài.
Con nhện có bao nhiêu chân?|8 chân|6 chân|10 chân|4 chân|Nhện thuộc lớp hình nhện có 8 chân, còn côn trùng như kiến chỉ có 6 chân.
Ở điều kiện thường, nước đóng băng ở nhiệt độ nào?|0 °C|10 °C|-10 °C|4 °C|Nước tinh khiết chuyển thành nước đá ở 0 °C dưới áp suất khí quyển tiêu chuẩn.
Loài động vật nào cao nhất trên cạn?|Hươu cao cổ|Voi|Đà điểu|Lạc đà|Hươu cao cổ đực trưởng thành có thể cao hơn 5 mét.
Loài động vật nào lớn nhất trên Trái Đất hiện nay?|Cá voi xanh|Voi châu Phi|Cá mập trắng|Gấu Bắc Cực|Cá voi xanh có thể dài khoảng 30 mét và nặng hơn 100 tấn.
Cơ quan nào giúp cơ thể người lấy oxy từ không khí?|Phổi|Gan|Dạ dày|Thận|Oxy đi qua các phế nang trong phổi để vào máu.
Nòng nọc lớn lên sẽ biến thành con gì?|Ếch hoặc nhái|Cá|Thằn lằn|Tôm|Nòng nọc sống dưới nước, mọc chân, rụng đuôi rồi thành ếch nhái.
Ngôi sao nào gần Trái Đất nhất?|Mặt Trời|Sao Bắc Cực|Sao Thiên Lang|Sao Mộc|Mặt Trời chính là một ngôi sao, cách Trái Đất khoảng 150 triệu km.
Người ta thường nói cầu vồng có bao nhiêu màu?|7 màu|5 màu|6 màu|9 màu|Đó là đỏ, cam, vàng, lục, lam, chàm, tím.
Nam châm hút mạnh vật làm từ chất nào dưới đây?|Sắt|Gỗ|Nhựa|Đồng|Sắt, niken và coban là những kim loại bị nam châm hút mạnh.
Bộ phận nào của cây hút nước và muối khoáng từ đất?|Rễ|Lá|Hoa|Quả|Rễ có nhiều lông hút nhỏ giúp lấy nước và muối khoáng trong đất.
Loài chim nào dưới đây không biết bay?|Đà điểu|Đại bàng|Chim én|Bồ câu|Đà điểu quá nặng để bay nhưng có thể chạy tới khoảng 70 km/giờ.
===
Hành tinh nào thường được gọi là "hành tinh đỏ"?|Sao Hỏa|Sao Mộc|Sao Kim|Sao Thổ|Bề mặt Sao Hỏa có nhiều sắt oxit (gỉ sắt) nên có màu đỏ.
Hành tinh nào nổi tiếng với hệ thống vành đai lớn và sáng nhất?|Sao Thổ|Sao Hỏa|Sao Thủy|Sao Kim|Vành đai Sao Thổ gồm vô số mảnh băng và đá quay quanh hành tinh.
Công thức hóa học của muối ăn là gì?|NaCl|KCl|CaCO3|NaOH|Muối ăn là natri clorua, gồm natri và clo.
Kim cương được tạo nên từ nguyên tố nào?|Cacbon|Silic|Sắt|Nhôm|Kim cương và than chì đều là cacbon nhưng các nguyên tử sắp xếp khác nhau.
Ai là người nêu ra định luật vạn vật hấp dẫn?|Isaac Newton|Galileo Galilei|Albert Einstein|Thomas Edison|Newton công bố định luật này trong tác phẩm xuất bản năm 1687.
Âm thanh không thể truyền qua môi trường nào?|Chân không|Nước|Không khí|Thép|Âm thanh cần vật chất để truyền dao động, mà chân không thì không có.
Cơ quan nào lớn nhất trên cơ thể người?|Da|Gan|Não|Phổi|Da của người lớn có diện tích khoảng 1,5 đến 2 mét vuông.
Da tạo ra được vitamin nào khi tiếp xúc với ánh nắng?|Vitamin D|Vitamin A|Vitamin C|Vitamin B1|Vitamin D giúp cơ thể hấp thụ canxi cho xương chắc khỏe.
Ánh sáng truyền trong chân không với tốc độ khoảng bao nhiêu?|300.000 km/giây|3.000 km/giây|340 mét/giây|30.000 km/giờ|Giá trị chính xác là 299.792.458 mét mỗi giây.
Fe là ký hiệu hóa học của nguyên tố nào?|Sắt|Flo|Bạc|Chì|Fe viết tắt từ "ferrum", tên Latinh của sắt.
Loại tế bào máu nào vận chuyển oxy đi khắp cơ thể?|Hồng cầu|Bạch cầu|Tiểu cầu|Tế bào thần kinh|Hồng cầu chứa huyết sắc tố, chất gắn được với oxy và làm máu có màu đỏ.
Đốt than, dầu mỏ thải ra nhiều khí nhà kính nào nhất?|Cacbonic (CO2)|Oxy (O2)|Heli (He)|Hydro (H2)|CO2 tích tụ trong khí quyển giữ nhiệt lại, khiến Trái Đất nóng lên.
Ai là người đầu tiên đặt chân lên Mặt Trăng?|Neil Armstrong|Buzz Aldrin|Yuri Gagarin|Phạm Tuân|Neil Armstrong bước xuống Mặt Trăng tháng 7/1969 trong chuyến bay Apollo 11.
Bạch tuộc có bao nhiêu trái tim?|3|1|2|8|Hai tim bơm máu qua mang, một tim bơm máu đi khắp cơ thể.
===
Ai là người đưa ra thuyết tương đối rộng?|Albert Einstein|Niels Bohr|Stephen Hawking|Isaac Newton|Einstein hoàn thành thuyết tương đối rộng vào năm 1915.
Nhà hóa học nào công bố bảng tuần hoàn các nguyên tố năm 1869?|Dmitri Mendeleev|Antoine Lavoisier|John Dalton|Alfred Nobel|Mendeleev còn để trống chỗ và dự đoán đúng tính chất của những nguyên tố chưa tìm ra.
Ai là người đầu tiên bay vào vũ trụ?|Yuri Gagarin|Neil Armstrong|Valentina Tereshkova|John Glenn|Yuri Gagarin bay một vòng quanh Trái Đất ngày 12/4/1961.
Nguyên tố hóa học nào nhẹ nhất?|Hydro|Heli|Oxy|Liti|Hydro có số hiệu nguyên tử 1 và là nguyên tố nhiều nhất trong vũ trụ.
Trong hệ SI, đơn vị đo lực là gì?|Niutơn (N)|Jun (J)|Oát (W)|Paxcan (Pa)|Jun đo năng lượng, oát đo công suất, paxcan đo áp suất.
Ai là người đầu tiên đoạt hai giải Nobel?|Marie Curie|Albert Einstein|Louis Pasteur|Ernest Rutherford|Bà nhận Nobel Vật lý năm 1903 và Nobel Hóa học năm 1911.
Bào quan nào được ví như "nhà máy năng lượng" của tế bào?|Ty thể|Nhân tế bào|Ribôxôm|Không bào|Ty thể thực hiện hô hấp tế bào để tạo ra ATP, nguồn năng lượng cho tế bào.
Dung dịch trung tính ở 25 °C có độ pH bằng bao nhiêu?|7|0|5|14|pH nhỏ hơn 7 là axit, lớn hơn 7 là bazơ.
Tế bào cơ thể người bình thường có bao nhiêu cặp nhiễm sắc thể?|23 cặp|21 cặp|24 cặp|46 cặp|23 cặp tức là 46 nhiễm sắc thể, một nửa từ bố và một nửa từ mẹ.
Kim loại nào dẫn điện tốt nhất ở nhiệt độ phòng?|Bạc|Đồng|Vàng|Nhôm|Bạc dẫn điện tốt nhất, nhưng dây điện thường làm bằng đồng vì rẻ hơn.
Hành tinh nào có trục quay nghiêng đến mức gần như nằm ngang?|Sao Thiên Vương|Sao Hải Vương|Sao Mộc|Sao Hỏa|Trục của Sao Thiên Vương nghiêng khoảng 98 độ so với phương thẳng đứng của quỹ đạo.
Kính viễn vọng không gian nào được phóng vào tháng 12/2021?|James Webb|Hubble|Kepler|Spitzer|James Webb quan sát bằng tia hồng ngoại, nhìn được những thiên hà rất xa.
Hồng cầu nhóm máu nào có thể truyền cho người thuộc mọi nhóm máu?|O Rh âm|AB Rh dương|A Rh dương|B Rh âm|Hồng cầu O Rh âm không mang kháng nguyên A, B và RhD nên thường dùng khi cấp cứu.
Thiết bị dùng để ghi lại động đất gọi là gì?|Địa chấn kế|Phong kế|Khí áp kế|Nhiệt kế|Phong kế đo gió, khí áp kế đo áp suất không khí, nhiệt kế đo nhiệt độ.`],

  dialy: ['dl', `
Quần thể kim tự tháp Giza nằm ở quốc gia nào?|Ai Cập|Hy Lạp|Mexico|Ấn Độ|Đại kim tự tháp Giza được xây cho pharaoh Khufu cách đây khoảng 4.500 năm.
Vạn Lý Trường Thành là công trình của quốc gia nào?|Trung Quốc|Nhật Bản|Mông Cổ|Hàn Quốc|Công trình được nhiều triều đại xây dựng để phòng thủ phía bắc.
Thủ đô của Nhật Bản là thành phố nào?|Tokyo|Osaka|Kyoto|Hiroshima|Kyoto từng là kinh đô cũ, còn Tokyo là thủ đô hiện nay.
Tượng Nữ thần Tự do nằm ở thành phố nào của nước Mỹ?|New York|Los Angeles|Chicago|Washington|Bức tượng là món quà của nhân dân Pháp tặng nước Mỹ, khánh thành năm 1886.
Chuột túi (kangaroo) là biểu tượng của quốc gia nào?|Úc|Brazil|Nam Phi|Canada|Kangaroo và đà điểu emu có mặt trên quốc huy của Úc.
Thủ đô của Thái Lan là thành phố nào?|Bangkok|Chiang Mai|Phuket|Viêng Chăn|Bangkok nằm bên sông Chao Phraya; Viêng Chăn là thủ đô của Lào.
Châu lục nào lạnh nhất thế giới?|Châu Nam Cực|Châu Âu|Châu Á|Châu Mỹ|Nơi đây từng đo được nhiệt độ không khí -89,2 °C tại trạm Vostok.
Tháp nghiêng Pisa nằm ở quốc gia nào?|Ý|Pháp|Đức|Tây Ban Nha|Tháp bị nghiêng ngay khi đang xây vì nền đất mềm.
Thủ đô của nước Anh là thành phố nào?|London|Manchester|Liverpool|Dublin|London nổi tiếng với tháp đồng hồ Big Ben; Dublin là thủ đô Ireland.
Thủ đô của Hàn Quốc là thành phố nào?|Seoul|Busan|Bình Nhưỡng|Incheon|Seoul nằm bên sông Hàn; Bình Nhưỡng là thủ đô của Triều Tiên.
Đền Taj Mahal nằm ở quốc gia nào?|Ấn Độ|Iran|Pakistan|Thổ Nhĩ Kỳ|Hoàng đế Shah Jahan cho xây Taj Mahal để tưởng nhớ hoàng hậu của mình.
Quốc gia nào giáp phía bắc Việt Nam?|Trung Quốc|Lào|Campuchia|Thái Lan|Lào và Campuchia giáp nước ta ở phía tây, còn Thái Lan không chung biên giới đất liền.
Đường nào chia Trái Đất thành bán cầu Bắc và bán cầu Nam?|Xích đạo|Chí tuyến Bắc|Kinh tuyến gốc|Vòng cực Nam|Xích đạo là đường vĩ tuyến 0 độ, dài khoảng 40.075 km.
Quốc gia nào nổi tiếng với hoa tulip và cối xay gió?|Hà Lan|Thụy Sĩ|Na Uy|Bồ Đào Nha|Cối xay gió ở Hà Lan từng được dùng để bơm nước khỏi vùng đất thấp.
===
Thủ đô của Brazil là thành phố nào?|Brasilia|Rio de Janeiro|São Paulo|Buenos Aires|Brasilia được xây mới và trở thành thủ đô từ năm 1960.
Thủ đô của Ai Cập là thành phố nào?|Cairo|Alexandria|Tunis|Tripoli|Cairo nằm bên sông Nin, gần quần thể kim tự tháp Giza.
Thành cổ Machu Picchu của người Inca nằm ở quốc gia nào?|Peru|Mexico|Chile|Colombia|Machu Picchu nằm trên dãy Andes ở độ cao khoảng 2.430 mét.
Quần thể đền Angkor Wat nằm ở quốc gia nào?|Campuchia|Thái Lan|Myanmar|Indonesia|Hình Angkor Wat có trên quốc kỳ của Campuchia.
Kênh đào Panama nối Đại Tây Dương với đại dương nào?|Thái Bình Dương|Ấn Độ Dương|Bắc Băng Dương|Nam Đại Dương|Kênh đào mở năm 1914, giúp tàu không phải đi vòng qua Nam Mỹ.
Ngọn núi cao nhất châu Phi là núi nào?|Kilimanjaro|Kenya|Atlas|Elbrus|Kilimanjaro ở Tanzania cao 5.895 mét, quanh năm có băng trên đỉnh.
Quốc gia Đông Nam Á nào có nhiều đảo nhất?|Indonesia|Philippines|Malaysia|Singapore|Indonesia có hơn 17.000 hòn đảo lớn nhỏ.
Đơn vị tiền tệ của Nhật Bản là gì?|Yên|Won|Nhân dân tệ|Bạt|Won là tiền Hàn Quốc, nhân dân tệ của Trung Quốc, bạt của Thái Lan.
Thành phố nào của Ý nổi tiếng với kênh đào và thuyền gondola?|Venice|Rome|Milan|Naples|Venice được dựng trên hơn 100 hòn đảo nhỏ nối với nhau bằng cầu.
Đảo nào lớn nhất thế giới?|Greenland|Madagascar|Borneo|New Guinea|Greenland rộng khoảng 2,16 triệu km², phần lớn bị băng bao phủ.
Người ta dễ dàng nổi trên mặt nước ở nơi nào vì nước rất mặn?|Biển Chết|Biển Đỏ|Biển Đen|Biển Baltic|Nước Biển Chết mặn gấp khoảng 9 đến 10 lần nước biển thường.
Nhà hát có mái giống vỏ sò, cánh buồm nằm ở thành phố nào?|Sydney|Melbourne|Singapore|Auckland|Nhà hát Opera Sydney mở cửa năm 1973, là Di sản Thế giới.
Con sông nào chảy qua thành phố London?|Sông Thames|Sông Seine|Sông Danube|Sông Rhine|Sông Seine chảy qua Paris, còn sông Danube chảy qua Vienna và Budapest.
Đại dương nào nhỏ nhất thế giới?|Bắc Băng Dương|Ấn Độ Dương|Đại Tây Dương|Nam Đại Dương|Bắc Băng Dương nằm quanh Bắc Cực, rộng khoảng 14 triệu km².
===
Thủ đô của New Zealand là thành phố nào?|Wellington|Auckland|Christchurch|Hamilton|Auckland đông dân nhất nhưng Wellington mới là thủ đô.
Thủ đô của Thổ Nhĩ Kỳ là thành phố nào?|Ankara|Istanbul|Izmir|Antalya|Ankara là thủ đô từ năm 1923, dù Istanbul đông dân và nổi tiếng hơn.
Thủ đô của Kazakhstan là thành phố nào?|Astana|Almaty|Tashkent|Bishkek|Thành phố từng mang tên Nur-Sultan từ 2019 đến 2022 rồi lấy lại tên Astana.
Hồ nào có diện tích lớn nhất thế giới?|Biển Caspi|Hồ Superior|Hồ Victoria|Hồ Baikal|Biển Caspi được đất liền bao quanh, rộng khoảng 370.000 km² nên được xếp là hồ lớn nhất.
Quốc gia nào nằm lọt hoàn toàn trong lãnh thổ Nam Phi?|Lesotho|Eswatini|Botswana|Namibia|Lesotho là một vương quốc miền núi, được Nam Phi bao quanh mọi phía.
Thác nước cao nhất thế giới là thác nào?|Thác Angel|Thác Niagara|Thác Victoria|Thác Iguazu|Thác Angel ở Venezuela cao khoảng 979 mét.
Eo biển nào ngăn cách châu Á với Bắc Mỹ?|Eo biển Bering|Eo biển Malacca|Eo biển Gibraltar|Eo biển Hormuz|Eo biển Bering nằm giữa nước Nga và bang Alaska của Mỹ.
Sa mạc Gobi nằm trên lãnh thổ hai quốc gia nào?|Trung Quốc và Mông Cổ|Ấn Độ và Pakistan|Iran và Iraq|Nga và Kazakhstan|Gobi là sa mạc lạnh, mùa đông có thể xuống dưới -40 °C.
Thành cổ Petra tạc trong vách đá hồng nằm ở quốc gia nào?|Jordan|Ai Cập|Syria|Ả Rập Xê Út|Petra là kinh đô của người Nabatea cổ đại.
Thủ đô hiện nay của Myanmar là thành phố nào?|Naypyidaw|Yangon|Mandalay|Bagan|Myanmar chuyển cơ quan chính phủ từ Yangon về Naypyidaw từ năm 2005.
Tính cả lãnh thổ hải ngoại, nước nào có nhiều múi giờ nhất?|Pháp|Nga|Mỹ|Trung Quốc|Pháp có 12 múi giờ nhờ các lãnh thổ hải ngoại, hơn Nga có 11.
Eo biển Gibraltar ngăn cách Tây Ban Nha với quốc gia châu Phi nào?|Maroc|Algeria|Tunisia|Ai Cập|Chỗ hẹp nhất của eo biển chỉ khoảng 13 đến 14 km.
Chính phủ và Quốc hội Thụy Sĩ đặt tại thành phố nào?|Bern|Zurich|Geneva|Basel|Zurich là thành phố lớn nhất, nhưng cơ quan liên bang đặt ở Bern.
Sa mạc Atacama, một trong những nơi khô hạn nhất thế giới, chủ yếu thuộc nước nào?|Chile|Argentina|Mexico|Namibia|Một số trạm ở Atacama nhiều năm liền gần như không ghi nhận mưa.`],

  vanhoa: ['vh', `
Theo truyền thuyết, bánh giầy hình tròn tượng trưng cho điều gì?|Trời|Đất|Biển|Núi|Lang Liêu làm bánh giầy tượng trưng cho trời, bánh chưng tượng trưng cho đất.
Thánh Gióng cưỡi con vật gì ra trận đánh giặc Ân?|Ngựa sắt|Voi trắng|Rồng vàng|Hổ|Gióng mặc áo giáp sắt, cầm roi sắt và cưỡi ngựa sắt phun lửa.
Trong truyện "Tấm Cám", cô Tấm bước ra từ quả gì?|Quả thị|Quả bưởi|Quả dưa|Quả na|Bà cụ đã nói: "Thị ơi thị rụng bị bà, bà để bà ngửi chứ bà không ăn".
Trang phục truyền thống nổi tiếng của Nhật Bản tên là gì?|Kimono|Hanbok|Sari|Sườn xám|Hanbok là của Hàn Quốc, sari của Ấn Độ, sườn xám của Trung Quốc.
Sushi là món ăn nổi tiếng của quốc gia nào?|Nhật Bản|Hàn Quốc|Thái Lan|Trung Quốc|Sushi gồm cơm trộn giấm ăn cùng hải sản, rau củ hoặc trứng.
Ai đánh nhau với Sơn Tinh để giành Mị Nương?|Thủy Tinh|Thạch Sanh|Lý Thông|Lạc Long Quân|Truyện "Sơn Tinh, Thủy Tinh" giải thích hiện tượng lũ lụt hằng năm.
Con vật nào đứng đầu trong 12 con giáp?|Chuột|Trâu|Hổ|Rồng|Tý (chuột) đứng đầu, tiếp theo là Sửu (trâu) và Dần (hổ).
Điền tiếp câu tục ngữ: "Ăn quả nhớ kẻ ..."|trồng cây|hái quả|tưới nước|bán hàng|Câu tục ngữ nhắc ta biết ơn người đã tạo ra thành quả cho mình hưởng.
Mỗi đội bóng đá trên sân lớn có bao nhiêu cầu thủ thi đấu?|11 người|7 người|9 người|12 người|Một đội có 10 cầu thủ và 1 thủ môn khi bắt đầu trận.
Thế vận hội Mùa hè thường được tổ chức mấy năm một lần?|4 năm|2 năm|3 năm|5 năm|Chu kỳ bốn năm này được gọi là một Olympiad.
Trong truyện cổ tích, Thạch Sanh đã giết con quái vật nào ở miếu?|Chằn tinh|Hồ tinh|Ngư tinh|Mộc tinh|Thạch Sanh giết chằn tinh rồi sau đó bắn đại bàng cứu công chúa.
Lễ cúng tiễn ông Công ông Táo diễn ra vào ngày nào âm lịch?|23 tháng Chạp|30 tháng Chạp|Mùng 1 tháng Giêng|Rằm tháng Giêng|Người xưa tin ngày này các Táo lên trời báo cáo việc trong năm.
Theo phong tục, ông Táo cưỡi con gì về trời?|Cá chép|Con rùa|Con hạc|Con ngựa|Nhiều gia đình thả cá chép sau lễ cúng ngày 23 tháng Chạp.
Bánh pizza có nguồn gốc nổi tiếng từ quốc gia nào?|Ý|Mỹ|Pháp|Hy Lạp|Pizza hiện đại ra đời ở thành phố Naples của nước Ý.
===
Ai là tác giả của vở kịch "Romeo và Juliet"?|William Shakespeare|Charles Dickens|Victor Hugo|Molière|Shakespeare viết vở kịch này vào khoảng những năm 1590.
Bức tranh "Đêm đầy sao" là tác phẩm của họa sĩ nào?|Vincent van Gogh|Claude Monet|Pablo Picasso|Salvador Dalí|Van Gogh vẽ bức tranh năm 1889, khi đang điều trị ở Saint-Rémy, Pháp.
Ai là người sáng tác bản Giao hưởng số 9 có phần "Hướng tới niềm vui"?|Beethoven|Mozart|Bach|Chopin|Beethoven hoàn thành bản giao hưởng này khi gần như đã điếc hẳn.
Ai là tác giả của truyện ngắn "Chí Phèo"?|Nam Cao|Ngô Tất Tố|Kim Lân|Nguyễn Tuân|Truyện được đăng lần đầu năm 1941, lấy bối cảnh làng Vũ Đại.
Ai là tác giả của tiểu thuyết "Số đỏ"?|Vũ Trọng Phụng|Nguyễn Công Hoan|Nhất Linh|Khái Hưng|"Số đỏ" châm biếm xã hội thành thị qua nhân vật Xuân Tóc Đỏ.
Ai là người sáng tạo ra thám tử Sherlock Holmes?|Arthur Conan Doyle|Agatha Christie|Edgar Allan Poe|Mark Twain|Agatha Christie là tác giả của thám tử Hercule Poirot.
Làng tranh dân gian Đông Hồ thuộc tỉnh nào?|Bắc Ninh|Nam Định|Thanh Hóa|Nghệ An|Tranh Đông Hồ in trên giấy điệp bằng bản khắc gỗ, nổi tiếng với tranh "Đám cưới chuột".
Nữ thi sĩ nào được mệnh danh là "Bà chúa thơ Nôm"?|Hồ Xuân Hương|Bà Huyện Thanh Quan|Đoàn Thị Điểm|Xuân Quỳnh|Danh hiệu này do nhà thơ Xuân Diệu đặt cho bà.
Ai là tác giả của bộ truyện "Harry Potter"?|J. K. Rowling|J. R. R. Tolkien|Roald Dahl|C. S. Lewis|Tập đầu tiên của bộ truyện ra mắt năm 1997.
Môn võ Taekwondo có nguồn gốc từ quốc gia nào?|Hàn Quốc|Nhật Bản|Trung Quốc|Thái Lan|Taekwondo nổi bật với các đòn đá và là môn thi đấu chính thức ở Olympic.
"Truyện Kiều" được viết theo thể thơ nào?|Lục bát|Song thất lục bát|Thất ngôn bát cú|Tự do|Truyện Kiều có 3.254 câu thơ lục bát.
Điền tiếp câu tục ngữ: "Có công mài sắt, có ngày ..."|nên kim|nên dao|thành công|nên vàng|Câu tục ngữ khuyên ta kiên trì thì việc khó cũng thành.
Trong cờ vua, quân nào đi theo hình chữ L?|Mã|Tượng|Xe|Hậu|Mã là quân duy nhất có thể nhảy qua đầu các quân khác.
Mỗi đội bóng rổ có bao nhiêu cầu thủ trên sân cùng lúc?|5 người|6 người|7 người|4 người|Bóng rổ tiêu chuẩn đấu 5 chọi 5, còn 3x3 là một nội dung riêng.
===
Một cuộc chạy marathon tiêu chuẩn dài bao nhiêu?|42,195 km|40 km|21,0975 km|50 km|21,0975 km là cự ly bán marathon.
Ai đã vẽ bích họa trên trần Nhà nguyện Sistine?|Michelangelo|Raphael|Leonardo da Vinci|Botticelli|Michelangelo vẽ trần nhà nguyện từ năm 1508 đến 1512.
Đội tuyển bóng đá nam Việt Nam lần đầu vô địch AFF Cup năm nào?|2008|1998|2004|2018|Công Vinh ghi bàn quyết định ở trận chung kết lượt về với Thái Lan trên sân Mỹ Đình.
Ai giành huy chương vàng Olympic đầu tiên cho Việt Nam?|Hoàng Xuân Vinh|Trần Hiếu Ngân|Hoàng Anh Tuấn|Nguyễn Thị Ánh Viên|Xạ thủ Hoàng Xuân Vinh thắng nội dung 10 mét súng ngắn hơi tại Rio 2016.
Ai là tác giả của bức tranh "Guernica"?|Pablo Picasso|Salvador Dalí|Henri Matisse|Francisco Goya|Picasso vẽ tranh năm 1937 để phản đối vụ ném bom thị trấn Guernica.
Nhã nhạc cung đình Huế được UNESCO vinh danh vào năm nào?|2003|1993|2009|2013|Đây là di sản văn hóa phi vật thể đầu tiên của Việt Nam được UNESCO vinh danh.
Ai là tác giả của tiểu thuyết "Don Quixote"?|Miguel de Cervantes|Gabriel García Márquez|Dante Alighieri|Pablo Neruda|Chàng hiệp sĩ trong truyện nổi tiếng vì lao vào đánh cối xay gió.
Bài thơ "Mùa xuân nho nhỏ" là của nhà thơ nào?|Thanh Hải|Tố Hữu|Huy Cận|Chính Hữu|Thanh Hải viết bài thơ cuối năm 1980, không lâu trước khi qua đời.
Ai là tác giả của truyện ngắn "Vợ nhặt"?|Kim Lân|Tô Hoài|Nguyễn Minh Châu|Nguyễn Thi|Truyện lấy bối cảnh nạn đói năm 1945, với nhân vật chính là anh Tràng.
Ai là người châu Á đầu tiên đoạt giải Nobel Văn học?|Rabindranath Tagore|Kawabata Yasunari|Mạc Ngôn|Oe Kenzaburo|Nhà thơ Ấn Độ Tagore nhận giải năm 1913 với tập "Thơ Dâng".
Thế vận hội hiện đại đầu tiên năm 1896 diễn ra ở thành phố nào?|Athens|Paris|London|Rome|Hy Lạp được chọn vì là quê hương của Olympic cổ đại.
Ai là người sáng tác bộ bản nhạc "Bốn mùa"?|Antonio Vivaldi|Johann Sebastian Bach|Joseph Haydn|Pyotr Tchaikovsky|"Bốn mùa" là bốn bản concerto viết cho đàn vĩ cầm.
Ai là tác giả bản chữ Hán của "Chinh phụ ngâm"?|Đặng Trần Côn|Nguyễn Gia Thiều|Nguyễn Du|Lê Quý Đôn|Bản dịch chữ Nôm quen thuộc thường được cho là của Đoàn Thị Điểm.
Ai là tác giả của tiểu thuyết "Chiến tranh và hòa bình"?|Lev Tolstoy|Fyodor Dostoevsky|Anton Chekhov|Maxim Gorky|Tác phẩm kể về nước Nga trong thời kỳ chiến tranh với Napoléon.`],

  meo: ['meo', `
Một tá trứng có bao nhiêu quả?|12 quả|10 quả|6 quả|20 quả|Một tá luôn bằng 12, nửa tá bằng 6.
Nửa giờ cộng thêm 15 phút bằng bao nhiêu phút?|45 phút|35 phút|40 phút|65 phút|Nửa giờ là 30 phút, thêm 15 phút thành 45 phút.
Số tiếp theo trong dãy 1, 3, 5, 7, ... là số nào?|9|8|10|11|Đây là dãy số lẻ, mỗi số hơn số trước 2 đơn vị.
Cái gì của bạn nhưng người khác lại dùng nhiều hơn bạn?|Tên của bạn|Đôi dép của bạn|Bàn chải của bạn|Giường của bạn|Người khác gọi tên bạn nhiều hơn bạn tự gọi mình.
Cái gì càng rửa thì càng bẩn?|Nước|Cái bát|Đôi tay|Quả táo|Khi rửa đồ vật, chất bẩn trôi vào nước nên nước bẩn dần.
Cái gì chỉ tăng lên chứ không bao giờ giảm xuống?|Tuổi|Cân nặng|Nhiệt độ|Giá tiền|Mỗi năm qua đi ta thêm một tuổi và không thể bớt đi.
Trên bàn có 3 quả táo, bạn lấy đi 2 quả. Bạn đang có mấy quả?|2 quả|1 quả|3 quả|5 quả|Câu hỏi hỏi số táo bạn có, mà bạn vừa lấy 2 quả.
Cắt thẳng một góc của tờ giấy hình vuông thì tờ giấy còn mấy góc?|5 góc|3 góc|4 góc|6 góc|Mất một góc nhưng vết cắt tạo ra hai góc mới, nên còn 5 góc.
7 nhân 8 bằng bao nhiêu?|56|54|48|63|Có thể nhớ nhanh: 5, 6, 7, 8 tức là 56 = 7 × 8.
Một năm nhuận dương lịch có bao nhiêu ngày?|366 ngày|365 ngày|364 ngày|360 ngày|Năm nhuận có thêm ngày 29 tháng 2.
Tháng nào trong năm có ít ngày nhất?|Tháng 2|Tháng 4|Tháng 11|Tháng 6|Tháng 2 có 28 ngày, năm nhuận có 29 ngày.
5 con gà có tất cả bao nhiêu cái chân?|10 chân|5 chân|15 chân|20 chân|Mỗi con gà có 2 chân nên 5 × 2 = 10.
Số tiếp theo trong dãy 5, 10, 15, 20, ... là số nào?|25|22|30|24|Mỗi số hơn số trước 5 đơn vị.
Hôm nay là thứ Hai thì 7 ngày nữa là thứ mấy?|Thứ Hai|Chủ Nhật|Thứ Ba|Thứ Bảy|Một tuần có 7 ngày nên sau 7 ngày lại đúng thứ đó.
===
Số tiếp theo trong dãy 1, 4, 9, 16, 25, ... là số nào?|36|30|35|49|Đây là các số bình phương: 6 × 6 = 36.
Một ngày có bao nhiêu phút?|1.440 phút|1.200 phút|2.400 phút|3.600 phút|24 giờ × 60 phút = 1.440 phút.
Tổng ba góc trong của một tam giác bằng bao nhiêu độ?|180 độ|90 độ|270 độ|360 độ|Điều này đúng với mọi tam giác trên mặt phẳng.
15% của 200 bằng bao nhiêu?|30|15|20|35|10% của 200 là 20, 5% là 10, cộng lại được 30.
Vừa gà vừa chó có 10 con và 28 chân. Hỏi có mấy con chó?|4 con|3 con|5 con|6 con|Nếu toàn gà thì có 20 chân, dư 8 chân, mỗi con chó hơn 2 chân nên có 4 con chó.
Hai mặt đối diện của một con xúc xắc chuẩn có tổng bằng mấy?|7|6|8|9|Các cặp mặt đối diện là 1 và 6, 2 và 5, 3 và 4.
Đường dài 100 m, cứ 10 m trồng một cây, trồng cả hai đầu. Cần mấy cây?|11 cây|10 cây|9 cây|12 cây|Có 10 khoảng cách nên cần 10 + 1 = 11 cây.
Cưa một thanh gỗ thành 5 đoạn, mỗi lần cưa mất 2 phút. Hết bao lâu?|8 phút|10 phút|5 phút|12 phút|Muốn có 5 đoạn chỉ cần cưa 4 lần, 4 × 2 = 8 phút.
Số La Mã XL bằng bao nhiêu?|40|60|15|90|X đứng trước L nghĩa là 50 trừ 10.
Con 10 tuổi, mẹ hơn con 25 tuổi, bà hơn mẹ 25 tuổi. Bà bao nhiêu tuổi?|60 tuổi|50 tuổi|55 tuổi|65 tuổi|Mẹ 35 tuổi, bà 35 + 25 = 60 tuổi.
Một nửa của một nửa cái bánh là bao nhiêu phần cái bánh?|1/4|1/2|1/3|1/8|1/2 × 1/2 = 1/4 cái bánh.
Chiếc áo giá 200 nghìn đồng được giảm 20%. Giá còn lại là bao nhiêu?|160 nghìn đồng|180 nghìn đồng|150 nghìn đồng|140 nghìn đồng|20% của 200 nghìn là 40 nghìn, nên còn 160 nghìn.
Số tiếp theo trong dãy 3, 6, 12, 24, ... là số nào?|48|36|30|42|Mỗi số gấp đôi số đứng trước.
Xe chạy đều 60 km/giờ trong 1 giờ 30 phút thì đi được bao xa?|90 km|60 km|75 km|120 km|1 giờ đi 60 km, nửa giờ đi thêm 30 km.
===
2 mũ 10 bằng bao nhiêu?|1.024|512|1.000|2.048|Nhân số 2 với chính nó mười lần được 1.024.
Tung hai đồng xu cân đối, khả năng cả hai cùng ngửa là bao nhiêu?|1/4|1/2|1/3|3/4|Có 4 kết quả đều nhau: ngửa ngửa, ngửa sấp, sấp ngửa, sấp sấp.
Một món hàng tăng giá 10% rồi giảm 10%. So với ban đầu, giá thế nào?|Giảm 1%|Không đổi|Tăng 1%|Giảm 10%|100 tăng thành 110, rồi giảm 11 còn 99, tức là giảm 1%.
Viết các số từ 1 đến 100 thì chữ số 9 xuất hiện bao nhiêu lần?|20 lần|10 lần|11 lần|19 lần|Hàng đơn vị có 10 lần, hàng chục (90 đến 99) có thêm 10 lần.
8 đội đấu vòng tròn một lượt thì có tất cả bao nhiêu trận?|28 trận|56 trận|64 trận|16 trận|Mỗi đội gặp 7 đội, chia đôi vì mỗi trận có 2 đội: 8 × 7 : 2 = 28.
16 đội đấu loại trực tiếp, không tranh hạng ba. Cần mấy trận để có đội vô địch?|15 trận|16 trận|8 trận|31 trận|Mỗi trận loại một đội, cần loại 15 đội nên có 15 trận.
Số tiếp theo trong dãy 1, 2, 4, 7, 11, ... là số nào?|16|15|18|22|Khoảng cách tăng dần 1, 2, 3, 4 nên tiếp theo cộng 5.
Trong 24 giờ, kim giờ và kim phút trùng nhau bao nhiêu lần?|22 lần|24 lần|12 lần|20 lần|Cứ 12 giờ hai kim trùng nhau 11 lần, nên một ngày có 22 lần.
Có bao nhiêu cách xếp 4 bạn thành một hàng?|24 cách|16 cách|12 cách|8 cách|4 × 3 × 2 × 1 = 24 cách.
Lúc đi chạy 30 km/giờ, lúc về cùng đường chạy 60 km/giờ. Tốc độ trung bình là bao nhiêu?|40 km/giờ|45 km/giờ|50 km/giờ|35 km/giờ|Với đường dài 60 km: đi 2 giờ, về 1 giờ, tổng 120 km trong 3 giờ.
Một hình lục giác lồi có bao nhiêu đường chéo?|9|6|12|15|Mỗi đỉnh nối được 3 đường chéo, 6 × 3 : 2 = 9.
An làm xong việc trong 3 giờ, Bình làm trong 6 giờ. Cùng làm thì hết bao lâu?|2 giờ|4 giờ 30 phút|3 giờ|1 giờ 30 phút|Mỗi giờ An làm 1/3, Bình làm 1/6, cộng lại là 1/2 công việc.
Khối lập phương 3×3×3 được sơn kín mặt ngoài. Có mấy khối nhỏ không dính sơn?|1 khối|0 khối|3 khối|9 khối|Chỉ khối nằm chính giữa bên trong là không có mặt nào lộ ra ngoài.
Gieo hai con xúc xắc, tổng nào có khả năng ra cao nhất?|7|6|8|12|Tổng 7 có 6 cách ra, nhiều hơn mọi tổng khác.`],
}

export const MORE = Object.entries(TEXT).flatMap(([topic, [prefix, text]]) => {
  let n = 18
  return text.trim().split('\n===\n').flatMap((part, level) => part.split('\n').map(line => {
    const [q, right, a, b, c, explain] = line.split('|')
    const answer = (n * 7 + level) % 4
    const options = [a, b, c]
    options.splice(answer, 0, right)
    return { id: `${prefix}-${++n}`, topic, level: level + 1, q, options, answer, explain }
  }))
})
