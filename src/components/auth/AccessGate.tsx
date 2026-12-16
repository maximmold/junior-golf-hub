import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  ShieldCheck,
  Clock,
  Ban,
  LogOut,
  RefreshCw,
  Mail,
  Lock,
  User as UserIcon,
  AlertCircle,
  CloudOff,
  Loader2,
} from 'lucide-react';
import { ApprovalStatus } from '../../services/syncService';

interface AccessGateProps {
  isConfigured: boolean;
  authLoading: boolean;
  accessLoading: boolean;
  user: User | null;
  approvalStatus: ApprovalStatus | null;
  authError: string | null;
  accessError: string | null;
  onClearError: () => void;
  onSignInWithGoogle: () => Promise<boolean>;
  onSignInWithEmail: (email: string, password: string) => Promise<boolean>;
  onSignUpWithEmail: (email: string, password: string, displayName?: string) => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onRefreshAccess: () => void;
}

export const AccessGate: React.FC<AccessGateProps> = ({
  isConfigured,
  authLoading,
  accessLoading,
  user,
  approvalStatus,
  authError,
  accessError,
  onClearError,
  onSignInWithGoogle,
  onSignInWithEmail,
  onSignUpWithEmail,
  onSignOut,
  onRefreshAccess,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    if (mode === 'signin') {
      await onSignInWithEmail(email, password);
    } else {
      await onSignUpWithEmail(email, password, displayName);
    }
    setSubmitting(false);
  };

  const handleGoogle = async () => {
    setSubmitting(true);
    await onSignInWithGoogle();
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden">
        {/* Brand Header */}
        <div className="p-6 border-b border-slate-800 bg-gradient-to-br from-emerald-950/60 to-slate-950 text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-900/40 text-2xl">
            ⛳
          </div>
          <h1 className="text-xl font-black text-white tracking-tight">Junior Golf Hub</h1>
          <p className="text-xs text-slate-400">
            Private Tournament Schedule &amp; Golfer Command Center
          </p>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {!isConfigured ? (
            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-700/40 space-y-2">
                <div className="flex items-center gap-2 font-bold text-amber-300">
                  <CloudOff className="w-4 h-4 shrink-0" />
                  <span>Firebase Configuration Required</span>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  Login and admin approval are enforced for the entire app. Configure your{' '}
                  <code className="text-emerald-300">VITE_FIREBASE_*</code> variables in{' '}
                  <code className="text-emerald-300">.env</code> (local) or GitHub Actions
                  Repository Variables (Pages deploy) to enable sign-in.
                </p>
              </div>
            </div>
          ) : authLoading || accessLoading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-400 text-xs">
              <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
              <span>Verifying account access...</span>
            </div>
          ) : !user ? (
            <div className="space-y-4">
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Sign in to continue. New accounts require admin approval.</span>
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-700/50 text-xs text-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogle}
                className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-60"
              >
                <span className="font-black">G</span>
                <span>Continue with Google</span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-800" />
                <span className="mx-3 text-[11px] uppercase font-bold text-slate-500">or email</span>
                <div className="flex-grow border-t border-slate-800" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === 'signup' && (
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="Full Name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                )}

                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Password (min 6 characters)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-950/60 transition-all disabled:opacity-60"
                >
                  {submitting
                    ? 'Please wait...'
                    : mode === 'signin'
                    ? 'Sign In'
                    : 'Request Access'}
                </button>
              </form>

              <div className="text-center text-xs text-slate-400">
                {mode === 'signin' ? (
                  <>
                    Need an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        onClearError();
                        setMode('signup');
                      }}
                      className="text-emerald-400 hover:underline font-semibold"
                    >
                      Request access
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        onClearError();
                        setMode('signin');
                      }}
                      className="text-emerald-400 hover:underline font-semibold"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4 text-center">
              {approvalStatus === 'rejected' ? (
                <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-700/50 space-y-2">
                  <Ban className="w-8 h-8 text-rose-400 mx-auto" />
                  <h2 className="text-base font-black text-white">Access Not Approved</h2>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Your access request for <strong>{user.email}</strong> was not approved. Please
                    contact the site administrator if you believe this is a mistake.
                  </p>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-700/40 space-y-2">
                  <Clock className="w-8 h-8 text-amber-400 mx-auto" />
                  <h2 className="text-base font-black text-white">Approval Pending</h2>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Your account (<strong>{user.email}</strong>) has been registered and is waiting
                    for an administrator to approve access.
                  </p>
                </div>
              )}

              {accessError && (
                <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-700/50 text-xs text-rose-200 flex items-center gap-2 text-left">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{accessError}</span>
                </div>
              )}

              <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-400">
                Account UID: <code className="text-slate-300 select-all">{user.uid}</code>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onRefreshAccess}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Check Status</span>
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
