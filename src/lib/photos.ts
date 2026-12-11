"use client";

/**
 * Photos are stored on the phone (IndexedDB) so they survive with no network:
 * crop-loss evidence for insurance claims, and crop-doctor photos waiting to be
 * diagnosed when the network comes back.
 */

export type Photo = {
  id: string;
  kind: "claim" | "dx";
  data: string; // JPEG data URL, already compressed
  at: number; // capture time
  lat?: number;
  lon?: number;
  ref?: string; // claim id or crop id
  result?: unknown; // diagnosis result once available
};

const DB = "cropwise";
const STORE = "photos";

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

export const putPhoto = (p: Photo) => tx("readwrite", (s) => s.put(p));
export const deletePhoto = (id: string) => tx("readwrite", (s) => s.delete(id));
export async function listPhotos(kind?: Photo["kind"], ref?: string): Promise<Photo[]> {
  const all = (await tx("readonly", (s) => s.getAll())) as Photo[];
  return all.filter((p) => (!kind || p.kind === kind) && (!ref || p.ref === ref)).sort((a, b) => b.at - a.at);
}

/** resize to ≤maxPx JPEG so it stores small and uploads on 2G/3G */
export async function compressImage(file: File, maxPx = 1024, quality = 0.8): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxPx / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", quality);
}

/** best-effort GPS fix (quick, low power); resolves undefined if unavailable */
export function quickGPS(): Promise<{ lat: number; lon: number } | undefined> {
  return new Promise((res) => {
    if (!navigator.geolocation) return res(undefined);
    navigator.geolocation.getCurrentPosition(
      (p) => res({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => res(undefined),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 120000 },
    );
  });
}
