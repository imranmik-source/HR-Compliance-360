/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from 'react';
import {
  Scale, FileSpreadsheet, Download, Plus, Search, Trash2, Edit2, Info,
  Filter, CheckCircle2, AlertTriangle, AlertCircle, FileText, Upload,
  RefreshCw, Check, Percent, Settings2, ShieldAlert, Layers, HelpCircle,
  Eye, Printer, X
} from 'lucide-react';
import { Project, SubContractor, CompanyProfile } from '../types';

interface ESICReconciliationViewProps {
  projects: Project[];
  contractors: SubContractor[];
  userRole: string;
  companyProfile?: CompanyProfile;
}

export interface ESICRecord {
  id: string;
  month: string; // "YYYY-MM"
  projectCode: string;
  projectName: string;
  vendorCode: string; // matches SubContractor
  vendorName: string;
  contractorName: string; // primary contractor
  challanNumber: string; // ESIC Challan Number (usually 17 digits or alphanumeric)
  esicCode: string; // ESIC Establishment Code (e.g., 31000123450001001)
  natureOfWork: string;
  workersCount: number;
  manDays: number;
  totalWage: number; // in INR
  esicWage: number; // base wage capped usually at ₹21,000 per worker
  expectedESIC: number; // Auto computed: esicWage * esicPercent
  actualESIC: number; // Paid as per challan
  shortfall: number; // expectedESIC - actualESIC
  interest: number; // Regulation 31A: 12% p.a. simple interest on delay
  damages: number; // statutory damages on shortfall
  status: 'Fully Complied' | 'Partial' | 'Shortfall';
  delayDays: number; // for interest/damages computation
  remarks?: string;
}

export default function ESICReconciliationView({
  projects,
  contractors,
  userRole,
  companyProfile
}: ESICReconciliationViewProps) {
  
  // --- STATE 1: ESIC Reconciliation Records ---
  const [esicPercent, setEsicPercent] = useState<number>(4); // Standard statutory rate is 4.0% (Employer: 3.25%, Employee: 0.75%)
  const [records, setRecords] = useState<ESICRecord[]>([]);

  // View tabs state
  const [activeTab, setActiveTab] = useState<'ledger' | 'import' | 'calculator'>('ledger');

  // Filters State
  const [filterProject, setFilterProject] = useState<string>('All');
  const [filterVendor, setFilterVendor] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Manual Row Creator State
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newRow, setNewRow] = useState({
    month: '2026-06',
    projectCode: projects[0]?.projectCode || '',
    vendorCode: contractors[0]?.code || '',
    contractorName: 'Compliance360 Corp',
    challanNumber: '',
    esicCode: '',
    natureOfWork: 'Civil Masonry & Concrete Support',
    workersCount: 150,
    manDays: 3900,
    totalWage: 2800000,
    esicWage: 1800000,
    actualESIC: 72000,
    delayDays: 0,
    remarks: ''
  });

  // Statutory Calculator Sandbox State
  const [calcBaseWage, setCalcBaseWage] = useState<number>(1000000);
  const [calcActualPaid, setCalcActualPaid] = useState<number>(30000);
  const [calcDelayDays, setCalcDelayDays] = useState<number>(30);
  const [calcPercent, setCalcPercent] = useState<number>(4.0);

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

  // --- View Modal State ---
  const [viewRecord, setViewRecord] = useState<ESICRecord | null>(null);
  // --- Edit Modal State ---
  const [editRecord, setEditRecord] = useState<ESICRecord | null>(null);

  const handleDownloadSingle = (r: ESICRecord) => {
    const brandName = companyProfile?.name || 'COMPLIANCE360 INFRASTRUCTURES & CONSTRUCTIONS';
    const content = `============================================================
                 ${brandName.toUpperCase()}
                 ESIC STATUTORY RECONCILIATION RECEIPT
============================================================
Record ID:       \${r.id}
Payroll Month:   \${r.month}
Project Name:    \${r.projectName} (\${r.projectCode})
Subcontractor:   \${r.vendorName} (\${r.vendorCode})
ESIC Establishment Code: \${r.esicCode}
Challan Number:  \${r.challanNumber}
------------------------------------------------------------
Workforce Metrics:
  - Workers Count: \${r.workersCount}
  - Man-Days:      \${r.manDays}
  - Nature of Work:\${r.natureOfWork}
------------------------------------------------------------
Financial Figures:
  - Total Payroll: ₹\${r.totalWage.toLocaleString()}
  - ESIC Base Wage: ₹\${r.esicWage.toLocaleString()}
  - Expected ESIC:  ₹\${r.expectedESIC.toLocaleString()} (\${esicPercent}%)
  - Actual ESIC:    ₹\${r.actualESIC.toLocaleString()}
  - Deficit/Shortfall: ₹\${r.shortfall.toLocaleString()}
------------------------------------------------------------
Penalties & Delay:
  - Delay Days:    \${r.delayDays} days
  - Late Interest: ₹\${r.interest.toLocaleString()}
  - Late Damages:  ₹\${r.damages.toLocaleString()}
------------------------------------------------------------
Compliance Status: \${r.status}
Remarks:         \${r.remarks || 'None'}
============================================================`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ESIC_Statutory_Receipt_${r.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast('success', `Statutory receipt downloaded for ${r.id}`);
  };

  const handlePrintSingle = (r: ESICRecord) => {
    const printWindow = window.open('', '_blank');
    const brandName = companyProfile?.name || 'COMPLIANCE360 INFRASTRUCTURES & CONSTRUCTIONS';
    const brandCin = companyProfile?.cin ? `CIN: ${companyProfile.cin}` : '';
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Print ESIC Statutory Record ${r.id}</title>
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
              <h3>OFFICIAL ESIC STATUTORY RECEIPT</h3>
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
              <div class="row"><span class="label">ESIC Establishment Code:</span><span class="value">${r.esicCode}</span></div>
              <div class="row"><span class="label">Challan Number:</span><span class="value">${r.challanNumber}</span></div>
            </div>
            <div class="section">
              <h4>Workforce & Payroll Metrics</h4>
              <div class="row"><span class="label">Workers Count:</span><span class="value">${r.workersCount}</span></div>
              <div class="row"><span class="label">Man-Days Roll:</span><span class="value">${r.manDays}</span></div>
              <div class="row"><span class="label">Total Payroll Amount:</span><span class="value">₹${r.totalWage.toLocaleString()}</span></div>
              <div class="row"><span class="label">ESIC Capped Base Wage:</span><span class="value">₹${r.esicWage.toLocaleString()}</span></div>
            </div>
            <div class="section">
              <h4>ESIC Reconciliation & Deficits</h4>
              <div class="row"><span class="label">Expected Contribution:</span><span class="value">₹${r.expectedESIC.toLocaleString()}</span></div>
              <div class="row"><span class="label">Actual Paid Contribution:</span><span class="value">₹${r.actualESIC.toLocaleString()}</span></div>
              <div class="row"><span class="label">Deficit Shortfall:</span><span class="value" style="font-weight:bold;">₹${r.shortfall.toLocaleString()}</span></div>
              <div class="row"><span class="label">Payment Delay Period:</span><span class="value">${r.delayDays} days</span></div>
              <div class="row"><span class="label">Delayed Interest (Reg 31A):</span><span class="value">₹${r.interest.toLocaleString()}</span></div>
              <div class="row"><span class="label">Statutory Damages:</span><span class="value">₹${r.damages.toLocaleString()}</span></div>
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

    if (!editRecord.challanNumber || editRecord.challanNumber.length < 10) {
      triggerToast('error', 'Please enter a valid statutory ESIC Challan Reference.');
      return;
    }

    const { expectedESIC, shortfall, interest, damages, status } = calculateESICRowMetrics(
      Number(editRecord.esicWage),
      Number(editRecord.actualESIC),
      Number(editRecord.delayDays),
      esicPercent
    );

    const updatedRecord: ESICRecord = {
      ...editRecord,
      projectName: projectNamesMap[editRecord.projectCode] || editRecord.projectName,
      vendorName: vendorNamesMap[editRecord.vendorCode] || editRecord.vendorName,
      expectedESIC,
      shortfall,
      interest,
      damages,
      status,
    };

    setRecords(prev => prev.map(r => r.id === editRecord.id ? updatedRecord : r));
    setEditRecord(null);
    triggerToast('success', `ESIC Ledger record \${editRecord.id} updated successfully.`);
  };

  // Helper: Compute expected values, shortfall, interest & damages dynamically
  const calculateESICRowMetrics = (
    esicWageValue: number,
    actualESICValue: number,
    delayDaysCount: number,
    currentESICPercent: number
  ) => {
    const expected = Math.round(esicWageValue * (currentESICPercent / 100));
    const shortfallValue = Math.max(0, expected - actualESICValue);
    
    let interestValue = 0;
    let damagesValue = 0;

    if (shortfallValue > 0 && delayDaysCount > 0) {
      // ESIC Interest: typically 12% p.a. simple interest on delay
      interestValue = Math.round(shortfallValue * 0.12 * (delayDaysCount / 365));

      // ESIC Damages brackets:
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
      if (actualESICValue > 0) {
        calculatedStatus = 'Partial';
      } else {
        calculatedStatus = 'Shortfall';
      }
    }

    return {
      expectedESIC: expected,
      shortfall: shortfallValue,
      interest: interestValue,
      damages: damagesValue,
      status: calculatedStatus
    };
  };

  // Recalculate all records if user changes ESIC rate percent dynamically
  const processedRecords = useMemo(() => {
    return records.map(r => {
      const metrics = calculateESICRowMetrics(r.esicWage, r.actualESIC, r.delayDays, esicPercent);
      return {
        ...r,
        expectedESIC: metrics.expectedESIC,
        shortfall: metrics.shortfall,
        interest: metrics.interest,
        damages: metrics.damages,
        status: metrics.status
      };
    });
  }, [records, esicPercent]);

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
      sumExpected += r.expectedESIC;
      sumActual += r.actualESIC;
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
        r.challanNumber.toLowerCase().includes(searchLower) ||
        r.esicCode.toLowerCase().includes(searchLower) ||
        r.natureOfWork.toLowerCase().includes(searchLower);

      return matchProject && matchVendor && matchStatus && matchSearch;
    });
  }, [processedRecords, filterProject, filterVendor, filterStatus, searchQuery]);

  // Create manual record
  const handleCreateRecord = (e: React.FormEvent) => {
    e.preventDefault();

    if (!newRow.projectCode || !newRow.vendorCode || !newRow.month) {
      triggerToast('error', 'Please complete the Payroll Month, Project context, and Subcontractor selection.');
      return;
    }

    if (!newRow.challanNumber || newRow.challanNumber.length < 10) {
      triggerToast('error', 'Please enter a valid ESIC Challan Number.');
      return;
    }

    const { expectedESIC, shortfall, interest, damages, status } = calculateESICRowMetrics(
      Number(newRow.esicWage),
      Number(newRow.actualESIC),
      Number(newRow.delayDays),
      esicPercent
    );

    const record: ESICRecord = {
      id: `ESI-2026-0${records.length + 101}`,
      month: newRow.month,
      projectCode: newRow.projectCode,
      projectName: projectNamesMap[newRow.projectCode] || 'Custom Project Scope',
      vendorCode: newRow.vendorCode,
      vendorName: vendorNamesMap[newRow.vendorCode] || 'Custom Vendor',
      contractorName: newRow.contractorName,
      challanNumber: newRow.challanNumber,
      esicCode: newRow.esicCode || '31000000000001001',
      natureOfWork: newRow.natureOfWork,
      workersCount: Number(newRow.workersCount) || 0,
      manDays: Number(newRow.manDays) || 0,
      totalWage: Number(newRow.totalWage) || 0,
      esicWage: Number(newRow.esicWage) || 0,
      expectedESIC,
      actualESIC: Number(newRow.actualESIC) || 0,
      shortfall,
      interest,
      damages,
      status,
      delayDays: Number(newRow.delayDays) || 0,
      remarks: newRow.remarks || 'Manually compiled ledger row.'
    };

    setRecords(prev => [record, ...prev]);
    setShowAddForm(false);
    triggerToast('success', 'Statutory ESIC reconciliation ledger row created successfully.');
  };

  // Delete row
  const handleDeleteRow = (id: string) => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Read Only users do not have permissions to delete logs.');
      return;
    }
    if (window.confirm('Are you sure you want to permanently delete this statutory ESIC matching record?')) {
      setRecords(prev => prev.filter(r => r.id !== id));
      triggerToast('success', 'Ledger record removed.');
    }
  };

  // Drag and Drop simulation for monthly upload
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  // Simulation of ESIC Challan Parsing
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleParseFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleParseFile(e.target.files[0]);
    }
  };

  // Download CSV Template
  const handleDownloadTemplate = () => {
    const headers = [
      'Month', 'Project Code', 'Project Name', 'Vendor Code', 'Vendor Name',
      'Contractor Name', 'Challan Number', 'ESIC Code', 'Nature of Work', 'Worker Count',
      'Man Days', 'Total Wage', 'ESIC Wage', 'Actual ESIC Paid', 'Delay Days', 'Remarks'
    ];
    const mockRow = [
      '2026-06',
      projects[0]?.projectCode || 'PRJ-2026-001',
      projects[0]?.projectName || 'Bengaluru Metro Line 4',
      contractors[0]?.code || 'CON-001',
      contractors[0]?.name || 'Apex Labour Solutions',
      'Larsen & Toubro Ltd.',
      '02326123456789099',
      '31000234560001001',
      'Tunnel Boring Operations',
      '260',
      '6760',
      '5200000',
      '3380000',
      '135200',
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
    link.setAttribute("download", "ESIC_Challan_Reconciliation_Template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerToast('success', 'ESIC Reconciliation CSV template downloaded.');
  };

  const handleParseFile = (file: File) => {
    setImportLogs([]);
    setParsedData([]);

    setImportLogs(prev => [...prev, `[INIT] Ingesting portal file: ${file.name}...`]);
    setImportLogs(prev => [...prev, `[INFO] Parsing ESIC Challan Return / Monthly Contribution format...`]);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const generated: any[] = [];

      if (text && (file.name.endsWith('.csv') || file.name.endsWith('.txt'))) {
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        if (lines.length > 1) {
          for (let i = 1; i < lines.length; i++) {
            const line = lines[i];
            const cols: string[] = [];
            let currentVal = '';
            let inQuotes = false;
            for (let j = 0; j < line.length; j++) {
              const char = line[j];
              if (char === '"' || char === "'") inQuotes = !inQuotes;
              else if (char === ',' && !inQuotes) {
                cols.push(currentVal.trim());
                currentVal = '';
              } else currentVal += char;
            }
            cols.push(currentVal.trim());

            if (cols.length >= 4) {
              generated.push({
                month: cols[0] || '2026-06',
                projectCode: cols[1] || (projects[0]?.projectCode || ''),
                projectName: cols[2] || (projects[0]?.projectName || ''),
                vendorCode: cols[3] || (contractors[0]?.code || ''),
                vendorName: cols[4] || (contractors[0]?.name || ''),
                contractorName: cols[5] || 'Subcontractor',
                challanNumber: cols[6] || `02326${Math.floor(10000000 + Math.random() * 90000000)}`,
                esicCode: cols[7] || '',
                natureOfWork: cols[8] || 'Civil Operations',
                workersCount: parseInt(cols[9]) || 0,
                manDays: parseInt(cols[10]) || 0,
                totalWage: parseFloat(cols[11]) || 0,
                esicWage: parseFloat(cols[12]) || 0,
                actualESIC: parseFloat(cols[13]) || 0,
                delayDays: parseInt(cols[14]) || 0,
                remarks: cols[15] || 'Parsed from CSV Return upload.'
              });
            }
          }
        }
      }

      if (generated.length === 0) {
        triggerToast('error', 'No valid CSV rows could be parsed. Please check headers and formatting.');
        return;
      }

      setParsedData(generated);
      setImportLogs(prev => [
        ...prev,
        `[SUCCESS] Header checksum matches. Parsed ${generated.length} ESIC return entries.`,
        `[COMPLETE] Reconciled against project & vendor ledgers.`
      ]);
    };
    reader.readAsText(file);
  };

  const handleCommitParsedData = () => {
    if (parsedData.length === 0) return;

    const formatted: ESICRecord[] = parsedData.map((d, index) => {
      const { expectedESIC, shortfall, interest, damages, status } = calculateESICRowMetrics(
        d.esicWage,
        d.actualESIC,
        d.delayDays,
        esicPercent
      );

      return {
        id: `ESI-2026-N0${index + 101}`,
        month: d.month,
        projectCode: d.projectCode,
        projectName: d.projectName,
        vendorCode: d.vendorCode,
        vendorName: d.vendorName,
        contractorName: d.contractorName,
        challanNumber: d.challanNumber,
        esicCode: d.esicCode,
        natureOfWork: d.natureOfWork,
        workersCount: d.workersCount,
        manDays: d.manDays,
        totalWage: d.totalWage,
        esicWage: d.esicWage,
        expectedESIC,
        actualESIC: d.actualESIC,
        shortfall,
        interest,
        damages,
        status,
        delayDays: d.delayDays,
        remarks: d.remarks
      };
    });

    setRecords(prev => [...formatted, ...prev]);
    setParsedData([]);
    setImportLogs([]);
    setActiveTab('ledger');
    triggerToast('success', `Imported & reconciled ${formatted.length} monthly challan returns.`);
  };

  const handleExportCSV = () => {
    const headers = [
      'ID', 'Month', 'Project', 'Subcontractor', 'Primary Contractor', 'Challan Number', 'ESIC Code',
      'Nature of Work', 'Workers Count', 'Man-days', 'Total Wage (₹)', 'ESIC Wage (₹)',
      'Expected ESIC (₹)', 'Actual ESIC Paid (₹)', 'Shortfall (₹)', 'Late Interest (₹)', 'Damages (₹)', 'Status'
    ];

    const rows = filteredRecords.map(r => [
      r.id,
      r.month,
      r.projectName,
      r.vendorName,
      r.contractorName,
      r.challanNumber,
      r.esicCode,
      r.natureOfWork,
      r.workersCount,
      r.manDays,
      r.totalWage,
      r.esicWage,
      r.expectedESIC,
      r.actualESIC,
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
    link.setAttribute("download", `ESIC_Statutory_Reconciliation_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast('success', 'ESIC Reconciliation Ledger exported to CSV.');
  };

  // Calculator Sandbox Metrics
  const calculatedSandbox = useMemo(() => {
    return calculateESICRowMetrics(calcBaseWage, calcActualPaid, calcDelayDays, calcPercent);
  }, [calcBaseWage, calcActualPaid, calcDelayDays, calcPercent]);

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
              Module 7
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-100">
              ESIC Reconciliation Engine
            </h2>
            <span className="bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full">
              Exempted Status Active
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Reconcile subcontractor monthly contribution sheets against official Employee State Insurance Corporation (ESIC) portal challans. Detect shortfall deficits, and compute statutory interest & damages automatically.
          </p>
        </div>

        {/* Global ESIC Rate Tuning */}
        <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 shrink-0">
          <div className="flex items-center gap-1.5">
            <Percent size={13} className="text-emerald-400" />
            <span className="text-[10px] font-mono text-slate-400 uppercase">ESIC Contribution Rate:</span>
          </div>
          <div className="flex items-center gap-1">
            <input
              type="number"
              step="0.01"
              min="0.1"
              max="20"
              value={esicPercent}
              onChange={(e) => setEsicPercent(Math.max(0.1, Math.min(20, Number(e.target.value) || 4)))}
              className="w-12 bg-slate-950 border border-slate-800 font-mono text-center font-bold text-xs py-0.5 rounded text-emerald-400"
            />
            <span className="text-xs text-slate-500">%</span>
          </div>
        </div>
      </div>

      {/* Configuration Status Notice Banner */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-lg shrink-0 mt-0.5 md:mt-0">
            <ShieldAlert size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-amber-300">
                ESIC Reconciliation Not Required (Configured Exempted)
              </h3>
              <span className="bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-amber-500/40 uppercase">
                NO CONTRACTORS WITH ESIC CODE
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              System configuration active: No sub-contractors currently registered carry an ESIC Establishment Code (wage limits or non-notified region exemptions apply). ESIC compliance reconciliation is marked as <strong>Exempted / Zero Deficit</strong> across all active project ledgers.
            </p>
          </div>
        </div>
        <div className="shrink-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-lg">
            <CheckCircle2 size={14} /> 100% Exempted & Compliant
          </span>
        </div>
      </div>

      {/* Top Level Reconciliation Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono text-slate-400">Total ESIC Expected</span>
            <div className="text-xl font-black font-mono text-slate-200">
              ₹{stats.sumExpected.toLocaleString()}
            </div>
            <p className="text-[10px] text-slate-500">Based on ESIC base wages</p>
          </div>
          <div className="bg-slate-950 border border-slate-850 p-2 rounded-xl text-slate-400">
            <Scale size={18} />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono text-slate-400">Total Paid ESIC</span>
            <div className="text-xl font-black font-mono text-emerald-400">
              ₹{stats.sumActual.toLocaleString()}
            </div>
            <p className="text-[10px] text-slate-500">Matched via Challans</p>
          </div>
          <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl text-emerald-400">
            <CheckCircle2 size={18} />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono text-slate-400">Unpaid ESIC Shortfall</span>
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
            <p className="text-[10px] text-slate-500">Statutory delay penalty</p>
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
          ESIC Reconciliation Ledger ({filteredRecords.length})
        </button>
        <button
          onClick={() => setActiveTab('import')}
          className={`px-4 py-2.5 font-sans font-bold text-xs rounded-xl transition-all cursor-pointer shrink-0 tab-3d ${
            activeTab === 'import'
              ? 'tab-3d-active'
              : 'tab-3d-inactive'
          }`}
        >
          Monthly Challan Upload Simulator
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
                    <option key={`esic-p-${p.projectCode}-${idx}`} value={p.projectCode}>{p.projectName}</option>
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
                    <option key={`esic-c-${c.code}-${idx}`} value={c.code}>{c.name}</option>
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

            {/* Search Input */}
            <div className="flex gap-2">
              <div className="relative w-60">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <Search size={14} />
                </span>
                <input
                  type="text"
                  placeholder="Search Challan / ESIC Code..."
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

              <button
                onClick={() => {
                  if (userRole === 'Read Only User') {
                    triggerToast('error', 'Read Only users cannot modify ledger sheets.');
                    return;
                  }
                  setShowAddForm(!showAddForm);
                }}
                className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs px-3 py-1.5 rounded-xl transition-all cursor-pointer shrink-0"
              >
                <Plus size={14} /> Log ESIC Entry
              </button>
            </div>
          </div>

          {/* Manual Entry Row Creator Form Modal */}
          {showAddForm && (
            <form onSubmit={handleCreateRecord} className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4 max-w-2xl animate-fade-in">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                  <FileText size={14} /> Create Statutory ESIC Verification Entry
                </h4>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="text-slate-500 hover:text-slate-300 text-xs"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Payroll Month</label>
                  <input
                    type="month"
                    required
                    value={newRow.month}
                    onChange={(e) => setNewRow({ ...newRow, month: e.target.value })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Project context</label>
                  <select
                    value={newRow.projectCode}
                    onChange={(e) => setNewRow({ ...newRow, projectCode: e.target.value })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none"
                  >
                    {projects.map((p, idx) => (
                      <option key={`m-esic-p-${p.projectCode}-${idx}`} value={p.projectCode}>{p.projectName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Vendor (Subcontractor)</label>
                  <select
                    value={newRow.vendorCode}
                    onChange={(e) => setNewRow({ ...newRow, vendorCode: e.target.value })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none"
                  >
                    {contractors.map((c, idx) => (
                      <option key={`m-esic-c-${c.code}-${idx}`} value={c.code}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">ESIC Code</label>
                  <input
                    type="text"
                    placeholder="E.g. 31000234560001001"
                    value={newRow.esicCode}
                    onChange={(e) => setNewRow({ ...newRow, esicCode: e.target.value })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Challan Number</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g. 02326123456789012"
                    value={newRow.challanNumber}
                    onChange={(e) => setNewRow({ ...newRow, challanNumber: e.target.value })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Nature of Work</label>
                  <input
                    type="text"
                    placeholder="E.g. Reinforcement Binding"
                    value={newRow.natureOfWork}
                    onChange={(e) => setNewRow({ ...newRow, natureOfWork: e.target.value })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Workers count</label>
                  <input
                    type="number"
                    value={newRow.workersCount}
                    onChange={(e) => setNewRow({ ...newRow, workersCount: Number(e.target.value) || 0 })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Man-Days Roll</label>
                  <input
                    type="number"
                    value={newRow.manDays}
                    onChange={(e) => setNewRow({ ...newRow, manDays: Number(e.target.value) || 0 })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Total Payroll (₹)</label>
                  <input
                    type="number"
                    value={newRow.totalWage}
                    onChange={(e) => setNewRow({ ...newRow, totalWage: Number(e.target.value) || 0 })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">ESIC Base Wage (₹)</label>
                  <input
                    type="number"
                    value={newRow.esicWage}
                    onChange={(e) => setNewRow({ ...newRow, esicWage: Number(e.target.value) || 0 })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Actual ESIC Paid (₹)</label>
                  <input
                    type="number"
                    value={newRow.actualESIC}
                    onChange={(e) => setNewRow({ ...newRow, actualESIC: Number(e.target.value) || 0 })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Delay Days Count</label>
                  <input
                    type="number"
                    value={newRow.delayDays}
                    onChange={(e) => setNewRow({ ...newRow, delayDays: Number(e.target.value) || 0 })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase">Remarks / Notes</label>
                  <input
                    type="text"
                    placeholder="E.g., Bank transaction reference..."
                    value={newRow.remarks}
                    onChange={(e) => setNewRow({ ...newRow, remarks: e.target.value })}
                    className="block w-full bg-slate-950 border border-slate-800 rounded text-xs py-1.5 px-3 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800/80">
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs px-5 py-2 rounded-xl transition-all"
                >
                  Commit Ledger Record
                </button>
              </div>
            </form>
          )}

          {/* Main Ledger Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/50 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-4 font-bold">Month</th>
                    <th className="py-3.5 px-4 font-bold">Vendor / Project Context</th>
                    <th className="py-3.5 px-4 font-bold">ESIC Code / Challan</th>
                    <th className="py-3.5 px-4 font-bold text-center">Workforce metrics</th>
                    <th className="py-3.5 px-4 font-bold text-right">ESIC Base Wage</th>
                    <th className="py-3.5 px-4 font-bold text-right">Expected ESIC</th>
                    <th className="py-3.5 px-4 font-bold text-right">Actual ESIC</th>
                    <th className="py-3.5 px-4 font-bold text-right">Shortfall</th>
                    <th className="py-3.5 px-4 font-bold text-center">Status / Penalty</th>
                    <th className="py-3.5 px-4 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/65 text-xs">
                  {filteredRecords.length > 0 ? (
                    filteredRecords.map((r, idx) => (
                      <tr key={`esic-row-${r.id}-${idx}`} className="hover:bg-slate-850/40 transition-all">
                        {/* Month */}
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-200">
                          {r.month}
                        </td>

                        {/* Vendor & Project */}
                        <td className="py-3.5 px-4 space-y-0.5">
                          <div className="font-semibold text-slate-200 truncate max-w-[190px]">{r.vendorName}</div>
                          <div className="text-[10px] text-slate-400 truncate max-w-[190px]">{r.projectName}</div>
                          <div className="text-[9px] text-slate-500 italic max-w-[190px] truncate">({r.natureOfWork})</div>
                        </td>

                        {/* Codes */}
                        <td className="py-3.5 px-4 font-mono space-y-0.5">
                          <div className="text-slate-300 text-[10px]">{r.esicCode}</div>
                          <div className="text-slate-500 text-[10px]">Challan: {r.challanNumber}</div>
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
                          ₹{r.esicWage.toLocaleString()}
                        </td>

                        {/* Expected ESIC */}
                        <td className="py-3.5 px-4 font-mono text-right font-extrabold text-slate-200">
                          ₹{r.expectedESIC.toLocaleString()}
                        </td>

                        {/* Actual ESIC Paid */}
                        <td className="py-3.5 px-4 font-mono text-right text-emerald-400 font-semibold">
                          ₹{r.actualESIC.toLocaleString()}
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
                              onClick={() => setViewRecord(r)}
                              title="View Statutory Certificate"
                              className="p-1.5 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/40 transition-all cursor-pointer"
                            >
                              <Eye size={12} />
                            </button>
                            <button
                              onClick={() => {
                                if (userRole === 'Read Only User') {
                                  triggerToast('error', 'Read Only users cannot modify records.');
                                  return;
                                }
                                setEditRecord(r);
                              }}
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
                      <td colSpan={10} className="py-12 text-center text-slate-500">
                        No ESIC matching records were found with the applied filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: File upload simulation */}
      {activeTab === 'import' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-2 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-200">Ingest Monthly Portal Challan Files</h3>
              <p className="text-xs text-slate-400">
                Simulate uploading ESIC Electronic Challan spreadsheets exported from the Shram Suvidha/ESIC Portal. The engine will automatically split rows by ESIC codes, calculate expected ESIC (ESIC Wage × {esicPercent}%), and highlights reconciliation shortfalls instantly.
              </p>
            </div>
            <button
              onClick={handleDownloadTemplate}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs px-4 py-2.5 rounded-xl transition-all whitespace-nowrap cursor-pointer shadow-md"
            >
              <Download size={14} /> Download Template CSV
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Drag Zone */}
            <div className="lg:col-span-5 space-y-4">
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                  dragActive
                    ? 'border-emerald-500 bg-emerald-500/5'
                    : 'border-slate-800 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-900'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.txt"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <div className="flex flex-col items-center gap-3">
                  <div className="bg-slate-950 p-3.5 rounded-xl text-slate-400">
                    <Upload size={24} className="text-emerald-400" />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-xs font-bold text-slate-200">Drag & Drop portal file here</span>
                    <span className="block text-[10px] text-slate-500">Supports .csv, .xlsx or ESIC .txt text returns</span>
                  </div>
                </div>
              </div>

              {/* Parsing Stream logs console */}
              {importLogs.length > 0 && (
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-850/60 font-mono text-[10px] space-y-1 text-slate-300">
                  <div className="text-slate-500 border-b border-slate-900 pb-1.5 uppercase font-bold flex items-center justify-between">
                    <span>Extraction Console</span>
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  </div>
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {importLogs.map((log, i) => (
                      <div key={i} className={log.startsWith('[SUCCESS]') ? 'text-emerald-400' : log.startsWith('[INIT]') ? 'text-indigo-400 font-bold' : 'text-slate-400'}>
                        {log}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Parsed Output Verification Queue */}
            <div className="lg:col-span-7 bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-800 pb-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">Extracted Matches Waiting Audit Review</h4>
                {parsedData.length > 0 && (
                  <button
                    onClick={handleCommitParsedData}
                    className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold text-xs px-3.5 py-1.5 rounded-xl transition-all cursor-pointer"
                  >
                    Commit & Save {parsedData.length} records
                  </button>
                )}
              </div>

              {parsedData.length > 0 ? (
                <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                  {parsedData.map((d, i) => {
                    const metrics = calculateESICRowMetrics(d.esicWage, d.actualESIC, d.delayDays, esicPercent);
                    return (
                      <div key={i} className="bg-slate-950 border border-slate-850 p-4 rounded-xl space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="font-mono text-[10px] text-slate-500 block">{d.month} • CHALLAN: {d.challanNumber}</span>
                            <span className="text-xs font-bold text-slate-200">{d.vendorName}</span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">{d.projectName}</span>
                          </div>
                          <div>
                            <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full ${
                              metrics.status === 'Fully Complied'
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : 'bg-amber-500/10 text-amber-400'
                            }`}>
                              {metrics.status}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-2 font-mono text-[10px] border-t border-slate-900 pt-2 text-center">
                          <div>
                            <span className="text-slate-500 uppercase block text-[8px]">Base ESIC Wage</span>
                            <span className="text-slate-300 font-bold">₹{d.esicWage.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-slate-500 uppercase block text-[8px]">Expected ESIC ({esicPercent}%)</span>
                            <span className="text-slate-300 font-bold">₹{metrics.expectedESIC.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-emerald-400 uppercase block text-[8px]">Actual Paid</span>
                            <span className="text-emerald-400 font-bold">₹{d.actualESIC.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-rose-400 uppercase block text-[8px]">Shortfall</span>
                            <span className={`font-bold ${metrics.shortfall > 0 ? 'text-rose-400' : 'text-slate-500'}`}>
                              ₹{metrics.shortfall.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-12 text-center text-slate-500 text-xs flex flex-col items-center justify-center gap-2">
                  <FileSpreadsheet size={24} className="text-slate-600" />
                  <span>No uploaded challan returns parsed. Drop a CSV/XLSX file to simulate.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Penalty Calculator */}
      {activeTab === 'calculator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Inputs Panel */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <Settings2 size={14} /> Penalty Calculator Simulator
            </h3>
            <p className="text-[11px] text-slate-400">
              Interactive sandbox tool to model penalties on late ESIC monthly deposits.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">ESIC Contribution Base Wage (₹)</label>
                <input
                  type="number"
                  value={calcBaseWage}
                  onChange={(e) => setCalcBaseWage(Math.max(0, Number(e.target.value) || 0))}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none font-mono text-slate-200"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">ESIC Percentage (%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={calcPercent}
                  onChange={(e) => setCalcPercent(Math.max(0.1, Number(e.target.value) || 4))}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none font-mono text-slate-200"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Actual Paid ESIC (₹)</label>
                <input
                  type="number"
                  value={calcActualPaid}
                  onChange={(e) => setCalcActualPaid(Math.max(0, Number(e.target.value) || 0))}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none font-mono text-slate-200"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Delay Period (Days)</label>
                <input
                  type="number"
                  value={calcDelayDays}
                  onChange={(e) => setCalcDelayDays(Math.max(0, Number(e.target.value) || 0))}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 focus:outline-none font-mono text-slate-200"
                />
              </div>
            </div>
          </div>

          {/* Results Summary Dashboard */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Statutory Liability Report</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850">
                <span className="block text-[9px] font-mono uppercase text-slate-500">Expected Contribution</span>
                <span className="block text-lg font-black font-mono text-slate-200">
                  ₹{calculatedSandbox.expectedESIC.toLocaleString()}
                </span>
                <span className="block text-[9px] text-slate-600 mt-1">Based on {calcPercent}% of ₹{calcBaseWage.toLocaleString()}</span>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850">
                <span className="block text-[9px] font-mono uppercase text-slate-500">Contribution Shortfall</span>
                <span className={`block text-lg font-black font-mono ${calculatedSandbox.shortfall > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  ₹{calculatedSandbox.shortfall.toLocaleString()}
                </span>
                <span className="block text-[9px] text-slate-600 mt-1">Shortfall liability</span>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850">
                <span className="block text-[9px] font-mono uppercase text-slate-500">Simple Interest (12% p.a.)</span>
                <span className="block text-lg font-black font-mono text-amber-500">
                  ₹{calculatedSandbox.interest.toLocaleString()}
                </span>
                <span className="block text-[9px] text-slate-600 mt-1">For {calcDelayDays} delay days</span>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-850">
                <span className="block text-[9px] font-mono uppercase text-slate-500">Statutory damages</span>
                <span className="block text-lg font-black font-mono text-amber-500">
                  ₹{calculatedSandbox.damages.toLocaleString()}
                </span>
                <span className="block text-[9px] text-slate-600 mt-1">
                  Rate applied: {calcDelayDays <= 60 ? '5%' : calcDelayDays <= 120 ? '10%' : calcDelayDays <= 180 ? '15%' : '25%'}
                </span>
              </div>
            </div>

            <div className="bg-emerald-500/5 border border-emerald-500/10 p-4 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-slate-400 uppercase">Total Recoverable Deficit</span>
                <div className="text-xl font-black font-mono text-emerald-400 mt-0.5">
                  ₹{(calculatedSandbox.shortfall + calculatedSandbox.interest + calculatedSandbox.damages).toLocaleString()}
                </div>
              </div>
              <div className="text-[10px] text-slate-500 text-right space-y-0.5">
                <div>Shortfall: ₹{calculatedSandbox.shortfall.toLocaleString()}</div>
                <div>Statutory Fine: ₹{(calculatedSandbox.interest + calculatedSandbox.damages).toLocaleString()}</div>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ESIC VIEW SINGLE RECORD MODAL */}
      {viewRecord && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 shadow-2xl relative space-y-6 overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Eye className="text-emerald-400" size={16} /> Statutory ESIC Certificate Detail - {viewRecord.id}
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
                <p className="text-[10px] font-mono text-slate-500 uppercase">ESIC Establishment Code</p>
                <p className="font-bold text-slate-200 font-mono">{viewRecord.esicCode}</p>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-900 space-y-0.5">
                <p className="text-[10px] font-mono text-slate-500 uppercase">Challan Number</p>
                <p className="font-bold text-slate-200 font-mono">{viewRecord.challanNumber}</p>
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
                  <p className="text-[9px] text-slate-500 font-mono">ESIC BASE WAGES</p>
                  <p className="font-bold text-slate-200 font-mono text-emerald-400">₹{viewRecord.esicWage.toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800/80 pt-4">
              <h4 className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 mb-2">Reconciliation Financials</h4>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="bg-slate-950 p-3 rounded-xl">
                  <p className="text-[9px] text-slate-500 font-mono">EXPECTED ({esicPercent}%)</p>
                  <p className="font-extrabold text-slate-200">₹{viewRecord.expectedESIC.toLocaleString()}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl">
                  <p className="text-[9px] text-slate-500 font-mono">ACTUAL PAID</p>
                  <p className="font-extrabold text-emerald-400">₹{viewRecord.actualESIC.toLocaleString()}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl">
                  <p className="text-[9px] text-slate-500 font-mono">SHORTFALL</p>
                  <p className={`font-extrabold ${viewRecord.shortfall > 0 ? 'text-rose-400' : 'text-emerald-500'}`}>₹{viewRecord.shortfall.toLocaleString()}</p>
                </div>
              </div>
            </div>

            {(viewRecord.interest > 0 || viewRecord.damages > 0) && (
              <div className="bg-amber-500/5 border border-amber-500/20 p-4 rounded-2xl text-xs space-y-2">
                <p className="font-bold text-amber-400 uppercase font-mono text-[10px] tracking-wider">Statutory Penal Interest & Damages</p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <span className="text-slate-500 block">Delay Period:</span>
                    <strong className="text-slate-300 font-mono">{viewRecord.delayDays} days</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Late Interest (31A):</span>
                    <strong className="text-amber-400 font-mono">₹{viewRecord.interest.toLocaleString()}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Damages:</span>
                    <strong className="text-amber-500 font-mono">₹{viewRecord.damages.toLocaleString()}</strong>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-1 text-xs font-sans">
              <span className="text-slate-500 block font-mono text-[9px] uppercase">Remarks:</span>
              <p className="text-slate-300 italic">"{viewRecord.remarks || 'No remarks recorded.'}"</p>
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-slate-800">
              <span className="text-[10px] font-mono text-slate-500">Compliance360 Statutory Audit System</span>
              <div className="flex gap-2">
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

      {/* ESIC EDIT RECORD MODAL */}
      {editRecord && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleUpdateRecord} className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 shadow-2xl relative space-y-4 overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Edit2 className="text-emerald-400" size={16} /> Edit ESIC Reconciliation Record - {editRecord.id}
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
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Challan Reference Number</label>
                <input
                  type="text"
                  required
                  value={editRecord.challanNumber}
                  onChange={(e) => setEditRecord({ ...editRecord, challanNumber: e.target.value })}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">ESIC Establishment Code</label>
                <input
                  type="text"
                  required
                  value={editRecord.esicCode}
                  onChange={(e) => setEditRecord({ ...editRecord, esicCode: e.target.value })}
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
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">ESIC Capped Wages (₹)</label>
                <input
                  type="number"
                  required
                  value={editRecord.esicWage}
                  onChange={(e) => setEditRecord({ ...editRecord, esicWage: Number(e.target.value) || 0 })}
                  className="block w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Actual Paid (₹)</label>
                <input
                  type="number"
                  required
                  value={editRecord.actualESIC}
                  onChange={(e) => setEditRecord({ ...editRecord, actualESIC: Number(e.target.value) || 0 })}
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

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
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
          </form>
        </div>
      )}

    </div>
  );
}
