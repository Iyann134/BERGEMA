'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Mail, ArrowRight, ShieldCheck, AlertCircle, Loader2, ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setIsLoading(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        throw error;
      }

      if (data?.session) {
        // Berhasil login, arahkan ke dashboard admin
        router.push('/admin/dashboard');
        router.refresh();
      } else {
        throw new Error('Sesi autentikasi tidak berhasil dibuat.');
      }
    } catch (err) {
      console.error('Login error:', err);
      if (err.message?.includes('Invalid login credentials')) {
        setErrorMessage('Email atau kata sandi pengurus salah. Mohon periksa kembali.');
      } else {
        setErrorMessage(err.message || 'Terjadi kesalahan saat masuk ke sistem.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full space-y-6">
        {/* Back Link */}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-600 hover:text-sage-900 transition-colors"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke Beranda Portal Mahasiswa</span>
        </Link>

        {/* Login Card */}
        <div className="bg-white rounded-3xl p-8 border border-sage-200 shadow-card space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-sage-500 text-white mx-auto flex items-center justify-center shadow-md shadow-sage-500/20">
              <Lock size={22} />
            </div>
            <h1 className="text-2xl font-black text-sage-900 tracking-tight">
              Portal Admin BERGEMA
            </h1>
            <p className="text-xs text-sage-600">
              Masuk untuk memoderasi aspirasi, memperbarui status tiket, dan mengelola mading publik.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-bold text-sage-900">
                Email Pengurus / Admin
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sage-400"
                />
                <input
                  id="email"
                  type="email"
                  required
                  placeholder="admin@bergema.ac.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-sage-300 text-xs sm:text-sm text-sage-900 focus:outline-none focus:ring-2 focus:ring-sage-500 placeholder:text-sage-400"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="text-xs font-bold text-sage-900">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sage-400"
                />
                <input
                  id="password"
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-sage-300 text-xs sm:text-sm text-sage-900 focus:outline-none focus:ring-2 focus:ring-sage-500 placeholder:text-sage-400"
                />
              </div>
            </div>

            {errorMessage && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-700">
                <AlertCircle size={15} className="text-rose-600 flex-shrink-0 mt-0.5" />
                <span className="leading-tight">{errorMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl bg-sage-500 hover:bg-sage-600 disabled:bg-sage-300 text-white font-bold text-xs sm:text-sm transition-all shadow-md shadow-sage-500/20 flex items-center justify-center gap-2 active:scale-95"
            >
              {isLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Memverifikasi Akses...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Dashboard</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Security Notice */}
          <div className="pt-4 border-t border-sage-100 flex items-start gap-2.5 text-[11px] text-sage-600">
            <ShieldCheck size={16} className="text-sage-600 flex-shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Autentikasi dienkripsi oleh Supabase Auth. Mahasiswa umum tidak memerlukan akun untuk menyampaikan atau melacak aspirasi.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
