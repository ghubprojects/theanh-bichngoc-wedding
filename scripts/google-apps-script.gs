/**
 * ============================================================================
 * GOOGLE APPS SCRIPT — LƯU RSVP KÍN VỀ GOOGLE SHEETS (CHỐNG CỘNG ĐÚP MÂM TIỆC)
 * ============================================================================
 *
 * HƯỚNG DẪN CÀI ĐẶT TRONG 3 PHÚT:
 * 1. Tạo 1 file Google Sheet mới (ví dụ: "Thống Kê Khách Mời Cưới").
 * 2. Vào menu: Tiện ích mở rộng (Extensions) -> Apps Script.
 * 3. Xóa code mặc định, dán toàn bộ file này vào và bấm Lưu (Ctrl+S).
 * 4. Bấm nút "Triển khai" (Deploy) -> "Tạo bản triển khai mới" (New deployment):
 *    - Chọn loại: Ứng dụng web (Web app)
 *    - Thực thi với tư cách (Execute as): Tôi (Me)
 *    - Ai có quyền truy cập (Who has access): Bất kỳ ai (Anyone)
 *    - Bấm Triển khai & cấp quyền -> Copy link Web App (https://script.google.com/macros/s/.../exec).
 * 5. Dán link đó vào `rsvp.googleScriptUrl` trong file `js/config/wedding.js`.
 *
 * Lưu ý chống trùng: Khi khách bấm "Cập Nhật Lại Phản Hồi", script sẽ tự tìm
 * đúng dòng cũ theo `Mã Phản Hồi` (submissionKey) để ghi đè thay vì cộng dồn!
 */

const SHEET_RAW = "Danh Sách Phản Hồi";
const SHEET_SUMMARY = "Thống Kê Theo Buổi";

const EVENT_COLUMNS = [
  { id: "nap-tai", label: "Lễ Nạp Tài (16/01)" },
  { id: "tiec-than-mat-gai", label: "Tiệc Thân Mật Nhà Gái (17/01)" },
  { id: "tiec-than-mat-trai", label: "Tiệc Thân Mật Nhà Trai (17/01)" },
  { id: "dem-nhac-gai", label: "Đêm Nhạc Chung Vui Nhà Gái (17/01)" },
  { id: "dem-nhac-trai", label: "Đêm Nhạc Chung Vui Nhà Trai (18/01)" },
  { id: "thanh-hon", label: "Lễ Thành Hôn (19/01)" },
];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const data = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const rawSheet = getOrCreateRawSheet(ss);
    ensureSummarySheet(ss);

    const ids = String(data.eventIds || "")
      .split(",")
      .map((s) => s.trim());
    const count = Number(data.guestCount) || 0;
    const isAttending = data.attending === "Có tham dự";

    const perEventCounts = EVENT_COLUMNS.map((col) =>
      isAttending && ids.indexOf(col.id) !== -1 ? count : 0
    );

    const vnTime = Utilities.formatDate(
      new Date(),
      "Asia/Ho_Chi_Minh",
      "dd/MM/yyyy HH:mm:ss"
    );

    const submissionKey = String(data.submissionKey || "").trim();
    const rowValues = [
      submissionKey,
      vnTime,
      data.guestName || "",
      data.invitedAs || "",
      data.preset || "",
      data.attending || "",
      isAttending ? count : 0,
      data.events || "",
      data.note || "",
      ...perEventCounts,
    ];

    const existingRow = findExistingRow(
      rawSheet,
      submissionKey,
      data.guestName || "",
      data.invitedAs || ""
    );

    if (existingRow > 1) {
      rawSheet.getRange(existingRow, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      rawSheet.appendRow(rowValues);
    }

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, updated: existingRow > 1 })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function findExistingRow(sheet, submissionKey, guestName, invitedAs) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;

  const data = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
  const normName = String(guestName).trim().toLowerCase();
  const normInvited = String(invitedAs).trim().toLowerCase();

  for (let i = data.length - 1; i >= 0; i -= 1) {
    const rowKey = String(data[i][0] || "").trim();
    const rowName = String(data[i][2] || "").trim().toLowerCase();
    const rowInvited = String(data[i][3] || "").trim().toLowerCase();

    if (submissionKey && rowKey && rowKey === submissionKey) {
      return i + 2;
    }
    if (!submissionKey && normName && rowName === normName && rowInvited === normInvited) {
      return i + 2;
    }
  }
  return -1;
}

function getOrCreateRawSheet(ss) {
  let sheet = ss.getSheetByName(SHEET_RAW);
  if (!sheet) {
    sheet = ss.getSheets()[0];
    sheet.setName(SHEET_RAW);
  }
  if (sheet.getLastRow() === 0) {
    const headers = [
      "Mã Phản Hồi",
      "Thời Gian Cập Nhật",
      "Họ Tên Khách",
      "Tên Trên Link Mời",
      "Nhóm Mời",
      "Trạng Thái",
      "Tổng Số Khách",
      "Các Buổi Tham Dự",
      "Lời Nhắn Riêng",
      ...EVENT_COLUMNS.map((c) => "SL: " + c.label),
    ];
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureSummarySheet(ss) {
  let summary = ss.getSheetByName(SHEET_SUMMARY);
  if (summary) return summary;
  summary = ss.insertSheet(SHEET_SUMMARY);
  summary.appendRow([
    "Buổi Lễ / Tiệc",
    "Tổng Số Khách Xác Nhận",
    "Dự Kiến Số Mâm (6 người/mâm)",
    "Dự Kiến Số Bàn (10 người/bàn)",
  ]);
  summary.getRange(1, 1, 1, 4).setFontWeight("bold");

  EVENT_COLUMNS.forEach((col, i) => {
    const colLetter = columnToLetter(10 + i); // Cột J, K, L, M, N
    const rowIdx = i + 2;
    summary.appendRow([
      col.label,
      `=SUM('${SHEET_RAW}'!${colLetter}2:${colLetter})`,
      `=ROUNDUP(B${rowIdx}/6, 0)`,
      `=ROUNDUP(B${rowIdx}/10, 0)`,
    ]);
  });

  summary.autoResizeColumns(1, 4);
  return summary;
}

function columnToLetter(col) {
  let letter = "";
  while (col > 0) {
    const rem = (col - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    col = Math.floor((col - 1) / 26);
  }
  return letter;
}
