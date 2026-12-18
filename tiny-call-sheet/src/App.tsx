import { useEffect, useState } from 'react';
import { Clapperboard, Check } from 'lucide-react';
import type {
  AppState,
  CastCall,
  CrewMember,
  Scene,
  ShootDay,
} from './types/callSheet';
import { createSeedState } from './utils/seedData';
import { buildShareUrl, decodeStateFromHash } from './utils/share';
import { formatDateLocal, normalizePhone, sortDaysByDate } from './utils/timeline';
import { LandingView } from './components/LandingView';
import { CrewLiveView } from './components/CrewLiveView';
import { FullSheetView } from './components/FullSheetView';
import { ManageCrewModal } from './components/ManageCrewModal';
import { PasteScenesModal } from './components/PasteScenesModal';
import { AddSheetModal } from './components/AddSheetModal';
import { HomepageBgModal } from './components/HomepageBgModal';

const STORAGE_KEY = 'tiny_call_sheet_state_v3';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function loadInitialApp(): {
  state: AppState;
  fromShareLink: boolean;
} {
  const shared = decodeStateFromHash(window.location.hash);
  if (shared) {
    return { state: shared, fromShareLink: true };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && Array.isArray(parsed.days) && Array.isArray(parsed.crew)) {
        return { state: parsed, fromShareLink: false };
      }
    }
  } catch {
    // Fall back to fresh seed data if storage is unavailable or corrupted
  }

  return { state: createSeedState(), fromShareLink: false };
}

function pickDefaultDayId(days: ShootDay[]): string {
  const sorted = sortDaysByDate(days);
  if (sorted.length === 0) return '';
  const todayStr = formatDateLocal(new Date());
  const todayOrNext = sorted.find((d) => d.date >= todayStr);
  return (todayOrNext ?? sorted[0]).id;
}

export default function App() {
  const [initial] = useState(() => loadInitialApp());
  const [state, setState] = useState<AppState>(initial.state);
  const [isSharedSnapshot, setIsSharedSnapshot] = useState<boolean>(
    initial.fromShareLink
  );

  const [role, setRole] = useState<'landing' | 'crew' | 'manager'>(
    initial.fromShareLink ? 'crew' : 'landing'
  );
  const [crewSubView, setCrewSubView] = useState<'live' | 'full'>('live');
  const [selectedDayId, setSelectedDayId] = useState<string>(() =>
    pickDefaultDayId(initial.state.days)
  );

  // Modals & toast
  const [manageCrewOpen, setManageCrewOpen] = useState(false);
  const [pasteScenesOpen, setPasteScenesOpen] = useState(false);
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [homepageBgOpen, setHomepageBgOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.title = state.projectTitle || 'Call Sheet';
  }, [state.projectTitle]);

  useEffect(() => {
    if (isSharedSnapshot) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state, isSharedSnapshot]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 2600);
  }

  function handleSaveSharedCopy() {
    setIsSharedSnapshot(false);
    window.history.replaceState(null, '', window.location.pathname);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore
    }
    showToast('Saved to your browser — you can now edit in Manager mode.');
  }

  async function handleShareLink() {
    const url = buildShareUrl(state, window.location.href);
    try {
      await navigator.clipboard.writeText(url);
      showToast('Share link copied! Anyone can open it directly in Crew view.');
    } catch {
      window.prompt('Copy this shareable call sheet link:', url);
    }
  }

  function handleAddCrew(member: Omit<CrewMember, 'id'>) {
    setState((prev) => ({
      ...prev,
      crew: [...prev.crew, { ...member, id: makeId('crew') }],
    }));
    showToast(`Added ${member.name} to crew directory.`);
  }

  function handleRemoveCrew(id: string) {
    setState((prev) => ({
      ...prev,
      crew: prev.crew.filter((c) => c.id !== id),
    }));
  }

  function handleCreateDay(
    dayData: Omit<ShootDay, 'id' | 'scenes' | 'castCalls'>
  ) {
    const newDay: ShootDay = {
      ...dayData,
      id: makeId('day'),
      scenes: [],
      castCalls: [],
    };
    setState((prev) => ({
      ...prev,
      days: [...prev.days, newDay],
    }));
    setSelectedDayId(newDay.id);
    showToast(`Created ${newDay.title}`);
  }

  function handleUpdateDay(dayId: string, patch: Partial<ShootDay>) {
    setState((prev) => ({
      ...prev,
      days: prev.days.map((d) => (d.id === dayId ? { ...d, ...patch } : d)),
    }));
  }

  function handleDeleteDay(dayId: string) {
    setState((prev) => {
      const remaining = prev.days.filter((d) => d.id !== dayId);
      if (selectedDayId === dayId) {
        setSelectedDayId(pickDefaultDayId(remaining));
      }
      return { ...prev, days: remaining };
    });
    showToast('Shoot sheet removed.');
  }

  function handleSaveScene(
    dayId: string,
    sceneData: Omit<Scene, 'id'>,
    editId?: string
  ) {
    setState((prev) => ({
      ...prev,
      days: prev.days.map((d) => {
        if (d.id !== dayId) return d;
        if (editId) {
          return {
            ...d,
            scenes: d.scenes.map((s) =>
              s.id === editId ? { ...sceneData, id: editId } : s
            ),
          };
        }
        return {
          ...d,
          scenes: [...d.scenes, { ...sceneData, id: makeId('sc') }],
        };
      }),
    }));
  }

  function handleDeleteScene(dayId: string, sceneId: string) {
    setState((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.id === dayId
          ? { ...d, scenes: d.scenes.filter((s) => s.id !== sceneId) }
          : d
      ),
    }));
  }

  function handleImportScenes(scenes: Omit<Scene, 'id'>[]) {
    const targetDayId = selectedDayId || pickDefaultDayId(state.days);
    if (!targetDayId) return;
    setState((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.id === targetDayId
          ? {
              ...d,
              scenes: [
                ...d.scenes,
                ...scenes.map((s) => ({ ...s, id: makeId('sc') })),
              ],
            }
          : d
      ),
    }));
    showToast(`Imported ${scenes.length} scenes.`);
  }

  function handleSaveCastCall(
    dayId: string,
    castData: Omit<CastCall, 'id'>,
    editId?: string,
    alsoAddToCrew?: boolean
  ) {
    setState((prev) => {
      let updatedCrew = prev.crew;
      let linkedCrewId = castData.crewMemberId;

      if (alsoAddToCrew && castData.phone) {
        const normalized = normalizePhone(castData.phone);
        const existing = prev.crew.find(
          (c) => normalizePhone(c.phone) === normalized
        );
        if (existing) {
          linkedCrewId = existing.id;
        } else {
          const newCrewId = makeId('crew');
          linkedCrewId = newCrewId;
          updatedCrew = [
            ...prev.crew,
            {
              id: newCrewId,
              name: castData.name,
              role: 'Actor',
              phone: castData.phone,
              department: 'Cast',
              character: castData.character || undefined,
            },
          ];
        }
      }

      const finalCast: Omit<CastCall, 'id'> = {
        ...castData,
        crewMemberId: linkedCrewId,
      };

      return {
        ...prev,
        crew: updatedCrew,
        days: prev.days.map((d) => {
          if (d.id !== dayId) return d;
          if (editId) {
            return {
              ...d,
              castCalls: d.castCalls.map((c) =>
                c.id === editId ? { ...finalCast, id: editId } : c
              ),
            };
          }
          return {
            ...d,
            castCalls: [...d.castCalls, { ...finalCast, id: makeId('cc') }],
          };
        }),
      };
    });
  }

  function handleDeleteCastCall(dayId: string, castCallId: string) {
    setState((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.id === dayId
          ? { ...d, castCalls: d.castCalls.filter((c) => c.id !== castCallId) }
          : d
      ),
    }));
  }

  if (role === 'landing') {
    return (
      <LandingView
        projectTitle={state.projectTitle}
        homepageBackground={state.homepageBackground}
        onSelectRole={(selected) => {
          setRole(selected);
          if (selected === 'crew') setCrewSubView('live');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-12">
      {/* Persistent Top App Bar */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setRole('landing')}
            className="flex items-center gap-2 font-bold text-slate-900 hover:opacity-80 cursor-pointer"
          >
            <Clapperboard className="w-5 h-5 text-amber-500 shrink-0" />
            <span className="truncate max-w-[170px] sm:max-w-sm text-sm sm:text-base">
              {state.projectTitle}
            </span>
          </button>

          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setRole('crew');
                setCrewSubView('live');
              }}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                role === 'crew'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Crew
            </button>
            <button
              type="button"
              onClick={() => {
                if (isSharedSnapshot) handleSaveSharedCopy();
                setRole('manager');
              }}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                role === 'manager'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Manager
            </button>
          </div>
        </div>
      </header>

      {/* Shared Link Snapshot Banner */}
      {isSharedSnapshot && (
        <div className="no-print bg-amber-50 border-b border-amber-200 px-4 py-2.5">
          <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
            <span>Viewing a shared call sheet snapshot (read-only).</span>
            <button
              type="button"
              onClick={handleSaveSharedCopy}
              className="font-semibold underline hover:text-amber-800 cursor-pointer"
            >
              Save Copy to Browser
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main>
        {role === 'crew' && crewSubView === 'live' && (
          <CrewLiveView
            days={state.days}
            crew={state.crew}
            onOpenFullSheet={(dayId) => {
              if (dayId) setSelectedDayId(dayId);
              setCrewSubView('full');
            }}
          />
        )}

        {role === 'crew' && crewSubView === 'full' && (
          <FullSheetView
            mode="crew"
            projectTitle={state.projectTitle}
            days={state.days}
            selectedDayId={selectedDayId}
            crew={state.crew}
            onSelectDay={setSelectedDayId}
            onBackToLive={() => setCrewSubView('live')}
            onShareLink={handleShareLink}
          />
        )}

        {role === 'manager' && (
          <FullSheetView
            mode="manager"
            projectTitle={state.projectTitle}
            days={state.days}
            selectedDayId={selectedDayId}
            crew={state.crew}
            onSelectDay={setSelectedDayId}
            onOpenAddSheet={() => setAddSheetOpen(true)}
            onOpenManageCrew={() => setManageCrewOpen(true)}
            onOpenPasteScenes={() => setPasteScenesOpen(true)}
            onOpenHomepageBg={() => setHomepageBgOpen(true)}
            onShareLink={handleShareLink}
            onUpdateProjectTitle={(title) =>
              setState((prev) => ({ ...prev, projectTitle: title }))
            }
            onUpdateDay={handleUpdateDay}
            onDeleteDay={handleDeleteDay}
            onSaveScene={handleSaveScene}
            onDeleteScene={handleDeleteScene}
            onSaveCastCall={handleSaveCastCall}
            onDeleteCastCall={handleDeleteCastCall}
          />
        )}
      </main>

      {/* Modals */}
      {manageCrewOpen && (
        <ManageCrewModal
          crew={state.crew}
          onAddCrew={handleAddCrew}
          onRemoveCrew={handleRemoveCrew}
          onClose={() => setManageCrewOpen(false)}
        />
      )}

      {pasteScenesOpen && (
        <PasteScenesModal
          onImportScenes={handleImportScenes}
          onClose={() => setPasteScenesOpen(false)}
        />
      )}

      {addSheetOpen && (
        <AddSheetModal
          existingDays={state.days}
          onCreateDay={handleCreateDay}
          onClose={() => setAddSheetOpen(false)}
        />
      )}

      {homepageBgOpen && (
        <HomepageBgModal
          projectTitle={state.projectTitle}
          currentBackground={state.homepageBackground}
          onSaveSettings={(title, bg) => {
            setState((prev) => ({
              ...prev,
              projectTitle: title,
              homepageBackground: bg,
            }));
            showToast('Project & homepage settings updated.');
          }}
          onClose={() => setHomepageBgOpen(false)}
        />
      )}


      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl bg-slate-900 text-white text-xs font-medium px-4 py-2.5 shadow-lg">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
