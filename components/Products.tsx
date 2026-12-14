import React, { useState, useMemo, useEffect, useRef } from 'react';
import { PRODUCTS } from '../constants';
import ReviewSection from './ReviewSection';
import { Product, Review } from '../types';
import { calculateDynamicPrice } from '../lib/pricing';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../src/firebase';
import { collection, getDocs, addDoc } from 'firebase/firestore';
import FabricSwatch3D, { COLOR_HEX_MAP } from './FabricSwatch3D';
import macroFabricImg from '../src/assets/images/macro_fabric_weave_1797184053371.jpg';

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
  const [allProducts, setAllProducts] = useState<Product[]>(PRODUCTS);
  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showSuggestions, setShowSuggestions] = useState<boolean>(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [modalVisualMode, setModalVisualMode] = useState<'photo' | 'swatch3d'>('photo');
  const [studioProductId, setStudioProductId] = useState<number>(PRODUCTS[0].id);
  const [studioColorName, setStudioColorName] = useState<string>(PRODUCTS[0].colors[0] || 'Midnight Navy');
  const [showCatalogSwatchLab, setShowCatalogSwatchLab] = useState<boolean>(true);
  const [estimateQty, setEstimateQty] = useState(500);
  const [estimateVariant, setEstimateVariant] = useState<string>('');

  // Load reviews from Firestore
  useEffect(() => {
    if (!db) return;
    const loadReviews = async () => {
      try {
        const snap = await getDocs(collection(db, 'reviews'));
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
    const list = ['All', ...new Set(allProducts.map(p => p.brand))];
    return list;
  }, [allProducts]);

  const categories = useMemo(() => {
    const list = ['All', ...new Set(allProducts.map(p => p.category))];
    return list;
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
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-16 border-b border-white/[0.08] pb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D98282] mb-3">
              Export Stocklots &amp; OEM Catalog
            </p>
            <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight leading-tight font-display">
              Live Verified Export Inventories.
            </h2>
          </div>
          <p className="text-slate-400 text-sm md:text-base max-w-md leading-relaxed">
            Neutral, de-tagged, and private-label ready warehouse stock staged for immediate container consolidation.
          </p>
        </div>

        {/* Filter Controls Bar */}
        <div className="p-4 md:p-6 rounded-2xl glass-panel mb-8 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          
          {/* Production Division Filter */}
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
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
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
          </div>
        )}

        {/* Products Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredProducts.map((product) => {
            const avgRating = (product.reviews && product.reviews.length > 0)
              ? (product.reviews.reduce((acc, r) => acc + r.rating, 0) / product.reviews.length).toFixed(1)
              : null;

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
                      <div className="flex justify-between">
                        <span className="text-slate-400">Indicative Rate:</span>
                        <span className="font-mono font-bold text-[#12A9C9]">${product.price?.toFixed(2)} / pc</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      onClick={() => {
                        setModalVisualMode('photo');
                        setSelectedProduct(product);
                      }}
                      className="flex-1 py-2.5 rounded-lg bg-[#071426] hover:bg-[#142A50] text-slate-200 text-xs font-bold border border-white/10 transition-all text-center"
                    >
                      Specifications &amp; 3D
                    </button>
                    
                    <button
                      onClick={() => {
                        if (onOpenInquiry) {
                          onOpenInquiry(`${product.brand} - ${product.name}`);
                        } else {
                          const el = document.getElementById('inquiry');
                          if (el) el.scrollIntoView({ behavior: 'smooth' });
                        }
                      }}
                      className="px-4 py-2.5 rounded-lg bg-[#C86D78] hover:bg-[#d97c88] text-white text-xs font-bold transition-all shadow-md active:scale-95 whitespace-nowrap"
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
                    <FabricSwatch3D
                      product={selectedProduct}
                      initialColorName={estimateVariant || selectedProduct.colors[0]}
                      onColorSelect={(colorName) => setEstimateVariant(colorName)}
                      heightClass="h-[380px] md:h-[400px]"
                    />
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

                  {/* Dynamic Pricing Estimator */}
                  <div className="p-4 rounded-xl bg-[#102647]/70 border border-[#C86D78]/25">
                    <p className="text-xs font-bold text-white uppercase tracking-wider mb-2">Volume Quote Calculator</p>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="flex-1">
                        <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Order Quantity (pcs)</label>
                        <input
                          type="number"
                          value={estimateQty}
                          onChange={(e) => setEstimateQty(Math.max(100, parseInt(e.target.value) || 100))}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/15 text-xs text-white"
                        />
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Est. Rate</span>
                        <span className="text-lg font-bold font-mono text-[#12A9C9]">${estimatedPrice.toFixed(2)}/pc</span>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-400">Total Indicative FOB: ${(estimatedPrice * estimateQty).toLocaleString()}</p>
                  </div>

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
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#C86D78] to-[#12A9C9] text-white font-bold text-xs uppercase tracking-wider shadow-lg hover:opacity-95"
                  >
                    Lock Inquiry for this Volume
                  </button>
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
    </section>
  );
};

export default Products;
