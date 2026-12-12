import { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Image,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Printer,
  Share2,
  Sparkles,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  DEPARTMENTS,
  type CastCall,
  type CrewMember,
  type Department,
  type Scene,
  type ShootDay,
} from '../types/callSheet';
import {
  buildTimeline,
  formatDateHuman,
  formatTimeDisplay,
  getEffectiveWrapMinutes,
  minutesToTime24,
  normalizePhone,
  sortDaysByDate,
} from '../utils/timeline';

interface FullSheetViewProps {
  mode: 'crew' | 'manager';
  projectTitle: string;
  days: ShootDay[];
  selectedDayId: string;
  crew: CrewMember[];
  onSelectDay: (dayId: string) => void;
  onBackToLive?: () => void;
  // Manager callbacks
  onOpenAddSheet?: () => void;
  onOpenManageCrew?: () => void;
  onOpenPasteScenes?: () => void;
  onOpenHomepageBg?: () => void;
  onShareLink?: () => void;
  onUpdateProjectTitle?: (title: string) => void;
  onUpdateDay?: (dayId: string, patch: Partial<ShootDay>) => void;
  onDeleteDay?: (dayId: string) => void;
  onSaveScene?: (dayId: string, scene: Omit<Scene, 'id'>, editId?: string) => void;
  onDeleteScene?: (dayId: string, sceneId: string) => void;
  onSaveCastCall?: (
    dayId: string,
    castCall: Omit<CastCall, 'id'>,
    editId?: string,
    alsoAddToCrew?: boolean
  ) => void;
  onDeleteCastCall?: (dayId: string, castCallId: string) => void;
}

function mapsHref(location: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
}

export function FullSheetView({
  mode,
  projectTitle,
  days,
  selectedDayId,
  crew,
  onSelectDay,
  onBackToLive,
  onOpenAddSheet,
  onOpenManageCrew,
  onOpenPasteScenes,
  onOpenHomepageBg,
  onShareLink,
  onUpdateProjectTitle,
  onUpdateDay,
  onDeleteDay,
  onSaveScene,
  onDeleteScene,
  onSaveCastCall,
  onDeleteCastCall,
}: FullSheetViewProps) {
  const isManager = mode === 'manager';
  const sortedDays = sortDaysByDate(days);
  const currentIndex = Math.max(
    0,
    sortedDays.findIndex((d) => d.id === selectedDayId)
  );
  const day = sortedDays[currentIndex];
  const dayNumber = currentIndex + 1;

  // Filters
  const [departmentFilter, setDepartmentFilter] = useState<Department | 'ALL'>('ALL');
  const [selectedCastId, setSelectedCastId] = useState<string | null>(null);

  // Inline day details editor
  const [editingDayDetails, setEditingDayDetails] = useState(false);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(projectTitle);

  function startEditingTitle() {
    setTitleDraft(projectTitle);
    setEditingTitle(true);
  }

  function saveProjectTitle() {
    const trimmed = titleDraft.trim();
    if (trimmed && onUpdateProjectTitle) {
      onUpdateProjectTitle(trimmed);
    }
    setEditingTitle(false);
  }


  // Scene inline form state
  const [sceneFormOpen, setSceneFormOpen] = useState(false);
  const [editingSceneId, setEditingSceneId] = useState<string | undefined>(undefined);
  const [sceneNumber, setSceneNumber] = useState('');
  const [sceneTime, setSceneTime] = useState('09:00');
  const [sceneLocation, setSceneLocation] = useState('');
  const [sceneDescription, setSceneDescription] = useState('');
  const [sceneDepartments, setSceneDepartments] = useState<Department[]>([]);
  const [sceneCastIds, setSceneCastIds] = useState<string[]>([]);

  // Cast Call inline form state
  const [castFormOpen, setCastFormOpen] = useState(false);
  const [editingCastId, setEditingCastId] = useState<string | undefined>(undefined);
  const [selectedCrewCastId, setSelectedCrewCastId] = useState<string>('NEW');
  const [castName, setCastName] = useState('');
  const [castCharacter, setCastCharacter] = useState('');
  const [castLocation, setCastLocation] = useState('');
  const [castPhone, setCastPhone] = useState('');
  const [castCallTime, setCastCallTime] = useState('08:00');

  if (!day) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center space-y-4">
        <p className="text-slate-600">No shoot sheets yet.</p>
        {isManager && onOpenAddSheet && (
          <button
            type="button"
            onClick={onOpenAddSheet}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white px-4 py-2 text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add First Sheet
          </button>
        )}
      </div>
    );
  }

  const registeredCast = crew.filter((c) => c.department === 'Cast');
  const selectedActor =
    departmentFilter === 'Cast' && selectedCastId
      ? registeredCast.find((c) => c.id === selectedCastId) ?? null
      : null;

  const timeline = buildTimeline(
    day,
    departmentFilter,
    departmentFilter === 'Cast' ? selectedCastId : null,
    crew
  );

  const wrapMins = getEffectiveWrapMinutes(day);
  const wrapDisplay =
    wrapMins !== null
      ? wrapMins >= 24 * 60
        ? '12:00 AM'
        : formatTimeDisplay(minutesToTime24(wrapMins))
      : null;

  function openNewSceneForm() {
    setEditingSceneId(undefined);
    setSceneNumber('');
    setSceneTime('10:00');
    setSceneLocation(day.location || '');
    setSceneDescription('');
    setSceneDepartments([]);
    setSceneCastIds([]);
    setSceneFormOpen(true);
    setCastFormOpen(false);
  }

  function openEditSceneForm(scene: Scene) {
    setEditingSceneId(scene.id);
    setSceneNumber(scene.sceneNumber);
    setSceneTime(scene.time);
    setSceneLocation(scene.location || day.location || '');
    setSceneDescription(scene.description);
    setSceneDepartments(scene.departments);
    setSceneCastIds(scene.castMemberIds ?? []);
    setSceneFormOpen(true);
    setCastFormOpen(false);
  }

  function toggleSceneDept(dept: Department) {
    setSceneDepartments((prev) =>
      prev.includes(dept) ? prev.filter((d) => d !== dept) : [...prev, dept]
    );
  }

  function toggleSceneCast(actorId: string) {
    setSceneCastIds((prev) => {
      const next = prev.includes(actorId)
        ? prev.filter((id) => id !== actorId)
        : [...prev, actorId];
      // Ensure 'Cast' department is tagged if an actor is selected and departments aren't all-open
      if (next.length > 0 && sceneDepartments.length > 0 && !sceneDepartments.includes('Cast')) {
        setSceneDepartments((d) => [...d, 'Cast']);
      }
      return next;
    });
  }

  function handleSceneSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!onSaveScene || !sceneNumber.trim() || !sceneTime) return;
    onSaveScene(
      day.id,
      {
        sceneNumber: sceneNumber.trim(),
        description: sceneDescription.trim() || 'No description',
        time: sceneTime,
        location: sceneLocation.trim() || undefined,
        departments: sceneDepartments,
        castMemberIds: sceneCastIds.length > 0 ? sceneCastIds : undefined,
      },
      editingSceneId
    );
    setSceneFormOpen(false);
    setEditingSceneId(undefined);
  }

  function openNewCastForm() {
    setEditingCastId(undefined);
    if (registeredCast.length > 0) {
      const first = registeredCast[0];
      setSelectedCrewCastId(first.id);
      setCastName(first.name);
      setCastCharacter(first.character || '');
      setCastPhone(first.phone);
    } else {
      setSelectedCrewCastId('NEW');
      setCastName('');
      setCastCharacter('');
      setCastPhone('');
    }
    setCastLocation(day.location || '');
    setCastCallTime(day.generalCallTime || '08:00');
    setCastFormOpen(true);
    setSceneFormOpen(false);
  }

  function openEditCastForm(cast: CastCall) {
    setEditingCastId(cast.id);
    setSelectedCrewCastId(cast.crewMemberId || 'NEW');
    setCastName(cast.name);
    setCastCharacter(cast.character);
    setCastLocation(cast.location || day.location || '');
    setCastPhone(cast.phone || '');
    setCastCallTime(cast.callTime);
    setCastFormOpen(true);
    setSceneFormOpen(false);
  }

  function handleSelectRegisteredCast(value: string) {
    setSelectedCrewCastId(value);
    if (value === 'NEW') {
      setCastName('');
      setCastCharacter('');
      setCastPhone('');
      return;
    }
    const found = registeredCast.find((c) => c.id === value);
    if (found) {
      setCastName(found.name);
      setCastCharacter(found.character || '');
      setCastPhone(found.phone);
    }
  }

  function handleCastSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!onSaveCastCall || !castName.trim() || !castCallTime) return;
    const isNewInline = selectedCrewCastId === 'NEW' && !editingCastId;
    onSaveCastCall(
      day.id,
      {
        crewMemberId:
          selectedCrewCastId !== 'NEW' ? selectedCrewCastId : undefined,
        name: castName.trim(),
        character: castCharacter.trim(),
        callTime: castCallTime,
        location: castLocation.trim() || undefined,
        phone: castPhone.trim() || undefined,
      },
      editingCastId,
      isNewInline
    );
    setCastFormOpen(false);
    setEditingCastId(undefined);
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
      {/* Top Bar: Day-by-Day Navigation + Compact Manager Actions */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {!isManager && onBackToLive && (
            <button
              type="button"
              onClick={onBackToLive}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Live View</span>
            </button>
          )}

          {/* Day-by-Day Switcher */}
          <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden">
            <button
              type="button"
              disabled={currentIndex <= 0}
              onClick={() => onSelectDay(sortedDays[currentIndex - 1].id)}
              className="p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
              title="Previous Shoot Day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <select
              value={day.id}
              onChange={(e) => onSelectDay(e.target.value)}
              className="text-xs font-semibold text-slate-900 bg-transparent px-2 py-1.5 focus:outline-none cursor-pointer"
            >
              {sortedDays.map((d, idx) => (
                <option key={d.id} value={d.id}>
                  Day {idx + 1} · {formatDateHuman(d.date)}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={currentIndex >= sortedDays.length - 1}
              onClick={() => onSelectDay(sortedDays[currentIndex + 1].id)}
              className="p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
              title="Next Shoot Day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Compact Action Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {isManager && onOpenAddSheet && (
            <button
              type="button"
              onClick={onOpenAddSheet}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-2.5 py-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Sheet</span>
            </button>
          )}
          {isManager && onOpenManageCrew && (
            <button
              type="button"
              onClick={onOpenManageCrew}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold px-2.5 py-1.5 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Manage Crew</span>
            </button>
          )}
          {isManager && onOpenPasteScenes && (
            <button
              type="button"
              onClick={onOpenPasteScenes}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold px-2.5 py-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Paste Scenes</span>
            </button>
          )}
          {isManager && onOpenHomepageBg && (
            <button
              type="button"
              onClick={onOpenHomepageBg}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold px-2.5 py-1.5 cursor-pointer"
            >
              <Image className="w-3.5 h-3.5" />
              <span>Home BG</span>
            </button>
          )}
          {onShareLink && (
            <button
              type="button"
              onClick={onShareLink}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold px-2.5 py-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold px-2.5 py-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Main Call Sheet Header Card */}
      <div className="print-card rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="bg-slate-900 text-white px-5 py-4 flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-lg">
            {isManager && editingTitle && onUpdateProjectTitle ? (
              <div className="no-print flex items-center gap-1.5">
                <input
                  type="text"
                  autoFocus
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') saveProjectTitle();
                    if (e.key === 'Escape') setEditingTitle(false);
                  }}
                  placeholder="Production / Project Name"
                  className="text-xs sm:text-sm font-semibold bg-slate-800 text-amber-300 rounded-md px-2.5 py-1 border border-amber-400/60 focus:outline-none w-full min-w-[220px]"
                />
                <button
                  type="button"
                  onClick={saveProjectTitle}
                  className="p-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                  title="Save project name"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingTitle(false)}
                  className="p-1.5 rounded-md bg-slate-700 hover:bg-slate-600 text-slate-200 cursor-pointer"
                  title="Cancel"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                  {projectTitle}
                </p>
                {isManager && onUpdateProjectTitle && (
                  <button
                    type="button"
                    onClick={startEditingTitle}
                    className="no-print inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-2 py-0.5 rounded-md transition cursor-pointer"
                    title="Rename project"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Rename</span>
                  </button>
                )}
              </div>
            )}

            <h1 className="text-xl sm:text-2xl font-bold">
              Day {dayNumber} · {formatDateHuman(day.date)}
            </h1>
            {day.summary && (
              <p className="text-xs sm:text-sm text-slate-300 leading-snug">
                {day.summary}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 pt-0.5">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {day.date}
              </span>
              <span>{day.title}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                General Call
              </p>
              <p className="text-2xl font-bold font-mono text-amber-400 leading-tight">
                {formatTimeDisplay(day.generalCallTime)}
              </p>
              {wrapDisplay && (
                <p className="text-[11px] text-slate-400">
                  Est. Wrap {wrapDisplay}
                </p>
              )}
            </div>

            {isManager && (
              <button
                type="button"
                onClick={() => setEditingDayDetails((v) => !v)}
                className="no-print p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                title="Edit shoot day details"
              >
                {editingDayDetails ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Pencil className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Manager Inline Day Details Form */}
        {isManager && editingDayDetails && onUpdateDay && (
          <div className="no-print p-4 bg-slate-50 border-b border-slate-200 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Day Title
                </label>
                <input
                  type="text"
                  value={day.title}
                  onChange={(e) => onUpdateDay(day.id, { title: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Default Basecamp / Location
                </label>
                <input
                  type="text"
                  value={day.location}
                  onChange={(e) => onUpdateDay(day.id, { location: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Brief Day Summary
                </label>
                <input
                  type="text"
                  placeholder="Short one-line description of what is scheduled today"
                  value={day.summary || ''}
                  onChange={(e) =>
                    onUpdateDay(day.id, { summary: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Shoot Date
                </label>
                <input
                  type="date"
                  value={day.date}
                  onChange={(e) => onUpdateDay(day.id, { date: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    General Call
                  </label>
                  <input
                    type="time"
                    value={day.generalCallTime}
                    onChange={(e) =>
                      onUpdateDay(day.id, { generalCallTime: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Wrap Time (opt)
                  </label>
                  <input
                    type="time"
                    value={day.wrapTime || ''}
                    onChange={(e) =>
                      onUpdateDay(day.id, { wrapTime: e.target.value || undefined })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              {sortedDays.length > 1 && onDeleteDay ? (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteDay(day.id);
                    setEditingDayDetails(false);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete This Sheet
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setEditingDayDetails(false)}
                className="text-xs font-semibold text-slate-700 bg-slate-200 hover:bg-slate-300 px-3 py-1.5 rounded-lg cursor-pointer"
              >
                Done Editing
              </button>
            </div>
          </div>
        )}

        {/* Department & Specific Cast Filter Strip */}
        <div className="no-print px-5 py-3 border-b border-slate-100 bg-slate-50/50 space-y-2">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => {
                setDepartmentFilter('ALL');
                setSelectedCastId(null);
              }}
              className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                departmentFilter === 'ALL'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              All Departments
            </button>
            {DEPARTMENTS.map((dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => {
                  setDepartmentFilter(dept);
                  if (dept !== 'Cast') setSelectedCastId(null);
                }}
                className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  departmentFilter === dept
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {dept}
              </button>
            ))}
          </div>

          {departmentFilter === 'Cast' && registeredCast.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pt-0.5">
              <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-purple-800 mr-1">
                <User className="w-3.5 h-3.5" />
                Cast:
              </span>
              <button
                type="button"
                onClick={() => setSelectedCastId(null)}
                className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  selectedCastId === null
                    ? 'bg-purple-700 text-white'
                    : 'bg-purple-50 border border-purple-200 text-purple-900 hover:bg-purple-100'
                }`}
              >
                All Cast
              </button>
              {registeredCast.map((actor) => (
                <button
                  key={actor.id}
                  type="button"
                  onClick={() => setSelectedCastId(actor.id)}
                  className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                    selectedCastId === actor.id
                      ? 'bg-purple-700 text-white'
                      : 'bg-purple-50 border border-purple-200 text-purple-900 hover:bg-purple-100'
                  }`}
                >
                  {actor.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Chronological Schedule Section */}
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              Day Schedule (Chronological)
            </h2>

            {isManager && (
              <div className="no-print flex items-center gap-2">
                <button
                  type="button"
                  onClick={openNewSceneForm}
                  className="inline-flex items-center gap-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold px-2.5 py-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Scene</span>
                </button>
                <button
                  type="button"
                  onClick={openNewCastForm}
                  className="inline-flex items-center gap-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold px-2.5 py-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Cast Call</span>
                </button>
              </div>
            )}
          </div>

          {/* Manager Inline Scene Form */}
          {isManager && sceneFormOpen && (
            <form
              onSubmit={handleSceneSubmit}
              className="no-print rounded-xl border border-sky-200 bg-sky-50/60 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-900">
                  {editingSceneId ? 'Edit Scene' : 'New Scene'}
                </span>
                <button
                  type="button"
                  onClick={() => setSceneFormOpen(false)}
                  className="text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="Scene # (e.g. 4A)"
                  value={sceneNumber}
                  onChange={(e) => setSceneNumber(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="time"
                  required
                  value={sceneTime}
                  onChange={(e) => setSceneTime(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Location / Address for this scene"
                  value={sceneLocation}
                  onChange={(e) => setSceneLocation(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Short description"
                  value={sceneDescription}
                  onChange={(e) => setSceneDescription(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>

              <div>
                <p className="text-[11px] font-semibold text-slate-600 mb-1.5">
                  Departments Involved (leave empty for All Departments):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {DEPARTMENTS.map((dept) => {
                    const active = sceneDepartments.includes(dept);
                    return (
                      <button
                        key={dept}
                        type="button"
                        onClick={() => toggleSceneDept(dept)}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                          active
                            ? 'bg-sky-700 text-white'
                            : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {dept}
                      </button>
                    );
                  })}
                </div>
              </div>

              {registeredCast.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold text-slate-600 mb-1.5">
                    Cast Selected for This Scene:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {registeredCast.map((actor) => {
                      const active = sceneCastIds.includes(actor.id);
                      return (
                        <button
                          key={actor.id}
                          type="button"
                          onClick={() => toggleSceneCast(actor.id)}
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                            active
                              ? 'bg-purple-700 text-white'
                              : 'bg-white border border-purple-200 text-purple-900 hover:bg-purple-50'
                          }`}
                        >
                          {actor.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSceneFormOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-700 hover:bg-sky-800 text-white cursor-pointer"
                >
                  {editingSceneId ? 'Save Changes' : 'Add Scene'}
                </button>
              </div>
            </form>
          )}

          {/* Manager Inline Cast Call Form */}
          {isManager && castFormOpen && (
            <form
              onSubmit={handleCastSubmit}
              className="no-print rounded-xl border border-purple-200 bg-purple-50/60 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-purple-900">
                  {editingCastId ? 'Edit Cast Call' : 'Add Cast Call'}
                </span>
                <button
                  type="button"
                  onClick={() => setCastFormOpen(false)}
                  className="text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {!editingCastId && registeredCast.length > 0 && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Pick from Registered Cast or Add New
                  </label>
                  <select
                    value={selectedCrewCastId}
                    onChange={(e) => handleSelectRegisteredCast(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {registeredCast.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.character ? `(${c.character})` : ''}
                      </option>
                    ))}
                    <option value="NEW">+ Add New Cast Member Inline</option>
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="Actor Name *"
                  value={castName}
                  onChange={(e) => setCastName(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Character Name"
                  value={castCharacter}
                  onChange={(e) => setCastCharacter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="time"
                  required
                  value={castCallTime}
                  onChange={(e) => setCastCallTime(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="tel"
                  placeholder="Phone (optional)"
                  value={castPhone}
                  onChange={(e) => setCastPhone(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Reporting Location / Address"
                  value={castLocation}
                  onChange={(e) => setCastLocation(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCastFormOpen(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-purple-700 hover:bg-purple-800 text-white cursor-pointer"
                >
                  {editingCastId ? 'Save Changes' : 'Add Cast Call'}
                </button>
              </div>
            </form>
          )}

          {/* Timeline Rows (Always shown clean as-is, no completed state) */}
          {timeline.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              {selectedActor
                ? `No calls scheduled for ${selectedActor.name} on Day ${dayNumber}.`
                : 'No scheduled items match this filter.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {timeline.map((item) => {
                const rawScene =
                  item.type === 'scene'
                    ? day.scenes.find((s) => `scene-${s.id}` === item.id)
                    : undefined;
                const rawCast =
                  item.type === 'cast'
                    ? day.castCalls.find((c) => `cast-${c.id}` === item.id)
                    : undefined;

                return (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 sm:gap-4 px-4 py-3.5 bg-white hover:bg-slate-50/70 transition"
                  >
                    <div className="w-20 shrink-0 pt-0.5">
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {formatTimeDisplay(item.time)}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                            item.type === 'general'
                              ? 'bg-amber-100 text-amber-900 border-amber-200'
                              : item.type === 'cast'
                                ? 'bg-purple-100 text-purple-900 border-purple-200'
                                : 'bg-sky-100 text-sky-900 border-sky-200'
                          }`}
                        >
                          {item.type === 'general'
                            ? 'General'
                            : item.type === 'cast'
                              ? 'Cast'
                              : 'Scene'}
                        </span>
                        <span className="font-semibold text-slate-900 text-sm sm:text-base">
                          {item.title}
                        </span>
                      </div>

                      <p className="text-sm text-slate-600 mt-0.5">
                        {item.subtitle}
                      </p>

                      {/* Per-call Location */}
                      <a
                        href={mapsHref(item.location)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline mt-1"
                      >
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span>{item.location}</span>
                      </a>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                        {item.type === 'scene' && (
                          <span className="text-[11px] font-medium text-slate-500">
                            {item.departments.length > 0
                              ? item.departments.join(' · ')
                              : 'All Departments'}
                          </span>
                        )}
                        {item.type === 'scene' &&
                          item.castNames &&
                          item.castNames.length > 0 && (
                            <span className="text-[11px] font-semibold text-purple-800">
                              Cast: {item.castNames.join(', ')}
                            </span>
                          )}
                        {item.phone && (
                          <a
                            href={`tel:${normalizePhone(item.phone)}`}
                            className="inline-flex items-center gap-1 text-xs text-slate-600 hover:underline"
                          >
                            <Phone className="w-3 h-3" />
                            {item.phone}
                          </a>
                        )}
                      </div>
                    </div>

                    {isManager && (rawScene || rawCast) && (
                      <div className="no-print flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (rawScene) openEditSceneForm(rawScene);
                            if (rawCast) openEditCastForm(rawCast);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (rawScene && onDeleteScene)
                              onDeleteScene(day.id, rawScene.id);
                            if (rawCast && onDeleteCastCall)
                              onDeleteCastCall(day.id, rawCast.id);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Cast & Crew Contact Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="print-card rounded-2xl bg-white border border-slate-200 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Cast Calls Today ({day.castCalls.length})
          </h3>
          {day.castCalls.length === 0 ? (
            <p className="text-xs text-slate-400">No cast calls for this day.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {[...day.castCalls]
                .sort((a, b) => a.callTime.localeCompare(b.callTime))
                .map((c) => (
                  <div
                    key={c.id}
                    className="py-2 flex items-center justify-between gap-2 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-500">
                        {c.character || 'Cast'}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-purple-900 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded">
                      {formatTimeDisplay(c.callTime)}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>

        <div className="print-card rounded-2xl bg-white border border-slate-200 p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Crew Directory ({crew.length})
          </h3>
          {crew.length === 0 ? (
            <p className="text-xs text-slate-400">No crew registered yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {crew.map((member) => (
                <div
                  key={member.id}
                  className="py-2 flex items-center justify-between gap-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      {member.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {member.role} · {member.department}
                    </p>
                  </div>
                  <a
                    href={`tel:${normalizePhone(member.phone)}`}
                    className="shrink-0 inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline"
                  >
                    <Phone className="w-3 h-3" />
                    <span>{member.phone}</span>
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
