import { expect, it, vi } from 'vitest'

const connection = vi.hoisted(() => ({
  handlers: new Map<string, (data: object, context: { from: string }) => void>(),
  snapshots: new Map<
    string,
    { matchId: string; round: number; phase: string; localSeatId: number | null; localHand: { id: string }[] }
  >(),
  result: new Map<string, boolean>(),
  pendingSave: vi.fn(() => new Promise(() => {})),
  tick: () => {}
}))
vi.mock('../src/shared/messages', () => ({
  room: {
    onMessage: (name: string, cb: (data: object, ctx: { from: string }) => void) => connection.handlers.set(name, cb),
    send: async (name: string, data: { payload?: string; accepted?: boolean }, options: { to: string[] }) => {
      if (name === 'matchSnapshot') connection.snapshots.set(options.to[0], JSON.parse(data.payload!))
      if (name === 'actionResult') connection.result.set(options.to[0], data.accepted!)
    }
  }
}))
vi.mock('../src/server/resultHistory', () => ({
  PUBLIC_RANKING_SEASON: 'public-launch',
  loadPendingReceipts: async () => [],
  loadAllTimeResults: async () => [],
  loadWeek: async () => [],
  loadProfile: async () => (await import('../src/game/rules/progression')).createProgressionProfile(),
  saveVisit: async () => true,
  writeReceipts: connection.pendingSave
}))
vi.mock('../src/server/persistence', () => ({ loadLeaderboard: async () => [] }))
vi.mock('../src/shared/schemas', () => ({
  ServerStatus: { create: vi.fn(), validateBeforeChange: vi.fn(), getMutable: () => ({}) }
}))
vi.mock('@dcl/sdk/ecs', () => ({
  engine: {
    addEntity: () => 1,
    addSystem: (tick: () => void) => {
      connection.tick = tick
    }
  }
}))
vi.mock('@dcl/sdk/network', () => ({ syncEntity: vi.fn() }))
vi.mock('@dcl/sdk/network/message-bus-sync', () => ({ AUTH_SERVER_PEER_ID: 'server' }))

import { setupServer } from '../src/server/server'

it('keeps independent result screens and only seats players who opt into a rematch', async () => {
  vi.useFakeTimers()
  try {
    await setupServer()
    const send = (name: string, from: string, data: object = {}) => connection.handlers.get(name)!(data, { from })
    const snapshot = (id: string) => connection.snapshots.get(id)!
    const action = (name: string, id: string) => {
      const { matchId, round } = snapshot(id)
      send(name, id, { matchId, round, clientActionId: name + id })
    }
    for (const id of ['one', 'two', 'three']) send('requestJoin', id, { displayName: id })
    for (const id of ['one', 'two', 'three']) action('requestReady', id)
    let played = false
    for (let step = 0; step < 45; step++) {
      vi.advanceTimersByTime(4_000)
      for (const id of ['one', 'two', 'three']) send('clientHeartbeat', id)
      connection.tick()
      const current = snapshot('one')
      if (!played && current.phase === 'HOLDING') {
        played = true
        send('activateCard', 'one', {
          matchId: current.matchId,
          round: current.round,
          clientActionId: 'card-one',
          cardId: current.localHand[0].id,
          alienId: 'ORIGINAL'
        })
      }
    }
    expect(connection.pendingSave).toHaveBeenCalledTimes(1)
    for (const id of ['one', 'two', 'three']) expect(snapshot(id).phase).toBe('MATCH_RESULT')
    const original = snapshot('two').matchId
    action('requestReturnToLobby', 'one')
    expect(snapshot('one').phase).toBe('LOBBY')
    action('requestRematch', 'two')
    expect(snapshot('two').phase).toBe('COUNTDOWN')
    expect(snapshot('two').matchId).not.toBe(original)
    vi.advanceTimersByTime(200)
    connection.tick()
    expect(snapshot('three')).toMatchObject({ matchId: original, phase: 'MATCH_RESULT' })
    expect(snapshot('one')).toMatchObject({ phase: 'LOBBY', localSeatId: null })
    action('requestRematch', 'three')
    expect(snapshot('three')).toMatchObject({ matchId: snapshot('two').matchId, phase: 'COUNTDOWN' })
    expect(snapshot('three').localSeatId).not.toBe(snapshot('two').localSeatId)
  } finally {
    vi.useRealTimers()
  }
})
