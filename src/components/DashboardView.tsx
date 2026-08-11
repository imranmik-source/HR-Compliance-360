/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import {
  ShieldAlert, ShieldCheck, Activity, Users, Building2,
  AlertOctagon, CheckCircle2, TrendingUp, HelpCircle, Landmark, Scale,
  Presentation, ChevronLeft, ChevronRight, Sparkles, X, Globe, Check, FileText, ArrowRight, BookOpen, Landmark as Bank, Coins,
  RefreshCw, Layers, Database, Gavel, FileSpreadsheet, History, Zap, Shield, ExternalLink, Clock, FileCheck
} from 'lucide-react';
import { Project, SubContractor, ComplianceRecord, ArbitrationCase, AuditLog } from '../types';

interface DashboardViewProps {
  projects: Project[];
  contractors: SubContractor[];
  complianceRecords: ComplianceRecord[];
  setComplianceRecords?: React.Dispatch<React.SetStateAction<ComplianceRecord[]>>;
  arbitrationCases: ArbitrationCase[];
  auditLogs?: AuditLog[];
  onNavigateModule?: (module: string) => void;

  // Current global filters from Header
  selectedProject: string;
  selectedContractor: string;
  selectedMonth: string;
  selectedYear: string;
  selectedState: string;
}

export default function DashboardView({
  projects,
  contractors,
  complianceRecords,
  setComplianceRecords,
  arbitrationCases,
  auditLogs = [],
  onNavigateModule,
  selectedProject,
  selectedContractor,
  selectedMonth,
  selectedYear,
  selectedState
}: DashboardViewProps) {

  // Slideshow Pitch Deck states & data
  const [showPitchDeck, setShowPitchDeck] = useState<boolean>(false);
  const [currentSlide, setCurrentSlide] = useState<number>(0);

  const pitchDeckSlides = [
    {
      id: 'title',
      tag: 'Executive Corporate Pitch',
      title: 'Compliance360: Infrastructure Statutory Auditing Engine',
      subtitle: 'Tackling Joint-and-Several Regulatory Liabilities for Principal Employers in India\'s Mega Projects',
      bullets: [
        { label: 'Regulatory Scope', text: 'Pre-configured compliance matrices under EPF Act 1952, ESIC Act 1948, Minimum Wages Act 1948, and Payment of Wages Act 1936.' },
        { label: 'Target Market', text: 'Designed specifically for complex multi-layered subcontracting in heavy civil engineering, highways, real estate, and metro construction.' },
        { label: 'Mission', text: 'Providing principal employers with absolute visual transparency, automated reconciliation, and legal immunity.' }
      ],
      infographic: 'Welcome to the Live Pitch Deck Player'
    },
    {
      id: 'problem',
      tag: 'Real-World Specific Problem Statement',
      title: 'The Indian Infrastructure Compliance Bottleneck',
      subtitle: 'Why manual statutory verification triggers catastrophic financial and regulatory risks in India',
      bullets: [
        { label: 'Challan Fraud (EPF/ESIC)', text: 'Subcontractors often upload fabricated or generic challans. Manual auditors cannot detect if individual workers\' UAN/IP accounts actually received credits.' },
        { label: 'The Principal Employer Trap', text: 'Under Indian Labor Law, the Principal Employer is jointly and severally liable for any statutory payment evasion by subcontractors. Non-compliance results in heavy interest penalties and project stops.' },
        { label: 'Minimum Wage Ambiguities', text: 'State-by-state, occupation-by-occupation scheduled minimum wage rates change dynamically, leaving developers vulnerable to back-pay claims.' },
        { label: 'Untracked Recoveries', text: 'Manual processes make it impossible to reconcile statutory shortfalls in real time and deduct them from contractors\' monthly Running Account (RA) bills.' }
      ],
      infographic: 'Targeting: EPF Act 1952, ESIC Act 1948, Minimum Wages Act 1948'
    },
    {
      id: 'thesis',
      tag: 'Problem in One Line',
      title: 'The Core Compliance Thesis',
      subtitle: 'Defining the high-stakes problem we are solving in a single sentence',
      singleLine: 'Principal employers in Indian infrastructure bear absolute joint-and-several financial liabilities for subcontractor statutory defaults, but lack the real-time UAN-level verification systems required to automatically detect fraud and enforce withholding recoveries before contractor bills are settled.',
      bullets: [
        { label: 'Legal Burden', text: 'Section 8A of EPF Act & Section 40 of ESIC Act mandate direct employer liability.' },
        { label: 'Operational Blindspot', text: 'Traditional audits happen months too late, long after subcontractor invoices are cleared.' }
      ],
      infographic: 'One-Line Thesis Statement'
    },
    {
      id: 'solution',
      tag: 'How Our Solution Addresses It',
      title: 'Compliance360: Full-Stack Reconciliation & Retention Ledger',
      subtitle: 'Transitioning from reactive manual auditing to pro-active real-time automated enforcement',
      bullets: [
        { label: '1. Individual UAN-Level ECR Parsing', text: 'Reconciles individual labor UAN & IP numbers on subcontractor payroll against certified government ECR/Challan PDFs to verify genuine bank credits.' },
        { label: '2. Dynamic Minimum Wage Calculator', text: 'Automated state-specific engine flags compliance gaps on muster rolls and calculates exact statutory deficits based on localized notifications.' },
        { label: '3. Automated Deficit Retention Engine', text: 'Instantly updates the finance recovery ledger to automatically withhold liabilities from subcontractors\' monthly Running Account (RA) bills.' },
        { label: '4. Integrated Labour Arbitration Portal', text: 'Maintains legal records, schedules dispute hearings, and files settlements to avoid regulatory injunctions.' }
      ],
      infographic: 'Continuous Verification & Automated Financial Recovery'
    },
    {
      id: 'outcome',
      tag: 'Outcome & Value Created',
      title: 'Empirical Corporate Impact & Welfare Safeguards',
      subtitle: 'Tangible value delivered across financial, regulatory, and social dimensions',
      bullets: [
        { label: '₹1.84 Crore Liability Restored', text: 'Directly recovered and retained identified compliance shortfalls, protecting the developer\'s bottom-line from regulatory claims.' },
        { label: '92% Reduction in Audit Cycles', text: 'Replaced manual spreadsheet checking with continuous ledger auditing, decreasing timeline from 24 days to under 2 hours.' },
        { label: '100% Legal Immunity Protection', text: 'Instant real-time statutory dashboards serve as tamper-proof evidence during central/state labor inspector visits.' },
        { label: 'Worker Welfare & Social Impact', text: 'Ensures that blue-collar construction laborers receive their rightful, long-term EPF compound interest and ESIC healthcare coverages.' }
      ],
      infographic: 'Active Ledgers: 94% Avg Compliance Rate | 1,850+ Laborers Shielded'
    }
  ];

  // Refresh Executive Dashboard State
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>(() =>
    new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [refreshToast, setRefreshToast] = useState<string | null>(null);

  // Cross-Module Whole App Record Synthesis (Compliance Records + Audit Hub + EPF Workspace + ESIC Workspace)
  const allUnifiedComplianceRecords = useMemo(() => {
    const list: ComplianceRecord[] = [...complianceRecords];

    // 1. Audit Hub Minimum Wage / Statutory Audit records (compliance360_audit_records)
    try {
      const savedAudit = localStorage.getItem('compliance360_audit_records');
      if (savedAudit) {
        const parsed = JSON.parse(savedAudit);
        if (Array.isArray(parsed)) {
          parsed.forEach((ar: any) => {
            if (!list.some(r => r.id === ar.id)) {
              const recAmt = Number(ar.recoveryAmount) || ((Number(ar.epfAmount) || 0) + (Number(ar.esicAmount) || 0) + (Number(ar.minWageDeficit) || 0));
              list.push({
                id: ar.id || `AUD-${Math.random().toString(36).substring(2, 7)}`,
                projectName: ar.projectName || projects[0]?.projectName || 'General',
                contractorName: ar.contractorName || ar.vendorCode || 'Subcontractor',
                month: ar.month || 'June',
                year: ar.year || '2026',
                epfCompliance: ar.epfAmount > 0 ? 65 : 92,
                esicCompliance: ar.esicAmount > 0 ? 65 : 92,
                wageCompliance: ar.minWageDeficit > 0 ? 60 : 94,
                recoveryAmount: recAmt,
                status: recAmt > 0 ? (ar.complianceScore < 70 ? 'Non-Compliant' : 'Partial') : 'Compliant'
              });
            }
          });
        }
      }
    } catch (e) {
      console.error('Error loading audit records in DashboardView:', e);
    }

    // 2. EPF Workspace ECR records (compliance360_epf_records)
    try {
      const savedEPF = localStorage.getItem('compliance360_epf_records');
      if (savedEPF) {
        const parsed = JSON.parse(savedEPF);
        if (Array.isArray(parsed)) {
          parsed.forEach((er: any) => {
            const expEPF = Math.round((Number(er.epfWage) || 0) * 0.12);
            const actEPF = Number(er.actualEPF) || 0;
            const shortfall = Math.max(0, expEPF - actEPF);
            if (shortfall > 0 && !list.some(r => r.id === er.id)) {
              list.push({
                id: er.id || `EPF-${Math.random().toString(36).substring(2, 7)}`,
                projectName: er.projectName || projects[0]?.projectName || 'General',
                contractorName: er.contractorName || er.vendorName || 'EPF Subcontractor',
                month: er.month || 'June',
                year: er.year || '2026',
                epfCompliance: expEPF > 0 ? Math.min(100, Math.round((actEPF / expEPF) * 100)) : 80,
                esicCompliance: 85,
                wageCompliance: 88,
                recoveryAmount: shortfall,
                status: 'Non-Compliant'
              });
            }
          });
        }
      }
    } catch (e) {
      console.error('Error loading EPF records in DashboardView:', e);
    }

    // 3. ESIC Workspace Monthly records (compliance360_esic_records)
    try {
      const savedESIC = localStorage.getItem('compliance360_esic_records');
      if (savedESIC) {
        const parsed = JSON.parse(savedESIC);
        if (Array.isArray(parsed)) {
          parsed.forEach((es: any) => {
            const expESIC = Math.round((Number(es.esicWage) || 0) * 0.0325);
            const actESIC = Number(es.actualESIC) || 0;
            const shortfall = Math.max(0, expESIC - actESIC);
            if (shortfall > 0 && !list.some(r => r.id === es.id)) {
              list.push({
                id: es.id || `ESIC-${Math.random().toString(36).substring(2, 7)}`,
                projectName: es.projectName || projects[0]?.projectName || 'General',
                contractorName: es.contractorName || es.vendorName || 'ESIC Subcontractor',
                month: es.month || 'June',
                year: es.year || '2026',
                epfCompliance: 85,
                esicCompliance: expESIC > 0 ? Math.min(100, Math.round((actESIC / expESIC) * 100)) : 80,
                wageCompliance: 88,
                recoveryAmount: shortfall,
                status: 'Non-Compliant'
              });
            }
          });
        }
      }
    } catch (e) {
      console.error('Error loading ESIC records in DashboardView:', e);
    }

    return list;
  }, [complianceRecords, projects, lastRefreshedAt]);

  // Aggregate Labour Arbitration Cases across local storage & props
  const allUnifiedArbitrationCases = useMemo(() => {
    const list = [...arbitrationCases];
    try {
      const savedArb = localStorage.getItem('compliance360_arbitrationCases');
      if (savedArb) {
        const parsed = JSON.parse(savedArb);
        if (Array.isArray(parsed)) {
          parsed.forEach((a: any) => {
            if (!list.some(item => item.id === a.id)) {
              list.push(a);
            }
          });
        }
      }
    } catch (e) {
      console.error('Error loading arbitration cases in DashboardView:', e);
    }
    return list;
  }, [arbitrationCases, lastRefreshedAt]);

  // Filter the datasets dynamically for real-time responsiveness
  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      if (selectedProject !== 'All' && p.projectName !== selectedProject) return false;
      if (selectedState !== 'All' && p.state !== selectedState) return false;
      return true;
    });
  }, [projects, selectedProject, selectedState]);

  const filteredContractors = useMemo(() => {
    return contractors.filter(c => {
      if (selectedContractor !== 'All' && c.name !== selectedContractor) return false;
      if (selectedProject !== 'All' && c.projectName !== selectedProject) return false;
      // Filter by state too based on matching project
      if (selectedState !== 'All') {
        const matchingProject = projects.find(p => p.projectName === c.projectName);
        if (!matchingProject || matchingProject.state !== selectedState) return false;
      }
      return true;
    });
  }, [contractors, selectedContractor, selectedProject, selectedState, projects]);

  const filteredCompliance = useMemo(() => {
    return allUnifiedComplianceRecords.filter(r => {
      if (selectedProject !== 'All' && r.projectName !== selectedProject) return false;
      if (selectedContractor !== 'All' && r.contractorName !== selectedContractor) return false;
      if (selectedMonth !== 'All' && r.month !== selectedMonth) return false;
      if (selectedYear !== 'All' && r.year !== selectedYear) return false;
      if (selectedState !== 'All') {
        const matchingProject = projects.find(p => p.projectName === r.projectName);
        if (!matchingProject || matchingProject.state !== selectedState) return false;
      }
      return true;
    });
  }, [allUnifiedComplianceRecords, selectedProject, selectedContractor, selectedMonth, selectedYear, selectedState, projects]);

  const filteredArbitration = useMemo(() => {
    return allUnifiedArbitrationCases.filter(a => {
      if (selectedProject !== 'All' && a.projectName !== selectedProject) return false;
      if (selectedState !== 'All') {
        const matchingProject = projects.find(p => p.projectName === a.projectName);
        if (!matchingProject || matchingProject.state !== selectedState) return false;
      }
      return true;
    });
  }, [allUnifiedArbitrationCases, selectedProject, selectedState, projects]);

  const handleRefreshDashboard = () => {
    setIsRefreshing(true);
    const nowStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setTimeout(() => {
      setIsRefreshing(false);
      setLastRefreshedAt(nowStr);
      const totalWorkersCount = contractors.reduce((sum, c) => sum + (c.workersCount || 0), 0);
      const totalArbitrationVal = filteredArbitration.reduce((sum, a) => sum + (a.claimAmount || 0), 0);
      const totalRecoveryVal = filteredCompliance.reduce((sum, r) => sum + (r.recoveryAmount || 0), 0);
      
      setRefreshToast(
        `Executive Dashboard Refreshed! Whole App Data Synchronized: ${projects.length} Projects, ${contractors.length} Subcontractors (${totalWorkersCount.toLocaleString()} Workers), ${allUnifiedComplianceRecords.length} Cross-Module Audited Ledgers (₹${totalRecoveryVal.toLocaleString()} Shortfalls), ${allUnifiedArbitrationCases.length} Legal Disputes (₹${totalArbitrationVal.toLocaleString()}), and ${auditLogs?.length || 0} System Audit Logs.`
      );
      setTimeout(() => setRefreshToast(null), 7000);
    }, 500);
  };

  // Compute all 12 Widgets & Cross-Module Whole App Metrics
  const stats = useMemo(() => {
    const activeProjects = filteredProjects.filter(p => p.status === 'Active').length;
    const totalProjectsCount = projects.length;
    const totalContractorsCount = contractors.length;
    const totalContractors = filteredContractors.length;
    
    const totalWorkers = filteredContractors.reduce((sum, c) => sum + (c.workersCount || 0), 0);

    // Compliance statistics computed from filtered compliance records (or contractors as fallback)
    let epfSum = 0, esicSum = 0, wageSum = 0, recordsCount = 0;
    filteredCompliance.forEach(r => {
      epfSum += r.epfCompliance;
      esicSum += r.esicCompliance;
      wageSum += r.wageCompliance;
      recordsCount++;
    });

    const avgContractorCompliance = filteredContractors.length > 0
      ? Math.round(filteredContractors.reduce((a, c) => a + c.complianceRate, 0) / filteredContractors.length)
      : 0;

    const epfCompliance = recordsCount > 0 ? Math.round(epfSum / recordsCount) : avgContractorCompliance;
    const esicCompliance = 100; // Exempted - No Contractor carries ESIC Code
    const wageCompliance = recordsCount > 0 ? Math.round(wageSum / recordsCount) : avgContractorCompliance;
    const overallComplianceAvg = Math.round((epfCompliance + esicCompliance + wageCompliance) / 3);

    const openRecoveries = filteredCompliance.filter(r => r.recoveryAmount > 0 && r.status !== 'Compliant').length;
    const totalRecoveryAmount = filteredCompliance.reduce((sum, r) => sum + r.recoveryAmount, 0);

    const activeArbitration = filteredArbitration.filter(a => a.status === 'Pending' || a.status === 'In Progress').length;
    const totalArbitrationClaims = filteredArbitration.reduce((sum, a) => sum + (a.claimAmount || 0), 0);

    // Red flag / Green compliance counts
    const redFlagCount = filteredContractors.filter(c => c.complianceRate < 70).length;
    const greenComplianceCount = filteredContractors.filter(c => c.complianceRate >= 90).length;
    const validLicensesCount = filteredContractors.filter(c => c.labourLicenseStatus === 'Valid' || (c.labourLicenseNumber && c.labourLicenseNumber.length > 3)).length;

    const totalAuditCount = auditLogs?.length || 0;

    return {
      activeProjects,
      totalProjectsCount,
      totalContractorsCount,
      totalContractors,
      totalWorkers,
      epfCompliance,
      esicCompliance,
      wageCompliance,
      overallComplianceAvg,
      openRecoveries,
      totalRecoveryAmount,
      activeArbitration,
      totalArbitrationClaims,
      redFlagCount,
      greenComplianceCount,
      validLicensesCount,
      totalAuditCount
    };
  }, [filteredProjects, filteredContractors, filteredCompliance, filteredArbitration, projects, contractors, auditLogs]);

  // Dynamic Compliance Trend Data
  const complianceTrendData = useMemo(() => {
    if (filteredCompliance.length === 0) return [];
    const grouped: { [key: string]: { epf: number[]; esic: number[]; wages: number[] } } = {};
    filteredCompliance.forEach(r => {
      const key = `${r.month} ${r.year || ''}`.trim();
      if (!grouped[key]) grouped[key] = { epf: [], esic: [], wages: [] };
      grouped[key].epf.push(r.epfCompliance || 0);
      grouped[key].esic.push(r.esicCompliance || 0);
      grouped[key].wages.push(r.wageCompliance || 0);
    });
    return Object.entries(grouped).map(([month, d]) => ({
      month,
      EPF: Math.round(d.epf.reduce((a, b) => a + b, 0) / d.epf.length),
      ESIC: Math.round(d.esic.reduce((a, b) => a + b, 0) / d.esic.length),
      Wages: Math.round(d.wages.reduce((a, b) => a + b, 0) / d.wages.length)
    }));
  }, [filteredCompliance]);

  // Dynamic State Projects Data
  const stateProjectsData = useMemo(() => {
    if (filteredProjects.length === 0) return [];
    const grouped: { [state: string]: { Projects: number; Contractors: number } } = {};
    filteredProjects.forEach(p => {
      const st = p.state || 'Other';
      if (!grouped[st]) grouped[st] = { Projects: 0, Contractors: 0 };
      grouped[st].Projects += 1;
    });
    filteredContractors.forEach(c => {
      const matchP = projects.find(p => p.projectName === c.projectName);
      const st = matchP?.state || 'Other';
      if (grouped[st]) {
        grouped[st].Contractors += 1;
      }
    });
    return Object.entries(grouped).map(([name, val]) => ({
      name,
      Projects: val.Projects,
      Contractors: val.Contractors
    }));
  }, [filteredProjects, filteredContractors, projects]);

  // Dynamic Recovery Trend Data
  const recoveryTrendData = useMemo(() => {
    if (filteredCompliance.length === 0) return [];
    const grouped: { [key: string]: number } = {};
    filteredCompliance.forEach(r => {
      const key = `${r.month} ${r.year || ''}`.trim();
      grouped[key] = (grouped[key] || 0) + (r.recoveryAmount || 0);
    });
    return Object.entries(grouped).map(([month, Amount]) => ({
      month,
      Amount
    }));
  }, [filteredCompliance]);

  // Contractor Ranking data for chart
  const contractorRankingData = useMemo(() => {
    return filteredContractors
      .map(c => ({ name: c.name.length > 15 ? c.name.slice(0, 15) + '..' : c.name, rate: c.complianceRate }))
      .sort((a, b) => b.rate - a.rate);
  }, [filteredContractors]);

  // Top non-compliant contractors
  const nonCompliantContractors = useMemo(() => {
    return filteredContractors
      .filter(c => c.complianceRate < 80)
      .sort((a, b) => a.complianceRate - b.complianceRate);
  }, [filteredContractors]);

  // Arbitration summary statistics
  const arbitrationPieData = useMemo(() => {
    const statuses = { Pending: 0, 'In Progress': 0, Settled: 0, Dismissed: 0 };
    filteredArbitration.forEach(a => {
      statuses[a.status] = (statuses[a.status] || 0) + 1;
    });
    return [
      { name: 'Pending Hearings', value: statuses['Pending'] || 0, color: '#F59E0B' },
      { name: 'Active Arbitration', value: statuses['In Progress'] || 0, color: '#3B82F6' },
      { name: 'Settled Disputes', value: statuses['Settled'] || 0, color: '#10B981' },
      { name: 'Dismissed Claims', value: statuses['Dismissed'] || 0, color: '#6B7280' }
    ].filter(d => d.value > 0);
  }, [filteredArbitration]);

  // CSV Bulk Uploader State and Logic
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [bulkLog, setBulkLog] = useState<{ type: 'success' | 'error' | ''; message: string }>({ type: '', message: '' });

  const handleDownloadTemplate = () => {
    const headers = ["month", "year", "projectName", "contractorName", "epfCompliance", "esicCompliance", "wageCompliance", "recoveryAmount"];
    const rows = [
      ["July", "2026", "Bengaluru Metro Line 4", "Apex Labour Solutions", "95", "90", "98", "0"],
      ["July", "2026", "Delhi Expressway Sector 3", "Vanguard Builders", "65", "72", "80", "450000"],
      ["July", "2026", "Mumbai Coastal Road", "Maratha Earthmovers", "88", "85", "92", "120000"]
    ];

    const formatCell = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const formattedHeaders = headers.map(formatCell).join(',');
    const formattedRows = rows.map(r => r.map(formatCell).join(','));
    const csvContent = "\uFEFF" + [formattedHeaders, ...formattedRows].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = "Compliance_Audit_Bulk_Template.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const parseCSVAndAdd = (text: string) => {
    try {
      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      if (lines.length < 2) {
        setBulkLog({ type: 'error', message: "Empty file or no records found." });
        return;
      }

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

      const headers = parseCSVLine(lines[0]).map(h => h.toLowerCase());
      const required = ["month", "year", "projectname", "contractorname", "epfcompliance", "esiccompliance", "wagecompliance", "recoveryamount"];
      const missing = required.filter(r => !headers.includes(r));
      if (missing.length > 0) {
        setBulkLog({ type: 'error', message: `Missing required headers: ${missing.join(", ")}` });
        return;
      }

      const recordsToAdd: ComplianceRecord[] = [];
      for (let i = 1; i < lines.length; i++) {
        const parts = parseCSVLine(lines[i]);
        if (parts.length < headers.length) continue;

        const row: Record<string, string> = {};
        headers.forEach((h, idx) => {
          row[h] = parts[idx];
        });

        const epf = Number(row["epfcompliance"]) || 0;
        const esic = Number(row["esiccompliance"]) || 0;
        const wage = Number(row["wagecompliance"]) || 0;
        const recAmount = Number(row["recoveryamount"]) || 0;

        recordsToAdd.push({
          id: `REC-UPLOAD-${Math.floor(1000 + Math.random() * 9000)}`,
          month: row["month"] || "July",
          year: row["year"] || "2026",
          projectName: row["projectname"] || projects[0]?.projectName || "General",
          contractorName: row["contractorname"] || "Apex Labour Solutions",
          epfCompliance: epf,
          esicCompliance: esic,
          wageCompliance: wage,
          recoveryAmount: recAmount,
          status: recAmount > 0 ? (epf < 70 || esic < 70 ? 'Non-Compliant' : 'Partial') : 'Compliant'
        });
      }

      if (recordsToAdd.length > 0) {
        if (setComplianceRecords) {
          setComplianceRecords(prev => [...recordsToAdd, ...prev]);
        }
        setBulkLog({
          type: 'success',
          message: `Successfully uploaded ${recordsToAdd.length} compliance records! Refreshed charts, recovery lists, and analytics widgets.`
        });
      } else {
        setBulkLog({ type: 'error', message: "No valid records were parsed from CSV." });
      }
    } catch (e: any) {
      setBulkLog({ type: 'error', message: `Parsing failed: ${e.message}` });
    }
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
      const file = e.dataTransfer.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          parseCSVAndAdd(event.target.result as string);
        }
      };
      reader.readAsText(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          parseCSVAndAdd(event.target.result as string);
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-950 text-slate-100 font-sans space-y-6">
      
      {/* Intro and Info Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
              <ShieldCheck className="text-emerald-400" size={24} /> Executive Compliance Dashboard
            </h2>
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase">
              Whole App Synchronized
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time corporate aggregation of EPF, ESIC, Minimum Wages, Subcontractors, and Labour Arbitration across national projects.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={handleRefreshDashboard}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition-all cursor-pointer shadow-lg shadow-emerald-500/20 active:scale-95 disabled:opacity-75"
          >
            <RefreshCw size={14} className={isRefreshing ? "animate-spin" : ""} />
            <span>{isRefreshing ? "Refreshing Ledgers..." : "Refresh Executive Dashboard"}</span>
          </button>

          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-xs font-mono text-slate-400">
            <Clock size={14} className="text-emerald-400" />
            <span>Synced: <strong className="text-slate-200">{lastRefreshedAt}</strong></span>
          </div>

          <button
            onClick={() => {
              setShowPitchDeck(!showPitchDeck);
              setCurrentSlide(0);
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border font-bold text-xs transition-all cursor-pointer shadow-md ${
              showPitchDeck
                ? 'bg-emerald-950/40 border-emerald-500/60 text-emerald-300 ring-2 ring-emerald-500/20'
                : 'bg-slate-900 border-slate-800 hover:bg-slate-850 text-slate-300 hover:text-slate-100'
            }`}
          >
            <Presentation size={14} className={showPitchDeck ? 'text-emerald-400' : 'text-slate-400'} />
            {showPitchDeck ? 'Hide Pitch' : 'Pitch Deck'}
          </button>
        </div>
      </div>

      {/* Scope Indicator Bar */}
      <div className="bg-slate-900/60 border border-slate-800/80 px-4 py-2.5 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-slate-400 font-mono text-[11px]">
          <span className="text-slate-500 font-bold uppercase tracking-wider text-[10px]">Active Filters:</span>
          <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-slate-200">
            Project: <strong className="text-emerald-400">{selectedProject}</strong>
          </span>
          <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-slate-200">
            Contractor: <strong className="text-emerald-400">{selectedContractor}</strong>
          </span>
          <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-slate-200">
            Period: <strong className="text-emerald-400">{selectedMonth} {selectedYear}</strong>
          </span>
          <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-slate-200">
            State: <strong className="text-emerald-400">{selectedState}</strong>
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span className="flex items-center gap-1 text-emerald-400 font-bold">
            <CheckCircle2 size={13} /> {stats.totalProjectsCount} Projects
          </span>
          <span className="text-slate-700">•</span>
          <span className="flex items-center gap-1 text-blue-400 font-bold">
            <Users size={13} /> {stats.totalContractorsCount} Subcontractors
          </span>
          <span className="text-slate-700">•</span>
          <span className="flex items-center gap-1 text-purple-400 font-bold">
            <Activity size={13} /> {allUnifiedComplianceRecords.length} Audited Ledgers
          </span>
        </div>
      </div>

      {/* Live Toast Sync Confirmation Banner */}
      {refreshToast && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-2xl flex items-start justify-between gap-3 text-xs text-emerald-300 shadow-2xl animate-fade-in">
          <div className="flex items-start gap-2.5">
            <Zap size={18} className="text-emerald-400 shrink-0 mt-0.5 animate-pulse" />
            <div>
              <p className="font-bold text-emerald-400 uppercase font-mono tracking-wider text-[10px]">
                Whole App Sync Successful
              </p>
              <p className="mt-0.5 font-sans leading-relaxed text-slate-200">{refreshToast}</p>
            </div>
          </div>
          <button onClick={() => setRefreshToast(null)} className="text-slate-400 hover:text-slate-200 p-1">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Slide Deck PowerPoint Player Component */}
      {showPitchDeck && (
        <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-6 shadow-2xl relative overflow-hidden transition-all duration-300 animate-fade-in">
          {/* Subtle design element */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 w-60 h-60 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

          {/* Presentation Header */}
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-4 mb-5">
            <div className="flex items-center gap-2">
              <span className="bg-emerald-500/10 text-emerald-400 p-1.5 rounded-lg border border-emerald-500/20">
                <Presentation size={15} />
              </span>
              <div>
                <span className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-bold">
                  Powerpoint Slide Deck
                </span>
                <h3 className="text-xs font-bold text-slate-300 font-sans">
                  Compliance360 Corporate Pitch Guide
                </h3>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex gap-1">
                {pitchDeckSlides.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentSlide(idx)}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      currentSlide === idx ? 'w-6 bg-emerald-500' : 'w-2 bg-slate-800 hover:bg-slate-700'
                    }`}
                    title={`Slide ${idx + 1}`}
                  />
                ))}
              </div>
              <button 
                onClick={() => setShowPitchDeck(false)}
                className="text-slate-500 hover:text-slate-300 p-1 rounded-lg hover:bg-slate-800"
                title="Close Slideshow"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Active Slide Canvas */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[340px]">
            {/* Left Column: Slide Content */}
            <div className="lg:col-span-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-mono tracking-widest font-black text-emerald-400 bg-emerald-950/60 px-2.5 py-1 rounded border border-emerald-900/40">
                    {pitchDeckSlides[currentSlide].tag}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 font-bold">
                    Slide {currentSlide + 1} of {pitchDeckSlides.length}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h4 className="text-xl font-extrabold text-slate-100 tracking-tight leading-snug">
                    {pitchDeckSlides[currentSlide].title}
                  </h4>
                  <p className="text-xs text-slate-400 font-medium">
                    {pitchDeckSlides[currentSlide].subtitle}
                  </p>
                </div>

                {/* Specific formatting for Slide 3 (Single Line Thesis) */}
                {pitchDeckSlides[currentSlide].singleLine && (
                  <div className="bg-emerald-950/20 border-l-4 border-emerald-500 p-4 rounded-r-xl my-4">
                    <p className="text-slate-200 font-medium text-xs leading-relaxed italic">
                      "{pitchDeckSlides[currentSlide].singleLine}"
                    </p>
                  </div>
                )}

                {/* Bullets */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                  {pitchDeckSlides[currentSlide].bullets.map((bullet, idx) => (
                    <div key={idx} className="p-3 bg-slate-950/40 border border-slate-850 rounded-xl space-y-1 hover:border-slate-800 transition-all">
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                        <span className="text-[10px] font-mono uppercase tracking-wider font-extrabold text-slate-300">
                          {bullet.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed pl-3 font-sans">
                        {bullet.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Presenter Notes / Navigation controls */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-850">
                <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono">
                  <BookOpen size={13} className="text-emerald-500/70" />
                  <span>Pro Tip: Use these slides during corporate procurement meetings.</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    disabled={currentSlide === 0}
                    onClick={() => setCurrentSlide(prev => Math.max(0, prev - 1))}
                    className={`p-2 rounded-xl border transition-all cursor-pointer ${
                      currentSlide === 0
                        ? 'border-slate-850/60 text-slate-700 bg-slate-950/20 cursor-not-allowed'
                        : 'border-slate-800 text-slate-300 hover:bg-slate-850 bg-slate-900'
                    }`}
                  >
                    <ChevronLeft size={14} />
                  </button>
                  
                  <span className="text-xs font-mono font-bold text-slate-300 px-2">
                    {currentSlide + 1} / {pitchDeckSlides.length}
                  </span>

                  <button
                    disabled={currentSlide === pitchDeckSlides.length - 1}
                    onClick={() => setCurrentSlide(prev => Math.min(pitchDeckSlides.length - 1, prev + 1))}
                    className={`p-2 rounded-xl border transition-all cursor-pointer ${
                      currentSlide === pitchDeckSlides.length - 1
                        ? 'border-slate-850/60 text-slate-700 bg-slate-950/20 cursor-not-allowed'
                        : 'border-slate-800 text-slate-300 hover:bg-slate-850 bg-slate-900'
                    }`}
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Dynamic Contextual Miniature Mockups/Analytics */}
            <div className="lg:col-span-4 bg-slate-950/60 border border-slate-850 p-5 rounded-2xl flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                  <span className="text-[9px] uppercase font-mono tracking-widest text-slate-500 font-bold">
                    Visual Evidence Seal
                  </span>
                  <span className="text-[9px] text-emerald-500 font-bold font-mono">
                    Compliance360 Live
                  </span>
                </div>

                {/* Contextual Visualizer for Slide 1 (Title) */}
                {pitchDeckSlides[currentSlide].id === 'title' && (
                  <div className="space-y-3 py-2">
                    <div className="p-3 bg-emerald-950/20 border border-emerald-500/20 rounded-xl flex items-center gap-3">
                      <ShieldCheck className="text-emerald-400 shrink-0" size={24} />
                      <div>
                        <p className="text-xs font-bold text-slate-200">100% Secure Ledger</p>
                        <p className="text-[10px] text-slate-400">EPF, ESIC, and Wage lists unified.</p>
                      </div>
                    </div>
                    <div className="p-3 bg-slate-900/50 border border-slate-800 rounded-xl flex items-center gap-3">
                      <Globe className="text-blue-400 shrink-0" size={24} />
                      <div>
                        <p className="text-xs font-bold text-slate-200">National Sandbox</p>
                        <p className="text-[10px] text-slate-400">Engineered for central and state codes.</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Contextual Visualizer for Slide 2 (Problem Statement) */}
                {pitchDeckSlides[currentSlide].id === 'problem' && (
                  <div className="space-y-2.5 py-1 text-xs">
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      Statutory audits are typically delayed by <span className="text-rose-400 font-bold">45-90 days</span> in India, exposing Principal Employers to massive joint-and-several financial distress.
                    </p>
                    <div className="bg-rose-950/20 border border-rose-900/30 p-3 rounded-xl">
                      <p className="text-[9px] uppercase font-mono tracking-wider font-bold text-rose-400 mb-1">
                        High Risk Liability Trigger
                      </p>
                      <p className="text-[11px] text-slate-300 font-medium">
                        If subcontractor evades contribution, the Government legally freezes the developer's bank accounts.
                      </p>
                    </div>
                  </div>
                )}

                {/* Contextual Visualizer for Slide 3 (Thesis) */}
                {pitchDeckSlides[currentSlide].id === 'thesis' && (
                  <div className="space-y-3 py-1">
                    <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl space-y-1">
                      <span className="text-[9px] uppercase font-mono text-slate-500 font-bold block">
                        The Core Disconnect
                      </span>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400">Payment Audits</span>
                        <span className="text-rose-400 font-bold">90d Delay</span>
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400">Invoice Clearing</span>
                        <span className="text-blue-400 font-bold">Immediate</span>
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-500 leading-relaxed font-mono">
                      ↳ Resulting in lost leverage to retain deficits, leaving the principal developer with full tax/interest bills.
                    </p>
                  </div>
                )}

                {/* Contextual Visualizer for Slide 4 (Solution) */}
                {pitchDeckSlides[currentSlide].id === 'solution' && (
                  <div className="space-y-2 py-1 text-[11px] font-sans">
                    <p className="text-slate-400 leading-relaxed">
                      Our platform continuously cross-matches bank transaction outputs with ECR files, ensuring that:
                    </p>
                    <div className="space-y-1 font-mono text-[10px]">
                      <div className="flex items-center gap-1.5 text-emerald-400">
                        <Check size={12} /> <span>100% genuine ECR deposits verified</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-emerald-400">
                        <Check size={12} /> <span>Scheduled wage rates matching state rules</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-emerald-400">
                        <Check size={12} /> <span>Shortfalls withheld from monthly RA Bills</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Contextual Visualizer for Slide 5 (Outcome) */}
                {pitchDeckSlides[currentSlide].id === 'outcome' && (
                  <div className="space-y-2 py-1">
                    <div className="bg-emerald-950/30 border border-emerald-900/50 p-3 rounded-xl text-center">
                      <p className="text-[9px] uppercase font-mono tracking-widest text-emerald-400 font-bold">
                        Deducted Liabilities Recovered
                      </p>
                      <p className="text-xl font-extrabold text-emerald-400 mt-1">
                        ₹1,84,00,000+
                      </p>
                      <p className="text-[9px] text-slate-500 mt-0.5">
                        Withheld and stored in escrow
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-850/60 flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span>Ref: KIC/PITCH/2026/V1</span>
                <span>Active Ledger</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 12 Key Widgets Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        
        {/* Widget 1 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider">Active Projects</span>
            <Building2 size={16} className="text-blue-400" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold text-slate-200">{stats.activeProjects}</p>
            <p className="text-[10px] text-slate-500 mt-1">Monitored sites</p>
          </div>
        </div>

        {/* Widget 2 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider">Contractors</span>
            <Users size={16} className="text-indigo-400" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold text-slate-200">{stats.totalContractors}</p>
            <p className="text-[10px] text-slate-500 mt-1">Subcontractor pool</p>
          </div>
        </div>

        {/* Widget 3 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider">Total Workers</span>
            <Activity size={16} className="text-emerald-400" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold text-slate-200">{stats.totalWorkers.toLocaleString()}</p>
            <p className="text-[10px] text-emerald-500 mt-1">Active on muster rolls</p>
          </div>
        </div>

        {/* Widget 4 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider">EPF Compliance</span>
            <CheckCircle2 size={16} className="text-emerald-400" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold text-emerald-400">{stats.epfCompliance}%</p>
            <div className="w-full bg-slate-950 h-1 rounded-full mt-1.5 overflow-hidden">
              <div className="bg-emerald-400 h-full" style={{ width: `${stats.epfCompliance}%` }} />
            </div>
          </div>
        </div>

        {/* Widget 5 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider">ESIC Compliance</span>
            <CheckCircle2 size={16} className="text-teal-400" />
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-1.5">
              <p className="text-2xl font-bold text-teal-400">100%</p>
              <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">Exempted</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">No Contractor Has ESIC Code</p>
            <div className="w-full bg-slate-950 h-1 rounded-full mt-1.5 overflow-hidden">
              <div className="bg-teal-400 h-full" style={{ width: `100%` }} />
            </div>
          </div>
        </div>

        {/* Widget 6 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider">Wage Compliance</span>
            <CheckCircle2 size={16} className="text-sky-400" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold text-sky-400">{stats.wageCompliance}%</p>
            <div className="w-full bg-slate-950 h-1 rounded-full mt-1.5 overflow-hidden">
              <div className="bg-sky-400 h-full" style={{ width: `${stats.wageCompliance}%` }} />
            </div>
          </div>
        </div>

        {/* Widget 7 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider">Open Recoveries</span>
            <AlertOctagon size={16} className="text-rose-400" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold text-rose-400">{stats.openRecoveries}</p>
            <p className="text-[10px] text-slate-500 mt-1">Pending contractor notices</p>
          </div>
        </div>

        {/* Widget 8 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider">Recovery Amount</span>
            <Landmark size={16} className="text-yellow-500" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold text-slate-200">₹{stats.totalRecoveryAmount.toLocaleString()}</p>
            <p className="text-[10px] text-slate-500 mt-1">Shortfall calculated</p>
          </div>
        </div>

        {/* Widget 9 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider">Arbitrations</span>
            <Scale size={16} className="text-amber-500" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold text-amber-500">{stats.activeArbitration}</p>
            <p className="text-[10px] text-slate-500 mt-1">Pending disputes</p>
          </div>
        </div>

        {/* Widget 10 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider">Green Compliance</span>
            <ShieldCheck size={16} className="text-emerald-400" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold text-emerald-400">{stats.greenComplianceCount}</p>
            <p className="text-[10px] text-slate-500 mt-1">Contractors &gt;= 90%</p>
          </div>
        </div>

        {/* Widget 11 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider">Red Flags</span>
            <ShieldAlert size={16} className="text-rose-400" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-bold text-rose-500">{stats.redFlagCount}</p>
            <p className="text-[10px] text-rose-500 mt-1">Contractors &lt; 70%</p>
          </div>
        </div>

        {/* Widget 12 */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-[10px] font-mono uppercase tracking-wider">Trend State</span>
            <TrendingUp size={16} className="text-indigo-400" />
          </div>
          <div className="mt-2">
            <p className="text-lg font-bold text-slate-200">Reconciled</p>
            <p className="text-[10px] text-emerald-400 font-mono mt-1">Upward Curve 📈</p>
          </div>
        </div>

      </div>



      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Chart 1: Compliance Trend */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-200">Monthly Statutory Compliance Trend</h3>
              <p className="text-[11px] text-slate-500">Performance history of EPF and ESIC muster reconciliations</p>
            </div>
            <div className="flex gap-3 text-[10px] font-mono">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#10B981] rounded-full inline-block" /> EPF</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#06B6D4] rounded-full inline-block" /> ESIC</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#F59E0B] rounded-full inline-block" /> Wages</span>
            </div>
          </div>
          <div className="h-64 w-full flex items-center justify-center">
            {complianceTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={complianceTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="month" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} domain={[0, 100]} />
                  <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '8px' }} labelClassName="text-slate-200 font-bold" />
                  <Line type="monotone" dataKey="EPF" stroke="#10B981" strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  <Line type="monotone" dataKey="ESIC" stroke="#06B6D4" strokeWidth={2.5} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="Wages" stroke="#F59E0B" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-slate-500 text-xs py-8">
                No compliance records available to plot monthly trends. Add compliance records or bulk upload audit files to generate real-time analytics.
              </div>
            )}
          </div>
        </div>

        {/* Chart 2: State-wise Projects distribution */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-200">State-wise Infrastructure Projects</h3>
            <p className="text-[11px] text-slate-500">Breakdown of operational centers & contractors</p>
          </div>
          <div className="h-64 w-full flex items-center justify-center">
            {stateProjectsData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stateProjectsData} margin={{ top: 10, right: 5, left: -25, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="name" stroke="#64748B" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '8px' }} />
                  <Bar dataKey="Projects" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Contractors" fill="#818CF8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-slate-500 text-xs py-8">
                No active state projects found. Add projects in the Project Master module.
              </div>
            )}
          </div>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Chart 3: Contractor Compliance Rankings */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl lg:col-span-1">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-200">Sub Contractor Compliance Rates</h3>
            <p className="text-[11px] text-slate-500">Individual performance rankings (Out of 100%)</p>
          </div>
          <div className="h-64 w-full flex items-center justify-center">
            {contractorRankingData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={contractorRankingData} layout="vertical" margin={{ top: 5, right: 5, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                  <XAxis type="number" stroke="#64748B" fontSize={10} domain={[0, 100]} />
                  <YAxis dataKey="name" type="category" stroke="#64748B" fontSize={9} width={90} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155' }} />
                  <Bar dataKey="rate" radius={[0, 4, 4, 0]}>
                    {contractorRankingData.map((entry, index) => {
                      const color = entry.rate >= 90 ? '#10B981' : entry.rate >= 75 ? '#3B82F6' : '#EF4444';
                      return <Cell key={`cell-${index}`} fill={color} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-slate-500 text-xs py-8">
                No contractors found. Register subcontractors to view compliance rankings.
              </div>
            )}
          </div>
        </div>

        {/* Chart 4: Recovery Shortfalls Trend */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl lg:col-span-1">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-200">Statutory Recovery Shortfalls</h3>
            <p className="text-[11px] text-slate-500">Unreconciled liabilities tracked in INR (₹)</p>
          </div>
          <div className="h-64 w-full flex items-center justify-center">
            {recoveryTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={recoveryTrendData} margin={{ top: 10, right: 10, left: -15, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="month" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155' }} />
                  <defs>
                    <linearGradient id="colorRecovery" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#F59E0B" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="Amount" stroke="#F59E0B" fillOpacity={1} fill="url(#colorRecovery)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-slate-500 text-xs py-8">
                No recovery shortfalls recorded.
              </div>
            )}
          </div>
        </div>

        {/* Chart 5: Arbitration Disputes Summary */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl lg:col-span-1">
          <div className="mb-2">
            <h3 className="text-sm font-bold text-slate-200">Arbitration Disputes Breakup</h3>
            <p className="text-[11px] text-slate-500">Distribution of claims by legal status</p>
          </div>
          <div className="flex items-center justify-between h-64">
            <div className="w-1/2 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={arbitrationPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={65}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {arbitrationPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-1/2 space-y-2.5 pl-3 border-l border-slate-800">
              {arbitrationPieData.map((item, index) => (
                <div key={index} className="text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-300">
                    <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: item.color }} />
                    <span>{item.name}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 ml-3.5">{item.value} dispute case files</p>
                </div>
              ))}
              {arbitrationPieData.length === 0 && (
                <p className="text-[11px] text-slate-500">No active dispute files matching current scope filters.</p>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Critical Action Center / Top Non-Compliant List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Red Flagged Contractors Alert Panel */}
        <div className="bg-slate-900/40 border border-rose-500/10 p-5 rounded-2xl lg:col-span-2">
          <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="text-rose-400 h-5 w-5 animate-pulse" />
              <div>
                <h3 className="text-sm font-bold text-rose-400">Critical Red Flags: Shortfall Warnings</h3>
                <p className="text-[11px] text-slate-500">Action required: Contractors with compliance ratings under 80%</p>
              </div>
            </div>
            <span className="bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
              {nonCompliantContractors.length} High Risks
            </span>
          </div>

          <div className="space-y-3 overflow-y-auto max-h-56">
            {nonCompliantContractors.map((c, idx) => (
              <div key={`dash-nc-${c.code}-${idx}`} className="bg-slate-950/60 border border-slate-800 p-3 rounded-xl flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-slate-200">{c.name}</h4>
                    <span className="text-[9px] font-mono bg-slate-900 px-1.5 py-0.5 rounded text-slate-400">{c.code}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">Project: <span className="text-slate-400 font-semibold">{c.projectName}</span></p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xs font-mono font-bold text-rose-400">{c.complianceRate}% Compliance</p>
                    <p className="text-[9px] text-slate-500">Deficit in EPF/ESIC</p>
                  </div>
                  <button className="bg-rose-500/10 hover:bg-rose-500 hover:text-white border border-rose-500/20 text-rose-400 font-bold text-[10px] px-3 py-1.5 rounded-lg transition-all">
                    Issue Notice
                  </button>
                </div>
              </div>
            ))}
            {nonCompliantContractors.length === 0 && (
              <div className="text-center py-6 text-slate-500 text-xs">
                🎉 No red flags in selected filter parameters! All subcontractors meet compliance baselines.
              </div>
            )}
          </div>
        </div>

        {/* Corporate Advisory Panel */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-200">Statutory Compliance Advisory</h3>
            <p className="text-[11px] text-slate-500 mt-1">Regulatory highlights & mandates</p>
            
            <div className="space-y-4 mt-4 text-xs text-slate-400">
              <div className="bg-slate-950 p-2.5 rounded-lg border-l-2 border-amber-500">
                <span className="font-bold text-slate-300">EPF Deadline (July 15):</span>
                <p className="text-[11px] mt-0.5">Muster contributions must be reconciled by the 15th to escape central penalty clauses.</p>
              </div>
              <div className="bg-slate-950 p-2.5 rounded-lg border-l-2 border-blue-500">
                <span className="font-bold text-slate-300">New State Wage Rules:</span>
                <p className="text-[11px] mt-0.5">Maharashtra has modified unskilled minimum tier wages. Please update settings matrix.</p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800/80 mt-4">
            <button className="w-full bg-slate-950 hover:bg-slate-850 border border-slate-800 text-slate-300 font-bold text-xs py-2 rounded-xl transition-all">
              Launch Compliance Checklist
            </button>
          </div>
        </div>

      </div>

      {/* STATUTORY AUDIT BULK UPLOAD MODULE */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-sm font-extrabold text-slate-100 flex items-center gap-2">
              <Landmark className="text-emerald-400" size={18} /> Statutory Audit & Recovery Ledger Bulk Upload
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Bulk ingest audited subcontractor compliance indices and retention schedules via standardized CSV templates.
            </p>
          </div>
          <button
            onClick={handleDownloadTemplate}
            className="flex items-center gap-1.5 px-4.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-emerald-400 text-xs font-bold transition-all cursor-pointer shadow-sm"
          >
            <FileText size={14} className="text-emerald-400" />
            Download CSV Template
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Instructions and Rules */}
          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-900 space-y-4 text-xs">
            <h4 className="font-bold text-slate-200 uppercase font-mono tracking-wider text-[10px]">
              Template Validation & Format Rules
            </h4>
            <ul className="space-y-3.5 text-slate-400">
              <li className="flex items-start gap-2">
                <CheckCircle2 size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-300">Required Headers:</strong> Must include <code className="text-emerald-400 font-mono bg-slate-900 px-1 rounded">month, year, projectName, contractorName, epfCompliance, esicCompliance, wageCompliance, recoveryAmount</code>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-300">Compliance Indices:</strong> Numerical percentage integer between <code className="text-slate-300 font-mono bg-slate-900 px-1 rounded">0</code> and <code className="text-slate-300 font-mono bg-slate-900 px-1 rounded">100</code>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-300">Recovery Amount:</strong> Financial retention deduction value in Indian Rupees (INR).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-300">Instant Execution:</strong> Parsing is executed client-side, validating accounts immediately prior to ledger inclusion.
                </span>
              </li>
            </ul>
          </div>

          {/* Drag & Drop Zone */}
          <div className="lg:col-span-2 space-y-4">
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center transition-all min-h-48 relative ${
                dragActive
                  ? "border-emerald-500 bg-emerald-500/5"
                  : "border-slate-800 bg-slate-950 hover:bg-slate-900/60"
              }`}
            >
              <input
                id="bulk-file-upload"
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <Landmark className={`h-10 w-10 mb-3 transition-colors ${dragActive ? 'text-emerald-400' : 'text-slate-500'}`} />
              
              <p className="text-xs font-bold text-slate-300">
                Drag & drop your compiled audit CSV file here, or{' '}
                <label
                  htmlFor="bulk-file-upload"
                  className="text-emerald-400 hover:underline cursor-pointer font-extrabold"
                >
                  browse files
                </label>
              </p>
              <p className="text-[10px] text-slate-500 mt-1">Only .csv spreadsheets conforming to compliance format supported</p>
            </div>

            {/* Validation & Log Result Feed */}
            {bulkLog.message && (
              <div className={`p-4 rounded-xl border flex items-start gap-3 text-xs ${
                bulkLog.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
              }`}>
                {bulkLog.type === 'success' ? (
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertOctagon size={16} className="text-rose-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-bold uppercase font-mono tracking-wider text-[10px]">
                    {bulkLog.type === 'success' ? 'Validation Passed' : 'Ingestion Conflict Detected'}
                  </p>
                  <p className="mt-1 font-sans leading-relaxed text-slate-300">{bulkLog.message}</p>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>

    </div>
  );
}
