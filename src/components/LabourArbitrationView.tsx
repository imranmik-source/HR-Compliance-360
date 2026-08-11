/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  Gavel, Plus, Search, Filter, Calendar, FileText, Coins, Scale,
  User, CheckCircle2, AlertTriangle, Clock, ArrowRight, Trash, Edit2,
  FolderOpen, ShieldAlert, Sparkles, Printer, FileSpreadsheet, Download,
  Check, X, FileClock, Paperclip, CheckSquare, RefreshCw, Landmark, HelpCircle,
  TrendingUp, Activity
} from 'lucide-react';
import { Project, SubContractor, ArbitrationCase, CompanyProfile } from '../types';

interface LabourArbitrationViewProps {
  projects: Project[];
  contractors: SubContractor[];
  arbitrationCases: ArbitrationCase[];
  setArbitrationCases: React.Dispatch<React.SetStateAction<ArbitrationCase[]>>;
  userRole: string;
  companyProfile?: CompanyProfile;
}

export default function LabourArbitrationView({
  projects,
  contractors,
  arbitrationCases,
  setArbitrationCases,
  userRole,
  companyProfile
}: LabourArbitrationViewProps) {

  // Selected view modes and active state
  const [activeTab, setActiveTab] = useState<'all' | 'Pending' | 'In Progress' | 'Settled' | 'Dismissed'>('all');
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(arbitrationCases[0]?.id || null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Search and filter parameters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterProject, setFilterProject] = useState('All');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterAuthority, setFilterAuthority] = useState('All');

  // Dynamic notification toast
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const triggerToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  // Helper arrays for filters
  const uniqueCategories = useMemo(() => {
    const categories = new Set<string>([
      'Payment of Wages Deficit Dispute',
      'Minimum Wage Deficit Dispute',
      'EPF Realisation Shortfall',
      'ESIC Social Security Retrenchment'
    ]);
    arbitrationCases.forEach(c => {
      if (c.subject) categories.add(c.subject);
    });
    return Array.from(categories);
  }, [arbitrationCases]);

  const uniqueAuthorities = useMemo(() => {
    const authorities = new Set<string>([
      'Regional Labour Commissioner',
      'Regional Labour Commissioner (Central / State)',
      'Assistant Labour Commissioner (ALC)',
      'Central Government Industrial Tribunal (CGIT)'
    ]);
    arbitrationCases.forEach(c => {
      if (c.authority) authorities.add(c.authority);
    });
    return Array.from(authorities);
  }, [arbitrationCases]);

  // Fallbacks for missing fields in the mock data
  const enrichCase = (c: ArbitrationCase): Required<ArbitrationCase> => {
    return {
      id: c.id,
      caseNumber: c.caseNumber || `LC/REG/2026/${c.id}`,
      projectName: c.projectName,
      contractorName: c.contractorName || contractors.find(con => con.projectName === c.projectName)?.name || 'Apex Labour Solutions',
      claimant: c.claimant || 'Industrial Union Representative',
      respondent: c.respondent || 'Principal Employer & Partner Co.',
      authority: c.authority || 'State Labour Commissioner Court',
      subject: c.subject || 'Standard Wage Arbitrage',
      claimAmount: c.claimAmount || 250000,
      registrationDate: c.registrationDate || '2026-02-14',
      hearingDate: c.hearingDate || '2026-08-10',
      facts: c.facts || 'The claimant alleges systematic underpayment of statutory daily allowances, non-disbursal of travel allowances for night shift rosters, and delayed contributions to the national retirement fund. Principal employer and sub-contractor are both requested to produce muster verification ledgers and wage sheets.',
      documents: c.documents || ['Statutory_Notice_ALC.pdf', 'Muster_Roll_Verification.pdf', 'ECR_Payment_Receipts.pdf'],
      status: c.status || 'In Progress',
      closedDate: c.closedDate || '',
      settlementAmount: c.settlementAmount || 0,
      paidBy: c.paidBy || 'Contractor'
    };
  };

  const enrichedCases = useMemo(() => {
    return arbitrationCases.map(enrichCase);
  }, [arbitrationCases, contractors]);

  // Filtered cases list based on search, tabs, and selects
  const filteredCases = useMemo(() => {
    return enrichedCases.filter(c => {
      const matchSearch =
        c.caseNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.claimant.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.respondent.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.authority.toLowerCase().includes(searchQuery.toLowerCase());

      const matchTab = activeTab === 'all' || c.status === activeTab;
      const matchProject = filterProject === 'All' || c.projectName === filterProject;
      const matchCategory = filterCategory === 'All' || c.subject === filterCategory;
      const matchAuthority = filterAuthority === 'All' || c.authority === filterAuthority;

      return matchSearch && matchTab && matchProject && matchCategory && matchAuthority;
    });
  }, [enrichedCases, searchQuery, activeTab, filterProject, filterCategory, filterAuthority]);

  // Active case for detail view
  const activeCase = useMemo(() => {
    const found = enrichedCases.find(c => c.id === selectedCaseId);
    return found || enrichedCases[0] || null;
  }, [enrichedCases, selectedCaseId]);

  // Form states for ADD NEW
  const [newCaseData, setNewCaseData] = useState({
    caseNumber: '',
    projectName: projects[0]?.projectName || '',
    contractorName: contractors[0]?.name || '',
    claimant: '',
    respondent: '',
    authority: '',
    subject: 'Minimum Wage Deficit Dispute',
    claimAmount: '',
    registrationDate: new Date().toISOString().split('T')[0],
    hearingDate: '',
    facts: '',
    status: 'Pending' as 'Pending' | 'In Progress' | 'Settled' | 'Dismissed',
    closedDate: '',
    settlementAmount: '',
    paidBy: 'Contractor' as 'Contractor' | 'Principal Employer' | 'Sub Contractor'
  });

  // Handle adding a case
  const handleCreateCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCaseData.caseNumber || !newCaseData.claimant || !newCaseData.authority) {
      triggerToast('error', 'Please fill out all mandatory fields.');
      return;
    }

    const newCase: ArbitrationCase = {
      id: `ARB-0${arbitrationCases.length + 1}`,
      caseNumber: newCaseData.caseNumber,
      projectName: newCaseData.projectName,
      contractorName: newCaseData.contractorName,
      claimant: newCaseData.claimant,
      respondent: newCaseData.respondent || 'Principal Employer & Partner Co.',
      authority: newCaseData.authority,
      subject: newCaseData.subject,
      claimAmount: parseFloat(newCaseData.claimAmount) || 0,
      registrationDate: newCaseData.registrationDate,
      hearingDate: newCaseData.hearingDate || new Date().toISOString().split('T')[0],
      facts: newCaseData.facts || 'No fact brief registered yet.',
      documents: ['Arbitration_Filing_Brief.pdf'],
      status: newCaseData.status,
      closedDate: newCaseData.closedDate,
      settlementAmount: parseFloat(newCaseData.settlementAmount) || 0,
      paidBy: newCaseData.paidBy
    };

    setArbitrationCases(prev => [newCase, ...prev]);
    setSelectedCaseId(newCase.id);
    setIsAddingNew(false);
    triggerToast('success', `Labour Arbitration Case ${newCase.caseNumber} registered successfully.`);
  };

  // Form states for EDIT / FINANCIAL CLOSURE
  const [editCaseData, setEditCaseData] = useState<any>(null);

  const startEdit = () => {
    if (!activeCase) return;
    setEditCaseData({ ...activeCase });
    setIsEditing(true);
  };

  const handleUpdateCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCaseData) return;

    setArbitrationCases(prev => {
      return prev.map(c => {
        if (c.id === editCaseData.id) {
          return {
            ...c,
            projectName: editCaseData.projectName,
            contractorName: editCaseData.contractorName,
            claimant: editCaseData.claimant,
            respondent: editCaseData.respondent,
            authority: editCaseData.authority,
            subject: editCaseData.subject,
            claimAmount: parseFloat(editCaseData.claimAmount) || 0,
            registrationDate: editCaseData.registrationDate,
            hearingDate: editCaseData.hearingDate,
            facts: editCaseData.facts,
            status: editCaseData.status,
            closedDate: editCaseData.closedDate,
            settlementAmount: parseFloat(editCaseData.settlementAmount) || 0,
            paidBy: editCaseData.paidBy
          };
        }
        return c;
      });
    });

    setIsEditing(false);
    setEditCaseData(null);
    triggerToast('success', 'Arbitration ledger and financial closure updated.');
  };

  const handleDownloadCase = (c: ArbitrationCase) => {
    const brandName = companyProfile?.name || 'COMPLIANCE360 DISPUTE REGISTRY';
    const content = `============================================================
           ${brandName.toUpperCase()}
           STATUTORY LABOUR ARBITRATION CASE REPORT
============================================================
Case ID:          ${c.id}
Case Code:        ${c.caseNumber || 'LC/REG/2026/' + c.id}
Project Context:  ${c.projectName}
Contractor:       ${c.contractorName || 'Apex Labour Solutions'}
------------------------------------------------------------
Parties Involved:
  - Claimant:     ${c.claimant || 'Union Representative'}
  - Respondent:   ${c.respondent || 'Principal Employer & Partner'}
Adjudicating Authority: ${c.authority || 'Labour Tribunal Office'}
Subject/Dispute:  ${c.subject || 'Wage Discrepancy Dispute'}
------------------------------------------------------------
Financials:
  - Claimed Dispute Amount: ₹${(c.claimAmount || 0).toLocaleString()}
  - Case Status:  ${c.status || 'Pending'}
  - Settlement Amount: ₹${(c.settlementAmount || 0).toLocaleString()}
  - Settlement Paid By: ${c.paidBy || 'N/A'}
  - Officially Closed Date: ${c.closedDate || 'N/A'}
------------------------------------------------------------
Dispute Facts & pleadings:
${c.facts || 'No detailed brief available.'}
------------------------------------------------------------
Attached Legal Exhibits:
${(c.documents || []).map((doc, idx) => `  ${idx + 1}. ${doc}`).join('\n') || '  No exhibits attached.'}
============================================================`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Arbitration_Brief_${c.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast('success', `Case brief downloaded for ${c.id}`);
  };

  const handlePrintCase = (c: ArbitrationCase) => {
    const printWindow = window.open('', '_blank');
    const brandName = companyProfile?.name || 'COMPLIANCE360 INFRASTRUCTURES & CONSTRUCTIONS';
    const brandCin = companyProfile?.cin ? `CIN: ${companyProfile.cin}` : '';
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Print Arbitration Case ${c.id}</title>
            <style>
              body { font-family: 'Courier New', Courier, monospace; padding: 40px; color: #111; line-height: 1.5; }
              .header { text-align: center; border-bottom: 2px dashed #333; padding-bottom: 20px; }
              .section { margin: 20px 0; border-bottom: 1px dashed #ccc; padding-bottom: 15px; }
              .row { display: flex; justify-content: space-between; margin: 8px 0; }
              .label { font-weight: bold; }
              .value { font-family: monospace; }
              .footer { text-align: center; font-size: 11px; color: #666; margin-top: 50px; }
            </style>
          </head>
          <body>
            <div class="header">
              <h2>${brandName.toUpperCase()}</h2>
              <h3>OFFICIAL LABOUR ARBITRATION BRIEF</h3>
              <p>${brandCin}</p>
              <p>Case Reference: ${c.caseNumber || 'LC/REG/2026/' + c.id}</p>
            </div>
            <div class="section">
              <div class="row"><span class="label">Case ID:</span><span class="value">${c.id}</span></div>
              <div class="row"><span class="label">Status:</span><span class="value" style="font-weight:bold;">${c.status || 'Pending'}</span></div>
              <div class="row"><span class="label">Project Context:</span><span class="value">${c.projectName}</span></div>
              <div class="row"><span class="label">Subcontractor:</span><span class="value">${c.contractorName || 'Apex Labour Solutions'}</span></div>
            </div>
            <div class="section">
              <h4>Litigating Parties</h4>
              <div class="row"><span class="label">Claimant (Union):</span><span class="value">${c.claimant || 'Union Rep'}</span></div>
              <div class="row"><span class="label">Respondent:</span><span class="value">${c.respondent || 'Principal Employer'}</span></div>
              <div class="row"><span class="label">Tribunal Authority:</span><span class="value">${c.authority}</span></div>
              <div class="row"><span class="label">Legal Subject:</span><span class="value">${c.subject}</span></div>
            </div>
            <div class="section">
              <h4>Pleadings & Facts Summary</h4>
              <p style="white-space: pre-wrap; background: #f9f9f9; padding: 10px; border: 1px solid #ddd; font-size: 12px;">${c.facts || 'No detailed facts recorded.'}</p>
            </div>
            <div class="section">
              <h4>Adjudication & Financials</h4>
              <div class="row"><span class="label">Disputed Claim Amount:</span><span class="value">₹${(c.claimAmount || 0).toLocaleString()}</span></div>
              <div class="row"><span class="label">Final Settlement:</span><span class="value">₹${(c.settlementAmount || 0).toLocaleString()}</span></div>
              <div class="row"><span class="label">Paid/Settled By:</span><span class="value">${c.paidBy || 'N/A'}</span></div>
              <div class="row"><span class="label">Officially Closed Date:</span><span class="value">${c.closedDate || 'N/A'}</span></div>
            </div>
            <div class="footer">
              <p>${brandName} Legal Registry. Certified Copy.</p>
            </div>
            <script>
              window.onload = function() { window.print(); }
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    } else {
      triggerToast('error', 'Popup blocked! Please allow popups to print.');
    }
  };

  const handleDeleteCase = (caseId: string) => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Read Only users cannot delete case files.');
      return;
    }
    if (confirm(`Are you sure you want to permanently delete arbitration case file ${caseId}?`)) {
      setArbitrationCases(prev => {
        const updated = prev.filter(c => c.id !== caseId);
        // Change selection if active was deleted
        if (selectedCaseId === caseId) {
          setSelectedCaseId(updated[0]?.id || null);
        }
        return updated;
      });
      triggerToast('success', `Case ${caseId} deleted successfully.`);
    }
  };

  // Simulate file upload
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [newDocName, setNewDocName] = useState('');

  const handleAddDocument = () => {
    if (!newDocName.trim() || !activeCase) return;
    setUploadingDoc(true);

    setTimeout(() => {
      setArbitrationCases(prev => {
        return prev.map(c => {
          if (c.id === activeCase.id) {
            const currentDocs = c.documents || ['Statutory_Notice_ALC.pdf', 'Muster_Roll_Verification.pdf'];
            return {
              ...c,
              documents: [...currentDocs, newDocName.trim()]
            };
          }
          return c;
        });
      });
      setNewDocName('');
      setUploadingDoc(false);
      triggerToast('success', 'Document attached to legal archive.');
    }, 600);
  };

  // Simulated reports
  const handleExportExcel = () => {
    triggerToast('success', 'Excel Arbitration Master exported.');
  };

  const handleExportPDF = () => {
    triggerToast('success', 'Arbitration Court Brief PDF generated.');
  };

  // Statistics calculation
  const stats = useMemo(() => {
    let pending = 0;
    let activeDisputed = 0;
    let totalSettled = 0;
    let countSettled = 0;
    let paidByPE = 0;
    let paidByContractor = 0;
    let paidBySub = 0;

    enrichedCases.forEach(c => {
      if (c.status === 'Pending' || c.status === 'In Progress') {
        pending++;
        activeDisputed += c.claimAmount;
      } else if (c.status === 'Settled') {
        countSettled++;
        totalSettled += c.settlementAmount;
        if (c.paidBy === 'Principal Employer') paidByPE += c.settlementAmount;
        else if (c.paidBy === 'Contractor') paidByContractor += c.settlementAmount;
        else paidBySub += c.settlementAmount;
      }
    });

    return { pending, activeDisputed, totalSettled, countSettled, paidByPE, paidByContractor, paidBySub };
  }, [enrichedCases]);

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-950 text-slate-100 font-sans space-y-6">
      
      {/* Toast Alert */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 p-4 rounded-xl border shadow-2xl animate-bounce-slow ${
          toast.type === 'success'
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
            : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
        }`}>
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span className="text-xs font-bold">{toast.message}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
              Module 11
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-100 flex items-center gap-2">
              <Gavel className="text-emerald-400" size={20} /> Labour Disputes & Arbitration Registry
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Track statutory legal disputes, judicial tribunals, financial closures, settlements, and liability allocation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportExcel}
            className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <FileSpreadsheet size={13} className="text-emerald-400" /> Excel List
          </button>
          <button
            onClick={handleExportPDF}
            className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <FileText size={13} className="text-rose-400" /> Court Sheet
          </button>
          <button
            onClick={() => {
              setNewCaseData({
                caseNumber: `RLC/REG/2026/${Math.floor(100 + Math.random() * 900)}`,
                projectName: projects[0]?.projectName || '',
                contractorName: contractors[0]?.name || '',
                claimant: '',
                respondent: 'Principal Employer & Partner Co.',
                authority: 'Regional Labour Commissioner',
                subject: 'Payment of Wages Deficit Dispute',
                claimAmount: '',
                registrationDate: new Date().toISOString().split('T')[0],
                hearingDate: '',
                facts: '',
                status: 'Pending',
                closedDate: '',
                settlementAmount: '',
                paidBy: 'Contractor'
              });
              setIsAddingNew(true);
            }}
            className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus size={14} /> Register New Case
          </button>
        </div>
      </div>

      {/* Top statistics panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 flex items-center gap-4">
          <div className="bg-blue-500/10 p-3 rounded-xl border border-blue-500/20 text-blue-400">
            <Activity size={20} />
          </div>
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">Active Disputes</p>
            <p className="text-lg font-black text-slate-100">{stats.pending} Cases</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Currently under hearing</p>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 flex items-center gap-4">
          <div className="bg-rose-500/10 p-3 rounded-xl border border-rose-500/20 text-rose-400">
            <TrendingUp size={20} />
          </div>
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">Total Active Claim</p>
            <p className="text-lg font-black text-rose-400">₹{stats.activeDisputed.toLocaleString()}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Estimated statutory liability</p>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 flex items-center gap-4">
          <div className="bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20 text-emerald-400">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">Settled (Closure)</p>
            <p className="text-lg font-black text-emerald-400">₹{stats.totalSettled.toLocaleString()}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">{stats.countSettled} cases resolved</p>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 flex items-center gap-4">
          <div className="bg-amber-500/10 p-3 rounded-xl border border-amber-500/20 text-amber-400">
            <Scale size={20} />
          </div>
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">PE Liability Share</p>
            <p className="text-lg font-black text-amber-400">₹{stats.paidByPE.toLocaleString()}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Settlements paid by Principal Employer</p>
          </div>
        </div>

      </div>

      {/* Main Panel layout with Filters, list on the left, details/editor on the right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        
        {/* Left: Filter & List section (col-span-5) */}
        <div className="xl:col-span-5 space-y-4">
          
          {/* List Search and Filter bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-slate-500" size={14} />
              <input
                type="text"
                placeholder="Search by case code, claimant, project..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 pl-9 pr-4 text-xs text-slate-100 focus:outline-none focus:border-emerald-500/50"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">PROJECT</label>
                <select
                  value={filterProject}
                  onChange={(e) => setFilterProject(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg text-[11px] py-1.5 px-2 text-slate-300 focus:outline-none"
                >
                  <option value="All">All Projects</option>
                  {projects.map((p, idx) => (
                    <option key={`la-f-p-${p.projectCode}-${idx}`} value={p.projectName}>{p.projectName}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">DISPUTE CATEGORY</label>
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg text-[11px] py-1.5 px-2 text-slate-300 focus:outline-none"
                >
                  <option value="All">All Categories</option>
                  {uniqueCategories.map((cat, idx) => (
                    <option key={`la-cat-${cat}-${idx}`} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] text-slate-500 font-mono block mb-1">TRIBUNAL / AUTHORITY</label>
                <select
                  value={filterAuthority}
                  onChange={(e) => setFilterAuthority(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg text-[11px] py-1.5 px-2 text-slate-300 focus:outline-none"
                >
                  <option value="All">All Authorities</option>
                  {uniqueAuthorities.map((auth, idx) => (
                    <option key={`la-auth-${auth}-${idx}`} value={auth}>{auth}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Sub Tabs based on status */}
            <div className="flex gap-2 border-t border-slate-800 pt-3 pb-1 overflow-x-auto">
              {(['all', 'Pending', 'In Progress', 'Settled', 'Dismissed'] as const).map((tab, idx) => (
                <button
                  key={`la-tab-${tab}-${idx}`}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all shrink-0 tab-3d ${
                    activeTab === tab
                      ? 'tab-3d-active'
                      : 'tab-3d-inactive'
                  }`}
                >
                  {tab === 'all' ? 'All Cases' : tab}
                </button>
              ))}
            </div>

          </div>

          {/* Case Selection List */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-2 space-y-1 max-h-[500px] overflow-y-auto">
            {filteredCases.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                <FolderOpen className="mx-auto mb-2 opacity-40 text-slate-400" size={24} />
                No dispute records match the active filters.
              </div>
            ) : (
              filteredCases.map((c, idx) => {
                const isSelected = c.id === selectedCaseId;
                return (
                  <div
                    key={`la-case-${c.id}-${idx}`}
                    onClick={() => {
                      setSelectedCaseId(c.id);
                      setIsAddingNew(false);
                      setIsEditing(false);
                    }}
                    className={`p-3 rounded-xl text-left transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-slate-800/80 border-emerald-500/30 shadow-lg'
                        : 'bg-slate-950/40 border-slate-900 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-slate-300">
                        {c.caseNumber}
                      </span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                        c.status === 'Settled'
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : c.status === 'Pending'
                          ? 'bg-blue-500/10 text-blue-400'
                          : c.status === 'In Progress'
                          ? 'bg-amber-500/10 text-amber-400'
                          : 'bg-slate-500/10 text-slate-400'
                      }`}>
                        {c.status}
                      </span>
                    </div>

                    <p className="text-xs font-bold text-slate-100 mt-1 truncate">
                      {c.claimant}
                    </p>

                    <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                      vs {c.respondent}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2 border-t border-slate-800/50 pt-2 font-mono">
                      <span>{c.projectName.split(' ').slice(0,2).join(' ')}</span>
                      <span className="font-bold text-slate-300">₹{c.claimAmount.toLocaleString()}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

        </div>

        {/* Right: Selected Case Details / Edit Form / New Form (col-span-7) */}
        <div className="xl:col-span-7">
          
          {/* CASE FORM: REGISTER NEW DISPUTE */}
          {isAddingNew ? (
            <form onSubmit={handleCreateCase} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <Plus className="text-emerald-400" size={16} /> Register Statutory Labour Dispute Case
                </h3>
                <button
                  type="button"
                  onClick={() => setIsAddingNew(false)}
                  className="p-1 text-slate-400 hover:text-slate-100"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Case Code / Reference*</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. LC/REG/2026/410"
                    value={newCaseData.caseNumber}
                    onChange={(e) => setNewCaseData(prev => ({ ...prev, caseNumber: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Project Associated*</label>
                  <select
                    value={newCaseData.projectName}
                    onChange={(e) => {
                      const proj = e.target.value;
                      const matchedCon = contractors.find(con => con.projectName === proj)?.name || contractors[0]?.name || '';
                      setNewCaseData(prev => ({ ...prev, projectName: proj, contractorName: matchedCon }));
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  >
                    {projects.map((p, idx) => (
                      <option key={`la-m-p-${p.projectCode}-${idx}`} value={p.projectName}>{p.projectName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Contractor*</label>
                  <select
                    value={newCaseData.contractorName}
                    onChange={(e) => setNewCaseData(prev => ({ ...prev, contractorName: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  >
                    {contractors.map((c, idx) => (
                      <option key={`la-m-c-${c.code}-${idx}`} value={c.name}>{c.name} ({c.code})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Tribunal / Adjudicating Authority*</label>
                  <select
                    required
                    value={newCaseData.authority}
                    onChange={(e) => setNewCaseData(prev => ({ ...prev, authority: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="Regional Labour Commissioner">Regional Labour Commissioner</option>
                    <option value="Regional Labour Commissioner (Central / State)">Regional Labour Commissioner (Central / State)</option>
                    <option value="Assistant Labour Commissioner (ALC)">Assistant Labour Commissioner (ALC)</option>
                    <option value="Central Government Industrial Tribunal (CGIT)">Central Government Industrial Tribunal (CGIT)</option>
                    <option value="State Industrial Tribunal / Labour Court">State Industrial Tribunal / Labour Court</option>
                    <option value="Labour Commissioner Office">Labour Commissioner Office</option>
                    <option value="District Labour Conciliation Tribunal">District Labour Conciliation Tribunal</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Claimant (Union / Worker Group)*</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Shramik Union Group"
                    value={newCaseData.claimant}
                    onChange={(e) => setNewCaseData(prev => ({ ...prev, claimant: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Respondent*</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Contractor & Compliance360 Co."
                    value={newCaseData.respondent}
                    onChange={(e) => setNewCaseData(prev => ({ ...prev, respondent: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Dispute Category*</label>
                  <select
                    value={newCaseData.subject}
                    onChange={(e) => setNewCaseData(prev => ({ ...prev, subject: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="Payment of Wages Deficit Dispute">Payment of Wages Deficit Dispute</option>
                    <option value="Minimum Wage Deficit Dispute">Minimum Wage Deficit Dispute</option>
                    <option value="EPF Realisation Shortfall">EPF Realisation Shortfall</option>
                    <option value="ESIC Social Security Retrenchment">ESIC Social Security Retrenchment</option>
                    <option value="Wrongful Worker Layoff & Notice Compensation">Wrongful Worker Layoff & Notice Compensation</option>
                    <option value="Muster Sheet Roster Manipulation">Muster Sheet Roster Manipulation</option>
                    <option value="BOCW Safety Cess Default">BOCW Safety Cess Default</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Claimed Dispute Amount (INR)*</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 500000"
                    value={newCaseData.claimAmount}
                    onChange={(e) => setNewCaseData(prev => ({ ...prev, claimAmount: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Registration Date</label>
                  <input
                    type="date"
                    value={newCaseData.registrationDate}
                    onChange={(e) => setNewCaseData(prev => ({ ...prev, registrationDate: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Next Hearing Date</label>
                  <input
                    type="date"
                    value={newCaseData.hearingDate}
                    onChange={(e) => setNewCaseData(prev => ({ ...prev, hearingDate: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Detailed Dispute Facts & Pleadings Brief</label>
                <textarea
                  rows={3}
                  placeholder="Summarize key facts, worker muster counts, and specific regulatory chapters violated..."
                  value={newCaseData.facts}
                  onChange={(e) => setNewCaseData(prev => ({ ...prev, facts: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none font-sans"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddingNew(false)}
                  className="px-4 py-2 rounded-xl bg-slate-850 hover:bg-slate-800 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Submit Case
                </button>
              </div>
            </form>
          ) : isEditing && editCaseData ? (
            
            /* CASE FORM: EDIT & FINANCIAL CLOSURE SETTINGS */
            <form onSubmit={handleUpdateCase} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                  <Edit2 className="text-emerald-400" size={16} /> Edit Details & Financial Closure: {editCaseData.caseNumber}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="p-1 text-slate-400 hover:text-slate-100"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Dispute Status</label>
                  <select
                    value={editCaseData.status}
                    onChange={(e) => {
                      const newStat = e.target.value;
                      setEditCaseData(prev => ({
                        ...prev,
                        status: newStat,
                        closedDate: newStat === 'Settled' || newStat === 'Dismissed' ? new Date().toISOString().split('T')[0] : prev.closedDate
                      }));
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none font-bold text-emerald-400"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Settled">Settled (Financial Closure)</option>
                    <option value="Dismissed">Dismissed (No liability)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Dispute Category</label>
                  <select
                    value={editCaseData.subject}
                    onChange={(e) => setEditCaseData(prev => ({ ...prev, subject: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="Payment of Wages Deficit Dispute">Payment of Wages Deficit Dispute</option>
                    <option value="Minimum Wage Deficit Dispute">Minimum Wage Deficit Dispute</option>
                    <option value="EPF Realisation Shortfall">EPF Realisation Shortfall</option>
                    <option value="ESIC Social Security Retrenchment">ESIC Social Security Retrenchment</option>
                    <option value="Wrongful Worker Layoff & Notice Compensation">Wrongful Worker Layoff & Notice Compensation</option>
                    <option value="Muster Sheet Roster Manipulation">Muster Sheet Roster Manipulation</option>
                    <option value="BOCW Safety Cess Default">BOCW Safety Cess Default</option>
                    {editCaseData.subject && !['Payment of Wages Deficit Dispute', 'Minimum Wage Deficit Dispute', 'EPF Realisation Shortfall', 'ESIC Social Security Retrenchment', 'Wrongful Worker Layoff & Notice Compensation', 'Muster Sheet Roster Manipulation', 'BOCW Safety Cess Default'].includes(editCaseData.subject) && (
                      <option value={editCaseData.subject}>{editCaseData.subject}</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Tribunal / Court Authority</label>
                  <select
                    value={editCaseData.authority}
                    onChange={(e) => setEditCaseData(prev => ({ ...prev, authority: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="Regional Labour Commissioner">Regional Labour Commissioner</option>
                    <option value="Regional Labour Commissioner (Central / State)">Regional Labour Commissioner (Central / State)</option>
                    <option value="Assistant Labour Commissioner (ALC)">Assistant Labour Commissioner (ALC)</option>
                    <option value="Central Government Industrial Tribunal (CGIT)">Central Government Industrial Tribunal (CGIT)</option>
                    <option value="State Industrial Tribunal / Labour Court">State Industrial Tribunal / Labour Court</option>
                    <option value="Labour Commissioner Office">Labour Commissioner Office</option>
                    <option value="District Labour Conciliation Tribunal">District Labour Conciliation Tribunal</option>
                    {editCaseData.authority && !['Regional Labour Commissioner', 'Regional Labour Commissioner (Central / State)', 'Assistant Labour Commissioner (ALC)', 'Central Government Industrial Tribunal (CGIT)', 'State Industrial Tribunal / Labour Court', 'Labour Commissioner Office', 'District Labour Conciliation Tribunal'].includes(editCaseData.authority) && (
                      <option value={editCaseData.authority}>{editCaseData.authority}</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Next Scheduled Hearing</label>
                  <input
                    type="date"
                    value={editCaseData.hearingDate}
                    onChange={(e) => setEditCaseData(prev => ({ ...prev, hearingDate: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Disputed Claim Amount (INR)</label>
                  <input
                    type="number"
                    value={editCaseData.claimAmount}
                    onChange={(e) => setEditCaseData(prev => ({ ...prev, claimAmount: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Claimant</label>
                  <input
                    type="text"
                    value={editCaseData.claimant}
                    onChange={(e) => setEditCaseData(prev => ({ ...prev, claimant: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              {/* FINANCIAL CLOSURE PORTION (RENDER CONDITIONALLY) */}
              {(editCaseData.status === 'Settled' || editCaseData.status === 'Dismissed') && (
                <div className="bg-slate-950 p-4 rounded-2xl border border-emerald-500/10 space-y-3">
                  <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 uppercase font-mono">
                    <Coins size={13} /> Financial Closure Details
                  </p>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Closed Date</label>
                      <input
                        type="date"
                        value={editCaseData.closedDate}
                        onChange={(e) => setEditCaseData(prev => ({ ...prev, closedDate: e.target.value }))}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-2 text-xs text-slate-200 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Settlement Amount</label>
                      <input
                        type="number"
                        placeholder="INR"
                        value={editCaseData.settlementAmount}
                        onChange={(e) => setEditCaseData(prev => ({ ...prev, settlementAmount: e.target.value }))}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-2 text-xs text-slate-200 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Paid By</label>
                      <select
                        value={editCaseData.paidBy}
                        onChange={(e) => setEditCaseData(prev => ({ ...prev, paidBy: e.target.value as any }))}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-2 text-xs text-slate-200 focus:outline-none font-bold"
                      >
                        <option value="Contractor">Contractor</option>
                        <option value="Principal Employer">Principal Employer</option>
                        <option value="Sub Contractor">Sub Contractor</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Detailed Facts Brief</label>
                <textarea
                  rows={3}
                  value={editCaseData.facts}
                  onChange={(e) => setEditCaseData(prev => ({ ...prev, facts: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none font-sans"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-xl bg-slate-850 hover:bg-slate-800 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Save Modifications
                </button>
              </div>
            </form>
          ) : activeCase ? (
            
            /* CASE DETAILS PREVIEW PANELS */
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6">
              
              {/* Card Header */}
              <div className="flex items-start justify-between border-b border-slate-800 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 font-mono text-xs font-bold">{activeCase.caseNumber}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      activeCase.status === 'Settled'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : activeCase.status === 'Pending'
                        ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                        : activeCase.status === 'In Progress'
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        : 'bg-slate-500/10 text-slate-400 border border-slate-500/10'
                    }`}>
                      {activeCase.status}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-slate-100 tracking-tight leading-tight">
                    {activeCase.claimant}
                  </h3>
                  <p className="text-xs text-slate-400">
                    vs <span className="font-semibold text-slate-200">{activeCase.respondent}</span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={startEdit}
                    className="p-1.5 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-blue-400 hover:border-blue-500/40 transition-all cursor-pointer"
                    title="Edit Case & Financial Closure"
                  >
                    <Edit2 size={13} />
                  </button>
                  <button
                    onClick={() => handleDownloadCase(activeCase)}
                    className="p-1.5 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/40 transition-all cursor-pointer"
                    title="Download Legal Brief"
                  >
                    <Download size={13} />
                  </button>
                  <button
                    onClick={() => handlePrintCase(activeCase)}
                    className="p-1.5 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-amber-400 hover:border-amber-500/40 transition-all cursor-pointer"
                    title="Print Legal Brief"
                  >
                    <Printer size={13} />
                  </button>
                  <button
                    onClick={() => handleDeleteCase(activeCase.id)}
                    className="p-1.5 rounded bg-slate-950 border border-slate-800 text-slate-500 hover:text-rose-500 hover:border-rose-500/40 transition-all cursor-pointer"
                    title="Delete Case File"
                  >
                    <Trash size={13} />
                  </button>
                </div>
              </div>

              {/* Core Attributes Grid */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                
                <div className="bg-slate-950 p-3 rounded-2xl border border-slate-900 space-y-0.5">
                  <p className="text-[10px] font-mono text-slate-500 uppercase">Associated Project</p>
                  <p className="font-bold text-slate-200">{activeCase.projectName}</p>
                </div>

                <div className="bg-slate-950 p-3 rounded-2xl border border-slate-900 space-y-0.5">
                  <p className="text-[10px] font-mono text-slate-500 uppercase">Primary Contractor</p>
                  <p className="font-bold text-slate-200">{activeCase.contractorName}</p>
                </div>

                <div className="bg-slate-950 p-3 rounded-2xl border border-slate-900 space-y-0.5">
                  <p className="text-[10px] font-mono text-slate-500 uppercase">Tribunal / Authority</p>
                  <p className="font-bold text-slate-200">{activeCase.authority}</p>
                </div>

                <div className="bg-slate-950 p-3 rounded-2xl border border-slate-900 space-y-0.5">
                  <p className="text-[10px] font-mono text-slate-500 uppercase">Dispute Category</p>
                  <p className="font-bold text-slate-200">{activeCase.subject}</p>
                </div>

                <div className="bg-slate-950 p-3 rounded-2xl border border-slate-900 space-y-0.5">
                  <p className="text-[10px] font-mono text-slate-500 uppercase">Registration Date</p>
                  <p className="font-bold text-slate-200 font-mono">{activeCase.registrationDate || '2026-01-10'}</p>
                </div>

                <div className="bg-slate-950 p-3 rounded-2xl border border-slate-900 space-y-0.5">
                  <p className="text-[10px] font-mono text-slate-500 uppercase">Next Hearing Date</p>
                  <p className="font-bold text-emerald-400 font-mono">{activeCase.hearingDate}</p>
                </div>

              </div>

              {/* Facts description block */}
              <div className="space-y-1.5">
                <h4 className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                  Case Pleadings & Facts
                </h4>
                <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-900 text-xs text-slate-300 leading-relaxed font-sans whitespace-pre-wrap">
                  {activeCase.facts}
                </div>
              </div>

              {/* FINANCIAL CLOSURE PREVIEW */}
              <div className="border-t border-slate-800/80 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                    Financial Closure & Adjudication Summary
                  </h4>
                  {activeCase.status === 'Settled' && (
                    <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded uppercase">
                      Statutory Discharged
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  
                  <div className="bg-slate-950 p-3 rounded-2xl border border-slate-900 text-center">
                    <p className="text-[9px] font-mono text-slate-500 uppercase">Claim Amount</p>
                    <p className="text-xs font-black text-rose-400 mt-1">₹{activeCase.claimAmount.toLocaleString()}</p>
                  </div>

                  <div className="bg-slate-950 p-3 rounded-2xl border border-slate-900 text-center">
                    <p className="text-[9px] font-mono text-slate-500 uppercase">Case Status</p>
                    <p className="text-xs font-black text-slate-300 mt-1">{activeCase.status}</p>
                  </div>

                  <div className="bg-slate-950 p-3 rounded-2xl border border-slate-900 text-center">
                    <p className="text-[9px] font-mono text-slate-500 uppercase">Settlement Amount</p>
                    <p className="text-xs font-black text-emerald-400 mt-1">
                      {activeCase.status === 'Settled' ? `₹${activeCase.settlementAmount.toLocaleString()}` : '₹0 (Pending)'}
                    </p>
                  </div>

                  <div className="bg-slate-950 p-3 rounded-2xl border border-slate-900 text-center">
                    <p className="text-[9px] font-mono text-slate-500 uppercase">Settlement Paid By</p>
                    <p className="text-xs font-bold text-slate-300 mt-1">
                      {activeCase.status === 'Settled' ? activeCase.paidBy : 'N/A'}
                    </p>
                  </div>

                </div>

                {/* Closed Date Stamp */}
                {activeCase.status === 'Settled' && activeCase.closedDate && (
                  <p className="text-[10px] font-mono text-slate-400 text-right">
                    Case officially closed on: <span className="text-slate-200 font-bold">{activeCase.closedDate}</span>
                  </p>
                )}
              </div>

              {/* Documents attached */}
              <div className="border-t border-slate-800/80 pt-4 space-y-3">
                <h4 className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                  Statutory Exhibits & Documents Registry ({activeCase.documents?.length || 0})
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {activeCase.documents?.map((doc, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 bg-slate-950 border border-slate-900 hover:border-slate-850 rounded-xl transition-all"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <Paperclip size={13} className="text-emerald-400 shrink-0" />
                        <span className="text-[11px] text-slate-300 truncate">{doc}</span>
                      </div>
                      <button
                        onClick={() => {
                          setArbitrationCases(prev => {
                            return prev.map(c => {
                              if (c.id === activeCase.id) {
                                return {
                                  ...c,
                                  documents: (c.documents || []).filter(d => d !== doc)
                                };
                              }
                              return c;
                            });
                          });
                          triggerToast('success', 'Exhibit removed from the folder.');
                        }}
                        className="p-1 hover:bg-slate-900 text-slate-500 hover:text-rose-400 rounded-lg"
                        title="Remove Exhibit"
                      >
                        <Trash size={12} />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Attach new document simulator */}
                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="text"
                    placeholder="New Exhibit title (e.g. Counter_Affidavit.pdf)..."
                    value={newDocName}
                    onChange={(e) => setNewDocName(e.target.value)}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl py-1.5 px-3 text-xs text-slate-100 focus:outline-none"
                  />
                  <button
                    onClick={handleAddDocument}
                    disabled={uploadingDoc || !newDocName.trim()}
                    className="bg-slate-800 hover:bg-slate-750 text-slate-300 border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold transition-all disabled:opacity-40 cursor-pointer"
                  >
                    {uploadingDoc ? 'Attaching...' : 'Attach Document'}
                  </button>
                </div>
              </div>

            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center text-slate-500 space-y-2">
              <FolderOpen className="mx-auto text-slate-600 mb-2" size={32} />
              <p className="text-sm font-bold text-slate-300">No Active Case Selected</p>
              <p className="text-xs">Select any dispute case from the registry to manage its facts, exhibits, hearings, and financial closures.</p>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
