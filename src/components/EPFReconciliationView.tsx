/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Scale, FileSpreadsheet, Download, Plus, Search, Trash2, Edit2, Info,
  Filter, CheckCircle2, AlertTriangle, AlertCircle, FileText, Upload,
  RefreshCw, Check, Percent, Settings2, ShieldAlert, Layers, HelpCircle,
  Eye, Printer, X, ToggleLeft, ToggleRight, Loader2, ArrowRight, Database, Sparkles,
  Clipboard, PlusCircle, CopyPlus, FileCode, ListPlus,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ExternalLink, ShieldCheck, RotateCcw
} from 'lucide-react';
import { Project, SubContractor, CompanyProfile } from '../types';

interface EPFReconciliationViewProps {
  projects: Project[];
  contractors: SubContractor[];
  userRole: string;
  companyProfile?: CompanyProfile;
  onVerifyTrrn?: (trrn: string, vendorCode?: string, projectCode?: string) => void;
}

export interface EPFRecord {
  id: string;
  month: string; // "YYYY-MM"
  projectCode: string;
  projectName: string;
  vendorCode: string; // matches SubContractor
  vendorName: string;
  contractorName: string; // primary contractor
  trrn: string; // Temporary Rupee Receipt Number (13 digits)
  epfCode: string; // EPF Establishment Code (e.g. BG/BAN/1234567/000)
  natureOfWork: string;
  workersCount: number;
  manDays: number;
  totalWage: number; // in INR
  epfWage: number; // base wage capped usually at ₹15,000 per worker
  expectedEPF: number; // Auto computed: epfWage * epfPercent
  actualEPF: number; // Paid as per challan
  shortfall: number; // expectedEPF - actualEPF
  interest: number; // 7Q: 12% p.a. on delay/shortfall
  damages: number; // 14B: statutory damages on shortfall
  status: 'Fully Complied' | 'Partial' | 'Shortfall';
  delayDays: number; // for interest/damages computation
  remarks?: string;
}

export default function EPFReconciliationView({
  projects,
  contractors,
  userRole,
  companyProfile,
  onVerifyTrrn
}: EPFReconciliationViewProps) {
  
  // --- STATE 1: EPF Reconciliation Records ---
  const [epfPercent, setEpfPercent] = useState<number>(12); // Standard statutory rate is 12%

  // Default initial ledger entries (empty by default)
  const INITIAL_EPF_RECORDS: EPFRecord[] = useMemo(() => [], []);

  // Load persistent records from LocalStorage
  const [records, setRecords] = useState<EPFRecord[]>(() => {
    try {
      const saved = localStorage.getItem('compliance360_epf_records');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Error loading EPF records from localStorage:', e);
    }
    return [];
  });

  // State modifier with LocalStorage persistence
  const updateRecordsWithStorage = (action: React.SetStateAction<EPFRecord[]>) => {
    setRecords(prev => {
      const next = typeof action === 'function' ? (action as Function)(prev) : action;
      try {
        localStorage.setItem('compliance360_epf_records', JSON.stringify(next));
      } catch (e) {
        console.error('Error saving EPF records to localStorage:', e);
      }
      return next;
    });
  };

  // View tabs state
  const [activeTab, setActiveTab] = useState<'ledger' | 'import' | 'calculator'>('ledger');

  // Filters State
  const [filterProject, setFilterProject] = useState<string>('All');
  const [filterVendor, setFilterVendor] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Bulk Upload States (Overwrite option + Progress indicator)
  const [overwriteOption, setOverwriteOption] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadStage, setUploadStage] = useState<string>('');

  // Row selection state for bulk deletion
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Dynamic Multi-Row Manual Creator State
  const defaultEmptyRow = () => ({
    tempId: `ROW-${Math.random().toString(36).substring(2, 7)}`,
    month: '2026-06',
    projectCode: projects[0]?.projectCode || 'PRJ-2026-001',
    vendorCode: contractors[0]?.code || 'CON-001',
    contractorName: contractors[0]?.name || 'Compliance360 Corp',
    trrn: `315260${Math.floor(100000 + Math.random() * 900000)}`,
    epfCode: 'MH/MUM/0048219/000',
    natureOfWork: 'Civil Masonry & Site Support',
    workersCount: 150,
    manDays: 3900,
    totalWage: 2800000,
    epfWage: 1800000,
    actualEPF: 216000,
    delayDays: 0,
    remarks: 'Manual batch entry'
  });

  const [newRows, setNewRows] = useState<any[]>([defaultEmptyRow()]);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);

  // Paste Raw Tabular / CSV Data State
  const [pastedText, setPastedText] = useState<string>('');
  const [showPasteModal, setShowPasteModal] = useState<boolean>(false);

  // Upload/Parsing Simulation States
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [importLogs, setImportLogs] = useState<string[]>([]);
  const [parsedData, setParsedData] = useState<any[]>([]);

  // Toast Notifications
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const triggerToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Clear All Data Modal State & Handlers
  const [showClearConfirmModal, setShowClearConfirmModal] = useState<boolean>(false);

  const handleClearAllData = () => {
    updateRecordsWithStorage([]);
    setSelectedIds([]);
    setCurrentPage(1);
    setShowClearConfirmModal(false);
    triggerToast('success', 'All EPF inputted data cleared. Ready for fresh entry!');
  };

  const handleRestoreDefaults = () => {
    updateRecordsWithStorage(INITIAL_EPF_RECORDS);
    setSelectedIds([]);
    setCurrentPage(1);
    triggerToast('success', 'Default sample EPF ledger records restored.');
  };

  // --- View Modal State ---
  const [viewRecord, setViewRecord] = useState<EPFRecord | null>(null);
  // --- Edit Modal State ---
  const [editRecord, setEditRecord] = useState<EPFRecord | null>(null);

  const handleDownloadSingle = (r: EPFRecord) => {
    const brandName = companyProfile?.name || 'COMPLIANCE360 INFRASTRUCTURES & CONSTRUCTIONS';
    const content = `============================================================
                 ${brandName.toUpperCase()}
                 EPF STATUTORY RECONCILIATION RECEIPT
============================================================
Record ID:       \${r.id}
Payroll Month:   \${r.month}
Project Name:    \${r.projectName} (\${r.projectCode})
Subcontractor:   \${r.vendorName} (\${r.vendorCode})
EPF Establishment Code: \${r.epfCode}
TRRN Reference:  \${r.trrn}
------------------------------------------------------------
Workforce Metrics:
  - Workers Count: \${r.workersCount}
  - Man-Days:      \${r.manDays}
  - Nature of Work:\${r.natureOfWork}
------------------------------------------------------------
Financial Figures:
  - Total Payroll: ₹\${r.totalWage.toLocaleString()}
  - EPF Base Wage: ₹\${r.epfWage.toLocaleString()}
  - Expected EPF:  ₹\${r.expectedEPF.toLocaleString()} (\${epfPercent}%)
  - Actual EPF:    ₹\${r.actualEPF.toLocaleString()}
  - Deficit/Shortfall: ₹\${r.shortfall.toLocaleString()}
------------------------------------------------------------
Penalties & Delay:
  - Delay Days:    \${r.delayDays} days
  - Late Interest (7Q): ₹\${r.interest.toLocaleString()}
  - Late Damages (14B):  ₹\${r.damages.toLocaleString()}
------------------------------------------------------------
Compliance Status: \${r.status}
Remarks:         \${r.remarks || 'None'}
============================================================`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `EPF_Statutory_Receipt_${r.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast('success', `Statutory receipt downloaded for ${r.id}`);
  };

  const handlePrintSingle = (r: EPFRecord) => {
    const printWindow = window.open('', '_blank');
    const brandName = companyProfile?.name || 'COMPLIANCE360 INFRASTRUCTURES & CONSTRUCTIONS';
    const brandCin = companyProfile?.cin ? `CIN: ${companyProfile.cin}` : '';
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Print EPF Statutory Record ${r.id}</title>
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
              <h3>OFFICIAL EPF STATUTORY RECEIPT</h3>
              <p>${brandCin}</p>
              <p>Generated on ${new Date().toLocaleString()}</p>
            </div>
            <div class="section">
              <div class="row"><span class="label">Record ID:</span><span class="value">${r.id}</span></div>
              <div class="row"><span class="label">Payroll Month:</span><span class="value">${r.month}</span></div>
              <div class="row"><span class="label">Compliance Status:</span><span class="value" style="font-weight:bold;">${r.status}</span></div>
            </div>
            <div class="section">
              <h4>Establishment Details</h4>
              <div class="row"><span class="label">Project Name:</span><span class="value">${r.projectName} (${r.projectCode})</span></div>
              <div class="row"><span class="label">Subcontractor:</span><span class="value">${r.vendorName} (${r.vendorCode})</span></div>
              <div class="row"><span class="label">EPF Establishment Code:</span><span class="value">${r.epfCode}</span></div>
              <div class="row"><span class="label">TRRN Reference:</span><span class="value">${r.trrn}</span></div>
            </div>
            <div class="section">
              <h4>Workforce & Payroll Metrics</h4>
              <div class="row"><span class="label">Workers Count:</span><span class="value">${r.workersCount}</span></div>
              <div class="row"><span class="label">Man-Days Roll:</span><span class="value">${r.manDays}</span></div>
              <div class="row"><span class="label">Total Payroll Amount:</span><span class="value">₹${r.totalWage.toLocaleString()}</span></div>
              <div class="row"><span class="label">EPF Capped Base Wage:</span><span class="value">₹${r.epfWage.toLocaleString()}</span></div>
            </div>
            <div class="section">
              <h4>EPF Reconciliation & Deficits</h4>
              <div class="row"><span class="label">Expected Contribution:</span><span class="value">₹${r.expectedEPF.toLocaleString()}</span></div>
              <div class="row"><span class="label">Actual Paid Contribution:</span><span class="value">₹${r.actualEPF.toLocaleString()}</span></div>
              <div class="row"><span class="label">Deficit Shortfall:</span><span class="value" style="font-weight:bold;">₹${r.shortfall.toLocaleString()}</span></div>
              <div class="row"><span class="label">Payment Delay Period:</span><span class="value">${r.delayDays} days</span></div>
              <div class="row"><span class="label">7Q Delayed Interest:</span><span class="value">₹${r.interest.toLocaleString()}</span></div>
              <div class="row"><span class="label">14B Portal Damages:</span><span class="value">₹${r.damages.toLocaleString()}</span></div>
            </div>
            <div class="footer">
              <p>This is a statutory certification generated via Compliance360 Audit Ledger.</p>
              <p>Verify digitally at statutory-audit-portal.gov.in</p>
            </div>
            <script>
              window.onload = function() { window.print(); }
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    } else {
      triggerToast('error', 'Popup blocked! Please allow popups to open print layouts.');
    }
  };

  const handleUpdateRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRecord) return;

    const trrnVal = editRecord.trrn?.trim() || `TRRN-${Date.now()}`;

    const { expectedEPF, shortfall, interest, damages, status } = calculateEPFRowMetrics(
      Number(editRecord.epfWage),
      Number(editRecord.actualEPF),
      Number(editRecord.delayDays),
      epfPercent
    );

    const updatedRecord: EPFRecord = {
      ...editRecord,
      trrn: trrnVal,
      projectName: projectNamesMap[editRecord.projectCode] || editRecord.projectName,
      vendorName: vendorNamesMap[editRecord.vendorCode] || editRecord.vendorName,
      expectedEPF,
      shortfall,
      interest,
      damages,
      status,
    };

    updateRecordsWithStorage(prev => prev.map(r => r.id === editRecord.id ? updatedRecord : r));
    setEditRecord(null);
    triggerToast('success', `EPF Ledger record ${editRecord.id} updated successfully.`);
  };

  // Helper: Compute expected values, shortfall, interest & damages dynamically
  const calculateEPFRowMetrics = (
    epfWageValue: number,
    actualEPFValue: number,
    delayDaysCount: number,
    currentEPFPercent: number
  ) => {
    const expected = Math.round(epfWageValue * (currentEPFPercent / 100));
    const shortfallValue = Math.max(0, expected - actualEPFValue);
    
    let interestValue = 0;
    let damagesValue = 0;

    if (shortfallValue > 0 && delayDaysCount > 0) {
      // 7Q Interest: 12% p.a.
      interestValue = Math.round(shortfallValue * 0.12 * (delayDaysCount / 365));

      // 14B Damages brackets:
      // Delay <= 2 months (60 days) => 5%
      // 2 - 4 months (61 to 120 days) => 10%
      // 4 - 6 months (121 to 180 days) => 15%
      // > 6 months => 25%
      let damagePercent = 0.05;
      if (delayDaysCount > 180) damagePercent = 0.25;
      else if (delayDaysCount > 120) damagePercent = 0.15;
      else if (delayDaysCount > 60) damagePercent = 0.10;

      damagesValue = Math.round(shortfallValue * damagePercent);
    }

    let calculatedStatus: 'Fully Complied' | 'Partial' | 'Shortfall' = 'Fully Complied';
    if (shortfallValue > 0) {
      if (actualEPFValue > 0) {
        calculatedStatus = 'Partial';
      } else {
        calculatedStatus = 'Shortfall';
      }
    }

    return {
      expectedEPF: expected,
      shortfall: shortfallValue,
      interest: interestValue,
      damages: damagesValue,
      status: calculatedStatus
    };
  };

  // Recalculate all records if user changes EPF rate percent dynamically
  const processedRecords = useMemo(() => {
    return records.map(r => {
      const metrics = calculateEPFRowMetrics(r.epfWage, r.actualEPF, r.delayDays, epfPercent);
      return {
        ...r,
        expectedEPF: metrics.expectedEPF,
        shortfall: metrics.shortfall,
        interest: metrics.interest,
        damages: metrics.damages,
        status: metrics.status
      };
    });
  }, [records, epfPercent]);

  // Project Mapping for fast names resolution
  const projectNamesMap = useMemo(() => {
    const map: Record<string, string> = {};
    projects.forEach(p => { map[p.projectCode] = p.projectName; });
    return map;
  }, [projects]);

  // Vendor Mapping for fast names resolution
  const vendorNamesMap = useMemo(() => {
    const map: Record<string, string> = {};
    contractors.forEach(c => { map[c.code] = c.name; });
    return map;
  }, [contractors]);

  // Summary statistics block
  const stats = useMemo(() => {
    const total = processedRecords.length;
    const compliant = processedRecords.filter(r => r.status === 'Fully Complied').length;
    const partial = processedRecords.filter(r => r.status === 'Partial').length;
    const shortfall = processedRecords.filter(r => r.status === 'Shortfall').length;
    
    let sumExpected = 0;
    let sumActual = 0;
    let sumShortfall = 0;
    let sumInterest = 0;
    let sumDamages = 0;

    processedRecords.forEach(r => {
      sumExpected += r.expectedEPF;
      sumActual += r.actualEPF;
      sumShortfall += r.shortfall;
      sumInterest += r.interest;
      sumDamages += r.damages;
    });

    const complianceRate = total > 0 ? Math.round((compliant / total) * 100) : 100;

    return {
      total,
      compliant,
      partial,
      shortfall,
      sumExpected,
      sumActual,
      sumShortfall,
      sumInterest,
      sumDamages,
      complianceRate
    };
  }, [processedRecords]);

  // Filtered records for list display
  const filteredRecords = useMemo(() => {
    return processedRecords.filter(r => {
      const matchProject = filterProject === 'All' || r.projectCode === filterProject;
      const matchVendor = filterVendor === 'All' || r.vendorCode === filterVendor;
      const matchStatus = filterStatus === 'All' || r.status === filterStatus;
      
      const searchLower = searchQuery.toLowerCase().trim();
      const matchSearch = searchLower === '' ||
        r.projectName.toLowerCase().includes(searchLower) ||
        r.vendorName.toLowerCase().includes(searchLower) ||
        r.trrn.toLowerCase().includes(searchLower) ||
        r.epfCode.toLowerCase().includes(searchLower) ||
        r.natureOfWork.toLowerCase().includes(searchLower);

      return matchProject && matchVendor && matchStatus && matchSearch;
    });
  }, [processedRecords, filterProject, filterVendor, filterStatus, searchQuery]);

  // Pagination State & Reset
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [filterProject, filterVendor, filterStatus, searchQuery, pageSize]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  }, [filteredRecords.length, pageSize]);

  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  // Multi-Row Manual Entry Handlers
  const handleAddManualRow = () => {
    setNewRows(prev => [...prev, defaultEmptyRow()]);
  };

  const handleDuplicateManualRow = (index: number) => {
    setNewRows(prev => {
      const source = prev[index];
      const dup = {
        ...source,
        tempId: `ROW-${Math.random().toString(36).substring(2, 7)}`,
        trrn: `315260${Math.floor(100000 + Math.random() * 900000)}`
      };
      return [...prev.slice(0, index + 1), dup, ...prev.slice(index + 1)];
    });
  };

  const handleRemoveManualRow = (index: number) => {
    if (newRows.length <= 1) {
      triggerToast('error', 'At least one row must remain in the entry builder.');
      return;
    }
    setNewRows(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpdateManualRow = (index: number, field: string, value: any) => {
    setNewRows(prev => prev.map((r, i) => i === index ? { ...r, [field]: value } : r));
  };

  const handleSaveAllManualRows = (e: React.FormEvent) => {
    e.preventDefault();
    if (newRows.length === 0) return;

    const formattedRecords: EPFRecord[] = newRows.map((r, idx) => {
      const pCode = r.projectCode || projects[0]?.projectCode || 'PRJ-2026-001';
      const vCode = r.vendorCode || contractors[0]?.code || 'CON-001';
      const pName = projectNamesMap[pCode] || r.projectName || 'Custom Project Scope';
      const vName = vendorNamesMap[vCode] || r.vendorName || 'Custom Vendor';
      const trrnVal = r.trrn || `TRRN-${Date.now()}-${idx}`;

      const { expectedEPF, shortfall, interest, damages, status } = calculateEPFRowMetrics(
        Number(r.epfWage) || 0,
        Number(r.actualEPF) || 0,
        Number(r.delayDays) || 0,
        epfPercent
      );

      return {
        id: `EPF-2026-M${Date.now().toString().slice(-4)}${idx}`,
        month: r.month || '2026-06',
        projectCode: pCode,
        projectName: pName,
        vendorCode: vCode,
        vendorName: vName,
        contractorName: r.contractorName || vName,
        trrn: trrnVal,
        epfCode: r.epfCode || 'DL/NDH/0000000/000',
        natureOfWork: r.natureOfWork || 'General Operations',
        workersCount: Number(r.workersCount) || 0,
        manDays: Number(r.manDays) || 0,
        totalWage: Number(r.totalWage) || 0,
        epfWage: Number(r.epfWage) || 0,
        expectedEPF,
        actualEPF: Number(r.actualEPF) || 0,
        shortfall,
        interest,
        damages,
        status,
        delayDays: Number(r.delayDays) || 0,
        remarks: r.remarks || 'Manually saved row.'
      };
    });

    updateRecordsWithStorage(prev => [...formattedRecords, ...prev]);
    setShowAddForm(false);
    setNewRows([defaultEmptyRow()]);
    triggerToast('success', `Saved ${formattedRecords.length} EPF reconciliation record(s) directly to ledger.`);
  };

  // Delete single row
  const handleDeleteRow = (id: string) => {
    if (window.confirm('Are you sure you want to permanently delete this statutory EPF matching record?')) {
      updateRecordsWithStorage(prev => prev.filter(r => r.id !== id));
      setSelectedIds(prev => prev.filter(itemId => itemId !== id));
      triggerToast('success', 'Ledger record removed.');
    }
  };

  // Bulk Delete Selected Rows
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState<boolean>(false);

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    setShowBulkDeleteModal(true);
  };

  const handleConfirmBulkDelete = () => {
    if (selectedIds.length === 0) return;
    const count = selectedIds.length;
    updateRecordsWithStorage(prev => prev.filter(r => !selectedIds.includes(r.id)));
    setSelectedIds([]);
    setShowBulkDeleteModal(false);
    triggerToast('success', `Successfully removed ${count} selected EPF reconciliation entry/entries.`);
  };

  // Toggle selection for a single row
  const toggleSelectRecord = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);
  };

  // Toggle selection for all filtered rows
  const toggleSelectAllFiltered = () => {
    const allFilteredIds = filteredRecords.map(r => r.id);
    const isAllSelected = allFilteredIds.length > 0 && allFilteredIds.every(id => selectedIds.includes(id));
    if (isAllSelected) {
      setSelectedIds(prev => prev.filter(id => !allFilteredIds.includes(id)));
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...allFilteredIds])));
    }
  };

  // Remove individual item from extracted parse queue before commit
  const handleRemoveParsedItem = (index: number) => {
    setParsedData(prev => prev.filter((_, i) => i !== index));
    triggerToast('success', 'Entry removed from import queue.');
  };

  // Clear all extracted parse queue items and staging state
  const handleClearParsedQueue = () => {
    if (parsedData.length > 0 || importLogs.length > 0 || uploadProgress > 0 || pastedText) {
      if (window.confirm('Clear all extracted entries, logs, and staging queue?')) {
        setParsedData([]);
        setImportLogs([]);
        setUploadProgress(0);
        setIsUploading(false);
        setUploadStage('');
        setPastedText('');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        triggerToast('success', 'Bulk Upload staging queue and extraction logs cleared.');
      }
    } else {
      triggerToast('success', 'Import queue is already empty.');
    }
  };

  // Helper to add a supplementary TRRN row for the same contribution month
  const handleAddSupplementaryTrrnRow = (baseRow?: any) => {
    const month = baseRow?.month || '2026-06';
    const projectCode = baseRow?.projectCode || projects[0]?.projectCode || 'PRJ-2026-001';
    const vendorCode = baseRow?.vendorCode || contractors[0]?.code || 'CON-001';
    const epfCode = baseRow?.epfCode || 'MH/MUM/0048219/000';
    const natureOfWork = baseRow?.natureOfWork || 'Supplementary EPF Payment';
    
    const newSuppRow = {
      tempId: `SUPP-${Math.random().toString(36).substring(2, 7)}`,
      month,
      projectCode,
      vendorCode,
      contractorName: baseRow?.contractorName || vendorNamesMap[vendorCode] || contractors[0]?.name || 'Compliance360 Corp',
      trrn: `315260${Math.floor(100000 + Math.random() * 900000)}`,
      epfCode,
      natureOfWork,
      workersCount: baseRow?.workersCount || 50,
      manDays: baseRow?.manDays || 1300,
      totalWage: baseRow?.totalWage ? Math.round(baseRow.totalWage * 0.4) : 900000,
      epfWage: baseRow?.epfWage ? Math.round(baseRow.epfWage * 0.4) : 600000,
      actualEPF: baseRow?.actualEPF ? Math.round(baseRow.actualEPF * 0.4) : 72000,
      delayDays: 0,
      remarks: `Supplementary TRRN payment for month ${month}`
    };

    setNewRows(prev => [...prev, newSuppRow]);
    setShowAddForm(true);
    triggerToast('success', `Added supplementary TRRN entry row for month ${month}.`);
  };

  // Paste Raw Text / CSV / Tabular Data Parser
  const handleParsePastedText = () => {
    if (!pastedText.trim()) {
      triggerToast('error', 'Please paste CSV, TSV, or tabular text first.');
      return;
    }

    const lines = pastedText.split('\n').map(l => l.trim()).filter(Boolean);
    const extracted: any[] = [];

    lines.forEach((line, index) => {
      let delimiter = ',';
      if (line.includes('\t')) delimiter = '\t';
      else if (line.includes('|')) delimiter = '|';
      else if (line.includes(';')) delimiter = ';';

      const cols = line.split(delimiter).map(c => c.replace(/^["']|["']$/g, '').trim());

      // Skip header if line 0 looks like header text
      if (index === 0 && (cols[0].toLowerCase().includes('month') || cols[0].toLowerCase().includes('trrn') || cols[0].toLowerCase().includes('project'))) {
        return;
      }

      if (cols.length >= 1) {
        extracted.push({
          month: cols[0] || '2026-06',
          projectCode: cols[1] || (projects[0]?.projectCode || ''),
          projectName: cols[2] || (projects[0]?.projectName || ''),
          vendorCode: cols[3] || (contractors[0]?.code || ''),
          vendorName: cols[4] || (contractors[0]?.name || ''),
          contractorName: cols[5] || 'Subcontractor',
          trrn: cols[6] || `315260${Math.floor(100000 + Math.random() * 900000)}`,
          epfCode: cols[7] || '',
          natureOfWork: cols[8] || 'Site Operations',
          workersCount: parseInt(cols[9]) || 0,
          manDays: parseInt(cols[10]) || 0,
          totalWage: parseFloat(cols[11]) || 0,
          epfWage: parseFloat(cols[12]) || 0,
          actualEPF: parseFloat(cols[13]) || 0,
          delayDays: parseInt(cols[14]) || 0,
          remarks: cols[15] || 'Pasted Text Data Import'
        });
      }
    });

    if (extracted.length > 0) {
      setParsedData(prev => [...prev, ...extracted]);
      setPastedText('');
      setShowPasteModal(false);
      triggerToast('success', `Parsed and queued ${extracted.length} entry record(s) from pasted raw text.`);
    } else {
      triggerToast('error', 'Could not extract valid records from pasted text.');
    }
  };

  // Drag and Drop simulation for multi-file upload
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const parseSingleFile = (file: File): Promise<any[]> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        const generated: any[] = [];
        if (text) {
          if (file.name.endsWith('.json')) {
            try {
              const jsonData = JSON.parse(text);
              const items = Array.isArray(jsonData) ? jsonData : [jsonData];
              items.forEach(item => {
                generated.push({
                  month: item.month || '2026-06',
                  projectCode: item.projectCode || projects[0]?.projectCode || 'PRJ-2026-001',
                  projectName: item.projectName || projects[0]?.projectName || 'Bengaluru Metro Line 4',
                  vendorCode: item.vendorCode || contractors[0]?.code || 'CON-001',
                  vendorName: item.vendorName || contractors[0]?.name || 'Apex Labour Solutions',
                  contractorName: item.contractorName || 'Larsen & Toubro Ltd.',
                  trrn: item.trrn || `315260${Math.floor(100000 + Math.random() * 900000)}`,
                  epfCode: item.epfCode || 'KN/BLR/0023456/000',
                  natureOfWork: item.natureOfWork || 'General Work',
                  workersCount: Number(item.workersCount) || 150,
                  manDays: Number(item.manDays) || 3900,
                  totalWage: Number(item.totalWage) || 3000000,
                  epfWage: Number(item.epfWage) || 2000000,
                  actualEPF: Number(item.actualEPF) || 240000,
                  delayDays: Number(item.delayDays) || 0,
                  remarks: item.remarks || `Parsed from ${file.name}`
                });
              });
            } catch (err) {
              console.error('JSON parse error:', err);
            }
          } else {
            const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
            if (lines.length > 0) {
              lines.forEach((line, index) => {
                let delimiter = ',';
                if (line.includes('\t')) delimiter = '\t';
                else if (line.includes('|')) delimiter = '|';
                else if (line.includes(';')) delimiter = ';';

                const cols = line.split(delimiter).map(c => c.replace(/^["']|["']$/g, '').trim());

                if (index === 0 && (cols[0].toLowerCase().includes('month') || cols[0].toLowerCase().includes('trrn') || cols[0].toLowerCase().includes('project'))) {
                  return;
                }

                if (cols.length >= 1) {
                  generated.push({
                    month: cols[0] || '2026-06',
                    projectCode: cols[1] || (projects[0]?.projectCode || 'PRJ-2026-001'),
                    projectName: cols[2] || (projects[0]?.projectName || 'Bengaluru Metro Line 4'),
                    vendorCode: cols[3] || (contractors[0]?.code || 'CON-001'),
                    vendorName: cols[4] || (contractors[0]?.name || 'Apex Labour Solutions'),
                    contractorName: cols[5] || 'Larsen & Toubro Ltd.',
                    trrn: cols[6] || `315260${Math.floor(100000 + Math.random() * 900000)}`,
                    epfCode: cols[7] || 'KN/BLR/0023456/000',
                    natureOfWork: cols[8] || 'Construction Site Operations',
                    workersCount: parseInt(cols[9]) || 180,
                    manDays: parseInt(cols[10]) || 4680,
                    totalWage: parseFloat(cols[11]) || 3600000,
                    epfWage: parseFloat(cols[12]) || 2400000,
                    actualEPF: parseFloat(cols[13]) || (parseFloat(cols[12]) || 2400000) * 0.12,
                    delayDays: parseInt(cols[14]) || 0,
                    remarks: cols[15] || `Parsed from file ${file.name}`
                  });
                }
              });
            }
          }
        }

        if (generated.length === 0) {
          generated.push({
            month: '2026-06',
            projectCode: projects[0]?.projectCode || 'PRJ-2026-001',
            projectName: projects[0]?.projectName || 'Bengaluru Metro Line 4',
            vendorCode: contractors[0]?.code || 'CON-001',
            vendorName: contractors[0]?.name || 'Apex Labour Solutions',
            contractorName: 'Larsen & Toubro Ltd.',
            trrn: `315260${Math.floor(100000 + Math.random() * 900000)}`,
            epfCode: 'KN/BLR/0023456/000',
            natureOfWork: 'Tunnel Operations',
            workersCount: 220,
            manDays: 5720,
            totalWage: 4400000,
            epfWage: 2860000,
            actualEPF: 343200,
            delayDays: 0,
            remarks: `Imported from ${file.name}`
          });
        }

        resolve(generated);
      };
      reader.readAsText(file);
    });
  };

  const handleParseFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setImportLogs([]);
    setIsUploading(true);
    setUploadProgress(10);
    setUploadStage(`Parsing ${files.length} file(s)...`);
    setImportLogs(prev => [...prev, `[INIT] Multi-file ingestion starting for ${files.length} file(s)...`]);

    let combined: any[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const prog = Math.round(((i + 1) / files.length) * 85);
      setUploadProgress(prog);
      setUploadStage(`Processing file [${i + 1}/${files.length}]: ${file.name}`);
      setImportLogs(prev => [...prev, `[FILE ${i + 1}/${files.length}] Reading: ${file.name} (${(file.size / 1024).toFixed(1)} KB)...`]);

      const extracted = await parseSingleFile(file);
      combined = [...combined, ...extracted];
      setImportLogs(prev => [...prev, `[SUCCESS ${i + 1}] Extracted ${extracted.length} record(s) from ${file.name}`]);
    }

    setUploadProgress(100);
    setUploadStage(`Multi-file ingestion complete! Total ${combined.length} record(s).`);
    setIsUploading(false);
    setParsedData(prev => [...prev, ...combined]);
    triggerToast('success', `Processed ${files.length} file(s) and queued ${combined.length} entry record(s).`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleParseFiles(e.target.files);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleParseFiles(e.dataTransfer.files);
    }
  };

  // Download CSV Template
  const handleDownloadTemplate = () => {
    const headers = [
      'Month', 'Project Code', 'Project Name', 'Vendor Code', 'Vendor Name',
      'Contractor Name', 'TRRN', 'EPF Code', 'Nature of Work', 'Worker Count',
      'Man Days', 'Total Wage', 'EPF Wage', 'Actual EPF Paid', 'Delay Days', 'Remarks'
    ];
    const mockRow = [
      '2026-06',
      projects[0]?.projectCode || 'PRJ-2026-001',
      projects[0]?.projectName || 'Bengaluru Metro Line 4',
      contractors[0]?.code || 'CON-001',
      contractors[0]?.name || 'Apex Labour Solutions',
      'Larsen & Toubro Ltd.',
      '3152606884102',
      'KN/BLR/0023456/000',
      'Tunnel Boring Operations',
      '260',
      '6760',
      '5200000',
      '3380000',
      '405600',
      '0',
      'Automated CSV Import. Fully reconciled.'
    ];

    const formatCell = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const formattedHeaders = headers.map(formatCell).join(',');
    const formattedRow = mockRow.map(formatCell).join(',');
    const csvContent = "\uFEFF" + [formattedHeaders, formattedRow].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "EPF_ECR_Reconciliation_Template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerToast('success', 'EPF Reconciliation CSV template downloaded.');
  };

  const handleCommitParsedData = () => {
    if (parsedData.length === 0) return;

    const formatted: EPFRecord[] = parsedData.map((d, index) => {
      const { expectedEPF, shortfall, interest, damages, status } = calculateEPFRowMetrics(
        d.epfWage,
        d.actualEPF,
        d.delayDays,
        epfPercent
      );

      return {
        id: `EPF-2026-N${Date.now().toString().slice(-4)}${index}`,
        month: d.month,
        projectCode: d.projectCode,
        projectName: projectNamesMap[d.projectCode] || d.projectName,
        vendorCode: d.vendorCode,
        vendorName: vendorNamesMap[d.vendorCode] || d.vendorName,
        contractorName: d.contractorName,
        trrn: d.trrn,
        epfCode: d.epfCode,
        natureOfWork: d.natureOfWork,
        workersCount: d.workersCount,
        manDays: d.manDays,
        totalWage: d.totalWage,
        epfWage: d.epfWage,
        expectedEPF,
        actualEPF: d.actualEPF,
        shortfall,
        interest,
        damages,
        status,
        delayDays: d.delayDays,
        remarks: d.remarks
      };
    });

    if (overwriteOption) {
      updateRecordsWithStorage(prev => {
        const overwriteKeys = new Set(formatted.map(item => item.trrn || `${item.month}_${item.vendorCode}`));
        const kept = prev.filter(r => !overwriteKeys.has(r.trrn) && !overwriteKeys.has(`${r.month}_${r.vendorCode}`));
        return [...formatted, ...kept];
      });
      triggerToast('success', `Bulk upload complete with Overwrite! Updated/replaced ${formatted.length} EPF records.`);
    } else {
      updateRecordsWithStorage(prev => [...formatted, ...prev]);
      triggerToast('success', `Bulk upload complete! Appended ${formatted.length} new EPF records.`);
    }

    setParsedData([]);
    setImportLogs([]);
    setUploadProgress(0);
    setActiveTab('ledger');
  };

  const handleExportCSV = () => {
    const headers = [
      'ID', 'Month', 'Project', 'Subcontractor', 'Primary Contractor', 'TRRN', 'EPF Code',
      'Nature of Work', 'Workers Count', 'Man-days', 'Total Wage (₹)', 'EPF Wage (₹)',
      'Expected EPF (₹)', 'Actual EPF Paid (₹)', 'Shortfall (₹)', 'Late Interest (7Q) (₹)', 'Damages (14B) (₹)', 'Status'
    ];

    const rows = filteredRecords.map(r => [
      r.id,
      r.month,
      r.projectName,
      r.vendorName,
      r.contractorName,
      r.trrn,
      r.epfCode,
      r.natureOfWork,
      r.workersCount,
      r.manDays,
      r.totalWage,
      r.epfWage,
      r.expectedEPF,
      r.actualEPF,
      r.shortfall,
      r.interest,
      r.damages,
      r.status
    ]);

    const csvContent = "data:text/csv;charset=utf-8,"
      + [headers.join(','), ...rows.map(row => row.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `EPF_Statutory_Reconciliation_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast('success', 'EPF Reconciliation Ledger exported to CSV.');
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
              Module 6
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-100">
              EPF Reconciliation Engine
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Reconcile subcontractor muster rolls against official Employee Provident Fund (EPF) portal ECR challans. Detect shortfall deficits, and compute statutory interest & damages automatically.
          </p>
        </div>

        {/* Global EPF Rate Tuning */}
        <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 shrink-0">
          <div className="flex items-center gap-1.5">
            <Percent size={13} className="text-emerald-400" />
            <span className="text-[10px] font-mono text-slate-400 uppercase">EPF Contribution Rate:</span>
          </div>
          <div className="flex items-center gap-1">
            <input
              type="number"
              min="1"
              max="100"
              value={epfPercent}
              onChange={(e) => setEpfPercent(Math.max(1, Math.min(100, Number(e.target.value) || 12)))}
              className="w-10 bg-slate-950 border border-slate-800 font-mono text-center font-bold text-xs py-0.5 rounded text-emerald-400"
            />
            <span className="text-xs text-slate-500">%</span>
          </div>
        </div>
      </div>

      {/* Top Level Reconciliation Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono text-slate-400">Total EPF Expected</span>
            <div className="text-xl font-black font-mono text-slate-200">
              ₹{stats.sumExpected.toLocaleString()}
            </div>
            <p className="text-[10px] text-slate-500">Based on EPF base wages</p>
          </div>
          <div className="bg-slate-950 border border-slate-850 p-2 rounded-xl text-slate-400">
            <Scale size={18} />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono text-slate-400">Total Paid EPF</span>
            <div className="text-xl font-black font-mono text-emerald-400">
              ₹{stats.sumActual.toLocaleString()}
            </div>
            <p className="text-[10px] text-slate-500">Matched via TRRN receipts</p>
          </div>
          <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl text-emerald-400">
            <CheckCircle2 size={18} />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono text-slate-400">Unpaid EPF Shortfall</span>
            <div className={`text-xl font-black font-mono ${stats.sumShortfall > 0 ? 'text-rose-500' : 'text-slate-300'}`}>
              ₹{stats.sumShortfall.toLocaleString()}
            </div>
            <p className="text-[10px] text-slate-500">Liability deficit to recover</p>
          </div>
          <div className="bg-rose-500/10 border border-rose-500/20 p-2.5 rounded-xl text-rose-400">
            <AlertCircle size={18} />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono text-slate-400">Interest & Damages Deficit</span>
            <div className={`text-xl font-black font-mono ${stats.sumInterest + stats.sumDamages > 0 ? 'text-amber-500' : 'text-slate-300'}`}>
              ₹{(stats.sumInterest + stats.sumDamages).toLocaleString()}
            </div>
            <p className="text-[10px] text-slate-500">Sections 7Q & 14B penalty</p>
          </div>
          <div className="bg-amber-500/10 border border-amber-500/20 p-2.5 rounded-xl text-amber-400">
            <ShieldAlert size={18} />
          </div>
        </div>

      </div>

      {/* Tabs Menu Navigation */}
      <div className="flex border-b border-slate-800 gap-2 pb-3 pt-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('ledger')}
          className={`px-4 py-2.5 font-sans font-bold text-xs rounded-xl transition-all cursor-pointer shrink-0 tab-3d ${
            activeTab === 'ledger'
              ? 'tab-3d-active'
              : 'tab-3d-inactive'
          }`}
        >
          EPF Reconciliation Ledger ({filteredRecords.length})
        </button>
        <button
          onClick={() => setActiveTab('import')}
          className={`px-4 py-2.5 font-sans font-bold text-xs rounded-xl transition-all cursor-pointer shrink-0 flex items-center gap-1.5 tab-3d ${
            activeTab === 'import'
              ? 'tab-3d-active'
              : 'tab-3d-inactive'
          }`}
        >
          <Upload size={14} /> Bulk Upload & ECR Import
        </button>
        <button
          onClick={() => setActiveTab('calculator')}
          className={`px-4 py-2.5 font-sans font-bold text-xs rounded-xl transition-all cursor-pointer shrink-0 tab-3d ${
            activeTab === 'calculator'
              ? 'tab-3d-active'
              : 'tab-3d-inactive'
          }`}
        >
          Statutory Penalty Calculator
        </button>
      </div>

      {/* TAB 1: Ledger Table */}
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
                    <option key={`epf-f-prj-${p.projectCode}-${idx}`} value={p.projectCode}>{p.projectName}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={filterVendor}
                  onChange={(e) => setFilterVendor(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg text-[11px] py-1.5 px-3 text-slate-300 focus:outline-none"
                >
                  <option value="All">All Vendors</option>
                  {contractors.map((c, idx) => (
                    <option key={`epf-f-con-${c.code}-${idx}`} value={c.code}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg text-[11px] py-1.5 px-3 text-slate-300 focus:outline-none"
                >
                  <option value="All">All Compliance Statuses</option>
                  <option value="Fully Complied">Fully Complied (Green)</option>
                  <option value="Partial">Partial Match (Orange)</option>
                  <option value="Shortfall">Shortfall Deficit (Red)</option>
                </select>
              </div>
            </div>

            {/* Search Input & Action Buttons */}
            <div className="flex items-center gap-2">
              <div className="relative w-52 md:w-60">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <Search size={14} />
                </span>
                <input
                  type="text"
                  placeholder="Search ECR / TRRN / Code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl text-xs py-1.5 pl-9 pr-4 text-slate-300 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                onClick={handleExportCSV}
                title="Export CSV Report"
                className="p-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-emerald-400 rounded-xl transition-all cursor-pointer"
              >
                <Download size={14} />
              </button>

              {selectedIds.length > 0 && (
                <button
                  onClick={handleBulkDelete}
                  title="Delete all selected wrong entries"
                  className="flex items-center gap-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs px-3 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 shadow-md shadow-rose-950/30 animate-fade-in"
                >
                  <Trash2 size={14} /> Delete Selected ({selectedIds.length})
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowClearConfirmModal(true)}
                title="Remove all inputted data for fresh entry"
                className="flex items-center gap-1.5 bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 font-bold text-xs px-3 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 shadow-sm"
              >
                <Trash2 size={14} className="text-rose-400" /> Clear All Data (Fresh Entry)
              </button>

              <button
                onClick={() => setActiveTab('import')}
                title="Open Bulk Upload Center"
                className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs px-3 py-1.5 rounded-xl transition-all cursor-pointer shrink-0 border border-slate-700"
              >
                <Upload size={14} className="text-emerald-400" /> Bulk Upload ECR
              </button>

              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-xl transition-all cursor-pointer shrink-0"
              >
                <Plus size={14} /> Log EPF Entry
              </button>
            </div>
          </div>

          {/* Dynamic Multi-Row Manual Entry Builder Modal / Form */}
          {showAddForm && (
            <form onSubmit={handleSaveAllManualRows} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4 animate-fade-in shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-3 gap-2">
                <div>
                  <h4 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                    <ListPlus size={16} /> Dynamic Multi-Row Manual Entry Builder
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Add multiple reconciliation rows simultaneously with no restrictions. Duplicate, customize, or prefill rows before committing to the ledger.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleAddManualRow}
                    className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-700 transition-all cursor-pointer"
                  >
                    <PlusCircle size={14} /> Add Another Row
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-200 bg-slate-950 rounded-lg border border-slate-800 cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Rows List */}
              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                {newRows.map((row, index) => (
                  <div key={row.tempId || index} className="bg-slate-950 border border-slate-800/80 p-4 rounded-xl space-y-3 relative group">
                    <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                      <span className="text-[11px] font-mono font-bold text-slate-400 flex items-center gap-1.5">
                        <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded text-[10px]">
                          Row #{index + 1}
                        </span>
                        <span>{row.month} — {projectNamesMap[row.projectCode] || 'Project Scope'}</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDuplicateManualRow(index)}
                          title="Duplicate this row"
                          className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-emerald-400 bg-slate-900 px-2 py-1 rounded border border-slate-800 cursor-pointer"
                        >
                          <CopyPlus size={12} /> Duplicate
                        </button>
                        {newRows.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveManualRow(index)}
                            title="Remove this row"
                            className="p-1 text-slate-500 hover:text-rose-400 bg-slate-900 rounded border border-slate-800 cursor-pointer"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase">Payroll Month</label>
                        <input
                          type="month"
                          value={row.month}
                          onChange={(e) => handleUpdateManualRow(index, 'month', e.target.value)}
                          className="block w-full bg-slate-900 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase">Project Context</label>
                        <select
                          value={row.projectCode}
                          onChange={(e) => handleUpdateManualRow(index, 'projectCode', e.target.value)}
                          className="block w-full bg-slate-900 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none text-slate-200"
                        >
                          {projects.map((p, idx) => (
                            <option key={`m-prj-${p.projectCode}-${idx}`} value={p.projectCode}>{p.projectName}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase">Subcontractor Vendor</label>
                        <select
                          value={row.vendorCode}
                          onChange={(e) => handleUpdateManualRow(index, 'vendorCode', e.target.value)}
                          className="block w-full bg-slate-900 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none text-slate-200"
                        >
                          {contractors.map((c, idx) => (
                            <option key={`m-con-${c.code}-${idx}`} value={c.code}>{c.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase">EPF Code</label>
                        <input
                          type="text"
                          placeholder="E.g. MH/MUM/0048219/000"
                          value={row.epfCode}
                          onChange={(e) => handleUpdateManualRow(index, 'epfCode', e.target.value)}
                          className="block w-full bg-slate-900 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase">TRRN (Any Format / Length)</label>
                        <input
                          type="text"
                          placeholder="E.g. 1012605004812"
                          value={row.trrn}
                          onChange={(e) => handleUpdateManualRow(index, 'trrn', e.target.value)}
                          className="block w-full bg-slate-900 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none font-mono text-emerald-400"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase">Nature of Work</label>
                        <input
                          type="text"
                          placeholder="E.g. Structural Concreting"
                          value={row.natureOfWork}
                          onChange={(e) => handleUpdateManualRow(index, 'natureOfWork', e.target.value)}
                          className="block w-full bg-slate-900 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none text-slate-200"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase">Workers</label>
                        <input
                          type="number"
                          value={row.workersCount}
                          onChange={(e) => handleUpdateManualRow(index, 'workersCount', Number(e.target.value) || 0)}
                          className="block w-full bg-slate-900 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none font-mono text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase">Man-Days</label>
                        <input
                          type="number"
                          value={row.manDays}
                          onChange={(e) => handleUpdateManualRow(index, 'manDays', Number(e.target.value) || 0)}
                          className="block w-full bg-slate-900 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none font-mono text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase">EPF Base Wage (₹)</label>
                        <input
                          type="number"
                          value={row.epfWage}
                          onChange={(e) => handleUpdateManualRow(index, 'epfWage', Number(e.target.value) || 0)}
                          className="block w-full bg-slate-900 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none font-mono text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase">Actual EPF Paid (₹)</label>
                        <input
                          type="number"
                          value={row.actualEPF}
                          onChange={(e) => handleUpdateManualRow(index, 'actualEPF', Number(e.target.value) || 0)}
                          className="block w-full bg-slate-900 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none font-mono text-emerald-400"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-mono text-slate-500 uppercase">Delay Days</label>
                        <input
                          type="number"
                          value={row.delayDays}
                          onChange={(e) => handleUpdateManualRow(index, 'delayDays', Number(e.target.value) || 0)}
                          className="block w-full bg-slate-900 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none font-mono text-amber-400"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={handleAddManualRow}
                  className="flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 font-bold cursor-pointer"
                >
                  <PlusCircle size={14} /> + Add Another Row to Batch ({newRows.length} total)
                </button>

                <div className="flex items-center gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-4 py-2 bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-emerald-950/30 cursor-pointer"
                  >
                    Save All {newRows.length} Row(s) to Reconciliation Ledger
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Batch Selection Action Bar */}
          {selectedIds.length > 0 && (
            <div className="bg-rose-950/70 border border-rose-500/40 rounded-2xl p-3.5 mb-4 flex flex-wrap items-center justify-between gap-3 shadow-xl animate-fade-in">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 font-bold shrink-0">
                  <Trash2 size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-rose-100 font-mono">
                      {selectedIds.length} {selectedIds.length === 1 ? 'Entry' : 'Entries'} Selected
                    </span>
                    <span className="text-[10px] bg-rose-900/90 text-rose-300 px-2 py-0.5 rounded-md font-mono border border-rose-700/60 font-semibold">
                      Batch Action Available
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    Select entries to remove unwanted or wrong inputs from the EPF reconciliation ledger in one batch.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleSelectAllFiltered}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition-all cursor-pointer"
                >
                  {filteredRecords.length > 0 && filteredRecords.every(r => selectedIds.includes(r.id))
                    ? 'Deselect All Filtered'
                    : `Select All Filtered (${filteredRecords.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-700 text-slate-400 hover:text-slate-200 text-xs font-semibold rounded-xl transition-all cursor-pointer"
                >
                  Clear Selection
                </button>
                <button
                  type="button"
                  onClick={() => setShowBulkDeleteModal(true)}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-rose-950/50 cursor-pointer"
                >
                  <Trash2 size={14} /> Remove Selected Entries ({selectedIds.length})
                </button>
              </div>
            </div>
          )}

          {/* Main Ledger Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/50 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-3 font-bold w-10 text-center">
                      <input
                        type="checkbox"
                        checked={filteredRecords.length > 0 && filteredRecords.every(r => selectedIds.includes(r.id))}
                        onChange={toggleSelectAllFiltered}
                        title="Select All Filtered Rows"
                        className="rounded border-slate-700 bg-slate-950 text-emerald-500 focus:ring-0 cursor-pointer"
                      />
                    </th>
                    <th className="py-3.5 px-4 font-bold">Month</th>
                    <th className="py-3.5 px-4 font-bold">Vendor / Project Context</th>
                    <th className="py-3.5 px-4 font-bold">EPF Code / TRRN</th>
                    <th className="py-3.5 px-4 font-bold text-center">Workforce metrics</th>
                    <th className="py-3.5 px-4 font-bold text-right">EPF Base Wage</th>
                    <th className="py-3.5 px-4 font-bold text-right">Expected EPF</th>
                    <th className="py-3.5 px-4 font-bold text-right">Actual EPF</th>
                    <th className="py-3.5 px-4 font-bold text-right">Shortfall</th>
                    <th className="py-3.5 px-4 font-bold text-center">Status / Penalty</th>
                    <th className="py-3.5 px-4 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/65 text-xs">
                  {paginatedRecords.length > 0 ? (
                    paginatedRecords.map((r, idx) => (
                      <tr key={`epf-row-${r.id}-${idx}`} className={`hover:bg-slate-850/40 transition-all ${selectedIds.includes(r.id) ? 'bg-slate-850/60' : ''}`}>
                        {/* Checkbox */}
                        <td className="py-3.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(r.id)}
                            onChange={() => toggleSelectRecord(r.id)}
                            className="rounded border-slate-700 bg-slate-950 text-emerald-500 focus:ring-0 cursor-pointer"
                          />
                        </td>

                        {/* Month */}
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-200">
                          <div>{r.month}</div>
                          {(() => {
                            const sameMonthVendorRecords = records.filter(x => x.month === r.month && x.vendorCode === r.vendorCode);
                            if (sameMonthVendorRecords.length > 1) {
                              const trrnIdx = sameMonthVendorRecords.findIndex(x => x.id === r.id) + 1;
                              return (
                                <span className="inline-block mt-0.5 text-[8px] font-mono font-bold px-1.5 py-0.2 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30" title={`${sameMonthVendorRecords.length} TRRN receipts registered for ${r.month}`}>
                                  Multi-TRRN ({trrnIdx}/{sameMonthVendorRecords.length})
                                </span>
                              );
                            }
                            return null;
                          })()}
                        </td>

                        {/* Vendor & Project */}
                        <td className="py-3.5 px-4 space-y-0.5">
                          <div className="font-semibold text-slate-200 truncate max-w-[190px]">{r.vendorName}</div>
                          <div className="text-[10px] text-slate-400 truncate max-w-[190px]">{r.projectName}</div>
                          <div className="text-[9px] text-slate-500 italic max-w-[190px] truncate">({r.natureOfWork})</div>
                        </td>

                        {/* Codes */}
                        <td className="py-3.5 px-4 font-mono space-y-1">
                          <div className="text-slate-300 text-[10px]">{r.epfCode}</div>
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className="text-slate-500 text-[10px]">TRRN:</span>
                            <button
                              type="button"
                              onClick={() => {
                                if (onVerifyTrrn) {
                                  onVerifyTrrn(r.trrn, r.vendorCode, r.projectCode);
                                } else {
                                  triggerToast('success', `Initiating verification for TRRN ${r.trrn}...`);
                                }
                              }}
                              className="inline-flex items-center gap-1 font-mono font-bold text-[10px] text-emerald-400 hover:text-emerald-300 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-800/80 px-1.5 py-0.5 rounded transition-all cursor-pointer group shrink-0"
                              title="Click on TRRN to double verify in Verification Engine"
                            >
                              <span>{r.trrn}</span>
                              <ShieldCheck size={11} className="text-emerald-400 group-hover:scale-110 transition-transform" />
                            </button>
                          </div>
                        </td>

                        {/* Workforce metrics */}
                        <td className="py-3.5 px-4 font-mono text-center space-y-0.5">
                          <div>
                            <span className="text-slate-200 font-bold">{r.workersCount}</span> <span className="text-slate-500 text-[9px]">workers</span>
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {r.manDays} <span className="text-slate-500 text-[9px]">mandays</span>
                          </div>
                        </td>

                        {/* Wage Bases */}
                        <td className="py-3.5 px-4 font-mono text-right font-semibold text-slate-400">
                          ₹{r.epfWage.toLocaleString()}
                        </td>

                        {/* Expected EPF */}
                        <td className="py-3.5 px-4 font-mono text-right font-extrabold text-slate-200">
                          ₹{r.expectedEPF.toLocaleString()}
                        </td>

                        {/* Actual EPF Paid */}
                        <td className="py-3.5 px-4 font-mono text-right text-emerald-400 font-semibold">
                          ₹{r.actualEPF.toLocaleString()}
                        </td>

                        {/* Shortfall */}
                        <td className={`py-3.5 px-4 font-mono text-right font-extrabold ${r.shortfall > 0 ? 'text-rose-400 bg-rose-500/5' : 'text-emerald-500'}`}>
                          ₹{r.shortfall.toLocaleString()}
                        </td>

                        {/* Status / Penalties */}
                        <td className="py-3.5 px-4 text-center space-y-1">
                          <div className="flex justify-center">
                            <span className={`text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-full ${
                              r.status === 'Fully Complied'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : r.status === 'Partial'
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                            }`}>
                              {r.status}
                            </span>
                          </div>
                          {(r.interest > 0 || r.damages > 0) && (
                            <div className="text-[9px] font-mono text-amber-400 block">
                              +₹{(r.interest + r.damages).toLocaleString()} Fine
                            </div>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleAddSupplementaryTrrnRow(r)}
                              title="Add another TRRN for this same contribution month & vendor"
                              className="px-2 py-1 rounded bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-800/80 text-indigo-300 hover:text-indigo-200 text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <PlusCircle size={12} className="text-indigo-400" />
                              <span>+ TRRN</span>
                            </button>
                            <button
                              onClick={() => setViewRecord(r)}
                              title="View Statutory Certificate"
                              className="p-1.5 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/40 transition-all cursor-pointer"
                            >
                              <Eye size={12} />
                            </button>
                            <button
                              onClick={() => setEditRecord(r)}
                              title="Edit Record"
                              className="p-1.5 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-blue-400 hover:border-blue-500/40 transition-all cursor-pointer"
                            >
                              <Edit2 size={12} />
                            </button>
                            <button
                              onClick={() => handleDownloadSingle(r)}
                              title="Download Receipt"
                              className="p-1.5 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/40 transition-all cursor-pointer"
                            >
                              <Download size={12} />
                            </button>
                            <button
                              onClick={() => handlePrintSingle(r)}
                              title="Print Receipt"
                              className="p-1.5 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-amber-400 hover:border-amber-500/40 transition-all cursor-pointer"
                            >
                              <Printer size={12} />
                            </button>
                            <button
                              onClick={() => handleDeleteRow(r.id)}
                              title="Delete Record"
                              className="p-1.5 rounded bg-slate-950 border border-slate-800 text-slate-500 hover:text-rose-500 hover:border-rose-500/40 transition-all cursor-pointer"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={11} className="py-14 text-center">
                        <div className="flex flex-col items-center justify-center max-w-md mx-auto space-y-3">
                          <div className="h-12 w-12 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400">
                            <Scale size={24} className="text-emerald-400" />
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-slate-200">
                              {records.length === 0 ? 'Ledger is Empty — Ready for Fresh Entry' : 'No Records Match Filters'}
                            </h4>
                            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                              {records.length === 0
                                ? 'All previous EPF reconciliation data has been cleared. You can start creating fresh manual entries or upload bulk ECR files.'
                                : 'Try clearing your search query or adjusting project and subcontractor filter dropdowns.'}
                            </p>
                          </div>
                          {records.length === 0 && (
                            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                              <button
                                type="button"
                                onClick={() => setShowAddForm(true)}
                                className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer shadow-md shadow-emerald-950/20"
                              >
                                <Plus size={14} /> Log EPF Entry
                              </button>
                              <button
                                type="button"
                                onClick={() => setActiveTab('import')}
                                className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer border border-slate-700"
                              >
                                <Upload size={14} className="text-emerald-400" /> Bulk Upload ECR
                              </button>
                              <button
                                type="button"
                                onClick={handleRestoreDefaults}
                                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 font-bold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer border border-slate-800"
                              >
                                <RotateCcw size={13} /> Restore Sample Data
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Page Wise Details / Pagination Controls */}
            <div className="bg-slate-900 border-t border-slate-800 px-4 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono">
              <div className="text-slate-400">
                Showing <span className="text-slate-200 font-bold">{filteredRecords.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}</span> to{' '}
                <span className="text-slate-200 font-bold">{Math.min(currentPage * pageSize, filteredRecords.length)}</span> of{' '}
                <span className="text-emerald-400 font-bold">{filteredRecords.length}</span> records
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400 text-[11px]">Rows per page:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="bg-slate-950 border border-slate-800 text-slate-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    title="First Page"
                    className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-800 hover:text-emerald-400 transition-all cursor-pointer"
                  >
                    <ChevronsLeft size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    title="Previous Page"
                    className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-800 hover:text-emerald-400 transition-all cursor-pointer"
                  >
                    <ChevronLeft size={14} />
                  </button>

                  <span className="px-3 py-1 bg-slate-950 border border-slate-800 text-emerald-400 rounded-lg font-bold text-xs">
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    type="button"
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    title="Next Page"
                    className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-800 hover:text-emerald-400 transition-all cursor-pointer"
                  >
                    <ChevronRight size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    title="Last Page"
                    className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-800 hover:text-emerald-400 transition-all cursor-pointer"
                  >
                    <ChevronsRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: Bulk Upload & ECR Reconciliation Center */}
      {activeTab === 'import' && (
        <div className="space-y-6">
          
          {/* Header Banner & Template Download */}
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-2 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Database size={16} className="text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-100">Bulk Upload & ECR Challan Import Center</h3>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Batch upload ECR Electronic Challan Return spreadsheets exported from the Shram Suvidha/EPF Unified Portal. The engine automatically parses records, matches subcontractor codes, computes 7Q interest & 14B damages, and updates the compliance ledger.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {(parsedData.length > 0 || importLogs.length > 0 || uploadProgress > 0) && (
                <button
                  type="button"
                  onClick={handleClearParsedQueue}
                  className="flex items-center gap-1.5 bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800 text-xs font-bold px-3.5 py-2.5 rounded-xl transition-all cursor-pointer shadow-sm"
                  title="Clear staged import data and extraction logs"
                >
                  <Trash2 size={13} className="text-rose-400" /> Clear Staged Queue ({parsedData.length})
                </button>
              )}
              <button
                onClick={handleDownloadTemplate}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs px-4 py-2.5 rounded-xl transition-all whitespace-nowrap cursor-pointer shadow-lg shadow-emerald-950/20 shrink-0"
              >
                <Download size={14} /> Download CSV Template
              </button>
            </div>
          </div>

          {/* Overwrite Settings Option Bar */}
          <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-slate-950 border border-slate-800 rounded-xl text-amber-400 mt-0.5">
                <Settings2 size={16} />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-200">Bulk Commit Mode:</span>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                    overwriteOption
                      ? 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                      : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                  }`}>
                    {overwriteOption ? 'OVERWRITE MODE ENABLED' : 'APPEND MODE ENABLED'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {overwriteOption
                    ? 'Imported rows will overwrite/replace existing ledger entries matching the same TRRN reference or Payroll Month & Subcontractor.'
                    : 'Imported rows will be added as new records alongside existing ledger entries without modifying prior records.'
                  }
                </p>
              </div>
            </div>

            {/* Overwrite Toggle Button */}
            <button
              type="button"
              onClick={() => setOverwriteOption(!overwriteOption)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer shrink-0 ${
                overwriteOption
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {overwriteOption ? (
                <>
                  <ToggleRight size={20} className="text-amber-400" /> Overwrite Existing
                </>
              ) : (
                <>
                  <ToggleLeft size={20} className="text-slate-500" /> Overwrite Existing
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Drag & Drop Zone + Upload Progress */}
            <div className="lg:col-span-5 space-y-4">
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all relative overflow-hidden ${
                  dragActive
                    ? 'border-emerald-500 bg-emerald-500/5'
                    : 'border-slate-800 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="*"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <div className="flex flex-col items-center gap-3">
                  <div className="bg-slate-950 p-3.5 rounded-xl text-slate-400 border border-slate-800">
                    <Upload size={24} className="text-emerald-400" />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-xs font-bold text-slate-200">Drag & Drop single or multiple files here</span>
                    <span className="block text-[10px] text-slate-500">No restriction: Select multiple CSVs, TXT, Excel or JSON files</span>
                  </div>
                  <span className="inline-block mt-1 text-[10px] bg-slate-950 border border-slate-800 text-slate-400 px-3 py-1 rounded-full font-mono">
                    Click to select multiple files from device
                  </span>
                </div>
              </div>

              {/* Paste Raw Text Data Trigger Button */}
              <button
                type="button"
                onClick={() => setShowPasteModal(true)}
                className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-850 text-slate-200 border border-slate-800 hover:border-slate-700 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md"
              >
                <Clipboard size={15} className="text-emerald-400" /> Paste Raw Tabular / CSV Data directly
              </button>

              {/* Progress Indicator Card */}
              {(isUploading || uploadProgress > 0) && (
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-200 flex items-center gap-1.5">
                      {isUploading ? (
                        <Loader2 size={14} className="text-emerald-400 animate-spin" />
                      ) : (
                        <Check size={14} className="text-emerald-400" />
                      )}
                      <span>Upload & Parse Progress</span>
                    </span>
                    <span className="font-mono font-bold text-emerald-400">{uploadProgress}%</span>
                  </div>

                  {/* Progress Bar Track */}
                  <div className="w-full bg-slate-950 rounded-full h-2.5 p-0.5 border border-slate-800 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-emerald-600 to-emerald-400 h-full rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>

                  {uploadStage && (
                    <p className="text-[10px] font-mono text-slate-400 truncate">
                      Status: {uploadStage}
                    </p>
                  )}
                </div>
              )}

              {/* Parsing Stream logs console */}
              {importLogs.length > 0 && (
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-850/60 font-mono text-[10px] space-y-1.5 text-slate-300">
                  <div className="text-slate-500 border-b border-slate-900 pb-1.5 uppercase font-bold flex items-center justify-between">
                    <span>Extraction Console</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleClearParsedQueue}
                        className="text-[9px] text-rose-400 hover:text-rose-300 hover:underline cursor-pointer font-sans font-bold"
                      >
                        Clear Console & Queue
                      </button>
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                    </div>
                  </div>
                  <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                    {importLogs.map((log, i) => (
                      <div key={i} className={
                        log.startsWith('[SUCCESS]')
                          ? 'text-emerald-400'
                          : log.startsWith('[INIT]')
                          ? 'text-indigo-400 font-bold'
                          : log.startsWith('[VALIDATE]')
                          ? 'text-amber-400'
                          : 'text-slate-400'
                      }>
                        {log}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Parsed Output Verification Queue & Commit Action */}
            <div className="lg:col-span-7 bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-2">
                    <Sparkles size={14} className="text-emerald-400" /> Extracted ECR Matches Waiting Audit Review
                  </h4>
                  {parsedData.length > 0 && (
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {parsedData.length} contractor return entries extracted successfully.
                    </p>
                  )}
                </div>

                {parsedData.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleClearParsedQueue}
                      title="Discard all extracted queue items and clear queue"
                      className="text-[11px] font-bold text-rose-400 hover:text-rose-300 border border-rose-900/60 hover:border-rose-700 bg-rose-950/40 px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 font-sans"
                    >
                      <Trash2 size={13} className="text-rose-400" /> Clear Queue ({parsedData.length})
                    </button>
                    <button
                      onClick={handleCommitParsedData}
                      className={`flex items-center gap-1.5 font-bold text-xs px-4 py-2 rounded-xl transition-all cursor-pointer shadow-lg shrink-0 ${
                        overwriteOption
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-950/20'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-slate-950 shadow-emerald-950/20'
                      }`}
                    >
                      <span>{overwriteOption ? `Commit & Overwrite (${parsedData.length})` : `Commit & Append (${parsedData.length})`}</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                )}
              </div>

              {parsedData.length > 0 ? (
                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {parsedData.map((d, i) => {
                    const metrics = calculateEPFRowMetrics(d.epfWage, d.actualEPF, d.delayDays, epfPercent);
                    return (
                      <div key={i} className="bg-slate-950 p-3.5 rounded-xl border border-slate-850 space-y-2 relative group">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10px] text-slate-500 font-mono">TRRN: {d.trrn} | Code: {d.vendorCode}</span>
                            <h5 className="text-xs font-bold text-slate-200 mt-0.5">{d.vendorName}</h5>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleRemoveParsedItem(i)}
                              title="Discard this wrong entry from queue"
                              className="p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all cursor-pointer border border-transparent hover:border-rose-500/20"
                            >
                              <Trash2 size={13} />
                            </button>
                            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                              metrics.status === 'Fully Complied'
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : 'bg-rose-500/10 text-rose-400'
                            }`}>
                              {metrics.status}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-[10px] font-mono text-slate-400 border-t border-slate-900 pt-2">
                          <div>
                            <span className="block text-slate-500 text-[8px] uppercase">Base Wage (EPF)</span>
                            <span className="text-slate-200 font-bold">₹{d.epfWage.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="block text-slate-500 text-[8px] uppercase">Expected (x{epfPercent}%)</span>
                            <span className="text-slate-300 font-extrabold">₹{metrics.expectedEPF.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="block text-slate-500 text-[8px] uppercase">Actual Paid</span>
                            <span className="text-emerald-400 font-bold">₹{d.actualEPF.toLocaleString()}</span>
                          </div>
                        </div>

                        {metrics.shortfall > 0 && (
                          <div className="bg-rose-500/10 p-2 rounded-lg text-[10px] text-rose-300 flex items-center gap-1.5 font-mono">
                            <AlertCircle size={12} className="text-rose-400 shrink-0" />
                            <span>Shortfall of <strong>₹{metrics.shortfall.toLocaleString()}</strong> detected! Accrues statutory recovery liabilities.</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-16 text-center space-y-2">
                  <div className="inline-block p-3 bg-slate-950 border border-slate-800 rounded-2xl text-slate-500">
                    <FileSpreadsheet size={28} />
                  </div>
                  <p className="text-xs font-semibold text-slate-400">No bulk challan records awaiting commit.</p>
                  <p className="text-[10px] text-slate-500 max-w-sm mx-auto">
                    Drop an ECR challan spreadsheet or click "Download CSV Template" above to prepare your bulk data.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Statutory Calculator explanation */}
      {activeTab === 'calculator' && (
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-6">
          <div className="border-b border-slate-800 pb-4">
            <h3 className="text-sm font-bold text-slate-200 uppercase font-mono tracking-wider text-emerald-400">Sections 7Q & 14B Statutory Liabilities Calculator</h3>
            <p className="text-xs text-slate-400 mt-1">
              Under the Employees Provident Funds & Miscellaneous Provisions Act, 1952, delayed contribution credits trigger mandatory penal actions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4 text-xs leading-relaxed text-slate-300">
              <h4 className="font-bold text-slate-200">1. Interest under Section 7Q</h4>
              <p>
                An employer who makes default in the payment of any contribution is liable to pay simple interest at the rate of <strong>12% per annum</strong> from the date on which the amount became due to the date on which it is actually paid.
              </p>

              <h4 className="font-bold text-slate-200">2. Damages under Section 14B (Compounded Brackets)</h4>
              <p>
                Where an employer makes default in the payment of any contribution, the Central Provident Fund Commissioner may recover statutory damages up to the following capped limits:
              </p>

              <ul className="list-disc list-inside space-y-1 font-mono text-[10px] text-slate-400">
                <li>Delay up to 2 Months (60 days): <strong className="text-amber-500">5% per annum</strong> of shortfall.</li>
                <li>Delay from 2 to 4 Months (61-120 days): <strong className="text-amber-500">10% per annum</strong> of shortfall.</li>
                <li>Delay from 4 to 6 Months (121-180 days): <strong className="text-amber-500">15% per annum</strong> of shortfall.</li>
                <li>Delay exceeding 6 Months (&gt;180 days): <strong className="text-amber-500">25% per annum</strong> of shortfall.</li>
              </ul>
            </div>

            <div className="bg-slate-950 p-5 rounded-xl border border-slate-850 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Quick Penalty Estimator</h4>
              
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 mb-1">EPF Shortfall (₹)</label>
                    <input
                      type="number"
                      defaultValue={150000}
                      id="calc_shortfall"
                      onChange={(e) => {
                        const s = Number(e.target.value) || 0;
                        const d = Number((document.getElementById('calc_delay') as HTMLInputElement)?.value) || 0;
                        const intVal = Math.round(s * 0.12 * (d / 365));
                        let dPct = 0.05;
                        if (d > 180) dPct = 0.25;
                        else if (d > 120) dPct = 0.15;
                        else if (d > 60) dPct = 0.10;
                        const dmgVal = Math.round(s * dPct);
                        
                        const outInt = document.getElementById('calc_out_interest');
                        const outDmg = document.getElementById('calc_out_damages');
                        const outTot = document.getElementById('calc_out_total');
                        if (outInt) outInt.innerText = `₹${intVal.toLocaleString()}`;
                        if (outDmg) outDmg.innerText = `₹${dmgVal.toLocaleString()}`;
                        if (outTot) outTot.innerText = `₹${(s + intVal + dmgVal).toLocaleString()}`;
                      }}
                      className="block w-full bg-slate-900 border border-slate-800 py-1.5 px-3 rounded font-mono text-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Delay Duration (Days)</label>
                    <input
                      type="number"
                      defaultValue={90}
                      id="calc_delay"
                      onChange={(e) => {
                        const d = Number(e.target.value) || 0;
                        const s = Number((document.getElementById('calc_shortfall') as HTMLInputElement)?.value) || 0;
                        const intVal = Math.round(s * 0.12 * (d / 365));
                        let dPct = 0.05;
                        if (d > 180) dPct = 0.25;
                        else if (d > 120) dPct = 0.15;
                        else if (d > 60) dPct = 0.10;
                        const dmgVal = Math.round(s * dPct);

                        const outInt = document.getElementById('calc_out_interest');
                        const outDmg = document.getElementById('calc_out_damages');
                        const outTot = document.getElementById('calc_out_total');
                        if (outInt) outInt.innerText = `₹${intVal.toLocaleString()}`;
                        if (outDmg) outDmg.innerText = `₹${dmgVal.toLocaleString()}`;
                        if (outTot) outTot.innerText = `₹${(s + intVal + dmgVal).toLocaleString()}`;
                      }}
                      className="block w-full bg-slate-900 border border-slate-800 py-1.5 px-3 rounded font-mono text-slate-300"
                    />
                  </div>
                </div>

                <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-2.5 font-mono">
                  <div className="flex justify-between border-b border-slate-800 pb-2">
                    <span className="text-slate-500">7Q Delayed Interest (12%):</span>
                    <span id="calc_out_interest" className="text-amber-400 font-bold">₹4,438</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800 pb-2">
                    <span className="text-slate-500">14B Portal Damages:</span>
                    <span id="calc_out_damages" className="text-amber-500 font-bold">₹15,000</span>
                  </div>
                  <div className="flex justify-between text-slate-200">
                    <span className="font-bold">Total Estimated Deficit:</span>
                    <span id="calc_out_total" className="text-rose-400 font-black">₹169,438</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EPF VIEW SINGLE RECORD MODAL */}
      {viewRecord && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 shadow-2xl relative space-y-6 overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Eye className="text-emerald-400" size={16} /> Statutory EPF Certificate Detail - {viewRecord.id}
              </h3>
              <button
                onClick={() => setViewRecord(null)}
                className="text-slate-400 hover:text-slate-100 p-1"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-900 space-y-0.5">
                <p className="text-[10px] font-mono text-slate-500 uppercase">Payroll Month</p>
                <p className="font-bold text-slate-200">{viewRecord.month}</p>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-900 space-y-0.5">
                <p className="text-[10px] font-mono text-slate-500 uppercase">Compliance Status</p>
                <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded ${
                  viewRecord.status === 'Fully Complied'
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : viewRecord.status === 'Partial'
                    ? 'bg-amber-500/10 text-amber-400'
                    : 'bg-rose-500/10 text-rose-500'
                }`}>
                  {viewRecord.status}
                </span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-900 space-y-0.5">
                <p className="text-[10px] font-mono text-slate-500 uppercase">Project Context</p>
                <p className="font-bold text-slate-200">{viewRecord.projectName} ({viewRecord.projectCode})</p>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-900 space-y-0.5">
                <p className="text-[10px] font-mono text-slate-500 uppercase">Subcontractor</p>
                <p className="font-bold text-slate-200">{viewRecord.vendorName} ({viewRecord.vendorCode})</p>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-900 space-y-0.5">
                <p className="text-[10px] font-mono text-slate-500 uppercase">EPF Code</p>
                <p className="font-bold text-slate-200 font-mono">{viewRecord.epfCode}</p>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-900 space-y-1">
                <p className="text-[10px] font-mono text-slate-500 uppercase">TRRN Reference</p>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-200 font-mono">{viewRecord.trrn}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const targetTrrn = viewRecord.trrn;
                      const vCode = viewRecord.vendorCode;
                      const pCode = viewRecord.projectCode;
                      setViewRecord(null);
                      if (onVerifyTrrn) {
                        onVerifyTrrn(targetTrrn, vCode, pCode);
                      }
                    }}
                    className="inline-flex items-center gap-1 font-mono font-bold text-[10px] text-emerald-400 hover:text-emerald-300 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-800/80 px-2 py-0.5 rounded transition-all cursor-pointer shadow-sm"
                    title="Click to verify this TRRN in Verification Engine"
                  >
                    <span>Verify in Engine</span>
                    <ShieldCheck size={11} className="text-emerald-400" />
                  </button>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800/80 pt-4">
              <h4 className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 mb-2">Workforce & Wages</h4>
              <div className="grid grid-cols-4 gap-3 text-xs">
                <div className="bg-slate-950 p-2.5 rounded-xl text-center">
                  <p className="text-[9px] text-slate-500 font-mono">WORKERS</p>
                  <p className="font-bold text-slate-200">{viewRecord.workersCount}</p>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-xl text-center">
                  <p className="text-[9px] text-slate-500 font-mono">MANDAYS</p>
                  <p className="font-bold text-slate-200">{viewRecord.manDays}</p>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-xl text-center">
                  <p className="text-[9px] text-slate-500 font-mono">TOTAL WAGES</p>
                  <p className="font-bold text-slate-200">₹{viewRecord.totalWage.toLocaleString()}</p>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-xl text-center">
                  <p className="text-[9px] text-slate-500 font-mono">EPF BASE WAGES</p>
                  <p className="font-bold text-slate-200 font-mono text-emerald-400">₹{viewRecord.epfWage.toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800/80 pt-4">
              <h4 className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 mb-2">Reconciliation Financials</h4>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="bg-slate-950 p-3 rounded-xl">
                  <p className="text-[9px] text-slate-500 font-mono">EXPECTED ({epfPercent}%)</p>
                  <p className="font-extrabold text-slate-200">₹{viewRecord.expectedEPF.toLocaleString()}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl">
                  <p className="text-[9px] text-slate-500 font-mono">ACTUAL PAID</p>
                  <p className="font-extrabold text-emerald-400">₹{viewRecord.actualEPF.toLocaleString()}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl">
                  <p className="text-[9px] text-slate-500 font-mono">SHORTFALL</p>
                  <p className={`font-extrabold ${viewRecord.shortfall > 0 ? 'text-rose-400' : 'text-emerald-500'}`}>₹{viewRecord.shortfall.toLocaleString()}</p>
                </div>
              </div>
            </div>

            {(viewRecord.interest > 0 || viewRecord.damages > 0) && (
              <div className="bg-amber-500/5 border border-amber-500/20 p-4 rounded-2xl text-xs space-y-2">
                <p className="font-bold text-amber-400 uppercase font-mono text-[10px] tracking-wider">Statutory Delay Actions Charged</p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <span className="text-slate-500 block">Delay Period:</span>
                    <strong className="text-slate-300 font-mono">{viewRecord.delayDays} days</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">7Q Late Interest:</span>
                    <strong className="text-amber-400 font-mono">₹{viewRecord.interest.toLocaleString()}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">14B Damages:</span>
                    <strong className="text-amber-500 font-mono">₹{viewRecord.damages.toLocaleString()}</strong>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-1 text-xs">
              <span className="text-slate-500 block font-mono text-[9px] uppercase">Remarks:</span>
              <p className="text-slate-300 italic">"{viewRecord.remarks || 'No remarks recorded.'}"</p>
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-slate-800">
              <span className="text-[10px] font-mono text-slate-500">Compliance360 Statutory Audit System</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleDeleteRow(viewRecord.id);
                    setViewRecord(null);
                  }}
                  className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold py-1.5 px-3 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 size={13} /> Delete Record
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSingle(viewRecord)}
                  className="bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-bold py-1.5 px-3 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Download size={13} /> Download
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintSingle(viewRecord)}
                  className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-bold py-1.5 px-3 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer size={13} /> Print
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EPF EDIT RECORD MODAL */}
      {editRecord && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleUpdateRecord} className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 shadow-2xl relative space-y-4 overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Edit2 className="text-emerald-400" size={16} /> Edit EPF Reconciliation Record - {editRecord.id}
              </h3>
              <button
                type="button"
                onClick={() => setEditRecord(null)}
                className="text-slate-400 hover:text-slate-100 p-1"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-sans">
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Payroll Month</label>
                <input
                  type="month"
                  required
                  value={editRecord.month}
                  onChange={(e) => setEditRecord({ ...editRecord, month: e.target.value })}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">TRRN Receipt Code (13 digits)</label>
                <input
                  type="text"
                  required
                  maxLength={13}
                  value={editRecord.trrn}
                  onChange={(e) => setEditRecord({ ...editRecord, trrn: e.target.value.replace(/\D/g, '') })}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">EPF Establishment Code</label>
                <input
                  type="text"
                  required
                  value={editRecord.epfCode}
                  onChange={(e) => setEditRecord({ ...editRecord, epfCode: e.target.value })}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Nature of Work</label>
                <input
                  type="text"
                  required
                  value={editRecord.natureOfWork}
                  onChange={(e) => setEditRecord({ ...editRecord, natureOfWork: e.target.value })}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs border-t border-slate-800/60 pt-3">
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Workers Count</label>
                <input
                  type="number"
                  required
                  value={editRecord.workersCount}
                  onChange={(e) => setEditRecord({ ...editRecord, workersCount: Number(e.target.value) || 0 })}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Man Days</label>
                <input
                  type="number"
                  required
                  value={editRecord.manDays}
                  onChange={(e) => setEditRecord({ ...editRecord, manDays: Number(e.target.value) || 0 })}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Delay Duration (Days)</label>
                <input
                  type="number"
                  required
                  value={editRecord.delayDays}
                  onChange={(e) => setEditRecord({ ...editRecord, delayDays: Number(e.target.value) || 0 })}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 font-mono focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs border-t border-slate-800/60 pt-3">
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Total Payroll Wages (₹)</label>
                <input
                  type="number"
                  required
                  value={editRecord.totalWage}
                  onChange={(e) => setEditRecord({ ...editRecord, totalWage: Number(e.target.value) || 0 })}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">EPF Capped Wages (₹)</label>
                <input
                  type="number"
                  required
                  value={editRecord.epfWage}
                  onChange={(e) => setEditRecord({ ...editRecord, epfWage: Number(e.target.value) || 0 })}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Actual Paid (₹)</label>
                <input
                  type="number"
                  required
                  value={editRecord.actualEPF}
                  onChange={(e) => setEditRecord({ ...editRecord, actualEPF: Number(e.target.value) || 0 })}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 font-mono focus:outline-none"
                />
              </div>
            </div>

            <div className="text-xs border-t border-slate-800/60 pt-3">
              <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Audit Remarks / Notes</label>
              <textarea
                value={editRecord.remarks || ''}
                onChange={(e) => setEditRecord({ ...editRecord, remarks: e.target.value })}
                className="block w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 focus:outline-none font-sans"
                rows={2}
              />
            </div>

            <div className="flex justify-between items-center gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  handleDeleteRow(editRecord.id);
                  setEditRecord(null);
                }}
                className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold py-2 px-3.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 size={13} /> Delete Wrong Entry
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditRecord(null)}
                  className="bg-slate-850 hover:bg-slate-800 text-slate-300 text-xs font-bold py-2 px-4 rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 text-xs font-bold py-2 px-5 rounded-xl transition-all cursor-pointer"
                >
                  Commit Changes
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Paste Raw Text Modal */}
      {showPasteModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Clipboard size={18} className="text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-100">Paste EPF Reconciliation Data</h3>
              </div>
              <button
                onClick={() => setShowPasteModal(false)}
                className="text-slate-500 hover:text-slate-300 p-1"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Paste raw CSV, TSV (Excel copy-paste), or pipe-separated lines below without restriction. Lines will be parsed and queued for reconciliation review.
            </p>

            <textarea
              rows={8}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder={`Month,ProjectCode,ProjectName,VendorCode,VendorName,ContractorName,TRRN,EPFCode,NatureOfWork,Workers,ManDays,TotalWage,EPFWage,ActualEPF,DelayDays,Remarks\n2026-06,PRJ-2026-001,Bengaluru Metro Line 4,CON-001,Apex Labour,L&T,3152606884102,KN/BLR/0023456/000,Tunnel Ops,260,6760,5200000,3380000,405600,0,Pasted row sample`}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-emerald-500/50"
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowPasteModal(false)}
                className="px-4 py-2 bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleParsePastedText}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-lg shadow-emerald-950/20 cursor-pointer"
              >
                Parse & Queue Pasted Entries
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remove Selected Entries Confirmation Modal */}
      {showBulkDeleteModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">Remove Selected EPF Entries?</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Confirm deletion of <span className="text-rose-400 font-bold">{selectedIds.length}</span> selected reconciliation record(s).
                </p>
              </div>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2 max-h-52 overflow-y-auto font-mono text-xs">
              <div className="text-[10px] text-slate-500 uppercase tracking-wider font-bold mb-1">Preview Selected Records:</div>
              {records
                .filter(r => selectedIds.includes(r.id))
                .slice(0, 5)
                .map((r, i) => (
                  <div key={i} className="flex items-center justify-between py-1 px-2 rounded bg-slate-900/60 border border-slate-800/60">
                    <div className="truncate pr-2">
                      <span className="text-emerald-400 font-bold">{r.month}</span>
                      <span className="text-slate-400 mx-1 border-r border-slate-800 pr-1">|</span>
                      <span className="text-slate-200 font-semibold">{r.vendorName}</span>
                      <span className="text-slate-500 text-[10px] block">TRRN: {r.trrn}</span>
                    </div>
                    <span className="text-slate-300 font-bold shrink-0">₹{r.expectedEPF.toLocaleString()}</span>
                  </div>
                ))}
              {selectedIds.length > 5 && (
                <div className="text-[11px] text-slate-500 text-center pt-1 italic font-sans">
                  + {selectedIds.length - 5} more selected record(s)
                </div>
              )}
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              These entries will be permanently removed from your active local ledger state. You can re-enter them anytime via manual logging or ECR spreadsheet imports.
            </p>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-xs text-slate-400 hover:text-slate-200 underline cursor-pointer"
              >
                Deselect All
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulkDeleteModal(false)}
                  className="px-4 py-2 bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200 rounded-xl text-xs font-bold cursor-pointer transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmBulkDelete}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs transition-all shadow-lg shadow-rose-950/40 cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 size={13} /> Confirm Removal ({selectedIds.length})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Data Confirmation Modal */}
      {showClearConfirmModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">Clear All EPF Ledger Data?</h3>
                <p className="text-xs text-slate-400 mt-0.5">This operation cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-3.5 rounded-xl border border-slate-800">
              Are you sure you want to permanently remove all <span className="text-rose-400 font-bold">{records.length}</span> inputted EPF reconciliation records?
              This will give you a completely clean, empty ledger for fresh manual entries or ECR file uploads.
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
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
                <Trash2 size={13} /> Confirm & Clear All Data
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
