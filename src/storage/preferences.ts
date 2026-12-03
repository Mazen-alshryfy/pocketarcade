import { readJSON, writeJSON } from './safeStorage';

export interface Preferences {
  sound: boolean;
  /** 'system' follows the OS prefers-reduced-motion setting. */
  motion: 'system' | 'reduced' | 'full';
  showControlsHelp: boolean;
  /** Short vibrations on key moments (phones that support it). */
  vibration: boolean;
  /** On-screen arrow pad for direction games on touch screens. */
  showDpad: boolean;
}

export const DEFAULT_PREFERENCES: Preferences = {
  sound: true,
  motion: 'system',
  showControlsHelp: true,
  vibration: true,
  showDpad: true,
};

const KEY = 'preferences';

export function getPreferences(): Preferences {
  const stored = readJSON<Partial<Preferences>>(KEY, {});
  return { ...DEFAULT_PREFERENCES, ...(stored && typeof stored === 'object' ? stored : {}) };
}

export function savePreferences(prefs: Preferences): void {
  writeJSON(KEY, prefs);
}
