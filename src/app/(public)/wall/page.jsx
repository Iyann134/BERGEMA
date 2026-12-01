'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Newspaper,
  Search,
  Filter,
  ArrowUpDown,
  ExternalLink,
  Loader2,
  Calendar,
  ThumbsUp,
  Megaphone,
  CheckCircle2,
  MessageSquare,
  FileImage,
} from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import UpvoteButton from '@/components/UpvoteButton';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils/cn';

export default function PublicWallPage() {
  const [aspirations, setAspirations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'upvotes'

  // Fetch Public Aspirations
  useEffect(() => {
    async function fetchPublicWall() {
      setIsLoading(true);
      try {
        const queryParams = new URLSearchParams();
        queryParams.set('public', 'true');
        queryParams.set('limit', '50');
        if (statusFilter !== 'ALL') {
          queryParams.set('status', statusFilter);
        }

        const res = await fetch(`/api/aspirations?${queryParams.toString()}`, {
          cache: 'no-store',
        });
        const json = await res.json();

        if (json.success && Array.isArray(json.data)) {
          setAspirations(json.data);
        } else {
          setAspirations([]);
        }
      } catch (err) {
        console.error('Failed to fetch public wall:', err);
        setAspirations([]);
      } finally {
        setIsLoading(false);
      }
    }

    fetchPublicWall();
  }, [statusFilter]);

  // Realtime subscription untuk update jumlah dukungan (upvote), status, dan aspirasi baru
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel('public-wall-aspirations')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'aspirations' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newItem = payload.new;
            if (!newItem?.is_public) return;
            if (statusFilter !== 'ALL' && newItem.status !== statusFilter) return;
            setAspirations((prev) => {
              if (prev.some((item) => item.id === newItem.id)) return prev;
              return [newItem, ...prev];
            });
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new;
            setAspirations((prev) => {
              const exists = prev.some((item) => item.id === updated.id);
              const matchesFilter =
                updated.is_public &&
                (statusFilter === 'ALL' || updated.status === statusFilter);

              if (!matchesFilter) {
                return exists ? prev.filter((item) => item.id !== updated.id) : prev;
              }

              if (exists) {
                return prev.map((item) => (item.id === updated.id ? updated : item));
              }

              return [updated, ...prev];
            });
          } else if (payload.eventType === 'DELETE') {
            const deletedId = payload.old?.id;
            if (deletedId) {
              setAspirations((prev) => prev.filter((item) => item.id !== deletedId));
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [statusFilter]);

  const handleUpvoteSuccess = (aspirationId, newUpvotes) => {
    setAspirations((prev) =>
      prev.map((item) =>
        item.id === aspirationId ? { ...item, upvotes: newUpvotes } : item
      )
    );
  };

  // Filter & Sort Client Side
  const filteredAspirations = aspirations
    .filter((item) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const matchTitle = item.title?.toLowerCase().includes(q);
      const matchDesc = item.description?.toLowerCase().includes(q);
      const matchTicket = item.ticket_code?.toLowerCase().includes(q);
      return matchTitle || matchDesc || matchTicket;
    })
    .sort((a, b) => {
      if (sortBy === 'upvotes') {
        return (b.upvotes || 0) - (a.upvotes || 0);
      }
      // 'newest'
      return new Date(b.created_at) - new Date(a.created_at);
    });

  const filterTabs = [
    { key: 'ALL', label: 'Semua Status' },
    { key: 'PENDING', label: 'Menunggu' },
    { key: 'IN_REVIEW', label: 'Diproses' },
    { key: 'RESOLVED', label: 'Selesai' },
  ];

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(dateStr));
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10">
      {/* Page Header */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sage-100 border border-sage-300 text-xs font-semibold text-sage-800">
          <Newspaper size={16} className="text-sage-600" />
          <span>Mading Terbuka Mahasiswa</span>
        </div>

        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-sage-900 tracking-tight">
          Mading Aspirasi Publik
        </h1>

        <p className="text-sm sm:text-base text-sage-600 leading-relaxed">
          Kumpulan aspirasi dan keluhan mahasiswa yang telah diverifikasi dan disetujui pengurus untuk tayang publik. Dukung aspirasi rekanmu agar segera mendapat prioritas penyelesaian!
        </p>
      </div>

      {/* Control Bar: Filters, Search & Sort */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-sage-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center">
          {/* Tabs Status Filter */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-sage-50 rounded-xl border border-sage-200">
            {filterTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={cn(
                  'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all',
                  statusFilter === tab.key
                    ? 'bg-white text-sage-900 shadow-sm border border-sage-200/80'
                    : 'text-sage-600 hover:text-sage-900 hover:bg-sage-100/60'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            {/* Search Box */}
            <div className="relative w-full sm:w-64">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-sage-400"
              />
              <input
                type="text"
                placeholder="Cari judul atau tiket..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-sage-300 focus:outline-none focus:ring-2 focus:ring-sage-500 bg-white placeholder:text-sage-400"
              />
            </div>

            {/* Sort Select */}
            <div className="relative w-full sm:w-auto">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full sm:w-auto px-3.5 py-2 text-xs font-semibold rounded-xl border border-sage-300 bg-white text-sage-800 focus:outline-none focus:ring-2 focus:ring-sage-500 cursor-pointer"
              >
                <option value="newest">Terbaru</option>
                <option value="upvotes">Dukungan Terbanyak</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid / Cards */}
      {isLoading ? (
        <div className="py-24 text-center space-y-3 bg-white rounded-3xl border border-sage-200">
          <Loader2 size={32} className="animate-spin text-sage-600 mx-auto" />
          <p className="text-sm font-semibold text-sage-800">Memuat aspirasi mading...</p>
        </div>
      ) : filteredAspirations.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-sage-200 text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-sage-100 text-sage-500 mx-auto flex items-center justify-center">
            <Newspaper size={30} />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-sage-900">
              Tidak Ada Aspirasi yang Ditemukan
            </h3>
            <p className="text-xs sm:text-sm text-sage-600 max-w-md mx-auto">
              {searchQuery
                ? `Tidak ada hasil yang cocok dengan kata kunci "${searchQuery}".`
                : 'Belum ada aspirasi publik pada kategori filter ini.'}
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sage-500 hover:bg-sage-600 text-white text-xs font-bold transition-all shadow-sm"
          >
            <Megaphone size={15} />
            <span>Kirim Aspirasi Sekarang</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAspirations.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-3xl p-6 border border-sage-200 shadow-soft hover:shadow-card hover:border-sage-300 transition-all flex flex-col justify-between group"
            >
              <div className="space-y-4">
                {/* Header card: ticket code & status badge */}
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-sage-700 bg-sage-100 px-2.5 py-1 rounded-lg border border-sage-200">
                    {item.ticket_code}
                  </span>
                  <StatusBadge status={item.status} size="sm" />
                </div>

                {/* Title */}
                <h3 className="font-extrabold text-sage-900 text-base leading-snug group-hover:text-sage-700 transition-colors line-clamp-2">
                  {item.title}
                </h3>

                {/* Description snippet */}
                <p className="text-xs text-sage-600 leading-relaxed line-clamp-4">
                  {item.description}
                </p>

                {/* Optional Image Thumbnail */}
                {item.image_url && (
                  <div className="relative rounded-xl overflow-hidden h-36 bg-sage-100 border border-sage-200 mt-2">
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute bottom-2 left-2 bg-sage-900/70 text-white text-[10px] px-2 py-0.5 rounded-md flex items-center gap-1 backdrop-blur-sm">
                      <FileImage size={11} />
                      <span>Lampiran Bukti</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer card: date, upvote, and track link */}
              <div className="pt-5 mt-5 border-t border-sage-100 flex items-center justify-between gap-3">
                <UpvoteButton
                  aspirationId={item.id}
                  initialUpvotes={item.upvotes || 0}
                  onUpvoteSuccess={handleUpvoteSuccess}
                />

                <Link
                  href={`/track/${item.ticket_code}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-sage-700 hover:text-sage-900 transition-colors"
                >
                  <span>Detail &amp; Riwayat</span>
                  <ExternalLink size={13} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
