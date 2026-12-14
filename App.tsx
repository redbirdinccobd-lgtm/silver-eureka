import React, { useState, useEffect, Suspense, lazy } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import About from './components/About';
import Capabilities from './components/Capabilities';
import ManufacturingProcess from './components/ManufacturingProcess';
import Products from './components/Products';
import BuyerServices from './components/BuyerServices';
import Contact from './components/Contact';
import Footer from './components/Footer';
import { EXPORT_CATEGORIES } from './constants';

const AdminPortal = lazy(() => import('./components/AdminPortal'));
const DocumentVerification = lazy(() => import('./components/DocumentVerification'));

const App: React.FC = () => {
  const [currentRoute, setCurrentRoute] = useState<'public' | 'admin' | 'verify'>('public');
  const [selectedStockForInquiry, setSelectedStockForInquiry] = useState<string>('');

  useEffect(() => {
    const syncRoute = () => {
      const hash = window.location.hash;
      const pathname = window.location.pathname;
      if (pathname.startsWith('/admin') || hash.startsWith('#admin')) {
        setCurrentRoute('admin');
      } else if (pathname.startsWith('/verify') || hash.startsWith('#verify')) {
        setCurrentRoute('verify');
      } else {
        setCurrentRoute('public');
      }
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    syncRoute();
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  const handleOpenInquiry = (stockName?: string) => {
    if (stockName) {
      setSelectedStockForInquiry(stockName);
    }
    const el = document.getElementById('inquiry');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (currentRoute === 'admin') {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#071426] flex items-center justify-center text-xs font-mono uppercase tracking-[0.2em] text-[#12A9C9]">
            Loading Redbird Operations Directorate...
          </div>
        }
      >
        <AdminPortal />
      </Suspense>
    );
  }

  if (currentRoute === 'verify') {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#071426] flex items-center justify-center text-xs font-mono uppercase tracking-[0.2em] text-[#12A9C9]">
            Connecting Document Verification Registry...
          </div>
        }
      >
        <DocumentVerification />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#071426] text-slate-100 font-sans selection:bg-[#C86D78]/30 selection:text-white">
      {/* Top Navigation Bar */}
      <Navbar onOpenInquiry={handleOpenInquiry} />

      {/* 1. Premium Hero Section with Signature Glass Logo Watermark */}
      <Hero onOpenInquiry={handleOpenInquiry} />

      {/* Export Divisions & Capabilities Ticker Strip — High-Craft Dark Editorial */}
      <section className="py-7 bg-[#050D18] border-y border-white/[0.08] overflow-hidden relative">
        <div className="absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-[#050D18] to-transparent z-10 pointer-events-none"></div>
        <div className="absolute inset-y-0 right-0 w-28 bg-gradient-to-l from-[#050D18] to-transparent z-10 pointer-events-none"></div>
        
        <div className="container mx-auto px-4 overflow-hidden">
          <div className="flex items-center space-x-14 animate-scroll">
            {EXPORT_CATEGORIES.concat(EXPORT_CATEGORIES).map((b, i) => (
              <div key={i} className="flex items-center space-x-3 shrink-0 opacity-75 hover:opacity-100 transition-opacity duration-300">
                <span className="text-lg md:text-xl font-extrabold font-display tracking-[0.2em] text-slate-100">
                  {b.name}
                </span>
                <span className="text-[10px] font-mono text-[#D98282] uppercase tracking-wider">
                  · {b.origin}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. About Redbird International */}
      <About />

      {/* 3, 4. Our Business & Capabilities + Surplus Stocklot & OEM Sourcing */}
      <Capabilities onOpenInquiry={handleOpenInquiry} />

      {/* 5, 6, 7, 8, 9. Manufacturing, Finishing, Quality Inspection & Global Export */}
      <ManufacturingProcess />

      {/* 10. Product Categories & Live Stock Catalog */}
      <Products onOpenInquiry={handleOpenInquiry} />

      {/* 11. Buyer Services */}
      <BuyerServices onOpenInquiry={handleOpenInquiry} />

      {/* 12, 13. Advanced Buyer Inquiry System & Global Contact */}
      <Contact initialStockName={selectedStockForInquiry} />

      {/* Footer */}
      <Footer />

      {/* Smooth scroll and ticker animations */}
      <style>{`
        @keyframes scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-scroll {
          display: flex;
          width: 200%;
          animation: scroll 35s linear infinite;
        }
        .animate-scroll:hover {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
};

export default App;