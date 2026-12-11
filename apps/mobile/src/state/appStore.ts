import { create } from 'zustand';

/**
 * UI state only (CLAUDE.md): domain data lives in SQLite. `version` is bumped after every write so screens rebuild
 * their snapshot; `now` is refreshed on foreground and every minute, so "today" rolls over at local midnight.
 */
type AppState = {
  version: number;
  now: Date;
  bump: () => void;
  tick: (now: Date) => void;
};

export const useAppStore = create<AppState>((set) => ({
  version: 0,
  // The UI layer is the one place allowed to read the clock; the engine and domain receive it.
  now: new Date(),
  bump: () => set((s) => ({ version: s.version + 1 })),
  tick: (now) => set((s) => (Math.floor(now.getTime() / 60_000) === Math.floor(s.now.getTime() / 60_000) ? s : { now })),
}));
