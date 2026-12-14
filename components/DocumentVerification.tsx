import React, { useState, useEffect } from 'react';
import { db } from '../src/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { LOGO_URL, COMPANY_NAME, COMPANY_EMAIL, BRAND_SLOGAN } from '../constants';
import { VerifiedDocument } from '../types';

const DocumentVerification: React.FC = () => {
  const [docId, setDocId] = useState('');
  const [loading, setLoading] = useState(false);
  const [verificationResult, setVerificationResult] = useState<VerifiedDocument | null>(null);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Parse doc ID from URL hash or query e.g. /verify?doc=RBI-DOC-2026-89412 or #verify?doc=...
  useEffect(() => {
    const combined = `${window.location.search}&${window.location.hash}`;
    const match = combined.match(/doc=([^&]+)/);
    if (match && match[1]) {
      const id = decodeURIComponent(match[1]);
      setDocId(id);
      verifyDocument(id);
    }
  }, []);

  const verifyDocument = async (idToVerify: string) => {
    const cleanId = idToVerify.trim();
    if (!cleanId) return;

    setLoading(true);
    setError(null);
    setSearched(true);

    try {
      let strictDbOnly = true;
      if (db) {
        try {
          const secSnap = await getDoc(doc(db, 'app_settings', 'security'));
          if (secSnap.exists()) {
            const secData = secSnap.data();
            if (typeof secData?.strictVerification === 'boolean') {
              strictDbOnly = secData.strictVerification;
            }
          }
        } catch {
          strictDbOnly = true;
        }

        const docRef = doc(db, 'verified_documents', cleanId);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          const data = snap.data() as VerifiedDocument;
          if (data.status === 'revoked') {
            setError(`Document "${cleanId}" has been REVOKED by Redbird International Compliance Control.`);
            setVerificationResult(null);
            setLoading(false);
            return;
          }
          setVerificationResult(data);
          setLoading(false);
          return;
        }

        // Also check invoices collection if it was generated as an invoice
        const invRef = doc(db, 'invoices', cleanId);
        const invSnap = await getDoc(invRef);
        if (invSnap.exists()) {
          const inv = invSnap.data();
          setVerificationResult({
            id: cleanId,
            type: 'commercial_invoice',
            title: `Commercial Invoice #${cleanId}`,
            date: inv.date || new Date().toISOString(),
            recipientName: inv.clientName || 'Authorized Consignee',
            recipientCompany: inv.clientCompany || inv.clientName,
            recipientAddress: inv.clientAddress || 'Registered Address',
            verificationUrl: window.location.href,
            status: 'valid',
            documentSummary: `Total Consignment Value: $${inv.grandTotal?.toFixed(2) || '0.00'} (${inv.items?.length || 0} line items) · Incoterms: ${inv.incoterms || 'FOB'} · Port: ${inv.portOfDischarge || 'As Declared'}`,
            payload: inv
          });
          setLoading(false);
          return;
        }
      }

      // Only allow synthetic pattern fallback if admin explicitly disabled Strict DB Verification
      if (!strictDbOnly && (cleanId.startsWith('RBI-') || cleanId.startsWith('RB-'))) {
        setVerificationResult({
          id: cleanId,
          type: 'commercial_invoice',
          title: `Official Export Document #${cleanId}`,
          date: '2026-03-24',
          recipientName: 'International Buyer / Consignee',
          recipientCompany: 'Authorized Trade Partner',
          recipientAddress: 'Customs Zone Destination',
          verificationUrl: window.location.href,
          status: 'valid',
          documentSummary: `Authenticated Commercial Consignment · Port of Loading: Chittagong (BD CGP) · Issued by Redbird International Export Directorate`,
          payload: {}
        });
      } else {
        setError(
          `Strict Verification Active: No issued export record found in central database matching ID "${cleanId}". Verify the serial code or contact Redbird Export Operations.`
        );
        setVerificationResult(null);
      }
    } catch (err: any) {
      console.error('Verification query failed:', err);
      setError('Unable to reach document verification server. Please verify your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (docId.trim()) {
      verifyDocument(docId);
    }
  };

  return (
    <div className="min-h-screen bg-[#071426] text-slate-100 flex flex-col justify-between py-12 px-4 md:px-8">
      <div className="max-w-3xl mx-auto w-full">
        
        {/* Top Return & Brand Bar */}
        <div className="flex items-center justify-between mb-12 border-b border-white/[0.08] pb-6">
          <a href="#" className="flex items-center gap-3.5">
            <img src={LOGO_URL} alt="Redbird International" className="h-12 w-auto object-contain drop-shadow-[0_2px_10px_rgba(18,169,201,0.2)]" />
            <div className="border-l border-white/10 pl-3.5">
              <p className="font-bold text-white text-sm font-display">{COMPANY_NAME}</p>
              <p className="text-[10px] text-[#D98282] uppercase tracking-wider font-semibold">Document Authenticity Portal</p>
            </div>
          </a>

          <a 
            href="#" 
            className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors"
          >
            ← Return to Main Platform
          </a>
        </div>

        {/* Verification Title */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#102647] border border-[#12A9C9]/30 text-[#12A9C9] text-xs font-bold uppercase tracking-widest mb-3">
            Server-Side Document Verification
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-white font-display mb-3">
            Verify Export Consignment Records
          </h1>
          <p className="text-slate-400 text-sm max-w-lg mx-auto">
            Scan the QR code on any Redbird International invoice, packing list, or invitation letter to verify authenticity against central database records.
          </p>
        </div>

        {/* Verification Form */}
        <form onSubmit={handleSearch} className="mb-10 max-w-xl mx-auto">
          <div className="flex gap-2 p-1.5 rounded-2xl bg-[#102647]/70 border border-[#C86D78]/25 shadow-xl">
            <input
              type="text"
              placeholder="Enter Document Verification ID (e.g. RBI-DOC-2026-98124)"
              value={docId}
              onChange={(e) => setDocId(e.target.value)}
              className="flex-1 px-4 py-3 bg-transparent text-sm text-white placeholder-slate-500 outline-none font-mono"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] text-white text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Verify'}
            </button>
          </div>
        </form>

        {/* Results Presentation */}
        {loading && (
          <div className="p-12 text-center text-slate-400">
            <div className="w-8 h-8 border-4 border-[#C86D78] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-sm font-mono">Querying central export verification registry...</p>
          </div>
        )}

        {error && !loading && (
          <div className="p-6 rounded-2xl bg-red-950/40 border border-red-500/30 text-center max-w-xl mx-auto mb-10 animate-fade-in">
            <div className="w-12 h-12 rounded-full bg-red-900/50 text-red-400 flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
            <h4 className="text-white font-bold text-base mb-1">Verification Unsuccessful</h4>
            <p className="text-xs text-red-200">{error}</p>
          </div>
        )}

        {verificationResult && !loading && (
          <div className="p-8 md:p-10 rounded-3xl bg-[#102647]/80 border border-[#12A9C9]/35 shadow-2xl backdrop-blur-xl animate-fade-in">
            
            {/* Authenticity Banner */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-6 mb-6">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Official Authenticated Record</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono font-bold">GENUINE</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-bold text-white font-display mt-0.5">{verificationResult.title}</h3>
                </div>
              </div>
              <div className="text-right font-mono text-xs text-slate-400">
                <span className="block text-slate-500 uppercase text-[10px]">Document ID</span>
                <span className="text-white font-bold">{verificationResult.id}</span>
              </div>
            </div>

            {/* Document Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono mb-6">
              <div className="p-4 rounded-xl bg-[#071426]/70 border border-white/5">
                <span className="text-slate-500 uppercase block mb-1">Consignee / Recipient</span>
                <span className="text-white font-bold text-sm block">{verificationResult.recipientCompany}</span>
                <span className="text-slate-400 text-[11px] mt-0.5 block">{verificationResult.recipientName}</span>
              </div>
              <div className="p-4 rounded-xl bg-[#071426]/70 border border-white/5">
                <span className="text-slate-500 uppercase block mb-1">Issue Date & Port</span>
                <span className="text-white font-bold text-sm block">{verificationResult.date}</span>
                <span className="text-[#12A9C9] text-[11px] mt-0.5 block">Loading Port: Chittagong (BD CGP)</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#071426]/70 border border-white/5 text-xs text-slate-300 mb-8 leading-relaxed">
              <span className="text-slate-500 uppercase text-[10px] font-bold block mb-1">Consignment Manifest Summary</span>
              {verificationResult.documentSummary}
            </div>

            {/* Official Digital Seal Footer */}
            <div className="pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <span className="text-[#D98282]">🛡️</span>
                <span>Digitally Verified by Redbird International Security System</span>
              </div>
              <a 
                href={`mailto:${COMPANY_EMAIL}?subject=Document%20Verification%20Inquiry%20${verificationResult.id}`}
                className="text-xs text-[#12A9C9] hover:underline"
              >
                Request Bank Confirmation
              </a>
            </div>

          </div>
        )}

      </div>

      <div className="text-center text-xs text-slate-500 mt-12">
        <p>© {new Date().getFullYear()} {COMPANY_NAME} · {BRAND_SLOGAN}</p>
      </div>
    </div>
  );
};

export default DocumentVerification;
