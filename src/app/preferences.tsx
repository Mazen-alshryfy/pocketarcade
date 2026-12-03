import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getPreferences, savePreferences, type Preferences } from '../storage/preferences';

interface PreferencesValue {
  prefs: Preferences;
  update(patch: Partial<Preferences>): void;
  reducedMotion: boolean;
}

const Ctx = createContext<PreferencesValue | null>(null);

function useSystemReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() => window.matchMedia?.(query).matches ?? false);
  useEffect(() => {
    const mql = window.matchMedia?.(query);
    if (!mql) return;
    const on = () => setReduced(mql.matches);
    mql.addEventListener('change', on);
    return () => mql.removeEventListener('change', on);
  }, []);
  return reduced;
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(getPreferences);
  const system = useSystemReducedMotion();
  const reducedMotion = prefs.motion === 'system' ? system : prefs.motion === 'reduced';

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reducedMotion);
  }, [reducedMotion]);

  const value = useMemo<PreferencesValue>(
    () => ({
      prefs,
      reducedMotion,
      update(patch) {
        setPrefs((p) => {
          const next = { ...p, ...patch };
          savePreferences(next);
          return next;
        });
      },
    }),
    [prefs, reducedMotion],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePreferences(): PreferencesValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePreferences must be used inside PreferencesProvider');
  return v;
}
