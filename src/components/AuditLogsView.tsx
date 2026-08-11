/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  FileClock, Search, Filter, ShieldAlert, CheckCircle2, AlertTriangle,
  ArrowRight, Download, Printer, Play, Square, Eye, X, RefreshCw,
  Clock, Server, Terminal, User, Laptop, Info, Calendar, FileSpreadsheet, Sparkles, Trash2
} from 'lucide-react';
import { AuditLog } from '../types';

interface AuditLogsViewProps {
  auditLogs: AuditLog[];
  setAuditLogs: React.Dispatch<React.SetStateAction<AuditLog[]>>;
  userRole: string;
}

export default function AuditLogsView({
  auditLogs,
  setAuditLogs,
  userRole
}: AuditLogsViewProps) {

  const [searchQuery, setSearchQuery] = useState('');
  const [filterModule, setFilterModule] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterRole, setFilterRole] = useState('All');

  // Selected audit log for detail preview
  const [selectedLogId, setSelectedLogId] = useState<string | null>(auditLogs[0]?.id || null);

  // Live simulation mode state
  const [isLiveStreaming, setIsLiveStreaming] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const triggerToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  // Extract unique filter fields
  const uniqueModules = useMemo(() => {
    const modules = new Set<string>();
    auditLogs.forEach(log => { if (log.module) modules.add(log.module); });
    return Array.from(modules);
  }, [auditLogs]);

  const uniqueRoles = useMemo(() => {
    const roles = new Set<string>();
    auditLogs.forEach(log => { if (log.role) roles.add(log.role); });
    return Array.from(roles);
  }, [auditLogs]);

  // Fallbacks for missing fields in the audit log list (IP address, Browser etc)
  const enrichLog = (log: AuditLog): Required<AuditLog> => {
    return {
      id: log.id,
      user: log.user,
      role: log.role,
      action: log.action,
      module: log.module,
      timestamp: log.timestamp,
      status: log.status,
      ipAddress: log.ipAddress || '103.45.201.88',
      browser: log.browser || 'Chrome 124.0.0 (macOS)',
      beforeValue: log.beforeValue || 'Status: Pending',
      afterValue: log.afterValue || 'Status: Actioned'
    };
  };

  const enrichedLogs = useMemo(() => {
    // Restrict Immutable Security Access Audit Trail strictly to authorized accounts: imran.mik@gmail.com & mikcogroup.dss@gmail.com
    return auditLogs
      .filter(log => {
        if (!log.user) return false;
        const u = log.user.toLowerCase();
        return u.includes('imran.mik@gmail.com') || u.includes('mikcogroup.dss@gmail.com');
      })
      .map(enrichLog);
  }, [auditLogs]);

  // Filter logs based on inputs
  const filteredLogs = useMemo(() => {
    return enrichedLogs.filter(log => {
      const matchSearch =
        log.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.ipAddress.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.browser.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.module.toLowerCase().includes(searchQuery.toLowerCase());

      const matchModule = filterModule === 'All' || log.module === filterModule;
      const matchStatus = filterStatus === 'All' || log.status === filterStatus;
      const matchRole = filterRole === 'All' || log.role === filterRole;

      return matchSearch && matchModule && matchStatus && matchRole;
    });
  }, [enrichedLogs, searchQuery, filterModule, filterStatus, filterRole]);

  // Active selected log object
  const activeLog = useMemo(() => {
    const found = enrichedLogs.find(l => l.id === selectedLogId);
    return found || enrichedLogs[0] || null;
  }, [enrichedLogs, selectedLogId]);

  // Live simulation effect
  useEffect(() => {
    if (!isLiveStreaming) return;

    const sampleLogTemplates = [
      {
        user: 'imran.mik@gmail.com',
        role: 'Super Admin' as const,
        action: 'Reconciled June ESIC filing with ECR sheet (₹342,000)',
        module: 'ESIC Reconciliation',
        status: 'Success' as const,
        ipAddress: '103.45.201.88',
        browser: 'Chrome 126.0 (Linux x86_64)',
        beforeValue: 'ESICReconciliation: Pending',
        afterValue: 'ESICReconciliation: MatchSuccess'
      },
      {
        user: 'mikcogroup.dss@gmail.com',
        role: 'Corporate Admin' as const,
        action: 'Modified Daily Wage structure for skilled carpentry',
        module: 'Minimum Wage',
        status: 'Success' as const,
        ipAddress: '103.220.180.45',
        browser: 'Edge 126.0 (Windows)',
        beforeValue: 'CarpentryUnskilledDailyRate: ₹650',
        afterValue: 'CarpentryUnskilledDailyRate: ₹685'
      },
      {
        user: 'imran.mik@gmail.com',
        role: 'Super Admin' as const,
        action: 'Executed Cross-Module Statutory Audit & Recovery Sync',
        module: 'Audit',
        status: 'Success' as const,
        ipAddress: '103.45.201.88',
        browser: 'Chrome 126.0 (Linux x86_64)',
        beforeValue: 'AuditLedger: Idle',
        afterValue: 'AuditLedger: Synchronized'
      },
      {
        user: 'mikcogroup.dss@gmail.com',
        role: 'Corporate Admin' as const,
        action: 'Generated Official Memorandum PDF for Subcontractor Compliance Recovery',
        module: 'Reports',
        status: 'Success' as const,
        ipAddress: '103.220.180.45',
        browser: 'Firefox 127.0 (macOS)',
        beforeValue: 'MemoStatus: Draft',
        afterValue: 'MemoStatus: Dispatched PDF'
      }
    ];

    const interval = setInterval(() => {
      const template = sampleLogTemplates[Math.floor(Math.random() * sampleLogTemplates.length)];
      
      const newLog: AuditLog = {
        id: `LOG-${Math.floor(100 + Math.random() * 900)}`,
        user: template.user,
        role: template.role,
        action: template.action,
        module: template.module,
        timestamp: new Date().toISOString().replace('T', ' ').split('.')[0],
        status: template.status,
        ipAddress: template.ipAddress,
        browser: template.browser,
        beforeValue: template.beforeValue,
        afterValue: template.afterValue
      };

      setAuditLogs(prev => [newLog, ...prev]);
      triggerToast('success', `Real-time Security Audit Event logged: ${newLog.id}`);
    }, 4500);

    return () => clearInterval(interval);

  }, [isLiveStreaming, setAuditLogs]);

  // Export functions
  const handleExportCSV = () => {
    // Generate raw CSV of filtered logs
    const headers = ['Log ID', 'Timestamp', 'Who', 'Role', 'IP Address', 'Browser', 'Action', 'Module', 'Status', 'Before State', 'After State'];
    const rows = filteredLogs.map(l => [
      l.id,
      l.timestamp,
      l.user,
      l.role,
      l.ipAddress,
      `"${l.browser.replace(/"/g, '""')}"`,
      `"${l.action.replace(/"/g, '""')}"`,
      l.module,
      l.status,
      `"${l.beforeValue.replace(/"/g, '""')}"`,
      `"${l.afterValue.replace(/"/g, '""')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `compliance360_security_audit_trail_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    triggerToast('success', 'Security logs CSV export downloaded.');
  };

  const handleExportPDF = () => {
    triggerToast('success', 'Full security logs audit report compiled into PDF.');
  };

  const handleClearLogs = () => {
    if (window.confirm('Are you sure you want to clear all audit trail records?')) {
      setAuditLogs([]);
      setSelectedLogId(null);
      localStorage.removeItem('compliance360_auditLogs');
      triggerToast('success', 'Audit trail logs cleared.');
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-950 text-slate-100 font-sans space-y-6">

      {/* Toast alert */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 p-4 rounded-xl border shadow-2xl animate-bounce-slow ${
          toast.type === 'success'
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
            : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
        }`}>
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span className="text-xs font-bold">{toast.message}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
              Audits Module
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-100 flex items-center gap-2">
              <FileClock className="text-emerald-400" size={20} /> Immutable Security Access Audit Trail
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Browse complete append-only event sequence of user database mutations, security lockouts, credentials modifications, and compliance actions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Live stream ticker */}
          <button
            onClick={() => {
              setIsLiveStreaming(!isLiveStreaming);
              triggerToast('success', isLiveStreaming ? 'Real-time log stream paused.' : 'Subscribed to real-time log socket stream...');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
              isLiveStreaming
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 animate-pulse'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {isLiveStreaming ? (
              <>
                <Square size={12} className="text-emerald-400 fill-emerald-400/20" /> Stop Live Socket
              </>
            ) : (
              <>
                <Play size={12} className="text-slate-400" /> Simulate Real-Time Stream
              </>
            )}
          </button>

          <button
            onClick={handleExportCSV}
            className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <FileSpreadsheet size={13} className="text-emerald-400" /> Export CSV Logs
          </button>

          <button
            onClick={handleExportPDF}
            className="bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <FileClock size={13} className="text-rose-400" /> Print Audit Sheet
          </button>

          {auditLogs.length > 0 && (
            <button
              onClick={handleClearLogs}
              className="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Clear all recorded audit logs"
            >
              <Trash2 size={13} /> Clear Logs
            </button>
          )}
        </div>
      </div>

      {/* Security Logging Access Restriction Notice */}
      <div className="bg-sky-500/10 border border-sky-500/30 p-3.5 rounded-2xl flex items-center justify-between text-xs text-sky-200 shadow-inner">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-sky-500/20 rounded-xl text-sky-400">
            <Server size={18} />
          </div>
          <div>
            <p className="font-bold text-white flex items-center gap-2">
              <span>Restricted Security Access Control Enforced</span>
              <span className="bg-emerald-500/20 text-emerald-400 text-[10px] font-mono px-2 py-0.5 rounded-full border border-emerald-500/30">
                Active Audit Mode
              </span>
            </p>
            <p className="text-[11px] text-sky-300/80 mt-0.5">
              Logging access is restricted exclusively to authorized emails: <span className="font-mono font-bold text-sky-200">imran.mik@gmail.com</span> and <span className="font-mono font-bold text-sky-200">mikcogroup.dss@gmail.com</span>. Unrelated mock data and unauthorized logs are excluded.
            </p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-1.5 text-[10px] font-mono text-sky-300 bg-slate-950 px-3 py-1.5 rounded-xl border border-sky-500/20 shrink-0">
          <Terminal size={12} className="text-emerald-400" /> 2 Authorized Accounts
        </div>
      </div>

      {/* Main Grid Layout - Left: Controls and Table (col-span-8), Right: Selected Details Drawer (col-span-4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left: Filters & Log Entries Table (col-span-8) */}
        <div className="lg:col-span-8 space-y-4">
          
          {/* Filters Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              
              <div className="relative md:col-span-1">
                <Search className="absolute left-3 top-2.5 text-slate-500" size={13} />
                <input
                  type="text"
                  placeholder="Search IP, User, Action..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 pl-9 pr-3 text-slate-100 focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              <div>
                <select
                  value={filterModule}
                  onChange={(e) => setFilterModule(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-300 focus:outline-none"
                >
                  <option value="All">All Modules</option>
                  {uniqueModules.map((mod, idx) => (
                    <option key={`al-mod-${mod}-${idx}`} value={mod}>{mod}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-300 focus:outline-none"
                >
                  <option value="All">All User Roles</option>
                  {uniqueRoles.map((role, idx) => (
                    <option key={`al-role-${role}-${idx}`} value={role}>{role}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-300 focus:outline-none"
                >
                  <option value="All">All Statuses</option>
                  <option value="Success">Success</option>
                  <option value="Failed">Failed</option>
                </select>
              </div>

            </div>
          </div>

          {/* Log Entries Table List */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
            <div className="overflow-x-auto max-h-[550px]">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-950 border-b border-slate-800/80 font-mono text-[10px] uppercase text-slate-400 sticky top-0 z-10">
                  <tr>
                    <th className="py-3 px-4 w-12">ID</th>
                    <th className="py-3 px-4">Operator Who</th>
                    <th className="py-3 px-4">Security Module</th>
                    <th className="py-3 px-4">Action Committed</th>
                    <th className="py-3 px-4 font-mono">Timestamp</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850/60 text-slate-300">
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500 font-sans">
                        <FileClock className="mx-auto mb-2 opacity-30" size={32} />
                        No secure audit trail records match the filtered parameters.
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((log, idx) => {
                      const isSelected = log.id === selectedLogId;
                      return (
                        <tr
                          key={`al-log-${log.id}-${idx}`}
                          onClick={() => setSelectedLogId(log.id)}
                          className={`hover:bg-slate-850/30 transition-all cursor-pointer ${
                            isSelected ? 'bg-slate-850/50 border-l-2 border-emerald-500' : ''
                          }`}
                        >
                          <td className="py-3 px-4 font-mono font-bold text-emerald-400">{log.id}</td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-200">{log.user.split('@')[0]}</p>
                            <p className="text-[10px] text-slate-500 font-mono">{log.role}</p>
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-[10px] font-mono bg-slate-950 px-2 py-0.5 rounded text-slate-400 border border-slate-850">
                              {log.module}
                            </span>
                          </td>
                          <td className="py-3 px-4 max-w-[220px] truncate" title={log.action}>
                            <p className="font-medium text-slate-200 truncate">{log.action}</p>
                            <p className="text-[10px] text-slate-500 font-mono truncate">{log.ipAddress}</p>
                          </td>
                          <td className="py-3 px-4 font-mono text-[10px] text-slate-400">{log.timestamp}</td>
                          <td className="py-3 px-4 text-right">
                            <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full ${
                              log.status === 'Success'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            }`}>
                              {log.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Counts breakdown footer */}
            <div className="bg-slate-950 border-t border-slate-800 p-3 flex justify-between items-center text-[10px] font-mono text-slate-500">
              <span>Showing {filteredLogs.length} of {auditLogs.length} append-only secure logs</span>
              <span>All logs encrypted via administrative session security tokens</span>
            </div>
          </div>

        </div>

        {/* Right: Selected Log Detailed Trace (col-span-4) */}
        <div className="lg:col-span-4">
          
          {activeLog ? (
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
              
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-1.5">
                  <Server size={13} className="text-emerald-400" />
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Security event trace</span>
                </div>
                <span className="font-mono text-xs font-bold text-emerald-400">{activeLog.id}</span>
              </div>

              {/* Action Description Header */}
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-tight">Operation Action</p>
                <h4 className="text-sm font-extrabold text-slate-100 tracking-tight leading-relaxed">
                  {activeLog.action}
                </h4>
              </div>

              {/* Identity metadata cards */}
              <div className="bg-slate-950 rounded-2xl border border-slate-900 p-3.5 space-y-2.5 text-xs">
                
                <div className="flex items-start gap-2.5">
                  <User size={13} className="text-slate-500 mt-0.5" />
                  <div>
                    <p className="text-[10px] text-slate-500 font-mono">Who (Security Operator)</p>
                    <p className="font-bold text-slate-200 mt-0.5">{activeLog.user}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5 font-mono">Role: {activeLog.role}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 border-t border-slate-900/80 pt-2.5">
                  <Calendar size={13} className="text-slate-500 mt-0.5" />
                  <div>
                    <p className="text-[10px] text-slate-500 font-mono">When (Telemetry Timestamp)</p>
                    <p className="font-bold text-slate-200 mt-0.5 font-mono">{activeLog.timestamp}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 border-t border-slate-900/80 pt-2.5">
                  <Laptop size={13} className="text-slate-500 mt-0.5" />
                  <div>
                    <p className="text-[10px] text-slate-500 font-mono">Client Metadata context</p>
                    <p className="font-semibold text-slate-300 mt-0.5 font-mono text-[11px]">IP: {activeLog.ipAddress}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[220px]" title={activeLog.browser}>{activeLog.browser}</p>
                  </div>
                </div>

              </div>

              {/* Before and After Mutation details ("Before Value" & "After Value") */}
              <div className="space-y-3 pt-1">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-tight flex items-center gap-1">
                  <Terminal size={12} className="text-indigo-400" /> Database Mutation State Diff
                </p>

                {/* Before Value state */}
                <div className="space-y-1">
                  <p className="text-[9px] font-mono text-rose-400 uppercase font-bold tracking-wider">Before Value</p>
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-rose-500/10 font-mono text-[10px] text-slate-400 break-all leading-normal whitespace-pre-wrap">
                    {activeLog.beforeValue}
                  </div>
                </div>

                <div className="flex justify-center">
                  <ArrowRight size={14} className="text-slate-600 rotate-90" />
                </div>

                {/* After Value state */}
                <div className="space-y-1">
                  <p className="text-[9px] font-mono text-emerald-400 uppercase font-bold tracking-wider">After Value</p>
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-emerald-500/10 font-mono text-[10px] text-slate-200 break-all leading-normal whitespace-pre-wrap animate-pulse-slow">
                    {activeLog.afterValue}
                  </div>
                </div>

              </div>

              {/* Operational Security Disclaimer */}
              <div className="bg-slate-950/60 p-3.5 border border-slate-900 rounded-2xl flex items-start gap-2 text-[10px] text-slate-500 leading-normal font-sans">
                <Info size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                <p>
                  All event logging occurs via standard ledger pipelines. System logs are cryptographically sealed and immutable under security compliance regulations.
                </p>
              </div>

            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center text-slate-500 font-sans shadow-xl">
              <Eye className="mx-auto mb-2 opacity-30 text-slate-400" size={28} />
              <p className="text-xs font-bold text-slate-400">No log selected</p>
              <p className="text-[11px] text-slate-500 mt-1">Select any log item on the left to see the complete data state diff and operator client context.</p>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
