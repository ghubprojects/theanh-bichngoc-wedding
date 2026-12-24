import { WEDDING_CONFIG } from "../config/wedding.js?v=v14";

/**
 * Tách chính xác năm/tháng/ngày từ chuỗi ISO hoặc dateIso (hỗ trợ sự kiện chưa gán giờ).
 */
export function getEventDateParts(ev) {
  const source = String(ev?.isoStart || ev?.dateIso || "");
  const match = source.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return {
      year: Number(match[1]),
      month: Number(match[2]),
      day: Number(match[3]),
    };
  }
  return {
    year: WEDDING_CONFIG.calendar.year,
    month: WEDDING_CONFIG.calendar.month,
    day: ev?.dayOfMonth || 1,
  };
}
