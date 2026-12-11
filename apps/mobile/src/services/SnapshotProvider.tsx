import { getCalendars, getLocales } from 'expo-localization';
import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { db } from '@/db/client';
import type { Db } from '@/data/db';
import { localDateIn } from '@/features/time/domain/localDate';
import { useAppStore } from '@/state/appStore';
import { buildSnapshot, PlanCache, type Snapshot } from './snapshot';

const SnapshotContext = createContext<Snapshot | null>(null);
const cache = new PlanCache();

function device() {
  return { timeZone: getCalendars()[0]?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone, regionCode: getLocales()[0]?.regionCode ?? null };
}

/** Keeps "now" fresh: on returning to the foreground and once a minute (day rollover at local midnight). */
function useClock() {
  const tick = useAppStore((s) => s.tick);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick(new Date());
    });
    const id = setInterval(() => tick(new Date()), 60_000);
    return () => {
      sub.remove();
      clearInterval(id);
    };
  }, [tick]);
}

/** Builds the app snapshot once per data change or new day, shared by every screen. */
export function SnapshotProvider({ children }: { children: ReactNode }) {
  useClock();
  const version = useAppStore((s) => s.version);
  const now = useAppStore((s) => s.now);
  const dev = useMemo(() => device(), []);
  const dayKey = localDateIn(now, dev.timeZone);
  const snapshot = useMemo(
    () => buildSnapshot(db as unknown as Db, now, dev, cache),
    // `now` changes every minute; the snapshot only needs a new day or new data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [version, dayKey, dev],
  );
  return <SnapshotContext.Provider value={snapshot}>{children}</SnapshotContext.Provider>;
}

export function useSnapshot(): Snapshot {
  const s = useContext(SnapshotContext);
  if (!s) throw new Error('useSnapshot must be used inside <SnapshotProvider>');
  return s;
}
