/**
 * DREAM'S HOUSE – Nhận file hợp đồng từ trang soạn hợp đồng và lưu vào Google Drive.
 *
 * Cài đặt (làm 1 lần, xem hướng dẫn đầy đủ trong HUONG-DAN.md):
 *  1. script.google.com → Dự án mới → dán toàn bộ file này vào Code.gs → Lưu.
 *  2. Chọn hàm "caiDat" → Chạy → cấp quyền Drive. Mở "Nhật ký thực thi" để xem MÃ TRUY CẬP.
 *  3. Triển khai → Tùy chọn triển khai mới → Loại: Ứng dụng web
 *       - Thực thi dưới dạng: Tôi (tài khoản của bạn)
 *       - Người có quyền truy cập: Bất kỳ ai
 *     → Sao chép URL ứng dụng web (kết thúc bằng /exec).
 *  4. Trên trang hợp đồng: "Hoàn tất & Lưu Drive" → "Cài đặt kết nối" → dán URL + mã truy cập.
 */

const FOLDER_ID = '1rzGwDgf40x0v1jwhwoRnicCVTBXUKMjm';
const MAX_BYTES = 15 * 1024 * 1024; // 15 MB

/** Chạy 1 lần: tạo mã truy cập ngẫu nhiên và kiểm tra quyền vào thư mục. */
function caiDat() {
  const folder = DriveApp.getFolderById(FOLDER_ID);
  const props = PropertiesService.getScriptProperties();
  let code = props.getProperty('ACCESS_CODE');
  if (!code) {
    code = Utilities.getUuid().replace(/-/g, '').slice(0, 10).toUpperCase();
    props.setProperty('ACCESS_CODE', code);
  }
  Logger.log('Thư mục lưu hợp đồng: ' + folder.getName());
  Logger.log('MÃ TRUY CẬP (nhập vào trang hợp đồng): ' + code);
}

/** Đổi mã truy cập mới (ví dụ khi có nhân viên nghỉ việc). Mã cũ hết hiệu lực ngay. */
function doiMaTruyCap() {
  PropertiesService.getScriptProperties().deleteProperty('ACCESS_CODE');
  caiDat();
}

function doGet() {
  return json_({ ok: true, service: 'dreamshouse-contract-upload' });
}

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const secret = PropertiesService.getScriptProperties().getProperty('ACCESS_CODE');
    if (!secret) return json_({ ok: false, error: 'Chưa chạy hàm caiDat trên Apps Script.' });
    if (String(data.token || '').trim().toUpperCase() !== secret) {
      return json_({ ok: false, error: 'Sai mã truy cập.' });
    }

    const folder = DriveApp.getFolderById(FOLDER_ID);

    // Chỉ kiểm tra kết nối, không lưu file
    if (data.action === 'ping') {
      return json_({ ok: true, folder: folder.getName(), folderUrl: folder.getUrl() });
    }

    if (!data.content) return json_({ ok: false, error: 'Không có nội dung file.' });
    const bytes = Utilities.base64Decode(String(data.content));
    if (bytes.length > MAX_BYTES) return json_({ ok: false, error: 'File quá lớn.' });

    // Giữ đúng tên chuẩn (Drive cho phép dấu "/" trong tên file)
    const name = String(data.fileName || 'Hop dong.doc').replace(/[\r\n\t]/g, ' ').trim().slice(0, 240);
    const mimeType = String(data.mimeType || 'application/msword');
    const file = folder.createFile(Utilities.newBlob(bytes, mimeType, name));
    if (data.sale) file.setDescription('Sale phụ trách: ' + String(data.sale).slice(0, 100));

    return json_({ ok: true, id: file.getId(), name: file.getName(), url: file.getUrl(), folderUrl: folder.getUrl() });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
