/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  CalendarClock, Calendar, Clock, AlertTriangle, CheckCircle2, Plus,
  Search, FileText, Download, Trash2, Edit2, Info, Layers, Filter,
  ArrowRight, FileWarning, Building2, Users, Percent, ShieldAlert,
  Coins, Landmark, Printer, X, Eye, RefreshCw, FileCheck
} from 'lucide-react';
import { Project, SubContractor } from '../types';

interface PaymentOfWagesAuditViewProps {
  projects: Project[];
  contractors: SubContractor[];
  userRole: string;
}

// 1. Data Interfaces
export interface WagePaymentRecord {
  id: string;
  projectCode: string;
  projectName: string;
  contractorCode: string;
  contractorName: string;
  month: string; // "YYYY-MM"
  workersCount: number; // Determiner for due date: <1000 => 7th, >=1000 => 10th
  totalWageBill: number; // in INR
  actualDisbursementDate: string; // "YYYY-MM-DD"
  dueDate: string; // "YYYY-MM-DD" (auto-computed based on month & workersCount)
  status: 'Compliant' | 'Late' | 'Unpaid'; // auto-computed
  delayDays: number; // auto-computed
  interestAmount: number; // auto-computed (e.g., 12% p.a. on delay)
  penaltyAmount: number; // auto-computed (e.g., standard ₹5,000 statutory late penalty)
  remarks?: string;
}

export default function PaymentOfWagesAuditView({
  projects,
  contractors,
  userRole
}: PaymentOfWagesAuditViewProps) {
  // --- STATE 1: Wage Payment Records Database ---
  const [paymentRecords, setPaymentRecords] = useState<WagePaymentRecord[]>([]);

  // Views & Tab States
  const [activeTab, setActiveTab] = useState<'resolver' | 'ledger' | 'notices'>('resolver');

  // Filter States
  const [filterProject, setFilterProject] = useState('All');
  const [filterContractor, setFilterContractor] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Interactive Resolver States (Module 5 Calculator)
  const [calcProjectCode, setCalcProjectCode] = useState(projects[0]?.projectCode || '');
  const [calcContractorCode, setCalcContractorCode] = useState(contractors[0]?.code || '');
  const [calcMonth, setCalcMonth] = useState('2026-06');
  const [calcWorkers, setCalcWorkers] = useState(350);
  const [calcWageBill, setCalcWageBill] = useState(1500000);
  const [calcPaymentDate, setCalcPaymentDate] = useState('2026-07-05');

  // Log Payment Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showNoticeModal, setShowNoticeModal] = useState<WagePaymentRecord | null>(null);

  // New Audit Record Form Inputs
  const [newRecord, setNewRecord] = useState({
    projectCode: projects[0]?.projectCode || '',
    contractorCode: contractors[0]?.code || '',
    month: '2026-06',
    workersCount: 250,
    totalWageBill: 1200000,
    actualDisbursementDate: '',
    remarks: ''
  });

  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const triggerToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Helper: Calculate Due Date, Status, Penalty, and Interest
  const computePaymentMetrics = (
    month: string, // "YYYY-MM"
    workersCount: number,
    actualDisbursementDate: string, // "YYYY-MM-DD" or empty
    totalWageBill: number
  ) => {
    if (!month) return { dueDate: '', status: 'Compliant' as const, delayDays: 0, interest: 0, penalty: 0 };

    // Get the year and month of the salary period
    const [yearStr, monthStr] = month.split('-');
    const year = parseInt(yearStr);
    const monthIndex = parseInt(monthStr); // 1-indexed month (1 to 12)

    // Calculate next month
    let nextMonth = monthIndex + 1;
    let nextYear = year;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }

    // Determine due day: < 1000 workers => 7th, >= 1000 workers => 10th
    const dueDay = workersCount < 1000 ? 7 : 10;
    const dueMonthStr = nextMonth.toString().padStart(2, '0');
    const dueDayStr = dueDay.toString().padStart(2, '0');
    const dueDate = `${nextYear}-${dueMonthStr}-${dueDayStr}`;

    // Compute status and delay based on current date (assume today is 2026-07-06 as per system time)
    const todayStr = '2026-07-06';
    const dueTime = new Date(dueDate).getTime();
    
    let status: 'Compliant' | 'Late' | 'Unpaid' = 'Compliant';
    let delayDays = 0;
    let interest = 0;
    let penalty = 0;

    if (actualDisbursementDate) {
      const actualTime = new Date(actualDisbursementDate).getTime();
      if (actualTime > dueTime) {
        status = 'Late';
        const diffTime = Math.abs(actualTime - dueTime);
        delayDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      }
    } else {
      // If unpaid, check if past due date relative to "today"
      const todayTime = new Date(todayStr).getTime();
      if (todayTime > dueTime) {
        status = 'Unpaid';
        const diffTime = Math.abs(todayTime - dueTime);
        delayDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      }
    }

    if (delayDays > 0) {
      // 12% Per Annum statutory late wage payment interest
      interest = Math.round(totalWageBill * 0.12 * (delayDays / 365));
      // Flat Indian Rupee statutory late penalty
      penalty = status === 'Unpaid' ? 10000 : 5000;
    }

    return {
      dueDate,
      status,
      delayDays,
      interest,
      penalty
    };
  };

  // Memoized lists of matching contractors and projects for filters/modals
  const activeProjectsMap = useMemo(() => {
    const map: Record<string, string> = {};
    projects.forEach(p => {
      map[p.projectCode] = p.projectName;
    });
    return map;
  }, [projects]);

  const activeContractorsMap = useMemo(() => {
    const map: Record<string, string> = {};
    contractors.forEach(c => {
      map[c.code] = c.name;
    });
    return map;
  }, [contractors]);

  // Handle Log new record submission
  const handleAddRecord = (e: React.FormEvent) => {
    e.preventDefault();

    if (!newRecord.projectCode || !newRecord.contractorCode || !newRecord.month) {
      triggerToast('error', 'Please fill in Project, Subcontractor, and Payroll Month.');
      return;
    }

    const { dueDate, status, delayDays, interest, penalty } = computePaymentMetrics(
      newRecord.month,
      newRecord.workersCount,
      newRecord.actualDisbursementDate,
      newRecord.totalWageBill
    );

    const record: WagePaymentRecord = {
      id: `WPR-0${paymentRecords.length + 101}`,
      projectCode: newRecord.projectCode,
      projectName: activeProjectsMap[newRecord.projectCode] || 'Unknown Project',
      contractorCode: newRecord.contractorCode,
      contractorName: activeContractorsMap[newRecord.contractorCode] || 'Unknown Contractor',
      month: newRecord.month,
      workersCount: Number(newRecord.workersCount) || 0,
      totalWageBill: Number(newRecord.totalWageBill) || 0,
      actualDisbursementDate: newRecord.actualDisbursementDate,
      dueDate,
      status,
      delayDays,
      interestAmount: interest,
      penaltyAmount: penalty,
      remarks: newRecord.remarks || 'No remarks provided.'
    };

    setPaymentRecords(prev => [record, ...prev]);
    setShowAddModal(false);

    if (status === 'Late' || status === 'Unpaid') {
      triggerToast('error', `Logged payment record has been flagged! Delay of ${delayDays} days detected.`);
    } else {
      triggerToast('success', 'Wage Payment audit record successfully logged & verified.');
    }
  };

  const handleDeleteRecord = (id: string, contractorName: string) => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Permission Denied: Read Only user cannot delete logs.');
      return;
    }
    if (window.confirm(`Are you sure you want to delete the wage payment audit log for ${contractorName}?`)) {
      setPaymentRecords(prev => prev.filter(r => r.id !== id));
      triggerToast('success', 'Wage payment record deleted.');
    }
  };

  // Interactive Wage Payment Compliance Calculator Resolver Live Calculation
  const liveCalcMetrics = useMemo(() => {
    return computePaymentMetrics(
      calcMonth,
      calcWorkers,
      calcPaymentDate,
      calcWageBill
    );
  }, [calcMonth, calcWorkers, calcPaymentDate, calcWageBill]);

  // Filtered payment records for the audit ledger tab
  const filteredRecords = useMemo(() => {
    return paymentRecords.filter(r => {
      const matchProject = filterProject === 'All' || r.projectCode === filterProject;
      const matchContractor = filterContractor === 'All' || r.contractorCode === filterContractor;
      const matchStatus = filterStatus === 'All' || r.status === filterStatus;
      
      const matchSearch = searchQuery.trim() === '' ||
        r.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.contractorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.id.toLowerCase().includes(searchQuery.toLowerCase());

      return matchProject && matchContractor && matchStatus && matchSearch;
    });
  }, [paymentRecords, filterProject, filterContractor, filterStatus, searchQuery]);

  // Compliance Statistics
  const complianceStats = useMemo(() => {
    const total = paymentRecords.length;
    const compliant = paymentRecords.filter(r => r.status === 'Compliant').length;
    const late = paymentRecords.filter(r => r.status === 'Late').length;
    const unpaid = paymentRecords.filter(r => r.status === 'Unpaid').length;
    
    const rate = total > 0 ? Math.round((compliant / total) * 100) : 100;
    
    let totalInterest = 0;
    let totalPenalty = 0;

    paymentRecords.forEach(r => {
      totalInterest += r.interestAmount;
      totalPenalty += r.penaltyAmount;
    });

    return {
      total,
      compliant,
      late,
      unpaid,
      rate,
      totalInterest,
      totalPenalty,
      totalFine: totalInterest + totalPenalty
    };
  }, [paymentRecords]);

  // Download CSV Template
  const handleDownloadTemplate = () => {
    const headers = [
      'Month', 'Project Code', 'Contractor Code', 'Workers Count', 'Total Wage Bill', 'Actual Disbursement Date', 'Remarks'
    ];
    const mockRow = [
      '2026-06',
      projects[0]?.projectCode || 'PRJ-2026-001',
      contractors[0]?.code || 'CON-001',
      '250',
      '1500000',
      '2026-07-06',
      'On-time wage payment via NEFT'
    ];

    const formatCell = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const formattedHeaders = headers.map(formatCell).join(',');
    const formattedRow = mockRow.map(formatCell).join(',');
    const csvContent = "\uFEFF" + [formattedHeaders, formattedRow].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "Payment_of_Wages_Audit_Template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerToast('success', 'Payment of Wages Audit CSV template downloaded.');
  };

  // Export report as CSV
  const handleExportCSV = () => {
    const headers = [
      'Record ID', 'Project Name', 'Contractor Name', 'Payroll Month', 'Workers Count',
      'Due Date Limit', 'Wage Bill (₹)', 'Disbursement Date', 'Days Delayed', 'Penalty (₹)', 'Interest (₹)', 'Compliance Status'
    ];

    const rows = filteredRecords.map(r => [
      r.id,
      r.projectName,
      r.contractorName,
      r.month,
      r.workersCount,
      r.dueDate,
      r.totalWageBill,
      r.actualDisbursementDate || 'Pending/Unpaid',
      r.delayDays,
      r.penaltyAmount,
      r.interestAmount,
      r.status
    ]);

    const csvContent = "data:text/csv;charset=utf-8,"
      + [headers.join(','), ...rows.map(row => row.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Payment_of_Wages_Audit_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast('success', 'Wage compliance audit ledger exported to CSV successfully.');
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-950 text-slate-100 font-sans space-y-6">
      
      {/* Dynamic Toast Messages */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 p-4 rounded-xl border shadow-2xl animate-bounce-slow ${
          toast.type === 'success'
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
            : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
        }`}>
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span className="text-xs font-semibold">{toast.message}</span>
        </div>
      )}

      {/* Main Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
              Module 5
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-100">
              Payment of Wages Audit
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Statutory timelines audit engine validating wage disbursements based on payroll strength limits (7th vs 10th due dates) with integrated interest and penalty calculators.
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex gap-2">
          {activeTab === 'ledger' && (
            <>
              <button
                onClick={handleDownloadTemplate}
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-amber-400 font-bold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer"
              >
                <Download size={14} /> Template CSV
              </button>
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer"
              >
                <Download size={14} /> Export CSV
              </button>
              <button
                onClick={() => {
                  if (userRole === 'Read Only User') {
                    triggerToast('error', 'Read Only users cannot log audits.');
                    return;
                  }
                  setShowAddModal(true);
                }}
                className="flex items-center gap-1.5 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-lg cursor-pointer"
              >
                <Plus size={14} /> Log Wage Disbursement
              </button>
            </>
          )}
        </div>
      </div>

      {/* Statistics Block */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono text-slate-400">Compliance Rate</span>
            <div className={`text-xl font-extrabold font-mono ${
              complianceStats.rate >= 90 ? 'text-emerald-400' : complianceStats.rate >= 70 ? 'text-amber-400' : 'text-rose-400'
            }`}>
              {complianceStats.rate}%
            </div>
            <p className="text-[10px] text-slate-500">On-time payments</p>
          </div>
          <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl text-emerald-400">
            <Percent size={18} />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono text-slate-400">Unpaid / Breach Cases</span>
            <div className={`text-xl font-extrabold font-mono ${complianceStats.unpaid > 0 ? 'text-rose-400' : 'text-slate-300'}`}>
              {complianceStats.unpaid}
            </div>
            <p className="text-[10px] text-slate-500">Immediate notice action required</p>
          </div>
          <div className="bg-rose-500/10 border border-rose-500/20 p-2.5 rounded-xl text-rose-400 animate-pulse">
            <ShieldAlert size={18} />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono text-slate-400">Statutory Penalties</span>
            <div className="text-xl font-extrabold text-amber-500 font-mono">₹{complianceStats.totalPenalty.toLocaleString()}</div>
            <p className="text-[10px] text-slate-500">Under section 20 of Act</p>
          </div>
          <div className="bg-amber-500/10 border border-amber-500/20 p-2.5 rounded-xl text-amber-400">
            <Coins size={18} />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono text-slate-400">Delay Interest (12% p.a.)</span>
            <div className="text-xl font-extrabold text-amber-400 font-mono">₹{complianceStats.totalInterest.toLocaleString()}</div>
            <p className="text-[10px] text-slate-500">Accrued daily delay cost</p>
          </div>
          <div className="bg-indigo-500/10 border border-indigo-500/20 p-2.5 rounded-xl text-indigo-400">
            <Landmark size={18} />
          </div>
        </div>

      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-800 gap-2 pb-3 pt-1">
        <button
          onClick={() => setActiveTab('resolver')}
          className={`px-4 py-2.5 font-sans font-bold text-xs rounded-xl transition-all cursor-pointer shrink-0 tab-3d ${
            activeTab === 'resolver'
              ? 'tab-3d-active'
              : 'tab-3d-inactive'
          }`}
        >
          Interactive Compliance Resolver
        </button>
        <button
          onClick={() => setActiveTab('ledger')}
          className={`px-4 py-2.5 font-sans font-bold text-xs rounded-xl transition-all cursor-pointer shrink-0 tab-3d relative ${
            activeTab === 'ledger'
              ? 'tab-3d-active'
              : 'tab-3d-inactive'
          }`}
        >
          Audit Ledger ({filteredRecords.length})
          {(complianceStats.late > 0 || complianceStats.unpaid > 0) && (
            <span className="absolute -top-1.5 -right-1 z-10 bg-rose-500 text-white font-mono font-bold text-[9px] h-4 min-w-4 flex items-center justify-center rounded-full px-1 animate-bounce shadow-md">
              {complianceStats.late + complianceStats.unpaid}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('notices')}
          className={`px-4 py-2.5 font-sans font-bold text-xs rounded-xl transition-all cursor-pointer shrink-0 tab-3d ${
            activeTab === 'notices'
              ? 'tab-3d-active'
              : 'tab-3d-inactive'
          }`}
        >
          Late Payment Warnings & Notices
        </button>
      </div>

      {/* TAB CONTENT */}

      {/* TAB 1: Interactive Resolver & Calculator */}
      {activeTab === 'resolver' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Calculator Controls */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4 shadow-xl">
            <div className="flex items-center gap-2 text-amber-400 border-b border-slate-800 pb-3">
              <RefreshCw size={16} />
              <h3 className="font-bold text-xs uppercase font-mono tracking-wider">Disbursement Date Auditor</h3>
            </div>

            <p className="text-xs text-slate-400">
              Simulate or verify a wage disbursement payment. Under the Payment of Wages guidelines, the workforce headcount automatically dictates your statutory due date thresholds.
            </p>

            <div className="space-y-3 pt-2">
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Select Project context</label>
                <select
                  value={calcProjectCode}
                  onChange={(e) => setCalcProjectCode(e.target.value)}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 text-slate-200 focus:outline-none focus:border-amber-500"
                >
                  {projects.map((p, idx) => (
                    <option key={`pow-c-p-${p.projectCode}-${idx}`} value={p.projectCode}>
                      {p.projectName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Select Subcontractor</label>
                <select
                  value={calcContractorCode}
                  onChange={(e) => setCalcContractorCode(e.target.value)}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 text-slate-200 focus:outline-none focus:border-amber-500"
                >
                  {contractors.map((c, idx) => (
                    <option key={`pow-c-c-${c.code}-${idx}`} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Payroll Month</label>
                  <input
                    type="month"
                    value={calcMonth}
                    onChange={(e) => setCalcMonth(e.target.value)}
                    className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 text-slate-200 focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Workers Count</label>
                  <input
                    type="number"
                    min="1"
                    value={calcWorkers}
                    onChange={(e) => setCalcWorkers(Math.max(1, Number(e.target.value) || 0))}
                    className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 text-slate-200 focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Total Wage Bill (₹)</label>
                  <input
                    type="number"
                    min="1"
                    value={calcWageBill}
                    onChange={(e) => setCalcWageBill(Math.max(1, Number(e.target.value) || 0))}
                    className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 text-slate-200 focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Disbursement Date</label>
                  <input
                    type="date"
                    value={calcPaymentDate}
                    onChange={(e) => setCalcPaymentDate(e.target.value)}
                    className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 text-slate-200 focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono">
                <span>Current Reference Clock:</span>
                <span className="text-slate-300 font-bold">2026-07-06</span>
              </div>
              <button
                onClick={() => {
                  if (userRole === 'Read Only User') {
                    triggerToast('error', 'Read Only users cannot perform action mutations.');
                    return;
                  }
                  // Quick add calculated state to ledger
                  const { dueDate, status, delayDays, interest, penalty } = computePaymentMetrics(
                    calcMonth,
                    calcWorkers,
                    calcPaymentDate,
                    calcWageBill
                  );
                  const record: WagePaymentRecord = {
                    id: `WPR-0${paymentRecords.length + 101}`,
                    projectCode: calcProjectCode,
                    projectName: activeProjectsMap[calcProjectCode] || 'Simulated Project',
                    contractorCode: calcContractorCode,
                    contractorName: activeContractorsMap[calcContractorCode] || 'Simulated Contractor',
                    month: calcMonth,
                    workersCount: calcWorkers,
                    totalWageBill: calcWageBill,
                    actualDisbursementDate: calcPaymentDate,
                    dueDate,
                    status,
                    delayDays,
                    interestAmount: interest,
                    penaltyAmount: penalty,
                    remarks: `Manually added via the compliance resolver panel.`
                  };
                  setPaymentRecords(prev => [record, ...prev]);
                  triggerToast('success', 'Simulation record successfully saved to compliance ledger.');
                }}
                className="bg-amber-600 hover:bg-amber-500 text-slate-950 text-[11px] font-bold py-1.5 px-3 rounded-lg transition-all cursor-pointer"
              >
                Save Simulation Record
              </button>
            </div>
          </div>

          {/* Calculator Output Verdict */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-mono text-slate-400">Audit Status Verdict</span>
                <div className="flex items-center gap-2">
                  <span className={`h-3.5 w-3.5 rounded-full animate-ping ${
                    liveCalcMetrics.status === 'Compliant' ? 'bg-emerald-500' : 'bg-rose-500'
                  }`} />
                  <h4 className={`text-lg font-bold tracking-tight ${
                    liveCalcMetrics.status === 'Compliant' ? 'text-emerald-400' : 'text-rose-500'
                  }`}>
                    {liveCalcMetrics.status === 'Compliant' ? 'COMPLIANT & TIMELY' : 'NON-COMPLIANT (LATE PAYMENT)'}
                  </h4>
                </div>
              </div>

              <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-850 font-mono text-center shrink-0">
                <span className="block text-[9px] text-slate-500 uppercase">Headcount Bracket</span>
                <span className="text-xs font-extrabold text-slate-300">
                  {calcWorkers < 1000 ? 'Under 1000 workers' : '1000 or more workers'}
                </span>
              </div>
            </div>

            {/* Threshold Rules explanation banner */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-1">
                <div className="flex items-center gap-1 text-slate-400">
                  <Users size={14} className="text-indigo-400" />
                  <span className="text-[10px] font-mono uppercase tracking-wider font-bold">Workforce Headcount Threshold</span>
                </div>
                <div className="text-sm font-semibold text-slate-200 mt-1">
                  {calcWorkers} Workers
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
                  {calcWorkers < 1000 
                    ? 'Because total workers are less than 1,000, statutory due date is set strictly on or before 7th of the following month.'
                    : 'Because total workers are 1,000 or more, statutory due date is extended to the 10th of the following month.'
                  }
                </p>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-1">
                <div className="flex items-center gap-1 text-slate-400">
                  <CalendarClock size={14} className="text-amber-400" />
                  <span className="text-[10px] font-mono uppercase tracking-wider font-bold">Determined Due Date</span>
                </div>
                <div className="text-sm font-semibold text-amber-400 mt-1 font-mono">
                  {new Date(liveCalcMetrics.dueDate).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed font-sans">
                  For payroll period <strong className="text-slate-300 font-mono">{calcMonth}</strong>, salaries must be fully disbursed and cleared on or before <strong className="text-amber-500 font-mono">{liveCalcMetrics.dueDate}</strong>.
                </p>
              </div>
            </div>

            {/* Financial Penalty Audit */}
            <div className="bg-slate-950/40 p-5 border border-slate-800/80 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800/50 pb-2.5 text-slate-300">
                <Building2 size={15} />
                <h5 className="text-xs font-bold font-mono uppercase">Statutory Late Penalties & Interest Deficit</h5>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-slate-500 block uppercase">Delay Count</span>
                  <div className={`text-2xl font-black font-mono ${liveCalcMetrics.delayDays > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                    {liveCalcMetrics.delayDays} <span className="text-xs font-sans">Days</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-slate-500 block uppercase">Statutory Penalty</span>
                  <div className={`text-2xl font-black font-mono ${liveCalcMetrics.delayDays > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                    ₹{liveCalcMetrics.penalty.toLocaleString()}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-slate-500 block uppercase">Interest Rate (12%)</span>
                  <div className={`text-2xl font-black font-mono ${liveCalcMetrics.delayDays > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                    ₹{liveCalcMetrics.interest.toLocaleString()}
                  </div>
                </div>
              </div>

              {liveCalcMetrics.delayDays > 0 ? (
                <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3.5 flex items-start gap-2.5">
                  <FileWarning size={16} className="text-rose-400 shrink-0 mt-0.5" />
                  <div className="text-[11px] text-rose-300 font-sans leading-relaxed">
                    <strong>Late Payment Violation Flagged:</strong> Under section 15 & 20 of the Payment of Wages Act, late disbursement triggers a mandatory flat statutory fine of <strong>₹{liveCalcMetrics.penalty.toLocaleString()}</strong> plus interest accrued daily at <strong>12% per annum</strong> amounting to <strong>₹{liveCalcMetrics.interest.toLocaleString()}</strong>.
                  </div>
                </div>
              ) : (
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3.5 flex items-start gap-2.5">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-[11px] text-emerald-300 font-sans leading-relaxed">
                    <strong>Payment is fully compliant:</strong> No delay detected relative to the statutory due date. Perfect compliance scorecard. No late penalty or interest deficit accrued.
                  </div>
                </div>
              )}
            </div>

          </div>

        </div>
      )}

      {/* TAB 2: Audit Ledger */}
      {activeTab === 'ledger' && (
        <div className="space-y-4">
          
          {/* Filters Bar */}
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            
            <div className="flex flex-wrap items-center gap-2">
              <div>
                <select
                  value={filterProject}
                  onChange={(e) => setFilterProject(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg text-[11px] py-1.5 px-3 text-slate-300 focus:outline-none"
                >
                  <option value="All">All Projects</option>
                  {projects.map((p, idx) => (
                    <option key={`pow-f-p-${p.projectCode}-${idx}`} value={p.projectCode}>{p.projectName}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={filterContractor}
                  onChange={(e) => setFilterContractor(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg text-[11px] py-1.5 px-3 text-slate-300 focus:outline-none"
                >
                  <option value="All">All Subcontractors</option>
                  {contractors.map((c, idx) => (
                    <option key={`pow-f-c-${c.code}-${idx}`} value={c.code}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg text-[11px] py-1.5 px-3 text-slate-300 focus:outline-none"
                >
                  <option value="All">All Statuses</option>
                  <option value="Compliant">Compliant</option>
                  <option value="Late">Late Payment</option>
                  <option value="Unpaid">Unpaid</option>
                </select>
              </div>
            </div>

            {/* Text Search */}
            <div className="relative w-full md:w-64">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                <Search size={14} />
              </span>
              <input
                type="text"
                placeholder="Search audit trail..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl text-xs py-1.5 pl-9 pr-4 text-slate-300 focus:outline-none focus:border-amber-500 placeholder-slate-500"
              />
            </div>

          </div>

          {/* Ledger Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/50 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-4 font-bold">Record / Period</th>
                    <th className="py-3.5 px-4 font-bold">Contractor & Project</th>
                    <th className="py-3.5 px-4 font-bold text-center">Workforce Count</th>
                    <th className="py-3.5 px-4 font-bold">Statutory Due Date</th>
                    <th className="py-3.5 px-4 font-bold">Actual Payment Date</th>
                    <th className="py-3.5 px-4 font-bold text-right">Wage Bill</th>
                    <th className="py-3.5 px-4 font-bold text-center">Status / Fine</th>
                    <th className="py-3.5 px-4 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/65 text-xs">
                  {filteredRecords.length > 0 ? (
                    filteredRecords.map((r, idx) => (
                      <tr key={`pow-rec-${r.id}-${idx}`} className="hover:bg-slate-850/40 transition-all">
                        {/* ID / Month */}
                        <td className="py-3.5 px-4 font-mono space-y-0.5">
                          <span className="text-slate-500 text-[10px] block">{r.id}</span>
                          <span className="text-slate-200 font-bold">{r.month}</span>
                        </td>

                        {/* Contractor / Project */}
                        <td className="py-3.5 px-4 space-y-0.5">
                          <div className="font-semibold text-slate-200 truncate max-w-[210px]">{r.contractorName}</div>
                          <div className="text-[11px] text-slate-400 truncate max-w-[210px]">{r.projectName}</div>
                        </td>

                        {/* Workforce Count */}
                        <td className="py-3.5 px-4 text-center font-mono">
                          <span className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${
                            r.workersCount >= 1000 ? 'bg-indigo-500/10 text-indigo-400' : 'bg-slate-800 text-slate-300'
                          }`}>
                            {r.workersCount.toLocaleString()}
                          </span>
                        </td>

                        {/* Due Date */}
                        <td className="py-3.5 px-4 font-mono text-amber-500 font-semibold">
                          {r.dueDate}
                        </td>

                        {/* Actual Disbursement */}
                        <td className="py-3.5 px-4 font-mono">
                          {r.actualDisbursementDate ? (
                            <span className="text-slate-300">{r.actualDisbursementDate}</span>
                          ) : (
                            <span className="text-rose-400 font-bold italic animate-pulse">PENDING / UNPAID</span>
                          )}
                        </td>

                        {/* Total Wage Bill */}
                        <td className="py-3.5 px-4 font-mono text-right font-bold text-slate-200">
                          ₹{r.totalWageBill.toLocaleString()}
                        </td>

                        {/* Compliance Status & Fines */}
                        <td className="py-3.5 px-4 text-center space-y-1">
                          <div className="flex justify-center">
                            <span className={`flex items-center gap-1 text-[10px] font-mono uppercase font-black px-2 py-0.5 rounded-full ${
                              r.status === 'Compliant'
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : r.status === 'Late'
                                ? 'bg-amber-500/10 text-amber-400'
                                : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                            }`}>
                              {r.status === 'Compliant' && <CheckCircle2 size={10} />}
                              {r.status === 'Late' && <Clock size={10} />}
                              {r.status === 'Unpaid' && <AlertTriangle size={10} />}
                              {r.status}
                            </span>
                          </div>

                          {(r.penaltyAmount > 0 || r.interestAmount > 0) && (
                            <div className="text-[10px] font-mono text-amber-400 font-extrabold block">
                              Fine: ₹{(r.penaltyAmount + r.interestAmount).toLocaleString()}
                            </div>
                          )}
                        </td>

                        {/* Action buttons */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setShowNoticeModal(r)}
                              title="Print Notice of Violation"
                              className="p-1 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-amber-400 hover:border-amber-500 transition-all cursor-pointer"
                            >
                              <Printer size={13} />
                            </button>
                            <button
                              onClick={() => {
                                triggerToast('success', `Simulating compliance report delivery for audit record ID ${r.id}.`);
                              }}
                              title="Audit File Details"
                              className="p-1 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-indigo-400 hover:border-indigo-500 transition-all cursor-pointer"
                            >
                              <Eye size={13} />
                            </button>
                            <button
                              onClick={() => handleDeleteRecord(r.id, r.contractorName)}
                              title="Delete Record"
                              className="p-1 rounded bg-slate-950 border border-slate-800 text-slate-500 hover:text-rose-500 hover:border-rose-500/40 transition-all cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        No wage disbursement records matched the applied audit filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TAB 3: Late Notices & Warnings */}
      {activeTab === 'notices' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 text-rose-400 border-b border-slate-800 pb-3">
              <FileWarning size={16} />
              <h3 className="font-bold text-xs uppercase font-mono tracking-wider">Statutory Recovery & Late Payment Notices</h3>
            </div>
            <p className="text-xs text-slate-400">
              The Payment of Wages Act empowers the Corporate Principal Employer to withhold clearance certifications or issue direct recovery mandates when subcontractors delay payroll. Click a warning below to preview and dispatch formal statutory notice bills.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {paymentRecords.filter(r => r.status === 'Late' || r.status === 'Unpaid').map((r, idx) => (
              <div key={`pow-warn-${r.id}-${idx}`} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 hover:border-amber-500/40 transition-all">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-rose-400 font-bold block uppercase">
                      {r.status === 'Unpaid' ? '⚠️ Severe Statutory Breach Notice' : '⚠️ Late Payment Notice'}
                    </span>
                    <h4 className="text-sm font-bold text-slate-200">{r.contractorName}</h4>
                    <p className="text-xs text-slate-400 font-mono">{r.projectName}</p>
                  </div>

                  <span className="text-xs font-mono font-black text-amber-400 bg-amber-400/10 px-2 py-1 rounded">
                    Fines: ₹{(r.penaltyAmount + r.interestAmount).toLocaleString()}
                  </span>
                </div>

                <div className="bg-slate-950 p-3 rounded-lg border border-slate-850/60 font-mono text-xs space-y-1.5 text-slate-400">
                  <div className="flex justify-between">
                    <span>Payroll Month:</span>
                    <span className="text-slate-200">{r.month}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Statutory Due Date:</span>
                    <span className="text-amber-500 font-bold">{r.dueDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Disbursement Logged:</span>
                    <span className="text-slate-200">{r.actualDisbursementDate || 'Unpaid (Pending)'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Delayed Duration:</span>
                    <span className="text-rose-400 font-bold">{r.delayDays} Days</span>
                  </div>
                </div>

                <div className="flex justify-between gap-2 items-center">
                  <span className="text-[10px] text-slate-500 font-mono">
                    Notification ID: REF/2026/LPM-{r.id.split('-')[1] || '01'}
                  </span>
                  <button
                    onClick={() => setShowNoticeModal(r)}
                    className="flex items-center gap-1 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold py-1.5 px-3.5 rounded-lg cursor-pointer transition-all"
                  >
                    <Printer size={12} /> Issue Notice Bill
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL 1: Log Wage Disbursement Audit Record */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center bg-slate-900 border-b border-slate-800 p-4">
              <div className="flex items-center gap-2">
                <CalendarClock className="text-amber-400 h-5 w-5" />
                <h3 className="font-bold text-sm tracking-tight">Log Subcontractor Wage Disbursement</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddRecord} className="p-5 space-y-4 text-xs font-sans">
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Registry</label>
                  <select
                    value={newRecord.projectCode}
                    onChange={(e) => setNewRecord({ ...newRecord, projectCode: e.target.value })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 text-slate-200 focus:outline-none focus:border-amber-500"
                  >
                    {projects.map((p, idx) => (
                      <option key={`pow-m-p-${p.projectCode}-${idx}`} value={p.projectCode}>{p.projectName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Subcontractor Registry</label>
                  <select
                    value={newRecord.contractorCode}
                    onChange={(e) => setNewRecord({ ...newRecord, contractorCode: e.target.value })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 text-slate-200 focus:outline-none focus:border-amber-500"
                  >
                    {contractors.map((c, idx) => (
                      <option key={`pow-m-c-${c.code}-${idx}`} value={c.code}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Payroll Period Month</label>
                  <input
                    type="month"
                    value={newRecord.month}
                    onChange={(e) => setNewRecord({ ...newRecord, month: e.target.value })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 text-slate-200 focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Workforce Count</label>
                  <input
                    type="number"
                    min="1"
                    value={newRecord.workersCount}
                    onChange={(e) => setNewRecord({ ...newRecord, workersCount: Math.max(1, Number(e.target.value) || 0) })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 text-slate-200 focus:outline-none focus:border-amber-500 font-mono"
                  />
                  <span className="text-[10px] text-slate-500 block mt-1 font-sans">
                    * Determines statutory due limit: &lt;1000 workers is 7th, &gt;=1000 is 10th.
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Total Net Wage Bill (₹)</label>
                  <input
                    type="number"
                    min="1"
                    value={newRecord.totalWageBill}
                    onChange={(e) => setNewRecord({ ...newRecord, totalWageBill: Math.max(1, Number(e.target.value) || 0) })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 text-slate-200 focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Actual Disbursement Date</label>
                  <input
                    type="date"
                    value={newRecord.actualDisbursementDate}
                    onChange={(e) => setNewRecord({ ...newRecord, actualDisbursementDate: e.target.value })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 text-slate-200 focus:outline-none focus:border-amber-500 font-mono"
                  />
                  <span className="text-[10px] text-slate-500 block mt-1 font-sans">
                    * Leave empty if unpaid or completely pending.
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Audit verification remarks</label>
                <textarea
                  rows={2}
                  value={newRecord.remarks}
                  onChange={(e) => setNewRecord({ ...newRecord, remarks: e.target.value })}
                  placeholder="E.g. Verified transaction ref, bank receipt clearance delay details..."
                  className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 text-slate-200 focus:outline-none focus:border-amber-500 placeholder-slate-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-400 text-xs font-bold py-2 px-4 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-bold py-2 px-4 rounded-xl shadow-lg cursor-pointer"
                >
                  Save and Validate Audit
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Printable Statutory Notice View */}
      {showNoticeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
            <div className="flex justify-between items-center bg-slate-900 border-b border-slate-800 p-4">
              <div className="flex items-center gap-2 text-rose-400">
                <FileCheck className="h-5 w-5" />
                <h3 className="font-bold text-sm tracking-tight font-sans">Statutory Enforcement Warning Notice</h3>
              </div>
              <button
                onClick={() => setShowNoticeModal(null)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200"
              >
                <X size={16} />
              </button>
            </div>

            {/* Printable Notice Paper Body */}
            <div className="p-8 bg-slate-100 text-slate-950 font-sans leading-relaxed text-xs space-y-6 max-h-[75vh] overflow-y-auto shadow-inner">
              
              {/* Letterhead */}
              <div className="text-center border-b-2 border-double border-slate-950 pb-4 space-y-1">
                <h1 className="text-sm font-black uppercase tracking-wider text-slate-900">STATUTORY LABOR COMPLIANCE ENFORCEMENT COMMISSION</h1>
                <p className="text-[10px] text-slate-600 uppercase font-mono font-semibold">PRINCIPAL EMPLOYER REVENUE COMPLIANCE BRANCH</p>
                <p className="text-[9px] text-slate-500">Compliance360 Legal Registry Office • Reference: COMP360/PWM/2026</p>
              </div>

              {/* Reference Metadata */}
              <div className="flex justify-between font-mono text-[10px] text-slate-700">
                <div>
                  <p><strong>FORMAL NOTICE NO:</strong> F.N./PWM-2026/0{showNoticeModal.id.split('-')[1] || '88'}</p>
                  <p><strong>ACCUSED PARTY:</strong> {showNoticeModal.contractorName}</p>
                  <p><strong>REVENUE SEGMENT:</strong> Payment of Wages Act, 1936</p>
                </div>
                <div className="text-right">
                  <p><strong>DATE ISSUED:</strong> July 6, 2026</p>
                  <p><strong>COMPLIANCE WINDOW:</strong> 48 HOURS</p>
                  <p><strong>STATUS:</strong> DEFAULT SUMMONS</p>
                </div>
              </div>

              {/* Salutation & Body */}
              <div className="space-y-3">
                <p><strong>TO THE BOARD OF DIRECTORS / MANAGERS OF,</strong></p>
                <p className="text-justify font-sans">
                  This formal enforcement notice is served to alert your management that a comprehensive, automated statutory compliance audit has flagged your firm in <strong>DEFAULT</strong> of the <strong>Payment of Wages Act, 1936</strong> and relevant regional Contract Labour Rules.
                </p>
                <p className="text-justify">
                  According to statutory registers, your company was engaged as a licensed subcontractor at the construction site of the principal project: <strong>{showNoticeModal.projectName}</strong> during the payroll period of <strong>{showNoticeModal.month}</strong>.
                </p>
                <p className="text-justify font-semibold">
                  The statutory workforce headcount on site was audited at {showNoticeModal.workersCount} active workers. Therefore:
                </p>
                
                {/* Legal Criteria Explanation */}
                <ul className="list-disc list-inside bg-slate-200/60 p-3 rounded border border-slate-300 font-mono text-[10px] text-slate-800 space-y-1.5">
                  <li>
                    The statutory due date limit is set strictly on the <strong>{showNoticeModal.workersCount < 1000 ? '7th day' : '10th day'}</strong> of the following month (<strong>{showNoticeModal.dueDate}</strong>).
                  </li>
                  <li>
                    Your actual disbursement clearance was recorded on: <strong>{showNoticeModal.actualDisbursementDate || 'COMPLETELY PENDING/UNPAID'}</strong>.
                  </li>
                  <li>
                    This constitutes a total delayed duration breach of: <strong>{showNoticeModal.delayDays} Days</strong>.
                  </li>
                </ul>
              </div>

              {/* Penalty Computations */}
              <div className="space-y-2">
                <h4 className="font-bold border-b border-slate-300 text-slate-900 pb-1">COMPUTATION OF DEFICIT PENALTY & ACCRUED INTEREST:</h4>
                <table className="w-full text-left font-mono text-[10px]">
                  <thead>
                    <tr className="bg-slate-200 text-slate-800 border-b border-slate-400">
                      <th className="py-1 px-2">Charge Class</th>
                      <th className="py-1 px-2">Statutory Calculation Basis</th>
                      <th className="py-1 px-2 text-right">Accrued Fine (INR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-300">
                      <td className="py-1.5 px-2"><strong>Late Payment Flat Fine</strong></td>
                      <td className="py-1.5 px-2">Section 20 statutory late penalty surcharge limit</td>
                      <td className="py-1.5 px-2 text-right font-bold text-slate-900">₹{showNoticeModal.penaltyAmount.toLocaleString()}</td>
                    </tr>
                    <tr className="border-b border-slate-300">
                      <td className="py-1.5 px-2"><strong>Accrued Delay Interest</strong></td>
                      <td className="py-1.5 px-2">12.0% Per Annum statutory rate for {showNoticeModal.delayDays} days of delay</td>
                      <td className="py-1.5 px-2 text-right font-bold text-slate-900">₹{showNoticeModal.interestAmount.toLocaleString()}</td>
                    </tr>
                    <tr className="bg-slate-200 text-slate-900 font-bold border-t-2 border-slate-950">
                      <td className="py-2 px-2" colSpan={2}>TOTAL OUTSTANDING STATUTORY DEFICIT</td>
                      <td className="py-2 px-2 text-right text-sm">₹{(showNoticeModal.penaltyAmount + showNoticeModal.interestAmount).toLocaleString()}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Warning Verdict */}
              <div className="bg-yellow-50 border-l-4 border-amber-600 p-3.5 space-y-1 text-slate-800">
                <p className="font-bold">MANDATORY RECTIFICATION ADVISORY:</p>
                <p className="text-[10px] text-justify leading-relaxed">
                  Failure to pay outstanding payroll and deposit the computed statutory interest deficit of <strong>₹{(showNoticeModal.penaltyAmount + showNoticeModal.interestAmount).toLocaleString()}</strong> within 48 hours will trigger immediate escalation. Escalation includes the immediate suspension of monthly contractor bills, reporting to the regional Provident Fund Commissioner, and possible cancellation of your Contract Labour License.
                </p>
              </div>

              {/* Signatures */}
              <div className="flex justify-between pt-6 border-t border-slate-300 font-serif text-[10px] text-slate-600">
                <div className="text-center">
                  <div className="h-10"></div>
                  <p className="font-sans font-bold text-slate-800">Compliance360 Automated Auditor</p>
                  <p>Certified Electronic Ledger Record</p>
                </div>
                <div className="text-center">
                  <div className="h-10"></div>
                  <p className="font-sans font-bold text-slate-800">Labor Relations Commissioner</p>
                  <p>Appointing Revenue Officer</p>
                </div>
              </div>

            </div>

            {/* Footer actions */}
            <div className="flex justify-between p-4 bg-slate-900 border-t border-slate-800">
              <button
                onClick={() => triggerToast('success', `Static notice letter sent to regional commissioner and subcontractor registry email: '${showNoticeModal.contractorName.toLowerCase().split(' ').join('')}@compliance-warn.gov.in'`)}
                className="flex items-center gap-1 bg-slate-950 hover:bg-slate-850 border border-slate-800 text-indigo-400 font-mono text-[11px] py-1.5 px-3.5 rounded-xl cursor-pointer"
              >
                Send Electronic Summons
              </button>

              <div className="flex gap-2">
                <button
                  onClick={() => setShowNoticeModal(null)}
                  className="bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-400 text-xs font-bold py-2 px-4 rounded-xl cursor-pointer font-sans"
                >
                  Close Preview
                </button>
                <button
                  onClick={() => {
                    window.print();
                  }}
                  className="bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-bold py-2 px-4 rounded-xl font-sans cursor-pointer flex items-center gap-1.5 shadow-lg"
                >
                  <Printer size={14} /> Print Warning Circular
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
