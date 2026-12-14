import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  PRODUCTS,
  LOGO_DARK_URL
} from '../constants';
import {
  InvoiceItem,
  Inquiry,
  DocumentType,
  VerifiedDocument,
  OrderProfile,
  Employee,
  AdminRole,
  StaffAccessRecord
} from '../types';
import { auth, db } from '../src/firebase';
import { collection, getDocs, getDoc, setDoc, doc, deleteDoc, updateDoc, query, limit } from 'firebase/firestore';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { analyzeBuyerInquiry, draftInquiryResponse, getApiUrl } from '../lib/ai';
import {
  computeConsignmentTotals,
  createAndPersistDocumentRecord,
  DocumentExportPayloadInput,
  exportElementToA4Pdf
} from '../lib/pdfExport';
import { downloadCsvFile } from '../lib/csvExport';
import HRManagement from './admin/HRManagement';
import FinanceOrders, { INITIAL_SEED_ORDERS } from './admin/FinanceOrders';
import LiveAIAgent, { AdminTabKey } from './admin/LiveAIAgent';
import PrintableA4Documents from './admin/PrintableA4Documents';
import SupplierAnalytics, { INITIAL_SEED_SUPPLIERS } from './admin/SupplierAnalytics';
import AdminAccessControl from './admin/AdminAccessControl';
import { CurrencyConverterWidget } from '../lib/currency';

const PRIMARY_OWNER_EMAIL = 'sumon.hanwha@gmail.com';

const AdminPortal: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthorizedStaff, setIsAuthorizedStaff] = useState(true);
  const [userRole, setUserRole] = useState<AdminRole>('admin');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTabKey>('finance');

  // Cross-module prefill & shared state
  const [inquiryForOrder, setInquiryForOrder] = useState<Inquiry | null>(null);
  const [activeOrderRef, setActiveOrderRef] = useState<OrderProfile | null>(INITIAL_SEED_ORDERS[0]);
  const [activeHrEmployee, setActiveHrEmployee] = useState<Employee | null>(null);
  const [savedOrders, setSavedOrders] = useState<OrderProfile[]>(INITIAL_SEED_ORDERS);

  // Telemetry counts for Live AI Agent
  const [hrSummary, setHrSummary] = useState({ employeeCount: 3, pendingLeaves: 0, monthlyPayrollTotal: 5500 });
  const [financeSummary, setFinanceSummary] = useState({ totalOrders: 1, orderBookUSD: 39525, balanceDueUSD: 24525 });
  const [supplierSummary, setSupplierSummary] = useState({
    supplierCount: INITIAL_SEED_SUPPLIERS.length,
    certifiedCount: INITIAL_SEED_SUPPLIERS.filter((s) => s.complianceStatus === 'Certified').length,
    avgQualityScore: Number(
      (
        INITIAL_SEED_SUPPLIERS.reduce((sum, s) => sum + s.qualityAuditScore, 0) /
        INITIAL_SEED_SUPPLIERS.length
      ).toFixed(1)
    ),
    avgOnTimeRate: Number(
      (
        INITIAL_SEED_SUPPLIERS.reduce((sum, s) => sum + s.onTimeDeliveryRate, 0) /
        INITIAL_SEED_SUPPLIERS.length
      ).toFixed(1)
    ),
    avgDefectRate: Number(
      (
        INITIAL_SEED_SUPPLIERS.reduce((sum, s) => sum + s.defectRatePercent, 0) /
        INITIAL_SEED_SUPPLIERS.length
      ).toFixed(2)
    )
  });

  // Document Generator State
  const [docType, setDocType] = useState<DocumentType>('commercial_invoice');
  const [studioDrawer, setStudioDrawer] = useState<'buyer' | 'items' | 'banking'>('buyer');
  const [clientName, setClientName] = useState('Marcus Vance');
  const [clientCompany, setClientCompany] = useState('Atlantic Apparel UK Ltd.');
  const [clientAddress, setClientAddress] = useState('Unit 4, Olympic Way, Wembley, London HA9 0TH, United Kingdom');
  const [clientCountry, setClientCountry] = useState('United Kingdom');
  const [buyerEmail, setBuyerEmail] = useState('m.vance@atlanticapparel.co.uk');
  const [buyerPhone, setBuyerPhone] = useState('+44 20 7946 0821');
  const [buyerTaxId, setBuyerTaxId] = useState('GB-EORI-849201948000');
  const [consigneeNotifyParty, setConsigneeNotifyParty] = useState('Atlantic Apparel UK Logistics Terminal · Felixstowe Bonded Unit 9');
  const [lcIssuingBank, setLcIssuingBank] = useState('Barclays Commercial Trade Finance London');
  const [swiftCode, setSwiftCode] = useState('BARCGB22XXX');
  const [incoterms, setIncoterms] = useState('FOB Chittagong');
  const [portOfLoading, setPortOfLoading] = useState('Chittagong Sea Port (BD CGP)');
  const [portOfDischarge, setPortOfDischarge] = useState('Felixstowe Port (GB FXT)');
  const [carrier, setCarrier] = useState('Maersk Line / Ocean Network Express');
  const [vesselName, setVesselName] = useState('MV MAERSK DHAKA V.2604');
  const [blNumber, setBlNumber] = useState('MAEU-BD-8841209');
  const [etdDate, setEtdDate] = useState('2026-05-10');
  const [paymentTerms, setPaymentTerms] = useState('100% Irrevocable Letter of Credit at sight');
  const [amountPaid, setAmountPaid] = useState<number>(15000);
  const [docNotes, setDocNotes] = useState('Buyer profile locked at order entry. Ready for Commercial Invoice & Export dispatch.');
  const [includeInternalCosting, setIncludeInternalCosting] = useState<boolean>(false);

  // Unified Banking, Payment Release & EXP Filing State
  const [expNumber, setExpNumber] = useState('BB-EXP-2026-084912');
  const [lcNumber, setLcNumber] = useState('LC-UK-884102-LON');
  const [advisingBankName, setAdvisingBankName] = useState('Eastern Bank PLC (Foreign Exchange AD Branch)');
  const [advisingBankBranch, setAdvisingBankBranch] = useState('Gulshan Avenue Principal Branch, Dhaka-1212');
  const [beneficiaryAccountNo, setBeneficiaryAccountNo] = useState('104-107-0048291-ERQ');
  const [ercNumber, setErcNumber] = useState('ERC-26032419-DHAKA');
  const [binNumber, setBinNumber] = useState('BIN-004829104-0102');
  const [releaseReference, setReleaseReference] = useState('PRC-RBI-2026-4012');
  const [remittanceAmountUsd, setRemittanceAmountUsd] = useState<number>(24525);
  const [enclosedDocsChecklist, setEnclosedDocsChecklist] = useState<string[]>([
    'Commercial Export Invoice (3 Originals + 3 Copies)',
    'Detailed Packing & Weight List (Net/Gross KG)',
    'Full Set Clean On-Board Ocean Bill of Lading',
    'Bangladesh Bank EXP Form (Original + Duplicate)',
    'Certificate of Origin (EPB / BGMEA)',
    'AQL 1.5 Pre-Shipment Quality Certificate'
  ]);

  // Invitation letter & HR specific fields
  const [delegatePassport, setDelegatePassport] = useState('P98421034');
  const [visitPurpose, setVisitPurpose] = useState('Factory Inspection & Production Contract Signing');
  const [visitDates, setVisitDates] = useState('May 15, 2026 - May 22, 2026');

  // Document items
  const [selectedItems, setSelectedItems] = useState<InvoiceItem[]>(INITIAL_SEED_ORDERS[0].items);
  const [catalogProductToAdd, setCatalogProductToAdd] = useState<number>(PRODUCTS[0].id);

  const [activeGeneratedDoc, setActiveGeneratedDoc] = useState<VerifiedDocument | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [history, setHistory] = useState<VerifiedDocument[]>([]);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [docNotice, setDocNotice] = useState<string | null>(null);

  // Inquiries Management
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<any>(null);
  const [aiDraftedReply, setAiDraftedReply] = useState<string>('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [loadingInquiries, setLoadingInquiries] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailDispatchNotice, setEmailDispatchNotice] = useState<string | null>(null);

  // Security & Strict QR Registry Settings
  const [strictVerification, setStrictVerification] = useState<boolean>(true);
  const [savingStrictSetting, setSavingStrictSetting] = useState<boolean>(false);

  // Live Cloud Run Server Diagnostics
  const [cloudHealth, setCloudHealth] = useState<{
    checked: boolean;
    ok: boolean;
    port?: number;
    environment?: string;
    nodeVersion?: string;
    uptimeSeconds?: number;
    aiConfigured?: boolean;
    emailConfigured?: boolean;
    emailProvider?: string;
  }>({ checked: false, ok: false });

  const docRef = useRef<HTMLDivElement>(null);

  const checkCloudRunHealth = async () => {
    try {
      const r = await fetch(getApiUrl('/api/health'));
      const d = await r.json();
      setCloudHealth({ checked: true, ...d });
    } catch {
      setCloudHealth({ checked: true, ok: false });
    }
  };

  // Authentication & Staff RBAC Role Resolution Listener
  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (!user) {
        setIsAuthenticated(false);
        setIsAuthorizedStaff(true);
        return;
      }

      const emailLower = (user.email || '').toLowerCase();
      if (emailLower === PRIMARY_OWNER_EMAIL) {
        setUserRole('admin');
        setIsAuthorizedStaff(true);
        setIsAuthenticated(true);
        return;
      }

      // Resolve invited staff role from admin_invites or users/{uid}
      let resolvedRole: AdminRole | null = null;
      if (db && emailLower) {
        try {
          const inviteSnap = await getDoc(doc(db, 'admin_invites', emailLower));
          if (inviteSnap.exists()) {
            const inv = inviteSnap.data() as StaffAccessRecord;
            if (inv.active) {
              resolvedRole = inv.role;
            }
          }
        } catch {
          // ignore and check users/{uid}
        }

        if (!resolvedRole) {
          try {
            const userSnap = await getDoc(doc(db, 'users', user.uid));
            if (userSnap.exists() && userSnap.data()?.role) {
              resolvedRole = userSnap.data().role as AdminRole;
            }
          } catch {
            // ignore
          }
        }
      }

      if (resolvedRole) {
        setUserRole(resolvedRole);
        setIsAuthorizedStaff(true);
      } else {
        setIsAuthorizedStaff(false);
      }
      setIsAuthenticated(true);
    });
    return () => unsubscribe();
  }, []);

  // Initial Data Load
  useEffect(() => {
    if (isAuthenticated && isAuthorizedStaff) {
      loadInquiriesFromDb();
      loadDocumentsFromDb();
      loadOrdersRegistryFromDb();
      loadSecuritySettingsFromDb();
      checkCloudRunHealth();
      generateDocumentRecord();
    }
  }, [isAuthenticated, isAuthorizedStaff]);

  const loadSecuritySettingsFromDb = async () => {
    if (!db) return;
    try {
      const snap = await getDoc(doc(db, 'app_settings', 'security'));
      if (snap.exists() && typeof snap.data()?.strictVerification === 'boolean') {
        setStrictVerification(snap.data().strictVerification);
      }
    } catch (err) {
      console.warn('Could not load security settings:', err);
    }
  };

  const toggleStrictVerificationMode = async () => {
    const nextVal = !strictVerification;
    setSavingStrictSetting(true);
    setStrictVerification(nextVal);
    if (db) {
      try {
        await setDoc(doc(db, 'app_settings', 'security'), {
          strictVerification: nextVal,
          updatedAt: new Date().toISOString(),
          updatedBy: currentUser?.email || PRIMARY_OWNER_EMAIL
        });
      } catch (err) {
        console.warn('Failed to update strict verification mode:', err);
      }
    }
    setSavingStrictSetting(false);
  };

  const triggerEmlDownload = (filename: string, emlContent: string) => {
    const blob = new Blob([emlContent], { type: 'message/rfc822;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const dispatchEmailViaServer = async (params: {
    to: string;
    subject: string;
    recipientName: string;
    recipientCompany: string;
    documentId?: string;
    documentTitle?: string;
    verificationUrl?: string;
    summaryText?: string;
    bodyText?: string;
  }) => {
    setSendingEmail(true);
    setEmailDispatchNotice(null);
    try {
      const res = await fetch(getApiUrl('/api/send-document'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      });
      const data = await res.json();
      if (data.sent) {
        setEmailDispatchNotice(`Email dispatched cleanly to ${params.to} via ${data.provider?.toUpperCase()}.`);
      } else if (data.configured === false && data.emlDraft) {
        triggerEmlDownload(`${params.documentId || 'Redbird-Dispatch'}.eml`, data.emlDraft);
        setEmailDispatchNotice(
          `Server SMTP not configured yet—downloaded ready-to-send .eml draft for ${params.to}. Set SMTP_* or RESEND_API_KEY in Cloud Run for 1-click auto dispatch.`
        );
      } else {
        setEmailDispatchNotice(data.error || 'Could not dispatch email.');
      }
    } catch (err: any) {
      setEmailDispatchNotice(err?.message || 'Email dispatch request failed.');
    } finally {
      setSendingEmail(false);
    }
  };

  const loadInquiriesFromDb = async () => {
    if (!db) return;
    setLoadingInquiries(true);
    try {
      const snap = await getDocs(query(collection(db, 'inquiries'), limit(100)));
      const list: Inquiry[] = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Inquiry));
      setInquiries(list);
    } catch (err) {
      console.warn('Could not load inquiries:', err);
    } finally {
      setLoadingInquiries(false);
    }
  };

  const loadDocumentsFromDb = async () => {
    if (!db) return;
    try {
      const snap = await getDocs(query(collection(db, 'verified_documents'), limit(100)));
      const list: VerifiedDocument[] = snap.docs.map((d) => ({ id: d.id, ...d.data() } as VerifiedDocument));
      if (list.length > 0) {
        setHistory(list);
      }
    } catch (err) {
      console.warn('Could not load documents registry:', err);
    }
  };

  const loadOrdersRegistryFromDb = async () => {
    if (!db) return;
    try {
      const snap = await getDocs(query(collection(db, 'order_profiles'), limit(100)));
      if (!snap.empty) {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as OrderProfile));
        setSavedOrders(list);
      }
    } catch (err) {
      console.warn('Could not load order profiles:', err);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    if (!auth) {
      setAuthError('Firebase Auth is not initialized.');
      return;
    }
    try {
      const provider = new GoogleAuthProvider();
      const res = await signInWithPopup(auth, provider);
      if (res.user) {
        setIsAuthenticated(true);
      }
    } catch (err: any) {
      console.error('Google login failed:', err);
      setAuthError(err.message || 'Google sign-in was interrupted or failed.');
    }
  };

  const handleEmailPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!auth) {
      setAuthError('Firebase Auth is not initialized.');
      return;
    }
    try {
      const res = await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
      if (res.user) {
        setIsAuthenticated(true);
      }
    } catch (err: any) {
      setAuthError(err?.message || 'Authentication failed. Check authorized credentials or sign in via Google.');
    }
  };

  const handleLogout = async () => {
    if (auth) {
      try {
        await signOut(auth);
      } catch (err) {
        console.error('Logout error:', err);
      }
    }
    setIsAuthenticated(false);
    setCurrentUser(null);
  };

  const populateFromOrder = (order: OrderProfile, targetDocType?: DocumentType) => {
    const resolvedDocType = targetDocType || docType;
    setActiveOrderRef(order);
    setActiveHrEmployee(null);
    if (targetDocType) setDocType(targetDocType);
    setClientCompany(order.buyerCompany);
    setClientName(order.buyerContactName || order.buyerCompany);
    setClientAddress(order.billingAddress);
    setClientCountry(order.buyerCountry);
    setBuyerEmail(order.buyerEmail || '');
    setBuyerPhone(order.buyerPhone || '');
    setBuyerTaxId(order.taxVatEoriId || '');
    setConsigneeNotifyParty(order.consigneeNotifyParty || '');
    setLcIssuingBank(order.lcIssuingBank || '');
    setSwiftCode(order.swiftCode || '');
    setIncoterms(order.incoterms);
    setPortOfLoading(order.portOfLoading);
    setPortOfDischarge(order.portOfDischarge);
    setCarrier(order.carrierVessel);
    setVesselName(order.carrierVessel);
    setBlNumber(order.blNumber || '');
    setEtdDate(order.etdDate || '');
    setPaymentTerms(order.paymentTerms);
    setAmountPaid(order.amountPaid || 0);
    setRemittanceAmountUsd(Math.max(0, (order.totalOrderValue || 0) - (order.amountPaid || 0)));
    setDocNotes(order.notes || '');
    setSelectedItems(order.items);

    generateDocumentRecord({
      docType: resolvedDocType,
      clientName: order.buyerContactName || order.buyerCompany,
      clientCompany: order.buyerCompany,
      clientAddress: order.billingAddress,
      clientCountry: order.buyerCountry,
      buyerEmail: order.buyerEmail || '',
      buyerPhone: order.buyerPhone || '',
      buyerTaxId: order.taxVatEoriId || '',
      consigneeNotifyParty: order.consigneeNotifyParty || '',
      lcIssuingBank: order.lcIssuingBank || '',
      swiftCode: order.swiftCode || '',
      incoterms: order.incoterms,
      portOfLoading: order.portOfLoading,
      portOfDischarge: order.portOfDischarge,
      carrier: order.carrierVessel,
      vesselName: order.carrierVessel,
      blNumber: order.blNumber || '',
      etdDate: order.etdDate || '',
      paymentTerms: order.paymentTerms,
      expNumber,
      lcNumber,
      advisingBankName,
      advisingBankBranch,
      beneficiaryAccountNo,
      ercNumber,
      binNumber,
      releaseReference,
      remittanceAmountUsd: Math.max(0, (order.totalOrderValue || 0) - (order.amountPaid || 0)),
      enclosedDocsChecklist,
      items: order.items,
      amountPaid: order.amountPaid || 0,
      notes: order.notes || '',
      includeInternalCosting,
      activeOrderRef: order,
      activeHrEmployee: null
    });
  };

  const handleLoadOrderIntoDocuments = (order: OrderProfile, targetDocType: DocumentType) => {
    populateFromOrder(order, targetDocType);
    if (targetDocType === 'bank_application' || targetDocType === 'payment_release' || targetDocType === 'exp_application') {
      setStudioDrawer('banking');
    }
    setActiveTab('documents');
  };

  const handleLoadEmployeeIntoHRDoc = (emp: Employee) => {
    setActiveHrEmployee(emp);
    setActiveOrderRef(null);
    setDocType('hr_letter');
    const addr = `${emp.designation} · Dept. of ${emp.department} (${emp.employeeId})`;
    setClientCompany('To Whom It May Concern / Diplomatic & Banking Authorities');
    setClientName(emp.fullName);
    setClientAddress(addr);
    setClientCountry('Bangladesh');
    setActiveTab('documents');
    generateDocumentRecord({
      docType: 'hr_letter',
      clientName: emp.fullName,
      clientCompany: 'To Whom It May Concern / Diplomatic & Banking Authorities',
      clientAddress: addr,
      clientCountry: 'Bangladesh',
      activeOrderRef: null,
      activeHrEmployee: emp
    });
  };

  const runningTotals = useMemo(() => {
    return computeConsignmentTotals(selectedItems, amountPaid);
  }, [selectedItems, amountPaid]);

  const handleAddCatalogDocItem = () => {
    const prod = PRODUCTS.find((p) => p.id === catalogProductToAdd) || PRODUCTS[0];
    const qty = prod.moq || 500;
    const price = prod.price || 10;
    const avgNetPerPc = prod.gsm ? Math.max(0.18, Number(((prod.gsm / 1000) * 1.1).toFixed(2))) : 0.28;
    const netKg = Math.round(qty * avgNetPerPc);
    const cartons = Math.max(1, Math.round(qty / 40));
    const hsDefault =
      prod.garmentType.toLowerCase().includes('polo')
        ? '6105.10.00'
        : prod.garmentType.toLowerCase().includes('jean') || prod.garmentType.toLowerCase().includes('chino')
        ? '6203.42.00'
        : prod.garmentType.toLowerCase().includes('hoodie')
        ? '6110.20.00'
        : prod.garmentType.toLowerCase().includes('jacket')
        ? '6201.40.00'
        : '6109.10.00';

    const newItem: InvoiceItem = {
      productId: prod.id,
      name: `${prod.brand} - ${prod.name}`,
      quantity: qty,
      unitPrice: price,
      total: Number((qty * price).toFixed(2)),
      cartons,
      netWeightKg: netKg,
      grossWeightKg: Math.round(netKg + cartons * 1.15),
      hsCode: hsDefault,
      styleRef: `RBI-${String(prod.id).padStart(2, '0')}26`,
      fabricSpec: `${prod.gsm || 220} GSM`
    };
    setSelectedItems((prev) => [...prev, newItem]);
  };

  const handleUpdateDocItem = (idx: number, field: keyof InvoiceItem, val: string | number) => {
    setSelectedItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const next = { ...item, [field]: val };
        if (field === 'quantity' || field === 'unitPrice') {
          next.total = Number((Number(next.quantity || 0) * Number(next.unitPrice || 0)).toFixed(2));
        }
        return next;
      })
    );
  };

  const handleAutoCalcItemWeights = (idx: number) => {
    setSelectedItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const qty = Number(item.quantity || 0);
        const ctns = Math.max(1, item.cartons || Math.round(qty / 40));
        const netKg = Math.round(qty * 0.28);
        const grossKg = Math.round(netKg + ctns * 1.15);
        return {
          ...item,
          cartons: ctns,
          netWeightKg: netKg,
          grossWeightKg: grossKg
        };
      })
    );
  };

  const handleRemoveDocItem = (idx: number) => {
    setSelectedItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  // Generate Document with QR code, verification ID, and Firestore invoices/verified_documents persistence
  const generateDocumentRecord = async (overrides?: Partial<DocumentExportPayloadInput>): Promise<VerifiedDocument> => {
    const input: DocumentExportPayloadInput = {
      docType,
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
      items: selectedItems,
      amountPaid,
      notes: docNotes,
      includeInternalCosting,
      activeOrderRef,
      activeHrEmployee,
      ...overrides
    };

    const newDoc = await createAndPersistDocumentRecord(input);
    setQrCodeUrl(newDoc.qrCodeDataUrl || '');
    setActiveGeneratedDoc(newDoc);
    setHistory((prev) => [newDoc, ...prev.filter((d) => d.id !== newDoc.id)]);
    setDocNotice(
      `Sealed & registered ${newDoc.id}${
        input.docType === 'commercial_invoice' || input.docType === 'proforma_invoice'
          ? ' (Synced to Invoices & QR Security Registry)'
          : ' (Synced to QR Security Registry)'
      }.`
    );
    return newDoc;
  };

  const exportToPDF = async () => {
    if (!docRef.current || isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const sealedDoc = await generateDocumentRecord();
      // Allow React, web fonts, and QR img data URL to finish painting cleanly on docRef
      await new Promise((resolve) => setTimeout(resolve, 180));
      if (!docRef.current) return;
      const safeName = (clientCompany || 'Redbird').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 32);
      await exportElementToA4Pdf(docRef.current, `${sealedDoc.id}_${sealedDoc.type}_${safeName}.pdf`);
      setDocNotice(`Downloaded PDF: ${sealedDoc.id}_${sealedDoc.type}_${safeName}.pdf`);
    } catch (err) {
      console.error('PDF export error:', err);
      window.print();
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleInquiryAiAnalysis = async (inquiry: Inquiry) => {
    setSelectedInquiry(inquiry);
    setLoadingAi(true);
    setAiAnalysisResult(null);
    setAiDraftedReply('');

    try {
      const analysis = await analyzeBuyerInquiry(inquiry, PRODUCTS);
      setAiAnalysisResult(analysis);

      const matched = PRODUCTS.find((p) => p.name.includes(analysis.recommendedStockMatches[0] || ''));
      const reply = await draftInquiryResponse(inquiry, matched);
      setAiDraftedReply(reply);

      if (db && inquiry.id) {
        await updateDoc(doc(db, 'inquiries', inquiry.id), {
          aiAnalysis: analysis
        });
        setInquiries((prev) => prev.map((i) => (i.id === inquiry.id ? { ...i, aiAnalysis: analysis } : i)));
      }
    } catch (err) {
      console.error('AI analysis error:', err);
    } finally {
      setLoadingAi(false);
    }
  };

  const handleStatusChange = async (inquiryId: string, status: any) => {
    if (!db) return;
    try {
      await updateDoc(doc(db, 'inquiries', inquiryId), { status });
      setInquiries((prev) => prev.map((i) => (i.id === inquiryId ? { ...i, status } : i)));
    } catch (err) {
      console.error('Status update failed:', err);
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    if (!db || !window.confirm('Delete this inquiry record permanently?')) return;
    try {
      await deleteDoc(doc(db, 'inquiries', id));
      setInquiries((prev) => prev.filter((i) => i.id !== id));
      if (selectedInquiry?.id === id) setSelectedInquiry(null);
    } catch (err) {
      console.error('Delete inquiry error:', err);
    }
  };

  // Login Gate (Private Dark Navy Portal — Zero White Sticker Box)
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#071426] flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#C86D78]/12 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#12A9C9]/12 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-md w-full bg-[#102647]/85 rounded-3xl p-10 border border-[#C86D78]/30 shadow-2xl backdrop-blur-xl relative z-10">
          <div className="text-center mb-8">
            <img
              src={LOGO_DARK_URL}
              alt="Redbird International"
              className="h-16 w-auto mx-auto mb-5 object-contain drop-shadow-[0_6px_18px_rgba(18,169,201,0.28)]"
            />
            <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#12A9C9] block mb-1">
              RESTRICTED DIRECTORATE ACCESS
            </span>
            <h2 className="text-2xl font-bold text-white font-display">Private Operations Portal</h2>
            <p className="text-slate-400 text-xs mt-1">Authorized Redbird Personnel · HR, Finance, Export & AI Ops</p>
          </div>

          {authError && (
            <div className="mb-6 p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-100 text-slate-900 font-bold py-3.5 px-4 rounded-xl transition-all shadow-md mb-6 text-xs uppercase tracking-wider"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            Sign in with Google Directorate Account
          </button>

          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/10"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-[#102647] px-3 text-slate-400 font-semibold">Or Directorate Email Sign-In</span>
            </div>
          </div>

          <form onSubmit={handleEmailPasswordLogin} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1 uppercase">Directorate Email</label>
              <input
                required
                type="email"
                className="w-full px-4 py-3 rounded-xl bg-[#071426] border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-[#C86D78] text-xs"
                placeholder="ops@redbird-international.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1 uppercase">Password</label>
              <input
                required
                type="password"
                className="w-full px-4 py-3 rounded-xl bg-[#071426] border border-white/10 text-white placeholder-slate-600 focus:outline-none focus:border-[#C86D78] text-xs font-mono"
                placeholder="Enter account password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
            </div>
            <button className="w-full bg-[#C86D78] hover:bg-[#d97c88] text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-[#C86D78]/25 text-xs uppercase tracking-wider">
              Authenticate & Enter
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-white/5 text-center">
            <a href="/" className="text-xs text-slate-400 hover:text-white transition-colors">
              ← Return to Public Platform
            </a>
          </div>
        </div>
      </div>
    );
  }

  // Unauthorized Staff Gate
  if (!isAuthorizedStaff) {
    return (
      <div className="min-h-screen bg-[#071426] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#102647]/90 rounded-3xl p-8 border border-red-500/35 text-center space-y-4">
          <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-red-400">
            Access Restricted
          </p>
          <h2 className="text-2xl font-bold text-white font-display">Account Not Authorized</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Signed in as <span className="font-mono text-white">{currentUser?.email}</span>, which does not currently hold an active Redbird Directorate role. Ask the Super Admin ({PRIMARY_OWNER_EMAIL}) to grant your email access in <strong>Staff Roles &amp; Access</strong>.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleLogout}
              className="px-5 py-2.5 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] text-white text-xs font-bold"
            >
              Sign Out &amp; Switch Account
            </button>
            <a href="/" className="px-5 py-2.5 rounded-xl bg-[#071426] text-slate-300 text-xs font-bold border border-white/10">
              Public Site
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#071426] text-slate-100 flex flex-col">
      {/* Top Portal Header — Seamless Transparent Dark Logo */}
      <header className="bg-[#102647]/95 border-b border-white/[0.08] py-2.5 sm:py-3.5 px-3 sm:px-6 sticky top-0 z-40 backdrop-blur-md no-print">
        <div className="container mx-auto flex justify-between items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <a href="/" className="flex items-center group shrink-0">
              <img
                src={LOGO_DARK_URL}
                alt="Redbird International"
                className="h-9 sm:h-11 w-auto object-contain drop-shadow-[0_2px_10px_rgba(18,169,201,0.2)]"
              />
            </a>
            <div className="hidden md:block border-l border-white/10 pl-3.5 min-w-0">
              <span className="font-bold text-white uppercase tracking-wider text-xs block truncate">
                Export, HR &amp; Finance Directorate
              </span>
              <span className="text-[10px] text-[#D98282] font-mono">PRIVATE OPERATIONS PORTAL</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <CurrencyConverterWidget compact />

            {currentUser && (
              <div className="hidden lg:flex items-center gap-2 text-xs text-slate-300 font-mono">
                {currentUser.photoURL && (
                  <img src={currentUser.photoURL} alt="Avatar" className="w-6 h-6 rounded-full border border-white/20" />
                )}
                <span>{currentUser.email}</span>
                <span className="text-[10px] text-[#12A9C9] uppercase font-bold">
                  · {userRole.replace(/_/g, ' ')}
                </span>
              </div>
            )}
            <a
              href="/"
              className="hidden sm:inline-flex text-xs text-slate-400 hover:text-white px-3 py-1.5 rounded-lg border border-white/10 transition-colors whitespace-nowrap"
            >
              Public Site
            </a>
            <button
              onClick={handleLogout}
              className="text-[11px] sm:text-xs font-bold text-slate-200 hover:text-white bg-[#C86D78]/25 hover:bg-[#C86D78] px-2.5 sm:px-3.5 py-1.5 rounded-lg border border-[#C86D78]/35 transition-all whitespace-nowrap"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Android & Mobile Sticky Horizontal Tab Rail */}
      <nav
        aria-label="Admin workspace tabs"
        className="lg:hidden sticky top-[57px] z-30 bg-[#071426]/95 backdrop-blur-md border-b border-white/[0.08] px-3 py-2 flex items-center gap-1.5 overflow-x-auto scrollbar-none no-print"
      >
        {(
          [
            { id: 'finance', icon: '💳', label: 'Finance', badge: String(financeSummary.totalOrders) },
            { id: 'hr', icon: '🪪', label: 'HR & Payroll', badge: String(hrSummary.employeeCount) },
            { id: 'suppliers', icon: '📊', label: 'Suppliers', badge: `${supplierSummary.certifiedCount}/${supplierSummary.supplierCount}` },
            { id: 'ai_agent', icon: '🤖', label: 'Live AI', badge: 'LIVE' },
            { id: 'documents', icon: '📄', label: 'Docs & EXP' },
            { id: 'inquiries', icon: '📬', label: 'Leads', badge: inquiries.length > 0 ? String(inquiries.length) : undefined },
            { id: 'registry', icon: '🛡️', label: 'QR Registry' },
            { id: 'access', icon: '🔑', label: 'Roles' },
            { id: 'hosting', icon: '☁️', label: 'Hosting' }
          ] as { id: AdminTabKey; icon: string; label: string; badge?: string }[]
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 transition-all border ${
                isActive
                  ? tab.id === 'ai_agent'
                    ? 'bg-[#12A9C9] text-[#071426] border-[#12A9C9] shadow'
                    : 'bg-[#C86D78] text-white border-[#C86D78] shadow'
                  : 'bg-[#102647]/70 text-slate-300 border-white/10 hover:text-white'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
              {tab.badge && (
                <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono ${isActive ? 'bg-black/20' : 'bg-white/10'}`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Main Workspace */}
      <div className="container mx-auto px-3 sm:px-4 md:px-8 py-5 sm:py-8 flex-1 flex flex-col lg:flex-row gap-6 lg:gap-8">
        {/* Desktop Navigation Sidebar */}
        <aside className="hidden lg:block lg:w-64 space-y-4 shrink-0 no-print">
          <div className="p-3 rounded-2xl bg-[#102647]/60 border border-white/[0.08] space-y-1.5">
            <button
              onClick={() => setActiveTab('finance')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                activeTab === 'finance'
                  ? 'bg-[#C86D78] text-white shadow-lg shadow-[#C86D78]/30'
                  : 'text-slate-300 hover:bg-[#142A50] hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <span>💳</span>
                <span>Finance & Orders</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-mono">
                {financeSummary.totalOrders}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('hr')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                activeTab === 'hr'
                  ? 'bg-[#C86D78] text-white shadow-lg shadow-[#C86D78]/30'
                  : 'text-slate-300 hover:bg-[#142A50] hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <span>🪪</span>
                <span>HR & Payroll</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-mono">
                {hrSummary.employeeCount}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('suppliers')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                activeTab === 'suppliers'
                  ? 'bg-[#C86D78] text-white shadow-lg shadow-[#C86D78]/30'
                  : 'text-slate-300 hover:bg-[#142A50] hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <span>📊</span>
                <span>Supplier Compliance</span>
              </div>
              <span className="px-2 py-0.5 rounded bg-white/15 text-[10px] font-mono tabular-nums">
                {supplierSummary.certifiedCount}/{supplierSummary.supplierCount}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('ai_agent')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                activeTab === 'ai_agent'
                  ? 'bg-gradient-to-r from-[#12A9C9] to-[#0f7e96] text-[#071426] shadow-lg shadow-[#12A9C9]/25'
                  : 'text-slate-300 hover:bg-[#142A50] hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <span>🤖</span>
                <span>Live AI Screen Agent</span>
              </div>
              <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-black/20">LIVE</span>
            </button>

            <button
              onClick={() => setActiveTab('documents')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                activeTab === 'documents'
                  ? 'bg-[#C86D78] text-white shadow-lg shadow-[#C86D78]/30'
                  : 'text-slate-300 hover:bg-[#142A50] hover:text-white'
              }`}
            >
              <span>📄</span>
              <span>Export Docs, Bank &amp; EXP</span>
            </button>

            <button
              onClick={() => setActiveTab('inquiries')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                activeTab === 'inquiries'
                  ? 'bg-[#C86D78] text-white shadow-lg shadow-[#C86D78]/30'
                  : 'text-slate-300 hover:bg-[#142A50] hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <span>📬</span>
                <span>Inquiries & Leads</span>
              </div>
              {inquiries.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-mono">
                  {inquiries.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('registry')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                activeTab === 'registry'
                  ? 'bg-[#C86D78] text-white shadow-lg shadow-[#C86D78]/30'
                  : 'text-slate-300 hover:bg-[#142A50] hover:text-white'
              }`}
            >
              <span>🛡️</span>
              <span>QR Security Registry</span>
            </button>

            <button
              onClick={() => setActiveTab('access')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                activeTab === 'access'
                  ? 'bg-[#C86D78] text-white shadow-lg shadow-[#C86D78]/30'
                  : 'text-slate-300 hover:bg-[#142A50] hover:text-white'
              }`}
            >
              <span>🔑</span>
              <span>Staff Roles &amp; Access</span>
            </button>

            <button
              onClick={() => setActiveTab('hosting')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                activeTab === 'hosting'
                  ? 'bg-[#C86D78] text-white shadow-lg shadow-[#C86D78]/30'
                  : 'text-slate-300 hover:bg-[#142A50] hover:text-white'
              }`}
            >
              <span>☁️</span>
              <span>Cloud Run &amp; Hosting</span>
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-[#102647]/30 border border-white/5 text-xs text-slate-400 space-y-2">
            <p className="font-bold text-white uppercase text-[10px] tracking-wider">Chittagong Staging Status</p>
            <p className="font-mono text-emerald-400">● PORT CUSTOMS: NORMAL</p>
            <p className="text-[11px]">B/L Processing: 24h turn-around. Feeder schedules to Singapore / Colombo on time.</p>
          </div>
        </aside>

        {/* Tab: Finance & Order-to-Shipment Profiles */}
        {activeTab === 'finance' && (
          <FinanceOrders
            prefillFromInquiry={inquiryForOrder}
            onClearPrefillInquiry={() => setInquiryForOrder(null)}
            onCreateShipmentDocs={handleLoadOrderIntoDocuments}
            onDataSummaryChange={setFinanceSummary}
            onOrdersUpdated={setSavedOrders}
            onDocumentPersisted={(docItem) =>
              setHistory((prev) => [docItem, ...prev.filter((d) => d.id !== docItem.id)])
            }
          />
        )}

        {/* Tab: HR & Payroll Management */}
        {activeTab === 'hr' && (
          <HRManagement
            onOpenHRDocument={handleLoadEmployeeIntoHRDoc}
            onDataSummaryChange={setHrSummary}
          />
        )}

        {/* Tab: Supplier Performance & Compliance Analytics */}
        {activeTab === 'suppliers' && (
          <SupplierAnalytics onDataSummaryChange={setSupplierSummary} />
        )}

        {/* Tab: Live AI Agent & Screen Sharing */}
        {activeTab === 'ai_agent' && (
          <LiveAIAgent
            opsContext={{
              inquiriesCount: inquiries.length,
              hrEmployeesCount: hrSummary.employeeCount,
              hrPendingLeaves: hrSummary.pendingLeaves,
              hrMonthlyPayrollUSD: hrSummary.monthlyPayrollTotal,
              ordersCount: financeSummary.totalOrders,
              orderBookUSD: financeSummary.orderBookUSD,
              balanceDueUSD: financeSummary.balanceDueUSD,
              verifiedDocsCount: history.length,
              suppliersCount: supplierSummary.supplierCount,
              avgSupplierScore: supplierSummary.avgQualityScore
            }}
            onNavigateTab={setActiveTab}
          />
        )}

        {/* Tab: Unified Export Documents, Banking, Payment Release & EXP Hub */}
        {activeTab === 'documents' && (
          <main className="flex-1 min-w-0 space-y-6">
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8 items-start">
              {/* Left Panel: Simple, Organized Single-Place Input Studio */}
              <div className="xl:col-span-5 p-4 sm:p-6 rounded-2xl bg-[#102647]/65 border border-white/[0.08] space-y-4 no-print">
                <div className="flex justify-between items-start gap-2 border-b border-white/10 pb-3.5">
                  <div>
                    <h3 className="font-bold text-white text-base font-display">
                      Unified Export, Bank &amp; EXP Desk
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Buyer details, KG/Garment items, Invoices, Bank Application, Payment Release &amp; EXP in one place.
                    </p>
                    {activeOrderRef && (
                      <span className="text-[10px] font-mono text-[#12A9C9] block mt-1">
                        Order: {activeOrderRef.id} · Buyer: {activeOrderRef.buyerProfileId}
                      </span>
                    )}
                    {activeHrEmployee && (
                      <span className="text-[10px] font-mono text-[#E4A0A5] block mt-0.5">
                        Employee: {activeHrEmployee.employeeId} ({activeHrEmployee.fullName})
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => generateDocumentRecord()}
                    className="px-3.5 py-2 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] text-white text-[11px] font-bold uppercase tracking-wider shadow-md shrink-0"
                  >
                    Re-Seal Serial
                  </button>
                </div>

                {docNotice && (
                  <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] flex justify-between items-center">
                    <span>{docNotice}</span>
                    <button type="button" onClick={() => setDocNotice(null)} className="text-white/60 hover:text-white ml-2">✕</button>
                  </div>
                )}

                {/* Quick-Load Saved Order / Buyer Profile */}
                <div className="p-3 rounded-xl bg-[#071426]/80 border border-[#12A9C9]/25 space-y-1.5">
                  <label className="block text-[10px] font-bold text-[#12A9C9] uppercase tracking-wider">
                    Load Order &amp; Buyer Profile
                  </label>
                  <select
                    value={activeOrderRef?.id || ''}
                    onChange={(e) => {
                      const found = savedOrders.find((o) => o.id === e.target.value);
                      if (found) populateFromOrder(found);
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-[#102647] border border-white/10 text-xs text-white"
                  >
                    <option value="">-- Select Saved Order / Buyer Profile --</option>
                    {savedOrders.map((ord) => (
                      <option key={ord.id} value={ord.id}>
                        {ord.id} · {ord.buyerCompany} ({ord.buyerProfileId}) — ${ord.totalOrderValue.toLocaleString()}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Unified Document Selector Grouped Cleanly */}
                <div className="space-y-2">
                  <label className="block text-[10px] font-bold text-slate-300 uppercase tracking-wider">
                    Select Paper Type (Unique Branded Format)
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'commercial_invoice', label: 'Commercial Invoice' },
                        { id: 'proforma_invoice', label: 'Proforma Invoice (PI)' },
                        { id: 'packing_list', label: 'Packing & KG List' },
                        { id: 'buyer_profile_summary', label: 'Buyer Dossier PDF' },
                        { id: 'bank_application', label: 'Bank Application' },
                        { id: 'payment_release', label: 'Payment Release' },
                        { id: 'exp_application', label: 'EXP Application' },
                        { id: 'inspection_certificate', label: 'AQL QC Certificate' },
                        { id: 'buyer_invitation', label: 'Buyer Visa Letter' },
                        { id: 'hr_letter', label: 'HR Attestation' },
                        { id: 'business_correspondence', label: 'Business Memo' }
                      ] as { id: DocumentType; label: string }[]
                    ).map((opt) => {
                      const isBankExp =
                        opt.id === 'bank_application' ||
                        opt.id === 'payment_release' ||
                        opt.id === 'exp_application';
                      const active = docType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setDocType(opt.id);
                            if (isBankExp) setStudioDrawer('banking');
                            generateDocumentRecord({ docType: opt.id });
                          }}
                          className={`px-2.5 py-2 rounded-lg text-[11px] font-bold text-left border transition-all truncate ${
                            active
                              ? isBankExp
                                ? 'bg-[#12A9C9] text-[#071426] border-[#12A9C9]'
                                : 'bg-[#C86D78] text-white border-[#C86D78]'
                              : 'bg-[#071426]/75 text-slate-300 border-white/10 hover:border-white/25 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Clean 3-Section Input Drawer Switcher */}
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#071426] border border-white/10">
                  <button
                    type="button"
                    onClick={() => setStudioDrawer('buyer')}
                    className={`py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                      studioDrawer === 'buyer'
                        ? 'bg-[#142A50] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    1. Buyer Info
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudioDrawer('items')}
                    className={`py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                      studioDrawer === 'items'
                        ? 'bg-[#142A50] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    2. Items &amp; KG
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudioDrawer('banking')}
                    className={`py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                      studioDrawer === 'banking'
                        ? 'bg-[#12A9C9]/20 text-[#12A9C9]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    3. Bank &amp; EXP
                  </button>
                </div>

                {/* DRAWER 1: BUYER & SHIPPING LOGISTICS */}
                {studioDrawer === 'buyer' && (
                  <div className="space-y-3 pt-1">
                    {docType === 'buyer_profile_summary' && (
                      <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#071426]/70 border border-white/10 text-[11px] text-slate-300 cursor-pointer">
                        <span>Include Internal Margin &amp; Factory Cost</span>
                        <input
                          type="checkbox"
                          checked={includeInternalCosting}
                          onChange={(e) => setIncludeInternalCosting(e.target.checked)}
                          className="rounded border-white/20 bg-[#102647] text-[#12A9C9]"
                        />
                      </label>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">
                          {docType === 'hr_letter' ? 'Institution / Authority' : 'Buyer Company'}
                        </label>
                        <input
                          type="text"
                          value={clientCompany}
                          onChange={(e) => setClientCompany(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">
                          {docType === 'hr_letter' ? 'Employee Name' : 'Contact Person'}
                        </label>
                        <input
                          type="text"
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Country</label>
                        <input
                          type="text"
                          value={clientCountry}
                          onChange={(e) => setClientCountry(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">EORI / VAT / Tax ID</label>
                        <input
                          type="text"
                          value={buyerTaxId}
                          onChange={(e) => setBuyerTaxId(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Billing Address</label>
                      <input
                        type="text"
                        value={clientAddress}
                        onChange={(e) => setClientAddress(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                      />
                    </div>

                    {docType !== 'hr_letter' && (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Buyer Email</label>
                            <input
                              type="email"
                              value={buyerEmail}
                              onChange={(e) => setBuyerEmail(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Buyer Phone</label>
                            <input
                              type="text"
                              value={buyerPhone}
                              onChange={(e) => setBuyerPhone(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Consignee / Notify Party</label>
                          <input
                            type="text"
                            value={consigneeNotifyParty}
                            onChange={(e) => setConsigneeNotifyParty(e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Incoterms</label>
                            <input
                              type="text"
                              value={incoterms}
                              onChange={(e) => setIncoterms(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Port of Discharge</label>
                            <input
                              type="text"
                              value={portOfDischarge}
                              onChange={(e) => setPortOfDischarge(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Vessel / Carrier</label>
                            <input
                              type="text"
                              value={vesselName}
                              onChange={(e) => {
                                setVesselName(e.target.value);
                                setCarrier(e.target.value);
                              }}
                              className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">B/L Number</label>
                            <input
                              type="text"
                              value={blNumber}
                              onChange={(e) => setBlNumber(e.target.value)}
                              className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white font-mono"
                            />
                          </div>
                        </div>

                        {docType === 'buyer_invitation' && (
                          <div className="p-3 rounded-xl bg-[#071426]/70 border border-white/5 grid grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[10px] text-slate-400 uppercase mb-1">Passport No</label>
                              <input
                                type="text"
                                value={delegatePassport}
                                onChange={(e) => setDelegatePassport(e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg bg-[#102647] border border-white/10 text-xs text-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-slate-400 uppercase mb-1">Visit Dates</label>
                              <input
                                type="text"
                                value={visitDates}
                                onChange={(e) => setVisitDates(e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg bg-[#102647] border border-white/10 text-xs text-white"
                              />
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* DRAWER 2: GARMENT ITEMS, PCS, CARTONS, NET KG & GROSS KG */}
                {studioDrawer === 'items' && (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-4 gap-2 p-2.5 rounded-xl bg-[#071426] border border-white/10 font-mono text-center">
                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block">Garments</span>
                        <span className="text-xs font-bold text-white">{runningTotals.totalPieces.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block">Cartons</span>
                        <span className="text-xs font-bold text-white">{runningTotals.totalCartons}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block">Net KG</span>
                        <span className="text-xs font-bold text-[#12A9C9]">{runningTotals.totalNetKg.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block">Gross KG</span>
                        <span className="text-xs font-bold text-emerald-300">{runningTotals.totalGrossKg.toLocaleString()}</span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <select
                        value={catalogProductToAdd}
                        onChange={(e) => setCatalogProductToAdd(Number(e.target.value))}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-[11px] text-white"
                      >
                        {PRODUCTS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.brand} — {p.name} (${p.price?.toFixed(2)})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleAddCatalogDocItem}
                        className="px-3 py-1.5 rounded-lg bg-[#12A9C9] hover:bg-[#17bce0] text-[#071426] text-[11px] font-bold shrink-0"
                      >
                        + Add Garment
                      </button>
                    </div>

                    <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                      {selectedItems.map((item, idx) => (
                        <div key={idx} className="p-2.5 rounded-xl bg-[#071426]/85 border border-white/10 text-xs space-y-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={item.name}
                              onChange={(e) => handleUpdateDocItem(idx, 'name', e.target.value)}
                              className="flex-1 px-2 py-1 rounded bg-[#102647] border border-white/10 text-[11px] text-white font-semibold"
                              placeholder="Garment item description"
                            />
                            <button
                              type="button"
                              onClick={() => handleAutoCalcItemWeights(idx)}
                              title="Estimate Net/Gross KG & Cartons from pieces"
                              className="px-2 py-1 rounded bg-[#142A50] hover:bg-[#12A9C9] hover:text-[#071426] text-[10px] font-mono text-slate-200 transition-colors shrink-0"
                            >
                              Auto KG
                            </button>
                            {selectedItems.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveDocItem(idx)}
                                className="text-red-400 hover:text-red-300 text-xs px-1"
                                title="Remove line item"
                              >
                                ✕
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                            <div>
                              <span className="text-slate-400 block">STYLE REF</span>
                              <input
                                type="text"
                                placeholder="RBI-ST01"
                                value={item.styleRef || ''}
                                onChange={(e) => handleUpdateDocItem(idx, 'styleRef', e.target.value)}
                                className="w-full px-1.5 py-1 rounded bg-[#102647] border border-white/10 text-white"
                              />
                            </div>
                            <div>
                              <span className="text-slate-400 block">HS CODE</span>
                              <input
                                type="text"
                                placeholder="6105.10.00"
                                value={item.hsCode || ''}
                                onChange={(e) => handleUpdateDocItem(idx, 'hsCode', e.target.value)}
                                className="w-full px-1.5 py-1 rounded bg-[#102647] border border-white/10 text-white"
                              />
                            </div>
                            <div>
                              <span className="text-slate-400 block">FABRIC / GSM</span>
                              <input
                                type="text"
                                placeholder="220 GSM Pique"
                                value={item.fabricSpec || ''}
                                onChange={(e) => handleUpdateDocItem(idx, 'fabricSpec', e.target.value)}
                                className="w-full px-1.5 py-1 rounded bg-[#102647] border border-white/10 text-white"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 font-mono text-[10px]">
                            <div>
                              <span className="text-slate-400 block">PCS</span>
                              <input
                                type="number"
                                value={item.quantity}
                                onChange={(e) => handleUpdateDocItem(idx, 'quantity', Number(e.target.value) || 0)}
                                className="w-full px-1.5 py-1 rounded bg-[#102647] border border-white/10 text-white"
                              />
                            </div>
                            <div>
                              <span className="text-slate-400 block">CTNS</span>
                              <input
                                type="number"
                                value={item.cartons || 0}
                                onChange={(e) => handleUpdateDocItem(idx, 'cartons', Number(e.target.value) || 0)}
                                className="w-full px-1.5 py-1 rounded bg-[#102647] border border-white/10 text-white"
                              />
                            </div>
                            <div>
                              <span className="text-slate-400 block">NET KG</span>
                              <input
                                type="number"
                                value={item.netWeightKg || 0}
                                onChange={(e) => handleUpdateDocItem(idx, 'netWeightKg', Number(e.target.value) || 0)}
                                className="w-full px-1.5 py-1 rounded bg-[#102647] border border-white/10 text-[#12A9C9]"
                              />
                            </div>
                            <div>
                              <span className="text-slate-400 block">GROSS KG</span>
                              <input
                                type="number"
                                value={item.grossWeightKg || 0}
                                onChange={(e) => handleUpdateDocItem(idx, 'grossWeightKg', Number(e.target.value) || 0)}
                                className="w-full px-1.5 py-1 rounded bg-[#102647] border border-white/10 text-emerald-300"
                              />
                            </div>
                            <div>
                              <span className="text-slate-400 block">RATE $</span>
                              <input
                                type="number"
                                step="0.01"
                                value={item.unitPrice}
                                onChange={(e) => handleUpdateDocItem(idx, 'unitPrice', Number(e.target.value) || 0)}
                                className="w-full px-1.5 py-1 rounded bg-[#102647] border border-white/10 text-white"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* DRAWER 3: BANK APPLICATION, PAYMENT RELEASE & EXP APPLICATION (UNIFIED) */}
                {studioDrawer === 'banking' && (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold text-[#12A9C9] uppercase mb-1">EXP Form No.</label>
                        <input
                          type="text"
                          value={expNumber}
                          onChange={(e) => setExpNumber(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#12A9C9] uppercase mb-1">L/C / Sales Ref No.</label>
                        <input
                          type="text"
                          value={lcNumber}
                          onChange={(e) => setLcNumber(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">ERC Number</label>
                        <input
                          type="text"
                          value={ercNumber}
                          onChange={(e) => setErcNumber(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">BIN / VAT Reg</label>
                        <input
                          type="text"
                          value={binNumber}
                          onChange={(e) => setBinNumber(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Advising / AD Bank</label>
                        <input
                          type="text"
                          value={advisingBankName}
                          onChange={(e) => setAdvisingBankName(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">AD Branch</label>
                        <input
                          type="text"
                          value={advisingBankBranch}
                          onChange={(e) => setAdvisingBankBranch(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Beneficiary Acct (ERQ)</label>
                        <input
                          type="text"
                          value={beneficiaryAccountNo}
                          onChange={(e) => setBeneficiaryAccountNo(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Payment Release Ref</label>
                        <input
                          type="text"
                          value={releaseReference}
                          onChange={(e) => setReleaseReference(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Buyer Issuing Bank</label>
                        <input
                          type="text"
                          value={lcIssuingBank}
                          onChange={(e) => setLcIssuingBank(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">SWIFT / BIC Code</label>
                        <input
                          type="text"
                          value={swiftCode}
                          onChange={(e) => setSwiftCode(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Advance / Paid ($)</label>
                        <input
                          type="number"
                          value={amountPaid}
                          onChange={(e) => setAmountPaid(Number(e.target.value) || 0)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-emerald-300 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Release Amount ($)</label>
                        <input
                          type="number"
                          value={remittanceAmountUsd}
                          onChange={(e) => setRemittanceAmountUsd(Number(e.target.value) || 0)}
                          className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-[#12A9C9] font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Payment Terms</label>
                      <input
                        type="text"
                        value={paymentTerms}
                        onChange={(e) => setPaymentTerms(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                      />
                    </div>
                  </div>
                )}

                {docType !== 'hr_letter' && (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1">Export / Banking Remarks</label>
                    <textarea
                      rows={2}
                      value={docNotes}
                      onChange={(e) => setDocNotes(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-[#071426] border border-white/10 text-xs text-white"
                    />
                  </div>
                )}

                {/* Export & Direct Email Action Controls */}
                <div className="pt-3 border-t border-white/10 space-y-2.5">
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      disabled={isExportingPdf}
                      onClick={exportToPDF}
                      className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#C86D78] to-[#142A50] hover:opacity-95 disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider shadow-lg flex items-center justify-center gap-2"
                    >
                      <span>
                        {isExportingPdf
                          ? 'Preparing Verified A4 PDF...'
                          : docType === 'buyer_profile_summary'
                          ? 'Download Buyer Dossier PDF'
                          : docType === 'bank_application'
                          ? 'Download Bank Application PDF'
                          : docType === 'payment_release'
                          ? 'Download Payment Release PDF'
                          : docType === 'exp_application'
                          ? 'Download EXP Form PDF'
                          : docType === 'commercial_invoice' || docType === 'proforma_invoice'
                          ? 'Download Export Invoice PDF'
                          : 'Download Official PDF'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-4 py-3 rounded-xl bg-[#142A50] hover:bg-[#102647] text-white text-xs font-bold border border-white/10"
                    >
                      Print
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={sendingEmail || !buyerEmail}
                    onClick={() =>
                      dispatchEmailViaServer({
                        to: buyerEmail,
                        subject: `Redbird International · ${activeGeneratedDoc?.title || docType} (${activeGeneratedDoc?.id || ''})`,
                        recipientName: clientName,
                        recipientCompany: clientCompany,
                        documentId: activeGeneratedDoc?.id,
                        documentTitle: activeGeneratedDoc?.title,
                        verificationUrl: activeGeneratedDoc?.verificationUrl,
                        summaryText: activeGeneratedDoc?.documentSummary,
                        bodyText: docNotes
                      })
                    }
                    className="w-full py-2.5 rounded-xl bg-[#071426] hover:bg-[#142A50] disabled:opacity-50 text-[#12A9C9] text-xs font-bold border border-[#12A9C9]/30 transition-all"
                  >
                    {sendingEmail
                      ? 'Dispatching via Server...'
                      : buyerEmail
                      ? `Email Verified Notice to ${buyerEmail}`
                      : 'Enter Buyer Email in Tab 1 to Dispatch'}
                  </button>

                  {emailDispatchNotice && (
                    <div className="px-3 py-2 rounded-xl bg-[#071426] border border-[#12A9C9]/30 text-[11px] text-slate-200 flex justify-between items-center gap-2">
                      <span>{emailDispatchNotice}</span>
                      <button
                        type="button"
                        onClick={() => setEmailDispatchNotice(null)}
                        className="text-slate-400 hover:text-white shrink-0"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Document A4 Live Preview (Fixed 794px A4 Canvas inside Responsive Scroll Container) */}
              <div className="xl:col-span-7 overflow-x-auto pb-2">
                <div
                  className="bg-white text-slate-900 rounded-sm shadow-2xl overflow-hidden border border-slate-300 w-[794px] mx-auto"
                  ref={docRef}
                >
                <PrintableA4Documents
                  docType={docType}
                  generatedDoc={activeGeneratedDoc}
                  qrCodeUrl={qrCodeUrl}
                  clientName={clientName}
                  clientCompany={clientCompany}
                  clientAddress={clientAddress}
                  clientCountry={clientCountry}
                  buyerEmail={buyerEmail}
                  buyerPhone={buyerPhone}
                  buyerTaxId={buyerTaxId}
                  consigneeNotifyParty={consigneeNotifyParty}
                  lcIssuingBank={lcIssuingBank}
                  swiftCode={swiftCode}
                  incoterms={incoterms}
                  portOfLoading={portOfLoading}
                  portOfDischarge={portOfDischarge}
                  carrier={carrier}
                  vesselName={vesselName}
                  blNumber={blNumber}
                  etdDate={etdDate}
                  paymentTerms={paymentTerms}
                  delegatePassport={delegatePassport}
                  visitPurpose={visitPurpose}
                  visitDates={visitDates}
                  expNumber={expNumber}
                  lcNumber={lcNumber}
                  advisingBankName={advisingBankName}
                  advisingBankBranch={advisingBankBranch}
                  beneficiaryAccountNo={beneficiaryAccountNo}
                  ercNumber={ercNumber}
                  binNumber={binNumber}
                  releaseReference={releaseReference}
                  remittanceAmountUsd={remittanceAmountUsd}
                  enclosedDocsChecklist={enclosedDocsChecklist}
                  items={selectedItems}
                  amountPaid={amountPaid}
                  notes={docNotes}
                  includeInternalCosting={includeInternalCosting}
                  activeOrderRef={activeOrderRef}
                  activeHrEmployee={activeHrEmployee}
                />
                </div>
              </div>
            </div>
          </main>
        )}

        {/* Tab: Inquiries & Leads CRM */}
        {activeTab === 'inquiries' && (
          <main className="flex-1 min-w-0 space-y-6">
            <div className="p-6 rounded-2xl bg-[#102647]/60 border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-white text-lg font-display">Buyer Inquiries Management</h3>
                <p className="text-slate-400 text-xs">
                  Review buyer leads, run AI intelligence, or convert directly into a persistent Order & Buyer Profile
                </p>
              </div>

              <button
                onClick={loadInquiriesFromDb}
                className="px-4 py-2 bg-[#142A50] hover:bg-[#071426] text-slate-200 text-xs font-bold rounded-xl border border-white/10"
              >
                Refresh Feed
              </button>
            </div>

            {loadingInquiries ? (
              <div className="p-16 text-center text-slate-400">
                <div className="w-8 h-8 border-4 border-[#C86D78] border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                <p className="text-xs">Fetching inquiry pipeline from database...</p>
              </div>
            ) : inquiries.length === 0 ? (
              <div className="p-16 text-center text-slate-400 rounded-2xl bg-[#102647]/30 border border-white/5">
                <p className="text-base font-bold text-white mb-1">No Inquiries In Pipeline</p>
                <p className="text-xs">Submitted buyer inquiries will populate here in real-time.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-4">
                  {inquiries.map((inq) => (
                    <div
                      key={inq.id || inq.trackingNumber}
                      onClick={() => handleInquiryAiAnalysis(inq)}
                      className={`p-5 rounded-2xl border transition-all cursor-pointer ${
                        selectedInquiry?.id === inq.id
                          ? 'bg-[#142A50] border-[#C86D78] shadow-xl'
                          : 'bg-[#102647]/50 border-white/[0.07] hover:border-white/20'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-white text-base">{inq.name}</h4>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#12A9C9]/20 text-[#12A9C9] font-mono font-bold">
                              {inq.inquiryType}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 font-medium">
                            {inq.company} · {inq.country}
                          </p>
                        </div>
                        <span className="font-mono text-xs font-bold text-[#E4A0A5]">
                          {inq.trackingNumber || inq.id}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 line-clamp-2 mb-3 bg-[#071426]/60 p-2.5 rounded-lg border border-white/5">
                        {inq.message}
                      </p>

                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>
                          Target: <strong className="text-white">{inq.orderQuantity} pcs</strong>
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setInquiryForOrder(inq);
                              setActiveTab('finance');
                            }}
                            className="px-2.5 py-1 rounded bg-[#12A9C9]/20 hover:bg-[#12A9C9] text-[#12A9C9] hover:text-[#071426] font-bold transition-colors"
                          >
                            + Order Profile
                          </button>
                          <select
                            value={inq.status || 'pending'}
                            onChange={(e) => inq.id && handleStatusChange(inq.id, e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-[#071426] border border-white/10 rounded px-2 py-1 text-[11px] text-white"
                          >
                            <option value="pending">Pending</option>
                            <option value="in_review">In Review</option>
                            <option value="quoted">Quoted</option>
                            <option value="closed">Closed</option>
                          </select>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              inq.id && handleDeleteInquiry(inq.id);
                            }}
                            className="text-slate-500 hover:text-red-400 px-2 py-1"
                            title="Delete"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="lg:col-span-5 p-6 rounded-2xl bg-[#102647]/60 border border-white/[0.08] space-y-6">
                  {selectedInquiry ? (
                    <>
                      <div className="border-b border-white/10 pb-4 flex justify-between items-start gap-2">
                        <div>
                          <span className="text-xs font-mono font-bold text-[#D98282]">
                            {selectedInquiry.trackingNumber || selectedInquiry.id}
                          </span>
                          <h4 className="font-bold text-white text-lg">{selectedInquiry.company}</h4>
                          <p className="text-xs text-slate-300">
                            {selectedInquiry.name} ·{' '}
                            <a href={`mailto:${selectedInquiry.email}`} className="text-[#12A9C9] hover:underline">
                              {selectedInquiry.email}
                            </a>
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            setInquiryForOrder(selectedInquiry);
                            setActiveTab('finance');
                          }}
                          className="px-3 py-2 rounded-xl bg-[#12A9C9] hover:bg-[#17bce0] text-[#071426] text-[11px] font-bold shrink-0"
                        >
                          Convert to Order ↗
                        </button>
                      </div>

                      <div className="p-4 rounded-xl bg-[#071426] border border-[#12A9C9]/30 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#12A9C9] uppercase tracking-wider flex items-center gap-1.5">
                            <span>⚡</span> AI Business Intelligence
                          </span>
                          {loadingAi && (
                            <span className="text-[10px] text-slate-400 animate-pulse font-mono">Analyzing...</span>
                          )}
                        </div>

                        {aiAnalysisResult && (
                          <div className="space-y-2 text-xs">
                            <p>
                              <strong className="text-slate-400">Intent:</strong>{' '}
                              <span className="text-white">{aiAnalysisResult.intent}</span>
                            </p>
                            <p>
                              <strong className="text-slate-400">Priority:</strong>{' '}
                              <span className="text-[#E99A26] font-bold">{aiAnalysisResult.priority}</span> ·{' '}
                              <strong className="text-slate-400">Est. Volume:</strong>{' '}
                              <span className="text-emerald-400 font-mono font-bold">
                                {aiAnalysisResult.estimatedVolumeUSD}
                              </span>
                            </p>
                            <div>
                              <strong className="text-slate-400 block mb-1">Recommended Stocklot Matches:</strong>
                              <div className="flex flex-wrap gap-1">
                                {aiAnalysisResult.recommendedStockMatches?.map((m: string) => (
                                  <span
                                    key={m}
                                    className="px-2 py-0.5 rounded bg-[#102647] text-white text-[10px] border border-white/10"
                                  >
                                    {m}
                                  </span>
                                ))}
                              </div>
                            </div>
                            <p className="text-[11px] text-slate-300 bg-white/5 p-2 rounded leading-relaxed mt-2">
                              <strong>Recommended Action:</strong> {aiAnalysisResult.suggestedNextStep}
                            </p>
                          </div>
                        )}
                      </div>

                      {aiDraftedReply && (
                        <div className="space-y-2">
                          <label className="block text-xs font-bold text-white uppercase tracking-wider">
                            AI Drafted Export Correspondence
                          </label>
                          <textarea
                            rows={8}
                            value={aiDraftedReply}
                            onChange={(e) => setAiDraftedReply(e.target.value)}
                            className="w-full p-3 rounded-xl bg-[#071426] border border-white/10 text-xs text-slate-200 font-mono leading-relaxed focus:outline-none focus:border-[#C86D78]"
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={sendingEmail}
                              onClick={() =>
                                dispatchEmailViaServer({
                                  to: selectedInquiry.email,
                                  subject: `Redbird International · Re: Inquiry ${selectedInquiry.trackingNumber || ''}`,
                                  recipientName: selectedInquiry.name,
                                  recipientCompany: selectedInquiry.company,
                                  documentId: selectedInquiry.trackingNumber || selectedInquiry.id,
                                  documentTitle: 'Export Quotation & Trade Response',
                                  bodyText: aiDraftedReply
                                })
                              }
                              className="flex-1 py-2.5 px-3 rounded-lg bg-[#12A9C9] hover:bg-[#17bce0] disabled:opacity-60 text-[#071426] text-xs font-extrabold text-center transition-all"
                            >
                              {sendingEmail ? 'Sending...' : 'Send Email Directly'}
                            </button>
                            <a
                              href={`mailto:${selectedInquiry.email}?subject=Redbird%20International%20-%20Re:%20Inquiry%20${selectedInquiry.trackingNumber || ''}&body=${encodeURIComponent(aiDraftedReply)}`}
                              className="px-4 py-2.5 rounded-lg bg-[#C86D78] hover:bg-[#d97c88] text-white text-xs font-bold text-center transition-all"
                            >
                              Mail App
                            </a>
                            <button
                              type="button"
                              onClick={() => navigator.clipboard?.writeText(aiDraftedReply)}
                              className="px-4 py-2.5 rounded-lg bg-[#142A50] hover:bg-[#102647] text-white text-xs font-bold border border-white/10"
                            >
                              Copy
                            </button>
                          </div>
                          {emailDispatchNotice && (
                            <p className="text-[11px] text-[#12A9C9] bg-[#071426] p-2.5 rounded-lg border border-[#12A9C9]/25">
                              {emailDispatchNotice}
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="py-20 text-center text-slate-400">
                      <p className="text-xs">Click an inquiry to run AI business classification and review details.</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </main>
        )}

        {/* Tab: QR Security Registry */}
        {activeTab === 'registry' && (
          <main className="flex-1 min-w-0 space-y-6">
            <div className="p-6 rounded-2xl bg-[#102647]/60 border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-white text-lg font-display">Issued Documents &amp; Security Registry</h3>
                <p className="text-slate-400 text-xs">
                  Centrally registered documents verifiable by customs authorities via QR scan
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={savingStrictSetting}
                  onClick={toggleStrictVerificationMode}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                    strictVerification
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {strictVerification ? 'Strict DB-Only Mode: ON' : 'Strict DB-Only Mode: OFF (Demo Fallback)'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const headers = ['Verification ID', 'Document Type', 'Title', 'Recipient Company', 'Recipient Name', 'Issue Date', 'Status', 'Summary'];
                    const rows = history.map((d) => [d.id, d.type, d.title, d.recipientCompany, d.recipientName, d.date, d.status, d.documentSummary]);
                    downloadCsvFile(`Redbird-QR-Registry-${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
                  }}
                  className="px-3.5 py-2 bg-[#071426] hover:bg-[#142A50] text-[#12A9C9] text-xs font-bold rounded-xl border border-[#12A9C9]/30"
                >
                  Export Registry CSV
                </button>
                <button
                  onClick={loadDocumentsFromDb}
                  className="px-4 py-2 bg-[#142A50] hover:bg-[#071426] text-white text-xs font-bold rounded-xl border border-white/10"
                >
                  Refresh Registry
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-[#102647]/40 border border-white/[0.08] overflow-x-auto">
              <table className="w-full min-w-[680px] text-xs">
                <thead>
                  <tr className="bg-[#071426] text-slate-400 border-b border-white/10">
                    <th className="py-3 px-4 text-left font-bold">VERIFICATION ID</th>
                    <th className="py-3 px-4 text-left font-bold">TYPE</th>
                    <th className="py-3 px-4 text-left font-bold">RECIPIENT</th>
                    <th className="py-3 px-4 text-center font-bold">ISSUE DATE</th>
                    <th className="py-3 px-4 text-center font-bold">STATUS</th>
                    <th className="py-3 px-4 text-right font-bold">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {history.map((docItem) => (
                    <tr key={docItem.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#D98282]">{docItem.id}</td>
                      <td className="py-3.5 px-4 text-white font-medium">{docItem.type.replace(/_/g, ' ')}</td>
                      <td className="py-3.5 px-4 text-slate-300">{docItem.recipientCompany}</td>
                      <td className="py-3.5 px-4 text-center text-slate-400 font-mono">{docItem.date}</td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-400 font-mono text-[10px] font-bold">
                          {docItem.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <a
                          href={`/verify?doc=${docItem.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1 rounded bg-[#071426] hover:bg-[#142A50] text-[#12A9C9] font-bold text-[11px] border border-white/10"
                        >
                          Verify Online ↗
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </main>
        )}

        {/* Tab: Staff Roles & Access RBAC */}
        {activeTab === 'access' && (
          <AdminAccessControl
            currentUserEmail={currentUser?.email || PRIMARY_OWNER_EMAIL}
            currentUserRole={userRole}
          />
        )}

        {/* Tab: Cloud Run Always-On & Hosting Architecture */}
        {activeTab === 'hosting' && (
          <main className="flex-1 min-w-0 space-y-6">
            <div className="p-6 rounded-2xl bg-[#102647]/65 border border-white/[0.08] space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#12A9C9] block mb-1">
                    Always-Active Production Container · Google Cloud Run
                  </span>
                  <h3 className="text-2xl font-bold text-white font-display">
                    Cloud Run Always-On &amp; Live Server Control Center
                  </h3>
                  <p className="text-xs text-slate-300 mt-1">
                    Pre-configured with <code className="text-[#12A9C9]">Dockerfile</code>, <code className="text-[#12A9C9]">service.yaml</code> (<code className="text-emerald-300">minScale: 1</code> + Always-On CPU), and <code className="text-[#12A9C9]">cloudbuild.yaml</code>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={checkCloudRunHealth}
                  className="px-4 py-2.5 rounded-xl bg-[#12A9C9] hover:bg-[#17bce0] text-[#071426] text-xs font-extrabold shrink-0"
                >
                  Ping Live Server Health
                </button>
              </div>

              {/* Live Container Telemetry Strip */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-mono text-xs">
                <div className="p-3.5 rounded-xl bg-[#071426]/90 border border-white/10">
                  <span className="text-[10px] text-slate-400 font-sans uppercase block">Server Connection</span>
                  <strong className={cloudHealth.ok ? 'text-emerald-400' : 'text-amber-400'}>
                    {cloudHealth.checked ? (cloudHealth.ok ? 'ACTIVE · 200 OK' : 'UNREACHABLE') : 'Checking...'}
                  </strong>
                </div>
                <div className="p-3.5 rounded-xl bg-[#071426]/90 border border-white/10">
                  <span className="text-[10px] text-slate-400 font-sans uppercase block">Runtime &amp; Port</span>
                  <strong className="text-white">
                    {cloudHealth.nodeVersion || 'Node 22'} · Port {cloudHealth.port || 8080}
                  </strong>
                </div>
                <div className="p-3.5 rounded-xl bg-[#071426]/90 border border-white/10">
                  <span className="text-[10px] text-slate-400 font-sans uppercase block">Gemini AI Engine</span>
                  <strong className={cloudHealth.aiConfigured ? 'text-emerald-400' : 'text-amber-400'}>
                    {cloudHealth.aiConfigured ? 'CONFIGURED' : 'KEY NEEDED'}
                  </strong>
                </div>
                <div className="p-3.5 rounded-xl bg-[#071426]/90 border border-white/10">
                  <span className="text-[10px] text-slate-400 font-sans uppercase block">Direct Email Dispatch</span>
                  <strong className={cloudHealth.emailConfigured ? 'text-emerald-400' : 'text-[#E4A0A5]'}>
                    {cloudHealth.emailConfigured ? `ACTIVE (${cloudHealth.emailProvider?.toUpperCase()})` : 'EML FALLBACK (.env)'}
                  </strong>
                </div>
              </div>

              {/* Active App URL Directory */}
              <div className="p-5 rounded-xl bg-[#071426]/90 border border-[#12A9C9]/25 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#12A9C9]">
                  Active Platform URLs (Live Origin)
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                  <div className="p-3 rounded-lg bg-[#102647]/70 border border-white/10">
                    <p className="text-[10px] text-slate-400 font-sans uppercase font-bold">Public Corporate Website</p>
                    <p className="text-white font-bold mt-0.5 break-all">{window.location.origin}/</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#102647]/70 border border-white/10">
                    <p className="text-[10px] text-[#D98282] font-sans uppercase font-bold">Private Admin Portal (Hidden)</p>
                    <p className="text-[#E4A0A5] font-bold mt-0.5 break-all">{window.location.origin}/#admin</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#102647]/70 border border-white/10">
                    <p className="text-[10px] text-[#12A9C9] font-sans uppercase font-bold">QR Document Verification</p>
                    <p className="text-[#12A9C9] font-bold mt-0.5 break-all">{window.location.origin}/verify?doc=ID</p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#102647]/70 border border-white/10">
                    <p className="text-[10px] text-emerald-400 font-sans uppercase font-bold">Always-On Health &amp; API Endpoints</p>
                    <p className="text-emerald-400 font-bold mt-0.5 break-all">
                      /healthz · /api/health · /api/send-document · /api/ai/*
                    </p>
                  </div>
                </div>
              </div>

              {/* Always-Active Google Cloud Run Deployment & Free Custom Domain Mapping */}
              <div className="p-5 rounded-xl bg-[#071426]/90 border border-emerald-500/25 text-xs space-y-4 font-mono text-slate-300">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-white font-bold uppercase text-xs font-sans">
                    Google Cloud Run Hosting &amp; Free Custom Domain (redbird-international.com)
                  </p>
                  <span className="text-[10px] font-bold text-emerald-400 uppercase font-sans">min-instances=1 · asia-southeast1</span>
                </div>
                <p className="font-sans text-slate-400">
                  Deploy directly from AI Studio&apos;s top-right <strong className="text-white">Deploy to Cloud Run</strong> button, or run in Cloud Shell (<code className="text-white">./deploy-cloudrun.sh</code>) for an always-warm server in <code className="text-[#12A9C9]">asia-southeast1</code>:
                </p>
                <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[#102647] border border-white/10 overflow-x-auto">
                  <code className="whitespace-nowrap">
                    gcloud run deploy redbird-international --source . --region asia-southeast1 --allow-unauthenticated --port 8080 --min-instances 1 --cpu 1 --memory 1Gi --no-cpu-throttling --set-env-vars NODE_ENV=production,GEMINI_API_KEY=YOUR_KEY
                  </code>
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard?.writeText(
                        'gcloud run deploy redbird-international --source . --region asia-southeast1 --allow-unauthenticated --port 8080 --min-instances 1 --cpu 1 --memory 1Gi --no-cpu-throttling --set-env-vars NODE_ENV=production,GEMINI_API_KEY=YOUR_KEY'
                      )
                    }
                    className="px-2.5 py-1 rounded bg-[#12A9C9] hover:bg-[#17bce0] text-[#071426] font-sans font-bold text-[10px] shrink-0"
                  >
                    Copy CLI
                  </button>
                </div>

                <div className="space-y-2">
                  <p className="font-sans text-[11px] font-bold uppercase tracking-wider text-[#12A9C9]">
                    Free Custom Domain Mapping (No Load Balancer Cost)
                  </p>
                  <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[#102647] border border-[#12A9C9]/25 overflow-x-auto">
                    <code className="whitespace-nowrap">
                      gcloud beta run domain-mappings create --service=redbird-international --domain=redbird-international.com --region=asia-southeast1
                    </code>
                    <button
                      type="button"
                      onClick={() =>
                        navigator.clipboard?.writeText(
                          'gcloud beta run domain-mappings create --service=redbird-international --domain=redbird-international.com --region=asia-southeast1 && gcloud beta run domain-mappings create --service=redbird-international --domain=www.redbird-international.com --region=asia-southeast1'
                        )
                      }
                      className="px-2.5 py-1 rounded bg-[#C86D78] hover:bg-[#D98282] text-white font-sans font-bold text-[10px] shrink-0"
                    >
                      Copy Domain CLI
                    </button>
                  </div>
                </div>

                <div className="font-sans text-[11px] text-slate-300 grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
                  <div className="p-2.5 rounded-lg bg-[#102647]/60 border border-white/5">
                    <strong className="text-white block">1. Direct AI Studio Deploy</strong>
                    <span className="text-slate-400"><code>package.json</code> uses <code>npm run build</code> + <code>node server.ts</code>, ready for AI Studio&apos;s Cloud Run deployment button.</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#102647]/60 border border-white/5">
                    <strong className="text-white block">2. Free SSL &amp; Auth Domain</strong>
                    <span className="text-slate-400">Add Cloud Run&apos;s DNS records (<code>A</code>/<code>AAAA</code>/<code>ghs.googlehosted.com</code>) at your registrar and allowlist <code>redbird-international.com</code> in Firebase Auth.</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#102647]/60 border border-white/5">
                    <strong className="text-white block">3. Direct Email SMTP</strong>
                    <span className="text-slate-400">Add <code>RESEND_API_KEY</code> or <code>SMTP_HOST / SMTP_USER / SMTP_PASS</code> in Cloud Run Variables for 1-click buyer emails.</span>
                  </div>
                </div>
              </div>
            </div>
          </main>
        )}
      </div>
    </div>
  );
};

export default AdminPortal;
