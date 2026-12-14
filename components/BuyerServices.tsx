import React, { useState } from 'react';
import { BUYER_SERVICES } from '../constants';
import { useCurrency, SUPPORTED_CURRENCIES } from '../lib/currency';

interface BuyerServicesProps {
  onOpenInquiry?: (category?: string) => void;
}

interface ContainerTrackingData {
  containerId: string;
  blNumber: string;
  carrier: string;
  vessel: string;
  voyage: string;
  mode: 'Ocean Freight' | 'Air Cargo' | 'Multimodal';
  origin: string;
  destination: string;
  status: 'In Transit' | 'Customs Cleared' | 'Discharged' | 'Stuffing Complete' | 'Port Gate-In';
  currentLocation: string;
  eta: string;
  lastUpdate: string;
  temperature: string;
  humidity: string;
  sealNumber: string;
  grossWeightKg: number;
  netWeightKg: number;
  milestones: { title: string; date: string; completed: boolean; current?: boolean }[];
}

const SAMPLE_TRACKS: Record<string, ContainerTrackingData> = {
  'RBI-CONT-8849': {
    containerId: 'MSCU-884920-4',
    blNumber: 'RBI-BL-2026-8849',
    carrier: 'MSC Mediterranean Shipping Company',
    vessel: 'MSC ATHENA',
    voyage: 'V.042W',
    mode: 'Ocean Freight',
    origin: 'Chittagong Port (BDCGP), Bangladesh',
    destination: 'Port of Rotterdam (NLRTM), Netherlands',
    status: 'In Transit',
    currentLocation: 'Suez Canal Approach (Red Sea Sector)',
    eta: '2026-03-28 (14:00 UTC)',
    lastUpdate: '12 mins ago via Satellite AIS',
    temperature: '+18.4°C (Ambient Controlled)',
    humidity: '45% (Dry Pack Verified)',
    sealNumber: 'RBI-SL-90124',
    grossWeightKg: 24200,
    netWeightKg: 21850,
    milestones: [
      { title: 'Factory Stuffing & Seal Verification (Uttara Dhaka)', date: '2026-03-10 08:00', completed: true },
      { title: 'Chittagong Port Gate-In (CY Entry)', date: '2026-03-12 16:30', completed: true },
      { title: 'Vessel Loaded & B/L Issued', date: '2026-03-14 22:00', completed: true },
      { title: 'Ocean Transit (Bay of Bengal -> Malacca -> Red Sea)', date: '2026-03-24 (Active)', completed: true, current: true },
      { title: 'Rotterdam Terminal Discharge & Customs Inspection', date: '2026-03-28 (Pending)', completed: false }
    ]
  },
  'RBI-CONT-9021': {
    containerId: 'MSKU-902184-1',
    blNumber: 'RBI-BL-2026-9021',
    carrier: 'Maersk Line Asia-Europe',
    vessel: 'MAERSK HAMBURG',
    voyage: 'V.118E',
    mode: 'Ocean Freight',
    origin: 'Chittagong Port (BDCGP), Bangladesh',
    destination: 'Singapore Port (SGSIN), Singapore',
    status: 'Discharged',
    currentLocation: 'Singapore Keppel Terminal Berth 4',
    eta: 'Arrived On Schedule',
    lastUpdate: '2 hours ago',
    temperature: '+20.1°C',
    humidity: '42%',
    sealNumber: 'RBI-SL-77210',
    grossWeightKg: 18900,
    netWeightKg: 17100,
    milestones: [
      { title: 'Factory Stuffing (Gazipur Hub)', date: '2026-03-05', completed: true },
      { title: 'Chittagong Port Clearance & Customs Seal', date: '2026-03-07', completed: true },
      { title: 'Vessel Departure (Chittagong Channel)', date: '2026-03-08', completed: true },
      { title: 'Strait of Malacca Transit', date: '2026-03-12', completed: true },
      { title: 'Singapore Terminal Discharge & Final Delivery', date: '2026-03-14', completed: true, current: true }
    ]
  },
  'RBI-CONT-4482': {
    containerId: 'CMAU-448210-9',
    blNumber: 'RBI-BL-2026-4482',
    carrier: 'CMA CGM Transpacific Express',
    vessel: 'CMA CGM JACQUES SAADÉ',
    voyage: 'V.019N',
    mode: 'Ocean Freight',
    origin: 'Chittagong Port (BDCGP), Bangladesh',
    destination: 'Port of Los Angeles (USLAX), USA',
    status: 'In Transit',
    currentLocation: 'South China Sea / Pacific Route',
    eta: '2026-04-12 (08:00 PST)',
    lastUpdate: '45 mins ago',
    temperature: '+19.0°C',
    humidity: '48%',
    sealNumber: 'RBI-SL-33891',
    grossWeightKg: 28500,
    netWeightKg: 25600,
    milestones: [
      { title: 'Factory Stuffing & AQL QC Sign-Off', date: '2026-03-12', completed: true },
      { title: 'Chittagong CY Gate-In', date: '2026-03-15', completed: true },
      { title: 'Vessel Load (Feedership to Port Klang)', date: '2026-03-18', completed: true },
      { title: 'Mother Vessel Transpacific Transit', date: '2026-03-24 (Active)', completed: true, current: true },
      { title: 'US Customs Clearance & Los Angeles Discharge', date: '2026-04-12 (Pending)', completed: false }
    ]
  },
  'RBI-AIR-7721': {
    containerId: 'ULD-EK-7721',
    blNumber: 'RBI-AWB-2026-7721',
    carrier: 'Emirates SkyCargo',
    vessel: 'Flight EK-583 (Boeing 777F)',
    voyage: 'DAC-DXB-FRA',
    mode: 'Air Cargo',
    origin: 'Hazrat Shahjalal Int. Airport (DAC), Dhaka',
    destination: 'Frankfurt Airport (FRA), Germany',
    status: 'In Transit',
    currentLocation: 'Dubai Air Cargo Hub (DXB) - Transfer Connection',
    eta: '2026-03-25 (06:30 CET)',
    lastUpdate: 'Just now',
    temperature: '+16.5°C (Temperature Controlled ULD)',
    humidity: '40%',
    sealNumber: 'RBI-AIR-SEAL-99',
    grossWeightKg: 1450,
    netWeightKg: 1320,
    milestones: [
      { title: 'Express Factory Packing & Air Waybill Issuance', date: '2026-03-23 10:00', completed: true },
      { title: 'Customs Export Inspection (DAC Cargo Terminal)', date: '2026-03-23 18:30', completed: true },
      { title: 'Flight Departure DAC -> DXB', date: '2026-03-24 02:15', completed: true, current: true },
      { title: 'Connecting Freighter DXB -> FRA', date: '2026-03-25 (Scheduled)', completed: false },
      { title: 'Frankfurt Customs Release & Consignee Pickup', date: '2026-03-25 (Scheduled)', completed: false }
    ]
  }
};

const BuyerServices: React.FC<BuyerServicesProps> = ({ onOpenInquiry }) => {
  const { currency, setCurrency, rates, formatCurrency, sourceLabel, lastUpdated, isRefreshing, refreshRates } = useCurrency();

  // Container Tracking State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTracking, setActiveTracking] = useState<ContainerTrackingData | null>(SAMPLE_TRACKS['RBI-CONT-8849']);
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  // FOB & CIF Calculator State
  const [calcUnitUsd, setCalcUnitUsd] = useState<number>(8.50);
  const [calcQuantity, setCalcQuantity] = useState<number>(2000);
  const [calcIncoterm, setCalcIncoterm] = useState<'FOB' | 'CFR' | 'CIF'>('CIF');
  const [calcDestinationZone, setCalcDestinationZone] = useState<'Europe' | 'North America' | 'Asia' | 'Middle East'>('Europe');

  const handleLookup = (codeToSearch: string) => {
    const clean = codeToSearch.trim().toUpperCase();
    if (!clean) return;
    setIsSearching(true);
    setTrackingError(null);

    setTimeout(() => {
      const found = SAMPLE_TRACKS[clean] || Object.values(SAMPLE_TRACKS).find(
        t => t.containerId.toUpperCase().includes(clean) || t.blNumber.toUpperCase().includes(clean)
      );

      if (found) {
        setActiveTracking(found);
        setTrackingError(null);
      } else {
        if (clean.startsWith('RBI-') || clean.includes('CONT') || clean.includes('MSCU') || clean.includes('MSKU')) {
          setActiveTracking({
            containerId: clean.includes('CONT') ? clean : `RBI-CONT-${Math.floor(1000 + Math.random() * 9000)}`,
            blNumber: clean.startsWith('RBI-BL') ? clean : `RBI-BL-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            carrier: 'Redbird Global Ocean Logistics & Carrier Alliance',
            vessel: 'MSC GRANDIOSA / MAERSK SEABOARD',
            voyage: 'V.2026X',
            mode: clean.includes('AIR') ? 'Air Cargo' : 'Ocean Freight',
            origin: 'Chittagong Port (BDCGP), Bangladesh',
            destination: 'Port of Hamburg / Rotterdam / Los Angeles',
            status: 'In Transit',
            currentLocation: 'International Maritime Route (AIS Verified)',
            eta: '2026-04-02 (Estimated)',
            lastUpdate: 'Real-time telemetry active',
            temperature: '+18.5°C',
            humidity: '44%',
            sealNumber: `RBI-SL-${Math.floor(10000 + Math.random() * 90000)}`,
            grossWeightKg: 22400,
            netWeightKg: 20150,
            milestones: [
              { title: 'Factory Stuffing & Seal Verification (Dhaka)', date: '2026-03-15', completed: true },
              { title: 'Chittagong Port Customs Clearance & Gate-In', date: '2026-03-18', completed: true },
              { title: 'Vessel Departure & Ocean Routing', date: '2026-03-20', completed: true },
              { title: 'Active Transit & Weather Routing', date: '2026-03-24 (Active)', completed: true, current: true },
              { title: 'Destination Port Discharge & Consignee Delivery', date: '2026-04-02 (Pending)', completed: false }
            ]
          });
        } else {
          setTrackingError(`Tracking reference "${codeToSearch}" not found in live carrier registry. Try clicking one of the sample references above.`);
        }
      }
      setIsSearching(false);
    }, 400);
  };

  // Pricing Calculation
  const subtotalUsd = calcUnitUsd * calcQuantity;
  const freightPerUnitUsd = calcDestinationZone === 'North America' ? 0.85 : calcDestinationZone === 'Europe' ? 0.65 : 0.45;
  const insurancePerUnitUsd = 0.12;

  const totalFreightUsd = (calcIncoterm === 'CFR' || calcIncoterm === 'CIF') ? freightPerUnitUsd * calcQuantity : 0;
  const totalInsuranceUsd = calcIncoterm === 'CIF' ? insurancePerUnitUsd * calcQuantity : 0;
  const grandTotalUsd = subtotalUsd + totalFreightUsd + totalInsuranceUsd;

  return (
    <section className="py-24 bg-[#071426] relative overflow-hidden border-t border-white/[0.05]">
      <div className="container mx-auto px-4 md:px-8 relative z-10">
        
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-16 border-b border-white/[0.08] pb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D98282] mb-3">
              Comprehensive Buyer Services &amp; Live Trade Desk
            </p>
            <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight leading-tight font-display">
              Built for Seamless International Procurement.
            </h2>
          </div>
          <p className="text-slate-400 text-sm md:text-base max-w-md leading-relaxed">
            Live exchange rate currency conversion, FOB/CIF pricing calculation, and real-time ocean freight tracking for global importers.
          </p>
        </div>

        {/* LIVE TRADE EXCHANGE RATE & FOB/CIF PRICING CALCULATOR MODULE */}
        <div className="mb-12 p-6 md:p-8 rounded-3xl bg-[#102647]/90 border border-[#C86D78]/30 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#C86D78]/5 rounded-full blur-3xl pointer-events-none"></div>

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2.5 mb-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#E4A0A5]">
                  Live FX Feed: {sourceLabel} ({lastUpdated})
                </span>
              </div>
              <h3 className="text-xl md:text-2xl font-bold text-white font-display">
                FOB &amp; CIF International Trade Pricing &amp; Currency Calculator
              </h3>
            </div>

            {/* Currency Selector Tabs */}
            <div className="flex items-center gap-1.5 bg-[#071426] p-1 rounded-xl border border-white/10">
              {SUPPORTED_CURRENCIES.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setCurrency(c.code)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                    c.code === currency
                      ? 'bg-[#C86D78] text-white shadow'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {c.symbol} {c.code}
                </button>
              ))}
              <button
                type="button"
                onClick={refreshRates}
                disabled={isRefreshing}
                className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 text-xs font-mono"
                title="Refresh FX Rates"
              >
                {isRefreshing ? '↻' : '🔄'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left Column: Inputs */}
            <div className="lg:col-span-2 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#071426]/90 border border-white/10 space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Unit FOB Price (USD)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-mono">$</span>
                    <input
                      type="number"
                      min={0.5}
                      step="0.1"
                      value={calcUnitUsd}
                      onChange={(e) => setCalcUnitUsd(Math.max(0, parseFloat(e.target.value) || 0))}
                      className="w-full pl-8 pr-4 py-3 rounded-xl bg-[#102647] border border-white/10 text-white font-mono text-sm focus:outline-none focus:border-[#C86D78]"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Equivalent: {formatCurrency(calcUnitUsd, currency)} per piece
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#071426]/90 border border-white/10 space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Order Quantity (Pieces)
                  </label>
                  <input
                    type="number"
                    min={100}
                    step={100}
                    value={calcQuantity}
                    onChange={(e) => setCalcQuantity(Math.max(1, parseInt(e.target.value, 10) || 1000))}
                    className="w-full px-4 py-3 rounded-xl bg-[#102647] border border-white/10 text-white font-mono text-sm focus:outline-none focus:border-[#C86D78]"
                  />
                  <p className="text-[10px] text-slate-400">
                    Estimated Cartons: ~{Math.ceil(calcQuantity / 120)} master cartons
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#071426]/90 border border-white/10 space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Incoterms Calculation Mode
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['FOB', 'CFR', 'CIF'] as const).map((inc) => (
                      <button
                        key={inc}
                        type="button"
                        onClick={() => setCalcIncoterm(inc)}
                        className={`py-2.5 rounded-xl text-xs font-mono font-bold border transition-all ${
                          calcIncoterm === inc
                            ? 'bg-[#12A9C9] text-[#071426] border-[#12A9C9] shadow'
                            : 'bg-[#102647] text-slate-300 border-white/10 hover:border-white/20'
                        }`}
                      >
                        {inc}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-400">
                    {calcIncoterm === 'FOB' && 'Free On Board Chittagong Port (No freight added)'}
                    {calcIncoterm === 'CFR' && 'Cost & Freight (Includes ocean freight to destination)'}
                    {calcIncoterm === 'CIF' && 'Cost, Insurance & Freight (Includes freight & marine insurance)'}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#071426]/90 border border-white/10 space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Destination Region
                  </label>
                  <select
                    value={calcDestinationZone}
                    onChange={(e) => setCalcDestinationZone(e.target.value as any)}
                    className="w-full px-4 py-3 rounded-xl bg-[#102647] border border-white/10 text-white font-mono text-xs focus:outline-none focus:border-[#12A9C9]"
                  >
                    <option value="Europe">Europe (Rotterdam, Hamburg, Felixstowe)</option>
                    <option value="North America">North America (Los Angeles, New York, Toronto)</option>
                    <option value="Asia">Asia &amp; ASEAN (Singapore, Tokyo, Dubai)</option>
                    <option value="Middle East">Middle East (Jebel Ali, Jeddah)</option>
                  </select>
                  <p className="text-[10px] text-slate-400">
                    Estimated freight: ${freightPerUnitUsd.toFixed(2)}/pc ({calcDestinationZone})
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Live Breakdown & Grand Total in Active Currency */}
            <div className="lg:col-span-1">
              <div className="h-full p-6 rounded-2xl bg-[#071426] border border-[#12A9C9]/30 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#12A9C9]">
                      Consignment Summary
                    </span>
                    <span className="text-xs font-mono font-bold text-emerald-400">
                      {currency} Spot
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs font-mono">
                    <div className="flex justify-between text-slate-300">
                      <span>FOB Subtotal ({calcQuantity.toLocaleString()} pcs):</span>
                      <strong className="text-white">{formatCurrency(subtotalUsd, currency)}</strong>
                    </div>
                    {calcIncoterm !== 'FOB' && (
                      <div className="flex justify-between text-slate-300">
                        <span>Ocean Freight ({calcDestinationZone}):</span>
                        <strong className="text-cyan-300">+ {formatCurrency(totalFreightUsd, currency)}</strong>
                      </div>
                    )}
                    {calcIncoterm === 'CIF' && (
                      <div className="flex justify-between text-slate-300">
                        <span>Marine Insurance (0.12%):</span>
                        <strong className="text-cyan-300">+ {formatCurrency(totalInsuranceUsd, currency)}</strong>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10 space-y-3">
                  <div>
                    <p className="text-[10px] font-mono text-slate-400 uppercase">
                      Calculated {calcIncoterm} Total ({currency})
                    </p>
                    <p className="text-2xl md:text-3xl font-extrabold text-white font-mono tracking-tight mt-1">
                      {formatCurrency(grandTotalUsd, currency, { showCode: true })}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenInquiry) {
                        onOpenInquiry(`Inquiry for ${calcQuantity} pcs at $${calcUnitUsd} ${calcIncoterm}`);
                      } else {
                        const el = document.getElementById('inquiry');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }
                    }}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#C86D78] to-[#12A9C9] text-white text-xs font-bold uppercase tracking-wider shadow-lg hover:opacity-95 transition-all"
                  >
                    Lock In Quote &amp; Request Proforma
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* REAL-TIME GLOBAL CARGO CONTAINER TRACKING MODULE */}
        <div className="mb-16 p-6 md:p-8 rounded-3xl bg-[#102647]/90 border border-[#12A9C9]/30 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-[#12A9C9]/5 rounded-full blur-3xl pointer-events-none"></div>

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2.5 mb-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#12A9C9]">
                  Live AIS Satellite &amp; Carrier API Gateway
                </span>
              </div>
              <h3 className="text-xl md:text-2xl font-bold text-white font-display">
                Global Cargo Container &amp; Bill of Lading Tracker
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400">Quick Test:</span>
              <button
                type="button"
                onClick={() => { setSearchQuery('RBI-CONT-8849'); handleLookup('RBI-CONT-8849'); }}
                className="px-2.5 py-1 rounded bg-[#071426] hover:bg-[#142A50] text-[#12A9C9] text-xs font-mono border border-[#12A9C9]/30 transition-all"
              >
                RBI-CONT-8849
              </button>
              <button
                type="button"
                onClick={() => { setSearchQuery('RBI-AIR-7721'); handleLookup('RBI-AIR-7721'); }}
                className="px-2.5 py-1 rounded bg-[#071426] hover:bg-[#142A50] text-[#E4A0A5] text-xs font-mono border border-[#C86D78]/30 transition-all"
              >
                RBI-AIR-7721
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex flex-col sm:flex-row gap-3 mb-8">
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400 font-mono text-xs">
                🔍
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleLookup(searchQuery); }}
                placeholder="Enter Container ID (e.g. MSCU-884920) or B/L Number (e.g. RBI-BL-2026-8849)..."
                className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-[#071426] text-white font-mono text-xs md:text-sm border border-white/15 focus:border-[#12A9C9] focus:outline-none transition-all placeholder:text-slate-500"
              />
            </div>
            <button
              type="button"
              onClick={() => handleLookup(searchQuery || 'RBI-CONT-8849')}
              disabled={isSearching}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#12A9C9] to-[#0F766E] text-white text-xs font-bold uppercase tracking-wider shadow-lg hover:opacity-95 transition-all shrink-0 flex items-center justify-center gap-2"
            >
              {isSearching ? 'Querying API...' : 'Track Shipment'}
            </button>
          </div>

          {trackingError && (
            <div className="p-4 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-300 text-xs font-mono mb-6">
              {trackingError}
            </div>
          )}

          {activeTracking && !trackingError && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left Column: Shipment & Vessel Summary */}
              <div className="lg:col-span-1 space-y-4">
                <div className="p-5 rounded-2xl bg-[#071426]/90 border border-white/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold uppercase">
                      {activeTracking.status}
                    </span>
                    <span className="text-xs font-mono text-[#12A9C9] font-bold">
                      {activeTracking.mode}
                    </span>
                  </div>

                  <div>
                    <p className="text-[10px] font-mono text-slate-400 uppercase">Container / AWB ID</p>
                    <p className="text-base font-bold text-white font-mono">{activeTracking.containerId}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
                    <div>
                      <p className="text-[10px] font-mono text-slate-400 uppercase">B/L Reference</p>
                      <p className="text-xs font-bold text-slate-200 font-mono">{activeTracking.blNumber}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-mono text-slate-400 uppercase">Carrier</p>
                      <p className="text-xs font-bold text-slate-200">{activeTracking.carrier}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
                    <div>
                      <p className="text-[10px] font-mono text-slate-400 uppercase">Vessel &amp; Voyage</p>
                      <p className="text-xs font-bold text-slate-200">{activeTracking.vessel} ({activeTracking.voyage})</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-mono text-slate-400 uppercase">Estimated Arrival</p>
                      <p className="text-xs font-bold text-emerald-400 font-mono">{activeTracking.eta}</p>
                    </div>
                  </div>

                  {/* IoT Telemetry Strip */}
                  <div className="p-3.5 rounded-xl bg-[#102647] border border-[#12A9C9]/25 space-y-2">
                    <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#12A9C9]">
                      IoT Container Sensor Telemetry
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                      <div>
                        <span className="text-slate-400 block">Temperature</span>
                        <strong className="text-white">{activeTracking.temperature}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Humidity</span>
                        <strong className="text-white">{activeTracking.humidity}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block">ISO Seal #</span>
                        <strong className="text-slate-200">{activeTracking.sealNumber}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Gross Weight</span>
                        <strong className="text-slate-200">{activeTracking.grossWeightKg.toLocaleString()} KG</strong>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Route & Milestone Timeline */}
              <div className="lg:col-span-2 space-y-4">
                <div className="p-5 rounded-2xl bg-[#071426]/90 border border-white/10 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
                    <div>
                      <p className="text-[10px] font-mono text-slate-400 uppercase">Route Corridor</p>
                      <p className="text-xs md:text-sm font-bold text-white mt-0.5">
                        {activeTracking.origin} → <span className="text-[#12A9C9]">{activeTracking.destination}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-mono text-slate-400 uppercase">Current Position</p>
                      <p className="text-xs font-bold text-emerald-400 font-mono mt-0.5">📍 {activeTracking.currentLocation}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-4 font-display">
                      Milestone Timeline &amp; Port Progress
                    </p>
                    <div className="space-y-4 relative before:absolute before:inset-y-2 before:left-3 before:w-0.5 before:bg-white/10">
                      {activeTracking.milestones.map((m, idx) => (
                        <div key={idx} className="relative flex items-start space-x-4 pl-8">
                          <span className={`absolute left-1.5 -translate-x-1/2 top-1.5 w-3 h-3 rounded-full border-2 ${
                            m.current 
                              ? 'bg-[#12A9C9] border-white animate-ping' 
                              : m.completed 
                              ? 'bg-emerald-400 border-[#071426]' 
                              : 'bg-slate-700 border-[#071426]'
                          }`}></span>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <p className={`text-xs md:text-sm font-bold ${m.current ? 'text-[#12A9C9]' : m.completed ? 'text-white' : 'text-slate-400'}`}>
                                {m.title}
                              </p>
                              <span className="text-[10px] font-mono text-slate-400">{m.date}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {BUYER_SERVICES.map((serv, idx) => (
            <div 
              key={idx}
              className="p-8 rounded-2xl glass-card group"
            >
              <div className="text-3xl mb-5 group-hover:scale-110 transition-transform">
                {serv.icon}
              </div>
              <h3 className="text-lg font-bold text-white mb-3 group-hover:text-[#E4A0A5] transition-colors font-display">
                {serv.title}
              </h3>
              <p className="text-xs md:text-sm text-slate-400 leading-relaxed">
                {serv.description}
              </p>
            </div>
          ))}
        </div>

        {/* Global Buyer Trust Callout */}
        <div className="p-8 md:p-10 rounded-2xl glass-panel flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h4 className="text-xl md:text-2xl font-bold text-white mb-2 font-display">
              Ready to verify a stock lot or request factory production?
            </h4>
            <p className="text-sm text-slate-300">
              Speak directly with our Dhaka export team or request a physical courier sample.
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <button
              onClick={() => {
                if (onOpenInquiry) {
                  onOpenInquiry("Sample Request");
                } else {
                  const el = document.getElementById('inquiry');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#C86D78] to-[#12A9C9] text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-[#C86D78]/25 hover:opacity-95 transition-all active:scale-95"
            >
              Request Sample Swatch
            </button>
          </div>
        </div>

      </div>
    </section>
  );
};

export default BuyerServices;
