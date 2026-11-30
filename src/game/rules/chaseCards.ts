import { type CardSlotState, type CardType } from '../model/types'
import { CARD_DETAILS, nextRandom } from './deck'
import { CHASE_CONFIG } from './chase'

export const CHASE_CARD_TYPES = [
  'FREEZE',
  'SKIP',
  'INVISIBLE',
  'HIDDEN_WATCH',
  'CHAOS',
  'DUPLICATE',
  'TURBO',
  'SHADOW',
  'SYMBIOSIS',
  'DASH',
  'ENCORE',
  'DECOY_COIN',
  'ANCHOR',
  'PULSE',
  'SWAP',
  'CAMO',
  'VACUNE'
] as const
export type ChaseCardType = (typeof CHASE_CARD_TYPES)[number]
export const STARTER_CARDS: readonly ChaseCardType[] = ['FREEZE', 'SKIP', 'INVISIBLE', 'HIDDEN_WATCH']
export const CHASE_CARD_DETAILS: Record<
  ChaseCardType,
  {
    name: string
    icon: string
    description: string
    rarity: 'GENERAL' | 'EPIC' | 'RARE'
    starter: boolean
  }
> = {
  DASH: { ...CARD_DETAILS.DASH, rarity: 'EPIC', starter: false },
  ENCORE: { ...CARD_DETAILS.ENCORE, rarity: 'EPIC', starter: false },
  DECOY_COIN: { ...CARD_DETAILS.DECOY_COIN, rarity: 'EPIC', starter: false },
  ANCHOR: { ...CARD_DETAILS.ANCHOR, rarity: 'EPIC', starter: false },
  PULSE: { ...CARD_DETAILS.PULSE, rarity: 'EPIC', starter: false },
  SWAP: { ...CARD_DETAILS.SWAP, rarity: 'EPIC', starter: false },
  CAMO: { ...CARD_DETAILS.CAMO, rarity: 'EPIC', starter: false },
  TURBO: {
    ...CARD_DETAILS.TURBO,
    rarity: 'RARE',
    starter: false,
    description:
      'Board pickup: 2x speed for this round. Freeze cancels it to 1x without slowing that hit. One spawn per round.'
  },
  SHADOW: {
    ...CARD_DETAILS.SHADOW,
    rarity: 'EPIC',
    starter: false,
    description:
      'Create a 5s roaming decoy. +1 on use; +1 once if an attacker destroys it by attempting a throw. Natural expiry gives no bonus.'
  },
  SYMBIOSIS: {
    ...CARD_DETAILS.SYMBIOSIS,
    rarity: 'EPIC',
    starter: false,
    description:
      'Fire a held alien straight up to 5m. +1 for firing; +1 for a successful transfer (the normal throw point). Miss or blocked target: keep the alien.'
  },
  VACUNE: {
    ...CARD_DETAILS.VACUNE,
    rarity: 'EPIC',
    starter: false,
    description:
      'Round-long Freeze/Echo protection; see Invisible/Shadow. +1 on use; +1 once if someone else activates Freeze or Echo while protected. The original alien can still attack.'
  },
  FREEZE: {
    ...CARD_DETAILS.FREEZE,
    description: `Slow every other astronaut and their running animation to 50% for ${CHASE_CONFIG.freezeSeconds} seconds. The alien timer keeps running.`,
    rarity: 'GENERAL',
    starter: true
  },
  SKIP: {
    ...CARD_DETAILS.SKIP,
    description: 'Become immune to both aliens for 3 seconds. Does not remove an alien you already carry.',
    rarity: 'GENERAL',
    starter: true
  },
  INVISIBLE: {
    ...CARD_DETAILS.INVISIBLE,
    rarity: 'GENERAL',
    starter: true,
    description: 'Invisible to others for 10s, except players using Vacune. Not immune to throws.'
  },
  HIDDEN_WATCH: { ...CARD_DETAILS.HIDDEN_WATCH, rarity: 'GENERAL', starter: true },
  CHAOS: {
    ...CARD_DETAILS.CHAOS,
    description:
      'Random teleport; keep your alien and timer. +1 on use. If already carrying, pass that alien within 3s for the second point (the normal throw point, not an extra bonus). One use per match.',
    rarity: 'EPIC',
    starter: false
  },
  DUPLICATE: {
    ...CARD_DETAILS.DUPLICATE,
    description:
      'One board pickup per match in a random round. Spawn a transferable, scoring Echo on another eligible astronaut. Shares the original fuse and never attacks.',
    rarity: 'RARE',
    starter: false
  }
}
export function isChaseCard(type: CardType): type is ChaseCardType {
  return (CHASE_CARD_TYPES as readonly CardType[]).includes(type)
}
/** Finite hands, no reward grant or persistent economy implied by this seed. */
export function dealChaseHand(
  seed: number,
  seat: number,
  unlocked: readonly ChaseCardType[] = STARTER_CARDS
): CardSlotState[] {
  let random = (seed + seat * 104729) >>> 0
  const pool = [...new Set(unlocked.filter((type) => type !== 'DUPLICATE' && type !== 'TURBO'))]
  // The starter deck has exactly one of each default power, with a seeded order.
  for (let i = pool.length - 1; i > 0; i--) {
    random = nextRandom(random)
    const other = (random >>> 16) % (i + 1)
    ;[pool[i], pool[other]] = [pool[other], pool[i]]
  }
  return pool
    .slice(0, 3)
    .map((type, slot) => ({ id: `chase-${seed}-${seat}-${slot}`, type, state: slot === 0 ? 'ARMED' : 'AVAILABLE' }))
}

export function queuedCards<T extends { state: string }>(hand: readonly T[]): T[] {
  return hand.filter((card) => card.state === 'AVAILABLE' || card.state === 'ARMED')
}
export function armFirstCard(hand: CardSlotState[]) {
  for (const card of hand) if (card.state === 'ARMED') card.state = 'AVAILABLE'
  const next = queuedCards(hand)[0]
  if (next) next.state = 'ARMED'
}
