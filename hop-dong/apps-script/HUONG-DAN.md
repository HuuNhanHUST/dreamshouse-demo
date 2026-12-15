# Cài đặt tự tải hợp đồng lên Google Drive

Thư mục lưu: https://drive.google.com/drive/folders/1rzGwDgf40x0v1jwhwoRnicCVTBXUKMjm

Làm **một lần**, bằng tài khoản Google có quyền ghi vào thư mục trên.

## 1. Tạo script

1. Vào https://script.google.com → **Dự án mới**. Đặt tên, ví dụ `Dream's House – Lưu hợp đồng`.
2. Xóa nội dung có sẵn trong `Code.gs`, dán toàn bộ file [Code.gs](Code.gs) vào → bấm **Lưu**.

## 2. Tạo mã truy cập

1. Trên thanh công cụ, chọn hàm **`caiDat`** → bấm **Chạy**.
2. Google hỏi quyền → **Xem lại quyền** → chọn tài khoản → (nếu hiện "Google chưa xác minh ứng dụng này": **Nâng cao** → **Đi tới …**) → **Cho phép**.
3. Mở **Nhật ký thực thi**: dòng `MÃ TRUY CẬP` là mã để nhập vào trang hợp đồng. Giữ kín mã này.

## 3. Triển khai thành ứng dụng web

1. **Triển khai** → **Tùy chọn triển khai mới** → biểu tượng bánh răng → **Ứng dụng web**.
2. Thực thi dưới dạng: **Tôi**. Người có quyền truy cập: **Bất kỳ ai** (bắt buộc, nếu không trang web sẽ không gửi được file).
3. Bấm **Triển khai** → sao chép **URL ứng dụng web** (kết thúc bằng `/exec`).

## 4. Nhập vào trang hợp đồng (mỗi máy/trình duyệt làm 1 lần)

1. Mở https://huunhanhust.github.io/dreamshouse-demo/hop-dong/
2. Bấm **Hoàn tất & Lưu Drive** → mở **Cài đặt kết nối tự tải lên Drive**.
3. Dán URL `/exec` và mã truy cập → **Lưu & kiểm tra kết nối** → thấy "Kết nối thành công" là xong.

Từ đó nút đổi thành **Lưu thẳng lên Google Drive**: file Word được lưu ngay vào thư mục với đúng tên chuẩn, STT tự tăng.

## Lưu ý

- Ai có **cả** URL lẫn mã truy cập đều gửi được file vào thư mục. Khi cần chặn (ví dụ nhân viên nghỉ việc): chạy hàm **`doiMaTruyCap`**, xem mã mới trong Nhật ký thực thi rồi báo lại cho nhân viên.
- Nếu sửa `Code.gs` sau này: **Triển khai** → **Quản lý triển khai** → sửa (bút chì) → Phiên bản: **Phiên bản mới** → Triển khai. Làm vậy thì URL giữ nguyên.
- File được lưu dưới tên tài khoản đã triển khai script.
