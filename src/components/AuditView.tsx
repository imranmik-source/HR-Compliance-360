/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  ShieldCheck, AlertTriangle, CheckCircle2, XCircle, Search, Filter, 
  ChevronDown, DollarSign, Eye, ShieldAlert, Check, X, Edit3, Save,
  RotateCcw, Sparkles, TrendingDown, ClipboardCheck, ArrowDownRight,
  TrendingUp, Download, Info, AlertCircle, RefreshCw, Layers, Upload, FileSpreadsheet,
  BarChart3, PieChart, Printer, Sliders, Database, Building2, Users, ArrowUpRight, Activity,
  Trash2, Plus, Scale, Lock, FileText, Send, FileCheck
} from 'lucide-react';
import { Project, SubContractor, CompanyProfile } from '../types';

interface AuditViewProps {
  projects: Project[];
  contractors: SubContractor[];
  userRole: string;
  companyProfile?: CompanyProfile;
}

export interface AuditRecord {
  id: string;
  projectCode: string;
  projectName: string;
  vendorCode: string;
  vendorName: string;
  wageMonth: string;

  // Source Workspace tracking
  sourceWorkspace?: 'EPF ECR Reconciliation' | 'ESIC Monthly Challan' | 'Minimum Wage Engine' | 'Payment of Wages Audit' | 'Labour Arbitration' | 'Manual Audit Case' | 'Bulk Upload';
  shortfallCategory?: string;

  // EPF audit findings
  epfStatus: 'Compliant' | 'Discrepancy' | 'Unpaid' | 'Not Checked';
  epfAmount: number;
  epfRemarks: string;

  // ESIC audit findings
  esicStatus: 'Compliant' | 'Discrepancy' | 'Unpaid' | 'Not Checked';
  esicAmount: number;
  esicRemarks: string;

  // Minimum Wage audit findings
  minWageStatus: 'Compliant' | 'Non-Compliant';
  minWageDeficit: number;

  // Late Wage audit findings
  lateWageStatus: 'Compliant' | 'Late Payment';
  lateWageDays: number;

  // Recovery ledger values
  recoveryAmount: number;
  recoveredAmount: number;
  recoveryStatus: 'Pending' | 'Recovered' | 'Waived';
  
  remarks: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  isFrozen?: boolean;
  frozenAt?: string;
  frozenBy?: string;
  auditedBy: string;
  auditDate: string;
}

const LOCAL_STORAGE_KEY = 'compliance360_audit_records';

const defaultInitialRecords: AuditRecord[] = [];

export default function AuditView({
  projects,
  contractors,
  userRole,
  companyProfile
}: AuditViewProps) {
  
  // Initial audit logs loaded from LocalStorage (with prefilled mock data removed)
  const [records, setRecords] = useState<AuditRecord[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Remove mock records (AUD-2026-001..005, SYNC-*) if present
          const clean = parsed.filter((r: any) => !r.id?.startsWith('AUD-2026-00') && !r.id?.startsWith('SYNC-'));
          return clean;
        }
      }
    } catch (e) {
      console.error('Error loading audit records from localStorage:', e);
    }
    return [];
  });

  // Helper to persist records
  const updateRecordsWithStorage = (updater: (prev: AuditRecord[]) => AuditRecord[]) => {
    setRecords(prev => {
      const next = updater(prev);
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
      } catch (e) {
        console.error('Error saving audit records to localStorage:', e);
      }
      return next;
    });
  };

  // Selection & Modal States for Data Removal
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showClearConfirmModal, setShowClearConfirmModal] = useState<boolean>(false);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState<boolean>(false);

  const handleClearAllData = () => {
    updateRecordsWithStorage(() => []);
    setSelectedIds([]);
    setShowClearConfirmModal(false);
    triggerToast('success', 'All Statutory Audit entries & mock data cleared. Ready for fresh entries!');
  };

  const handleDeleteRecord = (id: string) => {
    updateRecordsWithStorage(prev => prev.filter(r => r.id !== id));
    setSelectedIds(prev => prev.filter(sId => sId !== id));
    triggerToast('success', `Audit record ${id} removed successfully.`);
  };

  const handleConfirmBulkDelete = () => {
    if (selectedIds.length === 0) return;
    const count = selectedIds.length;
    updateRecordsWithStorage(prev => prev.filter(r => !selectedIds.includes(r.id)));
    setSelectedIds([]);
    setShowBulkDeleteModal(false);
    triggerToast('success', `Successfully removed ${count} selected audit record(s).`);
  };

  // Sub Tabs selection: 'compliance' | 'recovery'
  const [subTab, setSubTab] = useState<'compliance' | 'recovery'>('compliance');

  // HR-to-Finance Demand Letter modal record
  const [selectedLetterRecord, setSelectedLetterRecord] = useState<AuditRecord | null>(null);

  // Search/Filters states
  const [filterProject, setFilterProject] = useState<string>('All');
  const [filterVendor, setFilterVendor] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [filterWorkspace, setFilterWorkspace] = useState<string>('All');
  const [filterRiskTier, setFilterRiskTier] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Manual Audit Modal/Input states
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newProj, setNewProj] = useState<string>(projects[0]?.projectCode || '');
  const [newVendor, setNewVendor] = useState<string>(contractors[0]?.code || '');
  const [newMonth, setNewMonth] = useState<string>('2026-05');
  
  const [newEpfStatus, setNewEpfStatus] = useState<AuditRecord['epfStatus']>('Compliant');
  const [newEpfAmount, setNewEpfAmount] = useState<string>('0');
  
  const [newEsicStatus, setNewEsicStatus] = useState<AuditRecord['esicStatus']>('Compliant');
  const [newEsicAmount, setNewEsicAmount] = useState<string>('0');

  const [newMinWageStatus, setNewMinWageStatus] = useState<AuditRecord['minWageStatus']>('Compliant');
  const [newMinWageDeficit, setNewMinWageDeficit] = useState<string>('0');

  const [newLateWageStatus, setNewLateWageStatus] = useState<AuditRecord['lateWageStatus']>('Compliant');
  const [newLateWageDays, setNewLateWageDays] = useState<string>('0');

  const [newRecoveryAmount, setNewRecoveryAmount] = useState<string>('0');
  const [newRemarks, setNewRemarks] = useState<string>('');

  // Inline remarks editing mode
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingRemarks, setEditingRemarks] = useState<string>('');

  // Toasts
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const triggerToast = (type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  // --- BULK UPLOAD STATE ---
  const [showBulkUpload, setShowBulkUpload] = useState<boolean>(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [dragActive, setDragActive] = useState<boolean>(false);

  // Dynamic template exporter
  const handleDownloadTemplate = () => {
    const headers = [
      'Wage Month',
      'Project Code',
      'Subcontractor Code',
      'EPF Status',
      'EPF Paid Amount',
      'ESIC Status',
      'ESIC Paid Amount',
      'Minimum Wage Status',
      'Wage Deficit',
      'Late Wage Status',
      'Late Wage Delay Days',
      'Recovery Penalty Amount',
      'Remarks'
    ];

    const formatCell = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const sampleRows = [
      ['2026-05', projects[0]?.projectCode || 'PRJ-BLR-001', contractors[0]?.code || 'CON-001', 'Compliant', '374400', 'Compliant', '124800', 'Compliant', '0', 'On-Time Payment', '0', '0', 'All statutory uploads verified clean'],
      ['2026-05', projects[1]?.projectCode || 'PRJ-MUM-002', contractors[1]?.code || 'CON-003', 'Discrepancy', '480000', 'Discrepancy', '160000', 'Non-Compliant', '84000', 'Late Payment', '9', '308000', 'Deficits in EPF and ESIC payments. Wage rate gap of 84000 detected.']
    ];

    const formattedHeaders = headers.map(formatCell).join(',');
    const formattedRows = sampleRows.map(row => row.map(formatCell).join(','));
    const csvString = "\uFEFF" + [formattedHeaders, ...formattedRows].join('\n');

    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "statutory_audit_recovery_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerToast('success', 'Statutory Audit Template CSV downloaded!');
  };

  // CSV Simple robust Parser
  const parseCSV = (text: string) => {
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) return [];
    
    const parsed: any[] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      const cols: string[] = [];
      let currentVal = '';
      let inQuotes = false;
      
      for (let j = 0; j < line.length; j++) {
        const char = line[j];
        if (char === '"' || char === "'") {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          cols.push(currentVal.trim());
          currentVal = '';
        } else {
          currentVal += char;
        }
      }
      cols.push(currentVal.trim());
      
      if (cols.length < 3) continue;
      
      const wageMonth = cols[0] || '2026-05';
      const projectCode = cols[1] || '';
      const vendorCode = cols[2] || '';
      
      const epfStatus = (cols[3] || 'Compliant') as AuditRecord['epfStatus'];
      const epfAmount = Number(cols[4]) || 0;
      
      const esicStatus = (cols[5] || 'Compliant') as AuditRecord['esicStatus'];
      const esicAmount = Number(cols[6]) || 0;
      
      const minWageStatus = (cols[7] || 'Compliant') as AuditRecord['minWageStatus'];
      const minWageDeficit = Number(cols[8]) || 0;
      
      const lateWageStatus = (cols[9] || 'Compliant') as AuditRecord['lateWageStatus'];
      const lateWageDays = Number(cols[10]) || 0;
      
      const recoveryAmount = Number(cols[11]) || 0;
      const remarks = cols[12] || 'Bulk imported statutory audit log.';
      
      parsed.push({
        wageMonth,
        projectCode,
        vendorCode,
        epfStatus,
        epfAmount,
        esicStatus,
        esicAmount,
        minWageStatus,
        minWageDeficit,
        lateWageStatus,
        lateWageDays,
        recoveryAmount,
        remarks
      });
    }
    return parsed;
  };

  const processUploadFile = (file: File) => {
    if (!file.name.endsWith('.csv')) {
      triggerToast('error', 'Only standard CSV files are accepted.');
      return;
    }
    setUploadFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) {
        triggerToast('error', 'The uploaded file is empty.');
        return;
      }
      try {
        const rows = parseCSV(text);
        if (rows.length === 0) {
          triggerToast('error', 'No valid rows found in template. Please verify columns.');
          return;
        }
        setParsedRows(rows);
        triggerToast('success', `Successfully parsed ${rows.length} rows from CSV file.`);
      } catch (err) {
        triggerToast('error', 'Failed to parse file. Please use the provided template.');
      }
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processUploadFile(file);
  };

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
      processUploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleCommitImport = () => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Read Only users cannot bulk import audit files.');
      return;
    }

    const newRecords: AuditRecord[] = parsedRows.map((row, idx) => {
      const targetProj = projects.find(p => p.projectCode === row.projectCode);
      const targetVendor = contractors.find(c => c.code === row.vendorCode);
      
      const pName = targetProj ? targetProj.projectName : 'Unregistered Project';
      const vName = targetVendor ? targetVendor.name : 'Unregistered Contractor';
      
      const nextId = `AUD-2026-B${records.length + idx + 1}`;
      
      const calculatedRecovery = row.recoveryAmount || 
        ((row.epfStatus === 'Discrepancy' || row.epfStatus === 'Unpaid' ? 10000 : 0) +
         (row.esicStatus === 'Discrepancy' || row.esicStatus === 'Unpaid' ? 5000 : 0) +
         Number(row.minWageDeficit));

      return {
        id: nextId,
        projectCode: row.projectCode,
        projectName: pName,
        vendorCode: row.vendorCode,
        vendorName: vName,
        wageMonth: row.wageMonth,
        epfStatus: row.epfStatus,
        epfAmount: row.epfAmount,
        epfRemarks: row.epfStatus === 'Compliant' ? 'No mismatch.' : 'Issues discovered.',
        esicStatus: row.esicStatus,
        esicAmount: row.esicAmount,
        esicRemarks: row.esicStatus === 'Compliant' ? 'No mismatch.' : 'Issues discovered.',
        minWageStatus: row.minWageStatus,
        minWageDeficit: row.minWageDeficit,
        lateWageStatus: row.lateWageStatus,
        lateWageDays: row.lateWageDays,
        recoveryAmount: calculatedRecovery,
        recoveredAmount: 0,
        recoveryStatus: calculatedRecovery > 0 ? 'Pending' : 'Recovered',
        remarks: row.remarks || 'Bulk imported statutory audit log.',
        status: 'Pending',
        auditedBy: `${userRole} (Bulk Import)`,
        auditDate: new Date().toISOString().split('T')[0]
      };
    });

    updateRecordsWithStorage(prev => [...newRecords, ...prev]);
    setShowBulkUpload(false);
    setUploadFile(null);
    setParsedRows([]);
    triggerToast('success', `Committed ${newRecords.length} bulk audit records to ledger!`);
  };

  // Helper mappings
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

  // --- AUTOMATIC MULTI-WORKSPACE RECONCILIATION ON MOUNT ---
  useEffect(() => {
    try {
      const fetched: AuditRecord[] = [];

      // 1. Reconcile EPF Workspace
      const epfSaved = localStorage.getItem('compliance360_epf_records');
      if (epfSaved) {
        const epfRows = JSON.parse(epfSaved);
        if (Array.isArray(epfRows)) {
          epfRows.forEach((r: any) => {
            const expectedEPF = Math.round((r.epfWage || 0) * 0.12);
            const shortfall = Math.max(0, expectedEPF - (r.actualEPF || 0));
            if (shortfall > 0 || r.delayDays > 0) {
              const penalty = shortfall + (r.delayDays > 0 ? Math.round(expectedEPF * 0.01 * (r.delayDays / 30)) : 0);
              fetched.push({
                id: `SYNC-EPF-${r.id || Math.floor(100 + Math.random() * 900)}`,
                sourceWorkspace: 'EPF ECR Reconciliation',
                shortfallCategory: 'EPF ECR Short Deposit',
                projectCode: r.projectCode || projects[0]?.projectCode || '',
                projectName: projectNamesMap[r.projectCode] || r.projectName || projects[0]?.projectName || 'General',
                vendorCode: r.vendorCode || contractors[0]?.code || '',
                vendorName: vendorNamesMap[r.vendorCode] || r.vendorName || contractors[0]?.name || 'Subcontractor',
                wageMonth: r.month || '2026-05',
                epfStatus: shortfall > 0 ? 'Discrepancy' : 'Compliant',
                epfAmount: shortfall,
                epfRemarks: `EPF expected ₹${expectedEPF.toLocaleString()} vs deposited ₹${(r.actualEPF || 0).toLocaleString()}. Shortfall: ₹${shortfall.toLocaleString()}.`,
                esicStatus: 'Compliant',
                esicAmount: 0,
                esicRemarks: 'Auto-reconciled from EPF Workspace.',
                minWageStatus: 'Compliant',
                minWageDeficit: 0,
                lateWageStatus: r.delayDays > 0 ? 'Late Payment' : 'Compliant',
                lateWageDays: r.delayDays || 0,
                recoveryAmount: penalty,
                recoveredAmount: 0,
                recoveryStatus: 'Pending',
                remarks: `EPF ECR Shortfall ₹${shortfall.toLocaleString()} + 7Q late filing penalty. Auto-reconciled from EPF workspace.`,
                status: 'Pending',
                auditedBy: 'Compliance Workspace Reconciliation Engine',
                auditDate: new Date().toISOString().split('T')[0]
              });
            }
          });
        }
      }

      if (fetched.length > 0) {
        updateRecordsWithStorage(prev => {
          const existingIds = new Set(prev.map(p => p.id));
          const toAdd = fetched.filter(f => !existingIds.has(f.id));
          return [...toAdd, ...prev];
        });
      }
    } catch (e) {
      console.error('Auto reconciliation error:', e);
    }
  }, [projects, contractors, vendorNamesMap, projectNamesMap]);

  // Computed metric KPI stats
  const metrics = useMemo(() => {
    const audited = records.length;
    const approved = records.filter(r => r.status === 'Approved').length;
    const rate = audited > 0 ? Math.round((approved / audited) * 100) : 0;
    
    const totalPenalties = records.reduce((sum, r) => sum + r.recoveryAmount, 0);
    const totalRecovered = records.reduce((sum, r) => sum + r.recoveredAmount, 0);
    const totalWaived = records.reduce((sum, r) => sum + (r.recoveryStatus === 'Waived' ? (r.recoveryAmount - r.recoveredAmount) : 0), 0);
    const pendingRecovery = totalPenalties - totalRecovered - totalWaived;

    return { audited, approved, complianceRate: rate, totalPenalties, totalRecovered, pendingRecovery };
  }, [records]);

  // BI Analytics Engine Memo
  const biAnalytics = useMemo(() => {
    const totalGrossLiability = records.reduce((sum, r) => sum + r.recoveryAmount, 0);
    const totalRecovered = records.reduce((sum, r) => sum + r.recoveredAmount, 0);
    const totalWaived = records.reduce((sum, r) => sum + (r.recoveryStatus === 'Waived' ? (r.recoveryAmount - r.recoveredAmount) : 0), 0);
    const netPending = Math.max(0, totalGrossLiability - totalRecovered - totalWaived);

    // Workspace breakdown
    const workspaceMap: Record<string, { name: string; total: number; recovered: number; count: number; colorBar: string; textColor: string; badgeBg: string }> = {
      'EPF ECR Reconciliation': { name: 'EPF ECR Reconciliation', total: 0, recovered: 0, count: 0, colorBar: 'bg-emerald-500', textColor: 'text-emerald-400', badgeBg: 'bg-emerald-500/10 border-emerald-500/20' },
      'ESIC Monthly Challan': { name: 'ESIC Monthly Challan', total: 0, recovered: 0, count: 0, colorBar: 'bg-cyan-500', textColor: 'text-cyan-400', badgeBg: 'bg-cyan-500/10 border-cyan-500/20' },
      'Minimum Wage Engine': { name: 'Minimum Wage Engine', total: 0, recovered: 0, count: 0, colorBar: 'bg-amber-500', textColor: 'text-amber-400', badgeBg: 'bg-amber-500/10 border-amber-500/20' },
      'Payment of Wages Audit': { name: 'Payment of Wages Audit', total: 0, recovered: 0, count: 0, colorBar: 'bg-purple-500', textColor: 'text-purple-400', badgeBg: 'bg-purple-500/10 border-purple-500/20' },
      'Labour Arbitration': { name: 'Labour Arbitration & Claims', total: 0, recovered: 0, count: 0, colorBar: 'bg-rose-500', textColor: 'text-rose-400', badgeBg: 'bg-rose-500/10 border-rose-500/20' },
      'Manual / Bulk Upload': { name: 'Manual / Bulk Imports', total: 0, recovered: 0, count: 0, colorBar: 'bg-slate-500', textColor: 'text-slate-400', badgeBg: 'bg-slate-500/10 border-slate-500/20' }
    };

    // Subcontractor map
    const contractorMap: Record<string, { code: string; name: string; total: number; recovered: number; count: number; pending: number }> = {};

    // Project map
    const projectMap: Record<string, { code: string; name: string; total: number; recovered: number; count: number; pending: number }> = {};

    records.forEach(r => {
      const wsKey = (r.sourceWorkspace && workspaceMap[r.sourceWorkspace]) ? r.sourceWorkspace : 'Manual / Bulk Upload';
      workspaceMap[wsKey].total += r.recoveryAmount;
      workspaceMap[wsKey].recovered += r.recoveredAmount;
      workspaceMap[wsKey].count += 1;

      // Contractor
      if (!contractorMap[r.vendorCode]) {
        contractorMap[r.vendorCode] = { code: r.vendorCode, name: r.vendorName, total: 0, recovered: 0, count: 0, pending: 0 };
      }
      contractorMap[r.vendorCode].total += r.recoveryAmount;
      contractorMap[r.vendorCode].recovered += r.recoveredAmount;
      contractorMap[r.vendorCode].count += 1;
      if (r.recoveryStatus === 'Pending') {
        contractorMap[r.vendorCode].pending += (r.recoveryAmount - r.recoveredAmount);
      }

      // Project
      if (!projectMap[r.projectCode]) {
        projectMap[r.projectCode] = { code: r.projectCode, name: r.projectName, total: 0, recovered: 0, count: 0, pending: 0 };
      }
      projectMap[r.projectCode].total += r.recoveryAmount;
      projectMap[r.projectCode].recovered += r.recoveredAmount;
      projectMap[r.projectCode].count += 1;
      if (r.recoveryStatus === 'Pending') {
        projectMap[r.projectCode].pending += (r.recoveryAmount - r.recoveredAmount);
      }
    });

    const topContractors = Object.values(contractorMap).sort((a, b) => b.total - a.total);
    const topProjects = Object.values(projectMap).sort((a, b) => b.total - a.total);

    // Compliance Risk Score (0-100%)
    const riskIndex = totalGrossLiability > 0 ? Math.min(100, Math.round((netPending / totalGrossLiability) * 100)) : 0;

    return {
      totalGrossLiability,
      totalRecovered,
      totalWaived,
      netPending,
      workspaceMap,
      topContractors,
      topProjects,
      riskIndex
    };
  }, [records]);

  // Apply filters to records list
  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      const matchProject = filterProject === 'All' || r.projectCode === filterProject;
      const matchVendor = filterVendor === 'All' || r.vendorCode === filterVendor;
      const matchStatus = filterStatus === 'All' || 
        (subTab === 'compliance' ? r.status === filterStatus : r.recoveryStatus === filterStatus);

      const matchWorkspace = filterWorkspace === 'All' || (r.sourceWorkspace || 'Manual / Bulk Upload') === filterWorkspace;

      const matchRiskTier = filterRiskTier === 'All' ||
        (filterRiskTier === 'High' && r.recoveryAmount >= 150000) ||
        (filterRiskTier === 'Medium' && r.recoveryAmount >= 50000 && r.recoveryAmount < 150000) ||
        (filterRiskTier === 'Low' && r.recoveryAmount < 50000);

      const queryLower = searchQuery.toLowerCase().trim();
      const matchSearch = queryLower === '' ||
        r.projectName.toLowerCase().includes(queryLower) ||
        r.vendorName.toLowerCase().includes(queryLower) ||
        r.id.toLowerCase().includes(queryLower) ||
        (r.sourceWorkspace && r.sourceWorkspace.toLowerCase().includes(queryLower)) ||
        (r.shortfallCategory && r.shortfallCategory.toLowerCase().includes(queryLower)) ||
        r.remarks.toLowerCase().includes(queryLower);

      return matchProject && matchVendor && matchStatus && matchWorkspace && matchRiskTier && matchSearch;
    });
  }, [records, filterProject, filterVendor, filterStatus, filterWorkspace, filterRiskTier, searchQuery, subTab]);

  // Handle Approve & Freeze Link
  const handleApprove = (id: string) => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Read Only users cannot modify compliance audits.');
      return;
    }
    updateRecordsWithStorage(prev => prev.map(r => {
      if (r.id === id) {
        const hasApprovedNote = r.remarks.includes('[Approved & Frozen');
        return {
          ...r,
          status: 'Approved',
          isFrozen: true,
          frozenAt: new Date().toISOString(),
          frozenBy: userRole,
          remarks: hasApprovedNote ? r.remarks : r.remarks + ` [Approved & Frozen by HR Compliance on ${new Date().toISOString().split('T')[0]}. Active in Finance Recovery Ledger.]`
        };
      }
      return r;
    }));
    triggerToast('success', `Audit ${id} APPROVED. Subcontractor & Project Link is FROZEN & transferred to Finance Recovery Ledger.`);
  };

  // Handle Reject & Freeze Link
  const handleReject = (id: string) => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Read Only users cannot modify compliance audits.');
      return;
    }
    updateRecordsWithStorage(prev => prev.map(r => {
      if (r.id === id) {
        const hasRejectedNote = r.remarks.includes('[Rejected & Frozen');
        return {
          ...r,
          status: 'Rejected',
          isFrozen: true,
          frozenAt: new Date().toISOString(),
          frozenBy: userRole,
          remarks: hasRejectedNote ? r.remarks : r.remarks + ` [Rejected & Frozen by Compliance on ${new Date().toISOString().split('T')[0]}. Non-compliance logged.]`
        };
      }
      return r;
    }));
    triggerToast('success', `Audit ${id} REJECTED. Subcontractor & Project Link is FROZEN. Compliance breach recorded.`);
  };

  // Quick Action: Mark Deducted & Freeze Data & Publish HR-to-Finance Demand Letter
  const handleMarkRecovered = (id: string) => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Read Only users cannot manage finance recoveries.');
      return;
    }
    let updatedRecord: AuditRecord | null = null;
    updateRecordsWithStorage(prev => prev.map(r => {
      if (r.id === id) {
        const hasDeductedNote = r.remarks.includes('[Deduction executed & Frozen');
        const item: AuditRecord = {
          ...r,
          status: 'Approved',
          recoveredAmount: r.recoveryAmount,
          recoveryStatus: 'Recovered',
          isFrozen: true,
          frozenAt: new Date().toISOString(),
          frozenBy: `${userRole} (Finance & Payroll)`,
          remarks: hasDeductedNote ? r.remarks : r.remarks + ` [Deduction executed & Audit Closed by Finance. Ledger entry frozen & HR-to-Finance Memo published.]`
        };
        updatedRecord = item;
        return item;
      }
      return r;
    }));
    if (updatedRecord) {
      setSelectedLetterRecord(updatedRecord);
    }
    triggerToast('success', `Deduction marked & ledger entry FROZEN permanently! HR-to-Finance Demand Letter generated.`);
  };

  // Quick Action: Waive & Freeze
  const handleWaivePenalty = (id: string) => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Read Only users cannot manage finance recoveries.');
      return;
    }
    updateRecordsWithStorage(prev => prev.map(r => {
      if (r.id === id) {
        const hasWaivedNote = r.remarks.includes('[Penalty waived & Frozen');
        return {
          ...r,
          status: 'Approved',
          recoveryStatus: 'Waived',
          isFrozen: true,
          frozenAt: new Date().toISOString(),
          frozenBy: `${userRole} (Corporate Admin)`,
          remarks: hasWaivedNote ? r.remarks : r.remarks + ` [Penalty waived & Entry frozen on Corporate Approval - Audit Closed.]`
        };
      }
      return r;
    }));
    triggerToast('success', `Penalty of ${id} waived & Entry FROZEN. Audit Closed.`);
  };

  // Edit Remarks
  const startEditing = (id: string, text: string) => {
    setEditingId(id);
    setEditingRemarks(text);
  };

  const saveRemarks = (id: string) => {
    updateRecordsWithStorage(prev => prev.map(r => {
      if (r.id === id) {
        return { ...r, remarks: editingRemarks };
      }
      return r;
    }));
    setEditingId(null);
    triggerToast('success', 'Remarks updated.');
  };

  // Handle add record manually
  const handleCreateAudit = (e: React.FormEvent) => {
    e.preventDefault();

    if (userRole === 'Read Only User') {
      triggerToast('error', 'Read Only users cannot register new audits.');
      return;
    }

    const nextId = `AUD-2026-0${records.length + 1}`;
    const calculatedRecovery = Number(newRecoveryAmount) || 
      ((newEpfStatus === 'Discrepancy' || newEpfStatus === 'Unpaid' ? 10000 : 0) +
       (newEsicStatus === 'Discrepancy' || newEsicStatus === 'Unpaid' ? 5000 : 0) +
       Number(newMinWageDeficit));

    const newRec: AuditRecord = {
      id: nextId,
      projectCode: newProj,
      projectName: projectNamesMap[newProj] || 'Custom Project Scope',
      vendorCode: newVendor,
      vendorName: vendorNamesMap[newVendor] || 'Custom Vendor',
      wageMonth: newMonth,
      epfStatus: newEpfStatus,
      epfAmount: Number(newEpfAmount) || 0,
      epfRemarks: newEpfStatus === 'Compliant' ? 'No mismatch.' : 'Issues discovered.',
      esicStatus: newEsicStatus,
      esicAmount: Number(newEsicAmount) || 0,
      esicRemarks: newEsicStatus === 'Compliant' ? 'No mismatch.' : 'Issues discovered.',
      minWageStatus: newMinWageStatus,
      minWageDeficit: Number(newMinWageDeficit) || 0,
      lateWageStatus: newLateWageStatus,
      lateWageDays: Number(newLateWageDays) || 0,
      recoveryAmount: calculatedRecovery,
      recoveredAmount: 0,
      recoveryStatus: calculatedRecovery > 0 ? 'Pending' : 'Recovered',
      remarks: newRemarks || 'Manual compliance audit finalized by auditor.',
      status: 'Pending',
      auditedBy: `${userRole} (${userRole === 'Corporate Admin' ? 'imran.mik@gmail.com' : 'audits@internal.net'})`,
      auditDate: new Date().toISOString().split('T')[0]
    };

    updateRecordsWithStorage(prev => [newRec, ...prev]);
    setShowAddForm(false);
    setNewRemarks('');
    setNewMinWageDeficit('0');
    setNewRecoveryAmount('0');
    setNewLateWageDays('0');
    triggerToast('success', `Audit record ${nextId} created. Review and authorization pending.`);
  };

  // Export Consolidated BI Executive CSV
  const handleExportBIReport = () => {
    const headers = [
      'Audit ID',
      'Workspace Source',
      'Shortfall Category',
      'Project Code',
      'Project Name',
      'Subcontractor Code',
      'Subcontractor Name',
      'Wage Month',
      'Liability Amount (INR)',
      'Recovered Amount (INR)',
      'Outstanding Balance (INR)',
      'Recovery Status',
      'Remarks',
      'Audited By',
      'Audit Date'
    ];

    const rows = filteredRecords.map(r => [
      `"${r.id}"`,
      `"${r.sourceWorkspace || 'Manual Audit'}"`,
      `"${r.shortfallCategory || 'General Discrepancy'}"`,
      `"${r.projectCode}"`,
      `"${r.projectName}"`,
      `"${r.vendorCode}"`,
      `"${r.vendorName}"`,
      `"${r.wageMonth}"`,
      r.recoveryAmount,
      r.recoveredAmount,
      r.recoveryStatus === 'Waived' ? 0 : (r.recoveryAmount - r.recoveredAmount),
      `"${r.recoveryStatus}"`,
      `"${(r.remarks || '').replace(/"/g, '""')}"`,
      `"${r.auditedBy}"`,
      `"${r.auditDate}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Compliance360_Consolidated_BI_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerToast('success', 'Consolidated BI Executive CSV Report downloaded!');
  };

  const handlePrintBIReport = () => {
    window.print();
  };

  // Download Official Memo Letter as Text File (.txt)
  const handleDownloadMemoText = (rec: AuditRecord) => {
    const brandName = companyProfile?.name || 'COMPLIANCE360 INFRASTRUCTURES & CONSTRUCTIONS';
    const content = `================================================================================
OFFICIAL INTER-DEPARTMENTAL RECOVERY DEMAND MEMORANDUM
${brandName.toUpperCase()}
Corporate HR & Statutory Audit Division ${companyProfile?.cin ? `| CIN: ${companyProfile.cin}` : ''}
================================================================================

MEMORANDUM REF: HR/FIN-REC/${rec.id}
DATE: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
STATUS: FROZEN & PUBLISHED TO FINANCE RECOVERY LEDGER

FROM: Department of Human Resources & Statutory Compliance (Statutory Audit Cell)
TO:   Department of Finance, Accounts & Subcontractor Billing (IPC Desk)

SUBJECT: Official Order for Recovery Deduction of INR ${rec.recoveryAmount.toLocaleString()} from Subcontractor Monthly Progress Bill

1. DETAILS OF SUBCONTRACTOR & PROJECT LINK:
--------------------------------------------------------------------------------
Subcontractor Firm : ${rec.vendorName} (${rec.vendorCode})
Project Site       : ${rec.projectName} (${rec.projectCode})
Wage Audit Month   : ${rec.wageMonth}
Reconciliation     : ${rec.sourceWorkspace || 'Statutory Audit Workspace'}

2. ITEMIZED COMPLIANCE SHORTFALL & PENALTY BREAKUP:
--------------------------------------------------------------------------------
- EPF Deposit Audit       : ${rec.epfStatus} | INR ${rec.epfAmount.toLocaleString()}
- ESIC Deposit Audit      : ${rec.esicStatus} | INR ${rec.esicAmount.toLocaleString()}
- Minimum Wage Deficit    : ${rec.minWageStatus} | INR ${rec.minWageDeficit.toLocaleString()}
- Late Wage / Admin Fee   : ${rec.lateWageDays} Days Delay
--------------------------------------------------------------------------------
TOTAL AUTHORIZED FINANCE RECOVERY DEDUCTION: INR ${rec.recoveryAmount.toLocaleString()}
--------------------------------------------------------------------------------

3. MANDATORY EXECUTIVE INSTRUCTION:
The Human Resources & Compliance Division has officially audited and verified the statutory shortfalls listed above. Finance is instructed to execute an immediate deduction of INR ${rec.recoveryAmount.toLocaleString()} from the subcontractor's upcoming Interim Progress Bill. Upon deduction, all underlying audit entries shall remain officially frozen in the Statutory Audit Ledger.

4. AUTHORIZATION SIGNATURES:
- Digitally Signed by HR Auditor & Compliance Officer
- Acknowledged & Received by Finance Lead

================================================================================
Generated via Compliance360 HR & Statutory Recovery System
================================================================================`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Memo_HR_FIN_REC_${rec.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    triggerToast('success', `Memo HR/FIN-REC/${rec.id} document exported successfully.`);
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

      {/* Page Title & Module Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
              Module 9
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-100">
              Statutory Audit & Recovery Dashboard
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Reconciliation review engine. Authorize subcontractor statutory clearances, track minimum wage deficits, calculate late payment penalties, and execute financial recoveries.
          </p>
        </div>

        {/* Audit actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowClearConfirmModal(true)}
            title="Clear all audit entries and mock data"
            className="flex items-center gap-1.5 font-bold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer shadow border bg-rose-950/80 hover:bg-rose-900 border-rose-800 text-rose-300"
          >
            <Trash2 size={14} className="text-rose-400" />
            <span>Clear All Data</span>
          </button>
          <button
            onClick={() => {
              setShowBulkUpload(!showBulkUpload);
              setShowAddForm(false);
            }}
            className={`flex items-center gap-1.5 font-bold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer shadow border ${
              showBulkUpload
                ? 'bg-slate-800 border-emerald-500 text-emerald-400'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300 hover:text-slate-100'
            }`}
          >
            <Layers size={14} className={showBulkUpload ? 'text-emerald-400' : 'text-slate-400'} /> Bulk Upload
          </button>
          <button
            onClick={() => {
              setShowAddForm(!showAddForm);
              setShowBulkUpload(false);
            }}
            className={`flex items-center gap-1.5 font-bold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer shadow border ${
              showAddForm
                ? 'bg-slate-800 border-emerald-500 text-emerald-400'
                : 'bg-emerald-600 hover:bg-emerald-500 border-transparent text-slate-950'
            }`}
          >
            <ShieldAlert size={14} /> New Case
          </button>
        </div>
      </div>

      {/* KPI Cards section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        {/* Total Audits */}
        <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-2xl relative overflow-hidden">
          <div className="absolute right-2 top-2 text-slate-800 opacity-20">
            <ClipboardCheck size={70} />
          </div>
          <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Total Audited Cases</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-100 font-mono">{metrics.audited}</span>
            <span className="text-[10px] text-emerald-400 font-mono">100% cataloged</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">Cleared vs discrepancy cases</p>
        </div>

        {/* Global Compliance rate */}
        <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-2xl relative overflow-hidden">
          <div className="absolute right-2 top-2 text-emerald-500/10 opacity-25">
            <CheckCircle2 size={70} />
          </div>
          <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Approved Clean Audits</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-emerald-400 font-mono">{metrics.approved}</span>
            <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded font-bold font-mono">
              {metrics.complianceRate}% Appr.
            </span>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">Pending secondary authorization</p>
        </div>

        {/* Recoveries logged */}
        <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-2xl relative overflow-hidden">
          <div className="absolute right-2 top-2 text-amber-500/10 opacity-25">
            <TrendingDown size={70} />
          </div>
          <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Total Recoveries Logged</p>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-extrabold text-amber-500 font-mono">₹{metrics.totalPenalties.toLocaleString()}</span>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">Discrepancy liabilities assessed</p>
        </div>

        {/* Outstanding recoveries */}
        <div className="bg-slate-900 border border-slate-800/80 p-4 rounded-2xl relative overflow-hidden">
          <div className="absolute right-2 top-2 text-slate-800 opacity-20">
            <DollarSign size={70} />
          </div>
          <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Pending Finance Recovery</p>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-extrabold text-red-400 font-mono">₹{metrics.pendingRecovery.toLocaleString()}</span>
            <span className="text-[9px] text-slate-400 bg-red-500/10 px-1 py-0.5 rounded ml-1 font-bold">
              Outstanding
            </span>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">To deduct from upcoming subcontractor bills</p>
        </div>

      </div>

      {/* Manual New Audit Case Panel */}
      {showAddForm && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4 animate-fade-in-down">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-1.5">
              <ShieldAlert className="text-emerald-400" size={16} /> Open New Compliance Audit Record
            </h3>
            <button 
              onClick={() => setShowAddForm(false)}
              className="text-slate-400 hover:text-slate-100 transition-all cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleCreateAudit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase">Target Project</label>
                <select
                  value={newProj}
                  onChange={(e) => setNewProj(e.target.value)}
                  className="w-full mt-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none"
                >
                  {projects.map((p, idx) => (
                    <option key={`aud-p-${p.projectCode}-${idx}`} value={p.projectCode}>{p.projectName}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase">Subcontractor</label>
                <select
                  value={newVendor}
                  onChange={(e) => setNewVendor(e.target.value)}
                  className="w-full mt-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none"
                >
                  {contractors.map((c, idx) => (
                    <option key={`aud-c-${c.code}-${idx}`} value={c.code}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase">Audit Wage Month</label>
                <input
                  type="month"
                  value={newMonth}
                  onChange={(e) => setNewMonth(e.target.value)}
                  className="w-full mt-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 border-t border-slate-800/60 pt-4">
              {/* EPF Audit Status */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono text-slate-500 uppercase">EPF Compliance Status</label>
                <select
                  value={newEpfStatus}
                  onChange={(e) => setNewEpfStatus(e.target.value as AuditRecord['epfStatus'])}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-1.5 px-3 focus:outline-none"
                >
                  <option value="Compliant">Compliant</option>
                  <option value="Discrepancy">Discrepancy</option>
                  <option value="Unpaid">Unpaid</option>
                  <option value="Not Checked">Not Checked</option>
                </select>
                <input
                  type="number"
                  placeholder="EPF Amount"
                  value={newEpfAmount}
                  onChange={(e) => setNewEpfAmount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-1.5 px-3 focus:outline-none font-mono"
                />
              </div>

              {/* ESIC Audit Status */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono text-slate-500 uppercase">ESIC Compliance Status</label>
                <select
                  value={newEsicStatus}
                  onChange={(e) => setNewEsicStatus(e.target.value as AuditRecord['esicStatus'])}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-1.5 px-3 focus:outline-none"
                >
                  <option value="Compliant">Compliant</option>
                  <option value="Discrepancy">Discrepancy</option>
                  <option value="Unpaid">Unpaid</option>
                  <option value="Not Checked">Not Checked</option>
                </select>
                <input
                  type="number"
                  placeholder="ESIC Amount"
                  value={newEsicAmount}
                  onChange={(e) => setNewEsicAmount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-1.5 px-3 focus:outline-none font-mono"
                />
              </div>

              {/* Minimum Wages Status */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono text-slate-500 uppercase">Minimum Wage Audit</label>
                <select
                  value={newMinWageStatus}
                  onChange={(e) => setNewMinWageStatus(e.target.value as AuditRecord['minWageStatus'])}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-1.5 px-3 focus:outline-none"
                >
                  <option value="Compliant">Compliant</option>
                  <option value="Non-Compliant">Non-Compliant (Deficit)</option>
                </select>
                <input
                  type="number"
                  placeholder="Wage Deficit (₹)"
                  value={newMinWageDeficit}
                  onChange={(e) => setNewMinWageDeficit(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-1.5 px-3 focus:outline-none font-mono"
                />
              </div>

              {/* Late Wage Status */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono text-slate-500 uppercase">Late Wage Audit</label>
                <select
                  value={newLateWageStatus}
                  onChange={(e) => setNewLateWageStatus(e.target.value as AuditRecord['lateWageStatus'])}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-1.5 px-3 focus:outline-none"
                >
                  <option value="Compliant">On-Time Payment</option>
                  <option value="Late Payment">Late Payment</option>
                </select>
                <input
                  type="number"
                  placeholder="Delay Days"
                  value={newLateWageDays}
                  onChange={(e) => setNewLateWageDays(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-1.5 px-3 focus:outline-none font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-800/60 pt-4">
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase">
                  Assessed Recovery Penalty (₹) <span className="text-slate-600">(Leave 0 to auto-compute)</span>
                </label>
                <input
                  type="number"
                  value={newRecoveryAmount}
                  onChange={(e) => setNewRecoveryAmount(e.target.value)}
                  placeholder="Auto calculated from discrepancies if left 0"
                  className="w-full mt-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none font-mono text-red-400"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase">Auditor Audit Remarks / Breaches Found</label>
                <input
                  type="text"
                  value={newRemarks}
                  onChange={(e) => setNewRemarks(e.target.value)}
                  placeholder="Detailed non-compliance description..."
                  className="w-full mt-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none text-slate-300"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold px-4 py-2 rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-bold px-4 py-2 rounded-xl transition-all cursor-pointer"
              >
                File Audit Case
              </button>
            </div>
          </form>
        </div>
      )}


      {/* Bulk Upload Panel */}
      {showBulkUpload && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-5 animate-fade-in-down">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <FileSpreadsheet className="text-emerald-400" size={18} /> Bulk Audit Case Importer
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Batch reconcile compliance logs and finance recovery liabilities across multiple projects using our template.
              </p>
            </div>
            <button 
              onClick={() => setShowBulkUpload(false)}
              className="text-slate-400 hover:text-slate-100 transition-all cursor-pointer p-1 rounded-lg hover:bg-slate-800"
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Step 1: Download Schema Template */}
            <div className="lg:col-span-5 bg-slate-950/40 border border-slate-800/80 p-4 rounded-xl flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <span className="text-[10px] uppercase font-mono font-bold text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-900/30">
                  Step 1: Download Template Schema
                </span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Before importing, download our customized template. It includes real, matching subcontractor codes and project codes already registered in your Compliance360 workspace, preventing lookup or reconciliation conflicts.
                </p>
                <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-850/60 font-mono text-[10px] text-slate-400 space-y-1">
                  <div className="flex justify-between border-b border-slate-900 pb-1">
                    <span className="text-slate-500">Available Projects:</span>
                    <span className="text-emerald-400 font-bold">{projects.length} loaded</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Registered Subcontractors:</span>
                    <span className="text-emerald-400 font-bold">{contractors.length} loaded</span>
                  </div>
                </div>
              </div>
              <button
                onClick={handleDownloadTemplate}
                className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-emerald-400 font-bold text-xs py-2.5 px-4 rounded-xl border border-emerald-500/20 hover:border-emerald-500/40 transition-all cursor-pointer"
              >
                <Download size={14} /> Download Validated CSV Template
              </button>
            </div>

            {/* Step 2: Upload CSV File */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <span className="text-[10px] uppercase font-mono font-bold text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-900/30">
                  Step 2: Upload CSV File
                </span>
                
                <div 
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all flex flex-col items-center justify-center cursor-pointer min-h-[140px] relative ${
                    dragActive 
                      ? 'border-emerald-500 bg-emerald-950/10' 
                      : 'border-slate-800 hover:border-slate-700 bg-slate-950/30 hover:bg-slate-950/50'
                  }`}
                >
                  <input
                    type="file"
                    id="csv-file-upload"
                    accept=".csv"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <label htmlFor="csv-file-upload" className="cursor-pointer flex flex-col items-center gap-2 w-full">
                    <div className="bg-emerald-500/10 p-2.5 rounded-full text-emerald-400 border border-emerald-500/20">
                      <Upload size={18} />
                    </div>
                    {uploadFile ? (
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-emerald-400">{uploadFile.name}</p>
                        <p className="text-[10px] text-slate-500 font-mono">{(uploadFile.size / 1024).toFixed(1)} KB</p>
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-slate-300">Drag & drop your audit CSV, or <span className="text-emerald-400 underline">browse files</span></p>
                        <p className="text-[10px] text-slate-500">Supports standard CSV spreadsheets up to 10MB</p>
                      </div>
                    )}
                  </label>
                </div>
              </div>
              
              {uploadFile && parsedRows.length > 0 && (
                <div className="flex items-center justify-between text-xs font-semibold bg-emerald-950/30 border border-emerald-500/20 py-2 px-3.5 rounded-xl font-sans">
                  <div className="flex items-center gap-1.5 text-emerald-400 text-[11px]">
                    <CheckCircle2 size={14} />
                    <span>Parsed {parsedRows.length} audit records. Validation passed.</span>
                  </div>
                  <button 
                    onClick={() => {
                      setUploadFile(null);
                      setParsedRows([]);
                    }}
                    className="text-[10px] text-slate-400 hover:text-slate-200 underline"
                  >
                    Clear File
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Validation & Live Preview table */}
          {parsedRows.length > 0 && (
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3 font-sans">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-[10px] uppercase font-mono font-black text-slate-400">
                  📋 Raw Data Validation Preview & Reconciliation Audit
                </span>
                <span className="text-[10px] text-slate-500 font-mono">Verify codes & calculations before committing</span>
              </div>

              <div className="max-h-[180px] overflow-y-auto overflow-x-auto text-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[9px] font-mono text-slate-500 uppercase tracking-wider">
                      <th className="pb-2">Wage Month</th>
                      <th className="pb-2">Project Lookup</th>
                      <th className="pb-2">Subcontractor Lookup</th>
                      <th className="pb-2">EPF Audit</th>
                      <th className="pb-2">ESIC Audit</th>
                      <th className="pb-2">Min Wage</th>
                      <th className="pb-2">Late Days</th>
                      <th className="pb-2 text-right">Recovery Penalty</th>
                      <th className="pb-2 max-w-xs pl-4">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850/60 text-[11px] font-mono">
                    {parsedRows.map((row, idx) => {
                      const matchedProj = projects.find(p => p.projectCode === row.projectCode);
                      const matchedVendor = contractors.find(c => c.code === row.vendorCode);

                      const autoPenalty = row.recoveryAmount || 
                        ((row.epfStatus === 'Discrepancy' || row.epfStatus === 'Unpaid' ? 10000 : 0) +
                         (row.esicStatus === 'Discrepancy' || row.esicStatus === 'Unpaid' ? 5000 : 0) +
                         row.minWageDeficit);

                      return (
                        <tr key={idx} className="hover:bg-slate-900/50 py-1.5">
                          <td className="py-2 text-slate-300">{row.wageMonth}</td>
                          
                          {/* Project Match */}
                          <td className="py-2">
                            {matchedProj ? (
                              <div className="flex flex-col">
                                <span className="text-emerald-400 font-bold flex items-center gap-1">✓ {row.projectCode}</span>
                                <span className="text-[9px] text-slate-500 truncate max-w-[120px]">{matchedProj.projectName}</span>
                              </div>
                            ) : (
                              <div className="flex flex-col">
                                <span className="text-amber-500 font-bold flex items-center gap-1">⚠ {row.projectCode}</span>
                                <span className="text-[9px] text-amber-500/70">Lookup Unregistered</span>
                              </div>
                            )}
                          </td>

                          {/* Subcontractor Match */}
                          <td className="py-2">
                            {matchedVendor ? (
                              <div className="flex flex-col">
                                <span className="text-emerald-400 font-bold flex items-center gap-1">✓ {row.vendorCode}</span>
                                <span className="text-[9px] text-slate-500 truncate max-w-[120px]">{matchedVendor.name}</span>
                              </div>
                            ) : (
                              <div className="flex flex-col">
                                <span className="text-amber-500 font-bold flex items-center gap-1">⚠ {row.vendorCode}</span>
                                <span className="text-[9px] text-amber-500/70">Lookup Unregistered</span>
                              </div>
                            )}
                          </td>

                          {/* EPF Audit */}
                          <td className="py-2">
                            <span className={row.epfStatus === 'Compliant' ? 'text-emerald-400' : 'text-rose-400'}>
                              {row.epfStatus} (₹{row.epfAmount.toLocaleString()})
                            </span>
                          </td>

                          {/* ESIC Audit */}
                          <td className="py-2">
                            <span className={row.esicStatus === 'Compliant' ? 'text-emerald-400' : 'text-rose-400'}>
                              {row.esicStatus} (₹{row.esicAmount.toLocaleString()})
                            </span>
                          </td>

                          {/* Min Wage */}
                          <td className="py-2">
                            <span className={row.minWageStatus === 'Compliant' ? 'text-emerald-400' : 'text-rose-400'}>
                              {row.minWageStatus} {row.minWageDeficit > 0 && `(₹${row.minWageDeficit.toLocaleString()})`}
                            </span>
                          </td>

                          {/* Late Days */}
                          <td className="py-2 text-slate-400">{row.lateWageDays}d</td>

                          {/* Recovery Penalty */}
                          <td className="py-2 text-right text-amber-500 font-bold">
                            ₹{autoPenalty.toLocaleString()}
                          </td>

                          {/* Remarks */}
                          <td className="py-2 max-w-[180px] truncate pl-4 text-slate-400 text-[10px]" title={row.remarks}>
                            {row.remarks}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Action and Disclaimer */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-900">
                <p className="text-[10px] text-slate-500 leading-tight">
                  <span className="text-slate-400 font-bold block mb-0.5">ℹ️ Validation Rule Check:</span>
                  Discrepancies automatically calculate active recovery liabilities. Imported cases start as <span className="text-amber-400 font-semibold">Pending Audit Approvals</span>. Lookups can fall back to Unregistered scopes if not found.
                </p>
                
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => {
                      setParsedRows([]);
                      setUploadFile(null);
                    }}
                    className="bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs font-bold px-4 py-2 rounded-xl border border-slate-800 cursor-pointer"
                  >
                    Reset File
                  </button>
                  <button
                    onClick={handleCommitImport}
                    className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-black px-5 py-2 rounded-xl cursor-pointer shadow-lg transition-all"
                  >
                    Commit & Import {parsedRows.length} Records
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sub Tabs Toggle Navigation Menu */}
      <div className="flex border-b border-slate-800 gap-1 overflow-x-auto">
        <button
          onClick={() => { setSubTab('compliance'); setFilterStatus('All'); }}
          className={`px-4 py-2.5 font-sans font-bold text-xs rounded-t-xl border-t border-x transition-all shrink-0 cursor-pointer ${
            subTab === 'compliance'
              ? 'bg-slate-900 border-slate-800 text-emerald-400 font-extrabold'
              : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
        >
          Compliance Audit Approvals
        </button>
        <button
          onClick={() => { setSubTab('recovery'); setFilterStatus('All'); }}
          className={`px-4 py-2.5 font-sans font-bold text-xs rounded-t-xl border-t border-x transition-all shrink-0 cursor-pointer ${
            subTab === 'recovery'
              ? 'bg-slate-900 border-slate-800 text-emerald-400 font-extrabold'
              : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
          }`}
        >
          Finance Recovery Ledger
        </button>
      </div>

      {/* Audit Filters Bar */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Dropdowns */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterProject}
            onChange={(e) => setFilterProject(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl text-[11px] py-1.5 px-3 text-slate-300 focus:outline-none"
          >
            <option value="All">All Projects</option>
            {projects.map((p, idx) => (
              <option key={`aud-fp-${p.projectCode}-${idx}`} value={p.projectCode}>{p.projectName}</option>
            ))}
          </select>

          <select
            value={filterVendor}
            onChange={(e) => setFilterVendor(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl text-[11px] py-1.5 px-3 text-slate-300 focus:outline-none"
          >
            <option value="All">All Subcontractors</option>
            {contractors.map((c, idx) => (
              <option key={`aud-fc-${c.code}-${idx}`} value={c.code}>{c.name}</option>
            ))}
          </select>

          <select
            value={filterWorkspace}
            onChange={(e) => setFilterWorkspace(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl text-[11px] py-1.5 px-3 text-slate-300 focus:outline-none"
          >
            <option value="All">All Workspaces</option>
            <option value="EPF ECR Reconciliation">EPF ECR Reconciliation</option>
            <option value="ESIC Monthly Challan">ESIC Monthly Challan</option>
            <option value="Minimum Wage Engine">Minimum Wage Engine</option>
            <option value="Payment of Wages Audit">Payment of Wages Audit</option>
            <option value="Labour Arbitration">Labour Arbitration</option>
            <option value="Manual / Bulk Upload">Manual / Bulk Upload</option>
          </select>

          <select
            value={filterRiskTier}
            onChange={(e) => setFilterRiskTier(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl text-[11px] py-1.5 px-3 text-slate-300 focus:outline-none"
          >
            <option value="All">All Shortfall Tiers</option>
            <option value="High">Critical (≥₹150,000)</option>
            <option value="Medium">Moderate (₹50k-₹150k)</option>
            <option value="Low">Low (&lt;₹50,000)</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl text-[11px] py-1.5 px-3 text-slate-300 focus:outline-none"
          >
            <option value="All">
              {subTab === 'compliance' ? 'All Audit Statuses' : subTab === 'recovery' ? 'All Recovery Statuses' : 'All Deduction Statuses'}
            </option>
            {subTab === 'compliance' ? (
              <>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </>
            ) : (
              <>
                <option value="Pending">Pending Deductions</option>
                <option value="Recovered">Recovered Fully</option>
                <option value="Waived">Waived / Suspended</option>
              </>
            )}
          </select>
        </div>

        {/* Search Input & BI Actions */}
        <div className="flex items-center gap-2">
          {subTab === 'bi' && (
            <div className="flex items-center gap-2 mr-2">
              <button
                onClick={handleExportBIReport}
                className="flex items-center gap-1 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold px-3 py-1.5 rounded-xl transition-all cursor-pointer"
                title="Export BI CSV Summary"
              >
                <Download size={13} /> Export CSV
              </button>
              <button
                onClick={handlePrintBIReport}
                className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-700 transition-all cursor-pointer"
                title="Print Executive PDF Summary"
              >
                <Printer size={13} /> Print PDF
              </button>
            </div>
          )}

          <div className="relative w-64">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
              <Search size={14} />
            </span>
            <input
              type="text"
              placeholder="Search Workspace, Vendor, Project..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl text-xs py-1.5 pl-9 pr-4 text-slate-300 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

      </div>

      {/* TAB 1 CONTENT: COMPLIANCE AUDIT */}
      {subTab === 'compliance' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/50 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-4 font-bold">Audit Code / Month</th>
                  <th className="py-3.5 px-4 font-bold">Subcontractor & Project Link</th>
                  <th className="py-3.5 px-4 font-bold">EPF Portal</th>
                  <th className="py-3.5 px-4 font-bold">ESIC Portal</th>
                  <th className="py-3.5 px-4 font-bold">Minimum Wage</th>
                  <th className="py-3.5 px-4 font-bold">Late Wage</th>
                  <th className="py-3.5 px-4 font-bold text-right">Recovery Penalty</th>
                  <th className="py-3.5 px-4 font-bold max-w-sm">Remarks / Discrepancies</th>
                  <th className="py-3.5 px-4 font-bold text-center">Status</th>
                  <th className="py-3.5 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {filteredRecords.length > 0 ? (
                  filteredRecords.map((r, idx) => (
                    <tr key={`aud-rec-${r.id}-${idx}`} className="hover:bg-slate-850/40 transition-all align-top">
                      
                      {/* Audit ID / Month */}
                      <td className="py-3.5 px-4 font-mono space-y-1">
                        <div className="font-extrabold text-emerald-400">{r.id}</div>
                        <div className="text-[10px] text-slate-400 bg-slate-950 px-2 py-0.5 rounded w-max">
                          {r.wageMonth}
                        </div>
                      </td>

                      {/* Vendor & Project */}
                      <td className="py-3.5 px-4 space-y-1">
                        <div className="font-semibold text-slate-100">{r.vendorName}</div>
                        <div className="text-[10px] text-slate-400 leading-normal">{r.projectName}</div>
                      </td>

                      {/* EPF Portal */}
                      <td className="py-3.5 px-4 space-y-1">
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          r.epfStatus === 'Compliant'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : r.epfStatus === 'Discrepancy'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                        }`}>
                          {r.epfStatus}
                        </span>
                        <div className="text-[9px] font-mono text-slate-400 mt-1">
                          ₹{r.epfAmount.toLocaleString()}
                        </div>
                      </td>

                      {/* ESIC Portal */}
                      <td className="py-3.5 px-4 space-y-1">
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          r.esicStatus === 'Compliant'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : r.esicStatus === 'Discrepancy'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                        }`}>
                          {r.esicStatus}
                        </span>
                        <div className="text-[9px] font-mono text-slate-400 mt-1">
                          ₹{r.esicAmount.toLocaleString()}
                        </div>
                      </td>

                      {/* Minimum Wage */}
                      <td className="py-3.5 px-4 space-y-1">
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          r.minWageStatus === 'Compliant'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}>
                          {r.minWageStatus}
                        </span>
                        {r.minWageDeficit > 0 && (
                          <div className="text-[9px] text-red-400 font-mono mt-1 font-bold">
                            Deficit: ₹{r.minWageDeficit.toLocaleString()}
                          </div>
                        )}
                      </td>

                      {/* Late Wage */}
                      <td className="py-3.5 px-4 space-y-1">
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          r.lateWageStatus === 'Compliant'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                          {r.lateWageStatus}
                        </span>
                        {r.lateWageDays > 0 && (
                          <div className="text-[9px] text-slate-400 font-mono mt-1">
                            {r.lateWageDays} Days Delay
                          </div>
                        )}
                      </td>

                      {/* Recovery */}
                      <td className="py-3.5 px-4 font-mono text-right font-extrabold text-amber-500">
                        {r.recoveryAmount > 0 ? `₹${r.recoveryAmount.toLocaleString()}` : '—'}
                      </td>

                      {/* Remarks */}
                      <td className="py-3.5 px-4 max-w-xs space-y-1">
                        {editingId === r.id ? (
                          <div className="flex gap-1.5 items-center">
                            <input
                              type="text"
                              value={editingRemarks}
                              onChange={(e) => setEditingRemarks(e.target.value)}
                              className="bg-slate-950 text-xs py-1 px-2 border border-emerald-500 rounded text-slate-200 w-full focus:outline-none"
                            />
                            <button
                              onClick={() => saveRemarks(r.id)}
                              className="p-1 rounded bg-emerald-600 hover:bg-emerald-500 text-slate-950 cursor-pointer"
                            >
                              <Save size={12} />
                            </button>
                          </div>
                        ) : (
                          <div className="group flex items-start gap-1">
                            <p className="text-slate-300 leading-tight text-[11px]">{r.remarks}</p>
                            {r.status !== 'Approved' ? (
                              <button
                                onClick={() => startEditing(r.id, r.remarks)}
                                className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-500 hover:text-emerald-400 transition-all cursor-pointer"
                                title="Edit Remarks"
                              >
                                <Edit3 size={11} />
                              </button>
                            ) : (
                              <span title="Data frozen on approval" className="p-0.5 text-emerald-500/60">
                                <Lock size={10} />
                              </span>
                            )}
                          </div>
                        )}
                        <div className="text-[9px] text-slate-500 font-mono italic">
                          Auditor: {r.auditedBy} | {r.auditDate}
                        </div>
                      </td>

                      {/* Approval Status */}
                      <td className="py-3.5 px-4 text-center">
                        <span className={`text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                          r.recoveryStatus === 'Recovered'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : r.recoveryStatus === 'Waived'
                            ? 'bg-slate-800 text-slate-300 border border-slate-700'
                            : r.status === 'Approved'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : r.status === 'Rejected'
                            ? 'bg-rose-500/15 text-rose-500 border border-rose-500/30'
                            : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        }`}>
                          <Lock size={10} />
                          {r.recoveryStatus === 'Recovered'
                            ? 'Deducted & Closed'
                            : r.recoveryStatus === 'Waived'
                            ? 'Waived & Closed'
                            : r.status === 'Approved'
                            ? 'Approved (Frozen)'
                            : r.status}
                        </span>
                      </td>

                      {/* Approval / Reject Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex justify-end items-center gap-1.5">
                          {r.recoveryStatus === 'Recovered' ? (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-emerald-400 font-mono font-bold flex items-center gap-1 bg-emerald-950/60 px-2.5 py-1 rounded-xl border border-emerald-800/60 shadow-inner" title="Audit closed & deduction completed">
                                <CheckCircle2 size={12} className="text-emerald-400" /> Audit Closed
                              </span>
                              <button
                                onClick={() => setSelectedLetterRecord(r)}
                                className="text-[10px] bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-extrabold px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-all shadow"
                                title="View HR-to-Finance Recovery Memo"
                              >
                                <FileText size={11} /> Recovery Letter
                              </button>
                            </div>
                          ) : r.recoveryStatus === 'Waived' ? (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-slate-400 font-mono font-bold flex items-center gap-1 bg-slate-900 px-2.5 py-1 rounded-xl border border-slate-800" title="Penalty waived and audit closed">
                                <Lock size={12} className="text-slate-400" /> Audit Closed (Waived)
                              </span>
                            </div>
                          ) : r.status === 'Approved' ? (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-emerald-400 font-mono font-bold flex items-center gap-1 bg-emerald-950/60 px-2.5 py-1 rounded-xl border border-emerald-800/60 shadow-inner" title="Compliance audit approved & data frozen">
                                <Lock size={12} className="text-emerald-400" /> Approved & Frozen
                              </span>
                            </div>
                          ) : r.status === 'Pending' ? (
                            <>
                              <button
                                onClick={() => handleApprove(r.id)}
                                title="Approve compliance audit & freeze record"
                                className="flex items-center gap-1 bg-emerald-600/10 hover:bg-emerald-600 border border-emerald-500/20 hover:border-emerald-500 text-emerald-400 hover:text-slate-950 font-bold px-2 py-1 rounded-lg text-[10px] transition-all cursor-pointer"
                              >
                                <Check size={11} /> Approve
                              </button>
                              <button
                                onClick={() => handleReject(r.id)}
                                title="Reject / Flag compliance breaches"
                                className="flex items-center gap-1 bg-rose-500/10 hover:bg-rose-500 border border-rose-500/20 hover:border-rose-500 text-rose-500 hover:text-slate-950 font-bold px-2 py-1 rounded-lg text-[10px] transition-all cursor-pointer"
                              >
                                <X size={11} /> Reject
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteRecord(r.id)}
                                title="Delete audit record"
                                className="p-1 rounded-lg bg-slate-950 hover:bg-rose-950 border border-slate-800 hover:border-rose-800 text-slate-400 hover:text-rose-400 transition-all cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDeleteRecord(r.id)}
                                title="Delete audit record"
                                className="p-1 rounded-lg bg-slate-950 hover:bg-rose-950 border border-slate-800 hover:border-rose-800 text-slate-400 hover:text-rose-400 transition-all cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>

                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-500">
                      No statutory compliance audit records match the selected filter configuration.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2 CONTENT: FINANCE RECOVERY LEDGER */}
      {subTab === 'recovery' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center gap-3">
            <Info size={16} className="text-amber-400 shrink-0" />
            <p className="text-xs text-slate-400">
              <strong className="text-slate-300">Deduction workflow:</strong> Identified penalties are held in suspense state until the Finance Team manually settles them or marks them as deducted from current interim subcontractor bills. Outstanding penalties will lock subsequent statutory clearances.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/50 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-4 font-bold">Audit Code</th>
                    <th className="py-3.5 px-4 font-bold">Project Link</th>
                    <th className="py-3.5 px-4 font-bold">Subcontractor</th>
                    <th className="py-3.5 px-4 font-bold">Month</th>
                    <th className="py-3.5 px-4 font-bold text-right">Logged Liability</th>
                    <th className="py-3.5 px-4 font-bold text-right">Deducted Amount</th>
                    <th className="py-3.5 px-4 font-bold text-right font-black text-red-400">Outstanding Balance</th>
                    <th className="py-3.5 px-4 font-bold">Deduction Recovery Status</th>
                    <th className="py-3.5 px-4 font-bold">Ledger Notes</th>
                    <th className="py-3.5 px-4 font-bold text-right">Recovery Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {filteredRecords.length > 0 ? (
                    filteredRecords.map((r, idx) => {
                      const waived = r.recoveryStatus === 'Waived';
                      const remaining = waived ? 0 : (r.recoveryAmount - r.recoveredAmount);

                      return (
                        <tr key={`aud-recov-${r.id}-${idx}`} className="hover:bg-slate-850/40 transition-all align-middle">
                          
                          {/* Code */}
                          <td className="py-3.5 px-4 font-mono font-extrabold text-slate-300">
                            {r.id}
                          </td>

                          {/* Project */}
                          <td className="py-3.5 px-4 font-semibold text-slate-200">
                            {r.projectName}
                          </td>

                          {/* Subcontractor */}
                          <td className="py-3.5 px-4 text-slate-200">
                            {r.vendorName}
                          </td>

                          {/* Month */}
                          <td className="py-3.5 px-4 font-mono text-slate-400">
                            {r.wageMonth}
                          </td>

                          {/* Logged Penalty */}
                          <td className="py-3.5 px-4 font-mono text-right font-bold text-slate-400">
                            ₹{r.recoveryAmount.toLocaleString()}
                          </td>

                          {/* Deducted / Recovered */}
                          <td className="py-3.5 px-4 font-mono text-right font-bold text-emerald-400">
                            ₹{r.recoveredAmount.toLocaleString()}
                          </td>

                          {/* Outstanding Balance */}
                          <td className="py-3.5 px-4 font-mono text-right font-extrabold text-red-400">
                            ₹{remaining.toLocaleString()}
                          </td>

                          {/* Recovery Status */}
                          <td className="py-3.5 px-4">
                            <span className={`text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                              r.recoveryStatus === 'Recovered'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : r.recoveryStatus === 'Waived'
                                ? 'bg-slate-800 text-slate-400 border border-slate-700'
                                : 'bg-red-500/10 text-red-400 border border-red-500/20'
                            }`}>
                              {(r.recoveryStatus === 'Recovered' || r.recoveryStatus === 'Waived') && <Lock size={10} />}
                              {r.recoveryStatus === 'Recovered'
                                ? 'Deducted & Audit Closed'
                                : r.recoveryStatus === 'Waived'
                                ? 'Waived & Audit Closed'
                                : 'Pending Deduction'}
                            </span>
                          </td>

                          {/* Ledger Notes */}
                          <td className="py-3.5 px-4 text-slate-300 italic text-[11px] max-w-xs">
                            {r.remarks}
                          </td>

                          {/* Recovery Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex justify-end items-center gap-1.5">
                              {r.recoveryStatus === 'Recovered' ? (
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] text-emerald-400 font-mono font-bold flex items-center gap-1 bg-emerald-950/60 px-2.5 py-1 rounded-xl border border-emerald-800/60 shadow-inner" title="Penalty deducted & audit closed">
                                    <CheckCircle2 size={12} className="text-emerald-400" /> Audit Closed
                                  </span>
                                  <button
                                    onClick={() => setSelectedLetterRecord(r)}
                                    className="text-[10px] bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-extrabold px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-all shadow"
                                    title="View published HR-to-Finance Recovery Memo"
                                  >
                                    <FileText size={11} /> View Recovery Letter
                                  </button>
                                </div>
                              ) : r.recoveryStatus === 'Waived' ? (
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] text-slate-400 font-mono font-bold flex items-center gap-1 bg-slate-900 px-2.5 py-1 rounded-xl border border-slate-800" title="Penalty waived & audit closed">
                                    <Lock size={12} className="text-slate-400" /> Audit Closed (Waived)
                                  </span>
                                </div>
                              ) : r.status === 'Approved' ? (
                                <>
                                  <button
                                    onClick={() => handleMarkRecovered(r.id)}
                                    title="Mark deducted, generate recovery letter & close audit"
                                    className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-extrabold px-3 py-1.5 rounded-lg text-xs transition-all cursor-pointer shadow-md"
                                  >
                                    <Check size={12} /> Mark Deducted
                                  </button>
                                  <button
                                    onClick={() => handleWaivePenalty(r.id)}
                                    title="Waive outstanding liability & close audit"
                                    className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 border border-slate-750 text-slate-400 hover:text-slate-100 font-bold px-2 py-1 rounded-lg text-[10px] transition-all cursor-pointer"
                                  >
                                    <XCircle size={11} /> Waive
                                  </button>
                                </>
                              ) : (
                                <span className="text-[10px] text-amber-400 bg-amber-950/60 border border-amber-800/60 px-2.5 py-1 rounded-lg font-mono font-bold flex items-center gap-1">
                                  <AlertTriangle size={11} /> Awaiting Compliance Approval
                                </span>
                              )}
                            </div>
                          </td>

                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-500">
                        No outstanding recoveries registered matching the filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL HR TO FINANCE RECOVERY DEMAND MEMORANDUM MODAL */}
      {selectedLetterRecord && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-3xl w-full p-6 space-y-6 shadow-2xl relative text-slate-100 my-8">
            
            {/* Header bar */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 no-print">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-400">
                  <FileText size={24} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-extrabold border border-emerald-500/30">
                      OFFICIAL INTER-DEPARTMENTAL DEMAND MEMO
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                      <Lock size={11} /> DATA FROZEN & PUBLISHED
                    </span>
                  </div>
                  <h3 className="text-base font-black text-slate-100">
                    Statutory Non-Compliance Penalty Recovery Authorization
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setSelectedLetterRecord(null)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Printable Memo Canvas */}
            <div className="bg-white text-slate-900 p-8 rounded-2xl shadow-inner space-y-6 font-sans text-xs printable-report memo-sheet">
              
              {/* Memo Letterhead */}
              <div className="border-b-2 border-slate-900 pb-4 flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-black tracking-tight uppercase text-slate-900">
                    {companyProfile?.name || 'COMPLIANCE360 INFRASTRUCTURES & CONSTRUCTIONS'}
                  </h2>
                  <p className="text-[11px] text-slate-600 font-medium">
                    Corporate HR & Statutory Audit Division {companyProfile?.cin ? `| CIN: ${companyProfile.cin}` : ''}
                  </p>
                </div>
                <div className="text-right font-mono text-[11px]">
                  <p className="font-extrabold text-slate-900">MEMO REF: HR/FIN-REC/{selectedLetterRecord.id}</p>
                  <p className="text-slate-600">DATE: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                </div>
              </div>

              {/* To / From Header */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 font-mono text-[11px]">
                <div>
                  <p className="text-slate-500 font-bold uppercase text-[9px]">FROM (ISSUING AUTHORITY):</p>
                  <p className="font-extrabold text-slate-900">Department of Human Resources & Statutory Compliance</p>
                  <p className="text-slate-600">Head Office - Statutory Audit Cell</p>
                </div>
                <div>
                  <p className="text-slate-500 font-bold uppercase text-[9px]">TO (ACTIONING DEPARTMENT):</p>
                  <p className="font-extrabold text-slate-900">Department of Finance, Accounts & Subcontractor Billing</p>
                  <p className="text-slate-600">Interim Payment Certificate (IPC) Desk</p>
                </div>
              </div>

              {/* Subject */}
              <div className="bg-amber-50 border-l-4 border-amber-500 p-3 rounded-r-xl">
                <p className="font-bold text-slate-900">
                  <span className="text-amber-800 font-mono uppercase text-[10px]">SUBJECT: </span>
                  Official Order for Recovery Deduction of ₹{selectedLetterRecord.recoveryAmount.toLocaleString()} from Subcontractor Monthly Progress Bill
                </p>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-[11px] border-y border-slate-200 py-3">
                <div>
                  <span className="text-slate-500 font-bold">Subcontractor Firm: </span>
                  <span className="font-extrabold text-slate-900">{selectedLetterRecord.vendorName} ({selectedLetterRecord.vendorCode})</span>
                </div>
                <div>
                  <span className="text-slate-500 font-bold">Project Site: </span>
                  <span className="font-extrabold text-slate-900">{selectedLetterRecord.projectName} ({selectedLetterRecord.projectCode})</span>
                </div>
                <div>
                  <span className="text-slate-500 font-bold">Wage Audit Month: </span>
                  <span className="font-mono font-bold text-slate-900">{selectedLetterRecord.wageMonth}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-bold">Reconciliation Origin: </span>
                  <span className="font-mono font-bold text-slate-900">{selectedLetterRecord.sourceWorkspace || 'Statutory Audit'}</span>
                </div>
              </div>

              {/* Breakup Table */}
              <div className="space-y-2">
                <p className="font-bold text-slate-900 uppercase text-[10px] tracking-wide">Itemized Compliance Shortfall & Penalty Breakup:</p>
                <table className="w-full text-left border-collapse border border-slate-300 text-[11px]">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 font-mono text-slate-700 font-bold">
                      <th className="p-2 border-r border-slate-300">Compliance Audit Domain</th>
                      <th className="p-2 border-r border-slate-300">Audit Finding / Status</th>
                      <th className="p-2 text-right">Assessed Recovery Penalty</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono">
                    <tr>
                      <td className="p-2 border-r border-slate-300 font-bold">EPF ECR Deposit Audit</td>
                      <td className="p-2 border-r border-slate-300">{selectedLetterRecord.epfStatus} (₹{selectedLetterRecord.epfAmount.toLocaleString()})</td>
                      <td className="p-2 text-right font-bold text-slate-900">₹{selectedLetterRecord.epfAmount.toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td className="p-2 border-r border-slate-300 font-bold">ESIC Deposit Audit</td>
                      <td className="p-2 border-r border-slate-300">{selectedLetterRecord.esicStatus} (₹{selectedLetterRecord.esicAmount.toLocaleString()})</td>
                      <td className="p-2 text-right font-bold text-slate-900">₹{selectedLetterRecord.esicAmount.toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td className="p-2 border-r border-slate-300 font-bold">Minimum Wages Rate Deficit</td>
                      <td className="p-2 border-r border-slate-300">{selectedLetterRecord.minWageStatus} (Deficit ₹{selectedLetterRecord.minWageDeficit.toLocaleString()})</td>
                      <td className="p-2 text-right font-bold text-slate-900">₹{selectedLetterRecord.minWageDeficit.toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td className="p-2 border-r border-slate-300 font-bold">Admin Penalty (8%) & 7Q Surcharge</td>
                      <td className="p-2 border-r border-slate-300">Mandatory 8% admin penalty & {selectedLetterRecord.lateWageDays} delay days</td>
                      <td className="p-2 text-right font-bold text-slate-900">₹{Math.max(0, selectedLetterRecord.recoveryAmount - selectedLetterRecord.epfAmount - selectedLetterRecord.esicAmount - selectedLetterRecord.minWageDeficit).toLocaleString()}</td>
                    </tr>
                    <tr className="bg-slate-900 text-white font-bold text-xs">
                      <td colSpan={2} className="p-2.5 text-right uppercase tracking-wide">Total Authorized Finance Recovery Deduction:</td>
                      <td className="p-2.5 text-right font-black text-amber-300">₹{selectedLetterRecord.recoveryAmount.toLocaleString()}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Mandate clause */}
              <div className="bg-slate-50 border border-slate-300 p-3 rounded-xl text-[10px] leading-relaxed text-slate-700">
                <p className="font-bold text-slate-900 mb-1">MANDATORY EXECUTIVE INSTRUCTION TO FINANCE DEPARTMENT:</p>
                <p>
                  The Human Resources & Compliance Division has officially audited and verified the statutory shortfalls listed above. Finance is instructed to execute an immediate deduction of <strong className="text-slate-900">₹{selectedLetterRecord.recoveryAmount.toLocaleString()}</strong> from the subcontractor's upcoming Interim Progress Bill. Upon deduction, all underlying audit entries shall remain officially frozen in the Statutory Audit Ledger.
                </p>
              </div>

              {/* Signatures */}
              <div className="pt-6 border-t-2 border-slate-900 grid grid-cols-2 gap-8 text-[10px]">
                <div className="space-y-6">
                  <div className="border-b border-slate-400 pb-1 font-mono font-bold text-slate-900">
                    Digitally Signed by HR Auditor & Compliance Officer
                  </div>
                  <p className="text-slate-500 font-semibold">Head of Statutory Compliance & HR Controls</p>
                </div>
                <div className="space-y-6 text-right">
                  <div className="border-b border-slate-400 pb-1 font-mono font-bold text-slate-900">
                    Acknowledged & Received by Finance Lead
                  </div>
                  <p className="text-slate-500 font-semibold">General Manager - Accounts & Payroll</p>
                </div>
              </div>

            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-between pt-2 no-print">
              <span className="text-[11px] text-slate-400 flex items-center gap-1 font-mono">
                <CheckCircle2 size={14} className="text-emerald-400" /> Memo Ref: HR/FIN-REC/{selectedLetterRecord.id}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    window.print();
                    triggerToast('success', 'Official Memorandum sent to PDF export window. Select "Save as PDF".');
                  }}
                  className="bg-slate-950 hover:bg-slate-800 text-slate-200 border border-slate-800 hover:border-slate-700 text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer transition-all"
                  title="Export Memorandum to PDF document"
                >
                  <FileText size={14} className="text-rose-400" /> Export PDF
                </button>
                <button
                  onClick={() => handleDownloadMemoText(selectedLetterRecord)}
                  className="bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer transition-all"
                  title="Export Memo to Text/Doc file"
                >
                  <Download size={14} /> Export (.TXT)
                </button>
                <button
                  onClick={() => {
                    window.print();
                    triggerToast('success', 'Official Memorandum sent to native printer queue.');
                  }}
                  className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer transition-all shadow"
                >
                  <Printer size={14} /> Print Memorandum
                </button>
                <button
                  onClick={() => setSelectedLetterRecord(null)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer transition-all"
                >
                  Done / Close
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Clear All Audit Data Confirmation Modal */}
      {showClearConfirmModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">Clear All Statutory Audit Data?</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  This will permanently delete all <span className="text-rose-400 font-bold">{records.length}</span> audit logs & mock entries from your active workspace.
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-3 rounded-xl border border-slate-800">
              This action resets your Statutory Audit & Recovery Workspace. You can re-import audit cases via CSV bulk upload or create new cases anytime.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowClearConfirmModal(false)}
                className="px-4 py-2 bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 rounded-xl text-xs font-bold cursor-pointer transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearAllData}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs transition-all shadow-lg shadow-rose-950/40 cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 size={13} /> Confirm Clear All Data
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
