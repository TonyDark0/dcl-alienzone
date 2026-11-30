import { STARTER_CARDS } from './chaseCards'
import type { DeckCardType } from './loadouts'

export const UNLOCK_ORDER = [
  'CHAOS',
  'DASH',
  'SHADOW',
  'VACUNE',
  'SYMBIOSIS',
  'ENCORE',
  'DECOY_COIN',
  'PULSE',
  'ANCHOR',
  'SWAP',
  'CAMO'
] as const
export interface ProgressionProfile {
  unlockedCards: DeckCardType[]
  day: number
  dailyUnlocks: number
  points: number
  matches: number
  lifetimePoints: number
  wins: number
  best: number
  week: number
  topFive: number[]
  lastMatch: string
  lastUnlock?: DeckCardType
  completedMatches: number
  bestUses: Record<string, number>
  visitCount: number
  recentDays: number[]
  lastHumans: number
}
export const utcDay = (ms: number) => Math.floor(ms / 86400000)
export const utcWeek = (day: number) => Math.floor((day + 3) / 7)
export function createProgressionProfile(): ProgressionProfile {
  return {
    unlockedCards: [...STARTER_CARDS] as DeckCardType[],
    day: -1,
    dailyUnlocks: 0,
    points: 0,
    matches: 0,
    lifetimePoints: 0,
    wins: 0,
    best: 0,
    week: -1,
    topFive: [],
    lastMatch: '',
    completedMatches: 0,
    bestUses: {},
    visitCount: 0,
    recentDays: [],
    lastHumans: 0
  }
}
export function goal(profile: ProgressionProfile, day: number) {
  const count = profile.day === day ? profile.dailyUnlocks : 0
  return {
    points: count === 0 ? 20 : count === 1 ? 35 : 55,
    matches: count === 0 ? 1 : count === 1 ? 2 : 3,
    win: count === 0,
    next: UNLOCK_ORDER.find((c) => !profile.unlockedCards.includes(c))
  }
}
export function recordResult(
  old: ProgressionProfile,
  id: string,
  heat: number,
  won: boolean,
  humans: number,
  ms: number,
  uses?: Record<string, number>
): ProgressionProfile {
  if (old.lastMatch === id) return old
  const day = utcDay(ms),
    week = utcWeek(day),
    target = goal(old, day)
  const points = old.points + heat,
    matches = old.matches + 1
  const completedMatches = old.completedMatches + 1
  const bestUses = { ...old.bestUses }
  for (const [key, value] of Object.entries(uses ?? {})) bestUses[key] = Math.max(bestUses[key] ?? 0, value)
  const progress = { ...old, completedMatches, bestUses, lifetimePoints: old.lifetimePoints + heat }
  const earned =
    uses !== undefined
      ? target.next && milestone(progress, target.next).some((m) => m.value >= m.target)
        ? target.next
        : undefined
      : target.next && ((target.win && won) || (matches >= target.matches && points >= target.points))
        ? target.next
        : undefined
  const topFive = week === old.week ? [...old.topFive] : []
  if (humans >= 2) {
    topFive.push(heat)
    topFive.sort((a, b) => b - a)
    topFive.splice(5)
  }
  return {
    ...progress,
    day,
    week,
    topFive,
    points: earned ? 0 : points,
    matches: earned ? 0 : matches,
    unlockedCards: earned ? [...old.unlockedCards, earned] : old.unlockedCards,
    dailyUnlocks: (old.day === day ? old.dailyUnlocks : 0) + (earned ? 1 : 0),
    lastMatch: id,
    lastUnlock: earned,
    lastHumans: humans,
    lifetimePoints: old.lifetimePoints + heat,
    best: Math.max(old.best, heat),
    wins: old.wins + Number(won)
  }
}
// Each alternative is a permanent counter or a personal single-match best.
type Metric = readonly [string, number, string]
const milestones: Record<(typeof UNLOCK_ORDER)[number], readonly Metric[]> = {
  CHAOS: [['matches', 1, 'matches finished']],
  DASH: [
    ['points', 10, 'total points'],
    ['matches', 2, 'matches finished']
  ],
  SHADOW: [
    ['ANY', 2, 'cards played in one match'],
    ['matches', 3, 'matches finished']
  ],
  VACUNE: [
    ['FREEZE', 2, 'Freeze plays in one match'],
    ['points', 55, 'total points']
  ],
  SYMBIOSIS: [
    ['SKIP', 2, 'Skip plays in one match'],
    ['points', 85, 'total points']
  ],
  ENCORE: [
    ['ANY', 5, 'cards played in one match'],
    ['points', 120, 'total points']
  ],
  DECOY_COIN: [['points', 155, 'total points']],
  PULSE: [
    ['INVISIBLE', 3, 'Invisible plays in one match'],
    ['points', 195, 'total points']
  ],
  ANCHOR: [['points', 240, 'total points']],
  SWAP: [
    ['HIDDEN_WATCH', 3, 'Hidden Watch plays in one match'],
    ['points', 290, 'total points']
  ],
  CAMO: [
    ['ANY', 8, 'cards played in one match'],
    ['points', 350, 'total points']
  ]
}
export function milestone(p: ProgressionProfile, card: (typeof UNLOCK_ORDER)[number]) {
  return milestones[card].map(([key, target, label]) => ({
    target,
    label,
    value: key === 'matches' ? p.completedMatches : key === 'points' ? p.lifetimePoints : (p.bestUses[key] ?? 0)
  }))
}
export function goalLabel(p: ProgressionProfile) {
  const next = UNLOCK_ORDER.find((c) => !p.unlockedCards.includes(c))
  return next
    ? next.replace(/_/g, ' ') +
        ' · ' +
        milestone(p, next)
          .map((m) => Math.min(m.target, m.value) + '/' + m.target + ' ' + m.label)
          .join(' or ')
    : 'All 11 Epics unlocked'
}
