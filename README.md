# MUSS2.TOP V56 · Web và Android

[Bản thử 0.10.0](https://github.com/HHiuChun/muss2top-v56-web-android/releases/tag/v0.10.0) dành cho nhóm phát triển và kiểm thử. Kho này lưu mã nguồn tại thời điểm đóng gói. Bộ chạy web có tài nguyên và APK đã ký nằm trong **Releases**.

## Chạy thử

1. Tải [**MUSS2TOP_WEB_V56_0_10.zip**](https://github.com/HHiuChun/muss2top-v56-web-android/releases/download/v0.10.0/MUSS2TOP_WEB_V56_0_10.zip) ở mục Releases và giải nén vào một thư mục trống. Dùng tệp này khi cần chạy game. Các mục Source code do GitHub tự tạo chỉ chứa mã nguồn.
2. Trên Windows x64, mở **CHAY_WEB.cmd** rồi vào [trang chọn chế độ trên máy của bạn](http://127.0.0.1:57080/choi.html) bằng Chrome hoặc Edge. Bộ ảnh so sánh nằm ở **XEM_GIAO_DIEN.html** trong thư mục đã giải nén.
3. Trên Android, tải [**MUSS2TOP_V56_ANDROID_0_10_TEST.apk**](https://github.com/HHiuChun/muss2top-v56-web-android/releases/download/v0.10.0/MUSS2TOP_V56_ANDROID_0_10_TEST.apk). Ứng dụng dùng WebView và có sẵn tài nguyên. Xem [yêu cầu thiết bị](SOURCE/MU.Mobile/README.md). Tệp [**SHA256SUMS.txt**](https://github.com/HHiuChun/muss2top-v56-web-android/releases/download/v0.10.0/SHA256SUMS.txt) chứa mã kiểm tra cho cả hai bản.
4. Chọn **Thử skill 3D** để vào Lorencia bằng nhân vật mẫu. Mở **Chức năng → Giao diện** để thay đổi tỉ lệ chữ, nút, cửa sổ và thanh kỹ năng. Thu gọn chân dung sẽ giảm thêm 15%. Dùng **Mặc định** và mở rộng chân dung để về 100%.

## Mã nguồn

- [Frontend và engine](SOURCE/frontend/) dùng Bun và Babylon.js. [Gateway MUSS2](SOURCE/frontend/tools/muss2/) kết nối trình duyệt đến các máy chủ đã cấu hình.
- [Ứng dụng Android](SOURCE/MU.Mobile/) chứa WebView, phần kết nối và công cụ tạo APK.
- [Phạm vi bản thử](GIAO_DIEN_VA_DANG_NHAP.txt) và [hướng dẫn nghiệm thu](NGHIEM_THU_TRONG_GAME.txt) ghi các giới hạn hiện tại.

Để phát triển trên Windows, giải nén [**MUSS2TOP_WEB_V56_0_10.zip**](https://github.com/HHiuChun/muss2top-v56-web-android/releases/download/v0.10.0/MUSS2TOP_WEB_V56_0_10.zip) vào thư mục riêng. Giữ nguyên bố cục của bộ chạy. Trong bản clone, sao chép các thư mục **dist** và **client-reference** từ bộ chạy vào thư mục gốc. Sao chép tệp **SOURCE/frontend/muss2.web.config.json** từ đúng vị trí tương ứng và tạo **SOURCE/frontend/.env.local** từ **SOURCE/frontend/.env.example**. Làm tiếp theo [hướng dẫn chuẩn bị nguồn](SOURCE/readme.txt) và [hướng dẫn Android](SOURCE/MU.Mobile/README.md). Giữ khóa ký và mật khẩu ở ngoài kho.

## Giới hạn

Đã kiểm tra màn hình đăng nhập Sub PK trên web và máy ảo Android 16. Việc đăng nhập bằng tài khoản thật, giao dịch, máy Android vật lý, đối chiếu toàn bộ hình ảnh với PC và triển khai VPS vẫn cần nghiệm thu. Bộ chạy tương thích cũ sử dụng Node 18 đã hết hỗ trợ. Không công khai thư mục bộ chạy hoặc dùng nó làm thư mục gốc của web server. Các gói tham chiếu GS, DS và SQL được giữ riêng.

## Ghi công

Dựa trên [Ignies/OpenMu-Client-Babylon tại 39bced3](https://github.com/Ignies/OpenMu-Client-Babylon/tree/39bced3e44f2c1232501c71abf0b18d318d390ad). Giữ nguyên [giấy phép và điều kiện bổ sung](SOURCE/frontend/LICENSE), cửa sổ ghi công và phím Ctrl+F8.
