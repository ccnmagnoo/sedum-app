/** Extraterrestrial radiation (FAO-56 eq. 21) as mm/day of evaporation. */
export function raMmDay(latDeg: number, doy: number): number {
  const gsc = 0.082;
  const phi = (latDeg * Math.PI) / 180;
  const dr = 1 + 0.033 * Math.cos(((2 * Math.PI) / 365) * doy);
  const delta = 0.409 * Math.sin(((2 * Math.PI) / 365) * doy - 1.39);
  const x = Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(delta)));
  const ws = Math.acos(x);
  const ra =
    ((24 * 60) / Math.PI) *
    gsc *
    dr *
    (ws * Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.sin(ws));
  return 0.408 * ra;
}

/** Hargreaves-Samani ET0 (mm/day): fallback when the provider gives no ET0. */
export function et0Hargreaves(tmin: number, tmax: number, lat: number, doy: number): number {
  const tmean = (tmin + tmax) / 2;
  return Math.max(0, 0.0023 * raMmDay(lat, doy) * (tmean + 17.8) * Math.sqrt(Math.max(tmax - tmin, 0)));
}
