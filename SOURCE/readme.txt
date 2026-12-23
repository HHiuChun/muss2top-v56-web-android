MÃ NGUỒN WEB 0.10 / PROFILE WINDOWS2012R2

Nền Ignies/OpenMu-Client-Babylon, commit39bced3e44f2c1232501c71abf0b18d318d390ad,
nhánh codex/muss2top-web. Giữ LICENSE và credits/Ctrl+F8 nguyên bản.

Frontend trong frontend/ chứa mã 0.10. Dùng máy phát triển hiện đại với Bun riêng:
  PREPARER_SOURCE.ps1 -BunPath C:\duong_dan\bun.exe
Sau đó dùng Bun/Vite theo README. Script khôi phục public assets và ba index
từ dist của gói. Fixture Data/Data-v097d đầy đủ cho toàn bộ test cần upstream
đúng commit; gói runtime chỉ chứa tài nguyên dùng cho bản web đã xuất.

Gateway Node nằm tại frontend/tools/muss2/node_runtime. Dependency và bun.lock
riêng, build_node.ps1 nhận đường dẫn Bun cùng file output mới. Node18 đã bundle
sẵn ở runtime; VPS2012R2 không cần chạy installer/dependency/build tooling.

Code gateway tái sử dụng asset_store, gateway_policy, legacy_transport hiện có;
không thay wire format, không truy cập SQL hay tự retry thao tác game.
Đọc HUONG_DAN_CHO_DEV.txt và chạy UAT trên VPS thật trước phát hành.
