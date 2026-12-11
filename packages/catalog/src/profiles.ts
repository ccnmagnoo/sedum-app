import type { Profile, ProfileMap } from '@sedum/engine';
import profilesJson from '../profiles.json';
import { profilesFileSchema, type ProfileData } from './schema';

export function toEngineProfile(p: ProfileData): Profile {
  return {
    kc: p.kc,
    p: p.p,
    minDays: p.min_days,
    maxDays: p.max_days,
    dormantFactor: p.dormant_factor,
    fillEff: p.fill_eff,
    tolEarly: p.tol_early,
    tolLate: p.tol_late,
    preferLate: p.prefer_late,
  };
}

/** Bundled profiles, validated, in the engine's shape. */
export const PROFILES: ProfileMap = Object.fromEntries(
  Object.entries(profilesFileSchema.parse(profilesJson)).map(([id, p]) => [id, toEngineProfile(p)]),
);
