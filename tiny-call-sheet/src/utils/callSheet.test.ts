import { describe, expect, it } from 'vitest';
import { createSeedState } from './seedData';
import { parseScenesFromText } from './parseScenes';
import { decodeStateFromHash, encodeStateToHash } from './share';
import { buildTimeline, getCrewLiveState, getEffectiveWrapMinutes } from './timeline';

describe('timeline sorting and live crew status', () => {
  const fixedToday = new Date(2026, 11, 12, 10, 0, 0);
  const seed = createSeedState(fixedToday);

    it('jumps forward to next scene + afterNextItems when department is not needed for the current scene', () => {
    // At 08:30 AM, Scene 1A is shooting (Camera, Sound, Cast). Lighting is NOT needed.
    // Lighting's next scene is Scene 3 (11:00), and after that is Scene 5B (14:00).
    const morning = new Date(2026, 11, 12, 8, 30, 0);
    const live = getCrewLiveState(seed.days, morning, 'Lighting', null, seed.crew);
    expect(live.status).toBe('UP_NEXT');
    expect(live.currentItems).toHaveLength(0);
    expect(live.nextItems[0].title).toBe('Scene 3');
    expect(live.afterNextItems[0].title).toBe('Scene 5B');
  });

  it('does not fall back to an earlier scene when Sound is not needed mid-afternoon', () => {
    // At 14:30, Scene 5B is shooting (no Sound). Sound should see Scene 7 (16:45) as Starting at, not Scene 3 (11:00).
    const afternoon = new Date(2026, 11, 12, 14, 30, 0);
    const live = getCrewLiveState(seed.days, afternoon, 'Sound', null, seed.crew);
    expect(live.status).toBe('UP_NEXT');
    expect(live.nextItems[0].title).toBe('Scene 7');
    expect(live.afterNextItems).toHaveLength(0);
  });

  it('marks a department as wrapped for the day once no more calls remain for them', () => {
    // At 17:00, Scene 7 is shooting (no Lighting) and Lighting has no more calls.
    const lateAfternoon = new Date(2026, 11, 12, 17, 0, 0);
    const live = getCrewLiveState(seed.days, lateAfternoon, 'Lighting', null, seed.crew);
    expect(live.status).toBe('WRAPPED');
    expect(live.isFilterWrapped).toBe(true);
  });

  it('keeps active scene for crew when an individual actor has a makeup call in parallel', () => {
    // At 10:15, Scene 1A (08:00) is still the active set scene while Fahadh has a 10:00 Cast Call.
    const midMorning = new Date(2026, 11, 12, 10, 15, 0);
    const live = getCrewLiveState(seed.days, midMorning, 'Sound', null, seed.crew);
    expect(live.status).toBe('NOW');
    expect(live.currentItems[0].title).toBe('Scene 1A');
    expect(live.nextItems[0].title).toBe('Scene 3');
  });


  it('merges general call, cast calls, and scenes in chronological order with per-call locations', () => {
    const timeline = buildTimeline(seed.days[0], 'ALL', null, seed.crew);
    const times = timeline.map((t) => t.time);
    expect(times).toEqual([
      '07:00',
      '07:30',
      '08:00',
      '10:00',
      '11:00',
      '14:00',
      '15:30',
      '16:45',
    ]);
    expect(timeline[0].location).toContain('Fort Kochi Ferry Jetty');
    expect(timeline[4].location).toContain('Kashi Corner Tea Stall');
    expect(timeline[5].location).toContain('Old Spice Warehouse Lane');
  });

  it('shows UP_NEXT before the first call of the day', () => {
    const earlyMorning = new Date(2026, 11, 12, 6, 15, 0);
    const live = getCrewLiveState(seed.days, earlyMorning, 'ALL', null, seed.crew);
    expect(live.status).toBe('UP_NEXT');
    expect(live.todayDayNumber).toBe(1);
    expect(live.nextItems[0].time).toBe('07:00');
  });

  it('advances NOW automatically as time passes and updates call location', () => {
    const afternoon = new Date(2026, 11, 12, 14, 30, 0);
    const live = getCrewLiveState(seed.days, afternoon, 'ALL', null, seed.crew);
    expect(live.status).toBe('NOW');
    expect(live.currentItems[0].title).toBe('Scene 5B');
    expect(live.currentItems[0].location).toContain('Mattancherry');
    expect(live.nextItems[0].title).toBe('Parvathy Thiruvothu — Cast Call');
  });

  it('filters strictly to calls and scenes for a specific cast member', () => {
    // Fahadh Faasil (crew-8) has 10:00 cast call + Scene 3 + Scene 5B on Day 1
    const fahadhTimeline = buildTimeline(seed.days[0], 'Cast', 'crew-8', seed.crew);
    expect(fahadhTimeline.map((i) => i.title)).toEqual([
      'Fahadh Faasil — Cast Call',
      'Scene 3',
      'Scene 5B',
    ]);

    // Basil Joseph (crew-9) has NO calls on Day 1
    const basilLive = getCrewLiveState(
      seed.days,
      new Date(2026, 11, 12, 11, 30, 0),
      'Cast',
      'crew-9',
      seed.crew
    );
    expect(basilLive.status).toBe('EMPTY_DAY');
  });

  it('closes the final item at wrapTime and offers tomorrow preview until midnight', () => {
    const afterWrap = new Date(2026, 11, 12, 19, 0, 0);
    const live = getCrewLiveState(seed.days, afterWrap);
    expect(live.status).toBe('WRAPPED');
    expect(live.nextDay?.id).toBe('day-2');
  });

  it('rolls over automatically at 12:00 AM to the next day schedule', () => {
    const midnightNextDay = new Date(2026, 11, 13, 0, 5, 0);
    const live = getCrewLiveState(seed.days, midnightNextDay);
    expect(live.status).toBe('UP_NEXT');
    expect(live.todayDayNumber).toBe(2);
    expect(live.todayDay?.id).toBe('day-2');
  });

  it('defaults wrap time to 1 hour after the last item when wrapTime is omitted', () => {
    const dayNoWrap = { ...seed.days[0], wrapTime: '' };
    expect(getEffectiveWrapMinutes(dayNoWrap)).toBe(17 * 60 + 45);
  });

  it('filters scenes by department while keeping General Call visible', () => {
    const soundTimeline = buildTimeline(seed.days[0], 'Sound', null, seed.crew);
    const titles = soundTimeline.map((i) => i.title);
    expect(titles).toContain('General Crew Call');
    expect(titles).toContain('Scene 1A');
    expect(titles).not.toContain('Scene 5B');
  });
});

describe('plain-text scene parser', () => {
  it('parses mixed 12h/24h formats, scene numbers, and department tags', () => {
    const raw = `
      08:30 - Sc 1A - Exterior cafe arrival (Camera, Sound)
      Scene 4B | 2:15 PM | Market chase sequence | Camera, Lighting, Cast
      16:00 7 Rooftop monologue
    `;
    const scenes = parseScenesFromText(raw);
    expect(scenes).toHaveLength(3);
    expect(scenes[0]).toEqual({
      sceneNumber: '1A',
      description: 'Exterior cafe arrival',
      time: '08:30',
      departments: ['Camera', 'Sound'],
    });
    expect(scenes[1]).toEqual({
      sceneNumber: '4B',
      description: 'Market chase sequence',
      time: '14:15',
      departments: ['Camera', 'Lighting', 'Cast'],
    });
    expect(scenes[2]).toEqual({
      sceneNumber: '7',
      description: 'Rooftop monologue',
      time: '16:00',
      departments: [],
    });
  });
});

describe('URL hash sharing', () => {
  it('round-trips full multi-day call sheet state via compressed hash', () => {
    const state = createSeedState(new Date(2026, 11, 12, 9, 0, 0));
    const hash = encodeStateToHash(state);
    expect(hash.startsWith('#sheet=')).toBe(true);

    const decoded = decodeStateFromHash(hash);
    expect(decoded).toEqual(state);
  });

  it('strips local uploaded data-URI backgrounds from share links while keeping URLs', () => {
    const state = createSeedState(new Date(2026, 11, 12, 9, 0, 0));
    const withDataUri = { ...state, homepageBackground: 'data:image/jpeg;base64,abc123' };
    expect(decodeStateFromHash(encodeStateToHash(withDataUri))?.homepageBackground).toBeUndefined();

    const withUrl = { ...state, homepageBackground: 'https://example.com/bg.jpg' };
    expect(decodeStateFromHash(encodeStateToHash(withUrl))?.homepageBackground).toBe(
      'https://example.com/bg.jpg'
    );
  });

  it('returns null safely on corrupted hashes', () => {
    expect(decodeStateFromHash('#sheet=not-valid-lz')).toBeNull();
    expect(decodeStateFromHash('#other=123')).toBeNull();
  });
});
