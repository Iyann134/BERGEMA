import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Megaphone, Lock, ArrowUpRight } from 'lucide-react';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full bg-sage-100/60 border-t border-sage-200 mt-20 pt-12 pb-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-sage-200">
          {/* Brand Info */}
          <div className="md:col-span-6 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-sage-500 text-white flex items-center justify-center">
                <Megaphone size={16} />
              </div>
              <span className="font-bold text-lg text-sage-900 tracking-tight">BERGEMA</span>
            </div>
            <p className="text-sm font-medium text-sage-700 italic">
              &ldquo;Suara Mahasiswa, Terjaga dan Terlacak.&rdquo;
            </p>
            <p className="text-xs text-sage-600 leading-relaxed max-w-md">
              Platform kanal aspirasi independen yang menjamin kerahasiaan identitas mahasiswa secara mutlak. Tanpa login, tanpa jejak identitas, dan foto lampiran otomatis dibersihkan dari metadata EXIF/GPS.
            </p>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold text-sage-900 uppercase tracking-wider">
              Navigasi Cepat
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/" className="text-sage-700 hover:text-sage-900 transition-colors">
                  Kirim Aspirasi Baru
                </Link>
              </li>
              <li>
                <Link href="/#lacak" className="text-sage-700 hover:text-sage-900 transition-colors">
                  Lacak Status Tiket BM-
                </Link>
              </li>
              <li>
                <Link href="/wall" className="text-sage-700 hover:text-sage-900 transition-colors">
                  Mading Aspirasi Publik
                </Link>
              </li>
            </ul>
          </div>

          {/* Security & Anonymity Info */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold text-sage-900 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-sage-600" />
              Protokol Keamanan
            </h4>
            <div className="p-3 bg-white/70 rounded-xl border border-sage-200 text-[11px] text-sage-700 leading-relaxed">
              Setiap tiket dienkripsi dengan kode acak <strong>BM-XXXXX</strong>. Tim pengurus hanya membaca isi keresahan demi kemajuan kampus tanpa pernah mengetahui siapa pengirimnya.
            </div>
          </div>
        </div>

        {/* Bottom Bar with subtle admin link */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-sage-600">
          <p>
            &copy; {currentYear} BERGEMA. Dikelola untuk keterbukaan &amp; kemajuan civitas akademika.
          </p>

          <div className="flex items-center gap-4">
            {/* Tautan halus menuju Portal Admin */}
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1 text-[11px] text-sage-600/80 hover:text-sage-900 hover:underline transition-colors"
            >
              <Lock size={12} className="opacity-70" />
              <span>Portal Admin BERGEMA</span>
              <ArrowUpRight size={11} className="opacity-70" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
