import React, { useState, useEffect } from 'react';
import { NAV_ITEMS, LOGO_DARK_URL } from '../constants';
import { CurrencyConverterWidget } from '../lib/currency';

interface NavbarProps {
  onOpenInquiry?: (category?: string) => void;
}

const Navbar: React.FC<NavbarProps> = ({ onOpenInquiry }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header 
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled 
          ? 'bg-[#071426]/90 backdrop-blur-xl border-b border-[#C86D78]/25 py-2.5 shadow-2xl shadow-[#071426]/85' 
          : 'bg-gradient-to-b from-[#071426]/75 via-[#071426]/30 to-transparent py-4'
      }`}
    >
      <div className="container mx-auto px-3 sm:px-4 md:px-8">
        <div className="flex items-center justify-between gap-3 md:gap-6">
          
          {/* Zone 1: Seamless Integrated Redbird International Logo (No Sticker Box) */}
          <a href="#home" className="flex items-center shrink-0 group py-0.5">
            <img 
              src={LOGO_DARK_URL} 
              alt="Redbird International - Global Garments Export & Manufacturer" 
              className="h-10 sm:h-12 md:h-14 w-auto object-contain transition-all duration-300 group-hover:scale-[1.03] filter drop-shadow-[0_2px_16px_rgba(18,169,201,0.35)] brightness-[1.2] contrast-[1.15]"
            />
          </a>

          {/* Zone 2: Concise Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-300">
            {NAV_ITEMS.slice(0, 5).map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="hover:text-[#E4A0A5] transition-colors whitespace-nowrap shrink-0 tracking-wide text-xs uppercase font-semibold relative after:content-[''] after:absolute after:left-0 after:-bottom-1 after:w-0 after:h-[1.5px] after:bg-[#C86D78] hover:after:w-full after:transition-all"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Live Currency Converter & Primary Action */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <CurrencyConverterWidget compact />

            <button
              onClick={() => {
                if (onOpenInquiry) {
                  onOpenInquiry();
                } else {
                  const el = document.getElementById('inquiry');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className="hidden sm:inline-flex px-4 md:px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-gradient-to-r from-[#C86D78] via-[#b85662] to-[#12A9C9] hover:brightness-110 transition-all shadow-lg shadow-[#C86D78]/25 active:scale-95 whitespace-nowrap shrink-0 border border-white/10"
            >
              Buyer Inquiry
            </button>

            {/* Mobile Menu Trigger */}
            <button 
              className="lg:hidden p-2.5 text-slate-200 hover:text-white rounded-xl bg-[#102647]/60 border border-white/10 focus:outline-none"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle menu"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {isMobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="lg:hidden mt-3 pt-4 bg-[#071426]/95 backdrop-blur-xl rounded-2xl p-6 shadow-2xl border border-[#C86D78]/25 animate-fade-in">
            <div className="flex flex-col space-y-4">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  className="text-slate-200 hover:text-[#D98282] font-semibold text-base transition-colors"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {item.label}
                </a>
              ))}
              <div className="pt-4 border-t border-white/10">
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    if (onOpenInquiry) {
                      onOpenInquiry();
                    } else {
                      const el = document.getElementById('inquiry');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }
                  }}
                  className="w-full py-3 text-center bg-gradient-to-r from-[#C86D78] to-[#12A9C9] text-white font-bold rounded-xl text-xs uppercase tracking-wider"
                >
                  Submit Buyer Inquiry
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;

