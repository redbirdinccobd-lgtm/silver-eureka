import React, { useState, useEffect, useMemo, useRef } from 'react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { db } from '../../src/firebase';
import { collection, getDocs, setDoc, doc, deleteDoc, updateDoc, query, limit } from 'firebase/firestore';
import { Department, Employee, PayrollRecord, LeaveRequest } from '../../types';
import { LOGO_DARK_URL, LOGO_LIGHT_URL, COMPANY_NAME, COMPANY_ADDRESS, COMPANY_PHONE } from '../../constants';
import { downloadCsvFile } from '../../lib/csvExport';

interface HRManagementProps {
  onOpenHRDocument: (employee: Employee) => void;
  onDataSummaryChange?: (summary: { employeeCount: number; pendingLeaves: number; monthlyPayrollTotal: number }) => void;
}

const DEPARTMENTS: Department[] = [
  'Merchandising',
  'Production',
  'Quality Assurance',
  'Export Logistics',
  'Finance & Accounts',
  'HR & Admin'
];

const INITIAL_SEED_EMPLOYEES: Employee[] = [
  {
    id: 'RBI-EMP-2026-001',
    employeeId: 'RBI-EMP-2026-001',
    fullName: 'Mahmudul Hasan',
    designation: 'Head of Global Merchandising',
    department: 'Merchandising',
    joiningDate: '2022-03-15',
    email: 'm.hasan@redbird-international.com',
    phone: '+880 1711 452019',
    nidOrPassport: 'NID-8824019452',
    emergencyContact: '+880 1819 330192',
    basicSalary: 2400,
    currency: 'USD',
    houseRentAllowance: 600,
    medicalAllowance: 200,
    conveyanceAllowance: 150,
    taxDeduction: 180,
    bankAccount: 'HSBC-DHAKA-091284',
    status: 'Active'
  },
  {
    id: 'RBI-EMP-2026-002',
    employeeId: 'RBI-EMP-2026-002',
    fullName: 'Farhana Yasmin',
    designation: 'Senior AQL Quality Auditor',
    department: 'Quality Assurance',
    joiningDate: '2023-07-01',
    email: 'f.yasmin@redbird-international.com',
    phone: '+880 1912 664120',
    nidOrPassport: 'NID-7731904412',
    emergencyContact: '+880 1715 992011',
    basicSalary: 1450,
    currency: 'USD',
    houseRentAllowance: 350,
    medicalAllowance: 150,
    conveyanceAllowance: 100,
    taxDeduction: 95,
    bankAccount: 'BRAC-UTTARA-448102',
    status: 'Active'
  },
  {
    id: 'RBI-EMP-2026-003',
    employeeId: 'RBI-EMP-2026-003',
    fullName: 'Tariqul Islam',
    designation: 'Chittagong Port & Customs Coordinator',
    department: 'Export Logistics',
    joiningDate: '2021-11-10',
    email: 't.islam@redbird-international.com',
    phone: '+880 1811 781234',
    nidOrPassport: 'NID-6590218831',
    emergencyContact: '+880 1712 440198',
    basicSalary: 1600,
    currency: 'USD',
    houseRentAllowance: 400,
    medicalAllowance: 150,
    conveyanceAllowance: 180,
    taxDeduction: 110,
    bankAccount: 'CITY-CGP-229104',
    status: 'Active'
  }
];

const HRManagement: React.FC<HRManagementProps> = ({ onOpenHRDocument, onDataSummaryChange }) => {
  const [subTab, setSubTab] = useState<'directory' | 'payroll' | 'leave'>('directory');
  const [employees, setEmployees] = useState<Employee[]>(INITIAL_SEED_EMPLOYEES);
  const [payrollRecords, setPayrollRecords] = useState<PayrollRecord[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('All');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  // Employee Form Modal
  const [showEmpForm, setShowEmpForm] = useState(false);
  const [editingEmpId, setEditingEmpId] = useState<string | null>(null);
  const [empForm, setEmpForm] = useState<Omit<Employee, 'id'>>({
    employeeId: '',
    fullName: '',
    designation: '',
    department: 'Merchandising',
    joiningDate: new Date().toISOString().split('T')[0],
    email: '',
    phone: '',
    nidOrPassport: '',
    emergencyContact: '',
    basicSalary: 1200,
    currency: 'USD',
    houseRentAllowance: 300,
    medicalAllowance: 100,
    conveyanceAllowance: 100,
    taxDeduction: 75,
    bankAccount: '',
    status: 'Active'
  });

  // ID Card Modal
  const [idCardEmployee, setIdCardEmployee] = useState<Employee | null>(null);
  const [idCardQrUrl, setIdCardQrUrl] = useState<string>('');
  const idCardRef = useRef<HTMLDivElement>(null);

  // Payslip Modal
  const [activePayslip, setActivePayslip] = useState<PayrollRecord | null>(null);
  const payslipRef = useRef<HTMLDivElement>(null);

  // Leave Request Modal
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    employeeId: '',
    leaveType: 'Annual' as LeaveRequest['leaveType'],
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    reason: ''
  });

  useEffect(() => {
    loadHRData();
  }, []);

  useEffect(() => {
    if (onDataSummaryChange) {
      const pendingLeaves = leaveRequests.filter(l => l.status === 'Pending').length;
      const monthlyPayrollTotal = payrollRecords
        .filter(p => p.month === selectedMonth)
        .reduce((sum, p) => sum + p.netPayable, 0);
      onDataSummaryChange({
        employeeCount: employees.length,
        pendingLeaves,
        monthlyPayrollTotal
      });
    }
  }, [employees, leaveRequests, payrollRecords, selectedMonth, onDataSummaryChange]);

  const loadHRData = async () => {
    if (!db) return;
    setLoading(true);
    try {
      const [empSnap, paySnap, leaveSnap] = await Promise.all([
        getDocs(query(collection(db, 'employees'), limit(100))),
        getDocs(query(collection(db, 'payroll_records'), limit(100))),
        getDocs(query(collection(db, 'leave_requests'), limit(100)))
      ]);
      if (!empSnap.empty) {
        setEmployees(empSnap.docs.map(d => ({ id: d.id, ...d.data() } as Employee)));
      }
      if (!paySnap.empty) {
        setPayrollRecords(paySnap.docs.map(d => ({ id: d.id, ...d.data() } as PayrollRecord)));
      }
      if (!leaveSnap.empty) {
        setLeaveRequests(leaveSnap.docs.map(d => ({ id: d.id, ...d.data() } as LeaveRequest)));
      }
    } catch (err) {
      console.warn('HR Firestore load notice (using active session records):', err);
    } finally {
      setLoading(false);
    }
  };

  const generateNextEmployeeId = () => {
    const nums = employees.map(e => {
      const m = e.employeeId.match(/(\d+)$/);
      return m ? parseInt(m[1], 10) : 0;
    });
    const nextNum = (nums.length > 0 ? Math.max(...nums) : 0) + 1;
    return `RBI-EMP-${new Date().getFullYear()}-${String(nextNum).padStart(3, '0')}`;
  };

  const openNewEmployeeForm = () => {
    setEditingEmpId(null);
    setEmpForm({
      employeeId: generateNextEmployeeId(),
      fullName: '',
      designation: '',
      department: 'Merchandising',
      joiningDate: new Date().toISOString().split('T')[0],
      email: '',
      phone: '',
      nidOrPassport: '',
      emergencyContact: '',
      basicSalary: 1200,
      currency: 'USD',
      houseRentAllowance: 300,
      medicalAllowance: 100,
      conveyanceAllowance: 100,
      taxDeduction: 75,
      bankAccount: '',
      status: 'Active'
    });
    setShowEmpForm(true);
  };

  const openEditEmployeeForm = (emp: Employee) => {
    setEditingEmpId(emp.id);
    const { id, ...rest } = emp;
    setEmpForm(rest);
    setShowEmpForm(true);
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    const recordId = editingEmpId || empForm.employeeId.trim() || generateNextEmployeeId();
    const fullRecord: Employee = {
      id: recordId,
      ...empForm,
      employeeId: empForm.employeeId.trim() || recordId,
      createdAt: new Date().toISOString()
    };

    setEmployees(prev => {
      const exists = prev.some(item => item.id === recordId);
      return exists ? prev.map(item => (item.id === recordId ? fullRecord : item)) : [fullRecord, ...prev];
    });
    setShowEmpForm(false);
    setStatusNotice(`Employee ID ${fullRecord.employeeId} (${fullRecord.fullName}) saved.`);

    if (db) {
      try {
        await setDoc(doc(db, 'employees', recordId), fullRecord);
      } catch (err) {
        console.warn('Firestore employee save warning:', err);
      }
    }
  };

  const handleDeleteEmployee = async (id: string) => {
    if (!window.confirm(`Remove employee record ${id}?`)) return;
    setEmployees(prev => prev.filter(e => e.id !== id));
    if (db) {
      try {
        await deleteDoc(doc(db, 'employees', id));
      } catch (err) {
        console.warn('Firestore employee delete warning:', err);
      }
    }
  };

  const openEmployeeIdCard = async (emp: Employee) => {
    setIdCardEmployee(emp);
    const verifyUrl = `${window.location.origin}/verify?doc=${encodeURIComponent(emp.employeeId)}`;
    try {
      const url = await QRCode.toDataURL(verifyUrl, {
        width: 140,
        margin: 1,
        color: { dark: '#071426', light: '#ffffff' }
      });
      setIdCardQrUrl(url);
    } catch (err) {
      console.warn('QR error:', err);
    }
  };

  const downloadIdCardPDF = async () => {
    if (!idCardRef.current || !idCardEmployee) return;
    try {
      const canvas = await html2canvas(idCardRef.current, { scale: 2, useCORS: true, backgroundColor: '#071426' });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('l', 'mm', [140, 88]);
      pdf.addImage(imgData, 'PNG', 0, 0, 140, 88);
      pdf.save(`${idCardEmployee.employeeId}_ID_Card.pdf`);
    } catch {
      window.print();
    }
  };

  // Monthly Payroll Generation
  const monthPayrollRows = useMemo(() => {
    return employees.map(emp => {
      const payId = `${emp.employeeId}_${selectedMonth}`;
      const existing = payrollRecords.find(p => p.id === payId);
      if (existing) return existing;

      const allowances = (emp.houseRentAllowance || 0) + (emp.medicalAllowance || 0) + (emp.conveyanceAllowance || 0);
      const deductions = emp.taxDeduction || 0;
      const overtimeBonus = 0;
      const netPayable = Math.max(0, emp.basicSalary + allowances + overtimeBonus - deductions);

      return {
        id: payId,
        employeeId: emp.employeeId,
        employeeName: emp.fullName,
        department: emp.department,
        month: selectedMonth,
        basicSalary: emp.basicSalary,
        allowances,
        overtimeBonus,
        deductions,
        netPayable,
        currency: emp.currency,
        paymentStatus: 'Pending' as const
      };
    });
  }, [employees, payrollRecords, selectedMonth]);

  const updatePayrollAdjustment = async (row: PayrollRecord, field: 'overtimeBonus' | 'deductions', value: number) => {
    const updated: PayrollRecord = {
      ...row,
      [field]: value
    };
    updated.netPayable = Math.max(0, updated.basicSalary + updated.allowances + updated.overtimeBonus - updated.deductions);

    setPayrollRecords(prev => {
      const idx = prev.findIndex(p => p.id === updated.id);
      return idx >= 0 ? prev.map(p => (p.id === updated.id ? updated : p)) : [...prev, updated];
    });

    if (db) {
      try {
        await setDoc(doc(db, 'payroll_records', updated.id), updated);
      } catch (err) {
        console.warn('Payroll update warning:', err);
      }
    }
  };

  const togglePayrollPaid = async (row: PayrollRecord) => {
    const nextStatus: 'Pending' | 'Paid' = row.paymentStatus === 'Paid' ? 'Pending' : 'Paid';
    const updated: PayrollRecord = {
      ...row,
      paymentStatus: nextStatus,
      paidDate: nextStatus === 'Paid' ? new Date().toISOString().split('T')[0] : undefined
    };

    setPayrollRecords(prev => {
      const idx = prev.findIndex(p => p.id === updated.id);
      return idx >= 0 ? prev.map(p => (p.id === updated.id ? updated : p)) : [...prev, updated];
    });

    if (db) {
      try {
        await setDoc(doc(db, 'payroll_records', updated.id), updated);
      } catch (err) {
        console.warn('Payroll status sync warning:', err);
      }
    }
  };

  const runBatchPayrollDisbursement = async () => {
    const today = new Date().toISOString().split('T')[0];
    const updatedRows: PayrollRecord[] = monthPayrollRows.map(r => ({
      ...r,
      paymentStatus: 'Paid',
      paidDate: r.paidDate || today
    }));

    setPayrollRecords(prev => {
      const others = prev.filter(p => p.month !== selectedMonth);
      return [...others, ...updatedRows];
    });
    setStatusNotice(`Disbursed payroll for ${updatedRows.length} staff members (${selectedMonth}).`);

    if (db) {
      try {
        await Promise.all(updatedRows.map(r => setDoc(doc(db, 'payroll_records', r.id), r)));
      } catch (err) {
        console.warn('Batch payroll sync warning:', err);
      }
    }
  };

  const exportPayslipPDF = async () => {
    if (!payslipRef.current || !activePayslip) return;
    try {
      const canvas = await html2canvas(payslipRef.current, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const w = pdf.internal.pageSize.getWidth();
      const h = (canvas.height * w) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, w, h);
      pdf.save(`Payslip_${activePayslip.employeeId}_${activePayslip.month}.pdf`);
    } catch {
      window.print();
    }
  };

  // Leave Requests
  const handleCreateLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find(em => em.employeeId === leaveForm.employeeId) || employees[0];
    if (!emp) return;
    const leaveId = `RBI-LV-${Date.now().toString().slice(-6)}`;
    const newLeave: LeaveRequest = {
      id: leaveId,
      employeeId: emp.employeeId,
      employeeName: emp.fullName,
      leaveType: leaveForm.leaveType,
      startDate: leaveForm.startDate,
      endDate: leaveForm.endDate,
      reason: leaveForm.reason,
      status: 'Pending'
    };
    setLeaveRequests(prev => [newLeave, ...prev]);
    setShowLeaveForm(false);
    setLeaveForm({ ...leaveForm, reason: '' });

    if (db) {
      try {
        await setDoc(doc(db, 'leave_requests', leaveId), newLeave);
      } catch (err) {
        console.warn('Leave request save warning:', err);
      }
    }
  };

  const handleLeaveStatus = async (leave: LeaveRequest, status: LeaveRequest['status']) => {
    setLeaveRequests(prev => prev.map(l => (l.id === leave.id ? { ...l, status } : l)));
    if (status === 'Approved') {
      setEmployees(prev => prev.map(em => (em.employeeId === leave.employeeId ? { ...em, status: 'On Leave' } : em)));
    }
    if (db) {
      try {
        await updateDoc(doc(db, 'leave_requests', leave.id), { status });
      } catch (err) {
        console.warn('Leave status sync warning:', err);
      }
    }
  };

  const filteredEmployees = useMemo(() => {
    return employees.filter(e => {
      const matchesDept = departmentFilter === 'All' || e.department === departmentFilter;
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        e.fullName.toLowerCase().includes(q) ||
        e.employeeId.toLowerCase().includes(q) ||
        e.designation.toLowerCase().includes(q);
      return matchesDept && matchesSearch;
    });
  }, [employees, departmentFilter, searchQuery]);

  const hrKpis = useMemo(() => {
    const active = employees.filter(e => e.status === 'Active').length;
    const onLeave = employees.filter(e => e.status === 'On Leave').length;
    const totalPayroll = monthPayrollRows.reduce((acc, r) => acc + r.netPayable, 0);
    const paidPayroll = monthPayrollRows.filter(r => r.paymentStatus === 'Paid').reduce((acc, r) => acc + r.netPayable, 0);
    return { active, onLeave, totalPayroll, paidPayroll };
  }, [employees, monthPayrollRows]);

  return (
    <main className="flex-1 min-w-0 space-y-6">
      {/* HR Top KPI & Sub-Navigation */}
      <div className="p-4 sm:p-6 rounded-2xl bg-[#102647]/65 border border-white/[0.08] space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#12A9C9] block mb-1">
              Redbird People & Payroll Directorate
            </span>
            <h3 className="text-2xl font-bold text-white font-display">HR Management, Employee IDs & Salary Engine</h3>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={loadHRData}
              className="px-3.5 py-2 rounded-xl bg-[#071426] hover:bg-[#142A50] text-slate-300 text-xs font-bold border border-white/10 transition-colors"
            >
              {loading ? 'Syncing...' : 'Sync DB'}
            </button>
            <button
              onClick={openNewEmployeeForm}
              className="px-4 py-2 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-[#C86D78]/25 transition-all"
            >
              + Create Employee ID
            </button>
          </div>
        </div>

        {statusNotice && (
          <div className="px-4 py-2.5 rounded-xl bg-[#12A9C9]/15 border border-[#12A9C9]/30 text-[#12A9C9] text-xs font-medium flex items-center justify-between">
            <span>{statusNotice}</span>
            <button onClick={() => setStatusNotice(null)} className="text-white/60 hover:text-white ml-4">✕</button>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#071426]/80 border border-white/[0.06]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Workforce</p>
            <p className="text-2xl font-extrabold text-white font-mono mt-1">{hrKpis.active} <span className="text-xs font-normal text-slate-400">/ {employees.length} Staff</span></p>
          </div>
          <div className="p-4 rounded-xl bg-[#071426]/80 border border-white/[0.06]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Monthly Salary Obligation</p>
            <p className="text-2xl font-extrabold text-[#12A9C9] font-mono mt-1">${hrKpis.totalPayroll.toLocaleString()}</p>
          </div>
          <div className="p-4 rounded-xl bg-[#071426]/80 border border-white/[0.06]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Disbursed ({selectedMonth})</p>
            <p className="text-2xl font-extrabold text-emerald-400 font-mono mt-1">${hrKpis.paidPayroll.toLocaleString()}</p>
          </div>
          <div className="p-4 rounded-xl bg-[#071426]/80 border border-white/[0.06]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">On Leave / Pending Requests</p>
            <p className="text-2xl font-extrabold text-[#E99A26] font-mono mt-1">
              {hrKpis.onLeave} <span className="text-xs font-normal text-slate-400">({leaveRequests.filter(l => l.status === 'Pending').length} pending)</span>
            </p>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-white/[0.06]">
          <button
            onClick={() => setSubTab('directory')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              subTab === 'directory' ? 'bg-[#C86D78] text-white' : 'bg-[#071426]/60 text-slate-300 hover:text-white border border-white/10'
            }`}
          >
            Employee ID Directory ({employees.length})
          </button>
          <button
            onClick={() => setSubTab('payroll')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              subTab === 'payroll' ? 'bg-[#C86D78] text-white' : 'bg-[#071426]/60 text-slate-300 hover:text-white border border-white/10'
            }`}
          >
            Salary & Payroll Management
          </button>
          <button
            onClick={() => setSubTab('leave')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              subTab === 'leave' ? 'bg-[#C86D78] text-white' : 'bg-[#071426]/60 text-slate-300 hover:text-white border border-white/10'
            }`}
          >
            Attendance & Leave ({leaveRequests.length})
          </button>
        </div>
      </div>

      {/* SUBTAB 1: DIRECTORY & EMPLOYEE IDs */}
      {subTab === 'directory' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="Search by Employee ID, Name, or Designation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#102647]/60 border border-white/10 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#C86D78]"
            />
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="px-4 py-2.5 rounded-xl bg-[#102647]/60 border border-white/10 text-xs text-white"
            >
              <option value="All">All Departments</option>
              {DEPARTMENTS.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                const headers = ['Employee ID', 'Full Name', 'Designation', 'Department', 'Joining Date', 'Email', 'Phone', 'Currency', 'Basic Salary', 'Allowances', 'Tax Deduction', 'Net Monthly Comp', 'Bank Account', 'Status'];
                const rows = filteredEmployees.map((emp) => {
                  const allow = emp.houseRentAllowance + emp.medicalAllowance + emp.conveyanceAllowance;
                  const net = emp.basicSalary + allow - emp.taxDeduction;
                  return [emp.employeeId, emp.fullName, emp.designation, emp.department, emp.joiningDate, emp.email, emp.phone, emp.currency, emp.basicSalary, allow, emp.taxDeduction, net, emp.bankAccount, emp.status];
                });
                downloadCsvFile(`Redbird-HR-Directory-${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
                setStatusNotice(`Exported ${filteredEmployees.length} staff profiles to CSV.`);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#071426] hover:bg-[#142A50] text-[#12A9C9] text-xs font-bold border border-[#12A9C9]/30 whitespace-nowrap"
            >
              Export Staff CSV
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredEmployees.map((emp) => {
              const netComp = emp.basicSalary + emp.houseRentAllowance + emp.medicalAllowance + emp.conveyanceAllowance - emp.taxDeduction;
              return (
                <div key={emp.id} className="p-5 rounded-2xl bg-[#102647]/60 border border-white/[0.08] hover:border-[#C86D78]/40 transition-all flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <span className="px-2.5 py-1 rounded-lg bg-[#071426] border border-[#12A9C9]/30 text-[#12A9C9] font-mono text-[11px] font-bold">
                        {emp.employeeId}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        emp.status === 'Active' ? 'bg-emerald-500/20 text-emerald-300' :
                        emp.status === 'On Leave' ? 'bg-[#E99A26]/20 text-[#E99A26]' :
                        'bg-slate-600/30 text-slate-400'
                      }`}>
                        {emp.status}
                      </span>
                    </div>

                    <h4 className="text-lg font-bold text-white font-display">{emp.fullName}</h4>
                    <p className="text-xs text-[#E4A0A5] font-medium">{emp.designation}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{emp.department} · Joined {emp.joiningDate}</p>

                    <div className="mt-4 pt-3 border-t border-white/[0.06] grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-slate-500 block">Monthly Net Comp</span>
                        <span className="font-mono font-bold text-white">{emp.currency} {netComp.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Bank / NID</span>
                        <span className="font-mono text-slate-300 truncate block">{emp.bankAccount || emp.nidOrPassport || 'On File'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/[0.06] grid grid-cols-2 gap-2">
                    <button
                      onClick={() => openEmployeeIdCard(emp)}
                      className="py-2 px-2.5 rounded-lg bg-[#071426] hover:bg-[#142A50] text-[#12A9C9] text-[11px] font-bold border border-white/10 transition-colors"
                    >
                      ID Card + QR
                    </button>
                    <button
                      onClick={() => onOpenHRDocument(emp)}
                      className="py-2 px-2.5 rounded-lg bg-[#071426] hover:bg-[#142A50] text-[#E4A0A5] text-[11px] font-bold border border-white/10 transition-colors"
                    >
                      HR Letter ↗
                    </button>
                    <button
                      onClick={() => openEditEmployeeForm(emp)}
                      className="py-1.5 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 text-[11px] font-semibold"
                    >
                      Edit Profile
                    </button>
                    <button
                      onClick={() => handleDeleteEmployee(emp.id)}
                      className="py-1.5 px-2.5 rounded-lg bg-red-950/40 hover:bg-red-900/60 text-red-300 text-[11px] font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB 2: SALARY & PAYROLL MANAGEMENT */}
      {subTab === 'payroll' && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-[#102647]/60 border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold uppercase text-slate-300">Payroll Cycle:</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#071426] border border-white/10 text-xs text-white font-mono"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const headers = ['Employee ID', 'Employee Name', 'Department', 'Month', 'Currency', 'Basic Salary', 'Allowances', 'Overtime/Bonus', 'Deductions', 'Net Payable', 'Payment Status', 'Paid Date'];
                  const rows = monthPayrollRows.map((row) => [
                    row.employeeId,
                    row.employeeName,
                    row.department,
                    row.month,
                    row.currency,
                    row.basicSalary,
                    row.allowances,
                    row.overtimeBonus,
                    row.deductions,
                    row.netPayable,
                    row.paymentStatus,
                    row.paidDate || ''
                  ]);
                  downloadCsvFile(`Redbird-Payroll-${selectedMonth}.csv`, headers, rows);
                  setStatusNotice(`Exported ${selectedMonth} payroll ledger to CSV.`);
                }}
                className="px-4 py-2.5 rounded-xl bg-[#071426] hover:bg-[#142A50] text-[#12A9C9] text-xs font-bold border border-[#12A9C9]/30"
              >
                Export Payroll CSV
              </button>
              <button
                onClick={runBatchPayrollDisbursement}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider shadow-lg"
              >
                Disburse All Pending Salaries ({selectedMonth})
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-[#102647]/50 border border-white/[0.08] overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#071426] text-slate-400 border-b border-white/10">
                  <th className="py-3 px-4 text-left font-bold">EMP ID / NAME</th>
                  <th className="py-3 px-4 text-left font-bold">DEPARTMENT</th>
                  <th className="py-3 px-4 text-right font-bold">BASIC</th>
                  <th className="py-3 px-4 text-right font-bold">ALLOWANCES</th>
                  <th className="py-3 px-4 text-right font-bold">OVERTIME / BONUS</th>
                  <th className="py-3 px-4 text-right font-bold">TAX / DED.</th>
                  <th className="py-3 px-4 text-right font-bold">NET PAYABLE</th>
                  <th className="py-3 px-4 text-center font-bold">STATUS</th>
                  <th className="py-3 px-4 text-right font-bold">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {monthPayrollRows.map((row) => (
                  <tr key={row.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-4">
                      <span className="font-mono text-[#12A9C9] font-bold block text-[11px]">{row.employeeId}</span>
                      <span className="text-white font-semibold">{row.employeeName}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-300">{row.department}</td>
                    <td className="py-3 px-4 text-right font-mono text-slate-200">{row.currency} {row.basicSalary.toLocaleString()}</td>
                    <td className="py-3 px-4 text-right font-mono text-slate-300">{row.allowances.toLocaleString()}</td>
                    <td className="py-3 px-4 text-right">
                      <input
                        type="number"
                        value={row.overtimeBonus}
                        onChange={(e) => updatePayrollAdjustment(row, 'overtimeBonus', Number(e.target.value) || 0)}
                        className="w-20 px-2 py-1 rounded bg-[#071426] border border-white/10 text-right font-mono text-emerald-300"
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <input
                        type="number"
                        value={row.deductions}
                        onChange={(e) => updatePayrollAdjustment(row, 'deductions', Number(e.target.value) || 0)}
                        className="w-20 px-2 py-1 rounded bg-[#071426] border border-white/10 text-right font-mono text-red-300"
                      />
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-white">
                      {row.currency} {row.netPayable.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => togglePayrollPaid(row)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                          row.paymentStatus === 'Paid'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-[#E99A26]/20 text-[#E99A26] border border-[#E99A26]/30'
                        }`}
                      >
                        {row.paymentStatus}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setActivePayslip(row)}
                        className="px-3 py-1.5 rounded-lg bg-[#071426] hover:bg-[#142A50] text-[#12A9C9] font-bold text-[11px] border border-white/10"
                      >
                        Payslip PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 3: ATTENDANCE & LEAVE */}
      {subTab === 'leave' && (
        <div className="space-y-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-[#102647]/60 border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-white text-sm">Leave & Duty Roster</h4>
              <p className="text-xs text-slate-400">Approve staff leave requests and manage department availability.</p>
            </div>
            <button
              onClick={() => {
                setLeaveForm(prev => ({ ...prev, employeeId: employees[0]?.employeeId || '' }));
                setShowLeaveForm(true);
              }}
              className="px-4 py-2 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] text-white text-xs font-bold uppercase"
            >
              + Log Leave Request
            </button>
          </div>

          {leaveRequests.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-[#102647]/30 border border-white/5 text-slate-400 text-xs">
              No pending or historical leave applications logged yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {leaveRequests.map(lv => (
                <div key={lv.id} className="p-5 rounded-2xl bg-[#102647]/60 border border-white/[0.08] space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[11px] font-mono text-[#12A9C9] font-bold">{lv.employeeId}</span>
                      <h5 className="text-base font-bold text-white">{lv.employeeName}</h5>
                      <p className="text-xs text-slate-400">{lv.leaveType} Leave · {lv.startDate} → {lv.endDate}</p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      lv.status === 'Approved' ? 'bg-emerald-500/20 text-emerald-300' :
                      lv.status === 'Rejected' ? 'bg-red-500/20 text-red-300' :
                      'bg-[#E99A26]/20 text-[#E99A26]'
                    }`}>
                      {lv.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 bg-[#071426]/70 p-3 rounded-lg border border-white/5">{lv.reason}</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleLeaveStatus(lv, 'Approved')}
                      className="flex-1 py-2 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 text-white text-xs font-bold"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleLeaveStatus(lv, 'Rejected')}
                      className="flex-1 py-2 rounded-lg bg-red-900/60 hover:bg-red-800 text-red-100 text-xs font-bold"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: CREATE / EDIT EMPLOYEE */}
      {showEmpForm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSaveEmployee} className="max-w-2xl w-full bg-[#102647] border border-[#C86D78]/40 rounded-3xl p-6 md:p-8 space-y-5 shadow-2xl my-8">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h4 className="text-lg font-bold text-white font-display">
                {editingEmpId ? `Edit Employee (${empForm.employeeId})` : 'Create Official Redbird Employee ID'}
              </h4>
              <button type="button" onClick={() => setShowEmpForm(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Employee ID</label>
                <input
                  required
                  type="text"
                  value={empForm.employeeId}
                  onChange={e => setEmpForm({ ...empForm, employeeId: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Full Name</label>
                <input
                  required
                  type="text"
                  value={empForm.fullName}
                  onChange={e => setEmpForm({ ...empForm, fullName: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Designation</label>
                <input
                  required
                  type="text"
                  value={empForm.designation}
                  onChange={e => setEmpForm({ ...empForm, designation: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Department</label>
                <select
                  value={empForm.department}
                  onChange={e => setEmpForm({ ...empForm, department: e.target.value as Department })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-white"
                >
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Email</label>
                <input
                  required
                  type="email"
                  value={empForm.email}
                  onChange={e => setEmpForm({ ...empForm, email: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Phone</label>
                <input
                  required
                  type="text"
                  value={empForm.phone}
                  onChange={e => setEmpForm({ ...empForm, phone: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">NID / Passport No.</label>
                <input
                  type="text"
                  value={empForm.nidOrPassport}
                  onChange={e => setEmpForm({ ...empForm, nidOrPassport: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Bank Account</label>
                <input
                  type="text"
                  value={empForm.bankAccount}
                  onChange={e => setEmpForm({ ...empForm, bankAccount: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Joining Date</label>
                <input
                  type="date"
                  value={empForm.joiningDate}
                  onChange={e => setEmpForm({ ...empForm, joiningDate: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Status</label>
                <select
                  value={empForm.status}
                  onChange={e => setEmpForm({ ...empForm, status: e.target.value as Employee['status'] })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-white"
                >
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#071426]/80 border border-white/10 space-y-3">
              <p className="text-xs font-bold uppercase text-[#12A9C9]">Salary Structure</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase mb-1">Currency</label>
                  <select
                    value={empForm.currency}
                    onChange={e => setEmpForm({ ...empForm, currency: e.target.value as 'USD' | 'BDT' })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#102647] border border-white/10 text-white"
                  >
                    <option value="USD">USD</option>
                    <option value="BDT">BDT</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase mb-1">Basic Salary</label>
                  <input
                    type="number"
                    value={empForm.basicSalary}
                    onChange={e => setEmpForm({ ...empForm, basicSalary: Number(e.target.value) || 0 })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#102647] border border-white/10 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase mb-1">House Rent</label>
                  <input
                    type="number"
                    value={empForm.houseRentAllowance}
                    onChange={e => setEmpForm({ ...empForm, houseRentAllowance: Number(e.target.value) || 0 })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#102647] border border-white/10 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase mb-1">Medical</label>
                  <input
                    type="number"
                    value={empForm.medicalAllowance}
                    onChange={e => setEmpForm({ ...empForm, medicalAllowance: Number(e.target.value) || 0 })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#102647] border border-white/10 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase mb-1">Conveyance</label>
                  <input
                    type="number"
                    value={empForm.conveyanceAllowance}
                    onChange={e => setEmpForm({ ...empForm, conveyanceAllowance: Number(e.target.value) || 0 })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#102647] border border-white/10 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 uppercase mb-1">Tax Deduction</label>
                  <input
                    type="number"
                    value={empForm.taxDeduction}
                    onChange={e => setEmpForm({ ...empForm, taxDeduction: Number(e.target.value) || 0 })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[#102647] border border-white/10 text-white font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowEmpForm(false)} className="px-4 py-2.5 rounded-xl border border-white/10 text-slate-300 text-xs font-bold">
                Cancel
              </button>
              <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] text-white text-xs font-bold uppercase tracking-wider shadow-lg">
                Save Employee Record
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: EMPLOYEE ID CARD WITH QR */}
      {idCardEmployee && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="max-w-lg w-full max-h-[92vh] overflow-y-auto bg-[#102647] border border-[#C86D78]/40 rounded-3xl p-4 sm:p-6 space-y-5 shadow-2xl">
            <div className="flex justify-between items-center">
              <h4 className="text-base font-bold text-white font-display">QR-Verified Corporate Employee ID Card</h4>
              <button onClick={() => setIdCardEmployee(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div
              ref={idCardRef}
              className="rounded-2xl overflow-hidden bg-gradient-to-br from-[#071426] via-[#102647] to-[#142A50] border border-[#C86D78]/50 p-6 relative shadow-xl"
            >
              <div className="absolute -right-10 -bottom-10 w-44 h-44 opacity-[0.06] pointer-events-none">
                <img src={LOGO_DARK_URL} alt="" className="w-full h-full object-contain" />
              </div>

              <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                <img src={LOGO_DARK_URL} alt="Redbird International" className="h-9 w-auto object-contain" />
                <span className="px-2.5 py-1 rounded bg-[#C86D78]/20 border border-[#C86D78]/40 text-[#E4A0A5] font-mono text-[10px] font-bold">
                  STAFF CREDENTIAL
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono text-[#12A9C9] uppercase tracking-wider">{idCardEmployee.employeeId}</p>
                  <h5 className="text-xl font-extrabold text-white font-display">{idCardEmployee.fullName}</h5>
                  <p className="text-xs font-semibold text-[#D98282]">{idCardEmployee.designation}</p>
                  <p className="text-[11px] text-slate-300">Dept: {idCardEmployee.department}</p>
                  <div className="pt-2 text-[10px] text-slate-400 font-mono space-y-0.5">
                    <p>NID/ID: {idCardEmployee.nidOrPassport || 'Verified'}</p>
                    <p>Emergency: {idCardEmployee.emergencyContact || COMPANY_PHONE}</p>
                  </div>
                </div>

                {idCardQrUrl && (
                  <div className="p-1.5 rounded-xl bg-white shrink-0 shadow-md">
                    <img src={idCardQrUrl} alt="Employee QR" className="w-24 h-24" />
                  </div>
                )}
              </div>

              <div className="mt-4 pt-2.5 border-t border-white/10 flex justify-between items-center text-[9px] text-slate-400 font-mono">
                <span>REDBIRD INTERNATIONAL · DHAKA, BANGLADESH</span>
                <span className="text-emerald-400 font-bold">AUTHORIZED PERSONNEL</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={downloadIdCardPDF} className="flex-1 py-2.5 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] text-white text-xs font-bold uppercase">
                Download ID Card PDF
              </button>
              <button onClick={() => setIdCardEmployee(null)} className="px-4 py-2.5 rounded-xl bg-[#071426] text-slate-300 text-xs font-bold border border-white/10">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: A4 PAYSLIP PREVIEW */}
      {activePayslip && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="max-w-2xl w-full bg-[#102647] border border-white/20 rounded-3xl p-6 space-y-4 shadow-2xl my-8">
            <div className="flex justify-between items-center">
              <h4 className="text-base font-bold text-white">Official Salary Payslip — {activePayslip.month}</h4>
              <button onClick={() => setActivePayslip(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div ref={payslipRef} className="bg-white text-slate-900 rounded-xl p-8 space-y-6">
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
                <div className="flex items-center gap-3">
                  <img src={LOGO_LIGHT_URL} alt="Redbird International" className="h-12 w-auto object-contain" />
                  <div>
                    <h2 className="font-extrabold text-lg text-slate-900 leading-none">{COMPANY_NAME.toUpperCase()}</h2>
                    <p className="text-[10px] text-[#C86D78] font-bold uppercase tracking-wider mt-1">PAYROLL & COMPENSATION STATEMENT</p>
                    <p className="text-[9px] text-slate-500 mt-0.5">{COMPANY_ADDRESS}</p>
                  </div>
                </div>
                <div className="text-right font-mono text-xs">
                  <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-bold text-[10px]">PAYSLIP</span>
                  <p className="font-bold mt-1">{activePayslip.month}</p>
                  <p className="text-[10px] text-slate-500">{activePayslip.employeeId}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-lg border border-slate-200">
                <div>
                  <p className="text-[10px] text-slate-500 uppercase font-bold">Employee</p>
                  <p className="font-bold text-slate-900 text-sm">{activePayslip.employeeName}</p>
                  <p className="text-slate-600">{activePayslip.department}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-500 uppercase font-bold">Disbursement Status</p>
                  <p className="font-bold text-emerald-700">{activePayslip.paymentStatus.toUpperCase()}</p>
                  {activePayslip.paidDate && <p className="text-slate-500 font-mono text-[10px]">Paid Date: {activePayslip.paidDate}</p>}
                </div>
              </div>

              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-700">
                    <th className="py-2 px-3 text-left">EARNINGS & DEDUCTIONS</th>
                    <th className="py-2 px-3 text-right">AMOUNT ({activePayslip.currency})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="py-2.5 px-3">Basic Monthly Salary</td>
                    <td className="py-2.5 px-3 text-right font-mono">{activePayslip.basicSalary.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3">Total Allowances (House Rent, Medical, Conveyance)</td>
                    <td className="py-2.5 px-3 text-right font-mono">{activePayslip.allowances.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3">Overtime / Performance Bonus</td>
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-700">+{activePayslip.overtimeBonus.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3">Tax & Statutory Deductions</td>
                    <td className="py-2.5 px-3 text-right font-mono text-red-600">-{activePayslip.deductions.toFixed(2)}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-900 bg-slate-50 font-bold text-sm">
                    <td className="py-3 px-3">NET PAYABLE SALARY</td>
                    <td className="py-3 px-3 text-right font-mono">{activePayslip.currency} {activePayslip.netPayable.toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>

              <div className="pt-6 border-t border-slate-200 flex justify-between text-[10px] text-slate-500">
                <span>Generated electronically by Redbird International HR & Finance Directorate</span>
                <span>Authorized Signatory</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={exportPayslipPDF} className="flex-1 py-2.5 rounded-xl bg-[#C86D78] hover:bg-[#d97c88] text-white text-xs font-bold uppercase">
                Download A4 Payslip PDF
              </button>
              <button onClick={() => setActivePayslip(null)} className="px-4 py-2.5 rounded-xl bg-[#071426] text-slate-300 text-xs font-bold border border-white/10">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: LOG LEAVE */}
      {showLeaveForm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateLeave} className="max-w-md w-full bg-[#102647] border border-[#C86D78]/40 rounded-3xl p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h4 className="text-base font-bold text-white">Log Staff Leave Application</h4>
              <button type="button" onClick={() => setShowLeaveForm(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1 uppercase">Employee</label>
              <select
                value={leaveForm.employeeId}
                onChange={e => setLeaveForm({ ...leaveForm, employeeId: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-white"
              >
                {employees.map(em => (
                  <option key={em.employeeId} value={em.employeeId}>{em.employeeId} — {em.fullName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1 uppercase">Leave Type</label>
              <select
                value={leaveForm.leaveType}
                onChange={e => setLeaveForm({ ...leaveForm, leaveType: e.target.value as LeaveRequest['leaveType'] })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#071426] border border-white/10 text-white"
              >
                <option value="Annual">Annual</option>
                <option value="Sick">Sick</option>
                <option value="Casual">Casual</option>
                <option value="Emergency">Emergency</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">Start Date</label>
                <input
                  type="date"
                  value={leaveForm.startDate}
                  onChange={e => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/10 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-bold mb-1 uppercase">End Date</label>
                <input
                  type="date"
                  value={leaveForm.endDate}
                  onChange={e => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/10 text-white font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-slate-300 font-bold mb-1 uppercase">Reason</label>
              <textarea
                rows={3}
                required
                value={leaveForm.reason}
                onChange={e => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#071426] border border-white/10 text-white"
                placeholder="Reason for leave..."
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowLeaveForm(false)} className="px-4 py-2 rounded-xl border border-white/10 text-slate-300 font-bold">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#C86D78] text-white font-bold uppercase">
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
};

export default HRManagement;
