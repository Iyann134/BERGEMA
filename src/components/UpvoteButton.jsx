'use client';

import React, { useState, useEffect } from 'react';
import { ThumbsUp, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export default function UpvoteButton({ aspirationId, initialUpvotes = 0, className = '' }) {
  const [upvotes, setUpvotes] = useState(initialUpvotes);
  const [hasVoted, setHasVoted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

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

    if (hasVoted || isLoading) return;

    setIsLoading(true);
    // Optimistic update
    setUpvotes((prev) => prev + 1);
    setHasVoted(true);

    try {
      const res = await fetch('/api/aspirations/upvote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ aspiration_id: aspirationId }),
      });

      const data = await res.json();

      if (data.success) {
        setUpvotes(data.upvotes);
        // Simpan ke localStorage
        try {
          const storedVotes = JSON.parse(localStorage.getItem('bergema_upvotes') || '[]');
          if (!storedVotes.includes(aspirationId)) {
            storedVotes.push(aspirationId);
            localStorage.setItem('bergema_upvotes', JSON.stringify(storedVotes));
          }
        } catch (e) {}
      } else {
        // Rollback optimistic update
        setUpvotes((prev) => Math.max(0, prev - 1));
        setHasVoted(false);
        alert(data.error || 'Gagal memberikan dukungan.');
      }
    } catch (err) {
      setUpvotes((prev) => Math.max(0, prev - 1));
      setHasVoted(false);
      alert('Koneksi bermasalah. Silakan coba kembali.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handleVote}
      disabled={hasVoted || isLoading}
      title={hasVoted ? 'Anda sudah mendukung aspirasi ini' : 'Beri dukungan untuk aspirasi ini'}
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 border',
        hasVoted
          ? 'bg-sage-600 text-white border-sage-700 shadow-sm cursor-default'
          : 'bg-white text-sage-800 hover:text-sage-900 border-sage-200 hover:border-sage-400 hover:bg-sage-100/60 shadow-sm active:scale-95',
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
