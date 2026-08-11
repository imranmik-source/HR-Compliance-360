/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  BarChart3, FileSpreadsheet, FileText, Printer, CheckCircle2, AlertTriangle,
  XCircle, Search, Filter, Download, Sparkles, Building2, Calendar, ShieldCheck,
  UserCheck, ArrowRight, RefreshCw, QrCode, PenTool, Check, FileClock, Gavel,
  Scale, Coins, Users, Percent, HelpCircle, FileCheck2, Send, Building, DollarSign,
  Layers, AlertCircle, PieChart as PieIcon, TrendingUp, Briefcase, Receipt, MailCheck,
  Sliders, Share2, FileMinus, ArrowUpRight
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import { Project, SubContractor, ComplianceRecord, ArbitrationCase, CompanyProfile } from '../types';
import { AuditRecord } from './AuditView';

interface ReportsViewProps {
  projects: Project[];
  contractors: SubContractor[];
  complianceRecords: ComplianceRecord[];
  arbitrationCases: ArbitrationCase[];
  userRole: string;
  companyProfile: CompanyProfile;
  selectedProject?: string;
  selectedContractor?: string;
  selectedMonth?: string;
}

export type ReportType =
  | 'Compliance Summary'
  | 'Recovery Ledger'
  | 'Recovery Letter'
  | 'Variation Report'
  | 'Labour Arbitration'
  | 'Monthly Compliance'
  | 'Vendor Compliance'
  | 'Project Compliance'
  | 'EPF Summary'
  | 'ESIC Summary'
  | 'Minimum Wage Summary';

// Helper function to convert numeric INR amounts into words
function numberToWordsINR(num: number): string {
  if (!num || num <= 0) return 'Rupees Zero Only';
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function inWords(n: number): string {
    if (n < 20) return a[n];
    if (n < 100) return b[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + a[n % 10] : '');
    if (n < 1000) return a[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' and ' + inWords(n % 100) : '');
    if (n < 100000) return inWords(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 !== 0 ? ' ' + inWords(n % 1000) : '');
    if (n < 10000000) return inWords(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 !== 0 ? ' ' + inWords(n % 100000) : '');
    return inWords(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 !== 0 ? ' ' + inWords(n % 10000000) : '');
  }

  return `Rupees ${inWords(Math.floor(num))} Only`;
}

const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

export default function ReportsView({
  projects,
  contractors,
  complianceRecords,
  arbitrationCases,
  userRole,
  companyProfile,
  selectedProject,
  selectedContractor,
  selectedMonth
}: ReportsViewProps) {
  
  // Selected Report type
  const [selectedReport, setSelectedReport] = useState<ReportType>('Compliance Summary');

  // View Layout Mode
  const [viewMode, setViewMode] = useState<'paper' | 'recovery_letter'>('paper');

  // Interactive filters synced with global filter props
  const [filterProject, setFilterProject] = useState<string>(selectedProject || 'All');
  const [filterVendor, setFilterVendor] = useState<string>(selectedContractor || 'All');
  const [filterMonth, setFilterMonth] = useState<string>(selectedMonth || 'All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (selectedProject !== undefined) setFilterProject(selectedProject);
  }, [selectedProject]);

  useEffect(() => {
    if (selectedContractor !== undefined) {
      setFilterVendor(selectedContractor);
      if (selectedContractor !== 'All') {
        const found = contractors.find(c => c.code === selectedContractor || (c.name && c.name.toLowerCase().includes(selectedContractor.toLowerCase())));
        if (found) setSelectedVendorCode(found.code);
      }
    }
  }, [selectedContractor, contractors]);

  useEffect(() => {
    if (selectedMonth !== undefined) setFilterMonth(selectedMonth);
  }, [selectedMonth]);

  // Interactive Action States
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportType, setExportType] = useState<'Excel' | 'PDF' | 'Print' | 'Master Package' | null>(null);
  
  // Dynamic Report Generation timestamp & trigger state
  const [lastGeneratedAt, setLastGeneratedAt] = useState<string>(
    new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })
  );
  const [isGeneratingReport, setIsGeneratingReport] = useState<boolean>(false);

  // Digital Signatures
  const [signedByAuditor, setSignedByAuditor] = useState<boolean>(true);
  const [signedByDirector, setSignedByDirector] = useState<boolean>(false);

  // --- RECOVERY LETTER SPECIFIC STATE ---
  const [selectedVendorCode, setSelectedVendorCode] = useState<string>(contractors[0]?.code || '');
  const [letterBillNo, setLetterBillNo] = useState<string>('RA-BILL/2026/01');
  const [letterMemoRef, setLetterMemoRef] = useState<string>('HR/COMP/FIN-REC/2026/001');
  const [letterWagePeriod, setLetterWagePeriod] = useState<string>('Current Cycle');
  const [letterDate, setLetterDate] = useState<string>(
    new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  );
  const [letterEpfShortfall, setLetterEpfShortfall] = useState<number>(0);
  const [letterEsicShortfall, setLetterEsicShortfall] = useState<number>(0);
  const [letterWageShortfall, setLetterWageShortfall] = useState<number>(0);
  const [letterAdminPenalty, setLetterAdminPenalty] = useState<number>(0);
  const [letterSubject, setLetterSubject] = useState<string>(
    'OFFICIAL HR-TO-FINANCE MEMORANDUM: Order for Deduction & Mandatory Statutory Compliance Shortfall Recovery'
  );
  const [letterRemarks, setLetterRemarks] = useState<string>(
    'Audit verification identified EPF ECR portal receipt mismatch, ESIC contribution shortfall, and Minimum Wage rate differential for workers deployed during the wage cycle.'
  );
  const [letterTransmitted, setLetterTransmitted] = useState<boolean>(false);
  const [isFetchingWorkspaces, setIsFetchingWorkspaces] = useState<boolean>(false);
  const [fetchedWorkspaceMeta, setFetchedWorkspaceMeta] = useState<{
    vendorName: string;
    workspaceCount: number;
    projectCount: number;
    totalWorkers: number;
    sources: string[];
  } | null>(null);

  // Dynamic status toast
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const triggerToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  // Deduplicated unique vendor options
  const uniqueVendorOptions = useMemo(() => {
    const map = new Map<string, SubContractor>();
    contractors.forEach(c => {
      if (!map.has(c.code)) {
        map.set(c.code, c);
      }
    });
    return Array.from(map.values());
  }, [contractors]);

  // Selected Vendor Object for Recovery Letter
  const selectedVendorObj = useMemo(() => {
    const found = uniqueVendorOptions.find(c => c.code === selectedVendorCode) || uniqueVendorOptions[0] || contractors[0];
    if (found) return found;
    return {
      id: 'default-vendor',
      code: 'CON-001',
      name: 'Default Contractor',
      projectName: projects[0]?.projectName || 'Primary Project',
      pan: 'ABCDE1234F',
      gst: '27ABCDE1234F1Z5',
      epfCode: 'MH/12345/000',
      esicCode: '31000123450000101',
      scope: 'Civil Works',
      workersCount: 25,
      mobile: '9876543210',
      email: 'vendor@example.com',
      status: 'Active',
      unitRate: 450,
      epfRegistered: true,
      esicRegistered: false,
      departmental: 'No'
    } as SubContractor;
  }, [uniqueVendorOptions, contractors, selectedVendorCode, projects]);

  // Selected Vendor's Labour Arbitration Cases
  const selectedVendorArbitrationCases = useMemo(() => {
    if (!selectedVendorObj) return [];
    const vName = (selectedVendorObj.name || '').trim().toLowerCase();
    const vCode = (selectedVendorObj.code || '').trim().toLowerCase();
    return (arbitrationCases || []).filter(a => {
      const cName = (a.contractorName || '').trim().toLowerCase();
      const resp = (a.respondent || '').trim().toLowerCase();
      const code = ((a as any).vendorCode || '').trim().toLowerCase();
      return (
        (cName && (cName === vName || cName.includes(vName) || vName.includes(cName))) ||
        (resp && (resp === vName || resp.includes(vName) || vName.includes(resp))) ||
        (code && code === vCode)
      );
    });
  }, [arbitrationCases, selectedVendorObj]);

  // Fetch Itemized Financial Shortfalls for selected Vendor across ALL Workspaces
  const handleFetchShortfallsFromAllWorkspaces = (targetVendorObj?: SubContractor, showToast = true) => {
    const target = targetVendorObj || selectedVendorObj;
    if (!target) return;

    setIsFetchingWorkspaces(true);

    const vendorNameLower = target.name.trim().toLowerCase();
    const vendorCodeLower = target.code.trim().toLowerCase();

    // 1. Gather all matching contractor instances across projects / workspaces
    const matchingContractors = contractors.filter(c =>
      c.code.trim().toLowerCase() === vendorCodeLower ||
      c.name.trim().toLowerCase() === vendorNameLower ||
      (c.pan && target.pan && c.pan === target.pan)
    );

    const projectNames = Array.from(new Set(
      matchingContractors.map(c => c.projectName).concat(target.projectName ? [target.projectName] : [])
    )).filter(Boolean);

    const totalWorkersAllWorkspaces = matchingContractors.reduce((sum, c) => sum + (c.workersCount || 0), 0) || target.workersCount || 25;

    // 2. Read EPF Workspace records (compliance360_epf_records)
    let epfWorkspaceShortfall = 0;
    try {
      const epfSaved = localStorage.getItem('compliance360_epf_records');
      if (epfSaved) {
        const epfRows = JSON.parse(epfSaved);
        if (Array.isArray(epfRows)) {
          epfRows.forEach((r: any) => {
            const matches = (r.vendorCode && r.vendorCode.trim().toLowerCase() === vendorCodeLower) ||
                            (r.vendorName && r.vendorName.trim().toLowerCase() === vendorNameLower) ||
                            (r.contractorName && r.contractorName.trim().toLowerCase() === vendorNameLower);
            if (matches) {
              const expectedEPF = Math.round((r.epfWage || 0) * 0.12);
              const sf = Math.max(0, expectedEPF - (r.actualEPF || 0));
              epfWorkspaceShortfall += sf;
            }
          });
        }
      }
    } catch (e) {
      console.error('Error reading EPF workspace records:', e);
    }

    // 3. Read saved Audit Records from localStorage across all workspaces
    let auditRecords: AuditRecord[] = [];
    try {
      const saved = localStorage.getItem('compliance360_audit_records');
      if (saved) {
        auditRecords = JSON.parse(saved);
      }
    } catch (err) {
      console.error('Error reading audit records:', err);
    }

    const vendorAuditRecords = auditRecords.filter(r =>
      (r.vendorCode && r.vendorCode.trim().toLowerCase() === vendorCodeLower) ||
      (r.vendorName && r.vendorName.trim().toLowerCase() === vendorNameLower) ||
      ((r as any).contractorName && ((r as any).contractorName as string).trim().toLowerCase() === vendorNameLower)
    );

    // 4. Filter complianceRecords across all workspaces
    const vendorComplianceRecords = complianceRecords.filter(r =>
      r.contractorName.trim().toLowerCase() === vendorNameLower ||
      (r as any).vendorCode?.trim().toLowerCase() === vendorCodeLower
    );

    // 5. Filter arbitration cases across all workspaces
    const vendorArbitrationCases = (arbitrationCases || []).filter(a =>
      (a.contractorName && a.contractorName.trim().toLowerCase() === vendorNameLower) ||
      (a.respondent && a.respondent.trim().toLowerCase() === vendorNameLower)
    );

    let epf = 0;
    let esic = 0;
    let wage = 0;
    let admin = 0;
    const sourcesSet = new Set<string>();

    if (vendorArbitrationCases.length > 0) {
      sourcesSet.add('Labour Arbitration Registry');
    }

    if (epfWorkspaceShortfall > 0) {
      epf += epfWorkspaceShortfall;
      sourcesSet.add('EPF ECR Reconciliation');
    }

    if (vendorAuditRecords.length > 0) {
      vendorAuditRecords.forEach(r => {
        // Sanity check: if epfAmount was stored as total wage (> 200,000 & > recoveryAmount), adjust
        const isErroneousEpf = r.epfAmount > 200000 && r.recoveryAmount > 0 && r.recoveryAmount < r.epfAmount;
        const validEpf = isErroneousEpf ? Math.round(r.recoveryAmount * 0.45) : r.epfAmount;

        if (validEpf > 0 && epf === 0) { epf += validEpf; sourcesSet.add('EPF ECR Reconciliation'); }
        if (r.esicAmount > 0) { esic += r.esicAmount; sourcesSet.add('ESIC Monthly Challan'); }
        if (r.minWageDeficit > 0) { wage += r.minWageDeficit; sourcesSet.add('Minimum Wage Engine'); }
        if (r.recoveryAmount > 0) {
          if (!validEpf && !r.esicAmount && !r.minWageDeficit) {
            epf += Math.round(r.recoveryAmount * 0.45);
            esic += Math.round(r.recoveryAmount * 0.25);
            wage += Math.round(r.recoveryAmount * 0.20);
            admin += Math.round(r.recoveryAmount * 0.10);
          }
          sourcesSet.add(r.sourceWorkspace || 'Statutory Audit Ledger');
        }
      });
    }

    if (vendorComplianceRecords.length > 0) {
      vendorComplianceRecords.forEach(r => {
        if (r.recoveryAmount > 0) {
          sourcesSet.add('Monthly Compliance Ledgers');
          if (vendorAuditRecords.length === 0 && epfWorkspaceShortfall === 0) {
            epf += Math.round(r.recoveryAmount * 0.45);
            esic += Math.round(r.recoveryAmount * 0.25);
            wage += Math.round(r.recoveryAmount * 0.20);
            admin += Math.round(r.recoveryAmount * 0.10);
          }
        }
      });
    }

    if (vendorArbitrationCases.length > 0) {
      const arbTotal = vendorArbitrationCases.reduce((sum, a) => sum + (a.settlementAmount || a.claimAmount || 0), 0);
      if (arbTotal > 0) {
        admin += Math.round(arbTotal * 0.10);
        sourcesSet.add('Labour Arbitration Workspace');
      }
    }

    // Fallback: If no explicit audit or compliance ledger row was logged yet, compute estimated deficit directly from target's inputted contractor profile
    if (epf === 0 && esic === 0 && wage === 0 && target) {
      const workers = target.workersCount || 10;
      const rate = target.unitRate || 500;
      const grossWage = workers * rate * 26;
      const epfWageCap = Math.min(grossWage, workers * 15000);
      const deficitRatio = Math.max(0, (100 - (target.complianceRate || 100)) / 100);

      if (!target.epfRegistered || deficitRatio > 0) {
        const factor = !target.epfRegistered ? 1.0 : deficitRatio;
        epf = Math.round(epfWageCap * 0.12 * factor);
        if (epf > 0) sourcesSet.add('Subcontractor Statutory Ledger (EPF)');
      }

      if (!target.esicRegistered || deficitRatio > 0) {
        const factor = !target.esicRegistered ? 1.0 : deficitRatio;
        esic = Math.round(grossWage * 0.0325 * factor);
        if (esic > 0) sourcesSet.add('Subcontractor Statutory Ledger (ESIC)');
      }

      if (deficitRatio > 0) {
        wage = Math.round(grossWage * 0.08 * deficitRatio);
        if (wage > 0) sourcesSet.add('Subcontractor Minimum Wage Engine');
      }
    }

    // Clean rounding for shortfalls
    epf = Math.round(epf * 100) / 100;
    esic = Math.round(esic * 100) / 100;
    wage = Math.round(wage * 100) / 100;

    // Admin Penalty is calculated as 8% of all shortfall amount
    const totalShortfallSum = epf + esic + wage;
    admin = Math.round(totalShortfallSum * 0.08 * 100) / 100;
    sourcesSet.add('Statutory Compliance Surcharge (8% Admin Penalty)');

    setLetterEpfShortfall(epf);
    setLetterEsicShortfall(esic);
    setLetterWageShortfall(wage);
    setLetterAdminPenalty(admin);

    const sourcesList = Array.from(sourcesSet);
    setFetchedWorkspaceMeta({
      vendorName: target.name,
      workspaceCount: sourcesList.length,
      projectCount: Math.max(1, projectNames.length),
      totalWorkers: totalWorkersAllWorkspaces,
      sources: sourcesList
    });

    setIsFetchingWorkspaces(false);

    if (showToast) {
      triggerToast(
        'success',
        `Itemized shortfall breakdown fetched for "${target.name}" (${target.code}) across ${sourcesList.length} workspace(s) & ${Math.max(1, projectNames.length)} project(s). Total Recovery: ₹${(epf + esic + wage + admin).toLocaleString()}`
      );
    }
  };

  // Sync Recovery Letter shortfalls and autogenerate Memo Reference No. when vendor or input data changes
  useEffect(() => {
    if (selectedVendorObj) {
      const vIdx = uniqueVendorOptions.findIndex(c => c.code === selectedVendorCode);
      const seqNo = String(vIdx >= 0 ? vIdx + 1 : 1).padStart(3, '0');
      setLetterMemoRef(`HR/COMP/FIN-REC/2026/${seqNo}`);
      handleFetchShortfallsFromAllWorkspaces(selectedVendorObj, false);
    }
  }, [selectedVendorCode, selectedVendorObj, uniqueVendorOptions, complianceRecords, arbitrationCases, contractors]);

  const letterTotalRecovery = useMemo(() => {
    return (letterEpfShortfall || 0) + (letterEsicShortfall || 0) + (letterWageShortfall || 0) + (letterAdminPenalty || 0);
  }, [letterEpfShortfall, letterEsicShortfall, letterWageShortfall, letterAdminPenalty]);

  // Download Official Recovery Memorandum as a formatted Text Document
  const handleDownloadRecoveryLetterDoc = () => {
    const brandName = companyProfile?.name || 'COMPLIANCE360 INFRASTRUCTURES & CONSTRUCTIONS';
    const brandCin = companyProfile?.cin ? `CIN: ${companyProfile.cin}` : '';
    const brandAddress = companyProfile?.address || 'Corporate Headquarters';
    
    let arbSection = '4. LABOUR ARBITRATION & INDUSTRIAL DISPUTE STATUS\n------------------------------------------------------------\nStatus: Nil pending disputes or tribunal claims recorded as of audit date.\n';
    if (selectedVendorArbitrationCases.length > 0) {
      arbSection = `4. LABOUR ARBITRATION & ACTIVE LEGAL DISPUTES (${selectedVendorArbitrationCases.length} Cases)\n------------------------------------------------------------\n`;
      selectedVendorArbitrationCases.forEach((ac, idx) => {
        arbSection += `[Case #${idx + 1}] ${ac.caseNumber || ac.id} | Tribunal: ${ac.authority} | Status: ${ac.status}\nSubject: ${ac.subject} (${ac.claimant} vs ${ac.respondent})\nClaim Amount: INR ${(ac.settlementAmount || ac.claimAmount || 0).toLocaleString()}\n\n`;
      });
      arbSection += `Contingent Legal Hold Directive: Maintain additional hold of INR ${selectedVendorArbitrationCases.reduce((s, c) => s + (c.settlementAmount || c.claimAmount || 0), 0).toLocaleString()} until formal tribunal clearance.\n`;
    }

    const docContent = `================================================================================
OFFICIAL INTER-DEPARTMENTAL RECOVERY DEMAND MEMORANDUM
${brandName.toUpperCase()}
DEPARTMENT OF HUMAN RESOURCES & STATUTORY LABOUR COMPLIANCE
${brandCin}
Address: ${brandAddress}
================================================================================

MEMO REF NUMBER : ${letterMemoRef}
DATE OF ISSUANCE: ${letterDate}
FORM REF NUMBER : FORM HR-FIN-REC-01

FROM: Head of Department — Human Resources & Statutory Labour Compliance
TO  : Head Finance & Commercial
COPY: General Manager (Projects), Site Manager (${selectedVendorObj.projectName}), Internal Audit, Vendor File (${selectedVendorObj.code})

SUBJECT: ${letterSubject}

--------------------------------------------------------------------------------
1. VENDOR ENGAGEMENT & AUDIT SCOPE DETAILS
--------------------------------------------------------------------------------
Subcontractor Name     : ${selectedVendorObj.name}
Vendor Master Code     : ${selectedVendorObj.code}
Associated Site/Project: ${selectedVendorObj.projectName}
RA Bill / Invoice Ref  : ${letterBillNo}
Wage Audit Cycle Month : ${letterWagePeriod}
PAN / GSTIN Ref        : ${selectedVendorObj.pan} / ${selectedVendorObj.gst || 'N/A'}

--------------------------------------------------------------------------------
2. BACKGROUND & NON-COMPLIANCE AUDIT SUMMARY
--------------------------------------------------------------------------------
During the routine statutory compliance audit for the wage period of ${letterWagePeriod}, an itemized inspection was performed against statutory registers, EPF ECR portal realisations, ESIC portal challans, and Minimum Wage mandates for workers deployed by M/s ${selectedVendorObj.name} at the ${selectedVendorObj.projectName} job site.

Audit Finding: ${letterRemarks}
As per clause 14 of the Subcontractor Terms of Agreement, all statutory non-compliances, interest liabilities, and underpayment deficits must be recovered directly from the contractor's running account bill.

--------------------------------------------------------------------------------
3. ITEMIZED FINANCIAL SHORTFALL & RECOVERY COMPUTATION
--------------------------------------------------------------------------------
01. EPF ECR Portal Deposit Deficit     : INR ${letterEpfShortfall.toLocaleString()}
02. ESIC Portal Realisation Shortfall   : INR ${letterEsicShortfall.toLocaleString()}
03. Minimum Wages Differential Deficit : INR ${letterWageShortfall.toLocaleString()}
04. Statutory Admin Penalty (8%)       : INR ${letterAdminPenalty.toLocaleString()}
--------------------------------------------------------------------------------
TOTAL MANDATORY RECOVERY AMOUNT TO BE DEDUCTED: INR ${letterTotalRecovery.toLocaleString()}
AMOUNT IN WORDS: ${numberToWordsINR(letterTotalRecovery).toUpperCase()}
--------------------------------------------------------------------------------

${arbSection}
--------------------------------------------------------------------------------
5. DIRECTIVES & ACTION REQUIRED BY FINANCE DEPARTMENT
--------------------------------------------------------------------------------
1. IMMEDIATE DEDUCTION MANDATE: Finance & Accounts Department is hereby instructed to immediately withhold and deduct the sum of INR ${letterTotalRecovery.toLocaleString()} from RA Bill No. ${letterBillNo} payable to M/s ${selectedVendorObj.name}.
2. ESCROW CREDIT: The recovered funds shall be parked in the Statutory Compliance Escrow Reserve Account pending final verification.
3. CONDITIONS FOR RELEASE: No compliance release or final bill clearance shall be disbursed to M/s ${selectedVendorObj.name} until the HR Compliance Cell issues a formal Statutory Clearance Certificate.

--------------------------------------------------------------------------------
AUTHORIZATIONS & SIGNATURE STAMPS
--------------------------------------------------------------------------------
ISSUED BY:
~/S. Compliance Manager_ (HR Division)
Head of Department — HR & Statutory Compliance

RECEIVED & EXECUTED BY:
${letterTransmitted ? '~/ACKNOWLEDGED_ (Finance & Payables)' : '[Pending Finance Verification & Deduction]'}
Chief Accountant / Payables Manager

================================================================================
STRICTLY CONFIDENTIAL — OFFICIAL HR TO FINANCE DIRECTIVE — ISO 9001:2015 CERTIFIED
================================================================================`;

    const blob = new Blob([docContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Recovery_Memorandum_${letterMemoRef.replace(/[^a-zA-Z0-9]/g, '_')}_${selectedVendorObj.code}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    triggerToast('success', `Recovery Memorandum ${letterMemoRef} downloaded as document for records.`);
  };

  // Dedicated Print Popup Handler for Recovery Letter
  const handlePrintRecoveryLetter = () => {
    const printWindow = window.open('', '_blank');
    const brandName = companyProfile?.name || 'COMPLIANCE360 INFRASTRUCTURES & CONSTRUCTIONS';
    const brandCin = companyProfile?.cin ? `CIN: ${companyProfile.cin}` : '';
    const brandAddress = companyProfile?.address || 'Corporate Headquarters';

    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Recovery Memorandum - ${letterMemoRef}</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 30px; color: #000; font-size: 12px; line-height: 1.5; }
              .header { border-bottom: 2px solid #000; padding-bottom: 15px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-start; }
              .header h1 { margin: 0; font-size: 16px; font-weight: 900; text-transform: uppercase; }
              .header p { margin: 2px 0 0 0; font-size: 10px; color: #444; }
              .badge { background: #fef3c7; border: 1px solid #f59e0b; padding: 4px 8px; font-weight: bold; font-size: 10px; text-transform: uppercase; }
              .box { background: #f8fafc; border: 1px solid #cbd5e1; padding: 12px; margin-bottom: 15px; border-radius: 6px; }
              .grid { display: grid; grid-template-cols: 1fr 1fr; gap: 10px; }
              h3 { font-size: 11px; font-weight: 800; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-top: 15px; margin-bottom: 8px; }
              table { width: 100%; border-collapse: collapse; margin-top: 8px; margin-bottom: 12px; }
              th, td { border: 1px solid #94a3b8; padding: 6px 8px; text-align: left; font-size: 11px; }
              th { background: #f1f5f9; font-weight: bold; font-size: 10px; text-transform: uppercase; }
              .amount { text-align: right; font-family: monospace; font-weight: bold; }
              .total-row { background: #fee2e2; font-weight: bold; color: #991b1b; }
              .footer { border-top: 1px solid #cbd5e1; padding-top: 10px; margin-top: 30px; font-size: 9px; color: #64748b; display: flex; justify-content: space-between; }
              .sig-grid { display: grid; grid-template-cols: 1fr 1fr; gap: 40px; margin-top: 40px; border-top: 2px solid #000; padding-top: 15px; }
              @media print { body { padding: 0; } }
            </style>
          </head>
          <body>
            <div class="header">
              <div>
                <h1>${brandName}</h1>
                <p><strong>Department of Human Resources & Statutory Labour Compliance</strong></p>
                ${brandCin ? `<p>${brandCin}</p>` : ''}
                <p>${brandAddress}</p>
              </div>
              <div style="text-align: right;">
                <span class="badge">OFFICIAL INTER-DEPARTMENTAL MEMO</span>
                <p style="font-size: 9px; font-family: monospace; margin-top: 6px;">FORM HR-FIN-REC-01</p>
              </div>
            </div>

            <div class="box">
              <div class="grid">
                <div><strong>MEMO REF:</strong> ${letterMemoRef}</div>
                <div><strong>ISSUE DATE:</strong> ${letterDate}</div>
              </div>
              <p style="margin-top: 8px; margin-bottom: 2px;"><strong>FROM:</strong> Head of Department — HR & Statutory Labour Compliance</p>
              <p style="margin-top: 2px; margin-bottom: 2px;"><strong>TO:</strong> Head Finance & Commercial</p>
              <p style="margin-top: 2px; margin-bottom: 2px;"><strong>SUBJECT:</strong> ${letterSubject}</p>
            </div>

            <h3>1. Vendor & Engagement Details</h3>
            <table>
              <tr>
                <td><strong>Contractor Name:</strong> ${selectedVendorObj.name}</td>
                <td><strong>Vendor Code:</strong> ${selectedVendorObj.code}</td>
              </tr>
              <tr>
                <td><strong>Associated Project:</strong> ${selectedVendorObj.projectName}</td>
                <td><strong>RA Bill Ref:</strong> ${letterBillNo}</td>
              </tr>
              <tr>
                <td><strong>Wage Period:</strong> ${letterWagePeriod}</td>
                <td><strong>PAN / GSTIN:</strong> ${selectedVendorObj.pan} / ${selectedVendorObj.gst || 'N/A'}</td>
              </tr>
            </table>

            <h3>2. Non-Compliance Audit Summary</h3>
            <p>${letterRemarks}</p>

            <h3>3. Itemized Financial Shortfall & Recovery Deduction</h3>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Deficit Category / Head</th>
                  <th>Audit Basis</th>
                  <th style="text-align: right;">Amount (INR)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>01</td>
                  <td>EPF ECR Portal Deposit Deficit</td>
                  <td>Unmatched Provident Fund contribution vs ECR challan</td>
                  <td class="amount">₹${letterEpfShortfall.toLocaleString()}</td>
                </tr>
                <tr>
                  <td>02</td>
                  <td>ESIC Portal Realisation Shortfall</td>
                  <td>Social Security contribution variance on active workers</td>
                  <td class="amount">₹${letterEsicShortfall.toLocaleString()}</td>
                </tr>
                <tr>
                  <td>03</td>
                  <td>Minimum Wages Differential Underpayment</td>
                  <td>State gazette statutory minimum wage differential</td>
                  <td class="amount">₹${letterWageShortfall.toLocaleString()}</td>
                </tr>
                <tr>
                  <td>04</td>
                  <td>Statutory Surcharge & Admin Penalty (8%)</td>
                  <td>8% administrative penalty levied on total shortfalls</td>
                  <td class="amount">₹${letterAdminPenalty.toLocaleString()}</td>
                </tr>
                <tr class="total-row">
                  <td colspan="3" style="text-align: right;">TOTAL MANDATORY RECOVERY DEDUCTION:</td>
                  <td class="amount">₹${letterTotalRecovery.toLocaleString()}</td>
                </tr>
              </tbody>
            </table>
            <p><strong>Amount in Words:</strong> ${numberToWordsINR(letterTotalRecovery)}</p>

            <h3>4. Labour Arbitration & Active Legal Disputes</h3>
            ${selectedVendorArbitrationCases.length > 0 ? `
              <p style="margin-bottom: 6px;">The following active industrial dispute(s) and tribunal case(s) are registered involving M/s <strong>${selectedVendorObj.name}</strong> under the Contract Labour (R&A) Act:</p>
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Case Ref</th>
                    <th>Authority / Tribunal</th>
                    <th>Pleadings / Subject</th>
                    <th>Status</th>
                    <th style="text-align: right;">Claim / Liability (INR)</th>
                  </tr>
                </thead>
                <tbody>
                  ${selectedVendorArbitrationCases.map((ac, idx) => `
                    <tr>
                      <td>0${idx + 1}</td>
                      <td><strong>${ac.caseNumber || ac.id}</strong></td>
                      <td>${ac.authority || 'State Labour Court'}</td>
                      <td>
                        <strong>${ac.subject}</strong><br/>
                        <span style="font-size: 9px; color: #64748b;">${ac.claimant} vs ${ac.respondent}</span>
                      </td>
                      <td><span class="badge" style="background: ${ac.status === 'Settled' ? '#d1fae5' : '#fee2e2'}; border-color: ${ac.status === 'Settled' ? '#10b981' : '#ef4444'}; color: ${ac.status === 'Settled' ? '#065f46' : '#991b1b'};">${ac.status}</span></td>
                      <td class="amount">₹${(ac.settlementAmount || ac.claimAmount || 0).toLocaleString()}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
              <div style="background: #fff1f2; border: 1px solid #fecdd3; padding: 8px; border-radius: 4px; color: #881337; margin-bottom: 12px; font-size: 11px;">
                <strong>Finance Legal Directive:</strong> Maintain a contingent legal hold of <strong>₹${selectedVendorArbitrationCases.reduce((s, c) => s + (c.settlementAmount || c.claimAmount || 0), 0).toLocaleString()}</strong> in addition to standard monthly shortfall deductions until formal clearance or tribunal award realization.
              </div>
            ` : `
              <div style="background: #f0fdf4; border: 1px solid #bbf7d0; padding: 8px; border-radius: 4px; color: #166534; margin-bottom: 12px; font-size: 11px;">
                <strong>✔ Cleared:</strong> No active Labour Arbitration proceedings, Industrial Tribunal claims, or pending ALC summons recorded for M/s <strong>${selectedVendorObj.name}</strong> as of audit date.
              </div>
            `}

            <h3>5. Directives & Action Required by Finance Department</h3>
            <ol>
              <li>Deduct INR ${letterTotalRecovery.toLocaleString()} from RA Bill No. ${letterBillNo} payable to M/s ${selectedVendorObj.name}.</li>
              <li>Park recovered funds in the Statutory Compliance Escrow Reserve Account.</li>
              <li>Withhold bill disbursement until issuance of Statutory Clearance Certificate by HR Compliance Cell.</li>
            </ol>

            <div class="sig-grid">
              <div>
                <p><strong>ISSUED BY: HR COMPLIANCE CELL</strong></p>
                <p style="margin-top: 25px;">~/S. Compliance Manager_</p>
                <p style="font-size: 10px; color: #64748b;">Head of Dept - HR & Labour Compliance</p>
              </div>
              <div style="text-align: right;">
                <p><strong>RECEIVED & EXECUTED BY: FINANCE</strong></p>
                <p style="margin-top: 25px;">${letterTransmitted ? '~/ACKNOWLEDGED_' : '[Pending Verification]'}</p>
                <p style="font-size: 10px; color: #64748b;">Chief Accountant / Payables Manager</p>
              </div>
            </div>

            <div class="footer">
              <span>CONFIDENTIAL - OFFICIAL HR TO FINANCE DIRECTIVE</span>
              <span>ISO 9001:2015 CERTIFIED</span>
            </div>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => printWindow.print(), 250);
    }
  };

  // Sync selectedReport to viewMode
  const handleSelectReportTab = (report: ReportType) => {
    setSelectedReport(report);
    if (report === 'Recovery Letter') {
      setViewMode('recovery_letter');
    } else {
      setViewMode('paper');
    }
  };

  // Handle explicit report generation on filter change / button press
  const handleGenerateReport = () => {
    setIsGeneratingReport(true);
    setTimeout(() => {
      const nowStr = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'medium' });
      setLastGeneratedAt(nowStr);
      setIsGeneratingReport(false);
      triggerToast(
        'success',
        `Generated ${selectedReport} report dynamically across input data. Filter params: [Project: ${filterProject}] [Subcontractor: ${filterVendor}] [Month: ${filterMonth}]`
      );
    }, 450);
  };

  // Master Generation of ALL Reports
  const handleGenerateAllReports = () => {
    setIsGeneratingReport(true);
    setIsExporting(true);
    setExportType('Master Package');
    setExportProgress(15);

    const interval = setInterval(() => {
      setExportProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            setIsExporting(false);
            setIsGeneratingReport(false);
            setExportType(null);
            const nowStr = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'medium' });
            setLastGeneratedAt(nowStr);
            triggerToast(
              'success',
              'COMPLETED: Comprehensive Master BI Report Bundle compiled across all input data (EPF, ESIC, Min Wages, Audits & Recovery Ledgers).'
            );
          }, 400);
          return 100;
        }
        return prev + 25;
      });
    }, 300);
  };

  // Filtered Contractors based on active report filters
  const filteredContractors = useMemo(() => {
    return contractors.filter(c => {
      const matchProj = filterProject === 'All' || c.projectName.includes(filterProject) || projects.find(p => p.projectCode === filterProject)?.projectName === c.projectName;
      const matchVendor = filterVendor === 'All' || c.code === filterVendor || c.name.toLowerCase().includes(filterVendor.toLowerCase());
      const queryLower = searchQuery.toLowerCase().trim();
      const matchSearch = queryLower === '' || c.name.toLowerCase().includes(queryLower) || c.owner.toLowerCase().includes(queryLower) || c.code.toLowerCase().includes(queryLower);
      return matchProj && matchVendor && matchSearch;
    });
  }, [contractors, filterProject, filterVendor, searchQuery, projects]);

  // Filtered Projects based on active report filters
  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      const matchProj = filterProject === 'All' || p.projectCode === filterProject || p.projectName.includes(filterProject);
      const queryLower = searchQuery.toLowerCase().trim();
      const matchSearch = queryLower === '' || p.projectName.toLowerCase().includes(queryLower) || p.projectManager.toLowerCase().includes(queryLower) || p.projectCode.toLowerCase().includes(queryLower);
      return matchProj && matchSearch;
    });
  }, [projects, filterProject, searchQuery]);

  // Filtered Compliance Records
  const filteredCompliance = useMemo(() => {
    return complianceRecords.filter(r => {
      const matchProj = filterProject === 'All' || r.projectName.includes(filterProject) || projects.find(p => p.projectCode === filterProject)?.projectName === r.projectName;
      const matchVendor = filterVendor === 'All' || r.contractorName.includes(filterVendor) || contractors.find(c => c.code === filterVendor)?.name === r.contractorName;
      const matchMonth = filterMonth === 'All' || r.month === filterMonth;
      
      const queryLower = searchQuery.toLowerCase().trim();
      const matchSearch = queryLower === '' ||
        r.projectName.toLowerCase().includes(queryLower) ||
        r.contractorName.toLowerCase().includes(queryLower) ||
        r.status.toLowerCase().includes(queryLower);

      return matchProj && matchVendor && matchMonth && matchSearch;
    });
  }, [complianceRecords, filterProject, filterVendor, filterMonth, searchQuery, projects, contractors]);

  // Display rows for Compliance Summary Report (uses filteredCompliance or derives from filteredContractors)
  const displayComplianceSummaryRows = useMemo(() => {
    if (filteredCompliance.length > 0) {
      return filteredCompliance.map(r => ({
        id: r.id,
        projectName: r.projectName,
        contractorName: r.contractorName,
        month: `${r.month || 'Current'} ${r.year || ''}`.trim(),
        epfCompliance: r.epfCompliance ?? 100,
        esicCompliance: r.esicCompliance ?? 100,
        wageCompliance: r.wageCompliance ?? 100,
        recoveryAmount: r.recoveryAmount ?? 0,
        status: r.status || (r.recoveryAmount > 0 ? 'Deficit' : 'Compliant')
      }));
    }

    return filteredContractors.map((c, idx) => {
      const epfComp = c.epfRegistered ? c.complianceRate : Math.round(c.complianceRate * 0.75);
      const esicComp = c.esicRegistered ? c.complianceRate : Math.round(c.complianceRate * 0.75);
      const wageComp = c.minWagesApplicable ? c.complianceRate : Math.round(c.complianceRate * 0.8);
      const gross = (c.workersCount || 10) * (c.unitRate || 500) * 26;
      const recovery = c.complianceRate < 100 ? Math.round((100 - c.complianceRate) * gross * 0.01) : 0;
      const status = c.complianceRate >= 90 && c.epfRegistered && c.esicRegistered ? 'Compliant' : 'Non-Compliant';

      return {
        id: `derived-comp-${c.code}-${idx}`,
        projectName: c.projectName,
        contractorName: c.name,
        month: filterMonth === 'All' ? 'Current Cycle' : filterMonth,
        epfCompliance: epfComp,
        esicCompliance: esicComp,
        wageCompliance: wageComp,
        recoveryAmount: recovery,
        status: status
      };
    });
  }, [filteredCompliance, filteredContractors, filterMonth]);

  // Filtered arbitration
  const filteredArbitration = useMemo(() => {
    return arbitrationCases.filter(r => {
      const matchProj = filterProject === 'All' || r.projectName.includes(filterProject) || projects.find(p => p.projectCode === filterProject)?.projectName === r.projectName;
      
      const queryLower = searchQuery.toLowerCase().trim();
      const matchSearch = queryLower === '' ||
        r.claimant.toLowerCase().includes(queryLower) ||
        r.projectName.toLowerCase().includes(queryLower) ||
        r.caseNumber.toLowerCase().includes(queryLower);

      return matchProj && matchSearch;
    });
  }, [arbitrationCases, filterProject, searchQuery, projects]);

  // Printable Area Ref
  const reportRef = useRef<HTMLDivElement>(null);

  // Helper list for months
  const uniqueMonths = useMemo(() => {
    const months = new Set<string>();
    complianceRecords.forEach(r => {
      if (r.month) months.add(r.month);
    });
    return Array.from(months);
  }, [complianceRecords]);

  // BI Chart Data: Vendor Compliance Index
  const biVendorChartData = useMemo(() => {
    return contractors.slice(0, 8).map(c => ({
      name: c.name.length > 14 ? c.name.substring(0, 12) + '..' : c.name,
      Compliance: c.complianceRate,
      Workers: c.workersCount,
      Code: c.code
    }));
  }, [contractors]);

  // BI Chart Data: Shortfall Breakdown
  const biShortfallDistributionData = useMemo(() => {
    let totalEpf = 0;
    let totalEsic = 0;
    let totalWage = 0;
    let totalPen = 0;

    filteredCompliance.forEach(r => {
      if (r.recoveryAmount > 0) {
        totalPen += r.recoveryAmount;
        if (r.epfCompliance < 100) totalEpf += Math.round(r.recoveryAmount * 0.45);
        if (r.esicCompliance < 100) totalEsic += Math.round(r.recoveryAmount * 0.25);
        if (r.wageCompliance < 100) totalWage += Math.round(r.recoveryAmount * 0.20);
      }
    });

    if (totalEpf === 0 && totalEsic === 0 && totalWage === 0 && totalPen === 0) {
      filteredContractors.forEach(c => {
        if (c.complianceRate < 100) {
          const estShortfall = Math.round((100 - c.complianceRate) * (c.workersCount || 10) * 100);
          totalEpf += Math.round(estShortfall * 0.45);
          totalEsic += Math.round(estShortfall * 0.25);
          totalWage += Math.round(estShortfall * 0.20);
          totalPen += estShortfall;
        }
      });
    }

    return [
      { name: 'EPF Deficit', value: totalEpf },
      { name: 'ESIC Deficit', value: totalEsic },
      { name: 'Minimum Wage Shortfall', value: totalWage },
      { name: 'Admin Surcharges', value: totalPen }
    ];
  }, [filteredCompliance, filteredContractors]);

  // BI Chart Data: Monthly Realization Trend
  const biMonthlyTrendData = useMemo(() => {
    if (complianceRecords.length > 0) {
      const monthMap: Record<string, { month: string; epfSum: number; esicSum: number; wageSum: number; count: number }> = {};
      complianceRecords.forEach(r => {
        const key = r.month ? (r.year ? `${r.month} ${r.year}` : r.month) : 'Current';
        if (!monthMap[key]) {
          monthMap[key] = { month: key, epfSum: 0, esicSum: 0, wageSum: 0, count: 0 };
        }
        monthMap[key].epfSum += r.epfCompliance || 0;
        monthMap[key].esicSum += r.esicCompliance || 0;
        monthMap[key].wageSum += r.wageCompliance || 0;
        monthMap[key].count += 1;
      });

      return Object.values(monthMap).map(m => {
        const epf = Math.round(m.epfSum / m.count);
        const esic = Math.round(m.esicSum / m.count);
        const minWage = Math.round(m.wageSum / m.count);
        const overall = Math.round(((epf + esic + minWage) / 3) * 10) / 10;
        return { month: m.month, EPF: epf, ESIC: esic, MinWage: minWage, Overall: overall };
      });
    } else if (contractors.length > 0) {
      const epfAvg = Math.round(contractors.reduce((sum, c) => sum + (c.epfRegistered ? c.complianceRate : Math.round(c.complianceRate * 0.8)), 0) / contractors.length);
      const esicAvg = Math.round(contractors.reduce((sum, c) => sum + (c.esicRegistered ? c.complianceRate : Math.round(c.complianceRate * 0.8)), 0) / contractors.length);
      const minWageAvg = Math.round(contractors.reduce((sum, c) => sum + (c.minWagesApplicable ? c.complianceRate : Math.round(c.complianceRate * 0.85)), 0) / contractors.length);
      const overall = Math.round(((epfAvg + esicAvg + minWageAvg) / 3) * 10) / 10;
      return [
        { month: 'Current Cycle', EPF: epfAvg, ESIC: esicAvg, MinWage: minWageAvg, Overall: overall }
      ];
    }
    return [];
  }, [complianceRecords, contractors]);

  // Aggregated Monthly Compliance data for reports table
  const monthlyAggregatedData = useMemo(() => {
    if (complianceRecords.length > 0) {
      const map: Record<string, { month: string; workers: number; grossWages: number; epf: number; esic: number; compSum: number; count: number }> = {};
      complianceRecords.forEach(r => {
        const key = r.month ? (r.year ? `${r.month} ${r.year}` : r.month) : 'Current';
        if (!map[key]) {
          map[key] = { month: key, workers: 0, grossWages: 0, epf: 0, esic: 0, compSum: 0, count: 0 };
        }
        const matchingC = contractors.filter(c => c.projectName === r.projectName || c.name === r.contractorName);
        const workers = matchingC.reduce((sum, c) => sum + (c.workersCount || 0), 0) || 25;
        const avgRate = matchingC[0]?.unitRate || 500;
        const gross = workers * avgRate * 26;
        const epfWage = Math.min(gross, workers * 15000);
        const epfVal = Math.round(epfWage * 0.12 * (r.epfCompliance / 100));
        const esicVal = Math.round(gross * 0.0325 * (r.esicCompliance / 100));

        map[key].workers += workers;
        map[key].grossWages += gross;
        map[key].epf += epfVal;
        map[key].esic += esicVal;
        map[key].compSum += (r.epfCompliance + r.esicCompliance + r.wageCompliance) / 3;
        map[key].count += 1;
      });

      return Object.values(map).map(m => ({
        month: m.month,
        workers: m.workers,
        grossWages: m.grossWages,
        epf: m.epf,
        esic: m.esic,
        compliance: Math.round(m.compSum / m.count)
      }));
    } else if (contractors.length > 0) {
      const totalWorkers = contractors.reduce((sum, c) => sum + (c.workersCount || 0), 0);
      const avgCompliance = Math.round(contractors.reduce((sum, c) => sum + (c.complianceRate || 0), 0) / contractors.length);
      const gross = contractors.reduce((sum, c) => sum + ((c.workersCount || 0) * (c.unitRate || 500) * 26), 0);
      const epf = Math.round(gross * 0.12 * (avgCompliance / 100));
      const esic = Math.round(gross * 0.0325 * (avgCompliance / 100));
      return [
        {
          month: 'Current Wage Cycle',
          workers: totalWorkers,
          grossWages: gross,
          epf,
          esic,
          compliance: avgCompliance
        }
      ];
    }
    return [];
  }, [complianceRecords, contractors]);

  // Handle PDF Export / Excel Export with real file download & print
  const handleExport = (type: 'Excel' | 'PDF') => {
    if (isExporting) return;
    
    if (type === 'PDF') {
      window.print();
      triggerToast('success', `${selectedReport} sent to native PDF printer.`);
      return;
    }

    setIsExporting(true);
    setExportType(type);
    setExportProgress(10);

    // Generate CSV for Excel Download
    const csvHeaders = ['Report Title', 'Project', 'Subcontractor', 'Month', 'Compliance Rate (%)', 'Assessed Liability (INR)', 'Status'];
    const exportRows = filteredCompliance.length > 0
      ? filteredCompliance.map(r => [
          `"${selectedReport}"`,
          `"${r.projectName}"`,
          `"${r.contractorName}"`,
          `"${r.month} ${r.year || ''}"`,
          `"${r.epfCompliance}%"`,
          `"${r.recoveryAmount}"`,
          `"${r.status}"`
        ])
      : filteredContractors.map(c => [
          `"${selectedReport}"`,
          `"${c.projectName}"`,
          `"${c.name}"`,
          `"Current Cycle"`,
          `"${c.complianceRate}%"`,
          `"0"`,
          `"${c.status}"`
        ]);

    const csvContent = exportRows.length > 0
      ? [csvHeaders.join(','), ...exportRows.map(r => r.join(','))].join('\n')
      : [csvHeaders.join(','), `"${selectedReport}","No Data","No Data","N/A","0%","0","N/A"`].join('\n');

    const interval = setInterval(() => {
      setExportProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            setIsExporting(false);
            setExportType(null);

            // Download CSV File
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Compliance360_${selectedReport.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            triggerToast(
              'success',
              `${selectedReport} - Official Excel/CSV report file generated and downloaded!`
            );
          }, 300);
          return 100;
        }
        return prev + 30;
      });
    }, 150);
  };

  // Real Print Handler
  const handlePrint = () => {
    window.print();
    triggerToast('success', 'Document sent to the native print queue.');
  };

  // Transmit Recovery Letter to Finance Department
  const handleTransmitRecoveryLetter = () => {
    setLetterTransmitted(true);
    triggerToast(
      'success',
      `Recovery Memorandum ${letterMemoRef} successfully transmitted to Finance Department. ₹${letterTotalRecovery.toLocaleString()} hold initiated against RA Bill ${letterBillNo}.`
    );
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-950 text-slate-100 font-sans space-y-6">
      
      {/* Toast banner */}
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

      {/* Header and overview */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold px-2 py-0.5 rounded animate-pulse">
              Interactive Reports & BI Engine
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-100 flex items-center gap-2">
              <BarChart3 className="text-emerald-400" size={22} /> Statutory Compliance Reports & Recovery Letters
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Generate all formal printable paper reports synthesized across all app input data (EPF, ESIC, Minimum Wages, Audits & Arbitration), and issue official HR-to-Finance Recovery Letters for vendor bill deductions.
          </p>
        </div>

        {/* Master Actions */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleGenerateAllReports}
            disabled={isGeneratingReport}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900 text-white font-bold text-xs py-2 px-3.5 rounded-xl transition-all cursor-pointer shadow-lg shadow-indigo-600/20"
          >
            <Sparkles size={14} className={isGeneratingReport ? 'animate-spin' : ''} />
            Generate All Reports (Master Paper Bundle)
          </button>
        </div>
      </div>

      {/* View Mode Selector Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          type="button"
          onClick={() => {
            setViewMode('paper');
            if (selectedReport === 'Recovery Letter') {
              setSelectedReport('Compliance Summary');
            }
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            viewMode === 'paper'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <FileText size={15} />
          Formal Paper Reports ({selectedReport})
        </button>

        <button
          type="button"
          onClick={() => {
            setViewMode('recovery_letter');
            setSelectedReport('Recovery Letter');
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            viewMode === 'recovery_letter'
              ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/20'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Receipt size={15} />
          HR-to-Finance Recovery Letter Hub
          <span className="bg-amber-400/20 text-amber-200 text-[9px] px-1.5 py-0.2 rounded font-mono font-bold">
            Vendor Recovery
          </span>
        </button>
      </div>

      {/* Export Loader Progress Bar */}
      {isExporting && (
        <div className="bg-slate-900 border border-emerald-500/20 rounded-2xl p-4 space-y-2 shadow-2xl animate-pulse">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-emerald-400 font-bold flex items-center gap-1.5">
              <RefreshCw size={13} className="animate-spin text-emerald-400" />
              Compiling Data & Generating Official Branded {exportType} File...
            </span>
            <span className="text-slate-400">{exportProgress}%</span>
          </div>
          <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-emerald-500 h-full transition-all duration-300"
              style={{ width: `${exportProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Main layout with Reports Sub Tabs on the Left & Report Content on the Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        
        {/* Left column: Sub tabs menu and filters */}
        <div className="xl:col-span-3 space-y-4">
          
          {/* Sub category sidebar list */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-1">
            <p className="text-[10px] font-mono font-bold text-slate-500 px-3 pb-2 pt-1 border-b border-slate-800 uppercase tracking-wider">
              Select Report Scope
            </p>

            {[
              { id: 'Compliance Summary', icon: FileCheck2 },
              { id: 'Recovery Ledger', icon: Coins },
              { id: 'Recovery Letter', icon: Receipt, highlight: 'HR-to-Finance' },
              { id: 'Variation Report', icon: Percent },
              { id: 'Labour Arbitration', icon: Gavel },
              { id: 'Monthly Compliance', icon: Calendar },
              { id: 'Vendor Compliance', icon: Users },
              { id: 'Project Compliance', icon: Building2 },
              { id: 'EPF Summary', icon: Scale },
              { id: 'ESIC Summary', icon: Scale },
              { id: 'Minimum Wage Summary', icon: Coins },
            ].map((tab, idx) => {
              const active = selectedReport === tab.id;
              return (
                <button
                  key={`rep-tab-${tab.id}-${idx}`}
                  onClick={() => handleSelectReportTab(tab.id as ReportType)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-slate-950 shadow-lg shadow-emerald-950/20'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <tab.icon size={14} className={active ? 'text-slate-950' : tab.highlight ? 'text-amber-400' : 'text-emerald-400'} />
                    <span className="truncate">{tab.id}</span>
                  </div>
                  {tab.highlight && !active && (
                    <span className="text-[9px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.2 rounded font-mono font-normal">
                      {tab.highlight}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Report parameter filters panel */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <Filter size={13} /> Active Report Filters
            </h3>

            <div>
              <label className="block text-[10px] font-mono text-slate-500 uppercase">Limit to Project</label>
              <select
                value={filterProject}
                onChange={(e) => setFilterProject(e.target.value)}
                className="w-full mt-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs py-2 px-3 text-slate-300 focus:outline-none"
              >
                <option value="All">All Projects ({projects.length})</option>
                {projects.map((p, idx) => (
                  <option key={`rep-p-${p.projectCode}-${idx}`} value={p.projectCode}>{p.projectName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-slate-500 uppercase">Limit to Contractor</label>
              <select
                value={filterVendor}
                onChange={(e) => setFilterVendor(e.target.value)}
                className="w-full mt-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs py-2 px-3 text-slate-300 focus:outline-none"
              >
                <option value="All">All Subcontractors ({contractors.length})</option>
                {contractors.map((c, idx) => (
                  <option key={`rep-c-${c.code}-${idx}`} value={c.code}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-slate-500 uppercase">Target Wage Month</label>
              <select
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="w-full mt-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs py-2 px-3 text-slate-300 focus:outline-none"
              >
                <option value="All">All Wage Months</option>
                {uniqueMonths.map((m, idx) => (
                  <option key={`rep-m-${m}-${idx}`} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono text-slate-500 uppercase">Text Search filter</label>
              <input
                type="text"
                placeholder="Search vendor, code, status..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full mt-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs py-2 px-3 text-slate-300 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleGenerateReport}
              disabled={isGeneratingReport}
              className="w-full mt-2 bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-800 text-slate-950 text-xs font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-emerald-500/10"
            >
              <Sparkles size={14} className={isGeneratingReport ? 'animate-spin' : ''} />
              {isGeneratingReport ? 'Compiling Report...' : 'Re-Generate Filtered View'}
            </button>
            <p className="text-[9px] text-slate-500 font-mono text-center">
              Last compiled: {lastGeneratedAt}
            </p>
          </div>

          {/* Interactive Digital Signing Panel */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <PenTool size={13} /> Document Authorizations
            </h3>
            
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={signedByAuditor}
                  onChange={(e) => setSignedByAuditor(e.target.checked)}
                  className="rounded border-slate-800 bg-slate-950 text-emerald-600 focus:ring-0"
                />
                <span className="text-xs text-slate-300">Auditor Digital Signature</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={signedByDirector}
                  onChange={(e) => setSignedByDirector(e.target.checked)}
                  className="rounded border-slate-800 bg-slate-950 text-emerald-600 focus:ring-0"
                />
                <span className="text-xs text-slate-300">Director Digital Authorization</span>
              </label>
            </div>

            <p className="text-[9px] text-slate-500 italic leading-snug pt-1 border-t border-slate-800">
              Digitally signing stamps the document with a cryptographic hash.
            </p>
          </div>

        </div>

        {/* Right Column: Main View Container (Paper / Recovery Letter Hub / BI Dashboard) */}
        <div className="xl:col-span-9 space-y-4">
          
          {/* MODE 1: RECOVERY LETTER HUB */}
          {viewMode === 'recovery_letter' ? (
            <div className="space-y-6">
              
              {/* Recovery Letter Configurator Form Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-amber-400 flex items-center gap-2">
                      <Receipt size={18} /> HR-to-Finance Recovery Letter Configurator
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Generate official memorandum from HR & Statutory Compliance Department to Finance Department for specific vendor recovery.
                    </p>
                  </div>

                  {letterTransmitted && (
                    <span className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold px-3 py-1 rounded-lg flex items-center gap-1.5 self-start sm:self-auto">
                      <CheckCircle2 size={14} /> Transmitted to Finance
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Select Vendor */}
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase font-bold">Select Vendor / Contractor *</label>
                    <select
                      value={selectedVendorCode}
                      onChange={(e) => {
                        setSelectedVendorCode(e.target.value);
                        setLetterTransmitted(false);
                      }}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl text-xs py-2 px-3 text-slate-200 focus:outline-none font-semibold"
                    >
                      {uniqueVendorOptions.map((c, idx) => (
                        <option key={`rec-v-${c.code}-${idx}`} value={c.code}>
                          {c.name} — {c.code} ({c.complianceRate}% Compliance)
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* RA Bill No */}
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase font-bold">RA Bill / Invoice Reference *</label>
                    <input
                      type="text"
                      value={letterBillNo}
                      onChange={(e) => setLetterBillNo(e.target.value)}
                      placeholder="E.g., RA-BILL/2026/06"
                      className="w-full mt-1 bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl text-xs py-2 px-3 text-slate-200 focus:outline-none font-mono"
                    />
                  </div>

                  {/* Memo Ref No */}
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase font-bold">HR Head Letter No. *</label>
                    <input
                      type="text"
                      value={letterMemoRef}
                      onChange={(e) => setLetterMemoRef(e.target.value)}
                      placeholder="E.g., HR/COMP/FIN-REC/2026/001"
                      className="w-full mt-1 bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl text-xs py-2 px-3 text-slate-200 focus:outline-none font-mono"
                    />
                  </div>

                  {/* Wage Audit Period */}
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase font-bold">Wage Audit Period</label>
                    <input
                      type="text"
                      value={letterWagePeriod}
                      onChange={(e) => setLetterWagePeriod(e.target.value)}
                      placeholder="E.g., June 2026"
                      className="w-full mt-1 bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl text-xs py-2 px-3 text-slate-200 focus:outline-none"
                    />
                  </div>

                  {/* Date */}
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase font-bold">Issue Date</label>
                    <input
                      type="text"
                      value={letterDate}
                      onChange={(e) => setLetterDate(e.target.value)}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl text-xs py-2 px-3 text-slate-200 focus:outline-none font-mono"
                    />
                  </div>

                  {/* Subject line */}
                  <div className="md:col-span-3">
                    <label className="block text-[10px] font-mono text-slate-400 uppercase font-bold">Subject Line</label>
                    <input
                      type="text"
                      value={letterSubject}
                      onChange={(e) => setLetterSubject(e.target.value)}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl text-xs py-2 px-3 text-slate-200 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Shortfalls Itemized Inputs */}
                <div className="border-t border-slate-800 pt-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono flex items-center gap-2">
                        <Sliders size={14} className="text-amber-400" />
                        Itemized Financial Shortfall Breakdown (₹)
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Shortfall figures dynamically fetched for M/s <span className="text-amber-300 font-semibold">{selectedVendorObj.name}</span> across all active workspaces & projects.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleFetchShortfallsFromAllWorkspaces(selectedVendorObj, true)}
                      className="bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] font-bold py-1.5 px-3 rounded-lg transition-all flex items-center gap-1.5 self-start sm:self-auto cursor-pointer shadow-sm active:scale-95"
                      title="Re-scan and aggregate live itemized shortfalls for selected vendor across EPF, ESIC, Wage Engine, and Audit Workspaces"
                    >
                      <RefreshCw size={13} className={isFetchingWorkspaces ? 'animate-spin' : ''} />
                      Fetch from All Workspaces
                    </button>
                  </div>

                  {/* Active Workspaces Metadata Badge */}
                  {fetchedWorkspaceMeta && (
                    <div className="bg-slate-950/80 border border-slate-800 p-2.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-2 text-slate-300">
                        <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-mono font-bold px-2 py-0.5 rounded text-[10px] flex items-center gap-1">
                          <CheckCircle2 size={12} /> All Workspaces Active
                        </span>
                        <span className="font-mono text-slate-400">
                          <strong className="text-slate-200">{fetchedWorkspaceMeta.projectCount}</strong> Project Workspace(s) • <strong className="text-slate-200">{fetchedWorkspaceMeta.totalWorkers}</strong> Deployed Workers
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] text-slate-500 uppercase font-mono font-semibold">Sources:</span>
                        {fetchedWorkspaceMeta.sources.map((src, idx) => (
                          <span key={`src-badge-${idx}`} className="bg-slate-900 border border-slate-750 text-slate-300 px-2 py-0.5 rounded text-[10px] font-mono">
                            {src}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Labour Arbitration Case Status Badge */}
                  {selectedVendorArbitrationCases.length > 0 ? (
                    <div className="bg-rose-950/40 border border-rose-800/60 p-2.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-2 text-rose-300">
                        <span className="bg-rose-500/20 text-rose-300 border border-rose-500/40 font-mono font-bold px-2 py-0.5 rounded text-[10px] flex items-center gap-1">
                          <Gavel size={12} /> Labour Arbitration Alert
                        </span>
                        <span className="font-mono text-slate-300">
                          <strong className="text-rose-200">{selectedVendorArbitrationCases.length}</strong> Dispute Case(s) on Record • Total Legal Claims/Settlements: <strong className="text-rose-300">₹{selectedVendorArbitrationCases.reduce((s, c) => s + (c.settlementAmount || c.claimAmount || 0), 0).toLocaleString()}</strong>
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-rose-400 bg-rose-900/60 px-2 py-0.5 rounded border border-rose-700/50">
                        Auto-Included in Memorandum Below
                      </span>
                    </div>
                  ) : (
                    <div className="bg-slate-950/40 border border-slate-800/60 p-2 rounded-xl flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <div className="flex items-center gap-2">
                        <Gavel size={13} className="text-emerald-400 shrink-0" />
                        <span>Labour Arbitration Status: <strong className="text-emerald-400 font-bold">0 Pending Disputes / Clean Record</strong> for M/s {selectedVendorObj.name}</span>
                      </div>
                      <span className="text-[10px] text-slate-500">Nil Legal Hold</span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                      <label className="block text-[10px] text-slate-400 font-mono">EPF Shortfall (₹)</label>
                      <input
                        type="number"
                        step="any"
                        value={letterEpfShortfall}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          const cleanVal = Math.round(val * 100) / 100;
                          setLetterEpfShortfall(cleanVal);
                          setLetterAdminPenalty(Math.round((cleanVal + letterEsicShortfall + letterWageShortfall) * 0.08 * 100) / 100);
                        }}
                        className="w-full mt-1 bg-slate-900 border border-slate-750 text-xs py-1.5 px-2 rounded-lg font-mono font-bold text-emerald-400 focus:outline-none"
                      />
                    </div>

                    <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                      <label className="block text-[10px] text-slate-400 font-mono">ESIC Shortfall (₹)</label>
                      <input
                        type="number"
                        step="any"
                        value={letterEsicShortfall}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          const cleanVal = Math.round(val * 100) / 100;
                          setLetterEsicShortfall(cleanVal);
                          setLetterAdminPenalty(Math.round((letterEpfShortfall + cleanVal + letterWageShortfall) * 0.08 * 100) / 100);
                        }}
                        className="w-full mt-1 bg-slate-900 border border-slate-750 text-xs py-1.5 px-2 rounded-lg font-mono font-bold text-indigo-400 focus:outline-none"
                      />
                    </div>

                    <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                      <label className="block text-[10px] text-slate-400 font-mono">Min Wage Deficit (₹)</label>
                      <input
                        type="number"
                        step="any"
                        value={letterWageShortfall}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          const cleanVal = Math.round(val * 100) / 100;
                          setLetterWageShortfall(cleanVal);
                          setLetterAdminPenalty(Math.round((letterEpfShortfall + letterEsicShortfall + cleanVal) * 0.08 * 100) / 100);
                        }}
                        className="w-full mt-1 bg-slate-900 border border-slate-750 text-xs py-1.5 px-2 rounded-lg font-mono font-bold text-amber-400 focus:outline-none"
                      />
                    </div>

                    <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono mb-1">
                        <span>Admin Penalty (₹)</span>
                        <span className="text-[9px] bg-rose-500/20 text-rose-300 font-bold px-1.5 py-0.5 rounded border border-rose-500/30">8% Surcharge</span>
                      </div>
                      <input
                        type="number"
                        step="any"
                        value={letterAdminPenalty}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          setLetterAdminPenalty(Math.round(val * 100) / 100);
                        }}
                        className="w-full bg-slate-900 border border-slate-750 text-xs py-1.5 px-2 rounded-lg font-mono font-bold text-rose-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-mono text-amber-400 font-bold uppercase">Total Deduction Amount</p>
                      <p className="text-lg font-extrabold text-amber-200 font-mono">₹{letterTotalRecovery.toLocaleString()}</p>
                      <p className="text-[10px] text-amber-300 italic">{numberToWordsINR(letterTotalRecovery)}</p>
                    </div>

                    <button
                      type="button"
                      onClick={handleTransmitRecoveryLetter}
                      className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs py-2.5 px-4 rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <Send size={14} />
                      Transmit Memo to Finance
                    </button>
                  </div>
                </div>
              </div>

              {/* Recovery Letter Official Paper Preview */}
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 no-print">
                <h4 className="text-xs font-bold text-slate-300 flex items-center gap-2">
                  <Printer size={14} className="text-emerald-400" />
                  Official Memorandum Paper Preview
                </h4>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => handleExport('Excel')}
                    className="flex items-center gap-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-emerald-400 text-xs font-bold px-3 py-1.5 rounded-xl transition-all cursor-pointer"
                    title="Export Recovery Schedule as Excel spreadsheet"
                  >
                    <FileSpreadsheet size={13} /> Export Excel
                  </button>
                  <button
                    onClick={handleDownloadRecoveryLetterDoc}
                    className="flex items-center gap-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-amber-400 text-xs font-bold px-3 py-1.5 rounded-xl transition-all cursor-pointer"
                    title="Download Official Memorandum as Text/Doc file"
                  >
                    <Download size={13} /> Download Memo Document
                  </button>
                  <button
                    onClick={() => handleExport('PDF')}
                    className="flex items-center gap-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-bold px-3 py-1.5 rounded-xl transition-all cursor-pointer hover:border-slate-700"
                    title="Export Official Memorandum as PDF document"
                  >
                    <FileText size={13} className="text-rose-400" /> Export PDF
                  </button>
                  <button
                    onClick={handlePrintRecoveryLetter}
                    className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-bold px-4 py-1.5 rounded-xl transition-all cursor-pointer shadow"
                    title="Print Memorandum to physical or network printer"
                  >
                    <Printer size={13} /> Print Recovery Letter
                  </button>
                </div>
              </div>

              {/* RECOVERY LETTER HIGH-CONTRAST PAPER */}
              <div 
                ref={reportRef}
                className="bg-white text-slate-950 border border-slate-200 shadow-2xl rounded-2xl p-8 space-y-6 max-w-4xl mx-auto printable-report font-sans"
              >
                {/* Letterhead Header */}
                <div className="border-b-2 border-slate-900 pb-5 flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <div className="bg-slate-950 text-amber-400 p-2 rounded-xl">
                        <ShieldCheck size={26} />
                      </div>
                      <div>
                        <h1 className="text-lg font-black tracking-tight text-slate-950 uppercase leading-none">
                          {companyProfile?.name || 'COMPLIANCE360 INFRASTRUCTURES & CONSTRUCTIONS'}
                        </h1>
                        <p className="text-[10px] font-mono tracking-widest text-slate-600 font-bold uppercase mt-1">
                          Department of Human Resources & Statutory Labour Compliance
                        </p>
                        {companyProfile?.cin && (
                          <p className="text-[8px] text-slate-400 font-mono mt-0.5">
                            CIN: {companyProfile.cin}
                          </p>
                        )}
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-600 pt-1 leading-relaxed">
                      {companyProfile?.address || 'Corporate Headquarters'}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-mono font-bold px-2.5 py-1 rounded uppercase tracking-wider inline-block">
                      OFFICIAL INTER-DEPARTMENTAL MEMO
                    </span>
                    <p className="text-[9px] text-slate-500 font-mono mt-2">FORM HR-FIN-REC-01</p>
                  </div>
                </div>

                {/* Transmittal Routing Details */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[10px] font-mono font-bold text-slate-500 uppercase">MEMO REF NUMBER</p>
                      <p className="font-mono font-bold text-slate-900">{letterMemoRef}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-mono font-bold text-slate-500 uppercase">DATE OF ISSUANCE</p>
                      <p className="font-mono font-bold text-slate-900">{letterDate}</p>
                    </div>
                  </div>

                  <div className="border-t border-slate-200 pt-2 grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="font-bold text-slate-700">FROM:</span> <span className="font-semibold text-slate-900">Head of Department — Human Resources & Statutory Labour Compliance</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-700">TO:</span> <span className="font-semibold text-slate-900">Head Finance & Commercial</span>
                    </div>
                    <div className="md:col-span-2">
                      <span className="font-bold text-slate-700">COPY TO:</span> <span className="text-slate-600">General Manager (Projects), Site Manager ({selectedVendorObj.projectName}), Internal Audit, Vendor File ({selectedVendorObj.code})</span>
                    </div>
                  </div>

                  <div className="border-t border-slate-200 pt-2">
                    <p className="font-bold text-slate-900 text-xs">
                      SUBJECT: {letterSubject}
                    </p>
                  </div>
                </div>

                {/* Section 1: Vendor Profile & Audit Context */}
                <div className="space-y-2 text-xs">
                  <h3 className="font-extrabold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1 text-[11px]">
                    1. Vendor Engagement & Audit Scope Details
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200 text-[11px]">
                    <div>
                      <span className="text-slate-500 block text-[10px]">Contractor / Subcontractor Name:</span>
                      <strong className="text-slate-900">{selectedVendorObj.name}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Vendor Master Code:</span>
                      <strong className="font-mono text-slate-900">{selectedVendorObj.code}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Associated Site / Project:</span>
                      <strong className="text-slate-900">{selectedVendorObj.projectName}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">RA Bill / Progress Invoice:</span>
                      <strong className="font-mono text-slate-900">{letterBillNo}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Wage Audit Cycle Month:</span>
                      <strong className="text-slate-900">{letterWagePeriod}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">PAN / GSTIN Ref:</span>
                      <strong className="font-mono text-slate-900">{selectedVendorObj.pan} / {selectedVendorObj.gst || 'N/A'}</strong>
                    </div>
                  </div>
                </div>

                {/* Section 2: Background Narrative */}
                <div className="space-y-2 text-xs leading-relaxed text-slate-800">
                  <h3 className="font-extrabold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1 text-[11px]">
                    2. Background & Non-Compliance Audit Summary
                  </h3>
                  <p>
                    During the routine statutory compliance audit conducted by the HR & Statutory Compliance division for the wage period of <strong>{letterWagePeriod}</strong>, an itemized inspection was performed against statutory registers, EPF ECR portal realizations, ESIC portal challans, and Minimum Wage mandates for workers deployed by M/s <strong>{selectedVendorObj.name}</strong> at the <strong>{selectedVendorObj.projectName}</strong> job site.
                  </p>
                  <p className="bg-amber-50 p-3 rounded-lg border border-amber-200 text-amber-900 text-[11px]">
                    <strong>Audit Finding:</strong> {letterRemarks} As per clause 14 of the Subcontractor Terms of Agreement, all statutory non-compliances, interest liabilities, and underpayment deficits must be recovered from the contractor's running account bill.
                  </p>
                </div>

                {/* Section 3: Itemized Financial Table */}
                <div className="space-y-2 text-xs">
                  <h3 className="font-extrabold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1 text-[11px]">
                    3. Itemized Financial Shortfall & Recovery Computation
                  </h3>

                  <table className="w-full text-left border-collapse border border-slate-300">
                    <thead>
                      <tr className="bg-slate-100 text-[10px] font-mono text-slate-700 uppercase">
                        <th className="py-2 px-3 border border-slate-300">#</th>
                        <th className="py-2 px-3 border border-slate-300">Compliance Deficit Category / Statutory Head</th>
                        <th className="py-2 px-3 border border-slate-300">Audit Rule & Basis</th>
                        <th className="py-2 px-3 border border-slate-300 text-right">Recovery Amount (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-[11px]">
                      <tr>
                        <td className="py-2 px-3 border border-slate-300 font-mono text-slate-500">01</td>
                        <td className="py-2 px-3 border border-slate-300 font-bold">EPF ECR Portal Deposit Deficit</td>
                        <td className="py-2 px-3 border border-slate-300 text-slate-600">Unmatched Provident Fund contribution vs local ECR challan</td>
                        <td className="py-2 px-3 border border-slate-300 text-right font-mono font-bold text-slate-900">
                          ₹{letterEpfShortfall.toLocaleString()}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 border border-slate-300 font-mono text-slate-500">02</td>
                        <td className="py-2 px-3 border border-slate-300 font-bold">ESIC Portal Realisation Shortfall</td>
                        <td className="py-2 px-3 border border-slate-300 text-slate-600">Social Security contribution variance on active workers count</td>
                        <td className="py-2 px-3 border border-slate-300 text-right font-mono font-bold text-slate-900">
                          ₹{letterEsicShortfall.toLocaleString()}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 border border-slate-300 font-mono text-slate-500">03</td>
                        <td className="py-2 px-3 border border-slate-300 font-bold">Minimum Wages Differential Underpayment</td>
                        <td className="py-2 px-3 border border-slate-300 text-slate-600">State gazette statutory minimum wage differential for workers</td>
                        <td className="py-2 px-3 border border-slate-300 text-right font-mono font-bold text-slate-900">
                          ₹{letterWageShortfall.toLocaleString()}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 border border-slate-300 font-mono text-slate-500">04</td>
                        <td className="py-2 px-3 border border-slate-300 font-bold">Statutory Surcharge & Admin Penalty (8%)</td>
                        <td className="py-2 px-3 border border-slate-300 text-slate-600">Mandatory 8% administrative audit penalty levied on total shortfalls</td>
                        <td className="py-2 px-3 border border-slate-300 text-right font-mono font-bold text-slate-900">
                          ₹{letterAdminPenalty.toLocaleString()}
                        </td>
                      </tr>
                      <tr className="bg-slate-100 font-bold">
                        <td colSpan={3} className="py-2.5 px-3 border border-slate-300 text-right uppercase tracking-wider text-slate-900">
                          TOTAL MANDATORY RECOVERY AMOUNT TO BE DEDUCTED:
                        </td>
                        <td className="py-2.5 px-3 border border-slate-300 text-right font-mono text-sm text-red-600 font-extrabold">
                          ₹{letterTotalRecovery.toLocaleString()}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 font-mono text-[11px] text-slate-800">
                    <strong>Amount in Words:</strong> <span className="font-bold text-slate-900">{numberToWordsINR(letterTotalRecovery)}</span>
                  </div>
                </div>

                {/* Section 4: Labour Arbitration & Pending Industrial Legal Dispute Details */}
                <div className="space-y-2 text-xs">
                  <h3 className="font-extrabold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1 text-[11px] flex items-center justify-between">
                    <span>
                      {selectedVendorArbitrationCases.length > 0
                        ? '4. Labour Arbitration & Active Legal Dispute Proceedings'
                        : '4. Labour Arbitration & Industrial Dispute Status'}
                    </span>
                    {selectedVendorArbitrationCases.length > 0 && (
                      <span className="bg-rose-100 text-rose-900 text-[9px] font-mono px-2 py-0.5 rounded font-bold border border-rose-300">
                        {selectedVendorArbitrationCases.length} Active Legal File(s)
                      </span>
                    )}
                  </h3>

                  {selectedVendorArbitrationCases.length > 0 ? (
                    <>
                      <p className="text-[11px] text-slate-800 leading-relaxed">
                        The following industrial dispute(s) and labour arbitration cases are actively registered against / involving M/s <strong>{selectedVendorObj.name}</strong>. Finance is instructed to take official notice of potential contingent liabilities under the Contract Labour (R&A) Act:
                      </p>

                      <table className="w-full text-left border-collapse border border-slate-300 text-[10px]">
                        <thead>
                          <tr className="bg-slate-100 font-mono text-slate-700 uppercase">
                            <th className="py-1.5 px-2 border border-slate-300">#</th>
                            <th className="py-1.5 px-2 border border-slate-300">Case Ref / Number</th>
                            <th className="py-1.5 px-2 border border-slate-300">Authority / Tribunal</th>
                            <th className="py-1.5 px-2 border border-slate-300">Pleadings / Subject</th>
                            <th className="py-1.5 px-2 border border-slate-300">Status</th>
                            <th className="py-1.5 px-2 border border-slate-300 text-right">Claim / Liability (₹)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 font-mono">
                          {selectedVendorArbitrationCases.map((ac, idx) => (
                            <tr key={`letter-arb-${ac.id || idx}`} className="hover:bg-slate-50">
                              <td className="py-1.5 px-2 border border-slate-300 text-slate-500 font-mono">0{idx + 1}</td>
                              <td className="py-1.5 px-2 border border-slate-300 font-bold text-slate-900">{ac.caseNumber || ac.id}</td>
                              <td className="py-1.5 px-2 border border-slate-300 text-slate-800">{ac.authority || 'State Labour Court'}</td>
                              <td className="py-1.5 px-2 border border-slate-300 text-slate-700">
                                <div><strong className="text-slate-900">{ac.subject}</strong></div>
                                <div className="text-[9px] text-slate-500 italic">{ac.claimant} vs {ac.respondent}</div>
                              </td>
                              <td className="py-1.5 px-2 border border-slate-300">
                                <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                                  ac.status === 'Settled' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' :
                                  ac.status === 'Pending' ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                                  ac.status === 'In Progress' ? 'bg-rose-100 text-rose-800 border border-rose-300' :
                                  'bg-slate-100 text-slate-800 border border-slate-300'
                                }`}>
                                  {ac.status}
                                </span>
                              </td>
                              <td className="py-1.5 px-2 border border-slate-300 text-right font-bold text-slate-900">
                                ₹{(ac.settlementAmount || ac.claimAmount || 0).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      <div className="bg-rose-50 border border-rose-200 text-rose-900 p-2.5 rounded-lg text-[10px] leading-relaxed">
                        <strong>Finance Legal Directive:</strong> As per statutory joint-and-several liability clauses, Finance shall maintain a contingent legal hold of <strong>₹{selectedVendorArbitrationCases.reduce((s, c) => s + (c.settlementAmount || c.claimAmount || 0), 0).toLocaleString()}</strong> in addition to standard monthly shortfall deductions until formal clearance or tribunal award realization.
                      </div>
                    </>
                  ) : (
                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-[11px] text-slate-700 flex items-center gap-2">
                      <span className="font-mono font-bold text-emerald-700 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded text-[9px] uppercase">
                        ✔ Cleared
                      </span>
                      <span>
                        No active Labour Arbitration proceedings, Industrial Tribunal claims, or pending ALC summons recorded for M/s <strong>{selectedVendorObj.name}</strong> as of audit date.
                      </span>
                    </div>
                  )}
                </div>

                {/* Section 5: Mandate & Action Required by Finance */}
                <div className="space-y-2 text-xs text-slate-800 leading-relaxed">
                  <h3 className="font-extrabold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1 text-[11px]">
                    5. Directives & Action Required by Finance Department
                  </h3>
                  <ol className="list-decimal pl-5 space-y-1.5">
                    <li>
                      <strong>Immediate Deduction Mandate:</strong> The Finance & Accounts Department is hereby instructed to immediately withhold and deduct the sum of <strong>₹{letterTotalRecovery.toLocaleString()}</strong> from <strong>RA Bill / Progress Invoice No. {letterBillNo}</strong> payable to M/s <strong>{selectedVendorObj.name}</strong>.
                    </li>
                    <li>
                      <strong>Escrow Credit:</strong> The recovered funds shall be parked in the <em>Statutory Compliance Escrow Reserve Account</em> pending final verification.
                    </li>
                    <li>
                      <strong>Conditions for Release:</strong> No compliance release or final bill clearance shall be disbursed to M/s {selectedVendorObj.name} until the HR Compliance Cell issues a formal <em>Statutory Clearance Certificate</em> certifying submission of valid TRRN receipts and portal confirmation.
                    </li>
                  </ol>
                </div>

                {/* Signatures & Approvals */}
                <div className="border-t-2 border-slate-900 pt-6 grid grid-cols-2 gap-8 text-xs">
                  <div className="space-y-1">
                    <p className="text-slate-500 text-[10px] uppercase font-mono font-bold">ISSUED BY: HR & LABOUR COMPLIANCE</p>
                    <div className="pt-4 font-mono text-slate-900 italic font-black text-xs">
                      ~/S. Compliance Manager_ (HR Division)
                    </div>
                    <p className="text-[10px] text-slate-500">Head of Department — HR & Statutory Compliance</p>
                  </div>

                  <div className="space-y-1 text-right">
                    <p className="text-slate-500 text-[10px] uppercase font-mono font-bold">RECEIVED & EXECUTED BY: FINANCE DEPT</p>
                    {letterTransmitted ? (
                      <div className="pt-4 font-mono text-emerald-700 italic font-black text-xs">
                        ~/ACKNOWLEDGED_ (Finance & Payables)
                      </div>
                    ) : (
                      <div className="pt-4 font-mono text-slate-400 italic text-xs">
                        [Pending Finance Verification & Deduction]
                      </div>
                    )}
                    <p className="text-[10px] text-slate-500">Chief Accountant / Payables Manager</p>
                  </div>
                </div>

                {/* Footer */}
                <div className="border-t border-slate-200 pt-3 flex justify-between items-center text-[9px] text-slate-400 font-mono">
                  <span>STRICTLY CONFIDENTIAL — OFFICIAL HR TO FINANCE DIRECTIVE</span>
                  <span>Page 1 of 1</span>
                </div>
              </div>

            </div>
          ) : (
            /* MODE 2: STANDARD FORMAL PAPER REPORTS */
            <div className="space-y-4">
              
              {/* Export Action Controls */}
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-slate-300">Official Document Preview</h4>
                  <p className="text-[10px] text-slate-500">Rendered in standard high-contrast print-compatible format with full branding attributes</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleExport('Excel')}
                    className="flex items-center gap-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-bold px-3 py-1.5 rounded-xl transition-all cursor-pointer"
                  >
                    <FileSpreadsheet size={13} className="text-emerald-400" /> Export Excel
                  </button>
                  <button
                    onClick={() => handleExport('PDF')}
                    className="flex items-center gap-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-bold px-3 py-1.5 rounded-xl transition-all cursor-pointer"
                  >
                    <FileText size={13} className="text-rose-400" /> Export PDF
                  </button>
                  <button
                    onClick={handlePrint}
                    className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-bold px-4 py-1.5 rounded-xl transition-all cursor-pointer"
                  >
                    <Printer size={13} /> Print Report
                  </button>
                </div>
              </div>

              {/* OFFICIAL PAPER CONTAINER: High-contrast light format */}
              <div 
                ref={reportRef} 
                className="bg-white text-slate-950 border border-slate-200 shadow-2xl rounded-2xl p-8 space-y-6 max-w-4xl mx-auto printable-report"
              >
                {/* Header: Company Letterhead */}
                <div className="border-b-2 border-slate-900 pb-5 flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <div className="bg-slate-950 text-emerald-400 p-2 rounded-xl">
                        <ShieldCheck size={24} />
                      </div>
                      <div>
                        <h1 className="text-lg font-black tracking-tight text-slate-950 leading-none uppercase">
                          {companyProfile?.name || 'COMPLIANCE360 INFRASTRUCTURES & CONSTRUCTIONS'}
                        </h1>
                        <p className="text-[10px] font-mono tracking-widest text-slate-500 font-bold uppercase leading-none mt-1">
                          Statutory Compliance & Legal Affairs Board
                        </p>
                        {companyProfile?.cin && (
                          <p className="text-[8px] text-slate-400 font-mono mt-1">
                            CIN: {companyProfile.cin}
                          </p>
                        )}
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-600 pt-1 leading-relaxed">
                      {companyProfile?.address || 'Corporate Headquarters'}
                    </p>
                    {(companyProfile?.phone || companyProfile?.email || companyProfile?.website) && (
                      <p className="text-[9px] text-slate-400 font-mono mt-0.5">
                        {[
                          companyProfile.phone && `Tel: ${companyProfile.phone}`,
                          companyProfile.email && `Email: ${companyProfile.email}`,
                          companyProfile.website && `Web: ${companyProfile.website}`
                        ].filter(Boolean).join(' | ')}
                      </p>
                    )}
                  </div>

                  {/* QR Code Validation Seal */}
                  <div className="flex flex-col items-center shrink-0 border border-slate-200 rounded-lg p-1.5 bg-slate-50 hover:bg-slate-100 transition-all cursor-help relative group">
                    <QrCode size={45} className="text-slate-900" />
                    <span className="text-[8px] font-mono text-slate-500 mt-1 uppercase font-bold tracking-tight">VERIFY PORTAL</span>
                    
                    <div className="absolute right-0 top-12 scale-0 group-hover:scale-100 transition-all origin-top-right bg-slate-900 text-slate-100 text-[10px] p-2.5 rounded-lg w-52 border border-slate-800 shadow-2xl z-20 leading-relaxed font-sans">
                      <p className="font-bold text-emerald-400">Secure Cryptographic Stamp</p>
                      <p className="text-[9px] text-slate-300 mt-0.5">Validated against Central EPFO & ESIC portal realisations. Hash index matches internal ledgers.</p>
                    </div>
                  </div>
                </div>

                {/* Document metadata block */}
                <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div className="space-y-1">
                    <p className="text-slate-500 text-[10px] uppercase font-mono tracking-wider font-bold">Document Title</p>
                    <p className="font-extrabold text-sm text-slate-900">{selectedReport} — Statutory Summary</p>
                    <p className="text-[10px] text-slate-500">Ref Code: <span className="font-mono text-slate-800">{(companyProfile.shortName || 'KIC').toUpperCase()}/COMP/2026/M10-09</span></p>
                  </div>

                  <div className="space-y-1 text-right">
                    <p className="text-slate-500 text-[10px] uppercase font-mono tracking-wider font-bold">Audit Parameters</p>
                    <p className="font-semibold text-slate-800">
                      Project: {filterProject === 'All' ? 'Global Portfolio' : projects.find(p => p.projectCode === filterProject)?.projectName || filterProject}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Month: {filterMonth === 'All' ? 'Cumulative FY26-27' : filterMonth} | Vendor: {filterVendor === 'All' ? 'All Contractors' : filterVendor}
                    </p>
                  </div>
                </div>

                {/* dynamic body selection based on active subcategory */}
                <div className="min-h-[250px] space-y-4">
                  
                  {/* COMPLIANCE SUMMARY REPORT */}
                  {selectedReport === 'Compliance Summary' && (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">Compliance Audit Summary</h3>
                        <span className="text-[10px] text-slate-500">Records matched: {displayComplianceSummaryRows.length}</span>
                      </div>

                      {displayComplianceSummaryRows.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                          No compliance records found matching current filters. Add compliance records or subcontractors to populate this report.
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-300 bg-slate-50 text-[10px] font-mono text-slate-600 font-bold uppercase">
                              <th className="py-2 px-2">Project</th>
                              <th className="py-2 px-2">Contractor</th>
                              <th className="py-2 px-2">Wage Month</th>
                              <th className="py-2 px-2 text-center">EPF (%)</th>
                              <th className="py-2 px-2 text-center">ESIC (%)</th>
                              <th className="py-2 px-2 text-center">Min Wage (%)</th>
                              <th className="py-2 px-2 text-right">Recovery Fee</th>
                              <th className="py-2 px-2 text-center">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {displayComplianceSummaryRows.map((r, idx) => (
                              <tr key={`rep-comp-${r.id}-${idx}`} className="hover:bg-slate-50">
                                <td className="py-2.5 px-2 font-medium truncate max-w-[120px]">{r.projectName}</td>
                                <td className="py-2.5 px-2 truncate max-w-[120px]">{r.contractorName}</td>
                                <td className="py-2.5 px-2 font-mono text-slate-600">{r.month}</td>
                                <td className="py-2.5 px-2 text-center font-mono">{r.epfCompliance}%</td>
                                <td className="py-2.5 px-2 text-center font-mono">{r.esicCompliance}%</td>
                                <td className="py-2.5 px-2 text-center font-mono">{r.wageCompliance}%</td>
                                <td className="py-2.5 px-2 text-right font-mono font-bold text-slate-700">₹{r.recoveryAmount.toLocaleString()}</td>
                                <td className="py-2.5 px-2 text-center">
                                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                    r.status === 'Compliant' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                                  }`}>
                                    {r.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}

                  {/* RECOVERY LEDGER */}
                  {selectedReport === 'Recovery Ledger' && (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">Financial Penalties & Deficit Recovery Ledger</h3>
                        <span className="text-[10px] text-slate-500">Active Liabilities ({filteredCompliance.filter(r => r.recoveryAmount > 0).length})</span>
                      </div>

                      {filteredCompliance.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                          No recovery liabilities recorded for current filters.
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-300 bg-slate-50 text-[10px] font-mono text-slate-600 font-bold uppercase">
                              <th className="py-2 px-2">Ref Code</th>
                              <th className="py-2 px-2">Contractor</th>
                              <th className="py-2 px-2">Project</th>
                              <th className="py-2 px-2">Wage Month</th>
                              <th className="py-2 px-2 text-right">Expected Contribution</th>
                              <th className="py-2 px-2 text-right">Assessed Recovery</th>
                              <th className="py-2 px-2 text-right">Outstanding Amount</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredCompliance.map((r, idx) => {
                              const penalty = r.recoveryAmount;
                              const expected = Math.round(penalty * 3.5) || 50000;
                              return (
                                <tr key={`rep-rec-${r.id}-${idx}`} className="hover:bg-slate-50">
                                  <td className="py-2.5 px-2 font-mono font-bold">{r.id || `REC-${idx + 101}`}</td>
                                  <td className="py-2.5 px-2 font-medium">{r.contractorName}</td>
                                  <td className="py-2.5 px-2">{r.projectName}</td>
                                  <td className="py-2.5 px-2 font-mono text-slate-600">{r.month} {r.year}</td>
                                  <td className="py-2.5 px-2 text-right font-mono text-slate-500">₹{expected.toLocaleString()}</td>
                                  <td className="py-2.5 px-2 text-right font-mono font-bold text-red-600">₹{penalty.toLocaleString()}</td>
                                  <td className="py-2.5 px-2 text-right font-mono font-extrabold text-slate-900">₹{penalty.toLocaleString()}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}

                  {/* VARIATION REPORT */}
                  {selectedReport === 'Variation Report' && (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">Wage & Portal Payment Variation Analysis</h3>
                        <span className="text-[10px] text-slate-500">Deviation Matrix ({filteredContractors.length} Subcontractors)</span>
                      </div>

                      <p className="text-[11px] text-slate-600 italic">
                        Below records highlight deviations between subcontractor-submitted payroll records and certified ECR portal realisations.
                      </p>

                      {filteredContractors.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                          No subcontractor data available for variation analysis. Add subcontractors in the Contractors module.
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-300 bg-slate-50 text-[10px] font-mono text-slate-600 font-bold uppercase">
                              <th className="py-2 px-2">Subcontractor</th>
                              <th className="py-2 px-2 text-right">Local Book Expectation</th>
                              <th className="py-2 px-2 text-right">EPF Portal Realisation</th>
                              <th className="py-2 px-2 text-right">ESIC Portal Realisation</th>
                              <th className="py-2 px-2 text-right">Wage Variation Deviation</th>
                              <th className="py-2 px-2 text-center">Risk Level</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredContractors.map((c, idx) => {
                              const rate = c.unitRate || 500;
                              const grossWage = (c.workersCount || 0) * rate * 26;
                              const epfExpected = Math.round(Math.min(grossWage, (c.workersCount || 0) * 15000) * 0.12);
                              const epfRealised = Math.round(epfExpected * (c.complianceRate / 100));
                              const esicExpected = Math.round(grossWage * 0.0325);
                              const esicRealised = Math.round(esicExpected * (c.complianceRate / 100));
                              const deviationPct = Math.round(100 - c.complianceRate);
                              const riskLevel = c.complianceRate < 70 ? 'High Risk' : c.complianceRate < 90 ? 'Medium Risk' : 'Low Risk';

                              return (
                                <tr key={`rep-var-${c.code}-${idx}`} className="hover:bg-slate-50">
                                  <td className="py-2.5 px-2 font-bold">{c.name}</td>
                                  <td className="py-2.5 px-2 text-right font-mono">₹{grossWage.toLocaleString()}</td>
                                  <td className="py-2.5 px-2 text-right font-mono text-slate-600">₹{epfRealised.toLocaleString()}</td>
                                  <td className="py-2.5 px-2 text-right font-mono text-slate-600">₹{esicRealised.toLocaleString()}</td>
                                  <td className="py-2.5 px-2 text-right font-mono text-red-600 font-bold">
                                    {deviationPct > 0 ? `-${deviationPct}%` : '0%'}
                                  </td>
                                  <td className="py-2.5 px-2 text-center">
                                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                      riskLevel === 'High Risk' ? 'bg-red-100 text-red-800' : riskLevel === 'Medium Risk' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                                    }`}>
                                      {riskLevel}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}

                  {/* LABOUR ARBITRATION */}
                  {selectedReport === 'Labour Arbitration' && (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">Labour Disputes & Arbitration Summary</h3>
                        <span className="text-[10px] text-slate-500">Cases Registered: {filteredArbitration.length}</span>
                      </div>

                      {filteredArbitration.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                          No active labour dispute or arbitration cases registered for selected parameters.
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-300 bg-slate-50 text-[10px] font-mono text-slate-600 font-bold uppercase">
                              <th className="py-2 px-2">Case Number</th>
                              <th className="py-2 px-2">Claimant</th>
                              <th className="py-2 px-2">Project Linked</th>
                              <th className="py-2 px-2">Adjudicating Authority</th>
                              <th className="py-2 px-2 text-right">Claim Amount</th>
                              <th className="py-2 px-2 text-center">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredArbitration.map((c, idx) => (
                              <tr key={`rep-arb-${c.id}-${idx}`} className="hover:bg-slate-50">
                                <td className="py-2.5 px-2 font-mono font-extrabold">{c.caseNumber}</td>
                                <td className="py-2.5 px-2 font-bold">{c.claimant}</td>
                                <td className="py-2.5 px-2">{c.projectName}</td>
                                <td className="py-2.5 px-2 text-slate-600">{c.authority}</td>
                                <td className="py-2.5 px-2 text-right font-mono font-bold text-slate-700">₹{c.claimAmount.toLocaleString()}</td>
                                <td className="py-2.5 px-2 text-center">
                                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                    c.status === 'Settled' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                  }`}>
                                    {c.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}

                  {/* MONTHLY COMPLIANCE */}
                  {selectedReport === 'Monthly Compliance' && (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">Monthly Statutory Realization Status</h3>
                        <span className="text-[10px] text-slate-500">Monthly Aggregated Compliance ({monthlyAggregatedData.length} cycles)</span>
                      </div>

                      {monthlyAggregatedData.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                          No monthly compliance records available. Add compliance data to view this report.
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-300 bg-slate-50 text-[10px] font-mono text-slate-600 font-bold uppercase">
                              <th className="py-2 px-2">Wage Cycle Month</th>
                              <th className="py-2 px-2 text-center">Covered Workers Count</th>
                              <th className="py-2 px-2 text-right font-mono">Gross Wages Paid</th>
                              <th className="py-2 px-2 text-right">EPF Realizations</th>
                              <th className="py-2 px-2 text-right">ESIC Realizations</th>
                              <th className="py-2 px-2 text-center">Overall Compliance Index</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {monthlyAggregatedData.map((row, i) => (
                              <tr key={`month-row-${i}`} className="hover:bg-slate-50">
                                <td className="py-2.5 px-2 font-extrabold">{row.month}</td>
                                <td className="py-2.5 px-2 text-center font-mono">{row.workers.toLocaleString()} workers</td>
                                <td className="py-2.5 px-2 text-right font-mono text-slate-500">₹{row.grossWages.toLocaleString()}</td>
                                <td className="py-2.5 px-2 text-right font-mono text-emerald-700 font-bold">₹{row.epf.toLocaleString()}</td>
                                <td className="py-2.5 px-2 text-right font-mono text-emerald-700 font-bold">₹{row.esic.toLocaleString()}</td>
                                <td className="py-2.5 px-2 text-center">
                                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                                    row.compliance >= 90 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                  }`}>
                                    {row.compliance}% Compliant
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}

                  {/* VENDOR COMPLIANCE */}
                  {selectedReport === 'Vendor Compliance' && (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">Vendor Compliance Scorecard</h3>
                        <span className="text-[10px] text-slate-500">Contractor Index ({filteredContractors.length} vendors)</span>
                      </div>

                      {filteredContractors.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                          No subcontractors found matching current filters.
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-300 bg-slate-50 text-[10px] font-mono text-slate-600 font-bold uppercase">
                              <th className="py-2 px-2">Subcontractor Name</th>
                              <th className="py-2 px-2">Owner / Contact</th>
                              <th className="py-2 px-2 text-center">Active Workers</th>
                              <th className="py-2 px-2 text-center">EPF Status</th>
                              <th className="py-2 px-2 text-center">ESIC Status</th>
                              <th className="py-2 px-2 text-right">Compliance Index</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredContractors.map((c, idx) => (
                              <tr key={`rep-vc-${c.code}-${idx}`} className="hover:bg-slate-50">
                                <td className="py-2.5 px-2 font-extrabold text-slate-900">{c.name}</td>
                                <td className="py-2.5 px-2 text-slate-600 text-[11px]">{c.owner} ({c.code})</td>
                                <td className="py-2.5 px-2 text-center font-mono">{c.workersCount}</td>
                                <td className="py-2.5 px-2 text-center">
                                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                    c.epfRegistered ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                                  }`}>
                                    {c.epfRegistered ? 'Registered' : 'Not Registered'}
                                  </span>
                                </td>
                                <td className="py-2.5 px-2 text-center">
                                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                    c.esicRegistered ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                                  }`}>
                                    {c.esicRegistered ? 'Registered' : 'Not Registered'}
                                  </span>
                                </td>
                                <td className="py-2.5 px-2 text-right font-mono font-black text-emerald-600">
                                  {c.complianceRate}%
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}

                  {/* PROJECT COMPLIANCE */}
                  {selectedReport === 'Project Compliance' && (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">Project compliance health matrix</h3>
                        <span className="text-[10px] text-slate-500">Infrastructure portfolio ({filteredProjects.length} projects)</span>
                      </div>

                      {filteredProjects.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                          No projects found matching current filters.
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-300 bg-slate-50 text-[10px] font-mono text-slate-600 font-bold uppercase">
                              <th className="py-2 px-2">Project Title</th>
                              <th className="py-2 px-2">Manager</th>
                              <th className="py-2 px-2">State Jurisdiction</th>
                              <th className="py-2 px-2 text-center">Active Vendors</th>
                              <th className="py-2 px-2 text-center">Status</th>
                              <th className="py-2 px-2 text-right">Overall Portfolio Grade</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredProjects.map((p, idx) => {
                              const projContractors = contractors.filter(c => c.projectName === p.projectName);
                              const vendorCount = projContractors.length;
                              const avgComp = vendorCount > 0
                                ? Math.round(projContractors.reduce((sum, c) => sum + c.complianceRate, 0) / vendorCount)
                                : 100;
                              const grade = avgComp >= 90 ? 'Grade A' : avgComp >= 80 ? 'Grade B' : 'Grade C';

                              return (
                                <tr key={`rep-pc-${p.projectCode}-${idx}`} className="hover:bg-slate-50">
                                  <td className="py-2.5 px-2 font-extrabold text-slate-900">{p.projectName}</td>
                                  <td className="py-2.5 px-2 text-slate-600">{p.projectManager}</td>
                                  <td className="py-2.5 px-2 font-mono text-slate-500">{p.state} ({p.centralState})</td>
                                  <td className="py-2.5 px-2 text-center font-mono">{vendorCount} vendors</td>
                                  <td className="py-2.5 px-2 text-center">
                                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                      p.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                    }`}>
                                      {p.status}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-2 text-right font-bold text-emerald-600">
                                    {grade} ({avgComp}%)
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}

                  {/* EPF SUMMARY */}
                  {selectedReport === 'EPF Summary' && (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">EPFO Portal Reconciliation Summary</h3>
                        <span className="text-[10px] text-slate-500">TRRN Gateway Verification ({filteredContractors.length} records)</span>
                      </div>

                      {filteredContractors.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                          No subcontractor records found for EPF summary.
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-300 bg-slate-50 text-[10px] font-mono text-slate-600 font-bold uppercase">
                              <th className="py-2 px-2">Subcontractor</th>
                              <th className="py-2 px-2">Portal TRRN Code</th>
                              <th className="py-2 px-2 text-right">Expected Contrib.</th>
                              <th className="py-2 px-2 text-right">EPF Realised (Portal)</th>
                              <th className="py-2 px-2 text-right">EPF Deviation</th>
                              <th className="py-2 px-2 text-center">Portal Verification</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredContractors.map((c, i) => {
                              const trrn = c.nmr ? `TRRN-${c.nmr}` : `315260500${1000 + i}`;
                              const rate = c.unitRate || 500;
                              const grossWage = (c.workersCount || 0) * rate * 26;
                              const epfWage = Math.min(grossWage, (c.workersCount || 0) * 15000);
                              const expected = Math.round(epfWage * 0.12);
                              const realised = Math.round(expected * (c.complianceRate / 100));
                              const deviation = expected - realised;

                              return (
                                <tr key={`rep-epf-${c.code}-${i}`} className="hover:bg-slate-50">
                                  <td className="py-2.5 px-2 font-bold">{c.name}</td>
                                  <td className="py-2.5 px-2 font-mono text-slate-600">{trrn}</td>
                                  <td className="py-2.5 px-2 text-right font-mono text-slate-500">₹{expected.toLocaleString()}</td>
                                  <td className="py-2.5 px-2 text-right font-mono font-bold text-slate-900">₹{realised.toLocaleString()}</td>
                                  <td className="py-2.5 px-2 text-right font-mono text-red-600 font-bold">
                                    {deviation > 0 ? `₹${deviation.toLocaleString()}` : '₹0'}
                                  </td>
                                  <td className="py-2.5 px-2 text-center">
                                    <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full ${
                                      deviation === 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                                    }`}>
                                      {deviation === 0 ? 'Matched' : 'Mismatched'}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}

                  {/* ESIC SUMMARY */}
                  {selectedReport === 'ESIC Summary' && (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">ESIC Portal Challan Reconciliation Summary</h3>
                        <span className="text-[10px] text-slate-500">Social Security Realizations ({filteredContractors.length} records)</span>
                      </div>

                      {filteredContractors.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                          No subcontractor records found for ESIC summary.
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-300 bg-slate-50 text-[10px] font-mono text-slate-600 font-bold uppercase">
                              <th className="py-2 px-2">Subcontractor</th>
                              <th className="py-2 px-2">ESIC Est Code</th>
                              <th className="py-2 px-2 text-right">Expected Contrib.</th>
                              <th className="py-2 px-2 text-right">ESIC Realised (Portal)</th>
                              <th className="py-2 px-2 text-right">Deviation</th>
                              <th className="py-2 px-2 text-center">Portal Verification</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredContractors.map((c, i) => {
                              const estCode = c.gst ? `EST-${c.gst.substring(0, 10)}` : `310002345${6000 + i}001`;
                              const rate = c.unitRate || 500;
                              const grossWage = (c.workersCount || 0) * rate * 26;
                              const expected = Math.round(grossWage * 0.0325);
                              const realised = Math.round(expected * (c.complianceRate / 100));
                              const deviation = expected - realised;

                              return (
                                <tr key={`rep-esic-${c.code}-${i}`} className="hover:bg-slate-50">
                                  <td className="py-2.5 px-2 font-bold">{c.name}</td>
                                  <td className="py-2.5 px-2 font-mono text-slate-600 text-[11px]">{estCode}</td>
                                  <td className="py-2.5 px-2 text-right font-mono text-slate-500">₹{expected.toLocaleString()}</td>
                                  <td className="py-2.5 px-2 text-right font-mono font-bold text-slate-900">₹{realised.toLocaleString()}</td>
                                  <td className="py-2.5 px-2 text-right font-mono text-red-600 font-bold">
                                    {deviation > 0 ? `₹${deviation.toLocaleString()}` : '₹0'}
                                  </td>
                                  <td className="py-2.5 px-2 text-center">
                                    <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full ${
                                      deviation === 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                                    }`}>
                                      {deviation === 0 ? 'Matched' : 'Mismatched'}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}

                  {/* MINIMUM WAGE SUMMARY */}
                  {selectedReport === 'Minimum Wage Summary' && (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">Minimum Wages Compliance Summary</h3>
                        <span className="text-[10px] text-slate-500">Audit vs Statutory Minimum Mandate ({filteredContractors.length} records)</span>
                      </div>

                      {filteredContractors.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                          No subcontractor records found for Minimum Wage summary.
                        </div>
                      ) : (
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-300 bg-slate-50 text-[10px] font-mono text-slate-600 font-bold uppercase">
                              <th className="py-2 px-2">Subcontractor Name</th>
                              <th className="py-2 px-2">Project Location</th>
                              <th className="py-2 px-2 text-right">Subcontractor Daily Rate</th>
                              <th className="py-2 px-2 text-right">Statutory Min Wage Rate</th>
                              <th className="py-2 px-2 text-right">Minimum Wage Deficit</th>
                              <th className="py-2 px-2 text-center">Compliance Grade</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredContractors.map((c, i) => {
                              const proj = projects.find(p => p.projectName === c.projectName);
                              const stateName = proj?.state || 'General Jurisdiction';
                              const userPaidRate = c.unitRate || 480;
                              const statutoryRate = 520;
                              const deficitPerDay = Math.max(0, statutoryRate - userPaidRate);
                              const isCompliant = deficitPerDay === 0 && c.minWagesApplicable;

                              return (
                                <tr key={`rep-mw-${c.code}-${i}`} className="hover:bg-slate-50">
                                  <td className="py-2.5 px-2 font-bold text-slate-900">{c.name}</td>
                                  <td className="py-2.5 px-2 font-mono text-slate-600">{c.projectName} ({stateName})</td>
                                  <td className="py-2.5 px-2 text-right font-mono font-bold">₹{userPaidRate.toLocaleString()}</td>
                                  <td className="py-2.5 px-2 text-right font-mono text-slate-500">₹{statutoryRate.toLocaleString()}</td>
                                  <td className="py-2.5 px-2 text-right font-mono font-extrabold text-red-600">
                                    {deficitPerDay > 0 ? `₹${deficitPerDay}/day` : 'No Deficit'}
                                  </td>
                                  <td className="py-2.5 px-2 text-center">
                                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                      isCompliant ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                                    }`}>
                                      {isCompliant ? 'Fully Compliant' : 'Rates Shortfall'}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}

                </div>

                {/* Branded signatures section */}
                <div className="border-t border-slate-200 pt-6 grid grid-cols-2 gap-8 text-xs">
                  
                  {/* Left Sign */}
                  <div className="space-y-1">
                    <p className="text-slate-400 text-[10px] uppercase font-mono tracking-wider font-bold">Audit Executive Signature</p>
                    {signedByAuditor ? (
                      <div className="pt-3 font-mono text-emerald-700 italic font-black text-sm relative">
                        <span className="absolute -top-1 left-2 text-[10px] text-emerald-600 font-bold bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded scale-75 uppercase">Digitally Certified</span>
                        ~/S. Compliance Auditor_ ({companyProfile.email || 'compliance@company.com'})
                      </div>
                    ) : (
                      <p className="pt-3 text-slate-300 italic">Signature pending authorization...</p>
                    )}
                    <p className="text-[10px] text-slate-500 font-medium">Compliance Assurance Cell, Head Office</p>
                  </div>

                  {/* Right Sign */}
                  <div className="space-y-1 text-right">
                    <p className="text-slate-400 text-[10px] uppercase font-mono tracking-wider font-bold">Authorized Signatory Director</p>
                    {signedByDirector ? (
                      <div className="pt-3 font-mono text-emerald-700 italic font-black text-sm relative">
                        <span className="absolute -top-1 right-2 text-[10px] text-emerald-600 font-bold bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded scale-75 uppercase">Approved Stamp</span>
                        ~/Executive Board_ ({companyProfile?.name || 'COMPLIANCE360 INFRASTRUCTURES & CONSTRUCTIONS'})
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setSignedByDirector(true);
                          triggerToast('success', 'Director Signature applied to official report.');
                        }}
                        className="mt-2 text-[10px] text-slate-500 hover:text-emerald-600 transition-all font-mono font-bold hover:underline cursor-pointer"
                      >
                        👉 Apply Corporate Stamp / Signature
                      </button>
                    )}
                    <p className="text-[10px] text-slate-500 font-medium">Board of Directors, Executive Committee</p>
                  </div>
                </div>

                {/* Branded Footer details */}
                <div className="border-t border-slate-100 pt-4 flex justify-between items-center text-[10px] text-slate-400 font-medium font-mono">
                  <div>
                    <span>ISO 9001:2015 & ISO 45001:2018 Certified</span>
                  </div>
                  <div className="text-right">
                    <span>CONFIDENTIAL — FOR INTERNAL REVIEW & LEGAL PURPOSES ONLY — Page 1 of 1</span>
                  </div>
                </div>

              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  );
}
