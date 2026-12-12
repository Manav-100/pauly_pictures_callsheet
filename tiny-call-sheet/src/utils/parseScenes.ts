import { DEPARTMENTS, type Department, type Scene } from '../types/callSheet';

const DEPT_KEYWORDS: Array<{ keyword: RegExp; department: Department }> = [
  { keyword: /\bcam(?:era)?\b/i, department: 'Camera' },
  { keyword: /\blight(?:ing|s)?\b|\bgaffer\b/i, department: 'Lighting' },
  { keyword: /\bsound\b|\baudio\b|\bboom\b/i, department: 'Sound' },
  { keyword: /\bgrip\b|\belectric\b|\bg&e\b/i, department: 'Grip & Electric' },
  { keyword: /\bart\b|\bprops?\b|\bset\s*dec\b/i, department: 'Art' },
  { keyword: /\bprod(?:uction)?\b|\bad\b/i, department: 'Production' },
  { keyword: /\bcast\b|\bactors?\b|\btalent\b/i, department: 'Cast' },
];

function extractTime24(raw: string): { time: string; rest: string } {
  const timeRegex = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\b(\d{1,2}):(\d{2})\b/i;
  const match = raw.match(timeRegex);
  if (!match) return { time: '', rest: raw };

  let hours: number;
  let minutes: number;

  if (match[3]) {
    // 12-hour format (e.g., "9:30 AM", "2pm")
    hours = Number(match[1]);
    minutes = match[2] ? Number(match[2]) : 0;
    const meridiem = match[3].toLowerCase();
    if (hours < 1 || hours > 12 || minutes > 59) return { time: '', rest: raw };
    if (meridiem === 'pm' && hours !== 12) hours += 12;
    if (meridiem === 'am' && hours === 12) hours = 0;
  } else {
    // 24-hour format (e.g., "08:30", "14:15")
    hours = Number(match[4]);
    minutes = Number(match[5]);
    if (hours > 23 || minutes > 59) return { time: '', rest: raw };
  }

  const time = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  const rest = raw.replace(match[0], ' ').trim();
  return { time, rest };
}

function extractDepartments(raw: string): { departments: Department[]; rest: string } {
  const found = new Set<Department>();
  let rest = raw;

  // Check parenthesized or bracketed department lists first, e.g., "(Camera, Sound)"
  const parenMatch = rest.match(/[\[(]([^\]()]+)[\])]\s*$/);
  if (parenMatch) {
    const inside = parenMatch[1];
    let matchedAny = false;
    for (const { keyword, department } of DEPT_KEYWORDS) {
      if (keyword.test(inside)) {
        found.add(department);
        matchedAny = true;
      }
    }
    if (matchedAny) {
      rest = rest.slice(0, parenMatch.index).trim();
    }
  }

  // Also check trailing pipe-separated department column, e.g., "| Camera, Lighting"
  const parts = rest.split('|').map((p) => p.trim());
  if (parts.length > 1) {
    const lastPart = parts[parts.length - 1];
    const deptMatches = DEPT_KEYWORDS.filter(({ keyword }) => keyword.test(lastPart));
    if (deptMatches.length > 0 && lastPart.length < 60) {
      deptMatches.forEach(({ department }) => found.add(department));
      parts.pop();
      rest = parts.join(' - ');
    }
  }

  const departments = DEPARTMENTS.filter((d) => found.has(d));
  return { departments, rest };
}

function extractSceneNumber(raw: string): { sceneNumber: string; rest: string } {
  // Explicit "Scene 12A" or "Sc. 4B"
  const explicit = raw.match(/\b(?:scene|sc\.?)\s*#?\s*(\d+[a-z]?)\b/i);
  if (explicit) {
    return {
      sceneNumber: explicit[1].toUpperCase(),
      rest: raw.replace(explicit[0], ' ').trim(),
    };
  }

  // Leading token like "4A - Exterior alley" or "12 | Rooftop"
  const leading = raw.match(/^[\s\-|:•*]*(\d+[a-z]?)\b(?=\s*[\-|:.\s])/i);
  if (leading) {
    return {
      sceneNumber: leading[1].toUpperCase(),
      rest: raw.slice(leading[0].length).trim(),
    };
  }

  return { sceneNumber: '', rest: raw };
}

function cleanDescription(raw: string): string {
  return raw
    .replace(/^[\s\-–—|:•*.,]+/, '')
    .replace(/[\s\-–—|:]+$/, '')
    .replace(/\s*\|\s*/g, ' — ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Parses plain-text scene lists into structured Scene objects.
 * Supports dashes, pipes, 12h/24h times, and optional department tags.
 */
export function parseScenesFromText(input: string): Omit<Scene, 'id'>[] {
  const lines = input
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: Omit<Scene, 'id'>[] = [];

  lines.forEach((line, idx) => {
    const { time, rest: afterTime } = extractTime24(line);
    const { departments, rest: afterDepts } = extractDepartments(afterTime);
    const { sceneNumber, rest: afterScene } = extractSceneNumber(afterDepts);
    const description = cleanDescription(afterScene);

    if (!description && !sceneNumber && !time) return;

    parsed.push({
      sceneNumber: sceneNumber || String(idx + 1),
      description: description || 'Untitled scene',
      time: time || '09:00',
      departments,
    });
  });

  return parsed;
}
