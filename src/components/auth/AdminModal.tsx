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
  Plus,
  Trash2,
  Upload,
  Users,
  Trophy,
} from 'lucide-react';
import {
  AccessRequestDoc,
  ApprovalStatus,
  listAccessRequests,
  updateAccessRequestStatus,
} from '../../services/syncService';
import { Tournament } from '../../types/tournament';
import { COURSES } from '../../data/courses';
import { findMatchingCourse } from '../../services/ingestService';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminEmail?: string | null;
  sharedTournaments: Tournament[];
  onPendingCountChange?: (count: number) => void;
  onOpenAddTournament: () => void;
  onBulkPublishShared: (tournaments: Tournament[]) => Promise<void>;
  onDeleteShared: (tournamentId: string) => Promise<void>;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  isOpen,
  onClose,
  adminEmail,
  sharedTournaments,
  onPendingCountChange,
  onOpenAddTournament,
  onBulkPublishShared,
  onDeleteShared,
}) => {
  const [activeTab, setActiveTab] = useState<'approvals' | 'tournaments'>('approvals');
  const [requests, setRequests] = useState<AccessRequestDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [bulkJson, setBulkJson] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkMessage, setBulkMessage] = useState<string | null>(null);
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

  const handleBulkImport = async () => {
    setError(null);
    setBulkMessage(null);
    if (!bulkJson.trim()) return;

    try {
      const parsed = JSON.parse(bulkJson);
      const rawList = Array.isArray(parsed) ? parsed : [parsed];
      const normalized: Tournament[] = rawList.map((item: Record<string, unknown>, idx: number) => {
        const name = String(item.name || '').trim();
        const startDate = String(item.startDate || '').trim();
        if (!name || !startDate) {
          throw new Error(`Item #${idx + 1} is missing required "name" or "startDate".`);
        }

        const endDate = String(item.endDate || startDate).trim();
        const duration =
          item.duration === '2-Day' || endDate !== startDate ? '2-Day' : '1-Day';
        const tour =
          item.tour === 'USKG' || item.tour === 'SCJGA' || item.tour === 'OTHER'
            ? item.tour
            : 'SCJGA';

        const courseIdInput = typeof item.courseId === 'string' ? item.courseId : '';
        const courseNameInput = typeof item.courseName === 'string' ? item.courseName : name;
        const course =
          (courseIdInput && COURSES[courseIdInput]) ||
          (item.course && typeof item.course === 'object'
            ? (item.course as Tournament['course'])
            : findMatchingCourse(courseNameInput));

        const slug = name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
          .slice(0, 32);

        return {
          id:
            typeof item.id === 'string' && item.id.trim()
              ? item.id.trim()
              : `${tour.toLowerCase()}-${startDate}-${slug || Date.now() + idx}`,
          name,
          tour,
          tourSeries: String(
            item.tourSeries || (tour === 'USKG' ? 'Charleston Local Tour' : 'SCJGA')
          ),
          courseId: course.id,
          course,
          startDate,
          endDate,
          duration,
          entryFee: item.entryFee !== undefined ? Number(item.entryFee) : undefined,
          registrationOpenDate: item.registrationOpenDate
            ? String(item.registrationOpenDate)
            : undefined,
          registrationDeadline: item.registrationDeadline
            ? String(item.registrationDeadline)
            : undefined,
          registrationUrl: item.registrationUrl ? String(item.registrationUrl) : undefined,
          officialUrl: item.officialUrl
            ? String(item.officialUrl)
            : item.registrationUrl
            ? String(item.registrationUrl)
            : undefined,
          yardageOrFormat: item.yardageOrFormat ? String(item.yardageOrFormat) : undefined,
          notes: item.notes ? String(item.notes) : undefined,
          isMajor: Boolean(item.isMajor),
          playerRegistrations: {},
        };
      });

      setBulkBusy(true);
      await onBulkPublishShared(normalized);
      setBulkJson('');
      setBulkMessage(`Published ${normalized.length} tournament${normalized.length === 1 ? '' : 's'} to shared catalog.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Invalid JSON payload.');
    } finally {
      setBulkBusy(false);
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
        className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Admin Console</h3>
              <p className="text-xs text-slate-400">
                {pendingCount} pending • {approvedCount} approved • {sharedTournaments.length} shared events
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={load}
              disabled={loading}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
              title="Refresh"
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

        {/* Tabs */}
        <div className="px-5 pt-3 border-b border-slate-800 flex items-center gap-2 bg-slate-950/30">
          <button
            onClick={() => setActiveTab('approvals')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-xl border-b-2 flex items-center gap-1.5 transition-all ${
              activeTab === 'approvals'
                ? 'border-amber-400 text-amber-300 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>User Approvals</span>
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
                {pendingCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('tournaments')}
            className={`px-3.5 py-2 text-xs font-bold rounded-t-xl border-b-2 flex items-center gap-1.5 transition-all ${
              activeTab === 'tournaments'
                ? 'border-emerald-400 text-emerald-300 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Shared Tournaments ({sharedTournaments.length})</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-700/50 text-xs text-rose-200">
              {error}
            </div>
          )}
          {bulkMessage && (
            <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-700/50 text-xs text-emerald-200">
              {bulkMessage}
            </div>
          )}

          {activeTab === 'approvals' ? (
            loading && requests.length === 0 ? (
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
            )
          ) : (
            <div className="space-y-4">
              {/* Quick Add Button */}
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-slate-400">
                  Shared tournaments are stored in Firestore and visible to all approved users.
                </p>
                <button
                  onClick={() => {
                    onClose();
                    onOpenAddTournament();
                  }}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Tournament</span>
                </button>
              </div>

              {/* Bulk JSON Publish (Ideal for Computer Use / Scrapers) */}
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <label
                  htmlFor="admin-bulk-json"
                  className="block text-xs font-bold text-slate-200"
                >
                  Bulk Publish JSON (Computer Use / Scraper Paste)
                </label>
                <textarea
                  id="admin-bulk-json"
                  rows={4}
                  placeholder='[{"name":"Spring One Day","tour":"SCJGA","courseName":"Crowfield","startDate":"2027-03-14","registrationDeadline":"2027-03-01","entryFee":30}]'
                  value={bulkJson}
                  onChange={(e) => setBulkJson(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs font-mono text-emerald-300 placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={bulkBusy || !bulkJson.trim()}
                    onClick={handleBulkImport}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 transition-all"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{bulkBusy ? 'Publishing...' : 'Publish JSON to Shared Catalog'}</span>
                  </button>
                </div>
              </div>

              {/* List of Admin-Published Shared Tournaments */}
              <div className="space-y-2">
                <div className="text-[11px] uppercase font-bold tracking-wider text-slate-400">
                  Published Shared Events ({sharedTournaments.length})
                </div>
                {sharedTournaments.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                    No admin-published events yet. Click &ldquo;Add Tournament&rdquo; or paste JSON above.
                  </div>
                ) : (
                  sharedTournaments.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{t.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {t.tour} • {t.startDate}
                          {t.endDate !== t.startDate ? ` – ${t.endDate}` : ''} • {t.course.name}
                        </div>
                      </div>
                      <button
                        disabled={deletingId === t.id}
                        onClick={async () => {
                          setDeletingId(t.id);
                          try {
                            await onDeleteShared(t.id);
                          } finally {
                            setDeletingId(null);
                          }
                        }}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-300 border border-slate-700 transition-colors disabled:opacity-50"
                        title="Remove from shared catalog"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
