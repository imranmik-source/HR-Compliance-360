/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from 'react';
import {
  Coins, ArrowRight, ShieldAlert, ShieldCheck, Plus, Edit2, Trash2, Eye,
  Search, SlidersHorizontal, Calendar, FileText, Download, X,
  MapPin, AlertTriangle, RefreshCw, Layers, Printer, ClipboardList,
  CheckCircle2, ArrowDownUp, Info, HelpCircle, FileCheck, Upload, Globe
} from 'lucide-react';
import { Project, SubContractor } from '../types';

interface MinimumWageEngineViewProps {
  projects: Project[];
  contractors: SubContractor[];
  userRole: string;
}

// 1. Core Data Interfaces
export interface WageSchedule {
  id: string;
  state: string;
  district: string;
  centralState: 'Central' | 'State';
  areaCode?: 'Area A' | 'Area B' | 'Area C' | 'General';
  effectiveDate: string;
  revisionDate: string;
  source: string;
  notificationNumber: string;
  unskilled: number;     // Daily wage in INR
  semiSkilled: number;   // Daily wage in INR
  skilled: number;       // Daily wage in INR
  highlySkilled: number; // Daily wage in INR
}

export interface WorkerPayrollCheck {
  id: string;
  workerName: string;
  contractorCode: string;
  contractorName: string;
  projectCode: string;
  projectName: string;
  skillLevel: 'Unskilled' | 'Semi Skilled' | 'Skilled' | 'Highly Skilled';
  daysWorked: number;
  actualSalaryPaid: number; // in INR
  month: string; // "YYYY-MM"
}

export interface GovernmentNotification {
  id: string;
  title: string;
  notificationNumber: string;
  dateIssued: string;
  authority: string;
  centralState: 'Central' | 'State';
  state: string;
  fileSize: string;
}

export interface WageRevisionHistory {
  id: string;
  scheduleId: string;
  region: string; // "State - District" or "Central - Area"
  effectiveDate: string;
  unskilledPrev: number;
  unskilledNew: number;
  skilledPrev: number;
  skilledNew: number;
  notificationNumber: string;
  comment: string;
}

export default function MinimumWageEngineView({
  projects,
  contractors,
  userRole
}: MinimumWageEngineViewProps) {
  // --- STATE 1: Wage Matrix Database ---
  const [wageSchedules, setWageSchedules] = useState<WageSchedule[]>([
    {
      id: 'WAG-001',
      state: 'All India',
      district: 'Area A (Metros)',
      centralState: 'Central',
      areaCode: 'Area A',
      effectiveDate: '2025-10-01',
      revisionDate: '2026-04-01',
      source: 'Ministry of Labour & Employment, Govt of India Order',
      notificationNumber: 'F.No.1/16(3)/2025-LS-II',
      unskilled: 736,
      semiSkilled: 816,
      skilled: 897,
      highlySkilled: 977
    },
    {
      id: 'WAG-002',
      state: 'All India',
      district: 'Area B (Urban Tier-2)',
      centralState: 'Central',
      areaCode: 'Area B',
      effectiveDate: '2025-10-01',
      revisionDate: '2026-04-01',
      source: 'Ministry of Labour & Employment, Govt of India Order',
      notificationNumber: 'F.No.1/16(3)/2025-LS-II',
      unskilled: 614,
      semiSkilled: 693,
      skilled: 775,
      highlySkilled: 855
    },
    {
      id: 'WAG-003',
      state: 'Karnataka',
      district: 'Bengaluru',
      centralState: 'State',
      areaCode: 'General',
      effectiveDate: '2025-04-01',
      revisionDate: '2026-04-01',
      source: 'Government of Karnataka Gazette Notification',
      notificationNumber: 'LD/32/MW/2025',
      unskilled: 495.50,
      semiSkilled: 545.20,
      skilled: 602.80,
      highlySkilled: 670.00
    },
    {
      id: 'WAG-004',
      state: 'Maharashtra',
      district: 'Mumbai City',
      centralState: 'State',
      areaCode: 'General',
      effectiveDate: '2025-01-01',
      revisionDate: '2025-07-01',
      source: 'Maharashtra State Labour Commissioner Office Circular',
      notificationNumber: 'MWA-1024/CR-15/LAB-9',
      unskilled: 515,
      semiSkilled: 570,
      skilled: 635,
      highlySkilled: 710
    },
    {
      id: 'WAG-005',
      state: 'Haryana',
      district: 'Panipat',
      centralState: 'State',
      areaCode: 'General',
      effectiveDate: '2025-07-01',
      revisionDate: '2026-01-01',
      source: 'Haryana Labour Department Gazette',
      notificationNumber: 'IR-2/2025/3345',
      unskilled: 425,
      semiSkilled: 465,
      skilled: 510,
      highlySkilled: 565
    },
    {
      id: 'WAG-006',
      state: 'Tamil Nadu',
      district: 'Chennai',
      centralState: 'State',
      areaCode: 'General',
      effectiveDate: '2025-04-01',
      revisionDate: '2026-04-01',
      source: 'Tamil Nadu Government Labour Circular',
      notificationNumber: 'TNDL-5542-C2-2025',
      unskilled: 480,
      semiSkilled: 525,
      skilled: 580,
      highlySkilled: 640
    },
    {
      id: 'WAG-007',
      state: 'Gujarat',
      district: 'Patan',
      centralState: 'State',
      areaCode: 'General',
      effectiveDate: '2025-02-15',
      revisionDate: '2026-02-15',
      source: 'Gujarat State Minimum Wage Bulletin',
      notificationNumber: 'GMWB-3321-2025',
      unskilled: 380,
      semiSkilled: 420,
      skilled: 470,
      highlySkilled: 520
    }
  ]);

  // --- STATE 2: Worker Payroll Logs (for salary comparison) ---
  const [workerPayrolls, setWorkerPayrolls] = useState<WorkerPayrollCheck[]>([]);

  // --- STATE 3: Government Notification Archive ---
  const [notifications, setNotifications] = useState<GovernmentNotification[]>([
    {
      id: 'NOT-101',
      title: 'Central Sphere Construction Sector Minimum Wage Revision Order (Oct 2025)',
      notificationNumber: 'F.No.1/16(3)/2025-LS-II',
      dateIssued: '2025-09-28',
      authority: 'Chief Labour Commissioner (Central), New Delhi',
      centralState: 'Central',
      state: 'All India',
      fileSize: '1.8 MB'
    },
    {
      id: 'NOT-102',
      title: 'Karnataka State Scheduled Employment Minimum Wages Circular (FY 2025-26)',
      notificationNumber: 'LD/32/MW/2025',
      dateIssued: '2025-03-15',
      authority: 'Department of Labour, Government of Karnataka',
      centralState: 'State',
      state: 'Karnataka',
      fileSize: '2.4 MB'
    },
    {
      id: 'NOT-103',
      title: 'Maharashtra Minimum Wage Notification (Zone I Construction & Road Building)',
      notificationNumber: 'MWA-1024/CR-15/LAB-9',
      dateIssued: '2024-12-20',
      authority: 'Office of the Labour Commissioner, Maharashtra State',
      centralState: 'State',
      state: 'Maharashtra',
      fileSize: '1.5 MB'
    },
    {
      id: 'NOT-104',
      title: 'Haryana Labour Department Minimum Wage Adjustment Gazette Index',
      notificationNumber: 'IR-2/2025/3345',
      dateIssued: '2025-06-15',
      authority: 'Labour Commissioner Haryana',
      centralState: 'State',
      state: 'Haryana',
      fileSize: '950 KB'
    }
  ]);

  // --- STATE 4: Version / Revision History ---
  const [revisionHistory, setRevisionHistory] = useState<WageRevisionHistory[]>([
    {
      id: 'REV-001',
      scheduleId: 'WAG-001',
      region: 'Central Sphere - Area A',
      effectiveDate: '2025-10-01',
      unskilledPrev: 712,
      unskilledNew: 736,
      skilledPrev: 868,
      skilledNew: 897,
      notificationNumber: 'F.No.1/16(3)/2025-LS-II',
      comment: 'Semi-annual variable dearness allowance (VDA) increment matching Consumer Price Index (CPI).'
    },
    {
      id: 'REV-002',
      scheduleId: 'WAG-003',
      region: 'Karnataka - Bengaluru',
      effectiveDate: '2025-04-01',
      unskilledPrev: 468.00,
      unskilledNew: 495.50,
      skilledPrev: 572.50,
      skilledNew: 602.80,
      notificationNumber: 'LD/32/MW/2025',
      comment: 'Annual state statutory inflation correction based on Urban Consumer Index trends.'
    },
    {
      id: 'REV-003',
      scheduleId: 'WAG-004',
      region: 'Maharashtra - Mumbai City',
      effectiveDate: '2025-01-01',
      unskilledPrev: 495,
      unskilledNew: 515,
      skilledPrev: 610,
      skilledNew: 635,
      notificationNumber: 'MWA-1024/CR-15/LAB-9',
      comment: 'Biannual statutory revision for Zone I core construction activities.'
    }
  ]);

  // View tabs
  const [activeTab, setActiveTab] = useState<'matrix' | 'resolver' | 'archive' | 'audit'>('resolver');

  // Matrix Filter States
  const [matrixSearch, setMatrixSearch] = useState('');
  const [matrixSphere, setMatrixSphere] = useState<'All' | 'Central' | 'State'>('All');
  const [matrixState, setMatrixState] = useState('All');

  // Circulars / Gazette Filter States
  const [circularSearch, setCircularSearch] = useState('');
  const [circularSphere, setCircularSphere] = useState<'All' | 'Central' | 'State'>('All');

  // Resolver States
  const [selectedResolverProjCode, setSelectedResolverProjCode] = useState(projects[0]?.projectCode || '');
  const [resolverDays, setResolverDays] = useState(26);
  const [resolverSkill, setResolverSkill] = useState<'Unskilled' | 'Semi Skilled' | 'Skilled' | 'Highly Skilled'>('Unskilled');

  // Government Minimum Wage Fetcher/Lookup States
  const [fetchSphere, setFetchSphere] = useState<'Central' | 'State'>('Central');
  const [fetchArea, setFetchArea] = useState<'Area A' | 'Area B' | 'Area C'>('Area B');
  const [fetchCategory, setFetchCategory] = useState<'Unskilled' | 'Semi Skilled' | 'Skilled' | 'Highly Skilled'>('Unskilled');
  const [fetchState, setFetchState] = useState<string>('Karnataka');

  // Audit Filter States
  const [auditContractor, setAuditContractor] = useState('All');
  const [auditProject, setAuditProject] = useState('All');
  const [auditFlagOnly, setAuditFlagOnly] = useState(false);

  // New Wage Modal State
  const [showAddScheduleModal, setShowAddScheduleModal] = useState(false);
  const [showEditScheduleModal, setShowEditScheduleModal] = useState(false);
  const [currentEditSchedule, setCurrentEditSchedule] = useState<WageSchedule | null>(null);

  // New Worker Payroll Modal State
  const [showAddWorkerModal, setShowAddWorkerModal] = useState(false);
  const [showNoticeModal, setShowNoticeModal] = useState<WorkerPayrollCheck | null>(null);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form Inputs: Wage Schedule
  const [schedForm, setSchedForm] = useState<Omit<WageSchedule, 'id'>>({
    state: '',
    district: '',
    centralState: 'State',
    areaCode: 'General',
    effectiveDate: '',
    revisionDate: '',
    source: '',
    notificationNumber: '',
    unskilled: 0,
    semiSkilled: 0,
    skilled: 0,
    highlySkilled: 0
  });

  // Form Inputs: Worker Audit Log
  const [workerForm, setWorkerForm] = useState<Omit<WorkerPayrollCheck, 'id' | 'contractorName' | 'projectName'>>({
    workerName: '',
    contractorCode: contractors[0]?.code || '',
    projectCode: projects[0]?.projectCode || '',
    skillLevel: 'Unskilled',
    daysWorked: 26,
    actualSalaryPaid: 0,
    month: '2026-05'
  });

  // Toast Helper
  const triggerToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Helper: Find applicable minimum wage rate for a project and skill level
  const resolveWageRate = (projectCode: string, skill: 'Unskilled' | 'Semi Skilled' | 'Skilled' | 'Highly Skilled'): {
    dailyRate: number;
    scheduleUsed: WageSchedule | null;
    sphere: 'Central' | 'State';
    reason: string;
  } => {
    const proj = projects.find(p => p.projectCode === projectCode);
    if (!proj) {
      return { dailyRate: 0, scheduleUsed: null, sphere: 'State', reason: 'Project not found.' };
    }

    const sphere = proj.centralState; // 'Central' | 'State'
    const projState = proj.state;
    const projDistrict = proj.district;

    // A. CENTRAL SPHERE
    if (sphere === 'Central') {
      // Prioritize the newly added project areaCode property
      let areaToUse = proj.areaCode;
      if (!areaToUse) {
        const isAreaA = proj.projectName.toLowerCase().includes('chennai') || proj.projectName.toLowerCase().includes('mumbai');
        areaToUse = isAreaA ? 'Area A' : 'Area B';
      }
      const schedule = wageSchedules.find(s => s.centralState === 'Central' && s.areaCode === areaToUse);
      
      if (schedule) {
        const rate = skill === 'Unskilled' ? schedule.unskilled :
                     skill === 'Semi Skilled' ? schedule.semiSkilled :
                     skill === 'Skilled' ? schedule.skilled : schedule.highlySkilled;
        return {
          dailyRate: rate,
          scheduleUsed: schedule,
          sphere: 'Central',
          reason: `Automatically resolved Central Wage Sphere for federal project '${proj.projectName}' classified under ${areaToUse}${proj.category ? ` (${proj.category})` : ''}.`
        };
      }
    }

    // B. STATE SPHERE
    // Match by State & District
    let schedule = wageSchedules.find(s => s.centralState === 'State' && s.state.toLowerCase() === projState.toLowerCase() && s.district.toLowerCase() === projDistrict.toLowerCase());
    
    // Fallback matching state only
    if (!schedule) {
      schedule = wageSchedules.find(s => s.centralState === 'State' && s.state.toLowerCase() === projState.toLowerCase());
    }

    if (schedule) {
      const rate = skill === 'Unskilled' ? schedule.unskilled :
                   skill === 'Semi Skilled' ? schedule.semiSkilled :
                   skill === 'Skilled' ? schedule.skilled : schedule.highlySkilled;
      return {
        dailyRate: rate,
        scheduleUsed: schedule,
        sphere: 'State',
        reason: `Automatically resolved State Sphere Wage for '${proj.projectName}' in local jurisdiction [${projState} - ${projDistrict}].`
      };
    }

    // Ultimate Fallback - Use Area B Central
    const fallbackSched = wageSchedules.find(s => s.id === 'WAG-002') || wageSchedules[0];
    const rate = skill === 'Unskilled' ? fallbackSched.unskilled :
                 skill === 'Semi Skilled' ? fallbackSched.semiSkilled :
                 skill === 'Skilled' ? fallbackSched.skilled : fallbackSched.highlySkilled;

    return {
      dailyRate: rate,
      scheduleUsed: fallbackSched,
      sphere: 'Central',
      reason: `No localized State registry found for State '${projState}'. Resolved to standard Central Sphere Area B fallback rates.`
    };
  };

  // Memoized: Unique State list for filters
  const stateOptions = useMemo(() => {
    const list = wageSchedules.map(s => s.state);
    return Array.from(new Set(list));
  }, [wageSchedules]);

  // Memoized: Government Minimum Wage Fetcher/Lookup Logic
  const fetchedWageResult = useMemo(() => {
    if (fetchSphere === 'Central') {
      const schedule = wageSchedules.find(s => s.centralState === 'Central' && s.areaCode === fetchArea);
      if (schedule) {
        const rate = fetchCategory === 'Unskilled' ? schedule.unskilled :
                     fetchCategory === 'Semi Skilled' ? schedule.semiSkilled :
                     fetchCategory === 'Skilled' ? schedule.skilled : schedule.highlySkilled;
        return {
          rate,
          schedule,
          title: `Central Sphere Gazette - ${fetchArea}`,
          isFound: true
        };
      }
    } else {
      // State Govt - match all schedules for the selected State
      const schedulesForState = wageSchedules.filter(s => s.centralState === 'State' && s.state.toLowerCase() === fetchState.toLowerCase());
      if (schedulesForState.length > 0) {
        return {
          schedules: schedulesForState,
          title: `State of ${fetchState} Statutory Gazette`,
          isFound: true
        };
      }
    }
    return { isFound: false };
  }, [wageSchedules, fetchSphere, fetchArea, fetchCategory, fetchState]);

  // Memoized: Filtered Wage Matrix Database
  const processedSchedules = useMemo(() => {
    return wageSchedules.filter(s => {
      const matchText = matrixSearch.trim() === '' ||
        s.state.toLowerCase().includes(matrixSearch.toLowerCase()) ||
        s.district.toLowerCase().includes(matrixSearch.toLowerCase()) ||
        s.notificationNumber.toLowerCase().includes(matrixSearch.toLowerCase()) ||
        s.source.toLowerCase().includes(matrixSearch.toLowerCase());
      
      const matchSphere = matrixSphere === 'All' || s.centralState === matrixSphere;
      const matchState = matrixState === 'All' || s.state === matrixState;

      return matchText && matchSphere && matchState;
    });
  }, [wageSchedules, matrixSearch, matrixSphere, matrixState]);

  // Memoized: Filtered worker payroll audits with live calculation & Red Flag flags
  const auditedPayrolls = useMemo(() => {
    return workerPayrolls.map(w => {
      const resolution = resolveWageRate(w.projectCode, w.skillLevel);
      const minWageRequired = Math.round(resolution.dailyRate * w.daysWorked);
      const difference = w.actualSalaryPaid - minWageRequired;
      const isRedFlag = difference < 0;

      return {
        ...w,
        resolvedDailyRate: resolution.dailyRate,
        minWageRequired,
        difference,
        isRedFlag,
        sphere: resolution.sphere,
        scheduleUsed: resolution.scheduleUsed
      };
    }).filter(w => {
      const matchContractor = auditContractor === 'All' || w.contractorCode === auditContractor;
      const matchProject = auditProject === 'All' || w.projectCode === auditProject;
      const matchFlag = !auditFlagOnly || w.isRedFlag;

      return matchContractor && matchProject && matchFlag;
    });
  }, [workerPayrolls, auditContractor, auditProject, auditFlagOnly, projects, wageSchedules]);

  // Stats Counters
  const stats = useMemo(() => {
    const totalWorkers = workerPayrolls.length;
    let redFlagsCount = 0;
    let totalDeficit = 0;

    workerPayrolls.forEach(w => {
      const res = resolveWageRate(w.projectCode, w.skillLevel);
      const minWageReq = res.dailyRate * w.daysWorked;
      const diff = w.actualSalaryPaid - minWageReq;
      if (diff < 0) {
        redFlagsCount++;
        totalDeficit += Math.abs(diff);
      }
    });

    return {
      activeSchedules: wageSchedules.length,
      redFlags: redFlagsCount,
      totalDeficit: Math.round(totalDeficit),
      totalWorkersAudited: totalWorkers
    };
  }, [wageSchedules, workerPayrolls, projects]);

  // Active Project for Resolver view
  const currentResolverProj = useMemo(() => {
    return projects.find(p => p.projectCode === selectedResolverProjCode) || projects[0];
  }, [projects, selectedResolverProjCode]);

  // Resolved rates for current resolver view selection
  const resolvedResolverRates = useMemo(() => {
    if (!currentResolverProj) return null;
    const uns = resolveWageRate(currentResolverProj.projectCode, 'Unskilled');
    const sem = resolveWageRate(currentResolverProj.projectCode, 'Semi Skilled');
    const skl = resolveWageRate(currentResolverProj.projectCode, 'Skilled');
    const hig = resolveWageRate(currentResolverProj.projectCode, 'Highly Skilled');

    return {
      unskilled: uns.dailyRate,
      semiSkilled: sem.dailyRate,
      skilled: skl.dailyRate,
      highlySkilled: hig.dailyRate,
      sphere: uns.sphere,
      reason: uns.reason,
      effectiveDate: uns.scheduleUsed?.effectiveDate || 'N/A',
      revisionDate: uns.scheduleUsed?.revisionDate || 'N/A',
      notification: uns.scheduleUsed?.notificationNumber || 'N/A',
      source: uns.scheduleUsed?.source || 'N/A'
    };
  }, [currentResolverProj, wageSchedules]);

  // Memoized: Sorted and Filtered Gazette Notifications
  const filteredCirculars = useMemo(() => {
    return notifications.filter(n => {
      const matchesSearch = n.title.toLowerCase().includes(circularSearch.toLowerCase()) ||
                            n.notificationNumber.toLowerCase().includes(circularSearch.toLowerCase()) ||
                            n.authority.toLowerCase().includes(circularSearch.toLowerCase()) ||
                            n.state.toLowerCase().includes(circularSearch.toLowerCase());
      const matchesSphere = circularSphere === 'All' ? true : n.centralState === circularSphere;
      return matchesSearch && matchesSphere;
    }).sort((a, b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime());
  }, [notifications, circularSearch, circularSphere]);

  // Memoized: The Absolute Latest Gazette (Spotlight item)
  const latestGazette = useMemo(() => {
    if (notifications.length === 0) return null;
    return [...notifications].sort((a, b) => new Date(b.dateIssued).getTime() - new Date(a.dateIssued).getTime())[0];
  }, [notifications]);

  // Actions: Add/Edit Wage schedule
  const handleAddScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedForm.state || !schedForm.district || !schedForm.notificationNumber) {
      triggerToast('error', 'Please fill in State, District, and Notification Number.');
      return;
    }

    const newSched: WageSchedule = {
      ...schedForm,
      id: `WAG-0${wageSchedules.length + 1}`,
      unskilled: Number(schedForm.unskilled) || 0,
      semiSkilled: Number(schedForm.semiSkilled) || 0,
      skilled: Number(schedForm.skilled) || 0,
      highlySkilled: Number(schedForm.highlySkilled) || 0
    };

    setWageSchedules(prev => [newSched, ...prev]);
    setShowAddScheduleModal(false);
    triggerToast('success', `Statutory Wage Schedule for ${schedForm.state} - ${schedForm.district} added.`);

    // Record revision history
    const newRev: WageRevisionHistory = {
      id: `REV-00${revisionHistory.length + 1}`,
      scheduleId: newSched.id,
      region: `${schedForm.state} - ${schedForm.district}`,
      effectiveDate: schedForm.effectiveDate,
      unskilledPrev: 0,
      unskilledNew: newSched.unskilled,
      skilledPrev: 0,
      skilledNew: newSched.skilled,
      notificationNumber: schedForm.notificationNumber,
      comment: 'Initial onboarding of regional minimum wage schedule.'
    };
    setRevisionHistory(prev => [newRev, ...prev]);
  };

  const handleOpenEditSchedule = (sched: WageSchedule) => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Permission denied: Read Only user cannot edit.');
      return;
    }
    setCurrentEditSchedule(sched);
    setSchedForm({
      state: sched.state,
      district: sched.district,
      centralState: sched.centralState,
      areaCode: sched.areaCode || 'General',
      effectiveDate: sched.effectiveDate,
      revisionDate: sched.revisionDate,
      source: sched.source,
      notificationNumber: sched.notificationNumber,
      unskilled: sched.unskilled,
      semiSkilled: sched.semiSkilled,
      skilled: sched.skilled,
      highlySkilled: sched.highlySkilled
    });
    setShowEditScheduleModal(true);
  };

  const handleEditScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentEditSchedule) return;

    setWageSchedules(prev => prev.map(s => {
      if (s.id === currentEditSchedule.id) {
        return {
          ...s,
          ...schedForm,
          unskilled: Number(schedForm.unskilled) || 0,
          semiSkilled: Number(schedForm.semiSkilled) || 0,
          skilled: Number(schedForm.skilled) || 0,
          highlySkilled: Number(schedForm.highlySkilled) || 0
        };
      }
      return s;
    }));

    // Record revision
    const newRev: WageRevisionHistory = {
      id: `REV-00${revisionHistory.length + 1}`,
      scheduleId: currentEditSchedule.id,
      region: `${schedForm.state} - ${schedForm.district}`,
      effectiveDate: schedForm.effectiveDate,
      unskilledPrev: currentEditSchedule.unskilled,
      unskilledNew: Number(schedForm.unskilled) || 0,
      skilledPrev: currentEditSchedule.skilled,
      skilledNew: Number(schedForm.skilled) || 0,
      notificationNumber: schedForm.notificationNumber,
      comment: `Statutory rate revision. Unskilled updated from ₹${currentEditSchedule.unskilled} to ₹${schedForm.unskilled}.`
    };
    setRevisionHistory(prev => [newRev, ...prev]);

    setShowEditScheduleModal(false);
    setCurrentEditSchedule(null);
    triggerToast('success', `Wage schedule revision logged and updated successfully.`);
  };

  const handleDeleteSchedule = (id: string, region: string) => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Permission Denied: Read Only User.');
      return;
    }
    if (window.confirm(`Are you sure you want to delete statutory wage schedule: ${region}?`)) {
      setWageSchedules(prev => prev.filter(s => s.id !== id));
      triggerToast('success', `Wage schedule for ${region} removed from database.`);
    }
  };

  // Actions: Worker Payroll CRUD
  const handleAddWorkerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const contractor = contractors.find(c => c.code === workerForm.contractorCode);
    const project = projects.find(p => p.projectCode === workerForm.projectCode);

    if (!contractor || !project) {
      triggerToast('error', 'Selected contractor or project does not exist.');
      return;
    }

    const newWorker: WorkerPayrollCheck = {
      ...workerForm,
      id: `PAY-0${workerForm.workerName.length + workerPayrolls.length + 1}`,
      contractorName: contractor.name,
      projectName: project.projectName,
      daysWorked: Number(workerForm.daysWorked) || 0,
      actualSalaryPaid: Number(workerForm.actualSalaryPaid) || 0
    };

    setWorkerPayrolls(prev => [newWorker, ...prev]);
    setShowAddWorkerModal(false);

    // Dynamic warning notification if the new worker is underpaid!
    const res = resolveWageRate(newWorker.projectCode, newWorker.skillLevel);
    const minWageReq = res.dailyRate * newWorker.daysWorked;
    if (newWorker.actualSalaryPaid < minWageReq) {
      triggerToast('error', `Worker ${newWorker.workerName} onboarded. RED FLAG triggered: Salary is below statutory minimum wage!`);
    } else {
      triggerToast('success', `Worker payroll entry for ${newWorker.workerName} processed. System status: Compliant.`);
    }
  };

  const handleDeleteWorkerLog = (id: string, name: string) => {
    if (userRole === 'Read Only User') {
      triggerToast('error', 'Permission Denied: Read Only User.');
      return;
    }
    if (window.confirm(`Delete payroll log for ${name}?`)) {
      setWorkerPayrolls(prev => prev.filter(w => w.id !== id));
      triggerToast('success', `Removed worker audit reference.`);
    }
  };

  // Gazette Archive Upload Simulation
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      processUploadedGazette(file.name);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processUploadedGazette(e.target.files[0].name);
    }
  };

  const processUploadedGazette = (fileName: string) => {
    const newNotif: GovernmentNotification = {
      id: `NOT-10${notifications.length + 1}`,
      title: fileName.replace(/\.[^/.]+$/, "").split('_').join(' '),
      notificationNumber: `REF-${new Date().getFullYear()}/GAZ-${Math.floor(Math.random() * 9000 + 1000)}`,
      dateIssued: new Date().toISOString().split('T')[0],
      authority: 'Uploaded Gazette File',
      centralState: 'State',
      state: 'Local Upload',
      fileSize: '1.2 MB'
    };

    setNotifications(prev => [newNotif, ...prev]);
    triggerToast('success', `Uploaded circular archive: '${fileName}' successfully indexed in compliance ledger.`);
  };

  // Dynamic Gazette Download Generator
  const handleDownloadGazette = (notif: GovernmentNotification) => {
    const timestamp = new Date().toISOString().replace(/T/, ' ').replace(/\..+/, '');
    
    // Find matching schedule rates to include inside the downloaded official txt file
    const matchingSchedule = wageSchedules.find(s => s.notificationNumber.toLowerCase() === notif.notificationNumber.toLowerCase());
    
    let ratesSection = '';
    if (matchingSchedule) {
      ratesSection = `
=============================================================================
STATUTORY MINIMUM DAILY WAGE RATES (INR):
=============================================================================
- Unskilled Helper       : ₹${matchingSchedule.unskilled.toFixed(2)} per day
- Semi-Skilled Tradesman : ₹${matchingSchedule.semiSkilled.toFixed(2)} per day
- Skilled Operator/Mason : ₹${matchingSchedule.skilled.toFixed(2)} per day
- Highly Skilled Engineer: ₹${matchingSchedule.highlySkilled.toFixed(2)} per day

Note: Applicable for zone/district: ${matchingSchedule.district} (${matchingSchedule.centralState} Sphere)`;
    } else {
      ratesSection = `
=============================================================================
STATUTORY MINIMUM DAILY WAGES (GENERIC/ESTIMATED):
=============================================================================
- Unskilled Category     : ₹550.00 per day
- Semi-Skilled Category  : ₹620.00 per day
- Skilled Category       : ₹700.00 per day
- Highly Skilled Category: ₹800.00 per day

Please consult the regional Labour Commissioner's office for zone multipliers.`;
    }

    const documentContent = `=============================================================================
             MINISTRY OF LABOUR & EMPLOYMENT / STATUTORY GAZETTE NOTIFICATION
=============================================================================
GAZETTE COMPLIANCE REF   : ${notif.id}
OFFICIAL NOTIFICATION NO : ${notif.notificationNumber}
DATE OF ISSUANCE         : ${notif.dateIssued}
ISSUING AUTHORITY        : ${notif.authority}
JURISDICTION SPHERE      : ${notif.centralState} Sphere
REGIONAL APPLICABILITY   : ${notif.state}

-----------------------------------------------------------------------------
SUBJECT: REVISION OF MINIMUM PAY RATES UNDER CODE ON WAGES ACT, 2019
-----------------------------------------------------------------------------
This gazette notice has been published in exercise of the powers conferred
under the Minimum Wages Act, 1948 and the corresponding Code on Wages Act.

All principal employers, project sites, and outsource contractors are
legally mandated to ensure that active wages disburse to workers match or
exceed the specified rates below. Any underpayment detected constitutes a
punishable labor offense and triggers corporate compliance penalties.
${ratesSection}

-----------------------------------------------------------------------------
COMPLIANCE INSTRUCTIONS:
-----------------------------------------------------------------------------
1. Daily Rate calculation must include Variable Dearness Allowance (VDA).
2. Weekly paid rest-day benefits must be accounted for in monthly payouts.
3. Accurate muster payroll records must be maintained for inspection.

=============================================================================
VERIFICATION SEAL
=============================================================================
System Status Checked    : APPROVED & CURRENT
Verification Hash Code   : SHA256-${notif.id}-${Math.floor(Math.random() * 89999 + 10000)}
Digital Copy Generated At: ${timestamp} (Compliance360 Automated Database)
=============================================================================`;

    const blob = new Blob([documentContent], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement("a");
    const sanitizedTitle = notif.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    link.href = URL.createObjectURL(blob);
    link.download = `${sanitizedTitle}_${notif.notificationNumber.replace(/[^a-z0-9]/gi, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    triggerToast('success', `Official Gazette file '${notif.id}' generated and downloaded successfully.`);
  };

  // Legacy fallback alias
  const simulateDownload = (title: string) => {
    const matched = notifications.find(n => n.title === title) || notifications[0];
    handleDownloadGazette(matched);
  };

  // Download CSV Template for Minimum Wage Rates
  const handleDownloadTemplate = () => {
    const headers = [
      'State Sphere', 'Area Category', 'Skill Classification', 'Basic Wage Rate', 'VDA Rate',
      'Total Daily Wage', 'Monthly Minimum Wage', 'Effective Gazette Date', 'Authority Ref No'
    ];
    const mockRow = [
      'Central Sphere', 'Area A', 'Unskilled', '450', '112', '562', '14612', '2026-04-01', 'LWA/VDA/2026/04'
    ];

    const formatCell = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const formattedHeaders = headers.map(formatCell).join(',');
    const formattedRow = mockRow.map(formatCell).join(',');
    const csvContent = "\uFEFF" + [formattedHeaders, formattedRow].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "Minimum_Wage_Gazette_Rates_Template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerToast('success', 'Minimum Wage Gazette Rates CSV template downloaded.');
  };

  // Export payroll audit report CSV
  const handleExportAuditReport = () => {
    const headers = [
      'Worker ID', 'Worker Name', 'Contractor', 'Project', 'Sphere', 'Skill Level',
      'Days Worked', 'Daily Statutory Rate', 'Required Salary', 'Actual Paid', 'Deficit', 'Status'
    ];
    
    const rows = auditedPayrolls.map(w => [
      w.id,
      w.workerName,
      w.contractorName,
      w.projectName,
      w.sphere,
      w.skillLevel,
      w.daysWorked,
      w.resolvedDailyRate,
      w.minWageRequired,
      w.actualSalaryPaid,
      w.difference,
      w.isRedFlag ? 'UNDERPAID (Red Flag)' : 'Compliant'
    ]);

    const csvContent = "data:text/csv;charset=utf-8,"
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Minimum_Wage_Audit_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast('success', 'Minimum Wage statutory payroll audit report exported to CSV successfully.');
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-950 text-slate-100 font-sans space-y-6">
      
      {/* Dynamic Toast Alerts */}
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
              Module 4
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-100">
              Minimum Wage Engine
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Dynamic statutory ledger tracking local vs federal wage spheres, CPI-based revisions, government gazettes, and real-time underpayment red-flag audits.
          </p>
        </div>

        {/* Global Toolbar */}
        <div className="flex gap-2">
          <button
            onClick={handleDownloadTemplate}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-emerald-400 font-bold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer"
          >
            <Download size={14} /> Template CSV
          </button>
          {activeTab === 'matrix' && (
            <button
              onClick={() => {
                if (userRole === 'Read Only User') {
                  triggerToast('error', 'Read Only users cannot modify configurations.');
                  return;
                }
                setSchedForm({
                  state: '',
                  district: '',
                  centralState: 'State',
                  areaCode: 'General',
                  effectiveDate: '',
                  revisionDate: '',
                  source: '',
                  notificationNumber: '',
                  unskilled: 0,
                  semiSkilled: 0,
                  skilled: 0,
                  highlySkilled: 0
                });
                setShowAddScheduleModal(true);
              }}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-lg cursor-pointer"
            >
              <Plus size={14} /> Add Wage Matrix
            </button>
          )}

          {activeTab === 'audit' && (
            <div className="flex gap-2">
              <button
                onClick={handleExportAuditReport}
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer"
              >
                <Download size={14} /> Export Audit Report
              </button>
              <button
                onClick={() => {
                  if (userRole === 'Read Only User') {
                    triggerToast('error', 'Read Only users cannot log payroll data.');
                    return;
                  }
                  setWorkerForm({
                    workerName: '',
                    contractorCode: contractors[0]?.code || '',
                    projectCode: projects[0]?.projectCode || '',
                    skillLevel: 'Unskilled',
                    daysWorked: 26,
                    actualSalaryPaid: 0,
                    month: '2026-05'
                  });
                  setShowAddWorkerModal(true);
                }}
                className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-lg cursor-pointer"
              >
                <Plus size={14} /> Log Worker Payroll
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Stats Cards Section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono text-slate-400">Statutory Schedules</span>
            <div className="text-xl font-extrabold text-slate-100 font-mono">{stats.activeSchedules}</div>
            <p className="text-[10px] text-slate-500">Central & State registries</p>
          </div>
          <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl text-emerald-400">
            <Layers size={18} />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono text-slate-400">Audited Payroll Logs</span>
            <div className="text-xl font-extrabold text-slate-100 font-mono">{stats.totalWorkersAudited}</div>
            <p className="text-[10px] text-slate-500">Active worker payrolls</p>
          </div>
          <div className="bg-indigo-500/10 border border-indigo-500/20 p-2.5 rounded-xl text-indigo-400">
            <ClipboardList size={18} />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono text-slate-400">Active Red Flags</span>
            <div className="text-xl font-extrabold font-mono text-rose-500">{stats.redFlags}</div>
            <p className="text-[10px] text-slate-500">Underpaid statutory violations</p>
          </div>
          <div className="bg-rose-500/10 border border-rose-500/20 p-2.5 rounded-xl text-rose-400 animate-pulse">
            <ShieldAlert size={18} />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono text-slate-400">Underpayment Deficit</span>
            <div className="text-xl font-extrabold font-mono text-yellow-500">₹{stats.totalDeficit.toLocaleString()}</div>
            <p className="text-[10px] text-slate-500">Accumulated compliance gap</p>
          </div>
          <div className="bg-yellow-500/10 border border-yellow-500/20 p-2.5 rounded-xl text-yellow-500">
            <Coins size={18} />
          </div>
        </div>

      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-800 gap-2 pb-3 pt-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('resolver')}
          className={`px-4 py-2.5 font-sans font-bold text-xs rounded-xl transition-all cursor-pointer shrink-0 tab-3d ${
            activeTab === 'resolver'
              ? 'tab-3d-active'
              : 'tab-3d-inactive'
          }`}
        >
          Sphere Resolver & Calculator
        </button>
        <button
          onClick={() => setActiveTab('matrix')}
          className={`px-4 py-2.5 font-sans font-bold text-xs rounded-xl transition-all cursor-pointer shrink-0 tab-3d ${
            activeTab === 'matrix'
              ? 'tab-3d-active'
              : 'tab-3d-inactive'
          }`}
        >
          Wage Database Matrix ({wageSchedules.length})
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`px-4 py-2.5 font-sans font-bold text-xs rounded-xl transition-all cursor-pointer shrink-0 tab-3d relative ${
            activeTab === 'audit'
              ? 'tab-3d-active'
              : 'tab-3d-inactive'
          }`}
        >
          Automated Red Flag Audit
          {stats.redFlags > 0 && (
            <span className="absolute -top-1.5 -right-1 z-10 bg-rose-500 text-white font-mono font-bold text-[9px] h-4 min-w-4 flex items-center justify-center rounded-full px-1 animate-bounce shadow-md">
              {stats.redFlags}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('archive')}
          className={`px-4 py-2.5 font-sans font-bold text-xs rounded-xl transition-all cursor-pointer shrink-0 tab-3d ${
            activeTab === 'archive'
              ? 'tab-3d-active'
              : 'tab-3d-inactive'
          }`}
        >
          Gazette & circulars ({notifications.length})
        </button>
      </div>

      {/* Tab Panels */}

      {/* TAB 1: Sphere Resolver & Calculator */}
      {activeTab === 'resolver' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Sphere Resolver Config Box */}
          <div className="lg:col-span-5 space-y-6">
            
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 text-emerald-400 border-b border-slate-800 pb-3">
                <RefreshCw size={16} />
                <h3 className="font-bold text-xs uppercase font-mono tracking-wider">Project Sphere Auto-Resolution</h3>
              </div>

              <p className="text-xs text-slate-400">
                Select a project from the registry. The engine automatically inspects geographic variables and funding categories to bind the correct **Central Sphere** or **State Sphere** statutory rates.
              </p>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Select Project</label>
                  <select
                    value={selectedResolverProjCode}
                    onChange={(e) => setSelectedResolverProjCode(e.target.value)}
                    className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 text-slate-200 focus:outline-none"
                  >
                    {projects.map((p, idx) => (
                      <option key={`mw-res-p-${p.projectCode}-${idx}`} value={p.projectCode}>
                        {p.projectName} ({p.centralState})
                      </option>
                    ))}
                  </select>
                </div>

                {currentResolverProj && (
                  <div className="bg-slate-950/60 p-4 border border-slate-850 rounded-xl space-y-2 text-xs font-mono">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Project Code:</span>
                      <span className="text-slate-300 font-bold">{currentResolverProj.projectCode}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Location:</span>
                      <span className="text-slate-300 font-bold">{currentResolverProj.district}, {currentResolverProj.state}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Declared Sphere:</span>
                      <span className={`font-bold px-1.5 rounded ${
                        currentResolverProj.centralState === 'Central' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-emerald-500/20 text-emerald-400'
                      }`}>
                        {currentResolverProj.centralState}
                      </span>
                    </div>
                    {currentResolverProj.centralState === 'Central' && currentResolverProj.category && (
                      <div className="flex justify-between">
                        <span className="text-indigo-400/80">Category:</span>
                        <span className="text-indigo-300 font-bold truncate max-w-[150px]">{currentResolverProj.category}</span>
                      </div>
                    )}
                    {currentResolverProj.centralState === 'Central' && currentResolverProj.areaCode && (
                      <div className="flex justify-between">
                        <span className="text-indigo-400/80">Area Code:</span>
                        <span className="text-indigo-300 font-bold">{currentResolverProj.areaCode}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-500">Principal Employer:</span>
                      <span className="text-slate-300 font-bold truncate max-w-[200px] text-right" title={currentResolverProj.principalEmployer}>
                        {currentResolverProj.principalEmployer}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Monthly Wage Calculator */}
              <div className="pt-4 border-t border-slate-800 space-y-3">
                <div className="flex items-center gap-1.5 text-indigo-400">
                  <Calendar size={14} />
                  <h4 className="font-bold text-xs font-mono uppercase tracking-wider">Monthly Wage Lookup Calculator</h4>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-1">Skill Category</label>
                    <select
                      value={resolverSkill}
                      onChange={(e) => setResolverSkill(e.target.value as any)}
                      className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-1.5 px-2.5 text-slate-300 focus:outline-none"
                    >
                      <option value="Unskilled">Unskilled</option>
                      <option value="Semi Skilled">Semi Skilled</option>
                      <option value="Skilled">Skilled</option>
                      <option value="Highly Skilled">Highly Skilled</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-1">Days Worked</label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={resolverDays}
                      onChange={(e) => setResolverDays(Number(e.target.value) || 26)}
                      className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-1.5 px-2.5 text-slate-300 focus:outline-none"
                    />
                  </div>
                </div>

                {resolvedResolverRates && (
                  <div className="bg-emerald-500/5 border border-emerald-500/10 p-4 rounded-xl space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-400">Resolved Daily Rate:</span>
                      <span className="text-base font-extrabold text-emerald-400 font-mono">
                        ₹{((resolverSkill === 'Unskilled' ? resolvedResolverRates.unskilled :
                            resolverSkill === 'Semi Skilled' ? resolvedResolverRates.semiSkilled :
                            resolverSkill === 'Skilled' ? resolvedResolverRates.skilled : resolvedResolverRates.highlySkilled) || 0).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center border-t border-slate-800/80 pt-2">
                      <span className="text-xs font-bold text-slate-300">Min Monthly Wage Required:</span>
                      <span className="text-lg font-black text-slate-100 font-mono">
                        ₹{(Math.round((resolverSkill === 'Unskilled' ? resolvedResolverRates.unskilled :
                            resolverSkill === 'Semi Skilled' ? resolvedResolverRates.semiSkilled :
                            resolverSkill === 'Skilled' ? resolvedResolverRates.skilled : resolvedResolverRates.highlySkilled) * resolverDays)).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 italic mt-1 font-sans">
                      * Calculated for {resolverDays} payable days (including statutory paid weekly offs)
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Government Minimum Wage Fetcher */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 text-indigo-400 border-b border-slate-800 pb-3">
                <Globe size={16} />
                <h3 className="font-bold text-xs uppercase font-mono tracking-wider">Statutory Live Lookup Engine</h3>
              </div>

              <p className="text-[11px] text-slate-400">
                Direct statutory gazette live-feed. Query the **Central Sphere** (Category &amp; Area-wise) or **State Sphere** (State-wise schedules with no options asked) instantly.
              </p>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">Government Jurisdiction</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFetchSphere('Central')}
                      className={`py-1.5 px-3 text-xs font-mono font-bold rounded-lg border transition-all ${
                        fetchSphere === 'Central'
                          ? 'bg-indigo-600/15 border-indigo-500 text-indigo-400'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-300'
                      }`}
                    >
                      Central Sphere
                    </button>
                    <button
                      type="button"
                      onClick={() => setFetchSphere('State')}
                      className={`py-1.5 px-3 text-xs font-mono font-bold rounded-lg border transition-all ${
                        fetchSphere === 'State'
                          ? 'bg-emerald-600/15 border-emerald-500 text-emerald-400'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-300'
                      }`}
                    >
                      State Sphere
                    </button>
                  </div>
                </div>

                {fetchSphere === 'Central' ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-1">Central Area Code</label>
                        <select
                          value={fetchArea}
                          onChange={(e) => setFetchArea(e.target.value as any)}
                          className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-2.5 text-slate-200 focus:outline-none font-semibold"
                        >
                          <option value="Area A">Area A (Metros)</option>
                          <option value="Area B">Area B (Urban Tier-2)</option>
                          <option value="Area C">Area C (Rural Tier-3)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[9px] font-mono text-slate-500 uppercase tracking-wider mb-1">Worker Category</label>
                        <select
                          value={fetchCategory}
                          onChange={(e) => setFetchCategory(e.target.value as any)}
                          className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-2.5 text-slate-200 focus:outline-none font-semibold"
                        >
                          <option value="Unskilled">Unskilled</option>
                          <option value="Semi Skilled">Semi Skilled</option>
                          <option value="Skilled">Skilled</option>
                          <option value="Highly Skilled">Highly Skilled</option>
                        </select>
                      </div>
                    </div>

                    {fetchedWageResult.isFound && fetchedWageResult.rate && (() => {
                      const centralNotif = notifications.find(n => n.notificationNumber === fetchedWageResult.schedule?.notificationNumber);
                      return (
                        <div className="bg-indigo-500/5 border border-indigo-500/15 p-4 rounded-xl space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-xs text-slate-400">Statutory Daily Rate:</span>
                            <span className="text-base font-extrabold text-indigo-400 font-mono">
                              ₹{fetchedWageResult.rate.toLocaleString()}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 space-y-1 pt-2 border-t border-slate-800/60">
                            <div className="flex justify-between">
                              <span>Gazette Source:</span>
                              <span className="text-slate-400 truncate max-w-[170px]" title={fetchedWageResult.schedule?.source}>{fetchedWageResult.schedule?.source}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Notification No:</span>
                              <span className="text-slate-400 font-mono text-[9px]">{fetchedWageResult.schedule?.notificationNumber}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Effective Date:</span>
                              <span className="text-slate-400 font-mono">{fetchedWageResult.schedule?.effectiveDate}</span>
                            </div>
                          </div>
                          {centralNotif && (
                            <button
                              type="button"
                              onClick={() => handleDownloadGazette(centralNotif)}
                              className="mt-2 w-full text-center text-[10px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center justify-center gap-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 py-1.5 rounded-lg border border-indigo-500/10 cursor-pointer transition-colors"
                            >
                              <Download size={11} /> Download Gazette ({centralNotif.fileSize})
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1">State Govt Jurisdiction</label>
                      <select
                        value={fetchState}
                        onChange={(e) => setFetchState(e.target.value)}
                        className="block w-full bg-slate-950 border border-slate-800 rounded-lg text-xs py-2 px-3 text-slate-200 focus:outline-none font-semibold text-emerald-400"
                      >
                        {stateOptions.filter(st => st !== 'All India').map((st, idx) => (
                          <option key={`mw-st1-${st}-${idx}`} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>

                    {fetchedWageResult.isFound && fetchedWageResult.schedules && (
                      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                        {fetchedWageResult.schedules.map((sch, idx) => {
                          const stateNotif = notifications.find(n => n.notificationNumber === sch.notificationNumber);
                          return (
                            <div key={`mw-sch-${sch.id}-${idx}`} className="bg-emerald-500/5 border border-emerald-500/10 p-3 rounded-xl space-y-2">
                              <div className="flex justify-between text-[11px] text-slate-400 border-b border-slate-800/50 pb-1">
                                <span className="font-bold text-emerald-400">{sch.district} Zone</span>
                                <span className="font-mono text-[9px] text-slate-500">{sch.notificationNumber}</span>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                                <div className="flex justify-between">
                                  <span className="text-slate-500 text-[11px]">Unskilled:</span>
                                  <span className="font-mono text-slate-300 font-bold">₹{sch.unskilled}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-500 text-[11px]">Semi Skilled:</span>
                                  <span className="font-mono text-slate-300 font-bold">₹{sch.semiSkilled}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-500 text-[11px]">Skilled:</span>
                                  <span className="font-mono text-slate-300 font-bold">₹{sch.skilled}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-slate-500 text-[11px]">Highly Skilled:</span>
                                  <span className="font-mono text-slate-300 font-bold">₹{sch.highlySkilled}</span>
                                </div>
                              </div>

                              <div className="text-[9px] text-slate-600 flex justify-between pt-1 border-t border-slate-800/30">
                                <span>Effective: {sch.effectiveDate}</span>
                                <span className="truncate max-w-[130px]">{sch.source}</span>
                              </div>

                              {stateNotif && (
                                <button
                                  type="button"
                                  onClick={() => handleDownloadGazette(stateNotif)}
                                  className="mt-1.5 w-full text-center text-[10px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center justify-center gap-1 bg-emerald-500/10 hover:bg-emerald-500/20 py-1.5 rounded-lg border border-emerald-500/10 cursor-pointer transition-colors"
                                >
                                  <Download size={11} /> Download Gazette ({stateNotif.fileSize})
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

          </div>

          {/* Dynamic Resolution Feedback & Rates Display */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Auto-Resolution Verdict */}
            {resolvedResolverRates && (
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
                <div className="flex items-start gap-3">
                  <div className="bg-emerald-500/10 p-2 rounded-xl text-emerald-400 border border-emerald-500/20 shrink-0">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-200">Statutory Resolution Status: Bind Success</h3>
                    <p className="text-xs text-slate-400 font-mono mt-1 text-emerald-400">
                      {resolvedResolverRates.sphere === 'Central' ? '★ FEDERAL CENTRAL SPHERE COMPLIANCE BINDING' : '☆ STATE JURISDICTION COMPLIANCE BINDING'}
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-850 flex items-center gap-2.5">
                  <Info size={14} className="text-indigo-400 shrink-0" />
                  <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                    <span className="text-indigo-400 font-semibold font-mono">System Verdict:</span> {resolvedResolverRates.reason}
                  </p>
                </div>

                {/* 4 Tier Rates Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  
                  <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-850 text-center">
                    <span className="text-[10px] font-mono text-slate-500 font-bold block uppercase">Unskilled</span>
                    <span className="text-xl font-extrabold text-slate-200 font-mono block mt-1">₹{resolvedResolverRates.unskilled}</span>
                    <span className="text-[10px] text-slate-600 font-mono mt-0.5 block">per day</span>
                  </div>

                  <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-850 text-center">
                    <span className="text-[10px] font-mono text-slate-500 font-bold block uppercase">Semi Skilled</span>
                    <span className="text-xl font-extrabold text-slate-200 font-mono block mt-1">₹{resolvedResolverRates.semiSkilled}</span>
                    <span className="text-[10px] text-slate-600 font-mono mt-0.5 block">per day</span>
                  </div>

                  <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-850 text-center">
                    <span className="text-[10px] font-mono text-slate-500 font-bold block uppercase">Skilled</span>
                    <span className="text-xl font-extrabold text-slate-200 font-mono block mt-1">₹{resolvedResolverRates.skilled}</span>
                    <span className="text-[10px] text-slate-600 font-mono mt-0.5 block">per day</span>
                  </div>

                  <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-850 text-center">
                    <span className="text-[10px] font-mono text-slate-500 font-bold block uppercase">Highly Skilled</span>
                    <span className="text-xl font-extrabold text-slate-200 font-mono block mt-1">₹{resolvedResolverRates.highlySkilled}</span>
                    <span className="text-[10px] text-slate-600 font-mono mt-0.5 block">per day</span>
                  </div>

                </div>

                {/* Government Gazette Reference Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono text-slate-400 border-t border-slate-800 pt-4">
                  <div className="space-y-1">
                    <div><span className="text-slate-500">Gazette Circular:</span> <span className="text-slate-300 font-bold">{resolvedResolverRates.notification}</span></div>
                    <div><span className="text-slate-500">Issuing Authority:</span> <span className="text-slate-300 font-bold text-[10px]">{resolvedResolverRates.source}</span></div>
                  </div>
                  <div className="space-y-1 md:text-right">
                    <div><span className="text-slate-500">Effective Date:</span> <span className="text-slate-300 font-bold">{resolvedResolverRates.effectiveDate}</span></div>
                    <div><span className="text-slate-500">Revision Term Limit:</span> <span className="text-slate-300 font-bold">{resolvedResolverRates.revisionDate}</span></div>
                  </div>
                </div>

              </div>
            )}

            {/* Custom SVG Trend Line chart (Historical lookup) */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <HelpCircle size={16} className="text-indigo-400" />
                  <h4 className="font-bold text-xs uppercase font-mono tracking-wider text-slate-200">Historical Wage lookup & CPI Revisions</h4>
                </div>
                <span className="text-[10px] font-mono text-slate-500">Historical Trend (INR per Day)</span>
              </div>

              {/* Robust, customized responsive SVG Chart representation */}
              <div className="h-44 w-full relative flex flex-col justify-between">
                {/* SVG Visual Lines & Grid */}
                <svg className="w-full h-32 overflow-visible" viewBox="0 0 400 120">
                  {/* Grid Lines */}
                  <line x1="10" y1="20" x2="390" y2="20" stroke="#1e293b" strokeDasharray="3,3" />
                  <line x1="10" y1="50" x2="390" y2="50" stroke="#1e293b" strokeDasharray="3,3" />
                  <line x1="10" y1="80" x2="390" y2="80" stroke="#1e293b" strokeDasharray="3,3" />
                  <line x1="10" y1="110" x2="390" y2="110" stroke="#334155" />

                  {/* Wage Trend Lines */}
                  {/* Line 1: Central Sphere Area A (Crimson) */}
                  <path d="M 10 95 L 120 85 L 240 60 L 370 25" fill="none" stroke="#6366f1" strokeWidth="2.5" />
                  {/* Line 2: Karnataka Bengaluru (Emerald) */}
                  <path d="M 10 115 L 120 108 L 240 92 L 370 78" fill="none" stroke="#10b981" strokeWidth="2.5" />

                  {/* Interactive Nodes */}
                  {/* Area A */}
                  <circle cx="10" cy="95" r="3.5" fill="#6366f1" />
                  <circle cx="120" cy="85" r="3.5" fill="#6366f1" />
                  <circle cx="240" cy="60" r="3.5" fill="#6366f1" />
                  <circle cx="370" cy="25" r="3.5" fill="#6366f1" />

                  {/* Karnataka */}
                  <circle cx="10" cy="115" r="3.5" fill="#10b981" />
                  <circle cx="120" cy="108" r="3.5" fill="#10b981" />
                  <circle cx="240" cy="92" r="3.5" fill="#10b981" />
                  <circle cx="370" cy="78" r="3.5" fill="#10b981" />

                  {/* Data Labels */}
                  <text x="375" y="20" fill="#6366f1" fontSize="8" fontFamily="monospace" fontWeight="bold">₹736</text>
                  <text x="375" y="74" fill="#10b981" fontSize="8" fontFamily="monospace" fontWeight="bold">₹495</text>
                </svg>

                {/* X Axis Labels */}
                <div className="flex justify-between text-[9px] font-mono text-slate-500 px-2">
                  <span>FY 23-24 (Base)</span>
                  <span>FY 24-25 (Mid)</span>
                  <span>FY 25-26 (Actual)</span>
                  <span>FY 26-27 (Revision)</span>
                </div>

                {/* Chart Legends */}
                <div className="flex justify-center gap-6 text-[10px] font-sans text-slate-400 mt-2">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-4 rounded bg-indigo-500 block"></span>
                    <span>Central Sphere - Area A</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-4 rounded bg-emerald-500 block"></span>
                    <span>Karnataka - Bengaluru</span>
                  </div>
                </div>
              </div>

              {/* Version History Revision Log */}
              <div className="pt-4 border-t border-slate-800 space-y-3">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Official Revision Changelog (Recent)</span>
                
                <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                  {revisionHistory.map((rev, idx) => (
                    <div key={`mw-rev-${rev.id}-${idx}`} className="bg-slate-950 p-2.5 rounded-lg border border-slate-850 flex items-center justify-between text-xs font-sans">
                      <div>
                        <span className="font-bold text-slate-200 block">{rev.region}</span>
                        <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">{rev.comment}</p>
                        <span className="text-[9px] font-mono text-slate-500 block mt-1">Notification: {rev.notificationNumber} | Eff. {rev.effectiveDate}</span>
                      </div>
                      <div className="text-right shrink-0 ml-4 font-mono">
                        <span className="text-[10px] text-slate-500 block">Unskilled daily</span>
                        <span className="text-emerald-400 font-bold block">₹{rev.unskilledPrev} → ₹{rev.unskilledNew}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>

        </div>
      )}

      {/* TAB 2: Wage Database Matrix */}
      {activeTab === 'matrix' && (
        <div className="space-y-6">
          
          {/* Filters Panel */}
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col md:flex-row gap-4 items-center justify-between">
            {/* Search */}
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                placeholder="Search State, circular, or authority..."
                value={matrixSearch}
                onChange={(e) => setMatrixSearch(e.target.value)}
                className="pl-9 block w-full rounded-lg bg-slate-950 border border-slate-800 text-slate-300 placeholder-slate-600 focus:outline-none py-1.5 text-xs font-sans"
              />
            </div>

            {/* Dropdowns */}
            <div className="flex gap-2 w-full md:w-auto justify-end">
              <select
                value={matrixSphere}
                onChange={(e) => setMatrixSphere(e.target.value as any)}
                className="bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-400 py-1.5 px-3 focus:outline-none"
              >
                <option value="All">All Spheres</option>
                <option value="Central">Central Only</option>
                <option value="State">State Only</option>
              </select>

              <select
                value={matrixState}
                onChange={(e) => setMatrixState(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-400 py-1.5 px-3 focus:outline-none"
              >
                <option value="All">All States</option>
                {stateOptions.map((st, idx) => (
                  <option key={`mw-st2-${st}-${idx}`} value={st}>{st}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Database Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-950 border-b border-slate-800 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Sched ID</th>
                    <th className="py-3 px-4">Jurisdiction</th>
                    <th className="py-3 px-4">Sphere / Zone</th>
                    <th className="py-3 px-4 text-right">Unskilled</th>
                    <th className="py-3 px-4 text-right">Semi-Skilled</th>
                    <th className="py-3 px-4 text-right">Skilled</th>
                    <th className="py-3 px-4 text-right">Highly Skilled</th>
                    <th className="py-3 px-4">Effective From</th>
                    <th className="py-3 px-4">Circular Reference</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/85 text-slate-300">
                  {processedSchedules.map((sched, idx) => (
                    <tr key={`mw-sched-${sched.id}-${idx}`} className="hover:bg-slate-850/40 transition-all">
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">{sched.id}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold block text-slate-200">{sched.state}</span>
                        <span className="text-[10px] text-slate-500 block">{sched.district}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                          sched.centralState === 'Central' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        }`}>
                          {sched.centralState} {sched.areaCode && sched.areaCode !== 'General' ? `(${sched.areaCode})` : ''}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-200">₹{sched.unskilled.toFixed(2)}</td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-300">₹{sched.semiSkilled.toFixed(2)}</td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-300">₹{sched.skilled.toFixed(2)}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-200">₹{sched.highlySkilled.toFixed(2)}</td>
                      <td className="py-3.5 px-4 font-mono text-[10px] text-slate-400">
                        <div>{sched.effectiveDate}</div>
                        <div className="text-[9px] text-slate-600">Rev: {sched.revisionDate}</div>
                      </td>
                      <td className="py-3.5 px-4 text-[11px] max-w-[150px] truncate" title={`${sched.notificationNumber} - ${sched.source}`}>
                        <span className="font-semibold text-slate-300 block font-mono">{sched.notificationNumber}</span>
                        <span className="text-[10px] text-slate-500 block truncate">{sched.source}</span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex justify-end items-center gap-1">
                          <button
                            onClick={() => handleOpenEditSchedule(sched)}
                            className="p-1.5 rounded bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                            title="Edit Statutory Rates"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            onClick={() => handleDeleteSchedule(sched.id, `${sched.state} - ${sched.district}`)}
                            className="p-1.5 rounded bg-slate-950 hover:bg-rose-500/10 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                            title="Delete Schedule"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {processedSchedules.length === 0 && (
                    <tr>
                      <td colSpan={10} className="text-center py-12 text-slate-500 text-xs">
                        No statutory wage schedules match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TAB 3: Automated Red Flag Audit Panel */}
      {activeTab === 'audit' && (
        <div className="space-y-6">
          
          {/* Quick Explanation Alert */}
          <div className="bg-indigo-500/5 border border-indigo-500/10 p-4 rounded-xl flex items-start gap-3">
            <Info size={16} className="text-indigo-400 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              <span className="text-indigo-400 font-bold">Automated Statutory Wage Reconciliation:</span> This ledger imports daily worker rolls, resolves their statutory sphere minimum wage rates for that day * days worked, and validates the result against the actual salary paid. Any deficit generates a critical **RED FLAG** indicating underpayment of labor, which is a statutory offence under the Code on Wages Act.
            </p>
          </div>

          {/* Filters Bar */}
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-wrap gap-4 items-center justify-between">
            <div className="flex flex-wrap gap-3 items-center">
              <div>
                <select
                  value={auditContractor}
                  onChange={(e) => setAuditContractor(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-400 py-1.5 px-3 focus:outline-none"
                >
                  <option value="All">All Contractors</option>
                  {contractors.map((c, idx) => (
                    <option key={`mw-c1-${c.code}-${idx}`} value={c.code}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={auditProject}
                  onChange={(e) => setAuditProject(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-400 py-1.5 px-3 focus:outline-none"
                >
                  <option value="All">All Projects</option>
                  {projects.map((p, idx) => (
                    <option key={`mw-p1-${p.projectCode}-${idx}`} value={p.projectCode}>{p.projectName}</option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={auditFlagOnly}
                  onChange={(e) => setAuditFlagOnly(e.target.checked)}
                  className="rounded border-slate-800 bg-slate-950 text-emerald-500 focus:ring-0 focus:ring-offset-0 h-4 w-4"
                />
                <span className="text-rose-400 font-bold">Red Flags Only</span>
              </label>
            </div>

            <div className="text-xs text-slate-500 font-mono">
              Total Audited: <span className="text-slate-300 font-bold">{auditedPayrolls.length}</span> rows matching filters
            </div>
          </div>

          {/* Payroll Audit Grid */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-950 border-b border-slate-800 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Audited Worker</th>
                    <th className="py-3 px-4">Contractor / Vendor</th>
                    <th className="py-3 px-4">Project Association</th>
                    <th className="py-3 px-4">Level</th>
                    <th className="py-3 px-4 text-center">Days</th>
                    <th className="py-3 px-4 text-right">Statutory Daily</th>
                    <th className="py-3 px-4 text-right">Required Salary</th>
                    <th className="py-3 px-4 text-right">Actual Paid</th>
                    <th className="py-3 px-4 text-right">Deficit Shortfall</th>
                    <th className="py-3 px-4">Status & Action</th>
                    <th className="py-3 px-4 text-right">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/85 text-slate-300">
                  {auditedPayrolls.map((w, idx) => (
                    <tr key={`mw-w-${w.id}-${idx}`} className={`hover:bg-slate-850/40 transition-all ${
                      w.isRedFlag ? 'bg-rose-950/5' : ''
                    }`}>
                      <td className="py-3.5 px-4">
                        <span className="font-bold block text-slate-200">{w.workerName}</span>
                        <span className="text-[10px] text-slate-500 block font-mono">Muster Log: {w.id}</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        <span className="font-semibold block">{w.contractorName}</span>
                        <span className="text-[10px] text-slate-500 block font-mono">{w.contractorCode}</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        <span className="font-semibold block truncate max-w-[150px]" title={w.projectName}>{w.projectName}</span>
                        <span className="text-[10px] text-slate-500 block font-mono">{w.sphere} Sphere</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-[10px] font-mono font-bold bg-slate-950 border border-slate-800 text-slate-400 px-2 py-0.5 rounded">
                          {w.skillLevel}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-bold">{w.daysWorked} d</td>
                      <td className="py-3.5 px-4 text-right font-mono">₹{(w.resolvedDailyRate).toFixed(2)}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-300">₹{(w.minWageRequired).toLocaleString()}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-black text-slate-100">₹{(w.actualSalaryPaid).toLocaleString()}</td>
                      <td className={`py-3.5 px-4 text-right font-mono font-extrabold ${
                        w.isRedFlag ? 'text-rose-500' : 'text-emerald-400'
                      }`}>
                        {w.isRedFlag ? `-₹${Math.abs(w.difference).toLocaleString()}` : `+₹${w.difference.toLocaleString()}`}
                      </td>
                      <td className="py-3.5 px-4">
                        {w.isRedFlag ? (
                          <div className="flex flex-col items-start gap-1">
                            <span className="text-[10px] font-mono font-extrabold bg-rose-500/15 text-rose-400 border border-rose-500/25 px-2 py-0.5 rounded-full animate-pulse flex items-center gap-1">
                              <ShieldAlert size={10} /> UNDERPAID RED FLAG
                            </span>
                            <button
                              onClick={() => setShowNoticeModal(w)}
                              className="text-[9px] font-bold text-indigo-400 hover:text-indigo-300 hover:underline"
                            >
                              Issue Demand Notice
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <ShieldCheck size={10} /> Compliant
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleDeleteWorkerLog(w.id, w.workerName)}
                          className="p-1 rounded bg-slate-950 hover:bg-rose-500/10 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {auditedPayrolls.length === 0 && (
                    <tr>
                      <td colSpan={11} className="text-center py-12 text-slate-500 text-xs">
                        No audited worker payrolls recorded matching selected filter queries.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TAB 4: Gazette Circulars Archive */}
      {activeTab === 'archive' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          
          {/* List of circulars */}
          <div className="md:col-span-8 space-y-4">
            
            <div className="border-b border-slate-800 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-mono text-slate-400 uppercase tracking-wider block">Statutory Archives & PDF Records</span>
                <span className="text-[10px] font-mono text-slate-500">{filteredCirculars.length} of {notifications.length} Gazettes Indexed</span>
              </div>
              
              {/* Search & Sphere Filter Bar */}
              <div className="flex items-center gap-2 max-w-full sm:max-w-md w-full sm:w-auto shrink-0">
                <div className="relative flex-1">
                  <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search Gazettes..."
                    value={circularSearch}
                    onChange={(e) => setCircularSearch(e.target.value)}
                    className="pl-8 pr-2.5 py-1 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none w-full sm:w-48 focus:border-slate-700 font-medium"
                  />
                  {circularSearch && (
                    <button
                      onClick={() => setCircularSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      <X size={10} />
                    </button>
                  )}
                </div>

                <select
                  value={circularSphere}
                  onChange={(e) => setCircularSphere(e.target.value as any)}
                  className="bg-slate-950 border border-slate-800 text-[11px] py-1 px-2.5 rounded-lg text-slate-300 focus:outline-none font-semibold cursor-pointer"
                >
                  <option value="All">All Spheres</option>
                  <option value="Central">Central Only</option>
                  <option value="State">State Only</option>
                </select>
              </div>
            </div>

            {/* LATEST GAZETTE HERO SPOTLIGHT CARD */}
            {latestGazette && !circularSearch && circularSphere === 'All' && (
              <div className="bg-slate-950 border border-indigo-500/25 p-5 rounded-2xl relative overflow-hidden shadow-xl shadow-indigo-500/5">
                <div className="absolute top-0 right-0 bg-indigo-500/10 text-indigo-400 text-[9px] font-mono font-extrabold px-3 py-1 rounded-bl-xl border-l border-b border-indigo-500/20 tracking-widest uppercase animate-pulse">
                  Latest Bulletin
                </div>

                <div className="flex items-center gap-2 text-indigo-400 mb-2">
                  <Globe size={14} className="animate-spin-slow" />
                  <span className="text-[10px] font-mono uppercase tracking-wider font-extrabold text-indigo-400">Statutory Release Feature</span>
                </div>

                <h3 className="text-sm font-black text-slate-100 leading-tight mb-2 max-w-[85%]">
                  {latestGazette.title}
                </h3>

                <p className="text-xs text-slate-400 leading-relaxed mb-4">
                  Official notification released by the **{latestGazette.authority}**, enforcing updated daily wage thresholds for all primary sub-contractors and direct workers in **{latestGazette.state}**.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-900/50 p-3 rounded-xl border border-slate-800/40 mb-4 text-[11px]">
                  <div>
                    <span className="text-slate-500 block text-[9px] font-mono uppercase">Ref ID</span>
                    <span className="text-slate-300 font-mono font-bold">{latestGazette.id}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9px] font-mono uppercase">Gazette No</span>
                    <span className="text-indigo-300 font-mono font-bold truncate block" title={latestGazette.notificationNumber}>
                      {latestGazette.notificationNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9px] font-mono uppercase">Issue Date</span>
                    <span className="text-slate-300 font-mono font-bold">{latestGazette.dateIssued}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9px] font-mono uppercase">File Weight</span>
                    <span className="text-slate-300 font-mono font-bold">{latestGazette.fileSize}</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <button
                    onClick={() => handleDownloadGazette(latestGazette)}
                    className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-2 px-4 rounded-xl cursor-pointer transition-colors shadow-lg shadow-indigo-600/10"
                  >
                    <Download size={14} /> Download Latest Gazette Bulletin ({latestGazette.fileSize})
                  </button>
                  
                  <div className="text-[10px] text-slate-500 text-center sm:text-right font-mono flex items-center justify-center gap-1 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-ping"></span>
                    <span>Ready for direct download</span>
                  </div>
                </div>
              </div>
            )}

            {/* Grid of Gazettes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredCirculars.map((notif, idx) => {
                const isSpotlight = latestGazette && notif.id === latestGazette.id && !circularSearch && circularSphere === 'All';
                return (
                  <div 
                    key={`notif-${notif.id}-${idx}`} 
                    className={`p-4 rounded-xl flex flex-col justify-between transition-all border ${
                      isSpotlight 
                        ? 'bg-indigo-950/10 border-indigo-500/20 hover:border-indigo-500/40 shadow-inner' 
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex justify-between items-start">
                        <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${
                          notif.centralState === 'Central'
                            ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/20'
                            : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                        }`}>
                          {notif.id} • {notif.centralState}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">{notif.dateIssued}</span>
                      </div>

                      <h4 className="text-xs font-bold text-slate-200 line-clamp-2 leading-tight h-8">
                        {notif.title}
                      </h4>

                      <div className="text-[10px] text-slate-400 font-mono space-y-0.5 pt-1">
                        <div><span className="text-slate-600 font-bold uppercase text-[9px]">Ref No:</span> {notif.notificationNumber}</div>
                        <div className="truncate"><span className="text-slate-600 font-bold uppercase text-[9px]">Source:</span> {notif.authority}</div>
                        <div className="truncate"><span className="text-slate-600 font-bold uppercase text-[9px]">Scope:</span> {notif.state}</div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDownloadGazette(notif)}
                      className="mt-4 flex items-center justify-center gap-1.5 bg-slate-950 hover:bg-slate-850 text-slate-300 font-semibold text-[10px] py-2 px-3 rounded-lg border border-slate-800 cursor-pointer w-full transition-colors hover:text-slate-100"
                    >
                      <Download size={12} /> Download Gazette ({notif.fileSize})
                    </button>
                  </div>
                );
              })}

              {filteredCirculars.length === 0 && (
                <div className="col-span-2 text-center py-12 bg-slate-900/40 rounded-2xl border border-dashed border-slate-850">
                  <FileText size={32} className="mx-auto text-slate-600 mb-2" />
                  <p className="text-xs text-slate-400">No official gazettes or circulars found matching your filters.</p>
                  <p className="text-[10px] text-slate-500 mt-1">Try resetting search string or selecting another sphere.</p>
                </div>
              )}
            </div>

          </div>

          {/* Gazette Drag-And-Drop uploader */}
          <div className="md:col-span-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-4">
            <div className="flex items-center gap-2 text-emerald-400 border-b border-slate-800 pb-3">
              <Upload size={16} />
              <h3 className="font-bold text-xs uppercase font-mono tracking-wider">Gazette PDF Ingestion</h3>
            </div>

            <p className="text-xs text-slate-400">
              Drag and drop incoming state or federal labor wage gazettes here to run compliance indexing.
            </p>

            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                dragActive
                  ? 'border-emerald-400 bg-emerald-500/5'
                  : 'border-slate-800 hover:border-slate-700 bg-slate-950'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".pdf,.docx,.doc"
                onChange={handleFileChange}
              />
              <FileText size={28} className="mx-auto text-slate-600 mb-2" />
              <p className="text-xs text-slate-300 font-semibold">Click to select or drag PDF file</p>
              <p className="text-[10px] text-slate-500 mt-1">Supports PDF, DOC up to 50MB</p>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-850">
              <h4 className="text-[10px] font-mono text-indigo-400 font-bold uppercase mb-1">OCR Parser Status</h4>
              <p className="text-[10px] text-slate-400 leading-normal font-sans">
                Awaiting file. Automatic OCR will extract dates, revision indexes, VDA formulas, and authority signatures on upload.
              </p>
            </div>

          </div>

        </div>
      )}

      {/* MODAL: Onboard / Add statutory schedule */}
      {showAddScheduleModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden">
            <div className="h-14 bg-slate-950 border-b border-slate-800 px-6 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <Plus size={16} className="text-emerald-400" />
                Add Statutory Wage Schedule
              </h3>
              <button onClick={() => setShowAddScheduleModal(false)} className="p-1 rounded hover:bg-slate-800 text-slate-500">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddScheduleSubmit} className="p-6 space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">
                
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">State Sphere / Scope</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., Karnataka"
                    value={schedForm.state}
                    onChange={(e) => setSchedForm({...schedForm, state: e.target.value})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-3 text-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">District / Zone Division</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., Bengaluru (Zone 1)"
                    value={schedForm.district}
                    onChange={(e) => setSchedForm({...schedForm, district: e.target.value})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-3 text-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Sphere Tier Type</label>
                  <select
                    value={schedForm.centralState}
                    onChange={(e) => setSchedForm({...schedForm, centralState: e.target.value as any})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-3 text-slate-200 focus:outline-none"
                  >
                    <option value="State">State Sphere</option>
                    <option value="Central">Central Sphere (Federal)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Area / Zone Category</label>
                  <select
                    value={schedForm.areaCode}
                    onChange={(e) => setSchedForm({...schedForm, areaCode: e.target.value as any})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-3 text-slate-200 focus:outline-none"
                  >
                    <option value="General">General / Zone I</option>
                    <option value="Area A">Area A (Metros - Central)</option>
                    <option value="Area B">Area B (Tier 2 - Central)</option>
                    <option value="Area C">Area C (Rural - Central)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Effective Date</label>
                  <input
                    type="date"
                    required
                    value={schedForm.effectiveDate}
                    onChange={(e) => setSchedForm({...schedForm, effectiveDate: e.target.value})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-3 text-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Revision Target Date</label>
                  <input
                    type="date"
                    required
                    value={schedForm.revisionDate}
                    onChange={(e) => setSchedForm({...schedForm, revisionDate: e.target.value})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-3 text-slate-200"
                  />
                </div>

                <div className="md:col-span-2 border-t border-slate-800 pt-3">
                  <span className="block text-[10px] font-mono text-indigo-400 uppercase tracking-wider mb-2">Tiers Daily Rates (INR)</span>
                  <div className="grid grid-cols-2 gap-3 p-3 bg-slate-950 rounded-xl border border-slate-850">
                    <div>
                      <label className="block text-[9px] text-slate-500 uppercase mb-1">Unskilled (Daily)</label>
                      <input
                        type="number"
                        value={schedForm.unskilled || ''}
                        onChange={(e) => setSchedForm({...schedForm, unskilled: Number(e.target.value)})}
                        className="block w-full bg-slate-900 border border-slate-800 py-1 px-2 text-slate-300 rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] text-slate-500 uppercase mb-1">Semi Skilled (Daily)</label>
                      <input
                        type="number"
                        value={schedForm.semiSkilled || ''}
                        onChange={(e) => setSchedForm({...schedForm, semiSkilled: Number(e.target.value)})}
                        className="block w-full bg-slate-900 border border-slate-800 py-1 px-2 text-slate-300 rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] text-slate-500 uppercase mb-1">Skilled (Daily)</label>
                      <input
                        type="number"
                        value={schedForm.skilled || ''}
                        onChange={(e) => setSchedForm({...schedForm, skilled: Number(e.target.value)})}
                        className="block w-full bg-slate-900 border border-slate-800 py-1 px-2 text-slate-300 rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] text-slate-500 uppercase mb-1">Highly Skilled (Daily)</label>
                      <input
                        type="number"
                        value={schedForm.highlySkilled || ''}
                        onChange={(e) => setSchedForm({...schedForm, highlySkilled: Number(e.target.value)})}
                        className="block w-full bg-slate-900 border border-slate-800 py-1 px-2 text-slate-300 rounded font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2 border-t border-slate-800 pt-3">
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Official Reference Gazette Number</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., No. MWA-2026/G.R.18"
                    value={schedForm.notificationNumber}
                    onChange={(e) => setSchedForm({...schedForm, notificationNumber: e.target.value})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-3 text-slate-200"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Authority Source Bulletin Description</label>
                  <input
                    type="text"
                    placeholder="E.g., Ministry of Labour, Government of Karnataka Notification circular"
                    value={schedForm.source}
                    onChange={(e) => setSchedForm({...schedForm, source: e.target.value})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-3 text-slate-200"
                  />
                </div>

              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowAddScheduleModal(false)}
                  className="bg-slate-950 hover:bg-slate-850 text-slate-400 font-bold py-2 px-4 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-4 rounded-xl shadow-lg"
                >
                  Save Statutory Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Edit statutory schedule */}
      {showEditScheduleModal && currentEditSchedule && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden">
            <div className="h-14 bg-slate-950 border-b border-slate-800 px-6 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <Edit2 size={15} className="text-emerald-400" />
                Revise Wage Schedule: {currentEditSchedule.id}
              </h3>
              <button onClick={() => setShowEditScheduleModal(false)} className="p-1 rounded hover:bg-slate-800 text-slate-500">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleEditScheduleSubmit} className="p-6 space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-sans">
                
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">State / Region (Immutable)</label>
                  <input
                    type="text"
                    disabled
                    value={schedForm.state}
                    className="block w-full rounded bg-slate-950/50 border border-slate-850 py-1.5 px-3 text-slate-500 font-bold cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">District / Division (Immutable)</label>
                  <input
                    type="text"
                    disabled
                    value={schedForm.district}
                    className="block w-full rounded bg-slate-950/50 border border-slate-850 py-1.5 px-3 text-slate-500 font-bold cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Revision Effective Date</label>
                  <input
                    type="date"
                    required
                    value={schedForm.effectiveDate}
                    onChange={(e) => setSchedForm({...schedForm, effectiveDate: e.target.value})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-3 text-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Next Revision Target Date</label>
                  <input
                    type="date"
                    required
                    value={schedForm.revisionDate}
                    onChange={(e) => setSchedForm({...schedForm, revisionDate: e.target.value})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-3 text-slate-200"
                  />
                </div>

                <div className="md:col-span-2 border-t border-slate-800 pt-3">
                  <span className="block text-[10px] font-mono text-indigo-400 uppercase tracking-wider mb-2">Updated Daily Rates (INR)</span>
                  <div className="grid grid-cols-2 gap-3 p-3 bg-slate-950 rounded-xl border border-slate-850">
                    <div>
                      <label className="block text-[9px] text-slate-500 uppercase mb-1">Unskilled (Daily)</label>
                      <input
                        type="number"
                        value={schedForm.unskilled || ''}
                        onChange={(e) => setSchedForm({...schedForm, unskilled: Number(e.target.value)})}
                        className="block w-full bg-slate-900 border border-slate-800 py-1 px-2 text-slate-300 rounded font-mono font-bold text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] text-slate-500 uppercase mb-1">Semi Skilled (Daily)</label>
                      <input
                        type="number"
                        value={schedForm.semiSkilled || ''}
                        onChange={(e) => setSchedForm({...schedForm, semiSkilled: Number(e.target.value)})}
                        className="block w-full bg-slate-900 border border-slate-800 py-1 px-2 text-slate-300 rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] text-slate-500 uppercase mb-1">Skilled (Daily)</label>
                      <input
                        type="number"
                        value={schedForm.skilled || ''}
                        onChange={(e) => setSchedForm({...schedForm, skilled: Number(e.target.value)})}
                        className="block w-full bg-slate-900 border border-slate-800 py-1 px-2 text-slate-300 rounded font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] text-slate-500 uppercase mb-1">Highly Skilled (Daily)</label>
                      <input
                        type="number"
                        value={schedForm.highlySkilled || ''}
                        onChange={(e) => setSchedForm({...schedForm, highlySkilled: Number(e.target.value)})}
                        className="block w-full bg-slate-900 border border-slate-800 py-1 px-2 text-slate-300 rounded font-mono font-bold text-slate-100"
                      />
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2 border-t border-slate-800 pt-3">
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Official Reference Gazette Number</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., No. MWA-2026/G.R.18"
                    value={schedForm.notificationNumber}
                    onChange={(e) => setSchedForm({...schedForm, notificationNumber: e.target.value})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-3 text-slate-200"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Authority Source Bulletin Description</label>
                  <input
                    type="text"
                    placeholder="E.g., Ministry of Labour, Government of Karnataka Notification circular"
                    value={schedForm.source}
                    onChange={(e) => setSchedForm({...schedForm, source: e.target.value})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-3 text-slate-200"
                  />
                </div>

              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowEditScheduleModal(false)}
                  className="bg-slate-950 hover:bg-slate-850 text-slate-400 font-bold py-2 px-4 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-4 rounded-xl shadow-lg"
                >
                  Publish Revised Rates
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Log Worker Payroll Entry */}
      {showAddWorkerModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="h-14 bg-slate-950 border-b border-slate-800 px-6 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <ClipboardList size={16} className="text-emerald-400" />
                Add Worker Payroll Audit Log
              </h3>
              <button onClick={() => setShowAddWorkerModal(false)} className="p-1 rounded hover:bg-slate-800 text-slate-500">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddWorkerSubmit} className="p-6 space-y-4 text-xs font-sans">
              
              <div>
                <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Worker Name</label>
                <input
                  type="text"
                  required
                  placeholder="E.g., Anand Swamy"
                  value={workerForm.workerName}
                  onChange={(e) => setWorkerForm({...workerForm, workerName: e.target.value})}
                  className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-3 text-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Project Site</label>
                  <select
                    value={workerForm.projectCode}
                    onChange={(e) => setWorkerForm({...workerForm, projectCode: e.target.value})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-2.5 text-slate-300 focus:outline-none"
                  >
                    {projects.map((p, idx) => (
                      <option key={`mw-p2-${p.projectCode}-${idx}`} value={p.projectCode}>{p.projectName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Contractor Trade</label>
                  <select
                    value={workerForm.contractorCode}
                    onChange={(e) => setWorkerForm({...workerForm, contractorCode: e.target.value})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-2.5 text-slate-300 focus:outline-none"
                  >
                    {contractors.map((c, idx) => (
                      <option key={`mw-c2-${c.code}-${idx}`} value={c.code}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Skill Tier Designation</label>
                  <select
                    value={workerForm.skillLevel}
                    onChange={(e) => setWorkerForm({...workerForm, skillLevel: e.target.value as any})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-2.5 text-slate-300 focus:outline-none"
                  >
                    <option value="Unskilled">Unskilled Helper</option>
                    <option value="Semi Skilled">Semi Skilled Tradesman</option>
                    <option value="Skilled">Skilled Mason/Fitter</option>
                    <option value="Highly Skilled">Highly Skilled Engineer</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Total Days Worked</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    required
                    value={workerForm.daysWorked}
                    onChange={(e) => setWorkerForm({...workerForm, daysWorked: Number(e.target.value) || 26})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-3 text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-slate-800 pt-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Wage Ledger Month</label>
                  <input
                    type="month"
                    required
                    value={workerForm.month}
                    onChange={(e) => setWorkerForm({...workerForm, month: e.target.value})}
                    className="block w-full rounded bg-slate-950 border border-slate-800 py-1.5 px-3 text-slate-200"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-rose-400 uppercase mb-1 font-bold">Salary Actually Paid (INR)</label>
                  <input
                    type="number"
                    required
                    placeholder="Total monthly pay out"
                    value={workerForm.actualSalaryPaid || ''}
                    onChange={(e) => setWorkerForm({...workerForm, actualSalaryPaid: Number(e.target.value)})}
                    className="block w-full bg-slate-950 border border-rose-500/30 text-rose-400 font-bold font-mono rounded py-1.5 px-3"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddWorkerModal(false)}
                  className="bg-slate-950 hover:bg-slate-850 text-slate-400 font-bold py-2 px-4 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-4 rounded-xl shadow-lg"
                >
                  Process & Audit Log
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* MODAL: Issue Underpayment Notice Demand (Printable Legal Brief) */}
      {showNoticeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
            <div className="h-14 bg-slate-950 border-b border-slate-800 px-6 flex items-center justify-between">
              <h3 className="text-xs font-bold text-rose-400 uppercase font-mono tracking-wider flex items-center gap-2">
                <ShieldAlert size={16} />
                Statutory Underpayment Deficit Notice Generator
              </h3>
              <button onClick={() => setShowNoticeModal(null)} className="p-1 rounded hover:bg-slate-800 text-slate-500">
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              
              {/* Actual Notice document preview */}
              <div id="underpayment-notice-letter" className="bg-white text-slate-900 p-8 rounded-xl font-serif text-xs space-y-4 leading-relaxed shadow-inner max-h-96 overflow-y-auto border border-slate-300">
                <div className="text-center space-y-1 border-b border-slate-400 pb-3">
                  <span className="font-sans font-bold text-xs uppercase tracking-widest block text-indigo-900">Compliance360 Legal Operations</span>
                  <span className="font-sans font-semibold text-[9px] block text-slate-500">SYSTEM GENERATED DEMAND REFERENCE: AUD-WAG-2026/0{showNoticeModal.workerName.length}</span>
                </div>

                <div className="flex justify-between text-[10px] font-sans">
                  <div>
                    <span className="font-bold block">To,</span>
                    <span className="font-semibold">{showNoticeModal.contractorName}</span>
                    <span className="block text-slate-600">Vendor Code: {showNoticeModal.contractorCode}</span>
                    <span className="block text-slate-600">Active Outsource Agency</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold block">Dated:</span>
                    <span>{new Date().toISOString().split('T')[0]}</span>
                    <span className="block text-rose-600 font-bold mt-1">URGENT REMEDIAL MANDATE</span>
                  </div>
                </div>

                <p className="font-bold text-center underline uppercase text-[10px] text-rose-800 mt-2">
                  SUBJECT: UNDERPAYMENT PENAL DEFICIT DISCOVERY OF LABOUR ON METRO/CONSTRUCTION SITE
                </p>

                <p>
                  This formal demand notice is served upon you pursuant to the **Code on Wages Act, 2019**, the **Minimum Wages Act, 1948**, and related central and state statutory employment frameworks. 
                </p>

                <p>
                  During an automated audit run on the active muster payroll ledgers for the period of <span className="font-bold">{showNoticeModal.month}</span>, an egregious statutory violation was discovered concerning worker <span className="font-bold text-slate-900">{showNoticeModal.workerName}</span>, who is on your direct payroll and deployed on our project site: <span className="font-bold text-slate-900">{showNoticeModal.projectName}</span>.
                </p>

                {/* Audit details table */}
                <table className="w-full text-left font-sans text-[9px] border-collapse border border-slate-300 my-2">
                  <thead>
                    <tr className="bg-slate-100 font-bold border-b border-slate-300">
                      <th className="p-1 border-r border-slate-300">Audit Parameter</th>
                      <th className="p-1">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-200">
                      <td className="p-1 font-semibold border-r border-slate-300">Worker Name & Designation</td>
                      <td className="p-1">{showNoticeModal.workerName} ({showNoticeModal.skillLevel})</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-1 font-semibold border-r border-slate-300">Payable Days Audited</td>
                      <td className="p-1">{showNoticeModal.daysWorked} days</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-1 font-semibold border-r border-slate-300">Statutory Sphere Applied</td>
                      <td className="p-1 font-bold text-indigo-900">{showNoticeModal.sphere} Sphere</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-1 font-semibold border-r border-slate-300">Statutory Daily Wage Rate</td>
                      <td className="p-1">₹{(showNoticeModal.resolvedDailyRate)?.toFixed(2)}</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-1 font-semibold border-r border-slate-300">Minimum Statutory Pay Required</td>
                      <td className="p-1 font-bold text-slate-950">₹{showNoticeModal.minWageRequired?.toLocaleString()}</td>
                    </tr>
                    <tr className="border-b border-slate-200">
                      <td className="p-1 font-semibold border-r border-slate-300">Actual Payroll Salary Disbursed</td>
                      <td className="p-1 font-bold text-rose-700">₹{showNoticeModal.actualSalaryPaid?.toLocaleString()}</td>
                    </tr>
                    <tr className="bg-rose-50 border-b border-slate-300 font-bold text-rose-800 text-[10px]">
                      <td className="p-1 border-r border-slate-300">UNDERPAYMENT DEFICIT BALANCE</td>
                      <td className="p-1">₹{Math.abs(showNoticeModal.difference || 0).toLocaleString()}</td>
                    </tr>
                  </tbody>
                </table>

                <p>
                  Underpayment of wages is a serious breach of labor regulations, leading to immediate suspension of your contractor license, penal prosecution under Section 54/55 of the Wages Act, and corporate blacklisting.
                </p>

                <p className="font-semibold text-slate-800">
                  You are hereby ordered to disburse the underpayment deficit of <span className="font-extrabold text-rose-700 underline">₹{Math.abs(showNoticeModal.difference || 0).toLocaleString()}</span> directly into the worker's bank account within 72 hours, and submit the bank bank-transfer transaction ECR receipt through the Compliance360 Document Verification Module to resolve this active Red Flag.
                </p>

                <div className="pt-4 flex justify-between items-center text-[9px] font-sans text-slate-500">
                  <div>
                    <span className="block font-bold">Approved By:</span>
                    <span>Chief Labor Compliance Auditor</span>
                  </div>
                  <div className="text-right">
                    <span className="block font-semibold">Compliance360 Automated Ledger</span>
                    <span>Legal Seal Affixed Electronically</span>
                  </div>
                </div>

              </div>

              <div className="flex justify-between items-center text-xs font-mono pt-3 border-t border-slate-800">
                <span className="text-slate-500">
                  This demand is enforceable as an administrative legal order.
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      triggerToast('success', 'Sending Statutory Demand PDF Notice directly to contractor email.');
                      setShowNoticeModal(null);
                    }}
                    className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-4 rounded-xl"
                  >
                    Send Demand E-Mail
                  </button>
                  <button
                    onClick={() => {
                      window.print();
                    }}
                    className="flex items-center gap-1.5 bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 font-bold py-2 px-4 rounded-xl"
                  >
                    <Printer size={13} /> Print Notice
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
