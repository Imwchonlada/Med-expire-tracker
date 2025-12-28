
import { ExpiryStatus, ExpiryAnalysis } from '../types';

/**
 * Converts a Thai date string (B.E. or A.D.) to a standard Date object.
 * Handles formats like "26/12/2566", "26/12/2023", "26 ธ.ค. 66"
 */
export const parseThaiDate = (dateStr: string): Date | null => {
  if (!dateStr || typeof dateStr !== 'string') return null;

  const thaiMonths: Record<string, number> = {
    'ม.ค.': 0, 'ก.พ.': 1, 'มี.ค.': 2, 'เม.ย.': 3, 'พ.ค.': 4, 'มิ.ย.': 5,
    'ก.ค.': 6, 'ส.ค.': 7, 'ก.ย.': 8, 'ต.ค.': 9, 'พ.ย.': 10, 'ธ.ค.': 11,
    'มกราคม': 0, 'กุมภาพันธ์': 1, 'มีนาคม': 2, 'เมษายน': 3, 'พฤษภาคม': 4, 'มิถุนายน': 5,
    'กรกฎาคม': 6, 'สิงหาคม': 7, 'กันยายน': 8, 'ตุลาคม': 9, 'พฤศจิกายน': 10, 'ธันวาคม': 11
  };

  const cleanedStr = dateStr.replace(/[\/\-\.]/g, ' ');
  const parts = cleanedStr.trim().split(/\s+/);
  
  if (parts.length < 3) return null;

  const day = parseInt(parts[0]);
  let monthStr = parts[1];
  let month = -1;

  if (thaiMonths[monthStr] !== undefined) {
    month = thaiMonths[monthStr];
  } else {
    month = parseInt(monthStr) - 1;
  }
  
  if (month < 0 || month > 11 || isNaN(day)) return null;

  let yearVal = parseInt(parts[2]);
  if (isNaN(yearVal)) return null;

  let yearAD: number;
  if (yearVal > 2400) {
    // Definitely B.E. (e.g., 2567)
    yearAD = yearVal - 543;
  } else if (yearVal > 1900 && yearVal < 2200) {
    // Definitely A.D. (e.g., 2024)
    yearAD = yearVal;
  } else if (yearVal < 100) {
    // Short year: If > 40, assume B.E. (e.g., 67 -> 2567), else A.D. (e.g., 24 -> 2024)
    if (yearVal > 40) {
      yearAD = (2500 + yearVal) - 543;
    } else {
      yearAD = 2000 + yearVal;
    }
  } else {
    yearAD = yearVal;
  }

  const date = new Date(yearAD, month, day);
  return isNaN(date.getTime()) ? null : date;
};

/**
 * Formats a date string to B.C./A.D. (ค.ศ.) format for display
 */
export const formatToAD = (dateStr: string): string => {
  const date = parseThaiDate(dateStr);
  if (!date) return dateStr;
  
  const d = date.getDate().toString().padStart(2, '0');
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const y = date.getFullYear();
  
  return `${d}/${m}/${y}`;
};

export const getExpiryAnalysis = (expiryDateStr: string): ExpiryAnalysis => {
  const expiryDate = parseThaiDate(expiryDateStr);
  if (!expiryDate) return { daysLeft: 9999, status: ExpiryStatus.SAFE };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const diffTime = expiryDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return { daysLeft: diffDays, status: ExpiryStatus.EXPIRED };
  if (diffDays <= 7) return { daysLeft: diffDays, status: ExpiryStatus.CRITICAL };
  if (diffDays <= 30) return { daysLeft: diffDays, status: ExpiryStatus.WARNING };
  if (diffDays <= 60) return { daysLeft: diffDays, status: ExpiryStatus.CAUTION };
  if (diffDays <= 90) return { daysLeft: diffDays, status: ExpiryStatus.STABLE };
  if (diffDays <= 180) return { daysLeft: diffDays, status: ExpiryStatus.GOOD };
  
  return { daysLeft: diffDays, status: ExpiryStatus.SAFE };
};

export const getStatusColor = (status: ExpiryStatus): string => {
  switch (status) {
    case ExpiryStatus.EXPIRED: return 'bg-slate-900 text-white';
    case ExpiryStatus.CRITICAL: return 'bg-red-500 text-white';
    case ExpiryStatus.WARNING: return 'bg-orange-500 text-white';
    case ExpiryStatus.CAUTION: return 'bg-yellow-400 text-black';
    case ExpiryStatus.STABLE: return 'bg-green-500 text-white';
    case ExpiryStatus.GOOD: return 'bg-blue-500 text-white';
    case ExpiryStatus.SAFE: return 'bg-white border border-slate-200 text-slate-600 shadow-none';
    default: return 'bg-slate-100 text-slate-500';
  }
};
