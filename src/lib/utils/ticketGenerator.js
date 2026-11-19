import crypto from 'crypto';

// Kumpulan karakter alfanumerik tanpa karakter ambigu (0, O, 1, I)
// Total 32 karakter (2-9, A-Z tanpa O dan I) sehingga distribusi random seragam
const ALLOWED_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Menghasilkan kode tiket unik dengan format BM-XXXXX
 * Contoh: BM-9X4K2
 */
export function generateTicketCode() {
  const bytes = crypto.randomBytes(5);
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += ALLOWED_CHARS[bytes[i] % ALLOWED_CHARS.length];
  }
  return `BM-${code}`;
}

/**
 * Memvalidasi apakah kode tiket sesuai dengan format BM-XXXXX
 * @param {string} ticketCode 
 * @returns {boolean}
 */
export function isValidTicketCode(ticketCode) {
  if (!ticketCode || typeof ticketCode !== 'string') return false;
  const formatted = ticketCode.trim().toUpperCase();
  // Prefix BM- diikuti 5 karakter alfanumerik non-ambigu
  const regex = /^BM-[2-9A-HJ-NP-Z]{5}$/;
  return regex.test(formatted);
}
