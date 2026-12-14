import React, { useState, useMemo, useEffect, useRef, Suspense, lazy } from 'react';
import { PRODUCTS } from '../constants';
import ReviewSection from './ReviewSection';
import { Product, Review } from '../types';
import { calculateDynamicPrice } from '../lib/pricing';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../src/firebase';
import { collection, getDocs, addDoc, query, limit } from 'firebase/firestore';
import { COLOR_HEX_MAP } from '../lib/swatchColors';
import StocklotPdfDatasheet from './StocklotPdfDatasheet';
import { exportElementToA4Pdf, generateVerificationQr } from '../lib/pdfExport';
import { SUPPORTED_CURRENCIES, useCurrency } from '../lib/currency';
import macroFabricImg from '../src/assets/images/macro_fabric_weave_1797184053371.jpg';

const FabricSwatch3D = lazy(() => import('./FabricSwatch3D'));

interface ProductsProps {
  onOpenInquiry?: (stockName?: string) => void;
}

const ProductCarousel: React.FC<{ images: string[]; brand: string }> = ({ images, brand }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const nextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  return (
    <div className="relative h-72 overflow-hidden group/carousel bg-[#071426]">
      {images.map((img, idx) => (
        <div
          key={idx}
          className={`absolute inset-0 transition-all duration-700 ease-in-out ${
            idx === currentIndex 
              ? 'opacity-100 scale-100 z-10' 
              : 'opacity-0 scale-105 z-0 pointer-events-none'
          }`}
        >
          <img
            src={img}
            alt={`${brand} stock view ${idx + 1}`}
            className="w-full h-full object-cover img-hd transition-transform duration-700 ease-out group-hover/carousel:scale-108"
            loading="lazy"
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = 'none';
            }}
          />
        </div>
      ))}

      <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#071426]/85 via-[#071426]/25 to-transparent z-10 pointer-events-none"></div>

      {images.length > 1 && (
        <>
          <button 
            onClick={prevImage}
            className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-[#071426]/80 text-white flex items-center justify-center opacity-0 group-hover/carousel:opacity-100 transition-opacity border border-white/20 hover:bg-[#C86D78]"
            aria-label="Previous image"
          >
            ‹
          </button>
          <button 
            onClick={nextImage}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-[#071426]/80 text-white flex items-center justify-center opacity-0 group-hover/carousel:opacity-100 transition-opacity border border-white/20 hover:bg-[#C86D78]"
            aria-label="Next image"
          >
            ›
          </button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex gap-1.5">
            {images.map((_, idx) => (
              <span
                key={idx}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  idx === currentIndex ? 'bg-[#C86D78] w-4' : 'bg-white/40'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

const Products: React.FC<ProductsProps> = ({ onOpenInquiry }) => {
  const {
    currency,
    setCurrency,
    rates,
    sourceLabel,
    lastUpdated,
    isRefreshing,
    refreshRates,
    formatCurrency
  } = useCurrency();

  const [allProducts, setAllProducts] = useState<Product[]>(PRODUCTS);
  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [modalVisualMode, setModalVisualMode] = useState<'photo' | 'swatch3d'>('photo');
  const [studioProductId, setStudioProductId] = useState<number>(PRODUCTS[0].id);
  const [studioColorName, setStudioColorName] = useState<string>(PRODUCTS[0].colors[0] || 'Midnight Navy');
  const [showCatalogSwatchLab, setShowCatalogSwatchLab] = useState<boolean>(true);
  const [estimateQty, setEstimateQty] = useState(500);
  const [estimateVariant, setEstimateVariant] = useState<string>('');

  // PDF Datasheet Generator State
  const pdfPrintRef = useRef<HTMLDivElement>(null);
  const [exportingPdfId, setExportingPdfId] = useState<number | null>(null);
  const [isExportingCategoryPdf, setIsExportingCategoryPdf] = useState<boolean>(false);
  const [pdfDatasheetMode, setPdfDatasheetMode] = useState<'single' | 'category'>('single');
  const [pdfDatasheetProduct, setPdfDatasheetProduct] = useState<Product | null>(null);
  const [pdfDatasheetCategory, setPdfDatasheetCategory] = useState<string>('Knitwear & T-Shirts');
  const [pdfDatasheetQrUrl, setPdfDatasheetQrUrl] = useState<string>('');
  const [pdfDownloadNotice, setPdfDownloadNotice] = useState<string | null>(null);

  // Load reviews from Firestore
  useEffect(() => {
    if (!db) return;
    const loadReviews = async () => {
      try {
        const snap = await getDocs(query(collection(db, 'reviews'), limit(50)));
        const dbReviews: Review[] = snap.docs.map(d => ({
          ...d.data(),
          id: d.id,
        } as Review));
        if (dbReviews.length > 0) {
          setAllProducts(prev => prev.map(p => {
            const productReviews = dbReviews.filter(r => r.productId === p.id);
            if (productReviews.length === 0) return p;
            const existingIds = new Set((p.reviews || []).map(r => r.id));
            const newOnes = productReviews.filter(r => !existingIds.has(r.id));
            return {
              ...p,
              reviews: [...(p.reviews || []), ...newOnes]
            };
          }));
        }
      } catch (err) {
        console.warn('Could not load reviews from Firestore:', err);
      }
    };
    loadReviews();
  }, []);

  useEffect(() => {
    if (selectedProduct) {
      setEstimateQty(selectedProduct.moq || 500);
      setEstimateVariant(selectedProduct.colors[0] || '');
    }
  }, [selectedProduct]);

  const studioProduct = useMemo(() => {
    return allProducts.find((p) => p.id === studioProductId) || allProducts[0] || PRODUCTS[0];
  }, [allProducts, studioProductId]);

  const openCatalog3DSwatch = (product: Product, color?: string) => {
    setStudioProductId(product.id);
    setStudioColorName(color || product.colors[0] || 'Midnight Navy');
    setShowCatalogSwatchLab(true);
    const el = document.getElementById('fabric-swatch-studio');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const estimatedPrice = useMemo(() => {
    if (!selectedProduct) return 0;
    return calculateDynamicPrice(selectedProduct, estimateQty, estimateVariant);
  }, [selectedProduct, estimateQty, estimateVariant]);

  const brands = useMemo(() => {
    return ['All', ...new Set(allProducts.map(p => p.brand))];
  }, [allProducts]);

  const categories = useMemo(() => {
    return ['All', ...new Set(allProducts.map(p => p.category))];
  }, [allProducts]);

  const filteredProducts = useMemo(() => {
    return allProducts.filter(product => {
      const brandMatch = selectedBrand === 'All' || product.brand === selectedBrand;
      const categoryMatch = selectedCategory === 'All' || product.category === selectedCategory;
      const searchMatch = !searchTerm.trim() || 
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        product.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.garmentType.toLowerCase().includes(searchTerm.toLowerCase());
      return brandMatch && categoryMatch && searchMatch;
    });
  }, [selectedBrand, selectedCategory, searchTerm, allProducts]);

  const handleDownloadProductDatasheet = async (prod: Product) => {
    setExportingPdfId(prod.id);
    setPdfDatasheetMode('single');
    setPdfDatasheetProduct(prod);

    try {
      const verifyUrl = `https://redbird-international.com/verify?doc=RBI-SPEC-2026-${String(prod.id).padStart(4, '0')}`;
      const qrUrl = await generateVerificationQr(verifyUrl);
      setPdfDatasheetQrUrl(qrUrl);

      // Allow DOM to render the printable datasheet
      await new Promise((r) => setTimeout(r, 220));

      if (pdfPrintRef.current) {
        const cleanName = prod.name.replace(/[^a-zA-Z0-9]/g, '-').replace(/-+/g, '-');
        const filename = `Redbird-Stocklot-Datasheet-${cleanName}.pdf`;
        await exportElementToA4Pdf(pdfPrintRef.current, filename);
        setPdfDownloadNotice(`Official A4 PDF Datasheet generated for ${prod.name}`);
        setTimeout(() => setPdfDownloadNotice(null), 4000);
      }
    } catch (err) {
      console.warn('PDF datasheet export error:', err);
    } finally {
      setExportingPdfId(null);
    }
  };

  const handleDownloadCategoryDatasheet = async (cat: string) => {
    setIsExportingCategoryPdf(true);
    setPdfDatasheetMode('category');
    setPdfDatasheetCategory(cat);

    try {
      const verifyUrl = `https://redbird-international.com/verify?doc=RBI-CAT-2026-${cat.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase()}`;
      const qrUrl = await generateVerificationQr(verifyUrl);
      setPdfDatasheetQrUrl(qrUrl);

      // Allow DOM to render the printable datasheet
      await new Promise((r) => setTimeout(r, 220));

      if (pdfPrintRef.current) {
        const cleanCat = cat.replace(/[^a-zA-Z0-9]/g, '-').replace(/-+/g, '-');
        const filename = `Redbird-Category-Summary-${cleanCat}.pdf`;
        await exportElementToA4Pdf(pdfPrintRef.current, filename);
        setPdfDownloadNotice(`Consolidated A4 Category Summary PDF generated for ${cat}`);
        setTimeout(() => setPdfDownloadNotice(null), 4000);
      }
    } catch (err) {
      console.warn('Category summary PDF export error:', err);
    } finally {
      setIsExportingCategoryPdf(false);
    }
  };

  const handleAddReview = (newReviewData: Omit<Review, 'id' | 'date'>) => {
    const newReview: Review = {
      ...newReviewData,
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString()
    };

    setAllProducts(prev => prev.map(p => {
      if (p.id === newReviewData.productId) {
        return {
          ...p,
          reviews: [...(p.reviews || []), newReview]
        };
      }
      return p;
    }));

    if (selectedProduct && selectedProduct.id === newReviewData.productId) {
      setSelectedProduct(prev => prev ? {
        ...prev,
        reviews: [...(prev.reviews || []), newReview]
      } : null);
    }

    if (db) {
      addDoc(collection(db, 'reviews'), newReview).catch(err => {
        console.warn('Could not save review to Firestore:', err);
      });
    }
  };

  return (
    <section id="products" className="py-28 bg-[#071426] relative overflow-hidden border-t border-white/[0.05]">
      <div className="container mx-auto px-4 md:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 border-b border-white/[0.08] pb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D98282] mb-3">
              Export Stocklots &amp; OEM Catalog
            </p>
            <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight leading-tight font-display">
              Live Verified Export Inventories.
            </h2>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <p className="text-slate-400 text-sm md:text-base max-w-md leading-relaxed">
              Neutral, de-tagged, and private-label ready warehouse stock staged for immediate container consolidation.
            </p>
            <button
              type="button"
              onClick={() => handleDownloadCategoryDatasheet(selectedCategory)}
              disabled={isExportingCategoryPdf}
              className="px-4 py-2.5 rounded-xl bg-[#142A50] hover:bg-[#102647] text-[#12A9C9] hover:text-white border border-[#12A9C9]/40 text-xs font-bold uppercase tracking-wider transition-all shadow-lg flex items-center gap-2 shrink-0 self-start sm:self-auto"
            >
              {isExportingCategoryPdf ? (
                <span className="animate-pulse">Building PDF...</span>
              ) : (
                <>
                  <span>📄</span>
                  <span>Export {selectedCategory === 'All' ? 'Catalog' : selectedCategory} PDF</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Floating Download Toast Notice */}
        {pdfDownloadNotice && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs font-bold flex items-center justify-between shadow-xl">
            <div className="flex items-center gap-2">
              <span className="text-base">✓</span>
              <span>{pdfDownloadNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setPdfDownloadNotice(null)}
              className="text-white/70 hover:text-white"
            >
              ✕
            </button>
          </div>
        )}

        {/* Filter Controls Bar */}
        <div className="p-4 md:p-6 rounded-2xl glass-panel mb-8 space-y-4">
          
          {/* Row 1: Garment Category Filter Tabs */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none w-full md:w-auto">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1">Category:</span>
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setSelectedCategory(c)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    selectedCategory === c
                      ? 'bg-[#12A9C9] text-[#071426] font-bold shadow-md shadow-[#12A9C9]/30'
                      : 'bg-[#071426]/70 text-slate-300 hover:bg-[#142A50] hover:text-white border border-white/5'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleDownloadCategoryDatasheet(selectedCategory)}
              disabled={isExportingCategoryPdf}
              className="px-3.5 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-[#102647] hover:bg-[#142A50] text-[#12A9C9] border border-[#12A9C9]/35 hover:border-[#12A9C9] transition-all flex items-center gap-1.5 shrink-0"
              title={`Download official PDF summary datasheet for ${selectedCategory}`}
            >
              {isExportingCategoryPdf ? (
                <span className="animate-pulse">Building PDF...</span>
              ) : (
                <>
                  <span>📄</span>
                  <span>Download Category Summary (PDF)</span>
                </>
              )}
            </button>
          </div>

          {/* Row 2: Production Division Filter & Search */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0 scrollbar-none">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1">Division:</span>
              {brands.map((b) => (
                <button
                  key={b}
                  onClick={() => setSelectedBrand(b)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    selectedBrand === b
                      ? 'bg-[#C86D78] text-white shadow-md shadow-[#C86D78]/30 font-bold'
                      : 'bg-[#071426]/70 text-slate-300 hover:bg-[#142A50] hover:text-white border border-white/5'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowCatalogSwatchLab((prev) => !prev)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all whitespace-nowrap ${
                  showCatalogSwatchLab
                    ? 'bg-[#12A9C9]/15 text-[#12A9C9] border-[#12A9C9]/45'
                    : 'bg-[#102647] text-slate-200 border-white/10 hover:border-[#12A9C9]/40'
                }`}
              >
                {showCatalogSwatchLab ? 'Hide 3D Fabric Lab' : 'Open 3D Fabric Lab'}
              </button>

              {/* Search Bar */}
              <div className="relative shrink-0 w-full lg:w-64">
                <input
                  type="text"
                  placeholder="Search by division, category, or lot..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#C86D78] transition-colors"
                />
                {searchTerm && (
                  <button 
                    onClick={() => setSearchTerm('')} 
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Row 3: Live Trade Currency & FX Spot Conversion Strip */}
          <div className="pt-3 border-t border-white/[0.06] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                Trade Currency:
              </span>
              {SUPPORTED_CURRENCIES.map((c) => {
                const active = currency === c.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setCurrency(c.code)}
                    className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all border ${
                      active
                        ? 'bg-[#12A9C9] text-[#071426] border-[#12A9C9] shadow-md shadow-[#12A9C9]/25'
                        : 'bg-[#071426]/80 text-slate-300 border-white/10 hover:text-white hover:border-white/25'
                    }`}
                  >
                    {c.symbol} {c.code}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-300">
              <span className="text-slate-400">
                Spot FX ({sourceLabel} · {lastUpdated}):
              </span>
              <span>
                1 USD = <strong className="text-white">€{rates.EUR.toFixed(4)}</strong> ·{' '}
                <strong className="text-white">£{rates.GBP.toFixed(4)}</strong> ·{' '}
                <strong className="text-white">¥{rates.JPY.toFixed(2)}</strong>
              </span>
              <button
                type="button"
                onClick={refreshRates}
                disabled={isRefreshing}
                className="px-2.5 py-1 rounded-lg bg-[#071426] hover:bg-[#142A50] text-[#12A9C9] border border-[#12A9C9]/30 font-sans font-bold text-[10px] transition-colors"
              >
                {isRefreshing ? 'Syncing...' : '↻ Refresh FX'}
              </button>
            </div>
          </div>
        </div>

        {/* Interactive 3D Fabric Texture & Dye Swatch Studio */}
        {showCatalogSwatchLab && studioProduct && (
          <div
            id="fabric-swatch-studio"
            className="mb-12 rounded-2xl border border-[#12A9C9]/30 bg-[#0A182E] p-4 md:p-6 shadow-2xl space-y-4"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-4">
                <img
                  src={macroFabricImg}
                  alt="Macro Combed Cotton Twill & French Terry Weave"
                  className="hidden sm:block w-14 h-14 rounded-xl object-cover img-hd border border-white/15 shrink-0"
                />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#12A9C9]">
                    Interactive 3D Mill Texture &amp; Colorway Inspector
                  </p>
                  <h3 className="text-xl md:text-2xl font-bold text-white font-display mt-1">
                    3D Fabric Weave &amp; Dye Swatch Lab
                  </h3>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadProductDatasheet(studioProduct)}
                  disabled={exportingPdfId === studioProduct.id}
                  className="px-3.5 py-2 rounded-xl bg-[#142A50] hover:bg-[#102647] text-[#12A9C9] hover:text-white border border-[#12A9C9]/30 text-xs font-bold flex items-center gap-1.5 transition-all"
                  title="Download PDF Datasheet for active 3D swatch product"
                >
                  {exportingPdfId === studioProduct.id ? (
                    <span className="animate-pulse">Building PDF...</span>
                  ) : (
                    <>
                      <span>📄</span>
                      <span>PDF Datasheet</span>
                    </>
                  )}
                </button>

                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 ml-2">
                  Select Export Lot:
                </label>
                <select
                  value={studioProduct.id}
                  onChange={(e) => {
                    const next = allProducts.find((p) => p.id === Number(e.target.value));
                    if (next) {
                      setStudioProductId(next.id);
                      setStudioColorName(next.colors[0] || 'Midnight Navy');
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#071426] border border-white/15 text-xs font-semibold text-white focus:outline-none focus:border-[#12A9C9]"
                >
                  {allProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.brand} — {p.name} ({p.gsm || 220} GSM)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <Suspense
              fallback={
                <div className="h-[360px] rounded-2xl bg-[#071426] border border-white/10 flex items-center justify-center text-xs font-mono text-[#12A9C9]">
                  Initializing 3D Mill Texture Engine...
                </div>
              }
            >
              <FabricSwatch3D
                product={studioProduct}
                initialColorName={studioColorName}
                onColorSelect={(colorName) => setStudioColorName(colorName)}
                onInquireWithSwatch={(summary) => {
                  if (onOpenInquiry) {
                    onOpenInquiry(summary);
                  } else {
                    const el = document.getElementById('inquiry');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
              />
            </Suspense>
          </div>
        )}

        {/* Products Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredProducts.map((product) => {
            return (
              <div 
                key={product.id}
                className="rounded-2xl glass-card overflow-hidden flex flex-col group"
              >
                {/* Visual Carousel */}
                <ProductCarousel images={product.images} brand={product.brand} />

                {/* Content Body */}
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Unboxed Metadata Header */}
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                      <span className="font-bold text-[#E4A0A5] uppercase tracking-wider">{product.brand}</span>
                      <span>·</span>
                      <span>{product.category}</span>
                      <span>·</span>
                      <span className="text-[#12A9C9] font-mono">{product.availableQty?.toLocaleString()} pcs</span>
                    </div>

                    <h3 className="text-xl font-bold text-white mb-2 group-hover:text-[#D98282] transition-colors font-display">
                      {product.name}
                    </h3>

                    <p className="text-xs text-slate-400 mb-4 line-clamp-2">
                      {product.fabricComposition || '100% Export Quality Cotton'} · {product.gsm ? `${product.gsm} GSM` : 'Standard Weight'}
                    </p>

                    {/* Interactive Swatch Color Dots */}
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">Swatches:</span>
                        {product.colors.map((cName) => (
                          <button
                            key={cName}
                            type="button"
                            onClick={() => openCatalog3DSwatch(product, cName)}
                            title={`Inspect ${cName} in 3D Fabric Lab`}
                            className="w-4 h-4 rounded border border-white/30 hover:scale-125 transition-transform"
                            style={{ backgroundColor: COLOR_HEX_MAP[cName] || '#142A50' }}
                            aria-label={`Inspect ${cName} fabric in 3D`}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => openCatalog3DSwatch(product)}
                        className="text-[10px] font-bold uppercase tracking-wider text-[#12A9C9] hover:text-white transition-colors"
                      >
                        3D Fabric View ↗
                      </button>
                    </div>

                    {/* Stock specs summary */}
                    <div className="space-y-1.5 py-3 border-y border-white/[0.06] mb-5 text-xs text-slate-300">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Min Order Qty:</span>
                        <span className="font-mono font-bold text-white">{product.moq || 500} pcs</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Packaging:</span>
                        <span className="text-slate-200 truncate max-w-[180px]">{product.packaging || 'Polybag + Carton'}</span>
                      </div>
                      <div className="flex justify-between items-baseline">
                        <span className="text-slate-400">Indicative Rate:</span>
                        <div className="text-right">
                          <span className="font-mono font-bold text-[#12A9C9]">
                            {formatCurrency(product.price || 0)} / pc
                          </span>
                          {currency !== 'USD' && (
                            <span className="block text-[10px] font-mono text-slate-400">
                              (${product.price?.toFixed(2)} USD base)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="flex flex-col gap-2 pt-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setModalVisualMode('photo');
                          setSelectedProduct(product);
                        }}
                        className="flex-1 py-2 rounded-lg bg-[#071426] hover:bg-[#142A50] text-slate-200 text-xs font-bold border border-white/10 transition-all text-center"
                      >
                        Specs &amp; 3D
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => handleDownloadProductDatasheet(product)}
                        disabled={exportingPdfId === product.id}
                        className="px-3 py-2 rounded-lg bg-[#102647] hover:bg-[#142A50] text-[#12A9C9] hover:text-white text-xs font-bold border border-[#12A9C9]/30 transition-all flex items-center gap-1.5 shrink-0"
                        title="Download Official A4 PDF Technical Datasheet"
                      >
                        {exportingPdfId === product.id ? (
                          <span className="animate-pulse">Building PDF...</span>
                        ) : (
                          <>
                            <span>📄</span>
                            <span>PDF Datasheet</span>
                          </>
                        )}
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        if (onOpenInquiry) {
                          onOpenInquiry(`${product.brand} - ${product.name}`);
                        } else {
                          const el = document.getElementById('inquiry');
                          if (el) el.scrollIntoView({ behavior: 'smooth' });
                        }
                      }}
                      className="w-full py-2.5 rounded-lg bg-[#C86D78] hover:bg-[#d97c88] text-white text-xs font-bold transition-all shadow-md active:scale-95 text-center"
                    >
                      Inquire Lot
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      </div>

      {/* Product Detail Modal */}
      <AnimatePresence>
        {selectedProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl bg-[#071426] border border-[#C86D78]/30 shadow-2xl p-6 md:p-10 text-slate-100"
            >
              <div className="flex justify-between items-start mb-6 border-b border-white/[0.08] pb-4">
                <div>
                  <span className="text-xs font-bold text-[#C86D78] uppercase tracking-wider">{selectedProduct.brand}</span>
                  <h3 className="text-2xl md:text-3xl font-bold text-white font-display mt-1">{selectedProduct.name}</h3>
                </div>
                <button 
                  onClick={() => setSelectedProduct(null)}
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-sm"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                {/* Visual Mode Switcher: Lot Image vs 3D Fabric Swatch Lab */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setModalVisualMode('photo')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                        modalVisualMode === 'photo'
                          ? 'bg-[#C86D78] text-white border-[#C86D78]'
                          : 'bg-[#102647] text-slate-300 border-white/10 hover:text-white'
                      }`}
                    >
                      Lot Reference Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalVisualMode('swatch3d')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                        modalVisualMode === 'swatch3d'
                          ? 'bg-[#12A9C9] text-[#071426] border-[#12A9C9]'
                          : 'bg-[#102647] text-slate-300 border-white/10 hover:text-white'
                      }`}
                    >
                      Interactive 3D Fabric &amp; Color Swatch
                    </button>
                  </div>

                  {modalVisualMode === 'photo' ? (
                    <div className="rounded-2xl overflow-hidden border border-white/10 h-72 md:h-[400px]">
                      <img 
                        src={selectedProduct.images[0]} 
                        alt={selectedProduct.name}
                        className="w-full h-full object-cover" 
                      />
                    </div>
                  ) : (
                    <Suspense
                      fallback={
                        <div className="h-[380px] md:h-[400px] rounded-2xl bg-[#071426] border border-white/10 flex items-center justify-center text-xs font-mono text-[#12A9C9]">
                          Initializing 3D Swatch...
                        </div>
                      }
                    >
                      <FabricSwatch3D
                        product={selectedProduct}
                        initialColorName={estimateVariant || selectedProduct.colors[0]}
                        onColorSelect={(colorName) => setEstimateVariant(colorName)}
                        heightClass="h-[380px] md:h-[400px]"
                      />
                    </Suspense>
                  )}
                </div>

                {/* Specs */}
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-[#102647]/50 border border-white/5 space-y-2 text-xs">
                    <p className="font-bold text-[#E4A0A5] uppercase">Technical Specifications</p>
                    <p><strong className="text-slate-400">Fabric Composition:</strong> {selectedProduct.fabricComposition || '100% Combed Cotton'}</p>
                    <p><strong className="text-slate-400">Fabric Weight:</strong> {selectedProduct.gsm ? `${selectedProduct.gsm} GSM` : 'Standard'}</p>
                    <p><strong className="text-slate-400">Available Stock:</strong> {selectedProduct.availableQty?.toLocaleString()} pcs</p>
                    <p><strong className="text-slate-400">MOQ:</strong> {selectedProduct.moq} pcs</p>
                    <p><strong className="text-slate-400">Packaging:</strong> {selectedProduct.packaging}</p>
                    <p><strong className="text-slate-400">Provenance:</strong> {selectedProduct.provenance}</p>
                  </div>

                  {/* Dynamic Multi-Currency Pricing Estimator */}
                  <div className="p-4 rounded-xl bg-[#102647]/70 border border-[#C86D78]/25 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-white uppercase tracking-wider">Volume Quote Calculator</p>
                      <div className="flex items-center gap-1">
                        {SUPPORTED_CURRENCIES.map((c) => (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => setCurrency(c.code)}
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border transition-colors ${
                              currency === c.code
                                ? 'bg-[#12A9C9] text-[#071426] border-[#12A9C9]'
                                : 'bg-[#071426] text-slate-300 border-white/10 hover:text-white'
                            }`}
                          >
                            {c.code}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Order Quantity (pcs)</label>
                        <input
                          type="number"
                          value={estimateQty}
                          onChange={(e) => setEstimateQty(Math.max(100, parseInt(e.target.value) || 100))}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-xs text-white font-mono"
                        />
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Est. Rate ({currency})</span>
                        <span className="text-lg font-bold font-mono text-[#12A9C9]">
                          {formatCurrency(estimatedPrice)}/pc
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-slate-300">
                        Total Indicative FOB:{' '}
                        <strong className="text-white">{formatCurrency(estimatedPrice * estimateQty, currency, { showCode: true })}</strong>
                      </span>
                      {currency !== 'USD' && (
                        <span className="text-slate-400">
                          (USD ${(estimatedPrice * estimateQty).toLocaleString(undefined, { maximumFractionDigits: 2 })})
                        </span>
                      )}
                    </div>

                    {/* Multi-Currency International Trade Volume Pricing Table */}
                    <div className="pt-2 border-t border-white/10 overflow-x-auto">
                      <table className="w-full text-[11px] font-mono">
                        <thead>
                          <tr className="text-slate-400 border-b border-white/10 text-[10px]">
                            <th className="py-1.5 pr-2 text-left font-sans">Tier Qty</th>
                            <th className="py-1.5 px-1.5 text-right">USD ($)</th>
                            <th className="py-1.5 px-1.5 text-right">EUR (€)</th>
                            <th className="py-1.5 px-1.5 text-right">GBP (£)</th>
                            <th className="py-1.5 pl-1.5 text-right">JPY (¥)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06]">
                          {[
                            { label: `${selectedProduct.moq || 500}–1.9k`, factor: 1 },
                            { label: '2k–4.9k (-5%)', factor: 0.95 },
                            { label: '5k–9.9k (-10%)', factor: 0.9 },
                            { label: '10k+ FCL (-15%)', factor: 0.85 }
                          ].map((tier) => {
                            const tierUsd = (selectedProduct.price || 4.5) * tier.factor;
                            return (
                              <tr key={tier.label} className="hover:bg-white/[0.03]">
                                <td className="py-1.5 pr-2 font-sans text-slate-200 whitespace-nowrap">{tier.label}</td>
                                <td className={`py-1.5 px-1.5 text-right ${currency === 'USD' ? 'text-[#12A9C9] font-bold' : 'text-slate-300'}`}>
                                  {formatCurrency(tierUsd, 'USD')}
                                </td>
                                <td className={`py-1.5 px-1.5 text-right ${currency === 'EUR' ? 'text-[#12A9C9] font-bold' : 'text-slate-300'}`}>
                                  {formatCurrency(tierUsd, 'EUR')}
                                </td>
                                <td className={`py-1.5 px-1.5 text-right ${currency === 'GBP' ? 'text-[#12A9C9] font-bold' : 'text-slate-300'}`}>
                                  {formatCurrency(tierUsd, 'GBP')}
                                </td>
                                <td className={`py-1.5 pl-1.5 text-right ${currency === 'JPY' ? 'text-[#12A9C9] font-bold' : 'text-slate-300'}`}>
                                  {formatCurrency(tierUsd, 'JPY')}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Modal Action Buttons: Download PDF & Lock Volume */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadProductDatasheet(selectedProduct)}
                      disabled={exportingPdfId === selectedProduct.id}
                      className="py-3.5 rounded-xl bg-[#142A50] hover:bg-[#102647] text-[#12A9C9] hover:text-white font-bold text-xs uppercase tracking-wider border border-[#12A9C9]/40 flex items-center justify-center gap-2 transition-all shadow-md"
                    >
                      {exportingPdfId === selectedProduct.id ? (
                        <span className="animate-pulse">Building PDF...</span>
                      ) : (
                        <>
                          <span>📄</span>
                          <span>Download PDF Datasheet</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        const name = `${selectedProduct.brand} - ${selectedProduct.name} (${estimateQty} pcs)`;
                        setSelectedProduct(null);
                        if (onOpenInquiry) {
                          onOpenInquiry(name);
                        } else {
                          const el = document.getElementById('inquiry');
                          if (el) el.scrollIntoView({ behavior: 'smooth' });
                        }
                      }}
                      className="py-3.5 rounded-xl bg-gradient-to-r from-[#C86D78] to-[#12A9C9] text-white font-bold text-xs uppercase tracking-wider shadow-lg hover:opacity-95"
                    >
                      Lock Inquiry for this Volume
                    </button>
                  </div>
                </div>
              </div>

              {/* Reviews Section */}
              <div className="pt-6 border-t border-white/[0.08]">
                <ReviewSection 
                  productId={selectedProduct.id} 
                  reviews={selectedProduct.reviews || []} 
                  onAddReview={handleAddReview}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Hidden Off-Screen Container for A4 PDF Datasheet Rendering */}
      <div
        style={{
          position: 'fixed',
          left: '-9999px',
          top: 0,
          zIndex: -100,
          pointerEvents: 'none'
        }}
        aria-hidden="true"
      >
        <div ref={pdfPrintRef}>
          <StocklotPdfDatasheet
            mode={pdfDatasheetMode}
            product={pdfDatasheetProduct}
            categoryName={pdfDatasheetCategory}
            categoryProducts={
              pdfDatasheetCategory === 'All'
                ? allProducts
                : allProducts.filter((p) => p.category === pdfDatasheetCategory)
            }
            qrCodeDataUrl={pdfDatasheetQrUrl}
            currency={currency}
            rates={rates}
          />
        </div>
      </div>
    </section>
  );
};

export default Products;
