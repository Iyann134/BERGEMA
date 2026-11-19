'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldAlert,
  LogOut,
  RefreshCw,
  Search,
  Filter,
  Eye,
  CheckCircle2,
  Clock,
  Hourglass,
  XCircle,
  Trash2,
  MessageSquare,
  Globe,
  Lock,
  ExternalLink,
  AlertTriangle,
  Loader2,
  ChevronRight,
  FileImage,
  ThumbsUp,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import StatusBadge from '@/components/StatusBadge';
import { STATUS_LIST, getStatusConfig } from '@/lib/utils/statusHelper';
import { cn } from '@/lib/utils/cn';

export default function AdminDashboardPage() {
  const router = useRouter();
  const [adminUser, setAdminUser] = useState(null);
  const [aspirations, setAspirations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filter & Search states
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [publicFilter, setPublicFilter] = useState('ALL'); // 'ALL' | 'PUBLIC' | 'PRIVATE'
  const [searchQuery, setSearchQuery] = useState('');

  // Modal Update Status State
  const [selectedAspiration, setSelectedAspiration] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [isPublicState, setIsPublicState] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState('');

  // Modal Delete State
  const [aspirationToDelete, setAspirationToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Image Preview Lightbox
  const [previewImage, setPreviewImage] = useState(null);

  // 1. Cek Autentikasi Pengurus
  useEffect(() => {
    async function checkAuth() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/admin/login');
        return;
      }

      setAdminUser(user);
      loadAspirations();
    }

    checkAuth();
  }, [router]);

  // 2. Fetch Seluruh Aspirasi untuk Admin
  const loadAspirations = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/aspirations?limit=100');
      const json = await res.json();

      if (json.success && Array.isArray(json.data)) {
        setAspirations(json.data);
      }
    } catch (err) {
      console.error('Failed to load admin aspirations:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  // 3. Logout
  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/admin/login');
    router.refresh();
  };

  // 4. Hitung Statistik Ringkas
  const stats = {
    total: aspirations.length,
    pending: aspirations.filter((a) => a.status === 'PENDING').length,
    inReview: aspirations.filter((a) => a.status === 'IN_REVIEW').length,
    resolved: aspirations.filter((a) => a.status === 'RESOLVED').length,
    rejected: aspirations.filter((a) => a.status === 'REJECTED').length,
    publicCount: aspirations.filter((a) => a.is_public).length,
  };

  // 5. Filter Data
  const filteredData = aspirations.filter((item) => {
    // Status filter
    if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;

    // Public visibility filter
    if (publicFilter === 'PUBLIC' && !item.is_public) return false;
    if (publicFilter === 'PRIVATE' && item.is_public) return false;

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = item.title?.toLowerCase().includes(q);
      const matchCode = item.ticket_code?.toLowerCase().includes(q);
      const matchDesc = item.description?.toLowerCase().includes(q);
      if (!matchTitle && !matchCode && !matchDesc) return false;
    }

    return true;
  });

  // Buka Modal Edit Status
  const handleOpenEditModal = (asp) => {
    setSelectedAspiration(asp);
    setNewStatus(asp.status);
    setIsPublicState(asp.is_public);
    setAdminNote('');
    setUpdateError('');
  };

  // Submit Update Status & Catatan
  const handleSaveStatusUpdate = async (e) => {
    e.preventDefault();
    setUpdateError('');

    if (!selectedAspiration) return;

    // Aturan bisnis: Jika REJECTED, catatan alasan wajib ada
    if (newStatus === 'REJECTED' && (!adminNote || !adminNote.trim())) {
      setUpdateError('Penolakan aspirasi (REJECTED) wajib menyertakan alasan pada catatan pengurus.');
      return;
    }

    setIsUpdating(true);

    try {
      const res = await fetch('/api/admin/update-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          aspiration_id: selectedAspiration.id,
          status: newStatus,
          admin_note: adminNote.trim() || undefined,
          is_public: isPublicState,
        }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Gagal memperbarui status aspirasi.');
      }

      // Update local state
      setAspirations((prev) =>
        prev.map((item) =>
          item.id === selectedAspiration.id
            ? { ...item, status: newStatus, is_public: isPublicState }
            : item
        )
      );

      setSelectedAspiration(null);
    } catch (err) {
      setUpdateError(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setIsUpdating(false);
    }
  };

  // Toggle Cepat Visibilitas Mading Publik
  const handleQuickTogglePublic = async (asp) => {
    const nextPublic = !asp.is_public;

    // Optimistic UI
    setAspirations((prev) =>
      prev.map((item) => (item.id === asp.id ? { ...item, is_public: nextPublic } : item))
    );

    try {
      const res = await fetch('/api/admin/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          aspiration_id: asp.id,
          is_public: nextPublic,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        // Rollback
        setAspirations((prev) =>
          prev.map((item) => (item.id === asp.id ? { ...item, is_public: !nextPublic } : item))
        );
        alert(json.error || 'Gagal memperbarui visibilitas mading.');
      }
    } catch (err) {
      // Rollback
      setAspirations((prev) =>
        prev.map((item) => (item.id === asp.id ? { ...item, is_public: !nextPublic } : item))
      );
      alert('Koneksi bermasalah.');
    }
  };

  // Eksekusi Hapus Aspirasi (Spam)
  const handleConfirmDelete = async () => {
    if (!aspirationToDelete) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/update-status?id=${aspirationToDelete.id}`, {
        method: 'DELETE',
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Gagal menghapus aspirasi.');
      }

      setAspirations((prev) => prev.filter((item) => item.id !== aspirationToDelete.id));
      setAspirationToDelete(null);
    } catch (err) {
      alert(err.message || 'Gagal menghapus aspirasi.');
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(dateStr));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* ========================================================
          1. TOP ADMIN BAR
         ======================================================== */}
      <div className="bg-white rounded-3xl p-6 border border-sage-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-sage-500 text-white flex items-center justify-center shadow-md shadow-sage-500/20">
            <ShieldAlert size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-sage-900 tracking-tight">
                Dashboard Manajemen BERGEMA
              </h1>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-sage-100 text-sage-800 px-2 py-0.5 rounded-full border border-sage-300">
                Pengurus Resmi
              </span>
            </div>
            <p className="text-xs text-sage-600 mt-0.5">
              Login sebagai: <strong className="text-sage-800">{adminUser?.email || 'Admin'}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <button
            onClick={loadAspirations}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl border border-sage-300 hover:bg-sage-100 text-sage-800 text-xs font-semibold transition-all flex items-center gap-1.5"
            title="Refresh Data"
          >
            <RefreshCw size={14} className={cn(isRefreshing && 'animate-spin')} />
            <span>Segarkan</span>
          </button>

          <Link
            href="/wall"
            target="_blank"
            className="px-3.5 py-2 rounded-xl border border-sage-300 hover:bg-sage-100 text-sage-800 text-xs font-semibold transition-all flex items-center gap-1.5"
          >
            <Globe size={14} />
            <span>Lihat Mading</span>
          </Link>

          <button
            onClick={handleLogout}
            className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition-all flex items-center gap-1.5"
          >
            <LogOut size={14} />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      {/* ========================================================
          2. KARTU STATISTIK RINGKAS
         ======================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* Total */}
        <div className="bg-white p-4 rounded-2xl border border-sage-200 shadow-soft">
          <p className="text-[11px] font-bold text-sage-600 uppercase tracking-wider">
            Total Masuk
          </p>
          <p className="text-2xl font-black text-sage-900 mt-1 font-mono">{stats.total}</p>
        </div>

        {/* Pending */}
        <div className="bg-white p-4 rounded-2xl border border-amber-200/80 shadow-soft">
          <p className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">
            Verifikasi
          </p>
          <p className="text-2xl font-black text-amber-700 mt-1 font-mono">{stats.pending}</p>
        </div>

        {/* In Review */}
        <div className="bg-white p-4 rounded-2xl border border-sky-200/80 shadow-soft">
          <p className="text-[11px] font-bold text-sky-700 uppercase tracking-wider">
            Diproses
          </p>
          <p className="text-2xl font-black text-sky-700 mt-1 font-mono">{stats.inReview}</p>
        </div>

        {/* Resolved */}
        <div className="bg-white p-4 rounded-2xl border border-sage-300 shadow-soft">
          <p className="text-[11px] font-bold text-sage-800 uppercase tracking-wider">
            Selesai
          </p>
          <p className="text-2xl font-black text-sage-800 mt-1 font-mono">{stats.resolved}</p>
        </div>

        {/* Rejected */}
        <div className="bg-white p-4 rounded-2xl border border-rose-200/80 shadow-soft">
          <p className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">
            Ditolak
          </p>
          <p className="text-2xl font-black text-rose-700 mt-1 font-mono">{stats.rejected}</p>
        </div>

        {/* Public Wall */}
        <div className="bg-white p-4 rounded-2xl border border-sage-200 shadow-soft">
          <p className="text-[11px] font-bold text-sage-600 uppercase tracking-wider">
            Mading Publik
          </p>
          <p className="text-2xl font-black text-sage-900 mt-1 font-mono">{stats.publicCount}</p>
        </div>
      </div>

      {/* ========================================================
          3. TOOLBAR FILTER & PENCARIAN
         ======================================================== */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-sage-200 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sage-400" />
          <input
            type="text"
            placeholder="Cari berdasarkan tiket BM-XXXXX atau kata kunci..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-sage-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sage-500 placeholder:text-sage-400 bg-white"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-semibold text-sage-700 hidden sm:inline">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-sage-300 bg-white text-xs font-semibold text-sage-800 focus:outline-none focus:ring-2 focus:ring-sage-500"
            >
              <option value="ALL">Semua Status</option>
              <option value="PENDING">Menunggu Verifikasi</option>
              <option value="IN_REVIEW">Diterima &amp; Diproses</option>
              <option value="RESOLVED">Selesai / Terjawab</option>
              <option value="REJECTED">Ditolak</option>
            </select>
          </div>

          {/* Visibility Filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-semibold text-sage-700 hidden sm:inline">Visibilitas:</span>
            <select
              value={publicFilter}
              onChange={(e) => setPublicFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-sage-300 bg-white text-xs font-semibold text-sage-800 focus:outline-none focus:ring-2 focus:ring-sage-500"
            >
              <option value="ALL">Semua Visibilitas</option>
              <option value="PUBLIC">Tayang di Mading</option>
              <option value="PRIVATE">Hanya Internal</option>
            </select>
          </div>
        </div>
      </div>

      {/* ========================================================
          4. TABEL MANAJEMEN ASPIRASI
         ======================================================== */}
      <div className="bg-white rounded-3xl border border-sage-200 shadow-card overflow-hidden">
        {isLoading ? (
          <div className="py-24 text-center space-y-3">
            <Loader2 size={32} className="animate-spin text-sage-600 mx-auto" />
            <p className="text-sm font-semibold text-sage-800">Memuat data aspirasi...</p>
          </div>
        ) : filteredData.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Clock size={32} className="text-sage-400 mx-auto" />
            <p className="text-base font-bold text-sage-900">Tidak ada aspirasi yang cocok.</p>
            <p className="text-xs text-sage-600">
              Coba sesuaikan kata kunci pencarian atau ubah filter status di atas.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-sage-100/70 border-b border-sage-200 text-sage-800 uppercase font-bold text-[11px] tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Tiket</th>
                  <th className="py-3.5 px-4">Waktu</th>
                  <th className="py-3.5 px-4 min-w-[240px]">Judul &amp; Isi Aspirasi</th>
                  <th className="py-3.5 px-3">Bukti</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-center">Mading</th>
                  <th className="py-3.5 px-3 text-center">Dukungan</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sage-100">
                {filteredData.map((item) => (
                  <tr key={item.id} className="hover:bg-sage-50/60 transition-colors">
                    {/* Tiket */}
                    <td className="py-3.5 px-4 font-mono font-bold text-sage-900">
                      <Link
                        href={`/track/${item.ticket_code}`}
                        target="_blank"
                        className="hover:underline flex items-center gap-1 text-sage-700 hover:text-sage-900"
                        title="Buka halaman tracking"
                      >
                        <span>{item.ticket_code}</span>
                        <ExternalLink size={11} className="opacity-70" />
                      </Link>
                    </td>

                    {/* Waktu */}
                    <td className="py-3.5 px-4 text-sage-600 whitespace-nowrap">
                      {formatDate(item.created_at)}
                    </td>

                    {/* Judul & Isi */}
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-sage-900 text-sm line-clamp-1">
                        {item.title}
                      </p>
                      <p className="text-sage-600 line-clamp-2 mt-0.5 leading-relaxed">
                        {item.description}
                      </p>
                    </td>

                    {/* Lampiran Bukti */}
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {item.image_url ? (
                        <button
                          type="button"
                          onClick={() => setPreviewImage(item.image_url)}
                          className="w-10 h-10 rounded-lg overflow-hidden border border-sage-300 relative group"
                          title="Klik untuk perbesar"
                        >
                          <img
                            src={item.image_url}
                            alt="Bukti foto"
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                          />
                        </button>
                      ) : (
                        <span className="text-sage-400 italic text-[11px]">-</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={item.status} size="sm" />
                    </td>

                    {/* Toggle Mading */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <button
                        onClick={() => handleQuickTogglePublic(item)}
                        className={cn(
                          'px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all border',
                          item.is_public
                            ? 'bg-sage-100 text-sage-800 border-sage-300 hover:bg-sage-200'
                            : 'bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-200'
                        )}
                        title="Klik untuk ubah visibilitas mading"
                      >
                        {item.is_public ? 'Publik' : 'Privat'}
                      </button>
                    </td>

                    {/* Upvotes */}
                    <td className="py-3.5 px-3 text-center whitespace-nowrap font-mono font-semibold text-sage-700">
                      <span className="inline-flex items-center gap-1">
                        <ThumbsUp size={12} className="text-sage-500" />
                        {item.upvotes || 0}
                      </span>
                    </td>

                    {/* Aksi */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEditModal(item)}
                          className="px-3 py-1.5 rounded-xl bg-sage-500 hover:bg-sage-600 text-white font-semibold transition-colors flex items-center gap-1 shadow-sm"
                        >
                          <span>Tanggapi</span>
                          <ChevronRight size={13} />
                        </button>

                        <button
                          onClick={() => setAspirationToDelete(item)}
                          className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors"
                          title="Hapus aspirasi (Spam)"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================
          MODAL UPDATE STATUS & CATATAN PENGURUS
         ======================================================== */}
      {selectedAspiration && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-sage-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 border border-sage-300 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-sage-100 pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-sage-700 bg-sage-100 px-2 py-0.5 rounded-md border border-sage-200">
                  {selectedAspiration.ticket_code}
                </span>
                <h3 className="text-lg font-black text-sage-900 mt-2">
                  Update Status &amp; Tanggapan Resmi
                </h3>
                <p className="text-xs text-sage-600 mt-0.5 line-clamp-1">
                  {selectedAspiration.title}
                </p>
              </div>

              <button
                onClick={() => setSelectedAspiration(null)}
                className="p-1.5 rounded-xl text-sage-500 hover:bg-sage-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveStatusUpdate} className="space-y-5">
              {/* Pilihan 4 Status */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-sage-900 uppercase tracking-wider">
                  Pilih Status Baru
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {STATUS_LIST.map((statusKey) => {
                    const cfg = getStatusConfig(statusKey);
                    const isSelected = newStatus === statusKey;

                    return (
                      <button
                        type="button"
                        key={statusKey}
                        onClick={() => setNewStatus(statusKey)}
                        className={cn(
                          'p-3 rounded-2xl border text-left transition-all flex flex-col gap-1',
                          isSelected
                            ? 'ring-2 ring-sage-500 border-sage-500 bg-sage-50/80 shadow-sm'
                            : 'border-sage-200 hover:border-sage-300 bg-white'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-sage-900">{cfg.label}</span>
                          <span
                            className={cn('w-2 h-2 rounded-full', cfg.dotClass)}
                          />
                        </div>
                        <span className="text-[10px] text-sage-500 leading-tight">
                          {statusKey}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tanggapan Resmi / Catatan Admin */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label htmlFor="adminNote" className="text-xs font-bold text-sage-900 uppercase tracking-wider">
                    Catatan / Tanggapan Resmi Pengurus
                    {newStatus === 'REJECTED' && <span className="text-rose-600 ml-1">*</span>}
                  </label>
                  {newStatus === 'REJECTED' && (
                    <span className="text-[11px] text-rose-600 font-semibold">
                      Wajib diisi untuk status Ditolak
                    </span>
                  )}
                </div>
                <textarea
                  id="adminNote"
                  rows={4}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder={
                    newStatus === 'REJECTED'
                      ? 'Tuliskan alasan penolakan secara jelas dan sopan (misal: "Aspirasi melanggar etika civitas akademika..." atau "Informasi tidak dapat diverifikasi...").'
                      : 'Tuliskan catatan tindak lanjut, progres pertemuan dengan pihak dekanat, atau tautan informasi solusi...'
                  }
                  className="w-full p-3 rounded-xl border border-sage-300 text-xs sm:text-sm text-sage-900 focus:outline-none focus:ring-2 focus:ring-sage-500 placeholder:text-sage-400"
                />
                <p className="text-[11px] text-sage-500">
                  Catatan ini akan langsung tampil pada riwayat timeline pelacakan mahasiswa.
                </p>
              </div>

              {/* Visibilitas Mading Publik */}
              <div className="p-4 bg-sage-50 rounded-2xl border border-sage-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-sage-900">Tayangkan di Mading Publik</p>
                  <p className="text-[11px] text-sage-600">
                    Aspirasi dapat dilihat dan didukung oleh mahasiswa lain.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublicState}
                    onChange={(e) => setIsPublicState(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-sage-600"></div>
                </label>
              </div>

              {/* Error Banner */}
              {updateError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
                  <AlertTriangle size={15} className="text-rose-600 flex-shrink-0" />
                  <span>{updateError}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedAspiration(null)}
                  className="px-4 py-2.5 rounded-xl border border-sage-300 text-sage-700 hover:bg-sage-100 text-xs font-semibold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-5 py-2.5 rounded-xl bg-sage-500 hover:bg-sage-600 disabled:bg-sage-300 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2"
                >
                  {isUpdating ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Menyimpan Perubahan...</span>
                    </>
                  ) : (
                    <span>Simpan &amp; Perbarui Timeline</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL KONFIRMASI HAPUS ASPIRASI (SPAM)
         ======================================================== */}
      {aspirationToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-sage-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 border border-rose-200 shadow-2xl space-y-5 text-center">
            <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 mx-auto flex items-center justify-center border border-rose-200">
              <Trash2 size={26} />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-black text-sage-900">
                Hapus Aspirasi Ini?
              </h3>
              <p className="text-xs text-sage-600 leading-relaxed">
                Aspirasi dengan kode <strong className="font-mono text-sage-900">{aspirationToDelete.ticket_code}</strong> ({aspirationToDelete.title}) beserta seluruh riwayat log-nya akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setAspirationToDelete(null)}
                className="px-4 py-2.5 rounded-xl border border-sage-300 text-sage-700 hover:bg-sage-100 text-xs font-semibold transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <span>Ya, Hapus Permanen</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Image Lightbox */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl bg-white p-2">
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-sage-900/80 text-white hover:bg-sage-900 transition-colors"
            >
              <X size={20} />
            </button>
            <img
              src={previewImage}
              alt="Bukti foto resolusi penuh"
              className="max-h-[85vh] w-auto mx-auto object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
