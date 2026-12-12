import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Clock,
  Eye,
  MapPin,
  Phone,
  Radio,
  RotateCcw,
  User,
} from 'lucide-react';
import {
  DEPARTMENTS,
  type CrewMember,
  type Department,
  type ShootDay,
  type TimelineItem,
} from '../types/callSheet';
import {
  formatDateHuman,
  formatTimeDisplay,
  getCrewLiveState,
  minutesToTime24,
  normalizePhone,
} from '../utils/timeline';

interface CrewLiveViewProps {
  days: ShootDay[];
  crew: CrewMember[];
  onOpenFullSheet: (dayId?: string) => void;
}

function badgeForType(type: TimelineItem['type']) {
  if (type === 'general') {
    return 'bg-amber-100 text-amber-900 border-amber-200';
  }
  if (type === 'cast') {
    return 'bg-purple-100 text-purple-900 border-purple-200';
  }
  return 'bg-sky-100 text-sky-900 border-sky-200';
}

function labelForType(type: TimelineItem['type']) {
  if (type === 'general') return 'General Call';
  if (type === 'cast') return 'Cast Call';
  return 'Scene';
}

function mapsHref(location: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
}

export function CrewLiveView({ days, crew, onOpenFullSheet }: CrewLiveViewProps) {
  const [department, setDepartment] = useState<Department | 'ALL'>('ALL');
  const [selectedCastId, setSelectedCastId] = useState<string | null>(null);
  const [realNow, setRealNow] = useState<Date>(() => new Date());

  const [previewEnabled, setPreviewEnabled] = useState(false);
  const [previewDayOffset, setPreviewDayOffset] = useState<0 | 1>(0);
  const [previewMinutes, setPreviewMinutes] = useState<number>(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  useEffect(() => {
    const timer = window.setInterval(() => setRealNow(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const effectiveNow = (() => {
    if (!previewEnabled) return realNow;
    const simulated = new Date(realNow);
    simulated.setDate(simulated.getDate() + previewDayOffset);
    simulated.setHours(Math.floor(previewMinutes / 60), previewMinutes % 60, 0, 0);
    return simulated;
  })();

  const castMembers = useMemo(
    () => crew.filter((c) => c.department === 'Cast'),
    [crew]
  );

  const selectedActor = useMemo(
    () => castMembers.find((c) => c.id === selectedCastId) ?? null,
    [castMembers, selectedCastId]
  );

  const live = getCrewLiveState(
    days,
    effectiveNow,
    department,
    department === 'Cast' ? selectedCastId : null,
    crew
  );

  const dayOverview = live.todayDay
    ? live.todayDay.summary?.trim() ||
      `${live.todayDay.scenes.length} scenes · ${live.todayDay.castCalls.length} cast calls`
    : null;

  const activeFilterLabel = selectedActor
    ? selectedActor.name
    : department !== 'ALL'
      ? department
      : null;

  const primaryItems = live.status === 'NOW' ? live.currentItems : live.nextItems;
  const secondaryUpNext = live.status === 'NOW' ? live.nextItems : live.afterNextItems;

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      {/* Compact Day Number + Brief Day Description */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 max-w-xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>
              {live.todayDayNumber ? `Day ${live.todayDayNumber}` : 'Off Day'} ·{' '}
              {previewEnabled ? 'Preview' : 'Live'}{' '}
              {effectiveNow.toLocaleTimeString([], {
                hour: 'numeric',
                minute: '2-digit',
              })}
            </span>
          </div>

          {live.todayDay && (
            <>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
                Day {live.todayDayNumber}
              </h1>
              {dayOverview && (
                <p className="text-xs sm:text-sm text-slate-600 leading-snug">
                  {dayOverview}
                </p>
              )}
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenFullSheet(live.todayDay?.id ?? live.nextDay?.id)}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-4 py-2.5 transition cursor-pointer"
        >
          <Calendar className="w-4 h-4" />
          <span>Full Call Sheet</span>
        </button>
      </div>

      {/* Department Filter Pills */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setDepartment('ALL');
              setSelectedCastId(null);
            }}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              department === 'ALL'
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
                setDepartment(dept);
                if (dept !== 'Cast') setSelectedCastId(null);
              }}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                department === dept
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {dept}
            </button>
          ))}
        </div>

        {/* Specific Cast Member Picker when Cast is selected */}
        {department === 'Cast' && castMembers.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pl-0.5">
            <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-purple-800 mr-1">
              <User className="w-3.5 h-3.5" />
              Cast:
            </span>
            <button
              type="button"
              onClick={() => setSelectedCastId(null)}
              className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                selectedCastId === null
                  ? 'bg-purple-700 text-white'
                  : 'bg-purple-50 border border-purple-200 text-purple-900 hover:bg-purple-100'
              }`}
            >
              All Cast
            </button>
            {castMembers.map((actor) => (
              <button
                key={actor.id}
                type="button"
                onClick={() => setSelectedCastId(actor.id)}
                className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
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

      {/* Main Spacious Hero Card (NOW or UP_NEXT with "Starting at ...") */}
      {(live.status === 'NOW' || live.status === 'UP_NEXT') && (
        <div className="space-y-5">
          <div className="rounded-3xl bg-slate-950 text-white p-7 sm:p-10 shadow-md min-h-[300px] flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
              {live.status === 'NOW' ? (
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider">
                  <Radio className="w-4 h-4" />
                  Happening Now
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider">
                  <Clock className="w-4 h-4" />
                  Next Call{activeFilterLabel ? ` · ${activeFilterLabel}` : ''}
                </span>
              )}

              <span className="text-base sm:text-lg font-mono font-semibold text-amber-300">
                {live.status === 'NOW' ? 'Started' : 'Starting at'}{' '}
                {formatTimeDisplay(primaryItems[0].time)}
              </span>
            </div>

            <div className="space-y-6 my-auto">
              {primaryItems.map((item) => (
                <div
                  key={item.id}
                  className="border-t border-slate-800 first:border-t-0 first:pt-0 pt-6 space-y-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-white/10 text-amber-300">
                      {labelForType(item.type)}
                    </span>
                    {item.departments.length > 0 && (
                      <span className="text-xs text-slate-400">
                        {item.departments.join(' · ')}
                      </span>
                    )}
                  </div>

                  <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
                    {item.title}
                  </h2>

                  <p className="text-slate-200 text-lg sm:text-xl leading-relaxed">
                    {item.subtitle}
                  </p>

                  {item.castNames &&
                    item.castNames.length > 0 &&
                    item.type === 'scene' && (
                      <p className="text-sm text-purple-300 font-medium">
                        Cast: {item.castNames.join(', ')}
                      </p>
                    )}

                  {/* Per-call Location / Address Block */}
                  <div className="pt-3">
                    <a
                      href={mapsHref(item.location)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-start gap-2.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 px-4 py-3 text-sm sm:text-base text-white transition"
                    >
                      <MapPin className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Call Location
                        </p>
                        <p className="font-medium text-white underline-offset-2 hover:underline">
                          {item.location}
                        </p>
                      </div>
                    </a>
                  </div>

                  {item.phone && (
                    <div>
                      <a
                        href={`tel:${normalizePhone(item.phone)}`}
                        className="inline-flex items-center gap-1.5 text-sm text-amber-300 hover:underline"
                      >
                        <Phone className="w-4 h-4" />
                        {item.phone}
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Secondary "Up Next" Card */}
          {secondaryUpNext.length > 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                <span>Up Next</span>
                <span className="text-slate-900 font-mono text-sm">
                  {formatTimeDisplay(secondaryUpNext[0].time)}
                </span>
              </div>
              <div className="space-y-4">
                {secondaryUpNext.map((item) => (
                  <div key={item.id} className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${badgeForType(item.type)}`}
                      >
                        {labelForType(item.type)}
                      </span>
                      <span className="font-semibold text-slate-900 text-base">
                        {item.title}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600">{item.subtitle}</p>
                    <a
                      href={mapsHref(item.location)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 hover:underline"
                    >
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span>{item.location}</span>
                    </a>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-slate-100 border border-slate-200 px-4 py-3 text-sm text-slate-600 flex items-center justify-between">
              <span>
                Final scheduled call of the day
                {activeFilterLabel ? ` for ${activeFilterLabel}` : ''}.
              </span>
              {live.effectiveWrapTime && (
                <span className="font-semibold text-slate-800">
                  Wrap at {live.effectiveWrapTime}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {live.status === 'WRAPPED' && (
        <div className="rounded-3xl bg-slate-900 text-white p-7 sm:p-9 space-y-5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 text-slate-200 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            {live.isFilterWrapped && activeFilterLabel
              ? `Done for Today · ${activeFilterLabel}`
              : 'Wrapped for Today'}
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold">That&apos;s a wrap!</h2>
            <p className="text-slate-300 text-sm sm:text-base mt-1.5">
              {live.isFilterWrapped && activeFilterLabel ? (
                <>
                  No more calls scheduled for{' '}
                  <span className="font-semibold text-white">
                    {activeFilterLabel}
                  </span>{' '}
                  today. The live tracker switches to tomorrow&apos;s schedule at 12:00 AM.
                </>
              ) : (
                <>
                  Today&apos;s final call closed at{' '}
                  <span className="font-semibold text-white">
                    {live.effectiveWrapTime}
                  </span>
                  . The live tracker switches to tomorrow&apos;s schedule at 12:00 AM.
                </>
              )}
            </p>
          </div>

          {live.nextDay ? (
            <div className="rounded-2xl bg-slate-800/80 border border-slate-700 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                  Preview Next Shoot Day
                </p>
                <p className="font-semibold text-white mt-0.5">
                  {live.nextDay.title}
                </p>
                <p className="text-xs text-slate-300 mt-0.5">
                  {formatDateHuman(live.nextDay.date)} · General Call{' '}
                  {formatTimeDisplay(live.nextDay.generalCallTime)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenFullSheet(live.nextDay!.id)}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold px-4 py-2.5 transition cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>Preview Sheet</span>
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              No future shoot days scheduled yet.
            </p>
          )}
        </div>
      )}

      {(live.status === 'NO_SHOOT_TODAY' || live.status === 'EMPTY_DAY') && (
        <div className="rounded-3xl bg-white border border-slate-200 p-8 text-center space-y-3">
          <h2 className="text-xl font-bold text-slate-900">
            {live.status === 'NO_SHOOT_TODAY'
              ? 'No shoot scheduled for today'
              : selectedActor
                ? `No calls scheduled for ${selectedActor.name} on Day ${live.todayDayNumber}`
                : `No calls scheduled for ${department}`}
          </h2>
          <p className="text-sm text-slate-600">
            {selectedActor
              ? `${selectedActor.name} is not listed on any call or scene today. Check upcoming days in the full call sheet.`
              : live.nextDay
                ? `Next shoot day is ${live.nextDay.title} on ${formatDateHuman(live.nextDay.date)} at ${formatTimeDisplay(live.nextDay.generalCallTime)}.`
                : 'Open the full call sheet to browse scheduled days.'}
          </p>
          <button
            type="button"
            onClick={() => onOpenFullSheet(live.nextDay?.id ?? live.todayDay?.id)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium px-4 py-2.5 transition cursor-pointer"
          >
            <span>Open Full Schedule</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Subtle Interview / Demo Clock Controls */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-slate-700">
            Clock Preview (test auto-advance &amp; wrap)
          </span>
          <button
            type="button"
            onClick={() => {
              if (previewEnabled) {
                setPreviewEnabled(false);
                setPreviewDayOffset(0);
              } else {
                setPreviewEnabled(true);
              }
            }}
            className={`px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer ${
              previewEnabled
                ? 'bg-amber-100 text-amber-900'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {previewEnabled ? 'Back to Live Clock' : 'Simulate Time'}
          </button>
        </div>

        {previewEnabled && (
          <div className="mt-3 pt-3 border-t border-slate-100 space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setPreviewDayOffset(0);
                  setPreviewMinutes(6 * 60 + 30);
                }}
                className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 font-medium cursor-pointer"
              >
                06:30 AM (Pre-Call)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewDayOffset(0);
                  setPreviewMinutes(8 * 60 + 30);
                }}
                className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 font-medium cursor-pointer"
              >
                08:30 AM (Jetty)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewDayOffset(0);
                  setPreviewMinutes(11 * 60 + 15);
                }}
                className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 font-medium cursor-pointer"
              >
                11:15 AM (Tea Stall)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewDayOffset(0);
                  setPreviewMinutes(14 * 60 + 15);
                }}
                className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 font-medium cursor-pointer"
              >
                02:15 PM (Warehouse)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewDayOffset(0);
                  setPreviewMinutes(19 * 60 + 30);
                }}
                className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 font-medium cursor-pointer"
              >
                07:30 PM (Wrapped)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewDayOffset(1);
                  setPreviewMinutes(0 * 60 + 5);
                }}
                className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 font-medium cursor-pointer"
              >
                Tomorrow 12:05 AM
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewEnabled(false);
                  setPreviewDayOffset(0);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-rose-600 hover:bg-rose-50 font-medium cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={23 * 60 + 55}
                step={5}
                value={previewMinutes}
                onChange={(e) => setPreviewMinutes(Number(e.target.value))}
                className="flex-1 accent-slate-900"
              />
              <span className="font-mono font-semibold text-slate-900 w-20 text-right">
                {formatTimeDisplay(minutesToTime24(previewMinutes))}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
