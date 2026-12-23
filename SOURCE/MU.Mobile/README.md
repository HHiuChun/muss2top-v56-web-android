# MUSS2.TOP Android 0.10 cho dev

Bản thử có mã gói vn.muss2top.v56.test và versionName 0.10.0. APK chứa sẵn game, tài nguyên và trang chọn chế độ. Game dùng Android System WebView, Babylon.js và cùng bản dựng MUSS2 với web. Cần Android 8 trở lên, WebView hiện đại có WebGL 2, GPU tương thích OpenGL ES 3 và đủ chỗ chứa APK cùng dữ liệu cài đặt. Mức SDK tối thiểu trong manifest không đảm bảo mọi máy Android 8 đều chạy được. Xoay ngang để chơi.

## Cách thử

- Mở **Chức năng** để chỉnh **Giao diện** bằng − và +. Mặc định là 100%. Khi thu gọn chân dung, kích thước HUD và cửa sổ giảm thêm 15%. Mở rộng để trở về tỉ lệ đã chọn. Phần mềm tự cân đối theo màn hình ngang.
- Mở **Shop Danh Vọng** hoặc **CashShop** khi ngoại tuyến để xem khung. Không có mua bán trong chế độ thử. Các bước chọn, tặng, nhận chỉ hoạt động với dữ liệu được xác nhận khi kết nối thật.

- Chọn **Thử skill 3D**. Có 5 trang với 30 nút. Hai mũi tên chuyển trang và dấu × đóng thanh thử. Các phép bắn sử dụng điểm ngắm ngoại tuyến. Hiệu ứng có thể cần tải ở lần bấm đầu. Chế độ này không kiểm tra sát thương hoặc trạng thái tài khoản.
- Để so màu và ánh sáng mặc định, dùng cấu hình Classic. Mức khử răng cưa thực tế phụ thuộc GPU và WebView. Cài đè có thể giữ tùy chọn hình ảnh cũ.

- Chọn **Thử Lorencia** để kéo cần tròn bên trái. Chế độ này không đồng bộ hoặc lưu nhân vật lên server. Nhả tay để dừng. Nút quay lại cho phép ngắt kết nối và về menu.
- Chọn **Vào máy chủ PC**, chờ tải, chọn **Sub PK** (mã 20, có thể hiển thị **Server 21**). Giữ cấu hình mặc định. Điện thoại truy cập trực tiếp ConnectServer và GameServer qua mạng, không cần mở web trên PC. Mạng phải cho phép ra các cổng game. Khi ở nền lâu, phiên có thể bị ngắt.
- Giao diện nền có một số nhãn tiếng Anh. Dùng Ctrl+F8 trên bàn phím để mở credits gốc. Giữ nguyên điều kiện đi kèm LICENSE của frontend và các thông báo giấy phép. Dữ liệu phân phối theo phạm vi quyền sử dụng của chủ dự án.
- Xem các bước kiểm tra chéo và giới hạn trong DOC_TRUOC_CHO_DEV.txt, DOI_CHIEU_CHUC_NANG.txt và NGHIEM_THU_TRONG_GAME.txt ở gốc gói web.

## Cấu trúc và kết nối

GameActivity chỉ nạp trang game nội bộ. Tên muss2.invalid là địa chỉ nội bộ được chặn và ánh xạ vào gói cài đặt. Kênh WebMessagePort nối luồng game với GamePipe. Đích cố định là 160.30.161.189, ConnectServer 44405 và các cổng game 55901, 55902. Không mở cổng nghe trên điện thoại. Lớp transport dùng lại mã tương thích của MUSS2 trong tools/muss2. Kết nối TCP game dùng giao thức PC hiện hành. Tên wss nội bộ không cấp TLS cho đường TCP trực tiếp. Không cài dịch vụ hay sửa SQL. Không tạo danh tính máy giả, không tự phát lại lệnh mua bán.

Ý tưởng joystick và vùng chết dựa vào tham khảo Takumi. Mã điều khiển ở SOURCE/frontend/versions/muss2/ui và bộ điều khiển nhân vật trong src/ecs. Không ghép trực tiếp client C++ Takumi có định dạng gói tin khác vào máy chủ. Không chứa bộ server hoặc khóa ký trong APK.

## Dựng APK thử từ gói web 0.10 đã giải nén

Dùng máy Windows hiện đại. Cài Python 3.11+, Bun 1.5, JDK 25 có javac, java và keytool trong PATH, Android SDK platform 35 và build-tools 36.0.0. Cần giữ nguyên cây thư mục gói. Chạy trong thư mục gốc gói web, bằng PowerShell.

    $env:MU_BUILD_SDK = "D:\Android\Sdk"
    python -B .\SOURCE\MU.Mobile\resources.py
    python -B .\SOURCE\MU.Mobile\build.py

Thư mục làm việc có đuôi -android-work cạnh thư mục gói. Tệp xuất là android\MUSS2TOP_V56_TEST.apk trong thư mục đó. Dùng thư mục riêng có quyền ghi, giữ kín signing và không gửi kèm khóa hay mật khẩu. Lần đầu tự tạo khóa test cục bộ. APK do dev ký bằng khóa mới không cài đè được bản ký tại máy dựng ban đầu. Không dùng khóa thử cho phát hành chính thức.

Script dùng bản dist đi kèm. Nếu đã sửa frontend, phải build lại dist bằng Bun/Vite trên máy phát triển, giữ đúng dữ liệu và chỉ mục MUSS2 trước khi chạy lại hai bước. Xem hướng dẫn chuẩn bị frontend trong gói. Sau khi thay đổi, thử lại trên thiết bị và sub test. Không cài bản dev trên server sản xuất.

The offline spell menu opens fxpreview=1. It uses only visual dispatch. The signed test APK and the web handoff share the same compiled assets. Build 0.10.0 uses versionCode 10000.
