/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Settings, Building2, Palette, Save, RefreshCw, CheckCircle2,
  AlertTriangle, Users, Info, Globe
} from 'lucide-react';
import { Project, SubContractor, CompanyProfile } from '../types';

interface SettingsViewProps {
  projects: Project[];
  contractors: SubContractor[];
  userRole: string;
  companyProfile: CompanyProfile;
  setCompanyProfile: React.Dispatch<React.SetStateAction<CompanyProfile>>;
}

export default function SettingsView({
  projects,
  contractors,
  userRole,
  companyProfile,
  setCompanyProfile
}: SettingsViewProps) {
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const triggerToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  const [simulatedLogoName, setSimulatedLogoName] = useState<string>(() => companyProfile.logoUrl || 'compliance360_brand_seal.png');

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = { ...companyProfile, logoUrl: simulatedLogoName };
    setCompanyProfile(updated);
    localStorage.setItem('compliance360_company_profile', JSON.stringify(updated));
    triggerToast('success', 'Company profile, branding alignment and visual theme saved and updated successfully.');
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-slate-950 text-slate-100 font-sans space-y-6">

      {/* Dynamic Toast feedback */}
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
              Module 12
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-100 flex items-center gap-2">
              <Settings className="text-emerald-400" size={20} /> Global System Settings & Configurations
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Configure administrative profile credentials, customize branding alignment, and manage team collaboration parameters.
          </p>
        </div>
      </div>

      {/* COMPANY PROFILE & BRANDING PANEL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Input Form (col-span-8) */}
        <form onSubmit={handleSaveCompany} className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
          <h3 className="text-sm font-bold text-slate-200 border-b border-slate-800 pb-2 flex items-center gap-2">
            <Building2 size={16} className="text-emerald-400" /> Administrative Company Profile
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Company Registered Name</label>
              <input
                type="text"
                value={companyProfile.name}
                onChange={(e) => setCompanyProfile({ ...companyProfile, name: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 focus:outline-none focus:border-emerald-500/40"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">System Header Alias</label>
              <input
                type="text"
                value={companyProfile.shortName}
                onChange={(e) => setCompanyProfile({ ...companyProfile, shortName: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 focus:outline-none focus:border-emerald-500/40"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Corporate CIN (Govt Identifier)</label>
              <input
                type="text"
                value={companyProfile.cin}
                onChange={(e) => setCompanyProfile({ ...companyProfile, cin: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 font-mono focus:outline-none focus:border-emerald-500/40"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Primary Portal Domain</label>
              <input
                type="text"
                value={companyProfile.website}
                onChange={(e) => setCompanyProfile({ ...companyProfile, website: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Main Support Email Address</label>
              <input
                type="email"
                value={companyProfile.email}
                onChange={(e) => setCompanyProfile({ ...companyProfile, email: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">HQ Desk Telephone</label>
              <input
                type="text"
                value={companyProfile.phone}
                onChange={(e) => setCompanyProfile({ ...companyProfile, phone: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-slate-200 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Official Registered Office Address</label>
            <textarea
              rows={2}
              value={companyProfile.address}
              onChange={(e) => setCompanyProfile({ ...companyProfile, address: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none font-sans"
            />
          </div>

          {/* Brand Visual Identity Controls */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Palette size={13} className="text-emerald-400" /> BRAND THEME & VISUAL IDENTITY
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Theme Presets */}
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1.5">Application Default Theme</label>
                <div className="grid grid-cols-3 gap-1.5 text-xs">
                  {['Dark', 'Light', 'System'].map((theme, idx) => {
                    const isSelected = companyProfile.theme === theme ||
                      (theme === 'Dark' && companyProfile.theme === 'Cosmic Dark') ||
                      (theme === 'Light' && companyProfile.theme === 'Slate Light');
                    return (
                      <button
                        key={`set-th-${theme}-${idx}`}
                        type="button"
                        onClick={() => setCompanyProfile({ ...companyProfile, theme })}
                        className={`py-2 px-2 rounded-xl border font-bold text-center transition-all cursor-pointer text-[10px] ${
                          isSelected
                            ? 'bg-slate-850 text-emerald-400 border-emerald-500/30'
                            : 'bg-slate-950 text-slate-400 border-slate-900 hover:bg-slate-900'
                        }`}
                      >
                        {theme}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Brand Primary Color Selection */}
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1.5">Primary Branding Highlight Accent</label>
                <div className="grid grid-cols-4 gap-1.5 text-xs">
                  {[
                    { name: 'Emerald', class: 'bg-emerald-500 border-emerald-400' },
                    { name: 'Indigo', class: 'bg-indigo-500 border-indigo-400' },
                    { name: 'Amber', class: 'bg-amber-500 border-amber-400' },
                    { name: 'Cyan', class: 'bg-cyan-500 border-cyan-400' }
                  ].map((color, idx) => (
                    <button
                      key={`set-clr-${color.name}-${idx}`}
                      type="button"
                      onClick={() => setCompanyProfile({ ...companyProfile, brandColor: color.name })}
                      className={`py-1.5 px-1 rounded-xl border text-center transition-all cursor-pointer text-[10px] flex items-center justify-center gap-1 ${
                        companyProfile.brandColor === color.name
                          ? 'bg-slate-850 text-slate-100 border-emerald-500/40 font-bold'
                          : 'bg-slate-950 text-slate-400 border-slate-900 hover:bg-slate-900'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${color.class}`} />
                      {color.name}
                    </button>
                  ))}
                </div>
              </div>

            </div>
          </div>

          {/* Team Workspace Configuration */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Users size={13} className="text-emerald-400" /> TEAM COLLABORATION & WORKSPACE OPTION
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Team Workspace Select Options */}
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1.5">Active Workspace Team Mode</label>
                <div className="grid grid-cols-3 gap-1.5 text-xs">
                  {['Solo Auditor', 'Standard Team', 'Enterprise Hub'].map((opt, idx) => (
                    <button
                      key={`set-opt-${opt}-${idx}`}
                      type="button"
                      onClick={() => setCompanyProfile({ ...companyProfile, teamOption: opt })}
                      className={`py-2 px-1 rounded-xl border font-bold text-center transition-all cursor-pointer text-[10px] ${
                        (companyProfile.teamOption || 'Standard Team') === opt
                          ? 'bg-slate-850 text-emerald-400 border-emerald-500/30'
                          : 'bg-slate-950 text-slate-400 border-slate-900 hover:bg-slate-900'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Choose standard workspace partitioning (Solo, Team shared, or segregating corporate divisions).
                </p>
              </div>

              {/* Active Team Name Identifier */}
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Compliance Team Designation / Name</label>
                <input
                  type="text"
                  value={companyProfile.activeTeamName || 'HQ Audit Division Alpha'}
                  onChange={(e) => setCompanyProfile({ ...companyProfile, activeTeamName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/40"
                  placeholder="e.g. Compliance Team Alpha"
                />
                
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="block text-[8px] font-mono text-slate-500 uppercase mb-0.5">Real-time Team Sync</label>
                    <select
                      value={companyProfile.teamSyncInterval || '5 minutes'}
                      onChange={(e) => setCompanyProfile({ ...companyProfile, teamSyncInterval: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg py-1 px-2 text-[10px] text-slate-200 focus:outline-none focus:border-emerald-500/40"
                    >
                      <option value="Immediate">Immediate (WS)</option>
                      <option value="1 minute">1 Minute Poll</option>
                      <option value="5 minutes">5 Minutes Poll</option>
                      <option value="30 minutes">30 Minutes Poll</option>
                      <option value="Manual Only">Manual Push</option>
                    </select>
                  </div>
                  
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => triggerToast('success', `Simulating immediate force synchronisation for ${companyProfile.activeTeamName || 'HQ Audit Division Alpha'}`)}
                      className="w-full bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-400 font-bold py-1 px-2 rounded-lg text-[9px] transition-all cursor-pointer flex items-center justify-center gap-1"
                    >
                      <RefreshCw size={10} className="animate-spin-slow" /> Sync Team
                    </button>
                  </div>
                </div>
              </div>

            </div>

            {/* Simulated Team Members list when Team mode is enabled */}
            {((companyProfile.teamOption || 'Standard Team') !== 'Solo Auditor') && (
              <div className="bg-slate-950/60 border border-slate-900 rounded-2xl p-4 mt-2 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-900 pb-1.5">
                  <p className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                    Workspace Team Members (Active Sessions)
                  </p>
                  <span className="text-[9px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                    {(companyProfile.teamOption || 'Standard Team') === 'Enterprise Hub' ? '8 Active Seats' : '3 Active Seats'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  {[
                    { name: 'Kunal Sharma', role: 'Super Admin', active: 'Online Now', color: 'emerald' },
                    { name: 'Arjun Mehta', role: 'HR Compliance Manager', active: 'Active 2m ago', color: 'indigo' },
                    { name: 'Sanjay Sen', role: 'Corporate Auditor', active: 'Online Now', color: 'emerald' }
                  ].map((member, idx) => (
                    <div key={idx} className="bg-slate-900 border border-slate-800/60 p-2 rounded-xl flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-slate-950 flex items-center justify-center font-bold text-[10px] text-slate-400 border border-slate-800 shrink-0">
                        {member.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-[10px] text-slate-300 truncate">{member.name}</p>
                        <div className="flex items-center gap-1 text-[8px] text-slate-500 mt-0.5">
                          <span className={`w-1 h-1 rounded-full ${member.color === 'emerald' ? 'bg-emerald-500' : 'bg-indigo-400'}`} />
                          <span>{member.role} • {member.active}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-800">
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-500 text-slate-950 px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Save size={14} /> Commit Brand Profiling
            </button>
          </div>

        </form>

        {/* Right Column: Logo & Theme Spec card (col-span-4) */}
        <div className="lg:col-span-4 space-y-4">
          
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
            <h4 className="text-xs font-bold text-slate-200 flex items-center gap-2 border-b border-slate-800 pb-2">
              <Globe size={14} className="text-emerald-400" /> Brand Identity Preview
            </h4>

            {/* Simulated Logo upload container */}
            <div className="bg-slate-950 p-6 rounded-2xl border border-dashed border-slate-800 text-center space-y-3">
              <div className="w-16 h-16 mx-auto bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-center text-emerald-400 font-bold text-lg shadow-inner">
                <Building2 size={28} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-200">{simulatedLogoName}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Vector Branding Seal • 24 KB</p>
              </div>

              <div className="flex justify-center gap-2">
                <label className="bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-300 px-3 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition-all">
                  Upload Logo
                  <input
                    type="file"
                    className="hidden"
                    accept=".png,.jpg,.jpeg,.svg"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setSimulatedLogoName(file.name);
                        triggerToast('success', `Simulated logo replacement: ${file.name}`);
                      }
                    }}
                  />
                </label>
                {simulatedLogoName !== 'compliance360_brand_seal.png' && (
                  <button
                    onClick={() => {
                      setSimulatedLogoName('compliance360_brand_seal.png');
                      triggerToast('success', 'Restored default brand seal');
                    }}
                    className="text-rose-400 hover:text-rose-300 text-[10px] font-mono"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Visual Accent representation card */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-900 space-y-2.5 text-xs">
              <p className="text-[10px] font-mono text-slate-500 uppercase">Live Accent Mapping</p>
              
              <div className="flex items-center gap-2 bg-slate-900/50 p-2.5 rounded-xl border border-slate-800/60">
                <span className={`w-3.5 h-3.5 rounded-md flex items-center justify-center text-[8px] font-black ${
                  companyProfile.brandColor === 'Emerald' ? 'bg-emerald-500 text-slate-950' :
                  companyProfile.brandColor === 'Indigo' ? 'bg-indigo-500 text-slate-100' :
                  companyProfile.brandColor === 'Amber' ? 'bg-amber-500 text-slate-950' :
                  'bg-cyan-500 text-slate-950'
                }`}>✓</span>
                <div>
                  <p className="font-bold text-slate-200">Interactive Components</p>
                  <p className="text-[10px] text-slate-400">Buttons, links, toggles will draw focus via {companyProfile.brandColor}</p>
                </div>
              </div>

              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800/40 text-[11px] text-slate-400 font-mono leading-relaxed">
                Theme: <span className="text-emerald-400 font-bold">{companyProfile.theme}</span><br />
                Accent Hue: <span className="text-slate-200 font-bold">{companyProfile.brandColor}</span><br />
                Portal ID: <span className="text-slate-500 font-bold">CT360-PRD-4011</span>
              </div>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
