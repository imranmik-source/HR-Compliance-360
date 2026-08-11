/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, Dispatch, SetStateAction } from 'react';
import {
  Filter,
  Calendar,
  MapPin,
  Building,
  Briefcase,
  Bell,
  Search,
  RefreshCw,
  SlidersHorizontal,
  Grid,
  ChevronDown,
  Sparkles,
  Plus,
  HelpCircle,
  Settings,
  Workflow,
  Globe,
  Check,
  Building2,
  ExternalLink,
  Printer,
  Download,
  LogOut,
  LogIn,
  UserCheck,
  ShieldCheck
} from 'lucide-react';
import { Project, SubContractor, CompanyProfile } from '../types';

interface HeaderProps {
  userName: string;
  userEmail: string;
  userRole: string;
  projects: Project[];
  contractors: SubContractor[];
  companyProfile?: CompanyProfile;
  setCompanyProfile?: React.Dispatch<React.SetStateAction<CompanyProfile>>;

  // Auth actions
  onLogout?: () => void;
  onSignIn?: () => void;

  // Filter states
  selectedProject: string;
  setSelectedProject: (val: string) => void;
  selectedContractor: string;
  setSelectedContractor: (val: string) => void;
  selectedMonth: string;
  setSelectedMonth: (val: string) => void;
  selectedYear: string;
  setSelectedYear: (val: string) => void;
  selectedState: string;
  setSelectedState: (val: string) => void;

  onResetFilters: () => void;
}

export default function Header({
  userName,
  userEmail,
  userRole,
  projects,
  contractors,
  companyProfile,
  setCompanyProfile,
  onLogout,
  onSignIn,
  selectedProject,
  setSelectedProject,
  selectedContractor,
  setSelectedContractor,
  selectedMonth,
  setSelectedMonth,
  selectedYear,
  setSelectedYear,
  selectedState,
  setSelectedState,
  onResetFilters
}: HeaderProps) {
  const [showFilters, setShowFilters] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showAppSwitcher, setShowAppSwitcher] = useState(false);
  const [showCompanySelector, setShowCompanySelector] = useState(false);
  const [selectedEntity, setSelectedEntity] = useState(companyProfile?.name || 'COMPLIANCE360 INFRASTRUCTURES & CONSTRUCTIONS');

  const currentCompanyName = companyProfile?.name || selectedEntity;

  const handleUpdateCompanyName = (newName: string) => {
    setSelectedEntity(newName);
    if (setCompanyProfile && companyProfile) {
      setCompanyProfile({ ...companyProfile, name: newName });
    }
  };

  // States list gathered from projects
  const statesList = Array.from(new Set(projects.map((p) => p.state)));

  const notifications = [
    { id: 1, text: 'Ganga Security failed May ESIC compliance (55%)', time: '1 hr ago', type: 'alert' },
    { id: 2, text: 'Labour Arbitration hearing scheduled for July 20', time: '4 hrs ago', type: 'info' },
    { id: 3, text: 'Corporate Admin deep audit completed for Worli interchange', time: '1 day ago', type: 'success' }
  ];

  const legalEntities = [
    { id: 'C360-HQ', name: 'COMPLIANCE360 INFRASTRUCTURES & CONSTRUCTIONS', code: 'HQ-01', region: 'India (PAN India)' },
    { id: 'C360-CIVIL', name: 'Compliance360 Heavy Civil Engineering Pvt Ltd', code: 'MH-02', region: 'Maharashtra Division' },
    { id: 'C360-METRO', name: 'Compliance360 Urban Transit & Metro Lines', code: 'KA-03', region: 'Karnataka & South' }
  ];

  const hasActiveFilters =
    selectedProject !== 'All' ||
    selectedContractor !== 'All' ||
    selectedMonth !== 'All' ||
    selectedYear !== 'All' ||
    selectedState !== 'All';

  return (
    <header className="bg-slate-900 border-b border-slate-800 shrink-0 font-sans sticky top-0 z-40 shadow-md">
      {/* Top Header Navigation Row */}
      <div className="h-12 px-3 md:px-4 flex items-center justify-between gap-2 border-b border-slate-800">
        
        {/* Left Section: Compliance360 Logo + Legal Entity Dropdown */}
        <div className="flex items-center gap-2 md:gap-3 min-w-0">
          
          {/* Compliance360 HR Platform Branding Title */}
          <div className="flex items-center gap-2 text-xs font-bold tracking-tight text-white shrink-0">
            <div className="p-1.5 bg-sky-500/10 border border-sky-500/30 rounded-lg text-sky-400 flex items-center justify-center">
              <ShieldCheck size={18} />
            </div>
            <div className="flex flex-col">
              <span className="font-black text-sm text-white tracking-wide leading-none">Compliance360 <span className="text-sky-400 font-semibold text-xs">HR</span></span>
              <span className="text-[9px] text-slate-400 font-normal hidden sm:inline leading-none mt-0.5">Statutory Audit & Payroll Platform</span>
            </div>
          </div>

          {/* Legal Entity / Environment Dropdown Pill */}
          <div className="relative hidden lg:block ml-2">
            <button
              onClick={() => setShowCompanySelector(!showCompanySelector)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-750 text-slate-200 text-[11px] font-medium border border-slate-700 transition-all cursor-pointer truncate max-w-[280px]"
              title={`Active Registered Company: ${currentCompanyName}`}
            >
              <Building2 size={12} className="text-emerald-400 shrink-0" />
              <span className="truncate font-bold text-[11px] text-white">{currentCompanyName}</span>
              <ChevronDown size={12} className="text-slate-400 shrink-0" />
            </button>

            {showCompanySelector && (
              <div className="absolute left-0 mt-2 w-88 bg-slate-900 border border-slate-700 text-slate-100 rounded-xl shadow-2xl p-3 z-50 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Building2 size={13} className="text-emerald-400" /> Legal Entity / Company
                  </span>
                  <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded font-mono font-bold">Active</span>
                </div>

                {/* Direct Inline Custom Company Registered Name Input */}
                <div className="space-y-1 bg-slate-950 p-2 rounded-lg border border-slate-800">
                  <label className="block text-[10px] font-mono text-slate-400 uppercase">
                    Company Registered Name:
                  </label>
                  <input
                    type="text"
                    value={currentCompanyName}
                    onChange={(e) => handleUpdateCompanyName(e.target.value)}
                    placeholder="Enter Registered Company Name..."
                    className="w-full bg-slate-900 border border-slate-750 text-xs py-1.5 px-2.5 rounded-md font-bold text-emerald-300 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">
                  Or Select Registered Entity Preset:
                </div>
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {legalEntities.map((ent, idx) => (
                    <button
                      key={`ent-${ent.id}-${idx}`}
                      onClick={() => {
                        handleUpdateCompanyName(ent.name);
                        setShowCompanySelector(false);
                      }}
                      className={`w-full text-left p-2 rounded-lg flex items-center justify-between text-xs cursor-pointer transition-all ${
                        currentCompanyName === ent.name
                          ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40'
                          : 'hover:bg-slate-800 text-slate-200'
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-xs">{ent.name}</p>
                        <p className="text-[10px] text-slate-400">{ent.code} • {ent.region}</p>
                      </div>
                      {currentCompanyName === ent.name && <Check size={14} className="text-emerald-400 shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center: Universal Microsoft Dynamics Search */}
        <div className="hidden md:flex flex-1 max-w-md items-center mx-2">
          <div className="w-full flex items-center gap-2 bg-white/10 hover:bg-white/15 focus-within:bg-white/20 border border-white/15 rounded px-2.5 py-1 transition-all">
            <Search size={13} className="text-white/70 shrink-0" />
            <input
              type="text"
              placeholder="Search records, contractors, compliance rules... (Alt+Q)"
              className="bg-transparent border-none text-[11px] text-white placeholder-white/50 focus:outline-none w-full"
            />
            <kbd className="hidden lg:inline-block text-[9px] font-mono bg-white/10 text-white/70 px-1.5 py-0.5 rounded">
              Alt+Q
            </kbd>
          </div>
        </div>

        {/* Right Section: Quick Action Tools & Profile */}
        <div className="flex items-center gap-1.5 md:gap-2 shrink-0">

          {/* Global Print & Export PDF Button */}
          <button
            onClick={() => window.print()}
            className="no-print flex items-center gap-1.5 text-[11px] font-extrabold px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-all cursor-pointer shadow-md"
            title="Print or Export PDF for the currently active view/page"
          >
            <Printer size={13} className="shrink-0" />
            <span className="hidden sm:inline">Print / Export PDF</span>
          </button>

          {/* AI Assistant Badge */}
          <button
            className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-750 text-sky-300 text-[11px] font-bold border border-sky-500/30 transition-all cursor-pointer"
            title="AI Compliance Assistant"
          >
            <Sparkles size={13} className="text-sky-400 animate-pulse" />
            <span className="hidden sm:inline text-[11px]">AI Assistant</span>
          </button>

          {/* Quick Filter Toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded border transition-all cursor-pointer ${
              showFilters
                ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
            }`}
            title="Toggle View Filters"
          >
            <SlidersHorizontal size={13} />
            <span className="hidden lg:inline">{showFilters ? 'Filters On' : 'Filter View'}</span>
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-1.5 rounded text-white/80 hover:text-white hover:bg-white/10 relative transition-colors cursor-pointer"
              title="Notifications & System Alerts"
            >
              <Bell size={16} />
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-400 ring-2 ring-[#001a42]" />
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-700 text-slate-100 rounded-lg shadow-2xl p-3.5 z-50">
                <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-800">
                  <span className="text-xs font-bold text-white">Action Center Alerts</span>
                  <button
                    onClick={() => setShowNotifications(false)}
                    className="text-[10px] text-slate-400 hover:text-white"
                  >
                    Close
                  </button>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {notifications.map((n, idx) => (
                    <div key={`notif-${n.id}-${idx}`} className="text-xs p-2 rounded bg-slate-800/60 border border-slate-700/60">
                      <p className="text-slate-200 font-medium leading-tight">{n.text}</p>
                      <p className="text-[10px] text-sky-400 mt-1">{n.time}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Direct Header Sign OFF Action Button */}
          {onLogout && (
            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 transition-all cursor-pointer text-[11px] font-bold shadow-sm"
              title="Sign OFF & Terminate Active User Session"
            >
              <LogOut size={13} className="text-rose-400 shrink-0" />
              <span className="hidden sm:inline">Sign OFF</span>
            </button>
          )}

          {/* User Profile Pill & Dropdown */}
          <div className="relative border-l border-white/15 pl-2 ml-1">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 text-left hover:opacity-90 transition-opacity cursor-pointer focus:outline-none"
              title="User Account & Session Controls"
            >
              <div className="text-right hidden xl:block">
                <p className="text-[11px] font-bold text-white leading-tight">{userName}</p>
                <p className="text-[9px] text-sky-300 font-semibold">{userRole}</p>
              </div>
              <div className="relative">
                <div className="h-7 w-7 rounded-full bg-sky-500 text-slate-950 flex items-center justify-center font-bold text-xs ring-2 ring-white/20 shrink-0">
                  {userName.charAt(0)}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#001a42]" title="Active Session: Signed In" />
              </div>
              <ChevronDown size={12} className="text-white/70 hidden sm:block" />
            </button>

            {/* Profile & Auth Menu Dropdown */}
            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-700 text-slate-100 rounded-xl shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                {/* Active Account Info */}
                <div className="pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-full bg-emerald-500 text-slate-950 font-black text-sm flex items-center justify-center shrink-0">
                      {userName.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-white truncate">{userName}</p>
                      <p className="text-[10px] text-slate-400 truncate">{userEmail}</p>
                      <span className="inline-flex items-center gap-1 mt-1 text-[9px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.2 rounded font-mono font-bold">
                        <UserCheck size={10} /> {userRole}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400 bg-slate-800/60 px-2.5 py-1 rounded border border-slate-700/50">
                    <span>Session Status:</span>
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" /> Signed In
                    </span>
                  </div>
                </div>

                {/* Session Actions: Sign IN & Sign OFF */}
                <div className="mt-3 space-y-1.5">
                  <p className="text-[10px] font-mono font-bold uppercase text-slate-500 tracking-wider mb-1">
                    Session & Account Controls
                  </p>

                  {/* Switch Account / Sign IN option */}
                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      if (onSignIn) {
                        onSignIn();
                      } else if (onLogout) {
                        onLogout();
                      }
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-750 text-sky-300 hover:text-white border border-slate-700/80 transition-all text-xs font-semibold cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <LogIn size={14} className="text-sky-400" />
                      <span>Sign IN / Switch User</span>
                    </div>
                    <span className="text-[9px] text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded">OAuth</span>
                  </button>

                  {/* Sign OFF option */}
                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      if (onLogout) onLogout();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 hover:text-rose-200 border border-rose-500/30 transition-all text-xs font-bold cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <LogOut size={14} className="text-rose-400" />
                      <span>Sign OFF (Log Out)</span>
                    </div>
                    <span className="text-[9px] bg-rose-500/20 text-rose-300 px-1.5 py-0.5 rounded font-mono">End Session</span>
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Global Dynamics 365 Filter Ribbon Bar */}
      {showFilters && (
        <div className="bg-slate-900/95 border-t border-slate-800 px-4 py-2 flex flex-wrap gap-3 items-center text-xs">
          <div className="flex items-center gap-1 text-[11px] text-sky-400 font-bold uppercase tracking-wider pr-1">
            <Filter size={12} className="text-sky-400" />
            <span>Filter Grid:</span>
          </div>

          {/* Project Filter */}
          <div className="flex items-center gap-1 bg-slate-800/90 border border-slate-700 rounded px-2 py-0.5 text-xs text-slate-200">
            <Briefcase size={11} className="text-sky-400" />
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="bg-transparent border-none focus:outline-none text-[11px] text-slate-200 pr-1 cursor-pointer"
            >
              <option value="All" className="bg-slate-900">All Projects</option>
              {projects.map((p, idx) => (
                <option key={`hdr-p-${p.projectCode}-${idx}`} value={p.projectName} className="bg-slate-900">
                  {p.projectName}
                </option>
              ))}
            </select>
          </div>

          {/* Contractor Filter */}
          <div className="flex items-center gap-1 bg-slate-800/90 border border-slate-700 rounded px-2 py-0.5 text-xs text-slate-200">
            <Building size={11} className="text-sky-400" />
            <select
              value={selectedContractor}
              onChange={(e) => setSelectedContractor(e.target.value)}
              className="bg-transparent border-none focus:outline-none text-[11px] text-slate-200 pr-1 cursor-pointer"
            >
              <option value="All" className="bg-slate-900">All Sub Contractors</option>
              {contractors.map((c, idx) => (
                <option key={`hdr-c-${c.code}-${idx}`} value={c.name} className="bg-slate-900">
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* State Filter */}
          <div className="flex items-center gap-1 bg-slate-800/90 border border-slate-700 rounded px-2 py-0.5 text-xs text-slate-200">
            <MapPin size={11} className="text-sky-400" />
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="bg-transparent border-none focus:outline-none text-[11px] text-slate-200 pr-1 cursor-pointer"
            >
              <option value="All" className="bg-slate-900">All States</option>
              {statesList.map((state, idx) => (
                <option key={`hdr-s-${state}-${idx}`} value={state} className="bg-slate-900">
                  {state}
                </option>
              ))}
            </select>
          </div>

          {/* Month Filter */}
          <div className="flex items-center gap-1 bg-slate-800/90 border border-slate-700 rounded px-2 py-0.5 text-xs text-slate-200">
            <Calendar size={11} className="text-sky-400" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent border-none focus:outline-none text-[11px] text-slate-200 pr-1 cursor-pointer"
            >
              <option value="All" className="bg-slate-900">All Months</option>
              <option value="January" className="bg-slate-900">January</option>
              <option value="February" className="bg-slate-900">February</option>
              <option value="March" className="bg-slate-900">March</option>
              <option value="April" className="bg-slate-900">April</option>
              <option value="May" className="bg-slate-900">May</option>
              <option value="June" className="bg-slate-900">June</option>
              <option value="July" className="bg-slate-900">July</option>
            </select>
          </div>

          {/* Financial Year Filter */}
          <div className="flex items-center gap-1 bg-slate-800/90 border border-slate-700 rounded px-2 py-0.5 text-xs text-slate-200">
            <Calendar size={11} className="text-sky-400" />
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="bg-transparent border-none focus:outline-none text-[11px] text-slate-200 pr-1 cursor-pointer"
            >
              <option value="All" className="bg-slate-900">All Years</option>
              <option value="2025" className="bg-slate-900">FY 2024-25</option>
              <option value="2026" className="bg-slate-900">FY 2025-26</option>
              <option value="2027" className="bg-slate-900">FY 2026-27</option>
            </select>
          </div>

          {/* Clear Button */}
          {hasActiveFilters && (
            <button
              onClick={onResetFilters}
              className="flex items-center gap-1 text-[11px] font-bold text-rose-400 hover:text-rose-300 px-2 py-0.5 bg-rose-500/10 rounded border border-rose-500/20 cursor-pointer transition-all ml-auto"
            >
              <RefreshCw size={11} className="animate-spin-slow" />
              Reset Filters
            </button>
          )}
        </div>
      )}
    </header>
  );
}

