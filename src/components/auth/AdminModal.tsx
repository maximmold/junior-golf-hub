import React, { useEffect, useState, useCallback } from 'react';
import {
  X,
  Shield,
  Check,
  Ban,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
} from 'lucide-react';
import {
  AccessRequestDoc,
  ApprovalStatus,
  listAccessRequests,
  updateAccessRequestStatus,
} from '../../services/syncService';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminEmail?: string | null;
  onPendingCountChange?: (count: number) => void;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  isOpen,
  onClose,
  adminEmail,
  onPendingCountChange,
}) => {
  const [requests, setRequests] = useState<AccessRequestDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listAccessRequests();
      setRequests(items);
      onPendingCountChange?.(items.filter((r) => r.status === 'pending').length);
    } catch (err) {
      console.error('Failed to load access requests:', err);
      setError('Failed to load access requests.');
    } finally {
      setLoading(false);
    }
  }, [onPendingCountChange]);

  useEffect(() => {
    if (isOpen) {
      load();
    }
  }, [isOpen, load]);

  if (!isOpen) return null;

  const handleSetStatus = async (uid: string, status: ApprovalStatus) => {
    setUpdatingUid(uid);
    setError(null);
    try {
      await updateAccessRequestStatus(uid, status, adminEmail);
      const next = requests.map((r) => (r.uid === uid ? { ...r, status } : r));
      setRequests(next);
      onPendingCountChange?.(next.filter((r) => r.status === 'pending').length);
    } catch (err) {
      console.error('Failed to update user status:', err);
      setError('Could not update user status.');
    } finally {
      setUpdatingUid(null);
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const approvedCount = requests.filter((r) => r.status === 'approved').length;

  return (
    <div
      className="fixed inset-0 z-[3000] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Admin User Approvals</h3>
              <p className="text-xs text-slate-400">
                {pendingCount} pending • {approvedCount} approved
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={load}
              disabled={loading}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
              title="Refresh list"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-3 flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-700/50 text-xs text-rose-200">
              {error}
            </div>
          )}

          {loading && requests.length === 0 ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
              <span>Loading access requests...</span>
            </div>
          ) : requests.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No user access requests yet. When new users sign up, they will appear here for approval.
            </div>
          ) : (
            requests.map((req) => {
              const isBusy = updatingUid === req.uid;
              return (
                <div
                  key={req.uid}
                  className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white truncate">
                        {req.displayName || 'Unnamed User'}
                      </span>
                      {req.status === 'pending' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-950 text-amber-300 border border-amber-600/50">
                          <Clock className="w-2.5 h-2.5" />
                          Pending
                        </span>
                      )}
                      {req.status === 'approved' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-600/50">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          Approved
                        </span>
                      )}
                      {req.status === 'rejected' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-950 text-rose-300 border border-rose-600/50">
                          <XCircle className="w-2.5 h-2.5" />
                          Rejected
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 truncate mt-0.5">{req.email}</div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {req.status !== 'approved' && (
                      <button
                        disabled={isBusy}
                        onClick={() => handleSetStatus(req.uid, 'approved')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 transition-all disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                    )}
                    {req.status !== 'rejected' && (
                      <button
                        disabled={isBusy}
                        onClick={() => handleSetStatus(req.uid, 'rejected')}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/80 text-slate-300 hover:text-rose-200 border border-slate-700 hover:border-rose-700/60 text-xs font-bold flex items-center gap-1 transition-all disabled:opacity-50"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>{req.status === 'approved' ? 'Revoke' : 'Reject'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
