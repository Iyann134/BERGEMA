'use client';

import React, { useState, useEffect } from 'react';
import { ThumbsUp, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export default function UpvoteButton({
  aspirationId,
  initialUpvotes = 0,
  className = '',
  onUpvoteSuccess,
}) {
  const [upvotes, setUpvotes] = useState(initialUpvotes);
  const [hasVoted, setHasVoted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Sinkronisasi jumlah dukungan saat data dari server/realtime berubah
  useEffect(() => {
    setUpvotes(initialUpvotes);
  }, [initialUpvotes]);

  useEffect(() => {
    try {
      const storedVotes = JSON.parse(localStorage.getItem('bergema_upvotes') || '[]');
      if (Array.isArray(storedVotes) && storedVotes.includes(aspirationId)) {
        setHasVoted(true);
      }
    } catch (e) {
      // LocalStorage access issue
    }
  }, [aspirationId]);

  const handleVote = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (isLoading) return;

    const action = hasVoted ? 'unvote' : 'upvote';
    const prevUpvotes = upvotes;
    const prevHasVoted = hasVoted;

    setIsLoading(true);
    // Optimistic update
    const optimisticUpvotes =
      action === 'unvote' ? Math.max(0, upvotes - 1) : upvotes + 1;
    setUpvotes(optimisticUpvotes);
    setHasVoted(!hasVoted);

    try {
      const res = await fetch('/api/aspirations/upvote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ aspiration_id: aspirationId, action }),
      });

      const data = await res.json();

      if (data.success) {
        setUpvotes(data.upvotes);
        if (typeof onUpvoteSuccess === 'function') {
          onUpvoteSuccess(aspirationId, data.upvotes);
        }
        // Simpan atau hapus dari localStorage
        try {
          const storedVotes = JSON.parse(localStorage.getItem('bergema_upvotes') || '[]');
          const list = Array.isArray(storedVotes) ? storedVotes : [];
          if (action === 'upvote') {
            if (!list.includes(aspirationId)) {
              list.push(aspirationId);
            }
            localStorage.setItem('bergema_upvotes', JSON.stringify(list));
          } else {
            const filtered = list.filter((id) => id !== aspirationId);
            localStorage.setItem('bergema_upvotes', JSON.stringify(filtered));
          }
        } catch (e) {}
      } else {
        // Rollback optimistic update
        setUpvotes(prevUpvotes);
        setHasVoted(prevHasVoted);
        alert(data.error || 'Gagal memperbarui dukungan.');
      }
    } catch (err) {
      setUpvotes(prevUpvotes);
      setHasVoted(prevHasVoted);
      alert('Koneksi bermasalah. Silakan coba kembali.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handleVote}
      disabled={isLoading}
      title={hasVoted ? 'Klik untuk membatalkan dukungan' : 'Beri dukungan untuk aspirasi ini'}
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 border active:scale-95',
        hasVoted
          ? 'bg-sage-600 hover:bg-sage-700 text-white border-sage-700 shadow-sm cursor-pointer'
          : 'bg-white text-sage-800 hover:text-sage-900 border-sage-200 hover:border-sage-400 hover:bg-sage-100/60 shadow-sm cursor-pointer',
        className
      )}
    >
      {isLoading ? (
        <Loader2 size={14} className="animate-spin text-sage-600" />
      ) : (
        <ThumbsUp
          size={14}
          className={cn(
            'transition-transform',
            hasVoted ? 'fill-white stroke-white' : 'stroke-sage-600 group-hover:scale-110'
          )}
        />
      )}
      <span className="font-mono">{upvotes}</span>
      <span className="hidden sm:inline font-normal text-[11px] opacity-90">
        {hasVoted ? 'Didukung' : 'Dukung'}
      </span>
    </button>
  );
}
