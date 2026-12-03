import { readJSON, writeJSON } from './safeStorage';

export interface Preferences {
  sound: boolean;
  /** 'system' follows the OS prefers-reduced-motion setting. */
  motion: 'system' | 'reduced' | 'full';
  showControlsHelp: boolean;
}

export const DEFAULT_PREFERENCES: Preferences = {
  sound: true,
  motion: 'system',
  showControlsHelp: true,
};

const KEY = 'preferences';

export function getPreferences(): Preferences {
  const stored = readJSON<Partial<Preferences>>(KEY, {});
  return { ...DEFAULT_PREFERENCES, ...(stored && typeof stored === 'object' ? stored : {}) };
}

export function savePreferences(prefs: Preferences): void {
  writeJSON(KEY, prefs);
}
