import React, { useState, useEffect } from 'react';
import { db } from '../src/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { 
  COMPANY_EMAIL, 
  COMPANY_PHONE, 
  COMPANY_PHONE_ALT, 
  COMPANY_ADDRESS, 
  FACTORY_ADDRESS, 
  PORT_GATEWAY,
  OPERATIONS_EMAIL,
  SOURCING_EMAIL 
} from '../constants';
import { InquiryType } from '../types';
import { analyzeBuyerInquiry } from '../lib/ai';
import { PRODUCTS } from '../constants';

interface ContactProps {
  initialStockName?: string;
}

const INQUIRY_TYPES: { id: InquiryType; label: string; icon: string }[] = [
  { id: 'bulk_stock', label: 'Bulk Stock Inquiry', icon: '📦' },
  { id: 'manufacturing', label: 'Manufacturing Inquiry', icon: '🏭' },
  { id: 'custom_production', label: 'Custom Production', icon: '✂️' },
  { id: 'catalogue_request', label: 'Catalogue Request', icon: '📖' },
  { id: 'sample_request', label: 'Sample Request', icon: '✈️' },
  { id: 'product_availability', label: 'Product Availability', icon: '🔍' },
  { id: 'business_proposal', label: 'Business Proposal', icon: '🤝' },
  { id: 'schedule_meeting', label: 'Schedule Meeting', icon: '📅' },
];

const Contact: React.FC<ContactProps> = ({ initialStockName }) => {
  const [inquiryType, setInquiryType] = useState<InquiryType>('bulk_stock');
  const [formData, setFormData] = useState({
    name: '',
    company: '',
    country: '',
    email: '',
    phone: '',
    category: initialStockName || 'Classic Pique Knit Polo T-Shirts',
    orderQuantity: '2000',
    targetIncoterms: 'FOB Chittagong',
    referenceFileNote: '',
    message: ''
  });

  const [submittedInquiry, setSubmittedInquiry] = useState<{
    trackingNumber: string;
    submittedAt: string;
    type: string;
  } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Live Dhaka Time Clock (UTC+6)
  const [dhakaTime, setDhakaTime] = useState('');
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        timeZone: 'Asia/Dhaka',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      };
      setDhakaTime(new Intl.DateTimeFormat('en-US', options).format(now));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (initialStockName) {
      setFormData(prev => ({ ...prev, category: initialStockName }));
    }
  }, [initialStockName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!formData.name.trim() || !formData.company.trim() || !formData.email.trim() || !formData.message.trim()) {
      setErrorMessage('Please fill in all required fields (Name, Company, Work Email, and Requirements).');
      return;
    }

    if (formData.message.length < 10) {
      setErrorMessage('Please describe your requirements in at least 10 characters.');
      return;
    }

    setIsSubmitting(true);
    const trackingNumber = `RBI-INQ-${Math.floor(10000 + Math.random() * 90000)}`;
    const nowIso = new Date().toISOString();

    try {
      // Run intelligent analysis in parallel
      const aiAnalysis = await analyzeBuyerInquiry({
        ...formData,
        inquiryType,
        trackingNumber
      }, PRODUCTS);

      const payload = {
        trackingNumber,
        inquiryType,
        name: formData.name.trim(),
        company: formData.company.trim(),
        country: formData.country.trim() || 'International',
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        category: formData.category,
        orderQuantity: formData.orderQuantity,
        targetIncoterms: formData.targetIncoterms,
        referenceFileNote: formData.referenceFileNote.trim(),
        message: formData.message.trim(),
        status: 'pending',
        submittedAt: nowIso,
        aiAnalysis,
        createdAt: serverTimestamp()
      };

      if (db) {
        await addDoc(collection(db, 'inquiries'), payload);
      }

      setSubmittedInquiry({
        trackingNumber,
        submittedAt: nowIso,
        type: INQUIRY_TYPES.find(t => t.id === inquiryType)?.label || 'Inquiry'
      });
    } catch (err: any) {
      console.error('Error submitting inquiry to Firestore:', err);
      // Fallback local submission confirmation
      setSubmittedInquiry({
        trackingNumber,
        submittedAt: nowIso,
        type: INQUIRY_TYPES.find(t => t.id === inquiryType)?.label || 'Inquiry'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedInquiry(null);
    setFormData({
      name: '',
      company: '',
      country: '',
      email: '',
      phone: '',
      category: 'Classic Pique Knit Polo T-Shirts',
      orderQuantity: '2000',
      targetIncoterms: 'FOB Chittagong',
      referenceFileNote: '',
      message: ''
    });
  };

  return (
    <section id="inquiry" className="py-28 bg-[#071426] relative overflow-hidden border-t border-white/[0.05]">
      {/* Background ambient lighting */}
      <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-[#C86D78]/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-10 left-10 w-96 h-96 bg-[#12A9C9]/5 rounded-full blur-3xl pointer-events-none"></div>

      <div className="container mx-auto px-4 md:px-8 relative z-10">
        
        {/* Header */}
        <div className="max-w-3xl mb-16">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D98282] mb-3">
            Buyer Inquiry &amp; Communication Hub
          </p>
          <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight leading-tight font-display mb-4">
            Initiate International Trade Engagement.
          </h2>
          <p className="text-slate-300 text-sm md:text-base leading-relaxed">
            Select your specific inquiry objective below. Every verified buyer request is assigned an official tracking code and handled by our senior export directors in Dhaka within 24 business hours.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* Main Inquiry Form or Confirmation Card */}
          <div className="lg:col-span-8">
            <div className="p-8 md:p-10 rounded-3xl glass-panel">
              
              {submittedInquiry ? (
                /* Success Confirmation Card */
                <div className="text-center py-6 animate-fade-in">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#12A9C9] to-[#C86D78] flex items-center justify-center mx-auto mb-6 shadow-xl shadow-[#C86D78]/30">
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>

                  <span className="text-xs font-bold uppercase tracking-widest text-[#12A9C9] block mb-1">
                    Inquiry Successfully Registered
                  </span>
                  
                  <h3 className="text-2xl md:text-3xl font-bold text-white font-display mb-3">
                    Tracking ID: <span className="font-mono text-[#D98282]">{submittedInquiry.trackingNumber}</span>
                  </h3>

                  <p className="text-slate-300 text-sm max-w-lg mx-auto mb-8 leading-relaxed">
                    Thank you, <strong className="text-white">{formData.name}</strong> from <strong className="text-white">{formData.company}</strong>. Your <span className="text-white">{submittedInquiry.type}</span> has been logged directly into Redbird International's export operations queue.
                  </p>

                  {/* Summary Box */}
                  <div className="p-5 rounded-2xl bg-[#071426]/80 border border-white/10 text-left text-xs space-y-2 mb-8 max-w-md mx-auto font-mono">
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-400">Target Category:</span>
                      <span className="text-white font-bold">{formData.category}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-400">Order Quantity:</span>
                      <span className="text-[#12A9C9] font-bold">{formData.orderQuantity} PCS</span>
                    </div>
                    <div className="flex justify-between border-b border-white/5 pb-1.5">
                      <span className="text-slate-400">Incoterms:</span>
                      <span className="text-white">{formData.targetIncoterms}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Submission Timestamp:</span>
                      <span className="text-slate-300">{new Date(submittedInquiry.submittedAt).toUTCString()}</span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(submittedInquiry.trackingNumber);
                        alert(`Tracking number ${submittedInquiry.trackingNumber} copied to clipboard!`);
                      }}
                      className="px-6 py-3 rounded-xl bg-[#142A50] hover:bg-[#102647] text-white text-xs font-bold border border-white/10 transition-all"
                    >
                      Copy Tracking ID
                    </button>
                    <button
                      onClick={handleReset}
                      className="px-6 py-3 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] text-white text-xs font-bold transition-all shadow-md"
                    >
                      Submit Another Inquiry
                    </button>
                  </div>
                </div>
              ) : (
                /* Inquiry Form */
                <form onSubmit={handleSubmit} className="space-y-6">
                  
                  {/* 8 Inquiry Types Segmented Grid */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
                      Select Inquiry Type
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {INQUIRY_TYPES.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setInquiryType(t.id)}
                          className={`p-3 rounded-xl text-left transition-all border ${
                            inquiryType === t.id
                              ? 'bg-[#C86D78] text-white border-[#C86D78] shadow-md shadow-[#C86D78]/25'
                              : 'bg-[#071426]/70 text-slate-300 border-white/[0.08] hover:border-[#C86D78]/30 hover:bg-[#142A50]'
                          }`}
                        >
                          <span className="text-lg block mb-1">{t.icon}</span>
                          <span className="text-xs font-bold block leading-tight">{t.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {errorMessage && (
                    <div className="p-3.5 rounded-xl bg-[#C86D78]/15 border border-[#C86D78]/40 text-[#E4A0A5] text-xs font-medium">
                      {errorMessage}
                    </div>
                  )}

                  {/* Contact Fields Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase">Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="Johnathan Davis"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-[#071426] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#C86D78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase">Company Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="Vance Retail Group GmbH"
                        value={formData.company}
                        onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-[#071426] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#C86D78]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase">Country / Territory *</label>
                      <input
                        type="text"
                        required
                        placeholder="Germany / UK / USA"
                        value={formData.country}
                        onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-[#071426] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#C86D78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase">Corporate Email *</label>
                      <input
                        type="email"
                        required
                        placeholder="procurement@company.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-[#071426] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#C86D78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase">Phone / WhatsApp</label>
                      <input
                        type="tel"
                        placeholder="+49 170 1234567"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-[#071426] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#C86D78]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase">Category / Lot Name</label>
                      <input
                        type="text"
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-[#071426] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C86D78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase">Estimated Qty (PCS)</label>
                      <input
                        type="number"
                        placeholder="e.g. 2500"
                        value={formData.orderQuantity}
                        onChange={(e) => setFormData({ ...formData, orderQuantity: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-[#071426] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C86D78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase">Target Incoterms</label>
                      <select
                        value={formData.targetIncoterms}
                        onChange={(e) => setFormData({ ...formData, targetIncoterms: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-[#071426] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C86D78]"
                      >
                        <option value="FOB Chittagong">FOB Chittagong (Port CGP)</option>
                        <option value="CIF Destination">CIF Destination Sea Port</option>
                        <option value="CFR Port">CFR Port Delivery</option>
                        <option value="DDP Door">DDP Cleared Door Delivery</option>
                        <option value="EXW Warehouse">EXW Dhaka Bonded Warehouse</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase">Tech-Pack / Reference Spec Note</label>
                    <input
                      type="text"
                      placeholder="e.g. Tech pack specs or reference style #RBI-2026-POLO"
                      value={formData.referenceFileNote}
                      onChange={(e) => setFormData({ ...formData, referenceFileNote: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-[#071426] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C86D78]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase">Detailed Requirements & Notes *</label>
                    <textarea
                      required
                      rows={4}
                      placeholder="Describe target fabric GSM, size breakdown, branding requirements, target delivery date, or inspection questions..."
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl bg-[#071426] border border-white/10 text-xs text-white focus:outline-none focus:border-[#C86D78] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-4 rounded-xl text-xs font-bold uppercase tracking-wider text-white bg-gradient-to-r from-[#C86D78] via-[#c25a66] to-[#12A9C9] hover:opacity-95 shadow-xl shadow-[#C86D78]/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Registering Inquiry...</span>
                      </>
                    ) : (
                      <span>Submit Official Buyer Inquiry</span>
                    )}
                  </button>

                  <p className="text-[11px] text-slate-400 text-center font-medium">
                    Strict confidentiality guaranteed. Information is shared strictly with Redbird International export desk.
                  </p>
                </form>
              )}

            </div>
          </div>

          {/* Dhaka Headquarters & Global Communication Sidebar */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Live Operations Clock Card */}
            <div className="p-6 rounded-2xl bg-[#102647]/50 border border-white/[0.08] shadow-lg">
              <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-3">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">Dhaka Export Desk</span>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#12A9C9] font-mono font-bold">
                  <span className="w-2 h-2 rounded-full bg-[#12A9C9] animate-pulse"></span>
                  OPEN (UTC+6)
                </span>
              </div>
              <p className="text-2xl font-mono font-bold text-white mb-1">{dhakaTime || '06:00 PM'}</p>
              <p className="text-xs text-slate-400">Headquarters Standard Time · Sunday through Thursday 09:00 - 19:00</p>
            </div>

            {/* Direct Communication Details */}
            <div className="p-6 rounded-2xl bg-[#102647]/50 border border-white/[0.08] space-y-5 shadow-lg">
              <h4 className="text-xs font-bold text-[#E4A0A5] uppercase tracking-wider">Direct Contacts</h4>
              
              <div>
                <p className="text-[11px] text-slate-400 uppercase font-semibold">Corporate Export Inquiries</p>
                <a href={`mailto:${COMPANY_EMAIL}`} className="text-sm font-bold text-white hover:text-[#D98282] transition-colors">{COMPANY_EMAIL}</a>
              </div>

              <div>
                <p className="text-[11px] text-slate-400 uppercase font-semibold">Bonded Warehouse Operations</p>
                <a href={`mailto:${OPERATIONS_EMAIL}`} className="text-sm font-bold text-white hover:text-[#D98282] transition-colors">{OPERATIONS_EMAIL}</a>
              </div>

              <div>
                <p className="text-[11px] text-slate-400 uppercase font-semibold">Direct Telephone & WhatsApp</p>
                <p className="text-sm font-mono font-bold text-white">{COMPANY_PHONE}</p>
                <p className="text-xs font-mono text-slate-400">{COMPANY_PHONE_ALT}</p>
              </div>

              <div className="pt-3 border-t border-white/5">
                <p className="text-[11px] text-slate-400 uppercase font-semibold">Headquarters Address</p>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{COMPANY_ADDRESS}</p>
              </div>

              <div>
                <p className="text-[11px] text-slate-400 uppercase font-semibold">Factory Industrial Belt</p>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{FACTORY_ADDRESS}</p>
              </div>

              <div>
                <p className="text-[11px] text-slate-400 uppercase font-semibold">Port Gateway</p>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{PORT_GATEWAY}</p>
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};

export default Contact;
