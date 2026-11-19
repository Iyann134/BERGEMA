/**
 * 4 Tahap Pipeline Status BERGEMA (Tanpa IN_PROGRESS):
 * 1. PENDING    -> Menunggu Verifikasi
 * 2. IN_REVIEW  -> Diterima & Diproses
 * 3. RESOLVED   -> Selesai / Terjawab
 * 4. REJECTED   -> Ditolak
 */

export const STATUS_CONFIG = {
  PENDING: {
    key: 'PENDING',
    label: 'Menunggu Verifikasi',
    description: 'Aspirasi telah masuk ke sistem dan menunggu verifikasi tim pengurus BERGEMA.',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
    stepIndex: 1,
  },
  IN_REVIEW: {
    key: 'IN_REVIEW',
    label: 'Diterima & Diproses',
    description: 'Aspirasi dinyatakan valid, lolos moderasi, dan sedang ditindaklanjuti ke pihak terkait.',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500',
    stepIndex: 2,
  },
  RESOLVED: {
    key: 'RESOLVED',
    label: 'Selesai / Terjawab',
    description: 'Aspirasi telah terselesaikan atau telah memperoleh tanggapan resmi tuntas dari pengurus.',
    badgeClass: 'bg-sage-100 text-sage-800 border-sage-300',
    dotClass: 'bg-sage-600',
    stepIndex: 3,
  },
  REJECTED: {
    key: 'REJECTED',
    label: 'Ditolak',
    description: 'Aspirasi tidak relevan, berunsur SARA/ujaran kebencian, atau melanggar ketentuan BERGEMA.',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
    stepIndex: -1, // Penanda jalur cabang penolakan
  },
};

export const STATUS_LIST = Object.keys(STATUS_CONFIG);

/**
 * Mendapatkan konfigurasi status berdasarkan kode status
 * @param {string} status 
 * @returns {object}
 */
export function getStatusConfig(status) {
  if (!status || !STATUS_CONFIG[status]) {
    return STATUS_CONFIG.PENDING;
  }
  return STATUS_CONFIG[status];
}

/**
 * Mendapatkan label bahasa Indonesia untuk status
 * @param {string} status 
 * @returns {string}
 */
export function getStatusLabel(status) {
  return getStatusConfig(status).label;
}

/**
 * Mendapatkan CSS class badge Tailwind untuk status
 * @param {string} status 
 * @returns {string}
 */
export function getStatusBadgeClass(status) {
  return getStatusConfig(status).badgeClass;
}
