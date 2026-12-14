export type InquiryType = 
  | 'bulk_stock'
  | 'manufacturing'
  | 'custom_production'
  | 'catalogue_request'
  | 'sample_request'
  | 'product_availability'
  | 'business_proposal'
  | 'schedule_meeting';

export interface AIInquiryAnalysis {
  intent: string;
  priority: 'Urgent' | 'High' | 'Normal';
  estimatedVolumeUSD: string;
  recommendedStockMatches: string[];
  suggestedNextStep: string;
}

export interface Inquiry {
  id?: string;
  trackingNumber?: string;
  inquiryType: InquiryType;
  name: string;
  company: string;
  country: string;
  email: string;
  phone?: string;
  category: string;
  orderQuantity?: string;
  targetIncoterms?: string;
  message: string;
  referenceFileNote?: string;
  status: 'pending' | 'in_review' | 'quoted' | 'scheduled' | 'closed';
  submittedAt?: string;
  createdAt?: any;
  aiAnalysis?: AIInquiryAnalysis;
}

export interface Review {
  id: string;
  productId: number;
  userName: string;
  rating: number;
  comment: string;
  date: string;
}

export interface PricingRule {
  minQty: number;
  discountPercentage: number;
}

export interface VariantAdjustment {
  [variant: string]: number;
}

export interface Product {
  id: number;
  name: string;
  brand: string;
  category: string;
  garmentType: string;
  colors: string[];
  images: string[];
  price?: number;
  availableQty?: number;
  moq?: number;
  fabricComposition?: string;
  gsm?: number;
  packaging?: string;
  provenance?: string;
  pricingRules?: {
    bulkDiscounts?: PricingRule[];
    variantAdjustments?: VariantAdjustment;
  };
  reviews?: Review[];
}

export interface NavItem {
  label: string;
  href: string;
}

export interface Service {
  title: string;
  description: string;
  icon: string;
  badge?: string;
}

export interface InvoiceItem {
  productId: number;
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
  cartons?: number;
  grossWeightKg?: number;
  netWeightKg?: number;
  hsCode?: string;
  styleRef?: string;
  fabricSpec?: string;
}

export interface Invoice {
  id: string;
  date: string;
  clientName: string;
  clientCompany?: string;
  clientAddress: string;
  clientCountry?: string;
  buyerProfileId?: string;
  orderId?: string;
  buyerTaxId?: string;
  consigneeNotifyParty?: string;
  lcIssuingBank?: string;
  swiftCode?: string;
  incoterms?: string;
  portOfLoading?: string;
  portOfDischarge?: string;
  carrier?: string;
  vesselName?: string;
  blNumber?: string;
  paymentTerms?: string;
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  grandTotal: number;
  amountPaid?: number;
  balanceDue?: number;
  verificationId?: string;
  verificationUrl?: string;
}

export type DocumentType = 
  | 'commercial_invoice'
  | 'packing_list'
  | 'proforma_invoice'
  | 'buyer_profile_summary'
  | 'bank_application'
  | 'payment_release'
  | 'exp_application'
  | 'buyer_invitation'
  | 'inspection_certificate'
  | 'business_correspondence'
  | 'hr_letter';

export interface VerifiedDocument {
  id: string; // e.g. RBI-DOC-2026-98124
  type: DocumentType;
  title: string;
  date: string;
  recipientName: string;
  recipientCompany: string;
  recipientAddress: string;
  verificationUrl: string;
  qrCodeDataUrl?: string;
  status: 'valid' | 'revoked';
  documentSummary: string;
  payload: any;
}

export type Department =
  | 'Merchandising'
  | 'Production'
  | 'Quality Assurance'
  | 'Export Logistics'
  | 'Finance & Accounts'
  | 'HR & Admin';

export interface Employee {
  id: string; // Firestore doc id
  employeeId: string; // e.g. RBI-EMP-2026-001
  fullName: string;
  designation: string;
  department: Department;
  joiningDate: string;
  email: string;
  phone: string;
  nidOrPassport: string;
  emergencyContact: string;
  basicSalary: number; // USD or BDT
  currency: 'BDT' | 'USD';
  houseRentAllowance: number;
  medicalAllowance: number;
  conveyanceAllowance: number;
  taxDeduction: number;
  bankAccount: string;
  status: 'Active' | 'On Leave' | 'Inactive';
  createdAt?: string;
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  month: string; // e.g. 2026-12
  basicSalary: number;
  allowances: number;
  overtimeBonus: number;
  deductions: number;
  netPayable: number;
  currency: 'BDT' | 'USD';
  paymentStatus: 'Pending' | 'Paid';
  paidDate?: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  leaveType: 'Annual' | 'Sick' | 'Casual' | 'Emergency';
  startDate: string;
  endDate: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export type OrderStage =
  | 'Order Confirmed'
  | 'Fabric & Production'
  | 'AQL QC Passed'
  | 'Customs Cleared'
  | 'Shipped (B/L Issued)'
  | 'Settled';

export interface OrderProfile {
  id: string; // Order reference e.g. RBI-ORD-2026-4012
  buyerProfileId: string; // e.g. RBI-BUY-8821
  createdAt: string;
  sourceInquiryId?: string;
  // Complete Buyer & Compliance Info
  buyerCompany: string;
  buyerContactName: string;
  buyerEmail: string;
  buyerPhone: string;
  buyerCountry: string;
  billingAddress: string;
  consigneeNotifyParty: string;
  taxVatEoriId: string;
  lcIssuingBank: string;
  swiftCode: string;
  paymentTerms: string;
  // Shipment & Logistics Info
  incoterms: string;
  portOfLoading: string;
  portOfDischarge: string;
  carrierVessel: string;
  blNumber?: string;
  etdDate?: string;
  stage: OrderStage;
  // Financial & Line Items
  items: InvoiceItem[];
  totalOrderValue: number;
  factoryCost: number;
  freightInsuranceCost: number;
  amountPaid: number;
  balanceDue: number;
  notes?: string;
}

export type ComplianceStatus = 'Certified' | 'Conditional' | 'Under Review' | 'Suspended';

export type AuditOutcome = 'Passed' | 'Conditional Pass' | 'CAPA Required' | 'Failed';

export interface SupplierMonthlyMetric {
  month: string;
  onTimeRate: number;
  aqlPassRate: number;
  defectRate: number;
  auditScore: number;
  shipmentsCount: number;
}

export interface SupplierProfile {
  id: string;
  name: string;
  facilityLocation: string;
  division: string;
  complianceStatus: ComplianceStatus;
  tier: 'Tier-1 Strategic' | 'Tier-2 Approved' | 'Probationary';
  overallScore: number;
  qualityAuditScore: number;
  onTimeDeliveryRate: number;
  socialComplianceScore: number;
  environmentalScore: number;
  documentationAccuracy: number;
  defectRatePercent: number;
  leadTimeVarianceDays: number;
  completedLots: number;
  lastAuditDate: string;
  nextAuditDue: string;
  certifications: string[];
  monthlyMetrics: SupplierMonthlyMetric[];
  contactPerson?: string;
  contactEmail?: string;
  updatedAt?: string;
}

export interface SupplierAuditRecord {
  id: string;
  supplierId: string;
  supplierName: string;
  auditDate: string;
  auditor: string;
  auditCategory:
    | 'Pre-Shipment AQL 1.5'
    | 'Social & Fire Safety'
    | 'Environmental ETP'
    | 'Inline Fabric & Shade'
    | 'Annual Re-Certification';
  qualityScore: number;
  complianceScore: number;
  defectRatePercent: number;
  onTimeDeliveryScore: number;
  outcome: AuditOutcome;
  findingsSummary: string;
  correctiveActions?: string;
}

export type AdminRole = 'admin' | 'finance_manager' | 'hr_manager' | 'doc_controller' | 'viewer';

export interface StaffAccessRecord {
  email: string;
  fullName: string;
  role: AdminRole;
  department: string;
  active: boolean;
  addedBy: string;
  updatedAt: string;
}

export interface SecuritySettings {
  strictVerification: boolean;
  updatedAt?: string;
  updatedBy?: string;
}