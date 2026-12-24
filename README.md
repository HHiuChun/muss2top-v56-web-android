# MUSS2.TOP V56 · Web PC 0.20.0

[**Tải bộ chạy và mã nguồn cho dev**](https://github.com/HHiuChun/muss2top-v56-web-android/releases/download/v0.20.0/MUSS2TOP_WEB_PC_V56_0_20_CHO_DEV.zip) · [SHA-256](https://github.com/HHiuChun/muss2top-v56-web-android/releases/download/v0.20.0/MUSS2TOP_WEB_PC_V56_0_20_CHO_DEV.zip.sha256) · [Ghi chú phát hành](https://github.com/HHiuChun/muss2top-v56-web-android/releases/tag/v0.20.0)

Bản thử **muss2v200002** có sẵn bản biên dịch, tài nguyên, gateway Windows x64, mã nguồn và bộ kiểm tra. Chọn tệp ZIP có tên **MUSS2TOP_WEB_PC_V56_0_20_CHO_DEV.zip** trong Releases. Các tệp Source code tự động của GitHub chỉ chứa mã nguồn.

## Chạy thử

1. Giải nén vào thư mục trống, đường dẫn ngắn. Mở **CHAY_WEB.cmd** và giữ cửa sổ này mở.
2. Mở [Web PC trên máy chạy](http://127.0.0.1:57080/choi.html?mobile=0) bằng Chrome hoặc Edge. Chọn **Thử Lorencia** hoặc **Vào máy chủ → Sub PK**.
3. Trong game, mở **U → Cấu hình → Auto VIP và sự kiện** để xem Moss, Tích nạp và Công Thành Mini. Các ảnh dùng nhân vật mẫu nằm trong thư mục **KIEM_TRA** của ZIP.
4. Xem [hướng dẫn triển khai và quay lại bản cũ](HUONG_DAN_CHO_DEV.txt), [chuẩn bị mã nguồn](SOURCE/readme.txt) và [danh sách nghiệm thu](NGHIEM_THU_TRONG_GAME.txt).

## Phạm vi

- **Moss** mở chế độ xem thử. Chưa xác minh giá WCoinC trên VPS.
- **Tích nạp** hiển thị bốn mốc, chờ dữ liệu và xác nhận từ máy chủ trước khi cho nhận.
- **Giao dịch** hiện Zen và thời gian chờ 6 giây. **Công Thành Mini** có bốn cổng vào và bản đồ trạng thái khi máy chủ mở sự kiện.
- **Trang bị** có cảnh báo độ bền, hai nửa nhẫn và bộ đếm tên. Cảnh báo tự dời khi vướng bản đồ góc.

Đã kiểm tra tới màn hình đăng nhập Sub PK. Giao dịch giữa tài khoản thật, phần thưởng, Công Thành trên VPS và đối chiếu toàn bộ hình ảnh PC vẫn cần [nghiệm thu](DOI_CHIEU_CHUC_NANG.txt). Bản này chưa xác nhận tương đương 100% PC.

## Mã nguồn và vận hành

[Frontend](SOURCE/frontend/) dùng Bun và Babylon.js. [Gateway](SOURCE/frontend/tools/muss2/) chỉ chuyển kết nối tới các đích đã cấu hình. Bộ chạy tương thích cũ dùng Node 18 đã hết hỗ trợ. Khi triển khai thử, chỉ trỏ IIS vào **IIS/site** đã cấu hình. Giữ cấu hình vận hành, tài khoản và khóa ký ngoài Git. Không có bản sao SQL, GameServer hay DataServer trong gói này.

Web mobi giữ giao diện và điều khiển riêng. [APK và bộ chạy cũ 0.10.0](https://github.com/HHiuChun/muss2top-v56-web-android/releases/tag/v0.10.0) được giữ nguyên. [Mã nguồn Android](SOURCE/MU.Mobile/) và [ghi chú bản Android 0.10](GIAO_DIEN_VA_DANG_NHAP.txt) thuộc đợt phát hành trước.

## Ghi công

Dựa trên [Ignies/OpenMu-Client-Babylon tại 39bced3](https://github.com/Ignies/OpenMu-Client-Babylon/tree/39bced3e44f2c1232501c71abf0b18d318d390ad). Giữ nguyên [giấy phép và điều kiện bổ sung](SOURCE/frontend/LICENSE), cửa sổ ghi công và phím Ctrl+F8.
