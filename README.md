# MocLab Clicker Studio — v3 WASM (migration preview)

## Chạy trên Windows
1. Giải nén vào `D:\chatgpt\3D\ClickerStudio_WASM` (giữ nguyên v2).
2. Mở `Start_ClickerStudio.bat`. Lần đầu cần mạng để tải bản cố định `openscad-wasm-prebuilt@1.2.0` (khoảng 11 MB) từ unpkg hoặc jsDelivr vào `vendor/openscad.js` trong thư mục app. Chưa có thư viện này trong ZIP vì môi trường tạo gói không truy cập được npm/CDN. Không cần cài Python, OpenSCAD desktop hay Node.js để chạy app. Windows PowerShell có sẵn phục vụ file tĩnh qua localhost, không xử lý hình học.
3. Giữ cửa sổ launcher mở. Chrome/Edge mở `http://127.0.0.1:8766/`. Không mở index.html bằng file://. Nút **Check WASM engine** chạy thử cube 10 mm và kiểm tra các cạnh mesh. Nếu báo lỗi, lưu nguyên thông báo. Đây là kiểm thử WASM thực sự trên máy bạn; chưa được thực hiện trong môi trường đóng gói.
4. Chọn Single, để mặc định, nhấn Generate actual STL. Tải base.stl, cap.stl hoặc ZIP. Mở trong Bambu Studio, xem kích thước, slice và in thử với switch của bạn.
5. Sau khi engine được tải và chạy thành công, app được thiết kế để chạy offline. Không có API AI. Cài đặt thư mục tải xuống của Chrome/Edge về ổ D hoặc bật hỏi vị trí lưu từng file; web app không có quyền tự đổi thư mục tải xuống. File nguồn và engine nằm ở nơi giải nén, launcher không ghi mã nguồn vào C hoặc OneDrive. Bộ nhớ đệm trình duyệt/OS do hệ thống quản lý.

## Phạm vi
- Giữ giao diện v2, 8 shape, SVG đường bao, PNG/JPG silhouette, single/multi, custom X,Y, bốn texture (Fluted/Dots chỉ tròn/ellipse), tối đa 8 layer trang trí cho single, chữ, móc khóa, xem 3D, save/load JSON và xuất STL/ZIP.
- Các chế độ STL: Stand, Split in Two, Button on Top (thử nghiệm), giữ nguyên nguyên lý v2, chưa xác nhận đầy đủ trên mẫu thực tế.
- Cơ khí dựng lại theo các thông số tham chiếu MX v2, không scale khoang theo kích thước mô hình. Chưa trích module chính xác từ file mẫu, chưa kiểm chứng hành trình/dung sai bằng bản in.
- SVG nhập vector qua OpenSCAD WASM, cần path đơn giản, không text/effect/resource bên ngoài. PNG/JPG raster thành silhouette tối đa 256 px, đường bao có thể thô; ưu tiên SVG.
- Chưa có 3MF, tách part màu tự động, vẽ vector, undo/redo, PWA/iPad hoặc LAN. Không có công cụ chỉnh sửa SVG. Flush xuất inlay STL đồng tọa độ, không tự tạo khớp. Mô hình phức tạp có thể không hợp lệ; kiểm tra mesh edge không thay thế kiểm tra va chạm, độ bền, self-intersection và lắp thử.

## Kiến trúc
`index.html` giữ UI; `geometry.mjs` tạo chương trình hình học từ tham số; `worker.mjs` nạp engine WASM trong Web Worker và render từng part; `mesh.mjs` đọc STL, kiểm tra cạnh đóng/hướng mặt và xuất binary STL. Nút Cancel kết thúc worker. Không gửi dữ liệu thiết kế ra ngoài. Không có endpoint POST /generate của v2. PowerShell chỉ phục vụ các file được whitelist trên loopback.

## Kiểm thử đã thực hiện
Node kiểm tra cú pháp của JS. `test-native.mjs` thực thi geometry.mjs, tạo SCAD và render bằng OpenSCAD native tại môi trường phát triển Linux; 5 ca kiểm tra mesh kín qua mesh.mjs: single, custom multi, raised, engraved, flush. Artwork trong test dùng hình tròn giả lập, không phải SVG/PNG thật. Xem `test-results-native.json`. Chưa chạy WASM thật, worker/browser, launcher Windows, SVG probe, raster, các mode STL, font, texture, ZIP trong trình duyệt hoặc in thực tế. Đây là bản chuyển đổi mã nguồn để kiểm thử, không phải bản nghiệm thu cuối cùng.

## Phụ thuộc
OpenSCAD WASM package: https://www.npmjs.com/package/openscad-wasm-prebuilt/v/1.2.0 ; upstream https://github.com/lorenzowritescode/openscad-wasm ; GPL-2.0-or-later theo package metadata. Khi phân phối engine hoặc app, cần tuân thủ điều kiện giấy phép tương ứng. Tải engine từ nguồn chính thức/CDN phiên bản cố định, không có checksum đã xác minh trong gói này.
