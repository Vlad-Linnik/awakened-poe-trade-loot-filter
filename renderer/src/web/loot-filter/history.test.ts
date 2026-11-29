import { describe, expect, test } from 'vitest'
import { changedLabels, HISTORY_LIMIT, normalizeHistory, withEntry, withoutFrom, type HistoryEntry } from './history'
import { emptyEdits, type FilterEdits } from './edits'

const entry = (n: number): HistoryEntry => ({ id: String(n), time: n, message: `m${n}`, labels: [], before: emptyEdits() })

describe('loot filter history', () => {
  test('keeps only the last actions', () => {
    let store = {}
    for (let i = 0; i < HISTORY_LIMIT + 7; ++i) store = withEntry(store, 'f', entry(i))
    const list = normalizeHistory(store).f
    expect(list).toHaveLength(HISTORY_LIMIT)
    expect(list[0].id).toBe('7')
    expect(list[HISTORY_LIMIT - 1].id).toBe(String(HISTORY_LIMIT + 6))
  })

  test('undo drops the action and the later ones', () => {
    const store = { f: [entry(1), entry(2), entry(3)], g: [entry(4)] }
    expect(withoutFrom(store, 'f', 1).f.map(e => e.id)).toEqual(['1'])
    expect(withoutFrom(store, 'f', 0).f).toBeUndefined()
    expect(withoutFrom(store, 'f', 0).g).toHaveLength(1)
  })

  test('names of changed edits', () => {
    const rule = (id: string, label: string, disabled = false) =>
      ({ id, label, visibility: 'Show', conditions: [], actions: [], createdAt: 0, disabled }) as unknown as FilterEdits['rules'][number]
    const before: FilterEdits = { ...emptyEdits(), rules: [rule('a', 'A'), rule('b', 'B'), rule('c', 'C')] }
    const after: FilterEdits = { ...emptyEdits(), rules: [rule('a', 'A'), rule('b', 'B', true), rule('d', 'D')] }
    expect(changedLabels(before, after).sort()).toEqual(['B', 'C', 'D'])
  })

  test('ignores broken data', () => {
    expect(normalizeHistory({ f: [null, { time: 1 }, { time: 2, before: {} }], g: 5 })).toEqual({
      f: [{ id: expect.any(String), time: 2, message: '', labels: [], before: emptyEdits() }]
    })
  })
})
