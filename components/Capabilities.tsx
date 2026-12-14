import React from 'react';
import { motion } from 'motion/react';
import { CORE_PILLARS, EXPORT_CATEGORIES } from '../constants';

interface CapabilitiesProps {
  onOpenInquiry?: (category?: string) => void;
}

const Capabilities: React.FC<CapabilitiesProps> = ({ onOpenInquiry }) => {
  return (
    <section id="capabilities" className="py-28 bg-[#071426] relative overflow-hidden border-t border-white/[0.06]">
      <div className="absolute top-1/4 left-0 w-96 h-96 bg-[#C86D78]/14 rounded-full blur-[110px] pointer-events-none animate-glow-breathe"></div>
      <div className="absolute bottom-10 right-0 w-[440px] h-[440px] bg-[#12A9C9]/14 rounded-full blur-[120px] pointer-events-none animate-glow-breathe"></div>

      <div className="container mx-auto px-4 md:px-8 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-20 border-b border-white/[0.08] pb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D98282] mb-3">
              Our Business &amp; Operations
            </p>
            <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight leading-tight font-display">
              Enterprise Sourcing &amp; Vertical Garment Manufacturing.
            </h2>
          </div>
          <p className="text-slate-300 text-base max-w-md leading-relaxed">
            Redbird International operates as an integrated supply-chain bridge—combining clean, compliant surplus stocklots with high-volume OEM apparel manufacturing.
          </p>
        </div>

        {/* 4 Core Pillars Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-24">
          {CORE_PILLARS.map((pillar, i) => (
            <motion.div
              key={pillar.number}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="p-8 md:p-10 rounded-2xl glass-card relative group overflow-hidden"
            >
              <div className="absolute -right-4 -bottom-4 text-8xl font-extrabold text-white/[0.03] select-none font-mono">
                {pillar.number}
              </div>

              <div className="flex items-center justify-between mb-6 text-xs font-mono">
                <span className="font-bold text-[#D98282] tracking-wider">
                  {pillar.number}. Verified Operations
                </span>
                <span className="text-slate-500 uppercase tracking-wider">Dhaka Export Standard</span>
              </div>

              <h3 className="text-2xl font-bold text-white mb-4 group-hover:text-[#E4A0A5] transition-colors font-display">
                {pillar.title}
              </h3>

              <p className="text-slate-300 text-sm md:text-base leading-relaxed mb-8">
                {pillar.subtitle}
              </p>

              <div className="space-y-2.5 pt-4 border-t border-white/[0.08]">
                {pillar.highlights.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 text-xs md:text-sm text-slate-300 font-medium">
                    <svg className="w-4 h-4 text-[#12A9C9] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Compliant Stocklot & OEM Category Matrix */}
        <div id="sourcing" className="p-8 md:p-12 rounded-3xl glass-panel relative overflow-hidden mb-10">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#12A9C9] mb-2">
              Compliant International Sourcing
            </p>
            <h3 className="text-2xl md:text-4xl font-bold text-white mb-4 font-display">
              Export-Grade Stocklots &amp; Private-Label Production Lines.
            </h3>
            <p className="text-slate-300 text-sm md:text-base leading-relaxed">
              We coordinate direct access to de-tagged factory surplus, cancelled export production runs, and custom private-label batches. All lots are trademark-clean and backed by verifiable fabric specs and export packing manifests.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {EXPORT_CATEGORIES.map((b) => (
              <div
                key={b.name}
                className="p-5 rounded-xl bg-[#071426]/80 border border-white/[0.08] hover:border-[#C86D78]/45 transition-all group"
              >
                <div className="flex justify-between items-start mb-3">
                  <span className="text-sm md:text-base font-extrabold text-white tracking-wider font-display group-hover:text-[#D98282] transition-colors">
                    {b.name}
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#12A9C9] mt-1.5"></span>
                </div>
                <p className="text-xs text-slate-300 font-medium">{b.category}</p>
                <p className="text-[11px] text-slate-500 mt-1 font-mono">{b.origin}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-white/[0.08] text-xs text-slate-400">
            <p>All export consignments supplied trademark-clean or customized strictly under buyer’s registered private label.</p>
            <button
              onClick={() => {
                if (onOpenInquiry) {
                  onOpenInquiry("Export Surplus Stocklots");
                } else {
                  const el = document.getElementById('inquiry');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className="px-5 py-2.5 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] text-white font-bold transition-all shadow-md shrink-0"
            >
              Request Stocklot Availability
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Capabilities;
