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

### Kết nối các máy khác bằng 1 link (không phải nhập lại)

1. Trên máy đã kết nối: **Hoàn tất & Lưu Drive** → **Cài đặt kết nối** → mục **Kết nối máy khác bằng 1 link** → **Sao chép**.
2. Gửi link đó cho nhân viên qua kênh nội bộ.
3. Nhân viên mở link **một lần** trên máy và trình duyệt họ dùng. Trang báo "Máy này đã kết nối Drive…" là xong. Từ đó máy đó lưu thẳng về thư mục chung, dùng chung STT và danh bạ.

Link chứa mã truy cập (phần sau dấu `#`, không gửi lên GitHub). Trang tự xóa phần này khỏi thanh địa chỉ sau khi đọc. **Chỉ gửi nội bộ.** Khi đổi mã bằng `doiMaTruyCap`, link cũ hết hiệu lực: kết nối lại một máy bằng mã mới rồi gửi link mới.

## STT dùng chung cho mọi máy

Khi đã kết nối, ô **STT** trên trang bị khóa và hiện "STT chung (tự lấy từ Drive)". Số do script cấp lúc lưu, có khóa chống trùng: hai máy lưu cùng lúc vẫn nhận hai số khác nhau. Lần đầu, script tự lấy **số lớn nhất ở đầu tên các file trong thư mục + 1**.

Các hàm quản lý (chọn hàm → **Chạy**, xem kết quả trong Nhật ký thực thi):

- `dongBoSTT`: tính lại STT theo các file đang có trong thư mục. Dùng sau khi xóa, đổi tên hoặc kéo thả file bằng tay.
- `datSTTTiepTheo`: đặt STT tiếp theo bằng tay. Sửa số `SO_TIEP_THEO` trong hàm rồi chạy.

## Danh bạ dùng chung cho mọi máy

Bên cho thuê, bên thuê, tài khoản nhận tiền và địa chỉ từng căn đã lưu được đồng bộ qua script, nên mọi máy đã kết nối Drive dùng chung một danh sách. Thông tin này nằm trong một file `Dream's House - danh ba hop dong (khong xoa).json` ở thư mục gốc **Drive của tài khoản đã triển khai script**. Đừng xóa hay đổi nội dung file này. Lỡ xóa thì script tự tạo file mới (trống), các máy sẽ gửi lại dữ liệu chúng đang có.

- Hai máy cùng sửa một người: bản sửa sau cùng được giữ.
- Xóa trên một máy: các máy khác cũng xóa ở lần đồng bộ sau.
- Ô tìm kiếm hiện dòng trạng thái: "Dùng chung mọi máy · đồng bộ lúc …" là đang hoạt động.

### Đã cài bản cũ? Cập nhật lên bản mới nhất (STT chung + danh bạ chung)

1. Mở dự án Apps Script → thay toàn bộ `Code.gs` bằng file mới → **Lưu**.
2. **Triển khai** → **Quản lý triển khai** → bút chì → Phiên bản: **Phiên bản mới** → **Triển khai**. Link `/exec` và mã truy cập giữ nguyên.
3. Trên trang hợp đồng, mở **Cài đặt kết nối** → **Lưu & kiểm tra kết nối**. Thấy "STT chung tiếp theo: …" là xong; mở ô tìm bên cho thuê thấy dòng "Dùng chung mọi máy" là danh bạ đã đồng bộ.

## Lưu ý

- Ai có **cả** URL lẫn mã truy cập đều gửi được file vào thư mục. Khi cần chặn (ví dụ nhân viên nghỉ việc): chạy hàm **`doiMaTruyCap`**, xem mã mới trong Nhật ký thực thi rồi báo lại cho nhân viên.
- Nếu sửa `Code.gs` sau này: **Triển khai** → **Quản lý triển khai** → sửa (bút chì) → Phiên bản: **Phiên bản mới** → Triển khai. Làm vậy thì URL giữ nguyên.
- File được lưu dưới tên tài khoản đã triển khai script.
