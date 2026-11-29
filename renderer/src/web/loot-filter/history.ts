// History of the user's actions in the loot filter editor: the last HISTORY_LIMIT actions
// of every filter, with the edits as they were before the action, so any of them can be undone.
// Kept by the app between launches (apt-data/loot-filter-history.json).

import { emptyEdits, newId, type FilterEdits } from './edits'

export const HISTORY_LIMIT = 50

export interface HistoryEntry {
  id: string
  time: number
  // the status message of the action ("Tier saved.")
  message: string
  // names of the rules / tiers / items the action changed
  labels: string[]
  // edits before the action
  before: FilterEdits
}

export type HistoryStore = Record<string, HistoryEntry[]>

export function normalizeHistory (raw: unknown): HistoryStore {
  const out: HistoryStore = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(value)) continue
    const list = value.filter((e): e is HistoryEntry =>
      e != null && typeof e === 'object' && typeof (e as HistoryEntry).time === 'number' && (e as HistoryEntry).before != null)
      .map(e => ({
        id: e.id ?? newId(),
        time: e.time,
        message: e.message ?? '',
        labels: Array.isArray(e.labels) ? e.labels : [],
        before: { ...emptyEdits(), ...e.before }
      }))
    if (list.length) out[key] = list.slice(-HISTORY_LIMIT)
  }
  return out
}

export function withEntry (store: HistoryStore, key: string, entry: HistoryEntry): HistoryStore {
  return { ...store, [key]: [...(store[key] ?? []), entry].slice(-HISTORY_LIMIT) }
}

// the action at `index` and the later ones are undone
export function withoutFrom (store: HistoryStore, key: string, index: number): HistoryStore {
  const list = (store[key] ?? []).slice(0, index)
  const out = Object.fromEntries(Object.entries(store).filter(([k]) => k !== key))
  if (list.length) out[key] = list
  return out
}

// names of the edits that are added, removed or changed by the action
export function changedLabels (before: FilterEdits, after: FilterEdits): string[] {
  const index = (e: FilterEdits) => new Map<string, { label: string, json: string }>(
    [...e.rules, ...e.patches, ...e.moves].map(x => [x.id, { label: x.label, json: JSON.stringify(x) }]))
  const a = index(before)
  const b = index(after)
  const labels: string[] = []
  for (const [id, x] of b) if (a.get(id)?.json !== x.json) labels.push(x.label)
  for (const [id, x] of a) if (!b.has(id)) labels.push(x.label)
  return [...new Set(labels.filter(Boolean))]
}
