'use client';

import React from 'react';
import { CheckCircle2, Clock, Hourglass, XCircle, AlertCircle, MessageSquare } from 'lucide-react';
import { getStatusConfig } from '@/lib/utils/statusHelper';
import { cn } from '@/lib/utils/cn';

export default function Timeline({ currentStatus, logs = [] }) {
  const isRejected = currentStatus === 'REJECTED';

  // Standar 3-tahap pipeline jika tidak ditolak
  const standardSteps = [
    {
      key: 'PENDING',
      label: 'Menunggu Verifikasi',
      desc: 'Aspirasi tercatat & antre diverifikasi',
    },
    {
      key: 'IN_REVIEW',
      label: 'Diterima & Diproses',
      desc: 'Lolos validasi & dikoordinasikan',
    },
    {
      key: 'RESOLVED',
      label: 'Selesai / Terjawab',
      desc: 'Tindak lanjut & respons resmi tuntas',
    },
  ];

  // Helper untuk menentukan apakah langkah sudah selesai
  const getStepState = (stepKey) => {
    if (isRejected) {
      if (stepKey === 'PENDING') return 'completed';
      return 'disabled';
    }

    if (currentStatus === 'RESOLVED') {
      return 'completed';
    }

    if (currentStatus === 'IN_REVIEW') {
      if (stepKey === 'PENDING') return 'completed';
      if (stepKey === 'IN_REVIEW') return 'active';
      return 'upcoming';
    }

    // Current is PENDING
    if (stepKey === 'PENDING') return 'active';
    return 'upcoming';
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  return (
    <div className="space-y-8">
      {/* 1. Visual Progress Stepper */}
      <div className="bg-white rounded-2xl p-6 border border-sage-200 shadow-sm">
        <h4 className="text-sm font-semibold text-sage-900 uppercase tracking-wider mb-6">
          Progres Alur Aspirasi
        </h4>

        {isRejected ? (
          // Tampilan khusus jika aspirasi ditolak
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3.5">
            <XCircle className="text-rose-600 w-6 h-6 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-rose-900 text-sm">
                Status Terakhir: Ditolak
              </p>
              <p className="text-rose-700 text-xs mt-1 leading-relaxed">
                Aspirasi ini tidak dapat diproses lebih lanjut karena tidak relevan, mengandung unsur SARA/pelanggaran, atau tidak sesuai ketentuan. Simak catatan admin di bawah untuk penjelasan lebih lanjut.
              </p>
            </div>
          </div>
        ) : (
          // Pipeline 3 langkah normal
          <div className="relative">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative">
              {standardSteps.map((step, idx) => {
                const state = getStepState(step.key);

                return (
                  <div
                    key={step.key}
                    className={cn(
                      'relative flex md:flex-col items-center md:items-start p-3.5 rounded-xl border transition-all gap-3.5 md:gap-2.5',
                      state === 'completed'
                        ? 'bg-sage-50/70 border-sage-300'
                        : state === 'active'
                        ? 'bg-white border-sage-500 shadow-sm ring-2 ring-sage-200/60'
                        : 'bg-gray-50/50 border-gray-200 opacity-60'
                    )}
                  >
                    <div className="flex items-center gap-3 w-full">
                      <div
                        className={cn(
                          'w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 transition-colors',
                          state === 'completed'
                            ? 'bg-sage-600 text-white'
                            : state === 'active'
                            ? 'bg-sage-500 text-white animate-pulse'
                            : 'bg-gray-200 text-gray-500'
                        )}
                      >
                        {state === 'completed' ? (
                          <CheckCircle2 size={16} />
                        ) : state === 'active' ? (
                          <Hourglass size={16} />
                        ) : (
                          idx + 1
                        )}
                      </div>
                      <div className="flex-1">
                        <p
                          className={cn(
                            'text-xs font-semibold leading-tight',
                            state === 'active'
                              ? 'text-sage-900 font-bold'
                              : state === 'completed'
                              ? 'text-sage-800'
                              : 'text-gray-500'
                          )}
                        >
                          {step.label}
                        </p>
                        <p className="text-[11px] text-sage-600 hidden md:block mt-0.5">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 2. Chronological Log History & Admin Notes */}
      <div className="bg-white rounded-2xl p-6 border border-sage-200 shadow-sm">
        <h4 className="text-sm font-semibold text-sage-900 uppercase tracking-wider mb-6 flex items-center gap-2">
          <Clock size={16} className="text-sage-600" />
          Riwayat Perjalanan & Tanggapan Resmi
        </h4>

        {logs.length === 0 ? (
          <p className="text-sm text-sage-600 italic">Belum ada catatan riwayat untuk tiket ini.</p>
        ) : (
          <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-sage-200">
            {logs.map((log, index) => {
              const statusCfg = getStatusConfig(log.status);

              return (
                <div key={log.id || index} className="relative group">
                  {/* Bullet Marker */}
                  <div
                    className={cn(
                      'absolute -left-[27px] top-1 w-4 h-4 rounded-full border-2 border-white shadow-sm',
                      statusCfg.dotClass
                    )}
                  />

                  {/* Log Content Card */}
                  <div className="bg-sage-50/50 hover:bg-sage-50 transition-colors p-4 rounded-xl border border-sage-200">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span
                        className={cn(
                          'inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full border',
                          statusCfg.badgeClass
                        )}
                      >
                        {statusCfg.label}
                      </span>
                      <span className="text-xs text-sage-600 font-mono">
                        {formatDate(log.created_at)}
                      </span>
                    </div>

                    {log.admin_note ? (
                      <div className="mt-2.5 pt-2.5 border-t border-sage-200/60 flex items-start gap-2.5 text-sage-900 text-sm">
                        <MessageSquare
                          size={16}
                          className="text-sage-600 flex-shrink-0 mt-0.5"
                        />
                        <div className="space-y-1">
                          <p className="text-xs font-medium text-sage-700">Tanggapan Pengurus:</p>
                          <p className="text-sm text-sage-800 leading-relaxed whitespace-pre-wrap">
                            {log.admin_note}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-sage-500 italic mt-1">
                        Pembaruan status sistem secara otomatis.
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
