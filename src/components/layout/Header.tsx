import React, { useState } from 'react';
import { ViewMode, UserLocation, Player } from '../../types/tournament';
import { 
  MapPin, 
  Calendar as CalendarIcon, 
  List, 
  Map as MapIcon, 
  Users, 
  Upload, 
  Plus, 
  Download, 
  Sparkles,
  ChevronDown,
  User,
  MoreVertical,
  X,
  Cloud,
  LogIn,
  Shield
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';

interface HeaderProps {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  userLocation: UserLocation;
  onOpenLocationModal: () => void;
  onOpenPlayerModal: () => void;
  onOpenIngestModal: () => void;
  onOpenAddTournamentModal: () => void;
  onOpenAuthModal: () => void;
  onOpenAdminModal?: () => void;
  onExportCalendar: () => void;
  players: Player[];
  selectedPlayerId: string;
  onSelectPlayer: (id: string) => void;
  authUser: FirebaseUser | null;
  syncStatus: 'idle' | 'loading' | 'syncing' | 'synced' | 'error';
  isAdmin?: boolean;
  pendingApprovalCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  viewMode,
  setViewMode,
  userLocation,
  onOpenLocationModal,
  onOpenPlayerModal,
  onOpenIngestModal,
  onOpenAddTournamentModal,
  onOpenAuthModal,
  onOpenAdminModal,
  onExportCalendar,
  players,
  selectedPlayerId,
  onSelectPlayer,
  authUser,
  syncStatus,
  isAdmin,
  pendingApprovalCount = 0,
}) => {
  const [playerDropdownOpen, setPlayerDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const selectedPlayer = players.find((p) => p.id === selectedPlayerId);

  return (
    <header className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800 sticky top-0 z-30 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-2 min-w-0">
          
          {/* Logo & Tour Tags */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-900/30 text-white font-black text-lg shrink-0">
              ⛳
            </div>
            <div className="flex flex-col justify-center">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="text-sm xl:text-base font-black tracking-tight text-white whitespace-nowrap">
                  Junior Golf Hub
                </h1>
                <span className="inline-block lg:hidden text-[9px] sm:text-[10px] uppercase font-extrabold tracking-wider px-1.5 sm:px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 whitespace-nowrap">
                  CHS & SC
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-[10px] xl:text-[11px] text-slate-400 mt-0.5 whitespace-nowrap">
                <span className="flex items-center gap-1 text-emerald-400 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
                  U.S. Kids Golf
                </span>
                <span className="text-slate-600">•</span>
                <span className="flex items-center gap-1 text-blue-400 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 inline-block"></span>
                  SCJGA
                </span>
              </div>
            </div>
          </div>

          {/* Center: View Switcher Tabs */}
          <div className="hidden lg:flex items-center bg-slate-950/80 p-1 rounded-xl border border-slate-800 shadow-inner shrink-0">
            <button
              onClick={() => setViewMode('timeline')}
              className={`flex items-center gap-1 xl:gap-1.5 px-2 xl:px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                viewMode === 'timeline'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <List className="w-3.5 h-3.5 shrink-0" />
              Timeline
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              title="Calendar View"
              className={`flex items-center gap-1 xl:gap-1.5 px-2 xl:px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                viewMode === 'calendar'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5 shrink-0" />
              Calendar
            </button>
            <button
              onClick={() => setViewMode('map')}
              title="Course Map & ETA"
              className={`flex items-center gap-1 xl:gap-1.5 px-2 xl:px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                viewMode === 'map'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5 shrink-0" />
              Map
            </button>
            {isAdmin && (
              <button
                onClick={() => setViewMode('profile')}
                className={`flex items-center gap-1 xl:gap-1.5 px-2 xl:px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                  viewMode === 'profile'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/40'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                Profile
              </button>
            )}
          </div>

          {/* Right Actions: Address, Active Player, Ingest & Actions */}
          <div className="flex items-center gap-1 xl:gap-1.5 shrink-0">
            
            {/* User Address Quick Button */}
            <button
              onClick={onOpenLocationModal}
              title={`Home location for ETA: ${userLocation.label || userLocation.address}`}
              className="hidden md:flex items-center gap-1 xl:gap-1.5 px-1.5 xl:px-2 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 text-xs font-medium transition-all group shrink-0"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-110 transition-transform shrink-0" />
              <span className="max-w-[56px] xl:max-w-[80px] truncate">
                {userLocation.label || userLocation.address.split(',')[0]}
              </span>
            </button>

            {/* Active Player Filter / Dropdown */}
            <div className="relative hidden sm:block shrink-0">
              <button
                onClick={() => setPlayerDropdownOpen(!playerDropdownOpen)}
                className="flex items-center gap-1 xl:gap-1.5 px-1.5 xl:px-2 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 text-xs font-medium transition-all shrink-0"
              >
                <div 
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: selectedPlayer ? selectedPlayer.color : '#10b981' }}
                />
                <span className="max-w-[56px] xl:max-w-[80px] truncate font-semibold">
                  {selectedPlayer ? selectedPlayer.name : 'All Players'}
                </span>
                <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
              </button>

              {playerDropdownOpen && (
                <div 
                  className="absolute right-0 mt-2 w-56 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2"
                  onClick={() => setPlayerDropdownOpen(false)}
                >
                  <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                    Filter by Golfer
                  </div>
                  <button
                    onClick={() => onSelectPlayer('ALL')}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-800 ${
                      selectedPlayerId === 'ALL' ? 'text-emerald-400 font-bold bg-emerald-950/30' : 'text-slate-300'
                    }`}
                  >
                    <span>👥 All Players</span>
                    {selectedPlayerId === 'ALL' && <Sparkles className="w-3 h-3" />}
                  </button>
                  {players.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => onSelectPlayer(p.id)}
                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-800 ${
                        selectedPlayerId === p.id ? 'text-emerald-400 font-bold bg-emerald-950/30' : 'text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span 
                          className="w-2.5 h-2.5 rounded-full" 
                          style={{ backgroundColor: p.color }}
                        />
                        <span>{p.name}</span>
                      </div>
                      <span className="text-[10px] text-slate-500">{p.uskidsDivision}</span>
                    </button>
                  ))}
                  <div className="border-t border-slate-800 mt-1 pt-1">
                    <button
                      onClick={onOpenPlayerModal}
                      className="w-full text-left px-3 py-1.5 text-xs text-slate-400 hover:text-emerald-400 flex items-center gap-1.5"
                    >
                      <Users className="w-3.5 h-3.5" />
                      Manage Player Profiles...
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Ingestion Upload Button */}
            <button
              onClick={onOpenIngestModal}
              title="Import tournament registrations (CSV / JSON)"
              className="hidden lg:flex items-center gap-1.5 p-1.5 xl:px-2 xl:py-1.5 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-950/50 transition-all shrink-0"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xl:inline whitespace-nowrap">Ingest</span>
            </button>

            {/* Export & Actions Dropdown / Quick Button */}
            <button
              onClick={onExportCalendar}
              title="Export schedule to Apple / Google Calendar (.ics)"
              className="hidden sm:block p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 transition-all shrink-0"
            >
              <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            {/* Add Custom Tournament */}
            <button
              onClick={onOpenAddTournamentModal}
              title="Add a custom tournament or qualifier"
              className="hidden sm:block p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 transition-all shrink-0"
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            {/* Admin Approvals Button (Admins Only) */}
            {isAdmin && onOpenAdminModal && (
              <button
                onClick={onOpenAdminModal}
                title="Manage user approvals"
                className="hidden sm:flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-amber-950/70 hover:bg-amber-900/70 text-amber-300 border border-amber-600/50 text-xs font-semibold transition-all shrink-0 relative whitespace-nowrap"
              >
                <Shield className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="hidden xl:inline">Admin</span>
                {pendingApprovalCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
                    {pendingApprovalCount}
                  </span>
                )}
              </button>
            )}

            {/* Auth / Cloud Sync Button */}
            <button
              onClick={onOpenAuthModal}
              title={authUser ? `Signed in as ${authUser.email} (${syncStatus})` : 'Sign in for cloud sync'}
              className={`hidden sm:flex items-center gap-1.5 p-1.5 xl:px-2 xl:py-1.5 rounded-lg text-xs font-semibold border transition-all shrink-0 whitespace-nowrap ${
                authUser
                  ? 'bg-emerald-950/70 hover:bg-emerald-900/70 text-emerald-300 border-emerald-600/50'
                  : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700/60'
              }`}
            >
              {authUser ? (
                <>
                  <Cloud className={`w-3.5 h-3.5 shrink-0 ${syncStatus === 'syncing' ? 'animate-pulse text-amber-400' : 'text-emerald-400'}`} />
                  <span className="max-w-[60px] truncate hidden xl:inline">
                    {authUser.displayName?.split(' ')[0] || 'Synced'}
                  </span>
                </>
              ) : (
                <>
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden xl:inline">Sign In</span>
                </>
              )}
            </button>

            {/* Mobile Overflow Menu Button */}
            <div className="relative lg:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="flex items-center justify-center w-9 h-9 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 transition-all"
                title="More options"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <MoreVertical className="w-5 h-5" />}
              </button>

              {/* Mobile Menu Dropdown */}
              {mobileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-50 py-2">
                  
                  {/* Home Location */}
                  <button
                    onClick={() => {
                      onOpenLocationModal();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                  >
                    <MapPin className="w-4 h-4 text-emerald-400" />
                    <div className="flex-1 text-left">
                      <div className="text-sm font-medium">Home Location</div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {userLocation.label || userLocation.address.split(',')[0]}
                      </div>
                    </div>
                  </button>

                  <div className="border-t border-slate-800 my-1" />

                  {/* Ingest */}
                  <button
                    onClick={() => {
                      onOpenIngestModal();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    <span className="text-sm font-medium">Ingest Data</span>
                  </button>

                  {/* Export Calendar */}
                  <button
                    onClick={() => {
                      onExportCalendar();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span className="text-sm font-medium">Export Calendar</span>
                  </button>

                  {/* Add Tournament */}
                  <button
                    onClick={() => {
                      onOpenAddTournamentModal();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="text-sm font-medium">Add Tournament</span>
                  </button>

                  <div className="border-t border-slate-800 my-1" />

                  {/* Admin Approvals (Mobile) */}
                  {isAdmin && onOpenAdminModal && (
                    <button
                      onClick={() => {
                        onOpenAdminModal();
                        setMobileMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-slate-800 text-amber-300 hover:text-amber-200 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <Shield className="w-4 h-4" />
                        <span className="text-sm font-medium">Admin Approvals</span>
                      </div>
                      {pendingApprovalCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
                          {pendingApprovalCount}
                        </span>
                      )}
                    </button>
                  )}

                  {/* Cloud Sync / Sign In */}
                  <button
                    onClick={() => {
                      onOpenAuthModal();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-800 text-emerald-300 hover:text-emerald-200 transition-colors"
                  >
                    {authUser ? <Cloud className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
                    <div className="flex-1 text-left">
                      <div className="text-sm font-medium">{authUser ? 'Cloud Sync Account' : 'Sign In / Cloud Sync'}</div>
                      {authUser && (
                        <div className="text-[10px] text-slate-400 truncate">{authUser.email}</div>
                      )}
                    </div>
                  </button>

                </div>
              )}
            </div>

          </div>
        </div>

        {/* Mobile View Switcher Tabs */}
        <div className={`grid ${isAdmin ? 'grid-cols-4' : 'grid-cols-3'} lg:hidden gap-1 py-2 border-t border-slate-800/80 text-xs font-medium`}>
          <button
            onClick={() => setViewMode('timeline')}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-lg transition-all ${
              viewMode === 'timeline' ? 'bg-emerald-600 text-white font-semibold' : 'text-slate-400'
            }`}
          >
            <List className="w-4 h-4" />
            <span className="text-[10px]">Timeline</span>
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-lg transition-all ${
              viewMode === 'calendar' ? 'bg-emerald-600 text-white font-semibold' : 'text-slate-400'
            }`}
          >
            <CalendarIcon className="w-4 h-4" />
            <span className="text-[10px]">Calendar</span>
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-lg transition-all ${
              viewMode === 'map' ? 'bg-emerald-600 text-white font-semibold' : 'text-slate-400'
            }`}
          >
            <MapIcon className="w-4 h-4" />
            <span className="text-[10px]">Map</span>
          </button>
          {isAdmin && (
            <button
              onClick={() => setViewMode('profile')}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-lg transition-all ${
                viewMode === 'profile' ? 'bg-emerald-600 text-white font-semibold' : 'text-slate-400'
              }`}
            >
              <User className="w-4 h-4" />
              <span className="text-[10px]">Profile</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
