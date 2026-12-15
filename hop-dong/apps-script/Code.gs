/**
 * DREAM'S HOUSE – Nhận file hợp đồng từ trang soạn hợp đồng và lưu vào Google Drive.
 * Có bộ đếm STT dùng chung cho mọi máy (không bao giờ trùng số).
 *
 * Cài đặt lần đầu (xem hướng dẫn đầy đủ trong HUONG-DAN.md):
 *  1. script.google.com → Dự án mới → dán toàn bộ file này vào Code.gs → Lưu.
 *  2. Chọn hàm "caiDat" → Chạy → cấp quyền Drive. Mở "Nhật ký thực thi" để xem MÃ TRUY CẬP.
 *  3. Triển khai → Tùy chọn triển khai mới → Loại: Ứng dụng web
 *       - Thực thi dưới dạng: Tôi        - Người có quyền truy cập: Bất kỳ ai
 *     → Sao chép URL ứng dụng web (kết thúc bằng /exec).
 *  4. Trên trang hợp đồng: "Hoàn tất & Lưu Drive" → "Cài đặt kết nối" → dán URL + mã truy cập.
 *
 * Khi dán bản Code.gs mới: Triển khai → Quản lý triển khai → (bút chì) → Phiên bản: Phiên bản mới → Triển khai.
 */

const FOLDER_ID = '1rzGwDgf40x0v1jwhwoRnicCVTBXUKMjm';
const MAX_BYTES = 15 * 1024 * 1024; // 15 MB

/** Chạy 1 lần: tạo mã truy cập, kiểm tra quyền vào thư mục, khởi tạo STT. */
function caiDat() {
  const folder = DriveApp.getFolderById(FOLDER_ID);
  const props = PropertiesService.getScriptProperties();
  let code = props.getProperty('ACCESS_CODE');
  if (!code) {
    code = Utilities.getUuid().replace(/-/g, '').slice(0, 10).toUpperCase();
    props.setProperty('ACCESS_CODE', code);
  }
  Logger.log('Thư mục lưu hợp đồng: ' + folder.getName());
  Logger.log('STT tiếp theo: ' + getNextStt_(folder));
  Logger.log('MÃ TRUY CẬP (nhập vào trang hợp đồng): ' + code);
}

/** Đổi mã truy cập mới (ví dụ khi có nhân viên nghỉ việc). Mã cũ hết hiệu lực ngay. */
function doiMaTruyCap() {
  PropertiesService.getScriptProperties().deleteProperty('ACCESS_CODE');
  caiDat();
}

/** Tính lại STT theo các file đang có trong thư mục (số lớn nhất + 1). Dùng khi đã đổi tên/xóa/kéo thả file bằng tay. */
function dongBoSTT() {
  const folder = DriveApp.getFolderById(FOLDER_ID);
  const n = sttFromFolder_(folder);
  PropertiesService.getScriptProperties().setProperty('NEXT_STT', String(n));
  Logger.log('Đã đồng bộ. STT tiếp theo: ' + n);
}

/** Đặt STT tiếp theo bằng tay: sửa số ở dòng dưới rồi chạy hàm này. */
function datSTTTiepTheo() {
  const SO_TIEP_THEO = 1; // ← sửa số này
  PropertiesService.getScriptProperties().setProperty('NEXT_STT', String(SO_TIEP_THEO));
  Logger.log('STT tiếp theo: ' + SO_TIEP_THEO);
}

function doGet() {
  return json_({ ok: true, service: 'dreamshouse-contract-upload', sharedStt: true });
}

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const props = PropertiesService.getScriptProperties();
    const secret = props.getProperty('ACCESS_CODE');
    if (!secret) return json_({ ok: false, error: 'Chưa chạy hàm caiDat trên Apps Script.' });
    if (String(data.token || '').trim().toUpperCase() !== secret) {
      return json_({ ok: false, error: 'Sai mã truy cập.' });
    }

    const folder = DriveApp.getFolderById(FOLDER_ID);

    // Kiểm tra kết nối + lấy STT tiếp theo (không lưu file)
    if (data.action === 'ping') {
      return json_({ ok: true, folder: folder.getName(), folderUrl: folder.getUrl(), nextStt: getNextStt_(folder), sharedStt: true });
    }

    if (!data.content) return json_({ ok: false, error: 'Không có nội dung file.' });
    const bytes = Utilities.base64Decode(String(data.content));
    if (bytes.length > MAX_BYTES) return json_({ ok: false, error: 'File quá lớn.' });
    const mimeType = String(data.mimeType || 'application/msword');
    const clean = s => String(s || '').replace(/[\r\n\t]/g, ' ').trim().slice(0, 230);

    let file, stt = null;
    if (data.nameRest) {
      // STT dùng chung: khóa để 2 máy lưu cùng lúc không bao giờ nhận trùng số
      const lock = LockService.getScriptLock();
      lock.waitLock(30000);
      try {
        stt = getNextStt_(folder);
        const name = stt + '. ' + clean(data.nameRest);
        file = folder.createFile(Utilities.newBlob(bytes, mimeType, name));
        props.setProperty('NEXT_STT', String(stt + 1));
      } finally {
        lock.releaseLock();
      }
    } else {
      // Tương thích bản trang cũ: giữ nguyên tên gửi lên
      file = folder.createFile(Utilities.newBlob(bytes, mimeType, clean(data.fileName) || 'Hop dong.doc'));
    }
    if (data.sale) file.setDescription('Sale phụ trách: ' + String(data.sale).slice(0, 100));

    return json_({
      ok: true, id: file.getId(), name: file.getName(), url: file.getUrl(), folderUrl: folder.getUrl(),
      stt: stt, nextStt: stt ? stt + 1 : null, sharedStt: !!stt
    });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function getNextStt_(folder) {
  const props = PropertiesService.getScriptProperties();
  let n = parseInt(props.getProperty('NEXT_STT'), 10);
  if (!n || n < 1) {
    n = sttFromFolder_(folder);
    props.setProperty('NEXT_STT', String(n));
  }
  return n;
}

/** Số lớn nhất ở đầu tên file ("12. HĐT/...") trong thư mục + 1. */
function sttFromFolder_(folder) {
  let max = 0;
  const it = folder.getFiles();
  while (it.hasNext()) {
    const m = it.next().getName().match(/^\s*(\d+)\s*\./);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return max + 1;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
