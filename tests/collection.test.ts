import { describe, expect, it } from 'vitest'
import { createProgressionProfile, goal, recordResult, UNLOCK_ORDER, utcDay } from '../src/game/rules/progression'
import { DECK_CARD_TYPES, defaultLoadout, type DeckCardType } from '../src/game/rules/loadouts'
import { ChaseMatchEngine } from '../src/game/runtime/chaseMatchEngine'
import { GAME_CONFIG } from '../src/config/gameConfig'

const monday = Date.UTC(2026, 10, 30)
describe('permanent collection', () => {
  it('carries progress through midnight, then requires fresh matches for later awards', () => {
    let p = createProgressionProfile()
    expect(p.unlockedCards).toHaveLength(4)
    p = recordResult(p, 'a', 12, false, 1, monday - 1000)
    p = recordResult(p, 'b', 8, false, 1, monday)
    expect(p.lastUnlock).toBe('CHAOS')
    expect(recordResult(p, 'b', 8, false, 1, monday)).toBe(p)
    p = recordResult(p, 'c', 35, true, 1, monday + 1000)
    expect(p.lastUnlock).toBeUndefined()
    p = recordResult(p, 'd', 0, false, 1, monday + 2000)
    expect(p.lastUnlock).toBe('DASH')
    expect(goal(p, utcDay(monday))).toMatchObject({ matches: 3, points: 55, next: 'SHADOW' })
    expect(p.lifetimePoints).toBe(55)
    expect(p.topFive).toEqual([])
  })
  it('awards all eleven once and retains the best five competitive scores per UTC week', () => {
    let p = createProgressionProfile()
    for (let i = 0; i < 31; i++) p = recordResult(p, String(i), 60 + i, true, 2, monday + i)
    expect(p.unlockedCards.slice(4)).toEqual([...UNLOCK_ORDER])
    expect(p.topFive).toEqual([90, 89, 88, 87, 86])
    p = recordResult(p, 'solo', 1000, true, 1, monday + 40)
    expect(p.topFive[0]).toBe(90)
    p = recordResult(p, 'next', 7, false, 2, monday + 7 * 86400000)
    expect(p.topFive).toEqual([7])
    expect(p.unlockedCards).toHaveLength(15)
  })
})
function arena(cards: DeckCardType[]) {
  const g = new ChaseMatchEngine(87, 't', DECK_CARD_TYPES)
  g.join('human', 'PLAYER')
  const deck = defaultLoadout()
  deck[0] = cards
  expect(g.configureLoadout(0, deck).accepted).toBe(true)
  g.ready()
  g.advance(GAME_CONFIG.roomEntryCountdownSeconds + GAME_CONFIG.crewSeatingSequenceSeconds)
  for (const s of g.state.seats) s.isBot = false
  const players = g.state.arena!.players
  for (const p of players) {
    p.x = 22
    p.z = 22
    p.moving = false
  }
  Object.assign(players[0], { x: 12, z: 11, yaw: 0 })
  Object.assign(players[1], { x: 12, z: 11.8 })
  return { g, players, cast: (slot: number) => g.activate(0, g.state.seats[0].hand[slot].id, 'ORIGINAL') }
}
describe('collectible powers', () => {
  it('consumes an empty Encore and copies a used card in a later slot', () => {
    const a = arena(['ENCORE', 'SKIP', 'FREEZE'])
    const heat = a.g.state.seats[0].heat
    expect(a.cast(0).accepted).toBe(true)
    expect(a.g.state.seats[0].heat).toBe(heat)
    const b = arena(['FREEZE', 'ENCORE', 'SKIP'])
    expect(b.cast(0).accepted).toBe(true)
    b.g.advance(1.3)
    expect(b.cast(1).accepted).toBe(true)
    expect(b.g.state.seats[0].hand[1].copiedFrom).toBe('FREEZE')
  })
  it('fires an Anchor and stops the first astronaut for four seconds', () => {
    const { g, players, cast } = arena(['ANCHOR', 'DASH', 'SKIP'])
    expect(cast(0).accepted).toBe(true)
    g.advance(0.1)
    expect(players[1].rootedUntil).toBeGreaterThan(g.state.now + 3.8)
    expect(g.state.arena!.anchors).toHaveLength(0)
  })
  it('keeps a false coin separate from the coin batch and slows its first rival', () => {
    const { g, players, cast } = arena(['DECOY_COIN', 'SKIP', 'FREEZE'])
    expect(cast(0).accepted).toBe(true)
    players[1].z = players[0].z
    g.advance(0.1)
    expect(players[1].slowedUntil).toBeGreaterThan(g.state.now + 0.8)
    expect(g.state.arena!.traps).toHaveLength(0)
  })
  it('pushes and pulls with Pulse according to alien ownership', () => {
    for (const holding of [false, true]) {
      const { g, players, cast } = arena(['PULSE', 'DASH', 'CAMO'])
      g.state.aliens[0].holderSeatId = holding ? 0 : 2
      const start = players[1].z
      expect(cast(0).accepted).toBe(true)
      expect(holding ? players[1].z < start : players[1].z > start).toBe(true)
    }
  })
  it('requires stillness for Camo and breaks disguise on displacement', () => {
    const { g, players, cast } = arena(['CAMO', 'DASH', 'SWAP'])
    players[0].moving = true
    expect(cast(0).accepted).toBe(false)
    players[0].moving = false
    expect(cast(0).accepted).toBe(true)
    expect(players[0].camouflaged).toBe(true)
    g.advance(1.3)
    expect(cast(1).accepted).toBe(true)
    expect(players[0].camouflaged).toBe(false)
    g.advance(1.3)
    expect(cast(2).accepted).toBe(true)
    expect(players[0].x).toBe(22)
  })
})
it('unlocks the first three Epics in three finishes even with zero points and retains the cards across midnight', () => {
  let p = createProgressionProfile()
  for (let i = 0; i < 3; i++) {
    p = recordResult(p, 'new-' + i, 0, false, 1, monday + i * 86400000, {})
    expect(p.lastUnlock).toBe(UNLOCK_ORDER[i])
  }
  expect(p.completedMatches).toBe(3)
  expect(p.unlockedCards).toHaveLength(7)
})
it('uses the best single match for mastery and keeps lifetime points when a card unlocks', () => {
  let p = createProgressionProfile()
  for (let i = 0; i < 3; i++) p = recordResult(p, 'early-' + i, 3, false, 1, monday + i, { FREEZE: 1, ANY: 1 })
  p = recordResult(p, 'four', 2, false, 1, monday + 4, { FREEZE: 1, ANY: 1 })
  expect(p.lastUnlock).toBeUndefined()
  p = recordResult(p, 'five', 1, false, 1, monday + 5, { FREEZE: 2, ANY: 2 })
  expect(p.lastUnlock).toBe('VACUNE')
  expect(p.lifetimePoints).toBe(12)
  expect(p.bestUses.FREEZE).toBe(2)
})
it('counts only accepted human card activations for a challenge', () => {
  const { g, cast } = arena(['ENCORE', 'FREEZE', 'SKIP'])
  expect(cast(0).accepted).toBe(true)
  expect(cast(1).accepted).toBe(false)
  expect(g.humanCardUses(0)).toEqual({})
  g.advance(1.3)
  expect(cast(1).accepted).toBe(true)
  expect(g.humanCardUses(0)).toEqual({ FREEZE: 1, ANY: 1 })
})
