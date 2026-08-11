/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Users, ClipboardCheck, Scale, BadgeCheck, ShieldAlert, BarChart3,
  Gavel, Settings, FileClock, UserCheck, ShieldCheck, AlertOctagon, CheckSquare,
  XSquare, FileDown, Plus, Save, AlertCircle, Play, CheckCircle2, RotateCw,
  UserX, Share2, Trash2, Mail, UserPlus
} from 'lucide-react';
import { SubContractor, ComplianceRecord, ArbitrationCase, AuditLog, UserAccount } from '../types';

interface OtherModulesProps {
  moduleType: string;
  userRole: string;
  contractors: SubContractor[];
  setContractors: React.Dispatch<React.SetStateAction<SubContractor[]>>;
  complianceRecords: ComplianceRecord[];
  setComplianceRecords: React.Dispatch<React.SetStateAction<ComplianceRecord[]>>;
  arbitrationCases: ArbitrationCase[];
  setArbitrationCases: React.Dispatch<React.SetStateAction<ArbitrationCase[]>>;
  auditLogs: AuditLog[];
  setAuditLogs: React.Dispatch<React.SetStateAction<AuditLog[]>>;
  usersList: UserAccount[];
  setUsersList: React.Dispatch<React.SetStateAction<UserAccount[]>>;
  userName: string;
}

export default function OtherModules({
  moduleType,
  userRole,
  contractors,
  setContractors,
  complianceRecords,
  setComplianceRecords,
  arbitrationCases,
  setArbitrationCases,
  auditLogs,
  setAuditLogs,
  usersList,
  setUsersList,
  userName
}: OtherModulesProps) {
  const [toast, setToast] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const addLog = (action: string, module: string, status: 'Success' | 'Failed' = 'Success') => {
    const newLog: AuditLog = {
      id: `LOG-0${auditLogs.length + 1}`,
      user: userName,
      role: userRole as any,
      action,
      module,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      status
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  // --- 1. SUB CONTRACTORS ---
  const [showAddContractor, setShowAddContractor] = useState(false);
  const [newContractorName, setNewContractorName] = useState('');
  const [newContractorProject, setNewContractorProject] = useState(() => contractors[0]?.projectName || '');

  const handleToggleRegistration = (code: string, type: 'epf' | 'esic') => {
    if (userRole === 'Read Only User') {
      triggerToast('Permission Denied: Read Only role.');
      return;
    }
    const contractor = contractors.find(c => c.code === code);
    if (!contractor) return;

    triggerToast(`Updated registration status for ${contractor.name}.`);
    addLog(`Modified registration status for ${contractor.name}`, 'Sub Contractors');

    setContractors(prev => prev.map(c => {
      if (c.code === code) {
        const updated = {
          ...c,
          epfRegistered: type === 'epf' ? !c.epfRegistered : c.epfRegistered,
          esicRegistered: type === 'esic' ? !c.esicRegistered : c.esicRegistered,
        };
        // Re-calculate mock compliance based on registrations
        updated.complianceRate = updated.epfRegistered && updated.esicRegistered ? 94 : updated.epfRegistered || updated.esicRegistered ? 65 : 30;
        return updated;
      }
      return c;
    }));
  };

  const handleAddContractorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContractorName) return;
    const newC: SubContractor = {
      code: `CON-0${contractors.length + 1}`,
      name: newContractorName,
      projectName: newContractorProject,
      owner: 'John Doe',
      workersCount: 120,
      epfRegistered: true,
      esicRegistered: true,
      complianceRate: 95,
      status: 'Active'
    };
    setContractors(prev => [newC, ...prev]);
    setShowAddContractor(false);
    setNewContractorName('');
    triggerToast(`Sub Contractor ${newContractorName} successfully onboarded.`);
    addLog(`Onboarded new subcontractor: ${newContractorName}`, 'Sub Contractors');
  };

  const handleToggleBlacklist = (code: string, currentStatus: string) => {
    if (userRole === 'Read Only User') return;
    const contractor = contractors.find(c => c.code === code);
    if (!contractor) return;

    const nextStatus = currentStatus === 'Blacklisted' ? 'Active' : 'Blacklisted';
    triggerToast(`Contractor is now set to ${nextStatus}.`);
    addLog(`Toggled blacklist status for ${contractor.name} to ${nextStatus}`, 'Sub Contractors');

    setContractors(prev => prev.map(c => {
      if (c.code === code) {
        return { ...c, status: nextStatus as any };
      }
      return c;
    }));
  };


  // --- 3. RECONCILIATION ENGINE ---
  const handleIssueNotice = (recordId: string, name: string, amount: number) => {
    if (userRole === 'Read Only User') return;
    triggerToast(`Recovery Notice successfully issued to ${name} for ₹${amount.toLocaleString()}.`);
    addLog(`Issued formal recovery deficit notice to ${name} (₹${amount})`, 'Reconciliation');
    setComplianceRecords(prev => prev.map(r => {
      if (r.id === recordId) {
        return { ...r, status: 'Compliant' }; // set to resolved/compliant after notice issue simulation
      }
      return r;
    }));
  };


  // --- 4. VERIFICATION ENGINE ---
  const [verificationList, setVerificationList] = useState<any[]>([]);

  const handleVerify = (id: string, action: 'Approve' | 'Reject') => {
    const item = verificationList.find(v => v.id === id);
    if (!item) return;

    triggerToast(`Document ${id} successfully ${action}d.`);
    addLog(`${action}d document verification file for ${item.contractor}`, 'Verification');

    setVerificationList(prev => prev.map(v => {
      if (v.id === id) {
        return { ...v, status: action === 'Approve' ? 'Approved' : 'Rejected' };
      }
      return v;
    }));
  };


  // --- 5. COMPLIANCE MASTER LAW DIRECTORY ---
  const [laws, setLaws] = useState([
    { code: 'ACT-01', name: 'Employees Provident Fund Act, 1952', rate: '12.0% Employer Share', section: 'Section 6', lastUpdated: '2025-10-01' },
    { code: 'ACT-02', name: 'Employees State Insurance Act, 1948', rate: '3.25% Employer Share', section: 'Section 46', lastUpdated: '2025-12-15' },
    { code: 'ACT-03', name: 'The Code on Wages, 2019', rate: 'Minimum standard floor rates', section: 'Section 9', lastUpdated: '2026-04-01' }
  ]);


  // --- 6. STATUTORY AUDIT ---
  const [showAuditWizard, setShowAuditWizard] = useState(false);
  const [selectedAuditProject, setSelectedAuditProject] = useState(() => contractors[0]?.projectName || '');
  const [auditScore, setAuditScore] = useState(85);

  const handleTriggerAudit = () => {
    setShowAuditWizard(true);
    setTimeout(() => {
      setShowAuditWizard(false);
      triggerToast(`Audit compiled for ${selectedAuditProject || 'All Projects'}. Computed Score: ${auditScore}%`);
      addLog(`Initiated and compiled project statutory audit for ${selectedAuditProject || 'All Projects'}`, 'Audit');
    }, 1500);
  };


  // --- 7. ARBITRATION MASTER ---
  const [showAddArb, setShowAddArb] = useState(false);
  const [arbClaimant, setArbClaimant] = useState('');
  const [arbRespondent, setArbRespondent] = useState('');
  const [arbAmount, setArbAmount] = useState(100000);

  const handleAddArbSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!arbClaimant) return;
    const newCase: ArbitrationCase = {
      id: `ARB-00${arbitrationCases.length + 1}`,
      caseNumber: `LC/BLR/2026/0${arbitrationCases.length + 22}`,
      projectName: contractors[0]?.projectName || '',
      claimant: arbClaimant,
      respondent: arbRespondent || 'Dynamic Manpower Corp',
      authority: 'Labour Court Commissioner, Region 3',
      subject: 'Dispute regarding contract termination gratuity benefits',
      claimAmount: arbAmount,
      hearingDate: '2026-08-14',
      status: 'Pending'
    };
    setArbitrationCases(prev => [newCase, ...prev]);
    setShowAddArb(false);
    setArbClaimant('');
    setArbRespondent('');
    triggerToast(`Arbitration dispute file successfully added.`);
    addLog(`Onboarded new arbitration legal file: ${arbClaimant} vs ${arbRespondent}`, 'Labour Arbitration');
  };


  // --- 10. USER MANAGEMENT & ACCESS CONTROL ---
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<'Super Admin' | 'Auditor' | 'HR Compliance Manager' | 'Read Only User'>('Auditor');
  const [quickTargetEmail, setQuickTargetEmail] = useState('');

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName || !newUserEmail) return;
    const existing = usersList.find(u => u.email.toLowerCase() === newUserEmail.toLowerCase());
    if (existing) {
      setUsersList(prev => prev.map(u => u.id === existing.id ? { ...u, status: 'Active', role: newUserRole } : u));
      triggerToast(`Access reactivated and granted to ${newUserEmail}.`);
    } else {
      const newU: UserAccount = {
        id: `U-0${usersList.length + 1}`,
        name: newUserName,
        email: newUserEmail,
        role: newUserRole,
        status: 'Active'
      };
      setUsersList(prev => [...prev, newU]);
      triggerToast(`Corporate access credentials dispatched to ${newUserEmail}.`);
    }
    setNewUserName('');
    setNewUserEmail('');
    addLog(`Onboarded/Shared user credentials for: ${newUserEmail}`, 'User Management');
  };

  const handleToggleUserStatus = (id: string) => {
    const user = usersList.find(u => u.id === id);
    if (!user) return;

    const nextStatus = user.status === 'Active' ? 'Inactive' : 'Active';
    triggerToast(`Access status for ${user.email} updated to ${nextStatus}.`);
    addLog(`Modified access credentials state for ${user.email} to ${nextStatus}`, 'User Management');

    setUsersList(prev => prev.map(u => {
      if (u.id === id) {
        return { ...u, status: nextStatus };
      }
      return u;
    }));
  };

  const handleDeleteUser = (id: string) => {
    const user = usersList.find(u => u.id === id);
    if (!user) return;
    setUsersList(prev => prev.filter(u => u.id !== id));
    triggerToast(`Access permanently revoked and user account ${user.email} removed.`);
    addLog(`Permanently removed access credentials for ${user.email}`, 'User Management');
  };

  const handleShareAccessForEmail = (emailToShare: string) => {
    if (!emailToShare || !emailToShare.includes('@')) return;
    const existing = usersList.find(u => u.email.toLowerCase() === emailToShare.toLowerCase());
    if (existing) {
      setUsersList(prev => prev.map(u => u.id === existing.id ? { ...u, status: 'Active' } : u));
    } else {
      const newU: UserAccount = {
        id: `U-0${usersList.length + 1}`,
        name: emailToShare.split('@')[0].toUpperCase(),
        email: emailToShare,
        role: 'HR Compliance Manager',
        status: 'Active'
      };
      setUsersList(prev => [...prev, newU]);
    }
    triggerToast(`App access successfully granted and shared with ${emailToShare}.`);
    addLog(`Shared app access with ${emailToShare}`, 'User Management');
  };

  const handleRevokeAccessForEmail = (emailToRevoke: string) => {
    if (!emailToRevoke) return;
    const existing = usersList.find(u => u.email.toLowerCase() === emailToRevoke.toLowerCase());
    if (existing) {
      setUsersList(prev => prev.filter(u => u.email.toLowerCase() !== emailToRevoke.toLowerCase()));
      triggerToast(`Access completely revoked and removed for ${emailToRevoke}.`);
      addLog(`Revoked app access for ${emailToRevoke}`, 'User Management');
    } else {
      triggerToast(`No active account found for ${emailToRevoke}.`);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-950 text-slate-100 font-sans space-y-6">
      
      {/* Dynamic Toast Alerts */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 p-3 bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 rounded-xl shadow-xl font-sans text-xs">
          <CheckCircle2 size={14} />
          <span className="font-semibold">{toast}</span>
        </div>
      )}

      {/* RENDER MODULES INTERACTIVELY */}

      {/* --- MODULE 1: SUB CONTRACTORS --- */}
      {moduleType === 'Sub Contractors' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight">Sub Contractors Master List</h2>
              <p className="text-xs text-slate-400 mt-1">Manage registration statuses, workers pool, and blacklist actions.</p>
            </div>
            <button
              onClick={() => setShowAddContractor(!showAddContractor)}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3 py-2 rounded-xl"
            >
              <Plus size={14} /> Onboard Sub Contractor
            </button>
          </div>

          {showAddContractor && (
            <form onSubmit={handleAddContractorSubmit} className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4 max-w-md">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">Add Sub Contractor</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] uppercase font-mono text-slate-500">Contractor Trade Name</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., Deccan Brick & Masonry"
                    value={newContractorName}
                    onChange={(e) => setNewContractorName(e.target.value)}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-xs py-2 px-3 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-mono text-slate-500">Primary Project Assignment</label>
                  <select
                    value={newContractorProject}
                    onChange={(e) => setNewContractorProject(e.target.value)}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-xs py-2 px-3 focus:outline-none"
                  >
                    <option value="Bengaluru Metro Line 4">Bengaluru Metro Line 4</option>
                    <option value="Mumbai Coastal Road North">Mumbai Coastal Road North</option>
                    <option value="NHAI Highway Expansion NH-44">NHAI Highway Expansion NH-44</option>
                  </select>
                </div>
                <button type="submit" className="bg-emerald-600 text-white text-xs font-bold py-2 w-full rounded-lg">Onboard Contractor</button>
              </div>
            </form>
          )}

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 border-b border-slate-800 font-mono text-[10px] uppercase text-slate-400">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Contractor Trade Name</th>
                  <th className="py-3 px-4">Project Scope</th>
                  <th className="py-3 px-4">Workers count</th>
                  <th className="py-3 px-4">EPF Registered</th>
                  <th className="py-3 px-4">ESIC Registered</th>
                  <th className="py-3 px-4">Compliance Rating</th>
                  <th className="py-3 px-4 text-right">Access Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {contractors.map((c, idx) => (
                  <tr key={`om-c-${c.code}-${idx}`} className="hover:bg-slate-850/40">
                    <td className="py-3 px-4 font-mono text-emerald-400 font-bold">{c.code}</td>
                    <td className="py-3 px-4 font-semibold text-slate-200">{c.name}</td>
                    <td className="py-3 px-4 text-slate-400">{c.projectName}</td>
                    <td className="py-3 px-4 font-mono">{c.workersCount} Site workers</td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleToggleRegistration(c.code, 'epf')}
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          c.epfRegistered ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                        }`}
                      >
                        {c.epfRegistered ? '✔ Registered' : '✖ Not Registered'}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleToggleRegistration(c.code, 'esic')}
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          c.esicRegistered ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                        }`}
                      >
                        {c.esicRegistered ? '✔ Registered' : '✖ Not Registered'}
                      </button>
                    </td>
                    <td className="py-3 px-4 font-bold font-mono">
                      <span className={c.complianceRate >= 90 ? 'text-emerald-400' : c.complianceRate >= 75 ? 'text-yellow-500' : 'text-rose-400'}>
                        {c.complianceRate}% Compliance
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleToggleBlacklist(c.code, c.status)}
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-lg ${
                          c.status === 'Blacklisted' ? 'bg-rose-500 text-white' : 'bg-slate-950 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10'
                        }`}
                      >
                        {c.status === 'Blacklisted' ? 'Blacklisted' : 'Blacklist'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- MODULE 2: COMPLIANCE MASTER --- */}
      {moduleType === 'Compliance Master' && (
        <div className="space-y-6">
          <div className="border-b border-slate-800 pb-4">
            <h2 className="text-xl font-bold tracking-tight">Compliance statutory directory</h2>
            <p className="text-xs text-slate-400 mt-1">Configure threshold percentages for provident funds, healthcare, and state wage tiers.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4 md:col-span-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">Current Statutory Acts</h3>
              <div className="space-y-3">
                {laws.map((law, idx) => (
                  <div key={`om-law-${law.code}-${idx}`} className="bg-slate-950 p-3.5 rounded-xl border border-slate-850">
                    <div className="flex justify-between">
                      <span className="text-[10px] font-mono font-bold text-emerald-400">{law.code}</span>
                      <span className="text-[10px] font-mono text-slate-500">Updated: {law.lastUpdated}</span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-200 mt-1">{law.name}</h4>
                    <p className="text-xs text-slate-400 mt-1">Configuration Rule: <span className="text-emerald-400 font-semibold">{law.rate}</span> (under {law.section})</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">Compliance Rate Adjuster</h3>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-500 mb-1">EPF Contribution Rate (%)</label>
                  <input type="number" defaultValue={12} className="block w-full bg-slate-950 border border-slate-800 py-1.5 px-3 rounded text-slate-300" />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">ESIC Employer Rate (%)</label>
                  <input type="number" defaultValue={3.25} step="0.01" className="block w-full bg-slate-950 border border-slate-800 py-1.5 px-3 rounded text-slate-300" />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Admin Overhead Charge (%)</label>
                  <input type="number" defaultValue={0.5} step="0.1" className="block w-full bg-slate-950 border border-slate-800 py-1.5 px-3 rounded text-slate-300" />
                </div>
                <button
                  onClick={() => triggerToast('Statutory rate configurations updated in compliance matrix.')}
                  className="w-full bg-emerald-600 text-white font-bold py-2 rounded-lg mt-2"
                >
                  Apply Rate Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODULE 3: RECONCILIATION --- */}
      {moduleType === 'Reconciliation' && (
        <div className="space-y-6">
          <div className="border-b border-slate-800 pb-4">
            <h2 className="text-xl font-bold tracking-tight">Statutory Reconciliation Sheet</h2>
            <p className="text-xs text-slate-400 mt-1">Cross-reconcile contractor muster sheets against official EPF and ESIC government portal bills.</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 border-b border-slate-800 font-mono text-[10px] uppercase text-slate-400">
                <tr>
                  <th className="py-3 px-4">Ledger ID</th>
                  <th className="py-3 px-4">Contractor</th>
                  <th className="py-3 px-4">Scope Site</th>
                  <th className="py-3 px-4">Wage Audit Period</th>
                  <th className="py-3 px-4">EPF Portal Reconciliation</th>
                  <th className="py-3 px-4">ESIC Portal Reconciliation</th>
                  <th className="py-3 px-4">Liability Deficit Shortfall</th>
                  <th className="py-3 px-4 text-right">Audit Recovery Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {complianceRecords.map((r, idx) => (
                  <tr key={`om-r-${r.id}-${idx}`} className="hover:bg-slate-850/40">
                    <td className="py-3 px-4 font-mono text-emerald-400 font-bold">{r.id}</td>
                    <td className="py-3 px-4 font-semibold text-slate-200">{r.contractorName}</td>
                    <td className="py-3 px-4 text-slate-400">{r.projectName}</td>
                    <td className="py-3 px-4 font-mono text-slate-400">{r.month} {r.year}</td>
                    <td className="py-3 px-4">
                      <span className={`font-semibold ${r.epfCompliance >= 90 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {r.epfCompliance}% matched
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`font-semibold ${r.esicCompliance >= 90 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {r.esicCompliance}% matched
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-rose-400">
                      {r.recoveryAmount > 0 ? `₹${r.recoveryAmount.toLocaleString()}` : 'Reconciled (₹0)'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {r.recoveryAmount > 0 ? (
                        <button
                          onClick={() => handleIssueNotice(r.id, r.contractorName, r.recoveryAmount)}
                          className="bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-400 font-bold text-[10px] px-2.5 py-1 rounded transition-all"
                        >
                          Issue Deficit Notice
                        </button>
                      ) : (
                        <span className="text-emerald-400 font-semibold text-[10px]">✔ Reconciled</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- MODULE 4: VERIFICATION --- */}
      {moduleType === 'Verification' && (
        <div className="space-y-6">
          <div className="border-b border-slate-800 pb-4">
            <h2 className="text-xl font-bold tracking-tight">Verification Ingestion Engine</h2>
            <p className="text-xs text-slate-400 mt-1">Audit verification queue for checking digital receipts, challans, and salary sheets.</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 border-b border-slate-800 font-mono text-[10px] uppercase text-slate-400">
                <tr>
                  <th className="py-3 px-4">File ID</th>
                  <th className="py-3 px-4">Contractor Trade Name</th>
                  <th className="py-3 px-4">Document Type</th>
                  <th className="py-3 px-4">Muster Period</th>
                  <th className="py-3 px-4">Workers Covered</th>
                  <th className="py-3 px-4">Contribution Volume</th>
                  <th className="py-3 px-4">Review Status</th>
                  <th className="py-3 px-4 text-right">Verification Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {verificationList.map((v, idx) => (
                  <tr key={`om-v-${v.id}-${idx}`} className="hover:bg-slate-850/40">
                    <td className="py-3 px-4 font-mono font-bold text-emerald-400">{v.id}</td>
                    <td className="py-3 px-4 font-semibold text-slate-200">{v.contractor}</td>
                    <td className="py-3 px-4 font-mono text-indigo-400">{v.docType}</td>
                    <td className="py-3 px-4 text-slate-400">{v.month}</td>
                    <td className="py-3 px-4 font-mono">{v.workers} covered</td>
                    <td className="py-3 px-4 font-mono">₹{v.amount.toLocaleString()}</td>
                    <td className="py-3 px-4">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        v.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-400' :
                        v.status === 'Rejected' ? 'bg-rose-500/10 text-rose-400' : 'bg-yellow-500/10 text-yellow-500'
                      }`}>
                        {v.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {v.status === 'Pending Verification' ? (
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => handleVerify(v.id, 'Approve')}
                            className="bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white font-bold text-[10px] px-2 py-1 rounded transition-all"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleVerify(v.id, 'Reject')}
                            className="bg-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white font-bold text-[10px] px-2 py-1 rounded transition-all"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-500 text-[10px] italic">Completed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- MODULE 5: AUDIT --- */}
      {moduleType === 'Audit' && (
        <div className="space-y-6">
          <div className="border-b border-slate-800 pb-4">
            <h2 className="text-xl font-bold tracking-tight">Project Compliance Auditing</h2>
            <p className="text-xs text-slate-400 mt-1">Initiate and execute comprehensive statutory audits on operational projects.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">Audit Score Compiler</h3>
              
              <div className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Target Project</label>
                  <select
                    value={selectedAuditProject}
                    onChange={(e) => setSelectedAuditProject(e.target.value)}
                    className="block w-full bg-slate-950 border border-slate-800 py-2 px-3 rounded text-slate-300 focus:outline-none"
                  >
                    <option value="Bengaluru Metro Line 4">Bengaluru Metro Line 4</option>
                    <option value="Mumbai Coastal Road North">Mumbai Coastal Road North</option>
                    <option value="NHAI Highway Expansion NH-44">NHAI Highway Expansion NH-44</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Self-Assessment Compliance Threshold ({auditScore}%)</label>
                  <input
                    type="range"
                    min="50"
                    max="100"
                    value={auditScore}
                    onChange={(e) => setAuditScore(parseInt(e.target.value))}
                    className="block w-full"
                  />
                </div>

                <button
                  disabled={showAuditWizard}
                  onClick={handleTriggerAudit}
                  className="w-full flex justify-center items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded-xl transition-all"
                >
                  {showAuditWizard ? 'Analyzing Muster Rolls...' : 'Compile Audit Score'}
                </button>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">Project Auditing History</h3>
              <div className="space-y-2 text-xs">
                <div className="bg-slate-950 p-3 rounded-lg flex justify-between items-center">
                  <div>
                    <span className="font-bold text-slate-200 block">Mumbai Coastal Road North</span>
                    <span className="text-[10px] text-slate-500 font-mono">Last Audited: July 04, 2026</span>
                  </div>
                  <span className="text-emerald-400 font-mono font-bold">96% Passed</span>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg flex justify-between items-center">
                  <div>
                    <span className="font-bold text-slate-200 block">NHAI Highway Expansion NH-44</span>
                    <span className="text-[10px] text-slate-500 font-mono">Last Audited: June 28, 2026</span>
                  </div>
                  <span className="text-rose-400 font-mono font-bold">62% Deficit</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODULE 6: REPORTS --- */}
      {moduleType === 'Reports' && (
        <div className="space-y-6">
          <div className="border-b border-slate-800 pb-4">
            <h2 className="text-xl font-bold tracking-tight">Interactive Reports & Ledger Exports</h2>
            <p className="text-xs text-slate-400 mt-1">Download production-ready compliance spreadsheets, PDF statements, and legal files.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-200 mb-1">Muster Compliance Register</h3>
                <p className="text-[11px] text-slate-500">Includes master worker lists, EPF contribution matching, and ESIC receipts.</p>
              </div>
              <button
                onClick={() => {
                  triggerToast('Muster_Compliance_Register_Q2_2026.xlsx exported successfully.');
                  addLog('Downloaded Corporate Excel Muster compliance register sheets', 'Reports');
                }}
                className="mt-4 flex items-center justify-center gap-1.5 bg-slate-950 hover:bg-slate-850 text-slate-300 font-bold text-xs py-2 px-3 rounded-lg border border-slate-800 cursor-pointer"
              >
                <FileDown size={14} /> Download Excel Spreadsheet
              </button>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-200 mb-1">Arbitration & Legal Briefs</h3>
                <p className="text-[11px] text-slate-500">Summary court pleadings, claim notices, and settlement arbitration papers.</p>
              </div>
              <button
                onClick={() => {
                  triggerToast('Arbitration_Disputes_Status_2026.pdf generated.');
                  addLog('Downloaded pdf document concerning arbitration tribunal files', 'Reports');
                }}
                className="mt-4 flex items-center justify-center gap-1.5 bg-slate-950 hover:bg-slate-850 text-slate-300 font-bold text-xs py-2 px-3 rounded-lg border border-slate-800 cursor-pointer"
              >
                <FileDown size={14} /> Download PDF Document
              </button>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-200 mb-1">Corporate Audit Logs Trail</h3>
                <p className="text-[11px] text-slate-500">Complete security access log history of system modifications and logins.</p>
              </div>
              <button
                onClick={() => {
                  triggerToast('System_Audit_Logs_Security_July.csv downloaded.');
                  addLog('Downloaded complete application CSV audit trails', 'Reports');
                }}
                className="mt-4 flex items-center justify-center gap-1.5 bg-slate-950 hover:bg-slate-850 text-slate-300 font-bold text-xs py-2 px-3 rounded-lg border border-slate-800 cursor-pointer"
              >
                <FileDown size={14} /> Download CSV Log Archive
              </button>
            </div>

          </div>
        </div>
      )}

      {/* --- MODULE 7: LABOUR ARBITRATION --- */}
      {moduleType === 'Labour Arbitration' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight">Labour Arbitration Court Cases</h2>
              <p className="text-xs text-slate-400 mt-1">Registry of active litigation, trade union disputes, and ALC hearings.</p>
            </div>
            <button
              onClick={() => setShowAddArb(!showAddArb)}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3 py-2 rounded-xl"
            >
              <Plus size={14} /> Add Dispute Case File
            </button>
          </div>

          {showAddArb && (
            <form onSubmit={handleAddArbSubmit} className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4 max-w-md">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-500">Add Dispute File</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] uppercase font-mono text-slate-500">Claimant Party (E.g., Workers Union)</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., Shramik Union Local-4"
                    value={arbClaimant}
                    onChange={(e) => setArbClaimant(e.target.value)}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-xs py-2 px-3 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-mono text-slate-500">Respondent Defending Party</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., Dynamic Manpower Corp"
                    value={arbRespondent}
                    onChange={(e) => setArbRespondent(e.target.value)}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-xs py-2 px-3 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-mono text-slate-500">Dispute Claim Amount (₹)</label>
                  <input
                    type="number"
                    required
                    value={arbAmount}
                    onChange={(e) => setArbAmount(parseInt(e.target.value) || 0)}
                    className="block w-full rounded-lg bg-slate-950 border border-slate-800 text-xs py-2 px-3 focus:outline-none"
                  />
                </div>
                <button type="submit" className="bg-emerald-600 text-white text-xs font-bold py-2 w-full rounded-lg">File Dispute</button>
              </div>
            </form>
          )}

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 border-b border-slate-800 font-mono text-[10px] uppercase text-slate-400">
                <tr>
                  <th className="py-3 px-4">Case Number</th>
                  <th className="py-3 px-4">Project Association</th>
                  <th className="py-3 px-4">Claimant Party</th>
                  <th className="py-3 px-4">Respondent Defending</th>
                  <th className="py-3 px-4">Adjudicating Authority</th>
                  <th className="py-3 px-4">Hearing Date</th>
                  <th className="py-3 px-4">Claim Value</th>
                  <th className="py-3 px-4 text-right">Legal Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {arbitrationCases.map((a, idx) => (
                  <tr key={`om-a-${a.id}-${idx}`} className="hover:bg-slate-850/40">
                    <td className="py-3 px-4 font-mono text-emerald-400 font-bold">{a.caseNumber}</td>
                    <td className="py-3 px-4 font-semibold text-slate-200">{a.projectName}</td>
                    <td className="py-3 px-4 text-slate-300">{a.claimant}</td>
                    <td className="py-3 px-4 text-slate-400">{a.respondent}</td>
                    <td className="py-3 px-4 text-slate-400">{a.authority}</td>
                    <td className="py-3 px-4 font-mono text-amber-500">{a.hearingDate}</td>
                    <td className="py-3 px-4 font-mono font-bold text-rose-400">₹{a.claimAmount.toLocaleString()}</td>
                    <td className="py-3 px-4 text-right">
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        a.status === 'Settled' ? 'bg-emerald-500/10 text-emerald-400' :
                        a.status === 'Dismissed' ? 'bg-slate-800 text-slate-500' : 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20'
                      }`}>
                        {a.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- MODULE 8: GLOBAL SETTINGS --- */}
      {moduleType === 'Settings' && (
        <div className="space-y-6">
          <div className="border-b border-slate-800 pb-4">
            <h2 className="text-xl font-bold tracking-tight">Global Workspace Settings</h2>
            <p className="text-xs text-slate-400 mt-1">Configure compliance alert thresholds, notification loops, and SMTP profiles.</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl max-w-2xl space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">SMTP Notification Profiles</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Corporate Alert Dispatch Email</label>
                <input type="email" defaultValue="compliance-notices@ct360.com" className="block w-full bg-slate-950 border border-slate-800 py-1.5 px-3 rounded text-slate-300" />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">SMTP Server Host</label>
                <input type="text" defaultValue="smtp.secureserver.net" className="block w-full bg-slate-950 border border-slate-800 py-1.5 px-3 rounded text-slate-300 font-mono" />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-3">Compliance Deficit Grace Periods</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-500 mb-1">EPF Deficit Remonstrance Window</label>
                  <select className="block w-full bg-slate-950 border border-slate-800 py-1.5 px-3 rounded text-slate-300">
                    <option>7 Calendar Days</option>
                    <option>14 Calendar Days</option>
                    <option>30 Calendar Days</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">System Audit Lockout threshold</label>
                  <select className="block w-full bg-slate-950 border border-slate-800 py-1.5 px-3 rounded text-slate-300">
                    <option>2 Unreconciled months (Critical)</option>
                    <option>3 Unreconciled months (Severe)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => triggerToast('Global SMTP notifications and threshold rules committed.')}
                className="bg-emerald-600 text-white text-xs font-bold py-2 px-5 rounded-xl"
              >
                Save Settings Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODULE 9: AUDIT LOGS --- */}
      {moduleType === 'Audit Logs' && (
        <div className="space-y-6">
          <div className="border-b border-slate-800 pb-4">
            <h2 className="text-xl font-bold tracking-tight">Security Access Audit Trail</h2>
            <p className="text-xs text-slate-400 mt-1">Pruned log sequence of corporate operations, database mutations, and login trails.</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 border-b border-slate-800 font-mono text-[10px] uppercase text-slate-400">
                <tr>
                  <th className="py-3 px-4">Log ID</th>
                  <th className="py-3 px-4">User Email</th>
                  <th className="py-3 px-4">Role Authorization</th>
                  <th className="py-3 px-4">Audit Action Executed</th>
                  <th className="py-3 px-4">Security Module</th>
                  <th className="py-3 px-4 font-mono">Timestamp</th>
                  <th className="py-3 px-4 text-right">Log Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-300">
                {auditLogs
                  .filter(log => log.user && (log.user.includes('imran.mik@gmail.com') || log.user.includes('mikcogroup.dss@gmail.com')))
                  .map((log, idx) => (
                    <tr key={`om-l-${log.id}-${idx}`} className="hover:bg-slate-850/40">
                    <td className="py-3 px-4 font-mono text-emerald-400 font-bold">{log.id}</td>
                    <td className="py-3 px-4 font-semibold text-slate-200">{log.user}</td>
                    <td className="py-3 px-4 font-mono text-[10px] text-slate-400">{log.role}</td>
                    <td className="py-3 px-4 text-slate-300 font-semibold">{log.action}</td>
                    <td className="py-3 px-4">
                      <span className="text-[10px] font-mono bg-slate-950 px-2 py-0.5 rounded text-slate-400">
                        {log.module}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[10px] text-slate-500">{log.timestamp}</td>
                    <td className="py-3 px-4 text-right">
                      <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        log.status === 'Success' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- MODULE 10: USER MANAGEMENT --- */}
      {moduleType === 'User Management' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
                <UserCheck className="text-emerald-400" size={22} /> Corporate User Access Directory & Permissions
              </h2>
              <p className="text-xs text-slate-400 mt-1">Configure corporate access credentials, share app authorization, and revoke user access instantly.</p>
            </div>
          </div>

          {/* Quick Share & Access Revocation Tool */}
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl space-y-3">
            <div className="flex items-center gap-2">
              <Share2 size={16} className="text-sky-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">Quick App Sharing & Access Revocation</h3>
            </div>
            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="relative flex-1 w-full">
                <Mail size={15} className="absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="email"
                  value={quickTargetEmail}
                  onChange={(e) => setQuickTargetEmail(e.target.value)}
                  placeholder="Enter email address (e.g. user@corporate.com)"
                  className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-500"
                />
              </div>
              <div className="flex items-center gap-2 w-full md:w-auto">
                <button
                  type="button"
                  onClick={() => handleShareAccessForEmail(quickTargetEmail)}
                  className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg transition-all cursor-pointer shadow-sm"
                  title="Grant or activate application access for this email"
                >
                  <UserPlus size={14} />
                  <span>Share App Access</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRevokeAccessForEmail(quickTargetEmail)}
                  className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 bg-rose-600/20 hover:bg-rose-600 border border-rose-500/40 text-rose-300 hover:text-white font-bold text-xs rounded-lg transition-all cursor-pointer shadow-sm"
                  title="Revoke and permanently remove application access for this email"
                >
                  <UserX size={14} />
                  <span>Remove Access</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4 lg:col-span-1 h-fit">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">Onboard Corporate Staff</h3>
              <form onSubmit={handleAddUser} className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-500 mb-1">Staff Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., Prakash Kumar"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    className="block w-full bg-slate-950 border border-slate-800 py-1.5 px-3 rounded text-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Corporate Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="E.g., user@corporate.com"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    className="block w-full bg-slate-950 border border-slate-800 py-1.5 px-3 rounded text-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Access Authorization Level</label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as any)}
                    className="block w-full bg-slate-950 border border-slate-800 py-1.5 px-3 rounded text-slate-300"
                  >
                    <option value="Super Admin">Super Admin</option>
                    <option value="Auditor">Auditor</option>
                    <option value="HR Compliance Manager">HR Compliance Manager</option>
                    <option value="Read Only User">Read Only User</option>
                  </select>
                </div>
                <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-2 rounded-lg mt-2 cursor-pointer">
                  Generate & Share Credentials
                </button>
              </form>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden lg:col-span-2">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 border-b border-slate-800 font-mono text-[10px] uppercase text-slate-400">
                  <tr>
                    <th className="py-3 px-4">User ID</th>
                    <th className="py-3 px-4">Corporate Name</th>
                    <th className="py-3 px-4">Corporate Email</th>
                    <th className="py-3 px-4">Role Level</th>
                    <th className="py-3 px-4">Access Status</th>
                    <th className="py-3 px-4 text-right">Access Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300">
                  {usersList.map((user, idx) => (
                    <tr key={`om-u-${user.id}-${idx}`} className="hover:bg-slate-850/40">
                      <td className="py-3 px-4 font-mono text-emerald-400 font-bold">{user.id}</td>
                      <td className="py-3 px-4 font-semibold text-slate-200">{user.name}</td>
                      <td className="py-3 px-4 font-mono text-indigo-400">{user.email}</td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-950 border border-slate-850 text-slate-400 rounded font-bold">
                          {user.role}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full ${
                          user.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                        }`}>
                          {user.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleToggleUserStatus(user.id)}
                            className={`text-[10px] font-bold px-2 py-1 rounded transition-all cursor-pointer ${
                              user.status === 'Active' ? 'bg-amber-500/10 text-amber-400 hover:bg-amber-500 hover:text-slate-950' : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-white'
                            }`}
                            title={user.status === 'Active' ? 'Deactivate user access' : 'Activate user access'}
                          >
                            {user.status === 'Active' ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            className="p-1 rounded bg-rose-500/15 text-rose-400 hover:bg-rose-600 hover:text-white border border-rose-500/30 transition-all cursor-pointer"
                            title="Remove Access & Delete User Account"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
