# Muss2.top V56 · Client PC và Web PC 0.24.0

[**Bản thử 0.24.0**](https://github.com/HHiuChun/muss2top-v56-web-android/releases/tag/v0.24.0) · **muss2v240002**

## Client PC Windows V56

[**Tải client PC đầy đủ · 610 MB**](https://github.com/HHiuChun/muss2top-v56-web-android/releases/download/client-v56/MUSS2TOP_CLIENT_DAY_DU_V56.zip) · [SHA-256](https://github.com/HHiuChun/muss2top-v56-web-android/releases/download/client-v56/MUSS2TOP_CLIENT_DAY_DU_V56.zip.sha256) · [Hướng dẫn](https://github.com/HHiuChun/muss2top-v56-web-android/releases/tag/client-v56)

Giải nén toàn bộ ZIP vào thư mục mới, mở **VaoGame.exe** rồi chọn **VÀO GAME**. Giữ Main.exe, VaoGame.exe và Data cùng cấp. Bản Windows có HUD V56 và Nâng Sao V2.1.

## Web PC dành cho dev

| Web đang chạy | Tải về | Cách dùng |
| --- | --- | --- |
| 0.23.0 | [Gói cập nhật · 11.8 MB](https://github.com/HHiuChun/muss2top-v56-web-android/releases/download/v0.24.0/MUSS2TOP_WEB_PC_V56_0_24_CAP_NHAT_TU_0_23.zip) · [SHA-256](https://github.com/HHiuChun/muss2top-v56-web-android/releases/download/v0.24.0/MUSS2TOP_WEB_PC_V56_0_24_CAP_NHAT_TU_0_23.zip.sha256) | [Cập nhật và quay lui](DOC_CAP_NHAT.txt) |
| 0.22 hoặc cũ hơn, cài mới | [Bộ đầy đủ Windows x64 · 881 MB](https://github.com/HHiuChun/muss2top-v56-web-android/releases/download/v0.24.0/MUSS2TOP_WEB_PC_V56_0_24_CHO_DEV.zip) · [SHA-256](https://github.com/HHiuChun/muss2top-v56-web-android/releases/download/v0.24.0/MUSS2TOP_WEB_PC_V56_0_24_CHO_DEV.zip.sha256) | [Cài đặt bộ đầy đủ](DOC_TRUOC_CHO_DEV.txt) |

Web PC 0.24 hiển thị bản đồ nhỏ và bản đồ Tab cho map 86, 88, 89. Mở đường dẫn trong [hướng dẫn xem thử](DOC_CAP_NHAT.txt) để kiểm tra từng map ngoại tuyến. Khi chọn nhân vật, kích thước theo lớp khớp với hệ số trong mã PC. Ảnh chân dung dự phòng theo HUD V56. Tỷ lệ trong game, điều khiển web di động và APK giữ nguyên.

Bộ V56 thiếu ảnh bản đồ nhỏ riêng cho cả ba map. Web dựng chúng từ địa hình, độ cao và thuộc tính ô của client. Xem ảnh và kết quả kiểm tra trong KIEM_TRA/0_24 ở cả hai gói ZIP. Đã kiểm tra màn hình đăng nhập và đăng ký Sub PK. Chưa đăng nhập tài khoản thật hoặc đối chiếu từng khung hình.

## Đăng ký và thử chung với PC

Chọn **Web PC → Vào máy chủ → Sub PK → Đăng ký**. Chỉ dùng tài khoản thử với mật khẩu và mã bí mật riêng. Đội vận hành cần rà soát nhật ký máy chủ trước khi mở cho cộng đồng. Bản công khai chỉ cập nhật web. Bản sửa nhật ký máy chủ được bàn giao riêng.

Đã mở được form trên Sub PK thật. Các phản hồi đăng ký và hiển thị một người chơi khác đã thử bằng mô phỏng. Cần kiểm tra việc lưu tài khoản, đăng nhập chéo và gặp người chơi PC theo [hướng dẫn nghiệm thu](DANG_KY_WEB_PC.txt).

## Chạy thử bộ đầy đủ

1. Giải nén vào thư mục trống, đường dẫn ngắn. Mở **CHAY_WEB.cmd** và giữ cửa sổ này mở.
2. Mở [Web PC trên máy chạy](http://127.0.0.1:57080/choi.html?mobile=0) bằng Chrome hoặc Edge. Chọn **Thử Lorencia** hoặc **Vào máy chủ → Sub PK**.
3. Trong game, mở **U → Cấu hình → Auto VIP và sự kiện** để xem Moss, Tích nạp và Công Thành Mini. Các ảnh dùng nhân vật mẫu nằm trong thư mục **KIEM_TRA** của ZIP.
4. Xem [hướng dẫn triển khai và quay lại bản cũ](HUONG_DAN_CHO_DEV.txt), [chuẩn bị mã nguồn](SOURCE/readme.txt) và [danh sách nghiệm thu](NGHIEM_THU_TRONG_GAME.txt).

## Phạm vi

- **Moss** mở chế độ xem thử. Chưa xác minh giá WCoinC trên VPS.
- **Tích nạp** hiển thị bốn mốc, chờ dữ liệu và xác nhận từ máy chủ trước khi cho nhận.
- **Giao dịch** hiện Zen và thời gian chờ 6 giây. **Công Thành Mini** có bốn cổng vào và bản đồ trạng thái khi máy chủ mở sự kiện.
- **Trang bị** có cảnh báo độ bền, hai nửa nhẫn và bộ đếm tên. Cảnh báo tự dời khi vướng bản đồ góc.

Giao dịch giữa tài khoản thật, phần thưởng, Công Thành trên VPS và đối chiếu toàn bộ hình ảnh PC vẫn cần [nghiệm thu](DOI_CHIEU_CHUC_NANG.txt). Bản này chưa xác nhận tương đương 100% PC.

## Mã nguồn và vận hành

[Frontend](SOURCE/frontend/) dùng Bun và Babylon.js. [Gateway](SOURCE/frontend/tools/muss2/) chỉ chuyển kết nối tới các đích đã cấu hình. Bộ chạy tương thích cũ dùng Node 18 đã hết hỗ trợ. Khi triển khai thử, chỉ trỏ IIS vào **IIS/site** đã cấu hình. Giữ cấu hình vận hành, tài khoản và khóa ký ngoài Git. Không có bản sao SQL, GameServer hay DataServer trong gói này.

Web mobi giữ giao diện và điều khiển riêng. [APK và bộ chạy cũ 0.10.0](https://github.com/HHiuChun/muss2top-v56-web-android/releases/tag/v0.10.0) được giữ nguyên. [Mã nguồn Android](SOURCE/MU.Mobile/) và [ghi chú bản Android 0.10](GIAO_DIEN_VA_DANG_NHAP.txt) thuộc đợt phát hành trước.

## Ghi công

Dựa trên [Ignies/OpenMu-Client-Babylon tại 39bced3](https://github.com/Ignies/OpenMu-Client-Babylon/tree/39bced3e44f2c1232501c71abf0b18d318d390ad). Giữ nguyên [giấy phép và điều kiện bổ sung](SOURCE/frontend/LICENSE), cửa sổ ghi công và phím Ctrl+F8.
