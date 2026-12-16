import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { X, Cloud, CloudOff, LogIn, LogOut, Mail, Lock, User as UserIcon, CheckCircle2, AlertCircle } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  isConfigured: boolean;
  syncStatus: 'idle' | 'loading' | 'syncing' | 'synced' | 'error';
  syncError: string | null;
  authError: string | null;
  onClearError: () => void;
  onSignInWithGoogle: () => Promise<boolean>;
  onSignInWithEmail: (email: string, password: string) => Promise<boolean>;
  onSignUpWithEmail: (email: string, password: string, displayName?: string) => Promise<boolean>;
  onSignOut: () => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  user,
  isConfigured,
  syncStatus,
  syncError,
  authError,
  onClearError,
  onSignInWithGoogle,
  onSignInWithEmail,
  onSignUpWithEmail,
  onSignOut,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    const ok =
      mode === 'signin'
        ? await onSignInWithEmail(email, password)
        : await onSignUpWithEmail(email, password, displayName);
    setSubmitting(false);
    if (ok) {
      setEmail('');
      setPassword('');
      setDisplayName('');
      onClose();
    }
  };

  const handleGoogle = async () => {
    setSubmitting(true);
    const ok = await onSignInWithGoogle();
    setSubmitting(false);
    if (ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[3000] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              {user ? <Cloud className="w-5 h-5" /> : <LogIn className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-black text-white">
                {user ? 'Cloud Sync Active' : 'Sign In & Cloud Sync'}
              </h3>
              <p className="text-xs text-slate-400">
                {user
                  ? 'Your preferences & tournaments sync across devices'
                  : 'Persist golfer preferences, statuses & tee times'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {!isConfigured ? (
            <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-700/40 text-xs text-amber-200 space-y-2">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <CloudOff className="w-4 h-4" />
                <span>Firebase Backend Not Configured Yet</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                You are currently running in <strong>Guest / Local Mode</strong> (saved to browser{' '}
                <code className="text-emerald-300">localStorage</code>). To enable multi-user cloud
                sync, add your Firebase web config variables (<code className="text-emerald-300">VITE_FIREBASE_*</code>)
                to <code className="text-emerald-300">.env</code> or GitHub Actions secrets.
              </p>
            </div>
          ) : user ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center gap-3">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    className="w-10 h-10 rounded-full border border-emerald-500/40"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-emerald-600/30 border border-emerald-500/40 flex items-center justify-center text-emerald-300 font-bold">
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-white truncate">
                    {user.displayName || 'Junior Golf Family'}
                  </div>
                  <div className="text-xs text-slate-400 truncate">{user.email}</div>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  {syncStatus === 'syncing'
                    ? 'Saving...'
                    : syncStatus === 'loading'
                    ? 'Loading...'
                    : syncStatus === 'error'
                    ? 'Sync Error'
                    : 'Synced'}
                </span>
              </div>

              {syncError && (
                <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-700/50 text-xs text-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{syncError}</span>
                </div>
              )}

              <p className="text-xs text-slate-400 leading-relaxed">
                Changes to golfer profiles, warm-up buffers, home location, registration statuses,
                tee times, and custom tournaments are automatically persisted to Cloud Firestore
                with offline caching.
              </p>

              <button
                onClick={async () => {
                  await onSignOut();
                  onClose();
                }}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-rose-950/80 text-slate-200 hover:text-rose-200 border border-slate-700 hover:border-rose-700/60 text-xs font-bold flex items-center justify-center gap-2 transition-all"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out (Switch to Local Mode)</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {authError && (
                <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-700/50 text-xs text-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{authError}</span>
                </div>
              )}

              {/* Google Sign-In */}
              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogle}
                className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-60"
              >
                <span>G</span>
                <span>Continue with Google</span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-800" />
                <span className="mx-3 text-[11px] uppercase font-bold text-slate-500">or email</span>
                <div className="flex-grow border-t border-slate-800" />
              </div>

              {/* Email / Password Form */}
              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === 'signup' && (
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Family / Golfer Name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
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
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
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
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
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
                    : 'Create Free Account'}
                </button>
              </form>

              <div className="text-center text-xs text-slate-400">
                {mode === 'signin' ? (
                  <>
                    New family?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        onClearError();
                        setMode('signup');
                      }}
                      className="text-emerald-400 hover:underline font-semibold"
                    >
                      Create an account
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
          )}
        </div>
      </div>
    </div>
  );
};
