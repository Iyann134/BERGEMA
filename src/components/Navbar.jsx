'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck, Megaphone, Newspaper, Search, Menu, X, Lock } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export default function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '/', label: 'Beranda', icon: Megaphone },
    { href: '/wall', label: 'Mading Publik', icon: Newspaper },
  ];

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-sage-50/85 border-b border-sage-200/80 transition-all">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand / Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-sage-500 text-white flex items-center justify-center shadow-md shadow-sage-500/20 group-hover:bg-sage-600 transition-colors">
            <Megaphone size={20} className="transform -rotate-12 group-hover:rotate-0 transition-transform duration-300" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-xl tracking-tight text-sage-900 group-hover:text-sage-700 transition-colors">
              BERGEMA
            </span>
            <span className="text-[10px] text-sage-600 font-medium tracking-wide -mt-1 hidden sm:block">
              Portal Aspirasi Mahasiswa
            </span>
          </div>
        </Link>

        {/* Center Anonymous Badge */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-sage-100/70 border border-sage-200 text-xs font-semibold text-sage-800">
          <ShieldCheck size={15} className="text-sage-600" />
          <span>100% Anonim &amp; Terlacak</span>
        </div>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-1.5">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;

            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all duration-200',
                  isActive
                    ? 'bg-sage-500 text-white shadow-sm shadow-sage-500/25'
                    : 'text-sage-800 hover:text-sage-900 hover:bg-sage-100'
                )}
              >
                <Icon size={16} />
                <span>{link.label}</span>
              </Link>
            );
          })}

          <Link
            href="/#lacak"
            className="flex items-center gap-1.5 ml-2 px-3.5 py-2 rounded-xl text-sm font-semibold border border-sage-300 bg-white text-sage-800 hover:bg-sage-100 hover:text-sage-900 transition-colors shadow-sm"
          >
            <Search size={15} className="text-sage-600" />
            <span>Lacak Tiket</span>
          </Link>

          <Link
            href="/admin/login"
            className={cn(
              'flex items-center gap-1.5 ml-1 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors shadow-sm border',
              pathname?.startsWith('/admin')
                ? 'bg-sage-700 text-white border-sage-800'
                : 'border-sage-300 bg-sage-100/80 text-sage-800 hover:bg-sage-200 hover:text-sage-900'
            )}
          >
            <Lock size={14} />
            <span>Login Admin</span>
          </Link>
        </nav>

        {/* Mobile Hamburger Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 rounded-lg text-sage-800 hover:bg-sage-100 focus:outline-none"
          aria-label="Buka menu navigasi"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-sage-200 bg-sage-50 px-4 pt-2 pb-4 space-y-2">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-sage-100/80 text-xs font-semibold text-sage-800 mb-2">
            <ShieldCheck size={16} className="text-sage-600" />
            <span>100% Anonim &amp; Terlacak Kriptografis</span>
          </div>

          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;

            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  'flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-sage-500 text-white font-semibold'
                    : 'text-sage-800 hover:bg-sage-100'
                )}
              >
                <Icon size={18} />
                <span>{link.label}</span>
              </Link>
            );
          })}

          <Link
            href="/#lacak"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-sage-800 hover:bg-sage-100 border border-sage-200 bg-white"
          >
            <Search size={18} className="text-sage-600" />
            <span>Lacak Status Tiket BM-</span>
          </Link>

          <Link
            href="/admin/login"
            onClick={() => setMobileMenuOpen(false)}
            className={cn(
              'flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold border transition-colors',
              pathname?.startsWith('/admin')
                ? 'bg-sage-700 text-white border-sage-800'
                : 'text-sage-800 bg-sage-100/80 hover:bg-sage-200 border-sage-300'
            )}
          >
            <Lock size={18} />
            <span>Login Admin</span>
          </Link>
        </div>
      )}
    </header>
  );
}
