import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  serverTimestamp,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db } from './firebase';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface AccessRequestDoc {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string | null;
  status: ApprovalStatus;
  requestedAt?: unknown;
  reviewedAt?: unknown;
  reviewedBy?: string;
}

export interface UserAccessState {
  isAdmin: boolean;
  approvalStatus: ApprovalStatus;
  request: AccessRequestDoc | null;
}
import {
  Tournament,
  Player,
  UserLocation,
  FilterState,
  RegistrationStatus,
} from '../types/tournament';
import { SEED_TOURNAMENTS } from '../data/seedTournaments';

export interface UserPreferencesDoc {
  email?: string | null;
  displayName?: string | null;
  userLocation: UserLocation;
  players: Player[];
  defaultPlayerId: string;
  filters?: Partial<FilterState>;
}

export interface UserTournamentOverlay {
  registrations: Record<string, Record<string, RegistrationStatus>>;
  teeTimes: Record<string, Record<string, string>>;
  notes: Record<string, string>;
  customTournaments: Tournament[];
}

export interface CloudUserData {
  preferences: UserPreferencesDoc | null;
  overlay: UserTournamentOverlay | null;
}

/**
 * Strip undefined values recursively so Firestore setDoc never rejects payloads.
 */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

/**
 * Extract compact per-user overlay (registrations, tee times, custom notes, and custom events)
 * relative to the active base catalog (SEED_TOURNAMENTS + admin sharedTournaments).
 */
export function extractTournamentOverlay(
  tournaments: Tournament[],
  baseCatalog: Tournament[] = SEED_TOURNAMENTS
): UserTournamentOverlay {
  const baseIds = new Set(baseCatalog.map((t) => t.id));
  const baseMap = new Map(baseCatalog.map((t) => [t.id, t]));

  const registrations: Record<string, Record<string, RegistrationStatus>> = {};
  const teeTimes: Record<string, Record<string, string>> = {};
  const notes: Record<string, string> = {};
  const customTournaments: Tournament[] = [];

  for (const t of tournaments) {
    if (!baseIds.has(t.id)) {
      customTournaments.push(t);
      continue;
    }

    if (t.playerRegistrations && Object.keys(t.playerRegistrations).length > 0) {
      registrations[t.id] = { ...t.playerRegistrations };
    }

    if (t.playerTeeTimes && Object.keys(t.playerTeeTimes).length > 0) {
      teeTimes[t.id] = { ...t.playerTeeTimes };
    }

    const base = baseMap.get(t.id);
    if (t.notes !== undefined && t.notes !== base?.notes) {
      notes[t.id] = t.notes;
    }
  }

  return { registrations, teeTimes, notes, customTournaments };
}

/**
 * Merge admin-published sharedTournaments on top of bundled SEED_TOURNAMENTS.
 */
export function mergeBaseCatalog(
  seedTournaments: Tournament[],
  sharedTournaments: Tournament[]
): Tournament[] {
  const map = new Map<string, Tournament>();
  for (const s of seedTournaments) {
    map.set(s.id, s);
  }
  for (const sh of sharedTournaments) {
    map.set(sh.id, { ...sh, playerRegistrations: {} });
  }
  return Array.from(map.values());
}

/**
 * Merge a user's Firestore overlay onto the active base catalog (seed + shared).
 */
export function mergeTournamentOverlay(
  baseCatalog: Tournament[],
  overlay: UserTournamentOverlay | null
): Tournament[] {
  if (!overlay) return baseCatalog;

  const baseIds = new Set(baseCatalog.map((t) => t.id));
  const mergedBase = baseCatalog.map((base) => {
    const regOverride = overlay.registrations?.[base.id];
    const teeOverride = overlay.teeTimes?.[base.id];
    const noteOverride = overlay.notes?.[base.id];

    return {
      ...base,
      playerRegistrations: regOverride ? { ...regOverride } : {},
      playerTeeTimes: teeOverride ? { ...teeOverride } : base.playerTeeTimes,
      notes: noteOverride !== undefined ? noteOverride : base.notes,
    };
  });

  const custom = Array.isArray(overlay.customTournaments)
    ? overlay.customTournaments.filter((t) => !baseIds.has(t.id))
    : [];

  return [...custom, ...mergedBase];
}

/**
 * Load both user documents from Firestore (2 reads total).
 */
export async function loadUserCloudData(uid: string): Promise<CloudUserData> {
  if (!db) return { preferences: null, overlay: null };

  const userDocRef = doc(db, 'users', uid);
  const tournamentsDocRef = doc(db, 'users', uid, 'data', 'tournaments');

  const [userSnap, tourSnap] = await Promise.all([
    getDoc(userDocRef),
    getDoc(tournamentsDocRef),
  ]);

  const preferences = userSnap.exists() ? (userSnap.data() as UserPreferencesDoc) : null;
  const overlay = tourSnap.exists() ? (tourSnap.data() as UserTournamentOverlay) : null;

  return { preferences, overlay };
}

/**
 * Persist user preferences (home location, players, filters) to users/{uid}.
 */
export async function saveUserPreferences(
  uid: string,
  prefs: UserPreferencesDoc
): Promise<void> {
  if (!db) return;

  const userDocRef = doc(db, 'users', uid);
  const payload = stripUndefined({
    ...prefs,
    updatedAt: serverTimestamp(),
  });
  await setDoc(userDocRef, payload, { merge: true });
}

/**
 * Persist user tournament overlay (registrations, tee times, custom events) to users/{uid}/data/tournaments.
 */
export async function saveUserTournaments(
  uid: string,
  tournaments: Tournament[],
  baseCatalog: Tournament[] = SEED_TOURNAMENTS
): Promise<void> {
  if (!db) return;

  const tournamentsDocRef = doc(db, 'users', uid, 'data', 'tournaments');
  const overlay = extractTournamentOverlay(tournaments, baseCatalog);
  const payload = stripUndefined({
    ...overlay,
    updatedAt: serverTimestamp(),
  });
  await setDoc(tournamentsDocRef, payload, { merge: true });
}

/**
 * Load all admin-published shared tournaments from Firestore.
 */
export async function loadSharedTournaments(): Promise<Tournament[]> {
  if (!db) return [];
  const snap = await getDocs(collection(db, 'sharedTournaments'));
  return snap.docs.map((d) => ({
    ...(d.data() as Tournament),
    id: d.id,
  }));
}

/**
 * Admin-only: publish or update a shared tournament visible to all approved users.
 */
export async function saveSharedTournament(
  tournament: Tournament,
  adminEmail?: string | null
): Promise<void> {
  if (!db) return;
  const ref = doc(db, 'sharedTournaments', tournament.id);
  const { playerRegistrations: _ignoredRegs, playerTeeTimes: _ignoredTees, ...catalogFields } =
    tournament;
  const payload = stripUndefined({
    ...catalogFields,
    playerRegistrations: {},
    publishedBy: adminEmail || 'admin',
    updatedAt: serverTimestamp(),
  });
  await setDoc(ref, payload, { merge: true });
}

/**
 * Admin-only: remove a tournament from the shared catalog.
 */
export async function deleteSharedTournament(tournamentId: string): Promise<void> {
  if (!db) return;
  await deleteDoc(doc(db, 'sharedTournaments', tournamentId));
}

/**
 * Check whether the signed-in user is an admin or approved.
 * If neither admin nor existing access request is found, automatically creates a 'pending' request.
 */
export async function checkOrCreateAccessRequest(user: User): Promise<UserAccessState> {
  if (!db) {
    return { isAdmin: false, approvalStatus: 'pending', request: null };
  }

  const adminRef = doc(db, 'admins', user.uid);
  const requestRef = doc(db, 'accessRequests', user.uid);

  const [adminSnap, reqSnap] = await Promise.all([getDoc(adminRef), getDoc(requestRef)]);
  const isAdmin = adminSnap.exists();

  if (isAdmin) {
    return {
      isAdmin: true,
      approvalStatus: 'approved',
      request: reqSnap.exists() ? (reqSnap.data() as AccessRequestDoc) : null,
    };
  }

  if (reqSnap.exists()) {
    const data = reqSnap.data() as AccessRequestDoc;
    return {
      isAdmin: false,
      approvalStatus: data.status || 'pending',
      request: data,
    };
  }

  // First-time sign-in: create a pending access request
  const newRequest: AccessRequestDoc = {
    uid: user.uid,
    email: user.email || '',
    displayName: user.displayName || user.email?.split('@')[0] || 'New User',
    photoURL: user.photoURL || null,
    status: 'pending',
  };

  await setDoc(
    requestRef,
    stripUndefined({
      ...newRequest,
      requestedAt: serverTimestamp(),
    })
  );

  return {
    isAdmin: false,
    approvalStatus: 'pending',
    request: newRequest,
  };
}

/**
 * Admin-only: list all user access requests.
 */
export async function listAccessRequests(): Promise<AccessRequestDoc[]> {
  if (!db) return [];
  const snap = await getDocs(collection(db, 'accessRequests'));
  const items = snap.docs.map((d) => ({
    ...(d.data() as AccessRequestDoc),
    uid: d.id,
  }));

  // Sort: pending first, then approved, then rejected
  const order: Record<ApprovalStatus, number> = { pending: 0, approved: 1, rejected: 2 };
  return items.sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3));
}

/**
 * Admin-only: approve, reject, or reset a user's access status.
 */
export async function updateAccessRequestStatus(
  targetUid: string,
  status: ApprovalStatus,
  adminEmail?: string | null
): Promise<void> {
  if (!db) return;
  const requestRef = doc(db, 'accessRequests', targetUid);
  await updateDoc(
    requestRef,
    stripUndefined({
      status,
      reviewedAt: serverTimestamp(),
      reviewedBy: adminEmail || 'admin',
    })
  );
}
