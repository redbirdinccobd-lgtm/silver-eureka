import React, { useState, useEffect, useMemo, useRef } from 'react';
import { db } from '../../src/firebase';
import { collection, getDocs, setDoc, doc, deleteDoc, updateDoc, query, limit } from 'firebase/firestore';
import { DocumentType, Inquiry, InvoiceItem, OrderProfile, OrderStage, VerifiedDocument } from '../../types';
import { PRODUCTS } from '../../constants';
import { createAndPersistDocumentRecord, exportElementToA4Pdf } from '../../lib/pdfExport';
import { downloadCsvFile } from '../../lib/csvExport';
import { useCurrency } from '../../lib/currency';
import PrintableA4Documents from './PrintableA4Documents';

interface FinanceOrdersProps {
  prefillFromInquiry?: Inquiry | null;
  onClearPrefillInquiry?: () => void;
  onCreateShipmentDocs: (order: OrderProfile, docType: DocumentType) => void;
  onDataSummaryChange?: (summary: { totalOrders: number; orderBookUSD: number; balanceDueUSD: number }) => void;
  onOrdersUpdated?: (orders: OrderProfile[]) => void;
  onDocumentPersisted?: (doc: VerifiedDocument) => void;
}

const ORDER_STAGES: OrderStage[] = [
  'Order Confirmed',
  'Fabric & Production',
  'AQL QC Passed',
  'Customs Cleared',
  'Shipped (B/L Issued)',
  'Settled'
];

export const INITIAL_SEED_ORDERS: OrderProfile[] = [
  {
    id: 'RBI-ORD-2026-4012',
    buyerProfileId: 'RBI-BUY-8821',
    createdAt: '2026-04-02T10:15:00Z',
    buyerCompany: 'Atlantic Apparel UK Ltd.',
    buyerContactName: 'Marcus Vance',
    buyerEmail: 'm.vance@atlanticapparel.co.uk',
    buyerPhone: '+44 20 7946 0821',
    buyerCountry: 'United Kingdom',
    billingAddress: 'Unit 4, Olympic Way, Wembley, London HA9 0TH, United Kingdom',
    consigneeNotifyParty: 'Atlantic Apparel UK Logistics Terminal · Felixstowe Bonded Unit 9',
    taxVatEoriId: 'GB-EORI-849201948000',
    lcIssuingBank: 'Barclays Commercial Trade Finance London',
    swiftCode: 'BARCGB22XXX',
    paymentTerms: '100% Irrevocable L/C at Sight',
    incoterms: 'FOB Chittagong',
    portOfLoading: 'Chittagong Sea Port (BD CGP)',
    portOfDischarge: 'Felixstowe Port (GB FXT)',
    carrierVessel: 'MV MAERSK DHAKA V.2604',
    blNumber: 'MAEU-BD-8841209',
    etdDate: '2026-05-10',
    stage: 'AQL QC Passed',
    items: [
      {
        productId: 1,
        name: 'Knitwear Division - Classic Pique Knit Polo T-Shirts',
        quantity: 2500,
        unitPrice: 8.85,
        total: 22125,
        cartons: 52,
        grossWeightKg: 624,
        netWeightKg: 575,
        hsCode: '6105.10.00',
        styleRef: 'RBI-PL01',
        fabricSpec: '220 GSM Combed Pique'
      },
      {
        productId: 2,
        name: 'Denim Millworks - Stretch Selvedge Denim Jeans',
        quantity: 1200,
        unitPrice: 14.50,
        total: 17400,
        cartons: 50,
        grossWeightKg: 950,
        netWeightKg: 890,
        hsCode: '6203.42.00',
        styleRef: 'RBI-DN02',
        fabricSpec: '12.5 oz Ring-Spun Denim'
      }
    ],
    totalOrderValue: 39525,
    factoryCost: 27800,
    freightInsuranceCost: 1450,
    amountPaid: 15000,
    balanceDue: 24525,
    notes: 'Buyer profile locked at order entry. Ready for Commercial Invoice & Packing List issuance.'
  }
];

const FinanceOrders: React.FC<FinanceOrdersProps> = ({
  prefillFromInquiry,
  onClearPrefillInquiry,
  onCreateShipmentDocs,
  onDataSummaryChange,
  onOrdersUpdated,
  onDocumentPersisted
}) => {
  const { currency, formatCurrency } = useCurrency();
  const [orders, setOrders] = useState<OrderProfile[]>(INITIAL_SEED_ORDERS);
  const [selectedOrder, setSelectedOrder] = useState<OrderProfile | null>(INITIAL_SEED_ORDERS[0]);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [stageFilter, setStageFilter] = useState<string>('All');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [paymentModalOrder, setPaymentModalOrder] = useState<OrderProfile | null>(null);
  const [paymentAmountInput, setPaymentAmountInput] = useState<number>(0);

  // Direct A4 PDF Export State
  const [pdfExporting, setPdfExporting] = useState<'commercial_invoice' | 'proforma_invoice' | 'buyer_profile_summary' | null>(null);
  const [includeCostingInBuyerPdf, setIncludeCostingInBuyerPdf] = useState<boolean>(false);
  const [pdfRenderPayload, setPdfRenderPayload] = useState<{
    docType: DocumentType;
    order: OrderProfile;
    generatedDoc: VerifiedDocument;
    includeInternalCosting: boolean;
  } | null>(null);
  const hiddenPdfRef = useRef<HTMLDivElement>(null);

  // Order Intake Form State
  const [formState, setFormState] = useState<OrderProfile>(() => createBlankOrder());

  function createBlankOrder(inq?: Inquiry | null): OrderProfile {
    const randOrd = Math.floor(4000 + Math.random() * 5999);
    const randBuy = Math.floor(8000 + Math.random() * 1999);
    const defaultItem: InvoiceItem = {
      productId: PRODUCTS[0].id,
      name: `${PRODUCTS[0].brand} - ${PRODUCTS[0].name}`,
      quantity: inq?.orderQuantity ? parseInt(inq.orderQuantity.replace(/[^0-9]/g, ''), 10) || 1000 : 1000,
      unitPrice: PRODUCTS[0].price || 8.85,
      total: (inq?.orderQuantity ? parseInt(inq.orderQuantity.replace(/[^0-9]/g, ''), 10) || 1000 : 1000) * (PRODUCTS[0].price || 8.85),
      cartons: 25,
      grossWeightKg: 420,
      netWeightKg: 380
    };

    return {
      id: `RBI-ORD-${new Date().getFullYear()}-${randOrd}`,
      buyerProfileId: `RBI-BUY-${randBuy}`,
      createdAt: new Date().toISOString(),
      sourceInquiryId: inq?.trackingNumber || inq?.id,
      buyerCompany: inq?.company || '',
      buyerContactName: inq?.name || '',
      buyerEmail: inq?.email || '',
      buyerPhone: inq?.phone || '',
      buyerCountry: inq?.country || '',
      billingAddress: inq ? `${inq.company}, ${inq.country}` : '',
      consigneeNotifyParty: inq ? `${inq.company} Receiving Warehouse, ${inq.country}` : '',
      taxVatEoriId: '',
      lcIssuingBank: '',
      swiftCode: '',
      paymentTerms: '30% T/T Advance Deposit, 70% Irrevocable L/C at Sight',
      incoterms: inq?.targetIncoterms || 'FOB Chittagong',
      portOfLoading: 'Chittagong Sea Port (BD CGP)',
      portOfDischarge: '',
      carrierVessel: 'Maersk Line / ONE Feeder',
      blNumber: '',
      etdDate: '',
      stage: 'Order Confirmed',
      items: [defaultItem],
      totalOrderValue: defaultItem.total,
      factoryCost: Math.round(defaultItem.total * 0.72),
      freightInsuranceCost: 850,
      amountPaid: 0,
      balanceDue: defaultItem.total,
      notes: inq ? `Converted from Inquiry ${inq.trackingNumber || inq.id}: ${inq.message}` : ''
    };
  }

  useEffect(() => {
    loadOrdersFromDb();
  }, []);

  useEffect(() => {
    if (prefillFromInquiry) {
      setFormState(createBlankOrder(prefillFromInquiry));
      setShowOrderModal(true);
    }
  }, [prefillFromInquiry]);

  useEffect(() => {
    if (onOrdersUpdated) {
      onOrdersUpdated(orders);
    }
    if (onDataSummaryChange) {
      const orderBookUSD = orders.reduce((acc, o) => acc + o.totalOrderValue, 0);
      const balanceDueUSD = orders.reduce((acc, o) => acc + o.balanceDue, 0);
      onDataSummaryChange({
        totalOrders: orders.length,
        orderBookUSD,
        balanceDueUSD
      });
    }
  }, [orders, onDataSummaryChange, onOrdersUpdated]);

  useEffect(() => {
    if (!pdfRenderPayload || !hiddenPdfRef.current) return;
    let cancelled = false;

    const runExport = async () => {
      try {
        if (!hiddenPdfRef.current) return;
        const { docType, order, generatedDoc } = pdfRenderPayload;
        const suffix =
          docType === 'buyer_profile_summary'
            ? `${order.buyerProfileId}_Buyer_Profile_Summary`
            : docType === 'proforma_invoice'
            ? `${order.id}_Proforma_Invoice`
            : `${order.id}_Export_Invoice`;
        await exportElementToA4Pdf(hiddenPdfRef.current, `${generatedDoc.id}_${suffix}.pdf`);
        if (!cancelled) {
          setStatusNotice(
            `Downloaded verified PDF (${generatedDoc.id}) and saved record to QR Security Registry${
              docType === 'commercial_invoice' || docType === 'proforma_invoice' ? ' & Invoices ledger' : ''
            }.`
          );
        }
      } catch (err) {
        console.error('Direct PDF generation error:', err);
        if (!cancelled) {
          setStatusNotice('PDF export encountered a rendering issue. Try customizing in Document Generator.');
        }
      } finally {
        if (!cancelled) {
          setPdfRenderPayload(null);
          setPdfExporting(null);
        }
      }
    };

    const timer = setTimeout(runExport, 80);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [pdfRenderPayload]);

  const handleDirectOrderPdfDownload = async (
    order: OrderProfile,
    targetDocType: 'commercial_invoice' | 'proforma_invoice' | 'buyer_profile_summary'
  ) => {
    if (pdfExporting) return;
    setPdfExporting(targetDocType);
    try {
      const generatedDoc = await createAndPersistDocumentRecord({
        docType: targetDocType,
        clientName: order.buyerContactName || order.buyerCompany,
        clientCompany: order.buyerCompany,
        clientAddress: order.billingAddress,
        clientCountry: order.buyerCountry,
        buyerEmail: order.buyerEmail,
        buyerPhone: order.buyerPhone,
        buyerTaxId: order.taxVatEoriId,
        consigneeNotifyParty: order.consigneeNotifyParty,
        lcIssuingBank: order.lcIssuingBank,
        swiftCode: order.swiftCode,
        incoterms: order.incoterms,
        portOfLoading: order.portOfLoading,
        portOfDischarge: order.portOfDischarge,
        carrier: order.carrierVessel,
        vesselName: order.carrierVessel,
        blNumber: order.blNumber,
        etdDate: order.etdDate,
        paymentTerms: order.paymentTerms,
        items: order.items,
        amountPaid: order.amountPaid,
        notes: order.notes,
        includeInternalCosting: includeCostingInBuyerPdf,
        activeOrderRef: order
      });

      onDocumentPersisted?.(generatedDoc);
      setPdfRenderPayload({
        docType: targetDocType,
        order,
        generatedDoc,
        includeInternalCosting: includeCostingInBuyerPdf
      });
    } catch (err) {
      console.error('Failed preparing PDF:', err);
      setPdfExporting(null);
    }
  };

  const loadOrdersFromDb = async () => {
    if (!db) return;
    try {
      const snap = await getDocs(query(collection(db, 'order_profiles'), limit(100)));
      if (!snap.empty) {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as OrderProfile));
        setOrders(list);
        setSelectedOrder(list[0]);
      }
    } catch (err) {
      console.warn('Order profiles DB read notice:', err);
    }
  };

  const handleAddLineItem = () => {
    const prod = PRODUCTS[0];
    const newItem: InvoiceItem = {
      productId: prod.id,
      name: `${prod.brand} - ${prod.name}`,
      quantity: 500,
      unitPrice: prod.price || 10,
      total: 500 * (prod.price || 10),
      cartons: 15,
      grossWeightKg: 240,
      netWeightKg: 215
    };
    recalculateFormItems([...formState.items, newItem]);
  };

  const recalculateFormItems = (items: InvoiceItem[], amountPaidOverride?: number) => {
    const totalOrderValue = items.reduce((s, it) => s + it.total, 0);
    const paid = amountPaidOverride !== undefined ? amountPaidOverride : formState.amountPaid;
    setFormState(prev => ({
      ...prev,
      items,
      totalOrderValue,
      balanceDue: Math.max(0, totalOrderValue - paid)
    }));
  };

  const handleLineItemChange = (idx: number, field: keyof InvoiceItem, val: string | number) => {
    const updated = formState.items.map((item, i) => {
      if (i !== idx) return item;
      const next = { ...item, [field]: val };
      if (field === 'quantity' || field === 'unitPrice') {
        next.total = Number(next.quantity) * Number(next.unitPrice);
      }
      return next;
    });
    recalculateFormItems(updated);
  };

  const handleSaveOrderProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalOrder: OrderProfile = {
      ...formState,
      balanceDue: Math.max(0, formState.totalOrderValue - formState.amountPaid)
    };

    setOrders(prev => {
      const exists = prev.some(o => o.id === finalOrder.id);
      return exists ? prev.map(o => (o.id === finalOrder.id ? finalOrder : o)) : [finalOrder, ...prev];
    });
    setSelectedOrder(finalOrder);
    setShowOrderModal(false);
    setStatusNotice(`Order & Buyer Profile ${finalOrder.id} (${finalOrder.buyerProfileId}) created & locked for shipment.`);
    if (onClearPrefillInquiry) onClearPrefillInquiry();

    if (db) {
      try {
        await setDoc(doc(db, 'order_profiles', finalOrder.id), finalOrder);
      } catch (err) {
        console.warn('Order profile Firestore save warning:', err);
      }
    }
  };

  const handleStageUpdate = async (order: OrderProfile, newStage: OrderStage) => {
    const updated = { ...order, stage: newStage };
    setOrders(prev => prev.map(o => (o.id === order.id ? updated : o)));
    if (selectedOrder?.id === order.id) setSelectedOrder(updated);

    if (db) {
      try {
        await updateDoc(doc(db, 'order_profiles', order.id), { stage: newStage });
      } catch (err) {
        console.warn('Stage update warning:', err);
      }
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalOrder) return;
    const nextPaid = paymentModalOrder.amountPaid + Number(paymentAmountInput || 0);
    const nextBalance = Math.max(0, paymentModalOrder.totalOrderValue - nextPaid);
    const nextStage: OrderStage =
      nextBalance === 0 && paymentModalOrder.stage === 'Shipped (B/L Issued)'
        ? 'Settled'
        : paymentModalOrder.stage;

    const updated: OrderProfile = {
      ...paymentModalOrder,
      amountPaid: nextPaid,
      balanceDue: nextBalance,
      stage: nextStage
    };
    setOrders(prev => prev.map(o => (o.id === updated.id ? updated : o)));
    if (selectedOrder?.id === updated.id) setSelectedOrder(updated);
    setPaymentModalOrder(null);
    setPaymentAmountInput(0);
    setStatusNotice(`Recorded $${Number(paymentAmountInput).toLocaleString()} receipt on ${updated.id}. Balance: $${nextBalance.toLocaleString()}`);

    if (db) {
      try {
        await updateDoc(doc(db, 'order_profiles', updated.id), {
          amountPaid: nextPaid,
          balanceDue: nextBalance,
          stage: nextStage
        });
      } catch (err) {
        console.warn('Payment update warning:', err);
      }
    }
  };

  const handleDeleteOrder = async (id: string) => {
    if (!window.confirm(`Delete Order Profile ${id}?`)) return;
    setOrders(prev => prev.filter(o => o.id !== id));
    if (selectedOrder?.id === id) setSelectedOrder(null);
    if (db) {
      try {
        await deleteDoc(doc(db, 'order_profiles', id));
      } catch (err) {
        console.warn('Delete order warning:', err);
      }
    }
  };

  const financeKpis = useMemo(() => {
    const totalOrderBook = orders.reduce((s, o) => s + o.totalOrderValue, 0);
    const totalCollected = orders.reduce((s, o) => s + o.amountPaid, 0);
    const totalReceivable = orders.reduce((s, o) => s + o.balanceDue, 0);
    const totalCosts = orders.reduce((s, o) => s + o.factoryCost + o.freightInsuranceCost, 0);
    const netProfit = totalOrderBook - totalCosts;
    const avgMargin = totalOrderBook > 0 ? (netProfit / totalOrderBook) * 100 : 0;
    return { totalOrderBook, totalCollected, totalReceivable, netProfit, avgMargin };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return stageFilter === 'All' ? orders : orders.filter(o => o.stage === stageFilter);
  }, [orders, stageFilter]);

  const handleExportOrdersCsv = () => {
    const headers = [
      'Order ID',
      'Buyer Profile ID',
      'Buyer Company',
      'Buyer Contact',
      'Email',
      'Country',
      'Stage',
      'Total Pieces',
      'Total Cartons',
      'Net Weight (KG)',
      'Gross Weight (KG)',
      'Order Value (USD)',
      'Factory Cost (USD)',
      'Freight Cost (USD)',
      'Net Profit (USD)',
      'Paid (USD)',
      'Balance Due (USD)',
      'L/C Issuing Bank',
      'Incoterms',
      'B/L Number',
      'ETD Date'
    ];
    const rows = filteredOrders.map((ord) => {
      const pcs = ord.items.reduce((s, it) => s + (it.quantity || 0), 0);
      const ctns = ord.items.reduce((s, it) => s + (it.cartons || 0), 0);
      const netKg = ord.items.reduce((s, it) => s + (it.netWeightKg || 0), 0);
      const grossKg = ord.items.reduce((s, it) => s + (it.grossWeightKg || 0), 0);
      const profit = ord.totalOrderValue - (ord.factoryCost + ord.freightInsuranceCost);
      return [
        ord.id,
        ord.buyerProfileId,
        ord.buyerCompany,
        ord.buyerContactName,
        ord.buyerEmail,
        ord.buyerCountry,
        ord.stage,
        pcs,
        ctns,
        netKg.toFixed(1),
        grossKg.toFixed(1),
        ord.totalOrderValue.toFixed(2),
        ord.factoryCost.toFixed(2),
        ord.freightInsuranceCost.toFixed(2),
        profit.toFixed(2),
        ord.amountPaid.toFixed(2),
        ord.balanceDue.toFixed(2),
        ord.lcIssuingBank,
        ord.incoterms,
        ord.blNumber || '',
        ord.etdDate || ''
      ];
    });
    downloadCsvFile(`Redbird-Finance-Orders-${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
    setStatusNotice(`Exported ${filteredOrders.length} order profile(s) to Excel CSV.`);
  };

  return (
    <main className="flex-1 min-w-0 space-y-6">
      {/* Header & Financial KPIs */}
      <div className="p-4 sm:p-6 rounded-2xl bg-[#102647]/65 border border-white/[0.08] space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#12A9C9] block mb-1">
              Order-to-Shipment Financial Pipeline
            </span>
            <h3 className="text-xl sm:text-2xl font-bold text-white font-display">
              Finance Ledger, Buyer Profiles &amp; Shipment Integration
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Every incoming order immediately creates a permanent Buyer &amp; Consignment Profile that carries directly into customs and shipment.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportOrdersCsv}
              className="px-3.5 py-2 rounded-xl bg-[#071426] hover:bg-[#142A50] text-[#12A9C9] text-xs font-bold border border-[#12A9C9]/30"
            >
              Export Orders CSV
            </button>
            <button
              onClick={loadOrdersFromDb}
              className="px-3.5 py-2 rounded-xl bg-[#071426] hover:bg-[#142A50] text-slate-300 text-xs font-bold border border-white/10"
            >
              Sync DB
            </button>
            <button
              onClick={() => {
                setFormState(createBlankOrder());
                setShowOrderModal(true);
              }}
              className="px-4 py-2 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-[#C86D78]/25"
            >
              + New Order &amp; Buyer Profile
            </button>
          </div>
        </div>

        {statusNotice && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center justify-between">
            <span>{statusNotice}</span>
            <button onClick={() => setStatusNotice(null)} className="text-white/60 hover:text-white ml-4">✕</button>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="p-3.5 sm:p-4 rounded-xl bg-[#071426]/80 border border-white/[0.06]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Order Book ({currency})</p>
            <p className="text-lg sm:text-2xl font-extrabold text-white font-mono mt-1 truncate">
              {formatCurrency(financeKpis.totalOrderBook)}
            </p>
            {currency !== 'USD' && (
              <p className="text-[10px] text-slate-400 font-mono mt-0.5">USD ${financeKpis.totalOrderBook.toLocaleString()}</p>
            )}
          </div>
          <div className="p-3.5 sm:p-4 rounded-xl bg-[#071426]/80 border border-white/[0.06]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Collected Receipts</p>
            <p className="text-lg sm:text-2xl font-extrabold text-emerald-400 font-mono mt-1 truncate">
              {formatCurrency(financeKpis.totalCollected)}
            </p>
            {currency !== 'USD' && (
              <p className="text-[10px] text-slate-400 font-mono mt-0.5">USD ${financeKpis.totalCollected.toLocaleString()}</p>
            )}
          </div>
          <div className="p-3.5 sm:p-4 rounded-xl bg-[#071426]/80 border border-white/[0.06]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Receivable Balance</p>
            <p className="text-lg sm:text-2xl font-extrabold text-[#E99A26] font-mono mt-1 truncate">
              {formatCurrency(financeKpis.totalReceivable)}
            </p>
            {currency !== 'USD' && (
              <p className="text-[10px] text-slate-400 font-mono mt-0.5">USD ${financeKpis.totalReceivable.toLocaleString()}</p>
            )}
          </div>
          <div className="p-3.5 sm:p-4 rounded-xl bg-[#071426]/80 border border-white/[0.06]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Net Export Margin</p>
            <p className="text-lg sm:text-2xl font-extrabold text-[#12A9C9] font-mono mt-1 truncate">
              {financeKpis.avgMargin.toFixed(1)}%{' '}
              <span className="text-xs font-normal text-slate-400">({formatCurrency(financeKpis.netProfit)})</span>
            </p>
          </div>
        </div>

        {/* Stage Filter */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-white/[0.06]">
          <button
            onClick={() => setStageFilter('All')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold ${
              stageFilter === 'All' ? 'bg-[#C86D78] text-white' : 'bg-[#071426] text-slate-400 hover:text-white'
            }`}
          >
            All ({orders.length})
          </button>
          {ORDER_STAGES.map(st => (
            <button
              key={st}
              onClick={() => setStageFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold ${
                stageFilter === st ? 'bg-[#12A9C9] text-[#071426]' : 'bg-[#071426] text-slate-400 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Orders List + Persistent Profile & Shipment Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <div className="xl:col-span-5 space-y-3">
          {filteredOrders.map(ord => (
            <div
              key={ord.id}
              onClick={() => setSelectedOrder(ord)}
              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                selectedOrder?.id === ord.id
                  ? 'bg-[#142A50] border-[#C86D78] shadow-xl'
                  : 'bg-[#102647]/50 border-white/[0.07] hover:border-white/20'
              }`}
            >
              <div className="flex justify-between items-start mb-1.5">
                <div>
                  <span className="font-mono text-xs font-bold text-[#12A9C9]">{ord.id}</span>
                  <span className="ml-2 font-mono text-[10px] px-2 py-0.5 rounded bg-[#071426] text-slate-300 border border-white/10">
                    {ord.buyerProfileId}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#C86D78]/20 text-[#E4A0A5] text-[10px] font-bold">
                  {ord.stage}
                </span>
              </div>

              <h4 className="font-bold text-white text-sm">{ord.buyerCompany}</h4>
              <p className="text-[11px] text-slate-400">{ord.buyerContactName} · {ord.buyerCountry} · {ord.incoterms}</p>

              <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex justify-between items-center text-xs font-mono">
                <span className="text-white font-bold">{formatCurrency(ord.totalOrderValue)}</span>
                <span className={ord.balanceDue > 0 ? 'text-[#E99A26]' : 'text-emerald-400'}>
                  {ord.balanceDue > 0 ? `Due: ${formatCurrency(ord.balanceDue)}` : 'PAID IN FULL'}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Right Profile & Shipment Workbench */}
        <div className="xl:col-span-7 p-4 sm:p-6 rounded-2xl bg-[#102647]/65 border border-white/[0.08] space-y-6">
          {selectedOrder ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#12A9C9]">{selectedOrder.id}</span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                      BUYER PROFILE: {selectedOrder.buyerProfileId}
                    </span>
                  </div>
                  <h4 className="text-xl font-bold text-white font-display mt-1">{selectedOrder.buyerCompany}</h4>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      setFormState(selectedOrder);
                      setShowOrderModal(true);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#071426] hover:bg-[#142A50] text-slate-200 text-xs font-bold border border-white/10"
                  >
                    Edit Profile
                  </button>
                  <button
                    onClick={() => {
                      setPaymentModalOrder(selectedOrder);
                      setPaymentAmountInput(selectedOrder.balanceDue);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600/80 hover:bg-emerald-500 text-white text-xs font-bold"
                  >
                    + Log Payment
                  </button>
                  <button
                    onClick={() => handleDeleteOrder(selectedOrder.id)}
                    className="px-3 py-2 rounded-xl bg-red-950/50 hover:bg-red-900/70 text-red-200 text-xs font-bold"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {/* Order-to-Shipment Progression Stepper */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Order-to-Shipment Progression (Click Stage to Advance)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ORDER_STAGES.map((stageName, i) => {
                    const currentIdx = ORDER_STAGES.indexOf(selectedOrder.stage);
                    const isActive = stageName === selectedOrder.stage;
                    const isCompleted = i < currentIdx;
                    return (
                      <button
                        key={stageName}
                        onClick={() => handleStageUpdate(selectedOrder, stageName)}
                        className={`p-2 rounded-xl text-[11px] font-bold border text-left transition-all ${
                          isActive
                            ? 'bg-[#C86D78] border-[#E4A0A5] text-white shadow-md'
                            : isCompleted
                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                            : 'bg-[#071426]/60 border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        <span className="font-mono text-[9px] block opacity-70">STEP 0{i + 1}</span>
                        {stageName}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Complete Buyer, Banking & Consignee Profile */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#071426]/80 border border-white/[0.06] space-y-1.5">
                  <p className="text-[10px] font-bold uppercase text-[#E4A0A5] tracking-wider">Buyer & Compliance Profile</p>
                  <p><strong className="text-slate-400">Contact:</strong> <span className="text-white">{selectedOrder.buyerContactName}</span></p>
                  <p><strong className="text-slate-400">Email / Tel:</strong> <span className="text-slate-200">{selectedOrder.buyerEmail} · {selectedOrder.buyerPhone}</span></p>
                  <p><strong className="text-slate-400">Billing:</strong> <span className="text-slate-300">{selectedOrder.billingAddress}</span></p>
                  <p><strong className="text-slate-400">Consignee / Notify:</strong> <span className="text-slate-300">{selectedOrder.consigneeNotifyParty}</span></p>
                  <p><strong className="text-slate-400">Tax/VAT/EORI:</strong> <span className="font-mono text-[#12A9C9]">{selectedOrder.taxVatEoriId || 'Pending Filing'}</span></p>
                </div>

                <div className="p-4 rounded-xl bg-[#071426]/80 border border-white/[0.06] space-y-1.5">
                  <p className="text-[10px] font-bold uppercase text-[#12A9C9] tracking-wider">Banking & Shipment Allocation</p>
                  <p><strong className="text-slate-400">L/C Bank:</strong> <span className="text-white">{selectedOrder.lcIssuingBank || 'Direct T/T Wire'}</span></p>
                  <p><strong className="text-slate-400">SWIFT:</strong> <span className="font-mono text-slate-200">{selectedOrder.swiftCode || '—'}</span></p>
                  <p><strong className="text-slate-400">Terms:</strong> <span className="text-slate-300">{selectedOrder.paymentTerms}</span></p>
                  <p><strong className="text-slate-400">Route:</strong> <span className="text-slate-200">{selectedOrder.portOfLoading} → {selectedOrder.portOfDischarge || 'TBD'}</span></p>
                  <p><strong className="text-slate-400">Vessel / B/L:</strong> <span className="font-mono text-[#E99A26]">{selectedOrder.carrierVessel} {selectedOrder.blNumber ? `(${selectedOrder.blNumber})` : ''}</span></p>
                </div>
              </div>

              {/* Consignment Breakdown & Financials */}
              <div className="p-4 rounded-xl bg-[#071426]/80 border border-white/[0.06] space-y-3">
                <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                  <span className="font-bold text-white uppercase tracking-wider">Financial Breakdown ({currency})</span>
                  <span className="font-mono text-emerald-400 font-bold">
                    Est. Margin: {formatCurrency(selectedOrder.totalOrderValue - selectedOrder.factoryCost - selectedOrder.freightInsuranceCost)}
                  </span>
                </div>
                <div className="space-y-1.5 text-xs">
                  {selectedOrder.items.map((it, i) => (
                    <div key={i} className="flex flex-wrap justify-between gap-2 text-slate-300">
                      <span>{it.name} ({it.quantity} pcs @ {formatCurrency(it.unitPrice)})</span>
                      <span className="font-mono font-bold text-white">{formatCurrency(it.total)}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Order Value</span>
                    <span className="text-white font-bold">{formatCurrency(selectedOrder.totalOrderValue)}</span>
                    {currency !== 'USD' && (
                      <span className="block text-[10px] text-slate-500">USD ${selectedOrder.totalOrderValue.toLocaleString()}</span>
                    )}
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Paid to Date</span>
                    <span className="text-emerald-400 font-bold">{formatCurrency(selectedOrder.amountPaid)}</span>
                    {currency !== 'USD' && (
                      <span className="block text-[10px] text-slate-500">USD ${selectedOrder.amountPaid.toLocaleString()}</span>
                    )}
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Balance Due</span>
                    <span className="text-[#E99A26] font-bold">{formatCurrency(selectedOrder.balanceDue)}</span>
                    {currency !== 'USD' && (
                      <span className="block text-[10px] text-slate-500">USD ${selectedOrder.balanceDue.toLocaleString()}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Direct 1-Click PDF Export Invoices & Buyer Profile Summary */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-[#142A50] via-[#102647] to-[#071426] border border-[#12A9C9]/35 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-white uppercase tracking-wider">
                      Instant Verified A4 PDF Downloads
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Generates QR-verified A4 documents, archives to Invoices &amp; Security Registry, and downloads PDF immediately.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer select-none shrink-0">
                    <input
                      type="checkbox"
                      checked={includeCostingInBuyerPdf}
                      onChange={(e) => setIncludeCostingInBuyerPdf(e.target.checked)}
                      className="rounded border-white/20 bg-[#071426] text-[#12A9C9]"
                    />
                    Include Internal Margin in Buyer PDF
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={pdfExporting !== null}
                    onClick={() => handleDirectOrderPdfDownload(selectedOrder, 'commercial_invoice')}
                    className="px-3.5 py-2.5 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] disabled:opacity-60 text-white text-xs font-bold shadow-lg flex items-center justify-center gap-2 transition-all"
                  >
                    <span>{pdfExporting === 'commercial_invoice' ? 'Generating PDF...' : 'Download Export Invoice PDF'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={pdfExporting !== null}
                    onClick={() => handleDirectOrderPdfDownload(selectedOrder, 'proforma_invoice')}
                    className="px-3.5 py-2.5 rounded-xl bg-[#142A50] hover:bg-[#193463] disabled:opacity-60 text-white text-xs font-bold border border-white/15 flex items-center justify-center gap-2 transition-all"
                  >
                    <span>{pdfExporting === 'proforma_invoice' ? 'Generating PDF...' : 'Download Proforma Invoice PDF'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={pdfExporting !== null}
                    onClick={() => handleDirectOrderPdfDownload(selectedOrder, 'buyer_profile_summary')}
                    className="px-3.5 py-2.5 rounded-xl bg-[#12A9C9] hover:bg-[#17bce0] disabled:opacity-60 text-[#071426] text-xs font-extrabold flex items-center justify-center gap-2 transition-all"
                  >
                    <span>{pdfExporting === 'buyer_profile_summary' ? 'Generating PDF...' : 'Download Buyer Profile PDF'}</span>
                  </button>
                </div>

                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                    Customize in Studio:
                  </span>
                  <button
                    onClick={() => onCreateShipmentDocs(selectedOrder, 'commercial_invoice')}
                    className="px-3 py-1.5 rounded-lg bg-[#071426] hover:bg-[#102647] text-[#E4A0A5] text-[11px] font-bold border border-[#C86D78]/30"
                  >
                    Commercial Invoice ↗
                  </button>
                  <button
                    onClick={() => onCreateShipmentDocs(selectedOrder, 'buyer_profile_summary')}
                    className="px-3 py-1.5 rounded-lg bg-[#071426] hover:bg-[#102647] text-[#12A9C9] text-[11px] font-bold border border-[#12A9C9]/30"
                  >
                    Buyer Profile Summary ↗
                  </button>
                  <button
                    onClick={() => onCreateShipmentDocs(selectedOrder, 'packing_list')}
                    className="px-3 py-1.5 rounded-lg bg-[#071426] hover:bg-[#102647] text-slate-200 text-[11px] font-bold border border-white/10"
                  >
                    Packing List ↗
                  </button>
                  <button
                    onClick={() => onCreateShipmentDocs(selectedOrder, 'proforma_invoice')}
                    className="px-3 py-1.5 rounded-lg bg-[#071426] hover:bg-[#102647] text-slate-200 text-[11px] font-bold border border-white/10"
                  >
                    Proforma Invoice ↗
                  </button>
                  <button
                    onClick={() => onCreateShipmentDocs(selectedOrder, 'inspection_certificate')}
                    className="px-3 py-1.5 rounded-lg bg-[#071426] hover:bg-[#102647] text-slate-200 text-[11px] font-bold border border-white/10"
                  >
                    Inspection Cert ↗
                  </button>
                  <button
                    onClick={() => onCreateShipmentDocs(selectedOrder, 'bank_application')}
                    className="px-3 py-1.5 rounded-lg bg-[#071426] hover:bg-[#102647] text-amber-300 text-[11px] font-bold border border-amber-400/30"
                  >
                    Bank Application ↗
                  </button>
                  <button
                    onClick={() => onCreateShipmentDocs(selectedOrder, 'payment_release')}
                    className="px-3 py-1.5 rounded-lg bg-[#071426] hover:bg-[#102647] text-emerald-300 text-[11px] font-bold border border-emerald-400/30"
                  >
                    Payment Release ↗
                  </button>
                  <button
                    onClick={() => onCreateShipmentDocs(selectedOrder, 'exp_application')}
                    className="px-3 py-1.5 rounded-lg bg-[#071426] hover:bg-[#102647] text-sky-300 text-[11px] font-bold border border-sky-400/30"
                  >
                    EXP Form ↗
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="py-20 text-center text-slate-400 text-xs">
              Select an order profile or create a new order to manage buyer records and shipment progression.
            </div>
          )}
        </div>
      </div>

      {/* MODAL: CREATE NEW ORDER & BUYER PROFILE */}
      {showOrderModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSaveOrderProfile} className="max-w-3xl w-full bg-[#102647] border border-[#C86D78]/40 rounded-3xl p-6 md:p-8 space-y-5 shadow-2xl my-8 text-xs">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <h4 className="text-lg font-bold text-white font-display">Create Order & Permanent Buyer Profile</h4>
                <p className="text-[11px] text-slate-400">Profile ID {formState.buyerProfileId} will automatically follow through to shipment documents.</p>
              </div>
              <button type="button" onClick={() => setShowOrderModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Order Reference</label>
                <input
                  required
                  type="text"
                  value={formState.id}
                  onChange={e => setFormState({ ...formState, id: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Buyer Profile ID</label>
                <input
                  required
                  type="text"
                  value={formState.buyerProfileId}
                  onChange={e => setFormState({ ...formState, buyerProfileId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-[#12A9C9] font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Country</label>
                <input
                  required
                  type="text"
                  value={formState.buyerCountry}
                  onChange={e => setFormState({ ...formState, buyerCountry: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Buyer Company</label>
                <input
                  required
                  type="text"
                  value={formState.buyerCompany}
                  onChange={e => setFormState({ ...formState, buyerCompany: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Buyer Contact Person</label>
                <input
                  required
                  type="text"
                  value={formState.buyerContactName}
                  onChange={e => setFormState({ ...formState, buyerContactName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Buyer Email</label>
                <input
                  required
                  type="email"
                  value={formState.buyerEmail}
                  onChange={e => setFormState({ ...formState, buyerEmail: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Phone / WhatsApp</label>
                <input
                  type="text"
                  value={formState.buyerPhone}
                  onChange={e => setFormState({ ...formState, buyerPhone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Billing Address</label>
                <input
                  required
                  type="text"
                  value={formState.billingAddress}
                  onChange={e => setFormState({ ...formState, billingAddress: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Consignee / Notify Party</label>
                <input
                  type="text"
                  value={formState.consigneeNotifyParty}
                  onChange={e => setFormState({ ...formState, consigneeNotifyParty: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Tax / VAT / EORI ID</label>
                <input
                  type="text"
                  value={formState.taxVatEoriId}
                  onChange={e => setFormState({ ...formState, taxVatEoriId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">L/C Bank & SWIFT Code</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Issuing Bank"
                    value={formState.lcIssuingBank}
                    onChange={e => setFormState({ ...formState, lcIssuingBank: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                  />
                  <input
                    type="text"
                    placeholder="SWIFT"
                    value={formState.swiftCode}
                    onChange={e => setFormState({ ...formState, swiftCode: e.target.value })}
                    className="w-28 px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Incoterms</label>
                <input
                  type="text"
                  value={formState.incoterms}
                  onChange={e => setFormState({ ...formState, incoterms: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Port of Discharge</label>
                <input
                  type="text"
                  placeholder="e.g. Rotterdam (NL RTM)"
                  value={formState.portOfDischarge}
                  onChange={e => setFormState({ ...formState, portOfDischarge: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Payment Terms</label>
                <input
                  type="text"
                  value={formState.paymentTerms}
                  onChange={e => setFormState({ ...formState, paymentTerms: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Vessel / Carrier</label>
                <input
                  type="text"
                  value={formState.carrierVessel}
                  onChange={e => setFormState({ ...formState, carrierVessel: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Bill of Lading (B/L)</label>
                <input
                  type="text"
                  placeholder="Optional B/L No."
                  value={formState.blNumber || ''}
                  onChange={e => setFormState({ ...formState, blNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Estimated Departure (ETD)</label>
                <input
                  type="date"
                  value={formState.etdDate || ''}
                  onChange={e => setFormState({ ...formState, etdDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white font-mono"
                />
              </div>
            </div>

            {/* Line Items */}
            <div className="p-4 rounded-xl bg-[#071426]/80 border border-white/10 space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-bold text-[#12A9C9] uppercase">Order Line Items (${formState.totalOrderValue.toLocaleString()})</span>
                <button type="button" onClick={handleAddLineItem} className="px-3 py-1 rounded bg-[#142A50] text-white font-bold">
                  + Add Item
                </button>
              </div>
              {formState.items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2 sm:p-0 rounded-lg bg-[#102647]/40 sm:bg-transparent">
                  <input
                    type="text"
                    value={item.name}
                    onChange={e => handleLineItemChange(idx, 'name', e.target.value)}
                    className="sm:col-span-5 px-2.5 py-1.5 rounded bg-[#102647] border border-white/10 text-white"
                  />
                  <div className="sm:col-span-7 grid grid-cols-3 gap-2 items-center">
                    <input
                      type="number"
                      placeholder="Qty"
                      value={item.quantity}
                      onChange={e => handleLineItemChange(idx, 'quantity', Number(e.target.value) || 0)}
                      className="px-2 py-1.5 rounded bg-[#102647] border border-white/10 text-white font-mono"
                    />
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Rate"
                      value={item.unitPrice}
                      onChange={e => handleLineItemChange(idx, 'unitPrice', Number(e.target.value) || 0)}
                      className="px-2 py-1.5 rounded bg-[#102647] border border-white/10 text-white font-mono"
                    />
                    <span className="text-right font-mono font-bold text-emerald-300 truncate">
                      ${item.total.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Est. Factory Cost ($)</label>
                <input
                  type="number"
                  value={formState.factoryCost}
                  onChange={e => setFormState({ ...formState, factoryCost: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Freight / Ins. ($)</label>
                <input
                  type="number"
                  value={formState.freightInsuranceCost}
                  onChange={e => setFormState({ ...formState, freightInsuranceCost: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Initial Deposit ($)</label>
                <input
                  type="number"
                  value={formState.amountPaid}
                  onChange={e => {
                    const paid = Number(e.target.value) || 0;
                    recalculateFormItems(formState.items, paid);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-emerald-300 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-bold mb-1 uppercase">Compliance / Shipment Notes</label>
              <textarea
                rows={2}
                value={formState.notes || ''}
                onChange={e => setFormState({ ...formState, notes: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#071426] border border-white/10 text-white"
                placeholder="Notes included on Buyer Profile Summary PDF and shipment records..."
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowOrderModal(false)} className="px-4 py-2.5 rounded-xl border border-white/10 text-slate-300 font-bold">
                Cancel
              </button>
              <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] text-white font-bold uppercase shadow-lg">
                Save Order &amp; Buyer Profile
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: RECORD PAYMENT */}
      {paymentModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleRecordPayment} className="max-w-sm w-full bg-[#102647] border border-emerald-500/40 rounded-3xl p-6 space-y-4 shadow-2xl text-xs">
            <h4 className="text-base font-bold text-white">Record Buyer Receipt ({paymentModalOrder.id})</h4>
            <p className="text-slate-400">Current Balance Due: <strong className="text-[#E99A26] font-mono">${paymentModalOrder.balanceDue.toLocaleString()}</strong></p>
            <div>
              <label className="block text-slate-300 font-bold mb-1 uppercase">Amount Received (USD)</label>
              <input
                required
                type="number"
                step="0.01"
                value={paymentAmountInput}
                onChange={e => setPaymentAmountInput(Number(e.target.value) || 0)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-white font-mono text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPaymentModalOrder(null)} className="px-4 py-2 rounded-xl border border-white/10 text-slate-300 font-bold">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase">
                Post Receipt
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Offscreen A4 PDF Render Surface for 1-Click Downloads */}
      {pdfRenderPayload && (
        <div
          style={{ position: 'fixed', left: '-10000px', top: 0, width: '794px', pointerEvents: 'none', zIndex: -1 }}
          aria-hidden="true"
        >
          <div ref={hiddenPdfRef}>
            <PrintableA4Documents
              docType={pdfRenderPayload.docType}
              generatedDoc={pdfRenderPayload.generatedDoc}
              qrCodeUrl={pdfRenderPayload.generatedDoc.qrCodeDataUrl || ''}
              clientName={pdfRenderPayload.order.buyerContactName || pdfRenderPayload.order.buyerCompany}
              clientCompany={pdfRenderPayload.order.buyerCompany}
              clientAddress={pdfRenderPayload.order.billingAddress}
              clientCountry={pdfRenderPayload.order.buyerCountry}
              buyerEmail={pdfRenderPayload.order.buyerEmail}
              buyerPhone={pdfRenderPayload.order.buyerPhone}
              buyerTaxId={pdfRenderPayload.order.taxVatEoriId}
              consigneeNotifyParty={pdfRenderPayload.order.consigneeNotifyParty}
              lcIssuingBank={pdfRenderPayload.order.lcIssuingBank}
              swiftCode={pdfRenderPayload.order.swiftCode}
              incoterms={pdfRenderPayload.order.incoterms}
              portOfLoading={pdfRenderPayload.order.portOfLoading}
              portOfDischarge={pdfRenderPayload.order.portOfDischarge}
              carrier={pdfRenderPayload.order.carrierVessel}
              vesselName={pdfRenderPayload.order.carrierVessel}
              blNumber={pdfRenderPayload.order.blNumber}
              etdDate={pdfRenderPayload.order.etdDate}
              paymentTerms={pdfRenderPayload.order.paymentTerms}
              items={pdfRenderPayload.order.items}
              amountPaid={pdfRenderPayload.order.amountPaid}
              notes={pdfRenderPayload.order.notes}
              includeInternalCosting={pdfRenderPayload.includeInternalCosting}
              activeOrderRef={pdfRenderPayload.order}
            />
          </div>
        </div>
      )}
    </main>
  );
};

export default FinanceOrders;
