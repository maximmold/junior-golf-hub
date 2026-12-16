import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ViewMode, Tournament, Player, UserLocation } from './types/tournament';
import { usePlayers } from './hooks/usePlayers';
import { useLocation } from './hooks/useLocation';
import { useTournaments } from './hooks/useTournaments';
import { useAuth } from './hooks/useAuth';
import { generateICalendar, downloadFile } from './services/calendarExport';
import { resetAllToDefaults } from './services/storageService';
import {
  loadUserCloudData,
  saveUserPreferences,
  saveUserTournaments,
  loadSharedTournaments,
  saveSharedTournament,
  deleteSharedTournament,
  mergeBaseCatalog,
  mergeTournamentOverlay,
  checkOrCreateAccessRequest,
  listAccessRequests,
  ApprovalStatus,
} from './services/syncService';
import { SEED_TOURNAMENTS } from './data/seedTournaments';
import { DEFAULT_USER_LOCATIONS } from './data/courses';

const GENERIC_DEFAULT_LOCATION: UserLocation = {
  address: '100 Broad St, Charleston, SC 29401',
  lat: 32.7765,
  lng: -79.9311,
  label: 'Downtown Charleston',
};

function stripPersonalRegistrations(list: Tournament[]): Tournament[] {
  return list.map((t) => ({
    ...t,
    playerRegistrations: {},
    playerTeeTimes: undefined,
  }));
}

function createCleanPlayer(displayName?: string | null): Player[] {
  return [
    {
      id: 'player-primary',
      name: displayName?.trim() || 'My Golfer',
      uskidsDivision: 'Local Tour',
      scjgaDivision: 'Junior Division',
      warmupMinutes: 60,
      color: '#10b981',
      avatarEmoji: '⛳',
      isDefault: true,
    },
  ];
}

// Layout & Components
import { Header } from './components/layout/Header';
import { StatsBar } from './components/layout/StatsBar';
import { FilterBar } from './components/filters/FilterBar';
import { TimelineView } from './components/timeline/TimelineView';
import { CalendarView } from './components/calendar/CalendarView';
import { TournamentMap } from './components/map/TournamentMap';
import { ProfileView } from './components/profile/ProfileView';

// Modals & Drawers
import { LocationModal } from './components/location/LocationModal';
import { PlayerModal } from './components/players/PlayerModal';
import { IngestionModal } from './components/ingestion/IngestionModal';
import { AddTournamentModal } from './components/tournament/AddTournamentModal';
import { TournamentDrawer } from './components/details/TournamentDrawer';
import { AuthModal } from './components/auth/AuthModal';
import { AccessGate } from './components/auth/AccessGate';
import { AdminModal } from './components/auth/AdminModal';

export function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('timeline');
  const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(null);

  // Modal open states
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isPlayerModalOpen, setIsPlayerModalOpen] = useState(false);
  const [isIngestModalOpen, setIsIngestModalOpen] = useState(false);
  const [isAddTournamentModalOpen, setIsAddTournamentModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);

  // Access & Admin state
  const [accessLoading, setAccessLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [approvalStatus, setApprovalStatus] = useState<ApprovalStatus | null>(null);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [pendingApprovalCount, setPendingApprovalCount] = useState(0);

  // Cloud Sync state
  const [syncStatus, setSyncStatus] = useState<'idle' | 'loading' | 'syncing' | 'synced' | 'error'>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [sharedTournaments, setSharedTournaments] = useState<Tournament[]>([]);
  const hydratedUidRef = useRef<string | null>(null);

  // Auth hook
  const {
    user: authUser,
    loading: authLoading,
    authError,
    setAuthError,
    isConfigured: isFirebaseConfigured,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOut,
  } = useAuth();

  // Hooks
  const {
    players,
    selectedPlayerId,
    setSelectedPlayerId,
    addPlayer,
    updatePlayer,
    deletePlayer,
    setPlayers,
  } = usePlayers();

  const {
    userLocation,
    isGeocoding,
    geocodeError,
    selectPresetLocation,
    setCustomAddress,
    getDistanceAndETA,
    presetLocations,
    updateLocation,
  } = useLocation();

  const {
    tournaments,
    filteredTournaments,
    filters,
    setFilters,
    setPlayerRegistration,
    setPlayerTeeTime,
    addTournament,
    updateTournament,
    deleteTournament,
    importTournaments,
    setAllTournaments,
    stats,
  } = useTournaments(players, userLocation);

  // Keep selectedTournament in sync with updates
  useEffect(() => {
    if (!selectedTournament) return;
    const latest = tournaments.find((t) => t.id === selectedTournament.id);
    if (latest && latest !== selectedTournament) {
      setSelectedTournament(latest);
    }
  }, [tournaments, selectedTournament]);

  // Check admin / approval status whenever authUser changes
  const refreshAccessStatus = useCallback(async () => {
    if (!authUser) {
      setIsAdmin(false);
      setApprovalStatus(null);
      setAccessError(null);
      setPendingApprovalCount(0);
      return;
    }

    setAccessLoading(true);
    setAccessError(null);
    try {
      const access = await checkOrCreateAccessRequest(authUser);
      setIsAdmin(access.isAdmin);
      setApprovalStatus(access.approvalStatus);

      if (access.isAdmin) {
        listAccessRequests()
          .then((reqs) => setPendingApprovalCount(reqs.filter((r) => r.status === 'pending').length))
          .catch(() => {});
      } else {
        // Non-admin users should not land on Owen's private profile view
        setViewMode((prev) => (prev === 'profile' ? 'timeline' : prev));
      }
    } catch (err) {
      console.error('Failed to verify access status:', err);
      setAccessError('Could not verify approval status. Check Firestore rules and try again.');
      setApprovalStatus('pending');
    } finally {
      setAccessLoading(false);
    }
  }, [authUser]);

  useEffect(() => {
    refreshAccessStatus();
  }, [refreshAccessStatus]);

  const isUserApproved = Boolean(
    isFirebaseConfigured && authUser && !authLoading && !accessLoading && approvalStatus === 'approved'
  );

  // Hydrate or migrate local data to Cloud Firestore once user is signed in AND approved
  useEffect(() => {
    if (!authUser || approvalStatus !== 'approved') {
      hydratedUidRef.current = null;
      setSyncStatus('idle');
      setSyncError(null);
      return;
    }

    let cancelled = false;
    setSyncStatus('loading');
    setSyncError(null);
    hydratedUidRef.current = null;

    Promise.all([loadSharedTournaments(), loadUserCloudData(authUser.uid)])
      .then(async ([shared, { preferences, overlay }]) => {
        if (cancelled) return;

        setSharedTournaments(shared);
        const rawBaseCatalog = mergeBaseCatalog(SEED_TOURNAMENTS, shared);
        const cleanBaseCatalog = stripPersonalRegistrations(rawBaseCatalog);

        if (preferences) {
          if (Array.isArray(preferences.players) && preferences.players.length > 0) {
            setPlayers(preferences.players);
          }
          if (preferences.userLocation?.lat && preferences.userLocation?.lng) {
            updateLocation(preferences.userLocation);
          }
          if (preferences.defaultPlayerId) {
            setSelectedPlayerId(preferences.defaultPlayerId);
          }
          if (preferences.filters) {
            setFilters((prev) => ({ ...prev, ...preferences.filters }));
          }
        } else {
          // First sign-in: admins keep Owen's seed defaults; new users start with zero personal data
          const initialPlayers = isAdmin ? players : createCleanPlayer(authUser.displayName);
          const initialLocation = isAdmin ? userLocation : GENERIC_DEFAULT_LOCATION;
          const initialSelectedPlayerId = isAdmin ? selectedPlayerId : initialPlayers[0].id;

          if (!isAdmin) {
            setPlayers(initialPlayers);
            updateLocation(initialLocation);
            setSelectedPlayerId(initialSelectedPlayerId);
          }

          await saveUserPreferences(authUser.uid, {
            email: authUser.email,
            displayName: authUser.displayName,
            userLocation: initialLocation,
            players: initialPlayers,
            defaultPlayerId: initialSelectedPlayerId,
            filters: {
              tour: filters.tour,
              duration: filters.duration,
              onlyUpcoming: filters.onlyUpcoming,
              sortBy: filters.sortBy,
            },
          });
        }

        if (overlay) {
          setAllTournaments(mergeTournamentOverlay(cleanBaseCatalog, overlay));
        } else {
          // First sign-in: admins seed with Owen's existing schedule; new users start with zero registrations
          const initialTournaments = isAdmin ? rawBaseCatalog : cleanBaseCatalog;
          setAllTournaments(initialTournaments);
          await saveUserTournaments(authUser.uid, initialTournaments, cleanBaseCatalog);
        }

        if (!cancelled) {
          hydratedUidRef.current = authUser.uid;
          setSyncStatus('synced');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Failed to load Firestore user data:', err);
        setSyncStatus('error');
        setSyncError('Could not load cloud data. Using local cache.');
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser?.uid, approvalStatus, isAdmin]);

  // Debounced cloud persistence for user preferences (players, location, filters)
  useEffect(() => {
    if (!authUser || hydratedUidRef.current !== authUser.uid) return;

    setSyncStatus('syncing');
    const timer = window.setTimeout(() => {
      saveUserPreferences(authUser.uid, {
        email: authUser.email,
        displayName: authUser.displayName,
        userLocation,
        players,
        defaultPlayerId: selectedPlayerId,
        filters: {
          tour: filters.tour,
          duration: filters.duration,
          onlyUpcoming: filters.onlyUpcoming,
          sortBy: filters.sortBy,
        },
      })
        .then(() => {
          setSyncStatus('synced');
          setSyncError(null);
        })
        .catch((err) => {
          console.error('Failed to save preferences to Firestore:', err);
          setSyncStatus('error');
          setSyncError('Failed to sync preferences to cloud.');
        });
    }, 500);

    return () => window.clearTimeout(timer);
  }, [
    authUser,
    userLocation,
    players,
    selectedPlayerId,
    filters.tour,
    filters.duration,
    filters.onlyUpcoming,
    filters.sortBy,
  ]);

  // Debounced cloud persistence for tournament registrations, tee times, and custom events
  useEffect(() => {
    if (!authUser || hydratedUidRef.current !== authUser.uid) return;

    const baseCatalog = mergeBaseCatalog(SEED_TOURNAMENTS, sharedTournaments);
    setSyncStatus('syncing');
    const timer = window.setTimeout(() => {
      saveUserTournaments(authUser.uid, tournaments, baseCatalog)
        .then(() => {
          setSyncStatus('synced');
          setSyncError(null);
        })
        .catch((err) => {
          console.error('Failed to save tournaments to Firestore:', err);
          setSyncStatus('error');
          setSyncError('Failed to sync tournaments to cloud.');
        });
    }, 500);

    return () => window.clearTimeout(timer);
  }, [authUser, tournaments, sharedTournaments]);

  // Add tournament (supports admin publishing to shared Firestore catalog)
  const handleAddTournament = async (
    newT: Tournament,
    options?: { publishShared?: boolean }
  ) => {
    addTournament(newT);
    if (isAdmin && options?.publishShared) {
      try {
        await saveSharedTournament(newT, authUser?.email);
        setSharedTournaments((prev) => [newT, ...prev.filter((item) => item.id !== newT.id)]);
      } catch (err) {
        console.error('Failed to publish shared tournament:', err);
        setSyncError('Saved locally, but failed to publish to shared catalog.');
      }
    }
  };

  // Admin bulk-publish shared tournaments (for computer-use / scraper sync)
  const handleBulkPublishShared = async (items: Tournament[]) => {
    await Promise.all(items.map((t) => saveSharedTournament(t, authUser?.email)));
    setSharedTournaments((prev) => {
      const map = new Map(prev.map((t) => [t.id, t]));
      items.forEach((t) => map.set(t.id, t));
      return Array.from(map.values());
    });
    const mergedMap = new Map(tournaments.map((t) => [t.id, t]));
    items.forEach((t) => {
      const existing = mergedMap.get(t.id);
      mergedMap.set(
        t.id,
        existing
          ? {
              ...t,
              playerRegistrations: existing.playerRegistrations,
              playerTeeTimes: existing.playerTeeTimes,
            }
          : t
      );
    });
    setAllTournaments(Array.from(mergedMap.values()));
  };

  // Admin delete shared tournament
  const handleDeleteSharedTournament = async (tournamentId: string) => {
    await deleteSharedTournament(tournamentId);
    setSharedTournaments((prev) => prev.filter((t) => t.id !== tournamentId));
    deleteTournament(tournamentId);
  };

  // Keep filters.selectedPlayerId synced with selectedPlayerId
  const handleSelectPlayer = (id: string) => {
    setSelectedPlayerId(id);
    setFilters((prev) => ({ ...prev, selectedPlayerId: id }));
  };

  // Quick filter to signed up (toggles 'registered' in selectedStatuses)
  const handleFilterSignedUpOnly = () => {
    setFilters((prev) => {
      const current = prev.selectedStatuses || [];
      const isOnlyRegistered = current.length === 1 && current[0] === 'registered';
      return {
        ...prev,
        selectedStatuses: isOnlyRegistered ? [] : ['registered'],
      };
    });
  };

  // Quick filter to contingent (toggles 'contingent' in selectedStatuses)
  const handleFilterContingentOnly = () => {
    setFilters((prev) => {
      const current = prev.selectedStatuses || [];
      const isOnlyContingent = current.length === 1 && current[0] === 'contingent';
      return {
        ...prev,
        selectedStatuses: isOnlyContingent ? [] : ['contingent'],
      };
    });
  };

  // Full calendar export (.ics)
  const handleExportAllCalendar = () => {
    const ics = generateICalendar(filteredTournaments, players);
    downloadFile(ics, 'charleston_junior_golf_tournaments.ics', 'text/calendar;charset=utf-8');
  };

  // Reset to default seed data (clean slate for non-admin users)
  const handleResetData = () => {
    if (window.confirm('Reset all tournaments and golfers back to default data?')) {
      if (isAdmin) {
        const reset = resetAllToDefaults();
        setAllTournaments(reset.tournaments);
        setPlayers(reset.players);
        updateLocation(reset.location);
      } else {
        const cleanBase = stripPersonalRegistrations(
          mergeBaseCatalog(SEED_TOURNAMENTS, sharedTournaments)
        );
        const cleanPlayers = createCleanPlayer(authUser?.displayName);
        setAllTournaments(cleanBase);
        setPlayers(cleanPlayers);
        setSelectedPlayerId(cleanPlayers[0].id);
        updateLocation(GENERIC_DEFAULT_LOCATION);
      }
    }
  };

  // Hide Owen's personal Rivertowne home preset from non-admin users
  const visiblePresetLocations = isAdmin
    ? presetLocations
    : DEFAULT_USER_LOCATIONS.filter((loc) => !loc.address.toLowerCase().includes('rivertowne'));

  const nextTournamentETA = stats.nextTournament
    ? getDistanceAndETA(stats.nextTournament.course)
    : undefined;

  // Enforce login + admin approval for the entire app
  if (!isUserApproved) {
    return (
      <AccessGate
        isConfigured={isFirebaseConfigured}
        authLoading={authLoading}
        accessLoading={accessLoading}
        user={authUser}
        approvalStatus={approvalStatus}
        authError={authError}
        accessError={accessError}
        onClearError={() => setAuthError(null)}
        onSignInWithGoogle={signInWithGoogle}
        onSignInWithEmail={signInWithEmail}
        onSignUpWithEmail={signUpWithEmail}
        onSignOut={signOut}
        onRefreshAccess={refreshAccessStatus}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-emerald-500 selection:text-white">
      
      {/* Header */}
      <Header
        viewMode={viewMode}
        setViewMode={setViewMode}
        userLocation={userLocation}
        onOpenLocationModal={() => setIsLocationModalOpen(true)}
        onOpenPlayerModal={() => setIsPlayerModalOpen(true)}
        onOpenIngestModal={() => setIsIngestModalOpen(true)}
        onOpenAddTournamentModal={() => setIsAddTournamentModalOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenAdminModal={() => setIsAdminModalOpen(true)}
        onExportCalendar={handleExportAllCalendar}
        players={players}
        selectedPlayerId={selectedPlayerId}
        onSelectPlayer={handleSelectPlayer}
        authUser={authUser}
        syncStatus={syncStatus}
        isAdmin={isAdmin}
        pendingApprovalCount={pendingApprovalCount}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        
        {/* Quick Stats Bar - hidden on Profile view */}
        {viewMode !== 'profile' && (
          <StatsBar
            totalUpcoming={stats.totalUpcoming}
            registeredCount={stats.registeredCount}
            contingentCount={stats.contingentCount}
            consideringCount={stats.consideringCount}
            totalRegisteredMiles={stats.totalRegisteredRoundtripMiles}
            nextTournament={stats.nextTournament}
            nextTournamentETA={nextTournamentETA}
            nextSignup={stats.nextSignup}
            onSelectTournament={(t) => setSelectedTournament(t)}
            onFilterSignedUpOnly={handleFilterSignedUpOnly}
            onFilterContingentOnly={handleFilterContingentOnly}
          />
        )}

        {/* Global Filter Bar - hidden on Profile view */}
        {viewMode !== 'profile' && (
          <FilterBar
            filters={filters}
            setFilters={setFilters}
            totalMatches={filteredTournaments.length}
            totalTotal={tournaments.length}
            tournaments={tournaments}
          />
        )}

        {/* View Component Switcher */}
        {viewMode === 'timeline' && (
          <TimelineView
            tournaments={filteredTournaments}
            players={players}
            selectedPlayerId={selectedPlayerId}
            userLocation={userLocation}
            onSetRegistration={setPlayerRegistration}
            onOpenDetails={(t) => setSelectedTournament(t)}
            onResetFilters={() =>
              setFilters({
                tour: 'ALL',
                duration: 'ALL',
                selectedStatuses: [],
                selectedPlayerId: 'ALL',
                onlyUpcoming: true,
                maxDriveMinutes: undefined,
                searchQuery: '',
              })
            }
          />
        )}

        {viewMode === 'calendar' && (
          <CalendarView
            tournaments={filteredTournaments}
            players={players}
            selectedPlayerId={selectedPlayerId}
            userLocation={userLocation}
            onSelectTournament={(t) => setSelectedTournament(t)}
          />
        )}

        {viewMode === 'map' && (
          <TournamentMap
            tournaments={filteredTournaments}
            userLocation={userLocation}
            players={players}
            selectedPlayerId={selectedPlayerId}
            filters={filters}
            setFilters={setFilters}
            onSelectTournament={(t) => setSelectedTournament(t)}
          />
        )}

        {viewMode === 'profile' && isAdmin && (
          <ProfileView onNavigateToSchedule={() => setViewMode('timeline')} />
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-6 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-300">Charleston Junior Golf Hub</span>
            <span>•</span>
            <span>U.S. Kids Golf & SCJGA Tournaments</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={handleExportAllCalendar}
              className="text-emerald-400 hover:underline font-semibold"
            >
              Export Schedule (.ics)
            </button>
            <span>•</span>
            <button
              onClick={() => setIsIngestModalOpen(true)}
              className="text-slate-300 hover:text-white"
            >
              Ingest Registrations
            </button>
            <span>•</span>
            <button
              onClick={handleResetData}
              className="text-slate-400 hover:text-rose-400 transition-colors"
              title="Reset data back to seed schedule"
            >
              Reset to Defaults
            </button>
          </div>
        </div>
      </footer>

      {/* Modals & Slide-Over Drawer */}
      <LocationModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        userLocation={userLocation}
        presetLocations={visiblePresetLocations}
        onSelectPreset={selectPresetLocation}
        onSetCustomAddress={setCustomAddress}
        isGeocoding={isGeocoding}
        geocodeError={geocodeError}
      />

      <PlayerModal
        isOpen={isPlayerModalOpen}
        onClose={() => setIsPlayerModalOpen(false)}
        players={players}
        onAddPlayer={addPlayer}
        onUpdatePlayer={updatePlayer}
        onDeletePlayer={deletePlayer}
      />

      <IngestionModal
        isOpen={isIngestModalOpen}
        onClose={() => setIsIngestModalOpen(false)}
        tournaments={tournaments}
        players={players}
        onImportSuccess={importTournaments}
      />

      <AddTournamentModal
        isOpen={isAddTournamentModalOpen}
        onClose={() => setIsAddTournamentModalOpen(false)}
        players={players}
        isAdmin={isAdmin}
        onAddTournament={handleAddTournament}
      />

      <TournamentDrawer
        tournament={selectedTournament}
        onClose={() => setSelectedTournament(null)}
        players={players}
        userLocation={userLocation}
        onSetRegistration={setPlayerRegistration}
        onSetTeeTime={setPlayerTeeTime}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        user={authUser}
        isConfigured={isFirebaseConfigured}
        syncStatus={syncStatus}
        syncError={syncError}
        authError={authError}
        onClearError={() => setAuthError(null)}
        onSignInWithGoogle={signInWithGoogle}
        onSignInWithEmail={signInWithEmail}
        onSignUpWithEmail={signUpWithEmail}
        onSignOut={signOut}
      />

      {isAdmin && (
        <AdminModal
          isOpen={isAdminModalOpen}
          onClose={() => setIsAdminModalOpen(false)}
          adminEmail={authUser?.email}
          sharedTournaments={sharedTournaments}
          onPendingCountChange={setPendingApprovalCount}
          onOpenAddTournament={() => setIsAddTournamentModalOpen(true)}
          onBulkPublishShared={handleBulkPublishShared}
          onDeleteShared={handleDeleteSharedTournament}
        />
      )}

    </div>
  );
}

export default App;
