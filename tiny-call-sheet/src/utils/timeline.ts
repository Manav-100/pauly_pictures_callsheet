import type {
  CrewLiveState,
  CrewMember,
  Department,
  ShootDay,
  TimelineItem,
  TimelineItemType,
} from '../types/callSheet';

const TYPE_PRIORITY: Record<TimelineItemType, number> = {
  general: 0,
  cast: 1,
  scene: 2,
};

export function parseTimeToMinutes(time: string): number | null {
  const match = time.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function minutesToTime24(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTimeDisplay(time24: string): string {
  const mins = parseTimeToMinutes(time24);
  if (mins === null) return time24 || 'TBD';
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatDateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateHuman(dateStr: string): string {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

export function sortDaysByDate(days: ShootDay[]): ShootDay[] {
  return [...days].sort((a, b) => a.date.localeCompare(b.date));
}

export function buildTimeline(
  day: ShootDay,
  departmentFilter: Department | 'ALL' = 'ALL',
  selectedCastMemberId: string | null = null,
  crew: CrewMember[] = []
): TimelineItem[] {
  const items: TimelineItem[] = [];
  const filteringSpecificCast =
    departmentFilter === 'Cast' && Boolean(selectedCastMemberId);

  const selectedActor = filteringSpecificCast
    ? crew.find((c) => c.id === selectedCastMemberId)
    : undefined;

  const crewNameById = new Map(crew.map((c) => [c.id, c.name]));

  // General Call applies to all departments / general cast view,
  // but is omitted when checking one specific actor's personal calls.
  if (!filteringSpecificCast && day.generalCallTime.trim()) {
    items.push({
      id: `general-${day.id}`,
      type: 'general',
      time: day.generalCallTime,
      minutes: parseTimeToMinutes(day.generalCallTime),
      title: 'General Crew Call',
      subtitle: 'All crew report to basecamp',
      location: day.location || 'Location TBD',
      departments: [],
    });
  }

  // Cast Call Times
  if (departmentFilter === 'ALL' || departmentFilter === 'Cast') {
    for (const cast of day.castCalls) {
      if (filteringSpecificCast) {
        const matchesById = cast.crewMemberId === selectedCastMemberId;
        const matchesByName =
          selectedActor &&
          cast.name.trim().toLowerCase() ===
            selectedActor.name.trim().toLowerCase();
        if (!matchesById && !matchesByName) continue;
      }

      items.push({
        id: `cast-${cast.id}`,
        type: 'cast',
        time: cast.callTime,
        minutes: parseTimeToMinutes(cast.callTime),
        title: `${cast.name} — Cast Call`,
        subtitle: cast.character ? `Character: ${cast.character}` : 'Cast',
        location: cast.location?.trim() || day.location || 'Location TBD',
        departments: ['Cast'],
        castNames: [cast.name],
        phone: cast.phone,
      });
    }
  }

  // Scenes
  for (const scene of day.scenes) {
    if (filteringSpecificCast) {
      if (!scene.castMemberIds?.includes(selectedCastMemberId!)) continue;
    } else {
      const matchesDept =
        departmentFilter === 'ALL' ||
        scene.departments.length === 0 ||
        scene.departments.includes(departmentFilter);
      if (!matchesDept) continue;
    }

    const taggedCastNames = (scene.castMemberIds ?? [])
      .map((id) => crewNameById.get(id))
      .filter((n): n is string => Boolean(n));

    items.push({
      id: `scene-${scene.id}`,
      type: 'scene',
      time: scene.time,
      minutes: parseTimeToMinutes(scene.time),
      title: scene.sceneNumber ? `Scene ${scene.sceneNumber}` : 'Scene',
      subtitle: scene.description || 'No description',
      location: scene.location?.trim() || day.location || 'Location TBD',
      departments: scene.departments,
      castNames: taggedCastNames.length > 0 ? taggedCastNames : undefined,
    });
  }

  return items.sort((a, b) => {
    const ma = a.minutes ?? Number.MAX_SAFE_INTEGER;
    const mb = b.minutes ?? Number.MAX_SAFE_INTEGER;
    if (ma !== mb) return ma - mb;
    if (TYPE_PRIORITY[a.type] !== TYPE_PRIORITY[b.type]) {
      return TYPE_PRIORITY[a.type] - TYPE_PRIORITY[b.type];
    }
    return a.title.localeCompare(b.title);
  });
}

export function getEffectiveWrapMinutes(day: ShootDay): number | null {
  if (day.wrapTime) {
    const explicit = parseTimeToMinutes(day.wrapTime);
    if (explicit !== null) return explicit;
  }

  const fullTimeline = buildTimeline(day, 'ALL').filter((i) => i.minutes !== null);
  if (fullTimeline.length === 0) return null;

  const lastMinutes = fullTimeline[fullTimeline.length - 1].minutes!;
  return Math.min(24 * 60, lastMinutes + 60);
}
export function getCrewLiveState(
  days: ShootDay[],
  now: Date,
  departmentFilter: Department | 'ALL' = 'ALL',
  selectedCastMemberId: string | null = null,
  crew: CrewMember[] = []
): CrewLiveState {
  const sortedDays = sortDaysByDate(days);
  const todayStr = formatDateLocal(now);

  const todayIndex = sortedDays.findIndex((d) => d.date === todayStr);
  const todayDay = todayIndex >= 0 ? sortedDays[todayIndex] : null;
  const todayDayNumber = todayIndex >= 0 ? todayIndex + 1 : null;
  const nextDay = sortedDays.find((d) => d.date > todayStr) ?? null;

  if (!todayDay) {
    return {
      status: 'NO_SHOOT_TODAY',
      todayDay: null,
      todayDayNumber: null,
      nextDay,
      currentItems: [],
      nextItems: [],
      afterNextItems: [],
      effectiveWrapTime: null,
    };
  }

  const timeline = buildTimeline(
    todayDay,
    departmentFilter,
    selectedCastMemberId,
    crew
  ).filter((item) => item.minutes !== null);

  const wrapMinutes = getEffectiveWrapMinutes(todayDay);
  const effectiveWrapTime =
    wrapMinutes !== null
      ? wrapMinutes >= 24 * 60
        ? '12:00 AM'
        : formatTimeDisplay(minutesToTime24(wrapMinutes))
      : null;

  if (timeline.length === 0) {
    return {
      status: 'EMPTY_DAY',
      todayDay,
      todayDayNumber,
      nextDay,
      currentItems: [],
      nextItems: [],
      afterNextItems: [],
      effectiveWrapTime,
    };
  }

  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  if (wrapMinutes !== null && nowMinutes >= wrapMinutes) {
    return {
      status: 'WRAPPED',
      todayDay,
      todayDayNumber,
      nextDay,
      currentItems: [],
      nextItems: [],
      afterNextItems: [],
      effectiveWrapTime,
    };
  }

  // Determine the scene / general call currently active on set (across all departments)
  const setTimeline = buildTimeline(todayDay, 'ALL', null, crew).filter(
    (item) => item.minutes !== null && item.type !== 'cast'
  );
  const startedSetItems = setTimeline.filter((item) => item.minutes! <= nowMinutes);
  const activeSetMinutes =
    startedSetItems.length > 0
      ? startedSetItems[startedSetItems.length - 1].minutes!
      : null;

  // An item in the filtered timeline is genuinely happening right now ONLY if:
  // 1) It's a general call or scene matching the active set slot, OR
  // 2) It's a cast call that started at or after the active set slot (and <= now).
  const activeCandidates = timeline.filter((item) => {
    if (item.minutes! > nowMinutes) return false;
    if (item.type === 'cast') {
      return activeSetMinutes === null || item.minutes! >= activeSetMinutes;
    }
    return activeSetMinutes !== null && item.minutes === activeSetMinutes;
  });

  if (activeCandidates.length > 0) {
    const activeMinutes = activeCandidates[activeCandidates.length - 1].minutes!;
    const currentItems = activeCandidates.filter((i) => i.minutes === activeMinutes);

    const upcomingItems = timeline.filter((i) => i.minutes! > nowMinutes);
    const nextItems =
      upcomingItems.length > 0
        ? upcomingItems.filter((i) => i.minutes === upcomingItems[0].minutes)
        : [];

    return {
      status: 'NOW',
      todayDay,
      todayDayNumber,
      nextDay,
      currentItems,
      nextItems,
      afterNextItems: [],
      effectiveWrapTime,
    };
  }

  // Not needed right now (or before first call): jump forward to their next call
  const upcomingItems = timeline.filter((i) => i.minutes! > nowMinutes);

  if (upcomingItems.length === 0) {
    return {
      status: 'WRAPPED',
      todayDay,
      todayDayNumber,
      nextDay,
      currentItems: [],
      nextItems: [],
      afterNextItems: [],
      effectiveWrapTime,
      isFilterWrapped: true,
    };
  }

  const nextMinutes = upcomingItems[0].minutes!;
  const nextItems = upcomingItems.filter((i) => i.minutes === nextMinutes);

  const remainingAfterNext = upcomingItems.filter((i) => i.minutes! > nextMinutes);
  const afterNextItems =
    remainingAfterNext.length > 0
      ? remainingAfterNext.filter(
          (i) => i.minutes === remainingAfterNext[0].minutes
        )
      : [];

  return {
    status: 'UP_NEXT',
    todayDay,
    todayDayNumber,
    nextDay,
    currentItems: [],
    nextItems,
    afterNextItems,
    effectiveWrapTime,
  };
}
