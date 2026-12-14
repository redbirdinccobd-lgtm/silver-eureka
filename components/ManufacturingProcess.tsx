import React from 'react';
import { motion } from 'motion/react';
import { MANUFACTURING_STAGES, QUALITY_STANDARDS } from '../constants';
import heroOceanPortImg from '../src/assets/images/hero_ocean_terminal_1797184051976.jpg';

const ManufacturingProcess: React.FC = () => {
  return (
    <section id="manufacturing" className="py-28 bg-[#071426] relative overflow-hidden border-t border-white/[0.05]">
      <div className="absolute inset-0 arch-grid opacity-25 pointer-events-none"></div>

      <div className="container mx-auto px-4 md:px-8 relative z-10">
        {/* Section Header */}
        <div className="max-w-3xl mb-20">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D98282] mb-3">
            Industrial Excellence &amp; Quality Control
          </p>
          <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight leading-tight font-display mb-6">
            From Spun Yarn to Sealed Export Containers.
          </h2>
          <p className="text-slate-300 text-base md:text-lg leading-relaxed">
            Our vertical manufacturing and quality inspection pipelines adhere to ISO 9001 and international buyer compliance frameworks. Every production lot undergoes rigorous mechanical, optical, and chemical testing before export release.
          </p>
        </div>

        {/* 6-Step Manufacturing Pipeline */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-24">
          {MANUFACTURING_STAGES.map((stage, i) => (
            <motion.div
              key={stage.step}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: i * 0.05 }}
              className="p-8 rounded-2xl glass-card group"
            >
              <div className="flex items-center justify-between mb-5 text-xs font-mono">
                <span className="text-xl font-bold text-[#D98282]">{stage.step}</span>
                <span className="uppercase tracking-widest text-slate-500 font-bold">Production Stage</span>
              </div>
              <h3 className="text-lg font-bold text-white mb-2 group-hover:text-[#E4A0A5] transition-colors font-display">
                {stage.name}
              </h3>
              <p className="text-xs md:text-sm text-slate-400 leading-relaxed">{stage.desc}</p>
            </motion.div>
          ))}
        </div>

        {/* Quality Inspection Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-24">
          <div className="lg:col-span-5 relative">
            <div className="rounded-2xl overflow-hidden glass-panel ring-1 ring-inset ring-white/15 group relative">
              <img
                src="/assets/images/quality_inspection_laboratory_1796836117537.jpg"
                alt="Quality Inspection Laboratory at Redbird International"
                className="w-full h-[410px] object-cover img-hd transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#071426]/90 via-[#071426]/35 to-transparent pointer-events-none"></div>
              <div className="absolute bottom-5 left-5 right-5 p-4 rounded-xl bg-[#071426]/82 backdrop-blur-md border border-white/15">
                <p className="text-xs font-bold text-[#12A9C9] uppercase">In-Line &amp; Pre-Shipment Audit</p>
                <p className="text-xs text-slate-200 mt-0.5">
                  Calibrated D65 Standard Lightboxes · Digital Micrometer Calibration
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#12A9C9] mb-2">
              Standard AQL Protocols
            </p>
            <h3 className="text-2xl md:text-4xl font-bold text-white mb-6 font-display">
              Zero-Compromise Quality Inspection System.
            </h3>
            <p className="text-slate-300 text-sm md:text-base leading-relaxed mb-8">
              We operate an independent Quality Assurance Wing detached from production quotas. Inspectors evaluate yarn count, seam elasticity, GSM density, color fastness, shrinkage under tumble drying, and carton drop integrity before issuing the Final Inspection Report.
            </p>

            <div className="grid grid-cols-2 gap-4">
              {QUALITY_STANDARDS.map((std) => (
                <div key={std.label} className="p-5 rounded-xl glass-card">
                  <p className="text-xl md:text-2xl font-extrabold text-[#D98282] font-mono">{std.metric}</p>
                  <p className="text-xs font-bold text-white mt-1">{std.label}</p>
                  <p className="text-[11px] text-slate-400 mt-1 leading-normal">{std.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bonded Warehouse & Global Export Logistics Split */}
        <div id="export" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-8 md:p-12 rounded-3xl glass-panel">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E99A26]">
              Bonded Logistics &amp; Port Operations
            </p>

            <h3 className="text-2xl md:text-4xl font-bold text-white font-display">
              Chittagong Port &amp; Global Ocean Gateways.
            </h3>

            <p className="text-slate-300 text-sm md:text-base leading-relaxed">
              With temperature and humidity controlled bonded warehousing in the Dhaka industrial perimeter, Redbird International stages export consignments with barcode-level tracking. Cargo is swiftly containerized (FCL/LCL) and routed via dedicated freight corridors directly to Chittagong Seaport (BD CGP) for international ocean voyages.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-[#071426]/80 border border-white/[0.08]">
                <p className="text-xs font-bold uppercase text-[#12A9C9] tracking-wider mb-1">Ocean Transit Hubs</p>
                <p className="text-sm font-semibold text-slate-200">
                  Rotterdam · Hamburg · Felixstowe · New York · Long Beach · Jebel Ali
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#071426]/80 border border-white/[0.08]">
                <p className="text-xs font-bold uppercase text-[#D98282] tracking-wider mb-1">Air Express Cargo</p>
                <p className="text-sm font-semibold text-slate-200">
                  Hazrat Shahjalal Int'l (DAC) · Fast-track 72hr critical air delivery
                </p>
              </div>
            </div>

            <div className="flex items-center gap-6 pt-2 text-xs text-slate-400 font-mono">
              <span>INCOTERMS: FOB / CIF / CFR / DDP</span>
              <span>·</span>
              <span>B/L DRAFT WITHIN 24H</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden glass-panel ring-1 ring-inset ring-white/15 group relative">
              <img
                src={heroOceanPortImg}
                alt="Bonded Warehouse & Container Export Terminal at Redbird International"
                className="w-full h-[380px] object-cover img-hd transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#071426]/55 to-transparent pointer-events-none"></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ManufacturingProcess;
