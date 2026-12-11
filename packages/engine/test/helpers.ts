import golden from './fixtures/golden.json';
import type { DayWeatherInput, PlantInput } from '../src';

export type GoldenPlant = {
  profile: string;
  pot_diameter_cm: number;
  pot_height_cm: number;
  material: string;
  substrate: string;
  size: string;
  stage: string;
  indoor: boolean;
  light: string;
  drainage: boolean;
  sip: boolean;
};
export type GoldenDay = { tmin: number; tmax: number; lat: number; doy: number; rain_mm: number; et0: number | null };

export const fixtures = golden;

export function toPlant(p: GoldenPlant): PlantInput {
  return {
    profile: p.profile,
    potDiameterCm: p.pot_diameter_cm,
    potHeightCm: p.pot_height_cm,
    material: p.material as PlantInput['material'],
    substrate: p.substrate as PlantInput['substrate'],
    size: p.size as PlantInput['size'],
    stage: p.stage as PlantInput['stage'],
    indoor: p.indoor,
    light: p.light as PlantInput['light'],
    drainage: p.drainage,
    sip: p.sip,
  };
}

export function toDays(days: GoldenDay[]): DayWeatherInput[] {
  return days.map((d) => ({ tmin: d.tmin, tmax: d.tmax, lat: d.lat, doy: d.doy, rainMm: d.rain_mm, ...(d.et0 === null ? {} : { et0Mm: d.et0 }) }));
}

/** Idealised Santiago de Chile climate, same as the reference (SPECS 6.10). */
export function santiagoDay(doy: number): DayWeatherInput {
  const c = Math.cos((2 * Math.PI * (doy - 15)) / 365);
  const tmean = 14.5 + 7.0 * c;
  const rng = 12.5 + 3.0 * c;
  return { tmin: tmean - rng / 2, tmax: tmean + rng / 2, lat: -33.45, doy, rainMm: 0 };
}

export function santiagoWindow(startDoy: number, n = 79): DayWeatherInput[] {
  return Array.from({ length: n }, (_, i) => santiagoDay(((startDoy + i) % 365) + 1));
}
