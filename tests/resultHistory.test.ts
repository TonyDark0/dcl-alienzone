import { expect, it, vi } from 'vitest'
const scene = new Map<string, unknown>()
const players = new Map<string, unknown>()
let failOnce = true
function page(store: Map<string, unknown>, prefix: string, offset: number) {
  const data = [...store].filter(([key]) => key.startsWith(prefix)).map(([key, value]) => ({ key, value }))
  return { data: data.slice(offset, offset + 1), pagination: { total: data.length } }
}
vi.mock('@dcl/sdk/server', () => ({
  Storage: {
    set: async (key: string, value: unknown) => !!scene.set(key, value),
    delete: async (key: string) => scene.delete(key),
    getValues: async (opts: { prefix: string; offset: number }) => page(scene, opts.prefix, opts.offset),
    player: {
      set: async (id: string, key: string, value: unknown) => {
        if (failOnce && id === 'b') {
          failOnce = false
          return false
        }
        players.set(id + key, value)
        return true
      },
      getValues: async (id: string, opts: { prefix: string; offset: number }) =>
        page(players, id + opts.prefix, opts.offset)
    }
  }
}))
import {
  loadAllTimeResults,
  loadProfile,
  loadWeek,
  loadPendingReceipts,
  writeReceipts
} from '../src/server/resultHistory'
import { utcDay, utcWeek } from '../src/game/rules/progression'
it('recovers a partially saved match, paginates and counts a retried match once', async () => {
  const at = Date.UTC(2026, 10, 30)
  const rows = ['a', 'b'].map((id, i) => ({
    id: 'first',
    at,
    playerId: id,
    displayName: id,
    heat: 12 + i,
    won: i === 1,
    humans: 2
  }))
  await expect(writeReceipts(rows)).rejects.toThrow()
  for (const pending of await loadPendingReceipts()) await writeReceipts(pending)
  await writeReceipts(rows)
  await writeReceipts([{ ...rows[0], at: at + 1000, id: 'solo', heat: 10, humans: 1 }])
  const profile = await loadProfile('a')
  expect(profile.lifetimePoints).toBe(22)
  expect(profile.lastUnlock).toBe('CHAOS')
  expect((await loadWeek(utcWeek(utcDay(at)))).map((r) => [r.id, r.score])).toEqual([
    ['b', 13],
    ['a', 12]
  ])
  expect([...scene.keys()].filter((k) => k.includes('pending'))).toHaveLength(0)
})
it('counts a visit without a match and deduplicates reconnects on the same UTC day', async () => {
  const { saveVisit } = await import('../src/server/resultHistory')
  await saveVisit('visitor', 14)
  await saveVisit('visitor', 14)
  await saveVisit('visitor', 16)
  const p = await loadProfile('visitor')
  expect(p.recentDays).toEqual([14, 16])
  expect(p.visitCount).toBe(2)
  expect(p.completedMatches).toBe(0)
})

it('keeps new all-time results idempotent and excludes noncompetitive rows from the weekly board', async () => {
  const at = Date.UTC(2026, 11, 14)
  const rows = [
    { id: 'mixed', at, playerId: 'active', displayName: 'Active', heat: 12, won: true, humans: 1, rulesVersion: '6.2' },
    {
      id: 'mixed',
      at,
      playerId: 'resumed',
      displayName: 'Resumed',
      heat: 3,
      won: false,
      humans: 0,
      rulesVersion: '6.2'
    }
  ]
  await writeReceipts(rows)
  await writeReceipts(rows)
  expect((await loadAllTimeResults()).filter((row) => row.id === 'mixed')).toEqual(rows)
  expect(await loadWeek(utcWeek(utcDay(at)))).toEqual([])
})

it('keeps pre-launch player progression while starting both public rankings empty', async () => {
  const { PUBLIC_RANKING_SEASON } = await import('../src/server/resultHistory')
  const at = Date.UTC(2026, 11, 21)
  const rows = ['tester', 'guest'].map((playerId) => ({
    id: 'test-season',
    at,
    playerId,
    displayName: playerId,
    heat: 40,
    won: true,
    humans: 2,
    rulesVersion: '6.2'
  }))
  await writeReceipts(rows)
  const week = utcWeek(utcDay(at))
  expect(await loadWeek(week, PUBLIC_RANKING_SEASON)).toEqual([])
  expect(await loadAllTimeResults(PUBLIC_RANKING_SEASON)).toEqual([])
  expect((await loadProfile('tester')).lifetimePoints).toBe(40)
  await writeReceipts(
    rows.map((row) => ({ ...row, id: 'public-first', heat: 8, rankingSeason: PUBLIC_RANKING_SEASON }))
  )
  expect((await loadWeek(week, PUBLIC_RANKING_SEASON)).map((row) => row.score)).toEqual([8, 8])
  expect((await loadAllTimeResults(PUBLIC_RANKING_SEASON)).every((row) => row.id === 'public-first')).toBe(true)
})
