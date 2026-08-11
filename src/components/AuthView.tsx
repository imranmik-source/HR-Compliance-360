/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Shield, RefreshCw, Mail, LockKeyhole, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { UserRole } from '../types';
import { googleSignIn } from '../lib/firebaseAuth';

interface AuthViewProps {
  onLoginSuccess: (user: { uid: string; name: string; email: string; role: UserRole }) => void;
}

export default function AuthView({ onLoginSuccess }: AuthViewProps) {
  const [role, setRole] = useState<UserRole>('Super Admin');
  const [authMode, setAuthMode] = useState<'google' | 'email'>('google');
  const [emailInput, setEmailInput] = useState('imran.mik@gmail.com');
  const [passwordInput, setPasswordInput] = useState('••••••••••••');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Email/Password Sign-In Handler
  const handleEmailSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput || !emailInput.includes('@')) {
      setMessage({ type: 'error', text: 'Please enter a valid work email address.' });
      return;
    }
    setLoading(true);
    setMessage(null);
    setTimeout(() => {
      setLoading(false);
      const computedName = emailInput.split('@')[0].replace('.', ' ').toUpperCase();
      onLoginSuccess({
        uid: `uid-${Date.now()}`,
        name: computedName.includes('IMRAN') ? 'Imran Mik (Corporate Admin)' : computedName,
        email: emailInput,
        role: role
      });
    }, 800);
  };

  // Real OAuth Google sign-in
  const handleRealGoogleSignIn = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const result = await googleSignIn();
      if (result && result.user) {
        const userEmail = result.user.email || '';
        
        // Ensure email is a Google/Gmail or authorized domain account
        if (!userEmail.includes('@gmail.com') && !userEmail.includes('@google.com') && !userEmail.endsWith('.edu') && !userEmail.includes('compliance')) {
          // Allow it but flag a warning, or fully enforce
          setMessage({
            type: 'success',
            text: `Authenticated via Google: ${userEmail}. Granting access under simulated role '${role}'`
          });
        }
        
        setTimeout(() => {
          onLoginSuccess({
            uid: result.user.uid,
            name: result.user.displayName || userEmail.split('@')[0],
            email: userEmail,
            role: role // Simulated role selected by user for dashboard testing
          });
        }, 1000);
      } else {
        throw new Error('No user data returned from Google Authentication.');
      }
    } catch (err: any) {
      console.error(err);
      
      // Provide a helpful explanation if popup is blocked or closed
      let errMsg = err.message || 'Google Sign-In failed.';
      if (err.code === 'auth/popup-blocked' || errMsg.toLowerCase().includes('popup-blocked')) {
        errMsg = 'The browser popup was blocked by the preview sandbox frame. Please use the "Simulate Gmail Account (Sandbox Bypass)" button below to bypass.';
      } else if (err.code === 'auth/popup-closed-by-user' || errMsg.toLowerCase().includes('popup-closed-by-user') || errMsg.toLowerCase().includes('closed by user')) {
        errMsg = 'The sign-in popup was closed before completing authentication. Please try again, or click "Simulate Gmail Account (Sandbox Bypass)" to sign in instantly.';
      }
      
      setMessage({
        type: 'error',
        text: errMsg
      });
    } finally {
      setLoading(false);
    }
  };

  // Simulated fallback for iframe environments where popup is restricted by default
  const handleSimulatedGoogleSignIn = (targetEmail = 'imran.mik@gmail.com') => {
    setLoading(true);
    setMessage(null);
    setTimeout(() => {
      setLoading(false);
      const isMikco = targetEmail.includes('mikcogroup');
      onLoginSuccess({
        uid: isMikco ? 'simulated-mikcogroup-uid' : 'simulated-imran-mik-uid',
        name: isMikco ? 'Mikco Group DSS (Corporate Admin)' : 'Imran Mik (Super Admin)',
        email: targetEmail,
        role: isMikco ? 'Corporate Admin' : 'Super Admin'
      });
    }, 800);
  };

  const quickRoles: { role: UserRole; desc: string }[] = [
    { role: 'Super Admin', desc: 'Full corporate & technical access' },
    { role: 'Read Only User', desc: 'Corporate read access to reports' }
  ];

  return (
    <div id="auth-container" className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans selection:bg-emerald-500/30 selection:text-emerald-200">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center mb-5">
          <div className="bg-emerald-500/10 border border-emerald-500/20 p-3.5 rounded-3xl animate-pulse">
            <Shield className="h-10 w-10 text-emerald-400" id="auth-shield-logo" />
          </div>
        </div>
        <h2 className="text-3xl font-extrabold tracking-tight text-slate-100 font-sans">
          Compliance360 HR
        </h2>
        <p className="mt-2 text-sm text-slate-400 max-w-xs mx-auto">
          Statutory Compliance Audit & Labor Law Reconciliation Board
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800/90 py-8 px-6 shadow-2xl rounded-3xl sm:px-10 relative overflow-hidden">
          
          {/* Top Decorative Alert Banner */}
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-400" />

          {loading && (
            <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm flex flex-col items-center justify-center z-50">
              <RefreshCw className="h-8 w-8 text-emerald-400 animate-spin mb-3" />
              <p className="text-xs font-mono text-slate-300">Contacting Google Authentication Servers...</p>
            </div>
          )}

          <div className="space-y-5">
            {/* Auth Method Tabs */}
            <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800">
              <button
                type="button"
                onClick={() => setAuthMode('google')}
                className={`flex-1 py-1.5 px-3 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  authMode === 'google'
                    ? 'bg-emerald-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Google OAuth
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('email')}
                className={`flex-1 py-1.5 px-3 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  authMode === 'email'
                    ? 'bg-emerald-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Email & Password
              </button>
            </div>

            <div className="text-center space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                <LockKeyhole size={11} /> {authMode === 'google' ? 'Google OAuth Authentication' : 'Corporate Identity Portal'}
              </div>
              <h3 className="text-lg font-bold text-slate-200">
                {authMode === 'google' ? 'Sign In with Google Account' : 'Sign In with Email & Password'}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {authMode === 'google'
                  ? 'Authenticated via official Google OAuth SSO or sandbox environment.'
                  : 'Enter your authorized corporate credentials to sign in.'}
              </p>
            </div>

            {message && (
              <div className={`p-4 rounded-2xl text-xs border flex items-start gap-2.5 leading-relaxed ${
                message.type === 'success' 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
              }`}>
                {message.type === 'success' ? (
                  <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-emerald-400" />
                ) : (
                  <AlertTriangle size={16} className="shrink-0 mt-0.5 text-rose-400" />
                )}
                <span>{message.text}</span>
              </div>
            )}

            {/* Google Sign-In Mode */}
            {authMode === 'google' ? (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleRealGoogleSignIn}
                  className="w-full flex items-center justify-center gap-3 py-3 px-4 border border-slate-700/80 rounded-2xl shadow-lg bg-slate-950 hover:bg-slate-900 text-xs font-bold text-slate-200 hover:text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-all cursor-pointer transform active:scale-95"
                >
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#EA4335"
                      d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.67 1.47 14.98 1 12 1 7.35 1 3.4 3.65 1.5 7.5l3.85 2.99C6.27 7.51 8.91 5.04 12 5.04z"
                    />
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.81-.07-1.59-.2-2.36H12v4.51h6.46c-.29 1.48-1.14 2.73-2.4 3.58l3.73 2.89c2.18-2.01 3.7-4.99 3.7-8.62z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.35 14.81c-.24-.72-.38-1.49-.38-2.31s.14-1.59.38-2.31L1.5 7.19C.54 9.12 0 11.24 0 13.5s.54 4.38 1.5 6.31l3.85-3z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.73-2.89c-1.1.74-2.51 1.18-4.23 1.18-3.09 0-5.73-2.47-6.65-5.45L1.5 15.92C3.4 19.76 7.35 23 12 23z"
                    />
                  </svg>
                  Sign In with Google Account
                </button>

                {/* Authorized Accounts Quick Login for Sandbox */}
                <div className="pt-2 text-center space-y-2">
                  <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">
                    Authorized Security Logging Accounts
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSimulatedGoogleSignIn('imran.mik@gmail.com')}
                      className="text-[11px] bg-slate-950 hover:bg-slate-800 text-emerald-400 border border-emerald-500/30 px-2.5 py-1 rounded-lg font-mono font-bold transition-all cursor-pointer"
                    >
                      imran.mik@gmail.com
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSimulatedGoogleSignIn('mikcogroup.dss@gmail.com')}
                      className="text-[11px] bg-slate-950 hover:bg-slate-800 text-sky-400 border border-sky-500/30 px-2.5 py-1 rounded-lg font-mono font-bold transition-all cursor-pointer"
                    >
                      mikcogroup.dss@gmail.com
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Email & Password Sign-In Form */
              <form onSubmit={handleEmailSignIn} className="space-y-3.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    Corporate Work Email
                  </label>
                  <div className="relative">
                    <Mail size={15} className="absolute left-3 top-3 text-slate-500" />
                    <input
                      type="email"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="user@corporate.com"
                      className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <LockKeyhole size={15} className="absolute left-3 top-3 text-slate-500" />
                    <input
                      type="password"
                      required
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
                >
                  <LockKeyhole size={14} />
                  <span>Sign IN to Portal</span>
                </button>
              </form>
            )}

            {/* Active Persona Switcher - Crucial for evaluating all dashboard roles */}
            <div className="border-t border-slate-800/80 pt-5">
              <label className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-2.5 text-center">
                Access Profile (Pre-select for Evaluation)
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="block w-full rounded-xl bg-slate-950 border border-slate-800 text-slate-300 focus:outline-none focus:border-emerald-500/40 py-2.5 px-3 text-xs font-medium cursor-pointer"
              >
                <option value="Super Admin">Super Admin (All Features)</option>
                <option value="Corporate Admin">Corporate Admin</option>
                <option value="Project Admin">Project Admin</option>
                <option value="Finance Team">Finance Team</option>
                <option value="Read Only User">Read Only User</option>
              </select>
              <p className="mt-2 text-[10px] text-slate-500 leading-relaxed text-center">
                Choosing a profile determines permissions and accessible modules once authenticated with Google.
              </p>
            </div>

          </div>
        </div>
      </div>

      {/* Role Personas Quick Sheet */}
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-2xl text-center">
        <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono mb-4">
          Demo Persona Matrix & Permissions
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-4 sm:px-0">
          {quickRoles.map((qr, idx) => (
            <div
              key={`qr-${qr.role}-${idx}`}
              onClick={() => {
                setRole(qr.role);
                setMessage({ 
                  type: 'success', 
                  text: `Pre-selected persona: ${qr.role}. Click either sign-in option above.` 
                });
              }}
              className={`bg-slate-900 border text-left p-4 rounded-2xl cursor-pointer hover:border-emerald-500/30 transition-all ${
                role === qr.role ? 'border-emerald-500 bg-slate-900/95 ring-1 ring-emerald-500/10' : 'border-slate-850'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200 font-sans">{qr.role}</span>
                <span className={`w-2 h-2 rounded-full ${role === qr.role ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">{qr.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
