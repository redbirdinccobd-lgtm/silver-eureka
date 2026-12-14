import React from 'react';
import {
  COMPANY_ADDRESS,
  COMPANY_EMAIL,
  COMPANY_NAME,
  COMPANY_PHONE,
  FACTORY_ADDRESS,
  LOGO_LIGHT_URL
} from '../../constants';
import {
  DocumentType,
  Employee,
  InvoiceItem,
  OrderProfile,
  VerifiedDocument
} from '../../types';
import {
  computeConsignmentTotals,
  DOC_BRAND_THEMES,
  DOC_TITLES
} from '../../lib/pdfExport';
import SecurityWatermarkLayer from '../SecurityWatermarkLayer';

export interface PrintableDocumentProps {
  docType: DocumentType;
  generatedDoc: VerifiedDocument | null;
  qrCodeUrl: string;
  clientName: string;
  clientCompany: string;
  clientAddress: string;
  clientCountry: string;
  buyerEmail?: string;
  buyerPhone?: string;
  buyerTaxId?: string;
  consigneeNotifyParty?: string;
  lcIssuingBank?: string;
  swiftCode?: string;
  incoterms: string;
  portOfLoading: string;
  portOfDischarge: string;
  carrier: string;
  vesselName: string;
  blNumber?: string;
  etdDate?: string;
  paymentTerms: string;
  delegatePassport?: string;
  visitPurpose?: string;
  visitDates?: string;
  // Unified Banking, Payment Release & EXP Filing Props
  expNumber?: string;
  lcNumber?: string;
  advisingBankName?: string;
  advisingBankBranch?: string;
  beneficiaryAccountNo?: string;
  ercNumber?: string;
  binNumber?: string;
  releaseReference?: string;
  remittanceAmountUsd?: number;
  enclosedDocsChecklist?: string[];
  items: InvoiceItem[];
  amountPaid?: number;
  notes?: string;
  includeInternalCosting?: boolean;
  activeOrderRef?: OrderProfile | null;
  activeHrEmployee?: Employee | null;
}

const DEFAULT_ENCLOSED_DOCS = [
  'Commercial Export Invoice (3 Originals + 3 Copies)',
  'Detailed Packing & Weight List (Net/Gross KG)',
  'Full Set Clean On-Board Ocean Bill of Lading',
  'Bangladesh Bank EXP Form (Original + Duplicate)',
  'Certificate of Origin (EPB / BGMEA)',
  'AQL 1.5 Pre-Shipment Quality Certificate'
];

const PrintableA4Documents: React.FC<PrintableDocumentProps> = ({
  docType,
  generatedDoc,
  qrCodeUrl,
  clientName,
  clientCompany,
  clientAddress,
  clientCountry,
  buyerEmail,
  buyerPhone,
  buyerTaxId,
  consigneeNotifyParty,
  lcIssuingBank,
  swiftCode,
  incoterms,
  portOfLoading,
  portOfDischarge,
  carrier,
  vesselName,
  blNumber,
  etdDate,
  paymentTerms,
  delegatePassport,
  visitPurpose,
  visitDates,
  expNumber,
  lcNumber,
  advisingBankName,
  advisingBankBranch,
  beneficiaryAccountNo,
  ercNumber,
  binNumber,
  releaseReference,
  remittanceAmountUsd,
  enclosedDocsChecklist,
  items,
  amountPaid,
  notes,
  includeInternalCosting,
  activeOrderRef,
  activeHrEmployee
}) => {
  const effectivePaid = amountPaid ?? activeOrderRef?.amountPaid ?? 0;
  const totals = computeConsignmentTotals(items, effectivePaid);
  const paymentProgress =
    totals.grandTotal > 0 ? Math.min(100, Math.round((totals.amountPaid / totals.grandTotal) * 100)) : 0;

  const theme = DOC_BRAND_THEMES[docType] || DOC_BRAND_THEMES.commercial_invoice;
  const docTitle = DOC_TITLES[docType] || 'OFFICIAL EXPORT DOCUMENT';
  const docId = generatedDoc?.id || `${theme.prefix}-DRAFT`;
  const docDate =
    generatedDoc?.date ||
    new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const effectiveQr = qrCodeUrl || generatedDoc?.qrCodeDataUrl || '';

  const factoryCost = activeOrderRef?.factoryCost ?? 0;
  const freightCost = activeOrderRef?.freightInsuranceCost ?? 0;
  const netMargin = totals.grandTotal - factoryCost - freightCost;
  const netMarginPct = totals.grandTotal > 0 ? (netMargin / totals.grandTotal) * 100 : 0;

  const effectiveExpNo = expNumber || 'BB-EXP-2026-084912';
  const effectiveLcNo = lcNumber || 'LC-UK-884102-LON';
  const effectiveAdvisingBank = advisingBankName || 'Eastern Bank PLC (Foreign Exchange AD Branch)';
  const effectiveAdvisingBranch = advisingBankBranch || 'Gulshan Avenue Principal Branch, Dhaka-1212';
  const effectiveBeneficiaryAcct = beneficiaryAccountNo || '104-107-0048291-ERQ';
  const effectiveErc = ercNumber || 'ERC-26032419-DHAKA';
  const effectiveBin = binNumber || 'BIN-004829104-0102';
  const effectiveReleaseRef = releaseReference || `PRC-${docId}`;
  const effectiveReleaseAmt = remittanceAmountUsd ?? (totals.balanceDue > 0 ? totals.balanceDue : totals.grandTotal);
  const enclosedList =
    enclosedDocsChecklist && enclosedDocsChecklist.length > 0 ? enclosedDocsChecklist : DEFAULT_ENCLOSED_DOCS;

  const uniqueHsCodes = Array.from(
    new Set(items.map((it) => it.hsCode).filter((h): h is string => Boolean(h && h.trim())))
  );
  const hsSummary = uniqueHsCodes.length > 0 ? uniqueHsCodes.join(' / ') : '6109.10.00 / 6105.10.00 / 6203.42.00';

  return (
    <div className="a4-sheet bg-white text-slate-900 relative overflow-hidden font-sans flex flex-col justify-between">
      {/* Full-Page Security Watermark & Fine Perimeter Border */}
      <SecurityWatermarkLayer serialId={docId} />

      {/* Subtle Minimal Top Rule */}
      <div
        className="h-1.5 w-full relative z-10"
        style={{ backgroundColor: theme.primaryHex }}
      />

      <div className="px-10 py-8 flex-1 flex flex-col relative z-10">
        {/* Clean, Authoritative Verified Document Masthead */}
        <div
          className="flex justify-between items-start pb-4 mb-5 gap-4 border-b"
          style={{ borderColor: theme.borderHex }}
        >
          <div className="flex items-start gap-3.5">
            <img src={LOGO_LIGHT_URL} alt="Redbird International" className="h-14 w-auto object-contain shrink-0" />
            <div>
              <p
                className="text-[8.5px] font-ledger font-semibold uppercase tracking-[0.24em] mb-0.5"
                style={{ color: theme.accentHex }}
              >
                {theme.badgeText}
              </p>
              <h2 className="font-seal font-bold text-lg tracking-[0.08em] text-slate-950 leading-none">
                {COMPANY_NAME.toUpperCase()}
              </h2>
              <p className="text-[9.5px] font-semibold text-slate-600 uppercase tracking-[0.18em] mt-1">
                GLOBAL GARMENTS EXPORT &amp; MANUFACTURER
              </p>
              <p className="text-[9.5px] text-slate-500 mt-1 max-w-sm leading-snug">
                {COMPANY_ADDRESS} · {FACTORY_ADDRESS}
              </p>
              <p className="text-[9.5px] text-slate-500 font-ledger mt-0.5">
                Tel: {COMPANY_PHONE} · {COMPANY_EMAIL}
              </p>
            </div>
          </div>

          <div className="text-right shrink-0 max-w-[275px]">
            <p className="text-[8.5px] font-ledger uppercase tracking-[0.2em] text-slate-500 mb-0.5">
              OFFICIAL VERIFIED RECORD
            </p>
            <h1
              className="font-seal font-bold text-[13.5px] uppercase tracking-[0.06em] leading-snug pb-1 border-b inline-block"
              style={{ color: theme.primaryHex, borderColor: theme.accentHex }}
            >
              {docTitle}
            </h1>
            <p className="font-editorial italic text-[12px] text-slate-600 leading-tight mt-1 mb-1.5">
              {theme.subHeader}
            </p>
            <div className="space-y-0.5 font-ledger text-[9.5px]">
              <p className="font-bold text-[11px]" style={{ color: theme.primaryHex }}>
                SERIAL: {docId}
              </p>
              <p className="text-slate-500">Issued: {docDate}</p>
              {activeOrderRef?.id && (
                <p className="text-slate-700 font-medium">
                  Order Ref: {activeOrderRef.id} · Buyer: {activeOrderRef.buyerProfileId}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* MODE 1: HR ATTESTATION LETTER */}
        {docType === 'hr_letter' && activeHrEmployee ? (
          <div className="space-y-6 text-xs leading-relaxed text-slate-800 relative z-10 mb-10">
            <p className="font-editorial text-xl font-bold text-slate-900 border-b border-slate-200 pb-2">
              Employment &amp; Compensation Attestation Certificate
            </p>
            <p>
              This is to formally certify that <strong className="text-slate-950">{activeHrEmployee.fullName}</strong>{' '}
              (Employee ID: <span className="font-mono font-bold">{activeHrEmployee.employeeId}</span>, National ID/Passport:{' '}
              <span className="font-mono">{activeHrEmployee.nidOrPassport || 'On File'}</span>) is a confirmed full-time executive at{' '}
              <strong>Redbird International</strong>, serving as <strong>{activeHrEmployee.designation}</strong> in the{' '}
              <strong>{activeHrEmployee.department}</strong> department since <strong>{activeHrEmployee.joiningDate}</strong>.
            </p>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 font-mono space-y-1">
              <p><strong>Basic Monthly Salary:</strong> {activeHrEmployee.currency} {activeHrEmployee.basicSalary.toLocaleString()}</p>
              <p><strong>Total Allowances:</strong> {activeHrEmployee.currency} {(activeHrEmployee.houseRentAllowance + activeHrEmployee.medicalAllowance + activeHrEmployee.conveyanceAllowance).toLocaleString()}</p>
              <p><strong>Net Monthly Compensation:</strong> {activeHrEmployee.currency} {(activeHrEmployee.basicSalary + activeHrEmployee.houseRentAllowance + activeHrEmployee.medicalAllowance + activeHrEmployee.conveyanceAllowance - activeHrEmployee.taxDeduction).toLocaleString()}</p>
              <p><strong>Employment Status:</strong> {activeHrEmployee.status.toUpperCase()}</p>
            </div>
            <p>
              This official certificate is issued upon request for banking, visa, or institutional verification purposes and can be validated immediately by scanning the QR authenticity code below.
            </p>
          </div>
        ) : docType === 'buyer_profile_summary' ? (
          /* MODE 2: BUYER PROFILE SUMMARY PDF */
          <div className="space-y-5 text-xs relative z-10 mb-8">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-300 flex flex-wrap justify-between items-center gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  REGISTERED INTERNATIONAL BUYER ENTITY
                </p>
                <h3 className="text-2xl font-editorial font-bold text-slate-950 leading-tight mt-0.5">
                  {clientCompany}
                </h3>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Jurisdiction: <strong className="text-slate-900">{clientCountry || 'International'}</strong>
                  {buyerTaxId ? ` · EORI / Tax Reg: ${buyerTaxId}` : ''}
                </p>
              </div>
              <div className="text-right font-mono space-y-1">
                <span className="inline-block px-2.5 py-1 rounded bg-slate-900 text-white text-[10px] font-bold uppercase">
                  PROFILE: {activeOrderRef?.buyerProfileId || 'RBI-BUY-ACTIVE'}
                </span>
                {activeOrderRef?.stage && (
                  <p className="text-[10px] font-bold text-[#0f7e96]">
                    STAGE: {activeOrderRef.stage.toUpperCase()}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-5">
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-1.5">
                <p className="text-[10px] font-bold text-[#C86D78] uppercase tracking-wider border-b border-slate-200 pb-1 mb-1.5">
                  1. Corporate &amp; Consignee Dossier
                </p>
                <p><strong className="text-slate-600">Primary Contact:</strong> <span className="text-slate-950 font-semibold">{clientName || 'Authorized Signatory'}</span></p>
                {buyerEmail && <p><strong className="text-slate-600">Official Email:</strong> <span className="font-mono text-slate-800">{buyerEmail}</span></p>}
                {buyerPhone && <p><strong className="text-slate-600">Telephone / Direct:</strong> <span className="font-mono text-slate-800">{buyerPhone}</span></p>}
                <p><strong className="text-slate-600">Billing Address:</strong> <span className="text-slate-800">{clientAddress}</span></p>
                <p><strong className="text-slate-600">Consignee / Notify:</strong> <span className="text-slate-800">{consigneeNotifyParty || clientCompany}</span></p>
                <p><strong className="text-slate-600">Tax / VAT / EORI:</strong> <span className="font-mono text-slate-900">{buyerTaxId || 'Pending Filing'}</span></p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-1.5">
                <p className="text-[10px] font-bold text-[#0f7e96] uppercase tracking-wider border-b border-slate-200 pb-1 mb-1.5">
                  2. Banking, Credit &amp; Logistics Route
                </p>
                <p><strong className="text-slate-600">L/C Issuing Bank:</strong> <span className="text-slate-950 font-semibold">{lcIssuingBank || 'Direct T/T Remittance'}</span></p>
                <p><strong className="text-slate-600">SWIFT / BIC Code:</strong> <span className="font-mono text-slate-900">{swiftCode || 'On File'}</span></p>
                <p><strong className="text-slate-600">L/C · EXP Ref:</strong> <span className="font-mono text-slate-900">{effectiveLcNo} · {effectiveExpNo}</span></p>
                <p><strong className="text-slate-600">Payment Terms:</strong> <span className="text-slate-800">{paymentTerms}</span></p>
                <p><strong className="text-slate-600">Shipping Corridor:</strong> <span className="text-slate-800">{portOfLoading} → {portOfDischarge || 'TBD'}</span></p>
                <p>
                  <strong className="text-slate-600">Carrier / B/L:</strong>{' '}
                  <span className="font-mono text-slate-900">
                    {vesselName || carrier}
                    {blNumber ? ` · B/L ${blNumber}` : ''}
                  </span>
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-300 bg-slate-50 space-y-3">
              <div className="flex justify-between items-center border-b border-slate-200 pb-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                  3. Commercial Settlement &amp; Cargo Weight Summary (USD / KG)
                </p>
                <span className="font-mono text-[10px] font-bold text-slate-700">
                  Settlement Ratio: {paymentProgress}%
                </span>
              </div>

              <div className="grid grid-cols-4 gap-3 font-mono">
                <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                  <span className="text-[9px] text-slate-500 uppercase block">Contract Order Value</span>
                  <span className="text-sm font-extrabold text-slate-950">${totals.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                  <span className="text-[9px] text-slate-500 uppercase block">Settled / Paid To Date</span>
                  <span className="text-sm font-extrabold text-emerald-700">${totals.amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                  <span className="text-[9px] text-slate-500 uppercase block">Receivable Balance Due</span>
                  <span className="text-sm font-extrabold text-amber-700">${totals.balanceDue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                  <span className="text-[9px] text-slate-500 uppercase block">Garments &amp; Weight</span>
                  <span className="text-xs font-extrabold text-slate-900 block">{totals.totalPieces.toLocaleString()} pcs</span>
                  <span className="text-[9px] text-slate-500">{totals.totalNetKg} Net / {totals.totalGrossKg} Gross KG</span>
                </div>
              </div>

              {includeInternalCosting && activeOrderRef && (
                <div className="pt-2 border-t border-slate-200 grid grid-cols-3 gap-3 font-mono text-[11px] text-slate-700">
                  <div>Factory Cost: <strong>${factoryCost.toLocaleString()}</strong></div>
                  <div>Freight &amp; Insurance: <strong>${freightCost.toLocaleString()}</strong></div>
                  <div>Net Margin: <strong className="text-emerald-700">${netMargin.toLocaleString()} ({netMarginPct.toFixed(1)}%)</strong></div>
                </div>
              )}
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-2">
                4. Active Garment Consignment Breakdown
              </p>
              <table className="w-full text-[11px] border border-slate-200">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="py-2 px-2 text-left font-bold">#</th>
                    <th className="py-2 px-2 text-left font-bold">GARMENT DESCRIPTION &amp; SPEC</th>
                    <th className="py-2 px-2 text-center font-bold">CTNS</th>
                    <th className="py-2 px-2 text-center font-bold">NET KG</th>
                    <th className="py-2 px-2 text-center font-bold">GROSS KG</th>
                    <th className="py-2 px-2 text-center font-bold">QTY (PCS)</th>
                    <th className="py-2 px-2 text-right font-bold">VALUE (USD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {items.map((item, idx) => (
                    <tr key={idx} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                      <td className="py-2 px-2 font-mono text-slate-500">{String(idx + 1).padStart(2, '0')}</td>
                      <td className="py-2 px-2">
                        <span className="font-semibold text-slate-900 block">{item.name}</span>
                        {(item.hsCode || item.styleRef) && (
                          <span className="font-mono text-[9px] text-slate-500">
                            {item.styleRef ? `Style: ${item.styleRef} ` : ''}
                            {item.hsCode ? `· HS: ${item.hsCode}` : ''}
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-2 text-center font-mono">{item.cartons || 0}</td>
                      <td className="py-2 px-2 text-center font-mono">{item.netWeightKg || 0}</td>
                      <td className="py-2 px-2 text-center font-mono">{item.grossWeightKg || 0}</td>
                      <td className="py-2 px-2 text-center font-mono font-bold">{item.quantity.toLocaleString()}</td>
                      <td className="py-2 px-2 text-right font-mono font-bold">${(item.quantity * item.unitPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : docType === 'bank_application' ? (
          /* MODE 3A: BANK NEGOTIATION & L/C FORWARDING APPLICATION */
          <div className="space-y-5 text-xs relative z-10 mb-8">
            <div className="p-4 rounded-xl border border-amber-300/70 bg-amber-50/40 flex justify-between items-start gap-4">
              <div className="space-y-0.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">TO: THE MANAGER · TRADE FINANCE &amp; FOREIGN EXCHANGE DIVISION</p>
                <p className="text-base font-editorial font-bold text-slate-950">{effectiveAdvisingBank}</p>
                <p className="text-slate-700">{effectiveAdvisingBranch}</p>
              </div>
              <div className="text-right font-mono text-[10px] space-y-0.5">
                <p><strong>ERC No:</strong> {effectiveErc}</p>
                <p><strong>BIN / VAT:</strong> {effectiveBin}</p>
                <p><strong>Beneficiary Acct:</strong> {effectiveBeneficiaryAcct}</p>
              </div>
            </div>

            <div className="space-y-2 leading-relaxed text-slate-800">
              <p className="font-editorial text-lg font-bold text-slate-950">
                Subject: Application for Negotiation / Collection of Export Documents Under L/C Ref #{effectiveLcNo} for USD ${totals.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p>
                Dear Sir / Madam, please find enclosed herewith the complete set of original export negotiation documents drawn under irrevocable Documentary Credit / Contract reference <strong>{effectiveLcNo}</strong> issued by <strong>{lcIssuingBank || 'Buyer Issuing Bank'}</strong> (SWIFT: <span className="font-mono font-bold">{swiftCode || 'ON FILE'}</span>) on account of <strong>{clientCompany}, {clientCountry}</strong>.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1 font-mono text-[11px]">
                <p className="font-sans text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Shipment &amp; Cargo Declaration</p>
                <p><strong>EXP Permit No:</strong> {effectiveExpNo}</p>
                <p><strong>Bill of Lading:</strong> {blNumber || 'MAEU-BD-ON-FILE'}</p>
                <p><strong>Vessel / Route:</strong> {vesselName} ({portOfLoading} → {portOfDischarge})</p>
                <p><strong>Volume &amp; Weight:</strong> {totals.totalPieces.toLocaleString()} pcs · {totals.totalCartons} ctns · {totals.totalNetKg} Net / {totals.totalGrossKg} Gross KG</p>
                <p><strong>HS Classification:</strong> {hsSummary}</p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800 mb-1">Enclosed Trade Documents Checklist</p>
                <ul className="space-y-1 text-[11px] text-slate-800">
                  {enclosedList.map((docName, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <span className="font-mono font-bold text-emerald-700">[✓]</span>
                      <span>{docName}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-300 bg-slate-50 flex justify-between items-center font-mono text-[11px]">
              <div>
                <span className="text-[9px] text-slate-500 uppercase block">Total Bill / Negotiation Value</span>
                <span className="text-base font-extrabold text-slate-950">USD ${totals.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="text-right">
                <span className="text-[9px] text-slate-500 uppercase block">Credit Proceeds Instruction</span>
                <span className="font-bold text-slate-800">Credit ERQ / FCA &amp; BDT Proceeds to Acct {effectiveBeneficiaryAcct}</span>
              </div>
            </div>
          </div>
        ) : docType === 'payment_release' ? (
          /* MODE 3B: PAYMENT RELEASE & REMITTANCE AUTHORIZATION */
          <div className="space-y-5 text-xs relative z-10 mb-8">
            <div className="p-4 rounded-xl border border-emerald-300 bg-emerald-50/50 flex justify-between items-center gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">TREASURY REALIZATION &amp; REMITTANCE CLEARANCE ORDER</p>
                <h3 className="text-2xl font-editorial font-bold text-slate-950 mt-0.5">
                  Payment Release Ref: <span className="font-mono text-lg">{effectiveReleaseRef}</span>
                </h3>
                <p className="text-slate-700 mt-0.5">
                  AD Bank: <strong>{effectiveAdvisingBank}</strong> · Beneficiary Acct: <span className="font-mono font-bold">{effectiveBeneficiaryAcct}</span>
                </p>
              </div>
              <div className="text-right font-mono">
                <span className="text-[10px] text-emerald-700 uppercase font-bold block">Authorized Release Amount</span>
                <span className="text-xl font-extrabold text-emerald-900">
                  USD ${effectiveReleaseAmt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 font-mono">
              <div className="p-3 rounded-xl border border-slate-200 bg-white">
                <span className="text-[9px] text-slate-500 uppercase block">Contract / L/C Value</span>
                <span className="text-sm font-bold text-slate-950">${totals.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 bg-white">
                <span className="text-[9px] text-slate-500 uppercase block">Prior Realized / Paid</span>
                <span className="text-sm font-bold text-emerald-700">${totals.amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 bg-white">
                <span className="text-[9px] text-slate-500 uppercase block">Current Release Tranche</span>
                <span className="text-sm font-bold text-slate-950">${effectiveReleaseAmt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-[11px]">
              <p className="font-bold uppercase tracking-wider text-slate-700 text-[10px]">
                Remitter, Buyer &amp; Proceeds Allocation Breakdown
              </p>
              <div className="grid grid-cols-2 gap-3">
                <p><strong>Foreign Remitter / Buyer:</strong> {clientCompany} ({clientCountry})</p>
                <p><strong>Issuing / Remitting Bank:</strong> {lcIssuingBank} ({swiftCode})</p>
                <p><strong>Linked L/C &amp; EXP Ref:</strong> <span className="font-mono">{effectiveLcNo} / {effectiveExpNo}</span></p>
                <p><strong>B/L &amp; Cargo Manifest:</strong> <span className="font-mono">{blNumber || 'ON FILE'} ({totals.totalPieces.toLocaleString()} pcs · {totals.totalNetKg} Net KG)</span></p>
              </div>
            </div>

            <table className="w-full text-[11px] border border-slate-200">
              <thead>
                <tr className="bg-emerald-950 text-white">
                  <th className="py-2 px-3 text-left">PROCEEDS / SETTLEMENT HEAD</th>
                  <th className="py-2 px-3 text-left">ACCOUNT / REGISTRY REF</th>
                  <th className="py-2 px-3 text-right">ALLOCATION %</th>
                  <th className="py-2 px-3 text-right">AMOUNT (USD)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono">
                <tr>
                  <td className="py-2 px-3 font-sans font-semibold">Exporter ERQ Retention Pool &amp; Raw Material B2B</td>
                  <td className="py-2 px-3">{effectiveBeneficiaryAcct}</td>
                  <td className="py-2 px-3 text-right">65.0%</td>
                  <td className="py-2 px-3 text-right font-bold">${(effectiveReleaseAmt * 0.65).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
                <tr className="bg-slate-50">
                  <td className="py-2 px-3 font-sans font-semibold">BDT Treasury Operating Account Conversion</td>
                  <td className="py-2 px-3">RBI-OPS-BDT-MAIN</td>
                  <td className="py-2 px-3 text-right">35.0%</td>
                  <td className="py-2 px-3 text-right font-bold">${(effectiveReleaseAmt * 0.35).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : docType === 'exp_application' ? (
          /* MODE 3C: BANGLADESH BANK EXP FORM & EXPORT PERMIT APPLICATION */
          <div className="space-y-4 text-xs relative z-10 mb-8">
            <div className="p-4 rounded-xl border-2 border-sky-700/60 bg-sky-50/50 grid grid-cols-3 gap-4 font-mono">
              <div>
                <span className="text-[9px] text-sky-800 uppercase font-bold block">EXP Form Serial No.</span>
                <span className="text-sm font-extrabold text-slate-950">{effectiveExpNo}</span>
              </div>
              <div>
                <span className="text-[9px] text-sky-800 uppercase font-bold block">ERC No. (CCIE)</span>
                <span className="text-sm font-bold text-slate-900">{effectiveErc}</span>
              </div>
              <div>
                <span className="text-[9px] text-sky-800 uppercase font-bold block">BIN / VAT Reg No.</span>
                <span className="text-sm font-bold text-slate-900">{effectiveBin}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-sky-800 border-b border-slate-200 pb-1">
                  Part A · Exporter &amp; Authorized Dealer Bank
                </p>
                <p><strong>Exporter Name:</strong> Redbird International</p>
                <p><strong>Authorized Dealer (AD) Bank:</strong> {effectiveAdvisingBank}</p>
                <p><strong>AD Branch:</strong> {effectiveAdvisingBranch}</p>
                <p><strong>L/C or Sales Contract Ref:</strong> <span className="font-mono font-semibold">{effectiveLcNo}</span></p>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-sky-800 border-b border-slate-200 pb-1">
                  Part B · Consignee &amp; Destination Clearance
                </p>
                <p><strong>Foreign Consignee:</strong> {clientCompany}</p>
                <p><strong>Destination Country:</strong> {clientCountry}</p>
                <p><strong>Port of Loading / Exit:</strong> {portOfLoading}</p>
                <p><strong>Port of Discharge:</strong> {portOfDischarge} ({incoterms})</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-300 bg-slate-50 grid grid-cols-5 gap-2 font-mono text-center">
              <div className="p-2 bg-white rounded border border-slate-200">
                <span className="text-[9px] text-slate-500 uppercase block">Total Garments</span>
                <strong className="text-xs text-slate-950">{totals.totalPieces.toLocaleString()} PCS</strong>
              </div>
              <div className="p-2 bg-white rounded border border-slate-200">
                <span className="text-[9px] text-slate-500 uppercase block">Master Cartons</span>
                <strong className="text-xs text-slate-950">{totals.totalCartons} CTNS</strong>
              </div>
              <div className="p-2 bg-white rounded border border-slate-200">
                <span className="text-[9px] text-slate-500 uppercase block">Net Weight</span>
                <strong className="text-xs text-sky-900">{totals.totalNetKg.toLocaleString()} KG</strong>
              </div>
              <div className="p-2 bg-white rounded border border-slate-200">
                <span className="text-[9px] text-slate-500 uppercase block">Gross Weight</span>
                <strong className="text-xs text-sky-900">{totals.totalGrossKg.toLocaleString()} KG</strong>
              </div>
              <div className="p-2 bg-white rounded border border-slate-200">
                <span className="text-[9px] text-slate-500 uppercase block">Declared FOB USD</span>
                <strong className="text-xs text-emerald-800">${totals.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
              </div>
            </div>

            <table className="w-full text-[11px] border border-slate-200">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="py-2 px-2 text-left">HS CODE</th>
                  <th className="py-2 px-2 text-left">GARMENT DESCRIPTION &amp; FABRIC SPEC</th>
                  <th className="py-2 px-2 text-center">QTY (PCS)</th>
                  <th className="py-2 px-2 text-center">NET KG</th>
                  <th className="py-2 px-2 text-center">GROSS KG</th>
                  <th className="py-2 px-2 text-right">FOB VALUE (USD)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((item, idx) => (
                  <tr key={idx} className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                    <td className="py-2 px-2 font-mono text-slate-700">{item.hsCode || '6109.10.00'}</td>
                    <td className="py-2 px-2 font-semibold text-slate-900">{item.name}</td>
                    <td className="py-2 px-2 text-center font-mono font-bold">{item.quantity.toLocaleString()}</td>
                    <td className="py-2 px-2 text-center font-mono">{item.netWeightKg || 0}</td>
                    <td className="py-2 px-2 text-center font-mono">{item.grossWeightKg || 0}</td>
                    <td className="py-2 px-2 text-right font-mono font-bold">${(item.quantity * item.unitPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[10.5px] text-slate-700 leading-relaxed">
              <strong>Statutory Repatriation Declaration (Foreign Exchange Regulation Act):</strong> We hereby declare that the particulars furnished above regarding garment quantity ({totals.totalPieces.toLocaleString()} pcs), weight ({totals.totalNetKg} Net KG / {totals.totalGrossKg} Gross KG), and FOB export valuation (USD ${totals.grandTotal.toLocaleString()}) represent true export realization value and undertake to repatriate the full proceeds through {effectiveAdvisingBank} within the statutory timeframe prescribed by Bangladesh Bank.
            </p>
          </div>
        ) : (
          /* MODE 4: COMMERCIAL / PROFORMA INVOICE, PACKING LIST, INSPECTION CERT, INVITATION, MEMO */
          <>
            <div className="grid grid-cols-2 gap-6 text-xs mb-6 pb-5 border-b border-slate-200 relative z-10">
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  BILL TO / IMPORTER OF RECORD:
                </p>
                <p className="font-editorial font-bold text-slate-950 text-lg leading-tight">{clientCompany}</p>
                {clientName && clientName !== clientCompany && (
                  <p className="text-slate-700 text-[11px]">Attn: {clientName}</p>
                )}
                <p className="text-slate-600 leading-snug">{clientAddress}</p>
                <p className="text-slate-800 font-bold pt-0.5">Destination: {clientCountry}</p>
                {buyerEmail && <p className="text-slate-500 font-mono text-[10px]">Email: {buyerEmail}{buyerPhone ? ` · ${buyerPhone}` : ''}</p>}
                {buyerTaxId && <p className="text-slate-700 font-mono text-[10px] font-semibold">EORI / VAT / Tax ID: {buyerTaxId}</p>}
                {consigneeNotifyParty && (
                  <p className="text-slate-600 text-[10px] pt-1">
                    <strong className="text-slate-700 uppercase">Notify Party:</strong> {consigneeNotifyParty}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  EXPORT LOGISTICS, EXP &amp; BANKING TERMS:
                </p>
                <p><strong className="text-slate-600">Port of Loading:</strong> {portOfLoading}</p>
                <p><strong className="text-slate-600">Port of Discharge:</strong> {portOfDischarge || 'As Per Buyer Routing'}</p>
                <p><strong className="text-slate-600">Trade Terms:</strong> {incoterms}</p>
                <p><strong className="text-slate-600">Vessel / Carrier:</strong> {vesselName || carrier}</p>
                <p><strong className="text-slate-600">EXP · L/C Ref:</strong> <span className="font-mono font-semibold">{effectiveExpNo} · {effectiveLcNo}</span></p>
                {blNumber && <p><strong className="text-slate-600">Bill of Lading (B/L):</strong> <span className="font-mono font-semibold">{blNumber}</span></p>}
                {etdDate && <p><strong className="text-slate-600">Scheduled ETD:</strong> <span className="font-mono">{etdDate}</span></p>}
                <p><strong className="text-slate-600">Payment Terms:</strong> {paymentTerms}</p>
                {lcIssuingBank && (
                  <p>
                    <strong className="text-slate-600">Issuing Bank:</strong> {lcIssuingBank}
                    {swiftCode ? ` (SWIFT: ${swiftCode})` : ''}
                  </p>
                )}
              </div>
            </div>

            {docType === 'buyer_invitation' && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 space-y-2 mb-6 relative z-10 leading-relaxed">
                <p className="font-bold uppercase tracking-wider text-[#C86D78] text-[10px]">
                  DIPLOMATIC &amp; COMMERCIAL VISA INVITATION ATTESTATION
                </p>
                <p>
                  Redbird International formally invites <strong>{clientName || clientCompany}</strong>{' '}
                  (Passport No: <span className="font-mono font-bold">{delegatePassport || 'On File'}</span>) representing{' '}
                  <strong>{clientCompany} ({clientCountry})</strong> to visit our Dhaka headquarters and audited manufacturing units during{' '}
                  <strong>{visitDates || 'Upcoming Production Cycle'}</strong> for <strong>{visitPurpose || 'Pre-Shipment Quality Inspection & Contract Review'}</strong>.
                </p>
              </div>
            )}

            {docType === 'inspection_certificate' && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 grid grid-cols-4 gap-3 mb-6 relative z-10 font-mono">
                <div><span className="text-[9px] text-slate-500 block uppercase">AQL Standard</span><strong className="text-slate-900">AQL 1.5 / 2.5 PASS</strong></div>
                <div><span className="text-[9px] text-slate-500 block uppercase">Color Fastness</span><strong className="text-slate-900">ISO 4.5+ GRADE</strong></div>
                <div><span className="text-[9px] text-slate-500 block uppercase">Metal Scan</span><strong className="text-emerald-700">100% CLEARED</strong></div>
                <div><span className="text-[9px] text-slate-500 block uppercase">Moisture / Shrink</span><strong className="text-slate-900">&lt; 2.8% VERIFIED</strong></div>
              </div>
            )}

            {docType === 'business_correspondence' && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-800 space-y-2 mb-6 relative z-10 leading-relaxed">
                <p className="font-bold uppercase tracking-wider text-slate-700 text-[10px]">
                  OFFICIAL EXECUTIVE TRADE MEMORANDUM
                </p>
                <p>
                  To the attention of <strong>{clientName || 'Authorized Buyer Executive'}</strong> at{' '}
                  <strong>{clientCompany} ({clientCountry})</strong>: Please find confirmed herewith our production scheduling,
                  export packaging allocation ({totals.totalPieces.toLocaleString()} pcs · {totals.totalNetKg} Net KG / {totals.totalGrossKg} Gross KG),
                  and documentary settlement schedule under reference <strong>{effectiveLcNo}</strong> / EXP <strong>{effectiveExpNo}</strong>.
                </p>
              </div>
            )}

            {/* Consignment Line Items Table — Always Includes Cartons, Net KG, Gross KG & Pieces */}
            <div className="mb-6 relative z-10">
              <table className="w-full text-[11px] border border-slate-200">
                <thead>
                  <tr style={{ backgroundColor: theme.primaryHex }} className="text-white">
                    <th className="py-2.5 px-2 text-left font-bold">#</th>
                    <th className="py-2.5 px-2 text-left font-bold">GARMENT ITEM, STYLE &amp; HS SPEC</th>
                    <th className="py-2.5 px-2 text-center font-bold">CTNS</th>
                    <th className="py-2.5 px-2 text-center font-bold">NET KG</th>
                    <th className="py-2.5 px-2 text-center font-bold">GROSS KG</th>
                    <th className="py-2.5 px-2 text-center font-bold">QTY (PCS)</th>
                    <th className="py-2.5 px-2 text-right font-bold">RATE (USD)</th>
                    <th className="py-2.5 px-2 text-right font-bold">AMOUNT (USD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {items.map((item, idx) => (
                    <tr key={idx} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                      <td className="py-2.5 px-2 font-mono text-slate-500">{String(idx + 1).padStart(2, '0')}</td>
                      <td className="py-2.5 px-2">
                        <span className="font-semibold text-slate-900 block">{item.name}</span>
                        {(item.styleRef || item.hsCode || item.fabricSpec) && (
                          <span className="font-mono text-[9.5px] text-slate-500 block mt-0.5">
                            {item.styleRef ? `Style ${item.styleRef}` : ''}
                            {item.hsCode ? `${item.styleRef ? ' · ' : ''}HS ${item.hsCode}` : ''}
                            {item.fabricSpec ? ` · ${item.fabricSpec}` : ''}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono">{item.cartons || 0}</td>
                      <td className="py-2.5 px-2 text-center font-mono">{item.netWeightKg || 0}</td>
                      <td className="py-2.5 px-2 text-center font-mono">{item.grossWeightKg || 0}</td>
                      <td className="py-2.5 px-2 text-center font-mono font-bold">{item.quantity.toLocaleString()}</td>
                      <td className="py-2.5 px-2 text-right font-mono">${item.unitPrice.toFixed(2)}</td>
                      <td className="py-2.5 px-2 text-right font-mono font-bold">
                        ${(item.quantity * item.unitPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals, Weights & Export Declaration */}
            <div className="flex justify-between items-start pt-4 border-t-2 border-slate-900 mb-6 text-xs relative z-10 gap-6">
              <div className="max-w-sm space-y-1 text-slate-600 text-[11px]">
                <p><strong>Total Quantity:</strong> {totals.totalPieces.toLocaleString()} Pieces across {totals.totalCartons} Master Cartons</p>
                <p><strong>Weight Declaration:</strong> Net {totals.totalNetKg.toLocaleString()} KG · Gross {totals.totalGrossKg.toLocaleString()} KG</p>
                <p><strong>Harmonized HS Codes:</strong> {hsSummary}</p>
                <p><strong>Country of Origin:</strong> People&apos;s Republic of Bangladesh</p>
                <p className="text-[10px] italic text-slate-500 pt-1">
                  We certify that the goods described herein are of Bangladesh origin, free of third-party IP encumbrance, and inspected prior to export dispatch.
                </p>
              </div>

              <div className="text-right space-y-1 font-mono text-xs min-w-[235px]">
                <div className="flex justify-between gap-4 text-slate-600">
                  <span>Invoice Subtotal:</span>
                  <span>${totals.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between gap-4 text-slate-600">
                  <span>Export Duty / Tax:</span>
                  <span>$0.00</span>
                </div>
                <div className="flex justify-between gap-4 text-sm font-extrabold text-slate-950 pt-1.5 border-t border-slate-300">
                  <span>TOTAL ({incoterms.split(' ')[0] || 'USD'}):</span>
                  <span>${totals.grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                {totals.amountPaid > 0 && (
                  <>
                    <div className="flex justify-between gap-4 text-emerald-700 pt-1">
                      <span>Less Deposit / Paid:</span>
                      <span>-${totals.amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between gap-4 font-bold text-amber-700 border-t border-dashed border-slate-300 pt-1">
                      <span>NET BALANCE DUE:</span>
                      <span>${totals.balanceDue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </>
        )}

        {notes && (
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 mb-6 relative z-10">
            <strong className="uppercase text-[10px] text-slate-500 mr-1.5">Remarks:</strong>
            {notes}
          </div>
        )}

        {/* QR Code Verification, Security Seal & Authorized Signatory Footer (Pinned to Bottom of A4 Sheet) */}
        <div className="mt-auto pt-5 border-t border-slate-300 relative z-10">
          <div className="flex justify-between items-end gap-4">
            <div className="flex items-center gap-3.5">
              <div className="p-1.5 border border-slate-400 bg-white">
                {effectiveQr ? (
                  <img src={effectiveQr} alt="Document Verification QR" className="w-[76px] h-[76px]" />
                ) : (
                  <div className="w-[76px] h-[76px] flex items-center justify-center bg-slate-50 text-[8px] font-ledger text-slate-400 text-center">
                    QR SEAL PENDING
                  </div>
                )}
              </div>
              <div className="text-[9.5px] text-slate-600 max-w-[260px] leading-snug">
                <p className="font-seal font-bold text-slate-900 uppercase tracking-wider text-[10px]">
                  Verified Digital Authenticity QR
                </p>
                <p className="mt-0.5 text-slate-500">
                  Scan QR code to validate genuine issuance in Redbird International&apos;s central ledger.
                </p>
                <p className="font-ledger font-semibold mt-1 text-slate-900">
                  ID: {docId}
                </p>
                <p className="font-ledger text-[8px] text-slate-400 truncate">
                  {generatedDoc?.verificationUrl || `https://redbird-international.com/verify?doc=${docId}`}
                </p>
              </div>
            </div>

            {/* Subtle Engraved Verification Stamp */}
            <div className="hidden sm:flex flex-col items-center justify-center border border-slate-400/80 px-3 py-1.5 rounded-sm opacity-80">
              <span className="font-seal text-[8.5px] font-bold uppercase tracking-[0.2em] text-slate-700">
                VERIFIED ORIGINAL
              </span>
              <span className="font-ledger text-[8px] text-slate-500 mt-0.5">
                {docDate}
              </span>
            </div>

            <div className="text-center shrink-0">
              <div className="w-40 border-b border-slate-900 mb-1.5 h-8"></div>
              <p className="font-seal text-[10px] font-bold uppercase tracking-wider text-slate-900">
                Authorized Signatory
              </p>
              <p className="text-[9px] text-slate-600">
                {docType === 'hr_letter'
                  ? 'Director of Human Resources'
                  : docType === 'buyer_profile_summary'
                  ? 'Director of Trade Finance & Compliance'
                  : docType === 'bank_application' || docType === 'payment_release'
                  ? 'Head of Treasury & Foreign Exchange'
                  : docType === 'exp_application'
                  ? 'Authorized Exporter / AD Endorsement'
                  : 'Director of Export Logistics'}
              </p>
              <p className="font-ledger text-[8px] font-semibold uppercase mt-0.5 text-slate-500">
                REDBIRD INTERNATIONAL · DHAKA
              </p>
            </div>
          </div>

          <div className="mt-4 pt-2 border-t border-slate-200 flex justify-between items-center text-[8px] font-ledger text-slate-400 uppercase tracking-wider">
            <span>A4 Verified Export Document · Security Watermarked</span>
            <span>Serial: {docId}</span>
            <span>Authenticated Electronic Copy</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrintableA4Documents;
