import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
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

const SEED_IDS = new Set(SEED_TOURNAMENTS.map((t) => t.id));
const SEED_MAP = new Map(SEED_TOURNAMENTS.map((t) => [t.id, t]));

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
 * relative to the bundled SEED_TOURNAMENTS catalog.
 */
export function extractTournamentOverlay(tournaments: Tournament[]): UserTournamentOverlay {
  const registrations: Record<string, Record<string, RegistrationStatus>> = {};
  const teeTimes: Record<string, Record<string, string>> = {};
  const notes: Record<string, string> = {};
  const customTournaments: Tournament[] = [];

  for (const t of tournaments) {
    if (!SEED_IDS.has(t.id)) {
      customTournaments.push(t);
      continue;
    }

    if (t.playerRegistrations && Object.keys(t.playerRegistrations).length > 0) {
      registrations[t.id] = { ...t.playerRegistrations };
    }

    if (t.playerTeeTimes && Object.keys(t.playerTeeTimes).length > 0) {
      teeTimes[t.id] = { ...t.playerTeeTimes };
    }

    const seed = SEED_MAP.get(t.id);
    if (t.notes !== undefined && t.notes !== seed?.notes) {
      notes[t.id] = t.notes;
    }
  }

  return { registrations, teeTimes, notes, customTournaments };
}

/**
 * Merge a user's Firestore overlay onto the latest bundled SEED_TOURNAMENTS catalog.
 */
export function mergeTournamentOverlay(
  seedTournaments: Tournament[],
  overlay: UserTournamentOverlay | null
): Tournament[] {
  if (!overlay) return seedTournaments;

  const mergedSeed = seedTournaments.map((seed) => {
    const regOverride = overlay.registrations?.[seed.id];
    const teeOverride = overlay.teeTimes?.[seed.id];
    const noteOverride = overlay.notes?.[seed.id];

    return {
      ...seed,
      playerRegistrations: regOverride ? { ...regOverride } : {},
      playerTeeTimes: teeOverride ? { ...teeOverride } : seed.playerTeeTimes,
      notes: noteOverride !== undefined ? noteOverride : seed.notes,
    };
  });

  const custom = Array.isArray(overlay.customTournaments)
    ? overlay.customTournaments.filter((t) => !SEED_IDS.has(t.id))
    : [];

  return [...custom, ...mergedSeed];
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
  tournaments: Tournament[]
): Promise<void> {
  if (!db) return;

  const tournamentsDocRef = doc(db, 'users', uid, 'data', 'tournaments');
  const overlay = extractTournamentOverlay(tournaments);
  const payload = stripUndefined({
    ...overlay,
    updatedAt: serverTimestamp(),
  });
  await setDoc(tournamentsDocRef, payload, { merge: true });
}
