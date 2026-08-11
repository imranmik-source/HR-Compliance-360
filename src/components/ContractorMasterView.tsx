/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus, Edit2, Trash2, Eye, Download, Upload, AlertCircle, CheckCircle2,
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search, SlidersHorizontal, Calendar, FileText, X,
  Building, Phone, Mail, FileSignature, Info, ShieldAlert, ShieldCheck, Check, Layers, Copy, ListPlus, Sparkles
} from 'lucide-react';
import { SubContractor, Project } from '../types';

/**
 * Deduplicate contractors based on Vendor Code + Project Scope + EPF Code.
 * If Vendor Code is registered with multiple distinct Project Scopes or EPF Codes, all distinct entries are preserved under that Vendor Code.
 */
export const deduplicateContractors = (list: SubContractor[]): { deduplicated: SubContractor[]; removedCount: number } => {
  const seenKeys = new Set<string>();
  const deduplicated: SubContractor[] = [];
  let removedCount = 0;

  for (const item of list) {
    const codeClean = (item.code || '').trim().toUpperCase();
    const projClean = (item.projectName || '').trim().toUpperCase();
    const scopeClean = (item.scope || '').trim().toUpperCase();
    const epfClean = (item.epfCode || '').trim().toUpperCase();
    const esicClean = (item.esicCode || '').trim().toUpperCase();
    const key = `${codeClean}|||${projClean}|||${scopeClean}|||${epfClean}|||${esicClean}`;

    if (seenKeys.has(key)) {
      removedCount++;
    } else {
      seenKeys.add(key);
      deduplicated.push(item);
    }
  }

  return { deduplicated, removedCount };
};

interface ContractorMasterViewProps {
  contractors: SubContractor[];
  setContractors: React.Dispatch<React.SetStateAction<SubContractor[]>>;
  projects: Project[];
  userRole: string;
}

export default function ContractorMasterView({
  contractors,
  setContractors,
  projects,
  userRole
}: ContractorMasterViewProps) {
  // Filter and Sorting states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterProject, setFilterProject] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterDept, setFilterDept] = useState('All'); // Yes / No
  const [filterLicenseStatus, setFilterLicenseStatus] = useState('All');

  const [sortField, setSortField] = useState<keyof SubContractor>('code');
  const [sortAsc, setSortAsc] = useState(true);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);

  // Reset to page 1 whenever filters or itemsPerPage change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterProject, filterStatus, filterDept, filterLicenseStatus, itemsPerPage, sortField, sortAsc]);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [newDocInput, setNewDocInput] = useState('');

  // Multiple Entry (Batch Entry) state
  const [addEntryMode, setAddEntryMode] = useState<'single' | 'batch'>('single');
  const [batchRows, setBatchRows] = useState<Array<{
    id: string;
    code: string;
    name: string;
    projectName: string;
    pan: string;
    gst: string;
    epfCode: string;
    epfScope: string;
    esicCode: string;
    esicScope: string;
    mobile: string;
    email: string;
    unitRate: number;
    departmental: 'Yes' | 'No';
    labourLicenseNumber: string;
    labourLicenseStatus: 'Valid' | 'Pending Renewal' | 'Expired' | 'Not Applicable';
    status: 'Active' | 'Pending' | 'Blacklisted' | 'Contract Closed';
  }>>([]);

  // Deduplication state helpers
  const duplicateCount = useMemo(() => {
    return contractors.length - deduplicateContractors(contractors).deduplicated.length;
  }, [contractors]);

  const vendorCodeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    contractors.forEach(c => {
      const code = (c.code || '').trim().toUpperCase();
      counts[code] = (counts[code] || 0) + 1;
    });
    return counts;
  }, [contractors]);

  const uniqueExistingVendors = useMemo(() => {
    const map = new Map<string, { code: string; name: string }>();
    contractors.forEach(c => {
      const code = (c.code || '').trim().toUpperCase();
      if (code && !map.has(code)) {
        map.set(code, { code, name: c.name });
      }
    });
    return Array.from(map.values());
  }, [contractors]);

  const handleRemoveDuplicates = () => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Read Only users cannot modify the contractor registry.');
      return;
    }
    const { deduplicated, removedCount } = deduplicateContractors(contractors);
    if (removedCount > 0) {
      setContractors(deduplicated);
      triggerToast('success', `Deduplication complete: Purged ${removedCount} duplicate contractor record(s) matching identical Vendor Code & Project Scope. Multi-scope registrations under same Vendor Code were preserved.`);
    } else {
      triggerToast('info', 'Registry clean! No duplicate records found for identical Vendor Code and Project Scope.');
    }
  };

  // Batch Multi-Entry helper functions
  const generateInitialBatchRows = (count: number = 4) => {
    const codeNums = contractors.map(c => {
      const match = c.code.match(/\d+/);
      return match ? parseInt(match[0], 10) : 0;
    });
    const maxNum = codeNums.length > 0 ? Math.max(...codeNums) : 0;
    const defaultProj = projects[0]?.projectName || 'Default Project';

    const rows = [];
    for (let i = 0; i < count; i++) {
      const num = maxNum + 1 + i;
      rows.push({
        id: `batch-row-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`,
        code: `CON-${String(num).padStart(3, '0')}`,
        name: '',
        projectName: defaultProj,
        pan: '',
        gst: '',
        epfCode: '',
        epfScope: '',
        esicCode: '',
        esicScope: '',
        mobile: '',
        email: '',
        unitRate: 450,
        departmental: 'No' as 'Yes' | 'No',
        labourLicenseNumber: '',
        labourLicenseStatus: 'Valid' as 'Valid' | 'Pending Renewal' | 'Expired' | 'Not Applicable',
        status: 'Active' as 'Active' | 'Pending' | 'Blacklisted' | 'Contract Closed'
      });
    }
    return rows;
  };

  const handleAddBatchRow = (count: number = 1) => {
    const codeNums = [
      ...contractors.map(c => {
        const match = c.code.match(/\d+/);
        return match ? parseInt(match[0], 10) : 0;
      }),
      ...batchRows.map(r => {
        const match = r.code.match(/\d+/);
        return match ? parseInt(match[0], 10) : 0;
      })
    ];
    const maxNum = codeNums.length > 0 ? Math.max(...codeNums) : 0;
    const defaultProj = projects[0]?.projectName || 'Default Project';

    const newRows = [];
    for (let i = 0; i < count; i++) {
      const num = maxNum + 1 + i;
      newRows.push({
        id: `batch-row-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`,
        code: `CON-${String(num).padStart(3, '0')}`,
        name: '',
        projectName: defaultProj,
        pan: '',
        gst: '',
        epfCode: '',
        epfScope: '',
        esicCode: '',
        esicScope: '',
        mobile: '',
        email: '',
        unitRate: 450,
        departmental: 'No' as 'Yes' | 'No',
        labourLicenseNumber: '',
        labourLicenseStatus: 'Valid' as 'Valid' | 'Pending Renewal' | 'Expired' | 'Not Applicable',
        status: 'Active' as 'Active' | 'Pending' | 'Blacklisted' | 'Contract Closed'
      });
    }
    setBatchRows(prev => [...prev, ...newRows]);
  };

  const handleDuplicateBatchRow = (index: number) => {
    const target = batchRows[index];
    if (!target) return;

    const dupRow = {
      ...target,
      id: `batch-row-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      code: target.code, // Preserve exact Vendor Code for multi-scope / multi-EPF entry
      name: target.name
    };
    const updated = [...batchRows];
    updated.splice(index + 1, 0, dupRow);
    setBatchRows(updated);
    triggerToast('info', `Cloned row for Vendor Code '${target.code}'. Update Project Scope or EPF Code.`);
  };

  const handleDeleteBatchRow = (id: string) => {
    setBatchRows(prev => prev.filter(r => r.id !== id));
  };

  const handleUpdateBatchRowField = (id: string, field: string, value: any) => {
    setBatchRows(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  const handleClearEmptyBatchRows = () => {
    setBatchRows(prev => prev.filter(r => r.code.trim() !== '' || r.name.trim() !== ''));
  };

  const handleBatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Read Only users cannot onboard contractors.');
      return;
    }

    const activeRows = batchRows.filter(r => r.code.trim() !== '' || r.name.trim() !== '');

    if (activeRows.length === 0) {
      triggerToast('error', 'Please fill in at least one contractor code and name.');
      return;
    }

    // Validate active rows using composite key (Vendor Code + Scope)
    const errors: string[] = [];
    const existingKeys = new Set(contractors.map(c => `${c.code.trim().toUpperCase()}|||${(c.scope || '').trim().toUpperCase()}`));
    const batchKeys = new Set<string>();

    activeRows.forEach((row, idx) => {
      if (!row.code.trim()) {
        errors.push(`Row ${idx + 1}: Vendor Code is required.`);
      }
      if (!row.name.trim()) {
        errors.push(`Row ${idx + 1}: Contractor Name is required.`);
      }
      const upperCode = row.code.trim().toUpperCase();
      const rowScope = (row.projectName || '').trim().toUpperCase();
      const compKey = `${upperCode}|||${rowScope}`;

      if (existingKeys.has(compKey)) {
        errors.push(`Row ${idx + 1}: Vendor Code '${row.code}' with Project Scope '${row.projectName || 'Default'}' already exists in registry.`);
      }
      if (batchKeys.has(compKey)) {
        errors.push(`Row ${idx + 1}: Duplicate Vendor Code '${row.code}' with same Project Scope inside current batch.`);
      }
      batchKeys.add(compKey);
    });

    if (errors.length > 0) {
      triggerToast('error', errors[0]);
      return;
    }

    // Convert to SubContractor list
    const newContractors: SubContractor[] = activeRows.map(row => {
      const codeClean = row.code.trim().toUpperCase();
      const codeNum = codeClean.replace(/[^0-9]/g, '') || String(Math.floor(100 + Math.random() * 900));

      return {
        code: codeClean,
        name: row.name.trim(),
        projectName: row.projectName || projects[0]?.projectName || 'Default Project',
        pan: row.pan.trim().toUpperCase() || `PAN${codeNum}X`,
        gst: row.gst.trim().toUpperCase() || `27GSTIN${codeNum}1Z0`,
        epfCode: row.epfCode ? row.epfCode.trim().toUpperCase() : `EPF-${codeNum}`,
        epfScope: row.epfScope ? row.epfScope.trim() : '',
        esicCode: row.esicCode ? row.esicCode.trim().toUpperCase() : '',
        esicScope: row.esicScope ? row.esicScope.trim() : '',
        address: 'Corporate Registered Office',
        mobile: row.mobile.trim() || '+91 98000 00000',
        email: row.email.trim() || `vendor.${codeClean.toLowerCase()}@contractor.in`,
        scope: 'General infrastructure construction and civil work packages',
        nmr: `NMR-2026-${codeNum}`,
        unitRate: row.unitRate || 450,
        departmental: row.departmental,
        epfRegistered: true,
        esicRegistered: !!row.esicCode,
        epfApplicable: true,
        esicApplicable: !!row.esicCode,
        minWagesApplicable: true,
        paymentOfWagesApplicable: true,
        bonusApplicable: true,
        bocwApplicable: true,
        clraApplicable: true,
        labourLicenseNumber: row.labourLicenseNumber.trim().toUpperCase() || `LIC-2026-${codeNum}`,
        labourLicenseCapacity: 250,
        labourLicenseValidity: '2027-12-31',
        labourLicenseAuthority: 'DLC Regional Officer',
        labourLicenseStatus: row.labourLicenseStatus,
        startDate: new Date().toISOString().split('T')[0],
        endDate: '2028-12-31',
        status: row.status,
        complianceRate: computeContractorComplianceRate({
          epfApplicable: true,
          esicApplicable: true,
          minWagesApplicable: true,
          paymentOfWagesApplicable: true,
          bonusApplicable: true,
          bocwApplicable: true,
          clraApplicable: true,
          labourLicenseStatus: row.labourLicenseStatus,
          status: row.status
        }),
        owner: 'Corporate Owner',
        workersCount: 150,
        documents: []
      };
    });

    try {
      localStorage.removeItem('compliance360_contractors_cleared');
    } catch (e) {
      console.error(e);
    }
    setContractors(prev => [...newContractors, ...prev]);
    setShowAddModal(false);
    setSearchQuery('');
    setFilterProject('All');
    setFilterStatus('All');
    setFilterDept('All');
    setFilterLicenseStatus('All');
    setCurrentPage(1);

    triggerToast('success', `Batch Multiple Entry Success: Onboarded ${newContractors.length} contractor(s) to registry!`);
  };

  const [selectedContractor, setSelectedContractor] = useState<SubContractor | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // Bulk upload drag & drop states
  const [dragActive, setDragActive] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [overwriteExisting, setOverwriteExisting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form inputs state
  const [formInputs, setFormInputs] = useState<Omit<SubContractor, 'complianceRate' | 'owner' | 'workersCount'>>({
    code: '',
    name: '',
    projectName: '',
    pan: '',
    gst: '',
    epfCode: '',
    epfScope: '',
    esicCode: '',
    esicScope: '',
    address: '',
    mobile: '',
    email: '',
    scope: '',
    nmr: '',
    unitRate: 0,
    departmental: 'No',
    epfRegistered: true,
    esicRegistered: false,
    epfApplicable: true,
    esicApplicable: false,
    minWagesApplicable: true,
    paymentOfWagesApplicable: true,
    bonusApplicable: true,
    bocwApplicable: true,
    clraApplicable: true,
    labourLicenseNumber: '',
    labourLicenseCapacity: 0,
    labourLicenseValidity: '',
    labourLicenseAuthority: '',
    labourLicenseStatus: 'Valid',
    startDate: '',
    endDate: '',
    status: 'Active',
    documents: []
  });

  // Unique project names for project filter dropdown
  const projectOptions = useMemo(() => {
    return Array.from(new Set(projects.map(p => p.projectName)));
  }, [projects]);

  // Toast trigger helper
  const triggerToast = (type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Sort handler
  const handleSort = (field: keyof SubContractor) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  // Filter, search and sort computation
  const processedContractors = useMemo(() => {
    let result = [...contractors];

    // 1. Text Search query
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      result = result.filter(c =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        (c.pan && c.pan.toLowerCase().includes(q)) ||
        (c.gst && c.gst.toLowerCase().includes(q)) ||
        (c.epfCode && c.epfCode.toLowerCase().includes(q)) ||
        (c.epfScope && c.epfScope.toLowerCase().includes(q)) ||
        (c.esicCode && c.esicCode.toLowerCase().includes(q)) ||
        (c.esicScope && c.esicScope.toLowerCase().includes(q)) ||
        (c.labourLicenseNumber && c.labourLicenseNumber.toLowerCase().includes(q)) ||
        (c.labourLicenseAuthority && c.labourLicenseAuthority.toLowerCase().includes(q)) ||
        c.projectName.toLowerCase().includes(q) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.mobile && c.mobile.includes(q))
      );
    }

    // 2. Project filter
    if (filterProject !== 'All') {
      result = result.filter(c => c.projectName === filterProject);
    }

    // 3. Status filter
    if (filterStatus !== 'All') {
      result = result.filter(c => c.status === filterStatus);
    }

    // 4. Departmental filter
    if (filterDept !== 'All') {
      result = result.filter(c => c.departmental === filterDept);
    }

    // 5. Labour License Status filter
    if (filterLicenseStatus !== 'All') {
      result = result.filter(c => (c.labourLicenseStatus || 'Valid') === filterLicenseStatus);
    }

    // 5. Apply sorting
    result.sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];

      if (typeof valA === 'string' && typeof valB === 'string') {
        return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortAsc ? valA - valB : valB - valA;
      }
      if (typeof valA === 'boolean' && typeof valB === 'boolean') {
        return sortAsc ? (valA === valB ? 0 : valA ? -1 : 1) : (valA === valB ? 0 : valB ? -1 : 1);
      }
      return 0;
    });

    return result;
  }, [contractors, searchQuery, filterProject, filterStatus, filterDept, filterLicenseStatus, sortField, sortAsc]);

  // Pagination computation
  const totalItems = processedContractors.length;
  const totalPages = itemsPerPage === -1 ? 1 : (Math.ceil(totalItems / itemsPerPage) || 1);
  const activePage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedContractors = useMemo(() => {
    if (itemsPerPage === -1) return processedContractors;
    const startIndex = (activePage - 1) * itemsPerPage;
    return processedContractors.slice(startIndex, startIndex + itemsPerPage);
  }, [processedContractors, activePage, itemsPerPage]);

  const pageNumbers = useMemo(() => {
    if (itemsPerPage === -1 || totalPages <= 1) return [1];
    const pages: (number | string)[] = [];
    const maxButtons = 5;
    if (totalPages <= maxButtons + 2) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      let start = Math.max(2, activePage - 1);
      let end = Math.min(totalPages - 1, activePage + 1);
      if (start > 2) pages.push('...');
      for (let i = start; i <= end; i++) pages.push(i);
      if (end < totalPages - 1) pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  }, [totalPages, activePage, itemsPerPage]);

  // Helper to compute statutory compliance rate
  const computeContractorComplianceRate = (item: {
    epfApplicable?: boolean;
    esicApplicable?: boolean;
    minWagesApplicable?: boolean;
    paymentOfWagesApplicable?: boolean;
    bonusApplicable?: boolean;
    bocwApplicable?: boolean;
    clraApplicable?: boolean;
    labourLicenseStatus?: string;
    status?: string;
  }): number => {
    const applicableActs = [
      item.epfApplicable ?? true,
      item.esicApplicable ?? true,
      item.minWagesApplicable ?? true,
      item.paymentOfWagesApplicable ?? true,
      item.bonusApplicable ?? true,
      item.bocwApplicable ?? true,
      item.clraApplicable ?? true
    ];
    const enabledCount = applicableActs.filter(Boolean).length;
    let score = Math.round((enabledCount / 7) * 85);
    if (item.labourLicenseStatus === 'Valid') score += 15;
    else if (item.labourLicenseStatus === 'Pending Renewal') score += 8;
    if (item.status === 'Blacklisted') score = Math.min(score, 40);
    else if (item.status === 'Pending') score = Math.min(score, 75);
    return Math.min(100, Math.max(0, score));
  };

  // Document attachment helpers for forms
  const handleAddDocumentToForm = () => {
    if (!newDocInput.trim()) return;
    const fileName = newDocInput.trim().includes('.') ? newDocInput.trim() : `${newDocInput.trim()}.pdf`;
    if (formInputs.documents?.includes(fileName)) {
      triggerToast('error', 'A document with this name is already attached.');
      return;
    }
    setFormInputs(prev => ({
      ...prev,
      documents: [...(prev.documents || []), fileName]
    }));
    setNewDocInput('');
    triggerToast('success', `Attached statutory document '${fileName}'.`);
  };

  const handleRemoveDocumentFromForm = (docName: string) => {
    setFormInputs(prev => ({
      ...prev,
      documents: (prev.documents || []).filter(d => d !== docName)
    }));
  };

  // Export active filtered registry to CSV
  const handleExportRegistryCSV = () => {
    if (processedContractors.length === 0) {
      triggerToast('error', 'No contractors available in current view to export.');
      return;
    }
    const headers = [
      'Vendor Code', 'Contractor Name', 'PAN', 'GST', 'EPF Code No.', 'EPF Scope', 'ESIC Code No.', 'ESIC Scope', 'Address', 'Mobile', 'Email',
      'Project Association', 'Scope', 'NMR', 'Unit Rate', 'Departmental',
      'EPF', 'ESIC', 'Minimum Wages', 'Payment of Wages', 'Payment of Bonus', 'BOCW', 'CLRA',
      'Labour License Number', 'Labour License Capacity', 'Labour License Expiry', 'Licensing Authority', 'Labour License Status',
      'Start Date', 'End Date', 'Status', 'Compliance Score'
    ];

    const rows = processedContractors.map(c => [
      c.code,
      c.name,
      c.pan || '',
      c.gst || '',
      c.epfCode || '',
      c.epfScope || '',
      c.esicCode || '',
      c.esicScope || '',
      c.address || '',
      c.mobile || '',
      c.email || '',
      c.projectName,
      c.scope || '',
      c.nmr || '',
      c.unitRate || 0,
      c.departmental || 'No',
      (c.epfApplicable ?? c.epfRegistered) ? 'Yes' : 'No',
      (c.esicApplicable ?? c.esicRegistered) ? 'Yes' : 'No',
      (c.minWagesApplicable ?? true) ? 'Yes' : 'No',
      (c.paymentOfWagesApplicable ?? true) ? 'Yes' : 'No',
      (c.bonusApplicable ?? true) ? 'Yes' : 'No',
      (c.bocwApplicable ?? true) ? 'Yes' : 'No',
      (c.clraApplicable ?? true) ? 'Yes' : 'No',
      c.labourLicenseNumber || '',
      c.labourLicenseCapacity || 0,
      c.labourLicenseValidity || '',
      c.labourLicenseAuthority || '',
      c.labourLicenseStatus || 'Valid',
      c.startDate || '',
      c.endDate || '',
      c.status,
      `${c.complianceRate}%`
    ]);

    const formatCell = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const formattedHeaders = headers.map(formatCell).join(',');
    const formattedRows = rows.map(r => r.map(formatCell).join(',')).join('\n');
    const csvContent = "\uFEFF" + [formattedHeaders, formattedRows].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Contractor_Master_Registry_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerToast('success', `Exported ${processedContractors.length} contractor record(s) to CSV.`);
  };

  const handleDownloadTemplate = () => {
    const headers = [
      'Vendor Code', 'Contractor Name', 'PAN', 'GST', 'EPF Code No.', 'EPF Scope', 'ESIC Code No.', 'ESIC Scope', 'Address', 'Mobile', 'Email',
      'Project Association', 'Scope', 'NMR', 'Unit Rate', 'Departmental',
      'EPF', 'ESIC', 'Minimum Wages', 'Payment of Wages', 'Payment of Bonus', 'BOCW', 'CLRA',
      'Labour License Number', 'Labour License Capacity', 'Labour License Expiry', 'Licensing Authority', 'Labour License Status',
      'Start Date', 'End Date', 'Status', 'Compliance Score'
    ];
    const mockRow = [
      'CON-009', 'Deccan Civil Builders', 'DECCB9911K', '27AAACD9911K1ZH', 'MH/BAN/0012345/000', 'Statewide Infrastructure & Construction', '31000123450000101', 'Regional Zone Coverage',
      'Gala No 5, Thane Industrial Zone, Mumbai', '+91 91100 22003', 'bids@deccancivil.com',
      'Mumbai Coastal Road North', 'Secondary trenching and block paving works', 'NMR-2026-009',
      '450', 'No', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'No', 'Yes',
      'LIC-MH-2026-009811', '300', '2027-12-31', 'DLC Mumbai Zone', 'Valid',
      '2026-08-01', '2028-04-30', 'Active', '95%'
    ];

    const formatCell = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const formattedHeaders = headers.map(formatCell).join(',');
    const formattedRow = mockRow.map(formatCell).join(',');
    const csvContent = "\uFEFF" + [formattedHeaders, formattedRow].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "Contractor_Master_Template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerToast('success', 'Contractor Master CSV template exported successfully.');
  };

  // Submission handles
  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formInputs.code || !formInputs.name) {
      triggerToast('error', 'Vendor Code and Contractor Name are required.');
      return;
    }

    const newCodeClean = formInputs.code.trim().toUpperCase();
    const newScopeClean = (formInputs.scope || formInputs.projectName || '').trim().toUpperCase();
    const newEpfClean = (formInputs.epfCode || '').trim().toUpperCase();

    const existingExactMatch = contractors.find(c =>
      c.code.trim().toUpperCase() === newCodeClean &&
      (c.scope || c.projectName || '').trim().toUpperCase() === newScopeClean &&
      (c.epfCode || '').trim().toUpperCase() === newEpfClean
    );

    if (existingExactMatch) {
      triggerToast('error', `Duplicate entry blocked: Vendor Code '${formInputs.code}' is already registered with exact same Project Scope and EPF Code '${formInputs.epfCode || 'N/A'}'.`);
      return;
    }

    const isMultiEntryAdd = contractors.some(c => c.code.trim().toUpperCase() === newCodeClean);
    const computedRate = computeContractorComplianceRate(formInputs);

    const newC: SubContractor = {
      ...formInputs,
      id: `SUB-${newCodeClean}-${(newScopeClean || 'DEF').replace(/[^a-zA-Z0-9]/g, '_')}-${(newEpfClean || 'NOEPF').replace(/[^a-zA-Z0-9]/g, '_')}-${Date.now().toString(36)}`,
      code: newCodeClean,
      name: formInputs.name.trim(),
      pan: formInputs.pan ? formInputs.pan.trim().toUpperCase() : '',
      gst: formInputs.gst ? formInputs.gst.trim().toUpperCase() : '',
      epfCode: formInputs.epfCode ? formInputs.epfCode.trim().toUpperCase() : '',
      epfScope: formInputs.epfScope ? formInputs.epfScope.trim() : '',
      esicCode: formInputs.esicCode ? formInputs.esicCode.trim().toUpperCase() : '',
      esicScope: formInputs.esicScope ? formInputs.esicScope.trim() : '',
      complianceRate: computedRate,
      owner: 'Corporate Owner', // fallback
      workersCount: 150, // default placeholder
      epfRegistered: !!formInputs.epfApplicable, // keep in sync
      esicRegistered: !!formInputs.esicApplicable // keep in sync
    };

    try {
      localStorage.removeItem('compliance360_contractors_cleared');
    } catch (e) {
      console.error(e);
    }
    setContractors(prev => [newC, ...prev]);
    setShowAddModal(false);

    // Reset filters and jump to page 1 so the newly created contractor is immediately visible
    setSearchQuery('');
    setFilterProject('All');
    setFilterStatus('All');
    setFilterDept('All');
    setFilterLicenseStatus('All');
    setCurrentPage(1);

    if (isMultiEntryAdd) {
      triggerToast('success', `Contractor '${formInputs.name}' (${newC.code}) registered with new Project Scope / EPF Code. Multi-registration entry added!`);
    } else {
      triggerToast('success', `Contractor '${formInputs.name}' (${newC.code}) successfully onboarded and saved to Registry.`);
    }

    // Reset Form
    setFormInputs({
      code: '',
      name: '',
      projectName: projects[0]?.projectName || '',
      pan: '',
      gst: '',
      epfCode: '',
      epfScope: '',
      esicCode: '',
      esicScope: '',
      address: '',
      mobile: '',
      email: '',
      scope: '',
      nmr: '',
      unitRate: 0,
      departmental: 'No',
      epfRegistered: true,
      esicRegistered: false,
      epfApplicable: true,
      esicApplicable: false,
      minWagesApplicable: true,
      paymentOfWagesApplicable: true,
      bonusApplicable: true,
      bocwApplicable: true,
      clraApplicable: true,
      labourLicenseNumber: '',
      labourLicenseCapacity: 0,
      labourLicenseValidity: '',
      labourLicenseAuthority: '',
      labourLicenseStatus: 'Valid',
      startDate: '',
      endDate: '',
      status: 'Active',
      documents: []
    });
    setNewDocInput('');
  };

  const handleOpenEdit = (contractor: SubContractor) => {
    setSelectedContractor(contractor);
    setNewDocInput('');
    setFormInputs({
      code: contractor.code,
      name: contractor.name,
      projectName: contractor.projectName,
      pan: contractor.pan || '',
      gst: contractor.gst || '',
      epfCode: contractor.epfCode || '',
      epfScope: contractor.epfScope || '',
      esicCode: contractor.esicCode || '',
      esicScope: contractor.esicScope || '',
      address: contractor.address || '',
      mobile: contractor.mobile || '',
      email: contractor.email || '',
      scope: contractor.scope || '',
      nmr: contractor.nmr || '',
      unitRate: contractor.unitRate || 0,
      departmental: contractor.departmental || 'No',
      epfRegistered: contractor.epfRegistered,
      esicRegistered: contractor.esicRegistered,
      epfApplicable: contractor.epfApplicable ?? contractor.epfRegistered,
      esicApplicable: contractor.esicApplicable ?? contractor.esicRegistered,
      minWagesApplicable: contractor.minWagesApplicable ?? true,
      paymentOfWagesApplicable: contractor.paymentOfWagesApplicable ?? true,
      bonusApplicable: contractor.bonusApplicable ?? true,
      bocwApplicable: contractor.bocwApplicable ?? true,
      clraApplicable: contractor.clraApplicable ?? true,
      labourLicenseNumber: contractor.labourLicenseNumber || '',
      labourLicenseCapacity: contractor.labourLicenseCapacity || 0,
      labourLicenseValidity: contractor.labourLicenseValidity || '',
      labourLicenseAuthority: contractor.labourLicenseAuthority || '',
      labourLicenseStatus: contractor.labourLicenseStatus || 'Valid',
      startDate: contractor.startDate || '',
      endDate: contractor.endDate || '',
      status: contractor.status,
      documents: contractor.documents ? [...contractor.documents] : []
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContractor) return;

    if (!formInputs.code.trim() || !formInputs.name.trim()) {
      triggerToast('error', 'Vendor Code and Contractor Name are required.');
      return;
    }

    const newCodeClean = formInputs.code.trim().toUpperCase();
    const newScopeClean = (formInputs.scope || formInputs.projectName || '').trim().toUpperCase();
    const newEpfClean = (formInputs.epfCode || '').trim().toUpperCase();

    // Check collision with another contractor entry
    const duplicateCollision = contractors.find(c =>
      (selectedContractor.id ? c.id !== selectedContractor.id : c !== selectedContractor) &&
      c.code.trim().toUpperCase() === newCodeClean &&
      (c.scope || c.projectName || '').trim().toUpperCase() === newScopeClean &&
      (c.epfCode || '').trim().toUpperCase() === newEpfClean
    );

    if (duplicateCollision) {
      triggerToast('error', `Update blocked: Another entry already exists for Vendor Code '${newCodeClean}' with exact same Project Scope and EPF Code.`);
      return;
    }

    const computedRate = computeContractorComplianceRate(formInputs);

    setContractors(prev => prev.map(c => {
      const isTarget = selectedContractor.id ? (c.id === selectedContractor.id) : (c === selectedContractor);
      if (isTarget) {
        return {
          ...c,
          ...formInputs,
          code: newCodeClean,
          name: formInputs.name.trim(),
          pan: formInputs.pan ? formInputs.pan.trim().toUpperCase() : '',
          gst: formInputs.gst ? formInputs.gst.trim().toUpperCase() : '',
          epfCode: formInputs.epfCode ? formInputs.epfCode.trim().toUpperCase() : '',
          epfScope: formInputs.epfScope ? formInputs.epfScope.trim() : '',
          esicCode: formInputs.esicCode ? formInputs.esicCode.trim().toUpperCase() : '',
          esicScope: formInputs.esicScope ? formInputs.esicScope.trim() : '',
          labourLicenseNumber: formInputs.labourLicenseNumber ? formInputs.labourLicenseNumber.trim().toUpperCase() : '',
          epfRegistered: !!formInputs.epfApplicable,
          esicRegistered: !!formInputs.esicApplicable,
          complianceRate: computedRate
        };
      }
      return c;
    }));

    setShowEditModal(false);
    triggerToast('success', `Contractor entry for '${formInputs.name}' (${newCodeClean}) updated successfully.`);
  };

  const handleDelete = (contractor: SubContractor) => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Permission denied: Read Only users cannot delete records.');
      return;
    }
    const scopeLabel = contractor.scope || contractor.projectName || 'General Scope';
    const epfLabel = contractor.epfCode ? ` | EPF: ${contractor.epfCode}` : '';
    if (window.confirm(`Are you sure you want to delete Contractor Entry:\n${contractor.name} (${contractor.code})\nScope: ${scopeLabel}${epfLabel}?`)) {
      setContractors(prev => prev.filter(c => contractor.id ? c.id !== contractor.id : c !== contractor));
      triggerToast('success', `Removed Contractor entry ${contractor.code} (${scopeLabel}) from Contractor Master.`);
    }
  };

  const handleAddMultiEntryForVendor = (contractor: SubContractor) => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Read Only users cannot onboard contractors.');
      return;
    }
    setAddEntryMode('single');
    setFormInputs({
      code: contractor.code,
      name: contractor.name,
      projectName: projects[0]?.projectName || contractor.projectName || '',
      pan: contractor.pan || '',
      gst: contractor.gst || '',
      epfCode: contractor.epfCode || '',
      epfScope: contractor.epfScope || '',
      esicCode: contractor.esicCode || '',
      esicScope: contractor.esicScope || '',
      address: contractor.address || '',
      mobile: contractor.mobile || '',
      email: contractor.email || '',
      scope: '', // Clear scope so user specifies the new project scope
      nmr: contractor.nmr ? `${contractor.nmr}-SCOPE` : '',
      unitRate: contractor.unitRate || 450,
      departmental: contractor.departmental || 'No',
      epfRegistered: contractor.epfRegistered ?? true,
      esicRegistered: contractor.esicRegistered ?? false,
      epfApplicable: contractor.epfApplicable ?? true,
      esicApplicable: contractor.esicApplicable ?? false,
      minWagesApplicable: contractor.minWagesApplicable ?? true,
      paymentOfWagesApplicable: contractor.paymentOfWagesApplicable ?? true,
      bonusApplicable: contractor.bonusApplicable ?? true,
      bocwApplicable: contractor.bocwApplicable ?? true,
      clraApplicable: contractor.clraApplicable ?? true,
      labourLicenseNumber: contractor.labourLicenseNumber || '',
      labourLicenseCapacity: contractor.labourLicenseCapacity || 0,
      labourLicenseValidity: contractor.labourLicenseValidity || '',
      labourLicenseAuthority: contractor.labourLicenseAuthority || '',
      labourLicenseStatus: contractor.labourLicenseStatus || 'N/A',
      status: 'Active',
    });
    setShowAddModal(true);
    triggerToast('info', `Multi-entry registration initialized for Vendor Code '${contractor.code}'. Enter new Project Scope or EPF Code.`);
  };

  const handleClearAllContractors = () => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Permission denied: Read Only users cannot clear records.');
      return;
    }
    if (window.confirm('Are you sure you want to CLEAR ALL contractor entries in the registry? This action will wipe all existing contractor records so you can start completely fresh with bulk and single entries.')) {
      setContractors([]);
      try {
        localStorage.setItem('compliance360_contractors', JSON.stringify([]));
        localStorage.setItem('compliance360_contractors_cleared', 'true');
      } catch (e) {
        console.error('Error clearing local contractors storage:', e);
      }
      triggerToast('success', 'Sub Contractor Registry cleared completely. Ready for fresh bulk or single entries!');
    }
  };

  const handleOpenView = (contractor: SubContractor) => {
    setSelectedContractor(contractor);
    setShowViewModal(true);
  };

  // Drag & drop bulk upload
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
      setUploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadFile(e.target.files[0]);
    }
  };

  // Helper to parse CSV line respecting double quotes
  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result.map(c => c.replace(/^"|"$/g, '').trim());
  };

  const handleExecuteUpload = () => {
    if (!uploadFile) return;
    setUploadProgress(10);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) return;
      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
      const imported: SubContractor[] = [];

      if (lines.length > 1) {
        const headerCols = parseCSVLine(lines[0]).map(h => h.toLowerCase().trim());

        const findColIdx = (keywords: string[], fallbackIdx: number): number => {
          const idx = headerCols.findIndex(h => keywords.some(k => h.includes(k)));
          return idx !== -1 ? idx : fallbackIdx;
        };

        const codeIdx = findColIdx(['code', 'vendor code', 'contractor code'], 0);
        const nameIdx = findColIdx(['contractor name', 'vendor name', 'name', 'contractor'], 1);
        const panIdx = findColIdx(['pan'], 2);
        const gstIdx = findColIdx(['gst'], 3);
        const epfCodeIdx = findColIdx(['epf code', 'epf code no', 'epf establishment code', 'epf code number'], -1);
        const epfScopeIdx = findColIdx(['epf scope'], -1);
        const esicCodeIdx = findColIdx(['esic code', 'esic code no', 'esic code number', 'esi code'], -1);
        const esicScopeIdx = findColIdx(['esic scope', 'esi scope'], -1);
        const addrIdx = findColIdx(['address'], 4);
        const mobileIdx = findColIdx(['mobile', 'phone', 'contact'], 5);
        const emailIdx = findColIdx(['email', 'mail'], 6);
        const projIdx = findColIdx(['project association', 'project name', 'project'], 7);
        const scopeIdx = findColIdx(['scope'], 8);
        const nmrIdx = findColIdx(['nmr'], 9);
        const rateIdx = findColIdx(['unit rate', 'rate'], 10);
        const deptIdx = findColIdx(['departmental'], 11);

        const epfIdx = findColIdx(['epf'], 12);
        const esicIdx = findColIdx(['esic', 'esi'], 13);
        const minWagesIdx = findColIdx(['minimum wages', 'min wages'], 14);
        const payWagesIdx = findColIdx(['payment of wages', 'pay wages'], 15);
        const bonusIdx = findColIdx(['bonus'], 16);
        const bocwIdx = findColIdx(['bocw'], 17);
        const clraIdx = findColIdx(['clra'], 18);

        const licNumIdx = findColIdx(['labour license number', 'license number', 'licence number'], 19);
        const licCapIdx = findColIdx(['capacity', 'max worker'], 20);
        const licExpIdx = findColIdx(['expiry', 'validity'], 21);
        const licAuthIdx = findColIdx(['authority'], 22);
        const licStatIdx = findColIdx(['labour license status', 'license status'], 23);

        const startIdx = findColIdx(['start date'], 24);
        const endIdx = findColIdx(['end date'], 25);
        const statusIdx = findColIdx(['operational status', 'statutory compliance status', 'status'], 26);
        const scoreIdx = findColIdx(['compliance score', 'compliance rate', 'compliance %', 'statutory compliance'], 27);

        const parseBool = (val: string | undefined, defaultVal: boolean = true): boolean => {
          if (val === undefined || val === null || val.trim() === '') return defaultVal;
          const s = val.trim().toLowerCase();
          if (['false', 'no', 'n', '0', 'not applicable', 'n/a', 'non-compliant', 'expired', 'blacklisted', 'na'].includes(s)) {
            return false;
          }
          if (['true', 'yes', 'y', '1', 'applicable', 'compliant', 'valid', 'active', 'registered', 'passed', 'ok'].includes(s)) {
            return true;
          }
          return defaultVal;
        };

        const existingCodesSet = new Set(contractors.map(c => c.code.trim().toUpperCase()));
        const importedCodesSet = new Set<string>();

        for (let i = 1; i < lines.length; i++) {
          const cols = parseCSVLine(lines[i]);
          const getVal = (idx: number, fallback: string = ''): string => (idx < cols.length ? cols[idx] : fallback);

          const rawCode = getVal(codeIdx).trim();
          const name = getVal(nameIdx).trim();
          if (!name && !rawCode) continue;

          const actualName = name || `Sub Contractor ${i}`;
          let code = rawCode.toUpperCase();
          if (!code) {
            let nextNum = i;
            code = `CON-${String(nextNum).padStart(4, '0')}`;
            while (importedCodesSet.has(code) || (!overwriteExisting && existingCodesSet.has(code))) {
              nextNum++;
              code = `CON-${String(nextNum).padStart(4, '0')}`;
            }
          } else if (importedCodesSet.has(code)) {
            let dupCounter = 1;
            let altCode = `${code}-${dupCounter}`;
            while (importedCodesSet.has(altCode)) {
              dupCounter++;
              altCode = `${code}-${dupCounter}`;
            }
            code = altCode;
          }

          importedCodesSet.add(code);

          const epfApplicable = parseBool(getVal(epfIdx), true);
          const esicApplicable = parseBool(getVal(esicIdx), true);
          const minWagesApplicable = parseBool(getVal(minWagesIdx), true);
          const paymentOfWagesApplicable = parseBool(getVal(payWagesIdx), true);
          const bonusApplicable = parseBool(getVal(bonusIdx), true);
          const bocwApplicable = parseBool(getVal(bocwIdx), true);
          const clraApplicable = parseBool(getVal(clraIdx), true);

          const licStatRaw = getVal(licStatIdx, 'Valid');
          const licStatus: 'Valid' | 'Expired' | 'Pending Renewal' | 'Not Applicable' =
            licStatRaw.toLowerCase().includes('expire') ? 'Expired' :
            licStatRaw.toLowerCase().includes('pending') ? 'Pending Renewal' :
            licStatRaw.toLowerCase().includes('not') || licStatRaw.toLowerCase().includes('n/a') ? 'Not Applicable' : 'Valid';

          const statusRaw = getVal(statusIdx, 'Active');
          const status: 'Active' | 'Blacklisted' | 'Pending' | 'Contract Closed' =
            statusRaw.toLowerCase().includes('close') ? 'Contract Closed' :
            statusRaw.toLowerCase().includes('black') ? 'Blacklisted' :
            statusRaw.toLowerCase().includes('pend') ? 'Pending' : 'Active';

          const rawScore = getVal(scoreIdx);
          let complianceRate = 100;
          if (rawScore && !isNaN(parseInt(rawScore.replace(/[^0-9]/g, '')))) {
            complianceRate = Math.min(100, Math.max(0, parseInt(rawScore.replace(/[^0-9]/g, ''))));
          } else {
            const enabledCount = [epfApplicable, esicApplicable, minWagesApplicable, paymentOfWagesApplicable, bonusApplicable, bocwApplicable, clraApplicable].filter(Boolean).length;
            let computed = Math.round((enabledCount / 7) * 85);
            if (licStatus === 'Valid') computed += 15;
            else if (licStatus === 'Pending Renewal') computed += 8;
            if (status === 'Blacklisted') computed = Math.min(computed, 40);
            else if (status === 'Pending') computed = Math.min(computed, 75);
            complianceRate = Math.min(100, Math.max(0, computed));
          }

          const safeCode = code.trim().toUpperCase().replace(/[^a-zA-Z0-9_-]/g, '_') || 'NOCD';
          const safeScope = (getVal(scopeIdx) || getVal(projIdx) || 'DEF').trim().toUpperCase().replace(/[^a-zA-Z0-9_-]/g, '_');
          const generatedId = `SUB_${safeCode}_${safeScope}_${i}`;

          imported.push({
            id: generatedId,
            code,
            name: actualName,
            pan: getVal(panIdx),
            gst: getVal(gstIdx),
            epfCode: epfCodeIdx !== -1 ? getVal(epfCodeIdx) : '',
            epfScope: epfScopeIdx !== -1 ? getVal(epfScopeIdx) : '',
            esicCode: esicCodeIdx !== -1 ? getVal(esicCodeIdx) : '',
            esicScope: esicScopeIdx !== -1 ? getVal(esicScopeIdx) : '',
            address: getVal(addrIdx),
            mobile: getVal(mobileIdx),
            email: getVal(emailIdx),
            projectName: getVal(projIdx, projects[0]?.projectName || ''),
            scope: getVal(scopeIdx),
            nmr: getVal(nmrIdx),
            unitRate: parseInt(getVal(rateIdx)) || 0,
            departmental: getVal(deptIdx).toLowerCase().includes('yes') ? 'Yes' : 'No',
            epfApplicable,
            esicApplicable,
            minWagesApplicable,
            paymentOfWagesApplicable,
            bonusApplicable,
            bocwApplicable,
            clraApplicable,
            labourLicenseNumber: getVal(licNumIdx),
            labourLicenseCapacity: parseInt(getVal(licCapIdx)) || 0,
            labourLicenseValidity: getVal(licExpIdx),
            labourLicenseAuthority: getVal(licAuthIdx),
            labourLicenseStatus: licStatus,
            startDate: getVal(startIdx),
            endDate: getVal(endIdx),
            status,
            epfRegistered: epfApplicable,
            esicRegistered: esicApplicable,
            workersCount: 120,
            owner: 'Corporate Owner',
            complianceRate,
            documents: []
          });
        }
      }

      try {
        localStorage.removeItem('compliance360_contractors_cleared');
      } catch (e) {
        console.error('Error clearing contractors_cleared flag:', e);
      }

      setUploadProgress(100);
      setTimeout(() => {
        if (overwriteExisting) {
          setContractors(imported);
          triggerToast('success', `Bulk Upload Success: Overwrote ${imported.length} contractor records from CSV.`);
        } else {
          setContractors(prev => {
            const getCompKey = (c: SubContractor) => `${(c.code || '').trim().toUpperCase()}|||${(c.scope || '').trim().toUpperCase()}`;
            const importedMap = new Map(imported.map(i => [getCompKey(i), i]));
            const updatedPrev = prev.map(c => {
              const k = getCompKey(c);
              if (importedMap.has(k)) {
                const imp = importedMap.get(k)!;
                return {
                  ...c,
                  ...imp,
                  documents: (imp.documents && imp.documents.length > 0) ? imp.documents : c.documents
                };
              }
              return c;
            });
            const existingKeys = new Set(prev.map(getCompKey));
            const brandNew = imported.filter(i => !existingKeys.has(getCompKey(i)));
            return [...brandNew, ...updatedPrev];
          });
          triggerToast('success', `Bulk Upload Success: Updated/Imported ${imported.length} contractor records from CSV.`);
        }
        // Reset active filters so newly imported records are visible on page 1
        setSearchQuery('');
        setFilterProject('All');
        setFilterStatus('All');
        setFilterDept('All');
        setFilterLicenseStatus('All');
        setCurrentPage(1);

        setUploadFile(null);
        setUploadProgress(null);
        setShowBulkModal(false);
      }, 300);
    };
    reader.readAsText(uploadFile);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-950 text-slate-100 font-sans space-y-6">
      
      {/* Toast notifications */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 p-4 rounded-xl border shadow-2xl animate-bounce-slow ${
          toast.type === 'success'
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
            : toast.type === 'info'
            ? 'bg-sky-500/10 border-sky-500/20 text-sky-400'
            : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
        }`}>
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : toast.type === 'info' ? <Info size={16} /> : <AlertCircle size={16} />}
          <span className="text-xs font-semibold">{toast.message}</span>
        </div>
      )}

      {/* Title & Actions Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-100">
            Contractor Master Directory
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Module 2: Structured registry of vendors, PAN/GST codes, NMR rates, applicable labor acts, and statutory documents.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleRemoveDuplicates}
            className="flex items-center gap-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 font-bold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer relative"
            title="Remove duplicate contractors with identical Vendor Code and Project Scope. Retains multiple distinct Project Scopes registered under the same Vendor Code."
          >
            <Sparkles size={14} className="text-amber-400" />
            <span>Remove Duplicates</span>
            {duplicateCount > 0 && (
              <span className="bg-amber-500 text-slate-950 px-1.5 py-0.2 rounded-full font-mono text-[10px] font-black animate-pulse">
                {duplicateCount}
              </span>
            )}
          </button>
          <button
            onClick={handleExportRegistryCSV}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-emerald-400 font-bold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer"
            title="Export current active/filtered contractor registry to CSV"
          >
            <Download size={14} className="text-emerald-400" />
            Export Registry CSV
          </button>
          {contractors.length > 0 && (
            <button
              onClick={handleClearAllContractors}
              className="flex items-center gap-1.5 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 font-bold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer"
              title="Clear all contractor entries for a fresh start with bulk and single entries"
            >
              <Trash2 size={14} className="text-rose-400" />
              <span>Clear All ({contractors.length})</span>
            </button>
          )}
          <button
            onClick={handleDownloadTemplate}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer"
          >
            <Download size={14} />
            Template CSV
          </button>
          <button
            onClick={() => {
              if (userRole === 'Read Only User') {
                triggerToast('error', 'Read Only users cannot bulk import.');
                return;
              }
              setShowBulkModal(true);
            }}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer"
          >
            <Upload size={14} />
            Bulk Import CSV
          </button>
          <button
            onClick={() => {
              if (userRole === 'Read Only User') {
                triggerToast('error', 'Read Only users cannot onboard contractors.');
                return;
              }
              setAddEntryMode('batch');
              setBatchRows(generateInitialBatchRows(4));
              setShowAddModal(true);
            }}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-lg transition-all cursor-pointer"
            title="Open batch table to enter multiple contractors at once"
          >
            <Layers size={14} />
            Multiple Entry
          </button>
          <button
            onClick={() => {
              if (userRole === 'Read Only User') {
                triggerToast('error', 'Read Only users cannot onboard contractors.');
                return;
              }
              setAddEntryMode('single');
              setFormInputs(prev => ({ ...prev, projectName: projects[0]?.projectName || '' }));
              setShowAddModal(true);
            }}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-lg transition-all cursor-pointer"
          >
            <Plus size={14} />
            Onboard Single Contractor
          </button>
        </div>
      </div>

      {/* Filter and Search Box */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col md:flex-row gap-4 items-center justify-between">
        
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search code, name, PAN, GST, project..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-1.5 text-xs font-sans"
          />
        </div>

        {/* Dropdowns */}
        <div className="flex flex-wrap gap-2 w-full md:w-auto justify-end">
          
          <select
            value={filterProject}
            onChange={(e) => setFilterProject(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-400 py-1.5 px-3 focus:outline-none"
          >
            <option value="All">All Projects</option>
            {projectOptions.map((proj, idx) => (
              <option key={`cm-po-${proj}-${idx}`} value={proj}>{proj}</option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-400 py-1.5 px-3 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Blacklisted">Blacklisted</option>
            <option value="Contract Closed">Contract Closed</option>
          </select>

          <select
            value={filterDept}
            onChange={(e) => setFilterDept(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-400 py-1.5 px-3 focus:outline-none"
          >
            <option value="All">All Departmental</option>
            <option value="Yes">Departmental Only</option>
            <option value="No">Non-Departmental</option>
          </select>

          <select
            value={filterLicenseStatus}
            onChange={(e) => setFilterLicenseStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-400 py-1.5 px-3 focus:outline-none"
          >
            <option value="All">All License Statuses</option>
            <option value="Valid">License: Valid</option>
            <option value="Pending Renewal">License: Pending Renewal</option>
            <option value="Expired">License: Expired</option>
            <option value="Not Applicable">License: N/A</option>
          </select>
        </div>
      </div>

      {/* Contractor Master Table Grid */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-950 border-b border-slate-800 font-mono text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th onClick={() => handleSort('code')} className="py-3 px-4 cursor-pointer hover:text-slate-200 transition-colors">
                  Vendor Code {sortField === 'code' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('name')} className="py-3 px-4 cursor-pointer hover:text-slate-200 transition-colors">
                  Contractor / Vendor {sortField === 'name' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('projectName')} className="py-3 px-4 cursor-pointer hover:text-slate-200 transition-colors">
                  Project Scope {sortField === 'projectName' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th className="py-3 px-4">PAN, GST, EPF & ESIC Details</th>
                <th className="py-3 px-4">Labour License (CLRA)</th>
                <th onClick={() => handleSort('unitRate')} className="py-3 px-4 cursor-pointer hover:text-slate-200 transition-colors">
                  NMR Code / Unit Rate {sortField === 'unitRate' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th className="py-3 px-4">Dept.</th>
                <th className="py-3 px-4">Applicable Laws Badges</th>
                <th className="py-3 px-4">Work Tenure</th>
                <th onClick={() => handleSort('status')} className="py-3 px-4 cursor-pointer hover:text-slate-200 transition-colors">
                  Status {sortField === 'status' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/85 text-slate-300">
              {paginatedContractors.map((c, idx) => (
                <tr key={`cm-c-${c.code}-${idx}`} className="hover:bg-slate-850/40 transition-colors">
                  {/* Vendor Code */}
                  <td className="py-3.5 px-4 font-mono">
                    <div className="text-emerald-400 font-bold">{c.code}</div>
                    {vendorCodeCounts[c.code.trim().toUpperCase()] > 1 && (
                      <span
                        className="mt-1 inline-flex items-center gap-1 text-[9px] bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 px-1.5 py-0.2 rounded font-mono"
                        title={`Vendor Code '${c.code}' registered with multiple distinct Project Scopes or EPF Codes`}
                      >
                        <Layers size={10} className="text-indigo-400" /> Multi-Entry ({vendorCodeCounts[c.code.trim().toUpperCase()]})
                      </span>
                    )}
                  </td>
                  {/* Name */}
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-slate-200 block">{c.name}</span>
                    <span className="text-[10px] text-slate-500 block">{c.email || 'no-email@vendor.com'}</span>
                  </td>
                  {/* Project Association */}
                  <td className="py-3.5 px-4 text-slate-300">
                    <span className="block font-medium">{c.projectName}</span>
                    {c.scope && (
                      <span className="text-[10px] text-slate-500 block truncate max-w-[180px]" title={c.scope}>
                        {c.scope}
                      </span>
                    )}
                  </td>
                  {/* PAN, GST, EPF & ESIC Details */}
                  <td className="py-3.5 px-4 font-mono text-[10px] text-slate-400">
                    <div><span className="text-slate-600">PAN:</span> {c.pan || 'N/A'}</div>
                    <div><span className="text-slate-600">GST:</span> {c.gst || 'N/A'}</div>
                    <div className="mt-0.5">
                      <span className="text-slate-600">EPF:</span> {c.epfCode ? <span className="text-emerald-400 font-semibold">{c.epfCode}</span> : 'N/A'}
                      {c.epfScope && <span className="text-[9px] text-slate-400 block font-sans truncate max-w-[180px]" title={`EPF Scope: ${c.epfScope}`}>EPF Scope: {c.epfScope}</span>}
                    </div>
                    <div className="mt-0.5">
                      <span className="text-slate-600">ESIC:</span> {c.esicCode ? <span className="text-indigo-400 font-semibold">{c.esicCode}</span> : 'N/A'}
                      {c.esicScope && <span className="text-[9px] text-slate-400 block font-sans truncate max-w-[180px]" title={`ESIC Scope: ${c.esicScope}`}>ESIC Scope: {c.esicScope}</span>}
                    </div>
                  </td>
                  {/* Labour License */}
                  <td className="py-3.5 px-4 text-[10px]">
                    <div className="flex items-center gap-1.5 font-mono">
                      <span className="font-bold text-slate-200">{c.labourLicenseNumber || 'N/A'}</span>
                      <span className={`text-[9px] px-1.5 py-0.2 rounded font-semibold ${
                        c.labourLicenseStatus === 'Valid' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' :
                        c.labourLicenseStatus === 'Pending Renewal' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20' :
                        c.labourLicenseStatus === 'Expired' ? 'bg-rose-500/15 text-rose-400 border border-rose-500/20' :
                        'bg-slate-800 text-slate-400'
                      }`}>
                        {c.labourLicenseStatus || 'Valid'}
                      </span>
                    </div>
                    <div className="text-[9px] text-slate-500 flex items-center gap-2 mt-0.5 font-mono">
                      {c.labourLicenseCapacity ? <span>Cap: <strong className="text-slate-300">{c.labourLicenseCapacity}</strong></span> : null}
                      {c.labourLicenseValidity ? <span>Exp: {c.labourLicenseValidity}</span> : null}
                    </div>
                  </td>
                  {/* NMR / Unit Rate */}
                  <td className="py-3.5 px-4 text-slate-300">
                    <div className="font-mono text-[10px] text-emerald-500">{c.nmr || 'N/A'}</div>
                    <div className="font-bold">₹{(c.unitRate || 0).toLocaleString()} <span className="text-[10px] font-normal text-slate-500">/hr</span></div>
                  </td>
                  {/* Departmental */}
                  <td className="py-3.5 px-4">
                    <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                      c.departmental === 'Yes' ? 'bg-indigo-500/15 text-indigo-400' : 'bg-slate-800 text-slate-500'
                    }`}>
                      {c.departmental || 'No'}
                    </span>
                  </td>
                  {/* Laws Badges */}
                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap gap-1 max-w-[160px]">
                      {(c.epfApplicable ?? c.epfRegistered) && <span className="text-[9px] font-mono font-bold bg-slate-950 hover:bg-emerald-500/10 hover:text-emerald-400 border border-slate-800 text-slate-400 px-1 py-0.5 rounded cursor-help" title="Employees Provident Fund">EPF</span>}
                      {(c.esicApplicable ?? c.esicRegistered) && <span className="text-[9px] font-mono font-bold bg-slate-950 hover:bg-emerald-500/10 hover:text-emerald-400 border border-slate-800 text-slate-400 px-1 py-0.5 rounded cursor-help" title="Employees State Insurance">ESIC</span>}
                      {(c.minWagesApplicable ?? true) && <span className="text-[9px] font-mono font-bold bg-slate-950 hover:bg-emerald-500/10 hover:text-emerald-400 border border-slate-800 text-slate-400 px-1 py-0.5 rounded cursor-help" title="Minimum Wages Act">Wages</span>}
                      {(c.paymentOfWagesApplicable ?? true) && <span className="text-[9px] font-mono font-bold bg-slate-950 hover:bg-emerald-500/10 hover:text-emerald-400 border border-slate-800 text-slate-400 px-1 py-0.5 rounded cursor-help" title="Payment of Wages Act">Pay</span>}
                      {(c.bonusApplicable ?? true) && <span className="text-[9px] font-mono font-bold bg-slate-950 hover:bg-emerald-500/10 hover:text-emerald-400 border border-slate-800 text-slate-400 px-1 py-0.5 rounded cursor-help" title="Payment of Bonus Act">Bonus</span>}
                      {(c.bocwApplicable ?? true) && <span className="text-[9px] font-mono font-bold bg-slate-950 hover:bg-emerald-500/10 hover:text-emerald-400 border border-slate-800 text-slate-400 px-1 py-0.5 rounded cursor-help" title="BOCW Act">BOCW</span>}
                      {(c.clraApplicable ?? true) && <span className="text-[9px] font-mono font-bold bg-slate-950 hover:bg-emerald-500/10 hover:text-emerald-400 border border-slate-800 text-slate-400 px-1 py-0.5 rounded cursor-help" title="CLRA Act">CLRA</span>}
                    </div>
                  </td>
                  {/* Dates */}
                  <td className="py-3.5 px-4 font-mono text-[10px] text-slate-400">
                    <div>{c.startDate || 'N/A'}</div>
                    <div className="text-[9px] text-slate-600">to {c.endDate || 'N/A'}</div>
                  </td>
                  {/* Status */}
                  <td className="py-3.5 px-4">
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                      c.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                      c.status === 'Pending' ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' :
                      c.status === 'Contract Closed' ? 'bg-slate-500/10 text-slate-400 border border-slate-500/20' :
                      'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}>
                      {c.status}
                    </span>
                  </td>
                  {/* Actions */}
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleAddMultiEntryForVendor(c)}
                        className="p-1.5 rounded-lg bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-500/30 text-indigo-300 hover:text-indigo-100 transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                        title={`Add another Project Scope or EPF Code entry for Vendor Code '${c.code}'`}
                      >
                        <Plus size={12} className="text-indigo-400" />
                        <span className="text-[10px] font-mono font-medium hidden 2xl:inline">+ Entry</span>
                      </button>
                      <button
                        onClick={() => handleOpenView(c)}
                        className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                        title="View Full Contractor Ledger"
                      >
                        <Eye size={13} />
                      </button>
                      <button
                        onClick={() => handleOpenEdit(c)}
                        className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                        title="Edit Contractor Parameters"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => handleDelete(c)}
                        className="p-1.5 rounded-lg bg-slate-950 hover:bg-rose-500/10 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                        title="Delete Reference"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {processedContractors.length === 0 && (
                <tr>
                  <td colSpan={10} className="text-center py-16 text-slate-500 text-xs font-sans">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="p-3.5 rounded-full bg-slate-900 border border-slate-800 text-slate-400">
                        <Building size={24} />
                      </div>
                      <div className="space-y-1">
                        <p className="font-bold text-slate-300 text-sm">Sub Contractor Registry Cleared & Empty</p>
                        <p className="text-slate-500 text-xs max-w-md mx-auto">
                          Ready for fresh contractor onboarding. You can enter multiple contractors simultaneously, onboard a single contractor, or import entries in bulk via CSV.
                        </p>
                      </div>
                      <div className="flex items-center justify-center flex-wrap gap-3 mt-2">
                        <button
                          onClick={() => {
                            if (userRole === 'Read Only User') {
                              triggerToast('error', 'Read Only users cannot onboard contractors.');
                              return;
                            }
                            setAddEntryMode('batch');
                            setBatchRows(generateInitialBatchRows(4));
                            setShowAddModal(true);
                          }}
                          className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow transition-all cursor-pointer"
                        >
                          <Layers size={14} /> Multiple Entry
                        </button>
                        <button
                          onClick={() => {
                            if (userRole === 'Read Only User') {
                              triggerToast('error', 'Read Only users cannot onboard contractors.');
                              return;
                            }
                            setAddEntryMode('single');
                            setFormInputs(prev => ({ ...prev, projectName: projects[0]?.projectName || '' }));
                            setShowAddModal(true);
                          }}
                          className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow transition-all cursor-pointer"
                        >
                          <Plus size={14} /> Single Entry
                        </button>
                        <button
                          onClick={() => {
                            if (userRole === 'Read Only User') {
                              triggerToast('error', 'Read Only users cannot bulk import.');
                              return;
                            }
                            setShowBulkModal(true);
                          }}
                          className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs px-3.5 py-2 rounded-xl shadow transition-all cursor-pointer"
                        >
                          <Upload size={14} /> Bulk CSV Import
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Page-wise Pagination Controls */}
        <div className="bg-slate-950/90 border-t border-slate-800 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono">
          <div className="flex flex-wrap items-center gap-3 text-slate-400">
            <div>
              Showing <span className="text-emerald-400 font-bold">{totalItems > 0 ? (itemsPerPage === -1 ? 1 : (activePage - 1) * itemsPerPage + 1) : 0}</span> to <span className="text-emerald-400 font-bold">{itemsPerPage === -1 ? totalItems : Math.min(activePage * itemsPerPage, totalItems)}</span> of <span className="text-slate-200 font-bold">{totalItems}</span> Sub Contractor records
            </div>
            <div className="flex items-center gap-1.5 border-l border-slate-800 pl-3">
              <span className="text-[11px] text-slate-500 font-sans">Show:</span>
              <select
                value={itemsPerPage}
                onChange={(e) => setItemsPerPage(Number(e.target.value))}
                className="bg-slate-900 border border-slate-800 rounded-lg text-xs text-emerald-400 font-bold py-1 px-2 focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                <option value={10}>10 per page</option>
                <option value={25}>25 per page</option>
                <option value={50}>50 per page</option>
                <option value={100}>100 per page</option>
                <option value={250}>250 per page</option>
                <option value={500}>500 per page</option>
                <option value={1000}>1000 per page</option>
                <option value={-1}>All ({totalItems}) records</option>
              </select>
            </div>
          </div>

          {itemsPerPage !== -1 && totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={activePage === 1}
                title="First Page"
                className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200 disabled:opacity-30 transition-all cursor-pointer"
              >
                <ChevronsLeft size={14} />
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={activePage === 1}
                title="Previous Page"
                className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200 disabled:opacity-30 transition-all cursor-pointer"
              >
                <ChevronLeft size={14} />
              </button>

              <div className="flex items-center gap-1 mx-1">
                {pageNumbers.map((p, idx) => (
                  typeof p === 'number' ? (
                    <button
                      key={`pg-${p}-${idx}`}
                      onClick={() => setCurrentPage(p)}
                      className={`min-w-[28px] h-7 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        activePage === p
                          ? 'bg-emerald-600 text-slate-950 shadow-md shadow-emerald-950/50'
                          : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      {p}
                    </button>
                  ) : (
                    <span key={`pg-dots-${idx}`} className="px-1 text-slate-600 font-bold">...</span>
                  )
                ))}
              </div>

              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={activePage === totalPages}
                title="Next Page"
                className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200 disabled:opacity-30 transition-all cursor-pointer"
              >
                <ChevronRight size={14} />
              </button>
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={activePage === totalPages}
                title="Last Page"
                className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200 disabled:opacity-30 transition-all cursor-pointer"
              >
                <ChevronsRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modal 1: Onboard Contractor (Single & Multiple Entry) */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className={`bg-slate-900 border border-slate-800 rounded-2xl w-full ${addEntryMode === 'batch' ? 'max-w-7xl' : 'max-w-2xl'} shadow-2xl overflow-hidden my-8 transition-all`}>
            
            {/* Modal Header & Mode Switcher Tabs */}
            <div className="h-16 bg-slate-950 border-b border-slate-800 px-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Plus size={16} className="text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-200 hidden sm:block">
                  Onboard Contractor Registry
                </h3>
              </div>

              {/* Entry Mode Switcher */}
              <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setAddEntryMode('single')}
                  className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    addEntryMode === 'single'
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Single Form
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddEntryMode('batch');
                    if (batchRows.length === 0) {
                      setBatchRows(generateInitialBatchRows(4));
                    }
                  }}
                  className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    addEntryMode === 'batch'
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Layers size={13} />
                  Multiple Entry Grid
                  <span className="bg-indigo-500/30 text-indigo-200 text-[9px] px-1.5 py-0.2 rounded font-mono">
                    Batch Mode
                  </span>
                </button>
              </div>

              <button onClick={() => setShowAddModal(false)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-500">
                <X size={16} />
              </button>
            </div>

            {/* MODE 1: SINGLE ENTRY FORM */}
            {addEntryMode === 'single' ? (
              <form onSubmit={handleAddSubmit} className="p-6 space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Vendor Code *</label>
                  <input
                    type="text"
                    required
                    list="existing-vendor-codes-list"
                    placeholder="E.g., CON-009 or select existing"
                    value={formInputs.code}
                    onChange={(e) => setFormInputs({...formInputs, code: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs font-mono font-bold uppercase"
                  />
                  <datalist id="existing-vendor-codes-list">
                    {uniqueExistingVendors.map(v => (
                      <option key={`evc-${v.code}`} value={v.code}>{v.name}</option>
                    ))}
                  </datalist>
                  {formInputs.code.trim() && (() => {
                    const matchedVendor = contractors.find(c => c.code.trim().toUpperCase() === formInputs.code.trim().toUpperCase());
                    if (!matchedVendor) return null;
                    return (
                      <div className="mt-1.5 p-2 rounded-md bg-indigo-500/10 border border-indigo-500/25 text-[11px] text-indigo-300">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold flex items-center gap-1">
                            <Layers size={12} className="text-indigo-400 shrink-0" />
                            Existing Vendor: <strong className="text-indigo-200">{matchedVendor.name}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setFormInputs(prev => ({
                                ...prev,
                                name: matchedVendor.name,
                                pan: matchedVendor.pan || prev.pan,
                                gst: matchedVendor.gst || prev.gst,
                                address: matchedVendor.address || prev.address,
                                mobile: matchedVendor.mobile || prev.mobile,
                                email: matchedVendor.email || prev.email,
                              }));
                              triggerToast('info', `Vendor details copied from existing record '${matchedVendor.code}'.`);
                            }}
                            className="text-[10px] text-indigo-400 hover:text-indigo-200 cursor-pointer font-sans underline shrink-0"
                          >
                            Auto-fill Info
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1 leading-tight">
                          Multiple entries allowed under Vendor Code <strong className="text-slate-300">{matchedVendor.code}</strong> when registering a different Project Scope or EPF Code.
                        </p>
                      </div>
                    );
                  })()}
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Contractor Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., Deccan Civil Works"
                    value={formInputs.name}
                    onChange={(e) => setFormInputs({...formInputs, name: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">PAN Code</label>
                  <input
                    type="text"
                    placeholder="E.g., ABCDE1234F"
                    value={formInputs.pan}
                    onChange={(e) => setFormInputs({...formInputs, pan: e.target.value.toUpperCase()})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs uppercase"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">GSTIN Number</label>
                  <input
                    type="text"
                    placeholder="E.g., 29ABCDE1234F1Z0"
                    value={formInputs.gst}
                    onChange={(e) => setFormInputs({...formInputs, gst: e.target.value.toUpperCase()})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs uppercase"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">EPF Code No.</label>
                  <input
                    type="text"
                    placeholder="E.g., KN/BLR/0023456/000"
                    value={formInputs.epfCode || ''}
                    onChange={(e) => setFormInputs({...formInputs, epfCode: e.target.value.toUpperCase()})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs uppercase font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">EPF Scope</label>
                  <input
                    type="text"
                    placeholder="E.g., Statewide / Regional Branch Scope"
                    value={formInputs.epfScope || ''}
                    onChange={(e) => setFormInputs({...formInputs, epfScope: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">ESIC Code No.</label>
                  <input
                    type="text"
                    placeholder="E.g., 31000123450000101"
                    value={formInputs.esicCode || ''}
                    onChange={(e) => setFormInputs({...formInputs, esicCode: e.target.value.toUpperCase()})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs uppercase font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">ESIC Scope</label>
                  <input
                    type="text"
                    placeholder="E.g., Sub-code / Regional Zone"
                    value={formInputs.esicScope || ''}
                    onChange={(e) => setFormInputs({...formInputs, esicScope: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Physical Address</label>
                  <input
                    type="text"
                    placeholder="Registered corporate address"
                    value={formInputs.address}
                    onChange={(e) => setFormInputs({...formInputs, address: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Mobile Contact</label>
                  <input
                    type="text"
                    placeholder="E.g., +91 98450 12345"
                    value={formInputs.mobile}
                    onChange={(e) => setFormInputs({...formInputs, mobile: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Corporate Email</label>
                  <input
                    type="email"
                    placeholder="E.g., admin@deccan.in"
                    value={formInputs.email}
                    onChange={(e) => setFormInputs({...formInputs, email: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Association</label>
                  <select
                    value={formInputs.projectName}
                    onChange={(e) => setFormInputs({...formInputs, projectName: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  >
                    {projects.map((p, idx) => (
                      <option key={`cm-p-${p.projectCode}-${idx}`} value={p.projectName}>{p.projectName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">NMR ID Reference</label>
                  <input
                    type="text"
                    placeholder="E.g., NMR-2026-009"
                    value={formInputs.nmr}
                    onChange={(e) => setFormInputs({...formInputs, nmr: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Unit Rate (₹ per Hour)</label>
                  <input
                    type="number"
                    value={formInputs.unitRate || ''}
                    onChange={(e) => setFormInputs({...formInputs, unitRate: parseInt(e.target.value) || 0})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Departmental Status</label>
                  <select
                    value={formInputs.departmental}
                    onChange={(e) => setFormInputs({...formInputs, departmental: e.target.value as 'Yes' | 'No'})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  >
                    <option value="No">No (Subcontracted Outsource)</option>
                    <option value="Yes">Yes (Direct Institutional Payroll)</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Contractor Scope Description</label>
                  <textarea
                    rows={2}
                    placeholder="Provide detailed description of work packages allocated to this vendor..."
                    value={formInputs.scope}
                    onChange={(e) => setFormInputs({...formInputs, scope: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Start Date</label>
                  <input
                    type="date"
                    value={formInputs.startDate}
                    onChange={(e) => setFormInputs({...formInputs, startDate: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">End Date</label>
                  <input
                    type="date"
                    value={formInputs.endDate}
                    onChange={(e) => setFormInputs({...formInputs, endDate: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Operational Status</label>
                  <select
                    value={formInputs.status}
                    onChange={(e) => setFormInputs({...formInputs, status: e.target.value as any})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  >
                    <option value="Active">Active (Compliant)</option>
                    <option value="Pending">Pending Audit</option>
                    <option value="Blacklisted">Blacklisted (Defaulting)</option>
                    <option value="Contract Closed">Contract Closed</option>
                  </select>
                </div>

                <div className="md:col-span-2 pt-2 border-t border-slate-800/80">
                  <span className="block text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-wider mb-2">
                    Labour License Details (CLRA Act, 1970)
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-950 p-4 border border-slate-850 rounded-xl">
                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Labour License Number</label>
                      <input
                        type="text"
                        placeholder="E.g., LIC-KA-2025-009841"
                        value={formInputs.labourLicenseNumber || ''}
                        onChange={(e) => setFormInputs({...formInputs, labourLicenseNumber: e.target.value.toUpperCase()})}
                        className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Max Worker Capacity (CLRA Cap)</label>
                      <input
                        type="number"
                        placeholder="E.g., 350"
                        value={formInputs.labourLicenseCapacity || ''}
                        onChange={(e) => setFormInputs({...formInputs, labourLicenseCapacity: parseInt(e.target.value) || 0})}
                        className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">License Expiry / Validity Date</label>
                      <input
                        type="date"
                        value={formInputs.labourLicenseValidity || ''}
                        onChange={(e) => setFormInputs({...formInputs, labourLicenseValidity: e.target.value})}
                        className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">License Status</label>
                      <select
                        value={formInputs.labourLicenseStatus || 'Valid'}
                        onChange={(e) => setFormInputs({...formInputs, labourLicenseStatus: e.target.value as any})}
                        className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs"
                      >
                        <option value="Valid">Valid (Compliant)</option>
                        <option value="Pending Renewal">Pending Renewal</option>
                        <option value="Expired">Expired</option>
                        <option value="Not Applicable">Not Applicable</option>
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Licensing Authority</label>
                      <input
                        type="text"
                        placeholder="E.g., DLC Bengaluru Region 1 / Licensing Officer"
                        value={formInputs.labourLicenseAuthority || ''}
                        onChange={(e) => setFormInputs({...formInputs, labourLicenseAuthority: e.target.value})}
                        className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2 pt-2">
                  <span className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2">Applicable Labor Laws & Registers</span>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 bg-slate-950 p-4 border border-slate-850 rounded-xl">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formInputs.epfApplicable}
                        onChange={(e) => setFormInputs({...formInputs, epfApplicable: e.target.checked})}
                        className="rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-0 focus:ring-offset-0 h-4 w-4"
                      />
                      <span className="text-xs font-medium text-slate-300">EPF Scheme, 1952</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formInputs.esicApplicable}
                        onChange={(e) => setFormInputs({...formInputs, esicApplicable: e.target.checked})}
                        className="rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-0 focus:ring-offset-0 h-4 w-4"
                      />
                      <span className="text-xs font-medium text-slate-300">ESI Scheme, 1948</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formInputs.minWagesApplicable}
                        onChange={(e) => setFormInputs({...formInputs, minWagesApplicable: e.target.checked})}
                        className="rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-0 focus:ring-offset-0 h-4 w-4"
                      />
                      <span className="text-xs font-medium text-slate-300">Minimum Wages, 1948</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formInputs.paymentOfWagesApplicable}
                        onChange={(e) => setFormInputs({...formInputs, paymentOfWagesApplicable: e.target.checked})}
                        className="rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-0 focus:ring-offset-0 h-4 w-4"
                      />
                      <span className="text-xs font-medium text-slate-300">Payment of Wages, 1936</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formInputs.bonusApplicable}
                        onChange={(e) => setFormInputs({...formInputs, bonusApplicable: e.target.checked})}
                        className="rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-0 focus:ring-offset-0 h-4 w-4"
                      />
                      <span className="text-xs font-medium text-slate-300">Payment of Bonus, 1965</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formInputs.bocwApplicable}
                        onChange={(e) => setFormInputs({...formInputs, bocwApplicable: e.target.checked})}
                        className="rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-0 focus:ring-offset-0 h-4 w-4"
                      />
                      <span className="text-xs font-medium text-slate-300">BOCW Act, 1996</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formInputs.clraApplicable}
                        onChange={(e) => setFormInputs({...formInputs, clraApplicable: e.target.checked})}
                        className="rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-0 focus:ring-offset-0 h-4 w-4"
                      />
                      <span className="text-xs font-medium text-slate-300">CLRA Act, 1970</span>
                    </label>
                  </div>
                </div>

              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="bg-slate-950 hover:bg-slate-800 text-slate-400 font-bold text-xs py-2 px-4 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 px-4 rounded-xl shadow-lg transition-all"
                >
                  Save Single Contractor Ledger
                </button>
              </div>
            </form>
            ) : (
              /* MODE 2: MULTIPLE ENTRY BATCH GRID */
              <div className="p-6 space-y-4 max-h-[calc(100vh-160px)] overflow-y-auto">
                {/* Batch Controls Bar */}
                <div className="bg-slate-950 p-4 border border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5 font-mono">
                      <Sparkles size={14} className="text-amber-400" />
                      Batch Multi-Entry Grid ({batchRows.length} Active Rows)
                    </span>
                    <span className="text-[10px] bg-indigo-500/10 text-indigo-400 font-mono border border-indigo-500/20 px-2 py-0.5 rounded font-bold">
                      Simultaneous Registry
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleAddBatchRow(1)}
                      className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 border border-slate-750 text-emerald-400 font-bold text-xs px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                    >
                      <Plus size={13} />
                      Add Row
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddBatchRow(5)}
                      className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 border border-slate-750 text-indigo-400 font-bold text-xs px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                    >
                      <ListPlus size={13} />
                      Add 5 Rows
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddBatchRow(10)}
                      className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 border border-slate-750 text-sky-400 font-bold text-xs px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                    >
                      <ListPlus size={13} />
                      Add 10 Rows
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddBatchRow(50)}
                      className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 border border-slate-750 text-amber-400 font-bold text-xs px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                    >
                      <ListPlus size={13} />
                      Add 50 Rows
                    </button>
                    <button
                      type="button"
                      onClick={handleClearEmptyBatchRows}
                      className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 border border-slate-750 text-slate-400 hover:text-slate-200 font-bold text-xs px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                    >
                      Clear Blank Rows
                    </button>
                  </div>
                </div>

                {/* Multi-Row Spreadsheet Form */}
                <form onSubmit={handleBatchSubmit} className="space-y-4">
                  <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950 shadow-inner">
                    <div className="overflow-x-auto max-h-[480px]">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-slate-900/90 sticky top-0 z-10 border-b border-slate-800 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                          <tr>
                            <th className="py-2.5 px-3 font-bold w-10">#</th>
                            <th className="py-2.5 px-3 font-bold min-w-[130px]">Vendor Code *</th>
                            <th className="py-2.5 px-3 font-bold min-w-[180px]">Contractor Name *</th>
                            <th className="py-2.5 px-3 font-bold min-w-[170px]">Project Association</th>
                            <th className="py-2.5 px-3 font-bold min-w-[120px]">PAN Code</th>
                            <th className="py-2.5 px-3 font-bold min-w-[140px]">GSTIN Number</th>
                            <th className="py-2.5 px-3 font-bold min-w-[140px]">EPF Code No.</th>
                            <th className="py-2.5 px-3 font-bold min-w-[150px]">EPF Scope</th>
                            <th className="py-2.5 px-3 font-bold min-w-[140px]">ESIC Code No.</th>
                            <th className="py-2.5 px-3 font-bold min-w-[150px]">ESIC Scope</th>
                            <th className="py-2.5 px-3 font-bold min-w-[120px]">Mobile Contact</th>
                            <th className="py-2.5 px-3 font-bold min-w-[150px]">Corporate Email</th>
                            <th className="py-2.5 px-3 font-bold min-w-[100px]">Rate (₹/hr)</th>
                            <th className="py-2.5 px-3 font-bold min-w-[110px]">Departmental</th>
                            <th className="py-2.5 px-3 font-bold min-w-[140px]">Labour License No</th>
                            <th className="py-2.5 px-3 font-bold min-w-[130px]">License Status</th>
                            <th className="py-2.5 px-3 font-bold min-w-[110px]">Status</th>
                            <th className="py-2.5 px-3 font-bold text-right min-w-[90px]">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-850 text-slate-300">
                          {batchRows.map((row, idx) => (
                            <tr key={row.id} className="hover:bg-slate-900/50 transition-colors align-middle">
                              {/* Index */}
                              <td className="py-2 px-3 font-mono text-[11px] text-slate-500 font-bold">
                                {idx + 1}
                              </td>

                              {/* Vendor Code */}
                              <td className="py-2 px-2">
                                <input
                                  type="text"
                                  required
                                  placeholder="CON-000"
                                  value={row.code}
                                  onChange={(e) => handleUpdateBatchRowField(row.id, 'code', e.target.value.toUpperCase())}
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2.5 py-1.5 font-mono text-emerald-400 font-bold text-xs uppercase focus:outline-none"
                                />
                              </td>

                              {/* Contractor Name */}
                              <td className="py-2 px-2">
                                <input
                                  type="text"
                                  required
                                  placeholder="E.g., Apex Infra Works"
                                  value={row.name}
                                  onChange={(e) => handleUpdateBatchRowField(row.id, 'name', e.target.value)}
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2.5 py-1.5 text-slate-200 font-semibold text-xs focus:outline-none"
                                />
                              </td>

                              {/* Project */}
                              <td className="py-2 px-2">
                                <select
                                  value={row.projectName}
                                  onChange={(e) => handleUpdateBatchRowField(row.id, 'projectName', e.target.value)}
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2 py-1.5 text-slate-300 text-xs focus:outline-none"
                                >
                                  {projects.map((p, pIdx) => (
                                    <option key={`batch-p-${p.projectCode}-${pIdx}`} value={p.projectName}>
                                      {p.projectName}
                                    </option>
                                  ))}
                                </select>
                              </td>

                              {/* PAN */}
                              <td className="py-2 px-2">
                                <input
                                  type="text"
                                  placeholder="PAN1234X"
                                  value={row.pan}
                                  onChange={(e) => handleUpdateBatchRowField(row.id, 'pan', e.target.value.toUpperCase())}
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2 py-1.5 font-mono text-slate-300 text-xs uppercase focus:outline-none"
                                />
                              </td>

                              {/* GST */}
                              <td className="py-2 px-2">
                                <input
                                  type="text"
                                  placeholder="27GSTIN..."
                                  value={row.gst}
                                  onChange={(e) => handleUpdateBatchRowField(row.id, 'gst', e.target.value.toUpperCase())}
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2 py-1.5 font-mono text-slate-300 text-xs uppercase focus:outline-none"
                                />
                              </td>

                              {/* EPF Code No */}
                              <td className="py-2 px-2">
                                <input
                                  type="text"
                                  placeholder="KN/BLR..."
                                  value={row.epfCode}
                                  onChange={(e) => handleUpdateBatchRowField(row.id, 'epfCode', e.target.value.toUpperCase())}
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2 py-1.5 font-mono text-slate-300 text-xs uppercase focus:outline-none"
                                />
                              </td>

                              {/* EPF Scope */}
                              <td className="py-2 px-2">
                                <input
                                  type="text"
                                  placeholder="Statewide Scope"
                                  value={row.epfScope || ''}
                                  onChange={(e) => handleUpdateBatchRowField(row.id, 'epfScope', e.target.value)}
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2 py-1.5 text-slate-300 text-xs focus:outline-none"
                                />
                              </td>

                              {/* ESIC Code No */}
                              <td className="py-2 px-2">
                                <input
                                  type="text"
                                  placeholder="31000123..."
                                  value={row.esicCode || ''}
                                  onChange={(e) => handleUpdateBatchRowField(row.id, 'esicCode', e.target.value.toUpperCase())}
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2 py-1.5 font-mono text-slate-300 text-xs uppercase focus:outline-none"
                                />
                              </td>

                              {/* ESIC Scope */}
                              <td className="py-2 px-2">
                                <input
                                  type="text"
                                  placeholder="Dispensary Zone"
                                  value={row.esicScope || ''}
                                  onChange={(e) => handleUpdateBatchRowField(row.id, 'esicScope', e.target.value)}
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2 py-1.5 text-slate-300 text-xs focus:outline-none"
                                />
                              </td>

                              {/* Mobile */}
                              <td className="py-2 px-2">
                                <input
                                  type="text"
                                  placeholder="+91..."
                                  value={row.mobile}
                                  onChange={(e) => handleUpdateBatchRowField(row.id, 'mobile', e.target.value)}
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2 py-1.5 text-slate-300 text-xs focus:outline-none"
                                />
                              </td>

                              {/* Email */}
                              <td className="py-2 px-2">
                                <input
                                  type="email"
                                  placeholder="email@vendor.com"
                                  value={row.email}
                                  onChange={(e) => handleUpdateBatchRowField(row.id, 'email', e.target.value)}
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2 py-1.5 text-slate-300 text-xs focus:outline-none"
                                />
                              </td>

                              {/* Rate */}
                              <td className="py-2 px-2">
                                <input
                                  type="number"
                                  value={row.unitRate || ''}
                                  onChange={(e) => handleUpdateBatchRowField(row.id, 'unitRate', parseInt(e.target.value) || 0)}
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2 py-1.5 font-mono text-slate-200 text-xs focus:outline-none"
                                />
                              </td>

                              {/* Departmental */}
                              <td className="py-2 px-2">
                                <select
                                  value={row.departmental}
                                  onChange={(e) => handleUpdateBatchRowField(row.id, 'departmental', e.target.value as 'Yes' | 'No')}
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2 py-1.5 text-slate-300 text-xs focus:outline-none"
                                >
                                  <option value="No">No</option>
                                  <option value="Yes">Yes</option>
                                </select>
                              </td>

                              {/* Labour License No */}
                              <td className="py-2 px-2">
                                <input
                                  type="text"
                                  placeholder="LIC-2026..."
                                  value={row.labourLicenseNumber}
                                  onChange={(e) => handleUpdateBatchRowField(row.id, 'labourLicenseNumber', e.target.value.toUpperCase())}
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2 py-1.5 font-mono text-slate-300 text-xs uppercase focus:outline-none"
                                />
                              </td>

                              {/* License Status */}
                              <td className="py-2 px-2">
                                <select
                                  value={row.labourLicenseStatus}
                                  onChange={(e) => handleUpdateBatchRowField(row.id, 'labourLicenseStatus', e.target.value as any)}
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2 py-1.5 text-slate-300 text-xs focus:outline-none"
                                >
                                  <option value="Valid">Valid</option>
                                  <option value="Pending Renewal">Pending Renewal</option>
                                  <option value="Expired">Expired</option>
                                  <option value="Not Applicable">N/A</option>
                                </select>
                              </td>

                              {/* Status */}
                              <td className="py-2 px-2">
                                <select
                                  value={row.status}
                                  onChange={(e) => handleUpdateBatchRowField(row.id, 'status', e.target.value as any)}
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-emerald-500 rounded-lg px-2 py-1.5 text-slate-300 text-xs focus:outline-none"
                                >
                                  <option value="Active">Active</option>
                                  <option value="Pending">Pending</option>
                                  <option value="Blacklisted">Blacklisted</option>
                                  <option value="Contract Closed">Contract Closed</option>
                                </select>
                              </td>

                              {/* Row Actions */}
                              <td className="py-2 px-3 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDuplicateBatchRow(idx)}
                                    title="Duplicate row"
                                    className="p-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                                  >
                                    <Copy size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteBatchRow(row.id)}
                                    title="Remove row"
                                    className="p-1 rounded bg-slate-900 hover:bg-rose-950 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}

                          {batchRows.length === 0 && (
                            <tr>
                              <td colSpan={14} className="text-center py-8 text-slate-500 text-xs">
                                No batch rows active. Click "+ Add Row" above to insert contractor entries.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Batch Submission Bar */}
                  <div className="flex items-center justify-between border-t border-slate-800 pt-4">
                    <div className="text-xs text-slate-400 font-mono">
                      Ready to onboard: <strong className="text-emerald-400">{batchRows.filter(r => r.code.trim() && r.name.trim()).length}</strong> valid contractor record(s)
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddModal(false)}
                        className="bg-slate-950 hover:bg-slate-800 text-slate-400 font-bold text-xs py-2 px-4 rounded-xl transition-all cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-2 px-5 rounded-xl shadow-lg transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Layers size={14} />
                        Save & Onboard All ({batchRows.filter(r => r.code.trim() && r.name.trim()).length} Contractors)
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal 2: Edit Contractor */}
      {showEditModal && selectedContractor && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden my-8">
            <div className="h-14 bg-slate-950 border-b border-slate-800 px-6 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <Edit2 size={15} className="text-emerald-400" />
                Modify Contractor Record: <span className="font-mono text-emerald-400">{selectedContractor.code}</span>
              </h3>
              <button onClick={() => setShowEditModal(false)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-500">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-5 max-h-[calc(100vh-180px)] overflow-y-auto">
              
              {/* Section 1: Basic Identification & Account Keys */}
              <div>
                <span className="block text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-wider mb-2">
                  1. Basic Identification & Credentials
                </span>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-950 p-4 border border-slate-850 rounded-xl">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">
                      Vendor Code <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formInputs.code}
                      onChange={(e) => setFormInputs({...formInputs, code: e.target.value.toUpperCase()})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-mono font-bold uppercase"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">
                      Contractor Agency Name <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formInputs.name}
                      onChange={(e) => setFormInputs({...formInputs, name: e.target.value})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Association</label>
                    <select
                      value={formInputs.projectName}
                      onChange={(e) => setFormInputs({...formInputs, projectName: e.target.value})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs"
                    >
                      {projectOptions.map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">PAN Number</label>
                    <input
                      type="text"
                      placeholder="E.g., ABCDE1234F"
                      value={formInputs.pan || ''}
                      onChange={(e) => setFormInputs({...formInputs, pan: e.target.value.toUpperCase()})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">GSTIN Registration</label>
                    <input
                      type="text"
                      placeholder="E.g., 27ABCDE1234F1Z5"
                      value={formInputs.gst || ''}
                      onChange={(e) => setFormInputs({...formInputs, gst: e.target.value.toUpperCase()})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">EPF Code No.</label>
                    <input
                      type="text"
                      placeholder="E.g., KN/BLR/0023456/000"
                      value={formInputs.epfCode || ''}
                      onChange={(e) => setFormInputs({...formInputs, epfCode: e.target.value.toUpperCase()})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">EPF Scope</label>
                    <input
                      type="text"
                      placeholder="E.g., Statewide / Regional Branch Scope"
                      value={formInputs.epfScope || ''}
                      onChange={(e) => setFormInputs({...formInputs, epfScope: e.target.value})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">ESIC Code No.</label>
                    <input
                      type="text"
                      placeholder="E.g., 31000123450000101"
                      value={formInputs.esicCode || ''}
                      onChange={(e) => setFormInputs({...formInputs, esicCode: e.target.value.toUpperCase()})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">ESIC Scope</label>
                    <input
                      type="text"
                      placeholder="E.g., Sub-code / Regional Zone"
                      value={formInputs.esicScope || ''}
                      onChange={(e) => setFormInputs({...formInputs, esicScope: e.target.value})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Contact & Operational Details */}
              <div>
                <span className="block text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-wider mb-2">
                  2. Contact & Commercial Parameters
                </span>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-950 p-4 border border-slate-850 rounded-xl">
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Registered Address</label>
                    <input
                      type="text"
                      value={formInputs.address || ''}
                      onChange={(e) => setFormInputs({...formInputs, address: e.target.value})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Mobile Contact</label>
                    <input
                      type="text"
                      value={formInputs.mobile || ''}
                      onChange={(e) => setFormInputs({...formInputs, mobile: e.target.value})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Corporate Email</label>
                    <input
                      type="email"
                      value={formInputs.email || ''}
                      onChange={(e) => setFormInputs({...formInputs, email: e.target.value})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">NMR Reference Code</label>
                    <input
                      type="text"
                      value={formInputs.nmr || ''}
                      onChange={(e) => setFormInputs({...formInputs, nmr: e.target.value})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Unit Rate (₹/hr)</label>
                    <input
                      type="number"
                      value={formInputs.unitRate || 0}
                      onChange={(e) => setFormInputs({...formInputs, unitRate: parseFloat(e.target.value) || 0})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Departmental Work</label>
                    <select
                      value={formInputs.departmental || 'No'}
                      onChange={(e) => setFormInputs({...formInputs, departmental: e.target.value as any})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs"
                    >
                      <option value="No">No (Subcontractor)</option>
                      <option value="Yes">Yes (Departmental Team)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Start Date</label>
                    <input
                      type="date"
                      value={formInputs.startDate || ''}
                      onChange={(e) => setFormInputs({...formInputs, startDate: e.target.value})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">End Date</label>
                    <input
                      type="date"
                      value={formInputs.endDate || ''}
                      onChange={(e) => setFormInputs({...formInputs, endDate: e.target.value})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Operational Status</label>
                    <select
                      value={formInputs.status}
                      onChange={(e) => setFormInputs({...formInputs, status: e.target.value as any})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs"
                    >
                      <option value="Active">Active (Compliant)</option>
                      <option value="Pending">Pending Audit</option>
                      <option value="Blacklisted">Blacklisted (Defaulting)</option>
                      <option value="Contract Closed">Contract Closed</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Scope Description</label>
                    <input
                      type="text"
                      value={formInputs.scope || ''}
                      onChange={(e) => setFormInputs({...formInputs, scope: e.target.value})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Labour License Details */}
              <div>
                <span className="block text-[10px] font-mono text-emerald-400 font-bold uppercase tracking-wider mb-2">
                  3. Labour License Details (CLRA Act, 1970)
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-950 p-4 border border-slate-850 rounded-xl">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Labour License Number</label>
                    <input
                      type="text"
                      placeholder="E.g., LIC-KA-2025-009841"
                      value={formInputs.labourLicenseNumber || ''}
                      onChange={(e) => setFormInputs({...formInputs, labourLicenseNumber: e.target.value.toUpperCase()})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Max Worker Capacity (CLRA Cap)</label>
                    <input
                      type="number"
                      placeholder="E.g., 350"
                      value={formInputs.labourLicenseCapacity || ''}
                      onChange={(e) => setFormInputs({...formInputs, labourLicenseCapacity: parseInt(e.target.value) || 0})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">License Expiry / Validity Date</label>
                    <input
                      type="date"
                      value={formInputs.labourLicenseValidity || ''}
                      onChange={(e) => setFormInputs({...formInputs, labourLicenseValidity: e.target.value})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">License Status</label>
                    <select
                      value={formInputs.labourLicenseStatus || 'Valid'}
                      onChange={(e) => setFormInputs({...formInputs, labourLicenseStatus: e.target.value as any})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs"
                    >
                      <option value="Valid">Valid (Compliant)</option>
                      <option value="Pending Renewal">Pending Renewal</option>
                      <option value="Expired">Expired</option>
                      <option value="Not Applicable">Not Applicable</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Licensing Authority</label>
                    <input
                      type="text"
                      placeholder="E.g., DLC Bengaluru Region 1 / Licensing Officer"
                      value={formInputs.labourLicenseAuthority || ''}
                      onChange={(e) => setFormInputs({...formInputs, labourLicenseAuthority: e.target.value})}
                      className="block w-full rounded-lg bg-slate-900 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-2 px-3 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Applicable Labor Laws */}
              <div>
                <span className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2">
                  4. Applicable Labor Laws & Registers
                </span>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 bg-slate-950 p-4 border border-slate-850 rounded-xl">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formInputs.epfApplicable}
                      onChange={(e) => setFormInputs({...formInputs, epfApplicable: e.target.checked})}
                      className="rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-0 focus:ring-offset-0 h-4 w-4"
                    />
                    <span className="text-xs font-medium text-slate-300">EPF Scheme, 1952</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formInputs.esicApplicable}
                      onChange={(e) => setFormInputs({...formInputs, esicApplicable: e.target.checked})}
                      className="rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-0 focus:ring-offset-0 h-4 w-4"
                    />
                    <span className="text-xs font-medium text-slate-300">ESI Scheme, 1948</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formInputs.minWagesApplicable}
                      onChange={(e) => setFormInputs({...formInputs, minWagesApplicable: e.target.checked})}
                      className="rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-0 focus:ring-offset-0 h-4 w-4"
                    />
                    <span className="text-xs font-medium text-slate-300">Minimum Wages, 1948</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formInputs.paymentOfWagesApplicable}
                      onChange={(e) => setFormInputs({...formInputs, paymentOfWagesApplicable: e.target.checked})}
                      className="rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-0 focus:ring-offset-0 h-4 w-4"
                    />
                    <span className="text-xs font-medium text-slate-300">Payment of Wages, 1936</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formInputs.bonusApplicable}
                      onChange={(e) => setFormInputs({...formInputs, bonusApplicable: e.target.checked})}
                      className="rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-0 focus:ring-offset-0 h-4 w-4"
                    />
                    <span className="text-xs font-medium text-slate-300">Payment of Bonus, 1965</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formInputs.bocwApplicable}
                      onChange={(e) => setFormInputs({...formInputs, bocwApplicable: e.target.checked})}
                      className="rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-0 focus:ring-offset-0 h-4 w-4"
                    />
                    <span className="text-xs font-medium text-slate-300">BOCW Act, 1996</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formInputs.clraApplicable}
                      onChange={(e) => setFormInputs({...formInputs, clraApplicable: e.target.checked})}
                      className="rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-0 focus:ring-offset-0 h-4 w-4"
                    />
                    <span className="text-xs font-medium text-slate-300">CLRA Act, 1970</span>
                  </label>
                </div>
              </div>

              {/* Section 5: Statutory Document Attachments */}
              <div>
                <span className="block text-[10px] font-mono text-cyan-400 font-bold uppercase tracking-wider mb-2">
                  5. Statutory Attachments & Verification Records
                </span>
                <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl space-y-3">
                  {/* Document List */}
                  <div className="flex flex-wrap gap-2">
                    {(!formInputs.documents || formInputs.documents.length === 0) ? (
                      <span className="text-xs text-slate-500 italic">No statutory documents currently attached.</span>
                    ) : (
                      formInputs.documents.map((doc, idx) => (
                        <div key={idx} className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg text-xs font-mono text-slate-300">
                          <FileText size={12} className="text-cyan-400" />
                          <span className="truncate max-w-[180px]">{doc}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveDocumentFromForm(doc)}
                            className="p-0.5 hover:bg-slate-800 rounded text-slate-500 hover:text-rose-400"
                            title="Remove attachment"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Add Document Row */}
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-900">
                    <input
                      type="text"
                      placeholder="Enter document name e.g. Licence_CLRA_2026.pdf or PAN_Card.pdf"
                      value={newDocInput}
                      onChange={(e) => setNewDocInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddDocumentToForm(); } }}
                      className="flex-1 bg-slate-900 border border-slate-800 text-slate-300 text-xs px-3 py-1.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-cyan-500 font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleAddDocumentToForm}
                      className="bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-800 font-semibold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all"
                    >
                      <Plus size={13} />
                      Attach File
                    </button>
                  </div>
                </div>
              </div>

              {/* Form Buttons */}
              <div className="pt-4 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="bg-slate-950 hover:bg-slate-800 text-slate-400 font-bold text-xs py-2 px-4 rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 px-5 rounded-xl shadow-lg transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 size={14} />
                  Apply Contractor Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: View Full Contractor Details */}
      {showViewModal && selectedContractor && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden my-8">
            {/* Header */}
            <div className="h-14 bg-slate-950 border-b border-slate-800 px-6 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Building size={16} className="text-emerald-400" />
                <span className="text-xs font-mono bg-emerald-500/10 text-emerald-400 py-0.5 px-2 rounded-md font-bold">
                  {selectedContractor.code}
                </span>
                <h3 className="text-sm font-bold text-slate-200">
                  {selectedContractor.name}
                </h3>
              </div>
              <button onClick={() => setShowViewModal(false)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-500">
                <X size={16} />
              </button>
            </div>

            {/* Content workspace */}
            <div className="p-6 space-y-6 max-h-[calc(100vh-200px)] overflow-y-auto">
              
              {/* Top Banner stats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl">
                  <span className="block text-[10px] font-mono text-slate-500 uppercase">Compliance Score</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-2xl font-black text-emerald-400 font-mono">
                      {selectedContractor.complianceRate}%
                    </span>
                    <span className="text-xs text-slate-400">Statutory Matched</span>
                  </div>
                </div>
                <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl">
                  <span className="block text-[10px] font-mono text-slate-500 uppercase">Corporate Registration</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-base font-bold text-slate-200 font-sans">
                      {selectedContractor.status}
                    </span>
                  </div>
                </div>
                <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl">
                  <span className="block text-[10px] font-mono text-slate-500 uppercase">Unit Rate Tariff</span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-lg font-black text-indigo-400 font-mono">
                      ₹{(selectedContractor.unitRate || 400).toLocaleString()}
                    </span>
                    <span className="text-xs text-slate-500">per Hour (NMR)</span>
                  </div>
                </div>
              </div>

              {/* Specific Field Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                
                {/* Left side: basic data */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 border-b border-slate-850 pb-1.5">
                    Corporate Credentials
                  </h4>
                  
                  <div className="grid grid-cols-2 gap-4 text-xs font-sans">
                    <div>
                      <span className="block text-[10px] text-slate-500 font-mono uppercase">PAN Registration Code</span>
                      <span className="font-semibold text-slate-200 font-mono">{selectedContractor.pan || 'Not Filled'}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500 font-mono uppercase">GSTIN Code Identifier</span>
                      <span className="font-semibold text-slate-200 font-mono">{selectedContractor.gst || 'Not Filled'}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500 font-mono uppercase">EPF Code No.</span>
                      <span className="font-semibold text-emerald-400 font-mono block">{selectedContractor.epfCode || 'Not Specified'}</span>
                      {selectedContractor.epfScope && (
                        <span className="text-[10px] text-slate-400 block font-sans">Scope: {selectedContractor.epfScope}</span>
                      )}
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500 font-mono uppercase">ESIC Code No.</span>
                      <span className="font-semibold text-indigo-400 font-mono block">{selectedContractor.esicCode || 'Not Specified'}</span>
                      {selectedContractor.esicScope && (
                        <span className="text-[10px] text-slate-400 block font-sans">Scope: {selectedContractor.esicScope}</span>
                      )}
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500 font-mono uppercase">Active Site Assignment</span>
                      <span className="font-semibold text-slate-200 block">{selectedContractor.projectName}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500 font-mono uppercase">Departmental Payroll</span>
                      <span className="font-semibold text-slate-200">{selectedContractor.departmental || 'No'}</span>
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-slate-850 pt-3">
                    <h5 className="text-[10px] uppercase text-slate-500 font-mono tracking-wider">Contact Profiles</h5>
                    <div className="flex flex-col gap-1 text-xs">
                      <div className="flex items-center gap-2 text-slate-300">
                        <Phone size={13} className="text-slate-500 shrink-0" />
                        <span>{selectedContractor.mobile || '+91 - Not Specified'}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-300">
                        <Mail size={13} className="text-slate-500 shrink-0" />
                        <span>{selectedContractor.email || 'corporate@vendor.in'}</span>
                      </div>
                      <div className="flex items-start gap-2 text-slate-400 text-[11px] mt-1 bg-slate-950 p-2 border border-slate-850 rounded">
                        <span className="text-[9px] uppercase font-mono text-slate-600 block shrink-0 mt-0.5">HQ Addr:</span>
                        <span>{selectedContractor.address || 'Corporate headquarters address coordinates not mapped.'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Labour License Card */}
                  <div className="bg-slate-950 p-3.5 border border-slate-850 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                      <div className="flex items-center gap-2">
                        <FileText size={14} className="text-emerald-400" />
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-200">Labour License (CLRA)</span>
                      </div>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                        selectedContractor.labourLicenseStatus === 'Valid' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' :
                        selectedContractor.labourLicenseStatus === 'Pending Renewal' ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20' :
                        selectedContractor.labourLicenseStatus === 'Expired' ? 'bg-rose-500/15 text-rose-400 border border-rose-500/20' :
                        'bg-slate-800 text-slate-400'
                      }`}>
                        {selectedContractor.labourLicenseStatus || 'Valid'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="block text-[9px] text-slate-500 font-mono uppercase">License Number</span>
                        <span className="font-mono font-bold text-emerald-400">{selectedContractor.labourLicenseNumber || 'Not Specified'}</span>
                      </div>
                      <div>
                        <span className="block text-[9px] text-slate-500 font-mono uppercase">CLRA Worker Capacity</span>
                        <span className="font-bold text-slate-200">{selectedContractor.labourLicenseCapacity ? `${selectedContractor.labourLicenseCapacity} Workers` : 'N/A'}</span>
                      </div>
                      <div>
                        <span className="block text-[9px] text-slate-500 font-mono uppercase">Expiry Date</span>
                        <span className="font-mono text-slate-300">{selectedContractor.labourLicenseValidity || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="block text-[9px] text-slate-500 font-mono uppercase">Licensing Authority</span>
                        <span className="text-slate-300 truncate block" title={selectedContractor.labourLicenseAuthority}>{selectedContractor.labourLicenseAuthority || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right side: labor compliance profile */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 border-b border-slate-850 pb-1.5">
                    Statutory Compliance Status
                  </h4>

                  <div className="space-y-2.5">
                    <span className="block text-[10px] text-slate-500 font-mono uppercase tracking-wider">Applicable Acts Matrix</span>
                    
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center gap-2 bg-slate-950/80 p-2 rounded-lg border border-slate-850">
                        {(selectedContractor.epfApplicable ?? selectedContractor.epfRegistered) ? (
                          <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                        ) : (
                          <ShieldAlert size={14} className="text-rose-400 shrink-0" />
                        )}
                        <span className="font-semibold truncate">EPF Act, 1952</span>
                      </div>
                      
                      <div className="flex items-center gap-2 bg-slate-950/80 p-2 rounded-lg border border-slate-850">
                        {(selectedContractor.esicApplicable ?? selectedContractor.esicRegistered) ? (
                          <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                        ) : (
                          <ShieldAlert size={14} className="text-rose-400 shrink-0" />
                        )}
                        <span className="font-semibold truncate">ESIC Act, 1948</span>
                      </div>

                      <div className="flex items-center gap-2 bg-slate-950/80 p-2 rounded-lg border border-slate-850">
                        {(selectedContractor.minWagesApplicable ?? true) ? (
                          <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                        ) : (
                          <ShieldAlert size={14} className="text-rose-400 shrink-0" />
                        )}
                        <span className="font-semibold truncate">Minimum Wages</span>
                      </div>

                      <div className="flex items-center gap-2 bg-slate-950/80 p-2 rounded-lg border border-slate-850">
                        {(selectedContractor.paymentOfWagesApplicable ?? true) ? (
                          <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                        ) : (
                          <ShieldAlert size={14} className="text-rose-400 shrink-0" />
                        )}
                        <span className="font-semibold truncate">Pay of Wages</span>
                      </div>

                      <div className="flex items-center gap-2 bg-slate-950/80 p-2 rounded-lg border border-slate-850">
                        {(selectedContractor.bonusApplicable ?? true) ? (
                          <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                        ) : (
                          <ShieldAlert size={14} className="text-rose-400 shrink-0" />
                        )}
                        <span className="font-semibold truncate">Bonus Act, 1965</span>
                      </div>

                      <div className="flex items-center gap-2 bg-slate-950/80 p-2 rounded-lg border border-slate-850">
                        {(selectedContractor.bocwApplicable ?? true) ? (
                          <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                        ) : (
                          <ShieldAlert size={14} className="text-rose-400 shrink-0" />
                        )}
                        <span className="font-semibold truncate">BOCW Act</span>
                      </div>

                      <div className="flex items-center gap-2 bg-slate-950/80 p-2 rounded-lg border border-slate-850">
                        {(selectedContractor.clraApplicable ?? true) ? (
                          <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                        ) : (
                          <ShieldAlert size={14} className="text-rose-400 shrink-0" />
                        )}
                        <span className="font-semibold truncate">CLRA Act, 1970</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t border-slate-850 pt-3 text-xs font-sans">
                    <div>
                      <span className="block text-[10px] text-slate-500 font-mono uppercase">Allocated Work Scope</span>
                      <span className="text-slate-300 block leading-relaxed line-clamp-2" title={selectedContractor.scope}>
                        {selectedContractor.scope || 'No physical work packages outlined.'}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500 font-mono uppercase">Tenure Duration</span>
                      <span className="text-slate-300 font-semibold block">{selectedContractor.startDate || 'N/A'}</span>
                      <span className="text-[10px] text-slate-500">to {selectedContractor.endDate || 'N/A'}</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Documents and Statutory PDFs list */}
              <div className="border-t border-slate-800 pt-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                  Statutory Attachments ({selectedContractor.documents?.length || 0})
                </h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {selectedContractor.documents && selectedContractor.documents.length > 0 ? (
                    selectedContractor.documents.map((doc, idx) => (
                      <div key={idx} className="bg-slate-950 p-3 rounded-xl border border-slate-850 flex items-center justify-between group">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText size={16} className="text-emerald-400 shrink-0" />
                          <span className="text-xs font-semibold text-slate-300 truncate font-mono">
                            {doc}
                          </span>
                        </div>
                        <button
                          onClick={() => triggerToast('success', `Simulating statutory download of PDF artifact '${doc}'...`)}
                          className="text-[10px] text-emerald-400 font-mono bg-emerald-500/10 hover:bg-emerald-500 hover:text-white px-2 py-1 rounded transition-colors font-bold cursor-pointer"
                        >
                          Download
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="sm:col-span-2 text-center py-6 text-slate-500 text-xs bg-slate-950 border border-slate-850 border-dashed rounded-xl">
                      No statutory audit receipts, license files, or PAN/GST certificates uploaded.
                    </div>
                  )}
                </div>
              </div>

              {/* Multi-Registration Scopes & EPF Entries for this Vendor Code */}
              {(() => {
                const relatedEntries = contractors.filter(c => c.code.trim().toUpperCase() === selectedContractor.code.trim().toUpperCase());
                return (
                  <div className="border-t border-slate-800 pt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Layers size={16} className="text-indigo-400 shrink-0" />
                        <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                          Multi-Registration Entries ({relatedEntries.length}) — Vendor Code {selectedContractor.code}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const target = selectedContractor;
                          setShowViewModal(false);
                          setSelectedContractor(null);
                          handleAddMultiEntryForVendor(target);
                        }}
                        className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
                      >
                        <Plus size={13} />
                        <span>Add Entry for Vendor {selectedContractor.code}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2 max-h-56 overflow-y-auto pr-1">
                      {relatedEntries.map((rel, idx) => {
                        const isCurrent = (rel.id && selectedContractor.id) ? (rel.id === selectedContractor.id) : (rel === selectedContractor);
                        return (
                          <div
                            key={`rel-entry-${rel.id || idx}`}
                            className={`p-3 rounded-xl border text-xs flex items-center justify-between transition-all ${
                              isCurrent
                                ? 'bg-indigo-950/60 border-indigo-500/50 shadow-inner'
                                : 'bg-slate-950 border-slate-800/80 hover:border-slate-700'
                            }`}
                          >
                            <div className="space-y-1 min-w-0 pr-3">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-200 text-xs">{rel.projectName || 'Default Project'}</span>
                                {isCurrent ? (
                                  <span className="text-[9px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-1.5 py-0.2 rounded font-bold">Current Entry</span>
                                ) : (
                                  <span className="text-[9px] font-mono bg-slate-800 text-slate-400 px-1.5 py-0.2 rounded">Entry #{idx + 1}</span>
                                )}
                              </div>
                              {rel.scope && <p className="text-[11px] text-slate-400 truncate">{rel.scope}</p>}
                              <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono text-slate-500">
                                <span>EPF Code: <strong className="text-emerald-400">{rel.epfCode || 'N/A'}</strong> {rel.epfScope ? `(${rel.epfScope})` : ''}</span>
                                <span>ESIC Code: <strong className="text-indigo-400">{rel.esicCode || 'N/A'}</strong></span>
                              </div>
                            </div>
                            {!isCurrent && (
                              <button
                                type="button"
                                onClick={() => setSelectedContractor(rel)}
                                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[10px] font-mono font-bold transition-colors shrink-0 cursor-pointer"
                              >
                                View Entry
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Footer */}
            <div className="h-14 bg-slate-950 border-t border-slate-800 px-6 flex items-center justify-end">
              <button
                onClick={() => setShowViewModal(false)}
                className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold text-xs py-2 px-5 rounded-xl cursor-pointer"
              >
                Close Ledger Card
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 4: Bulk CSV Import */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="h-14 bg-slate-950 border-b border-slate-800 px-6 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <Upload size={16} className="text-emerald-400" />
                Statutory Bulk Import (Contractor Master)
              </h3>
              <button onClick={() => setShowBulkModal(false)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-500">
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              
              {/* Drag & Drop Canvas */}
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                  dragActive 
                    ? 'border-emerald-500 bg-emerald-500/5' 
                    : uploadFile 
                      ? 'border-emerald-500/50 bg-slate-950/40' 
                      : 'border-slate-800 hover:border-slate-700 bg-slate-950/80'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".csv"
                  className="hidden"
                />

                <div className="flex flex-col items-center gap-3">
                  <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl">
                    <FileText size={28} className={uploadFile ? "text-emerald-400" : "text-slate-500"} />
                  </div>

                  {uploadFile ? (
                    <div>
                      <p className="text-xs font-bold text-emerald-400 font-mono truncate max-w-xs">{uploadFile.name}</p>
                      <p className="text-[10px] text-slate-500 font-mono mt-1">{(uploadFile.size / 1024).toFixed(1)} KB (CSV Format Matched)</p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs font-bold text-slate-300">Drag & drop your Contractor spreadsheet here</p>
                      <p className="text-[10px] text-slate-500 mt-1">or click to browse from local computer files (.csv only)</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Progress Bar */}
              {uploadProgress !== null && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-mono text-slate-400">
                    <span>Compiling rows & checking schema...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden border border-slate-850">
                    <div
                      className="bg-emerald-500 h-full transition-all duration-300 rounded-full"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Overwrite or Merge configurations */}
              <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl space-y-3">
                <h4 className="text-[10px] uppercase font-mono text-slate-500 tracking-wider">Ingestion Method Rule</h4>
                
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={overwriteExisting}
                    onChange={(e) => setOverwriteExisting(e.target.checked)}
                    className="rounded border-slate-800 bg-slate-900 text-emerald-500 focus:ring-0 focus:ring-offset-0 h-4.5 w-4.5 mt-0.5"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-200 block">Overwrite existing contractor records</span>
                    <span className="text-[10px] text-slate-500 block leading-relaxed mt-0.5">
                      Check this to flush the active local database and replace it completely with CSV spreadsheet entries. Otherwise, rows merge based on Vendor Code duplicates.
                    </span>
                  </div>
                </label>
              </div>

              {/* Footer action buttons */}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setUploadFile(null);
                    setUploadProgress(null);
                    setShowBulkModal(false);
                  }}
                  className="bg-slate-950 hover:bg-slate-800 text-slate-400 font-bold text-xs py-2 px-4 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!uploadFile || uploadProgress !== null}
                  onClick={handleExecuteUpload}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 px-5 rounded-xl shadow-lg transition-all disabled:opacity-20 disabled:hover:bg-emerald-600 cursor-pointer"
                >
                  Process Upload
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
