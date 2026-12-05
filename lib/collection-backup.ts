export const STORAGE_KEY = "line-dancer-collection-v1";
export const statuses = ["Want to learn", "Learning", "I know it"] as const;
export type Status = typeof statuses[number];
export type Progress = { status: Status; rating?: number; notes?: string };
export type Collection = Record<string, Progress>;
export const MAX_BACKUP_BYTES = 1024 * 1024;
const FORMAT = "line-dancer-collection";

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function createBackup(collection: Collection, now = new Date()): string {
  return JSON.stringify({ format: FORMAT, version: 1, exportedAt: now.toISOString(), collection }, null, 2);
}

// Validate everything before exposing a replacement; never silently drop progress.
export function parseBackup(text: string, danceIds: readonly string[]): Collection {
  if (new TextEncoder().encode(text).length > MAX_BACKUP_BYTES) throw new Error("This file is too large. Choose a Line Dancer backup smaller than 1 MB.");
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw new Error("This file is not valid JSON. Choose a backup downloaded from Line Dancer."); }
  if (!object(value) || value.format !== FORMAT) throw new Error("This is not a Line Dancer collection backup.");
  if (value.version !== 1) throw new Error("This backup version is not supported. Open the latest Line Dancer app and try again.");
  if (typeof value.exportedAt !== "string" || !Number.isFinite(Date.parse(value.exportedAt)) || !object(value.collection)) throw new Error("This backup is incomplete or damaged. Your current collection has not changed.");
  const entries = Object.entries(value.collection);
  if (entries.length > 1000) throw new Error("This backup contains too many dances.");
  const known = new Set(danceIds);
  const result: Collection = {};
  for (const [id, progress] of entries) {
    if (!known.has(id) || ["__proto__", "prototype", "constructor"].includes(id)) throw new Error("This backup includes a dance missing from this app. Update Line Dancer and try again. Nothing has been replaced.");
    if (!object(progress) || !statuses.includes(progress.status as Status)) throw new Error("A dance has an invalid learning status. Your current collection has not changed.");
    if (progress.rating !== undefined && (!Number.isInteger(progress.rating) || Number(progress.rating) < 1 || Number(progress.rating) > 5)) throw new Error("Difficulty ratings must be whole numbers from 1 to 5. Your current collection has not changed.");
    if (progress.notes !== undefined && (typeof progress.notes !== "string" || progress.notes.length > 2000)) throw new Error("Practice notes must be text, up to 2,000 characters per dance. Your current collection has not changed.");
    if (Object.keys(progress).some(key => !["status", "rating", "notes"].includes(key))) throw new Error("This backup contains unsupported progress fields. Your current collection has not changed.");
    result[id] = { status: progress.status as Status, ...(progress.rating !== undefined ? { rating: progress.rating as number } : {}), ...(progress.notes !== undefined ? { notes: progress.notes as string } : {}) };
  }
  return result;
}

// Persist first: a storage failure must not replace the in-memory collection.
export function persistRestoredCollection(storage: Pick<Storage, "setItem">, collection: Collection): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(collection));
}
