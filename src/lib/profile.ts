"use client";

import { useSyncExternalStore } from "react";

/** Everything about the farm lives on the device (offline-first, no account needed). */

export type SoilType = "alluvial" | "black" | "red" | "laterite" | "sandy" | "clay" | "loam";
export type Irrigation = "canal" | "tubewell" | "drip" | "rainfed";

export type Place = {
  lat: number;
  lon: number;
  label: string; // village / town
  district?: string;
  state?: string;
};

export type FieldCrop = {
  id: string;
  cropId: string;
  sownOn: string; // YYYY-MM-DD
  acres: number;
};

export type SoilCard = { n?: number; p?: number; k?: number; ph?: number; oc?: number; ec?: number };

export type DiaryEntry = {
  id: string;
  date: string; // YYYY-MM-DD
  kind: "expense" | "income";
  category: string;
  amount: number;
  fieldId?: string; // FieldCrop id
  qty?: number; // quintal sold, bags bought, etc.
  note?: string;
};

export type Claim = {
  id: string;
  fieldId?: string;
  cause: string;
  lossAt: number; // when the damage happened
  createdAt: number;
  reported?: number; // when the farmer reported it
  docket?: string; // complaint / ticket number
  note?: string;
};

export type Animals = {
  cow: number;
  buffalo: number;
  goat: number;
  vacc: Record<string, string>; // vaccine id -> last date given (YYYY-MM-DD)
};

export type Profile = {
  place?: Place;
  landAcres: number;
  irrigation: Irrigation;
  soil: SoilType;
  soilCard: SoilCard;
  crops: FieldCrop[];
  done: Record<string, number>; // taskKey -> timestamp
  onboarded: boolean;
  diary: DiaryEntry[];
  claims: Claim[];
  animals: Animals;
};

const KEY = "cw.profile.v1";
export const emptyProfile: Profile = {
  landAcres: 2,
  irrigation: "tubewell",
  soil: "alluvial",
  soilCard: {},
  crops: [],
  done: {},
  onboarded: false,
  diary: [],
  claims: [],
  animals: { cow: 0, buffalo: 0, goat: 0, vacc: {} },
};

let cache: Profile | null = null;
let raw: string | null = null;
const listeners = new Set<() => void>();

function read(): Profile {
  if (typeof window === "undefined") return emptyProfile;
  const r = localStorage.getItem(KEY);
  if (r === raw && cache) return cache;
  raw = r;
  try {
    cache = r ? { ...emptyProfile, ...JSON.parse(r) } : emptyProfile;
  } catch {
    cache = emptyProfile;
  }
  return cache!;
}

export function saveProfile(update: Partial<Profile> | ((p: Profile) => Partial<Profile>)) {
  const cur = read();
  const next = { ...cur, ...(typeof update === "function" ? update(cur) : update) };
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useProfile(): Profile {
  return useSyncExternalStore(subscribe, read, () => emptyProfile);
}

/** True once the client has hydrated (localStorage is readable). */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export const uid = () => Math.random().toString(36).slice(2, 10);

export function daysSince(iso: string, now = new Date()) {
  const d = new Date(iso + "T00:00:00");
  return Math.floor((now.getTime() - d.getTime()) / 86400000);
}

export function todayISO(d = new Date()) {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
}
