/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from 'react';
import {
  Plus, Edit2, Trash2, Eye, Download, Upload, AlertCircle, CheckCircle2,
  ChevronLeft, ChevronRight, Search, SlidersHorizontal, MapPin, Calendar, FileText, X
} from 'lucide-react';
import { Project } from '../types';

interface ProjectMasterViewProps {
  projects: Project[];
  setProjects: React.Dispatch<React.SetStateAction<Project[]>>;
  userRole: string;
}

export default function ProjectMasterView({ projects, setProjects, userRole }: ProjectMasterViewProps) {
  // Navigation & Table view states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterState, setFilterState] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterType, setFilterType] = useState('All'); // Central/State
  
  const [sortField, setSortField] = useState<keyof Project>('projectCode');
  const [sortAsc, setSortAsc] = useState(true);
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Modal Dialog states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);

  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Bulk upload states
  const [dragActive, setDragActive] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [overwriteExisting, setOverwriteExisting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form input states
  const [formInputs, setFormInputs] = useState<Omit<Project, 'attachments'>>({
    projectCode: '',
    projectName: '',
    projectDetails: '',
    projectAddress: '',
    geoLocation: '',
    state: '',
    district: '',
    latitude: 0,
    longitude: 0,
    principalEmployer: '',
    primaryContractor: '',
    projectManager: '',
    projectStartDate: '',
    projectEndDate: '',
    mechanicalCompletionDate: '',
    commissioningCertificateDate: '',
    finalExitDate: '',
    centralState: 'State',
    status: 'Active',
    category: '',
    areaCode: ''
  });

  // Unique list of states for filter dropdown
  const stateOptions = useMemo(() => {
    return Array.from(new Set(projects.map(p => p.state)));
  }, [projects]);

  // Show Toast Alert helper
  const triggerToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Sorting Handler
  const handleSort = (field: keyof Project) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  // Filter, Search & Sort Computation
  const processedProjects = useMemo(() => {
    let result = [...projects];

    // 1. Text Search
    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      result = result.filter(p => 
        p.projectCode.toLowerCase().includes(query) ||
        p.projectName.toLowerCase().includes(query) ||
        p.projectManager.toLowerCase().includes(query) ||
        p.principalEmployer.toLowerCase().includes(query) ||
        p.primaryContractor.toLowerCase().includes(query) ||
        p.district.toLowerCase().includes(query)
      );
    }

    // 2. State Filter
    if (filterState !== 'All') {
      result = result.filter(p => p.state === filterState);
    }

    // 3. Status Filter
    if (filterStatus !== 'All') {
      result = result.filter(p => p.status === filterStatus);
    }

    // 4. Central/State Filter
    if (filterType !== 'All') {
      result = result.filter(p => p.centralState === filterType);
    }

    // 5. Apply Sorting
    result.sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];

      if (typeof valA === 'string' && typeof valB === 'string') {
        return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortAsc ? valA - valB : valB - valA;
      }
      return 0;
    });

    return result;
  }, [projects, searchQuery, filterState, filterStatus, filterType, sortField, sortAsc]);

  // Pagination bounds
  const totalPages = Math.ceil(processedProjects.length / itemsPerPage) || 1;
  const paginatedProjects = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return processedProjects.slice(startIndex, startIndex + itemsPerPage);
  }, [processedProjects, currentPage]);

  // Download CSV template
  const handleDownloadTemplate = () => {
    const headers = [
      'Project Code', 'Project Name', 'Project Details', 'Project Address',
      'Geo Location', 'State', 'District', 'Latitude', 'Longitude',
      'Principal Employer', 'Primary Contractor', 'Project Manager',
      'Project Start Date', 'Project End Date', 'Mechanical Completion Date',
      'Commissioning Certificate Date', 'Final Exit Date', 'Central/State', 'Status'
    ];
    const mockRow = [
      'PRJ-2026-999', 'Smart City IT Corridor', 'Advanced fiber grid and security control centers',
      'Infopark Sector 1', '10.015, 76.341', 'Kerala', 'Kochi', '10.015', '76.341',
      'Kerala Infrastructure Development Corp', 'Adani Constructions', 'George Joseph',
      '2026-08-01', '2028-12-31', '2027-10-15', '2028-02-28', '2028-06-30', 'State', 'Active'
    ];
    
    const formatCell = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const formattedHeaders = headers.map(formatCell).join(',');
    const formattedRow = mockRow.map(formatCell).join(',');
    const csvContent = "\uFEFF" + [formattedHeaders, formattedRow].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "Project_Master_Template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerToast('success', 'Project Master template CSV exported successfully.');
  };

  // Create Project Submission
  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formInputs.projectCode || !formInputs.projectName) {
      triggerToast('error', 'Project Code and Project Name are required.');
      return;
    }

    // Check duplicate code
    if (projects.some(p => p.projectCode === formInputs.projectCode)) {
      triggerToast('error', 'Duplicate Project Code: A project with this code already exists.');
      return;
    }

    const newProject: Project = {
      ...formInputs,
      // If State, we must clear category and areaCode to obey the rule "no category and area asked for state"
      category: formInputs.centralState === 'Central' ? formInputs.category : undefined,
      areaCode: formInputs.centralState === 'Central' ? formInputs.areaCode : undefined,
      attachments: []
    };

    setProjects(prev => [newProject, ...prev]);
    setShowAddModal(false);
    triggerToast('success', `Project ${formInputs.projectName} successfully saved.`);
    
    // Reset form
    setFormInputs({
      projectCode: '',
      projectName: '',
      projectDetails: '',
      projectAddress: '',
      geoLocation: '',
      state: '',
      district: '',
      latitude: 0,
      longitude: 0,
      principalEmployer: '',
      primaryContractor: '',
      projectManager: '',
      projectStartDate: '',
      projectEndDate: '',
      mechanicalCompletionDate: '',
      commissioningCertificateDate: '',
      finalExitDate: '',
      centralState: 'State',
      status: 'Active',
      category: '',
      areaCode: ''
    });
  };

  // Edit Project pre-fill & submit
  const handleOpenEdit = (project: Project) => {
    setSelectedProject(project);
    setFormInputs({
      projectCode: project.projectCode,
      projectName: project.projectName,
      projectDetails: project.projectDetails,
      projectAddress: project.projectAddress,
      geoLocation: project.geoLocation,
      state: project.state,
      district: project.district,
      latitude: project.latitude,
      longitude: project.longitude,
      principalEmployer: project.principalEmployer,
      primaryContractor: project.primaryContractor,
      projectManager: project.projectManager,
      projectStartDate: project.projectStartDate,
      projectEndDate: project.projectEndDate,
      mechanicalCompletionDate: project.mechanicalCompletionDate || '',
      commissioningCertificateDate: project.commissioningCertificateDate || '',
      finalExitDate: project.finalExitDate || '',
      centralState: project.centralState,
      status: project.status,
      category: project.category || '',
      areaCode: project.areaCode || ''
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;

    setProjects(prev => prev.map(p => {
      if (p.projectCode === selectedProject.projectCode) {
        return {
          ...p,
          ...formInputs,
          category: formInputs.centralState === 'Central' ? formInputs.category : undefined,
          areaCode: formInputs.centralState === 'Central' ? formInputs.areaCode : undefined
        };
      }
      return p;
    }));

    setShowEditModal(false);
    triggerToast('success', `Project adjustments for ${formInputs.projectName} updated successfully.`);
  };

  // Delete project
  const handleDeleteProject = (code: string, name: string) => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Permission denied: Read Only users cannot delete projects.');
      return;
    }
    if (window.confirm(`Are you sure you want to delete Project: ${name} (${code})? This is non-reversible.`)) {
      setProjects(prev => prev.filter(p => p.projectCode !== code));
      triggerToast('success', `Deleted project reference ${code} from project ledger.`);
    }
  };

  // View Modal Trigger
  const handleOpenView = (project: Project) => {
    setSelectedProject(project);
    setShowViewModal(true);
  };

  // Bulk upload drag & drop handlers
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

  // Execute Bulk Upload Process (with Overwrite option)
  const handleExecuteUpload = () => {
    if (!uploadFile) return;
    setUploadProgress(10);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) return;
      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
      const uploadedRows: Project[] = [];

      if (lines.length > 1) {
        for (let i = 1; i < lines.length; i++) {
          const cols = parseCSVLine(lines[i]);
          if (cols.length >= 2 && cols[0] && cols[1]) {
            uploadedRows.push({
              projectCode: cols[0],
              projectName: cols[1],
              projectDetails: cols[2] || '',
              projectAddress: cols[3] || '',
              geoLocation: cols[4] || '',
              state: cols[5] || '',
              district: cols[6] || '',
              latitude: parseFloat(cols[7]) || 0,
              longitude: parseFloat(cols[8]) || 0,
              principalEmployer: cols[9] || '',
              primaryContractor: cols[10] || '',
              projectManager: cols[11] || '',
              projectStartDate: cols[12] || '',
              projectEndDate: cols[13] || '',
              mechanicalCompletionDate: cols[14] || undefined,
              commissioningCertificateDate: cols[15] || undefined,
              finalExitDate: cols[16] || undefined,
              centralState: (cols[17] as any) || 'State',
              status: (cols[18] as any) || 'Active',
              category: cols[19] || undefined,
              areaCode: cols[20] || undefined,
              attachments: []
            });
          }
        }
      }

      setUploadProgress(100);
      setTimeout(() => {
        if (overwriteExisting) {
          setProjects(uploadedRows);
          triggerToast('success', `Bulk Upload Success: ${uploadedRows.length} project records overwritten from CSV.`);
        } else {
          setProjects(prev => {
            const existingCodes = new Set(prev.map(p => p.projectCode));
            const filteredNew = uploadedRows.filter(u => !existingCodes.has(u.projectCode));
            return [...filteredNew, ...prev];
          });
          triggerToast('success', `Bulk Upload Success: Imported ${uploadedRows.length} project records from CSV.`);
        }

        setUploadFile(null);
        setUploadProgress(null);
        setShowBulkModal(false);
      }, 300);
    };
    reader.readAsText(uploadFile);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-950 text-slate-100 font-sans space-y-6">
      
      {/* Toast Alert Widget */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 p-4 rounded-xl border shadow-2xl animate-bounce-slow ${
          toast.type === 'success' 
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
            : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
        }`}>
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span className="text-xs font-semibold">{toast.message}</span>
        </div>
      )}

      {/* Head section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-100">
            Project Master Directory
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Module 1: Complete registry of primary infrastructure projects, coordinates, managers, and attachments.
          </p>
        </div>

        {/* Header CRUD Buttons */}
        <div className="flex flex-wrap gap-2">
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
                triggerToast('error', 'Read Only users cannot bulk upload.');
                return;
              }
              setShowBulkModal(true);
            }}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer"
          >
            <Upload size={14} />
            Bulk Import
          </button>
          <button
            onClick={() => {
              if (userRole === 'Read Only User') {
                triggerToast('error', 'Read Only users cannot add projects.');
                return;
              }
              setShowAddModal(true);
            }}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-lg transition-all cursor-pointer"
          >
            <Plus size={14} />
            New Project
          </button>
        </div>
      </div>

      {/* Advanced Filters and Search Box */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col md:flex-row gap-4 items-center justify-between">
        
        {/* Real-time search query input */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search code, manager, employer, site..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-1.5 text-xs font-sans"
          />
        </div>

        {/* Dropdown filters */}
        <div className="flex flex-wrap gap-2 w-full md:w-auto justify-end">
          
          <select
            value={filterState}
            onChange={(e) => setFilterState(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-400 py-1.5 px-3 focus:outline-none"
          >
            <option value="All">All States</option>
            {stateOptions.map((state, idx) => (
              <option key={`pm-st-${state}-${idx}`} value={state}>{state}</option>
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
            <option value="Completed">Completed</option>
            <option value="Suspended">Suspended</option>
          </select>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-400 py-1.5 px-3 focus:outline-none"
          >
            <option value="All">Central & State</option>
            <option value="Central">Central</option>
            <option value="State">State</option>
          </select>
        </div>
      </div>

      {/* Main Interactive Table Grid */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-950 border-b border-slate-800 font-mono text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th onClick={() => handleSort('projectCode')} className="py-3 px-4 cursor-pointer hover:text-slate-200 transition-colors">
                  Code {sortField === 'projectCode' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('projectName')} className="py-3 px-4 cursor-pointer hover:text-slate-200 transition-colors">
                  Project Title {sortField === 'projectName' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('principalEmployer')} className="py-3 px-4 cursor-pointer hover:text-slate-200 transition-colors">
                  Principal Employer {sortField === 'principalEmployer' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th onClick={() => handleSort('projectManager')} className="py-3 px-4 cursor-pointer hover:text-slate-200 transition-colors">
                  Manager {sortField === 'projectManager' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th className="py-3 px-4">State & District</th>
                <th onClick={() => handleSort('projectStartDate')} className="py-3 px-4 cursor-pointer hover:text-slate-200 transition-colors">
                  Duration {sortField === 'projectStartDate' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th className="py-3 px-4">Central/State</th>
                <th onClick={() => handleSort('status')} className="py-3 px-4 cursor-pointer hover:text-slate-200 transition-colors">
                  Status {sortField === 'status' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {paginatedProjects.map((p, idx) => (
                <tr key={`pm-proj-${p.projectCode}-${idx}`} className="hover:bg-slate-850/40 transition-colors">
                  <td className="py-3.5 px-4 font-mono text-emerald-400 font-bold">
                    {p.projectCode}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-slate-200 block">{p.projectName}</span>
                    <span className="text-[10px] text-slate-500 block truncate max-w-xs mb-1.5">{p.projectDetails}</span>
                    
                    {/* Completion Milestone Dates with Color Coding (Light Green -> Medium Green -> Dark Green) */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[9px] font-mono">
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border ${
                          p.mechanicalCompletionDate
                            ? 'bg-lime-500/15 border-lime-500/35 text-lime-400 font-semibold'
                            : 'bg-slate-950/60 border-slate-800 text-slate-600'
                        }`}
                        title="Mechanical Completion Date (Light Green)"
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${p.mechanicalCompletionDate ? 'bg-lime-400' : 'bg-slate-700'}`} />
                        Mech: {p.mechanicalCompletionDate || 'N/A'}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border ${
                          p.commissioningCertificateDate
                            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-semibold'
                            : 'bg-slate-950/60 border-slate-800 text-slate-600'
                        }`}
                        title="Commissioning Certificate Date (Medium Green)"
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${p.commissioningCertificateDate ? 'bg-emerald-400' : 'bg-slate-700'}`} />
                        Comm: {p.commissioningCertificateDate || 'N/A'}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border ${
                          p.finalExitDate
                            ? 'bg-green-950/90 border-green-600/60 text-green-200 font-bold shadow-sm'
                            : 'bg-slate-950/60 border-slate-800 text-slate-600'
                        }`}
                        title="Final Exit Date (Dark Green)"
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${p.finalExitDate ? 'bg-green-400' : 'bg-slate-700'}`} />
                        Exit: {p.finalExitDate || 'N/A'}
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-sans text-slate-300">
                    {p.principalEmployer}
                  </td>
                  <td className="py-3.5 px-4 text-slate-300">
                    {p.projectManager}
                  </td>
                  <td className="py-3.5 px-4 text-slate-400">
                    <span>{p.state}</span>
                    <span className="text-[10px] text-slate-500 block">{p.district}</span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-400 font-mono text-[10px]">
                    <div>{p.projectStartDate}</div>
                    <div className="text-[9px] text-slate-600">to {p.projectEndDate}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${
                      p.centralState === 'Central' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-purple-500/10 text-purple-400'
                    }`}>
                      {p.centralState}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                      p.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                      p.status === 'Completed' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                      p.status === 'Pending' ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' :
                      'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}>
                      {p.status}
                    </span>
                  </td>
                  {/* Row actions view, edit, delete */}
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenView(p)}
                        className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                        title="View Full Ledger Data"
                      >
                        <Eye size={13} />
                      </button>
                      <button
                        onClick={() => handleOpenEdit(p)}
                        className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                        title="Edit Project Configuration"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => handleDeleteProject(p.projectCode, p.projectName)}
                        className="p-1.5 rounded-lg bg-slate-950 hover:bg-rose-500/10 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                        title="Delete Reference"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {processedProjects.length === 0 && (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-slate-500 text-xs font-sans">
                    No matching project master configurations located. Please check filter scopes.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        <div className="bg-slate-950/80 border-t border-slate-800 px-6 py-3.5 flex items-center justify-between text-xs font-mono">
          <div className="text-slate-500">
            Showing <span className="text-slate-300 font-bold">{processedProjects.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}</span> to <span className="text-slate-300 font-bold">{Math.min(currentPage * itemsPerPage, processedProjects.length)}</span> of <span className="text-slate-300 font-bold">{processedProjects.length}</span> ledgers
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200 disabled:opacity-30 disabled:hover:text-slate-400 transition-colors cursor-pointer"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="text-slate-400 px-2 font-bold text-xs">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200 disabled:opacity-30 disabled:hover:text-slate-400 transition-colors cursor-pointer"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>


      {/* Modal 1: Add Project Dialog */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
            <div className="h-14 bg-slate-950 border-b border-slate-800 px-6 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <Plus size={16} className="text-emerald-400" />
                Initialize Project Master Record
              </h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-500">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., PRJ-2026-015"
                    value={formInputs.projectCode}
                    onChange={(e) => setFormInputs({...formInputs, projectCode: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., Mumbai Tunnel Link Phase 2"
                    value={formInputs.projectName}
                    onChange={(e) => setFormInputs({...formInputs, projectName: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Details</label>
                  <textarea
                    rows={2}
                    placeholder="Brief scope of work, technical specifications, and general details"
                    value={formInputs.projectDetails}
                    onChange={(e) => setFormInputs({...formInputs, projectDetails: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Address</label>
                  <input
                    type="text"
                    placeholder="Physical execution site address"
                    value={formInputs.projectAddress}
                    onChange={(e) => setFormInputs({...formInputs, projectAddress: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">State</label>
                  <input
                    type="text"
                    placeholder="E.g., Maharashtra"
                    value={formInputs.state}
                    onChange={(e) => setFormInputs({...formInputs, state: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">District</label>
                  <input
                    type="text"
                    placeholder="E.g., Mumbai Suburban"
                    value={formInputs.district}
                    onChange={(e) => setFormInputs({...formInputs, district: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Latitude Coordinate</label>
                  <input
                    type="number"
                    step="0.0001"
                    placeholder="E.g., 19.0760"
                    value={formInputs.latitude || ''}
                    onChange={(e) => setFormInputs({...formInputs, latitude: parseFloat(e.target.value) || 0})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Longitude Coordinate</label>
                  <input
                    type="number"
                    step="0.0001"
                    placeholder="E.g., 72.8777"
                    value={formInputs.longitude || ''}
                    onChange={(e) => setFormInputs({...formInputs, longitude: parseFloat(e.target.value) || 0})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Principal Employer</label>
                  <input
                    type="text"
                    placeholder="Corporate owner or state dept"
                    value={formInputs.principalEmployer}
                    onChange={(e) => setFormInputs({...formInputs, principalEmployer: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Primary Contractor</label>
                  <input
                    type="text"
                    placeholder="Lead execution company"
                    value={formInputs.primaryContractor}
                    onChange={(e) => setFormInputs({...formInputs, primaryContractor: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Manager</label>
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={formInputs.projectManager}
                    onChange={(e) => setFormInputs({...formInputs, projectManager: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Central/State Jurisdiction</label>
                  <select
                    value={formInputs.centralState}
                    onChange={(e) => setFormInputs({...formInputs, centralState: e.target.value as 'Central' | 'State'})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  >
                    <option value="Central">Central Authority</option>
                    <option value="State">State Authority</option>
                  </select>
                </div>

                {formInputs.centralState === 'Central' && (
                  <>
                    <div>
                      <label className="block text-[10px] font-mono text-indigo-400 uppercase tracking-wider mb-1">Central Worker Category *</label>
                      <select
                        value={formInputs.category}
                        onChange={(e) => setFormInputs({...formInputs, category: e.target.value})}
                        className="block w-full rounded-lg bg-slate-950 border border-indigo-500/30 text-indigo-300 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 py-2 px-3 text-xs font-semibold"
                      >
                        <option value="">-- Select Category --</option>
                        <option value="Building / Construction">Building / Construction</option>
                        <option value="Agriculture">Agriculture</option>
                        <option value="Mining">Mining</option>
                        <option value="Stone Breaking & Stone Crushing">Stone Breaking & Stone Crushing</option>
                        <option value="Loading & Unloading">Loading & Unloading</option>
                        <option value="Non-Residential Construction">Non-Residential Construction</option>
                        <option value="All Schedule Employments">All Schedule Employments</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono text-indigo-400 uppercase tracking-wider mb-1">Central Area Code *</label>
                      <select
                        value={formInputs.areaCode}
                        onChange={(e) => setFormInputs({...formInputs, areaCode: e.target.value})}
                        className="block w-full rounded-lg bg-slate-950 border border-indigo-500/30 text-indigo-300 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 py-2 px-3 text-xs font-semibold"
                      >
                        <option value="">-- Select Area --</option>
                        <option value="Area A">Area A (Metros / Tier 1)</option>
                        <option value="Area B">Area B (Urban / Tier 2)</option>
                        <option value="Area C">Area C (Rural / Tier 3)</option>
                      </select>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Start Date</label>
                  <input
                    type="date"
                    value={formInputs.projectStartDate}
                    onChange={(e) => setFormInputs({...formInputs, projectStartDate: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project End Date</label>
                  <input
                    type="date"
                    value={formInputs.projectEndDate}
                    onChange={(e) => setFormInputs({...formInputs, projectEndDate: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                {/* Milestone Dates Section (Light Green to Dark Green Sequence) */}
                <div className="md:col-span-2 pt-3 border-t border-slate-800/80">
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-2 flex items-center gap-2">
                    <Calendar size={13} className="text-emerald-400" /> Key Completion Milestones (Light Green → Dark Green Exit)
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="p-2.5 rounded-xl bg-lime-500/5 border border-lime-500/20 space-y-1">
                      <label className="block text-[10px] font-mono text-lime-400 uppercase font-bold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-lime-400" /> Mech Completion
                      </label>
                      <input
                        type="date"
                        value={formInputs.mechanicalCompletionDate}
                        onChange={(e) => setFormInputs({...formInputs, mechanicalCompletionDate: e.target.value})}
                        className="block w-full rounded-lg bg-slate-950 border border-lime-500/30 text-slate-200 focus:outline-none focus:ring-1 focus:ring-lime-500 py-1.5 px-2.5 text-xs font-mono"
                      />
                    </div>

                    <div className="p-2.5 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-1">
                      <label className="block text-[10px] font-mono text-emerald-400 uppercase font-bold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Comm Certificate
                      </label>
                      <input
                        type="date"
                        value={formInputs.commissioningCertificateDate}
                        onChange={(e) => setFormInputs({...formInputs, commissioningCertificateDate: e.target.value})}
                        className="block w-full rounded-lg bg-slate-950 border border-emerald-500/30 text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-1.5 px-2.5 text-xs font-mono"
                      />
                    </div>

                    <div className="p-2.5 rounded-xl bg-green-950/40 border border-green-600/30 space-y-1">
                      <label className="block text-[10px] font-mono text-green-300 uppercase font-bold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-400" /> Final Exit Date
                      </label>
                      <input
                        type="date"
                        value={formInputs.finalExitDate}
                        onChange={(e) => setFormInputs({...formInputs, finalExitDate: e.target.value})}
                        className="block w-full rounded-lg bg-slate-950 border border-green-600/40 text-slate-200 focus:outline-none focus:ring-1 focus:ring-green-500 py-1.5 px-2.5 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Operational Status</label>
                  <select
                    value={formInputs.status}
                    onChange={(e) => setFormInputs({...formInputs, status: e.target.value as any})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  >
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                    <option value="Suspended">Suspended</option>
                  </select>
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
                  Save Project Master Ledger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* Modal 2: Edit Project Configuration */}
      {showEditModal && selectedProject && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
            <div className="h-14 bg-slate-950 border-b border-slate-800 px-6 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <Edit2 size={15} className="text-emerald-400" />
                Modify Project Ledger: {selectedProject.projectCode}
              </h3>
              <button onClick={() => setShowEditModal(false)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-500">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Code (Immutable)</label>
                  <input
                    type="text"
                    disabled
                    value={formInputs.projectCode}
                    className="block w-full rounded-lg bg-slate-950/50 border border-slate-850 text-slate-500 py-2 px-3 text-xs font-mono cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Name *</label>
                  <input
                    type="text"
                    required
                    value={formInputs.projectName}
                    onChange={(e) => setFormInputs({...formInputs, projectName: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Details</label>
                  <textarea
                    rows={2}
                    value={formInputs.projectDetails}
                    onChange={(e) => setFormInputs({...formInputs, projectDetails: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Address</label>
                  <input
                    type="text"
                    value={formInputs.projectAddress}
                    onChange={(e) => setFormInputs({...formInputs, projectAddress: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">State</label>
                  <input
                    type="text"
                    value={formInputs.state}
                    onChange={(e) => setFormInputs({...formInputs, state: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">District</label>
                  <input
                    type="text"
                    value={formInputs.district}
                    onChange={(e) => setFormInputs({...formInputs, district: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Principal Employer</label>
                  <input
                    type="text"
                    value={formInputs.principalEmployer}
                    onChange={(e) => setFormInputs({...formInputs, principalEmployer: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Primary Contractor</label>
                  <input
                    type="text"
                    value={formInputs.primaryContractor}
                    onChange={(e) => setFormInputs({...formInputs, primaryContractor: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Manager</label>
                  <input
                    type="text"
                    value={formInputs.projectManager}
                    onChange={(e) => setFormInputs({...formInputs, projectManager: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Central/State Jurisdiction</label>
                  <select
                    value={formInputs.centralState}
                    onChange={(e) => setFormInputs({...formInputs, centralState: e.target.value as any})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  >
                    <option value="Central">Central Authority</option>
                    <option value="State">State Authority</option>
                  </select>
                </div>

                {formInputs.centralState === 'Central' && (
                  <>
                    <div>
                      <label className="block text-[10px] font-mono text-indigo-400 uppercase tracking-wider mb-1">Central Worker Category *</label>
                      <select
                        value={formInputs.category}
                        onChange={(e) => setFormInputs({...formInputs, category: e.target.value})}
                        className="block w-full rounded-lg bg-slate-950 border border-indigo-500/30 text-indigo-300 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 py-2 px-3 text-xs font-semibold"
                      >
                        <option value="">-- Select Category --</option>
                        <option value="Building / Construction">Building / Construction</option>
                        <option value="Agriculture">Agriculture</option>
                        <option value="Mining">Mining</option>
                        <option value="Stone Breaking & Stone Crushing">Stone Breaking & Stone Crushing</option>
                        <option value="Loading & Unloading">Loading & Unloading</option>
                        <option value="Non-Residential Construction">Non-Residential Construction</option>
                        <option value="All Schedule Employments">All Schedule Employments</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono text-indigo-400 uppercase tracking-wider mb-1">Central Area Code *</label>
                      <select
                        value={formInputs.areaCode}
                        onChange={(e) => setFormInputs({...formInputs, areaCode: e.target.value})}
                        className="block w-full rounded-lg bg-slate-950 border border-indigo-500/30 text-indigo-300 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 py-2 px-3 text-xs font-semibold"
                      >
                        <option value="">-- Select Area --</option>
                        <option value="Area A">Area A (Metros / Tier 1)</option>
                        <option value="Area B">Area B (Urban / Tier 2)</option>
                        <option value="Area C">Area C (Rural / Tier 3)</option>
                      </select>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Start Date</label>
                  <input
                    type="date"
                    value={formInputs.projectStartDate}
                    onChange={(e) => setFormInputs({...formInputs, projectStartDate: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project End Date</label>
                  <input
                    type="date"
                    value={formInputs.projectEndDate}
                    onChange={(e) => setFormInputs({...formInputs, projectEndDate: e.target.value})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  />
                </div>

                {/* Milestone Dates Section (Light Green to Dark Green Sequence) */}
                <div className="md:col-span-2 pt-3 border-t border-slate-800/80">
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-2 flex items-center gap-2">
                    <Calendar size={13} className="text-emerald-400" /> Key Completion Milestones (Light Green → Dark Green Exit)
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="p-2.5 rounded-xl bg-lime-500/5 border border-lime-500/20 space-y-1">
                      <label className="block text-[10px] font-mono text-lime-400 uppercase font-bold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-lime-400" /> Mech Completion
                      </label>
                      <input
                        type="date"
                        value={formInputs.mechanicalCompletionDate}
                        onChange={(e) => setFormInputs({...formInputs, mechanicalCompletionDate: e.target.value})}
                        className="block w-full rounded-lg bg-slate-950 border border-lime-500/30 text-slate-200 focus:outline-none focus:ring-1 focus:ring-lime-500 py-1.5 px-2.5 text-xs font-mono"
                      />
                    </div>

                    <div className="p-2.5 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-1">
                      <label className="block text-[10px] font-mono text-emerald-400 uppercase font-bold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Comm Certificate
                      </label>
                      <input
                        type="date"
                        value={formInputs.commissioningCertificateDate}
                        onChange={(e) => setFormInputs({...formInputs, commissioningCertificateDate: e.target.value})}
                        className="block w-full rounded-lg bg-slate-950 border border-emerald-500/30 text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 py-1.5 px-2.5 text-xs font-mono"
                      />
                    </div>

                    <div className="p-2.5 rounded-xl bg-green-950/40 border border-green-600/30 space-y-1">
                      <label className="block text-[10px] font-mono text-green-300 uppercase font-bold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-400" /> Final Exit Date
                      </label>
                      <input
                        type="date"
                        value={formInputs.finalExitDate}
                        onChange={(e) => setFormInputs({...formInputs, finalExitDate: e.target.value})}
                        className="block w-full rounded-lg bg-slate-950 border border-green-600/40 text-slate-200 focus:outline-none focus:ring-1 focus:ring-green-500 py-1.5 px-2.5 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1">Project Operational Status</label>
                  <select
                    value={formInputs.status}
                    onChange={(e) => setFormInputs({...formInputs, status: e.target.value as any})}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 py-2 px-3 text-xs"
                  >
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>

              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="bg-slate-950 hover:bg-slate-800 text-slate-400 font-bold text-xs py-2 px-4 rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 px-4 rounded-xl shadow-lg transition-all"
                >
                  Commit Ledger Adjustments
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* Modal 3: View Full Ledger details */}
      {showViewModal && selectedProject && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
            <div className="h-14 bg-slate-950 border-b border-slate-800 px-6 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <Eye size={15} className="text-emerald-400" />
                Detailed Project Ledger: {selectedProject.projectCode}
              </h3>
              <button onClick={() => setShowViewModal(false)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-500">
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[calc(100vh-200px)] overflow-y-auto">
              <div>
                <span className="text-[10px] font-mono text-slate-500 uppercase">Project Title</span>
                <h4 className="text-lg font-bold text-slate-200">{selectedProject.projectName}</h4>
                <p className="text-xs text-slate-400 mt-1">{selectedProject.projectDetails}</p>
              </div>

              {/* Milestone Timeline Card (Light Green -> Medium Green -> Dark Green) */}
              <div className="bg-slate-950 border border-slate-800 p-4 rounded-2xl space-y-3 shadow-inner">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <span className="text-[10px] font-mono text-slate-400 uppercase font-bold tracking-wider flex items-center gap-2">
                    <Calendar size={13} className="text-emerald-400" /> Completion Milestones & Final Exit Schedule
                  </span>
                  <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded font-bold">
                    Light Green → Dark Green Flow
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-lime-500/10 border border-lime-500/30 text-lime-300 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase text-lime-400">
                      <span className="w-2 h-2 rounded-full bg-lime-400" />
                      1. Mechanical Completion
                    </div>
                    <p className="text-xs font-mono font-bold text-slate-100">
                      {selectedProject.mechanicalCompletionDate || 'Pending / Not Specified'}
                    </p>
                    <p className="text-[9px] text-slate-400">Light Green Initial Phase</p>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase text-emerald-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      2. Commissioning Certificate
                    </div>
                    <p className="text-xs font-mono font-bold text-slate-100">
                      {selectedProject.commissioningCertificateDate || 'Pending / Not Specified'}
                    </p>
                    <p className="text-[9px] text-slate-400">Medium Green Certification</p>
                  </div>

                  <div className="p-3 rounded-xl bg-green-950/90 border border-green-600/60 text-green-200 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase text-green-300">
                      <span className="w-2 h-2 rounded-full bg-green-400" />
                      3. Final Exit Date
                    </div>
                    <p className="text-xs font-mono font-bold text-slate-100">
                      {selectedProject.finalExitDate || 'Pending / Not Specified'}
                    </p>
                    <p className="text-[9px] text-slate-300">Dark Green Project Closure</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-800/80 pt-4">
                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Operational Status</span>
                  <div className="mt-1">
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                      selectedProject.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                    }`}>
                      {selectedProject.status}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Jurisdiction</span>
                  <p className="text-xs text-slate-300 font-semibold mt-0.5">{selectedProject.centralState} Authority</p>
                  {selectedProject.centralState === 'Central' && (
                    <div className="mt-2 p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg space-y-1">
                      <div>
                        <span className="text-[9px] font-mono text-slate-500 uppercase block">Central Category</span>
                        <span className="text-xs font-semibold text-indigo-300">{selectedProject.category || 'Not specified'}</span>
                      </div>
                      <div>
                        <span className="text-[9px] font-mono text-slate-500 uppercase block">Central Area Code</span>
                        <span className="text-xs font-semibold text-indigo-300">{selectedProject.areaCode || 'Not specified'}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Principal Employer</span>
                  <p className="text-xs text-slate-300 font-semibold mt-0.5">{selectedProject.principalEmployer}</p>
                </div>

                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Primary Contractor</span>
                  <p className="text-xs text-slate-300 font-semibold mt-0.5">{selectedProject.primaryContractor}</p>
                </div>

                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Project Manager</span>
                  <p className="text-xs text-slate-300 font-semibold mt-0.5">{selectedProject.projectManager}</p>
                </div>

                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Physical Address</span>
                  <p className="text-xs text-slate-300 font-semibold mt-0.5">{selectedProject.projectAddress}</p>
                </div>

                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">State & District</span>
                  <p className="text-xs text-slate-300 font-semibold mt-0.5">{selectedProject.state} ({selectedProject.district} Dist)</p>
                </div>

                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Coordinates</span>
                  <p className="text-xs text-emerald-400 font-mono mt-0.5">Lat: {selectedProject.latitude}, Lon: {selectedProject.longitude}</p>
                </div>

                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Contract Period</span>
                  <div className="flex items-center gap-1 text-xs text-slate-300 font-semibold mt-0.5">
                    <Calendar size={12} className="text-slate-500" />
                    <span>{selectedProject.projectStartDate} to {selectedProject.projectEndDate}</span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-mono text-slate-500 uppercase">Associated Documents ({selectedProject.attachments.length})</span>
                  <div className="mt-1 space-y-1">
                    {selectedProject.attachments.map((file, i) => (
                      <div key={i} className="flex items-center gap-1.5 text-[11px] text-emerald-400 hover:underline cursor-pointer">
                        <FileText size={11} />
                        <span>{file}</span>
                      </div>
                    ))}
                    {selectedProject.attachments.length === 0 && (
                      <span className="text-xs text-slate-600 block">No attachments uploaded</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowViewModal(false)}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 px-5 rounded-xl transition-all"
                >
                  Close Ledger Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}


      {/* Modal 4: Bulk Import Interface */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="h-14 bg-slate-950 border-b border-slate-800 px-6 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <Upload size={15} className="text-emerald-400" />
                Bulk Import Project Ledgers
              </h3>
              <button onClick={() => setShowBulkModal(false)} className="p-1 rounded-lg hover:bg-slate-800 text-slate-500">
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              
              {/* Option checkboxes (as specified!) */}
              <div className="flex items-center gap-2 bg-slate-950 p-3 rounded-lg border border-slate-800/80">
                <input
                  type="checkbox"
                  id="overwrite"
                  checked={overwriteExisting}
                  onChange={(e) => setOverwriteExisting(e.target.checked)}
                  className="h-4 w-4 rounded bg-slate-900 border-slate-800 text-emerald-600"
                />
                <div>
                  <label htmlFor="overwrite" className="text-xs font-bold text-slate-300 block cursor-pointer">
                    Overwrite Existing Ledgers
                  </label>
                  <span className="text-[10px] text-slate-500 block">
                    If checked, existing projects will be replaced during simulation.
                  </span>
                </div>
              </div>

              {/* Drag and Drop Area */}
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                  dragActive 
                    ? 'border-emerald-500 bg-emerald-500/5' 
                    : uploadFile 
                      ? 'border-emerald-500/50 bg-slate-950/60' 
                      : 'border-slate-800 bg-slate-950 hover:bg-slate-900/60'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".csv,.xlsx"
                  className="hidden"
                />

                {uploadFile ? (
                  <div className="space-y-2">
                    <FileText className="mx-auto h-8 w-8 text-emerald-400" />
                    <p className="text-xs font-bold text-slate-200">{uploadFile.name}</p>
                    <p className="text-[10px] text-slate-500 font-mono">{(uploadFile.size / 1024).toFixed(1)} KB - Ready for ingestion</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="mx-auto h-8 w-8 text-slate-500" />
                    <p className="text-xs text-slate-300 font-semibold">Drag & drop project master spreadsheet</p>
                    <p className="text-[10px] text-slate-600 font-mono">Supports CSV, XLS, XLSX formats</p>
                  </div>
                )}
              </div>

              {/* Upload Progress Bar (as specified in SRS Project module) */}
              {uploadProgress !== null && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">Ingesting Muster Sheet...</span>
                    <span className="text-emerald-400 font-bold">{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-400 h-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-800/80 flex justify-end gap-2 text-xs">
                <button
                  onClick={() => setShowBulkModal(false)}
                  className="bg-slate-950 hover:bg-slate-800 text-slate-400 font-bold py-2 px-4 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  disabled={!uploadFile}
                  onClick={handleExecuteUpload}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-4 rounded-xl disabled:opacity-30 shadow-lg"
                >
                  Ingest Records
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
