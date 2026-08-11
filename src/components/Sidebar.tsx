/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  ClipboardCheck,
  Scale,
  BadgeCheck,
  ShieldCheck,
  BarChart3,
  Gavel,
  Settings,
  FileClock,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  LogOut,
  LogIn,
  ShieldAlert,
  Coins,
  CalendarClock,
  Menu,
  Clock,
  Pin,
  Home,
  FolderTree,
  ChevronDown
} from 'lucide-react';
import { UserRole } from '../types';

export type ActiveModule =
  | 'Dashboard'
  | 'Projects'
  | 'Sub Contractors'
  | 'Minimum Wage'
  | 'Payment of Wages'
  | 'Compliance Master'
  | 'EPF Reconciliation'
  | 'ESIC Reconciliation'
  | 'Verification'
  | 'Audit'
  | 'Reports'
  | 'Labour Arbitration'
  | 'Settings'
  | 'Audit Logs'
  | 'User Management';

interface SidebarProps {
  activeModule: ActiveModule;
  onSelectModule: (module: ActiveModule) => void;
  userRole: UserRole;
  userName: string;
  onLogout: () => void;
}

interface ModuleItem {
  id: ActiveModule;
  label: string;
  icon: any;
  category: 'Workspaces' | 'Master Ledgers' | 'Governance & Analytics';
  roles?: UserRole[];
}

export default function Sidebar({ activeModule, onSelectModule, userRole, userName, onLogout }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [navTab, setNavTab] = useState<'sitemap' | 'recent' | 'pinned'>('sitemap');

  // Categorized Dynamics 365 Sitemap Structure
  const modules: ModuleItem[] = [
    // Workspaces Category
    { id: 'Dashboard', label: 'Executive Dashboard', icon: LayoutDashboard, category: 'Workspaces' },
    { id: 'Minimum Wage', label: 'Minimum Wage Engine', icon: Coins, category: 'Workspaces' },
    { id: 'Payment of Wages', label: 'Payment of Wages Audit', icon: CalendarClock, category: 'Workspaces' },
    { id: 'EPF Reconciliation', label: 'EPF Reconciliation', icon: Scale, category: 'Workspaces' },
    { id: 'ESIC Reconciliation', label: 'ESIC Reconciliation', icon: Scale, category: 'Workspaces' },
    { id: 'Audit', label: 'Statutory Audit Workspace', icon: ShieldCheck, category: 'Workspaces' },
    { id: 'Labour Arbitration', label: 'Labour Arbitration Desk', icon: Gavel, category: 'Workspaces' },

    // Master Ledgers Category
    { id: 'Projects', label: 'Project Master', icon: Briefcase, category: 'Master Ledgers' },
    { id: 'Sub Contractors', label: 'Sub Contractors Registry', icon: Users, category: 'Master Ledgers' },
    { id: 'Verification', label: 'Verification Engine', icon: BadgeCheck, category: 'Master Ledgers' },
    { id: 'Compliance Master', label: 'Compliance Rule Matrix', icon: ClipboardCheck, category: 'Master Ledgers' },

    // Governance & Analytics Category
    { id: 'Reports', label: 'Interactive Reports & BI', icon: BarChart3, category: 'Governance & Analytics' },
    { id: 'Audit Logs', label: 'Audit Trail Logs', icon: FileClock, category: 'Governance & Analytics', roles: ['Super Admin', 'Corporate Admin', 'Auditor'] },
    { id: 'User Management', label: 'User & Role Permissions', icon: UserCheck, category: 'Governance & Analytics', roles: ['Super Admin', 'Corporate Admin'] },
    { id: 'Settings', label: 'Global System Settings', icon: Settings, category: 'Governance & Analytics' }
  ];

  const filteredModules = modules.filter(
    (m) => !m.roles || m.roles.includes(userRole)
  );

  const workspaces = filteredModules.filter((m) => m.category === 'Workspaces');
  const masterLedgers = filteredModules.filter((m) => m.category === 'Master Ledgers');
  const governance = filteredModules.filter((m) => m.category === 'Governance & Analytics');

  const renderModuleButton = (m: ModuleItem, idx?: number, prefix: string = 'sb') => {
    const Icon = m.icon;
    const isSelected = activeModule === m.id;
    return (
      <button
        key={`${prefix}-${m.id}-${idx ?? 0}`}
        onClick={() => onSelectModule(m.id)}
        className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition-all relative group font-sans text-xs ${
          isSelected
            ? 'bg-sky-500/15 text-sky-300 font-bold border-l-4 border-sky-400'
            : 'text-slate-300 hover:text-white hover:bg-slate-800/80 border-l-4 border-transparent'
        }`}
        title={collapsed ? m.label : undefined}
      >
        <Icon
          size={16}
          className={`shrink-0 ${
            isSelected ? 'text-sky-400' : 'text-slate-400 group-hover:text-slate-200'
          }`}
        />
        {!collapsed && (
          <span className="truncate font-medium">{m.label}</span>
        )}

        {/* Collapsed state tooltip */}
        {collapsed && (
          <div className="absolute left-14 top-1/2 -translate-y-1/2 scale-0 group-hover:scale-100 transition-all bg-slate-950 text-white text-[11px] font-semibold py-1 px-2.5 rounded border border-slate-700 shadow-xl z-50 pointer-events-none whitespace-nowrap">
            {m.label}
          </div>
        )}
      </button>
    );
  };

  return (
    <aside
      className={`bg-slate-900 border-r border-slate-800 flex flex-col justify-between transition-all duration-300 font-sans shrink-0 ${
        collapsed ? 'w-14' : 'w-60'
      }`}
    >
      <div className="flex flex-col min-h-0 flex-1">
        
        {/* Dynamics 365 Navigation Pane Header */}
        <div className="h-12 flex items-center justify-between px-3 border-b border-slate-800 bg-slate-950/60 shrink-0">
          <div className="flex items-center gap-2 overflow-hidden">
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
              title={collapsed ? 'Expand Navigation Pane' : 'Collapse Navigation Pane'}
            >
              <Menu size={18} />
            </button>
            {!collapsed && (
              <span className="text-xs font-bold text-slate-100 uppercase tracking-wider truncate">
                Site Map
              </span>
            )}
          </div>
          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            >
              <ChevronLeft size={16} />
            </button>
          )}
        </div>

        {/* Dynamics 365 Navigation Mode Switcher Tabs */}
        {!collapsed && (
          <div className="flex items-center border-b border-slate-800 bg-slate-950/30 text-[11px] font-semibold text-slate-400 px-2 py-1 gap-1">
            <button
              onClick={() => setNavTab('sitemap')}
              className={`flex items-center gap-1 px-2 py-1 rounded transition-all cursor-pointer ${
                navTab === 'sitemap' ? 'bg-sky-500/15 text-sky-400 font-bold' : 'hover:text-slate-200'
              }`}
            >
              <FolderTree size={12} />
              <span>Sitemap</span>
            </button>
            <button
              onClick={() => setNavTab('recent')}
              className={`flex items-center gap-1 px-2 py-1 rounded transition-all cursor-pointer ${
                navTab === 'recent' ? 'bg-sky-500/15 text-sky-400 font-bold' : 'hover:text-slate-200'
              }`}
            >
              <Clock size={12} />
              <span>Recent</span>
            </button>
            <button
              onClick={() => setNavTab('pinned')}
              className={`flex items-center gap-1 px-2 py-1 rounded transition-all cursor-pointer ${
                navTab === 'pinned' ? 'bg-sky-500/15 text-sky-400 font-bold' : 'hover:text-slate-200'
              }`}
            >
              <Pin size={12} />
              <span>Pinned</span>
            </button>
          </div>
        )}

        {/* Navigation Pane Modules List */}
        <div className="flex-1 overflow-y-auto py-2 space-y-3">
          
          {navTab === 'sitemap' || collapsed ? (
            <>
              {/* Category: WORKSPACES */}
              <div>
                {!collapsed && (
                  <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                    <span>Workspaces</span>
                    <span className="text-[9px] bg-slate-800 text-slate-400 px-1 rounded">{workspaces.length}</span>
                  </div>
                )}
                <div className="space-y-0.5 mt-0.5">
                  {workspaces.map((m, idx) => renderModuleButton(m, idx, 'ws'))}
                </div>
              </div>

              {/* Category: MASTER LEDGERS */}
              <div>
                {!collapsed && (
                  <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between mt-2">
                    <span>Master Ledgers</span>
                    <span className="text-[9px] bg-slate-800 text-slate-400 px-1 rounded">{masterLedgers.length}</span>
                  </div>
                )}
                <div className="space-y-0.5 mt-0.5">
                  {masterLedgers.map((m, idx) => renderModuleButton(m, idx, 'ml'))}
                </div>
              </div>

              {/* Category: GOVERNANCE & ANALYTICS */}
              <div>
                {!collapsed && (
                  <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between mt-2">
                    <span>Governance & BI</span>
                    <span className="text-[9px] bg-slate-800 text-slate-400 px-1 rounded">{governance.length}</span>
                  </div>
                )}
                <div className="space-y-0.5 mt-0.5">
                  {governance.map((m, idx) => renderModuleButton(m, idx, 'gov'))}
                </div>
              </div>
            </>
          ) : navTab === 'recent' ? (
            <div className="px-3 py-2 space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Recently Opened Modules</p>
              {filteredModules.slice(0, 5).map((m, idx) => renderModuleButton(m, idx, 'rec'))}
            </div>
          ) : (
            <div className="px-3 py-2 space-y-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Pinned Quick Access</p>
              {filteredModules.filter((m) => ['Dashboard', 'Minimum Wage', 'EPF Reconciliation', 'Reports'].includes(m.id)).map((m, idx) => renderModuleButton(m, idx, 'pin'))}
            </div>
          )}

        </div>
      </div>

      {/* User Session Footer */}
      <div className="p-2.5 border-t border-slate-800 bg-slate-950/60 shrink-0 space-y-1">
        {!collapsed && (
          <div className="px-2 py-1 mb-1 rounded bg-slate-900/80 border border-slate-800 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-slate-200 truncate">{userName}</p>
              <p className="text-[9px] text-sky-400 font-semibold truncate">{userRole}</p>
            </div>
            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 ring-2 ring-emerald-500/20" title="Active Session" />
          </div>
        )}

        {/* Sign IN / Switch Account */}
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-left text-sky-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-all group cursor-pointer text-xs font-semibold"
          title={collapsed ? 'Sign IN / Switch Account' : 'Sign IN with another account or switch user profile'}
        >
          <LogIn size={15} className="shrink-0 text-sky-400 group-hover:scale-110 transition-transform" />
          {!collapsed && <span>Sign IN / Switch User</span>}
        </button>

        {/* Sign OFF Session */}
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-left text-rose-300 hover:text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all group cursor-pointer text-xs font-bold"
          title={collapsed ? 'Sign OFF Active Session' : 'Sign OFF and terminate user session'}
        >
          <LogOut size={15} className="shrink-0 text-rose-400 group-hover:rotate-12 transition-transform" />
          {!collapsed && <span>Sign OFF (Log Out)</span>}
        </button>
      </div>
    </aside>
  );
}

