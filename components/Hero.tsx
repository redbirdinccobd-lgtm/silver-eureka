import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LOGO_DARK_URL, BRAND_SLOGAN } from '../constants';
import heroAtelierImg from '../src/assets/images/hero_cinematic_atelier_1797184052680.jpg';
import heroKnittingImg from '../src/assets/images/hero_knitting_automation_1797184052885.jpg';
import heroOceanPortImg from '../src/assets/images/hero_ocean_terminal_1797184051976.jpg';
import macroFabricImg from '../src/assets/images/macro_fabric_weave_1797184053371.jpg';

interface HeroProps {
  onOpenInquiry?: (category?: string) => void;
}

const COVER_REEL_SCENES = [
  {
    id: 'export-hub',
    title: 'Chittagong Ocean Terminal & Container Staging',
    subtitle: 'Direct FCL & LCL ocean-freight corridors to EU, UK, North America & GCC',
    image: heroOceanPortImg,
    metric: '50M+ Units Exported'
  },
  {
    id: 'collection',
    title: 'Export-Grade Showroom & Mill Surplus Lots',
    subtitle: 'De-tagged factory overruns & private-label apparel staged for dispatch',
    image: heroAtelierImg,
    metric: 'Private-Label Ready'
  },
  {
    id: 'manufacturing',
    title: 'Automated Circular Knitting & CAD Floor',
    subtitle: 'Synchronized multi-gauge knitting, laser cutting & precision sewing cells',
    image: heroKnittingImg,
    metric: '500K Pcs / Month'
  },
  {
    id: 'quality-lab',
    title: '8K Textile Fiber & AQL 1.5 Inspection',
    subtitle: 'Ring-spun twill weave verification, D65 shade matching & metal scan',
    image: macroFabricImg,
    metric: 'AQL 1.5 Certified'
  }
];

const Hero: React.FC<HeroProps> = ({ onOpenInquiry }) => {
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [isFullscreenReel, setIsFullscreenReel] = useState(false);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          setActiveSceneIndex((idx) => (idx + 1) % COVER_REEL_SCENES.length);
          return 0;
        }
        return prev + 1.5;
      });
    }, 80);
    return () => clearInterval(interval);
  }, [isPlaying]);

  const currentScene = COVER_REEL_SCENES[activeSceneIndex];

  return (
    <section id="home" className="relative min-h-screen pt-28 pb-20 flex items-center overflow-hidden bg-[#071426]">
      {/* Architectural Background Grid & Atmospheric Depth */}
      <div className="absolute inset-0 arch-grid opacity-45 pointer-events-none z-0"></div>

      {/* Dynamic Cinematic Background Reel — High-Resolution Full-Frame Clarity */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {COVER_REEL_SCENES.map((scene, idx) => (
          <img
            key={scene.id}
            src={scene.image}
            alt={scene.title}
            className={`absolute inset-0 w-full h-full object-cover object-center img-hd ${
              idx === activeSceneIndex ? 'opacity-60' : 'opacity-0'
            }`}
            style={{
              transform:
                idx === activeSceneIndex && isPlaying
                  ? 'scale(1.06) translate3d(-0.6%, -0.3%, 0)'
                  : 'scale(1.01)',
              transition: 'opacity 1.15s cubic-bezier(0.22, 1, 0.36, 1), transform 5.8s ease-out'
            }}
          />
        ))}

        {/* Directional Text-Zone Scrim + Crisp Atmospheric Rim (Zero Muddy Haze) */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#071426]/88 via-[#071426]/45 to-[#071426]/10"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#071426] via-transparent to-[#071426]/35"></div>
        <div className="absolute -top-28 -left-24 w-[520px] h-[520px] bg-[#C86D78]/18 rounded-full blur-[115px] pointer-events-none animate-glow-breathe"></div>
        <div className="absolute bottom-6 right-1/4 w-[540px] h-[540px] bg-[#12A9C9]/16 rounded-full blur-[120px] pointer-events-none animate-glow-breathe"></div>
      </div>

      {/* Signature Glass Redbird Logo Watermark */}
      <div
        className="absolute left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:right-14 top-1/2 -translate-y-1/2 w-[500px] md:w-[700px] lg:w-[820px] h-[380px] md:h-[520px] lg:h-[620px] z-0 pointer-events-none select-none animate-float-slow"
        style={{
          backgroundImage: `url(${LOGO_DARK_URL})`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
          backgroundSize: 'contain',
          opacity: 0.085,
          filter:
            'drop-shadow(0 0 60px rgba(200, 109, 120, 0.48)) drop-shadow(0 0 95px rgba(18, 169, 201, 0.36))'
        }}
        aria-hidden="true"
      />

      <div className="container mx-auto px-4 md:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Value Proposition */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7"
          >
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E4A0A5] mb-5">
              Global Garments Export &amp; Manufacturer · Dhaka, Bangladesh
            </p>

            <h1
              className="text-4xl sm:text-5xl xl:text-6xl font-extrabold text-white tracking-tight leading-[1.08] mb-6 font-display max-w-2xl drop-shadow-[0_4px_24px_rgba(7,20,38,0.85)]"
              style={{ textWrap: 'balance' }}
            >
              Export Surplus Stocklots &amp;{' '}
              <span className="bg-gradient-to-r from-[#E4A0A5] via-[#D98282] to-[#12A9C9] bg-clip-text text-transparent">
                Precision Apparel
              </span>{' '}
              Manufacturing.
            </h1>

            <p className="text-base md:text-lg text-slate-100 mb-6 leading-relaxed max-w-xl drop-shadow-[0_2px_12px_rgba(7,20,38,0.85)]">
              Redbird International supplies international importers with compliant, de-tagged export surplus stocklots,
              cancel-order mill consignments, and vertical OEM/ODM garment production—audited to AQL 1.5 standards.
            </p>

            <p className="text-xs font-semibold text-[#E4A0A5] mb-8 tracking-widest uppercase">
              {BRAND_SLOGAN}
            </p>

            <div className="flex flex-col sm:flex-row gap-4 mb-12">
              <button
                onClick={() => {
                  if (onOpenInquiry) {
                    onOpenInquiry();
                  } else {
                    const el = document.getElementById('inquiry');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className="px-7 py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-gradient-to-r from-[#C86D78] via-[#b85662] to-[#142A50] hover:brightness-110 border border-[#E4A0A5]/45 shadow-xl shadow-[#C86D78]/30 transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 text-center"
              >
                Initiate Buyer Inquiry
              </button>
              <a
                href="#products"
                className="px-7 py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-[#102647]/80 hover:bg-[#142A50] border border-white/15 hover:border-[#12A9C9]/55 backdrop-blur-md transition-all duration-300 text-center"
              >
                Explore Stock Catalog
              </a>
            </div>

            {/* Verified Export Rigor Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-7 border-t border-white/[0.12]">
              <div>
                <p className="text-2xl font-extrabold text-white font-mono tabular-nums">50M+</p>
                <p className="text-[11px] uppercase tracking-wider text-slate-300 font-medium mt-1">Units Exported</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#D98282] font-mono tabular-nums">AQL 1.5</p>
                <p className="text-[11px] uppercase tracking-wider text-slate-300 font-medium mt-1">Audit Standard</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#12A9C9] font-mono tabular-nums">42+</p>
                <p className="text-[11px] uppercase tracking-wider text-slate-300 font-medium mt-1">Export Markets</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#E99A26] font-mono tabular-nums">100%</p>
                <p className="text-[11px] uppercase tracking-wider text-slate-300 font-medium mt-1">OEM Compliant</p>
              </div>
            </div>
          </motion.div>

          {/* Right Column: Cinematic Ultra-HD Operational Reel Viewport */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 relative"
          >
            {/* Subtle Specular Ambient Rim */}
            <div className="absolute -inset-3 rounded-[30px] bg-gradient-to-tr from-[#C86D78]/32 via-transparent to-[#12A9C9]/32 blur-2xl opacity-75 pointer-events-none animate-glow-breathe"></div>

            <div className="relative rounded-3xl overflow-hidden glass-panel ring-1 ring-inset ring-white/20 shadow-[0_32px_72px_-12px_rgba(0,0,0,0.85)]">
              {/* High-Resolution Video-Style Viewport Frame */}
              <div className="relative h-72 sm:h-80 lg:h-[420px] overflow-hidden bg-[#071426]">
                {COVER_REEL_SCENES.map((scene, idx) => (
                  <img
                    key={scene.id}
                    src={scene.image}
                    alt={scene.title}
                    className={`absolute inset-0 w-full h-full object-cover img-hd transition-opacity duration-[950ms] ease-out ${
                      idx === activeSceneIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
                    }`}
                    style={{
                      transform:
                        idx === activeSceneIndex
                          ? isPlaying
                            ? `scale(${1.0 + (progress / 100) * 0.065}) translate3d(${-(progress / 100) * 1.1}%, ${-(progress / 100) * 0.5}%, 0)`
                            : 'scale(1.015)'
                          : 'scale(1)'
                    }}
                  />
                ))}

                {/* Clean Localized Edge Feathering Only (Subject Center Remains 100% Unobscured) */}
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#071426]/92 via-[#071426]/40 to-transparent pointer-events-none"></div>
                <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#071426]/45 to-transparent pointer-events-none"></div>

                {/* Top Editorial Bar + Fullscreen Theater & Playback Controls */}
                <div className="absolute top-4 left-5 right-5 flex items-center justify-between z-10">
                  <span className="text-[11px] font-mono font-bold text-[#12A9C9] uppercase tracking-wider drop-shadow-[0_1px_6px_rgba(7,20,38,0.95)]">
                    0{activeSceneIndex + 1} / 0{COVER_REEL_SCENES.length} · {currentScene.metric}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsFullscreenReel(true)}
                      className="px-2.5 h-8 rounded-full bg-[#071426]/75 hover:bg-[#12A9C9] hover:text-[#071426] text-white border border-white/20 flex items-center justify-center text-[10px] font-bold uppercase tracking-wider transition-all duration-200 backdrop-blur-md"
                      title="Expand High-Resolution Showcase"
                    >
                      Fullscreen ⛶
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPlaying(!isPlaying)}
                      className="w-8 h-8 rounded-full bg-[#071426]/75 hover:bg-[#C86D78] text-white border border-white/20 flex items-center justify-center text-xs transition-all duration-200 backdrop-blur-md"
                      title={isPlaying ? 'Pause Motion Reel' : 'Play Motion Reel'}
                      aria-label={isPlaying ? 'Pause Motion Reel' : 'Play Motion Reel'}
                    >
                      {isPlaying ? '❚❚' : '▶'}
                    </button>
                  </div>
                </div>

                {/* Bottom Caption & Progress Bar */}
                <div className="absolute bottom-0 inset-x-0 p-5 z-10">
                  <h3 className="text-base sm:text-lg font-bold text-white font-display leading-snug drop-shadow">
                    {currentScene.title}
                  </h3>
                  <p className="text-xs text-slate-200 mt-1 line-clamp-1">{currentScene.subtitle}</p>

                  <div className="mt-3.5 h-1 w-full bg-white/20 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#C86D78] via-[#E4A0A5] to-[#12A9C9] transition-all duration-100"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Scene Selector Strip */}
              <div className="grid grid-cols-4 divide-x divide-white/[0.06] bg-[#071426]/95 border-t border-white/[0.08]">
                {COVER_REEL_SCENES.map((scene, idx) => (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => {
                      setActiveSceneIndex(idx);
                      setProgress(0);
                    }}
                    className={`py-3 px-2 text-center transition-colors ${
                      idx === activeSceneIndex
                        ? 'bg-[#142A50] text-white'
                        : 'text-slate-400 hover:text-white hover:bg-[#102647]/50'
                    }`}
                  >
                    <span className="block text-[10px] font-mono text-[#D98282] font-bold">0{idx + 1}</span>
                    <span className="block text-[10px] font-semibold truncate mt-0.5">
                      {scene.id === 'export-hub'
                        ? 'Export Hub'
                        : scene.id === 'collection'
                        ? 'Showroom'
                        : scene.id === 'manufacturing'
                        ? 'Production'
                        : 'Textiles'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Fullscreen High-Resolution Operational Theater Modal */}
      <AnimatePresence>
        {isFullscreenReel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#040B16]/95 backdrop-blur-xl flex flex-col justify-between p-4 md:p-8"
          >
            <div className="flex items-center justify-between gap-4 max-w-6xl mx-auto w-full">
              <div>
                <p className="text-[11px] font-mono font-bold text-[#12A9C9] uppercase tracking-widest">
                  Redbird International · High-Resolution Operations Reel ({activeSceneIndex + 1}/{COVER_REEL_SCENES.length})
                </p>
                <h3 className="text-lg md:text-2xl font-bold text-white font-display">{currentScene.title}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="px-4 py-2 rounded-xl bg-[#142A50] hover:bg-[#1c396b] text-white text-xs font-bold border border-white/15"
                >
                  {isPlaying ? 'Pause' : 'Play'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsFullscreenReel(false)}
                  className="px-4 py-2 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] text-white text-xs font-bold"
                >
                  Close ✕
                </button>
              </div>
            </div>

            <div className="relative flex-1 max-w-6xl mx-auto w-full my-4 rounded-2xl overflow-hidden border border-white/15 bg-[#071426] shadow-2xl">
              <img
                src={currentScene.image}
                alt={currentScene.title}
                className="w-full h-full object-contain md:object-cover img-hd transition-transform duration-700"
              />
              <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-[#071426]/95 via-[#071426]/55 to-transparent">
                <p className="text-sm md:text-base text-slate-100">{currentScene.subtitle}</p>
                <div className="mt-3 h-1 w-full bg-white/20 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#C86D78] via-[#E4A0A5] to-[#12A9C9]"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-6xl mx-auto w-full">
              {COVER_REEL_SCENES.map((scene, idx) => (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => {
                    setActiveSceneIndex(idx);
                    setProgress(0);
                  }}
                  className={`p-3 rounded-xl text-left border transition-all ${
                    idx === activeSceneIndex
                      ? 'bg-[#142A50] border-[#12A9C9] text-white'
                      : 'bg-[#102647]/60 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <span className="font-mono text-[10px] text-[#D98282] font-bold block">SCENE 0{idx + 1}</span>
                  <span className="text-xs font-bold truncate block mt-0.5">{scene.title}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default Hero;
