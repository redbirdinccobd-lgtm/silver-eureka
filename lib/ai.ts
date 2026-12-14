import { Inquiry, AIInquiryAnalysis, Product } from '../types';

const API_BASE = ((import.meta as any).env?.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function getApiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

/**
 * Practical AI Business Intelligence: Buyer Inquiry Classification & Stock Matching
 * Calls server-side /api/ai/analyze-inquiry endpoint powered by @google/genai.
 */
export async function analyzeBuyerInquiry(
  inquiry: Partial<Inquiry>,
  availableProducts: Product[]
): Promise<AIInquiryAnalysis> {
  try {
    const res = await fetch(getApiUrl('/api/ai/analyze-inquiry'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inquiry, availableProducts })
    });

    if (res.ok) {
      const parsed = await res.json();
      return {
        intent: parsed.intent || 'Commercial garment export inquiry',
        priority: parsed.priority || 'Normal',
        estimatedVolumeUSD: parsed.estimatedVolumeUSD || '$10,000 - $35,000',
        recommendedStockMatches: Array.isArray(parsed.recommendedStockMatches)
          ? parsed.recommendedStockMatches
          : ['Classic Pique Knit Polo T-Shirts'],
        suggestedNextStep:
          parsed.suggestedNextStep || 'Send stock breakdown list and formal FOB Chittagong proforma quote.'
      };
    }
  } catch (err) {
    console.warn('Server AI inquiry endpoint unavailable, using deterministic classifier:', err);
  }

  return getDeterministicAnalysis(inquiry, availableProducts);
}

/**
 * AI Response Drafter: Creates a formal international trade response
 * Calls server-side /api/ai/draft-reply endpoint powered by @google/genai.
 */
export async function draftInquiryResponse(
  inquiry: Partial<Inquiry>,
  matchedProduct?: Product
): Promise<string> {
  try {
    const res = await fetch(getApiUrl('/api/ai/draft-reply'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inquiry, matchedProduct })
    });

    if (res.ok) {
      const data = await res.json();
      if (data.reply) return data.reply;
    }
  } catch (err) {
    console.warn('Server AI draft endpoint unavailable, using formal trade template:', err);
  }

  return getDeterministicDraft(inquiry, matchedProduct);
}

export interface ScreenAgentResponse {
  observation: string;
  answer: string;
  recommendedTab?: 'documents' | 'finance' | 'hr' | 'suppliers' | 'inquiries' | 'ai_agent' | 'registry' | 'none';
  recommendedActionLabel?: string;
}

export async function queryLiveScreenAgent(payload: {
  instruction: string;
  rolePersona: string;
  imageBase64?: string;
  mimeType?: string;
  opsContext?: Record<string, unknown>;
}): Promise<ScreenAgentResponse> {
  const res = await fetch(getApiUrl('/api/ai/screen-agent'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `AI Screen Agent failed (${res.status})`);
  }
  return data as ScreenAgentResponse;
}

function getDeterministicAnalysis(
  inquiry: Partial<Inquiry>,
  availableProducts: Product[]
): AIInquiryAnalysis {
  const qtyNum = parseInt(inquiry.orderQuantity?.replace(/[^0-9]/g, '') || '1000', 10);
  const isUrgent =
    (inquiry.message || '').toLowerCase().includes('urgent') ||
    (inquiry.message || '').toLowerCase().includes('immediate') ||
    qtyNum >= 5000;

  const matches: string[] = [];
  const cat = (inquiry.category || '').toLowerCase();
  availableProducts.forEach((p) => {
    if (
      p.category.toLowerCase().includes(cat) ||
      p.garmentType.toLowerCase().includes(cat) ||
      p.brand.toLowerCase().includes(cat)
    ) {
      matches.push(`${p.brand} - ${p.name}`);
    }
  });

  if (matches.length === 0) {
    matches.push(
      availableProducts[0]?.name
        ? `${availableProducts[0].brand} - ${availableProducts[0].name}`
        : 'Export-Grade Pique Polo T-Shirts'
    );
  }

  const estVol = qtyNum * 9;

  return {
    intent: `Bulk procurement of ${inquiry.category || 'garments'} for ${inquiry.company || 'international buyer'}`,
    priority: isUrgent ? 'Urgent' : qtyNum > 2000 ? 'High' : 'Normal',
    estimatedVolumeUSD: `$${(estVol * 0.85).toLocaleString()} - $${(estVol * 1.25).toLocaleString()}`,
    recommendedStockMatches: matches.slice(0, 3),
    suggestedNextStep: 'Verify current bonded warehouse inventory count and issue formal proforma quotation.'
  };
}

function getDeterministicDraft(inquiry: Partial<Inquiry>, matchedProduct?: Product): string {
  const name = inquiry.name || 'Sir/Madam';
  const company = inquiry.company || 'your esteemed company';
  const productInfo = matchedProduct
    ? `Regarding your inquiry for ${matchedProduct.brand} ${matchedProduct.name}, we currently hold ${matchedProduct.availableQty?.toLocaleString() || '10,000+'} units in our Dhaka bonded export facility at an indicative volume rate of $${matchedProduct.price?.toFixed(2)}/pc (FOB Chittagong, subject to final order volume).`
    : `We have registered your requirement for ${inquiry.category || 'premium ready-made garments'} within our export scheduling pipeline.`;

  return `Dear ${name},

Thank you for contacting Redbird International regarding your garment sourcing requirements for ${company}.

${productInfo}

All stocks sourced and manufactured through Redbird International are subject to rigorous AQL 1.5/2.5 pre-shipment inspections and 100% metal detection scans. We provide full packing lists, Certificate of Origin, and SGS/Bureau Veritas third-party inspection coordination.

Our export desk has generated tracking file #${inquiry.trackingNumber || 'RBI-EXPORT-2026'}. Kindly let us know if you require courier dispatch of physical pre-production samples or would like to review the complete carton breakdown.

Yours faithfully,

Export Operations Directorate
Redbird International
Global Garments Export & Manufacturer
Dhaka, Bangladesh`;
}
