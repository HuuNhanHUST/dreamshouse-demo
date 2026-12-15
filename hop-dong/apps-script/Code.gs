/**
 * DREAM'S HOUSE – Nhận file hợp đồng từ trang soạn hợp đồng và lưu vào Google Drive.
 * Có bộ đếm STT dùng chung cho mọi máy (không bao giờ trùng số)
 * và danh bạ dùng chung (bên cho thuê, bên thuê, tài khoản nhận tiền, căn hộ).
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
const CONTACTS_FILE_NAME = "Dream's House - danh ba hop dong (khong xoa).json";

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
  return json_({ ok: true, service: 'dreamshouse-contract-upload', sharedStt: true, contactsSync: true });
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
      return json_({ ok: true, folder: folder.getName(), folderUrl: folder.getUrl(), nextStt: getNextStt_(folder), sharedStt: true, contactsSync: true });
    }

    // Đồng bộ danh bạ: gộp dữ liệu máy gửi lên với bản chung, trả về bản đã gộp
    if (data.action === 'contactsSync') {
      const lock = LockService.getScriptLock();
      lock.waitLock(30000);
      try {
        const file = contactsFile_();
        let stored = {};
        try { stored = JSON.parse(file.getBlob().getDataAsString('UTF-8') || '{}'); } catch (err) { stored = {}; }
        const merged = mergeContacts_(stored, data.contacts || {});
        file.setContent(JSON.stringify(merged));
        return json_({ ok: true, contacts: merged, syncedAt: Date.now() });
      } finally {
        lock.releaseLock();
      }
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

/** File danh bạ chung (nằm trong Drive của tài khoản triển khai script). */
function contactsFile_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('CONTACTS_FILE_ID');
  if (id) {
    try {
      const f = DriveApp.getFileById(id);
      if (!f.isTrashed()) return f;
    } catch (err) { /* file đã bị xóa: tạo lại */ }
  }
  const f = DriveApp.createFile(CONTACTS_FILE_NAME, '{"parties":[],"banks":[],"apts":{}}', MimeType.PLAIN_TEXT);
  props.setProperty('CONTACTS_FILE_ID', f.getId());
  return f;
}

/** Gộp 2 bản danh bạ: mỗi mục giữ bản sửa sau cùng (updatedAt), mục đã xóa giữ dấu xóa. */
function mergeContacts_(a, b) {
  a = a || {}; b = b || {};
  function byId(x, y) {
    const m = {};
    (x || []).concat(y || []).forEach(function (r) {
      if (!r || !r.id) return;
      const cur = m[r.id];
      if (!cur) { m[r.id] = r; return; }
      const win = (r.updatedAt || 0) > (cur.updatedAt || 0) ? r : cur;
      const lose = win === r ? cur : r;
      if (!win.deleted && !lose.deleted && Array.isArray(lose.apts)) {
        const set = {};
        (win.apts || []).concat(lose.apts).forEach(function (k) { set[k] = 1; });
        win.apts = Object.keys(set);
      }
      m[r.id] = win;
    });
    return Object.keys(m).map(function (k) { return m[k]; });
  }
  const apts = {};
  [a.apts || {}, b.apts || {}].forEach(function (src) {
    Object.keys(src).forEach(function (k) {
      const r = src[k], cur = apts[k];
      if (!cur || (r.updatedAt || 0) > (cur.updatedAt || 0)) apts[k] = r;
    });
  });
  return { parties: byId(a.parties, b.parties), banks: byId(a.banks, b.banks), apts: apts };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
