import React from 'react';
import { 
  COMPANY_NAME, 
  TAGLINE, 
  BRAND_SLOGAN, 
  LOGO_DARK_URL, 
  COMPANY_ADDRESS, 
  COMPANY_EMAIL, 
  COMPANY_PHONE,
  PORT_GATEWAY,
} from '../constants';

const Footer: React.FC = () => {
  return (
    <footer className="bg-[#050D18] pt-20 pb-12 text-slate-300 border-t border-[#C86D78]/20 relative overflow-hidden">
      {/* Subtle Background Logo Watermark */}
      <div 
        className="absolute right-0 bottom-0 w-[480px] h-[340px] pointer-events-none select-none opacity-[0.03]"
        style={{
          backgroundImage: `url(${LOGO_DARK_URL})`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right bottom',
          backgroundSize: 'contain',
        }}
        aria-hidden="true"
      />

      <div className="container mx-auto px-4 md:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 mb-16">
          
          {/* Brand Identity Column — Seamless Integrated Logo (No Sticker Box) */}
          <div className="lg:col-span-5 space-y-5">
            <a href="#home" className="inline-block group">
              <img 
                src={LOGO_DARK_URL} 
                alt="Redbird International" 
                className="h-16 w-auto object-contain drop-shadow-[0_4px_18px_rgba(18,169,201,0.2)] transition-transform group-hover:scale-[1.02]"
              />
            </a>
            
            <div>
              <p className="text-white font-bold text-lg font-display tracking-tight">{COMPANY_NAME}</p>
              <p className="text-[#D98282] text-xs font-bold uppercase tracking-wider">{TAGLINE}</p>
            </div>

            <p className="text-slate-400 text-sm leading-relaxed max-w-sm">
              World-class global trade, export logistics, and garment manufacturing hub. Bridging compliant export-grade apparel supply with global importers and retailers worldwide.
            </p>

            <div className="pt-1 text-xs font-semibold text-[#E4A0A5] tracking-wide uppercase">
              {BRAND_SLOGAN}
            </div>
          </div>
          
          {/* Sourcing & Operations Links */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="font-bold text-sm text-white uppercase tracking-wider">Capabilities &amp; Trade</h4>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li><a href="#about" className="hover:text-[#D98282] transition-colors">Corporate Overview</a></li>
              <li><a href="#capabilities" className="hover:text-[#D98282] transition-colors">Export Surplus Stocklots</a></li>
              <li><a href="#manufacturing" className="hover:text-[#D98282] transition-colors">Vertical Garment Manufacturing</a></li>
              <li><a href="#products" className="hover:text-[#D98282] transition-colors">Live Stocklots Catalog</a></li>
              <li><a href="#export" className="hover:text-[#D98282] transition-colors">Chittagong Port Logistics</a></li>
              <li><a href="#inquiry" className="hover:text-[#D98282] transition-colors">Buyer Inquiry System</a></li>
              <li><a href="#verify" className="hover:text-[#12A9C9] transition-colors font-semibold">Document Authenticity Verification</a></li>
            </ul>
          </div>

          {/* Export Gateways & Contacts */}
          <div className="lg:col-span-4 space-y-4">
            <h4 className="font-bold text-sm text-white uppercase tracking-wider">Export Operations Desk</h4>
            <div className="space-y-3 text-xs text-slate-400">
              <div>
                <p className="text-slate-500 uppercase text-[10px] font-bold">Dhaka Headquarters</p>
                <p className="text-slate-300 mt-0.5">{COMPANY_ADDRESS}</p>
              </div>

              <div>
                <p className="text-slate-500 uppercase text-[10px] font-bold">Port Gateway</p>
                <p className="text-slate-300 mt-0.5">{PORT_GATEWAY}</p>
              </div>

              <div>
                <p className="text-slate-500 uppercase text-[10px] font-bold">Corporate Export Email</p>
                <a href={`mailto:${COMPANY_EMAIL}`} className="text-slate-300 hover:text-white transition-colors">{COMPANY_EMAIL}</a>
              </div>

              <div>
                <p className="text-slate-500 uppercase text-[10px] font-bold">Direct Export Line</p>
                <p className="text-slate-300 font-mono tabular-nums">{COMPANY_PHONE}</p>
              </div>
            </div>
          </div>

        </div>
        
        {/* Sub-Footer — Strictly Public, Zero Admin Links */}
        <div className="border-t border-white/[0.08] pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {COMPANY_NAME}. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="#verify" className="hover:text-slate-300 transition-colors">Document Verification</a>
            <span className="text-slate-700">·</span>
            <span>Accord / RSC Compliant</span>
            <span className="text-slate-700">·</span>
            <span>OEKO-TEX Standard 100</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;