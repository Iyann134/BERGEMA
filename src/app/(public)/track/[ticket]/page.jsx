'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Search,
  ArrowLeft,
  Copy,
  CheckCircle2,
  Calendar,
  ShieldCheck,
  FileText,
  AlertCircle,
  ExternalLink,
  Loader2,
  Maximize2,
  X,
  Share2,
} from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import Timeline from '@/components/Timeline';
import UpvoteButton from '@/components/UpvoteButton';

export default function TrackTicketPage() {
  const params = useParams();
  const router = useRouter();
  const ticketCode = (params?.ticket || '').toString().trim().toUpperCase();

  const [aspiration, setAspiration] = useState(null);
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  // Form pencarian tiket baru
  const [searchCode, setSearchCode] = useState('');

  useEffect(() => {
    async function fetchTicketData() {
      if (!ticketCode) return;

      setIsLoading(true);
      setErrorMessage('');

      try {
        const res = await fetch(`/api/aspirations?ticket=${encodeURIComponent(ticketCode)}`);
        const json = await res.json();

        if (!res.ok || !json.success) {
          throw new Error(json.error || `Tiket dengan kode "${ticketCode}" tidak ditemukan.`);
        }

        setAspiration(json.data);
        setLogs(json.data.logs || []);
      } catch (err) {
        setErrorMessage(err.message || 'Gagal memuat informasi tiket.');
      } finally {
        setIsLoading(false);
      }
    }

    fetchTicketData();
  }, [ticketCode]);

  const handleCopyCode = () => {
    if (ticketCode) {
      navigator.clipboard.writeText(ticketCode);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const clean = searchCode.trim().toUpperCase();
    if (clean) {
      router.push(`/track/${clean}`);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(dateStr));
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Top Navigation & Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-sage-700 hover:text-sage-900 transition-colors bg-white px-3 py-1.5 rounded-xl border border-sage-200 shadow-sm"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke Beranda</span>
        </Link>

        {/* Small Search Form for Switching Ticket */}
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Lacak kode lain..."
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value.toUpperCase())}
            maxLength={10}
            className="px-3 py-1.5 text-xs font-mono rounded-xl border border-sage-300 focus:outline-none focus:ring-2 focus:ring-sage-500 uppercase bg-white w-40 sm:w-48 placeholder:font-sans"
          />
          <button
            type="submit"
            className="px-3 py-1.5 bg-sage-500 hover:bg-sage-600 text-white rounded-xl text-xs font-medium transition-colors"
          >
            <Search size={14} />
          </button>
        </form>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="py-24 text-center space-y-4 bg-white rounded-3xl border border-sage-200 shadow-sm">
          <Loader2 size={32} className="animate-spin text-sage-600 mx-auto" />
          <p className="text-sm font-semibold text-sage-800">
            Mengambil data tiket {ticketCode}...
          </p>
          <p className="text-xs text-sage-500">
            Memeriksa riwayat penanganan di server BERGEMA
          </p>
        </div>
      )}

      {/* Error / Not Found State */}
      {!isLoading && errorMessage && (
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-rose-200 text-center space-y-5 shadow-sm">
          <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 mx-auto flex items-center justify-center border border-rose-200">
            <AlertCircle size={28} />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-black text-sage-900">
              Tiket Tidak Ditemukan
            </h2>
            <p className="text-xs sm:text-sm text-sage-600 max-w-md mx-auto">
              {errorMessage}
            </p>
            <p className="text-xs text-sage-500">
              Pastikan kode tiket dimulai dengan <strong className="font-mono text-sage-800">BM-</strong> diikuti 5 karakter alfanumerik yang tepat.
            </p>
          </div>
          <div className="pt-2 flex justify-center gap-3">
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl bg-sage-500 hover:bg-sage-600 text-white text-xs font-bold transition-all shadow-sm"
            >
              Kirim Aspirasi Baru
            </Link>
          </div>
        </div>
      )}

      {/* Main Ticket Content */}
      {!isLoading && aspiration && (
        <div className="space-y-8">
          {/* Header Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-sage-200 shadow-card space-y-6">
            {/* Top row: Ticket code badge + status badge */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-sage-100">
              <div className="flex items-center gap-3">
                <div className="bg-sage-100 px-3.5 py-1.5 rounded-xl border border-sage-300 flex items-center gap-2">
                  <span className="text-[11px] font-bold text-sage-600 uppercase">Tiket:</span>
                  <span className="font-mono font-black text-base sm:text-lg text-sage-900 tracking-wider">
                    {aspiration.ticket_code}
                  </span>
                </div>

                <button
                  onClick={handleCopyCode}
                  className="p-2 rounded-xl text-sage-600 hover:text-sage-900 hover:bg-sage-100 border border-sage-200 transition-colors"
                  title="Salin Kode Tiket"
                >
                  {isCopied ? (
                    <CheckCircle2 size={16} className="text-sage-700" />
                  ) : (
                    <Copy size={16} />
                  )}
                </button>
              </div>

              <div className="flex items-center gap-3">
                <StatusBadge status={aspiration.status} size="lg" />
                {aspiration.is_public && (
                  <span className="text-[11px] font-semibold text-sage-700 bg-sage-50 px-2.5 py-1 rounded-full border border-sage-200">
                    Tayang di Mading
                  </span>
                )}
              </div>
            </div>

            {/* Title & Metadata */}
            <div className="space-y-3">
              <h1 className="text-xl sm:text-2xl font-extrabold text-sage-900 leading-snug">
                {aspiration.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-xs text-sage-600">
                <span className="flex items-center gap-1.5">
                  <Calendar size={14} className="text-sage-500" />
                  Dikirim pada {formatDate(aspiration.created_at)}
                </span>
                <span className="flex items-center gap-1.5 text-sage-700 font-semibold bg-sage-100/60 px-2 py-0.5 rounded-md">
                  <ShieldCheck size={14} className="text-sage-600" />
                  Pengirim Anonim
                </span>
                {aspiration.is_public && (
                  <UpvoteButton
                    aspirationId={aspiration.id}
                    initialUpvotes={aspiration.upvotes || 0}
                  />
                )}
              </div>
            </div>

            {/* Description Body */}
            <div className="space-y-2 pt-2">
              <h3 className="text-xs font-bold text-sage-800 uppercase tracking-wider">
                Deskripsi Aspirasi
              </h3>
              <div className="bg-sage-50/60 rounded-2xl p-5 border border-sage-200 text-sm text-sage-900 leading-relaxed whitespace-pre-wrap font-normal">
                {aspiration.description}
              </div>
            </div>

            {/* Photo Attachment if present */}
            {aspiration.image_url && (
              <div className="space-y-2 pt-2">
                <h3 className="text-xs font-bold text-sage-800 uppercase tracking-wider flex items-center gap-1.5">
                  <span>Lampiran Bukti Foto</span>
                  <span className="text-[10px] font-normal text-sage-500">(Metadata EXIF &amp; GPS Bersih)</span>
                </h3>
                <div className="relative group max-w-sm rounded-2xl overflow-hidden border border-sage-300 bg-sage-100">
                  <img
                    src={aspiration.image_url}
                    alt="Lampiran bukti aspirasi"
                    className="w-full h-56 object-cover cursor-pointer group-hover:scale-105 transition-transform duration-300"
                    onClick={() => setPreviewImage(aspiration.image_url)}
                  />
                  <button
                    type="button"
                    onClick={() => setPreviewImage(aspiration.image_url)}
                    className="absolute bottom-3 right-3 p-2 bg-sage-900/80 hover:bg-sage-900 text-white rounded-xl text-xs backdrop-blur-sm transition-colors flex items-center gap-1.5 shadow-md"
                  >
                    <Maximize2 size={14} />
                    <span>Perbesar</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Timeline & Logs Component */}
          <Timeline currentStatus={aspiration.status} logs={logs} />

          {/* Privacy & Transparency Assurance Box */}
          <div className="p-5 bg-white rounded-2xl border border-sage-200 shadow-sm flex items-start gap-3.5 text-xs text-sage-700">
            <ShieldCheck size={20} className="text-sage-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-sage-900">
                Jaminan Transparansi &amp; Anonimitas BERGEMA
              </p>
              <p className="leading-relaxed">
                Riwayat status di atas diperbarui secara langsung oleh Dewan Pengurus BERGEMA ketika tindakan diambil. Sistem tidak menyimpan IP ataupun akun pengirim, sehingga komunikasi berlangsung aman tanpa intervensi identitas.
              </p>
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
