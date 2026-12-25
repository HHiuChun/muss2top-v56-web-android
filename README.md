# MUSS2.TOP V56 · Web PC 0.21.0

Bản thử **muss2v210001** thêm nút **Đăng ký** ở màn hình đăng nhập Web PC. [Ghi chú phát hành 0.21.0](https://github.com/HHiuChun/muss2top-v56-web-android/releases/tag/v0.21.0)

| Trường hợp | Tệp cần tải | Hướng dẫn |
| --- | --- | --- |
| Đang chạy 0.20, mã muss2v200002 | [Cập nhật lên 0.21 · 10,6 MB](https://github.com/HHiuChun/muss2top-v56-web-android/releases/download/v0.21.0/MUSS2TOP_WEB_PC_V56_0_21_CAP_NHAT_TU_0_20_PUBLIC.zip) · [SHA-256](https://github.com/HHiuChun/muss2top-v56-web-android/releases/download/v0.21.0/MUSS2TOP_WEB_PC_V56_0_21_CAP_NHAT_TU_0_20_PUBLIC.zip.sha256) | [Cập nhật và quay lui](DOC_CAP_NHAT.txt) |
| Cài mới hoặc cần đủ tài nguyên | [Bộ đầy đủ Windows x64 · 867 MB](https://github.com/HHiuChun/muss2top-v56-web-android/releases/download/v0.21.0/MUSS2TOP_WEB_PC_V56_0_21_CHO_DEV.zip) · [SHA-256](https://github.com/HHiuChun/muss2top-v56-web-android/releases/download/v0.21.0/MUSS2TOP_WEB_PC_V56_0_21_CHO_DEV.zip.sha256) | [Cài đặt bộ đầy đủ](DOC_TRUOC_CHO_DEV.txt) |

Gói cập nhật chỉ thay **dist/assets**, **dist/index.html** và **dist/build.json** trong bộ chạy. Giữ các tài nguyên khác ở **dist**. Dev có thể cập nhật thêm 11 tệp mã nguồn trong **SOURCE/frontend**. Hai tệp Source code tự động của GitHub thiếu bộ chạy và tài nguyên game.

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
