Muss2.top 0.23.0 (muss2v230001)
Xem DOC_CAP_NHAT.txt để triển khai và kiểm tra phần hình ảnh. Phần dưới tiếp tục áp dụng từ bản 0.22.

MUSS2.TOP WEB PC 0.22.0 | MÃ NGUỒN

Dùng bản ZIP phát hành đầy đủ. Mã nguồn nền Ignies/OpenMu-Client-Babylon tại 39bced3e44f2c1232501c71abf0b18d318d390ad. Giữ LICENSE, cửa sổ ghi công gốc và Ctrl+F8.
Frontend ở SOURCE\frontend. Giao diện riêng ở versions\muss2\ui, gói tin và trạng thái ở versions\muss2\features và packets. Sửa trên bản sao để giữ nguyên bản chạy và mã kiểm tra.
Trên máy phát triển Windows hiện đại, dùng Bun 1.5.0 và bun.lock có sẵn. Mở PowerShell ở thư mục gốc sau khi giải nén. Thay đường dẫn Bun theo máy.
  $bun = 'C:\Tools\bun.exe'
  .\SOURCE\PREPARER_SOURCE.ps1 -BunPath $bun
  Set-Location .\SOURCE\frontend
  $env:APP_ENV = 'prod'
  $env:GITHUB_SHA = 'muss2v230001'
  & $bun run vite build --outDir ..\..\dist-rebuilt
Script chuẩn bị sao chép tài nguyên công khai từ dist và dùng tệp khóa khi cài phụ thuộc. Chọn thư mục đầu ra trống. Đặt mã build mới cho mỗi lần phát hành sau này, 12 ký tự đầu phải phân biệt được phiên bản.
Để thử bản mới, dùng một bản sao bộ chạy, đổi tên dist cũ để dự phòng và đặt trọn dist-rebuilt vào đúng vị trí dist. Không trộn các tệp assets của hai lần build. Kiểm tra giao diện và endpoint trên máy thử trước khi chuyển proxy. Mã SHA của bản gốc chỉ áp dụng trước khi thay đổi.
Kiểm tra mã
  & $bun run tsc
  & $bun run check
  & $bun run check:lint
  & $bun run test versions/muss2/features/wear.test.ts versions/muss2/features/live_services.test.ts
Một số kiểm thử toàn kho cần bộ fixture Data, Data-v097d của upstream đúng phiên bản. Không cần các fixture đó để chạy bản đã đóng gói.
Adapter gateway Node nằm trong SOURCE\frontend\tools\muss2\node_runtime. Dùng build_node.ps1 với -BunPath và -OutputFile mới khi cần rebuild gateway. Kiểm thử trước khi cập nhật thông tin xác minh runtime. Gateway đóng gói đã có thư viện cần thiết.
Bản clone GitHub không chứa dist, client-reference, runtime, .env.local hoặc muss2.web.config.json. Để dùng bản clone, sao chép các thư mục và hai tệp cấu hình từ ZIP vào vị trí tương ứng, gồm cả SOURCE\frontend\muss2.web.config.json. Tạo SOURCE\frontend\.env.local từ .env.example. Không commit cấu hình vận hành.
