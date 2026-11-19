import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'BERGEMA — Portal Aspirasi Mahasiswa Anonim',
  description: 'Suara Mahasiswa, Terjaga dan Terlacak. Sampaikan aspirasi, keluhan, dan ide perbaikan kampus secara 100% anonim dan pantau status penyelesaiannya secara transparan.',
  keywords: ['aspirasi mahasiswa', 'kampus', 'portal anonim', 'bergema', 'suara mahasiswa'],
  authors: [{ name: 'Tim BERGEMA' }],
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className="scroll-smooth">
      <body className="min-h-screen flex flex-col bg-sage-50 text-sage-900 selection:bg-sage-200 selection:text-sage-900">
        <Navbar />
        <main className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
