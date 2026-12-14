import React from 'react';
import { BUYER_SERVICES } from '../constants';

interface BuyerServicesProps {
  onOpenInquiry?: (category?: string) => void;
}

const BuyerServices: React.FC<BuyerServicesProps> = ({ onOpenInquiry }) => {
  return (
    <section className="py-24 bg-[#071426] relative overflow-hidden border-t border-white/[0.05]">
      <div className="container mx-auto px-4 md:px-8 relative z-10">
        
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-16 border-b border-white/[0.08] pb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D98282] mb-3">
              Comprehensive Buyer Services
            </p>
            <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight leading-tight font-display">
              Built for Seamless International Procurement.
            </h2>
          </div>
          <p className="text-slate-400 text-sm md:text-base max-w-md leading-relaxed">
            From sample courier verification to custom private labeling and flexible payment structures, we ensure smooth transactions for global importers.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {BUYER_SERVICES.map((serv, idx) => (
            <div 
              key={idx}
              className="p-8 rounded-2xl glass-card group"
            >
              <div className="text-3xl mb-5 group-hover:scale-110 transition-transform">
                {serv.icon}
              </div>
              <h3 className="text-lg font-bold text-white mb-3 group-hover:text-[#E4A0A5] transition-colors font-display">
                {serv.title}
              </h3>
              <p className="text-xs md:text-sm text-slate-400 leading-relaxed">
                {serv.description}
              </p>
            </div>
          ))}
        </div>

        {/* Global Buyer Trust Callout */}
        <div className="p-8 md:p-10 rounded-2xl glass-panel flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h4 className="text-xl md:text-2xl font-bold text-white mb-2 font-display">
              Ready to verify a stock lot or request factory production?
            </h4>
            <p className="text-sm text-slate-300">
              Speak directly with our Dhaka export team or request a physical courier sample.
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <button
              onClick={() => {
                if (onOpenInquiry) {
                  onOpenInquiry("Sample Request");
                } else {
                  const el = document.getElementById('inquiry');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#C86D78] to-[#12A9C9] text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-[#C86D78]/25 hover:opacity-95 transition-all active:scale-95"
            >
              Request Sample Swatch
            </button>
          </div>
        </div>

      </div>
    </section>
  );
};

export default BuyerServices;
