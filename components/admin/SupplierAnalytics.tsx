import React, { useState, useEffect, useMemo } from 'react';
import { db, handleFirestoreError, OperationType } from '../../src/firebase';
import { collection, doc, getDocs, limit, query, setDoc } from 'firebase/firestore';
import {
  AuditOutcome,
  ComplianceStatus,
  SupplierAuditRecord,
  SupplierProfile
} from '../../types';

interface SupplierAnalyticsProps {
  onDataSummaryChange?: (summary: {
    supplierCount: number;
    certifiedCount: number;
    avgQualityScore: number;
    avgOnTimeRate: number;
    avgDefectRate: number;
  }) => void;
}

const DIVISIONS = [
  'Knitwear Division',
  'Denim Millworks',
  'Outerwear Technicals',
  'Organic Jersey Line',
  'Athletic Fleece Unit',
  'Woven Tailoring'
];

export const INITIAL_SEED_SUPPLIERS: SupplierProfile[] = [
  {
    id: 'RBI-SUP-101',
    name: 'Gazipur Knit Composite Ltd.',
    facilityLocation: 'Gazipur EPZ, Dhaka',
    division: 'Knitwear Division',
    complianceStatus: 'Certified',
    tier: 'Tier-1 Strategic',
    overallScore: 95.4,
    qualityAuditScore: 96.2,
    onTimeDeliveryRate: 97.8,
    socialComplianceScore: 95.0,
    environmentalScore: 94.0,
    documentationAccuracy: 94.0,
    defectRatePercent: 0.78,
    leadTimeVarianceDays: -1.2,
    completedLots: 42,
    lastAuditDate: '2026-11-18',
    nextAuditDue: '2027-05-18',
    certifications: ['OEKO-TEX 100', 'BSCI Grade A', 'GOTS', 'ISO 9001'],
    contactPerson: 'Engr. Kamrul Hasan',
    contactEmail: 'qa@gazipurknit.example.com',
    monthlyMetrics: [
      { month: 'Jul', onTimeRate: 96.0, aqlPassRate: 97.5, defectRate: 0.92, auditScore: 94.8, shipmentsCount: 6 },
      { month: 'Aug', onTimeRate: 96.8, aqlPassRate: 98.0, defectRate: 0.88, auditScore: 95.1, shipmentsCount: 7 },
      { month: 'Sep', onTimeRate: 97.2, aqlPassRate: 98.4, defectRate: 0.84, auditScore: 95.4, shipmentsCount: 7 },
      { month: 'Oct', onTimeRate: 97.5, aqlPassRate: 98.6, defectRate: 0.80, auditScore: 95.9, shipmentsCount: 8 },
      { month: 'Nov', onTimeRate: 98.1, aqlPassRate: 99.0, defectRate: 0.75, auditScore: 96.2, shipmentsCount: 7 },
      { month: 'Dec', onTimeRate: 97.8, aqlPassRate: 98.9, defectRate: 0.78, auditScore: 96.2, shipmentsCount: 7 }
    ]
  },
  {
    id: 'RBI-SUP-102',
    name: 'Padma Denim & Indigo Millworks',
    facilityLocation: 'Savar Industrial Belt, Dhaka',
    division: 'Denim Millworks',
    complianceStatus: 'Certified',
    tier: 'Tier-1 Strategic',
    overallScore: 93.1,
    qualityAuditScore: 94.5,
    onTimeDeliveryRate: 95.2,
    socialComplianceScore: 92.0,
    environmentalScore: 93.0,
    documentationAccuracy: 91.0,
    defectRatePercent: 1.04,
    leadTimeVarianceDays: 0.4,
    completedLots: 34,
    lastAuditDate: '2026-10-29',
    nextAuditDue: '2027-04-29',
    certifications: ['OEKO-TEX 100', 'ZDHC Level 3', 'RSC Accord', 'WRAP Gold'],
    contactPerson: 'Farhana Yasmin',
    contactEmail: 'compliance@padmadenim.example.com',
    monthlyMetrics: [
      { month: 'Jul', onTimeRate: 93.5, aqlPassRate: 96.0, defectRate: 1.18, auditScore: 92.8, shipmentsCount: 5 },
      { month: 'Aug', onTimeRate: 94.0, aqlPassRate: 96.5, defectRate: 1.12, auditScore: 93.2, shipmentsCount: 6 },
      { month: 'Sep', onTimeRate: 94.8, aqlPassRate: 97.0, defectRate: 1.09, auditScore: 93.9, shipmentsCount: 6 },
      { month: 'Oct', onTimeRate: 95.0, aqlPassRate: 97.4, defectRate: 1.05, auditScore: 94.4, shipmentsCount: 6 },
      { month: 'Nov', onTimeRate: 95.5, aqlPassRate: 97.8, defectRate: 1.02, auditScore: 94.5, shipmentsCount: 6 },
      { month: 'Dec', onTimeRate: 95.2, aqlPassRate: 97.6, defectRate: 1.04, auditScore: 94.5, shipmentsCount: 5 }
    ]
  },
  {
    id: 'RBI-SUP-103',
    name: 'Meghna Technical Outerwear Co.',
    facilityLocation: 'Chittagong CEPZ',
    division: 'Outerwear Technicals',
    complianceStatus: 'Certified',
    tier: 'Tier-1 Strategic',
    overallScore: 91.8,
    qualityAuditScore: 92.8,
    onTimeDeliveryRate: 94.1,
    socialComplianceScore: 91.0,
    environmentalScore: 90.0,
    documentationAccuracy: 91.0,
    defectRatePercent: 1.22,
    leadTimeVarianceDays: 0.8,
    completedLots: 27,
    lastAuditDate: '2026-11-05',
    nextAuditDue: '2027-05-05',
    certifications: ['ISO 9001', 'RCS Recycled', 'BSCI Grade A'],
    contactPerson: 'Rezaul Karim',
    contactEmail: 'exports@meghnatech.example.com',
    monthlyMetrics: [
      { month: 'Jul', onTimeRate: 92.0, aqlPassRate: 95.1, defectRate: 1.40, auditScore: 91.0, shipmentsCount: 4 },
      { month: 'Aug', onTimeRate: 93.1, aqlPassRate: 95.8, defectRate: 1.33, auditScore: 91.6, shipmentsCount: 4 },
      { month: 'Sep', onTimeRate: 93.8, aqlPassRate: 96.1, defectRate: 1.29, auditScore: 92.1, shipmentsCount: 5 },
      { month: 'Oct', onTimeRate: 94.0, aqlPassRate: 96.4, defectRate: 1.25, auditScore: 92.5, shipmentsCount: 5 },
      { month: 'Nov', onTimeRate: 94.4, aqlPassRate: 96.9, defectRate: 1.20, auditScore: 92.8, shipmentsCount: 5 },
      { month: 'Dec', onTimeRate: 94.1, aqlPassRate: 96.8, defectRate: 1.22, auditScore: 92.8, shipmentsCount: 4 }
    ]
  },
  {
    id: 'RBI-SUP-104',
    name: 'Narayanganj Organic Jersey Unit',
    facilityLocation: 'Narayanganj BSCIC',
    division: 'Organic Jersey Line',
    complianceStatus: 'Certified',
    tier: 'Tier-2 Approved',
    overallScore: 89.6,
    qualityAuditScore: 90.4,
    onTimeDeliveryRate: 91.5,
    socialComplianceScore: 89.0,
    environmentalScore: 91.0,
    documentationAccuracy: 86.0,
    defectRatePercent: 1.41,
    leadTimeVarianceDays: 1.5,
    completedLots: 29,
    lastAuditDate: '2026-10-14',
    nextAuditDue: '2027-04-14',
    certifications: ['BCI Cotton', 'OEKO-TEX 100', 'RSC Accord'],
    contactPerson: 'Mahmudul Islam',
    contactEmail: 'qc@njersey.example.com',
    monthlyMetrics: [
      { month: 'Jul', onTimeRate: 89.5, aqlPassRate: 93.8, defectRate: 1.58, auditScore: 88.9, shipmentsCount: 5 },
      { month: 'Aug', onTimeRate: 90.2, aqlPassRate: 94.2, defectRate: 1.52, auditScore: 89.4, shipmentsCount: 5 },
      { month: 'Sep', onTimeRate: 90.8, aqlPassRate: 94.8, defectRate: 1.48, auditScore: 89.8, shipmentsCount: 5 },
      { month: 'Oct', onTimeRate: 91.1, aqlPassRate: 95.1, defectRate: 1.45, auditScore: 90.2, shipmentsCount: 5 },
      { month: 'Nov', onTimeRate: 91.8, aqlPassRate: 95.4, defectRate: 1.39, auditScore: 90.5, shipmentsCount: 5 },
      { month: 'Dec', onTimeRate: 91.5, aqlPassRate: 95.2, defectRate: 1.41, auditScore: 90.4, shipmentsCount: 4 }
    ]
  },
  {
    id: 'RBI-SUP-105',
    name: 'Ashulia Terry & Fleece Apparel',
    facilityLocation: 'Ashulia, Savar',
    division: 'Athletic Fleece Unit',
    complianceStatus: 'Conditional',
    tier: 'Tier-2 Approved',
    overallScore: 81.2,
    qualityAuditScore: 83.5,
    onTimeDeliveryRate: 84.0,
    socialComplianceScore: 82.0,
    environmentalScore: 78.0,
    documentationAccuracy: 79.0,
    defectRatePercent: 2.18,
    leadTimeVarianceDays: 3.4,
    completedLots: 19,
    lastAuditDate: '2026-11-22',
    nextAuditDue: '2027-01-22',
    certifications: ['BSCI Grade B', 'RSC CAPA Active'],
    contactPerson: 'Shafiqur Rahman',
    contactEmail: 'ops@ashuliafleece.example.com',
    monthlyMetrics: [
      { month: 'Jul', onTimeRate: 85.4, aqlPassRate: 90.0, defectRate: 2.05, auditScore: 84.5, shipmentsCount: 3 },
      { month: 'Aug', onTimeRate: 84.8, aqlPassRate: 89.4, defectRate: 2.10, auditScore: 84.0, shipmentsCount: 3 },
      { month: 'Sep', onTimeRate: 83.2, aqlPassRate: 88.8, defectRate: 2.25, auditScore: 83.2, shipmentsCount: 4 },
      { month: 'Oct', onTimeRate: 83.6, aqlPassRate: 89.0, defectRate: 2.22, auditScore: 83.3, shipmentsCount: 3 },
      { month: 'Nov', onTimeRate: 83.9, aqlPassRate: 89.2, defectRate: 2.20, auditScore: 83.4, shipmentsCount: 3 },
      { month: 'Dec', onTimeRate: 84.0, aqlPassRate: 89.5, defectRate: 2.18, auditScore: 83.5, shipmentsCount: 3 }
    ]
  },
  {
    id: 'RBI-SUP-106',
    name: 'Dhaka Woven Tailoring Complex',
    facilityLocation: 'Tongi Industrial Area',
    division: 'Woven Tailoring',
    complianceStatus: 'Under Review',
    tier: 'Probationary',
    overallScore: 74.5,
    qualityAuditScore: 76.0,
    onTimeDeliveryRate: 79.2,
    socialComplianceScore: 75.0,
    environmentalScore: 71.0,
    documentationAccuracy: 72.0,
    defectRatePercent: 2.85,
    leadTimeVarianceDays: 5.1,
    completedLots: 11,
    lastAuditDate: '2026-12-01',
    nextAuditDue: '2027-01-05',
    certifications: ['ISO 9001', 'ETP Upgrade In Progress'],
    contactPerson: 'Nusrat Jahan',
    contactEmail: 'quality@dhakawoven.example.com',
    monthlyMetrics: [
      { month: 'Jul', onTimeRate: 81.0, aqlPassRate: 86.2, defectRate: 2.65, auditScore: 77.4, shipmentsCount: 2 },
      { month: 'Aug', onTimeRate: 80.5, aqlPassRate: 85.5, defectRate: 2.74, auditScore: 76.9, shipmentsCount: 2 },
      { month: 'Sep', onTimeRate: 79.8, aqlPassRate: 85.0, defectRate: 2.80, auditScore: 76.5, shipmentsCount: 2 },
      { month: 'Oct', onTimeRate: 79.0, aqlPassRate: 84.4, defectRate: 2.90, auditScore: 76.1, shipmentsCount: 2 },
      { month: 'Nov', onTimeRate: 78.6, aqlPassRate: 84.1, defectRate: 2.92, auditScore: 75.8, shipmentsCount: 2 },
      { month: 'Dec', onTimeRate: 79.2, aqlPassRate: 84.8, defectRate: 2.85, auditScore: 76.0, shipmentsCount: 1 }
    ]
  }
];

const INITIAL_SEED_AUDITS: SupplierAuditRecord[] = [
  {
    id: 'RBI-AUD-2026-901',
    supplierId: 'RBI-SUP-101',
    supplierName: 'Gazipur Knit Composite Ltd.',
    auditDate: '2026-11-18',
    auditor: 'Redbird QA Directorate (A. Rahman)',
    auditCategory: 'Pre-Shipment AQL 1.5',
    qualityScore: 96.2,
    complianceScore: 95.0,
    defectRatePercent: 0.78,
    onTimeDeliveryScore: 97.8,
    outcome: 'Passed',
    findingsSummary: 'All 52 export master cartons passed 1.0mm ferrous needle scan and ISO 105 wash fastness Grade 4.5+.',
    correctiveActions: 'None required. Approved for direct Chittagong port customs sealing.'
  },
  {
    id: 'RBI-AUD-2026-902',
    supplierId: 'RBI-SUP-102',
    supplierName: 'Padma Denim & Indigo Millworks',
    auditDate: '2026-10-29',
    auditor: 'SGS Third-Party Joint Team',
    auditCategory: 'Environmental ETP',
    qualityScore: 94.5,
    complianceScore: 93.0,
    defectRatePercent: 1.04,
    onTimeDeliveryScore: 95.2,
    outcome: 'Passed',
    findingsSummary: 'Closed-loop indigo effluent treatment verified below ZDHC discharge thresholds; shrinkage tested at 2.1%.',
    correctiveActions: 'Maintain bi-monthly chemical inventory digital logs.'
  },
  {
    id: 'RBI-AUD-2026-903',
    supplierId: 'RBI-SUP-105',
    supplierName: 'Ashulia Terry & Fleece Apparel',
    auditDate: '2026-11-22',
    auditor: 'Redbird QA Directorate (T. Chowdhury)',
    auditCategory: 'Inline Fabric & Shade',
    qualityScore: 83.5,
    complianceScore: 82.0,
    defectRatePercent: 2.18,
    onTimeDeliveryScore: 84.0,
    outcome: 'CAPA Required',
    findingsSummary: 'Minor shade variation spotted between dye lot #14 and #16 on heavyweight French terry sleeve ribs.',
    correctiveActions: '100% lightbox shade segregation mandated prior to final carton packing; re-audit due Jan 2027.'
  },
  {
    id: 'RBI-AUD-2026-904',
    supplierId: 'RBI-SUP-106',
    supplierName: 'Dhaka Woven Tailoring Complex',
    auditDate: '2026-12-01',
    auditor: 'Redbird Compliance Desk',
    auditCategory: 'Social & Fire Safety',
    qualityScore: 76.0,
    complianceScore: 73.0,
    defectRatePercent: 2.85,
    onTimeDeliveryScore: 79.2,
    outcome: 'CAPA Required',
    findingsSummary: 'Secondary boiler safety valve inspection certificate renewal pending and stitch puckering above 2.5% AQL threshold.',
    correctiveActions: 'Hold new Tier-1 contract allocations until boiler certification and Juki feed-dog recalibration complete.'
  }
];

function computeOverallScore(s: {
  qualityAuditScore: number;
  onTimeDeliveryRate: number;
  socialComplianceScore: number;
  environmentalScore: number;
  documentationAccuracy: number;
}): number {
  const weighted =
    s.qualityAuditScore * 0.30 +
    s.onTimeDeliveryRate * 0.25 +
    s.socialComplianceScore * 0.20 +
    s.environmentalScore * 0.15 +
    s.documentationAccuracy * 0.10;
  return Number(weighted.toFixed(1));
}

const SupplierAnalytics: React.FC<SupplierAnalyticsProps> = ({ onDataSummaryChange }) => {
  const [suppliers, setSuppliers] = useState<SupplierProfile[]>(INITIAL_SEED_SUPPLIERS);
  const [audits, setAudits] = useState<SupplierAuditRecord[]>(INITIAL_SEED_AUDITS);
  const [loadingDb, setLoadingDb] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Analytics Filters & Controls
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ComplianceStatus>('All');
  const [divisionFilter, setDivisionFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'score_desc' | 'defect_asc' | 'ontime_desc' | 'lots_desc'>('score_desc');
  const [timeframeMonths, setTimeframeMonths] = useState<3 | 6>(6);
  const [chartMode, setChartMode] = useState<'trend' | 'comparison' | 'defects'>('trend');
  const [trendScope, setTrendScope] = useState<'network' | 'selected'>('network');

  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(INITIAL_SEED_SUPPLIERS[0].id);
  const [showAllAudits, setShowAllAudits] = useState<boolean>(false);

  // Interactive Chart Hover Tooltips
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [hoveredRadarAxis, setHoveredRadarAxis] = useState<number | null>(null);
  const [hoveredSupplierBarId, setHoveredSupplierBarId] = useState<string | null>(null);

  // Modals: Log Quality Audit & Add Supplier
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [auditForm, setAuditForm] = useState({
    supplierId: INITIAL_SEED_SUPPLIERS[0].id,
    auditCategory: 'Pre-Shipment AQL 1.5' as SupplierAuditRecord['auditCategory'],
    auditor: 'Redbird QA Directorate',
    auditDate: new Date().toISOString().split('T')[0],
    qualityScore: 94.0,
    complianceScore: 92.0,
    onTimeDeliveryScore: 95.0,
    defectRatePercent: 1.05,
    outcome: 'Passed' as AuditOutcome,
    findingsSummary: '',
    correctiveActions: ''
  });

  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [supplierForm, setSupplierForm] = useState({
    name: '',
    facilityLocation: '',
    division: DIVISIONS[0],
    tier: 'Tier-2 Approved' as SupplierProfile['tier'],
    complianceStatus: 'Certified' as ComplianceStatus,
    qualityAuditScore: 90,
    onTimeDeliveryRate: 92,
    socialComplianceScore: 90,
    environmentalScore: 88,
    documentationAccuracy: 90,
    defectRatePercent: 1.3,
    completedLots: 5,
    certificationsText: 'OEKO-TEX 100, ISO 9001',
    contactPerson: '',
    contactEmail: ''
  });

  useEffect(() => {
    loadSuppliersAndAudits();
  }, []);

  const loadSuppliersAndAudits = async () => {
    if (!db) return;
    setLoadingDb(true);
    setDbError(null);
    try {
      const [supSnap, audSnap] = await Promise.all([
        getDocs(query(collection(db, 'suppliers'), limit(50))),
        getDocs(query(collection(db, 'supplier_audits'), limit(100)))
      ]);

      if (!supSnap.empty) {
        const dbSuppliers = supSnap.docs.map((d) => ({ id: d.id, ...d.data() } as SupplierProfile));
        // Merge seeded suppliers not yet in Firestore with live Firestore suppliers
        const mergedMap = new Map<string, SupplierProfile>();
        INITIAL_SEED_SUPPLIERS.forEach((s) => mergedMap.set(s.id, s));
        dbSuppliers.forEach((s) => mergedMap.set(s.id, s));
        const merged = Array.from(mergedMap.values());
        setSuppliers(merged);
        if (!merged.some((s) => s.id === selectedSupplierId)) {
          setSelectedSupplierId(merged[0].id);
        }
      }

      if (!audSnap.empty) {
        const dbAudits = audSnap.docs.map((d) => ({ id: d.id, ...d.data() } as SupplierAuditRecord));
        const auditMap = new Map<string, SupplierAuditRecord>();
        INITIAL_SEED_AUDITS.forEach((a) => auditMap.set(a.id, a));
        dbAudits.forEach((a) => auditMap.set(a.id, a));
        const mergedAudits = Array.from(auditMap.values()).sort((a, b) =>
          b.auditDate.localeCompare(a.auditDate)
        );
        setAudits(mergedAudits);
      }
    } catch (err: any) {
      console.warn('Supplier analytics DB sync notice:', err);
      setDbError('Loaded local audit baseline; live Firestore sync requires authorized admin permissions.');
    } finally {
      setLoadingDb(false);
    }
  };

  // Notify parent telemetry summary
  const networkBenchmarks = useMemo(() => {
    const count = suppliers.length || 1;
    const avgOverall = suppliers.reduce((s, x) => s + x.overallScore, 0) / count;
    const avgQuality = suppliers.reduce((s, x) => s + x.qualityAuditScore, 0) / count;
    const avgOnTime = suppliers.reduce((s, x) => s + x.onTimeDeliveryRate, 0) / count;
    const avgSocial = suppliers.reduce((s, x) => s + x.socialComplianceScore, 0) / count;
    const avgEnv = suppliers.reduce((s, x) => s + x.environmentalScore, 0) / count;
    const avgDocs = suppliers.reduce((s, x) => s + x.documentationAccuracy, 0) / count;
    const avgDefect = suppliers.reduce((s, x) => s + x.defectRatePercent, 0) / count;
    const certifiedCount = suppliers.filter((x) => x.complianceStatus === 'Certified').length;
    const flaggedCount = suppliers.filter(
      (x) => x.complianceStatus === 'Conditional' || x.complianceStatus === 'Under Review' || x.complianceStatus === 'Suspended'
    ).length;
    const totalLots = suppliers.reduce((s, x) => s + x.completedLots, 0);

    return {
      avgOverall,
      avgQuality,
      avgOnTime,
      avgSocial,
      avgEnv,
      avgDocs,
      avgDefect,
      certifiedCount,
      flaggedCount,
      totalLots
    };
  }, [suppliers]);

  useEffect(() => {
    onDataSummaryChange?.({
      supplierCount: suppliers.length,
      certifiedCount: networkBenchmarks.certifiedCount,
      avgQualityScore: Number(networkBenchmarks.avgQuality.toFixed(1)),
      avgOnTimeRate: Number(networkBenchmarks.avgOnTime.toFixed(1)),
      avgDefectRate: Number(networkBenchmarks.avgDefect.toFixed(2))
    });
  }, [suppliers.length, networkBenchmarks, onDataSummaryChange]);

  const filteredSuppliers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = suppliers.filter((s) => {
      if (statusFilter !== 'All' && s.complianceStatus !== statusFilter) return false;
      if (divisionFilter !== 'All' && s.division !== divisionFilter) return false;
      if (q) {
        const hay = `${s.id} ${s.name} ${s.facilityLocation} ${s.division} ${s.certifications.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'defect_asc') return a.defectRatePercent - b.defectRatePercent;
      if (sortBy === 'ontime_desc') return b.onTimeDeliveryRate - a.onTimeDeliveryRate;
      if (sortBy === 'lots_desc') return b.completedLots - a.completedLots;
      return b.qualityAuditScore - a.qualityAuditScore;
    });
  }, [suppliers, searchQuery, statusFilter, divisionFilter, sortBy]);

  const selectedSupplier = useMemo(() => {
    return (
      suppliers.find((s) => s.id === selectedSupplierId) ||
      filteredSuppliers[0] ||
      suppliers[0]
    );
  }, [suppliers, filteredSuppliers, selectedSupplierId]);

  const visibleAudits = useMemo(() => {
    if (showAllAudits) return audits;
    return audits.filter((a) => a.supplierId === selectedSupplier?.id);
  }, [audits, showAllAudits, selectedSupplier]);

  // Compute monthly trend series (network aggregate or selected supplier) sliced to 3M or 6M
  const trendSeries = useMemo(() => {
    const baseMonths = selectedSupplier?.monthlyMetrics || INITIAL_SEED_SUPPLIERS[0].monthlyMetrics;
    const len = baseMonths.length;
    const startIdx = Math.max(0, len - timeframeMonths);

    if (trendScope === 'selected' && selectedSupplier) {
      return selectedSupplier.monthlyMetrics.slice(startIdx);
    }

    const activePool = filteredSuppliers.length > 0 ? filteredSuppliers : suppliers;
    return baseMonths.slice(startIdx).map((m, idx) => {
      const realIdx = startIdx + idx;
      const poolCount = activePool.length || 1;
      const onTimeAvg =
        activePool.reduce((acc, s) => acc + (s.monthlyMetrics[realIdx]?.onTimeRate ?? s.onTimeDeliveryRate), 0) /
        poolCount;
      const aqlAvg =
        activePool.reduce((acc, s) => acc + (s.monthlyMetrics[realIdx]?.aqlPassRate ?? s.qualityAuditScore), 0) /
        poolCount;
      const defectAvg =
        activePool.reduce((acc, s) => acc + (s.monthlyMetrics[realIdx]?.defectRate ?? s.defectRatePercent), 0) /
        poolCount;
      const auditAvg =
        activePool.reduce((acc, s) => acc + (s.monthlyMetrics[realIdx]?.auditScore ?? s.qualityAuditScore), 0) /
        poolCount;
      const shipments = activePool.reduce((acc, s) => acc + (s.monthlyMetrics[realIdx]?.shipmentsCount ?? 2), 0);
      return {
        month: m.month,
        onTimeRate: Number(onTimeAvg.toFixed(1)),
        aqlPassRate: Number(aqlAvg.toFixed(1)),
        defectRate: Number(defectAvg.toFixed(2)),
        auditScore: Number(auditAvg.toFixed(1)),
        shipmentsCount: shipments
      };
    });
  }, [selectedSupplier, timeframeMonths, trendScope, filteredSuppliers, suppliers]);

  // Handlers: Log Quality Audit
  const openLogAuditModal = (supplierId?: string) => {
    const target = suppliers.find((s) => s.id === (supplierId || selectedSupplier?.id)) || suppliers[0];
    if (target) {
      setAuditForm({
        supplierId: target.id,
        auditCategory: 'Pre-Shipment AQL 1.5',
        auditor: 'Redbird QA Directorate',
        auditDate: new Date().toISOString().split('T')[0],
        qualityScore: target.qualityAuditScore,
        complianceScore: target.socialComplianceScore,
        onTimeDeliveryScore: target.onTimeDeliveryRate,
        defectRatePercent: target.defectRatePercent,
        outcome: target.qualityAuditScore >= 88 ? 'Passed' : 'Conditional Pass',
        findingsSummary: '',
        correctiveActions: ''
      });
    }
    setShowAuditModal(true);
  };

  const handleSaveAuditRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = suppliers.find((s) => s.id === auditForm.supplierId);
    if (!target) return;

    const auditId = `RBI-AUD-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
    const newAudit: SupplierAuditRecord = {
      id: auditId,
      supplierId: target.id,
      supplierName: target.name,
      auditDate: auditForm.auditDate,
      auditor: auditForm.auditor.trim() || 'Redbird QA Directorate',
      auditCategory: auditForm.auditCategory,
      qualityScore: Math.min(100, Math.max(0, Number(auditForm.qualityScore))),
      complianceScore: Math.min(100, Math.max(0, Number(auditForm.complianceScore))),
      defectRatePercent: Math.min(100, Math.max(0, Number(auditForm.defectRatePercent))),
      onTimeDeliveryScore: Math.min(100, Math.max(0, Number(auditForm.onTimeDeliveryScore))),
      outcome: auditForm.outcome,
      findingsSummary: auditForm.findingsSummary.trim(),
      correctiveActions: auditForm.correctiveActions.trim() || 'No open corrective actions.'
    };

    // Derive updated supplier profile metrics
    const nextQuality = Number(((target.qualityAuditScore * 0.4) + (newAudit.qualityScore * 0.6)).toFixed(1));
    const nextOnTime = Number(((target.onTimeDeliveryRate * 0.4) + (newAudit.onTimeDeliveryScore * 0.6)).toFixed(1));
    const nextSocial =
      auditForm.auditCategory === 'Social & Fire Safety'
        ? newAudit.complianceScore
        : Number(((target.socialComplianceScore * 0.5) + (newAudit.complianceScore * 0.5)).toFixed(1));
    const nextEnv =
      auditForm.auditCategory === 'Environmental ETP'
        ? newAudit.complianceScore
        : target.environmentalScore;
    const nextDefect = Number(((target.defectRatePercent * 0.4) + (newAudit.defectRatePercent * 0.6)).toFixed(2));
    const nextOverall = computeOverallScore({
      qualityAuditScore: nextQuality,
      onTimeDeliveryRate: nextOnTime,
      socialComplianceScore: nextSocial,
      environmentalScore: nextEnv,
      documentationAccuracy: target.documentationAccuracy
    });

    const nextStatus: ComplianceStatus =
      newAudit.outcome === 'Failed'
        ? 'Suspended'
        : newAudit.outcome === 'CAPA Required'
        ? 'Under Review'
        : newAudit.outcome === 'Conditional Pass'
        ? 'Conditional'
        : 'Certified';

    const updatedMonthly = target.monthlyMetrics.map((m, idx) =>
      idx === target.monthlyMetrics.length - 1
        ? {
            ...m,
            onTimeRate: nextOnTime,
            aqlPassRate: Number(Math.max(80, 100 - nextDefect * 1.4).toFixed(1)),
            defectRate: nextDefect,
            auditScore: nextQuality,
            shipmentsCount: m.shipmentsCount + 1
          }
        : m
    );

    const updatedSupplier: SupplierProfile = {
      ...target,
      qualityAuditScore: nextQuality,
      onTimeDeliveryRate: nextOnTime,
      socialComplianceScore: nextSocial,
      environmentalScore: nextEnv,
      defectRatePercent: nextDefect,
      overallScore: nextOverall,
      complianceStatus: nextStatus,
      completedLots: target.completedLots + 1,
      lastAuditDate: newAudit.auditDate,
      monthlyMetrics: updatedMonthly,
      updatedAt: new Date().toISOString()
    };

    setSuppliers((prev) => prev.map((s) => (s.id === updatedSupplier.id ? updatedSupplier : s)));
    setAudits((prev) => [newAudit, ...prev]);
    setSelectedSupplierId(updatedSupplier.id);
    setShowAuditModal(false);
    setStatusNotice(
      `Audit ${auditId} recorded for ${target.name}. Updated overall score: ${updatedSupplier.overallScore}/100 (${updatedSupplier.complianceStatus}).`
    );

    if (db) {
      try {
        await setDoc(doc(db, 'suppliers', updatedSupplier.id), updatedSupplier);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `suppliers/${updatedSupplier.id}`);
      }
      try {
        await setDoc(doc(db, 'supplier_audits', newAudit.id), newAudit);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `supplier_audits/${newAudit.id}`);
      }
    }
  };

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    const newId = `RBI-SUP-${Math.floor(110 + Math.random() * 880)}`;
    const certs = supplierForm.certificationsText
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
      .slice(0, 15);
    const today = new Date().toISOString().split('T')[0];
    const nextDue = new Date(Date.now() + 180 * 86400000).toISOString().split('T')[0];
    const overall = computeOverallScore(supplierForm);

    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyMetrics = months.map((month) => ({
      month,
      onTimeRate: Number(supplierForm.onTimeDeliveryRate),
      aqlPassRate: Number(Math.max(80, 100 - supplierForm.defectRatePercent * 1.4).toFixed(1)),
      defectRate: Number(supplierForm.defectRatePercent),
      auditScore: Number(supplierForm.qualityAuditScore),
      shipmentsCount: Math.max(1, Math.round(supplierForm.completedLots / 6))
    }));

    const newSupplier: SupplierProfile = {
      id: newId,
      name: supplierForm.name.trim(),
      facilityLocation: supplierForm.facilityLocation.trim(),
      division: supplierForm.division,
      tier: supplierForm.tier,
      complianceStatus: supplierForm.complianceStatus,
      overallScore: overall,
      qualityAuditScore: Number(supplierForm.qualityAuditScore),
      onTimeDeliveryRate: Number(supplierForm.onTimeDeliveryRate),
      socialComplianceScore: Number(supplierForm.socialComplianceScore),
      environmentalScore: Number(supplierForm.environmentalScore),
      documentationAccuracy: Number(supplierForm.documentationAccuracy),
      defectRatePercent: Number(supplierForm.defectRatePercent),
      leadTimeVarianceDays: 0,
      completedLots: Number(supplierForm.completedLots),
      lastAuditDate: today,
      nextAuditDue: nextDue,
      certifications: certs.length > 0 ? certs : ['ISO 9001'],
      monthlyMetrics,
      contactPerson: supplierForm.contactPerson.trim(),
      contactEmail: supplierForm.contactEmail.trim(),
      updatedAt: new Date().toISOString()
    };

    setSuppliers((prev) => [newSupplier, ...prev]);
    setSelectedSupplierId(newSupplier.id);
    setShowSupplierModal(false);
    setStatusNotice(`Onboarded supplier ${newSupplier.name} (${newSupplier.id}) into compliance scorecard.`);

    if (db) {
      try {
        await setDoc(doc(db, 'suppliers', newSupplier.id), newSupplier);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `suppliers/${newSupplier.id}`);
      }
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Supplier ID',
      'Supplier Name',
      'Facility Location',
      'Division',
      'Tier',
      'Compliance Status',
      'Overall Score',
      'Quality Audit Score',
      'On-Time Delivery %',
      'AQL Defect %',
      'Social Compliance',
      'Environmental Score',
      'Docs Accuracy',
      'Completed Lots',
      'Last Audit',
      'Next Audit Due'
    ];
    const rows = filteredSuppliers.map((s) => [
      s.id,
      `"${s.name.replace(/"/g, '""')}"`,
      `"${s.facilityLocation.replace(/"/g, '""')}"`,
      `"${s.division}"`,
      s.tier,
      s.complianceStatus,
      s.overallScore,
      s.qualityAuditScore,
      s.onTimeDeliveryRate,
      s.defectRatePercent,
      s.socialComplianceScore,
      s.environmentalScore,
      s.documentationAccuracy,
      s.completedLots,
      s.lastAuditDate,
      s.nextAuditDue
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Redbird_Supplier_Compliance_Scorecard_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // SVG Radar Polygon Helper (5 Compliance Axes)
  const radarAxes = useMemo(() => {
    const sel = selectedSupplier;
    const labels = [
      { key: 'Quality AQL', val: sel?.qualityAuditScore ?? 0, bench: networkBenchmarks.avgQuality },
      { key: 'On-Time', val: sel?.onTimeDeliveryRate ?? 0, bench: networkBenchmarks.avgOnTime },
      { key: 'Social & Safety', val: sel?.socialComplianceScore ?? 0, bench: networkBenchmarks.avgSocial },
      { key: 'Environmental', val: sel?.environmentalScore ?? 0, bench: networkBenchmarks.avgEnv },
      { key: 'Docs & Customs', val: sel?.documentationAccuracy ?? 0, bench: networkBenchmarks.avgDocs }
    ];
    const cx = 150;
    const cy = 138;
    const r = 90;

    return labels.map((item, idx) => {
      const angle = (Math.PI * 2 * idx) / labels.length - Math.PI / 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      return {
        ...item,
        labelX: cx + cos * (r + 24),
        labelY: cy + sin * (r + 18),
        outerX: cx + cos * r,
        outerY: cy + sin * r,
        valX: cx + cos * r * (item.val / 100),
        valY: cy + sin * r * (item.val / 100),
        benchX: cx + cos * r * (item.bench / 100),
        benchY: cy + sin * r * (item.bench / 100)
      };
    });
  }, [selectedSupplier, networkBenchmarks]);

  const statusTextClass = (st: ComplianceStatus) => {
    if (st === 'Certified') return 'text-emerald-400';
    if (st === 'Conditional') return 'text-[#E99A26]';
    if (st === 'Under Review') return 'text-[#D98282]';
    return 'text-red-400';
  };

  return (
    <main className="flex-1 min-w-0 space-y-6">
      {/* Header & Top Action Controls */}
      <div className="p-4 sm:p-6 rounded-2xl bg-[#102647]/65 border border-white/[0.08] space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#12A9C9] mb-1">
              Production Network Governance
            </p>
            <h3 className="text-2xl font-bold text-white font-display">
              Supplier Performance &amp; Compliance Analytics
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Audited manufacturing unit scorecards, AQL 1.5 defect rates, on-time export delivery, and compliance inspection history.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={loadSuppliersAndAudits}
              className="px-4 py-2 rounded-xl bg-[#071426] hover:bg-[#142A50] text-slate-300 text-xs font-bold border border-white/10 whitespace-nowrap shrink-0 transition-colors"
            >
              {loadingDb ? 'Syncing...' : 'Sync DB'}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-4 py-2 rounded-xl bg-[#071426] hover:bg-[#142A50] text-[#12A9C9] text-xs font-bold border border-[#12A9C9]/30 whitespace-nowrap shrink-0 transition-colors"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => setShowSupplierModal(true)}
              className="px-4 py-2 rounded-xl bg-[#142A50] hover:bg-[#193463] text-white text-xs font-bold border border-white/15 whitespace-nowrap shrink-0 transition-colors"
            >
              + Add Supplier
            </button>
            <button
              type="button"
              onClick={() => openLogAuditModal()}
              className="px-4 py-2 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] text-white text-xs font-bold shadow-lg shadow-[#C86D78]/25 whitespace-nowrap shrink-0 transition-colors"
            >
              Log Quality Audit
            </button>
          </div>
        </div>

        {statusNotice && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center justify-between">
            <span>{statusNotice}</span>
            <button type="button" onClick={() => setStatusNotice(null)} className="text-white/60 hover:text-white ml-4">
              ✕
            </button>
          </div>
        )}

        {dbError && (
          <div className="px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-200 text-xs">
            {dbError}
          </div>
        )}

        {/* 4-Column KPI Summary Strip (Tabular Numerals) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#071426]/80 border border-white/[0.06]">
            <p className="text-xs font-medium text-slate-400">Mean Quality Audit Score</p>
            <p className="text-2xl font-extrabold text-white font-mono tabular-nums mt-1">
              {networkBenchmarks.avgQuality.toFixed(1)}
              <span className="text-xs font-normal text-slate-400"> / 100</span>
            </p>
            <p className="text-[11px] text-emerald-400 mt-1 font-mono tabular-nums">
              Overall composite {networkBenchmarks.avgOverall.toFixed(1)} / 100
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#071426]/80 border border-white/[0.06]">
            <p className="text-xs font-medium text-slate-400">Network On-Time Delivery</p>
            <p className="text-2xl font-extrabold text-[#12A9C9] font-mono tabular-nums mt-1">
              {networkBenchmarks.avgOnTime.toFixed(1)}%
            </p>
            <p className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
              {networkBenchmarks.totalLots} completed export lots
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#071426]/80 border border-white/[0.06]">
            <p className="text-xs font-medium text-slate-400">Average AQL Defect Rate</p>
            <p
              className={`text-2xl font-extrabold font-mono tabular-nums mt-1 ${
                networkBenchmarks.avgDefect <= 1.5 ? 'text-emerald-400' : 'text-[#E99A26]'
              }`}
            >
              {networkBenchmarks.avgDefect.toFixed(2)}%
            </p>
            <p className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
              Benchmark target &le; 1.50% AQL
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#071426]/80 border border-white/[0.06]">
            <p className="text-xs font-medium text-slate-400">Compliance Certification</p>
            <p className="text-2xl font-extrabold text-white font-mono tabular-nums mt-1">
              {networkBenchmarks.certifiedCount} / {suppliers.length}
              <span className="text-xs font-normal text-emerald-400 ml-1.5">Certified</span>
            </p>
            <p className="text-[11px] text-[#E99A26] mt-1 font-mono tabular-nums">
              {networkBenchmarks.flaggedCount} requiring CAPA or review
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Visualizations Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left Chart: Interactive SVG Performance & Defect Chart */}
        <div className="xl:col-span-7 p-6 rounded-2xl bg-[#102647]/65 border border-white/[0.08] flex flex-col justify-between space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-base font-bold text-white font-display">
                {chartMode === 'trend'
                  ? 'Monthly Delivery & AQL Pass Trajectory'
                  : chartMode === 'comparison'
                  ? 'Supplier Quality Audit Comparison'
                  : 'Monthly AQL Defect Rate vs 1.50% Limit'}
              </h4>
              <p className="text-xs text-slate-400">
                {chartMode === 'comparison'
                  ? 'Click any supplier bar to inspect its 5-axis compliance profile'
                  : trendScope === 'selected' && selectedSupplier
                  ? `Showing performance trend for ${selectedSupplier.name}`
                  : 'Aggregated production network metrics across active facilities'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {chartMode !== 'comparison' && (
                <div className="flex items-center p-1 rounded-lg bg-[#071426] border border-white/10">
                  <button
                    type="button"
                    onClick={() => setTrendScope('network')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      trendScope === 'network' ? 'bg-[#142A50] text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Network Avg
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrendScope('selected')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      trendScope === 'selected' ? 'bg-[#142A50] text-[#12A9C9]' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Selected Unit
                  </button>
                </div>
              )}

              {chartMode !== 'comparison' && (
                <div className="flex items-center p-1 rounded-lg bg-[#071426] border border-white/10">
                  <button
                    type="button"
                    onClick={() => setTimeframeMonths(3)}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold whitespace-nowrap transition-colors ${
                      timeframeMonths === 3 ? 'bg-[#C86D78] text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    3M
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimeframeMonths(6)}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold whitespace-nowrap transition-colors ${
                      timeframeMonths === 6 ? 'bg-[#C86D78] text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    6M
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Chart Metric View Segmented Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#071426] border border-white/10">
              <button
                type="button"
                onClick={() => setChartMode('trend')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  chartMode === 'trend' ? 'bg-[#12A9C9] text-[#071426]' : 'text-slate-300 hover:text-white'
                }`}
              >
                Delivery &amp; AQL Trend
              </button>
              <button
                type="button"
                onClick={() => setChartMode('comparison')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  chartMode === 'comparison' ? 'bg-[#12A9C9] text-[#071426]' : 'text-slate-300 hover:text-white'
                }`}
              >
                Supplier Ranking Bars
              </button>
              <button
                type="button"
                onClick={() => setChartMode('defects')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  chartMode === 'defects' ? 'bg-[#12A9C9] text-[#071426]' : 'text-slate-300 hover:text-white'
                }`}
              >
                AQL Defect Trajectory
              </button>
            </div>

            {/* Interactive Readout / Legend */}
            <div className="flex items-center gap-4 text-[11px] font-mono tabular-nums text-slate-300">
              {chartMode === 'trend' && (
                <>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#12A9C9] inline-block" /> On-Time %
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#C86D78] inline-block" /> AQL Pass %
                  </span>
                </>
              )}
              {chartMode === 'defects' && (
                <>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#E99A26] inline-block" /> Defect Rate %
                  </span>
                  <span className="flex items-center gap-1.5 text-[#D98282]">
                    -- 1.50% Max Threshold
                  </span>
                </>
              )}
              {chartMode === 'comparison' && (
                <>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#12A9C9] inline-block" /> Quality Audit
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#C86D78] inline-block" /> On-Time %
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Chart Canvas */}
          <div className="relative w-full">
            {chartMode === 'trend' && (
              <svg viewBox="0 0 640 245" className="w-full h-60 overflow-visible" role="img" aria-label="Monthly Delivery and AQL Pass Chart">
                <defs>
                  <linearGradient id="aqlAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#12A9C9" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#12A9C9" stopOpacity="0.01" />
                  </linearGradient>
                </defs>
                {/* Y-axis Gridlines (70% to 100%) */}
                {[70, 80, 90, 100].map((tick) => {
                  const y = 200 - ((tick - 70) / 30) * 170;
                  return (
                    <g key={tick}>
                      <line x1="44" y1={y} x2="616" y2={y} stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                      <text x="36" y={y + 4} textAnchor="end" fill="#94a3b8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                        {tick}%
                      </text>
                    </g>
                  );
                })}

                {/* Smooth AQL Pass Line + Area */}
                {(() => {
                  const pts = trendSeries.map((pt, i) => {
                    const x =
                      trendSeries.length === 1
                        ? 330
                        : 76 + (i * (580 - 76)) / (trendSeries.length - 1);
                    const yOn = 200 - ((Math.max(70, Math.min(100, pt.onTimeRate)) - 70) / 30) * 170;
                    const yAql = 200 - ((Math.max(70, Math.min(100, pt.aqlPassRate)) - 70) / 30) * 170;
                    return { x, yOn, yAql, pt };
                  });

                  const aqlLine = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.yAql}`).join(' ');
                  const onTimeLine = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.yOn}`).join(' ');
                  const areaPath = `${onTimeLine} L ${pts[pts.length - 1]?.x ?? 76} 200 L ${pts[0]?.x ?? 76} 200 Z`;

                  return (
                    <>
                      <path d={areaPath} fill="url(#aqlAreaGrad)" />
                      <path d={onTimeLine} fill="none" stroke="#12A9C9" strokeWidth="2.5" strokeLinejoin="round" />
                      <path d={aqlLine} fill="none" stroke="#C86D78" strokeWidth="2.5" strokeDasharray="5 3" strokeLinejoin="round" />

                      {pts.map(({ x, yOn, yAql, pt }, idx) => {
                        const isHovered = hoveredMonthIdx === idx;
                        return (
                          <g
                            key={pt.month}
                            className="cursor-pointer"
                            onMouseEnter={() => setHoveredMonthIdx(idx)}
                            onMouseLeave={() => setHoveredMonthIdx(null)}
                          >
                            <rect x={x - 32} y={20} width={64} height={190} fill="transparent" />
                            {isHovered && (
                              <line x1={x} y1={24} x2={x} y2={200} stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
                            )}
                            <circle cx={x} cy={yAql} r={isHovered ? 5.5 : 4} fill="#C86D78" stroke="#071426" strokeWidth="1.5" />
                            <circle cx={x} cy={yOn} r={isHovered ? 6 : 4.5} fill="#12A9C9" stroke="#071426" strokeWidth="1.5" />
                            <text x={x} y={222} textAnchor="middle" fill={isHovered ? '#ffffff' : '#94a3b8'} fontSize="11" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                              {pt.month}
                            </text>
                          </g>
                        );
                      })}
                    </>
                  );
                })()}
              </svg>
            )}

            {chartMode === 'defects' && (
              <svg viewBox="0 0 640 245" className="w-full h-60 overflow-visible" role="img" aria-label="Monthly Defect Rate Trajectory">
                {[0, 1, 2, 3].map((tick) => {
                  const y = 200 - (tick / 3.5) * 170;
                  return (
                    <g key={tick}>
                      <line x1="44" y1={y} x2="616" y2={y} stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                      <text x="36" y={y + 4} textAnchor="end" fill="#94a3b8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                        {tick.toFixed(1)}%
                      </text>
                    </g>
                  );
                })}
                {/* 1.50% AQL Max Limit Line */}
                {(() => {
                  const limitY = 200 - (1.5 / 3.5) * 170;
                  return (
                    <g>
                      <line x1="44" y1={limitY} x2="616" y2={limitY} stroke="#D98282" strokeWidth="1.5" strokeDasharray="6 4" />
                      <text x="614" y={limitY - 5} textAnchor="end" fill="#E4A0A5" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                        1.50% Max Tolerance
                      </text>
                    </g>
                  );
                })()}

                {trendSeries.map((pt, idx) => {
                  const barSlot = (580 - 60) / Math.max(1, trendSeries.length);
                  const x = 66 + idx * barSlot + barSlot * 0.25;
                  const w = Math.min(46, barSlot * 0.5);
                  const h = Math.min(170, (pt.defectRate / 3.5) * 170);
                  const y = 200 - h;
                  const isOver = pt.defectRate > 1.5;
                  const isHovered = hoveredMonthIdx === idx;
                  return (
                    <g
                      key={pt.month}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredMonthIdx(idx)}
                      onMouseLeave={() => setHoveredMonthIdx(null)}
                    >
                      <rect
                        x={x}
                        y={y}
                        width={w}
                        height={Math.max(4, h)}
                        rx="5"
                        fill={isOver ? '#C86D78' : '#E99A26'}
                        opacity={isHovered ? 1 : 0.85}
                      />
                      <text
                        x={x + w / 2}
                        y={y - 6}
                        textAnchor="middle"
                        fill="#f8fafc"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {pt.defectRate.toFixed(2)}%
                      </text>
                      <text
                        x={x + w / 2}
                        y={222}
                        textAnchor="middle"
                        fill={isHovered ? '#ffffff' : '#94a3b8'}
                        fontSize="11"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {pt.month}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}

            {chartMode === 'comparison' && (
              <svg viewBox="0 0 640 245" className="w-full h-60 overflow-visible" role="img" aria-label="Supplier Quality Audit Ranking Bars">
                {[50, 75, 100].map((tick) => {
                  const y = 195 - ((tick - 40) / 60) * 165;
                  return (
                    <g key={tick}>
                      <line x1="44" y1={y} x2="616" y2={y} stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                      <text x="36" y={y + 4} textAnchor="end" fill="#94a3b8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                        {tick}
                      </text>
                    </g>
                  );
                })}

                {filteredSuppliers.slice(0, 6).map((sup, idx) => {
                  const slot = (610 - 55) / Math.max(1, Math.min(6, filteredSuppliers.length));
                  const cx = 60 + idx * slot + slot / 2;
                  const barW = Math.min(22, slot * 0.28);
                  const hAudit = Math.max(6, ((Math.max(40, sup.qualityAuditScore) - 40) / 60) * 165);
                  const hOnTime = Math.max(6, ((Math.max(40, sup.onTimeDeliveryRate) - 40) / 60) * 165);
                  const isSelected = sup.id === selectedSupplier?.id;
                  const isHovered = hoveredSupplierBarId === sup.id;

                  return (
                    <g
                      key={sup.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedSupplierId(sup.id)}
                      onMouseEnter={() => setHoveredSupplierBarId(sup.id)}
                      onMouseLeave={() => setHoveredSupplierBarId(null)}
                    >
                      {isSelected && (
                        <rect
                          x={cx - barW - 8}
                          y={18}
                          width={barW * 2 + 18}
                          height={186}
                          rx="8"
                          fill="rgba(18, 169, 201, 0.08)"
                          stroke="rgba(18, 169, 201, 0.35)"
                        />
                      )}
                      <rect
                        x={cx - barW - 2}
                        y={195 - hAudit}
                        width={barW}
                        height={hAudit}
                        rx="4"
                        fill="#12A9C9"
                        opacity={isSelected || isHovered ? 1 : 0.8}
                      />
                      <rect
                        x={cx + 2}
                        y={195 - hOnTime}
                        width={barW}
                        height={hOnTime}
                        rx="4"
                        fill="#C86D78"
                        opacity={isSelected || isHovered ? 1 : 0.8}
                      />
                      <text
                        x={cx}
                        y={214}
                        textAnchor="middle"
                        fill={isSelected ? '#12A9C9' : '#cbd5e1'}
                        fontSize="10"
                        fontWeight={isSelected ? '700' : '500'}
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {sup.id.replace('RBI-', '')}
                      </text>
                      <text x={cx} y={228} textAnchor="middle" fill="#64748b" fontSize="9">
                        {sup.name.split(' ')[0]}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}

            {/* Dynamic Interactive Tooltip Summary Bar */}
            <div className="mt-2 pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-slate-300">
              {chartMode === 'comparison' ? (
                (() => {
                  const target =
                    suppliers.find((s) => s.id === hoveredSupplierBarId) || selectedSupplier;
                  return target ? (
                    <>
                      <span className="text-white font-semibold font-sans">
                        {target.name} ({target.id})
                      </span>
                      <span>
                        Quality: <strong className="text-[#12A9C9]">{target.qualityAuditScore}/100</strong> · On-Time:{' '}
                        <strong className="text-[#E4A0A5]">{target.onTimeDeliveryRate}%</strong> · Defect:{' '}
                        <strong className="text-[#E99A26]">{target.defectRatePercent}%</strong>
                      </span>
                    </>
                  ) : null;
                })()
              ) : (
                (() => {
                  const pt =
                    hoveredMonthIdx !== null
                      ? trendSeries[hoveredMonthIdx]
                      : trendSeries[trendSeries.length - 1];
                  return pt ? (
                    <>
                      <span className="text-slate-400">
                        {hoveredMonthIdx !== null ? `${pt.month} 2026 Reading:` : `Latest Period (${pt.month} 2026):`}
                      </span>
                      <span>
                        On-Time <strong className="text-[#12A9C9]">{pt.onTimeRate}%</strong> · AQL Pass{' '}
                        <strong className="text-[#E4A0A5]">{pt.aqlPassRate}%</strong> · Defect{' '}
                        <strong className="text-[#E99A26]">{pt.defectRate}%</strong> · Lots{' '}
                        <strong className="text-white">{pt.shipmentsCount}</strong>
                      </span>
                    </>
                  ) : null;
                })()
              )}
            </div>
          </div>
        </div>

        {/* Right Chart: 5-Axis Compliance Radar & Pillar Scores */}
        <div className="xl:col-span-5 p-6 rounded-2xl bg-[#102647]/65 border border-white/[0.08] flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="text-base font-bold text-white font-display">
                5-Axis Compliance Radar
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">
                {selectedSupplier?.name} vs Network Mean
              </p>
            </div>
            {selectedSupplier && (
              <span className={`text-xs font-bold font-mono tabular-nums ${statusTextClass(selectedSupplier.complianceStatus)}`}>
                {selectedSupplier.complianceStatus}
              </span>
            )}
          </div>

          {/* Interactive SVG Radar */}
          <div className="flex justify-center">
            <svg viewBox="0 0 300 272" className="w-full max-w-[300px] h-auto" role="img" aria-label="Supplier 5-Axis Compliance Radar Chart">
              {/* Concentric Grid Rings */}
              {[0.25, 0.5, 0.75, 1].map((scale) => {
                const pts = radarAxes
                  .map((_, i) => {
                    const angle = (Math.PI * 2 * i) / radarAxes.length - Math.PI / 2;
                    return `${150 + Math.cos(angle) * 90 * scale},${138 + Math.sin(angle) * 90 * scale}`;
                  })
                  .join(' ');
                return (
                  <polygon
                    key={scale}
                    points={pts}
                    fill="none"
                    stroke="rgba(255,255,255,0.09)"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Radial Spokes & Labels */}
              {radarAxes.map((ax, idx) => (
                <g key={ax.key}>
                  <line x1="150" y1="138" x2={ax.outerX} y2={ax.outerY} stroke="rgba(255,255,255,0.1)" />
                  <text
                    x={ax.labelX}
                    y={ax.labelY}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={hoveredRadarAxis === idx ? '#12A9C9' : '#cbd5e1'}
                    fontSize="10"
                    fontWeight="600"
                  >
                    {ax.key}
                  </text>
                </g>
              ))}

              {/* Network Benchmark Polygon */}
              <polygon
                points={radarAxes.map((a) => `${a.benchX},${a.benchY}`).join(' ')}
                fill="rgba(200, 109, 120, 0.14)"
                stroke="#C86D78"
                strokeWidth="1.75"
                strokeDasharray="4 3"
              />

              {/* Selected Supplier Polygon */}
              <polygon
                points={radarAxes.map((a) => `${a.valX},${a.valY}`).join(' ')}
                fill="rgba(18, 169, 201, 0.24)"
                stroke="#12A9C9"
                strokeWidth="2.25"
              />

              {/* Interactive Vertex Handles */}
              {radarAxes.map((ax, idx) => (
                <circle
                  key={ax.key}
                  cx={ax.valX}
                  cy={ax.valY}
                  r={hoveredRadarAxis === idx ? 5.5 : 4}
                  fill="#12A9C9"
                  stroke="#071426"
                  strokeWidth="1.5"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredRadarAxis(idx)}
                  onMouseLeave={() => setHoveredRadarAxis(null)}
                />
              ))}
            </svg>
          </div>

          {/* Radar Pillar Quantitative Breakdown */}
          <div className="space-y-2 pt-2 border-t border-white/[0.06]">
            {radarAxes.map((ax, idx) => {
              const delta = ax.val - ax.bench;
              return (
                <div
                  key={ax.key}
                  onMouseEnter={() => setHoveredRadarAxis(idx)}
                  onMouseLeave={() => setHoveredRadarAxis(null)}
                  className={`flex items-center gap-3 text-xs rounded-lg px-2 py-1 transition-colors ${
                    hoveredRadarAxis === idx ? 'bg-[#071426]/80' : ''
                  }`}
                >
                  <span className="w-28 text-slate-300 truncate">{ax.key}</span>
                  <div className="flex-1 h-1.5 rounded-full bg-[#071426] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#12A9C9]"
                      style={{ width: `${Math.min(100, Math.max(0, ax.val))}%` }}
                    />
                  </div>
                  <span className="w-12 text-right font-mono tabular-nums font-bold text-white">
                    {ax.val.toFixed(1)}
                  </span>
                  <span
                    className={`w-14 text-right font-mono tabular-nums text-[11px] ${
                      delta >= 0 ? 'text-emerald-400' : 'text-[#E99A26]'
                    }`}
                  >
                    {delta >= 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filter Bar + Supplier Scorecard Table */}
      <div className="p-6 rounded-2xl bg-[#102647]/65 border border-white/[0.08] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(['All', 'Certified', 'Conditional', 'Under Review'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  statusFilter === st
                    ? 'bg-[#C86D78] text-white'
                    : 'bg-[#071426] text-slate-400 hover:text-white border border-white/5'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Search facility, zone, certification..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-[#071426] border border-white/10 text-xs text-white placeholder-slate-500 w-60 focus:outline-none focus:border-[#12A9C9]"
            />
            <select
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#071426] border border-white/10 text-xs text-white"
            >
              <option value="All">All Divisions</option>
              {DIVISIONS.map((div) => (
                <option key={div} value={div}>
                  {div}
                </option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2 rounded-xl bg-[#071426] border border-white/10 text-xs text-white"
            >
              <option value="score_desc">Sort: Highest Quality Score</option>
              <option value="ontime_desc">Sort: Highest On-Time %</option>
              <option value="defect_asc">Sort: Lowest Defect Rate</option>
              <option value="lots_desc">Sort: Most Completed Lots</option>
            </select>
          </div>
        </div>

        {/* High-Density Supplier Scorecard Grid */}
        {filteredSuppliers.length === 0 ? (
          <div className="py-14 text-center text-slate-400 text-xs border border-dashed border-white/10 rounded-xl space-y-3">
            <p className="text-sm font-semibold text-white">No suppliers match the current filter criteria.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('All');
                setDivisionFilter('All');
              }}
              className="px-4 py-2 rounded-lg bg-[#142A50] text-white font-semibold"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-3 text-left font-semibold">Supplier Facility &amp; Division</th>
                  <th className="py-3 px-3 text-right font-semibold">Quality Audit</th>
                  <th className="py-3 px-3 text-right font-semibold">On-Time %</th>
                  <th className="py-3 px-3 text-right font-semibold">AQL Defect</th>
                  <th className="py-3 px-3 text-left font-semibold">Compliance &amp; Certs</th>
                  <th className="py-3 px-3 text-right font-semibold">Next Audit</th>
                  <th className="py-3 px-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredSuppliers.map((sup) => {
                  const isSelected = selectedSupplier?.id === sup.id;
                  return (
                    <tr
                      key={sup.id}
                      onClick={() => setSelectedSupplierId(sup.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#142A50]/85' : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <td className="py-3.5 px-3">
                        <div className="font-semibold text-white text-sm flex items-center gap-2">
                          <span>{sup.name}</span>
                          {isSelected && (
                            <span className="text-[10px] font-mono text-[#12A9C9]">Selected</span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          <span className="font-mono text-slate-300">{sup.id}</span> · {sup.facilityLocation} · {sup.division} · {sup.tier}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono tabular-nums">
                        <span className="font-bold text-white text-sm">{sup.qualityAuditScore.toFixed(1)}</span>
                        <span className="text-slate-400 text-[10px]"> / 100</span>
                        <div className="w-20 ml-auto h-1 rounded-full bg-[#071426] mt-1 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              sup.qualityAuditScore >= 90
                                ? 'bg-emerald-400'
                                : sup.qualityAuditScore >= 82
                                ? 'bg-[#E99A26]'
                                : 'bg-[#D98282]'
                            }`}
                            style={{ width: `${sup.qualityAuditScore}%` }}
                          />
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono tabular-nums font-bold text-[#12A9C9]">
                        {sup.onTimeDeliveryRate.toFixed(1)}%
                        <span className="block text-[10px] font-normal text-slate-400">
                          {sup.completedLots} lots
                        </span>
                      </td>

                      <td
                        className={`py-3.5 px-3 text-right font-mono tabular-nums font-bold ${
                          sup.defectRatePercent <= 1.5 ? 'text-emerald-400' : 'text-[#E99A26]'
                        }`}
                      >
                        {sup.defectRatePercent.toFixed(2)}%
                        <span className="block text-[10px] font-normal text-slate-400">
                          {sup.defectRatePercent <= 1.5 ? 'Within AQL' : 'Above 1.5%'}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className={`font-semibold block ${statusTextClass(sup.complianceStatus)}`}>
                          {sup.complianceStatus}
                        </span>
                        <span className="text-[11px] text-slate-400 block truncate max-w-[230px]">
                          {sup.certifications.join(' · ')}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-300">
                        {sup.nextAuditDue}
                      </td>

                      <td className="py-3.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openLogAuditModal(sup.id);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#071426] hover:bg-[#C86D78] text-slate-200 hover:text-white text-[11px] font-bold border border-white/10 whitespace-nowrap transition-colors"
                        >
                          Log Audit
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Selected Supplier Quality Audit Inspection Log */}
      <div className="p-6 rounded-2xl bg-[#102647]/65 border border-white/[0.08] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h4 className="text-base font-bold text-white font-display">
              {showAllAudits
                ? 'Network Quality & Compliance Audit Ledger'
                : `Inspection & Audit Log: ${selectedSupplier?.name}`}
            </h4>
            <p className="text-xs text-slate-400">
              Chronological record of pre-shipment AQL 1.5 checks, social compliance reviews, and environmental inspections.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAllAudits((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-[#071426] hover:bg-[#142A50] text-slate-200 text-xs font-semibold border border-white/10 whitespace-nowrap"
            >
              {showAllAudits ? 'Filter Selected Supplier' : 'Show All Audits'}
            </button>
            <button
              type="button"
              onClick={() => openLogAuditModal(selectedSupplier?.id)}
              className="px-4 py-2 rounded-xl bg-[#12A9C9] hover:bg-[#17bce0] text-[#071426] text-xs font-bold whitespace-nowrap"
            >
              + New Audit Entry
            </button>
          </div>
        </div>

        {visibleAudits.length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-xs space-y-2">
            <p>No standalone audit entries logged yet for {selectedSupplier?.name}.</p>
            <button
              type="button"
              onClick={() => openLogAuditModal(selectedSupplier?.id)}
              className="px-4 py-2 rounded-lg bg-[#C86D78] text-white font-bold"
            >
              Record First Audit
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.07]">
            {visibleAudits.map((aud) => (
              <div key={aud.id} className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-[#12A9C9]">{aud.id}</span>
                    <span aria-hidden="true" className="text-slate-500">·</span>
                    <span className="font-semibold text-white">{aud.supplierName}</span>
                    <span aria-hidden="true" className="text-slate-500">·</span>
                    <span className="text-slate-300">{aud.auditCategory}</span>
                    <span aria-hidden="true" className="text-slate-500">·</span>
                    <span
                      className={`font-semibold ${
                        aud.outcome === 'Passed'
                          ? 'text-emerald-400'
                          : aud.outcome === 'Conditional Pass'
                          ? 'text-[#E99A26]'
                          : 'text-[#D98282]'
                      }`}
                    >
                      {aud.outcome}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{aud.findingsSummary}</p>
                  {aud.correctiveActions && (
                    <p className="text-[11px] text-slate-400">
                      <strong className="text-slate-300">Corrective Action:</strong> {aud.correctiveActions}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-6 shrink-0 font-mono tabular-nums text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Quality</span>
                    <span className="text-white font-bold">{aud.qualityScore.toFixed(1)}/100</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Defect Rate</span>
                    <span className={aud.defectRatePercent <= 1.5 ? 'text-emerald-400 font-bold' : 'text-[#E99A26] font-bold'}>
                      {aud.defectRatePercent.toFixed(2)}%
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block">{aud.auditor}</span>
                    <span className="text-slate-300">{aud.auditDate}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL: LOG QUALITY & COMPLIANCE AUDIT */}
      {showAuditModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveAuditRecord}
            className="max-w-xl w-full bg-[#102647] border border-[#C86D78]/40 rounded-3xl p-6 md:p-8 space-y-4 shadow-2xl text-xs my-8"
          >
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <h4 className="text-lg font-bold text-white font-display">Log Quality &amp; Compliance Audit</h4>
                <p className="text-[11px] text-slate-400">Updates the supplier&apos;s rolling scorecard and audit history.</p>
              </div>
              <button type="button" onClick={() => setShowAuditModal(false)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Supplier Unit</label>
                <select
                  value={auditForm.supplierId}
                  onChange={(e) => setAuditForm({ ...auditForm, supplierId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.id})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Audit Category</label>
                <select
                  value={auditForm.auditCategory}
                  onChange={(e) => setAuditForm({ ...auditForm, auditCategory: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                >
                  <option value="Pre-Shipment AQL 1.5">Pre-Shipment AQL 1.5</option>
                  <option value="Social & Fire Safety">Social &amp; Fire Safety</option>
                  <option value="Environmental ETP">Environmental ETP</option>
                  <option value="Inline Fabric & Shade">Inline Fabric &amp; Shade</option>
                  <option value="Annual Re-Certification">Annual Re-Certification</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Lead Auditor / Agency</label>
                <input
                  required
                  type="text"
                  value={auditForm.auditor}
                  onChange={(e) => setAuditForm({ ...auditForm, auditor: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Audit Date</label>
                <input
                  required
                  type="date"
                  value={auditForm.auditDate}
                  onChange={(e) => setAuditForm({ ...auditForm, auditDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
              <div>
                <label className="block text-slate-300 font-sans font-semibold mb-1">Quality Score</label>
                <input
                  required
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={auditForm.qualityScore}
                  onChange={(e) => setAuditForm({ ...auditForm, qualityScore: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-sans font-semibold mb-1">Compliance</label>
                <input
                  required
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={auditForm.complianceScore}
                  onChange={(e) => setAuditForm({ ...auditForm, complianceScore: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-sans font-semibold mb-1">On-Time %</label>
                <input
                  required
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={auditForm.onTimeDeliveryScore}
                  onChange={(e) => setAuditForm({ ...auditForm, onTimeDeliveryScore: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-sans font-semibold mb-1">Defect %</label>
                <input
                  required
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  value={auditForm.defectRatePercent}
                  onChange={(e) => setAuditForm({ ...auditForm, defectRatePercent: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-[#E99A26]"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Audit Determination</label>
              <select
                value={auditForm.outcome}
                onChange={(e) => setAuditForm({ ...auditForm, outcome: e.target.value as AuditOutcome })}
                className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
              >
                <option value="Passed">Passed (Full Certified Standing)</option>
                <option value="Conditional Pass">Conditional Pass (Monitor Closely)</option>
                <option value="CAPA Required">CAPA Required (Under Review)</option>
                <option value="Failed">Failed (Suspend Shipments)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Inspection Findings Summary</label>
              <textarea
                required
                rows={3}
                placeholder="Summarize AQL sampling count, colorfastness, metal detection, or safety findings..."
                value={auditForm.findingsSummary}
                onChange={(e) => setAuditForm({ ...auditForm, findingsSummary: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Corrective &amp; Preventive Actions (CAPA)</label>
              <input
                type="text"
                placeholder="Optional follow-up directives..."
                value={auditForm.correctiveActions}
                onChange={(e) => setAuditForm({ ...auditForm, correctiveActions: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAuditModal(false)}
                className="px-4 py-2 rounded-xl border border-white/10 text-slate-300 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] text-white font-bold shadow-lg"
              >
                Save Audit &amp; Update Score
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ONBOARD NEW SUPPLIER */}
      {showSupplierModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleAddSupplier}
            className="max-w-xl w-full bg-[#102647] border border-[#12A9C9]/40 rounded-3xl p-6 md:p-8 space-y-4 shadow-2xl text-xs my-8"
          >
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h4 className="text-lg font-bold text-white font-display">Onboard Audited Supplier Unit</h4>
              <button type="button" onClick={() => setShowSupplierModal(false)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Facility / Supplier Name</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Uttara Precision Knits Ltd."
                  value={supplierForm.name}
                  onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Industrial Location</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Gazipur, Dhaka"
                  value={supplierForm.facilityLocation}
                  onChange={(e) => setSupplierForm({ ...supplierForm, facilityLocation: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Production Division</label>
                <select
                  value={supplierForm.division}
                  onChange={(e) => setSupplierForm({ ...supplierForm, division: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                >
                  {DIVISIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Supplier Tier &amp; Status</label>
                <div className="flex gap-2">
                  <select
                    value={supplierForm.tier}
                    onChange={(e) => setSupplierForm({ ...supplierForm, tier: e.target.value as any })}
                    className="w-1/2 px-2 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                  >
                    <option value="Tier-1 Strategic">Tier-1 Strategic</option>
                    <option value="Tier-2 Approved">Tier-2 Approved</option>
                    <option value="Probationary">Probationary</option>
                  </select>
                  <select
                    value={supplierForm.complianceStatus}
                    onChange={(e) => setSupplierForm({ ...supplierForm, complianceStatus: e.target.value as ComplianceStatus })}
                    className="w-1/2 px-2 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                  >
                    <option value="Certified">Certified</option>
                    <option value="Conditional">Conditional</option>
                    <option value="Under Review">Under Review</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 font-mono">
              <div>
                <label className="block text-slate-300 font-sans font-semibold mb-1">Initial Quality</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={supplierForm.qualityAuditScore}
                  onChange={(e) => setSupplierForm({ ...supplierForm, qualityAuditScore: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-sans font-semibold mb-1">On-Time %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={supplierForm.onTimeDeliveryRate}
                  onChange={(e) => setSupplierForm({ ...supplierForm, onTimeDeliveryRate: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-sans font-semibold mb-1">Defect %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  value={supplierForm.defectRatePercent}
                  onChange={(e) => setSupplierForm({ ...supplierForm, defectRatePercent: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Certifications (comma-separated)</label>
              <input
                type="text"
                value={supplierForm.certificationsText}
                onChange={(e) => setSupplierForm({ ...supplierForm, certificationsText: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSupplierModal(false)}
                className="px-4 py-2 rounded-xl border border-white/10 text-slate-300 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#12A9C9] hover:bg-[#17bce0] text-[#071426] font-bold"
              >
                Onboard Supplier
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
};

export default SupplierAnalytics;
