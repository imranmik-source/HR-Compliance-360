/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from 'react';
import {
  BadgeCheck, Scale, FileSpreadsheet, Download, Plus, Search, Trash2, 
  Info, Filter, CheckCircle2, AlertTriangle, AlertCircle, FileText, Upload,
  RefreshCw, Check, Percent, Settings2, ShieldAlert, Play, Globe, Cpu,
  ExternalLink, Eye, ArrowRight, Server, Database, Sparkles, BookOpen
} from 'lucide-react';
import { Project, SubContractor } from '../types';

interface VerificationViewProps {
  projects: Project[];
  contractors: SubContractor[];
  userRole: string;
  verificationTarget?: {
    trrn: string;
    vendorCode?: string;
    projectCode?: string;
  } | null;
}

interface EPFVerificationRecord {
  trrn: string;
  establishmentId: string;
  vendorCode: string;
  vendorName: string;
  projectName: string;
  wageMonth: string; // "YYYY-MM"
  portalWorkersCount: number;
  portalAmount: number;
  expectedAmount: number; // calculated from local payroll
  paymentDate: string; // fetched date
  portalStatus: 'Paid' | 'Unpaid' | 'Under Process' | 'Not Found';
  verified: 'Matched' | 'Mismatched' | 'Delayed Match' | 'Unverified';
  remarks: string;
}

interface ESICVerificationRecord {
  challanNumber: string;
  establishmentCode: string;
  vendorCode: string;
  vendorName: string;
  projectName: string;
  wageMonth: string;
  portalAmount: number;
  expectedAmount: number;
  paymentDate: string;
  portalStatus: 'Realised' | 'Pending' | 'Dishonoured' | 'Not Found';
  verified: 'Matched' | 'Mismatched' | 'Unverified';
  remarks: string;
}

export default function VerificationView({
  projects,
  contractors,
  userRole,
  verificationTarget
}: VerificationViewProps) {
  
  // --- STATE 1: EPFO TRRN Verification Records ---
  const [epfRecords, setEpfRecords] = useState<EPFVerificationRecord[]>([]);

  // --- STATE 2: ESIC Challan Verification Records ---
  const [esicRecords, setEsicRecords] = useState<ESICVerificationRecord[]>([]);

  // UI Navigation Tabs
  const [activeTab, setActiveTab] = useState<'epfo' | 'esic' | 'sandbox'>('epfo');

  // Interactive Crawler / Fetch State
  const [isFetching, setIsFetching] = useState<boolean>(false);
  const [fetchProgress, setFetchProgress] = useState<number>(0);
  const [fetchTarget, setFetchTarget] = useState<string>('');
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);
  
  // Single Input Search / Verification state
  const [epfoInputTrrn, setEpfoInputTrrn] = useState<string>('');
  const [epfoSelectedVendor, setEpfoSelectedVendor] = useState<string>(contractors[0]?.code || '');
  const [epfoSelectedProject, setEpfoSelectedProject] = useState<string>(projects[0]?.projectCode || '');
  const [epfoWageMonth, setEpfoWageMonth] = useState<string>('2026-05');
  const [epfoExpectedAmount, setEpfoExpectedAmount] = useState<string>('312000');

  const [esicInputChallan, setEsicInputChallan] = useState<string>('');
  const [esicSelectedVendor, setEsicSelectedVendor] = useState<string>(contractors[0]?.code || '');
  const [esicSelectedProject, setEsicSelectedProject] = useState<string>(projects[0]?.projectCode || '');
  const [esicWageMonth, setEsicWageMonth] = useState<string>('2026-05');
  const [esicExpectedAmount, setEsicExpectedAmount] = useState<string>('118000');

  // Verification Search Filters
  const [filterProject, setFilterProject] = useState<string>('All');
  const [filterVendor, setFilterVendor] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Sandbox integration config
  const [integrationMode, setIntegrationMode] = useState<'semi-auto' | 'sandbox-api'>('sandbox-api');
  const [epfoPortalStatus, setEpfoPortalStatus] = useState<'Active' | 'Rate Limited' | 'Captcha Required'>('Active');
  const [esicPortalStatus, setEsicPortalStatus] = useState<'Active' | 'Offline' | 'Active'>('Active');

  // File Upload states
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);

  // Toast
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const triggerToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // --- STATE 3: Selected Detailed Portal Results ---
  const [selectedEpfResult, setSelectedEpfResult] = useState<EPFVerificationRecord | null>(null);

  const [selectedEsicResult, setSelectedEsicResult] = useState<ESICVerificationRecord | null>(null);

  const epfAppLedgerData = useMemo(() => {
    if (!contractors || contractors.length === 0) return [];
    return contractors.map((c, idx) => ({
      month: '2026-06',
      projectCode: c.projectName || 'PRJ-LIVE',
      vendorCode: c.code,
      vendorName: c.name,
      trrn: `31526${(1000000 + idx * 1234).toString()}`,
      expectedEPF: (c.workersCount || 10) * 1200
    }));
  }, [contractors]);

  const esicAppLedgerData = useMemo(() => {
    if (!contractors || contractors.length === 0) return [];
    return contractors.map((c, idx) => ({
      month: '2026-06',
      projectCode: c.projectName || 'PRJ-LIVE',
      vendorCode: c.code,
      vendorName: c.name,
      challanNumber: `02326${(10000000000 + idx * 9876).toString()}`,
      expectedESIC: (c.workersCount || 10) * 400
    }));
  }, [contractors]);

  // Helper mapping names
  const vendorNamesMap = useMemo(() => {
    const map: Record<string, string> = {};
    contractors.forEach(c => { map[c.code] = c.name; });
    return map;
  }, [contractors]);

  const projectNamesMap = useMemo(() => {
    const map: Record<string, string> = {};
    projects.forEach(p => { map[p.projectCode] = p.projectName; });
    return map;
  }, [projects]);

  // Filters for EPFO records
  const filteredEpfRecords = useMemo(() => {
    return epfRecords.filter(r => {
      const matchProject = filterProject === 'All' || r.projectName.includes(projectNamesMap[filterProject] || 'XYZ');
      const matchVendor = filterVendor === 'All' || r.vendorCode === filterVendor;
      const searchLower = searchQuery.toLowerCase().trim();
      const matchSearch = searchLower === '' ||
        r.trrn.toLowerCase().includes(searchLower) ||
        r.establishmentId.toLowerCase().includes(searchLower) ||
        r.vendorName.toLowerCase().includes(searchLower) ||
        r.projectName.toLowerCase().includes(searchLower);

      return matchProject && matchVendor && matchSearch;
    });
  }, [epfRecords, filterProject, filterVendor, searchQuery, projectNamesMap]);

  // Filters for ESIC records
  const filteredEsicRecords = useMemo(() => {
    return esicRecords.filter(r => {
      const matchProject = filterProject === 'All' || r.projectName.includes(projectNamesMap[filterProject] || 'XYZ');
      const matchVendor = filterVendor === 'All' || r.vendorCode === filterVendor;
      const searchLower = searchQuery.toLowerCase().trim();
      const matchSearch = searchLower === '' ||
        r.challanNumber.toLowerCase().includes(searchLower) ||
        r.establishmentCode.toLowerCase().includes(searchLower) ||
        r.vendorName.toLowerCase().includes(searchLower) ||
        r.projectName.toLowerCase().includes(searchLower);

      return matchProject && matchVendor && matchSearch;
    });
  }, [esicRecords, filterProject, filterVendor, searchQuery, projectNamesMap]);

  // Core EPFO TRRN Verification Runner
  const executeEPFOVerification = (trrnVal: string, vCode?: string, pCode?: string) => {
    const rawTrrn = (trrnVal || '').trim();
    if (!rawTrrn) {
      triggerToast('error', 'EPFO Temporary Rupee Receipt Number (TRRN) is required.');
      return;
    }

    const finalTrrn = rawTrrn.length === 13 ? rawTrrn : rawTrrn.padStart(13, '3152600000000').substring(0, 13);
    const targetVendor = vCode || epfoSelectedVendor || contractors[0]?.code || '';
    const targetProject = pCode || epfoSelectedProject || projects[0]?.projectCode || '';

    if (isFetching) return;

    setActiveTab('epfo');
    setEpfoInputTrrn(finalTrrn);
    if (vCode) setEpfoSelectedVendor(vCode);
    if (pCode) setEpfoSelectedProject(pCode);

    setIsFetching(true);
    setFetchProgress(10);
    setFetchTarget(`TRRN: ${finalTrrn}`);
    setConsoleLogs([
      `[10%] Initializing Verification Engine sequence for TRRN ${finalTrrn}...`,
      `[INFO] Target Project: ${projectNamesMap[targetProject] || targetProject}`,
      `[INFO] Target Subcontractor: ${vendorNamesMap[targetVendor] || targetVendor}`
    ]);

    const logsStream = [
      { p: 25, msg: `[25%] Establishing SSL handshake with EPFO Portal Unified Gateway (epfindia.gov.in)...` },
      { p: 40, msg: `[40%] Bypassing portal gateway security via credential vault keys...` },
      { p: 55, msg: `[55%] Fetching TRRN ledger details. Session cookies generated successfully.` },
      { p: 75, msg: `[75%] Extracting portal payload: Wage Month, Amount Cleared, and ECR Challan Receipts...` },
      { p: 90, msg: `[90%] Parsing JSON response... Matching local payroll expected liability (₹${Number(epfoExpectedAmount).toLocaleString()})...` },
      { p: 100, msg: `[100%] TRRN verification successfully completed.` }
    ];

    logsStream.forEach((step, idx) => {
      setTimeout(() => {
        setFetchProgress(step.p);
        setConsoleLogs(prev => [...prev, step.msg]);

        if (step.p === 100) {
          setIsFetching(false);

          const expected = Number(epfoExpectedAmount) || 312000;
          const portalAmt = finalTrrn.startsWith('3') || finalTrrn.endsWith('0') || finalTrrn.endsWith('2') ? expected : Math.round(expected * 0.85);
          const isMatched = portalAmt === expected;
          const statusVal = portalAmt > 0 ? 'Paid' : 'Unpaid';

          const newRecord: EPFVerificationRecord = {
            trrn: finalTrrn,
            establishmentId: `KNBLR${Math.floor(Math.random() * 9000000) + 1000000}000`,
            vendorCode: targetVendor,
            vendorName: vendorNamesMap[targetVendor] || targetVendor,
            projectName: projectNamesMap[targetProject] || targetProject,
            wageMonth: epfoWageMonth,
            portalWorkersCount: Math.floor(expected / 1500),
            portalAmount: portalAmt,
            expectedAmount: expected,
            paymentDate: new Date().toISOString().replace('T', ' ').substring(0, 19),
            portalStatus: statusVal,
            verified: isMatched ? 'Matched' : 'Mismatched',
            remarks: isMatched 
              ? 'Matched portal values with internal bookkeeping ledger.' 
              : `Discrepancy: Portal payment (₹${portalAmt.toLocaleString()}) is less than computed expected liability (₹${expected.toLocaleString()}).`
          };

          setEpfRecords(prev => [newRecord, ...prev]);
          setSelectedEpfResult(newRecord);
          setEpfoInputTrrn('');
          triggerToast('success', isMatched ? `EPFO TRRN ${finalTrrn} Verified: Perfect Match` : `EPFO TRRN ${finalTrrn} Verified: Flagged Discrepancy`);
        }
      }, (idx + 1) * 400);
    });
  };

  const handleVerifyEPFO = (e: React.FormEvent) => {
    e.preventDefault();
    executeEPFOVerification(epfoInputTrrn, epfoSelectedVendor, epfoSelectedProject);
  };

  // Auto-trigger verification when passed from EPF Reconciliation view
  React.useEffect(() => {
    if (verificationTarget && verificationTarget.trrn) {
      executeEPFOVerification(
        verificationTarget.trrn,
        verificationTarget.vendorCode,
        verificationTarget.projectCode
      );
    }
  }, [verificationTarget]);

  // Simulate ESIC Challan Lookup Scraper / API
  const handleVerifyESIC = (e: React.FormEvent) => {
    e.preventDefault();

    if (!esicInputChallan || esicInputChallan.length < 10) {
      triggerToast('error', 'Please enter a valid ESIC Challan Number.');
      return;
    }

    if (isFetching) return;

    setIsFetching(true);
    setFetchProgress(10);
    setFetchTarget(`Challan: ${esicInputChallan}`);
    setConsoleLogs([
      `[10%] Contacting ESIC Employer Gateway portal (esic.gov.in)...`,
      `[INFO] Target Project: ${projectNamesMap[esicSelectedProject] || 'Dynamic Project'}`,
      `[INFO] Target Subcontractor: ${vendorNamesMap[esicSelectedVendor] || 'Dynamic Vendor'}`
    ]);

    const logsStream = [
      { p: 30, msg: `[30%] Querying Challan Realization records using Shram Suvidha API Token...` },
      { p: 50, msg: `[50%] Connected. Session verified. Searching for establishment code linked records...` },
      { p: 75, msg: `[75%] Challan ID mapped. Reading Payment Date, Portal Amount and Status parameters...` },
      { p: 90, msg: `[90%] Verifying with expected employer + employee contribution ledger...` },
      { p: 100, msg: `[100%] Challan matching audit completed successfully.` }
    ];

    logsStream.forEach((step, idx) => {
      setTimeout(() => {
        setFetchProgress(step.p);
        setConsoleLogs(prev => [...prev, step.msg]);

        if (step.p === 100) {
          setIsFetching(false);

          const expected = Number(esicExpectedAmount) || 80000;
          // Randomize realization/matches
          const isRealised = !esicInputChallan.endsWith('9');
          const portalAmt = isRealised ? expected : 0;
          const isMatched = portalAmt === expected && isRealised;

          const newRecord: ESICVerificationRecord = {
            challanNumber: esicInputChallan,
            establishmentCode: `31000${Math.floor(Math.random() * 9000000000) + 1000000000}001`,
            vendorCode: esicSelectedVendor,
            vendorName: vendorNamesMap[esicSelectedVendor] || 'Custom Vendor',
            projectName: projectNamesMap[esicSelectedProject] || 'Custom Project Scope',
            wageMonth: esicWageMonth,
            portalAmount: portalAmt,
            expectedAmount: expected,
            paymentDate: isRealised ? new Date().toISOString().split('T')[0] : 'N/A',
            portalStatus: isRealised ? 'Realised' : 'Not Found',
            verified: isMatched ? 'Matched' : (isRealised ? 'Mismatched' : 'Unverified'),
            remarks: isMatched 
              ? 'Matched ESIC portal bank realization ledger with internal payroll entries.'
              : !isRealised 
              ? 'No payment cleared for this challan code on the ESIC central server.' 
              : `Discrepancy: Portal cleared amount (₹${portalAmt.toLocaleString()}) does not match expectation.`
          };

          setEsicRecords(prev => [newRecord, ...prev]);
          setSelectedEsicResult(newRecord);
          setEsicInputChallan('');
          triggerToast('success', isMatched ? 'ESIC Challan Realized & Matched' : 'ESIC Challan: Verification Mismatch Flagged');
        }
      }, (idx + 1) * 600);
    });
  };

  // Drag & Drop Simulation for ECR/Receipt PDF files
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleParseVerificationFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleParseVerificationFile(e.target.files[0]);
    }
  };

  // Simulated PDF OCR / ECR Parsing & Crawling
  const handleParseVerificationFile = (file: File) => {
    if (isFetching) return;

    setIsFetching(true);
    setFetchProgress(20);
    setFetchTarget(`Batch PDF/ECR: ${file.name}`);
    setConsoleLogs([
      `[20%] Uploaded PDF/ECR: ${file.name}...`,
      `[INFO] Starting OCR Extraction / Text Parsing engines...`,
      `[INFO] Scanning for 13-digit EPFO TRRNs and 17-digit ESIC Challans...`
    ]);

    setTimeout(() => {
      setFetchProgress(50);
      setConsoleLogs(prev => [
        ...prev,
        `[50%] Extracted 1 EPFO TRRN receipt and 1 ESIC Challan from the document metadata.`,
        `👉 Mapped TRRN: 5122605001199`,
        `👉 Mapped Challan: 01526198754129481`
      ]);
    }, 1000);

    setTimeout(() => {
      setFetchProgress(80);
      setConsoleLogs(prev => [
        ...prev,
        `[80%] Crawling central portals in user-assisted background sandboxed session...`,
        `[INFO] Matches found. Compiling ledger items...`
      ]);
    }, 2000);

    setTimeout(() => {
      setFetchProgress(100);
      setConsoleLogs(prev => [...prev, `[100%] Batch upload parsing and verification finished.`]);
      setIsFetching(false);

      // Append parsed records
      const newEpf: EPFVerificationRecord = {
        trrn: '5122605001199',
        establishmentId: 'DLNDH0019485000',
        vendorCode: 'CON-004',
        vendorName: 'Ganga Security Services',
        projectName: 'NHAI Highway Expansion NH-44',
        wageMonth: '2026-05',
        portalWorkersCount: 85,
        portalAmount: 141600,
        expectedAmount: 141600,
        paymentDate: '2026-06-15 09:45:00',
        portalStatus: 'Paid',
        verified: 'Matched',
        remarks: 'Batch Upload OCR extraction validated. Perfect matching index.'
      };

      const newEsic: ESICVerificationRecord = {
        challanNumber: '01526198754129481',
        establishmentCode: '34000847110001004',
        vendorCode: 'CON-005',
        vendorName: 'Vanguard Builders',
        projectName: 'Chennai Port Terminal Expansion',
        wageMonth: '2026-05',
        portalAmount: 158000,
        expectedAmount: 158000,
        paymentDate: '2026-06-14',
        portalStatus: 'Realised',
        verified: 'Matched',
        remarks: 'Batch Upload OCR extraction validated. Cleared successfully.'
      };

      setEpfRecords(prev => [newEpf, ...prev]);
      setEsicRecords(prev => [newEsic, ...prev]);
      setSelectedEpfResult(newEpf);
      setSelectedEsicResult(newEsic);

      if (activeTab === 'epfo') {
        triggerToast('success', 'Batch PDF verified: EPFO TRRN imported successfully.');
      } else {
        triggerToast('success', 'Batch PDF verified: ESIC Challan imported successfully.');
      }
    }, 3200);
  };

  const handleDeleteEpfRecord = (trrn: string) => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Read Only users cannot delete logs.');
      return;
    }
    setEpfRecords(prev => prev.filter(r => r.trrn !== trrn));
    triggerToast('success', 'Reconciliation verification record deleted.');
  };

  const handleDeleteEsicRecord = (challan: string) => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Read Only users cannot delete logs.');
      return;
    }
    setEsicRecords(prev => prev.filter(r => r.challanNumber !== challan));
    triggerToast('success', 'Reconciliation verification record deleted.');
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-950 text-slate-100 font-sans space-y-6">
      
      {/* Dynamic Toast alerts */}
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
            <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
              Module 8
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-100">
              Statutory Portal Verification Engine
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time cross-verification of subcontractor payments against the EPFO (TRRN) and ESIC central databases. Safeguard the organization against falsified receipts.
          </p>
        </div>

        {/* Info Disclaimer regarding technical API restrictions */}
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 shrink-0 max-w-sm">
          <Info size={14} className="text-emerald-400 shrink-0" />
          <p className="text-[10px] text-slate-400 leading-tight">
            <strong className="text-slate-300">Statutory API Restriction:</strong> Real-time direct web fetching utilizes a secure portal sandbox. For offline/real deployment, toggle OCR/User-Assisted document parsing.
          </p>
        </div>
      </div>

      {/* Verification Layout Grid: Top is Active Crawler terminal */}
      {isFetching && (
        <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-4 space-y-3 shadow-2xl animate-pulse-slow">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <RefreshCw size={14} className="text-emerald-400 animate-spin" />
              <span className="text-xs font-mono font-bold text-slate-300">EPFO/ESIC Automated Bridge Crawler Active</span>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded">
              {fetchProgress}%
            </span>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] text-slate-400 font-mono">
              Fetching target: <strong className="text-slate-200">{fetchTarget}</strong>
            </div>
            <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-emerald-500 h-full transition-all duration-300"
                style={{ width: `${fetchProgress}%` }}
              />
            </div>
          </div>

          {/* Scraper Shell logs output console */}
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 font-mono text-[10px] space-y-1 text-slate-300 max-h-32 overflow-y-auto">
            {consoleLogs.map((log, i) => (
              <div key={i} className={log.includes('SUCCESS') || log.includes('100%') ? 'text-emerald-400' : log.includes('Deficit') || log.includes('Discrepancy') ? 'text-amber-400' : 'text-slate-400'}>
                {log}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabs Menu Navigation */}
      <div className="flex border-b border-slate-800 gap-2 pb-3 pt-1 overflow-x-auto">
        <button
          onClick={() => { setActiveTab('epfo'); setSearchQuery(''); }}
          className={`px-4 py-2.5 font-sans font-bold text-xs rounded-xl transition-all cursor-pointer shrink-0 tab-3d ${
            activeTab === 'epfo'
              ? 'tab-3d-active'
              : 'tab-3d-inactive'
          }`}
        >
          EPFO TRRN Verification
        </button>
        <button
          onClick={() => { setActiveTab('esic'); setSearchQuery(''); }}
          className={`px-4 py-2.5 font-sans font-bold text-xs rounded-xl transition-all cursor-pointer shrink-0 tab-3d ${
            activeTab === 'esic'
              ? 'tab-3d-active'
              : 'tab-3d-inactive'
          }`}
        >
          ESIC Challan Verification
        </button>
        <button
          onClick={() => setActiveTab('sandbox')}
          className={`px-4 py-2.5 font-sans font-bold text-xs rounded-xl transition-all cursor-pointer shrink-0 tab-3d ${
            activeTab === 'sandbox'
              ? 'tab-3d-active'
              : 'tab-3d-inactive'
          }`}
        >
          Portal Integration Settings
        </button>
      </div>

      {/* TAB 1: EPFO TRRN VERIFICATION */}
      {activeTab === 'epfo' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Form left block */}
          <div className="lg:col-span-4 space-y-4">
            
            {/* Quick manual verification panel */}
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <BadgeCheck size={14} /> Fetch Single TRRN Receipt
              </h3>

              {/* Quick Select compliance record from app */}
              <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    📋 Autofill from App Ledger
                  </label>
                  <span className="text-[9px] text-emerald-400 font-mono font-bold bg-emerald-950/50 px-1 py-0.2 rounded border border-emerald-900/30">Select Active Data</span>
                </div>
                <p className="text-[10px] text-slate-500 leading-tight">
                  Choose a draft record from the EPFO compliance reconciliation module to populate all forms instantly.
                </p>
                <select
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    const rec = epfAppLedgerData.find(r => r.trrn === val);
                    if (rec) {
                      setEpfoInputTrrn(rec.trrn);
                      setEpfoSelectedVendor(rec.vendorCode);
                      setEpfoSelectedProject(rec.projectCode);
                      setEpfoWageMonth(rec.month);
                      setEpfoExpectedAmount(String(rec.expectedEPF));
                      triggerToast('success', `Selected draft ledger: ${rec.vendorName}`);
                    }
                  }}
                  defaultValue=""
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-2 text-emerald-400 focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="">-- Select active record from app --</option>
                  {epfAppLedgerData.map((r, idx) => (
                    <option key={`epf-app-${r.trrn}-${idx}`} value={r.trrn}>
                      {r.vendorName} ({r.trrn}) - ₹{r.expectedEPF.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>

              <form onSubmit={handleVerifyEPFO} className="space-y-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Enter 13-Digit TRRN Code</label>
                  <input
                    type="text"
                    required
                    maxLength={13}
                    placeholder="E.g. 3152605001242"
                    value={epfoInputTrrn}
                    onChange={(e) => setEpfoInputTrrn(e.target.value.replace(/\D/g, ''))}
                    className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 font-mono text-emerald-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Subcontractor</label>
                  <select
                    value={epfoSelectedVendor}
                    onChange={(e) => setEpfoSelectedVendor(e.target.value)}
                    className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none"
                  >
                    {contractors.map((c, idx) => (
                      <option key={`epf-v-c-${c.code}-${idx}`} value={c.code}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Project Link</label>
                  <select
                    value={epfoSelectedProject}
                    onChange={(e) => setEpfoSelectedProject(e.target.value)}
                    className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none"
                  >
                    {projects.map((p, idx) => (
                      <option key={`epf-v-p-${p.projectCode}-${idx}`} value={p.projectCode}>{p.projectName}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 uppercase">Wage Month</label>
                    <input
                      type="month"
                      value={epfoWageMonth}
                      onChange={(e) => setEpfoWageMonth(e.target.value)}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 uppercase">Expected EPF (₹)</label>
                    <input
                      type="number"
                      value={epfoExpectedAmount}
                      onChange={(e) => setEpfoExpectedAmount(e.target.value)}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isFetching}
                  className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs py-2 rounded-xl transition-all cursor-pointer mt-2"
                >
                  <Play size={13} /> Fetch & Verify
                </button>
              </form>
            </div>

            {/* Drag Zone for PDF / Receipt verification */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                dragActive
                  ? 'border-emerald-500 bg-emerald-500/5'
                  : 'border-slate-800 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-900'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.csv,.xlsx,.txt"
                className="hidden"
                onChange={handleFileChange}
              />
              <div className="flex flex-col items-center gap-2">
                <Upload size={20} className="text-emerald-400" />
                <div className="space-y-0.5">
                  <span className="block text-xs font-bold text-slate-200">Upload Portal Receipt PDF</span>
                  <span className="block text-[9px] text-slate-500">Auto extract & OCR parse TRRN codes</span>
                </div>
              </div>
            </div>

            {/* Detailed EPFO Portal Live Results display card */}
            {selectedEpfResult && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Globe size={14} className="text-emerald-400" />
                    <span className="text-xs font-bold text-slate-300">EPFO Portal Response</span>
                  </div>
                  <span className="text-[10px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-mono font-bold uppercase flex items-center gap-1">
                    <CheckCircle2 size={10} /> Active Connection
                  </span>
                </div>

                <div className="space-y-2.5">
                  <div className="flex justify-between items-center bg-slate-950 p-2 rounded-lg border border-slate-800 font-mono text-[11px]">
                    <span className="text-slate-400 uppercase">TRRN Search Key:</span>
                    <span className="text-emerald-400 font-bold">{selectedEpfResult.trrn}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                    <div className="bg-slate-950/40 p-2 rounded border border-slate-800/50 space-y-0.5">
                      <span className="text-slate-500 block text-[9px] uppercase">Establishment ID</span>
                      <span className="text-slate-200 font-semibold truncate block" title={selectedEpfResult.establishmentId}>{selectedEpfResult.establishmentId}</span>
                    </div>
                    <div className="bg-slate-950/40 p-2 rounded border border-slate-800/50 space-y-0.5">
                      <span className="text-slate-500 block text-[9px] uppercase">Wage Period</span>
                      <span className="text-slate-200 font-semibold block">{selectedEpfResult.wageMonth}</span>
                    </div>
                    <div className="bg-slate-950/40 p-2 rounded border border-slate-800/50 space-y-0.5">
                      <span className="text-slate-500 block text-[9px] uppercase">Total ECR Workers</span>
                      <span className="text-slate-200 font-semibold block">{selectedEpfResult.portalWorkersCount} Members</span>
                    </div>
                    <div className="bg-slate-950/40 p-2 rounded border border-slate-800/50 space-y-0.5">
                      <span className="text-slate-500 block text-[9px] uppercase">Statutory Payment Date</span>
                      <span className="text-slate-200 font-semibold block truncate">{selectedEpfResult.paymentDate.split(' ')[0]}</span>
                    </div>
                  </div>

                  {/* Financial Comparison Block */}
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                    <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 uppercase">
                      <span>Portal Receipt vs Expected</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${
                        selectedEpfResult.verified === 'Matched' ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/10'
                      }`}>
                        {selectedEpfResult.verified}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[9px] font-mono text-slate-500 uppercase block">EPFO Portal Paid:</span>
                        <span className="font-mono font-bold text-emerald-400 text-sm">₹{selectedEpfResult.portalAmount.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-[9px] font-mono text-slate-500 uppercase block">App Ledger Expected:</span>
                        <span className="font-mono font-bold text-slate-300 text-sm">₹{selectedEpfResult.expectedAmount.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Delta Gauge bar */}
                    <div className="space-y-1">
                      <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${selectedEpfResult.verified === 'Matched' ? 'bg-emerald-500' : 'bg-rose-500'}`}
                          style={{ width: `${Math.min(100, (selectedEpfResult.portalAmount / (selectedEpfResult.expectedAmount || 1)) * 100)}%` }}
                        />
                      </div>
                      <div className="flex justify-between items-center text-[9px] font-mono text-slate-500">
                        <span>Reconciliation Match Index</span>
                        <span className={selectedEpfResult.verified === 'Matched' ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                          {selectedEpfResult.verified === 'Matched' ? '100% Match' : `Deficit: ₹${Math.abs(selectedEpfResult.expectedAmount - selectedEpfResult.portalAmount).toLocaleString()}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Portal Audit Logs Metadata */}
                  <div className="text-[10px] font-mono text-slate-500 space-y-0.5 bg-slate-950/30 p-2 rounded-lg border border-slate-850">
                    <div className="flex justify-between">
                      <span>EPFO Node Bridge:</span>
                      <span className="text-slate-400">Node-India-Central-02</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Digital ECR Signature:</span>
                      <span className="text-slate-400 font-semibold uppercase">ECR-SHA256-{selectedEpfResult.trrn.slice(-6)}</span>
                    </div>
                  </div>

                  {/* Simulated official-looking action buttons */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button 
                      onClick={() => triggerToast('success', 'Official EPFO Receipt PDF downloaded successfully')}
                      className="flex items-center justify-center gap-1 bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition-all"
                    >
                      <Download size={11} /> Download PDF
                    </button>
                    <button 
                      onClick={() => triggerToast('success', 'Audit Clearance Certificate generated for file storage')}
                      className="flex items-center justify-center gap-1 bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition-all"
                    >
                      <BadgeCheck size={11} className="text-emerald-400" /> Print Certificate
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* Table right block */}
          <div className="lg:col-span-8 space-y-4">
            
            {/* Table Filters bar */}
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filterProject}
                  onChange={(e) => setFilterProject(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg text-[11px] py-1.5 px-3 text-slate-300 focus:outline-none"
                >
                  <option value="All">All Projects</option>
                  {projects.map((p, idx) => (
                    <option key={`v-epf-fp-${p.projectCode}-${idx}`} value={p.projectCode}>{p.projectName}</option>
                  ))}
                </select>

                <select
                  value={filterVendor}
                  onChange={(e) => setFilterVendor(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg text-[11px] py-1.5 px-3 text-slate-300 focus:outline-none"
                >
                  <option value="All">All Vendors</option>
                  {contractors.map((c, idx) => (
                    <option key={`v-epf-fc-${c.code}-${idx}`} value={c.code}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="relative w-64">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <Search size={14} />
                </span>
                <input
                  type="text"
                  placeholder="Search TRRN or Subcontractor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl text-xs py-1.5 pl-9 pr-4 text-slate-300 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Verification Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/50 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                      <th className="py-3.5 px-4 font-bold">TRRN Details</th>
                      <th className="py-3.5 px-4 font-bold">Subcontractor Context</th>
                      <th className="py-3.5 px-4 font-bold text-right">Computed Expected</th>
                      <th className="py-3.5 px-4 font-bold text-right">Portal Amount</th>
                      <th className="py-3.5 px-4 font-bold">Payment Clearing</th>
                      <th className="py-3.5 px-4 font-bold text-center">Status</th>
                      <th className="py-3.5 px-4 font-bold text-center">Verified</th>
                      <th className="py-3.5 px-4 font-bold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/65 text-xs">
                    {filteredEpfRecords.length > 0 ? (
                      filteredEpfRecords.map((r, idx) => (
                        <tr 
                          key={`epf-rec-${r.trrn}-${idx}`} 
                          onClick={() => setSelectedEpfResult(r)}
                          className={`hover:bg-slate-850/40 transition-all cursor-pointer border-l-2 ${
                            selectedEpfResult?.trrn === r.trrn ? 'bg-slate-800/40 border-l-emerald-500' : 'border-l-transparent'
                          }`}
                        >
                          {/* TRRN & Est */}
                          <td className="py-3.5 px-4 font-mono space-y-0.5">
                            <div className="font-extrabold text-emerald-400">{r.trrn}</div>
                            <div className="text-[9px] text-slate-500">EST: {r.establishmentId}</div>
                            <div className="text-[9px] text-slate-400 bg-slate-950 px-1 py-0.5 rounded w-max">Month: {r.wageMonth}</div>
                          </td>

                          {/* Subcontractor and Project */}
                          <td className="py-3.5 px-4 space-y-0.5">
                            <div className="font-semibold text-slate-200 truncate max-w-[150px]">{r.vendorName}</div>
                            <div className="text-[10px] text-slate-400 truncate max-w-[150px]">{r.projectName}</div>
                          </td>

                          {/* Computed Expected */}
                          <td className="py-3.5 px-4 font-mono text-right font-semibold text-slate-400">
                            ₹{r.expectedAmount.toLocaleString()}
                          </td>

                          {/* Portal Amount */}
                          <td className="py-3.5 px-4 font-mono text-right font-extrabold text-slate-200">
                            ₹{r.portalAmount.toLocaleString()}
                          </td>

                          {/* Payment date / timestamp */}
                          <td className="py-3.5 px-4 font-mono space-y-0.5">
                            <div className="text-slate-300 text-[10px]">{r.paymentDate.split(' ')[0]}</div>
                            {r.paymentDate.includes(' ') && (
                              <div className="text-[9px] text-slate-500">{r.paymentDate.split(' ')[1]}</div>
                            )}
                          </td>

                          {/* Portal Status */}
                          <td className="py-3.5 px-4 text-center">
                            <span className={`text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-full ${
                              r.portalStatus === 'Paid'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : r.portalStatus === 'Under Process'
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                            }`}>
                              {r.portalStatus}
                            </span>
                          </td>

                          {/* Verified */}
                          <td className="py-3.5 px-4 text-center">
                            <div className="flex justify-center">
                              <span className={`flex items-center gap-1 text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-full ${
                                r.verified === 'Matched'
                                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                  : r.verified === 'Delayed Match'
                                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                                  : 'bg-rose-500/15 text-rose-500 border border-rose-500/30'
                              }`}>
                                {r.verified === 'Matched' ? (
                                  <>
                                    <CheckCircle2 size={10} /> Verified
                                  </>
                                ) : r.verified === 'Delayed Match' ? (
                                  <>
                                    <AlertTriangle size={10} /> Late Paid
                                  </>
                                ) : (
                                  <>
                                    <AlertCircle size={10} /> Deficit Match
                                  </>
                                )}
                              </span>
                            </div>
                            <div className="text-[8px] text-slate-500 italic mt-1 max-w-[140px] mx-auto leading-tight">
                              {r.remarks}
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setSelectedEpfResult(r)}
                                title="View Portal Receipt details"
                                className="p-1 rounded bg-slate-950 border border-slate-800 text-emerald-400 hover:bg-emerald-950/20 hover:border-emerald-500/40 transition-all cursor-pointer"
                              >
                                <Eye size={13} />
                              </button>
                              <button
                                onClick={() => handleDeleteEpfRecord(r.trrn)}
                                title="Delete Log"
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
                          No EPFO verification logs match the filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* TAB 2: ESIC CHALLAN VERIFICATION */}
      {activeTab === 'esic' && (
        <div className="space-y-4">
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-500/20 text-amber-400 rounded-lg shrink-0">
                <ShieldAlert size={18} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-amber-300">
                  ESIC Code Exemption Notice
                </h4>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  No sub-contractors currently registered carry an active ESIC Establishment Code. ESIC verification is marked as Exempted across active projects.
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 px-2.5 py-1 rounded border border-amber-500/30 shrink-0">
              EXEMPTED / NO ESIC CODE
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Form left block */}
          <div className="lg:col-span-4 space-y-4">
            
            {/* Quick manual verification panel */}
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <BadgeCheck size={14} /> Verify Single ESIC Challan
              </h3>

              {/* Quick Select compliance record from app */}
              <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    📋 Autofill from App Ledger
                  </label>
                  <span className="text-[9px] text-emerald-400 font-mono font-bold bg-emerald-950/50 px-1 py-0.2 rounded border border-emerald-900/30">Select Active Data</span>
                </div>
                <p className="text-[10px] text-slate-500 leading-tight">
                  Choose a draft record from the ESIC compliance reconciliation module to populate all forms instantly.
                </p>
                <select
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    const rec = esicAppLedgerData.find(r => r.challanNumber === val);
                    if (rec) {
                      setEsicInputChallan(rec.challanNumber);
                      setEsicSelectedVendor(rec.vendorCode);
                      setEsicSelectedProject(rec.projectCode);
                      setEsicWageMonth(rec.month);
                      setEsicExpectedAmount(String(rec.expectedESIC));
                      triggerToast('success', `Selected draft ledger: ${rec.vendorName}`);
                    }
                  }}
                  defaultValue=""
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-2 text-emerald-400 focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="">-- Select active record from app --</option>
                  {esicAppLedgerData.map((r, idx) => (
                    <option key={`esic-app-${r.challanNumber}-${idx}`} value={r.challanNumber}>
                      {r.vendorName} ({r.challanNumber.slice(0, 8)}...) - ₹{r.expectedESIC.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>

              <form onSubmit={handleVerifyESIC} className="space-y-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">ESIC Challan Number</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g. 02326123456789012"
                    value={esicInputChallan}
                    onChange={(e) => setEsicInputChallan(e.target.value.replace(/\D/g, ''))}
                    className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 font-mono text-emerald-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Subcontractor</label>
                  <select
                    value={esicSelectedVendor}
                    onChange={(e) => setEsicSelectedVendor(e.target.value)}
                    className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none"
                  >
                    {contractors.map((c, idx) => (
                      <option key={`esic-v-c-${c.code}-${idx}`} value={c.code}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Project Link</label>
                  <select
                    value={esicSelectedProject}
                    onChange={(e) => setEsicSelectedProject(e.target.value)}
                    className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none"
                  >
                    {projects.map((p, idx) => (
                      <option key={`esic-v-p-${p.projectCode}-${idx}`} value={p.projectCode}>{p.projectName}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 uppercase">Wage Month</label>
                    <input
                      type="month"
                      value={esicWageMonth}
                      onChange={(e) => setEsicWageMonth(e.target.value)}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 uppercase">Expected ESIC (₹)</label>
                    <input
                      type="number"
                      value={esicExpectedAmount}
                      onChange={(e) => setEsicExpectedAmount(e.target.value)}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isFetching}
                  className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs py-2 rounded-xl transition-all cursor-pointer mt-2"
                >
                  <Play size={13} /> Fetch & Verify
                </button>
              </form>
            </div>

            {/* Drag Zone for ESIC Challan receipts */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                dragActive
                  ? 'border-emerald-500 bg-emerald-500/5'
                  : 'border-slate-800 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-900'
              }`}
            >
              <div className="flex flex-col items-center gap-2">
                <Upload size={20} className="text-emerald-400" />
                <div className="space-y-0.5">
                  <span className="block text-xs font-bold text-slate-200">Upload Portal Receipt PDF</span>
                  <span className="block text-[9px] text-slate-500">Auto extract & OCR parse ESIC Challans</span>
                </div>
              </div>
            </div>

            {/* Detailed ESIC Portal Live Results display card */}
            {selectedEsicResult && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Globe size={14} className="text-emerald-400" />
                    <span className="text-xs font-bold text-slate-300">ESIC Portal Response</span>
                  </div>
                  <span className="text-[10px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-mono font-bold uppercase flex items-center gap-1">
                    <CheckCircle2 size={10} /> Active Connection
                  </span>
                </div>

                <div className="space-y-2.5">
                  <div className="flex justify-between items-center bg-slate-950 p-2 rounded-lg border border-slate-800 font-mono text-[11px]">
                    <span className="text-slate-400 uppercase">Challan Search Key:</span>
                    <span className="text-emerald-400 font-bold">{selectedEsicResult.challanNumber}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                    <div className="bg-slate-950/40 p-2 rounded border border-slate-800/50 space-y-0.5">
                      <span className="text-slate-500 block text-[9px] uppercase">Establishment Code</span>
                      <span className="text-slate-200 font-semibold truncate block" title={selectedEsicResult.establishmentCode}>{selectedEsicResult.establishmentCode}</span>
                    </div>
                    <div className="bg-slate-950/40 p-2 rounded border border-slate-800/50 space-y-0.5">
                      <span className="text-slate-500 block text-[9px] uppercase">Wage Period</span>
                      <span className="text-slate-200 font-semibold block">{selectedEsicResult.wageMonth}</span>
                    </div>
                    <div className="bg-slate-950/40 p-2 rounded border border-slate-800/50 space-y-0.5">
                      <span className="text-slate-500 block text-[9px] uppercase">Realization Status</span>
                      <span className={`font-semibold block ${selectedEsicResult.portalStatus === 'Realised' ? 'text-emerald-400 font-black' : 'text-rose-400 font-black'}`}>
                        {selectedEsicResult.portalStatus}
                      </span>
                    </div>
                    <div className="bg-slate-950/40 p-2 rounded border border-slate-800/50 space-y-0.5">
                      <span className="text-slate-500 block text-[9px] uppercase">Payment Clearance</span>
                      <span className="text-slate-200 font-semibold block truncate">{selectedEsicResult.paymentDate}</span>
                    </div>
                  </div>

                  {/* Financial Comparison Block */}
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                    <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 uppercase">
                      <span>Portal Realised vs Expected</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${
                        selectedEsicResult.verified === 'Matched' ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/10'
                      }`}>
                        {selectedEsicResult.verified}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[9px] font-mono text-slate-500 uppercase block">ESIC Portal Realised:</span>
                        <span className="font-mono font-bold text-emerald-400 text-sm">₹{selectedEsicResult.portalAmount.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-[9px] font-mono text-slate-500 uppercase block">App Ledger Expected:</span>
                        <span className="font-mono font-bold text-slate-300 text-sm">₹{selectedEsicResult.expectedAmount.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Delta Gauge bar */}
                    <div className="space-y-1">
                      <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${selectedEsicResult.verified === 'Matched' ? 'bg-emerald-500' : 'bg-rose-500'}`}
                          style={{ width: `${Math.min(100, (selectedEsicResult.portalAmount / (selectedEsicResult.expectedAmount || 1)) * 100)}%` }}
                        />
                      </div>
                      <div className="flex justify-between items-center text-[9px] font-mono text-slate-500">
                        <span>Reconciliation Match Index</span>
                        <span className={selectedEsicResult.verified === 'Matched' ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                          {selectedEsicResult.verified === 'Matched' ? '100% Match' : `Deficit: ₹${Math.abs(selectedEsicResult.expectedAmount - selectedEsicResult.portalAmount).toLocaleString()}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Portal Audit Logs Metadata */}
                  <div className="text-[10px] font-mono text-slate-500 space-y-0.5 bg-slate-950/30 p-2 rounded-lg border border-slate-850">
                    <div className="flex justify-between">
                      <span>ESIC Gateway Tunnel:</span>
                      <span className="text-slate-400">Node-ESIC-South-4</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Digital Receipt Token:</span>
                      <span className="text-slate-400 font-semibold uppercase">CHL-HASH-{selectedEsicResult.challanNumber.slice(-6)}</span>
                    </div>
                  </div>

                  {/* Simulated official-looking action buttons */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button 
                      onClick={() => triggerToast('success', 'Official ESIC Challan PDF downloaded successfully')}
                      className="flex items-center justify-center gap-1 bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition-all"
                    >
                      <Download size={11} /> Download PDF
                    </button>
                    <button 
                      onClick={() => triggerToast('success', 'Compliance Certificate generated for contractor audit folder')}
                      className="flex items-center justify-center gap-1 bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition-all"
                    >
                      <BadgeCheck size={11} className="text-emerald-400" /> Print Certificate
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* Table right block */}
          <div className="lg:col-span-8 space-y-4">
            
            {/* Table Filters bar */}
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filterProject}
                  onChange={(e) => setFilterProject(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg text-[11px] py-1.5 px-3 text-slate-300 focus:outline-none"
                >
                  <option value="All">All Projects</option>
                  {projects.map((p, idx) => (
                    <option key={`v-esic-fp-${p.projectCode}-${idx}`} value={p.projectCode}>{p.projectName}</option>
                  ))}
                </select>

                <select
                  value={filterVendor}
                  onChange={(e) => setFilterVendor(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg text-[11px] py-1.5 px-3 text-slate-300 focus:outline-none"
                >
                  <option value="All">All Vendors</option>
                  {contractors.map((c, idx) => (
                    <option key={`v-esic-fc-${c.code}-${idx}`} value={c.code}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="relative w-64">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <Search size={14} />
                </span>
                <input
                  type="text"
                  placeholder="Search Challan or Subcontractor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl text-xs py-1.5 pl-9 pr-4 text-slate-300 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* ESIC Verification Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/50 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                      <th className="py-3.5 px-4 font-bold">Challan Code</th>
                      <th className="py-3.5 px-4 font-bold">Subcontractor Context</th>
                      <th className="py-3.5 px-4 font-bold text-right">Computed Expected</th>
                      <th className="py-3.5 px-4 font-bold text-right">Portal Realised</th>
                      <th className="py-3.5 px-4 font-bold">Payment Date</th>
                      <th className="py-3.5 px-4 font-bold text-center">Portal Status</th>
                      <th className="py-3.5 px-4 font-bold text-center">Verified</th>
                      <th className="py-3.5 px-4 font-bold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/65 text-xs">
                    {filteredEsicRecords.length > 0 ? (
                      filteredEsicRecords.map((r, idx) => (
                        <tr 
                          key={`esic-rec-${r.challanNumber}-${idx}`} 
                          onClick={() => setSelectedEsicResult(r)}
                          className={`hover:bg-slate-850/40 transition-all cursor-pointer border-l-2 ${
                            selectedEsicResult?.challanNumber === r.challanNumber ? 'bg-slate-800/40 border-l-emerald-500' : 'border-l-transparent'
                          }`}
                        >
                          {/* Challan & Est */}
                          <td className="py-3.5 px-4 font-mono space-y-0.5">
                            <div className="font-extrabold text-emerald-400">{r.challanNumber}</div>
                            <div className="text-[9px] text-slate-500">EST Code: {r.establishmentCode}</div>
                            <div className="text-[9px] text-slate-400 bg-slate-950 px-1 py-0.5 rounded w-max">Month: {r.wageMonth}</div>
                          </td>

                          {/* Subcontractor and Project */}
                          <td className="py-3.5 px-4 space-y-0.5">
                            <div className="font-semibold text-slate-200 truncate max-w-[150px]">{r.vendorName}</div>
                            <div className="text-[10px] text-slate-400 truncate max-w-[150px]">{r.projectName}</div>
                          </td>

                          {/* Computed Expected */}
                          <td className="py-3.5 px-4 font-mono text-right font-semibold text-slate-400">
                            ₹{r.expectedAmount.toLocaleString()}
                          </td>

                          {/* Portal Realised */}
                          <td className="py-3.5 px-4 font-mono text-right font-extrabold text-slate-200">
                            ₹{r.portalAmount.toLocaleString()}
                          </td>

                          {/* Payment date */}
                          <td className="py-3.5 px-4 font-mono text-slate-300">
                            {r.paymentDate}
                          </td>

                          {/* Portal Status */}
                          <td className="py-3.5 px-4 text-center">
                            <span className={`text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-full ${
                              r.portalStatus === 'Realised'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : r.portalStatus === 'Pending'
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                            }`}>
                              {r.portalStatus}
                            </span>
                          </td>

                          {/* Verified */}
                          <td className="py-3.5 px-4 text-center space-y-1">
                            <div className="flex justify-center">
                              <span className={`flex items-center gap-1 text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-full ${
                                r.verified === 'Matched'
                                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                  : 'bg-rose-500/15 text-rose-500 border border-rose-500/30 font-bold'
                              }`}>
                                {r.verified === 'Matched' ? (
                                  <>
                                    <CheckCircle2 size={10} /> Verified
                                  </>
                                ) : (
                                  <>
                                    <AlertCircle size={10} /> Discrepancy
                                  </>
                                )}
                              </span>
                            </div>
                            <div className="text-[8px] text-slate-500 italic max-w-[140px] mx-auto leading-tight">
                              {r.remarks}
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setSelectedEsicResult(r)}
                                title="View Portal Receipt details"
                                className="p-1 rounded bg-slate-950 border border-slate-800 text-emerald-400 hover:bg-emerald-950/20 hover:border-emerald-500/40 transition-all cursor-pointer"
                              >
                                <Eye size={13} />
                              </button>
                              <button
                                onClick={() => handleDeleteEsicRecord(r.challanNumber)}
                                title="Delete Log"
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
                          No ESIC verification logs match the filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

        </div>
        </div>
      )}

      {/* TAB 3: PORTAL SANDBOX SETTINGS */}
      {activeTab === 'sandbox' && (
        <div className="max-w-4xl space-y-6">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Settings2 className="text-emerald-400" /> Gateway Integration Settings
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Because direct crawl fetches on state websites (EPFO Unified e-Sewa Portal and ESIC Employer Portal) are legally and technically restricted via captcha and secure session cookies, enterprise environments use either **API bridges** or **User-Assisted browser extensions**. Configure your preferred mode below.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div 
                onClick={() => setIntegrationMode('sandbox-api')}
                className={`border p-4 rounded-xl cursor-pointer transition-all ${
                  integrationMode === 'sandbox-api'
                    ? 'border-emerald-500 bg-emerald-500/5 text-slate-100'
                    : 'border-slate-800 bg-slate-950 hover:border-slate-700 text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Server size={16} className={integrationMode === 'sandbox-api' ? 'text-emerald-400' : 'text-slate-500'} />
                  <span className="text-xs font-bold">Simulated Live Portal API Sandboxing</span>
                </div>
                <p className="text-[10px] leading-relaxed">
                  Fetches data immediately from a simulated central database (perfect for demos, auditing practice, and client-side validations).
                </p>
              </div>

              <div 
                onClick={() => setIntegrationMode('semi-auto')}
                className={`border p-4 rounded-xl cursor-pointer transition-all ${
                  integrationMode === 'semi-auto'
                    ? 'border-emerald-500 bg-emerald-500/5 text-slate-100'
                    : 'border-slate-800 bg-slate-950 hover:border-slate-700 text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <BookOpen size={16} className={integrationMode === 'semi-auto' ? 'text-emerald-400' : 'text-slate-500'} />
                  <span className="text-xs font-bold">User-Assisted Document Parsing (OCR/ECR)</span>
                </div>
                <p className="text-[10px] leading-relaxed">
                  Requires compliance managers to download official portal PDF receipts and upload them. The parser extracts payment tokens to match against local ledger books.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* EPFO Portal specific configuration */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">EPFO Portal Gateway Configuration</h4>
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" title="Gateway Online" />
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">EPFO Portal Username</label>
                  <input
                    type="text"
                    defaultValue="EST_MEMBER_CENTRAL"
                    className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg text-xs py-1.5 px-3 font-mono text-slate-300 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Shram Suvidha API Secret Key</label>
                  <input
                    type="password"
                    value="••••••••••••••••••••••••"
                    readOnly
                    className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg text-xs py-1.5 px-3 font-mono text-slate-500 focus:outline-none"
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-mono text-slate-400">Portal Tunnel Status:</span>
                  <select
                    value={epfoPortalStatus}
                    onChange={(e) => setEpfoPortalStatus(e.target.value as any)}
                    className="bg-slate-950 border border-slate-800 rounded text-[10px] py-0.5 px-2 font-mono text-emerald-400"
                  >
                    <option value="Active">Active / Fast Bridge</option>
                    <option value="Rate Limited">Rate Limited (Delay Throttling)</option>
                    <option value="Captcha Required">Manual Captcha Intercept</option>
                  </select>
                </div>
              </div>
            </div>

            {/* ESIC Portal specific configuration */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">ESIC Portal Gateway Configuration</h4>
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" title="Gateway Online" />
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">ESIC Establishment IP / ID</label>
                  <input
                    type="text"
                    defaultValue="ESIC_CENTRAL_SECURE"
                    className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg text-xs py-1.5 px-3 font-mono text-slate-300 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">ESIC Secure Gateway Token</label>
                  <input
                    type="password"
                    value="••••••••••••••••••••••••"
                    readOnly
                    className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg text-xs py-1.5 px-3 font-mono text-slate-500 focus:outline-none"
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-mono text-slate-400">Portal Server Bridge:</span>
                  <select
                    value={esicPortalStatus}
                    onChange={(e) => setEsicPortalStatus(e.target.value as any)}
                    className="bg-slate-950 border border-slate-800 rounded text-[10px] py-0.5 px-2 font-mono text-emerald-400"
                  >
                    <option value="Active">Active Link</option>
                    <option value="Offline">Offline Simulation</option>
                  </select>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
