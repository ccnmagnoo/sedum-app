/** Weather contract shared by the app and the API (SPECS 9.1). Implementations: Open-Meteo, WeatherKit, climatology. */
export type DayWeather = {
  date: string; // YYYY-MM-DD, local day of the cell
  tmin: number; // °C
  tmax: number; // °C
  rainMm: number;
  et0Mm?: number; // FAO-56 when the provider has it; otherwise the engine uses Hargreaves
  lat: number;
};

export type WeatherCell = { lat: number; lon: number };

export interface WeatherProvider {
  getDaily(
    cell: WeatherCell,
    opts: { pastDays: number; forecastDays: number },
  ): Promise<{ days: DayWeather[]; fetchedAt: string; attribution: string }>;
}

/** Cache cell of 0.1° (~11 km): the only position that ever leaves the device (SPECS 9.3, golden rule 6). */
export function cellKey(cell: WeatherCell): string {
  const r = (v: number) => (Math.round(v * 10) / 10).toFixed(1);
  return `${r(cell.lat)},${r(cell.lon)}`;
}
