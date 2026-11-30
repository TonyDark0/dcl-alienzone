import { Storage } from '@dcl/sdk/server'
import { createProgressionProfile, recordResult, utcDay, utcWeek } from '../game/rules/progression'

const PREFIX = 'alienzone:result:v2:'
export interface ResultReceipt {
  id: string
  at: number
  playerId: string
  displayName: string
  heat: number
  won: boolean
  uses?: Record<string, number>
  humans: number
  rulesVersion?: string
  arenaId?: string
  rankingSeason?: string
}
type Page = { data: Array<{ key: string; value: unknown }>; pagination: { total: number } }
async function readPages<T>(read: (offset: number) => Promise<Page>) {
  const rows: T[] = []
  for (;;) {
    const page = await read(rows.length)
    for (const entry of page.data) rows.push(entry.value as T)
    if (rows.length >= page.pagination.total) return rows
    if (!page.data.length) throw Error('Incomplete result history')
  }
}
export async function loadProfile(address: string) {
  const rows = await readPages<ResultReceipt>((offset) =>
    Storage.player.getValues(address, { prefix: PREFIX, offset, limit: 100 })
  )
  rows.sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
  const profile = rows.reduce(
    (p, r) => recordResult(p, r.id, r.heat, r.won, r.humans, r.at, r.uses),
    createProgressionProfile()
  )
  const visits = await readPages<number>((offset) =>
    Storage.player.getValues(address, { prefix: VISIT_PREFIX, offset, limit: 100 })
  )
  const days = [...new Set([...visits, ...rows.map((r) => utcDay(r.at))])].sort((a, b) => a - b)
  profile.visitCount = days.length
  profile.recentDays = days.slice(-7)
  return profile
}
const allTimePrefix = 'alienzone:all-time:v1:'
export const PUBLIC_RANKING_SEASON = 'public-launch'
const seasonPrefix = (season?: string) => (season ? season + ':' : '')
const pendingPrefix = 'alienzone:pending:v2:'
async function finishReceipts(rows: ResultReceipt[]) {
  for (const r of rows) {
    if (!(await Storage.player.set(r.playerId, PREFIX + r.id, r))) throw Error('Player result not saved')
  }
  const result = rows[0]
  if (
    result.rulesVersion &&
    !(await Storage.set(allTimePrefix + seasonPrefix(result.rankingSeason) + result.id, rows))
  ) {
    throw Error('All-time result not saved')
  }
  const competitive = rows.filter((row) => row.humans >= 2)
  if (competitive.length >= 2) {
    const r = competitive[0]
    if (!(await Storage.set(PREFIX + seasonPrefix(r.rankingSeason) + utcWeek(utcDay(r.at)) + ':' + r.id, competitive)))
      throw Error('Weekly result not saved')
  }
}
export async function writeReceipts(rows: ResultReceipt[]) {
  if (!rows.length) return
  const key = pendingPrefix + rows[0].id
  if (!(await Storage.set(key, rows))) throw Error('Match result not saved')
  await finishReceipts(rows)
  if (!(await Storage.delete(key))) throw Error('Pending match not cleared')
}
export async function loadPendingReceipts() {
  const pending = await readPages<ResultReceipt[]>((offset) =>
    Storage.getValues({ prefix: pendingPrefix, offset, limit: 100 })
  )
  return pending
}
export async function loadWeek(week: number, season?: string) {
  const matches = await readPages<ResultReceipt[]>((offset) =>
    Storage.getValues({ prefix: PREFIX + seasonPrefix(season) + week + ':', offset, limit: 100 })
  )
  const byPlayer = new Map<string, { id: string; name: string; scores: number[]; at: number }>()
  for (const match of matches)
    for (const r of match) {
      const entry = byPlayer.get(r.playerId) ?? { id: r.playerId, name: r.displayName, scores: [], at: r.at }
      if (r.at >= entry.at) {
        entry.at = r.at
        entry.name = r.displayName
      }
      entry.scores.push(r.heat)
      entry.scores.sort((a, b) => b - a)
      entry.scores.splice(5)
      byPlayer.set(r.playerId, entry)
    }
  return [...byPlayer.values()]
    .map((e) => ({ id: e.id, name: e.name, score: e.scores.reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
}

const VISIT_PREFIX = 'alienzone:visit:v1:'
export function saveVisit(id: string, day: number) {
  return Storage.player.set(id, VISIT_PREFIX + day, day)
}

export async function loadAllTimeResults(season?: string) {
  return (
    await readPages<ResultReceipt[]>((offset) =>
      Storage.getValues({ prefix: allTimePrefix + seasonPrefix(season), offset, limit: 100 })
    )
  )
    .flat()
    .filter((row) => row.rankingSeason === season)
}
