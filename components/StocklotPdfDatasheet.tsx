import React from 'react';
import {
  COMPANY_NAME,
  COMPANY_ADDRESS,
  PORT_GATEWAY,
  COMPANY_EMAIL,
  COMPANY_PHONE,
  LOGO_LIGHT_URL,
  BRAND_SLOGAN
} from '../constants';
import { Product } from '../types';
import { DEFAULT_FX_RATES, SUPPORTED_CURRENCIES, TradeCurrency } from '../lib/currency';
import SecurityWatermarkLayer from './SecurityWatermarkLayer';

export interface StocklotPdfDatasheetProps {
  mode: 'single' | 'category';
  product?: Product | null;
  categoryName?: string;
  categoryProducts?: Product[];
  qrCodeDataUrl?: string;
  serialNumber?: string;
  dateStr?: string;
  currency?: TradeCurrency;
  rates?: Record<TradeCurrency, number>;
}

export const StocklotPdfDatasheet: React.FC<StocklotPdfDatasheetProps> = ({
  mode,
  product,
  categoryName = 'Knitwear & T-Shirts',
  categoryProducts = [],
  qrCodeDataUrl,
  serialNumber,
  dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
  currency: currencyProp,
  rates = DEFAULT_FX_RATES
}) => {
  const currency: TradeCurrency = currencyProp || 'USD';
  const formatFx = (usdVal: number, target: TradeCurrency) => {
    const meta = SUPPORTED_CURRENCIES.find((c) => c.code === target) || SUPPORTED_CURRENCIES[0];
    const converted = (Number.isFinite(usdVal) ? usdVal : 0) * (rates[target] ?? 1);
    return `${meta.symbol}${converted.toLocaleString('en-US', {
      minimumFractionDigits: meta.decimals,
      maximumFractionDigits: meta.decimals
    })}`;
  };
  const effectiveSerial =
    serialNumber ||
    (mode === 'single'
      ? `RBI-SPEC-2026-${String(product?.id || 1).padStart(4, '0')}`
      : `RBI-CAT-2026-${categoryName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase()}`);

  const totalCategoryPieces = categoryProducts.reduce((sum, p) => sum + (p.availableQty || 0), 0);
  const minPrice = categoryProducts.length
    ? Math.min(...categoryProducts.map((p) => p.price || 0))
    : 0;
  const maxPrice = categoryProducts.length
    ? Math.max(...categoryProducts.map((p) => p.price || 0))
    : 0;

  return (
    <div className="a4-sheet bg-white text-slate-800 font-sans px-10 py-9 relative flex flex-col justify-between overflow-hidden">
      {/* Full-Page Diagonal Security Watermark & Perimeter Hairlines */}
      <SecurityWatermarkLayer serialId={effectiveSerial} />

      {/* Minimal Top Border Rule */}
      <div className="absolute top-0 inset-x-0 h-1.5 bg-[#071426] z-10" />

      <div className="relative z-10 flex-1 flex flex-col">
        {/* Clean Institutional Letterhead */}
        <div className="border-b border-slate-800 pb-4 mb-5">
          <div className="flex justify-between items-start gap-4">
            <div className="flex items-center gap-3.5">
              <img
                src={LOGO_LIGHT_URL}
                alt={COMPANY_NAME}
                className="h-14 w-auto object-contain shrink-0"
                onError={(e) => {
                  (e.currentTarget as HTMLElement).style.display = 'none';
                }}
              />
              <div>
                <h1 className="text-xl font-bold tracking-[0.08em] text-[#071426] font-seal uppercase">
                  {COMPANY_NAME}
                </h1>
                <p className="text-[9.5px] font-ledger font-semibold uppercase tracking-[0.2em] text-[#C86D78] mt-0.5">
                  Export Operations Directorate · Technical Sourcing Division
                </p>
                <p className="text-[9px] text-slate-500 mt-1">
                  {COMPANY_ADDRESS} · {PORT_GATEWAY}
                </p>
                <p className="text-[9px] text-slate-500 font-ledger">
                  Email: {COMPANY_EMAIL} · Tel: {COMPANY_PHONE}
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="inline-block p-1 bg-white border border-slate-400">
                {qrCodeDataUrl ? (
                  <img
                    src={qrCodeDataUrl}
                    alt="QR Verification"
                    className="w-16 h-16 object-contain"
                  />
                ) : (
                  <div className="w-16 h-16 bg-slate-50 flex items-center justify-center text-[8px] text-slate-400 font-ledger">
                    QR SEAL
                  </div>
                )}
              </div>
              <p className="text-[9px] font-ledger font-bold text-slate-800 mt-1">{effectiveSerial}</p>
              <p className="text-[8px] font-ledger text-slate-500">{dateStr}</p>
            </div>
          </div>
        </div>

        {/* Clean Minimal Document Title Line */}
        <div className="flex justify-between items-center border border-slate-300 bg-slate-50/70 px-4 py-2.5 mb-5">
          <div>
            <span className="text-[9px] font-ledger font-semibold uppercase tracking-[0.2em] text-slate-500 block">
              {mode === 'single'
                ? 'Official Stocklot Technical & Inspection Datasheet'
                : 'Garment Category Consolidated Sourcing Summary'}
            </span>
            <h2 className="text-base font-seal font-bold text-[#071426] tracking-wide mt-0.5">
              {mode === 'single'
                ? `${product?.brand || 'REDBIRD'} — ${product?.name || 'Garment Consignment'}`
                : `PORTFOLIO: ${categoryName.toUpperCase()} (${categoryProducts.length} VERIFIED LOTS)`}
            </h2>
          </div>
          <span className="px-2.5 py-1 border border-emerald-700 text-emerald-800 text-[9px] font-ledger font-bold uppercase tracking-wider">
            AQL 1.5 VERIFIED
          </span>
        </div>

      {mode === 'single' && product ? (
        /* ================= SINGLE STOCKLOT DATASHEET ================= */
        <div className="space-y-6">
          {/* Key Metric Highlights */}
          <div className="grid grid-cols-4 gap-3">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
                Total Available
              </span>
              <span className="text-base font-black text-[#071426] font-mono">
                {product.availableQty?.toLocaleString() || '10,000'} pcs
              </span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
                Indicative FOB ({currency})
              </span>
              <span className="text-base font-black text-[#12A9C9] font-mono">
                {formatFx(product.price || 4.5, currency)} / pc
              </span>
              {currency !== 'USD' && (
                <span className="block text-[8.5px] font-mono text-slate-500">
                  USD ${product.price?.toFixed(2) || '4.50'}
                </span>
              )}
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
                Minimum Order (MOQ)
              </span>
              <span className="text-base font-black text-[#071426] font-mono">
                {product.moq || 500} pcs
              </span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
                Fabric Weight
              </span>
              <span className="text-base font-black text-[#C86D78] font-mono">
                {product.gsm ? `${product.gsm} GSM` : '220 GSM'}
              </span>
            </div>
          </div>

          {/* Product Profile & Technical Specs */}
          <div className="grid grid-cols-2 gap-6">
            <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#071426] border-b border-slate-200 pb-1.5">
                Garment Profile &amp; Inventory Details
              </h3>
              <table className="w-full text-[11px] text-slate-700">
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-1 font-semibold text-slate-500 w-36">Lot Reference:</td>
                    <td className="py-1 font-mono font-bold text-slate-900">{effectiveSerial}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold text-slate-500">Division / Brand Line:</td>
                    <td className="py-1 font-bold text-[#C86D78]">{product.brand}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold text-slate-500">Category:</td>
                    <td className="py-1 font-medium">{product.category}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold text-slate-500">Garment Type:</td>
                    <td className="py-1 font-medium">{product.garmentType}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold text-slate-500">Origin Facility:</td>
                    <td className="py-1">{product.provenance || 'Dhaka Export Processing Zone'}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold text-slate-500">Export Packaging:</td>
                    <td className="py-1">{product.packaging || 'Polybag individual + 5-ply export carton'}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold text-slate-500">Labeling Status:</td>
                    <td className="py-1 text-emerald-700 font-semibold">De-tagged / Private Label Ready</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#071426] border-b border-slate-200 pb-1.5">
                Textile &amp; Mill Quality Parameters
              </h3>
              <table className="w-full text-[11px] text-slate-700">
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-1 font-semibold text-slate-500 w-36">Fabric Composition:</td>
                    <td className="py-1 font-bold text-slate-900">{product.fabricComposition || '100% Combed Compact Cotton'}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold text-slate-500">Weight &amp; Tolerance:</td>
                    <td className="py-1 font-mono">{product.gsm || 220} GSM (± 3% Mill Tolerance)</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold text-slate-500">Yarn Structure:</td>
                    <td className="py-1">26s/1 Combed Ring-Spun / Pre-Shrunk</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold text-slate-500">Color Fastness:</td>
                    <td className="py-1">ISO 105-C06 Grade 4-5 (Washing / Rubbing)</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold text-slate-500">Residual Shrinkage:</td>
                    <td className="py-1">&lt; 3.0% Length &amp; Width</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold text-slate-500">Inspection Protocol:</td>
                    <td className="py-1 font-semibold text-[#12A9C9]">AQL 1.5 Major / 2.5 Minor (ANSI/ASQ Z1.4)</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold text-slate-500">Safety &amp; Needles:</td>
                    <td className="py-1 font-semibold text-emerald-700">100% Ferrous Metal Detector Cleared</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Colorway & Swatch Breakdown */}
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#071426] mb-2.5">
              Approved Colorways &amp; Dye Assortment in Lot
            </h4>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((colorName, idx) => (
                <div
                  key={idx}
                  className="px-3 py-1.5 rounded bg-white border border-slate-300 text-[10px] font-semibold flex items-center gap-2 shadow-sm"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[#102647] border border-slate-400 shrink-0" />
                  <span>{colorName}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Multi-Currency Volume Pricing Schedule */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 flex justify-between items-center">
              <span className="text-xs font-bold uppercase tracking-wider text-[#071426]">
                Multi-Currency Volume Tier Pricing (FOB Chittagong)
              </span>
              <span className="text-[9.5px] font-mono text-slate-600">
                1 USD = €{rates.EUR.toFixed(3)} · £{rates.GBP.toFixed(3)} · ¥{rates.JPY.toFixed(1)}
              </span>
            </div>
            <table className="w-full text-[11px]">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                <tr>
                  <th className="py-2 px-3 text-left">ORDER TIER</th>
                  <th className="py-2 px-2 text-left">QTY SLAB</th>
                  <th className="py-2 px-2 text-right">USD ($)</th>
                  <th className="py-2 px-2 text-right">EUR (€)</th>
                  <th className="py-2 px-2 text-right">GBP (£)</th>
                  <th className="py-2 px-3 text-right">JPY (¥)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  { tier: 'Standard Lot Slicing', qty: `${product.moq || 500} - 1,999 pcs`, factor: 1 },
                  { tier: 'Commercial Consolidation (-5%)', qty: '2,000 - 4,999 pcs', factor: 0.95 },
                  { tier: 'Multi-Pallet Allocation (-10%)', qty: '5,000 - 9,999 pcs', factor: 0.9 },
                  { tier: 'Full Container FCL (-15%)', qty: '10,000+ pcs', factor: 0.85 }
                ].map((row, idx) => {
                  const unitUsd = (product.price || 4.5) * row.factor;
                  return (
                    <tr key={row.tier} className={idx === 3 ? 'bg-emerald-50/50' : idx % 2 === 1 ? 'bg-slate-50/50' : ''}>
                      <td className="py-2 px-3 font-semibold text-slate-800">{row.tier}</td>
                      <td className="py-2 px-2 font-mono">{row.qty}</td>
                      <td className="py-2 px-2 text-right font-mono font-bold text-slate-900">
                        {formatFx(unitUsd, 'USD')}
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-slate-700">
                        {formatFx(unitUsd, 'EUR')}
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-slate-700">
                        {formatFx(unitUsd, 'GBP')}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-emerald-700">
                        {formatFx(unitUsd, 'JPY')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ================= CATEGORY CONSOLIDATED SUMMARY ================= */
        <div className="space-y-6">
          {/* Category Metrics Summary */}
          <div className="grid grid-cols-4 gap-3">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
                Category
              </span>
              <span className="text-sm font-black text-[#071426] truncate block">
                {categoryName}
              </span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
                Staged Lots
              </span>
              <span className="text-base font-black text-[#071426] font-mono">
                {categoryProducts.length} Lots
              </span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
                Total Inventory
              </span>
              <span className="text-base font-black text-[#12A9C9] font-mono">
                {totalCategoryPieces.toLocaleString()} pcs
              </span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-center">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
                FOB Range ({currency})
              </span>
              <span className="text-sm font-black text-[#C86D78] font-mono">
                {formatFx(minPrice, currency)} - {formatFx(maxPrice, currency)}
              </span>
            </div>
          </div>

          {/* Consolidated Lots Table */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 flex justify-between items-center">
              <span className="text-xs font-bold uppercase tracking-wider text-[#071426]">
                Verified Available Lots in Category: {categoryName}
              </span>
              <span className="text-[10px] font-mono text-slate-500">
                Currency: {currency} · Staged for Immediate Shipping
              </span>
            </div>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                <tr>
                  <th className="py-2 px-3 text-left">LOT / ITEM NAME</th>
                  <th className="py-2 px-3 text-left">DIVISION</th>
                  <th className="py-2 px-3 text-left">FABRIC SPEC</th>
                  <th className="py-2 px-3 text-right">AVAILABLE</th>
                  <th className="py-2 px-3 text-center">MOQ</th>
                  <th className="py-2 px-3 text-right">FOB ({currency})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categoryProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3">
                      <p className="font-bold text-slate-900">{p.name}</p>
                      <p className="text-[10px] font-mono text-slate-500">ID #{p.id} · {p.garmentType}</p>
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-[#C86D78]">{p.brand}</td>
                    <td className="py-2.5 px-3 text-slate-700">
                      <p className="truncate max-w-[200px]">{p.fabricComposition || 'Cotton Blend'}</p>
                      <p className="text-[10px] font-mono text-slate-500">{p.gsm || 220} GSM</p>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                      {p.availableQty?.toLocaleString()} pcs
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-slate-700">
                      {p.moq || 500}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-[#12A9C9]">
                      {formatFx(p.price || 0, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Container Consolidation Guidelines */}
          <div className="grid grid-cols-2 gap-4 border border-slate-200 rounded-lg p-4 bg-slate-50">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#071426] mb-1.5">
                Container Consolidation Standards
              </h4>
              <ul className="text-[11px] text-slate-600 space-y-1 list-disc list-inside">
                <li>20ft FCL Capacity: Approx. 18,000 - 24,000 pcs (assorted knitwear)</li>
                <li>40ft High Cube (HQ): Approx. 40,000 - 55,000 pcs</li>
                <li>Stuffing Lead Time: Within 72 hours of Letter of Credit receipt</li>
                <li>Carton Barcoding: EAN-13 / UPC / ITF-14 compliant export marks</li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#071426] mb-1.5">
                Statutory Export Clearance Documents
              </h4>
              <ul className="text-[11px] text-slate-600 space-y-1 list-disc list-inside">
                <li>Bangladesh Bank EXP Form with AD Bank seal</li>
                <li>Commercial Export Invoice (3 Originals + 3 Copies)</li>
                <li>Certificate of Origin (EPB / BGMEA chamber endorsed)</li>
                <li>Full set Clean On-Board Ocean Bill of Lading (B/L)</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Compliance & Export Verification Guarantee Bar */}
      <div className="mt-6 pt-4 border-t border-slate-200 grid grid-cols-4 gap-2 text-center text-[10px] text-slate-600">
        <div className="border border-slate-200 rounded p-2 bg-slate-50">
          <p className="font-bold text-[#071426]">AQL 1.5 ACCREDITED</p>
          <p className="text-[9px] text-slate-500">ANSI / ASQ Inspection</p>
        </div>
        <div className="border border-slate-200 rounded p-2 bg-slate-50">
          <p className="font-bold text-[#071426]">100% NEEDLE DETECTED</p>
          <p className="text-[9px] text-slate-500">Conveyor Sensor Cleared</p>
        </div>
        <div className="border border-slate-200 rounded p-2 bg-slate-50">
          <p className="font-bold text-[#071426]">FOB / CIF COMPLIANT</p>
          <p className="text-[9px] text-slate-500">Incoterms 2020 Standard</p>
        </div>
        <div className="border border-slate-200 rounded p-2 bg-slate-50">
          <p className="font-bold text-[#071426]">BANGLADESH BANK EXP</p>
          <p className="text-[9px] text-slate-500">Permit Authorized</p>
        </div>
      </div>

      {/* Legal, Seal & Signature Block pinned to bottom of A4 sheet */}
      <div className="mt-auto pt-6 border-t border-slate-300 relative z-10">
        <div className="flex justify-between items-end gap-4">
          <div className="space-y-1 text-[9.5px] text-slate-500 max-w-sm">
            <p className="font-seal font-bold text-slate-800 uppercase tracking-wider">
              Redbird International Export Directorate
            </p>
            <p>
              This technical datasheet constitutes an official product specification sheet issued by
              Redbird International. Staged stock quantities are subject to prior sale and confirmed upon
              proforma invoice issuance.
            </p>
            <p className="font-ledger text-[8.5px] text-slate-400">
              QR Serial: {effectiveSerial} · Verify: https://redbird-international.com/verify?doc={effectiveSerial}
            </p>
          </div>

          <div className="flex gap-8 text-center shrink-0">
            <div>
              <div className="w-32 border-b border-slate-500 mb-1 h-9 flex items-end justify-center">
                <span className="font-editorial italic text-slate-700 text-sm">M. H. Chowdhury</span>
              </div>
              <p className="font-seal text-[9px] font-bold uppercase text-slate-800">Head of Quality Control</p>
              <p className="text-[8px] text-slate-500">AQL &amp; Lab Inspection Desk</p>
            </div>

            <div>
              <div className="w-32 border-b border-slate-500 mb-1 h-9 flex items-end justify-center">
                <span className="font-editorial italic text-slate-700 text-sm">K. R. Ahmed</span>
              </div>
              <p className="font-seal text-[9px] font-bold uppercase text-slate-800">Export Directorate</p>
              <p className="text-[8px] text-slate-500">Redbird International, Dhaka</p>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-2 border-t border-slate-200 flex justify-between text-[8px] font-ledger text-slate-400 uppercase tracking-wider">
          <span>{BRAND_SLOGAN}</span>
          <span>A4 Verified Specification Sheet · Security Watermarked</span>
          <span>Serial: {effectiveSerial}</span>
        </div>
      </div>
      </div>
    </div>
  );
};

export default StocklotPdfDatasheet;
