NGUỒN CEFFECT VÀ FIXTURE ĐỒ HỌA

CustomCloak.cpp/.h và _TextureIndex.h được sao nguyên từ mã nguồn đã gửi.
Renderer thật nằm trong CustomCloak.cpp, không chỉ ở các tệp có tên CEffect.
Mã 59 không có case riêng và chạy nhánh default.

fixture.cpp là chương trình thử có kiểm soát: trích logic của 6 case và default,
thay BMD/OBJECT/lệnh vẽ bằng cấu trúc đơn giản để ghi lệnh ra stdout.
Không phải Main.exe/GameServer.exe và không kết nối server/SQL.

Có thể biên dịch fixture.cpp bằng MSVC x86 trong Developer Command Prompt:
  cl /nologo /EHsc /std:c++17 fixture.cpp /Fe:ceffect_fixture.exe
  ceffect_fixture.exe > trace_raw.txt
Đầu ra có dấu phẩy/null cuối mảng phục vụ recorder; bước hậu xử lý bỏ phần đó.
native_fixture.py là script trích/biên dịch đã chạy trong workspace tác giả;
đường dẫn source, MSVC và SDK trong script phải chỉnh theo máy dev nếu chạy lại.
Để xem kết quả đã chuẩn hóa, dùng KIEM_TRA/native_trace.json.

versions/muss2/content/ceffect.test.ts đối chiếu 196 frame với fixture này.
Đối chiếu call stream không chứng nhận ảnh native giống từng pixel hoặc giao dịch thật.
