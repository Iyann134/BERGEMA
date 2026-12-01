'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Megaphone,
  ShieldCheck,
  Search,
  Upload,
  CheckCircle,
  Copy,
  ExternalLink,
  Clock,
  CheckCircle2,
  Hourglass,
  XCircle,
  ArrowRight,
  AlertTriangle,
  Info,
  Loader2,
  FileImage,
  Sparkles,
} from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import UpvoteButton from '@/components/UpvoteButton';
import { createClient } from '@/lib/supabase/client';

export default function HomePage() {
  const router = useRouter();

  // State Form Kirim Aspirasi
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // State Modal Sukses
  const [createdTicket, setCreatedTicket] = useState(null);
  const [isCopied, setIsCopied] = useState(false);

  // State Form Lacak Cepat
  const [trackCode, setTrackCode] = useState('');
  const [trackError, setTrackError] = useState('');

  // State Statistik Ringkas & Cuplikan Mading
  const [stats, setStats] = useState({
    total: 0,
    inReview: 0,
    resolved: 0,
  });
  const [featuredAspirations, setFeaturedAspirations] = useState([]);
  const [isLoadingFeed, setIsLoadingFeed] = useState(true);

  // Load feed mading publik & statistik
  useEffect(() => {
    async function loadPublicData() {
      try {
        const res = await fetch('/api/aspirations?public=true&limit=3', {
          cache: 'no-store',
        });
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setFeaturedAspirations(json.data);
          
          // Hitung statistik dari data
          const inRev = json.data.filter((item) => item.status === 'IN_REVIEW').length;
          const resCount = json.data.filter((item) => item.status === 'RESOLVED').length;
          setStats({
            total: json.pagination?.total || json.data.length,
            inReview: inRev,
            resolved: resCount,
          });
        }
      } catch (err) {
        console.error('Failed to load feed:', err);
      } finally {
        setIsLoadingFeed(false);
      }
    }

    loadPublicData();

    // Realtime subscription untuk sorotan mading publik di beranda
    const supabase = createClient();
    const channel = supabase
      .channel('home-featured-aspirations')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'aspirations' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newItem = payload.new;
            if (!newItem?.is_public) return;
            setFeaturedAspirations((prev) => {
              if (prev.some((item) => item.id === newItem.id)) return prev;
              return [newItem, ...prev].slice(0, 3);
            });
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new;
            setFeaturedAspirations((prev) => {
              if (!updated.is_public) {
                return prev.filter((item) => item.id !== updated.id);
              }
              return prev.map((item) => (item.id === updated.id ? updated : item));
            });
          } else if (payload.eventType === 'DELETE') {
            const deletedId = payload.old?.id;
            if (deletedId) {
              setFeaturedAspirations((prev) =>
                prev.filter((item) => item.id !== deletedId)
              );
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleUpvoteSuccess = (aspirationId, newUpvotes) => {
    setFeaturedAspirations((prev) =>
      prev.map((item) =>
        item.id === aspirationId ? { ...item, upvotes: newUpvotes } : item
      )
    );
  };

  // Handle Gambar Terpilih
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setFormError('Ukuran foto melebihi batas 5MB.');
        return;
      }
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
      setFormError('');
    }
  };

  const removeImage = () => {
    setImageFile(null);
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
      setImagePreview(null);
    }
  };

  // Submit Aspirasi Baru
  const handleSubmitAspiration = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) {
      setFormError('Silakan masukkan judul singkat aspirasi Anda.');
      return;
    }

    if (description.trim().length < 15) {
      setFormError('Isi aspirasi minimal 15 karakter agar tim dapat memahami konteks.');
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const res = await fetch('/api/aspirations', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal mengirim aspirasi.');
      }

      // Berhasil
      setCreatedTicket(data.ticket_code);
      setTitle('');
      setDescription('');
      removeImage();
    } catch (err) {
      setFormError(err.message || 'Terjadi kesalahan jaringan.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Salin Kode Tiket
  const handleCopyTicket = () => {
    if (createdTicket) {
      navigator.clipboard.writeText(createdTicket);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    }
  };

  // Navigasi ke Halaman Tracking
  const handleTrackSubmit = (e) => {
    e.preventDefault();
    setTrackError('');
    const code = trackCode.trim().toUpperCase();

    if (!code) {
      setTrackError('Masukkan kode tiket Anda.');
      return;
    }

    if (!code.startsWith('BM-') || code.length !== 8) {
      setTrackError('Format tiket tidak valid. Contoh: BM-9X4K2');
      return;
    }

    router.push(`/track/${code}`);
  };

  return (
    <div className="space-y-16 sm:space-y-24 pb-12">
      {/* ========================================================
          1. HERO SECTION
         ======================================================== */}
      <section className="relative overflow-hidden pt-12 sm:pt-20 pb-12 px-4 sm:px-6 lg:px-8">
        {/* Soft Background Accents */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-b from-sage-200/50 via-sage-100/20 to-transparent pointer-events-none rounded-b-[48px] -z-10" />

        <div className="max-w-4xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sage-100 border border-sage-300 text-xs font-semibold text-sage-800 shadow-sm">
            <ShieldCheck size={16} className="text-sage-600" />
            <span>Kerahasiaan Identitas 100% Terjaga</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-sage-900 tracking-tight leading-[1.15]">
            Suara Mahasiswa, <br className="hidden sm:inline" />
            <span className="text-sage-600 underline decoration-sage-300 decoration-wavy decoration-2">
              Terjaga
            </span>{' '}
            dan{' '}
            <span className="text-sage-600 underline decoration-sage-300 decoration-wavy decoration-2">
              Terlacak
            </span>.
          </h1>

          <p className="text-base sm:text-lg text-sage-700 max-w-2xl mx-auto leading-relaxed">
            Sampaikan keresahan, kritik fasilitas, dan aspirasi kampus secara anonim tanpa login atau rasa takut. Pantau tindak lanjutnya secara nyata melalui kode unik <strong className="text-sage-900 font-mono">BM-XXXXX</strong>.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-4">
            <a
              href="#kirim"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-sage-500 hover:bg-sage-600 text-white font-semibold text-sm transition-all shadow-md shadow-sage-500/25 active:scale-95"
            >
              <Megaphone size={18} />
              <span>Sampaikan Aspirasi Sekarang</span>
            </a>
            <a
              href="#lacak"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-sage-100 text-sage-800 font-semibold text-sm border border-sage-300 transition-all shadow-sm active:scale-95"
            >
              <Search size={18} className="text-sage-600" />
              <span>Lacak Status Tiket</span>
            </a>
          </div>

          {/* Key Trust Signals */}
          <div className="pt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left max-w-3xl mx-auto">
            <div className="p-4 rounded-xl bg-white/80 border border-sage-200/80 shadow-soft backdrop-blur-sm">
              <p className="text-xs font-bold text-sage-900 flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-sage-600" />
                Tanpa Akun / Login
              </p>
              <p className="text-[12px] text-sage-600 mt-1">
                Tidak ada nama, NIM, email, atau jejak akun yang ditanyakan.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white/80 border border-sage-200/80 shadow-soft backdrop-blur-sm">
              <p className="text-xs font-bold text-sage-900 flex items-center gap-1.5">
                <FileImage size={15} className="text-sage-600" />
                EXIF &amp; GPS Stripped
              </p>
              <p className="text-[12px] text-sage-600 mt-1">
                Metadata foto lampiran langsung dibersihkan oleh server demi privasi.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white/80 border border-sage-200/80 shadow-soft backdrop-blur-sm">
              <p className="text-xs font-bold text-sage-900 flex items-center gap-1.5">
                <Clock size={15} className="text-sage-600" />
                Timeline Terbuka
              </p>
              <p className="text-[12px] text-sage-600 mt-1">
                Ketahui kapan aspirasimu diverifikasi, diproses, atau selesai.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          2. SECTION LACAK TIKET CEPAT
         ======================================================== */}
      <section id="lacak" className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="bg-gradient-to-r from-sage-100 via-white to-sage-100 rounded-3xl p-6 sm:p-8 border border-sage-300 shadow-sm">
          <div className="text-center space-y-2 mb-6">
            <h3 className="text-xl font-bold text-sage-900 flex items-center justify-center gap-2">
              <Search size={20} className="text-sage-600" />
              Sudah Memiliki Kode Tiket?
            </h3>
            <p className="text-xs sm:text-sm text-sage-600">
              Masukkan kode tiket BERGEMA Anda (contoh: <span className="font-mono font-semibold text-sage-800">BM-9X4K2</span>) untuk memantau status penanganan terkini.
            </p>
          </div>

          <form onSubmit={handleTrackSubmit} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={trackCode}
                  onChange={(e) => {
                    setTrackCode(e.target.value.toUpperCase());
                    setTrackError('');
                  }}
                  placeholder="Ketik kode tiket, misal: BM-9X4K2"
                  className="w-full px-4 py-3.5 rounded-xl border border-sage-300 bg-white text-sage-900 font-mono font-semibold text-base focus:outline-none focus:ring-2 focus:ring-sage-500 uppercase tracking-widest placeholder:font-sans placeholder:tracking-normal placeholder:text-sm placeholder:text-sage-400"
                  maxLength={10}
                />
              </div>

              <button
                type="submit"
                className="px-6 py-3.5 bg-sage-500 hover:bg-sage-600 text-white font-semibold text-sm rounded-xl transition-all shadow-md shadow-sage-500/20 active:scale-95 flex items-center justify-center gap-2 flex-shrink-0"
              >
                <Search size={16} />
                <span>Lacak Aspirasi</span>
              </button>
            </div>

            {trackError && (
              <p className="text-xs font-medium text-rose-600 flex items-center gap-1 pl-1">
                <AlertTriangle size={13} />
                {trackError}
              </p>
            )}
          </form>
        </div>
      </section>

      {/* ========================================================
          3. SECTION FORMULIR KIRIM ASPIRASI (100% ANONIM)
         ======================================================== */}
      <section id="kirim" className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-sage-200 shadow-card">
          <div className="border-b border-sage-200 pb-6 mb-8">
            <div className="flex items-center gap-2.5 text-sage-600 font-semibold text-xs uppercase tracking-wider mb-2">
              <Megaphone size={16} />
              <span>Formulir Pengajuan Aspirasi</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-sage-900 tracking-tight">
              Sampaikan Aspirasimu
            </h2>
            <p className="text-xs sm:text-sm text-sage-600 mt-2 leading-relaxed">
              Cukup tulis judul dan deskripsi masalah secara jelas. Tanpa kategori rumit dan tanpa meminta identitas diri Anda.
            </p>
          </div>

          <form onSubmit={handleSubmitAspiration} className="space-y-6">
            {/* Judul Singkat */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label htmlFor="title" className="text-sm font-bold text-sage-900">
                  Judul Singkat Aspirasi <span className="text-rose-500">*</span>
                </label>
                <span className="text-xs text-sage-500 font-mono">
                  {title.length}/150
                </span>
              </div>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: AC Ruang Kuliah Gedung B Lantai 3 Tidak Berfungsi"
                maxLength={150}
                required
                className="w-full px-4 py-3 rounded-xl border border-sage-300 text-sage-900 text-sm focus:outline-none focus:ring-2 focus:ring-sage-500 placeholder:text-sage-400"
              />
            </div>

            {/* Isi Aspirasi */}
            <div className="space-y-2">
              <label htmlFor="description" className="text-sm font-bold text-sage-900">
                Isi Lengkap Aspirasi <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="description"
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan keresahan, kronologi, lokasi spesifik, dampak yang dialami mahasiswa, serta usulan solusi perbaikan yang diharapkan..."
                required
                className="w-full px-4 py-3 rounded-xl border border-sage-300 text-sage-900 text-sm focus:outline-none focus:ring-2 focus:ring-sage-500 placeholder:text-sage-400 resize-y"
              />
              <p className="text-[11px] text-sage-500">
                Minimal 15 karakter. Mohon hindari penggunaan bahasa kasar atau fitnah tak berdasar.
              </p>
            </div>

            {/* Bukti Foto Opsional */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-sage-900 flex items-center justify-between">
                <span>Bukti Foto Lampiran <span className="text-xs font-normal text-sage-500">(Opsional)</span></span>
                <span className="text-[11px] text-sage-600 font-normal">Maks 5MB</span>
              </label>

              {!imagePreview ? (
                <label className="border-2 border-dashed border-sage-300 hover:border-sage-500 bg-sage-50/50 hover:bg-sage-50 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-colors group">
                  <div className="w-12 h-12 rounded-full bg-sage-100 flex items-center justify-center text-sage-600 group-hover:scale-110 transition-transform mb-3">
                    <Upload size={20} />
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-sage-800 text-center">
                    Klik untuk unggah foto bukti pendukung
                  </p>
                  <p className="text-[11px] text-sage-500 mt-1 text-center">
                    Format: JPG, PNG, atau WebP
                  </p>
                  <div className="mt-3 flex items-center gap-1.5 text-[11px] text-sage-600 bg-white px-3 py-1 rounded-full border border-sage-200">
                    <ShieldCheck size={13} className="text-sage-600" />
                    <span>Metadata lokasi EXIF otomatis dihapus di server</span>
                  </div>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="relative rounded-2xl border border-sage-300 bg-white p-3 flex items-center gap-4">
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-sage-100 border border-sage-200 flex-shrink-0 relative">
                    <img
                      src={imagePreview}
                      alt="Pratinjau lampiran"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-sage-900 truncate">
                      {imageFile?.name}
                    </p>
                    <p className="text-[11px] text-sage-500 mt-0.5">
                      {(imageFile?.size / (1024 * 1024)).toFixed(2)} MB • Siap diproses anonim
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={removeImage}
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors flex-shrink-0"
                    title="Hapus foto"
                  >
                    <XCircle size={20} />
                  </button>
                </div>
              )}
            </div>

            {/* Error Banner */}
            {formError && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-xs text-rose-700">
                <AlertTriangle size={16} className="text-rose-600 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-6 rounded-xl bg-sage-500 hover:bg-sage-600 disabled:bg-sage-300 text-white font-bold text-sm transition-all shadow-md shadow-sage-500/25 active:scale-[0.99] flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>Membersihkan Metadata &amp; Menerbitkan Tiket...</span>
                  </>
                ) : (
                  <>
                    <Megaphone size={18} />
                    <span>Kirim Aspirasi Secara Anonim</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* ========================================================
          MODAL SUKSES PENGIRIMAN TIKET (KODE BM-XXXXX)
         ======================================================== */}
      {createdTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-sage-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 border border-sage-300 shadow-2xl space-y-6 relative">
            <div className="text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-sage-100 text-sage-600 mx-auto flex items-center justify-center border-2 border-sage-200">
                <CheckCircle size={32} />
              </div>
              <h3 className="text-2xl font-black text-sage-900 tracking-tight">
                Aspirasi Berhasil Dikirim!
              </h3>
              <p className="text-xs sm:text-sm text-sage-600 leading-relaxed">
                Suara Anda telah tersimpan dengan aman tanpa mencatat identitas apa pun. Gunakan kode tiket di bawah ini untuk memantau proses tindak lanjut:
              </p>
            </div>

            {/* Display Ticket Code BM- */}
            <div className="bg-sage-100 rounded-2xl p-5 border-2 border-sage-300 text-center space-y-2">
              <p className="text-[11px] font-bold text-sage-600 uppercase tracking-widest">
                Kode Tiket Resmi BERGEMA
              </p>
              <div className="text-3xl sm:text-4xl font-black font-mono tracking-wider text-sage-900 selection:bg-sage-300">
                {createdTicket}
              </div>
              <p className="text-[11px] text-sage-600">
                Prefix <span className="font-semibold text-sage-800">BM-</span> menjamin keaslian tiket sistem BERGEMA.
              </p>
            </div>

            {/* Action Buttons in Modal */}
            <div className="space-y-3">
              <button
                onClick={handleCopyTicket}
                className="w-full py-3 px-4 rounded-xl bg-sage-500 hover:bg-sage-600 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-sm"
              >
                {isCopied ? (
                  <>
                    <CheckCircle2 size={18} />
                    <span>Kode Berhasil Disalin!</span>
                  </>
                ) : (
                  <>
                    <Copy size={18} />
                    <span>Salin Kode Tiket</span>
                  </>
                )}
              </button>

              <Link
                href={`/track/${createdTicket}`}
                className="w-full py-3 px-4 rounded-xl border border-sage-300 hover:bg-sage-100 text-sage-900 font-semibold text-sm transition-all flex items-center justify-center gap-2"
              >
                <span>Lihat Status di Halaman Tracking</span>
                <ArrowRight size={16} />
              </Link>
            </div>

            {/* Important Warning */}
            <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 flex items-start gap-2.5 text-xs text-amber-800">
              <AlertTriangle size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Penting:</strong> Simpan atau catat kode tiket ini. Karena BERGEMA 100% anonim, sistem tidak dapat mengirim email pengingat jika kode ini hilang.
              </p>
            </div>

            <button
              onClick={() => setCreatedTicket(null)}
              className="w-full text-center text-xs text-sage-500 hover:text-sage-800 transition-colors pt-1"
            >
              Tutup &amp; Kembali ke Halaman Utama
            </button>
          </div>
        </div>
      )}

      {/* ========================================================
          4. SECTION 4 TAHAP PIPELINE STATUS
         ======================================================== */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-12">
          <span className="text-xs font-bold text-sage-600 uppercase tracking-wider">
            Alur Transparansi
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-sage-900 tracking-tight">
            4 Tahap Pipeline Aspirasi BERGEMA
          </h2>
          <p className="text-xs sm:text-sm text-sage-600 max-w-xl mx-auto">
            Setiap aspirasi melewati tahapan terstruktur yang dapat dipantau oleh pengirim secara real-time.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Tahap 1: PENDING */}
          <div className="bg-white rounded-2xl p-6 border border-sage-200 shadow-soft hover:border-amber-300 transition-all space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
              <Clock size={20} />
            </div>
            <div>
              <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                Tahap 1
              </span>
              <h3 className="font-bold text-sage-900 text-base mt-2">Menunggu Verifikasi</h3>
            </div>
            <p className="text-xs text-sage-600 leading-relaxed">
              Status otomatis saat aspirasi baru masuk ke sistem. Pengurus akan memeriksa apakah materi relevan dan bebas unsur terlarang.
            </p>
          </div>

          {/* Tahap 2: IN_REVIEW */}
          <div className="bg-white rounded-2xl p-6 border border-sage-200 shadow-soft hover:border-sky-300 transition-all space-y-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600">
              <Hourglass size={20} />
            </div>
            <div>
              <span className="text-[11px] font-bold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-200">
                Tahap 2
              </span>
              <h3 className="font-bold text-sage-900 text-base mt-2">Diterima &amp; Diproses</h3>
            </div>
            <p className="text-xs text-sage-600 leading-relaxed">
              Aspirasi valid dan lolos moderasi. Tim pengurus sedang meneruskan keresahan ke fakultas, dekanat, atau unit terkait.
            </p>
          </div>

          {/* Tahap 3: RESOLVED */}
          <div className="bg-white rounded-2xl p-6 border border-sage-200 shadow-soft hover:border-sage-400 transition-all space-y-3">
            <div className="w-10 h-10 rounded-xl bg-sage-100 border border-sage-300 flex items-center justify-center text-sage-700">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <span className="text-[11px] font-bold text-sage-800 bg-sage-100 px-2.5 py-0.5 rounded-full border border-sage-300">
                Tahap 3
              </span>
              <h3 className="font-bold text-sage-900 text-base mt-2">Selesai / Terjawab</h3>
            </div>
            <p className="text-xs text-sage-600 leading-relaxed">
              Sudah ada solusi konkret, perbaikan fasilitas, atau surat tanggapan resmi dari pihak kampus yang dicantumkan pada timeline tiket.
            </p>
          </div>

          {/* Tahap 4: REJECTED */}
          <div className="bg-white rounded-2xl p-6 border border-sage-200 shadow-soft hover:border-rose-300 transition-all space-y-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
              <XCircle size={20} />
            </div>
            <div>
              <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                Khusus
              </span>
              <h3 className="font-bold text-sage-900 text-base mt-2">Ditolak</h3>
            </div>
            <p className="text-xs text-sage-600 leading-relaxed">
              Aspirasi tidak dapat diproses karena tidak relevan atau melanggar aturan. Pengurus <strong>wajib</strong> menyertakan alasan penolakan.
            </p>
          </div>
        </div>
      </section>

      {/* ========================================================
          5. SECTION CUPLIKAN MADING PUBLIK
         ======================================================== */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold text-sage-600 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles size={14} />
              Sorotan Terkini
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-sage-900 tracking-tight mt-1">
              Mading Aspirasi Publik
            </h2>
            <p className="text-xs sm:text-sm text-sage-600 mt-1">
              Aspirasi mahasiswa yang telah disetujui untuk dipublikasikan. Berikan dukungan Anda!
            </p>
          </div>

          <Link
            href="/wall"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sage-700 hover:text-sage-900 transition-colors"
          >
            <span>Buka Mading Lengkap</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        {isLoadingFeed ? (
          <div className="py-12 flex justify-center items-center text-sage-600 gap-2">
            <Loader2 size={20} className="animate-spin" />
            <span className="text-sm">Memuat aspirasi publik...</span>
          </div>
        ) : featuredAspirations.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-sage-200 text-center space-y-3">
            <Megaphone size={28} className="text-sage-400 mx-auto" />
            <p className="text-sm font-semibold text-sage-800">
              Belum ada aspirasi yang ditayangkan di Mading Publik.
            </p>
            <p className="text-xs text-sage-600 max-w-md mx-auto">
              Jadilah yang pertama mengirimkan aspirasi kampusmu hari ini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredAspirations.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-5 border border-sage-200 shadow-soft hover:shadow-card hover:border-sage-300 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-sage-700 bg-sage-100 px-2 py-0.5 rounded-lg border border-sage-200">
                      {item.ticket_code}
                    </span>
                    <StatusBadge status={item.status} size="sm" />
                  </div>

                  <h3 className="font-bold text-sage-900 text-sm line-clamp-2 leading-snug">
                    {item.title}
                  </h3>

                  <p className="text-xs text-sage-600 line-clamp-3 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-sage-100 flex items-center justify-between gap-2">
                  <UpvoteButton
                    aspirationId={item.id}
                    initialUpvotes={item.upvotes || 0}
                    onUpvoteSuccess={handleUpvoteSuccess}
                  />

                  <Link
                    href={`/track/${item.ticket_code}`}
                    className="text-xs font-semibold text-sage-700 hover:text-sage-900 hover:underline flex items-center gap-1"
                  >
                    <span>Lacak</span>
                    <ExternalLink size={12} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
