import { expect, it, vi } from 'vitest'

const connection = vi.hoisted(() => ({
  handlers: new Map<string, (data: { payload: string }) => void>(),
  send: vi.fn(),
  pending: 1,
  ready: true,
  onReady: (_ready: boolean) => {},
  tick: () => {}
}))

vi.mock('../src/shared/messages', () => ({
  room: {
    isReady: () => connection.ready,
    onReady: (handle: (ready: boolean) => void) => {
      connection.onReady = handle
    },
    onMessage: (name: string, handle: (data: { payload: string }) => void) => connection.handlers.set(name, handle),
    send: connection.send
  }
}))
vi.mock('../src/shared/schemas', () => ({ ServerStatus: {} }))
vi.mock('@dcl/sdk/ecs', () => ({
  engine: {
    getEntitiesWith: () => [],
    addSystem: (tick: () => void) => {
      connection.tick = tick
    }
  }
}))
vi.mock('@dcl/sdk/src/players', () => ({ getPlayer: () => ({ name: 'Player' }) }))
vi.mock('../src/presentation/audioDirector', () => ({ notifyAudioUserGesture: vi.fn() }))
vi.mock('../src/client/scenePreload', () => ({
  BOOT_TIMEOUT_MS: 9_000,
  preloadSceneAssets: () => ({
    total: 1,
    pendingCount: () => connection.pending,
    pending: () => (connection.pending ? ['ui.png'] : [])
  })
}))

import { getBootStatus, setupGameClient } from '../src/client/gameClient'
import { MatchEngine } from '../src/game/runtime/matchEngine'
import { getUiState } from '../src/ui/state/uiState'

it('joins an already synchronized room and recovers from a disconnect with assets still pending', () => {
  vi.useFakeTimers()
  try {
    setupGameClient()
    connection.tick()
    expect(connection.send).toHaveBeenCalledWith('requestJoin', { displayName: 'Player' })
    const snapshot = new MatchEngine(41).snapshot(null)
    snapshot.phase = 'LOBBY'
    connection.handlers.get('matchSnapshot')!({ payload: JSON.stringify(snapshot) })
    expect(getBootStatus().hasSnapshot).toBe(true)
    expect(getUiState().phase).toBe('BOOT')
    connection.pending = 0
    connection.tick()
    expect(getUiState().phase).toBe('LOBBY')

    connection.ready = false
    connection.onReady(false)
    connection.pending = 1
    connection.send.mockClear()
    connection.tick()
    expect(getUiState().phase).toBe('BOOT')
    expect(connection.send).not.toHaveBeenCalled()

    connection.ready = true
    connection.tick()
    expect(connection.send).toHaveBeenCalledWith('requestJoin', { displayName: 'Player' })
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.advanceTimersByTime(9_000)
    connection.tick()
    expect(getBootStatus().timedOut).toBe(true)
    expect(getUiState().phase).toBe('BOOT')
    connection.handlers.get('matchSnapshot')!({ payload: JSON.stringify(snapshot) })
    expect(getUiState().phase).toBe('LOBBY')
    expect(log).toHaveBeenCalledWith('[BOOT] Asset deadline reached. Pending:', 'ui.png')
  } finally {
    vi.restoreAllMocks()
    vi.useRealTimers()
  }
})
