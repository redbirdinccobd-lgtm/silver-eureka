import React from 'react';
import { motion } from 'motion/react';
import { LOGO_DARK_URL } from '../constants';
import heroKnittingImg from '../src/assets/images/hero_knitting_automation_1797184052885.jpg';

const About: React.FC = () => {
  return (
    <section id="about" className="py-28 bg-[#071426] relative overflow-hidden border-t border-white/[0.05]">
      <div className="absolute inset-0 arch-grid opacity-30 pointer-events-none"></div>

      {/* Subtle Section Watermark */}
      <div
        className="absolute -right-20 top-1/2 -translate-y-1/2 w-[520px] h-[520px] pointer-events-none select-none opacity-[0.045]"
        style={{
          backgroundImage: `url(${LOGO_DARK_URL})`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
          backgroundSize: 'contain',
          filter: 'drop-shadow(0 0 40px rgba(200, 109, 120, 0.3))'
        }}
        aria-hidden="true"
      />

      <div className="container mx-auto px-4 md:px-8 relative z-10">
        <div className="flex flex-col lg:flex-row items-center gap-16">
          {/* Visual Showcase with Specular Glass Frame */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="lg:w-1/2 relative w-full"
          >
            <div className="relative rounded-2xl overflow-hidden glass-panel ring-1 ring-inset ring-white/15 group">
              <img
                src={heroKnittingImg}
                alt="Redbird International Automated Knitting & CAD Production Facility"
                className="w-full h-[420px] md:h-[520px] object-cover img-hd transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 h-[36%] bg-gradient-to-t from-[#071426]/90 via-[#071426]/35 to-transparent pointer-events-none"></div>

              <div className="absolute bottom-6 left-6 right-6 p-4 rounded-xl bg-[#071426]/82 backdrop-blur-md border border-white/15">
                <p className="text-xs font-bold text-[#E4A0A5] uppercase tracking-wider">
                  Manufacturing &amp; Sourcing Infrastructure
                </p>
                <p className="text-sm text-slate-200 mt-1">
                  Savar &amp; Gazipur Industrial Belts · Direct Gateway to Chittagong Port
                </p>
              </div>
            </div>

            <div className="mt-4 lg:mt-0 lg:absolute lg:-bottom-6 lg:left-6 p-6 rounded-2xl glass-panel max-w-[270px]">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-3xl font-extrabold text-white font-mono">18+</span>
                <span className="text-xs uppercase font-bold text-[#D98282]">Years Trade</span>
              </div>
              <p className="text-xs text-slate-300 font-medium leading-relaxed">
                Trusted by apparel importers, wholesalers, and retail chains across 42+ countries worldwide.
              </p>
            </div>
          </motion.div>

          {/* Content Column */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
            className="lg:w-1/2"
          >
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D98282] mb-3">
              Corporate Heritage &amp; Profile
            </p>

            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight font-display">
              International Garment Sourcing &amp; Manufacturing Authority.
            </h2>

            <p className="text-slate-300 text-base md:text-lg mb-6 leading-relaxed">
              Headquartered in Uttara, Dhaka—at the epicenter of the world’s second-largest textile exporting nation—Redbird International operates with a dual mandate: supplying fully compliant, de-tagged export surplus stocklots and orchestrating high-precision custom OEM/ODM apparel manufacturing.
            </p>

            <p className="text-slate-400 text-sm mb-10 leading-relaxed">
              We deal directly with audited manufacturing units, clean cancel-order liquidations, and certified export complexes. Every consignment is strictly unencumbered of third-party trademark conflicts and supported by full commercial invoices, AQL 1.5 inspection certificates, and bill-of-lading transparency.
            </p>

            {/* 3 Pillar Value List */}
            <div className="space-y-4 mb-10">
              <div className="p-4 rounded-xl glass-card">
                <div className="flex items-start gap-4">
                  <div className="p-2.5 rounded-lg bg-[#C86D78]/15 text-[#D98282] shrink-0 mt-0.5">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">Compliant Neutral &amp; Private-Label Stocklots</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Clean factory surplus and cancelled export contracts—de-tagged or tailored with your custom private woven labels for seamless customs clearance.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl glass-card">
                <div className="flex items-start gap-4">
                  <div className="p-2.5 rounded-lg bg-[#12A9C9]/15 text-[#12A9C9] shrink-0 mt-0.5">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">Vertical OEM/ODM Production Capabilities</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Comprehensive knitting, weaving, computerized pattern grading, eco-friendly dyeing, and export finishing under managed quality control.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl glass-card">
                <div className="flex items-start gap-4">
                  <div className="p-2.5 rounded-lg bg-[#E99A26]/15 text-[#E99A26] shrink-0 mt-0.5">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">International Export Protocol Compliance</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Full adherence to international customs documentation, Incoterms (FOB/CIF/DDP), Certificate of Origin, and carrier booking.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs text-slate-400 font-medium">
              <span>RSC / Accord Compliant</span>
              <span>·</span>
              <span>OEKO-TEX Standard 100</span>
              <span>·</span>
              <span>SEDEX Audited Units</span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default About;
