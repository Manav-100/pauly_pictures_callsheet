import LZString from 'lz-string';
import type { AppState } from '../types/callSheet';

const HASH_PREFIX = '#sheet=';

export function encodeStateToHash(state: AppState): string {
  // Uploaded data-URI images are too large for URL hashes; keep normal image URLs only.
  const shareableState: AppState = {
    ...state,
    homepageBackground: state.homepageBackground?.startsWith('data:')
      ? undefined
      : state.homepageBackground,
  };
  const json = JSON.stringify(shareableState);
  const compressed = LZString.compressToEncodedURIComponent(json);
  return `${HASH_PREFIX}${compressed}`;
}

export function buildShareUrl(state: AppState, baseUrl: string): string {
  const cleanBase = baseUrl.split('#')[0];
  return `${cleanBase}${encodeStateToHash(state)}`;
}

export function decodeStateFromHash(hash: string): AppState | null {
  if (!hash || !hash.startsWith(HASH_PREFIX)) return null;
  try {
    const encoded = hash.slice(HASH_PREFIX.length);
    if (!encoded) return null;
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    const parsed = JSON.parse(json) as Partial<AppState>;
    if (!parsed || !Array.isArray(parsed.days) || !Array.isArray(parsed.crew)) {
      return null;
    }
    return {
      projectTitle: parsed.projectTitle || 'Pauly Junior Pictures Production No. 10',
      homepageBackground: parsed.homepageBackground,
      days: parsed.days,
      crew: parsed.crew,
    };
  } catch {
    return null;
  }
}
