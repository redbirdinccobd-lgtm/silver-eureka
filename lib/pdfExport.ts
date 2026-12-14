import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../src/firebase';
import {
  DocumentType,
  Employee,
  Invoice,
  InvoiceItem,
  OrderProfile,
  VerifiedDocument
} from '../types';

export const DOC_TITLES: Record<DocumentType, string> = {
  commercial_invoice: 'COMMERCIAL EXPORT INVOICE',
  packing_list: 'DETAILED EXPORT PACKING LIST',
  proforma_invoice: 'PROFORMA INVOICE (PI)',
  buyer_profile_summary: 'BUYER COMPLIANCE & ORDER PROFILE SUMMARY',
  bank_application: 'BANK NEGOTIATION & L/C FORWARDING APPLICATION',
  payment_release: 'PAYMENT RELEASE & REMITTANCE AUTHORIZATION',
  exp_application: 'BANGLADESH BANK EXP FORM & PERMIT APPLICATION',
  buyer_invitation: 'OFFICIAL BUYER INVITATION LETTER',
  inspection_certificate: 'CERTIFICATE OF QUALITY INSPECTION',
  business_correspondence: 'EXPORT MEMORANDUM & CORRESPONDENCE',
  hr_letter: 'HR & EMPLOYMENT ATTESTATION LETTER'
};

export interface DocBrandTheme {
  prefix: string;
  badgeText: string;
  subHeader: string;
  primaryHex: string;
  accentHex: string;
  borderHex: string;
  tintBgClass: string;
}

export const DOC_BRAND_THEMES: Record<DocumentType, DocBrandTheme> = {
  commercial_invoice: {
    prefix: 'RBI-INV',
    badgeText: 'COMMERCIAL LEDGER · ORIGINAL',
    subHeader: 'International Apparel Trade & Customs Valuation Invoice',
    primaryHex: '#071426',
    accentHex: '#C86D78',
    borderHex: '#071426',
    tintBgClass: 'bg-rose-50/60'
  },
  proforma_invoice: {
    prefix: 'RBI-PI',
    badgeText: 'FIRM OFFER · PROFORMA CONTRACT',
    subHeader: 'Binding Pre-Shipment Order & L/C Opening Quotation',
    primaryHex: '#102647',
    accentHex: '#12A9C9',
    borderHex: '#102647',
    tintBgClass: 'bg-cyan-50/50'
  },
  packing_list: {
    prefix: 'RBI-PKG',
    badgeText: 'CARGO WEIGHT & CARTON MANIFEST',
    subHeader: 'Master Carton Breakdown · Net & Gross Weight Declaration (KG)',
    primaryHex: '#1E293B',
    accentHex: '#0F766E',
    borderHex: '#0F766E',
    tintBgClass: 'bg-teal-50/50'
  },
  buyer_profile_summary: {
    prefix: 'RBI-PRO',
    badgeText: 'BUYER KYC & TRADE DOSSIER',
    subHeader: 'Verified International Importer Credit & Logistics Record',
    primaryHex: '#0F172A',
    accentHex: '#0F7E96',
    borderHex: '#0F172A',
    tintBgClass: 'bg-slate-50'
  },
  bank_application: {
    prefix: 'RBI-BNK',
    badgeText: 'AD BANK TRADE FINANCE SUBMISSION',
    subHeader: 'Export Document Negotiation, Collection & L/C Forwarding Dossier',
    primaryHex: '#0B1E3B',
    accentHex: '#B45309',
    borderHex: '#B45309',
    tintBgClass: 'bg-amber-50/50'
  },
  payment_release: {
    prefix: 'RBI-REL',
    badgeText: 'TREASURY PROCEEDS & REMITTANCE RELEASE',
    subHeader: 'Export Realization Settlement, ERQ Crediting & Payment Release Order',
    primaryHex: '#064E3B',
    accentHex: '#059669',
    borderHex: '#064E3B',
    tintBgClass: 'bg-emerald-50/50'
  },
  exp_application: {
    prefix: 'RBI-EXP',
    badgeText: 'BANGLADESH BANK STATUTORY EXP FILING',
    subHeader: 'Foreign Exchange Export Declaration & Customs Port Clearance Form',
    primaryHex: '#0E294B',
    accentHex: '#0284C7',
    borderHex: '#0284C7',
    tintBgClass: 'bg-sky-50/60'
  },
  buyer_invitation: {
    prefix: 'RBI-VIS',
    badgeText: 'EXECUTIVE VISA & FACTORY VISIT',
    subHeader: 'Official Diplomatic & Commercial Buyer Delegation Invitation',
    primaryHex: '#3B0D16',
    accentHex: '#C86D78',
    borderHex: '#C86D78',
    tintBgClass: 'bg-rose-50/40'
  },
  inspection_certificate: {
    prefix: 'RBI-QC',
    badgeText: 'AQL 1.5 / 2.5 LAB & METAL AUDIT',
    subHeader: 'Pre-Shipment Statistical Quality & Colorfastness Clearance',
    primaryHex: '#071426',
    accentHex: '#059669',
    borderHex: '#059669',
    tintBgClass: 'bg-emerald-50/40'
  },
  business_correspondence: {
    prefix: 'RBI-MEM',
    badgeText: 'EXECUTIVE TRADE MEMORANDUM',
    subHeader: 'Official Directorate Trade Communication & Amendment Notice',
    primaryHex: '#142A50',
    accentHex: '#6366F1',
    borderHex: '#142A50',
    tintBgClass: 'bg-indigo-50/40'
  },
  hr_letter: {
    prefix: 'RBI-HR',
    badgeText: 'PERSONNEL & PAYROLL ATTESTATION',
    subHeader: 'Official Human Resources Directorate Service Confirmation',
    primaryHex: '#102647',
    accentHex: '#C86D78',
    borderHex: '#102647',
    tintBgClass: 'bg-slate-50'
  }
};

export interface DocumentExportPayloadInput {
  docType: DocumentType;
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
  // Banking, Payment Release & EXP Filing Fields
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

export async function generateVerificationQr(verificationUrl: string): Promise<string> {
  try {
    return await QRCode.toDataURL(verificationUrl, {
      width: 180,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#071426',
        light: '#ffffff'
      }
    });
  } catch (e) {
    console.warn('QR Code generation error:', e);
    return '';
  }
}

export async function exportElementToA4Pdf(element: HTMLElement, filename: string): Promise<void> {
  // Wait for custom editorial & seal fonts and QR images to settle
  if (typeof document !== 'undefined' && (document as any).fonts?.ready) {
    try {
      await (document as any).fonts.ready;
    } catch {
      // continue if fonts API unavailable
    }
  }
  await new Promise((resolve) => setTimeout(resolve, 180));

  const targetWidth = Math.max(element.scrollWidth, element.offsetWidth, 794);
  const canvas = await html2canvas(element, {
    scale: 2.2,
    useCORS: true,
    allowTaint: false,
    logging: false,
    backgroundColor: '#ffffff',
    width: targetWidth,
    windowWidth: targetWidth
  });

  const imgData = canvas.toDataURL('image/png', 1.0);
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  const imgWidth = pageWidth;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  let heightLeft = imgHeight;
  let position = 0;

  pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
  heightLeft -= pageHeight;

  // Add additional A4 pages cleanly if the document spans beyond one page
  while (heightLeft > 2) {
    position = heightLeft - imgHeight;
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
    heightLeft -= pageHeight;
  }

  pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export function computeConsignmentTotals(items: InvoiceItem[], amountPaid = 0) {
  const subtotal = items.reduce((acc, item) => acc + Number(item.quantity || 0) * Number(item.unitPrice || 0), 0);
  const totalCartons = items.reduce((acc, item) => acc + Number(item.cartons || 0), 0);
  const totalGrossKg = items.reduce((acc, item) => acc + Number(item.grossWeightKg || 0), 0);
  const totalNetKg = items.reduce((acc, item) => acc + Number(item.netWeightKg || 0), 0);
  const totalPieces = items.reduce((acc, item) => acc + Number(item.quantity || 0), 0);
  const tax = 0;
  const grandTotal = subtotal + tax;
  const paid = Math.max(0, Number(amountPaid || 0));
  const balanceDue = Math.max(0, grandTotal - paid);

  return {
    subtotal,
    tax,
    grandTotal,
    totalCartons,
    totalGrossKg,
    totalNetKg,
    totalPieces,
    amountPaid: paid,
    balanceDue
  };
}

export async function createAndPersistDocumentRecord(
  input: DocumentExportPayloadInput
): Promise<VerifiedDocument> {
  const year = new Date().getFullYear();
  const rand = Math.floor(10000 + Math.random() * 89999);
  const theme = DOC_BRAND_THEMES[input.docType] || DOC_BRAND_THEMES.commercial_invoice;
  const verificationId = `${theme.prefix}-${year}-${rand}`;
  const verificationUrl = `${window.location.origin}/verify?doc=${verificationId}`;
  const qrData = await generateVerificationQr(verificationUrl);

  const totals = computeConsignmentTotals(
    input.items,
    input.amountPaid ?? input.activeOrderRef?.amountPaid ?? 0
  );

  const issueDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const title = DOC_TITLES[input.docType] || 'Official Document';
  const summary =
    input.docType === 'hr_letter' && input.activeHrEmployee
      ? `Official Employment & Compensation Attestation for ${input.activeHrEmployee.fullName} (${input.activeHrEmployee.employeeId}) · ${input.activeHrEmployee.designation}`
      : input.docType === 'buyer_profile_summary'
      ? `Buyer Dossier ${input.activeOrderRef?.buyerProfileId || 'N/A'} for ${input.clientCompany} (${input.clientCountry}) · Contracted: $${totals.grandTotal.toFixed(2)} · Settled: $${totals.amountPaid.toFixed(2)} · Balance: $${totals.balanceDue.toFixed(2)}`
      : input.docType === 'exp_application'
      ? `EXP Form ${input.expNumber || 'PENDING'} · ${input.clientCompany} · ${totals.totalPieces.toLocaleString()} pcs (${totals.totalNetKg.toLocaleString()} Net KG / ${totals.totalGrossKg.toLocaleString()} Gross KG) · FOB $${totals.grandTotal.toFixed(2)}`
      : input.docType === 'bank_application'
      ? `Bank L/C Negotiation Application to ${input.advisingBankName || 'Advising Bank'} · L/C ${input.lcNumber || 'On File'} · $${totals.grandTotal.toFixed(2)}`
      : input.docType === 'payment_release'
      ? `Payment Release Request ${input.releaseReference || verificationId} · Beneficiary Acct ${input.beneficiaryAccountNo || 'On File'} · $${(input.remittanceAmountUsd ?? totals.balanceDue).toFixed(2)}`
      : `${title} for ${input.clientCompany}${input.activeOrderRef ? ` (Order ${input.activeOrderRef.id} / ${input.activeOrderRef.buyerProfileId})` : ''} · Total: $${totals.grandTotal.toFixed(2)} (${totals.totalCartons} cartons · ${totals.totalNetKg} Net KG) · ${input.incoterms}`;

  const verifiedDoc: VerifiedDocument = {
    id: verificationId,
    type: input.docType,
    title,
    date: issueDate,
    recipientName: input.clientName || input.clientCompany || 'Authorized Consignee',
    recipientCompany: input.clientCompany || input.clientName || 'Authorized Trade Partner',
    recipientAddress: input.clientAddress || 'Address On File',
    verificationUrl,
    qrCodeDataUrl: qrData,
    status: 'valid',
    documentSummary: summary,
    payload: {
      orderId: input.activeOrderRef?.id || '',
      buyerProfileId: input.activeOrderRef?.buyerProfileId || '',
      stage: input.activeOrderRef?.stage || 'Order Confirmed',
      buyerEmail: input.buyerEmail || input.activeOrderRef?.buyerEmail || '',
      buyerPhone: input.buyerPhone || input.activeOrderRef?.buyerPhone || '',
      clientCountry: input.clientCountry,
      buyerTaxId: input.buyerTaxId || '',
      consigneeNotifyParty: input.consigneeNotifyParty || '',
      lcIssuingBank: input.lcIssuingBank || '',
      swiftCode: input.swiftCode || '',
      incoterms: input.incoterms,
      portOfLoading: input.portOfLoading,
      portOfDischarge: input.portOfDischarge,
      carrier: input.carrier,
      vesselName: input.vesselName,
      blNumber: input.blNumber || input.activeOrderRef?.blNumber || '',
      etdDate: input.etdDate || input.activeOrderRef?.etdDate || '',
      paymentTerms: input.paymentTerms,
      delegatePassport: input.delegatePassport || '',
      visitPurpose: input.visitPurpose || '',
      visitDates: input.visitDates || '',
      employeeId: input.activeHrEmployee?.employeeId || '',
      expNumber: input.expNumber || '',
      lcNumber: input.lcNumber || '',
      advisingBankName: input.advisingBankName || '',
      advisingBankBranch: input.advisingBankBranch || '',
      beneficiaryAccountNo: input.beneficiaryAccountNo || '',
      ercNumber: input.ercNumber || '',
      binNumber: input.binNumber || '',
      releaseReference: input.releaseReference || '',
      remittanceAmountUsd: input.remittanceAmountUsd ?? totals.balanceDue,
      enclosedDocsChecklist: input.enclosedDocsChecklist || [],
      items: input.items,
      subtotal: totals.subtotal,
      tax: totals.tax,
      grandTotal: totals.grandTotal,
      amountPaid: totals.amountPaid,
      balanceDue: totals.balanceDue,
      factoryCost: input.activeOrderRef?.factoryCost ?? 0,
      freightInsuranceCost: input.activeOrderRef?.freightInsuranceCost ?? 0,
      includeInternalCosting: Boolean(input.includeInternalCosting),
      notes: input.notes || input.activeOrderRef?.notes || '',
      totalCartons: totals.totalCartons,
      totalGrossKg: totals.totalGrossKg,
      totalNetKg: totals.totalNetKg,
      totalPieces: totals.totalPieces
    }
  };

  if (db) {
    try {
      await setDoc(doc(db, 'verified_documents', verifiedDoc.id), verifiedDoc);
    } catch (err) {
      console.warn('Failed to sync verified_documents with Firestore:', err);
    }

    // Also persist to `invoices` collection when generating Commercial or Proforma Invoices
    if (
      (input.docType === 'commercial_invoice' || input.docType === 'proforma_invoice') &&
      input.items.length > 0
    ) {
      const safeClientName = (input.clientCompany || input.clientName || 'Authorized Consignee').trim().slice(0, 100);
      const safeClientAddress = (input.clientAddress || input.clientCountry || 'Address On File').trim().slice(0, 500);
      const invoiceRecord: Invoice = {
        id: verificationId.slice(0, 49),
        date: issueDate,
        clientName: safeClientName,
        clientCompany: safeClientName,
        clientAddress: safeClientAddress,
        clientCountry: input.clientCountry,
        buyerProfileId: input.activeOrderRef?.buyerProfileId || undefined,
        orderId: input.activeOrderRef?.id || undefined,
        buyerTaxId: input.buyerTaxId || undefined,
        consigneeNotifyParty: input.consigneeNotifyParty || undefined,
        lcIssuingBank: input.lcIssuingBank || undefined,
        swiftCode: input.swiftCode || undefined,
        incoterms: input.incoterms,
        portOfLoading: input.portOfLoading,
        portOfDischarge: input.portOfDischarge,
        carrier: input.carrier,
        vesselName: input.vesselName,
        blNumber: input.blNumber || input.activeOrderRef?.blNumber || undefined,
        paymentTerms: input.paymentTerms,
        items: input.items.slice(0, 100),
        subtotal: Math.max(0, Number(totals.subtotal.toFixed(2))),
        tax: Math.max(0, Number(totals.tax.toFixed(2))),
        grandTotal: Math.max(0, Number(totals.grandTotal.toFixed(2))),
        amountPaid: totals.amountPaid,
        balanceDue: totals.balanceDue,
        verificationId,
        verificationUrl
      };

      try {
        await setDoc(doc(db, 'invoices', invoiceRecord.id), invoiceRecord);
      } catch (err) {
        console.warn('Failed to sync invoice with Firestore:', err);
      }
    }
  }

  return verifiedDoc;
}
