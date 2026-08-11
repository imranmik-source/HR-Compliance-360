/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, Project, SubContractor, ComplianceRecord, ArbitrationCase, AuditLog, UserAccount, CompanyProfile } from './types';
import {
  INITIAL_PROJECTS,
  INITIAL_CONTRACTORS,
  INITIAL_COMPLIANCE_RECORDS,
  INITIAL_ARBITRATION_CASES,
  INITIAL_AUDIT_LOGS,
  INITIAL_USERS
} from './data';

import AuthView from './components/AuthView';
import Sidebar, { ActiveModule } from './components/Sidebar';
import Header from './components/Header';
import DashboardView from './components/DashboardView';
import ProjectMasterView from './components/ProjectMasterView';
import ContractorMasterView from './components/ContractorMasterView';
import MinimumWageEngineView from './components/MinimumWageEngineView';
import PaymentOfWagesAuditView from './components/PaymentOfWagesAuditView';
import EPFReconciliationView from './components/EPFReconciliationView';
import ESICReconciliationView from './components/ESICReconciliationView';
import VerificationView from './components/VerificationView';
import AuditView from './components/AuditView';
import ReportsView from './components/ReportsView';
import LabourArbitrationView from './components/LabourArbitrationView';
import SettingsView from './components/SettingsView';
import AuditLogsView from './components/AuditLogsView';
import OtherModules from './components/OtherModules';
import HRChatbot from './components/HRChatbot';

import { fetchCollection, createDocument, deleteDocument, syncCollectionDiff, testConnection } from './lib/firebase';
import { logout as firebaseLogout, auth } from './lib/firebaseAuth';

// Helper functions for persistent state synchronization
const MOCK_PROJECT_CODES = ['PRJ-2026-001', 'PRJ-2026-002', 'PRJ-2026-003'];

const sanitizeLocalProjects = (list: Project[]): Project[] => {
  if (!Array.isArray(list)) return [];
  return list.filter(p => p && p.projectCode && !MOCK_PROJECT_CODES.includes(p.projectCode.trim()));
};

const loadLocalArray = <T,>(key: string, fallback: T[]): T[] => {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error(`Error loading ${key} from localStorage:`, e);
  }
  return fallback;
};

const saveLocalArray = <T,>(key: string, data: T[]) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error(`Error saving ${key} to localStorage:`, e);
    // Safe fallback if localStorage QuotaExceededError occurs with large collections: strip heavy base64/attachments
    try {
      const sanitized = data.map((item: any) => {
        if (item && typeof item === 'object') {
          const { documents, ...rest } = item;
          return rest;
        }
        return item;
      });
      localStorage.setItem(key, JSON.stringify(sanitized));
      console.warn(`Sanitized and preserved ${data.length} records for ${key} in localStorage.`);
    } catch (err2) {
      console.error(`Failed fallback saving ${key} to localStorage:`, err2);
    }
  }
};

const mergeCollections = <T extends Record<string, any>>(cloudItems: T[], localItems: T[], keyField: string): T[] => {
  const map = new Map<string, T>();
  // 1. Put cloud items first
  for (const item of cloudItems) {
    if (item && item[keyField]) {
      map.set(String(item[keyField]), item);
    }
  }
  // 2. Put local items on top so local entries & edits take precedence and are never wiped
  for (const item of localItems) {
    if (item && item[keyField]) {
      const existing = map.get(String(item[keyField]));
      map.set(String(item[keyField]), existing ? { ...existing, ...item } : item);
    }
  }
  return Array.from(map.values());
};

const mergeContractorsCollection = (cloudItems: SubContractor[], localItems: SubContractor[]): SubContractor[] => {
  const map = new Map<string, SubContractor>();
  const getContractorKey = (c: SubContractor) => {
    if (c.id) return c.id;
    const codeClean = (c.code || '').trim().toUpperCase();
    const scopeClean = (c.scope || '').trim().toUpperCase();
    const epfClean = (c.epfCode || '').trim().toUpperCase();
    return `${codeClean}___${scopeClean}___${epfClean}`;
  };

  for (const item of cloudItems) {
    if (item && item.code) {
      map.set(getContractorKey(item), item);
    }
  }
  for (const item of localItems) {
    if (item && item.code) {
      const key = getContractorKey(item);
      const existing = map.get(key);
      map.set(key, existing ? { ...existing, ...item } : item);
    }
  }
  return Array.from(map.values());
};

export default function App() {
  // Authentication State - persist Super Admin session so re-login is not required
  const [currentUser, setCurrentUser] = useState<{ uid: string; name: string; email: string; role: any } | null>(() => {
    const saved = localStorage.getItem('compliance360_active_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    // Default Super Admin session for immediate access without repetitive login prompts
    return {
      uid: 'super-admin-imran-uid',
      name: 'Imran Mik (Super Admin)',
      email: 'imran.mik@gmail.com',
      role: 'Super Admin'
    };
  });

  // Core Stateful Data Ledgers initialized clean without mock data
  const [projects, setProjects] = useState<Project[]>(() => {
    const loaded = loadLocalArray<Project>('compliance360_projects', []);
    return sanitizeLocalProjects(loaded);
  });
  const [contractors, setContractors] = useState<SubContractor[]>(() => {
    return loadLocalArray<SubContractor>('compliance360_contractors', []);
  });
  const [complianceRecords, setComplianceRecords] = useState<ComplianceRecord[]>(() => loadLocalArray('compliance360_complianceRecords', []));
  const [arbitrationCases, setArbitrationCases] = useState<ArbitrationCase[]>(() => loadLocalArray('compliance360_arbitrationCases', []));
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    const loaded = loadLocalArray<AuditLog>('compliance360_auditLogs', []);
    return loaded.filter(log => log.user && (log.user.includes('imran.mik@gmail.com') || log.user.includes('mikcogroup.dss@gmail.com')));
  });
  const [usersList, setUsersList] = useState<UserAccount[]>(() => loadLocalArray('compliance360_users', INITIAL_USERS));

  // Sync and Loading States
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  // Auto-sync state-setters to LocalStorage & Firestore
  const setProjectsWithSync = (update: React.SetStateAction<Project[]>) => {
    setProjects(prev => {
      const next = typeof update === 'function' ? (update as Function)(prev) : update;
      saveLocalArray('compliance360_projects', next);
      if (isDataLoaded) {
        syncCollectionDiff('projects', 'projectCode', prev, next).catch(console.error);
      }
      return next;
    });
  };

  const setContractorsWithSync = (update: React.SetStateAction<SubContractor[]>) => {
    setContractors(prev => {
      const nextRaw = typeof update === 'function' ? (update as Function)(prev) : update;
      const next = nextRaw.map((c: SubContractor, i: number) => {
        const codeClean = String(c.code || '').trim().toUpperCase().replace(/[^a-zA-Z0-9_-]/g, '_') || 'NOCD';
        const scopeClean = String(c.scope || c.projectName || '').trim().toUpperCase().replace(/[^a-zA-Z0-9_-]/g, '_') || 'DEF';
        const epfClean = String(c.epfCode || '').trim().toUpperCase().replace(/[^a-zA-Z0-9_-]/g, '_') || 'NOEPF';
        const cleanId = c.id ? String(c.id).replace(/[^a-zA-Z0-9_-]/g, '_') : `SUB_${codeClean}_${scopeClean}_${epfClean}_${i}`;
        return {
          ...c,
          id: cleanId
        };
      });
      saveLocalArray('compliance360_contractors', next);
      if (isDataLoaded) {
        syncCollectionDiff('contractors', 'id', prev, next).catch(console.error);
      }
      return next;
    });
  };

  const setComplianceRecordsWithSync = (update: React.SetStateAction<ComplianceRecord[]>) => {
    setComplianceRecords(prev => {
      const next = typeof update === 'function' ? (update as Function)(prev) : update;
      saveLocalArray('compliance360_complianceRecords', next);
      if (isDataLoaded) {
        syncCollectionDiff('complianceRecords', 'id', prev, next).catch(console.error);
      }
      return next;
    });
  };

  const setArbitrationCasesWithSync = (update: React.SetStateAction<ArbitrationCase[]>) => {
    setArbitrationCases(prev => {
      const next = typeof update === 'function' ? (update as Function)(prev) : update;
      saveLocalArray('compliance360_arbitrationCases', next);
      if (isDataLoaded) {
        syncCollectionDiff('arbitrationCases', 'id', prev, next).catch(console.error);
      }
      return next;
    });
  };

  const setAuditLogsWithSync = (update: React.SetStateAction<AuditLog[]>) => {
    setAuditLogs(prev => {
      const next = typeof update === 'function' ? (update as Function)(prev) : update;
      saveLocalArray('compliance360_auditLogs', next);
      if (isDataLoaded) {
        syncCollectionDiff('auditLogs', 'id', prev, next).catch(console.error);
      }
      return next;
    });
  };

  const setUsersListWithSync = (update: React.SetStateAction<UserAccount[]>) => {
    setUsersList(prev => {
      const next = typeof update === 'function' ? (update as Function)(prev) : update;
      saveLocalArray('compliance360_users', next);
      if (isDataLoaded) {
        syncCollectionDiff('users', 'id', prev, next).catch(console.error);
      }
      return next;
    });
  };

  // Firestore Seeding & Real-time Integration
  useEffect(() => {
    if (!currentUser) {
      setIsDataLoaded(false);
      return;
    }

    const loadAndSeedData = async () => {
      try {
        console.log('Verifying Firestore Connection...');
        const connected = await testConnection();
        if (!connected) {
          console.warn('Could not connect to Firestore, relying on local persistence.');
          setIsDataLoaded(true);
          return;
        }

        setIsSyncing(true);

        // 1. Sync User account
        const userUid = auth.currentUser?.uid || currentUser?.uid || 'simulated-imran-mik-uid';
        try {
          await createDocument('users', userUid, {
            id: userUid,
            name: currentUser?.name || 'Imran Mik (Super Admin)',
            email: currentUser?.email || 'imran.mik@gmail.com',
            role: currentUser?.role || 'Super Admin',
            status: 'Active'
          });
        } catch (e) {
          console.error('Failed to create/update current user profile in Firestore:', e);
        }

        // 2. Projects (Sanitize and Purge Mock Data permanently)
        try {
          const dbProjects = await fetchCollection<Project>('projects');
          // Permanently delete any mock project documents from Firestore if present
          for (const mockCode of MOCK_PROJECT_CODES) {
            if (dbProjects.some(dbp => dbp.projectCode === mockCode)) {
              await deleteDocument('projects', mockCode).catch(console.error);
            }
          }

          const cleanDbProjects = sanitizeLocalProjects(dbProjects);
          const localProjects = sanitizeLocalProjects(loadLocalArray<Project>('compliance360_projects', []));
          const mergedProjects = mergeCollections(cleanDbProjects, localProjects, 'projectCode');
          
          setProjects(mergedProjects);
          saveLocalArray('compliance360_projects', mergedProjects);

          for (const p of mergedProjects) {
            if (!cleanDbProjects.some(dbp => dbp.projectCode === p.projectCode) && !MOCK_PROJECT_CODES.includes(p.projectCode)) {
              await createDocument('projects', p.projectCode, p).catch(console.error);
            }
          }
        } catch (e) {
          console.error('Error loading projects:', e);
        }

        // 3. Contractors
        try {
          const dbContractors = await fetchCollection<SubContractor>('contractors');
          const localContractors = loadLocalArray<SubContractor>('compliance360_contractors', []);
          const isCleared = localStorage.getItem('compliance360_contractors_cleared') === 'true';
          const mergedContractors = isCleared ? localContractors : mergeContractorsCollection(dbContractors, localContractors);
          setContractors(mergedContractors);
          saveLocalArray('compliance360_contractors', mergedContractors);
          if (!isCleared) {
            for (const c of mergedContractors) {
              if (!dbContractors.some(dbc => dbc.id === c.id || dbc.code === c.code)) {
                const safeCode = String(c.code || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
                const safeScope = String(c.scope || c.projectName || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
                const docKey = c.id ? String(c.id).replace(/[^a-zA-Z0-9_-]/g, '_') : `SUB_${safeCode}_${safeScope}`;
                await createDocument('contractors', docKey, c).catch(console.error);
              }
            }
          }
        } catch (e) {
          console.error('Error loading contractors:', e);
        }

        // 4. Compliance Records
        try {
          const dbCompliance = await fetchCollection<ComplianceRecord>('complianceRecords');
          const localCompliance = loadLocalArray<ComplianceRecord>('compliance360_complianceRecords', []);
          const mergedCompliance = mergeCollections(dbCompliance, localCompliance, 'id');
          setComplianceRecords(mergedCompliance);
          saveLocalArray('compliance360_complianceRecords', mergedCompliance);
          for (const cr of mergedCompliance) {
            if (!dbCompliance.some(dbc => dbc.id === cr.id)) {
              await createDocument('complianceRecords', cr.id, cr).catch(console.error);
            }
          }
        } catch (e) {
          console.error('Error loading compliance records:', e);
        }

        // 5. Arbitration Cases
        try {
          const dbArbitration = await fetchCollection<ArbitrationCase>('arbitrationCases');
          const localArbitration = loadLocalArray<ArbitrationCase>('compliance360_arbitrationCases', []);
          const mergedArbitration = mergeCollections(dbArbitration, localArbitration, 'id');
          setArbitrationCases(mergedArbitration);
          saveLocalArray('compliance360_arbitrationCases', mergedArbitration);
          for (const ac of mergedArbitration) {
            if (!dbArbitration.some(dba => dba.id === ac.id)) {
              await createDocument('arbitrationCases', ac.id, ac).catch(console.error);
            }
          }
        } catch (e) {
          console.error('Error loading arbitration cases:', e);
        }

        // 6. Audit Logs
        try {
          const dbLogs = await fetchCollection<AuditLog>('auditLogs');
          const localLogs = loadLocalArray<AuditLog>('compliance360_auditLogs', auditLogs);
          const mergedLogs = mergeCollections(dbLogs, localLogs, 'id').filter(log => log.user && (log.user.includes('imran.mik@gmail.com') || log.user.includes('mikcogroup.dss@gmail.com')));
          setAuditLogs(mergedLogs);
          saveLocalArray('compliance360_auditLogs', mergedLogs);
        } catch (e) {
          console.error('Error loading audit logs:', e);
        }

        // 7. Users list
        try {
          const dbUsers = await fetchCollection<UserAccount>('users');
          for (const u of dbUsers) {
            if (u.email && u.email.toLowerCase().includes('houseofedtech')) {
              await deleteDocument('users', u.id).catch(console.error);
            }
          }
          const cleanDbUsers = dbUsers.filter(u => !u.email || !u.email.toLowerCase().includes('houseofedtech'));
          const localUsers = loadLocalArray<UserAccount>('compliance360_users', usersList).filter(u => !u.email || !u.email.toLowerCase().includes('houseofedtech'));
          const mergedUsers = mergeCollections(cleanDbUsers, localUsers, 'id').filter(u => !u.email || !u.email.toLowerCase().includes('houseofedtech'));
          setUsersList(mergedUsers);
          saveLocalArray('compliance360_users', mergedUsers);
        } catch (e) {
          console.error('Error loading users:', e);
        }

        setIsDataLoaded(true);
      } catch (error) {
        console.error('Error during Firestore database initialization/seeding:', error);
        setIsDataLoaded(true);
      } finally {
        setIsSyncing(false);
      }
    };

    loadAndSeedData();
  }, [currentUser]);

  // Global Company Profile & Brand Identity
  const [companyProfile, setCompanyProfile] = useState<CompanyProfile>(() => {
    const saved = localStorage.getItem('compliance360_company_profile');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const updated = {
          teamOption: 'Standard Team',
          activeTeamName: 'HQ Audit Division Alpha',
          teamSyncInterval: '5 minutes',
          ...parsed
        };
        if (!updated.name || updated.name.includes('KRONOS')) {
          updated.name = 'COMPLIANCE360 INFRASTRUCTURES & CONSTRUCTIONS';
        }
        if (updated.website && updated.website.includes('kronos')) {
          updated.website = 'https://compliance360-infra.co.in';
        }
        if (updated.email && updated.email.includes('kronos')) {
          updated.email = 'compliance-desk@compliance360-infra.co.in';
        }
        return updated;
      } catch (e) {
        // ignore fallback to default
      }
    }
    return {
      name: 'COMPLIANCE360 INFRASTRUCTURES & CONSTRUCTIONS',
      shortName: 'Compliance360',
      cin: 'U45203KA2021PLC142563',
      website: 'https://compliance360-infra.co.in',
      email: 'compliance-desk@compliance360-infra.co.in',
      phone: '+91 80 2296 9200',
      address: '12th Floor, Tower B, Embassy Tech Square, Outer Ring Road, Bengaluru - 560103, Karnataka, India',
      logoUrl: '',
      theme: 'Dark',
      brandColor: 'Emerald',
      teamOption: 'Standard Team',
      activeTeamName: 'HQ Audit Division Alpha',
      teamSyncInterval: '5 minutes'
    };
  });

  const [isSystemDark, setIsSystemDark] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    setIsSystemDark(mediaQuery.matches);
    const listener = (e: MediaQueryListEvent) => {
      setIsSystemDark(e.matches);
    };
    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  }, []);

  const currentTheme = companyProfile.theme || 'Dark';
  const resolvedTheme = currentTheme === 'System'
    ? (isSystemDark ? 'Dark' : 'Light')
    : (currentTheme === 'Slate Light' || currentTheme === 'Light' ? 'Light' : 'Dark');

  // Module Navigation State (12 major modules)
  const [activeModule, setActiveModule] = useState<ActiveModule>('Dashboard');

  // Inter-Module Verification Routing Target
  const [verificationTarget, setVerificationTarget] = useState<{
    trrn: string;
    vendorCode?: string;
    projectCode?: string;
  } | null>(null);

  const handleVerifyTrrnFromEPF = (trrn: string, vendorCode?: string, projectCode?: string) => {
    setVerificationTarget({ trrn, vendorCode, projectCode });
    setActiveModule('Verification');
  };

  // Global Header Filter States
  const [selectedProject, setSelectedProject] = useState('All');
  const [selectedContractor, setSelectedContractor] = useState('All');
  const [selectedMonth, setSelectedMonth] = useState('All');
  const [selectedYear, setSelectedYear] = useState('All');
  const [selectedState, setSelectedState] = useState('All');

  // Clear global header filters
  const handleResetFilters = () => {
    setSelectedProject('All');
    setSelectedContractor('All');
    setSelectedMonth('All');
    setSelectedYear('All');
    setSelectedState('All');
  };

  const handleAddAuditLog = (action: string, module: string, status: 'Success' | 'Failed') => {
    if (!currentUser) return;
    const newLog: AuditLog = {
      id: `LOG-0${auditLogs.length + 1}`,
      user: currentUser.email,
      role: currentUser.role,
      action,
      module,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      status
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  const handleLoginSuccess = (user: { uid?: string; name: string; email: string; role: any }) => {
    const fullUser = {
      uid: user.uid || 'super-admin-imran-uid',
      name: user.name,
      email: user.email,
      role: user.role
    };
    setCurrentUser(fullUser);
    localStorage.setItem('compliance360_active_user', JSON.stringify(fullUser));
    
    // Add success login to audit log trail
    const newLog: AuditLog = {
      id: `LOG-0${auditLogs.length + 1}`,
      user: user.email,
      role: user.role,
      action: `Session authenticated successfully as ${user.role}`,
      module: 'Authentication',
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      status: 'Success'
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  const handleLogout = () => {
    if (currentUser) {
      const newLog: AuditLog = {
        id: `LOG-0${auditLogs.length + 1}`,
        user: currentUser.email,
        role: currentUser.role,
        action: `Session destroyed & terminated`,
        module: 'Authentication',
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        status: 'Success'
      };
      setAuditLogsWithSync(prev => [newLog, ...prev]);
    }
    firebaseLogout().catch(console.error);
    localStorage.removeItem('compliance360_active_user');
    setCurrentUser(null);
    setActiveModule('Dashboard');
    handleResetFilters();
  };

  // Login Required Guard
  if (!currentUser) {
    return <AuthView onLoginSuccess={handleLoginSuccess} />;
  }

  // Initializing and loading screen while syncing with Firebase
  if (!isDataLoaded) {
    return (
      <div id="sync-loading" className="min-h-screen bg-slate-950 flex flex-col items-center justify-center font-sans">
        <div className="flex flex-col items-center max-w-sm text-center px-4">
          <div className="relative mb-6">
            <div className="h-16 w-16 rounded-full border-4 border-slate-800 border-t-emerald-500 animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
            </div>
          </div>
          <h3 className="text-xl font-bold text-slate-100 tracking-tight">Initializing Secure Ledgers</h3>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            Synchronizing data with your active Firebase cloud database in real-time...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex h-screen w-screen overflow-hidden font-sans select-none transition-colors duration-300 ${
      resolvedTheme === 'Light'
        ? 'theme-light bg-slate-50 text-slate-900'
        : 'theme-dark bg-slate-950 text-slate-100'
    }`}>
      
      {/* 1. Collapsible sidebar on the left */}
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        userRole={currentUser.role}
        userName={currentUser.name}
        onLogout={handleLogout}
      />

      {/* 2. Structured panel workspace on the right */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        
        {/* Header containing search & global filter selects */}
        <Header
          userName={currentUser.name}
          userEmail={currentUser.email}
          userRole={currentUser.role}
          projects={projects}
          contractors={contractors}
          companyProfile={companyProfile}
          setCompanyProfile={setCompanyProfile}
          onLogout={handleLogout}
          onSignIn={handleLogout}
          selectedProject={selectedProject}
          setSelectedProject={setSelectedProject}
          selectedContractor={selectedContractor}
          setSelectedContractor={setSelectedContractor}
          selectedMonth={selectedMonth}
          setSelectedMonth={setSelectedMonth}
          selectedYear={selectedYear}
          setSelectedYear={setSelectedYear}
          selectedState={selectedState}
          setSelectedState={setSelectedState}
          onResetFilters={handleResetFilters}
        />

        {/* Selected Module Workspace Router */}
        {activeModule === 'Dashboard' ? (
          <DashboardView
            projects={projects}
            contractors={contractors}
            complianceRecords={complianceRecords}
            setComplianceRecords={setComplianceRecordsWithSync}
            arbitrationCases={arbitrationCases}
            auditLogs={auditLogs}
            onNavigateModule={(mod) => setActiveModule(mod as any)}
            selectedProject={selectedProject}
            selectedContractor={selectedContractor}
            selectedMonth={selectedMonth}
            selectedYear={selectedYear}
            selectedState={selectedState}
          />
        ) : activeModule === 'Projects' ? (
          <ProjectMasterView
            projects={projects}
            setProjects={setProjectsWithSync}
            userRole={currentUser.role}
          />
        ) : activeModule === 'Sub Contractors' ? (
          <ContractorMasterView
            contractors={contractors}
            setContractors={setContractorsWithSync}
            projects={projects}
            userRole={currentUser.role}
          />
        ) : activeModule === 'Minimum Wage' ? (
          <MinimumWageEngineView
            projects={projects}
            contractors={contractors}
            userRole={currentUser.role}
          />
        ) : activeModule === 'Payment of Wages' ? (
          <PaymentOfWagesAuditView
            projects={projects}
            contractors={contractors}
            userRole={currentUser.role}
          />
        ) : activeModule === 'EPF Reconciliation' ? (
          <EPFReconciliationView
            projects={projects}
            contractors={contractors}
            userRole={currentUser.role}
            companyProfile={companyProfile}
            onVerifyTrrn={handleVerifyTrrnFromEPF}
          />
        ) : activeModule === 'ESIC Reconciliation' ? (
          <ESICReconciliationView
            projects={projects}
            contractors={contractors}
            userRole={currentUser.role}
            companyProfile={companyProfile}
          />
        ) : activeModule === 'Verification' ? (
          <VerificationView
            projects={projects}
            contractors={contractors}
            userRole={currentUser.role}
            verificationTarget={verificationTarget}
          />
        ) : activeModule === 'Audit' ? (
          <AuditView
            projects={projects}
            contractors={contractors}
            userRole={currentUser.role}
            companyProfile={companyProfile}
          />
        ) : activeModule === 'Reports' ? (
          <ReportsView
            projects={projects}
            contractors={contractors}
            complianceRecords={complianceRecords}
            arbitrationCases={arbitrationCases}
            userRole={currentUser.role}
            companyProfile={companyProfile}
            selectedProject={selectedProject}
            selectedContractor={selectedContractor}
            selectedMonth={selectedMonth}
          />
        ) : activeModule === 'Labour Arbitration' ? (
          <LabourArbitrationView
            projects={projects}
            contractors={contractors}
            arbitrationCases={arbitrationCases}
            setArbitrationCases={setArbitrationCasesWithSync}
            userRole={currentUser.role}
            companyProfile={companyProfile}
          />
        ) : activeModule === 'Settings' ? (
          <SettingsView
            projects={projects}
            contractors={contractors}
            userRole={currentUser.role}
            companyProfile={companyProfile}
            setCompanyProfile={setCompanyProfile}
          />
        ) : activeModule === 'Audit Logs' ? (
          <AuditLogsView
            auditLogs={auditLogs}
            setAuditLogs={setAuditLogsWithSync}
            userRole={currentUser.role}
          />
        ) : (
          <OtherModules
            moduleType={activeModule}
            userRole={currentUser.role}
            contractors={contractors}
            setContractors={setContractorsWithSync}
            complianceRecords={complianceRecords}
            setComplianceRecords={setComplianceRecordsWithSync}
            arbitrationCases={arbitrationCases}
            setArbitrationCases={setArbitrationCasesWithSync}
            auditLogs={auditLogs}
            setAuditLogs={setAuditLogsWithSync}
            usersList={usersList}
            setUsersList={setUsersListWithSync}
            userName={currentUser.name}
          />
        )}

        <HRChatbot />
      </div>
    </div>
  );
}
