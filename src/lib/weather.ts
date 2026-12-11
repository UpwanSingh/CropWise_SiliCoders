import { L } from "./l";

/** Open-Meteo (CC BY 4.0) — free, no key, CORS-enabled, so it is called from the browser and cached for offline use. */

export type Weather = {
  fetchedAt: number;
  lat: number;
  lon: number;
  current: {
    time: string; temp: number; feels: number; rh: number; wind: number; code: number; isDay: boolean; rain: number;
  };
  hourly: {
    time: string[]; temp: number[]; rh: number[]; rain: number[]; pop: number[]; wind: number[]; gust: number[];
    code: number[]; isDay: number[]; et0: number[]; sm1: number[]; sm2: number[]; soilT: number[];
  };
  daily: {
    time: string[]; code: number[]; tmax: number[]; tmin: number[]; rain: number[]; pop: number[]; et0: number[];
    windMax: number[]; sunrise: string[]; sunset: string[]; uv: number[];
  };
};

const HOURLY = [
  "temperature_2m", "relative_humidity_2m", "precipitation", "precipitation_probability", "wind_speed_10m",
  "wind_gusts_10m", "weather_code", "is_day", "et0_fao_evapotranspiration", "soil_moisture_3_to_9cm",
  "soil_moisture_9_to_27cm", "soil_temperature_6cm",
];
const DAILY = [
  "weather_code", "temperature_2m_max", "temperature_2m_min", "precipitation_sum", "precipitation_probability_max",
  "et0_fao_evapotranspiration", "wind_speed_10m_max", "sunrise", "sunset", "uv_index_max",
];
const CURRENT = [
  "temperature_2m", "relative_humidity_2m", "apparent_temperature", "weather_code", "wind_speed_10m", "precipitation", "is_day",
];

export async function fetchWeather(lat: number, lon: number): Promise<Weather> {
  const u = new URL("https://api.open-meteo.com/v1/forecast");
  u.search = new URLSearchParams({
    latitude: lat.toFixed(3), longitude: lon.toFixed(3), hourly: HOURLY.join(","), daily: DAILY.join(","),
    current: CURRENT.join(","), timezone: "Asia/Kolkata", past_days: "3", forecast_days: "8", wind_speed_unit: "kmh",
  }).toString();
  const r = await fetch(u);
  if (!r.ok) throw new Error("weather " + r.status);
  const j = await r.json();
  const h = j.hourly, d = j.daily, c = j.current;
  return {
    fetchedAt: Date.now(), lat, lon,
    current: {
      time: c.time, temp: c.temperature_2m, feels: c.apparent_temperature, rh: c.relative_humidity_2m,
      wind: c.wind_speed_10m, code: c.weather_code, isDay: !!c.is_day, rain: c.precipitation,
    },
    hourly: {
      time: h.time, temp: h.temperature_2m, rh: h.relative_humidity_2m, rain: h.precipitation,
      pop: h.precipitation_probability, wind: h.wind_speed_10m, gust: h.wind_gusts_10m, code: h.weather_code,
      isDay: h.is_day, et0: h.et0_fao_evapotranspiration, sm1: h.soil_moisture_3_to_9cm,
      sm2: h.soil_moisture_9_to_27cm, soilT: h.soil_temperature_6cm,
    },
    daily: {
      time: d.time, code: d.weather_code, tmax: d.temperature_2m_max, tmin: d.temperature_2m_min,
      rain: d.precipitation_sum, pop: d.precipitation_probability_max, et0: d.et0_fao_evapotranspiration,
      windMax: d.wind_speed_10m_max, sunrise: d.sunrise, sunset: d.sunset, uv: d.uv_index_max,
    },
  };
}

const WKEY = "cw.weather.v1";
export function cachedWeather(): Weather | null {
  try {
    return JSON.parse(localStorage.getItem(WKEY) || "null");
  } catch {
    return null;
  }
}
export function cacheWeather(w: Weather) {
  localStorage.setItem(WKEY, JSON.stringify(w));
}

/** WMO weather code -> icon + label */
export function wmo(code: number, isDay = true): { icon: string; label: string } {
  if (code === 0) return { icon: isDay ? "☀️" : "🌙", label: L("Clear sky") };
  if (code <= 2) return { icon: isDay ? "🌤️" : "☁️", label: L("Partly cloudy") };
  if (code === 3) return { icon: "☁️", label: L("Overcast") };
  if (code === 45 || code === 48) return { icon: "🌫️", label: L("Fog") };
  if (code >= 51 && code <= 57) return { icon: "🌦️", label: L("Drizzle") };
  if (code >= 61 && code <= 65) return { icon: "🌧️", label: code === 65 ? L("Heavy rain") : L("Rain") };
  if (code === 66 || code === 67) return { icon: "🌧️", label: L("Freezing rain") };
  if (code >= 71 && code <= 77) return { icon: "❄️", label: L("Snow") };
  if (code >= 80 && code <= 82) return { icon: "🌦️", label: L("Rain showers") };
  if (code >= 95) return { icon: "⛈️", label: L("Thunderstorm") };
  return { icon: "🌡️", label: L("Weather") };
}

/** index of the current hour in the hourly arrays */
export function nowIndex(w: Weather) {
  const now = w.current.time.slice(0, 13);
  const i = w.hourly.time.findIndex((t) => t.slice(0, 13) === now);
  return i < 0 ? 0 : i;
}

export const hourLabel = (iso: string) => {
  const h = Number(iso.slice(11, 13));
  const ampm = h < 12 ? "am" : "pm";
  return `${h % 12 === 0 ? 12 : h % 12}${ampm}`;
};

export const dayLabel = (iso: string, locale = "en-IN") =>
  new Date(iso + "T00:00:00").toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" });

/* ---------------- Spray window ---------------- */

export type SprayHour = { i: number; ok: boolean; reason?: string };
export type SprayWindow = { start: number; end: number }; // hourly indices, end inclusive

export function sprayHours(w: Weather, hours = 48): SprayHour[] {
  const h = w.hourly;
  const s = nowIndex(w);
  const out: SprayHour[] = [];
  for (let i = s; i < Math.min(s + hours, h.time.length); i++) {
    let reason: string | undefined;
    const rainNext6 = h.rain.slice(i, i + 6).reduce((a, b) => a + (b || 0), 0);
    const popNext4 = Math.max(...h.pop.slice(i, i + 4).map((x) => x ?? 0));
    if (!h.isDay[i]) reason = L("Dark");
    else if (h.rain[i] > 0 || rainNext6 >= 0.5 || popNext4 >= 50) reason = L("Rain expected");
    else if (h.wind[i] > 15 || h.gust[i] > 25) reason = L("Too windy (drift)");
    else if (h.wind[i] < 3) reason = L("Too calm (inversion risk)");
    else if (h.temp[i] > 32) reason = L("Too hot (evaporation)");
    else if (h.rh[i] < 40) reason = L("Air too dry");
    out.push({ i, ok: !reason, reason });
  }
  return out;
}

export function sprayWindows(w: Weather, hours = 48): SprayWindow[] {
  const hs = sprayHours(w, hours);
  const wins: SprayWindow[] = [];
  let cur: SprayWindow | null = null;
  for (const x of hs) {
    if (x.ok) {
      if (cur && cur.end === x.i - 1) cur.end = x.i;
      else {
        cur = { start: x.i, end: x.i };
        wins.push(cur);
      }
    }
  }
  return wins.filter((x) => x.end - x.start >= 1); // at least 2 good hours in a row
}

export function sprayBlocker(w: Weather, hours = 24): string {
  const counts: Record<string, number> = {};
  for (const x of sprayHours(w, hours)) if (x.reason && x.reason !== "Dark") counts[x.reason] = (counts[x.reason] || 0) + 1;
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? L("Rain expected");
}

/* ---------------- Soil water ---------------- */

/** volumetric field capacity / wilting point (m³/m³) by soil type */
export const SOIL_WATER: Record<string, [number, number]> = {
  sandy: [0.15, 0.05], loam: [0.3, 0.12], clay: [0.4, 0.22], black: [0.42, 0.22],
  alluvial: [0.32, 0.13], red: [0.25, 0.1], laterite: [0.28, 0.12],
};

/** Fraction of plant-available water used up in the root zone (0 = full, 1 = dry) */
export function soilDepletion(w: Weather, soil: string) {
  const i = nowIndex(w);
  const sm = (w.hourly.sm1[i] * 0.3 + w.hourly.sm2[i] * 0.7) || 0;
  const [fc, wp] = SOIL_WATER[soil] ?? SOIL_WATER.loam;
  return Math.min(1, Math.max(0, (fc - sm) / (fc - wp)));
}

export function rainNext(w: Weather, hours: number) {
  const i = nowIndex(w);
  return w.hourly.rain.slice(i, i + hours).reduce((a, b) => a + (b || 0), 0);
}
export function rainPast(w: Weather, hours: number) {
  const i = nowIndex(w);
  return w.hourly.rain.slice(Math.max(0, i - hours), i).reduce((a, b) => a + (b || 0), 0);
}

/** index into daily arrays for today */
export function todayIdx(w: Weather) {
  const d = w.current.time.slice(0, 10);
  const i = w.daily.time.indexOf(d);
  return i < 0 ? 0 : i;
}
