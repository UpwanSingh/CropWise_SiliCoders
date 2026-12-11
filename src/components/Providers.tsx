"use client";

import { SerwistProvider } from "@serwist/turbopack/react";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { I18nProvider } from "@/lib/i18n";
import { useProfile } from "@/lib/profile";
import { cachedWeather, cacheWeather, fetchWeather, type Weather } from "@/lib/weather";

type WeatherCtx = {
  w: Weather | null;
  loading: boolean;
  error: string | null;
  online: boolean;
  refresh: () => void;
};
const Ctx = createContext<WeatherCtx | null>(null);

function WeatherProvider({ children }: { children: React.ReactNode }) {
  const p = useProfile();
  const [w, setW] = useState<Weather | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  const load = useCallback(async (force = false) => {
    if (!p.place) return;
    const c = cachedWeather();
    const samePlace = c && Math.abs(c.lat - p.place.lat) < 0.01 && Math.abs(c.lon - p.place.lon) < 0.01;
    if (c && samePlace) setW(c);
    if (!force && c && samePlace && Date.now() - c.fetchedAt < 30 * 60 * 1000) return;
    if (!navigator.onLine) return;
    setLoading(true);
    try {
      const fresh = await fetchWeather(p.place.lat, p.place.lon);
      cacheWeather(fresh);
      setW(fresh);
      setError(null);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, [p.place]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (online) load();
  }, [online, load]);

  return (
    <Ctx.Provider value={{ w, loading, error, online, refresh: () => load(true) }}>{children}</Ctx.Provider>
  );
}

export function useWeather() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useWeather outside provider");
  return c;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SerwistProvider swUrl="/serwist/sw.js" disable={process.env.NODE_ENV === "development"}>
      <I18nProvider>
        <WeatherProvider>{children}</WeatherProvider>
      </I18nProvider>
    </SerwistProvider>
  );
}
