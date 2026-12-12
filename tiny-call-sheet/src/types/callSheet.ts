export const DEPARTMENTS = [
  'Camera',
  'Lighting',
  'Sound',
  'Grip & Electric',
  'Art',
  'Production',
  'Cast',
] as const;

export type Department = (typeof DEPARTMENTS)[number];

export interface CrewMember {
  id: string;
  name: string;
  role: string;
  phone: string; // Unique identifier in Manage Crew
  department: Department;
  character?: string; // Used when department === 'Cast'
}

export interface Scene {
  id: string;
  sceneNumber: string;
  description: string;
  time: string; // 24-hour "HH:mm"
  location?: string; // Specific address for this scene (falls back to day.location)
  departments: Department[]; // Empty means all departments
  castMemberIds?: string[]; // Specific cast members tagged in this scene
}

export interface CastCall {
  id: string;
  crewMemberId?: string;
  name: string;
  character: string;
  callTime: string; // 24-hour "HH:mm"
  location?: string; // Specific reporting address (falls back to day.location)
  phone?: string;
}

export interface ShootDay {
  id: string;
  title: string;
  summary?: string; // Brief one-line overview of the day
  date: string; // "YYYY-MM-DD"
  location: string; // Default basecamp / day location
  generalCallTime: string; // 24-hour "HH:mm"
  wrapTime?: string; // Optional "HH:mm"; defaults to 1 hr after last item
  scenes: Scene[];
  castCalls: CastCall[];
}

export interface AppState {
  projectTitle: string;
  homepageBackground?: string; // Empty = white; accepts image URL or uploaded data URI
  days: ShootDay[];
  crew: CrewMember[];
}

export type TimelineItemType = 'general' | 'cast' | 'scene';

export interface TimelineItem {
  id: string;
  type: TimelineItemType;
  time: string;
  minutes: number | null;
  title: string;
  subtitle: string;
  location: string;
  departments: Department[];
  castNames?: string[];
  phone?: string;
}

export type LiveStatusMode = 'UP_NEXT' | 'NOW' | 'WRAPPED' | 'NO_SHOOT_TODAY' | 'EMPTY_DAY';

export interface CrewLiveState {
  status: LiveStatusMode;
  todayDay: ShootDay | null;
  todayDayNumber: number | null;
  nextDay: ShootDay | null;
  currentItems: TimelineItem[];
  nextItems: TimelineItem[];
  afterNextItems: TimelineItem[];
  effectiveWrapTime: string | null;
  isFilterWrapped?: boolean;
}
